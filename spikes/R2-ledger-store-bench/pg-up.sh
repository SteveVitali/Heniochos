#!/usr/bin/env bash
# THROWAWAY R2 spike: create and start a throwaway Postgres 16 cluster outside the repo, bound to 127.0.0.1.
# Runs initdb as the non-root postgres user (initdb refuses root); trust auth is reachable from 127.0.0.1 only.
set -euo pipefail
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}
PGD=${R2_PGD:-/var/lib/postgresql/R2-spike}
mkdir -p "$PGD" && chown postgres:postgres "$PGD"
if [ ! -d "$PGD/data" ]; then
  runuser -u postgres -- "$PGBIN/initdb" -D "$PGD/data" -U bench --auth=trust --encoding=UTF8 --locale=C.UTF-8 > "$PGD/initdb.log"
  printf "listen_addresses = '127.0.0.1'\nport = 55432\nunix_socket_directories = '%s'\nmax_connections = 50\n" "$PGD" >> "$PGD/data/postgresql.conf"
fi
runuser -u postgres -- "$PGBIN/pg_ctl" -D "$PGD/data" -l "$PGD/server.log" -w start
runuser -u postgres -- "$PGBIN/psql" -h 127.0.0.1 -p 55432 -U bench -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'ledger'" | grep -q 1 \
  || runuser -u postgres -- "$PGBIN/psql" -h 127.0.0.1 -p 55432 -U bench -d postgres -c "CREATE DATABASE ledger"
