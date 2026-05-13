from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import logging

from apps.gateway.security.jwt import verify_token

logger = logging.getLogger(__name__)

app = FastAPI()

# ✅ Security scheme
security = HTTPBearer()


def verify_jwt(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    token = credentials.credentials

    if not token:
        raise HTTPException(status_code=401, detail="Missing token")

    logger.debug("JWT verification attempt")

    # ✅ Use centralized validation
    payload = verify_token(token)

    logger.debug("JWT verified successfully")

    return payload


@app.post("/process/")
async def process_data(payload: dict, user=Depends(verify_jwt)):
    return {
        "user_id": user.get("sub"),  # ✅ use standard JWT field
        "result": payload.get("text", "").upper(),
    }
