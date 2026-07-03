import io
import docx


def _make_docx_bytes(lines):
    document = docx.Document()
    for line in lines:
        document.add_paragraph(line)
    buffer = io.BytesIO()
    document.save(buffer)
    buffer.seek(0)
    return buffer


def _upload_candidate(client, headers):
    resume = _make_docx_bytes([
        "Alex Rivera",
        "alex.rivera@example.com",
        "+1 555-000-1111",
        "Skills",
        "python, selenium, sql, java",
        "Experience",
        "QA Engineer at ExampleCo, 4 years",
        "Education",
        "B.Sc. Computer Science, State University",
    ])
    resp = client.post(
        "/candidates/upload",
        headers=headers,
        files={"file": ("resume.docx", resume, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )
    assert resp.status_code == 201
    return resp.json()["id"]


def _create_job(client, headers):
    resp = client.post("/jobs", json={
        "title": "QA Engineer",
        "required_skills": "python, selenium, sql",
        "experience_requirement": "2+ years",
    }, headers=headers)
    return resp.json()["id"]


def test_leaderboard_empty_when_no_matches(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    job_id = _create_job(client, headers)

    resp = client.get(f"/jobs/{job_id}/leaderboard", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_evaluated"] == 0
    assert data["entries"] == []


def test_leaderboard_missing_job_404(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    resp = client.get("/jobs/9999/leaderboard", headers=headers)
    assert resp.status_code == 404


def test_invite_requires_existing_candidate(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    job_id = _create_job(client, headers)
    resp = client.post("/candidates/9999/invite", json={"job_id": job_id}, headers=headers)
    assert resp.status_code == 404


def test_leaderboard_ranks_after_match(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    job_id = _create_job(client, headers)
    candidate_id = _upload_candidate(client, headers)

    match_resp = client.post("/ai/match", json={"candidate_id": candidate_id, "job_id": job_id}, headers=headers)
    assert match_resp.status_code == 200

    leaderboard = client.get(f"/jobs/{job_id}/leaderboard", headers=headers)
    assert leaderboard.status_code == 200
    data = leaderboard.json()
    assert data["total_evaluated"] == 1
    assert data["entries"][0]["candidate_id"] == candidate_id
    assert data["entries"][0]["match_score"] == match_resp.json()["match_score"]


def test_invite_dry_run_mode(client, hr_token):
    """With no SMTP_HOST configured, invitations are composed but not sent."""
    headers = {"Authorization": f"Bearer {hr_token}"}
    job_id = _create_job(client, headers)
    candidate_id = _upload_candidate(client, headers)

    resp = client.post(f"/candidates/{candidate_id}/invite", json={
        "job_id": job_id,
        "interview_datetime": "Monday at 3pm",
        "message": "Looking forward to speaking with you.",
    }, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["sent"] is False
    assert data["mode"] == "dry_run"
    assert data["to"] == "alex.rivera@example.com"
    assert "Monday at 3pm" in data["body"]


def test_streaming_questions_endpoint(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    candidate_id = _upload_candidate(client, headers)

    resp = client.post("/ai/questions/stream", json={"candidate_id": candidate_id}, headers=headers)
    assert resp.status_code == 200
    assert "Technical Questions" in resp.text


def test_streaming_summary_endpoint(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    candidate_id = _upload_candidate(client, headers)

    resp = client.post("/ai/summary/stream", json={"candidate_id": candidate_id}, headers=headers)
    assert resp.status_code == 200
    assert "Candidate Overview" in resp.text
