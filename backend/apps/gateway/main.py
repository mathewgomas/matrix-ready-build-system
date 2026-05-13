from fastapi import FastAPI

from apps.gateway.routes.auth import router as auth_router
from packages.rbac.permissions import ADMIN_ACCESS
from packages.rbac.decorators_fastapi import require_permissions


# ✅ STEP 1: create app FIRST
app = FastAPI()


# ✅ STEP 2: root route
@app.get("/")
def root():
    return {"message": "Gateway is running 🚀"}


# ✅ STEP 3: include auth routes
app.include_router(auth_router, prefix="/auth", tags=["auth"])


# ✅ STEP 4: permission-protected route
@app.get("/protected-resource")
@require_permissions(ADMIN_ACCESS)
async def protected_resource(current_user):
    return {
        "message": "Admin access granted",
        "user": current_user["sub"],
        "permissions": current_user["permissions"],
    }

