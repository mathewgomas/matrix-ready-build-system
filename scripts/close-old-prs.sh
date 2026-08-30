#!/usr/bin/env bash

BRANCH=$(git branch --show-current)

gh pr list \
  --head "$BRANCH" \
  --json number,title
