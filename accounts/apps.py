
from django.apps import AppConfig


class AccountsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "accounts"

    def ready(self):
        from django.contrib.auth import get_user_model
        from rbac.services import get_user_permissions

        User = get_user_model()

        def has_permission(self, permission_code: str) -> bool:
            return permission_code in get_user_permissions(self)

        def has_any_permission(self, *permission_codes) -> bool:
            user_perms = get_user_permissions(self)
            return any(p in user_perms for p in permission_codes)

        def has_all_permissions(self, *permission_codes) -> bool:
            user_perms = get_user_permissions(self)
            return all(p in user_perms for p in permission_codes)

        User.add_to_class("has_permission", has_permission)
        User.add_to_class("has_any_permission", has_any_permission)
        User.add_to_class("has_all_permissions", has_all_permissions)
