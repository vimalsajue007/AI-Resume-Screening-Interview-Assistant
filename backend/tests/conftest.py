import os
import uuid

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

os.environ.setdefault("AI_PROVIDER", "local")
os.environ.setdefault("SECRET_KEY", "test-secret-key")

from app.main import app  # noqa: E402
from app.database import Base, get_db  # noqa: E402


@pytest.fixture
def client(tmp_path):
    """Each test gets its own on-disk SQLite database, so tests never see
    data created by other tests (e.g. job counts, candidate counts)."""
    db_path = tmp_path / f"{uuid.uuid4().hex}.db"
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def hr_token(client):
    client.post("/auth/register", json={
        "full_name": "HR Tester",
        "email": "hr@test.com",
        "password": "password123",
        "role": "HR",
    })
    resp = client.post("/auth/login", data={"username": "hr@test.com", "password": "password123"})
    return resp.json()["access_token"]
