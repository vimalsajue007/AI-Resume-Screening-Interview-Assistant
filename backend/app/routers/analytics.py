from collections import Counter

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.candidate import Candidate
from app.models.job import Job
from app.models.evaluation import Evaluation
from app.schemas.evaluation import AnalyticsOut, TopSkill, ActiveUser
from app.core.deps import require_roles

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("", response_model=AnalyticsOut)
def get_analytics(db: Session = Depends(get_db), current_user: User = Depends(require_roles(RoleEnum.HR))):
    total_candidates = db.query(Candidate).count()
    total_jobs = db.query(Job).count()

    avg_score = db.query(func.avg(Evaluation.match_score)).filter(Evaluation.eval_type == "match").scalar()
    average_match_score = round(avg_score, 1) if avg_score else 0.0

    skill_counter = Counter()
    for job in db.query(Job).all():
        for skill in (job.required_skills or "").split(","):
            skill = skill.strip().lower()
            if skill:
                skill_counter[skill] += 1
    most_requested = [TopSkill(skill=s, count=c) for s, c in skill_counter.most_common(10)]

    recent = (
        db.query(Candidate)
        .order_by(Candidate.created_at.desc())
        .limit(5)
        .all()
    )
    recent_candidates = [c.name or c.resume_filename for c in recent]

    activity_counter = Counter()
    for ev in db.query(Evaluation).all():
        activity_counter[ev.created_by_id] += 1
    most_active = []
    for user_id, count in activity_counter.most_common(5):
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            most_active.append(ActiveUser(full_name=user.full_name, role=user.role.value, actions=count))

    return AnalyticsOut(
        total_candidates=total_candidates,
        total_jobs=total_jobs,
        average_match_score=average_match_score,
        most_requested_skills=most_requested,
        recent_candidates=recent_candidates,
        most_active_users=most_active,
    )
