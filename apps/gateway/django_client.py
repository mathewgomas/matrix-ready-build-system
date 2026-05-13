import httpx
from fastapi import HTTPException

from config import (
    DJANGO_INTERNAL_BASE_URL,
    DJANGO_INTERNAL_TOKEN,
)


async def get_user_permissions(user_id: str) -> set:
    url = f"{DJANGO_INTERNAL_BASE_URL}/rbac/permissions/"
    headers = {"X-Internal-Token": DJANGO_INTERNAL_TOKEN}

    async with httpx.AsyncClient() as client:
        response = await client.get(
            url,
            headers=headers,
            params={"user_id": user_id},
        )

    if response.status_code != 200:
        raise HTTPException(status_code=500, detail="RBAC lookup failed")

    return set(response.json()["permissions"])
