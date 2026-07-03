import json
import asyncio

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.candidate import Candidate
from app.models.job import Job
from app.models.evaluation import Evaluation
from app.schemas.ai import (
    MatchRequest, MatchResponse, QuestionsRequest, QuestionsResponse,
    SummaryRequest, SummaryResponse, SemanticSearchRequest,
)
from app.core.deps import get_current_user
from app.services.matching import compute_match
from app.services.ai_engine import generate_questions, generate_summary
from app.services.search import semantic_search

router = APIRouter(prefix="/ai", tags=["AI"])


def _get_candidate_or_404(db: Session, candidate_id: int) -> Candidate:
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate


def _get_job_or_404(db: Session, job_id: int) -> Job:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")
    return job


@router.post("/match", response_model=MatchResponse)
def ai_match(payload: MatchRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidate = _get_candidate_or_404(db, payload.candidate_id)
    job = _get_job_or_404(db, payload.job_id)

    result = compute_match(candidate, job)

    evaluation = Evaluation(
        candidate_id=candidate.id,
        job_id=job.id,
        eval_type="match",
        match_score=result["match_score"],
        missing_skills=", ".join(result["missing_skills"]),
        strengths="; ".join(result["strengths"]),
        weaknesses="; ".join(result["weaknesses"]),
        created_by_id=current_user.id,
    )
    db.add(evaluation)
    db.commit()

    return MatchResponse(candidate_id=candidate.id, job_id=job.id, **result)


@router.post("/questions", response_model=QuestionsResponse)
def ai_questions(payload: QuestionsRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidate = _get_candidate_or_404(db, payload.candidate_id)
    job = _get_job_or_404(db, payload.job_id) if payload.job_id else None

    questions = generate_questions(candidate, job)

    evaluation = Evaluation(
        candidate_id=candidate.id,
        job_id=job.id if job else None,
        eval_type="questions",
        questions_json=json.dumps(questions),
        created_by_id=current_user.id,
    )
    db.add(evaluation)
    db.commit()

    return QuestionsResponse(**questions)


@router.post("/summary", response_model=SummaryResponse)
def ai_summary(payload: SummaryRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidate = _get_candidate_or_404(db, payload.candidate_id)
    job = _get_job_or_404(db, payload.job_id) if payload.job_id else None

    if not candidate.raw_text and not candidate.skills:
        raise HTTPException(status_code=422, detail="Insufficient resume information to generate a summary")

    match_result = compute_match(candidate, job) if job else None
    summary = generate_summary(candidate, job, match_result)

    evaluation = Evaluation(
        candidate_id=candidate.id,
        job_id=job.id if job else None,
        eval_type="summary",
        summary_text=json.dumps(summary),
        created_by_id=current_user.id,
    )
    db.add(evaluation)
    db.commit()

    return SummaryResponse(**summary)


def _format_questions_text(questions: dict) -> str:
    sections = [
        ("Technical Questions", questions["technical"]),
        ("Scenario-Based Questions", questions["scenario_based"]),
        ("Behavioral Questions", questions["behavioral"]),
    ]
    parts = []
    for title, items in sections:
        parts.append(f"## {title}\n")
        for i, q in enumerate(items, start=1):
            parts.append(f"{i}. {q}\n")
        parts.append("\n")
    return "".join(parts)


def _format_summary_text(summary: dict) -> str:
    parts = [
        f"## Candidate Overview\n{summary['overview']}\n\n",
        f"## Skill Assessment\n{summary['skill_assessment']}\n\n",
        f"## Experience Summary\n{summary['experience_summary']}\n\n",
        f"## Hiring Recommendation\n{summary['hiring_recommendation']}\n\n",
    ]
    return "".join(parts)


async def _stream_text(full_text: str):
    """Yields the given text in small word-sized chunks with a short delay,
    simulating a token-by-token LLM stream. When AI_PROVIDER=openai, this is
    where you'd instead forward `client.chat.completions.create(stream=True)`
    deltas directly to the client."""
    words = full_text.split(" ")
    buffer = ""
    for i, word in enumerate(words):
        buffer += word + " "
        if len(buffer) > 12 or i == len(words) - 1:
            yield buffer
            buffer = ""
            await asyncio.sleep(0.02)


@router.post("/questions/stream")
def ai_questions_stream(payload: QuestionsRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidate = _get_candidate_or_404(db, payload.candidate_id)
    job = _get_job_or_404(db, payload.job_id) if payload.job_id else None

    questions = generate_questions(candidate, job)

    evaluation = Evaluation(
        candidate_id=candidate.id,
        job_id=job.id if job else None,
        eval_type="questions",
        questions_json=json.dumps(questions),
        created_by_id=current_user.id,
    )
    db.add(evaluation)
    db.commit()

    full_text = _format_questions_text(questions)
    return StreamingResponse(_stream_text(full_text), media_type="text/plain")


@router.post("/summary/stream")
def ai_summary_stream(payload: SummaryRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidate = _get_candidate_or_404(db, payload.candidate_id)
    job = _get_job_or_404(db, payload.job_id) if payload.job_id else None

    if not candidate.raw_text and not candidate.skills:
        raise HTTPException(status_code=422, detail="Insufficient resume information to generate a summary")

    match_result = compute_match(candidate, job) if job else None
    summary = generate_summary(candidate, job, match_result)

    evaluation = Evaluation(
        candidate_id=candidate.id,
        job_id=job.id if job else None,
        eval_type="summary",
        summary_text=json.dumps(summary),
        created_by_id=current_user.id,
    )
    db.add(evaluation)
    db.commit()

    full_text = _format_summary_text(summary)
    return StreamingResponse(_stream_text(full_text), media_type="text/plain")


@router.post("/search")
def ai_semantic_search(payload: SemanticSearchRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidates = db.query(Candidate).all()
    ranked = semantic_search(payload.query, candidates, top_k=payload.top_k)

    candidate_map = {c.id: c for c in candidates}
    results = []
    for cid, score in ranked:
        c = candidate_map[cid]
        results.append({
            "candidate_id": c.id,
            "name": c.name,
            "skills": c.skills,
            "score": round(score, 4),
        })
    return {"query": payload.query, "results": results}
