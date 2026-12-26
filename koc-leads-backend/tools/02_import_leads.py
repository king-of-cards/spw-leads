import os
import re
import sys
import warnings
from datetime import date, datetime, timedelta, timezone

import openpyxl
import pymysql
from dotenv import load_dotenv

warnings.simplefilter("ignore")
IST = timezone(timedelta(hours=5, minutes=30))
SHEETS = {"Sheet1": "sheet1", "Sheet2": "sheet2", "Sheet3": "sheet3"}

SUPABASE_COLUMNS = [
    "created_at", "campaign", "phone", "fullname", "relation", "email", "source",
    "wdate", "bgname", "bgphone", "qty", "budget", "pincode", "prize", "kind",
    "miss", "code", "valid_till", "won_at",
]
EXTRA_COLUMNS = [
    "converted", "amount", "order_id", "remark", "remark_updated_at",
    "agent_id", "branch_id", "executive_id",
]
problems = []


# ---------- small helpers that clean one value ----------

def text(value):
    """Excel stores 9876543210 as 9876543210.0, so remove the .0"""
    if value is None:
        return None
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return str(value).strip() or None


def to_utc(value):
    """Reads both date styles in the sheet and returns UTC."""
    value = text(value)
    if value is None:
        return None
    if re.match(r"\d{4}-\d\d-\d\dT", value):               # 2026-12-21T07:04:32.90052+00:00
        # make the fraction exactly 6 digits so every Python version can read it
        value = re.sub(r"\.(\d+)", lambda m: "." + m.group(1)[:6].ljust(6, "0"), value)
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    else:                                                  # 23-Dec-2026 12:45:12 PM IST
        clean = re.sub(r"\s*IST$", "", value)
        clean = re.sub(r"\s*([ap]m)$", r" \1", clean, flags=re.I)
        for style in ("%d-%b-%Y %I:%M:%S %p", "%d-%b-%Y %I:%M %p", "%d/%m/%y %I:%M %p"):
            try:
                parsed = datetime.strptime(clean, style).replace(tzinfo=IST)
                break
            except ValueError:
                continue
        else:
            raise ValueError(f"cannot read date {value}")
    return parsed.astimezone(timezone.utc).replace(tzinfo=None)


