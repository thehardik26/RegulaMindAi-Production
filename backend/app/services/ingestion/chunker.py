import re

SECTION_PATTERN = re.compile(r"^(?:Section|Clause|Chapter|Rule)?\s*\d+(?:\.\d+)*[:\.\s-]", re.IGNORECASE)


def chunk_pages(pages: list[dict], chunk_size: int = 1000, overlap: int = 150) -> list[dict]:
    """
    Converts page dicts into overlapping chunks with page_number and optional section_number.
    """
    chunks = []
    chunk_index = 0

    for page in pages:
        page_num = page["page_number"]
        text = page["text"]
        current_section = None

        for line in text.splitlines()[:10]:
            line = line.strip()
            if SECTION_PATTERN.match(line):
                current_section = line[:80]
                break

        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk_text = text[start:end].strip()
            if chunk_text:
                chunks.append({
                    "chunk_index": chunk_index,
                    "content": chunk_text,
                    "page_number": page_num,
                    "section_number": current_section,
                })
                chunk_index += 1
            if end >= len(text):
                break
            start += chunk_size - overlap

    return chunks
