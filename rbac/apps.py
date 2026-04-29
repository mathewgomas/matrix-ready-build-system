from django.apps import AppConfig


class RbacConfig(AppConfig):
    name = "rbac"

    def ready(self):
        from .services import get_user_permissions
        self.get_user_permissions = get_user_permissions

