#!/bin/bash

set -e

echo "=== Test 1: Valid PDF ==="
python scripts/validate_pdf.py

echo
echo "=== Test 2: Missing PDF ==="

PDF=$(find journals/week*y -type f*-name "*.pdf" -printf '%T@ %p\n' \
  | sort -nr \
  | head -1 \
  | cut -d' ' -f2-)

mv "$PDF" "$PDF.bak"

python scripts/validate_pdf.py || \
echo "PASS: Missing PDF detected"

mv "$PDF.bak" "$PDF"

echo
echo "=== Test 3: Corrupted PDF ==="

cp "$PDF" "$PDF.original"

echo "corrupted pdf" > "$PDF"

python scripts/validate_pdf.py || \
echo "PASS: Corrupted PDF detected"

mv "$PDF.original" "$PDF"

echo
echo "All PDF validation tests completed"
