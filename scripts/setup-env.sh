#!/usr/bin/env bash

set -e

# Create .env if missing
if [ ! -f .env ]; then
  cp .env.example .env
fi

# Update UID
if grep -q '^LOCAL_UID=' .env; then
  sed -i "s/^LOCAL_UID=.*/LOCAL_UID=$(id -u)/" .env
else
  echo "LOCAL_UID=$(id -u)" >> .env
fi

# Update GID
if grep -q '^LOCAL_GID=' .env; then
  sed -i "s/^LOCAL_GID=.*/LOCAL_GID=$(id -g)/" .env
else
  echo "LOCAL_GID=$(id -g)" >> .env
fi

echo "✅ .env updated"
