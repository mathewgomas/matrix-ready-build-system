#!/bin/bash

set -e

echo "Stopping stale dev processes..."

pkill -f "next dev" || true
pkill -f "next-server" || true
pkill -f "tsx watch" || true

echo "Removing caches..."

rm -rf apps/web/.next
rm -rf .turbo

echo "✅ Cleanup complete"
