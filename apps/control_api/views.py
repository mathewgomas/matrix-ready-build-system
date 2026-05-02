from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model

from rbac.services import get_user_permissions
from workflows.models import Workflow

User = get_user_model()


def user_detail(request, user_id):
    user = get_object_or_404(User, id=user_id)

    return JsonResponse({
        "id": str(user.id),
        "email": user.email,
        "is_active": user.is_active,
    })


def user_permissions(request):
    user_id = request.GET.get("user_id")
    user = get_object_or_404(User, id=user_id)

    return JsonResponse({
        "user_id": str(user.id),
        "permissions": list(get_user_permissions(user)),
    })


def workflow_detail(request, workflow_id):
    wf = get_object_or_404(Workflow, id=workflow_id)

    return JsonResponse({
        "id": str(wf.id),
        "workflow_type": wf.workflow_type,
        "state": wf.state,
        "target_type": wf.target_type,
        "target_id": wf.target_id,
    })
