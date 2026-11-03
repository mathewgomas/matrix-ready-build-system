#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR=".recovery/env_backups"
mkdir -p "$BACKUP_DIR"

for env_file in .env apps/api/.env apps/web/.env.local; do
  if [ -f "$env_file" ]; then
    dest="$BACKUP_DIR/$(echo "$env_file" | tr '/' '_').bak"
    cp "$env_file" "$dest"
  fi
done
