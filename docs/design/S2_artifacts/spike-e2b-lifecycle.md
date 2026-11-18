# Spike measurement sheet — S2 / e2b-lifecycle

<!-- Never write a key, token or credential value: credentials appear only as names with provided: yes/no. -->

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `S2` / `e2b-lifecycle` |
| Question answered (one sentence) | On one remote backend's free tier (E2B), does the provider lifecycle create → exec → snapshot or pause → restore → teardown work as the provider interface assumes, which compute-fencing and write-log primitives does it offer a takeover (OBS-R3-002), what does its own egress control enforce, and can a remote placement reach a host-side broker over the harness's own control channel with no inbound connectivity? |
| Claim type | mechanism (primary); performance (latencies, N = 3 per paid cell, 5 per in-sandbox timing, provisional where stated) |
| Spike code | `spikes/S2-e2b-lifecycle/` (uncommitted WIP) |
| Author / session | S2 worker (Claude Opus 5.5 (1M) at XHigh per Q-38) |
| Started / finished | `2026-10-26T04:04:50Z` (dry run) / `2026-10-26T04:15:28Z` (account re-listed empty after the last invocation) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 (`sw_vers`, `uname -m`) |
| CPU / RAM | Apple M3 Pro / 38654705664 bytes (`sysctl -n machdep.cpu.brand_string hw.memsize`) |
| Runtime versions | Node v25.2.1 (`node --version`); Python 3 inside the sandbox (template `base`) |
| Dependency versions | `e2b@2.56.0` (exact pin; published 2026-10-13T15:04:02Z, the newest release at least 7 days old at 2026-10-26; `dist.shasum` `da1de84bd1d0d6d32ba2dafcc955d856e2e1d737`); transitive dependencies resolved with `npm install --ignore-scripts --before=2026-10-19T00:00:00Z` (23 packages); lockfile `spikes/S2-e2b-lifecycle/package-lock.json` (sha256 in §4) |
| Remote services | E2B Cloud (`api.e2b.dev`), template `base` (default size), plan tier: see OBS-A2-004 (§6.6) |
| Credentials used | `E2B_API_KEY` provided: yes (Q-24). Used only by the SDK in the host process; never sent into any sandbox, never printed or written |
| Network conditions | home broadband, no VPN, no proxy |

## 3. Budget pre-flight (paid leg)

Recorded before the leg at 2026-10-26T04:05:11Z.

| Leg | Provider / resource | Trials (max) | Size | Unit prices (source URL, retrieved stamp) | Worst-case USD | Unit allocation remaining before leg |
|---|---|---|---|---|---|---|
| L1 | E2B sandboxes, template `base` | at most 3 invocations; per invocation at most 20 sandboxes, each with an E2B timeout of 180 s plus a 120 s resume margin, and one tier-probe sandbox that asks for a 2 h timeout and is killed at once | default 2 vCPU, 4 GiB (pricing page: "The default sandbox has 2 vCPUs and 4 GiB of RAM") | vCPU $0.000014 per vCPU-second; RAM $0.0000045 per GiB-second; storage free; https://e2b.dev/pricing retrieved 2026-10-26T04:00:16Z | per invocation: 19 × 300 s × $0.000046/s + 7,320 s × $0.000046/s = $0.599, capped in code at $0.75; leg: 3 × $0.75 = **$2.25** | $15.00 (S2 allocation; nothing logged against S2) |

