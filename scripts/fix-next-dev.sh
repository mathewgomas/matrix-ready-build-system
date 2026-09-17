#!/usr/bin/env bash

set +e

echo "Cleaning Next.js development environment..."

echo "Stopping anything using port 3001..."
fuser -k 3001/tcp 2>/dev/null

echo "Stopping Next.js dev servers..."
pkill -f "^next dev" 2>/dev/null

echo "Removing Next.js dev cache..."
rm -rf apps/web/.next/dev

echo "Done."
exit 0
