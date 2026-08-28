#!/usr/bin/env bash
set -e

echo "Checking TypeScript syntax..."
pnpm typecheck

echo "Checking ESLint..."
pnpm lint

echo "Syntax check passed"

