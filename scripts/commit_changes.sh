#!/bin/bash

set -e

cd ~/projects

git status

git add .

git commit -m "Automated reporting update $(date +%Y-%m-%d_%H-%M)" || true

git push origin main

echo "Commit and push completed"

