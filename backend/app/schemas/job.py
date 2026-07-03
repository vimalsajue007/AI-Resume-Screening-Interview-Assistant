from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel


class JobCreate(BaseModel):
    title: str
    required_skills: str  # comma-separated
    experience_requirement: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    description: Optional[str] = None


class JobUpdate(BaseModel):
    title: Optional[str] = None
    required_skills: Optional[str] = None
    experience_requirement: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    description: Optional[str] = None


class JobOut(BaseModel):
    id: int
    title: str
    required_skills: str
    experience_requirement: Optional[str]
    location: Optional[str]
    employment_type: Optional[str]
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class JobList(BaseModel):
    total: int
    items: List[JobOut]
