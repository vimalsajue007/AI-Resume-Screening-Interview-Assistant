from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.candidate import Candidate
from app.models.job import Job
from app.models.evaluation import Evaluation
from app.schemas.invitation import InviteRequest, InviteResponse
from app.core.deps import get_current_user
from app.services.email_service import send_invitation_email

router = APIRouter(prefix="/candidates", tags=["Interview Invitations"])


@router.post("/{candidate_id}/invite", response_model=InviteResponse)
def invite_candidate(
    candidate_id: int,
    payload: InviteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    if not candidate.email:
        raise HTTPException(status_code=422, detail="This candidate has no email address on file")

    job = db.query(Job).filter(Job.id == payload.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job description not found")

    result = send_invitation_email(
        to_email=candidate.email,
        candidate_name=candidate.name or "",
        job_title=job.title,
        interview_datetime=payload.interview_datetime or "",
        message=payload.message or "",
    )

    evaluation = Evaluation(
        candidate_id=candidate.id,
        job_id=job.id,
        eval_type="invite",
        summary_text=result["body"],
        created_by_id=current_user.id,
    )
    db.add(evaluation)
    db.commit()

    return InviteResponse(**result)
