#!/usr/bin/env bash
# Create the GitHub credential in n8n from a fine-grained token, without the token touching the repo.
# usage: scripts/n8n-credential.sh   (asks for the token; scope it to this repo only:
#        Issues: read/write, Pull requests: read/write, Contents: read, Metadata: read)
set -euo pipefail
export MSYS_NO_PATHCONV=1   # Git Bash on Windows: do not rewrite container paths
cd "$(dirname "$0")/.."
read -rsp "Fine-grained GitHub token: " TOKEN; echo
OWNER=$(grep '^FACTORY_OWNER=' .env | cut -d= -f2 | awk '{print $1}')
tmp=$(mktemp)
printf '[{"id":"factoryGithub001","name":"GitHub (factory)","type":"githubApi","data":{"server":"https://api.github.com","user":"%s","accessToken":"%s"}}]' "$OWNER" "$TOKEN" > "$tmp"
docker compose cp "$tmp" n8n:/tmp/cred.json
docker compose exec -T n8n n8n import:credentials --input=/tmp/cred.json
docker compose exec -T n8n rm /tmp/cred.json
rm "$tmp"
echo "Credential 'GitHub (factory)' imported."
