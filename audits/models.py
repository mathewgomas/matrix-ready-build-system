import uuid
from django.conf import settings
from django.db import models


class AuditLog(models.Model):
    """
    Append-only audit log.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Who performed the action (nullable for system actions)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )

    # What happened (e.g. "rbac.role.assigned")
    action = models.CharField(max_length=100)

    # What was affected (generic, flexible)
    target_type = models.CharField(max_length=100)
    target_id = models.CharField(max_length=100)

    # Optional structured metadata
    metadata = models.JSONField(blank=True, default=dict)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.action} on {self.target_type}:{self.target_id}"
