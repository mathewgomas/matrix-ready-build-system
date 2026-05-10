from jose import jwt
from datetime import datetime, timedelta

TEST_SECRET_KEY = "test-secret-key-DO-NOT-USE-IN-PROD"
TEST_ALGORITHM = "HS256"

def make_test_token(
    *,
    sub="user_123",
    role="user",
    expires_delta=None
):
    payload = {
        "sub": sub,
        "role": role,
        "iat": datetime.utcnow(),
    }

    if expires_delta:
        payload["exp"] = datetime.utcnow() + expires_delta
    else:
        payload["exp"] = datetime.utcnow() + timedelta(minutes=15)

    return jwt.encode(payload, TEST_SECRET_KEY, algorithm=TEST_ALGORITHM)