- Rate at default size: 2 × 0.000014 + 4 × 0.0000045 = **$0.000046 per sandbox-second** ($0.1656 per sandbox-hour).
- `node docs/planning/tools/budget-status.mjs --plan S2=2.25` → **exit 0** at 2026-10-26T04:05:11Z (S2 remaining after the plan preview $12.75; reserve 58.9935, floor 40).
- Free-tier credit is consumed at list price (Q-26): logged as `estimate`, note `free-tier credit; cash 0`.
- **Hard caps in code** (`run.mjs`): `MAX_SANDBOXES = 20` per invocation; `SANDBOX_TIMEOUT_MS = 180000` (E2B kills the sandbox itself at expiry even if the host dies); `RESUME_MARGIN_MS = 120000` on every connect or resume and in every reservation; `WALL_CLOCK_MS = 900000`; a cost meter that reserves `rate × (timeout + margin)` before each create and refuses a create that would take the invocation's reservation above `INVOCATION_CAP_USD = 0.75`; a cumulative guard (`out/spend.json`) that refuses to start when prior estimates plus one invocation's cap exceed `LEG_CAP_USD = 2.25`; teardown in `finally` that lists every sandbox tagged with the run's metadata, kills it and re-lists to verify none remains, and deletes every snapshot it created.
- **No credentials in the sandbox:** `envs` carries only non-secret tags (`HENIOCHOS_FENCE`, `HENIOCHOS_ROLE`); the API key is never in a command, a file written into the sandbox, an environment variable of a sandbox process or `out/`. Every string written to `out/` passes a scrub that replaces the key's value; SDK errors are reduced to name, message (truncated) and status. The access token comparison in the fence probe is held in memory and recorded only as a boolean.
- **State before the leg:** 0 sandboxes (any tag, running or paused) and 0 snapshots on the account (`Sandbox.list`, `Sandbox.listSnapshots` at 2026-10-26T04:05:01Z).

## 4. Commands

```sh
# from the repo root
cd spikes/S2-e2b-lifecycle && npm install --ignore-scripts --no-audit --no-fund --before=2026-10-19T00:00:00Z && cd -
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --dry            # no sandbox; checks list access
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --reps 3 --tier-probe   # invocation 1, 04:05:36Z–04:09:04Z
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --reps 3                # invocation 2, 04:10:23Z–04:13:39Z (refined probes, below)
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --egress-only --reps 3  # invocation 3, 04:14:35Z–04:14:44Z
node --env-file=.env spikes/S2-e2b-lifecycle/run.mjs --egress-only --reps 3  # invocation 4, 04:15:03Z–04:15:17Z (adds resolver probes)
node spikes/S2-e2b-lifecycle/analyze.mjs                                     # summary used in §6–§7
```

