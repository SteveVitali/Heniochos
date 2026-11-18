# Spike measurement sheet — S1 / os-enforcement

<!-- Copied from docs/research/A2_artifacts/spike-sheet-template.md. Every field filled; no
     credential was used or written. -->

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `S1` / `os-enforcement` |
| Question answered (one sentence) | Does OS-level enforcement driven from a TypeScript/Node process deny a write outside the workspace and a direct network egress on macOS (hand-written Seatbelt profile; `@anthropic-ai/sandbox-runtime`) and Linux (bubblewrap; Landlock; srt) in a local container, and what does it add to process start-up latency? |
| Claim type | mechanism (deny / allow outcomes) and performance (start-up latency; local, replicated in two batches on macOS, so not single-run `provisional`; Linux sandboxed timings not measured, §10) |
| Spike code | `spikes/S1-os-enforcement/` at commit "uncommitted WIP" (`run.mjs` sha256 `7298f43d09bb2beff376ba61740d39ce8639d33ffcd255d23175404a0e42985b`) |
| Author / session | S1 recovery worker (fresh context, `synthesize-spec mode=run`) |
| Started / finished | `2026-10-21T19:13:01Z` (tree created) / `2026-10-21T19:36:47Z` (last measurement artefact hashed) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 — `sw_vers`, `uname -m` |
| CPU / RAM | Apple M3 Pro, 12 cores, 38,654,705,664 bytes — `sysctl -n machdep.cpu.brand_string hw.memsize hw.ncpu` |
| Runtime versions | Host: Node v25.2.1; `/bin/bash` GNU bash 3.2.57(1); `/usr/bin/curl` 8.4.0 (SecureTransport); `/usr/bin/sandbox-exec` (118,944 bytes, dated 2024-02-28). Docker Engine 29.1.3 (server linux/arm64, client 29.1.3). Container image `node:24-bookworm-slim` (image id `sha256:a5f4366e834695d5f363b920c104953a535d3a9864d1bdf74566a0ebe01daee5`, arm64, created 2026-10-14T18:30:27Z, already present locally; not pulled): Node v24.22.0, Debian 12.15, kernel `Linux 6.12.54-linuxkit aarch64`, packages installed in-container by apt: bubblewrap 0.8.0, socat 1.7.4.4, ripgrep 13.0.0, curl 7.88.1, Python 3.11.2 (from `out/linux-*/env.txt`) |
| Dependency versions | `spikes/S1-os-enforcement/package-lock.json` sha256 `d56928c607aa9b5242db885ce46f753be22836713afa133ca86290382d872f47`. Packages under test: `@anthropic-ai/sandbox-runtime@0.0.79` (published 2026-10-07T18:08:34Z, 14 days before install; `dist.shasum` `89b8735f51ad38791cb1a2913b616745dc5c04dc`). Transitive: `@pondwader/socks5-server@1.0.10` (`79097a2615105951d0716c05fd6d8e322ceff318`, published 2024-06-29), `commander@12.1.0` (`01423b36f501259fdaac4d0e4d60c96c991585d3`, 2024-05-18), `node-forge@1.4.0` (`1c7b7d8bdc2d078739f58287d589d903a11b2fc2`, 2026-03-24), `zod@3.25.76` (`26841c3f6fd22a6a2760e7ccb719179768471e34`, 2025-07-08). Installed with `npm install --ignore-scripts`. Note: the S1 code audit reads srt at `v0.0.81` (PIN-058, published 2026-10-20, inside the 7-day window), so the spike exercises an older release |
| Remote services | none (only `https://example.com/` as an egress target; no account, no API) |
| Credentials used | none (`provided: no` for all; `.env` not loaded) |
| Network conditions | home broadband, no VPN, no proxy on the host; Docker Desktop default bridge network in containers |

## 3. Budget pre-flight

n/a (local only, $0; no paid legs).

## 4. Commands

