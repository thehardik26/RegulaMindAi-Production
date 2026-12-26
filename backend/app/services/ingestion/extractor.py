from pathlib import Path

import fitz
from docx import Document as DocxDocument


def extract_document_pages(file_path: str) -> list[dict]:
    path = Path(file_path)
    ext = path.suffix.lower()

    if ext == ".pdf":
        pages = []
        with fitz.open(file_path) as doc:
            for idx, page in enumerate(doc, start=1):
                text = page.get_text("text").strip()
                if text:
                    pages.append({"page_number": idx, "text": text})
        return pages

    if ext == ".docx":
        doc = DocxDocument(file_path)
        full_text = "\n".join(p.text.strip() for p in doc.paragraphs if p.text.strip())
        return [{"page_number": 1, "text": full_text}]

    raise ValueError(f"Unsupported file format: {ext}")
