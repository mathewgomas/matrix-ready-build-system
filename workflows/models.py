import uuid
from django.conf import settings
from django.db import models


class Workflow(models.Model):
    """
    Represents a business entity going through a workflow.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Example: "user_onboarding", "invoice_approval"
    workflow_type = models.CharField(max_length=100)

    # Example states: "pending", "approved", "rejected"
    state = models.CharField(max_length=50)

    # Generic target reference
    target_type = models.CharField(max_length=100)
    target_id = models.CharField(max_length=100)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="created_workflows",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["workflow_type", "state"]),
            models.Index(fields=["target_type", "target_id"]),
        ]

    def __str__(self):
        return f"{self.workflow_type}:{self.state}"

