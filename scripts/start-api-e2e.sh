#!/usr/bin/env bash

set -e

fuser -k 4000/tcp 2>/dev/null || true

export E2E=true
export NODE_ENV=development

pnpm --filter api dev >/tmp/api-e2e.log 2>&1 &

