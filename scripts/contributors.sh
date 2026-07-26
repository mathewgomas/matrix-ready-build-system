#!/bin/bash

echo "| Contributor | Commits |"
echo "|------------|---------|"

git shortlog -sn --since="7 days ago" |
while read -r count author
do
  echo "| $author | $count |"
done
