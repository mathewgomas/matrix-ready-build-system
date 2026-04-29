from django.apps import AppConfig, apps
from django.contrib.auth import get_user_model


class AccountsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "accounts"

    def ready(self):
        User = get_user_model()

        def _get_user_permissions(user):
            # Lazy access AFTER app registry is ready
            rbac_app = apps.get_app_config("rbac")
            return rbac_app.get_user_permissions(user)

        def has_permission(self, permission_code: str) -> bool:
            return permission_code in _get_user_permissions(self)

        def has_any_permission(self, *permission_codes) -> bool:
            perms = _get_user_permissions(self)
            return any(p in perms for p in permission_codes)

        def has_all_permissions(self, *permission_codes) -> bool:
            perms = _get_user_permissions(self)
            return all(p in perms for p in permission_codes)

        User.add_to_class("has_permission", has_permission)
        User.add_to_class("has_any_permission", has_any_permission)
        User.add_to_class("has_all_permissions", has_all_permissions)
