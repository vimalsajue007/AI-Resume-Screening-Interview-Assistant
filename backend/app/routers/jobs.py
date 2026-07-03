from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.job import Job
from app.models.candidate import Candidate
from app.models.evaluation import Evaluation
from app.schemas.job import JobCreate, JobUpdate, JobOut, JobList
from app.schemas.leaderboard import LeaderboardEntry, LeaderboardResponse
from app.core.deps import get_current_user, require_roles

router = APIRouter(prefix="/jobs", tags=["Job Descriptions"])


@router.post("", response_model=JobOut, status_code=201)
def create_job(
    payload: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(RoleEnum.HR)),
):
    job = Job(**payload.model_dump(), created_by_id=current_user.id)
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@router.get("", response_model=JobList)
def list_jobs(skip: int = 0, limit: int = 50, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    total = db.query(Job).count()
    items = db.query(Job).order_by(Job.created_at.desc()).offset(skip).limit(limit).all()
    return JobList(total=total, items=items)


@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")
    return job


@router.put("/{job_id}", response_model=JobOut)
def update_job(
    job_id: int,
    payload: JobUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(RoleEnum.HR)),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(job, field, value)

    db.commit()
    db.refresh(job)
    return job


@router.delete("/{job_id}", status_code=204)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(RoleEnum.HR)),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")
    db.delete(job)
    db.commit()
    return None


@router.get("/{job_id}/leaderboard", response_model=LeaderboardResponse)
def get_leaderboard(job_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Ranks every candidate who has been AI-matched against this job, using
    each candidate's most recent match evaluation, sorted by score descending.
    """
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    match_evals = (
        db.query(Evaluation)
        .filter(Evaluation.job_id == job_id, Evaluation.eval_type == "match")
        .order_by(Evaluation.created_at.desc())
        .all()
    )

    latest_per_candidate = {}
    for ev in match_evals:
        if ev.candidate_id not in latest_per_candidate:
            latest_per_candidate[ev.candidate_id] = ev

    entries = []
    for candidate_id, ev in latest_per_candidate.items():
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            continue
        entries.append(LeaderboardEntry(
            candidate_id=candidate.id,
            name=candidate.name,
            email=candidate.email,
            match_score=ev.match_score or 0.0,
            matched_skills=[],
            missing_skills=[s.strip() for s in (ev.missing_skills or "").split(",") if s.strip()],
            evaluated_at=ev.created_at.isoformat(),
        ))

    entries.sort(key=lambda e: e.match_score, reverse=True)

    return LeaderboardResponse(
        job_id=job.id,
        job_title=job.title,
        total_evaluated=len(entries),
        entries=entries,
    )
