#!/usr/bin/env bash
# THROWAWAY R2 spike: stop the throwaway cluster (add --delete to remove its data directory).
set -euo pipefail
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}
PGD=${R2_PGD:-/var/lib/postgresql/R2-spike}
runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGD/data" -m fast -w stop || true
if [ "${1:-}" = "--delete" ]; then rm -rf "$PGD"; fi
