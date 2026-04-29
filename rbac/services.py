from rbac.models import Role, Permission


def get_user_permissions(user):
    """
    Returns a set of permission codes for the given user.
    """
    if not user.is_authenticated:
        return set()

    roles = Role.objects.filter(userrole__user=user).distinct()
    permissions = Permission.objects.filter(role__in=roles).values_list(
        "code", flat=True
    )

    return set(permissions)
