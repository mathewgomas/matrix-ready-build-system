#!/bin/bash

for file in scripts/*.sh; do
  echo "Checking $file"
  bash -n "$file"
done

echo "All shell scripts OK"
