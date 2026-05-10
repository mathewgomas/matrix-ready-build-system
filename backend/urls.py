from django.contrib import admin
from django.urls import path
from django.http import JsonResponse
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from accounts.views import (
    RegisterView,
    ProfileView,
    AdminOnlyView,
)

def health(request):
    return JsonResponse({"status": "ok"}, status=200)

urlpatterns = [
    # ✅ Health check
    path("health/", health, name="health"),

    # ✅ Admin panel
    path("admin/", admin.site.urls),

    # 🔐 Auth
    path("auth/login/", TokenObtainPairView.as_view(), name="jwt_login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="jwt_refresh"),
    path("auth/register/", RegisterView.as_view(), name="register"),

    # 🔐 Protected
    path("profile/", ProfileView.as_view(), name="profile"),

    # ✅ Admin‑only
    path("admin-only/", AdminOnlyView.as_view(), name="admin_only"),
]
