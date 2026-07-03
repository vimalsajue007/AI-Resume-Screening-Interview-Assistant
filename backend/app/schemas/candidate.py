from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel


class CandidateOut(BaseModel):
    id: int
    name: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    skills: Optional[str]
    experience: Optional[str]
    education: Optional[str]
    experience_years: Optional[int]
    resume_filename: str
    created_at: datetime

    class Config:
        from_attributes = True


class CandidateList(BaseModel):
    total: int
    items: List[CandidateOut]


class CandidateDetail(CandidateOut):
    raw_text: Optional[str]