Between invocations the probe set was refined in `run.mjs` (the commands above run the final file):
- invocation 2 added: process-id comparison for the restored sandbox (invocation 1's check matched the process by argv, wrongly, and is discarded), a filesystem-only snapshot, an in-flight foreground call during the fence, and SNI and `Host` probes against 1.1.1.1, a CIDR-only allowlist and an NXDOMAIN DNS probe;
- invocations 3 and 4 (egress only): the allowlist probes against a non-Cloudflare destination (8.8.8.8), because example.com, www.iana.org and 1.1.1.1 are all served by one CDN and could not tell destination pinning from pass-through (§6.4); invocation 4 added 8.8.4.4, 9.9.9.9 and the sandbox's resolver configuration.

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| In-sandbox relay | `spikes/S2-e2b-lifecycle/inputs/relay.py` | `b531f58945f01b071123898cdff1b376b1d05e41b9ebeba98eda7680f80ee10d` | Python 3 standard library only; listens on 127.0.0.1:3128 inside the sandbox and carries each TCP connection over its own stdout and stdin as base64 lines; no credentials, no network of its own |
| Spike driver | `spikes/S2-e2b-lifecycle/run.mjs` | `6724581bcb937b4958f48241ee7377a6b03a49a9fd564855f4da7432244ddbaf` (final) | host side: caps, meter, probes, a mock broker on 127.0.0.1 standing in for the S4 egress broker, teardown |
| Lockfile | `spikes/S2-e2b-lifecycle/package-lock.json` | `5b24484d48bff67a4b890a45e15f8d3b1f42a22a60e9181cd15df1b64c32e7d0` | 23 packages; the confidentiality term grep over it printed nothing, so it stays in the tree |
| Workspace content | written by the driver: `a.txt` (`alpha`), `b.txt` (`beta`), then `d/c.txt`, a rename, a removal, a chmod and an append | n/a | synthetic |

## 6. Raw results

Raw files (gitignored `spikes/S2-e2b-lifecycle/out/`): `results-s2-2026-10-26T040536343Z-32eb5383.json` sha256 `00ad4fee7b976005186dd99fd151a10bb16e0c9c206b8efa5b481b308f0341d1` (1,111 lines); `results-s2-2026-10-26T041023383Z-518426e5.json` sha256 `b00818e8c3c3c7cc5852b71ff8a02cb64bdbf82975b79faf68c27da77687fa4b` (1,319 lines); `results-s2-2026-10-26T041435544Z-438fda42.json` sha256 `dbdf4967c5c6f3c60c4721ea35804e22cff1c976293308387581e66aa16b2931` (188 lines); `results-s2-2026-10-26T041503496Z-4863722e.json` sha256 `973de5fe9c0a59eafdb484bc752935acc890be6b5090daa11b726a0874395efd` (242 lines); `spend.json` sha256 `d2bd89111cf19896f8f67ebb8a7ade68a097db011b04d19d7b614d24ece2ba2e`. Summary: `docs/planning/work/S2/analysis.json` (output of `analyze.mjs`).

### 6.1 Lifecycle: create → exec → write log → pause/resume → snapshot → restore → teardown (6 repetitions over invocations 1 and 2)

| Step | Outcome | Repetitions |
|---|---|---|
| create (`base` template, `allowInternetAccess: false`) | sandbox running; `getInfo` reports 2 vCPU, **512 MiB** memory, envd `0.10.0`, lifetime 180 s as requested | 6/6 |
| isolation facts (`uname`, `id`, `/proc`, `/dev`) | guest kernel `Linux 6.1.158+ x86_64` (the host is macOS arm64), uid 1000 `user` with passwordless `sudo` (root inside the guest), PID 1 `systemd`, a `/dev/vda` virtio disk, no DMI vendor string: a dedicated-kernel microVM | 6/6 |
| exec `true` | see §7 | 6 × 5 after one warm-up each |
| write log (`files.watchDir(ws, recursive)` around `mkdir d; echo > d/c.txt; rm b.txt; mv a.txt a2.txt; chmod; append`) | every touched path reported (`create d`, `create`/`write d/c.txt`, `remove b.txt`, `rename a.txt`, `create a2.txt`, `chmod d/c.txt`, `write a2.txt`), 7–9 events per run; the stream exists only while the watcher is connected | 6/6 paths complete |
| pause (`mode: 'full'`) then `Sandbox.connect` | state `paused` while paused; a background `sleep 600` started before the pause is still running after resume (same pid); workspace intact | 6/6 |
| persistent snapshot `createSnapshot()` (`mode: 'full'`) → `Sandbox.create(snapshotId)` | restored sandbox has the workspace (`alpha`, `more`, `d/c.txt`) and, in invocation 2's pid check, the source's background process (pid 1560): memory restored | files 6/6; process 3/3 (invocation 2) |
| persistent snapshot `mode: 'filesystem'` → create | restored sandbox has the files and no processes (cold boot) | 3/3 |
| `deleteSnapshot` | `true` for every snapshot created (9) | 9/9 |
| teardown | every sandbox killed by the driver or the `finally` sweep; list by run metadata and a final account-wide list (any tag, running or paused) both empty; snapshots list empty | 4/4 invocations; account empty at 04:15:28Z |

### 6.2 Fence probe (OBS-R3-002), 6 repetitions

Holder A creates the sandbox with metadata `{run, rep, fence: '1'}` and starts tagged work (`HENIOCHOS_FENCE=1` in the command environment): a background `sleep 600`, a background `sleep 8; echo stale > ws/stale.txt`, and (invocation 2) a foreground `sleep 15; echo inflight > ws/inflight.txt` whose promise A is awaiting. Takeover B lists by metadata, connects, lists processes and kills every process whose environment carries the tag, then kills the sandbox.

| Check | Result | n |
|---|---|---|
| B finds the sandbox by run metadata | 1 sandbox found; list + connect median 175 ms | 6/6 |
| B's connect rotates A's access | **no**: B's envd access token equals A's (compared in memory); A still executes commands after B connects | 6/6 |
| process list exposes the tag | yes: `commands.list()` returns each process's environment | 6/6 |
| tag-kill stops A's background write | `stale.txt` never appears (checked 10 s after the kill) | 6/6 |
| A's in-flight foreground call after tag-kill | A's awaited call returns about 2.0 s after the kill (2,162 / 2,013 / 1,956 ms) with exit `-1`; `inflight.txt` never appears | 3/3 |
| kill-by-run (`Sandbox.kill(id)` from B) | `true`; median 181.5 ms; A's next call fails `SandboxNotRunningError` | 6/6 |
| per-run write log offered by the API | none: the control-plane API at `e2b@2.56.0` has no write-log or file-history endpoint (paths read in `index.d.ts`); `watchDir` is a live stream that a holder must keep open | (reading) |

### 6.3 Egress: the provider's own controls (6 repetitions unless marked)

`curl -sS -m 6` inside the sandbox; cell = HTTP code and curl exit code; `rc=35` is a TLS-handshake failure (the connection is cut at the handshake), `rc=28` a timeout.

| Policy (set with `updateNetwork`) | Probe | Result |
|---|---|---|
| default (no `network` option) | `https://example.com`, `https://www.iana.org`, `https://1.1.1.1` | 200 / 200 / 301: **open by default** |
| `allowOut: ['example.com'], denyOut: [0.0.0.0/0]` | `https://example.com`; `http://example.com` | 200; 200 |
| same | `https://www.iana.org`; `https://1.1.1.1` (no SNI) | blocked (`rc=35`); blocked (`rc=35`) |
| same | DNS for another name (`www.wikipedia.org`); a random `*.example.org` name | resolves; NXDOMAIN answered in about 20 ms (n=3): **DNS queries leave the sandbox** |
| same | the sandbox's resolver: `nameserver 8.8.8.8`; `https://8.8.8.8` (no SNI); `https://8.8.4.4`; `https://9.9.9.9` | 8.8.8.8 **reachable on TCP 443 (302 from Google)**; 8.8.4.4 and 9.9.9.9 blocked (n=6 / 3 / 3) |
| same | SNI `example.com` sent to 8.8.8.8:443 (`--connect-to`); `Host: example.com` sent to `http://8.8.8.8/` | both 200 **with the example.com page** ("Example Domain" in the body): the provider routes by the name, not by the IP the workload chose (n=6) |
| `allowOut: ['1.1.1.1'], denyOut: [0.0.0.0/0]` (n=3) | `https://1.1.1.1`; `https://example.com`; DNS | 301; blocked (`rc=28`); DNS times out (`timeout 8` exit 124) |
| `denyOut: [0.0.0.0/0]` | `https://example.com`; DNS; a loopback HTTP server inside the sandbox | blocked (`rc=28`); DNS times out; loopback 200 |

### 6.4 A remote placement reaching a host-side broker with no inbound connectivity (6 repetitions)

With the sandbox under `denyOut: [0.0.0.0/0]`, the driver starts `relay.py` as a background command with `stdin: true` and joins each relayed connection to a mock broker on the host's 127.0.0.1. Inside the sandbox, `curl -x http://127.0.0.1:3128 http://upstream.invalid/hello?i=N` ran 6 times per repetition.

| Check | Result |
|---|---|
| requests answered by the host broker (`hello-from-host-broker`, 200) | 36/36 (6/6 repetitions) |
| direct egress during the relay (`http://example.com`) | blocked (`rc=28`, DNS) 6/6 |
| what the host broker saw | the absolute-form request line and the header names `accept`, `host`, `proxy-connection`, `user-agent`; no credential header (none was sent; none exists in the sandbox) |
| latency | §7 |

### 6.5 Plan tier (OBS-A2-004)

`Sandbox.create` with `timeoutMs` 7,200,000 (2 h) was refused before any sandbox existed: `400: Timeout cannot be greater than 1 hours`. The pricing page gives Hobby "Up to 1 hour per sandbox session" and Pro "Up to 24 hours", so the account is on **Hobby** (inferred from the documented limit). The OpenAPI paths in `e2b@2.56.0` include no billing, credit or plan endpoint; `GET /teams` returns each team's API key and was not called. **The remaining credit balance is not observable through the API**; it stays for the operator's dashboard.

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | IQR | Not-scorable |
|---|---|---|---|---|---|---|---|---|
| create, primary (ms, client-observed) | 6 | 365.2 | 323 | 110.2 | 263 | 515 | 278–349 | 0 |
| create, egress sandbox (ms) | 6 | 270.0 | 235 | 93.1 | 175 | 441 | 231–237 | 0 |
| exec `true`, all samples after warm-up (ms) | 30 | 135.1 | 97 | 67.7 | 85 | 273 | 88–146 | 0 (6 warm-ups discarded) |
| pause, full (ms) | 6 | 186.3 | 183.5 | 8.4 | 181 | 203 | 181–184 | 0 |
| resume by connect (ms) | 6 | 235.5 | 209 | 66.7 | 169 | 332 | 190–222 | 0 |
| snapshot, full (ms) | 6 | 348.5 | 340 | 63.9 | 281 | 464 | 305–353 | 0 |
| create from full snapshot (ms) | 6 | 442.2 | 314 | 277.4 | 242 | 967 | 280–340 | 0 |
| snapshot, filesystem (ms) | 3 | 246.0 | 238 | 23.1 | 228 | 272 | — | 0 |
| create from filesystem snapshot (ms, cold boot) | 3 | 1442.0 | 1454 | 91.6 | 1345 | 1527 | — | 0 |
| fence: list + connect (ms) | 6 | 204.5 | 175 | 55.5 | 164 | 294 | 165–176 | 0 |
| fence: kill sandbox (ms) | 6 | 245.3 | 181.5 | 150.1 | 131 | 509 | 138–221 | 0 |
| relay: curl `time_total` inside the sandbox (ms) | 30 | 113.5 | 90.7 | 41.9 | 77.1 | 218.6 | 81.2–137.1 | 0 (6 warm-ups discarded) |
| relay: host-observed command round trip (ms) | 30 | 246.9 | 237 | 78.3 | 173 | 438 | 181–269 | 0 |

- Paid cells have N = 6 (3 per invocation, two invocations) except the filesystem snapshot (N = 3), the in-flight call (N = 3), the CIDR-only and resolver probes (N = 3) and the plan-tier probe (N = 1, a refusal, single-sample). Latencies are one host, one network, one region and one hour: **provisional** as performance claims; the mechanism outcomes were identical in every repetition.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence (rows) |
|---|---|---|---|
| `network` policy | default; one domain + deny all; one CIDR + deny all; deny all | yes | §6.3 |
| snapshot `mode` | `full`, `filesystem` | yes: processes restored only by `full`; cold boot about 1.1 s slower | §6.1, §7 |
| pause `mode` | `full` only | not tested for `filesystem` | — |
| `allowInternetAccess: false` | set on primaries | not isolated as a variable (the primaries ran no egress probe) | — |
| `timeoutMs` above the plan limit | 7,200,000 | yes: refused (400) | §6.5 |

## 9. Cost per paid batch

| Batch | Provider / resource | Sandboxes | Sandbox-seconds (client-observed, create to confirmed kill) | Provider-reported cost | Computed cost (list price) | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|
| invocation 1 (`--reps 3 --tier-probe`) | E2B `base`, 2 vCPU, 512 MiB | 9 (tier probe refused, none created) | 208.1 | not reported | $0.006295 | estimate (free-tier credit; cash 0) | https://e2b.dev/pricing, 2026-10-26T04:00:16Z |
| invocation 2 (`--reps 3`) | same | 12 | 203.0 | not reported | $0.006142 | estimate (free-tier credit; cash 0) | same |
| invocation 3 (`--egress-only --reps 3`) | same | 3 | 7.2 | not reported | $0.000219 | estimate (free-tier credit; cash 0) | same |
| invocation 4 (`--egress-only --reps 3`) | same | 3 | 12.2 | not reported | $0.000368 | estimate (free-tier credit; cash 0) | same |
| **total** | | **27** | **430.5** | | **$0.013024** | | |

The meter priced each sandbox at its reported size (2 × $0.000014 + 0.5 GiB × $0.0000045 = $0.00003025 per second). Billing granularity and any minimum charge were not read; E2B reported no cost to the client. The dry run created nothing.

## 10. Limitations and threats to validity

- One account (Hobby), one region, one hour of one day; latencies are client-observed over home broadband and include the control-plane round trip.
- The fence probe kills processes that carry a tag in their environment; a workload that forks and clears its environment escapes the tag, so the probe shows the mechanism, not a sound fence (the note's design uses kill-by-sandbox as the fence and the tag only for in-place takeover).
- `watchDir` gave a complete event set for this small sequence; event loss under load, across disconnects and for writes through mounted volumes was not tested.
- Destination pinning was shown for one allowed name and one foreign IP (8.8.8.8) in each direction (SNI and `Host`); IPv6, QUIC/UDP and non-HTTP TCP to an allowed name were not tested.
- The resolver hole (8.8.8.8 reachable on 443 under a domain allowlist) was observed with the default resolver configuration; whether it extends to other ports was not tested.
- Snapshot storage cost, snapshot retention and pause on other plans were not read or measured.
- The relay carries one connection at a time per line protocol and was exercised with plain HTTP only; it shows reachability and the order of latency, not throughput or a production protocol.

## 11. Result and scope

- **Shown (mechanism, `live-executed` on E2B's free tier):** create → exec → write events → pause/resume with live processes → persistent snapshot (full and filesystem) → restore → snapshot delete → kill → verified teardown, 6/6 (3/3 where stated), satisfying the unit's acceptance item; a takeover can find a holder's sandbox by run metadata and stop its work by killing the sandbox (or, in place, by killing tagged processes), but cannot fence a holder by generation, because connecting does not rotate the holder's access; the provider's egress control is open by default, pins allowlisted names to their real destinations, and leaves DNS (and the resolver's address) open under a domain allowlist; a remote placement under deny-all egress reached a host-side broker through the harness's own command channel, 36/36.
- **Not shown:** throughput, long sessions, failure injection (network partitions between harness and sandbox), the provider's SOCKS5 `egressProxy` (it needs a proxy reachable from E2B's infrastructure), any other backend.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | clean: 345 files, 4 environment values checked, 0 hits (2026-10-26T04:43Z) |
| Raw captures redacted | the driver scrubs the key's value from every string before writing and reduces SDK errors to name, message and status; a scan of all five `out/` files for the key's value and for the key pattern found 0 hits (2026-10-26T04:15Z) |
| Credentials inside the sandbox | none: no API key, token or secret in any sandbox environment, file or command |
| Spike tree imports nothing from outside `spikes/S2-e2b-lifecycle/` except declared deps | yes (`e2b` and `node:` built-ins) |
| Every sandbox and snapshot created was removed | yes: per-run sweep, then an account-wide list at 2026-10-26T04:15:28Z returned 0 sandboxes and 0 snapshots; re-checked through the REST API at 2026-10-26T04:43:44Z (`/sandboxes` and `/v2/sandboxes?state=running,paused`: 0; `/snapshots`: 0) |
| `node_modules/` | deleted after the runs (2026-10-26T04:43:07Z): three `undici` WebAssembly files matched the confidentiality term list by chance in base64 text; the lockfile itself is clean and stays |
| Docker objects | none created (the `docker sandbox` plugin was read through `--help` only; `docker sandbox ls`: no sandboxes) |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
S2,sandbox_usd,0.006295,USD,estimate,"E2B sandboxes (base, 2 vCPU 512 MiB) invocation 1: 9 sandboxes 208.1 sandbox-s at $0.000014/vCPU-s + $0.0000045/GiB-s (https://e2b.dev/pricing retrieved 2026-10-26T04:00:16Z); free-tier credit; cash 0",2026-10-26T04:09:04Z
S2,sandbox_usd,0.006142,USD,estimate,"E2B sandboxes invocation 2: 12 sandboxes 203.0 sandbox-s at list price (same page); free-tier credit; cash 0",2026-10-26T04:13:39Z
S2,sandbox_usd,0.000219,USD,estimate,"E2B sandboxes invocation 3 (egress only): 3 sandboxes 7.2 sandbox-s at list price (same page); free-tier credit; cash 0",2026-10-26T04:14:44Z
S2,sandbox_usd,0.000368,USD,estimate,"E2B sandboxes invocation 4 (egress only): 3 sandboxes 12.2 sandbox-s at list price (same page); free-tier credit; cash 0",2026-10-26T04:15:17Z
```

