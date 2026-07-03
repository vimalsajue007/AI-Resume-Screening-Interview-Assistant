"""
Resume <-> Job Description matching.

Combines two signals into a single match score:
1. Skill overlap — required skills found / missing from the candidate's skill list.
2. Semantic similarity — TF-IDF cosine similarity between resume text and JD text,
   which acts as a lightweight stand-in for embedding-based semantic matching
   (swap in sentence-transformers embeddings here if you want heavier semantics).
"""
import re
from typing import List, Tuple

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def _normalize_skills(raw: str) -> List[str]:
    if not raw:
        return []
    return sorted({s.strip().lower() for s in re.split(r"[,;\n]", raw) if s.strip()})


def skill_overlap(candidate_skills: str, required_skills: str) -> Tuple[List[str], List[str]]:
    cand = set(_normalize_skills(candidate_skills))
    req = set(_normalize_skills(required_skills))
    matched = sorted(req & cand)
    missing = sorted(req - cand)
    return matched, missing


def semantic_similarity(resume_text: str, job_text: str) -> float:
    if not resume_text or not job_text:
        return 0.0
    vectorizer = TfidfVectorizer(stop_words="english")
    try:
        tfidf = vectorizer.fit_transform([resume_text, job_text])
    except ValueError:
        return 0.0
    score = cosine_similarity(tfidf[0:1], tfidf[1:2])[0][0]
    return float(score)


def compute_match(candidate, job) -> dict:
    matched, missing = skill_overlap(candidate.skills or "", job.required_skills or "")
    req_skills = _normalize_skills(job.required_skills or "")
    skill_score = (len(matched) / len(req_skills)) if req_skills else 0.0

    job_text = " ".join(filter(None, [job.title, job.required_skills, job.description, job.experience_requirement]))
    resume_text = candidate.raw_text or " ".join(filter(None, [candidate.skills, candidate.experience, candidate.education]))
    sim_score = semantic_similarity(resume_text, job_text)

    # Weighted blend: skill overlap is the stronger, more explainable signal.
    final_score = round((0.65 * skill_score + 0.35 * sim_score) * 100, 1)

    strengths = []
    if matched:
        strengths.append(f"Has {len(matched)} of {len(req_skills)} required skills: {', '.join(matched)}")
    if candidate.experience_years:
        strengths.append(f"{candidate.experience_years}+ years of experience")
    if sim_score > 0.3:
        strengths.append("Resume content aligns closely with the job description")
    if not strengths:
        strengths.append("Profile on file but limited explicit alignment detected")

    weaknesses = []
    if missing:
        weaknesses.append(f"Missing {len(missing)} required skill(s): {', '.join(missing)}")
    if not candidate.experience_years:
        weaknesses.append("No clearly stated years of experience")
    if sim_score < 0.15:
        weaknesses.append("Resume content has low overlap with the job description")

    return {
        "match_score": final_score,
        "matched_skills": matched,
        "missing_skills": missing,
        "strengths": strengths,
        "weaknesses": weaknesses,
    }
