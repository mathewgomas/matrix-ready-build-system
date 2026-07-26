#!/bin/bash

git log \
  --since="7 days ago" \
  --pretty=format:"%s" \
  | grep -iE "quality|cleanup|format|type safety|refactor" \
  || true
