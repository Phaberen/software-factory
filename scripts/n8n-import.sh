#!/usr/bin/env bash
# Import (or re-import after review) the workflow JSON from n8n/workflows into the running n8n.
# Each workflow has a fixed id, so re-importing replaces it instead of making a copy.
set -euo pipefail
export MSYS_NO_PATHCONV=1   # Git Bash on Windows: do not rewrite container paths
cd "$(dirname "$0")/.."
for f in n8n/workflows/*.json; do
  echo "importing $f"
  docker compose exec -T n8n n8n import:workflow --input="/home/node/.n8n-files/$f"
done
