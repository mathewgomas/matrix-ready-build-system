def fake_user():
    return {"sub": "user_123", "role": "user"}


def test_protected_route_success(app, client):
    app.dependency_overrides[get_current_user] = fake_user

    response = client.get("/protected")

    assert response.status_code == 200
    assert response.json() == {"user_id": "user_123"}

    app.dependency_overrides.clear()
