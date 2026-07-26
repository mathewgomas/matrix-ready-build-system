#!/bin/bash

COMMITS=$(git log --since="7 days ago" --pretty=format:"%s")

echo "- CI/CD reliability improves when environment variables are validated early."
echo "- Automated metrics collection reduces manual reporting effort."
echo "- Playwright authentication is more stable when using persisted auth state."
echo "- Consistent commit messages make reporting and categorization easier."

grep -qiE "playwright|auth state|authentication" <<< "$COMMITS" \
  && echo "- Persisted authentication and Playwright state improved E2E test reliability."

grep -qiE "workflow|ci|github actions" <<< "$COMMITS" \
  && echo "- Early validation of CI environment variables reduces deployment failures."

grep -qiE "automation|metrics|journal" <<< "$COMMITS" \
  && echo "- Automated metrics and journal generation reduce manual reporting effort."

grep -qiE "quality|type safety|format" <<< "$COMMITS" \
  && echo "- Continuous quality improvements keep lint, build, and test pipelines healthy."
