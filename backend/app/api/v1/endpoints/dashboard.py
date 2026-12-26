from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.v1.endpoints.auth import get_current_user
from app.db.session import get_db
from app.models.compliance import ComplianceGap, RegulatoryChange
from app.models.document import Document, DocumentVersion
from app.models.user import User

router = APIRouter()


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_documents = db.query(func.count(Document.id)).scalar() or 0
    total_versions = db.query(func.count(DocumentVersion.id)).scalar() or 0
    indexed_versions = (
        db.query(func.count(DocumentVersion.id))
        .filter(DocumentVersion.processing_status == "indexed")
        .scalar()
        or 0
    )
    total_changes = db.query(func.count(RegulatoryChange.id)).scalar() or 0
    total_gaps = db.query(func.count(ComplianceGap.id)).scalar() or 0

    regulator_rows = (
        db.query(Document.regulator, func.count(Document.id))
        .group_by(Document.regulator)
        .all()
    )
    documents_by_regulator = [
        {"name": reg or "Unknown", "count": count} for reg, count in regulator_rows
    ]

    gap_rows = (
        db.query(ComplianceGap.analyst_status, func.count(ComplianceGap.id))
        .group_by(ComplianceGap.analyst_status)
        .all()
    )
    gaps_by_status = [
        {"status": status or "potential", "count": count} for status, count in gap_rows
    ]

    recent_docs = (
        db.query(Document)
        .order_by(Document.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "metrics": {
            "total_documents": total_documents,
            "total_versions": total_versions,
            "indexed_versions": indexed_versions,
            "total_changes": total_changes,
            "total_gaps": total_gaps,
        },
        "documents_by_regulator": documents_by_regulator,
        "gaps_by_status": gaps_by_status,
        "recent_documents": [
            {
                "id": d.id,
                "title": d.title,
                "regulator": d.regulator,
                "document_type": d.document_type,
            }
            for d in recent_docs
        ],
    }
