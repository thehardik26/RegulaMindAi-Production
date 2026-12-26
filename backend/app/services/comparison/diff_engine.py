import difflib

from google import genai

from app.core.config import settings


def compute_text_diff(previous_text: str, updated_text: str) -> list[dict]:
    """
    Produces a structured list of added, removed, or unchanged line blocks.
    """
    prev_lines = previous_text.splitlines()
    upd_lines = updated_text.splitlines()

    matcher = difflib.SequenceMatcher(None, prev_lines, upd_lines)
    changes = []

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            continue
        change_type = {
            "replace": "modified",
            "delete": "removed",
            "insert": "added",
        }.get(tag, "modified")

        changes.append({
            "change_type": change_type,
            "previous_text": "\n".join(prev_lines[i1:i2]).strip(),
            "updated_text": "\n".join(upd_lines[j1:j2]).strip(),
        })

    return changes


def summarize_regulatory_changes(
    prev_label: str,
    upd_label: str,
    changes: list[dict],
) -> str:
    """
    Generates a concise AI summary separating actual text changes from potential impact.
    """
    if not changes:
        return "No textual differences detected between the two selected document versions."

    diff_preview = "\n\n".join(
        f"[{c['change_type'].upper()}]\nPrevious: {c['previous_text'] or 'N/A'}\nUpdated: {c['updated_text'] or 'N/A'}"
        for c in changes[:15]
    )

    prompt = (
        f"Compare two versions of a financial regulatory document ({prev_label} vs {upd_label}).\n"
        "Rules:\n"
        "1. Summarize only the visible changes below.\n"
        "2. Separate actual text changes from AI-suggested potential business impacts.\n"
        "3. Do not claim legal obligations unless directly stated in the updated text.\n"
        "4. Flag any ambiguous changes for human compliance review.\n\n"
        f"CHANGES:\n{diff_preview}"
    )

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    response = client.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt,
    )
    return response.text or "Unable to generate summary."
