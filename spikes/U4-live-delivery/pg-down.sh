#!/usr/bin/env bash
# THROWAWAY U4 spike: remove exactly what pg-up.sh created (container u4-spike-pg, volume u4-spike-pgdata).
# Never removes the postgres:16.4-alpine image, which this spike did not create.
set -uo pipefail
docker rm -f u4-spike-pg >/dev/null 2>&1 || true
docker volume rm u4-spike-pgdata >/dev/null 2>&1 || true
docker ps -a --filter name=u4-spike --format '{{.Names}}'
docker volume ls --filter name=u4-spike --format '{{.Name}}'
