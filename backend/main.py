import csv
import os
import secrets
import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    import psycopg
    from psycopg.rows import dict_row
except ImportError:
    psycopg = None
    dict_row = None

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "leads.db"
CSV_PATH = BASE_DIR / "leads_log.csv"
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

ALLOWED_CITIES = {
    "Bat Yam",
    "Rishon LeZion",
    "Rehovot",
    "Holon",
    "Yavne",
    "Nes Tziona",
    "Tel Aviv",
    "Ramat Gan",
}

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

StatusType = Literal[
    "New",
    "Did Call",
    "Walkthrough",
    "Walkthroughs Done",
    "Deal Failed (After Walkthrough)",
    "Won",
    "Lost",
]

DEFAULT_FINANCE_SETTINGS = {
    "monthly_net_goal": 15000.0,
    "fixed_monthly_expense": 0.0,
    "yearly_net_goal": 180000.0,
}


def uses_postgres() -> bool:
    return bool(DATABASE_URL) and psycopg is not None


def get_pg_conn():
    if psycopg is None or dict_row is None:
        raise RuntimeError(
            "psycopg is not installed. Install psycopg[binary] to use DATABASE_URL."
        )
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def verify_admin(x_admin_key: Optional[str] = Header(default=None)) -> None:
    expected = os.getenv("ADMIN_SECRET_KEY", "")
    if not expected:
        raise HTTPException(
            status_code=500,
            detail="ADMIN_SECRET_KEY is not configured on the server.",
        )
    if not x_admin_key or not secrets.compare_digest(
        x_admin_key.encode("utf-8"), expected.encode("utf-8")
    ):
        raise HTTPException(status_code=401, detail="Unauthorized")


class LeadIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    phone: str = Field(..., min_length=5, max_length=40)
    email: Optional[str] = Field(default="", max_length=120)
    propertyType: str = Field(..., min_length=1, max_length=100)
    city: str = Field(..., min_length=1, max_length=80)
    message: Optional[str] = Field(default="", max_length=1500)
    source: Optional[str] = Field(default="mk-clean-web", max_length=80)
    submittedAt: Optional[str] = None


class LeadUpdate(BaseModel):
    status: Optional[StatusType] = None
    condition: Optional[str] = Field(default=None, max_length=140)
    monthly_value: Optional[float] = Field(default=None, ge=0)
    message: Optional[str] = Field(default=None, max_length=1500)
    created_at: Optional[str] = Field(default=None, max_length=80)
    start_date: Optional[str] = Field(default=None, max_length=80)
    source: Optional[str] = Field(default=None, max_length=120)
    initial_expense: Optional[float] = Field(default=None, ge=0)
    monthly_expense_min: Optional[float] = Field(default=None, ge=0)
    monthly_expense_max: Optional[float] = Field(default=None, ge=0)
    deduction: Optional[float] = Field(default=None, ge=0)
    expense_reason: Optional[str] = Field(default=None, max_length=500)


class FinanceSettingsIn(BaseModel):
    monthly_net_goal: float = Field(..., ge=0)
    fixed_monthly_expense: float = Field(..., ge=0)
    yearly_net_goal: float = Field(..., ge=0)


