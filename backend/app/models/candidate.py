from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.database import Base


class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True, index=True)
    phone = Column(String(50), nullable=True)

    skills = Column(Text, nullable=True)          # comma-separated, normalized lowercase
    experience = Column(Text, nullable=True)       # free text extracted from resume
    education = Column(Text, nullable=True)        # free text extracted from resume
    experience_years = Column(Integer, nullable=True)

    resume_filename = Column(String(500), nullable=False)
    resume_path = Column(String(1000), nullable=False)
    raw_text = Column(Text, nullable=True)

    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    uploaded_by = relationship("User")
    evaluations = relationship("Evaluation", back_populates="candidate", cascade="all, delete-orphan")