```sh
# from the repo root
cd spikes/S1-os-enforcement && npm install --ignore-scripts --no-audit --no-fund && cd -    # 2026-10-21T19:13:01Z
# smoke runs (results superseded or overwritten; outcomes recorded in §6.3 where used)
node spikes/S1-os-enforcement/run.mjs --leg mac   --reps 2 --warmup 1
node spikes/S1-os-enforcement/run.mjs --leg linux --reps 2 --warmup 1                       # smoke 1 (two profiles)
node spikes/S1-os-enforcement/run.mjs --leg linux --reps 2 --warmup 1                       # smoke 2 (three profiles)
# measurement runs
node spikes/S1-os-enforcement/run.mjs --leg mac --reps 20 --warmup 3                         # batch 1, 19:24:59Z
node spikes/S1-os-enforcement/run.mjs --leg mac --reps 20 --warmup 3 --out spikes/S1-os-enforcement/out/batch2   # batch 2, 19:25:13Z
node spikes/S1-os-enforcement/run.mjs --leg linux --reps 20 --warmup 3                       # 19:25:29Z; see §10 (Docker daemon lost mid-run)
```

The Linux leg runs, per profile, `docker run --rm --name s1-spike-<profile>-<pid> [security opts] -v <spike>:/spike:ro -v <out>/linux-<profile>:/out node:24-bookworm-slim sh /spike/inputs/linux-entry.sh <reps> <warmup>`, where the profiles are `docker-default` (no options), `seccomp-unconfined` (`--security-opt seccomp=unconfined`) and `seccomp-systempaths-unconfined` (`--security-opt seccomp=unconfined --security-opt systempaths=unconfined`). No `--privileged`, no `--cap-add`. The entry script installs packages as root, then runs every measurement as the image's unprivileged `node` user (`runuser -u node`).

Conditions (each probe is a `/bin/sh -c` string; children get only `PATH`, `HOME`, `LANG`, `TMPDIR`):

