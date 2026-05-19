from django.http import JsonResponse
from .services.fastapi_client import call_fastapi

def process_view(request):
    auth_header = request.headers.get("Authorization")

    if not auth_header:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    # ✅ CRITICAL: remove any hidden whitespace/newlines
    auth_header = auth_header.strip()

    data = call_fastapi(
        text="hello from django",
        auth_header=auth_header,
    )
    return JsonResponse(data)
