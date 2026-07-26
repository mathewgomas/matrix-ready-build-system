#!/bin/bash

set -e

mkdir -p logs/archive

for file in logs/*.log
do
    [ -f "$file" ] || continue

    size=$(stat -c%s "$file")

    if [ "$size" -gt 1048576 ]
    then
        archive="logs/archive/$(basename "$file").$(date +%Y%m%d)"

        mv "$file" "$archive"

        touch "$file"

        echo "Rotated $file"
    fi
done
