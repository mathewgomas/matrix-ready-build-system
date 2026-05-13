import pytest
from fastapi import HTTPException

from apps.gateway.security.jwt import verify_access_token
from tests.utils import make_test_token


def test_verify_access_token_invalid_signature():
    # Create a valid token
    token = make_test_token(sub="user_123")

    # Tamper with the token to break the signature
    forged_token = token + "tampered"

    # verify_access_token must reject forged tokens
    with pytest.raises(HTTPException) as exc:
        verify_access_token(forged_token)

    # Assert correct HTTP status
    assert exc.value.status_code == 401

    # Assert error indicates invalid or expired token
    assert "invalid" in exc.value.detail.lower()
