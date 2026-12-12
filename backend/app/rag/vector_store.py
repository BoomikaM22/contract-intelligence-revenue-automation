"""Vector store and embedding provider supporting ChromaDB, Qdrant, and Sentence Transformers."""
import hashlib
import logging
import math
import os
import re
from typing import Any, Dict, List, Optional

import numpy as np

from app.core.config import get_settings

logger = logging.getLogger("contractiq.vectorstore")

_embedder = None
_embedder_failed = False


class EmbeddingProvider:
    """Provides dense embeddings via SentenceTransformers with deterministic hashing fallback."""

    def __init__(self, model_name: str = "all-MiniLM-L6-v2") -> None:
        self.model_name = model_name
        self.dim = 384

    def _get_model(self):
        global _embedder, _embedder_failed
        if _embedder is not None:
            return _embedder
        if _embedder_failed or os.getenv("DISABLE_MODEL_DOWNLOAD", "").lower() == "true":
            return None
        try:
            from sentence_transformers import SentenceTransformer

            _embedder = SentenceTransformer(self.model_name)
            return _embedder
        except Exception as exc:
            logger.warning("SentenceTransformer '%s' unavailable (%s); using local n-gram embedding fallback.", self.model_name, exc)
            _embedder_failed = True
            return None

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []
        model = self._get_model()
        if model is not None:
            vecs = model.encode(texts, normalize_embeddings=True)
            return vecs.tolist()
        return [self._fallback_embed(t) for t in texts]

    def _fallback_embed(self, text: str) -> List[float]:
        """Deterministic 384-d signed feature-hashing embedding for offline/test isolation."""
        vec = np.zeros(self.dim, dtype=np.float32)
        tokens = re.findall(r"[a-z0-9]{2,}", (text or "").lower())
        for tok in tokens:
            h = int(hashlib.md5(tok.encode("utf-8")).hexdigest(), 16)
            idx = h % self.dim
            sign = 1.0 if ((h >> 8) & 1) == 0 else -1.0
            vec[idx] += sign
        norm = float(np.linalg.norm(vec))
        if norm > 0:
            vec /= norm
        return vec.tolist()


