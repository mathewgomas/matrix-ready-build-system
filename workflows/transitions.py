WORKFLOW_TRANSITIONS = {
    "user_onboarding": {
        "pending": {"approved", "rejected"},
        "approved": set(),
        "rejected": set(),
    },
    "invoice_approval": {
        "draft": {"submitted"},
        "submitted": {"approved", "rejected"},
        "approved": set(),
        "rejected": set(),
    },
}

