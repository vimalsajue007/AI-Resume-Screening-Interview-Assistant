"""
Resume parsing service.

Extracts raw text from PDF / DOCX resumes and pulls out structured fields
(name, email, phone, skills, experience, education) using a combination of
regex heuristics and a curated skills vocabulary. No external AI call is
required for this step, which keeps resume ingestion fast and deterministic.
"""
import re
from pathlib import Path
from typing import Optional

import docx
import pdfplumber

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(\+?\d{1,3}[\s-]?)?(\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}")

EDUCATION_KEYWORDS = [
    "bachelor", "master", "b.tech", "btech", "m.tech", "mtech", "b.sc", "bsc",
    "m.sc", "msc", "mba", "phd", "ph.d", "university", "college", "degree", "diploma",
]

EXPERIENCE_HEADERS = ["experience", "work experience", "professional experience", "employment history"]
EDUCATION_HEADERS = ["education", "academic background", "qualifications"]
SKILLS_HEADERS = ["skills", "technical skills", "core competencies", "skill set"]

# Curated vocabulary used to detect skills even when there's no clear "Skills" section.
SKILLS_VOCAB = [
    "python", "java", "javascript", "typescript", "react", "react.js", "angular", "vue",
    "node.js", "node", "fastapi", "django", "flask", "spring", "spring boot", "express",
    "sql", "mysql", "postgresql", "mongodb", "sqlite", "redis",
    "aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "git", "github", "gitlab",
    "html", "css", "tailwind", "bootstrap", "sass",
    "machine learning", "deep learning", "nlp", "computer vision", "scikit-learn",
    "tensorflow", "pytorch", "pandas", "numpy", "data analysis", "data science",
    "rest api", "graphql", "microservices", "agile", "scrum", "jira",
    "c++", "c#", "go", "golang", "rust", "php", "ruby", "swift", "kotlin",
    "linux", "bash", "powershell", "excel", "tableau", "power bi",
    "project management", "communication", "leadership", "problem solving",
]

EXPERIENCE_YEARS_RE = re.compile(r"(\d+)\+?\s*(?:years|yrs)", re.IGNORECASE)


def extract_text(file_path: str) -> str:
    suffix = Path(file_path).suffix.lower()
    if suffix == ".pdf":
        return _extract_pdf_text(file_path)
    elif suffix in (".docx", ".doc"):
        return _extract_docx_text(file_path)
    raise ValueError(f"Unsupported resume file type: {suffix}")


def _extract_pdf_text(file_path: str) -> str:
    text_chunks = []
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            text_chunks.append(page_text)
    return "\n".join(text_chunks)


def _extract_docx_text(file_path: str) -> str:
    document = docx.Document(file_path)
    return "\n".join(p.text for p in document.paragraphs)


def _find_section(text: str, headers: list) -> Optional[str]:
    """Returns the block of text following one of the given section headers."""
    lines = text.split("\n")
    lower_lines = [l.strip().lower() for l in lines]
    for i, line in enumerate(lower_lines):
        for header in headers:
            if line == header or line.startswith(header + ":") or (header in line and len(line) < len(header) + 5):
                block = []
                for j in range(i + 1, len(lines)):
                    candidate = lines[j].strip()
                    if not candidate:
                        if block:
                            break
                        continue
                    # Stop if we hit another known section header
                    if candidate.lower() in (EXPERIENCE_HEADERS + EDUCATION_HEADERS + SKILLS_HEADERS):
                        break
                    block.append(candidate)
                    if len(block) > 25:
                        break
                return "\n".join(block)
    return None


def extract_name(text: str) -> Optional[str]:
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    for line in lines[:5]:
        if EMAIL_RE.search(line) or PHONE_RE.search(line):
            continue
        words = line.split()
        if 1 <= len(words) <= 4 and all(w.replace(".", "").isalpha() for w in words):
            return line.title()
    return lines[0].title() if lines else None


def extract_skills(text: str) -> list:
    lower_text = text.lower()
    found = set()

    section = _find_section(text, SKILLS_HEADERS)
    if section:
        for token in re.split(r"[,•|/\n]", section):
            token = token.strip().lower()
            if 1 < len(token) <= 40:
                found.add(token)

    for skill in SKILLS_VOCAB:
        if skill in lower_text:
            found.add(skill)

    return sorted(found)


def extract_experience_years(text: str) -> Optional[int]:
    matches = EXPERIENCE_YEARS_RE.findall(text)
    if matches:
        return max(int(m) for m in matches)
    return None


def parse_resume(file_path: str) -> dict:
    text = extract_text(file_path)
    email_match = EMAIL_RE.search(text)
    phone_match = PHONE_RE.search(text)

    return {
        "raw_text": text,
        "name": extract_name(text),
        "email": email_match.group(0) if email_match else None,
        "phone": phone_match.group(0).strip() if phone_match else None,
        "skills": extract_skills(text),
        "experience": _find_section(text, EXPERIENCE_HEADERS) or "",
        "education": _find_section(text, EDUCATION_HEADERS) or "",
        "experience_years": extract_experience_years(text),
    }
