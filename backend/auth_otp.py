import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
import psycopg
from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/api/auth", tags=["admin-auth"])

DATABASE_URL = os.environ["DATABASE_URL"]
OTP_HMAC_SECRET = os.environ["OTP_HMAC_SECRET"].encode("utf-8")
SESSION_COOKIE_NAME = os.getenv("SESSION_COOKIE_NAME", "mk_admin_session")
SESSION_TTL_DAYS = int(os.getenv("SESSION_TTL_DAYS", "7"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
EMAIL_FROM = os.getenv("EMAIL_FROM", "MK-Clean Admin <onboarding@resend.dev>").strip()

OTP_TTL_MINUTES = 10
MAX_OTP_ATTEMPTS = 5
MAX_REQUESTS_PER_HOUR = 5


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _allowed_emails() -> set[str]:
    raw = os.getenv("ADMIN_EMAILS", "")
    return {_normalize_email(e) for e in raw.split(",") if e.strip()}


def _hash_value(value: str) -> str:
    return hmac.new(OTP_HMAC_SECRET, value.encode("utf-8"), hashlib.sha256).hexdigest()


def _send_otp_email(to_email: str, code: str) -> None:
    subject = "Your MK-Clean Admin Login Code"
    text_body = (
        f"Your MK-Clean admin verification code is: {code}\n\n"
        f"It expires in {OTP_TTL_MINUTES} minutes. If you did not request this, ignore this email."
    )

    if not RESEND_API_KEY:
        # Local dev fallback only; set RESEND_API_KEY in production
        print(f"[DEV OTP] {to_email} -> {code}")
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


class RequestOtpBody(BaseModel):
    email: EmailStr


class VerifyOtpBody(BaseModel):
    email: EmailStr
    code: str


@router.post("/request-otp", status_code=status.HTTP_202_ACCEPTED)
def request_otp(body: RequestOtpBody):
    email = _normalize_email(body.email)
    neutral_response = {"message": "If this email is authorized, a verification code has been sent."}

    if email not in _allowed_emails():
        return neutral_response

    now = _now()
    one_hour_ago = now - timedelta(hours=1)
    code = f"{secrets.randbelow(1_000_000):06d}"
    code_hash = _hash_value(f"{email}:{code}")
    expires_at = now + timedelta(minutes=OTP_TTL_MINUTES)

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT COUNT(*) FROM admin_otps
                WHERE email = %s AND created_at >= %s
                """,
                (email, one_hour_ago),
            )
            recent_count = cur.fetchone()[0]
            if recent_count >= MAX_REQUESTS_PER_HOUR:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many code requests. Try again later.",
                )

            # Invalidate prior unused codes for this email
            cur.execute(
                """
                UPDATE admin_otps
                SET used_at = %s
                WHERE email = %s AND used_at IS NULL
                """,
                (now, email),
            )

            cur.execute(
                """
                INSERT INTO admin_otps (email, code_hash, expires_at)
                VALUES (%s, %s, %s)
                """,
                (email, code_hash, expires_at),
            )
        conn.commit()

    _send_otp_email(email, code)
    return neutral_response


@router.post("/verify-otp")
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

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id, code_hash, expires_at, attempts
                FROM admin_otps
                WHERE email = %s AND used_at IS NULL
                ORDER BY created_at DESC
                LIMIT 1
                FOR UPDATE
                """,
                (email,),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired code")

            otp_id, stored_hash, expires_at, attempts = row

            if expires_at <= now:
                cur.execute("UPDATE admin_otps SET used_at = %s WHERE id = %s", (now, otp_id))
                conn.commit()
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Code expired")

            if attempts >= MAX_OTP_ATTEMPTS:
                cur.execute("UPDATE admin_otps SET used_at = %s WHERE id = %s", (now, otp_id))
                conn.commit()
                raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many attempts")

            if not hmac.compare_digest(stored_hash, expected_hash):
                cur.execute(
                    "UPDATE admin_otps SET attempts = attempts + 1 WHERE id = %s",
                    (otp_id,),
                )
                conn.commit()
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid code")

            # Consume OTP and create session
            cur.execute("UPDATE admin_otps SET used_at = %s WHERE id = %s", (now, otp_id))
            cur.execute(
                """
                INSERT INTO admin_sessions (email, token_hash, expires_at)
                VALUES (%s, %s, %s)
                """,
                (email, session_hash, session_expires),
            )
        conn.commit()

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


@router.post("/logout")
def logout(
    response: Response,
    session_token: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
):
    if session_token:
        token_hash = _hash_value(session_token)
        with psycopg.connect(DATABASE_URL) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE admin_sessions
                    SET revoked_at = %s
                    WHERE token_hash = %s AND revoked_at IS NULL
                    """,
                    (_now(), token_hash),
                )
            conn.commit()

    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"authenticated": False}


def require_admin(
    request: Request,
    session_token: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> str:
    if not session_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    token_hash = _hash_value(session_token)
    now = _now()

    with psycopg.connect(DATABASE_URL) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT email, expires_at, revoked_at
                FROM admin_sessions
                WHERE token_hash = %s
                """,
                (token_hash,),
            )
            row = cur.fetchone()

    if not row:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session")

    email, expires_at, revoked_at = row
    if revoked_at is not None or expires_at <= now or email not in _allowed_emails():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired")

    request.state.admin_email = email
    return email


@router.get("/me")
def auth_me(admin_email: str = Depends(require_admin)):
    return {"authenticated": True, "email": admin_email}