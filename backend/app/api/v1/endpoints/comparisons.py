from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.endpoints.auth import require_roles
from app.db.session import get_db
from app.models.compliance import RegulatoryChange
from app.models.document import DocumentChunk, DocumentVersion
from app.models.user import User
from app.services.comparison.diff_engine import compute_text_diff, summarize_regulatory_changes

router = APIRouter()


class CompareRequest(BaseModel):
    previous_version_id: int
    updated_version_id: int


def _get_version_full_text(db: Session, version_id: int) -> str:
    chunks = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.version_id == version_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .all()
    )
    return "\n".join(c.content for c in chunks)


@router.post("/compare")
def compare_document_versions(
    payload: CompareRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("analyst", "admin")),
):
    prev_ver = db.query(DocumentVersion).filter(DocumentVersion.id == payload.previous_version_id).first()
    upd_ver = db.query(DocumentVersion).filter(DocumentVersion.id == payload.updated_version_id).first()

    if not prev_ver or not upd_ver:
        raise HTTPException(status_code=404, detail="One or both document versions were not found.")

    prev_text = _get_version_full_text(db, prev_ver.id)
    upd_text = _get_version_full_text(db, upd_ver.id)

    changes = compute_text_diff(prev_text, upd_text)
    summary = summarize_regulatory_changes(
        f"{prev_ver.document.title} (v{prev_ver.version_number})",
        f"{upd_ver.document.title} (v{upd_ver.version_number})",
        changes,
    )

    for c in changes:
        db.add(
            RegulatoryChange(
                previous_version_id=prev_ver.id,
                updated_version_id=upd_ver.id,
                change_type=c["change_type"],
                previous_text=c["previous_text"],
                updated_text=c["updated_text"],
                ai_impact_summary=summary,
                status="pending_review",
            )
        )
    db.commit()

    return {
        "previous_version": {"id": prev_ver.id, "title": prev_ver.document.title, "version": prev_ver.version_number},
        "updated_version": {"id": upd_ver.id, "title": upd_ver.document.title, "version": upd_ver.version_number},
        "summary": summary,
        "total_changes": len(changes),
        "changes": changes,
    }
