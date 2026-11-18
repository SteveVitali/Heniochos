# spikes/U4-live-delivery — THROWAWAY

> **Throwaway spike.** Not product code. Nothing outside this directory may import, require,
> reference in a build config, or copy code from it. It may be deleted at any time without loss:
> the durable result is the measurement sheet
> `docs/design/U4_artifacts/spike-live-delivery.md`.

- **Owning unit:** `U4` (`docs/design/U4_server_api.md`)
- **Question:** What is the cross-process live-delivery latency (Postgres `NOTIFY` wake-up plus cursor read;
  SQLite `data_version` polling by a second local process), p50 and p99, measured from the writer's
  acknowledged commit to the moment a second process holds the committed rows? (OBS-R2-003)
- **Budget:** local only, $0. No paid calls; no network service beyond 127.0.0.1.
- **Credentials (names only):** none. The throwaway Postgres container uses trust authentication and is
  bound to 127.0.0.1 only; no password exists.

## Layout

```
spikes/U4-live-delivery/
  README.md          this file
  package.json       "private": true, exact-pinned pg@8.23.1, no workspaces
  package-lock.json  committed (installed with npm install --before=2026-10-19T00:00:00Z --ignore-scripts;
                     14 packages; sha256 481c968bf2a644f093e167e9f2a2092132c5e8ce2b1e9f244204806dc37b1893)
  run.mjs            orchestrator: clock check, Postgres RTT baseline, every condition as
                     1 warm-up (discarded, counted) + N replicates, fresh store per replicate
  proc.mjs           one child process per role (sqlite writer/consumer/in-process, pg writer/consumer, clock)
  summarize.mjs      out/raw-<tag>.jsonl -> out/summary-<tag>.{json,md}
  pg-up.sh, pg-down.sh   create / remove exactly one container (u4-spike-pg) and one volume (u4-spike-pgdata)
                     from the pre-existing image postgres:16.4-alpine (never removed by this spike)
  out/               raw outputs (gitignored)
```

## Run

```sh
# from the repo root; Node tarballs verified against nodejs.org SHASUMS256 (L1's copies)
N26=~/heniochos-audits/_tools/L1/node-v26.12.0-darwin-arm64/bin/node
N24=~/heniochos-audits/_tools/L1/node-v24.22.0-darwin-arm64/bin/node
(cd spikes/U4-live-delivery && npm ci --ignore-scripts)
bash spikes/U4-live-delivery/pg-up.sh                       # needs >= 8 GiB free disk; binds 127.0.0.1:55433
$N26 spikes/U4-live-delivery/run.mjs --reps 5 --warmup 1 --groups 200 --tag v26.12.0
$N24 spikes/U4-live-delivery/run.mjs --reps 5 --warmup 1 --groups 200 --tag v24.22.0 \
     --only sqlite-poll-1ms,sqlite-poll-5ms,pg-notify,pg-notify-4w
node spikes/U4-live-delivery/summarize.mjs v26.12.0
node spikes/U4-live-delivery/summarize.mjs v24.22.0
bash spikes/U4-live-delivery/pg-down.sh                     # removes the container and the volume
```

## Rules

1. No secrets: child processes get an empty environment (`env: {}`); configuration arrives as argv JSON.
2. Hard caps: 200 commit groups per replicate, fixed condition list, 300 ms drain wait; no paid calls.
3. Before copying anything from `out/` into `_artifacts/`, run `node --env-file=.env docs/planning/tools/secrets-sweep.mjs`.
4. The owning worker writes only this tree, its note, its `_artifacts/` and its WIP path. Deleting the tree
   loses nothing the note needs.