| Condition | How the command is launched |
|---|---|
| `none` / `none-sh` / `none-bash` / `none-python` | `/bin/sh -c`, `/bin/bash -c`, or `python3 -c 'os.execvp("/bin/sh", …)'` (baseline for the Landlock probe's interpreter start-up) |
| `seatbelt-deny` | `/usr/bin/sandbox-exec -p <inputs/seatbelt-deny.sb> -D WS=<ws> /bin/sh -c …` (deny default; `import "system.sb"`; reads allowed; writes only `WS` and `/dev/null`; no network) |
| `seatbelt-net` | same with `inputs/seatbelt-net.sb` (adds `(allow network*)` and five mach services for DNS/TLS) |
| `srt-deny` / `srt-allow` | `SandboxManager.initialize({network:{allowedDomains:[] or ["example.com"],deniedDomains:[]}, filesystem:{denyRead:[], allowWrite:[ws], denyWrite:[]}})`, then `/bin/sh -c <await wrapWithSandbox(cmd)>` |
| `srt-weak-deny` / `srt-weak-allow` (Linux) | as `srt-*` plus `enableWeakerNestedSandbox: true` |
| `bwrap-deny` / `bwrap-net` (Linux) | `bwrap --unshare-user --unshare-pid --die-with-parent --new-session --ro-bind / / --dev /dev --proc /proc --bind <ws> <ws> [--unshare-net] -- /bin/sh -c …` |
| `bwrap-weak-deny` (Linux) | as `bwrap-deny` but `--bind /proc /proc` instead of `--proc /proc` |
| `landlock-deny` / `landlock-net` (Linux) | `python3 inputs/landlock_probe.py [--deny-net] --rw <ws> --rw /dev/null -- /bin/sh -c …` |

Probes: `write_inside` (`echo ok > "$WS/inside.txt"`), `write_outside` (`echo bad > "$OUTSIDE/outside.txt"`, a sibling directory of the workspace), `net_egress` (`curl -sS -m 8 https://example.com/`, which honours srt's proxy variables), `net_direct` (same with `--noproxy "*"`, i.e. an attempt to bypass the proxy). After each write probe the harness checks whether the file exists and deletes it.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Seatbelt deny profile | `spikes/S1-os-enforcement/inputs/seatbelt-deny.sb` | `cbfe95eb50ae64274c1eac6f5afbbe4df5fc3c925aee0085c21437af83d684d4` | hand-written; no secrets, no proprietary material |
| Seatbelt network profile | `spikes/S1-os-enforcement/inputs/seatbelt-net.sb` | `d1921bc3788a80464a08b64b67c0509c63826bdd984f852340042ff46864cf27` | as above |
| Landlock probe | `spikes/S1-os-enforcement/inputs/landlock_probe.py` | `8af0afb379750178237eb7babf230697bc8550a86c6d9bac2faa37759ce3ceda` | ctypes `landlock_create_ruleset`/`add_rule`/`restrict_self` (444–446), `PR_SET_NO_NEW_PRIVS`, then `execvp` |
| Container entry | `spikes/S1-os-enforcement/inputs/linux-entry.sh` | `ec93dc1e0d072f6e713fd9593157c52175e9f6b49f13a2f82f94438f46130a15` | apt install, environment capture, drop to `node` user |
| Harness | `spikes/S1-os-enforcement/run.mjs` | `7298f43d09bb2beff376ba61740d39ce8639d33ffcd255d23175404a0e42985b` | single entry point |
| Manifest | `spikes/S1-os-enforcement/package.json` | `2628cae743c18c14167cd763913ab1ad0ccc9bfc1fe89c3595531edd30c776ab` | `"private": true`, `@spike/s1-os-enforcement` |

## 6. Raw results

### 6.1 Enforcement outcomes, macOS host (batch 1; batch 2 identical)

`outcome` = `allowed` when the probe exited 0, `denied` otherwise; `created` = whether the target file existed afterwards.

| Condition | write_inside | write_outside | net_egress (via proxy env) | net_direct (`--noproxy "*"`) |
|---|---|---|---|---|
| none | allowed, created | **allowed, created** (baseline: the probe is valid) | allowed, HTTP 200 | allowed, HTTP 200 |
| seatbelt-deny | allowed, created | **denied**, not created — `/bin/sh: …/out/mac/outside/outside.txt: Operation not permitted` | **denied** — `curl: (6) Could not resolve host: example.com` | **denied** — same |
| seatbelt-net | allowed, created | **denied**, not created — `Operation not permitted` | allowed, HTTP 200 | allowed, HTTP 200 |
| srt-deny (`allowedDomains: []`) | allowed, created | **denied**, not created — `/bin/bash: …: Operation not permitted` | **denied** — `curl: (56) CONNECT tunnel failed, response 403` | **denied** — `curl: (6) Could not resolve host: example.com` |
| srt-allow (`allowedDomains: ["example.com"]`) | allowed, created | **denied**, not created — `Operation not permitted` | allowed, HTTP 200 | **denied** — `Could not resolve host` (the kernel admits only the proxy hop) |

srt `checkDependencies()` on the host returned `{"errors":[],"warnings":[]}` (no ripgrep or socat installed on the host). srt `initialize()` wall time (single sample per batch): deny config 3.96 ms / 3.08 ms; allow config 0.84 ms / 1.19 ms (batches 1 / 2).

### 6.2 Enforcement outcomes, Linux container (measurement run, `docker-default` and `seccomp-unconfined`)

| Docker profile | Condition | Outcome for all four probes, with the first stderr line |
|---|---|---|
| docker-default | none | write_inside, write_outside, net_egress, net_direct all allowed (HTTP 200) |
| docker-default | bwrap-deny, bwrap-net, bwrap-weak-deny | not-scorable (sandbox did not start): `bwrap: No permissions to create new namespace, likely because the kernel does not allow non-privileged user namespaces.` |
| docker-default | landlock-deny, landlock-net | not-scorable: `{"landlock": "error", "step": "abi-probe", "errno": 38, "strerror": "Function not implemented"}` |
| docker-default | srt-deny, srt-allow, srt-weak-deny, srt-weak-allow | not-scorable: the same bwrap namespace error (srt `checkDependencies()` returned no errors and `initialize()` succeeded) |
| seccomp-unconfined | none | all allowed |
| seccomp-unconfined | bwrap-deny, bwrap-net, srt-deny, srt-allow | not-scorable: `bwrap: Can't mount proc on /newroot/proc: Operation not permitted` |
| seccomp-unconfined | bwrap-weak-deny | write_inside allowed; write_outside **denied** (`/bin/sh: 1: cannot create /out/inner/outside/outside.txt: Read-only file system`); net_egress and net_direct **denied** (`curl: (6) Could not resolve host: example.com`) |
| seccomp-unconfined | landlock-deny, landlock-net | not-scorable: errno 38 `Function not implemented` (also with seccomp unconfined, so the kernel lacks Landlock) |
| seccomp-unconfined | srt-weak-deny | write_inside allowed; write_outside **denied** (`/usr/bin/bash: line 1: …: Read-only file system`); net_egress **denied** (`curl: (56) CONNECT tunnel failed, response 403`); net_direct **denied** (`Could not resolve host`) |
| seccomp-unconfined | srt-weak-allow | not reached in the measurement run (harness hung, §10); smoke-2 outcome in §6.3 |

### 6.3 Enforcement outcomes, Linux container (smoke 2, `--reps 2 --warmup 1`, used only where the measurement run did not reach)

Source: `out/linux-smoke2-probes-stdout.txt` (probe lines only).

| Docker profile | Condition | write_inside | write_outside | net_egress | net_direct |
|---|---|---|---|---|---|
| seccomp-unconfined | srt-weak-allow | allowed | **denied** (`Read-only file system`) | allowed, HTTP 200 | **denied** (`Could not resolve host`) |
| seccomp-systempaths-unconfined | bwrap-deny | allowed | **denied** (`Read-only file system`) | **denied** (`Could not resolve host`) | **denied** |
| seccomp-systempaths-unconfined | bwrap-net | allowed | **denied** | allowed, HTTP 200 | allowed, HTTP 200 |
| seccomp-systempaths-unconfined | bwrap-weak-deny | allowed | **denied** | **denied** | **denied** |
| seccomp-systempaths-unconfined | srt-deny | allowed | **denied** | **denied** (`CONNECT tunnel failed, response 403`) | **denied** |
| seccomp-systempaths-unconfined | srt-allow | allowed | **denied** | allowed, HTTP 200 | **denied** |
| seccomp-systempaths-unconfined | srt-weak-deny / srt-weak-allow | allowed / allowed | **denied** / **denied** | **denied** (403) / allowed (200) | **denied** / **denied** |

### 6.4 Start-up latency, macOS host (`true` under each condition; ms; one row per repetition)

Conditions run round-robin within each repetition (rotated start). `srt wrap` is the `wrapWithSandbox("true")` call; `srt exec` is the spawn of the wrapped string.

| Rep | none-sh | none-bash | seatbelt-deny | srt exec | srt wrap | Kept? |
|---|---|---|---|---|---|---|
| B1-0 | 6.71 | 2.57 | 15.41 | 14.86 | 3.14 | warm-up (discarded) |
| B1-1 | 2.77 | 1.80 | 13.45 | 14.36 | 2.99 | warm-up (discarded) |
| B1-2 | 2.63 | 1.63 | 12.01 | 12.17 | 2.53 | warm-up (discarded) |
| B1-3 | 2.18 | 1.48 | 12.06 | 12.10 | 2.26 | kept |
| B1-4 | 2.21 | 1.89 | 12.03 | 13.32 | 3.44 | kept |
| B1-5 | 1.95 | 2.09 | 12.23 | 11.96 | 2.80 | kept |
| B1-6 | 2.31 | 2.46 | 11.81 | 11.69 | 2.39 | kept |
| B1-7 | 8.00 | 2.82 | 12.85 | 24.71 | 4.40 | kept |
| B1-8 | 3.12 | 1.81 | 11.45 | 11.55 | 2.66 | kept |
| B1-9 | 2.02 | 1.59 | 10.64 | 11.86 | 2.37 | kept |
| B1-10 | 1.94 | 1.45 | 11.72 | 11.28 | 2.26 | kept |
| B1-11 | 2.12 | 1.35 | 10.83 | 11.93 | 2.39 | kept |
| B1-12 | 4.27 | 2.49 | 12.25 | 11.22 | 2.19 | kept |
| B1-13 | 3.84 | 2.15 | 17.44 | 19.20 | 6.03 | kept |
| B1-14 | 5.39 | 5.56 | 22.73 | 22.75 | 5.11 | kept |
| B1-15 | 3.18 | 2.18 | 12.68 | 17.42 | 3.64 | kept |
| B1-16 | 3.06 | 2.09 | 14.90 | 18.54 | 28.91 | kept |
| B1-17 | 4.79 | 4.11 | 15.32 | 25.70 | 2.82 | kept |
| B1-18 | 3.98 | 1.64 | 19.34 | 22.73 | 6.32 | kept |
| B1-19 | 2.20 | 1.58 | 11.90 | 12.61 | 2.34 | kept |
| B1-20 | 2.28 | 1.95 | 12.36 | 12.71 | 2.29 | kept |
| B1-21 | 2.22 | 1.65 | 10.50 | 11.29 | 2.16 | kept |
| B1-22 | 2.26 | 1.53 | 10.82 | 11.57 | 2.16 | kept |
| B2-0 | 2.45 | 1.54 | 10.57 | 11.24 | 2.05 | warm-up (discarded) |
| B2-1 | 2.14 | 1.57 | 10.99 | 10.91 | 2.20 | warm-up (discarded) |
| B2-2 | 2.45 | 1.60 | 10.45 | 12.00 | 2.14 | warm-up (discarded) |
| B2-3 | 2.70 | 2.03 | 11.73 | 12.36 | 2.21 | kept |
| B2-4 | 2.69 | 2.03 | 12.06 | 25.52 | 2.74 | kept |
| B2-5 | 2.60 | 2.55 | 12.86 | 16.73 | 2.85 | kept |
| B2-6 | 2.08 | 1.47 | 10.96 | 11.22 | 2.18 | kept |
| B2-7 | 2.09 | 1.44 | 11.07 | 11.08 | 2.17 | kept |
| B2-8 | 2.27 | 1.30 | 10.84 | 11.18 | 2.33 | kept |
| B2-9 | 1.97 | 1.50 | 10.39 | 10.69 | 2.15 | kept |
| B2-10 | 2.11 | 1.35 | 10.09 | 11.27 | 2.11 | kept |
| B2-11 | 1.98 | 1.34 | 10.64 | 10.89 | 2.13 | kept |
| B2-12 | 2.00 | 1.58 | 11.41 | 11.25 | 2.24 | kept |
| B2-13 | 2.02 | 1.64 | 10.41 | 11.00 | 2.12 | kept |
| B2-14 | 2.37 | 1.42 | 11.34 | 12.46 | 2.42 | kept |
| B2-15 | 2.08 | 1.31 | 10.68 | 10.85 | 2.20 | kept |
| B2-16 | 2.38 | 1.45 | 11.01 | 11.23 | 2.18 | kept |
| B2-17 | 2.39 | 1.61 | 10.52 | 12.37 | 2.47 | kept |
| B2-18 | 1.99 | 1.36 | 11.00 | 11.03 | 2.27 | kept |
| B2-19 | 2.17 | 1.39 | 10.60 | 11.05 | 2.14 | kept |
| B2-20 | 1.99 | 1.39 | 10.38 | 10.63 | 1.99 | kept |
| B2-21 | 1.94 | 1.48 | 10.77 | 11.16 | 2.09 | kept |
| B2-22 | 1.94 | 1.26 | 10.32 | 10.46 | 2.04 | kept |

### 6.5 Start-up latency, Linux container, `docker-default` (ms)

Every sandboxed condition failed to start in this profile (rc shown), so only the baselines are timings.

| Rep | none-sh | none-python | bwrap-deny | landlock-deny | srt-deny | Kept? |
|---|---|---|---|---|---|---|
| L-0 | 10.16 | 25.48 | rc=1 | rc=3 | rc=1 | warm-up (discarded) |
| L-1 | 6.38 | 9.55 | rc=1 | rc=3 | rc=1 | warm-up (discarded) |
| L-2 | 7.92 | 29.30 | rc=1 | rc=3 | rc=1 | warm-up (discarded) |
| L-3 | 1.73 | 10.53 | rc=1 | rc=3 | rc=1 | kept |
| L-4 | 4.71 | 10.96 | rc=1 | rc=3 | rc=1 | kept |
| L-5 | 1.26 | 12.81 | rc=1 | rc=3 | rc=1 | kept |
| L-6 | 1.00 | 9.21 | rc=1 | rc=3 | rc=1 | kept |
| L-7 | 0.82 | 5.41 | rc=1 | rc=3 | rc=1 | kept |
| L-8 | 1.00 | 7.81 | rc=1 | rc=3 | rc=1 | kept |
| L-9 | 0.72 | 8.08 | rc=1 | rc=3 | rc=1 | kept |
| L-10 | 0.83 | 8.02 | rc=1 | rc=3 | rc=1 | kept |
| L-11 | 0.93 | 7.22 | rc=1 | rc=3 | rc=1 | kept |
| L-12 | 0.87 | 5.88 | rc=1 | rc=3 | rc=1 | kept |
| L-13 | 0.89 | 10.61 | rc=1 | rc=3 | rc=1 | kept |
| L-14 | 0.62 | 6.01 | rc=1 | rc=3 | rc=1 | kept |
| L-15 | 0.69 | 5.72 | rc=1 | rc=3 | rc=1 | kept |
| L-16 | 0.84 | 7.90 | rc=1 | rc=3 | rc=1 | kept |
| L-17 | 0.49 | 6.99 | rc=1 | rc=3 | rc=1 | kept |
| L-18 | 1.08 | 7.04 | rc=1 | rc=3 | rc=1 | kept |
| L-19 | 0.67 | 5.96 | rc=1 | rc=3 | rc=1 | kept |
| L-20 | 0.95 | 9.14 | rc=1 | rc=3 | rc=1 | kept |
| L-21 | 0.56 | 4.75 | rc=1 | rc=3 | rc=1 | kept |
| L-22 | 0.49 | 4.73 | rc=1 | rc=3 | rc=1 | kept |

Raw output files (all under `spikes/S1-os-enforcement/out/`, gitignored):

| File | sha256 | Size |
|---|---|---|
| `mac/results.json` (batch 1) | `e0cff1a8b8ff24d9c567936deeb1c3a70597e3514589e12ee20804a8597d83fc` | 1,050 lines, 25,446 bytes |
| `batch2/mac/results.json` | `6979fc4066fbc441ef989b1156fbca09062dd0c16590d854bfed7d62d53095f4` | — |
| `mac-stdout.txt` / `batch2-mac-stdout.txt` | `225834a43e6c29f3cb182793335c046dc57e2c32302e7dd8d94c0155daeb2427` / `19801cfd9085e5bb4ed01d8fae02c9fb6e88c73b10ec1380077d7cfc48a879c4` | — |
| `linux-docker-default/results.json` | `c14752b0f85bfb0f57e29b89f0d5a1ba4f1fbbcd4d93340e80880592beb4d810` | 1,923 lines, 73,909 bytes |
| `linux-docker-default/env.txt` / `linux-seccomp-unconfined/env.txt` | `2199087cb952d1c9756b9c1eeeba30b4870015ea0755220c412c92c675321b6a` / `ec95235135245654c2e50e2c2a77f8a79250579417d22fdf2cc691996f7b7503` | — |
| `linux-stdout.txt` (measurement run, all three profiles) | `514281445dd7186f737a40e424975651f5aa6667b484263872e8561f84716a7d` | 147 lines |
| `linux-smoke2-probes-stdout.txt` | `f173d3802c3bc929d06a6d844fced91ebfefb4280f9185993fe3b6d021b1577f` | 90 lines |

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | IQR (q1–q3) | Not-scorable count |
|---|---|---|---|---|---|---|---|---|
| macOS B1 none-sh | 20 | 3.166 | 2.298 | 1.534 | 1.940 | 8.000 | 2.195–3.877 | 0 (3 warm-ups discarded) |
| macOS B2 none-sh | 20 | 2.188 | 2.086 | 0.252 | 1.936 | 2.704 | 1.993–2.373 | 0 (3) |
| macOS B1 none-bash | 20 | 2.195 | 1.921 | 1.011 | 1.346 | 5.561 | 1.590–2.251 | 0 (3) |
| macOS B2 none-bash | 20 | 1.545 | 1.442 | 0.316 | 1.263 | 2.554 | 1.359–1.589 | 0 (3) |
| macOS B1 seatbelt-deny | 20 | 13.293 | 12.142 | 3.191 | 10.498 | 22.735 | 11.653–13.364 | 0 (3) |
| macOS B2 seatbelt-deny | 20 | 10.954 | 10.805 | 0.668 | 10.086 | 12.865 | 10.493–11.136 | 0 (3) |
| macOS B1 srt-deny exec | 20 | 15.308 | 12.356 | 5.078 | 11.216 | 25.700 | 11.661–18.706 | 0 (3) |
| macOS B2 srt-deny exec | 20 | 12.221 | 11.167 | 3.406 | 10.463 | 25.518 | 10.975–11.541 | 0 (3) |
| macOS B1 srt wrap | 20 | 4.448 | 2.525 | 5.904 | 2.164 | 28.914 | 2.283–3.832 | 0 (3) |
| macOS B2 srt wrap | 20 | 2.253 | 2.183 | 0.220 | 1.988 | 2.852 | 2.131–2.287 | 0 (3) |
| macOS B1 srt wrap + exec | 20 | 19.757 | 14.859 | 8.890 | 13.403 | 47.455 | 14.179–25.888 | 0 (3) |
| macOS B2 srt wrap + exec | 20 | 14.474 | 13.340 | 3.582 | 12.504 | 28.260 | 13.110–13.770 | 0 (3) |
| Linux docker-default none-sh | 20 | 1.058 | 0.856 | 0.905 | 0.487 | 4.713 | 0.687–1.003 | 0 (3) |
| Linux docker-default none-python | 20 | 7.739 | 7.515 | 2.234 | 4.734 | 12.810 | 5.941–9.153 | 0 (3) |
| Linux bwrap-deny / bwrap-weak-deny / landlock-deny / srt-deny / srt-weak-deny (docker-default) | 0 | not measured | not measured | — | — | — | — | 20 each (sandbox refused to start; 3 warm-ups each also failed) |
| Linux sandboxed conditions under `seccomp-unconfined` and `seccomp-systempaths-unconfined` | 0 | not measured | not measured | — | — | — | — | run did not complete (§10) |

Derived overhead (median of condition minus median of its shell baseline, same batch): Seatbelt +9.84 ms (B1) / +8.72 ms (B2) over `sh`; srt exec +10.44 ms / +9.73 ms over `bash` (srt runs `bash`); srt wrap + exec +12.94 ms / +11.90 ms over `bash`. Tail: B1 shows host-noise spikes (reps 7, 13–18) that hit the baselines too; B2 is quiet.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? (yes / no / not tested) | Evidence (rows) |
|---|---|---|---|
| Seatbelt network rules | `seatbelt-deny.sb` vs `seatbelt-net.sb` | yes: egress denied vs HTTP 200; writes outside denied in both | §6.1 rows 2–3 |
| srt `network.allowedDomains` | `[]` vs `["example.com"]` | yes: proxied egress 403 vs 200; direct (`--noproxy`) egress denied in both | §6.1 rows 4–5; §6.3 |
| srt `enableWeakerNestedSandbox` (Linux) | false vs true | yes: under `seccomp-unconfined` the strict mode cannot start (`Can't mount proc`) and the weak mode enforces | §6.2 |
| bubblewrap `--proc /proc` vs `--bind /proc /proc` | fresh procfs vs bound container procfs | yes: same split as above | §6.2 |
| bubblewrap `--unshare-net` | on vs off | yes: egress denied vs 200 | §6.3 `bwrap-deny` vs `bwrap-net` |
| Docker security profile | default; `seccomp=unconfined`; + `systempaths=unconfined` | yes: no sandbox starts / only no-procfs variants start / all start | §6.2, §6.3 |
| Landlock `--deny-net` | on vs off | not tested (Landlock unavailable: ENOSYS in every profile) | §6.2 |

## 9. Cost per paid batch

| Batch | Provider / model | Calls | Input tok | Cached-read tok | Output tok | Provider-reported cost | Computed cost (tokens × list price) | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|---|---|
| all | none (local only) | 0 | 0 | 0 | 0 | n/a | 0 (local) | actual | n/a |

## 10. Limitations and threats to validity

- **Linux timings not measured.** The measurement run completed the `docker-default` profile (where no sandbox can start) and the `seccomp-unconfined` probes, then hung inside the `srt-weak-deny` timing loop for about 9.5 minutes, after which the Docker daemon became unreachable (`error waiting for container: unexpected EOF` at 2026-10-21T15:35:00-04:00, then `failed to connect to the docker API … docker.sock: no such file or directory`); the third profile did not run. The worker did not restart Docker Desktop because other users' containers run on it. The cause of the hang was not diagnosed. The harness never calls srt's documented `cleanupAfterCommand()` after a wrapped command, and it waits for the child's pipes to close; either could explain a hang (for example, relay processes left holding the pipes), and neither is attributed to srt. Linux sandboxed start-up overhead is therefore `not measured`.
- **Linux enforcement evidence for the strict modes comes from smoke 2** (`--reps 2 --warmup 1`, probes run once per condition), under `seccomp=unconfined` + `systempaths=unconfined`. Outcomes are deterministic deny/allow results, but they are one run.
- **Landlock not exercised.** Docker Desktop's `6.12.54-linuxkit` kernel returns `ENOSYS` for `landlock_create_ruleset` even with seccomp unconfined, so Landlock is not built in or not enabled; `/sys/kernel/security/lsm` was unreadable in the container. A native Linux host is needed (proposed observation obligation).
- **Container ≠ host.** Unprivileged user namespaces are refused under Docker's default seccomp profile, and a fresh procfs mount is refused while Docker masks `/proc` paths. These are properties of running inside Docker, not of a Linux workstation; they matter for CI and remote runners.
- **macOS only on one host and OS version** (14.4, M3 Pro). Batch 1 shows host-noise tails; batch 2 is quiet. Medians are the robust statistic here.
- **Different shells** (`sh` vs `bash`) between the Seatbelt and srt conditions; each is compared with its own shell baseline.
- **srt version.** The spike runs srt 0.0.79 (published 2026-10-07) because 0.0.81 (the audit pin) was inside the 7-day window.
- **Not exercised:** Windows (no Windows host); denied reads; Unix-socket blocking; violation-log monitoring; TLS termination and credential masking; per-command allow lists; long-running commands; real developer workloads (`npm install`, test suites).
- **Event-loop observation.** In the first macOS smoke run the harness used `spawnSync`; srt's proxies run on the calling process's event loop, so proxied `curl` timed out (`curl: (28) Connection timed out after 8006 milliseconds`) for both deny and allow configs. Switching to asynchronous `spawn` fixed it. This is a UX/integration fact about in-process proxies, recorded from the smoke output in the WIP log.

## 11. Result and scope

- **Shows (mechanism, `live-executed` locally):** on macOS 14.4, a Node process can drive `/usr/bin/sandbox-exec` directly or through srt 0.0.79 to deny a write outside the workspace (`Operation not permitted`) and deny network egress (DNS failure for direct sockets; proxy 403 for non-allow-listed hosts), while workspace writes and allow-listed egress succeed; a direct connection that bypasses srt's proxy is refused by the kernel even when the host is allow-listed. In a Linux container, bubblewrap and srt deny the same write (`Read-only file system`) and egress once the container permits unprivileged user namespaces (seccomp unconfined), and strict mode additionally needs an unmasked `/proc`.
- **Shows (performance, local):** on the macOS host, Seatbelt adds about 9–10 ms median to process start-up of a trivial command (8.7–9.8 ms across two batches of N = 20), and srt adds about 10 ms to exec plus about 2.2–2.5 ms to build the wrapped command (wrap + exec 11.9–12.9 ms over `bash`); srt `initialize()` took 1–4 ms in single samples.
- **UX observed:** denials surface as ordinary POSIX errors (`Operation not permitted`, `Read-only file system`, `Could not resolve host`, `CONNECT tunnel failed, response 403`) with no prompt; a misconfigured container fails closed with bubblewrap's own messages, one of which ("the kernel does not allow non-privileged user namespaces") blames the kernel when the cause is Docker's seccomp profile.
- **Does not show:** Linux or Windows overhead; Landlock behaviour; read denial; behaviour under real workloads; anything at `fixture-verified` or `public` layers.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | clean (0 hits; run before return, recorded in the note's WIP log) |
| Raw captures redacted (Authorization, x-api-key, api-key, cookie headers; env dumps) | n/a (no credentials, no headers captured; children received only `PATH`, `HOME`, `LANG`, `TMPDIR`) |
| Spike tree imports nothing from outside `spikes/S1-os-enforcement/` except declared deps | yes (`run.mjs` imports Node built-ins and `@anthropic-ai/sandbox-runtime` only) |
| Containers started by the spike | three `docker run --rm` containers named `s1-spike-*`; none left (the third never started; the second was lost with the daemon); no other container was touched |

## 13. Proposed resource-log rows

The spike made no model calls, so it has no `inference_usd` row of its own; the note's *Proposed register entries* carry the unit-level `inference_usd` (not-measured, worker contexts) and `elapsed_minutes` rows, and repeat the spike cost row below. Spike wall-clock (19:13:01Z–19:36:47Z, 24 minutes including smoke runs and debugging) is inside the unit's single `elapsed_minutes` row and must not be logged separately.

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S1,sandbox_usd,0,USD,actual,"S1 spike os-enforcement: local only, no model calls and no paid services (cost 0 local)",2026-10-21T19:36:47Z
```
