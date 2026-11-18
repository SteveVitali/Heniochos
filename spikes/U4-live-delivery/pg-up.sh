#!/usr/bin/env bash
# THROWAWAY U4 spike: start a throwaway Postgres 16 container bound to 127.0.0.1 only.
# Uses the pre-existing image postgres:16.4-alpine (not created by this spike; never removed by it).
# Creates exactly one container (u4-spike-pg) and one named volume (u4-spike-pgdata); pg-down.sh removes both.
# Trust auth is reachable only from 127.0.0.1 on the host; no password or credential exists.
set -euo pipefail
NAME=u4-spike-pg
VOL=u4-spike-pgdata
PORT=${U4_PGPORT:-55433}
docker volume create "$VOL" >/dev/null
docker run -d --name "$NAME" \
  -p 127.0.0.1:${PORT}:5432 \
  -v "$VOL":/var/lib/postgresql/data \
  -e POSTGRES_HOST_AUTH_METHOD=trust \
  -e POSTGRES_USER=bench -e POSTGRES_DB=ledger \
  postgres:16.4-alpine \
  -c synchronous_commit=on -c fsync=on -c max_connections=50 >/dev/null
for i in $(seq 1 60); do
  if docker exec "$NAME" pg_isready -U bench -d ledger -h 127.0.0.1 >/dev/null 2>&1; then
    docker exec "$NAME" psql -U bench -d ledger -Atc "select version()"
    exit 0
  fi
  sleep 1
done
echo "postgres did not become ready" >&2
exit 1
