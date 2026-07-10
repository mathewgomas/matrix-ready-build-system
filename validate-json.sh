#!/bin/bash

failed=0

for file in $(find . -name package.json -type f)
do
  node -e "
    JSON.parse(require('fs').readFileSync('$file','utf8'));
  " > /dev/null 2>&1

  if [ $? -eq 0 ]; then
    echo "OK    : $file"
  else
    echo "ERROR : $file"
    failed=1
  fi
done

exit $failed
