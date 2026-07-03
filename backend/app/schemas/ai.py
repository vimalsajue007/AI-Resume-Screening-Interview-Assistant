from typing import Optional, List
from pydantic import BaseModel


class MatchRequest(BaseModel):
    candidate_id: int
    job_id: int


class MatchResponse(BaseModel):
    candidate_id: int
    job_id: int
    match_score: float
    matched_skills: List[str]
    missing_skills: List[str]
    strengths: List[str]
    weaknesses: List[str]


class QuestionsRequest(BaseModel):
    candidate_id: int
    job_id: Optional[int] = None


class QuestionsResponse(BaseModel):
    technical: List[str]
    scenario_based: List[str]
    behavioral: List[str]


class SummaryRequest(BaseModel):
    candidate_id: int
    job_id: Optional[int] = None


class SummaryResponse(BaseModel):
    overview: str
    skill_assessment: str
    experience_summary: str
    hiring_recommendation: str


class SemanticSearchRequest(BaseModel):
    query: str
    top_k: int = 10
