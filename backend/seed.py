"""
Run once after first install to create a default HR admin account:
    python seed.py
"""
from app.database import SessionLocal, Base, engine
from app.models.user import User, RoleEnum
from app.core.security import hash_password

Base.metadata.create_all(bind=engine)

db = SessionLocal()

DEFAULT_EMAIL = "hr@company.com"
DEFAULT_PASSWORD = "ChangeMe123!"

existing = db.query(User).filter(User.email == DEFAULT_EMAIL).first()
if existing:
    print(f"User {DEFAULT_EMAIL} already exists, skipping.")
else:
    user = User(
        full_name="HR Admin",
        email=DEFAULT_EMAIL,
        hashed_password=hash_password(DEFAULT_PASSWORD),
        role=RoleEnum.HR,
    )
    db.add(user)
    db.commit()
    print(f"Created default HR user: {DEFAULT_EMAIL} / {DEFAULT_PASSWORD}")
    print("Log in and change this password immediately in a real deployment.")

db.close()
