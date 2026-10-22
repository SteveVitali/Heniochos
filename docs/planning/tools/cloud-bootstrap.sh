#!/usr/bin/env bash
# Prepare a cloud (claude.ai/code) checkout for the coordinator by recreating the
# gitignored inputs a fresh VM lacks. Idempotent. Prints names and counts only, never values.
#
#   bash docs/planning/tools/cloud-bootstrap.sh
#
# Reads from the cloud environment's variables:
#   HENIOCHOS_CONF_TERMS_B64   base64 of local-only-docs/confidentiality-terms.txt
#   HENIOCHOS_<NAME>           one per key named in .env.example (e.g. HENIOCHOS_E2B_API_KEY)
# The prefix keeps provider keys such as ANTHROPIC_API_KEY away from Claude Code itself.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

mkdir -p local-only-docs
if [ -n "${HENIOCHOS_CONF_TERMS_B64:-}" ]; then
  printf '%s' "$HENIOCHOS_CONF_TERMS_B64" | base64 -d > local-only-docs/confidentiality-terms.txt
  echo "terms: $(grep -c . local-only-docs/confidentiality-terms.txt) loaded"
else
  echo "terms: MISSING (set HENIOCHOS_CONF_TERMS_B64); confidentiality sweeps will fail" >&2
fi

umask 077
: > .env
for k in $(grep -oE '^[A-Z0-9_]+=' .env.example | tr -d '='); do
  v="$(printenv "HENIOCHOS_$k" || true)"
  if [ -n "$v" ]; then
    printf '%s=%s\n' "$k" "$v" >> .env
    echo "env: $k provided"
  else
    echo "env: $k not provided"
  fi
done

if [ ! -d "$HOME/agent-skills/.git" ]; then
  git clone --depth 1 https://github.com/SteveVitali/agent-skills.git "$HOME/agent-skills"
fi
mkdir -p "$HOME/heniochos-audits"
echo "agent-skills: $(git -C "$HOME/agent-skills" rev-parse --short HEAD); audits dir: $HOME/heniochos-audits"
