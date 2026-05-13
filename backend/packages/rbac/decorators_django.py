from functools import wraps

from django.contrib.auth.decorators import login_required
from django.http import JsonResponse

from packages.rbac.services import get_user_permissions


def require_permissions(*required_permissions: str):
    """
    Django RBAC decorator.

    Usage:
        @require_permissions(USER_READ)
        def my_view(request):
            ...
    """
    def decorator(view_func):
        @login_required
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            user_permissions = get_user_permissions(request.user)

            if not user_permissions.intersection(required_permissions):
                return JsonResponse(
                    {"detail": "Insufficient permissions"},
                    status=403,
                )

            return view_func(request, *args, **kwargs)

        return _wrapped_view

    return decorator
