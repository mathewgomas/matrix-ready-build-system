from fastapi import APIRouter, HTTPException
from gateway.security.auth_service import hash_password, verify_password, create_access_token

router = APIRouter()


# 🧑‍💻 "Database-like" users (production pattern)
fake_users = {
    "admin": {
        "username": "admin",
        "hashed_password": hash_password("admin123"),
        "role": "admin",
        "permissions": ["admin.access"]
    },
    "user": {
        "username": "user",
        "hashed_password": hash_password("user123"),
        "role": "user",
        "permissions": ["user.read"]
    }
}


@router.post("/login")
def login(username: str, password: str):

    user = fake_users.get(username)

    if not user or not verify_password(password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({
        "sub": username,
        "role": user["role"],
        "permissions": user["permissions"]
    })

    return {
        "access_token": token,
        "token_type": "bearer"
    }
