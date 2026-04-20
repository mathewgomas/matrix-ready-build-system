from django.contrib import admin
from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]
urlpatterns = [
    path('admin/', admin.site.urls),

    # 🔐 JWT auth
    path('auth/login/', TokenObtainPairView.as_view(), name='jwt_login'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='jwt_refresh'),
]
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "your_db",
        "USER": "your_user",
        "PASSWORD": "your_password",
        "HOST": "172.25.96.1",  # ← Windows IP
        "PORT": "5432",
    }
}