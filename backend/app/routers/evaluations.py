from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.evaluation import Evaluation
from app.schemas.evaluation import EvaluationList
from app.core.deps import get_current_user

router = APIRouter(prefix="/evaluations", tags=["Evaluation History"])


@router.get("", response_model=EvaluationList)
def list_evaluations(
    candidate_id: int = Query(None),
    job_id: int = Query(None),
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Evaluation)
    if candidate_id:
        query = query.filter(Evaluation.candidate_id == candidate_id)
    if job_id:
        query = query.filter(Evaluation.job_id == job_id)

    total = query.count()
    items = query.order_by(Evaluation.created_at.desc()).offset(skip).limit(limit).all()
    return EvaluationList(total=total, items=items)
