#!/bin/bash

set -e

cd /home/mathe/projects

pnpm metrics:weekly
pnpm journal:daily
