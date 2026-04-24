from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rbac.models import Role
from rbac.services import get_user_permissions


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # ✅ Add basic identity
        token["username"] = user.username

        # ✅ Add roles
        roles = Role.objects.filter(userrole__user=user).values_list("name", flat=True)
        token["roles"] = list(roles)

        # ✅ Add permissions
        token["permissions"] = list(get_user_permissions(user))

        return token