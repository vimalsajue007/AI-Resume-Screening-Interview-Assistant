from typing import Optional
from pydantic import BaseModel


class InviteRequest(BaseModel):
    job_id: int
    interview_datetime: Optional[str] = None
    message: Optional[str] = None


class InviteResponse(BaseModel):
    sent: bool
    mode: str
    to: str
    subject: str
    body: str
    note: Optional[str] = None
