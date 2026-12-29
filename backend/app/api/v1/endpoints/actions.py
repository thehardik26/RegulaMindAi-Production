from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.endpoints.auth import get_current_user, require_roles
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.compliance import ComplianceAction, ComplianceGap
from app.models.user import User

router = APIRouter()


class ActionCreateRequest(BaseModel):
    gap_id: int
    title: str
    description: str | None = None
    assigned_to_id: int | None = None
    due_date: date | None = None


class ActionStatusUpdate(BaseModel):
    status: str  # open, in_progress, resolved


@router.get("/")
def list_actions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    actions = db.query(ComplianceAction).order_by(ComplianceAction.created_at.desc()).all()
    return [
        {
            "id": a.id,
            "gap_id": a.gap_id,
            "title": a.title,
            "description": a.description,
            "assigned_to_id": a.assigned_to_id,
            "due_date": str(a.due_date) if a.due_date else None,
            "status": a.status,
            "created_at": a.created_at.isoformat(),
        }
        for a in actions
    ]


@router.post("/")
def create_action(
    payload: ActionCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("analyst", "admin")),
):
    gap = db.query(ComplianceGap).filter(ComplianceGap.id == payload.gap_id).first()
    if not gap:
        raise HTTPException(status_code=404, detail="Compliance gap not found.")

    action = ComplianceAction(
        gap_id=payload.gap_id,
        title=payload.title.strip(),
        description=payload.description,
        assigned_to_id=payload.assigned_to_id,
        due_date=payload.due_date,
        status="open",
    )
    db.add(action)
    db.flush()

    db.add(
        AuditLog(
            user_id=current_user.id,
            action="create_compliance_action",
            entity_type="action",
            entity_id=str(action.id),
            details=f"Created remediation task '{action.title}' for gap #{gap.id}",
        )
    )
    db.commit()
    db.refresh(action)
    return {"id": action.id, "title": action.title, "status": action.status}


@router.patch("/{action_id}/status")
def update_action_status(
    action_id: int,
    payload: ActionStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("analyst", "admin")),
):
    if payload.status not in {"open", "in_progress", "resolved"}:
        raise HTTPException(status_code=400, detail="Invalid status.")

    action = db.query(ComplianceAction).filter(ComplianceAction.id == action_id).first()
    if not action:
        raise HTTPException(status_code=404, detail="Action not found.")

    action.status = payload.status
    db.add(
        AuditLog(
            user_id=current_user.id,
            action="update_action_status",
            entity_type="action",
            entity_id=str(action.id),
            details=f"Updated status to '{payload.status}'",
        )
    )
    db.commit()
    return {"id": action.id, "status": action.status}
