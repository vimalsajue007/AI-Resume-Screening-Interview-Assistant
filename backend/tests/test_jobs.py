def test_create_and_list_job(client, hr_token):
    headers = {"Authorization": f"Bearer {hr_token}"}
    resp = client.post("/jobs", json={
        "title": "Python Developer",
        "required_skills": "python, fastapi, sql",
        "experience_requirement": "2+ years",
        "location": "Remote",
        "employment_type": "Full-time",
        "description": "Build APIs.",
    }, headers=headers)
    assert resp.status_code == 201
    job_id = resp.json()["id"]

    resp = client.get("/jobs", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["total"] == 1

    resp = client.put(f"/jobs/{job_id}", json={"title": "Senior Python Developer"}, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["title"] == "Senior Python Developer"

    resp = client.delete(f"/jobs/{job_id}", headers=headers)
    assert resp.status_code == 204


def test_recruiter_cannot_create_job(client):
    client.post("/auth/register", json={
        "full_name": "Rec", "email": "rec@test.com", "password": "secret123", "role": "Recruiter",
    })
    login = client.post("/auth/login", data={"username": "rec@test.com", "password": "secret123"})
    token = login.json()["access_token"]

    resp = client.post("/jobs", json={
        "title": "Test Role", "required_skills": "python",
    }, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 403
