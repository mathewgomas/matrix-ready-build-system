from django.contrib import admin
from django.urls import path

from accounts.views import (
    CustomTokenObtainPairView,
    AdminOnlyView,
    ProfileView,
)

from rest_framework_simplejwt.views import TokenRefreshView


urlpatterns = [
    path("admin/", admin.site.urls),

    # 🔐 JWT
    path("auth/login/", CustomTokenObtainPairView.as_view(), name="jwt_login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="jwt_refresh"),

    # ✅ RBAC-protected endpoints
    path("admin-only/", AdminOnlyView.as_view(), name="admin_only"),
    path("profile/", ProfileView.as_view(), name="profile"),
]