class VectorStoreService:
    """Unified vector store supporting ChromaDB persistent storage, Qdrant Cloud, and in-memory fallback."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self.embedder = EmbeddingProvider(self.settings.EMBEDDING_MODEL)
        self._chroma_collection = None
        self._qdrant_client = None
        self._memory_docs: List[Dict[str, Any]] = []
        self.backend = self.settings.VECTOR_STORE_PROVIDER.lower()
        self._init_backend()

    def _init_backend(self) -> None:
        if self.backend == "qdrant" and self.settings.QDRANT_URL:
            try:
                from qdrant_client import QdrantClient
                from qdrant_client.models import Distance, VectorParams

                self._qdrant_client = QdrantClient(
                    url=self.settings.QDRANT_URL,
                    api_key=self.settings.QDRANT_API_KEY or None,
                )
                collections = [c.name for c in self._qdrant_client.get_collections().collections]
                if "contractiq_docs" not in collections:
                    self._qdrant_client.create_collection(
                        collection_name="contractiq_docs",
                        vectors_config=VectorParams(size=384, distance=Distance.COSINE),
                    )
                logger.info("Connected to Qdrant vector database")
                return
            except Exception as exc:
                logger.warning("Qdrant initialization failed (%s); falling back to ChromaDB.", exc)
                self.backend = "chromadb"

        if self.backend == "chromadb":
            try:
                import chromadb
                from chromadb.config import Settings as ChromaSettings

                os.makedirs(self.settings.CHROMA_PERSIST_DIR, exist_ok=True)
                client = chromadb.PersistentClient(
                    path=self.settings.CHROMA_PERSIST_DIR,
                    settings=ChromaSettings(anonymized_telemetry=False),
                )
                self._chroma_collection = client.get_or_create_collection(
                    name="contractiq_docs",
                    metadata={"hnsw:space": "cosine"},
                )
                logger.info("Initialized ChromaDB persistent collection at %s", self.settings.CHROMA_PERSIST_DIR)
                return
            except Exception as exc:
                logger.warning("ChromaDB unavailable (%s); using in-memory vector index.", exc)
                self.backend = "memory"

    def upsert_chunks(
        self,
        organization_id: str,
        document_id: str,
        filename: str,
        doc_category: str,
        chunks: List[Dict[str, Any]],
    ) -> int:
        if not chunks:
            return 0
        texts = [c["text"] for c in chunks]
        embeddings = self.embedder.embed_texts(texts)

        ids = [f"{document_id}_chunk_{c['chunk_index']}" for c in chunks]
        metadatas = [
            {
                "organization_id": organization_id,
                "document_id": document_id,
                "filename": filename,
                "doc_category": doc_category,
                "page_number": int(c.get("page_number") or 1),
                "chunk_index": int(c["chunk_index"]),
            }
            for c in chunks
        ]

        if self.backend == "chromadb" and self._chroma_collection is not None:
            self._chroma_collection.upsert(
                ids=ids,
                embeddings=embeddings,
                documents=texts,
                metadatas=metadatas,
            )
        elif self.backend == "qdrant" and self._qdrant_client is not None:
            from qdrant_client.models import PointStruct
            import uuid

            points = [
                PointStruct(
                    id=str(uuid.uuid5(uuid.NAMESPACE_DNS, cid)),
                    vector=emb,
                    payload={"text": txt, **meta},
                )
                for cid, emb, txt, meta in zip(ids, embeddings, texts, metadatas)
            ]
            self._qdrant_client.upsert(collection_name="contractiq_docs", points=points)
        else:
            # Remove stale chunks for same doc_id
            self._memory_docs = [d for d in self._memory_docs if d["metadata"]["document_id"] != document_id]
            for cid, emb, txt, meta in zip(ids, embeddings, texts, metadatas):
                self._memory_docs.append(
                    {"id": cid, "embedding": emb, "text": txt, "metadata": meta}
                )
        return len(chunks)

    def delete_document(self, organization_id: str, document_id: str) -> None:
        if self.backend == "chromadb" and self._chroma_collection is not None:
            try:
                self._chroma_collection.delete(
                    where={"$and": [{"organization_id": organization_id}, {"document_id": document_id}]}
                )
            except Exception:
                pass
        elif self.backend == "memory":
            self._memory_docs = [
                d
                for d in self._memory_docs
                if not (
                    d["metadata"]["organization_id"] == organization_id
                    and d["metadata"]["document_id"] == document_id
                )
            ]

    def search(
        self,
        organization_id: str,
        query: str,
        top_k: int = 5,
        document_id: Optional[str] = None,
        doc_category: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        query_emb = self.embedder.embed_texts([query])[0]
        query_terms = set(re.findall(r"[a-z0-9]{2,}", query.lower()))

        raw_candidates: List[Dict[str, Any]] = []

        if self.backend == "chromadb" and self._chroma_collection is not None:
            filters: List[Dict[str, Any]] = [{"organization_id": organization_id}]
            if document_id:
                filters.append({"document_id": document_id})
            if doc_category:
                filters.append({"doc_category": doc_category})
            where_clause = filters[0] if len(filters) == 1 else {"$and": filters}

            count = self._chroma_collection.count()
            if count > 0:
                res = self._chroma_collection.query(
                    query_embeddings=[query_emb],
                    n_results=min(max(top_k * 2, 10), count),
                    where=where_clause,
                    include=["documents", "metadatas", "distances"],
                )
                docs = (res.get("documents") or [[]])[0]
                metas = (res.get("metadatas") or [[]])[0]
                dists = (res.get("distances") or [[]])[0]
                for txt, meta, dist in zip(docs, metas, dists):
                    semantic_sim = max(0.0, 1.0 - float(dist))
                    raw_candidates.append({"text": txt, "metadata": meta, "semantic_score": semantic_sim})

        elif self.backend == "qdrant" and self._qdrant_client is not None:
            from qdrant_client.models import FieldCondition, Filter, MatchValue

            must = [FieldCondition(key="organization_id", match=MatchValue(value=organization_id))]
            if document_id:
                must.append(FieldCondition(key="document_id", match=MatchValue(value=document_id)))
            if doc_category:
                must.append(FieldCondition(key="doc_category", match=MatchValue(value=doc_category)))
            hits = self._qdrant_client.search(
                collection_name="contractiq_docs",
                query_vector=query_emb,
                query_filter=Filter(must=must),
                limit=top_k * 2,
            )
            for h in hits:
                payload = h.payload or {}
                raw_candidates.append(
                    {"text": payload.get("text", ""), "metadata": payload, "semantic_score": float(h.score)}
                )
        else:
            q_vec = np.array(query_emb, dtype=np.float32)
            for item in self._memory_docs:
                meta = item["metadata"]
                if meta["organization_id"] != organization_id:
                    continue
                if document_id and meta["document_id"] != document_id:
                    continue
                if doc_category and meta["doc_category"] != doc_category:
                    continue
                d_vec = np.array(item["embedding"], dtype=np.float32)
                denom = float(np.linalg.norm(q_vec) * np.linalg.norm(d_vec))
                sim = float(np.dot(q_vec, d_vec) / denom) if denom > 0 else 0.0
                raw_candidates.append({"text": item["text"], "metadata": meta, "semantic_score": max(0.0, sim)})

        # Hybrid re-ranking: combine semantic cosine similarity with keyword overlap score
        scored: List[Dict[str, Any]] = []
        for cand in raw_candidates:
            doc_terms = set(re.findall(r"[a-z0-9]{2,}", cand["text"].lower()))
            overlap = len(query_terms & doc_terms) / max(1, len(query_terms))
            hybrid_score = round(0.7 * cand["semantic_score"] + 0.3 * overlap, 4)
            scored.append(
                {
                    "text": cand["text"],
                    "metadata": cand["metadata"],
                    "semantic_score": round(cand["semantic_score"], 4),
                    "keyword_score": round(overlap, 4),
                    "score": hybrid_score,
                }
            )

        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]


_vector_store: Optional[VectorStoreService] = None


def get_vector_store() -> VectorStoreService:
    global _vector_store
    if _vector_store is None:
        _vector_store = VectorStoreService()
    return _vector_store
