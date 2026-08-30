#!/usr/bin/env bash
set -euo pipefail

BACKUP_BRANCH="backup-$(date +%Y%m%d-%H%M%S)"

git branch "$BACKUP_BRANCH"

echo "✅ Backup created: $BACKUP_BRANCH"