def init_db() -> None:
    if uses_postgres():
        with get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS leads (
                        id SERIAL PRIMARY KEY,
                        created_at TEXT NOT NULL,
                        name TEXT NOT NULL,
                        phone TEXT NOT NULL,
                        email TEXT,
                        property_type TEXT NOT NULL,
                        city TEXT NOT NULL,
                        in_service_area INTEGER NOT NULL,
                        message TEXT,
                        source TEXT,
                        status TEXT NOT NULL DEFAULT 'New',
                        "condition" TEXT NOT NULL DEFAULT 'Call Now — First Outreach',
                        monthly_value DOUBLE PRECISION NOT NULL DEFAULT 0,
                        start_date TEXT NOT NULL DEFAULT '',
                        initial_expense DOUBLE PRECISION NOT NULL DEFAULT 0,
                        monthly_expense_min DOUBLE PRECISION NOT NULL DEFAULT 0,
                        monthly_expense_max DOUBLE PRECISION NOT NULL DEFAULT 0,
                        deduction DOUBLE PRECISION NOT NULL DEFAULT 0,
                        expense_reason TEXT NOT NULL DEFAULT ''
                    )
                    """
                )
                for alter_sql in [
                    """ALTER TABLE leads ADD COLUMN IF NOT EXISTS "condition" TEXT NOT NULL DEFAULT 'Call Now — First Outreach'""",
                    "ALTER TABLE leads ADD COLUMN IF NOT EXISTS start_date TEXT NOT NULL DEFAULT ''",
                    "ALTER TABLE leads ADD COLUMN IF NOT EXISTS initial_expense DOUBLE PRECISION NOT NULL DEFAULT 0",
                    "ALTER TABLE leads ADD COLUMN IF NOT EXISTS monthly_expense_min DOUBLE PRECISION NOT NULL DEFAULT 0",
                    "ALTER TABLE leads ADD COLUMN IF NOT EXISTS monthly_expense_max DOUBLE PRECISION NOT NULL DEFAULT 0",
                    "ALTER TABLE leads ADD COLUMN IF NOT EXISTS deduction DOUBLE PRECISION NOT NULL DEFAULT 0",
                    "ALTER TABLE leads ADD COLUMN IF NOT EXISTS expense_reason TEXT NOT NULL DEFAULT ''",
                ]:
                    cur.execute(alter_sql)

                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS finance_settings (
                        id INTEGER PRIMARY KEY,
                        monthly_net_goal DOUBLE PRECISION NOT NULL DEFAULT 15000,
                        fixed_monthly_expense DOUBLE PRECISION NOT NULL DEFAULT 0,
                        yearly_net_goal DOUBLE PRECISION NOT NULL DEFAULT 180000
                    )
                    """
                )
                cur.execute(
                    """
                    INSERT INTO finance_settings (id, monthly_net_goal, fixed_monthly_expense, yearly_net_goal)
                    VALUES (1, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (
                        DEFAULT_FINANCE_SETTINGS["monthly_net_goal"],
                        DEFAULT_FINANCE_SETTINGS["fixed_monthly_expense"],
                        DEFAULT_FINANCE_SETTINGS["yearly_net_goal"],
                    ),
                )
            conn.commit()
        return

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS leads (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT,
                property_type TEXT NOT NULL,
                city TEXT NOT NULL,
                in_service_area INTEGER NOT NULL,
                message TEXT,
                source TEXT,
                status TEXT NOT NULL DEFAULT 'New',
                "condition" TEXT NOT NULL DEFAULT 'Call Now — First Outreach',
                monthly_value REAL NOT NULL DEFAULT 0,
                start_date TEXT NOT NULL DEFAULT '',
                initial_expense REAL NOT NULL DEFAULT 0,
                monthly_expense_min REAL NOT NULL DEFAULT 0,
                monthly_expense_max REAL NOT NULL DEFAULT 0,
                deduction REAL NOT NULL DEFAULT 0,
                expense_reason TEXT NOT NULL DEFAULT ''
            )
            """
        )
        cols = {
            row[1]
            for row in conn.execute("PRAGMA table_info(leads)").fetchall()
        }
        migrations = {
            "status": "ALTER TABLE leads ADD COLUMN status TEXT NOT NULL DEFAULT 'New'",
            "condition": """ALTER TABLE leads ADD COLUMN "condition" TEXT NOT NULL DEFAULT 'Call Now — First Outreach'""",
            "monthly_value": "ALTER TABLE leads ADD COLUMN monthly_value REAL NOT NULL DEFAULT 0",
            "start_date": "ALTER TABLE leads ADD COLUMN start_date TEXT NOT NULL DEFAULT ''",
            "initial_expense": "ALTER TABLE leads ADD COLUMN initial_expense REAL NOT NULL DEFAULT 0",
            "monthly_expense_min": "ALTER TABLE leads ADD COLUMN monthly_expense_min REAL NOT NULL DEFAULT 0",
            "monthly_expense_max": "ALTER TABLE leads ADD COLUMN monthly_expense_max REAL NOT NULL DEFAULT 0",
            "deduction": "ALTER TABLE leads ADD COLUMN deduction REAL NOT NULL DEFAULT 0",
            "expense_reason": "ALTER TABLE leads ADD COLUMN expense_reason TEXT NOT NULL DEFAULT ''",
        }
        for col_name, sql in migrations.items():
            if col_name not in cols:
                conn.execute(sql)

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS finance_settings (
                id INTEGER PRIMARY KEY,
                monthly_net_goal REAL NOT NULL DEFAULT 15000,
                fixed_monthly_expense REAL NOT NULL DEFAULT 0,
                yearly_net_goal REAL NOT NULL DEFAULT 180000
            )
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO finance_settings (id, monthly_net_goal, fixed_monthly_expense, yearly_net_goal)
            VALUES (1, ?, ?, ?)
            """,
            (
                DEFAULT_FINANCE_SETTINGS["monthly_net_goal"],
                DEFAULT_FINANCE_SETTINGS["fixed_monthly_expense"],
                DEFAULT_FINANCE_SETTINGS["yearly_net_goal"],
            ),
        )
        conn.commit()


def append_csv(row: dict) -> None:
    if uses_postgres():
        return
    file_exists = CSV_PATH.exists()
    fieldnames = [
        "id",
        "created_at",
        "name",
        "phone",
        "email",
        "property_type",
        "city",
        "in_service_area",
        "message",
        "source",
    ]
    with open(CSV_PATH, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        if not file_exists:
            writer.writeheader()
        writer.writerow(row)


async def notify_telegram(
    client: httpx.AsyncClient, lead_id: int, lead: LeadIn, in_area: bool
) -> None:
    token = os.getenv("TELEGRAM_BOT_TOKEN")
    chat_id = os.getenv("TELEGRAM_CHAT_ID")
    if not token or not chat_id:
        return

    zone_label = "In Zone" if in_area else "Outside Core Zone"
    text = (
        f"New MK Clean Lead #{lead_id} ({zone_label})\n"
        f"Source: {lead.source or 'mk-clean-web'}\n"
        f"Name: {lead.name}\n"
        f"Phone: {lead.phone}\n"
        f"Property: {lead.propertyType}\n"
        f"City: {lead.city}\n"
        f"Notes: {lead.message or '-'}"
    )

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        await client.post(url, json={"chat_id": chat_id, "text": text})
    except httpx.HTTPError:
        pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    async with httpx.AsyncClient(timeout=8.0) as client:
        app.state.http_client = client
        yield


app = FastAPI(title="MK Clean Automation API", version="0.6.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "storage": "postgres" if uses_postgres() else "sqlite"}


@app.post("/api/leads")
async def create_lead(lead: LeadIn) -> dict:
    try:
        created_at = lead.submittedAt or datetime.now(timezone.utc).isoformat()
        in_area = 1 if lead.city.strip() in ALLOWED_CITIES else 0
        clean_name = lead.name.strip()
        clean_phone = lead.phone.strip()
        clean_email = (lead.email or "").strip()
        clean_prop = lead.propertyType.strip()
        clean_city = lead.city.strip()
        clean_msg = (lead.message or "").strip()
        clean_source = (lead.source or "mk-clean-web").strip()
        default_condition = "Call Now — First Outreach"

        if uses_postgres():
            with get_pg_conn() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO leads (
                            created_at, name, phone, email, property_type,
                            city, in_service_area, message, source, status,
                            "condition", monthly_value, start_date,
                            initial_expense, monthly_expense_min, monthly_expense_max,
                            deduction, expense_reason
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'New', %s, 0, '', 0, 0, 0, 0, '')
                        RETURNING id
                        """,
                        (
                            created_at,
                            clean_name,
                            clean_phone,
                            clean_email,
                            clean_prop,
                            clean_city,
                            in_area,
                            clean_msg,
                            clean_source,
                            default_condition,
                        ),
                    )
                    row = cur.fetchone()
                    lead_id = row["id"]
                conn.commit()
        else:
            with sqlite3.connect(DB_PATH) as conn:
                cursor = conn.execute(
                    """
                    INSERT INTO leads (
                        created_at, name, phone, email, property_type,
                        city, in_service_area, message, source, status,
                        "condition", monthly_value, start_date,
                        initial_expense, monthly_expense_min, monthly_expense_max,
                        deduction, expense_reason
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?, 0, '', 0, 0, 0, 0, '')
                    """,
                    (
                        created_at,
                        clean_name,
                        clean_phone,
                        clean_email,
                        clean_prop,
                        clean_city,
                        in_area,
                        clean_msg,
                        clean_source,
                        default_condition,
                    ),
                )
                conn.commit()
                lead_id = cursor.lastrowid

            append_csv(
                {
                    "id": lead_id,
                    "created_at": created_at,
                    "name": clean_name,
                    "phone": clean_phone,
                    "email": clean_email,
                    "property_type": clean_prop,
                    "city": clean_city,
                    "in_service_area": in_area,
                    "message": clean_msg,
                    "source": clean_source,
                }
            )

        await notify_telegram(app.state.http_client, lead_id, lead, bool(in_area))
        return {"ok": True, "lead_id": lead_id, "in_service_area": bool(in_area)}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/api/leads", dependencies=[Depends(verify_admin)])
