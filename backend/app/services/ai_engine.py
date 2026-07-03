"""
AI engine abstraction.

Provides interview-question generation and candidate summarization.
Default provider is "local" — deterministic, template-driven generation that
needs no API key, so the project runs out of the box. Set AI_PROVIDER=openai
and OPENAI_API_KEY to delegate generation to the OpenAI Chat Completions API
instead; the local engine remains as an automatic fallback if that call fails.
"""
import json
from typing import Optional

from app.config import settings


# ---------------------------------------------------------------------------
# Local (no-API-key) generation
# ---------------------------------------------------------------------------

def _local_questions(candidate, job=None) -> dict:
    skills = [s.strip() for s in (candidate.skills or "").split(",") if s.strip()][:6]
    if not skills:
        skills = ["their core technical area"]

    technical = [f"Can you walk me through your hands-on experience with {s}?" for s in skills[:4]]
    technical.append("Describe a recent project where you had to debug a complex production issue.")

    job_title = job.title if job else "this role"
    scenario_based = [
        f"Imagine you joined as {job_title} and inherited an undocumented legacy system — how would you approach understanding and improving it?",
        "A critical deployment fails in production at 2 AM. Walk me through how you'd respond.",
        "You disagree with a teammate's technical approach on a tight deadline. How do you handle it?",
    ]

    behavioral = [
        "Tell me about a time you had to learn a new technology quickly to meet a deadline.",
        "Describe a situation where you received critical feedback. How did you respond?",
        "Give an example of a time you took ownership of a problem outside your direct responsibility.",
    ]

    return {
        "technical": technical,
        "scenario_based": scenario_based,
        "behavioral": behavioral,
    }


def _local_summary(candidate, job=None, match: Optional[dict] = None) -> dict:
    name = candidate.name or "This candidate"
    skills_list = candidate.skills or "no clearly extracted skills"
    years = f"{candidate.experience_years} years" if candidate.experience_years else "an unspecified amount of experience"

    overview = f"{name} has {years} of professional background, with extracted skills including: {skills_list}."

    if match:
        skill_assessment = (
            f"Matches {len(match['matched_skills'])} required skill(s) "
            f"({', '.join(match['matched_skills']) or 'none'}); "
            f"missing {len(match['missing_skills'])} ({', '.join(match['missing_skills']) or 'none'})."
        )
    else:
        skill_assessment = f"Candidate lists the following skills: {skills_list}."

    experience_summary = candidate.experience.strip() if candidate.experience else "No detailed work experience section was detected in the resume."
    if len(experience_summary) > 600:
        experience_summary = experience_summary[:600] + "..."

    if match:
        score = match["match_score"]
        if score >= 75:
            recommendation = f"Strong match ({score}%) — recommended to proceed to interview."
        elif score >= 50:
            recommendation = f"Moderate match ({score}%) — consider an interview with a focus on the missing skill areas."
        else:
            recommendation = f"Low match ({score}%) — likely not a strong fit for this specific role without significant upskilling."
    else:
        recommendation = "Insufficient information to make a job-specific recommendation. Select a job description to generate a tailored hiring recommendation."

    return {
        "overview": overview,
        "skill_assessment": skill_assessment,
        "experience_summary": experience_summary,
        "hiring_recommendation": recommendation,
    }


# ---------------------------------------------------------------------------
# OpenAI-backed generation (optional)
# ---------------------------------------------------------------------------

def _openai_chat(prompt: str) -> Optional[str]:
    if not settings.OPENAI_API_KEY:
        return None
    try:
        from openai import OpenAI
        client = OpenAI(api_key=settings.OPENAI_API_KEY)
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
        )
        return response.choices[0].message.content
    except Exception:
        return None


def generate_questions(candidate, job=None) -> dict:
    if settings.AI_PROVIDER == "openai":
        prompt = (
            "Generate interview questions for a candidate with skills: "
            f"{candidate.skills}. Job: {job.title if job else 'general role'}. "
            "Return strict JSON with keys technical, scenario_based, behavioral, "
            "each a list of 3-5 question strings."
        )
        raw = _openai_chat(prompt)
        if raw:
            try:
                parsed = json.loads(raw)
                if all(k in parsed for k in ("technical", "scenario_based", "behavioral")):
                    return parsed
            except json.JSONDecodeError:
                pass
    return _local_questions(candidate, job)


def generate_summary(candidate, job=None, match: Optional[dict] = None) -> dict:
    if settings.AI_PROVIDER == "openai":
        prompt = (
            f"Candidate skills: {candidate.skills}. Experience: {candidate.experience}. "
            f"Education: {candidate.education}. Job: {job.title if job else 'N/A'}. "
            "Return strict JSON with keys overview, skill_assessment, experience_summary, "
            "hiring_recommendation, each a concise string."
        )
        raw = _openai_chat(prompt)
        if raw:
            try:
                parsed = json.loads(raw)
                if all(k in parsed for k in ("overview", "skill_assessment", "experience_summary", "hiring_recommendation")):
                    return parsed
            except json.JSONDecodeError:
                pass
    return _local_summary(candidate, job, match)
