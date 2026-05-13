from functools import wraps
from fastapi import Depends, HTTPException, status
from apps.gateway.dependencies import get_current_user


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


def require_role(*required_roles: str):
    """Dependency to check if user has one of the required roles."""
    async def check_role(current_user=Depends(get_current_user)):
        user_role = current_user.get("role")
        if user_role not in required_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role",
            )
        return current_user
    return check_role
