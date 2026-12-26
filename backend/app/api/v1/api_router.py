from fastapi import APIRouter

from app.api.v1.endpoints import actions, audit_logs, auth, chat, comparisons, dashboard, documents, gap_analysis

api_router = APIRouter()


@api_router.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": "RegulaMind AI API"}


api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(chat.router, prefix="/chat", tags=["RAG Chat"])
api_router.include_router(comparisons.router, prefix="/comparisons", tags=["Regulatory Comparison"])
api_router.include_router(gap_analysis.router, prefix="/gap-analysis", tags=["Compliance Gap Analysis"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(actions.router, prefix="/actions", tags=["Compliance Actions"])
api_router.include_router(audit_logs.router, prefix="/audit-logs", tags=["Audit Logs"])