def list_leads() -> list[dict]:
    if uses_postgres():
        with get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT * FROM leads ORDER BY id DESC")
                return cur.fetchall()

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT * FROM leads ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]


@app.patch("/api/leads/{lead_id}", dependencies=[Depends(verify_admin)])
def update_lead(lead_id: int, patch: LeadUpdate) -> dict:
    fields = []
    if patch.status is not None:
        fields.append(("status", patch.status))
    if patch.condition is not None:
        fields.append(('"condition"', patch.condition))
    if patch.monthly_value is not None:
        fields.append(("monthly_value", patch.monthly_value))
    if patch.message is not None:
        fields.append(("message", patch.message.strip()))
    if patch.created_at is not None:
        fields.append(("created_at", patch.created_at.strip()))
    if patch.start_date is not None:
        fields.append(("start_date", patch.start_date.strip()))
    if patch.source is not None:
        fields.append(("source", patch.source.strip()))
    if patch.initial_expense is not None:
        fields.append(("initial_expense", patch.initial_expense))
    if patch.monthly_expense_min is not None:
        fields.append(("monthly_expense_min", patch.monthly_expense_min))
    if patch.monthly_expense_max is not None:
        fields.append(("monthly_expense_max", patch.monthly_expense_max))
    if patch.deduction is not None:
        fields.append(("deduction", patch.deduction))
    if patch.expense_reason is not None:
        fields.append(("expense_reason", patch.expense_reason.strip()))

    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update.")

    if uses_postgres():
        set_clause = ", ".join(f"{col} = %s" for col, _ in fields)
        values = [val for _, val in fields] + [lead_id]
        with get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"UPDATE leads SET {set_clause} WHERE id = %s",
                    values,
                )
                updated = cur.rowcount
            conn.commit()
        if updated == 0:
            raise HTTPException(status_code=404, detail="Lead not found.")
        return {"ok": True}

    set_clause = ", ".join(f"{col} = ?" for col, _ in fields)
    values = [val for _, val in fields] + [lead_id]
    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute(
            f"UPDATE leads SET {set_clause} WHERE id = ?",
            values,
        )
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Lead not found.")

    return {"ok": True}


