from rest_framework.permissions import BasePermission


class HasPermission(BasePermission):
    """
    Generic RBAC permission checker.
    Usage:
        permission_classes = [HasPermission("users.read")]
    """

    def __init__(self, permission_code: str):
        self.permission_code = permission_code

    def has_permission(self, request, view):
        user = request.user
        return (
            user
            and user.is_authenticated
            and user.has_permission(self.permission_code)
        )


class HasAnyPermission(BasePermission):
    def __init__(self, *permission_codes):
        self.permission_codes = permission_codes

    def has_permission(self, request, view):
        user = request.user
        return (
            user
            and user.is_authenticated
            and user.has_any_permission(*self.permission_codes)
        )