def to_date(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    value = text(value)
    return datetime.strptime(value, "%Y-%m-%d").date() if value else None


def to_number(value):
    value = text(value)
    return float(value.replace(",", "").replace("₹", "")) if value else None


def to_int(value):
    number = to_number(value)
    return int(number) if number is not None else None


def phone_key(phone):
    return re.sub(r"\D", "", phone)[-10:]


# ---------- read the Excel file ----------

def read_leads(path):
    book = openpyxl.load_workbook(path, data_only=True)
    leads = []
    for tab, lead_type in SHEETS.items():
        rows = book[tab].iter_rows(values_only=True)
        # "Order id " has a space at the end, so trim and lower every header
        headers = [str(h).strip().lower() if h else "" for h in next(rows)]
        for number, values in enumerate(rows, start=2):
            row = dict(zip(headers, values))
            where = f"{tab} row {number}"
            if not text(row.get("phone")):
                if any(text(v) for v in values):
                    problems.append(f"{where}: no phone number, row skipped")
                continue

            def read(column, cleaner):
                try:
                    return cleaner(row.get(column))
                except (ValueError, TypeError):
                    problems.append(f"{where}: {column} could not be read, left empty")
                    return None

            lead = {c: text(row.get(c)) for c in SUPABASE_COLUMNS}
            lead["created_at"] = read("created_at", to_utc)
            lead["valid_till"] = read("valid_till", to_utc)
            lead["won_at"] = read("won_at", to_utc)
            lead["wdate"] = read("wdate", to_date)
            lead["qty"] = read("qty", to_int)
            miss = lead["miss"]
            lead["miss"] = None if miss is None else miss.lower() == "true"
            if lead["created_at"] is None:
                problems.append(f"{where}: no created_at, row skipped")
                continue

            converted = (text(row.get("converted")) or "").lower() or None
            if converted not in (None, "yes", "no", "already converted"):
                problems.append(f"{where}: converted is '{converted}', left empty")
                converted = None
            order_id = text(row.get("order id"))
            if order_id and not re.search(r"[A-Za-z0-9]", order_id):
                problems.append(f"{where}: order ID has only dots or symbols, left empty")
                order_id = None

            lead.update(
                lead_type=lead_type,
                phone_clean=phone_key(lead["phone"]),
                converted=converted,
                amount=read("amount", to_number),
                order_id=order_id,
                remark=text(row.get("remark")),
                remark_updated_at=read("remark updated at", to_utc),
                agent_name=text(row.get("agent")),
                branch_name=text(row.get("branch")),
                executive_name=text(row.get("executive name")),
            )
            leads.append(lead)
    return leads


# ---------- save to MySQL ----------

def connect():
    load_dotenv()
    return pymysql.connect(
        host=os.environ["DB_HOST"],
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.getenv("DB_NAME", "koc_leads"),
        charset="utf8mb4",
        autocommit=False,
    )


def get_user(cur, cache, name, role, branch_id=None, branch_name=""):
    """Finds the user, or creates one without a password. Admin sets the password later."""
    username = name.lower().replace(" ", "")
    if role == "store":                       # the same name can exist in two stores
        username += "." + branch_name.lower().replace(" ", "")
    if username not in cache:
        cur.execute("SELECT id FROM users WHERE username = %s", (username,))
        found = cur.fetchone()
        if found:
            cache[username] = found[0]
        else:
            cur.execute(
                "INSERT INTO users (username, full_name, password_hash, role, branch_id, gets_new_leads)"
                " VALUES (%s, %s, '!', %s, %s, %s)",
                (username, name.title(), role, branch_id, role == "chat"),
            )
            cache[username] = cur.lastrowid
    return cache[username]


def save(leads):
    db = connect()
    added = updated = skipped = 0
    try:
        with db.cursor() as cur:
            cur.execute("SELECT name, id FROM branches")
            branches = dict(cur.fetchall())
            users = {}
            for lead in leads:
                branch = lead.pop("branch_name")
                agent = lead.pop("agent_name")
                executive = lead.pop("executive_name")
                lead["branch_id"] = branches[branch] if branch else None
                lead["agent_id"] = get_user(cur, users, agent, "chat") if agent else None
                lead["executive_id"] = (
                    get_user(cur, users, executive, "store", lead["branch_id"], branch)
                    if executive and branch else None
                )

                cur.execute("SELECT id FROM leads WHERE phone_clean = %s", (lead["phone_clean"],))
                found = cur.fetchone()
                if not found:
                    columns = ["lead_type", "phone_clean"] + SUPABASE_COLUMNS + EXTRA_COLUMNS
                    marks = ", ".join(["%s"] * len(columns))
                    cur.execute(
                        f"INSERT INTO leads ({', '.join(columns)}) VALUES ({marks})",
                        [lead[c] for c in columns],
                    )
                    added += 1
                    continue

                cur.execute("SELECT 1 FROM lead_history WHERE lead_id = %s LIMIT 1", (found[0],))
                if cur.fetchone():
                    skipped += 1
                    continue
                # an empty cell means no change, so it never erases a saved value
                changes = {c: lead[c] for c in EXTRA_COLUMNS if lead[c] is not None}
                if changes:
                    sets = ", ".join(f"{c} = %s" for c in changes)
                    cur.execute(f"UPDATE leads SET {sets} WHERE id = %s", [*changes.values(), found[0]])
                updated += 1
        db.commit()                           # save everything together
    except Exception:
        db.rollback()                         # or save nothing at all
        raise
    finally:
        db.close()
    print(f"\nSaved. New: {added}, already there: {updated}, skipped (edited in app): {skipped}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    all_leads = read_leads(sys.argv[1])
    for lead_type in SHEETS.values():
        print(lead_type, sum(l["lead_type"] == lead_type for l in all_leads), "leads")
    print(f"\n{len(problems)} things to check:")
    for problem in problems:
        print(" -", problem)
    if "--save" in sys.argv:
        save(all_leads)
    else:
        print("\nNothing saved. Add --save to save these leads in MySQL.")