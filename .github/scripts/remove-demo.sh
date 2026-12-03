#!/usr/bin/env bash
# Removes the demo's containers and demo-app/ (its apps, venvs and pip's cache).
#   bash .github/scripts/remove-demo.sh
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
docker rm -f flask-steps-3-1-3 flask-steps-2-3-3 > /dev/null 2>&1
rm -rf "${ROOT:?}/demo-app"
echo "The demo is removed."
