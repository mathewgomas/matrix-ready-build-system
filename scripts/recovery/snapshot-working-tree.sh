#!/usr/bin/env bash
set -euo pipefail

SNAPSHOT_DIR=".recovery/snapshots"
mkdir -p "$SNAPSHOT_DIR"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
SNAPSHOT_FILE="$SNAPSHOT_DIR/worktree_$TIMESTAMP.patch"

# Save dirty working tree diff without altering current workspace
git diff HEAD > "$SNAPSHOT_FILE" 2>/dev/null || true

# Keep only the last 20 snapshots to conserve disk space
ls -1t "$SNAPSHOT_DIR"/worktree_*.patch | tail -n +21 | xargs -r rm -f
