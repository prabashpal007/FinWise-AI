import hashlib
import os
import httpx
from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import or_, select
from app.api.ledger import DB, Identity
from app.core.db import Base, MODE
from app.models.core import DeletedIdentity
from app.services.finance import lock_owner

router = APIRouter(tags=["Privacy"])


@router.get("/account/export")
def export_account(db: DB, user: Identity):
    """Traverse owned records and their child rows, never guardian-linked student ledgers."""
    result = {}
    owned_ids = {}
    for table in Base.metadata.sorted_tables:
        checks = []
        if table.name == "profiles":
            checks = [table.c.id == user.id]
        elif "user_id" in table.c:
            checks = [table.c.user_id == user.id]
        elif table.name == "guardian_links":
            checks = [
                or_(table.c.student_id == user.id, table.c.guardian_id == user.id)
            ]
        else:
            for column in table.columns:
                for fk in column.foreign_keys:
                    parent = fk.column.table.name
                    if parent != "profiles" and owned_ids.get(parent):
                        checks.append(column.in_(owned_ids[parent]))
        if checks:
            rows = [
                {k: v for k, v in row.items() if k not in {"code_hash", "token_hash"}}
                for row in db.execute(select(table).where(or_(*checks))).mappings()
            ]
            result[table.name] = rows
            owned_ids[table.name] = [r["id"] for r in rows if "id" in r]
    return {"version": 1, "data": result}


@router.delete("/account", status_code=204)
def delete_account(db: DB, user: Identity, confirm: bool = False):
    if not confirm:
        raise HTTPException(422, "Confirm permanent deletion")
    lock_owner(db, user.id)
    if MODE == "production":
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        if not key:
            raise HTTPException(
                503, "Identity deletion requires the configured server credential"
            )
        url = os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1/admin/users/" + user.id
        try:
            result = httpx.delete(
                url,
                headers={"apikey": key, "Authorization": "Bearer " + key},
                timeout=7,
            )
        except httpx.RequestError:
            raise HTTPException(
                503, "Identity service unavailable. Retry deletion."
            ) from None
        if result.status_code != 404 and not result.is_success:
            raise HTTPException(
                503, "Identity deletion could not finish. Retry deletion."
            )
        # A previously issued valid JWT cannot recreate its deleted account.
        db.add(DeletedIdentity(digest=hashlib.sha256(user.id.encode()).hexdigest()))
    db.delete(user)
    db.flush()
    return Response(status_code=204)
