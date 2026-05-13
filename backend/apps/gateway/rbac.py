from functools import wraps
from fastapi import Depends, HTTPException, status
from auth.jwt import get_current_user  # your existing dependency

def require_permissions(*required_permissions: str):
    def decorator(endpoint):
        @wraps(endpoint)
        async def wrapper(
            *args,
            current_user=Depends(get_current_user),
            **kwargs,
        ):
            user_permissions = set(current_user.get("permissions", []))

            if not user_permissions.intersection(required_permissions):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Insufficient permissions",
                )

            return await endpoint(*args, **kwargs)

        return wrapper
    return decorator
