from audits.services import record_audit
from .models import Workflow
from .transitions import WORKFLOW_TRANSITIONS


class InvalidTransition(Exception):
    pass


def transition_workflow(
    *,
    actor,
    workflow: Workflow,
    to_state: str,
    metadata: dict | None = None,
):
    allowed = WORKFLOW_TRANSITIONS.get(
        workflow.workflow_type, {}
    ).get(workflow.state, set())

    if to_state not in allowed:
        raise InvalidTransition(
            f"Cannot transition {workflow.workflow_type} "
            f"from {workflow.state} to {to_state}"
        )

    from_state = workflow.state
    workflow.state = to_state
    workflow.save(update_fields=["state", "updated_at"])

    record_audit(
        actor=actor,
        action="workflow.transition",
        target_type=workflow.workflow_type,
        target_id=workflow.id,
        metadata={
            "from": from_state,
            "to": to_state,
            **(metadata or {}),
        },
    )

    return workflow

