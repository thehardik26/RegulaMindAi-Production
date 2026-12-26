import pytest
from fastapi import HTTPException

from app.api.v1.endpoints.documents import _sanitize_filename, _validate_file_signature
from app.services.comparison.diff_engine import compute_text_diff
from app.services.ingestion.chunker import chunk_pages


def test_sanitize_filename_blocks_path_traversal():
    assert _sanitize_filename("../../secret/report 2026.pdf") == "report_2026.pdf"
    assert _sanitize_filename("C:\\Users\\test\\policy.docx") == "policy.docx"
    with pytest.raises(HTTPException) as exc:
        _sanitize_filename("")
    assert exc.value.status_code == 400


def test_validate_file_signature():
    assert _validate_file_signature(".pdf", b"%PDF-1.7 sample") is True
    assert _validate_file_signature(".pdf", b"MZ executable") is False
    assert _validate_file_signature(".docx", b"PK\x03\x04zipdata") is True
    assert _validate_file_signature(".docx", b"not a zip") is False


def test_chunk_pages_with_overlap_and_section():
    pages = [{"page_number": 2, "text": "Section 1.2 KYC Rules\n" + ("A" * 1200)}]
    chunks = chunk_pages(pages, chunk_size=1000, overlap=150)
    assert len(chunks) == 2
    assert chunks[0]["page_number"] == 2
    assert chunks[0]["section_number"] == "Section 1.2 KYC Rules"
    assert chunks[1]["chunk_index"] == 1


def test_compute_text_diff():
    changes = compute_text_diff("line 1\nline 2\n", "line 1\nline 2 updated\nline 3\n")
    assert len(changes) >= 1
    assert any(c["change_type"] in {"modified", "added"} for c in changes)