@app.delete("/api/leads/{lead_id}", dependencies=[Depends(verify_admin)])
def delete_lead(lead_id: int) -> dict:
    if uses_postgres():
        with get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM leads WHERE id = %s", (lead_id,))
                deleted = cur.rowcount
            conn.commit()
        if deleted == 0:
            raise HTTPException(status_code=404, detail="Lead not found.")
        return {"ok": True, "deleted_id": lead_id}

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.execute("DELETE FROM leads WHERE id = ?", (lead_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Lead not found.")

    return {"ok": True, "deleted_id": lead_id}


@app.get("/api/finance/settings", dependencies=[Depends(verify_admin)])
def get_finance_settings() -> dict:
    if uses_postgres():
        with get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT monthly_net_goal, fixed_monthly_expense, yearly_net_goal FROM finance_settings WHERE id = 1"
                )
                row = cur.fetchone()
                return dict(row) if row else dict(DEFAULT_FINANCE_SETTINGS)

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT monthly_net_goal, fixed_monthly_expense, yearly_net_goal FROM finance_settings WHERE id = 1"
        ).fetchone()
        return dict(row) if row else dict(DEFAULT_FINANCE_SETTINGS)


@app.put("/api/finance/settings", dependencies=[Depends(verify_admin)])
def update_finance_settings(settings: FinanceSettingsIn) -> dict:
    if uses_postgres():
        with get_pg_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO finance_settings (id, monthly_net_goal, fixed_monthly_expense, yearly_net_goal)
                    VALUES (1, %s, %s, %s)
                    ON CONFLICT (id) DO UPDATE SET
                        monthly_net_goal = EXCLUDED.monthly_net_goal,
                        fixed_monthly_expense = EXCLUDED.fixed_monthly_expense,
                        yearly_net_goal = EXCLUDED.yearly_net_goal
                    """,
                    (
                        settings.monthly_net_goal,
                        settings.fixed_monthly_expense,
                        settings.yearly_net_goal,
                    ),
                )
            conn.commit()
    else:
        with sqlite3.connect(DB_PATH) as conn:
            conn.execute(
                """
                INSERT INTO finance_settings (id, monthly_net_goal, fixed_monthly_expense, yearly_net_goal)
                VALUES (1, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    monthly_net_goal = excluded.monthly_net_goal,
                    fixed_monthly_expense = excluded.fixed_monthly_expense,
                    yearly_net_goal = excluded.yearly_net_goal
                """,
                (
                    settings.monthly_net_goal,
                    settings.fixed_monthly_expense,
                    settings.yearly_net_goal,
                ),
            )
            conn.commit()

    return {
        "ok": True,
        "monthly_net_goal": settings.monthly_net_goal,
        "fixed_monthly_expense": settings.fixed_monthly_expense,
        "yearly_net_goal": settings.yearly_net_goal,
    }