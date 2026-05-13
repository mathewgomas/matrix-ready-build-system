from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError

from apps.gateway.security.jwt import verify_token

app = FastAPI()

# ✅ Security scheme
security = HTTPBearer()

# ✅ MUST match Django settings.py EXACTLY
SECRET_KEY = 'django-insecure-js5mf%&a!w6z_71z5*hvvdncxd_y6t%-6b2@f7=ze^pw=z$jyg'
ALGORITHM = "HS256"


def verify_jwt(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    print("=== FASTAPI AUTH DEBUG ===")
    print("scheme:", credentials.scheme)
    print("token (raw):", repr(credentials.credentials))
    print("token length:", len(credentials.credentials))

    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={
                "verify_aud": False,
                "verify_iss": False,
            },
        )
        print("JWT OK payload:", payload)
        return payload

    except JWTError as e:
        print("JWT ERROR:", str(e))
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@app.post("/process/")
async def process_data(payload: dict, user=Depends(verify_jwt)):
    return {
        "user_id": user.get("user_id"),
        "result": payload.get("text", "").upper(),
    }
