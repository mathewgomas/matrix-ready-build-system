#!/bin/bash

git log \
  --since="7 days ago" \
  --pretty=format:"%s" \
  | grep -iE "^fix:|fix|correct" \
  || true
