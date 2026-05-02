from django.urls import path
from . import views

urlpatterns = [
    path("users/<uuid:user_id>/", views.user_detail),
    path("rbac/permissions/", views.user_permissions),
    path("workflows/<uuid:workflow_id>/", views.workflow_detail),
]
