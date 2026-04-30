from django.contrib import admin
from django.urls import path, include

from accounts.views import CustomTokenObtainPairView
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path("admin/", admin.site.urls),

    # 🔐 JWT
    path("auth/login/", CustomTokenObtainPairView.as_view(), name="jwt_login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="jwt_refresh"),

    # ✅ CONTROL-PLANE INTERNAL APIs
    path("internal/", include("control_api.urls")),
]
