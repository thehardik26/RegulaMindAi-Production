from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.endpoints.auth import require_roles
from app.db.session import get_db
from app.models.compliance import ComplianceAssessment, ComplianceGap
from app.models.document import DocumentChunk, DocumentVersion
from app.models.user import User
from app.services.compliance.gap_analyzer import analyze_compliance_gaps

router = APIRouter()


class GapAnalysisRequest(BaseModel):
    title: str
    regulatory_version_id: int
    internal_policy_version_id: int


class GapStatusUpdate(BaseModel):
    analyst_status: str  # potential, confirmed, rejected, amended


def _get_text(db: Session, version_id: int) -> str:
    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.version_id == version_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )
    return "\n".join(c.content for c in chunks)


@router.post("/assess")
def run_gap_assessment(
    payload: GapAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("analyst", "admin")),
):
    reg_ver = db.query(DocumentVersion).filter(DocumentVersion.id == payload.regulatory_version_id).first()
    int_ver = db.query(DocumentVersion).filter(DocumentVersion.id == payload.internal_policy_version_id).first()

    if not reg_ver or not int_ver:
        raise HTTPException(status_code=404, detail="One or both document versions were not found.")

    reg_text = _get_text(db, reg_ver.id)
    int_text = _get_text(db, int_ver.id)

    findings = analyze_compliance_gaps(
        f"{reg_ver.document.title} (v{reg_ver.version_number})",
        reg_text,
        f"{int_ver.document.title} (v{int_ver.version_number})",
        int_text,
    )

    assessment = ComplianceAssessment(
        title=payload.title.strip(),
        regulatory_version_id=reg_ver.id,
        internal_policy_version_id=int_ver.id,
        created_by_id=current_user.id,
        status="in_review",
    )
    db.add(assessment)
    db.flush()

    created_gaps = []
    for f in findings:
        gap = ComplianceGap(
            assessment_id=assessment.id,
            requirement_summary=f.get("requirement_summary", ""),
            internal_control_summary=f.get("internal_control_summary", ""),
            ai_finding=f.get("ai_finding", ""),
            analyst_status="potential",
        )
        db.add(gap)
        db.flush()
        created_gaps.append({
            "id": gap.id,
            "requirement_summary": gap.requirement_summary,
            "internal_control_summary": gap.internal_control_summary,
            "ai_finding": gap.ai_finding,
            "analyst_status": gap.analyst_status,
        })

    db.commit()
    return {
        "assessment_id": assessment.id,
        "title": assessment.title,
        "status": assessment.status,
        "gaps": created_gaps,
    }


@router.patch("/gaps/{gap_id}/status")
def update_gap_status(
    gap_id: int,
    payload: GapStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("analyst", "admin")),
):
    if payload.analyst_status not in {"potential", "confirmed", "rejected", "amended"}:
        raise HTTPException(status_code=400, detail="Invalid analyst status.")

    gap = db.query(ComplianceGap).filter(ComplianceGap.id == gap_id).first()
    if not gap:
        raise HTTPException(status_code=404, detail="Gap finding not found.")

    gap.analyst_status = payload.analyst_status
    db.commit()
    return {"id": gap.id, "analyst_status": gap.analyst_status}
