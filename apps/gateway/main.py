from fastapi import FastAPI, Depends

from gateway.routes.auth import router as auth_router
from gateway.permissions import require_role

# ✅ STEP 1: create app FIRST
app = FastAPI()

# ✅ STEP 2: root route
@app.get("/")
def root():
    return {"message": "Gateway is running 🚀"}

# ✅ STEP 3: include routers
app.include_router(auth_router, prefix="/auth", tags=["auth"])


# ✅ STEP 4: protected route (AFTER app exists)
@app.get("/protected-resource")
async def protected_resource(
    user=Depends(require_role("admin")),
):
    return {
        "message": "Admin access granted",
        "user": user["sub"],
        "role": user["role"],
    }
