from datetime import datetime

from sqlalchemy import Column, Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.session import Base


class RegulatoryChange(Base):
    __tablename__ = "regulatory_changes"

    id = Column(Integer, primary_key=True, index=True)
    previous_version_id = Column(Integer, ForeignKey("document_versions.id"), nullable=False)
    updated_version_id = Column(Integer, ForeignKey("document_versions.id"), nullable=False)
    section_ref = Column(String(150), nullable=True)
    change_type = Column(String(50), nullable=False)
    previous_text = Column(Text, nullable=True)
    updated_text = Column(Text, nullable=True)
    ai_impact_summary = Column(Text, nullable=True)
    status = Column(String(50), default="pending_review")
    created_at = Column(DateTime, default=datetime.utcnow)


class ComplianceAssessment(Base):
    __tablename__ = "compliance_assessments"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    regulatory_version_id = Column(Integer, ForeignKey("document_versions.id"), nullable=False)
    internal_policy_version_id = Column(Integer, ForeignKey("document_versions.id"), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), default="draft")
    created_at = Column(DateTime, default=datetime.utcnow)

    gaps = relationship("ComplianceGap", back_populates="assessment", cascade="all, delete-orphan")


class ComplianceGap(Base):
    __tablename__ = "compliance_gaps"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("compliance_assessments.id", ondelete="CASCADE"), nullable=False)
    requirement_summary = Column(Text, nullable=False)
    internal_control_summary = Column(Text, nullable=True)
    ai_finding = Column(Text, nullable=False)
    analyst_status = Column(String(50), default="potential")
    created_at = Column(DateTime, default=datetime.utcnow)

    assessment = relationship("ComplianceAssessment", back_populates="gaps")
    actions = relationship("ComplianceAction", back_populates="gap", cascade="all, delete-orphan")


class ComplianceAction(Base):
    __tablename__ = "compliance_actions"

    id = Column(Integer, primary_key=True, index=True)
    gap_id = Column(Integer, ForeignKey("compliance_gaps.id", ondelete="CASCADE"), nullable=False)
    assigned_to_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    due_date = Column(Date, nullable=True)
    status = Column(String(50), default="open")
    created_at = Column(DateTime, default=datetime.utcnow)

    gap = relationship("ComplianceGap", back_populates="actions")


class ReviewComment(Base):
    __tablename__ = "review_comments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(Integer, nullable=False)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
