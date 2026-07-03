def test_register_and_login(client):
    resp = client.post("/auth/register", json={
        "full_name": "Jane Doe",
        "email": "jane@test.com",
        "password": "secret123",
        "role": "Recruiter",
    })
    assert resp.status_code == 201
    assert resp.json()["email"] == "jane@test.com"

    resp = client.post("/auth/login", data={"username": "jane@test.com", "password": "secret123"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_duplicate_registration_rejected(client):
    payload = {"full_name": "Dup", "email": "dup@test.com", "password": "secret123", "role": "HR"}
    client.post("/auth/register", json=payload)
    resp = client.post("/auth/register", json=payload)
    assert resp.status_code == 400


def test_login_wrong_password(client):
    client.post("/auth/register", json={
        "full_name": "Bob", "email": "bob@test.com", "password": "rightpass", "role": "HR",
    })
    resp = client.post("/auth/login", data={"username": "bob@test.com", "password": "wrongpass"})
    assert resp.status_code == 401
