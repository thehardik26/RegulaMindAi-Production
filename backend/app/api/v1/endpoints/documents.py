import hashlib
import re
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.v1.endpoints.auth import get_current_user, require_roles
from app.core.config import settings
from app.db.session import get_db
from app.models.document import Document, DocumentChunk, DocumentVersion, EmbeddingRecord
from app.models.user import User
from app.services.embeddings.embedder import EMBEDDING_MODEL_NAME, embed_and_store_chunks
from app.services.ingestion.chunker import chunk_pages
from app.services.ingestion.extractor import extract_document_pages

router = APIRouter()
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_UPLOAD_BYTES = 20 * 1024 * 1024  # 20 MB


def _sanitize_filename(raw_name: str | None) -> str:
    normalized = (raw_name or "").replace("\\", "/")
    base = Path(normalized).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    if not cleaned:
        raise HTTPException(status_code=400, detail="Invalid filename.")
    return cleaned


def _validate_file_signature(ext: str, content: bytes) -> bool:
    if ext == ".pdf":
        return content.startswith(b"%PDF-")
    if ext == ".docx":
        return content.startswith(b"PK\x03\x04")
    return False


@router.post("/upload")
def upload_and_index_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    regulator: str = Form("Internal"),
    document_type: str = Form("Policy"),
    version_number: str = Form("v1.0"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("analyst", "admin")),
):
    safe_name = _sanitize_filename(file.filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in {".pdf", ".docx"}:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported.")

    file_bytes = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds maximum allowed size of 20 MB.")
    if not _validate_file_signature(ext, file_bytes):
        raise HTTPException(status_code=400, detail="File content does not match its extension.")

    file_hash = hashlib.sha256(file_bytes).hexdigest()

    existing = db.query(DocumentVersion).filter(DocumentVersion.file_hash == file_hash).first()
    if existing:
        raise HTTPException(status_code=409, detail="This exact document version is already indexed.")

    saved_path = (UPLOAD_DIR / f"{file_hash[:12]}_{safe_name}").resolve()
    if UPLOAD_DIR.resolve() not in saved_path.parents:
        raise HTTPException(status_code=400, detail="Invalid upload path.")
    saved_path.write_bytes(file_bytes)

    doc = Document(
        title=title.strip(),
        regulator=regulator.strip(),
        document_type=document_type.strip(),
        uploaded_by_id=current_user.id,
    )
    db.add(doc)
    db.flush()

    version = DocumentVersion(
        document_id=doc.id,
        version_number=version_number.strip() or "v1.0",
        file_path=str(saved_path),
        file_hash=file_hash,
        processing_status="processing",
    )
    db.add(version)
    db.flush()

    try:
        pages = extract_document_pages(str(saved_path))
        chunks = chunk_pages(pages)
        if not chunks:
            raise ValueError("No extractable text found in document.")

        metadata_base = {
            "document_id": doc.id,
            "version_id": version.id,
            "document_title": doc.title,
            "regulator": doc.regulator,
            "document_type": doc.document_type,
            "version_number": version.version_number,
        }
        vector_ids = embed_and_store_chunks(chunks, metadata_base)

        db_chunks = [
            DocumentChunk(
                version_id=version.id,
                chunk_index=chunk["chunk_index"],
                content=chunk["content"],
                page_number=chunk["page_number"],
                section_number=chunk["section_number"],
            )
            for chunk in chunks
        ]
        db.add_all(db_chunks)
        db.flush()

        db.add_all(
            [
                EmbeddingRecord(
                    chunk_id=db_chunk.id,
                    vector_id=vid,
                    collection_name=settings.QDRANT_COLLECTION,
                    model_name=EMBEDDING_MODEL_NAME,
                )
                for db_chunk, vid in zip(db_chunks, vector_ids, strict=True)
            ]
        )

        version.processing_status = "indexed"
        db.commit()
    except HTTPException:
        db.rollback()
        saved_path.unlink(missing_ok=True)
        raise
    except Exception as e:
        db.rollback()
        saved_path.unlink(missing_ok=True)
        status_code = 400 if isinstance(e, ValueError) else 500
        raise HTTPException(status_code=status_code, detail=f"Processing failed: {e}") from e

    return {
        "document_id": doc.id,
        "version_id": version.id,
        "chunks_indexed": len(chunks),
        "status": "indexed",
    }


@router.get("/")
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "regulator": d.regulator,
            "document_type": d.document_type,
            "versions": [
                {
                    "id": v.id,
                    "version_number": v.version_number,
                    "processing_status": v.processing_status,
                }
                for v in d.versions
            ],
        }
        for d in docs
    ]
