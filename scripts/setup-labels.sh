#!/usr/bin/env bash
# Create the factory's state labels in the GitHub repo (safe to re-run).
# Colours follow the brief: orange = you act, purple = the AI works, pink = n8n moves it on.
set -euo pipefail
REPO="${1:?usage: scripts/setup-labels.sh owner/name}"
label() { gh label create "$1" --repo "$REPO" --color "$2" --description "$3" --force; }
label "Ideas"              FDE7C8 "You: a rough task"
label "Refining"           E9DDFB "AI step: rewriting the task"
label "Ready for approval" FDE7C8 "You: read the AI's version, comment or approve"
label "Approved"           FCE1E8 "Only you set this. Waits for the factory"
label "Building"           E9DDFB "Coding agent at work on branch issue-N"
label "Waiting for you"    FDE7C8 "The agent asked a question: answer in a comment"
label "Stuck"              FDE7C8 "Failed or over 30 min: set Approved to retry, or close"
label "Your QA"            FDE7C8 "Review the pull request"
label "Done"               FCE1E8 "PR merged or issue closed"
label "Flagged"            D73A4A "PR changes existing tests or .github/: check carefully"
