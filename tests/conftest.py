import pytest
from fastapi import FastAPI, Depends
from fastapi.testclient import TestClient

from apps.gateway.security.dependencies import get_current_user, require_admin

@pytest.fixture
def app():
    app = FastAPI()

    @app.get("/protected")
    def protected_route(user=Depends(get_current_user)):
        return {"user_id": user["sub"]}

    @app.get("/admin")
    def admin_route(admin=Depends(require_admin)):
        return {"admin_id": admin["sub"]}

    return app


@pytest.fixture
def client(app):
    return TestClient(app)
