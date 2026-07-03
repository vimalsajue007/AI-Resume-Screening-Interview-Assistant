from typing import Optional, List
from pydantic import BaseModel


class LeaderboardEntry(BaseModel):
    candidate_id: int
    name: Optional[str]
    email: Optional[str]
    match_score: float
    matched_skills: List[str]
    missing_skills: List[str]
    evaluated_at: str


class LeaderboardResponse(BaseModel):
    job_id: int
    job_title: str
    total_evaluated: int
    entries: List[LeaderboardEntry]
