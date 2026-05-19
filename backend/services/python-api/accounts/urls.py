from django.urls import path
from .views import process_view

urlpatterns = [
    path("process/", process_view),
]
