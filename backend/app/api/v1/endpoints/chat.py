from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.api.v1.endpoints.auth import get_current_user
from app.models.user import User
from app.services.rag.qa_pipeline import run_rag_qa

router = APIRouter()


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    regulator: str | None = Field(default=None, max_length=100)
    top_k: int = Field(default=5, ge=1, le=20)


@router.post("/ask")
def ask_compliance_question(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    return run_rag_qa(
        question=payload.question,
        regulator=payload.regulator,
        top_k=payload.top_k,
    )
