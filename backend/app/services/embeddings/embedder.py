import uuid

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, FieldCondition, Filter, MatchValue, PointStruct, VectorParams

from app.core.config import settings

EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
VECTOR_SIZE = 384

_model = None
_qdrant = None


def get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer

        _model = SentenceTransformer(EMBEDDING_MODEL_NAME)
    return _model


def get_qdrant() -> QdrantClient:
    global _qdrant
    if _qdrant is None:
        _qdrant = QdrantClient(
            url=settings.QDRANT_URL,
            api_key=settings.QDRANT_API_KEY or None,
        )
        collections = [c.name for c in _qdrant.get_collections().collections]
        if settings.QDRANT_COLLECTION not in collections:
            _qdrant.create_collection(
                collection_name=settings.QDRANT_COLLECTION,
                vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE),
            )
    return _qdrant


def embed_and_store_chunks(chunks: list[dict], metadata_base: dict) -> list[str]:
    if not chunks:
        return []
    model = get_model()
    client = get_qdrant()

    texts = [c["content"] for c in chunks]
    vectors = model.encode(texts, normalize_embeddings=True).tolist()

    points = []
    vector_ids = []
    for chunk, vector in zip(chunks, vectors, strict=True):
        vector_id = str(uuid.uuid4())
        vector_ids.append(vector_id)
        payload = {
            **metadata_base,
            "content": chunk["content"],
            "page_number": chunk["page_number"],
            "section_number": chunk.get("section_number"),
            "chunk_index": chunk["chunk_index"],
        }
        points.append(PointStruct(id=vector_id, vector=vector, payload=payload))

    client.upsert(collection_name=settings.QDRANT_COLLECTION, points=points)
    return vector_ids


def search_similar_chunks(query: str, limit: int = 5, regulator: str | None = None) -> list[dict]:
    model = get_model()
    client = get_qdrant()

    query_vector = model.encode(query, normalize_embeddings=True).tolist()

    query_filter = None
    if regulator:
        query_filter = Filter(
            must=[FieldCondition(key="regulator", match=MatchValue(value=regulator))]
        )

    results = client.search(
        collection_name=settings.QDRANT_COLLECTION,
        query_vector=query_vector,
        query_filter=query_filter,
        limit=limit,
    )

    return [
        {
            "score": round(r.score, 4),
            "vector_id": str(r.id),
            **(r.payload or {}),
        }
        for r in results
    ]
