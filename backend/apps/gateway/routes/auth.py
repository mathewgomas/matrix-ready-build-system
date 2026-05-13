# apps/gateway/routes/auth.py

from fastapi import APIRouter, HTTPException, Form
from apps.gateway.security.auth_service import (
    verify_password,
    create_access_token,
)

# ✅ THIS MUST EXIST AT MODULE TOP LEVEL
router = APIRouter()


# ✅ Static dev users (NO hashing at import time)
FAKE_USERS = {
    "admin": {
        "username": "admin",
        "hashed_password": "$argon2id$v=19$m=65536,t=3,p=4$ISSk9B4jxNh7j1HqnfPe+w$/Ek6eT2KC5XpCHzLwEgJQkplZHOv/8RQVC+cXY8H1mU",
        "role": "admin",
        "permissions": ["admin.access"],
    },
    "user": {
        "username": "user",
        "hashed_password": "$argon2id$v=19$m=65536,t=3,p=4$LUWIESLkvNeaE0Jo7X1PqQ$jqFPhOjJxZ9QNEfEcjaYGBipzmRr60QuI+uI06vyx60",
        "role": "user",
        "permissions": ["user.read"],
    },
}


@router.post("/login")
def login(
    username: str = Form(...),
    password: str = Form(...),
):
    user = FAKE_USERS.get(username)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token(
        {
            "sub": username,
            "role": user["role"],
            "permissions": user["permissions"],
        }
    )

    return {
        "access_token": token,
        "token_type": "bearer",
    }
