from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.v1.endpoints.auth import require_roles
from app.db.session import get_db
from app.models.audit import AuditLog

router = APIRouter()


@router.get("/")
def list_audit_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    _=Depends(require_roles("admin", "analyst")),
):
    logs = (
        db.query(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(min(limit, 200))
        .all()
    )
    return [
        {
            "id": log.id,
            "user_id": log.user_id,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "details": log.details,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]
