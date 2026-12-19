import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import Cookie, Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field

# ---------------------------------------------------------------------------
# Configuration (Local-only / No DB connection required)
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

OTP_HMAC_SECRET = os.getenv("OTP_HMAC_SECRET", "dev-only-secret-change-me").encode("utf-8")

SESSION_COOKIE_NAME = os.getenv("SESSION_COOKIE_NAME", "mk_admin_session")
SESSION_TTL_DAYS = int(os.getenv("SESSION_TTL_DAYS", "7"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
EMAIL_FROM = os.getenv("EMAIL_FROM", "MK-Clean Admin <onboarding@resend.dev>").strip()
DEV_RETURN_OTP = os.getenv("DEV_RETURN_OTP", "false").lower() == "true"

OTP_TTL_MINUTES = 10
MAX_OTP_ATTEMPTS = 5
MAX_REQUESTS_PER_HOUR = 5

# ---------------------------------------------------------------------------
# In-memory local simulation state (resets on uvicorn restart)
# ---------------------------------------------------------------------------
_MEM_LOCK = Lock()
_OTPS: List[Dict[str, Any]] = []
_NEXT_OTP_ID = 1
_SESSIONS: Dict[str, Dict[str, Any]] = {}  # token_hash -> session record

_MEM_FINANCE: Dict[str, float] = {
    "monthly_net_goal": 15000.0,
    "fixed_monthly_expense": 0.0,
    "yearly_net_goal": 180000.0,
}

_MEM_LEADS: List[Dict[str, Any]] = [
    {
        "id": 1,
        "name": "Noa Levi",
        "phone": "050-000-0000",
        "email": "noa@example.com",
        "propertyType": "Building Committee (Va'ad Bayit)",
        "city": "Bat Yam",
        "source": "local-mock",
        "message": "Simulated lead (no DB)",
        "status": "New",
        "condition": "Call Now — First Outreach",
        "monthly_value": 0,
        "start_date": "",
        "initial_expense": 0,
        "monthly_expense_min": 0,
        "monthly_expense_max": 0,
        "deduction": 0,
        "expense_reason": "",
        "created_at": "2026-12-19T10:00:00Z",
    }
]
_NEXT_LEAD_ID = 2


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


def _parse_iso(value: str) -> datetime:
    dt = datetime.fromisoformat(value)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _allowed_emails() -> set[str]:
    raw = os.getenv("ADMIN_EMAILS", "")
    return {_normalize_email(e) for e in raw.split(",") if e.strip()}


def _allowed_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _hash_value(value: str) -> str:
    return hmac.new(OTP_HMAC_SECRET, value.encode("utf-8"), hashlib.sha256).hexdigest()


def _send_otp_email(to_email: str, code: str) -> None:
    subject = "Your MK-Clean Admin Login Code"
    text_body = (
        f"Your MK-Clean admin verification code is: {code}\n\n"
        f"It expires in {OTP_TTL_MINUTES} minutes. If you did not request this, ignore this email."
    )

    if not RESEND_API_KEY:
        print(f"\n[DEV OTP] {to_email} -> {code}\n")
        return

    resp = httpx.post(
        "https://api.resend.com/emails",
        headers={
            "Authorization": f"Bearer {RESEND_API_KEY}",
            "Content-Type": "application/json",
        },
        json={
            "from": EMAIL_FROM,
            "to": [to_email],
            "subject": subject,
            "text": text_body,
        },
        timeout=10.0,
    )
    if resp.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to send verification email",
        )


app = FastAPI(title="MK-Clean API (Local Memory Simulation)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RequestOtpBody(BaseModel):
    email: EmailStr


class VerifyOtpBody(BaseModel):
    email: EmailStr
    code: str


class QuoteCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    email: EmailStr
    phone: str = Field(min_length=3, max_length=64)
    service_type: str = Field(min_length=1, max_length=128)
    notes: Optional[str] = Field(default=None, max_length=2000)


class LeadCreateBody(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    phone: str = Field(min_length=1, max_length=64)
    email: Optional[str] = ""
    propertyType: Optional[str] = "Commercial Office"
    city: Optional[str] = "Bat Yam"
    message: Optional[str] = ""
    source: Optional[str] = "mk-clean-web"


class LeadPatch(BaseModel):
    status: Optional[str] = None
    condition: Optional[str] = None
    message: Optional[str] = None
    monthly_value: Optional[float] = None
    source: Optional[str] = None
    start_date: Optional[str] = None
    created_at: Optional[str] = None
    initial_expense: Optional[float] = None
    monthly_expense_min: Optional[float] = None
    monthly_expense_max: Optional[float] = None
    deduction: Optional[float] = None
    expense_reason: Optional[str] = None


class FinanceSettingsUpdate(BaseModel):
    monthly_net_goal: float = Field(ge=0)
    fixed_monthly_expense: float = Field(ge=0)
    yearly_net_goal: float = Field(ge=0)


def require_admin(
    request: Request,
    session_token: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> str:
    if not session_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    token_hash = _hash_value(session_token)
    now = _now()

    with _MEM_LOCK:
        session = _SESSIONS.get(token_hash)

    if not session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session")

    expires_at = _parse_iso(session["expires_at"])
    if (
        session.get("revoked_at") is not None
        or expires_at <= now
        or session["email"] not in _allowed_emails()
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")

    request.state.admin_email = session["email"]
    return session["email"]


@app.get("/health")
def health():
    return {"status": "ok", "db": "memory"}


@app.post("/api/auth/request-otp", status_code=status.HTTP_202_ACCEPTED)
def request_otp(body: RequestOtpBody):
    email = _normalize_email(body.email)
    neutral_response = {"message": "If this email is authorized, a verification code has been sent."}

    if email not in _allowed_emails():
        return neutral_response

    global _NEXT_OTP_ID
    now = _now()
    one_hour_ago = now - timedelta(hours=1)
    code = f"{secrets.randbelow(1_000_000):06d}"
    code_hash = _hash_value(f"{email}:{code}")
    expires_at = now + timedelta(minutes=OTP_TTL_MINUTES)

    with _MEM_LOCK:
        recent_count = sum(
            1
            for row in _OTPS
            if row["email"] == email and _parse_iso(row["created_at"]) >= one_hour_ago
        )
        if recent_count >= MAX_REQUESTS_PER_HOUR:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many code requests. Try again later.",
            )

        for row in _OTPS:
            if row["email"] == email and row["used_at"] is None:
                row["used_at"] = _iso(now)

        _OTPS.append(
            {
                "id": _NEXT_OTP_ID,
                "email": email,
                "code_hash": code_hash,
                "expires_at": _iso(expires_at),
                "attempts": 0,
                "used_at": None,
                "created_at": _iso(now),
            }
        )
        _NEXT_OTP_ID += 1

    _send_otp_email(email, code)
    if DEV_RETURN_OTP and not RESEND_API_KEY:
        return {**neutral_response, "dev_code": code}
    return neutral_response


@app.post("/api/auth/verify-otp")
def verify_otp(body: VerifyOtpBody, response: Response):
    email = _normalize_email(body.email)
    code = body.code.strip()

    if email not in _allowed_emails():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid code or email")

    now = _now()
    expected_hash = _hash_value(f"{email}:{code}")
    raw_session_token = secrets.token_urlsafe(32)
    session_hash = _hash_value(raw_session_token)
    session_expires = now + timedelta(days=SESSION_TTL_DAYS)

    with _MEM_LOCK:
        candidates = [
            row for row in _OTPS if row["email"] == email and row["used_at"] is None
        ]
        row = candidates[-1] if candidates else None

        if not row:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired code")

        expires_at = _parse_iso(row["expires_at"])
        if expires_at <= now:
            row["used_at"] = _iso(now)
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Code expired")

        if row["attempts"] >= MAX_OTP_ATTEMPTS:
            row["used_at"] = _iso(now)
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many attempts")

        if not hmac.compare_digest(row["code_hash"], expected_hash):
            row["attempts"] += 1
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid code")

        row["used_at"] = _iso(now)
        _SESSIONS[session_hash] = {
            "email": email,
            "expires_at": _iso(session_expires),
            "revoked_at": None,
            "created_at": _iso(now),
        }

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=raw_session_token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=SESSION_TTL_DAYS * 86400,
        path="/",
    )
    return {"authenticated": True, "email": email}


@app.post("/api/auth/logout")
def logout(
    response: Response,
    session_token: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
):
    if session_token:
        token_hash = _hash_value(session_token)
        with _MEM_LOCK:
            session = _SESSIONS.get(token_hash)
            if session and session.get("revoked_at") is None:
                session["revoked_at"] = _iso(_now())

    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"authenticated": False}


@app.get("/api/auth/me")
def auth_me(admin_email: str = Depends(require_admin)):
    return {"authenticated": True, "email": admin_email}


@app.post("/api/quotes", status_code=status.HTTP_201_CREATED)
def create_quote(payload: QuoteCreate):
    global _NEXT_LEAD_ID
    created_at = _iso(_now())
    with _MEM_LOCK:
        lead_id = _NEXT_LEAD_ID
        _NEXT_LEAD_ID += 1
        _MEM_LEADS.insert(
            0,
            {
                "id": lead_id,
                "name": payload.full_name.strip(),
                "phone": payload.phone.strip(),
                "email": payload.email.strip().lower(),
                "propertyType": payload.service_type.strip(),
                "city": "Bat Yam",
                "source": "quote-form",
                "message": payload.notes.strip() if payload.notes else "",
                "status": "New",
                "condition": "Call Now — First Outreach",
                "monthly_value": 0,
                "start_date": "",
                "initial_expense": 0,
                "monthly_expense_min": 0,
                "monthly_expense_max": 0,
                "deduction": 0,
                "expense_reason": "",
                "created_at": created_at,
            },
        )
    return {"id": lead_id, "created_at": created_at}


@app.get("/api/leads")
def get_leads(_admin: str = Depends(require_admin)):
    with _MEM_LOCK:
        return [dict(row) for row in _MEM_LEADS]


@app.post("/api/leads", status_code=status.HTTP_201_CREATED)
def create_lead(payload: LeadCreateBody):
    global _NEXT_LEAD_ID
    created_at = _iso(_now())
    with _MEM_LOCK:
        lead_id = _NEXT_LEAD_ID
        _NEXT_LEAD_ID += 1
        row = {
            "id": lead_id,
            "name": payload.name.strip(),
            "phone": payload.phone.strip(),
            "email": (payload.email or "").strip().lower(),
            "propertyType": (payload.propertyType or "Commercial Office").strip(),
            "city": (payload.city or "Bat Yam").strip(),
            "source": (payload.source or "mk-clean-web").strip(),
            "message": (payload.message or "").strip(),
            "status": "New",
            "condition": "Call Now — First Outreach",
            "monthly_value": 0,
            "start_date": "",
            "initial_expense": 0,
            "monthly_expense_min": 0,
            "monthly_expense_max": 0,
            "deduction": 0,
            "expense_reason": "",
            "created_at": created_at,
        }
        _MEM_LEADS.insert(0, row)
    return {"lead_id": lead_id}


@app.patch("/api/leads/{lead_id}")
def patch_lead(lead_id: int, payload: LeadPatch, _admin: str = Depends(require_admin)):
    updates = payload.model_dump(exclude_none=True)
    with _MEM_LOCK:
        for row in _MEM_LEADS:
            if row["id"] == lead_id:
                row.update(updates)
                return dict(row)
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")


@app.delete("/api/leads/{lead_id}")
def delete_lead(lead_id: int, _admin: str = Depends(require_admin)):
    with _MEM_LOCK:
        for i, row in enumerate(_MEM_LEADS):
            if row["id"] == lead_id:
                _MEM_LEADS.pop(i)
                return {"deleted": lead_id}
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")


@app.get("/api/finance/settings")
def get_finance_settings(_admin: str = Depends(require_admin)):
    with _MEM_LOCK:
        return dict(_MEM_FINANCE)


@app.put("/api/finance/settings")
def put_finance_settings(payload: FinanceSettingsUpdate, _admin: str = Depends(require_admin)):
    with _MEM_LOCK:
        _MEM_FINANCE.update(payload.model_dump())
        return dict(_MEM_FINANCE)