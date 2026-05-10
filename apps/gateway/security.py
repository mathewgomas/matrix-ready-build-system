import os
from jwt import ExpiredSignatureError, InvalidTokenError
from fastapi import HTTPException, status
from apps.gateway.security.jwt import verify_token

payload = verify_token(token)

SECRET_KEY = os.environ.get("SECRET_KEY")
ALGORITHM = "HS256"

if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is not set")

def verify_token(token: str) -> dict:
    try:
            options={
                "verify_signature": True,
                "verify_exp": True,
            }
        )

        # Required claim validation
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        return payload

    except ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired",
        )

    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )
