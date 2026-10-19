#!/usr/bin/env bash
set -e

echo "Testing DNS..."
nslookup github.com >/dev/null

echo "Testing GitHub SSH..."
ssh -T -o BatchMode=yes -o ConnectTimeout=5 git@github.com 2>&1 || true

echo "Testing Internet..."
ping -c 1 github.com >/dev/null

echo "Network OK"
