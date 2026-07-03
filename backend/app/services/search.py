"""
Semantic candidate search.

Builds TF-IDF vectors over all candidate resume text and ranks candidates by
cosine similarity to a free-text query (e.g. "senior backend engineer with
AWS and Kafka experience"). This gives semantic-style search ("retrieves
matching resumes") without requiring a vector database or external embedding
API — the TF-IDF matrix is rebuilt on demand from the current candidate pool.
"""
from typing import List, Tuple

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def semantic_search(query: str, candidates: list, top_k: int = 10) -> List[Tuple[int, float]]:
    """Returns a list of (candidate_id, score) sorted by descending relevance."""
    if not candidates:
        return []

    corpus = [
        " ".join(filter(None, [c.raw_text, c.skills, c.experience, c.education]))
        for c in candidates
    ]
    corpus.append(query)

    vectorizer = TfidfVectorizer(stop_words="english")
    try:
        tfidf = vectorizer.fit_transform(corpus)
    except ValueError:
        return []

    query_vec = tfidf[-1]
    doc_vecs = tfidf[:-1]
    scores = cosine_similarity(query_vec, doc_vecs)[0]

    ranked = sorted(zip([c.id for c in candidates], scores), key=lambda x: x[1], reverse=True)
    return [(cid, float(score)) for cid, score in ranked[:top_k] if score > 0]


def keyword_search(candidates: list, skill: str = None, min_experience: int = None) -> list:
    """Simple structured filter: by skill substring and/or minimum years of experience."""
    results = candidates
    if skill:
        skill_lower = skill.lower()
        results = [c for c in results if c.skills and skill_lower in c.skills.lower()]
    if min_experience is not None:
        results = [c for c in results if (c.experience_years or 0) >= min_experience]
    return results
