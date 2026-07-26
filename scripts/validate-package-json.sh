#!/bin/bash

set -e

node -e "
const fs=require('fs');
JSON.parse(fs.readFileSync('package.json','utf8'));
console.log('package.json valid');
"
