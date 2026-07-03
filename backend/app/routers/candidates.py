import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import settings
from app.models.user import User, RoleEnum
from app.models.candidate import Candidate
from app.schemas.candidate import CandidateOut, CandidateList, CandidateDetail
from app.core.deps import get_current_user, require_roles
from app.services.resume_parser import parse_resume
from app.services.search import keyword_search

router = APIRouter(prefix="/candidates", tags=["Candidates"])

ALLOWED_EXTENSIONS = {".pdf", ".docx"}


@router.post("/upload", response_model=CandidateOut, status_code=201)
def upload_candidate(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(RoleEnum.HR, RoleEnum.RECRUITER)),
):
    suffix = Path(file.filename).suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX resumes are supported")

    safe_name = f"{uuid.uuid4().hex}{suffix}"
    dest_path = settings.UPLOAD_DIR / safe_name
    with dest_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        parsed = parse_resume(str(dest_path))
    except Exception as exc:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=f"Could not parse resume: {exc}")

    candidate = Candidate(
        name=parsed["name"],
        email=parsed["email"],
        phone=parsed["phone"],
        skills=", ".join(parsed["skills"]),
        experience=parsed["experience"],
        education=parsed["education"],
        experience_years=parsed["experience_years"],
        resume_filename=file.filename,
        resume_path=str(dest_path),
        raw_text=parsed["raw_text"],
        uploaded_by_id=current_user.id,
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return candidate


@router.get("", response_model=CandidateList)
def list_candidates(
    skip: int = 0,
    limit: int = 50,
    skill: str = Query(None, description="Filter by a skill substring"),
    min_experience: int = Query(None, description="Minimum years of experience"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Candidate)
    candidates = query.all()
    if skill or min_experience is not None:
        candidates = keyword_search(candidates, skill=skill, min_experience=min_experience)
    total = len(candidates)
    paged = candidates[skip: skip + limit]
    return CandidateList(total=total, items=paged)


@router.get("/{candidate_id}", response_model=CandidateDetail)
def get_candidate(candidate_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate


@router.delete("/{candidate_id}", status_code=204)
def delete_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(RoleEnum.HR)),
):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    resume_path = Path(candidate.resume_path)
    db.delete(candidate)
    db.commit()
    resume_path.unlink(missing_ok=True)
    return None
