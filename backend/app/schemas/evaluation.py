from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel


class EvaluationOut(BaseModel):
    id: int
    candidate_id: int
    job_id: Optional[int]
    eval_type: str
    match_score: Optional[float]
    missing_skills: Optional[str]
    strengths: Optional[str]
    weaknesses: Optional[str]
    summary_text: Optional[str]
    questions_json: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class EvaluationList(BaseModel):
    total: int
    items: List[EvaluationOut]


class TopSkill(BaseModel):
    skill: str
    count: int


class ActiveUser(BaseModel):
    full_name: str
    role: str
    actions: int


class AnalyticsOut(BaseModel):
    total_candidates: int
    total_jobs: int
    average_match_score: float
    most_requested_skills: List[TopSkill]
    recent_candidates: List[str]
    most_active_users: List[ActiveUser]
