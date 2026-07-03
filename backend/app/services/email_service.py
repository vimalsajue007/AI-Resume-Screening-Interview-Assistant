"""
Interview invitation emails.

If SMTP_HOST is configured, sends a real email via smtplib. Otherwise runs in
"dry-run" mode: composes the exact email that would be sent and returns it
to the caller without dispatching it, so the feature works end-to-end in a
local/demo environment with no mail server on hand.
"""
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings


def build_invitation_email(candidate_name: str, job_title: str, interview_datetime: str, message: str) -> dict:
    subject = f"Interview invitation — {job_title} at {settings.COMPANY_NAME}"
    greeting = f"Hi {candidate_name}," if candidate_name else "Hi there,"

    schedule_line = (
        f"We'd like to invite you to interview for the {job_title} role on {interview_datetime}."
        if interview_datetime
        else f"We'd like to invite you to interview for the {job_title} role. Our team will follow up shortly to confirm a time."
    )

    body_lines = [
        greeting,
        "",
        schedule_line,
        "",
        message or "We were impressed by your background and would love to learn more about your experience.",
        "",
        "Please reply to this email to confirm your availability.",
        "",
        f"Best regards,\n{settings.COMPANY_NAME} Hiring Team",
    ]
    body = "\n".join(body_lines)
    return {"subject": subject, "body": body}


def send_invitation_email(to_email: str, candidate_name: str, job_title: str, interview_datetime: str = "", message: str = "") -> dict:
    email_content = build_invitation_email(candidate_name, job_title, interview_datetime, message)

    if not settings.SMTP_HOST:
        return {
            "sent": False,
            "mode": "dry_run",
            "to": to_email,
            "subject": email_content["subject"],
            "body": email_content["body"],
            "note": "SMTP is not configured (SMTP_HOST is empty), so this invitation was composed but not actually sent. Set SMTP_HOST/SMTP_USERNAME/SMTP_PASSWORD in .env to send real emails.",
        }

    msg = MIMEMultipart()
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = to_email
    msg["Subject"] = email_content["subject"]
    msg.attach(MIMEText(email_content["body"], "plain"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USERNAME:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_FROM_EMAIL, [to_email], msg.as_string())
        return {
            "sent": True,
            "mode": "smtp",
            "to": to_email,
            "subject": email_content["subject"],
            "body": email_content["body"],
        }
    except Exception as exc:
        return {
            "sent": False,
            "mode": "error",
            "to": to_email,
            "subject": email_content["subject"],
            "body": email_content["body"],
            "note": f"Failed to send via SMTP: {exc}",
        }
