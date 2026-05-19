import requests
from requests.exceptions import RequestException

FASTAPI_URL = "http://fastapi:8001/process/"

def call_fastapi(*, text: str, auth_header: str) -> dict:
    try:
        response = requests.post(
            FASTAPI_URL,
            json={"text": text},
            headers={
                "Authorization": auth_header,
                "Content-Type": "application/json",
            },
            timeout=5,
            proxies={
                "http": None,
                "https": None,
            },
        )
        response.raise_for_status()
        return response.json()

    except RequestException as e:
        return {
            "source": "django",
            "error": "FastAPI service unavailable",
            "details": str(e),
        }
