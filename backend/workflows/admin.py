from django.contrib import admin
from .models import Workflow


@admin.register(Workflow)
class WorkflowAdmin(admin.ModelAdmin):
    list_display = (
        "workflow_type",
        "state",
        "target_type",
        "target_id",
        "created_at",
    )
    list_filter = ("workflow_type", "state")
    readonly_fields = (
        "id",
        "workflow_type",
        "target_type",
        "target_id",
        "created_by",
        "created_at",
        "updated_at",
    )
