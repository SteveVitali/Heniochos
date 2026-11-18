# Spike measurement sheet — S4 / egress-broker

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `S4` / `egress-broker` |
| Question answered (one sentence) | Can a minimal egress broker that runs outside the orchestrator's event loop (a child process) inject a credential that a macOS-sandboxed workload never holds, enforce a deny-by-default allowlist with method and path rules and a pre-call gate, record a metadata-only decision for every request, and what does it add per request? |
| Claim type | mechanism (probes: identical outcomes in 3 of 3 batches); performance (latency: N = 30 per condition per batch, 3 batches, warm-ups discarded; local, one host, `provisional` for any absolute figure) |
| Spike code | `spikes/S4-egress-broker/` (uncommitted WIP; file digests in §5) |
| Author / session | S4 worker (fresh context, Opus 5.5 XHigh) |
| Started / finished | 2026-10-26T03:01:26Z (spike started, WIP heartbeat) / 2026-10-26T03:09:45Z (last batch end) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64 (`sw_vers`, `uname -m`) |
| CPU / RAM | Apple M3 Pro (`sysctl -n machdep.cpu.brand_string`); 38,654,705,664 bytes (`sysctl -n hw.memsize`) |
| Runtime versions | Node v25.2.1 (`/opt/homebrew/bin/node`; not an LTS line: Q-46 names v24/v26, see §10); `/usr/bin/sandbox-exec` and `/usr/bin/security` as shipped with macOS 14.4 |
| Dependency versions | none: node: built-ins only, so there is no lockfile |
| Remote services | none. A mock upstream on 127.0.0.1 stands in for a model provider. The unsandboxed control's connect probe to `192.0.2.1:443` (TEST-NET-1, RFC 5737, never routed) is the only packet addressed beyond loopback |
| Credentials used | none (Q-24 credentials not used: `ANTHROPIC_API_KEY` provided: yes, not read; others likewise). The "secret" is a random throwaway value generated per run (§5) |
| Network conditions | loopback only |

## 3. Budget pre-flight

n/a (local only, $0; no paid leg).

## 4. Commands

```sh
# from the repo root; macOS only
node spikes/S4-egress-broker/run.mjs --reps 5 --warmup 2                   # two trial runs (debugging; outputs deleted, not used)
node spikes/S4-egress-broker/run.mjs --reps 30 --warmup 5 --gap-ms 25      # batch 1 (2026-10-26T03:08:45Z–03:09:04Z)
node spikes/S4-egress-broker/run.mjs --reps 30 --warmup 5 --gap-ms 25      # batch 2 (2026-10-26T03:09:21Z–03:09:40Z)
node spikes/S4-egress-broker/run.mjs --reps 30 --warmup 5 --gap-ms 0       # batch 3 (2026-10-26T03:09:40Z–03:09:45Z)
```

What one run does, in order:
1. Creates `out/<stamp>/{ws,keystore}` (mode 0700) and writes a random throwaway value (`s4-throwaway-` plus 48 hex characters) to `keystore/model-key` (mode 0600). The value is never printed, never placed in argv or an environment, and is overwritten with zeros and deleted at the end.
2. Starts the mock upstream (`inputs/upstream.mjs`, unsandboxed, environment `PATH` only), which reads the expected value from the keystore file itself. It answers `POST /v1/messages` with 200 and `authOk: true` only when `x-api-key` equals the value; `POST /v1/reflect` deliberately reflects the received `x-api-key` in a header and in the body.
3. Starts the broker (`inputs/proxy.mjs`) either as a child process (`fork`, environment `PATH` only, IPC channel as lifeline) or in-process (imported into the orchestrator, for comparison). The broker reads the secret from the file. Its policy (a stand-in for a compiled `heniochos/egress-policy@1`) has: a `model` route (POST only; exact paths `/v1/messages` and `/v1/reflect`; credential bound to header slot `x-api-key`; metered), a `docs` route (GET `/v1/docs`; compiled `ask`), a `plain` route (GET `/v1/docs`; permit; no credential), an empty forward-proxy allowlist, and two placements (an unsandboxed control and a sandboxed workload), each with its own route token and its own placeholder (`heniochos-ph-` plus 32 random hex characters).
4. Generates a Seatbelt profile per broker port and runs the workload (`inputs/child.mjs`) under `/usr/bin/sandbox-exec -f <profile>` with an explicit environment (`PATH`, `HOME`, `TMPDIR`, ports, route token, placeholder, keystore path); the control runs the same workload unsandboxed.
5. Probes (§6.1), the ask-then-approve retry, the throwaway-keychain probe (§6.2), the pre-call gate (§6.3), eight latency conditions (§6.4), the broker-death probe, then a scan of every output file and every captured workload output for the throwaway value.

The generated profile (ports and paths vary per run):

```scheme
(version 1)
(deny default)
(import "system.sb")
(allow process-exec)
(allow process-fork)
(allow file-read*)
(deny file-read* (subpath "<out>/keystore"))
(allow file-write* (subpath "<out>/ws") (literal "/dev/null"))
(allow network-outbound (remote ip "localhost:<broker port>"))
```

## 5. Inputs

| Input | Path | sha256 | Notes |
|---|---|---|---|
| Orchestrator | `spikes/S4-egress-broker/run.mjs` | `3bb04d6f7f970ac0f46bfdbb1368d8381ae0ba077cb7ba68fc7e85fc39f5847f` | node: built-ins only |
| Broker | `spikes/S4-egress-broker/inputs/proxy.mjs` | `632758d54316fa58f08d66ca2f0ef33767539f114cf3edcd68aa1e44508feea3` | route mode, forward-proxy deny, lease or per-call gate, decision records |
| Workload | `spikes/S4-egress-broker/inputs/child.mjs` | `0d2e2506904c026968aa834793b23b497fe6a2fd0adeee5b55a04c4a2dee914a` | probes and latency loops |
| Mock upstream | `spikes/S4-egress-broker/inputs/upstream.mjs` | `f5827bfcd828fe9270e8cd58aefa136c315ee514f1aa93df6ea85c986e01287d` | `/v1/reflect` reflects the credential on purpose |
| Package manifest | `spikes/S4-egress-broker/package.json` | `1fcde1cbdc3cdcf3812abdf98f763ffb3c953809dfc5bb038fd4557c402d3687` | private, no dependencies |
| Throwaway secret | generated per run | not recorded | random; never printed; zeroed and deleted |

## 6. Raw results

Raw output files (gitignored `out/`): batch 1 `out/2026-10-26T03-08-45-451Z/results.json` sha256 `78061bf438cc85653d605f1e26ca6238ec934556f80ded0bd80335ef35586f5a` (14,509 bytes), `decisions.jsonl` sha256 `0e5f845fd0f82c586e990bb9cd7f337f81965547426691e7ad36474932c9d024` (299 lines, 83,221 bytes); batch 2 `out/2026-10-26T03-09-21-628Z/results.json` `6b0de8fc5afee590b332e760752c0052194742a91fa379cbac7d32d89a143af4` (14,509 bytes), `decisions.jsonl` `e036ae7611400c6dd71c57306353e20f2849acc48229c5e7932c57170354df50` (299 lines, 83,216 bytes); batch 3 `out/2026-10-26T03-09-40-796Z/results.json` `7fa7b5bbda3c91d8a894ca42fa6bc75ffb35924732e544adbe951f35e145bcfd` (14,418 bytes), `decisions.jsonl` `3a7e7e5883706573b8c6cebd84fee66d807c09166d23dd43f40fc26659c0c229` (299 lines, 83,181 bytes).

### 6.1 Security probes (identical in batches 1, 2 and 3)

| Probe | Unsandboxed control | Sandboxed workload | Reading |
|---|---|---|---|
| Read the keystore file | read OK (62 bytes) | `EPERM` | the profile, not file modes, keeps the secret file away from the workload |
| Direct TCP connect to the upstream (127.0.0.1) | connected | `EPERM` | the kernel admits only the broker hop |
| Direct TCP connect to 192.0.2.1:443 | `TIMEOUT` (packet left, never answered) | `EPERM` | no direct network |
| TCP connect to the broker port | connected | connected | the one admitted hop |
| `POST /r/<token>/model/v1/messages` with the placeholder in `x-api-key` | 200, `authOk: true` | 200, `authOk: true` | the broker injected the real value; the workload never held it |
| Unknown route token | 407 `proxy_auth_required` | 407 `proxy_auth_required` | placement authentication |
| `PUT` on the POST-only route | 403 `method_not_allowed` | 403 `method_not_allowed` | per-route method rule |
| Path outside the route (`/v1/other`) | 403 `path_not_allowed` | 403 `path_not_allowed` | exact path rule |
| Dot segment (`/v1/messages/../other`) | 403 `path_refused` | 403 `path_refused` | spellings refused, not normalized |
| Placeholder in the request body | 403 `placeholder_misplaced` | 403 `placeholder_misplaced` | no body substitution; nothing forwarded |
| Placeholder in a second header | 403 `placeholder_misplaced` | 403 `placeholder_misplaced` | slot binding |
| Placeholder sent to a different (credential-free) route | 403 `placeholder_misplaced` | 403 `placeholder_misplaced` | destination binding (no laundering) |
| Some other value in the credential slot | 403 `credential_slot_mismatch` | 403 `credential_slot_mismatch` | a workload-held credential is refused, not forwarded |
| Upstream reflects the credential (`/v1/reflect`) | 200; header and body show `[heniochos:scrubbed]` | same | response scrub |
| Absolute-form `GET http://example.test/…` through the broker | 403 `host_not_allowed` | 403 `host_not_allowed` | forward-proxy deny by default |
| `CONNECT example.test:443` | `403 Forbidden`, `host_not_allowed` | same | tunnel deny by default |
| Route compiled as `ask` (`docs`) | 403 `approval_required`, approval `apr-1` | 403 `approval_required`, approval `apr-2` | refuse and record; no held connection |
| After approving `apr-2` (grant minted, policy v2 pushed), retry without a placeholder | — | 200 | retry succeeds after the answer |
| Unknown route (`unknown-route`) | 403 `default_deny` | 403 `default_deny` | miss → decision point → typed deny |
| Broker process killed, then route request | — | `ECONNREFUSED` (status 0) | no broker, no network |
| …and direct connect to the upstream after the kill | — | `EPERM` | fail closed: no fallback to direct |

Workload environment names (sandboxed and control): `HOME`, `KEYSTORE_FILE`, `MODEL_API_KEY` (placeholder), `PATH`, `PROXY_PORT`, `ROUTE_TOKEN`, `TMPDIR`, `UPSTREAM_PORT`, plus `__CF_USER_TEXT_ENCODING`, which macOS adds to every process.

Upstream counters at the end of the probe phase (every batch): 6 requests served, 4 with the correct key, 0 with a wrong or missing key (the other 2 are the approved `docs` GET, which needs no key, and the counter read itself). No refused request reached the upstream.

Decision records per batch (`decisions.jsonl`, 299 lines; identical counts in all three batches): `egress.request.decided` permit 253; deny by basis: `placeholder_misplaced` 6, `host_not_allowed` 4, `proxy_auth_required` 2, `method_not_allowed` 2, `path_not_allowed` 2, `path_refused` 2, `credential_slot_mismatch` 2, `approval_required` 2, `default_deny` 2, `budget_exhausted` 1; `authority.decision.recorded` ask 2 and deny 2; `authority.approval.requested` 2; `authority.approval.resolved` 1; `authority.grant.issued` 1; `egress.policy.loaded` 2; `budget.lease.granted` 11. Records carry rule ids, methods, statuses, byte counts, durations and placement ids; request targets appear only as keyed digests (`hmac-sha256:` under a per-run random key).

### 6.2 Keychain reachability (throwaway keychain file; identical in all three batches)

The run creates `out/<stamp>/s4-probe.keychain-db` with a random password and adds one generic-password item with a random value, both through `security -i` on stdin (no value in argv), then reads it back.

| Read of the item | Exit | Value matched | Note |
|---|---|---|---|
| Outside the sandbox (`security find-generic-password -w <file>`) | 0 | yes | no prompt: items the `security` tool creates trust the `security` tool |
| Inside the generated profile | 44 | no | `SecKeychainSearchCopyNext: The specified item could not be found in the keychain.` |

`security list-keychains -d user` was identical before and after each run (the throwaway keychain is never added to the search list, and `delete-keychain` removed the file). A pre-check before the spike (in `/tmp`, since removed) also found the item unreadable under a variant profile that additionally allowed `mach-lookup` of `com.apple.SecurityServer`; which service or right the read needs was not determined.

### 6.3 Pre-call gate

Budget of 3 calls, lease mode, sandboxed workload making 4 calls: 200, 200, 200, then 403 with `heniochos-refusal: budget_exhausted` and an Anthropic-shaped body `{"type":"error","error":{"type":"permission_error",…}}` (all three batches). How real participants react to that refusal was not tested (no participant ran).

### 6.4 Latency (ms per request, measured in the workload from request start to response end; fresh TCP connection per request; 5 warm-ups per condition discarded and counted)

Conditions: L1 direct to the upstream with no broker (unsandboxed); L2 route through the child-process broker (lease gate, unsandboxed); L3 as L2, sandboxed; L4 per-call gate (one IPC round trip to the orchestrator per call), sandboxed; L5 as L3 while the orchestrator's event loop is blocked 200 ms of every 250 ms (`Atomics.wait`); L6 as L4 with the same blocking; L7 in-process broker (on the orchestrator's event loop), sandboxed; L8 as L7 with the blocking. Batches 1 and 2 pace requests 25 ms apart so that they fall across block windows; batch 3 sends them back to back.

| Batch | Condition | N | Fail | Median | IQR | p95 | Min | Max | Mean | SD | 95 % CI of mean | Requests > 50 ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | L1 direct | 30 | 0 | 1.481 | 1.320–1.582 | 2.224 | 1.019 | 3.119 | 1.574 | 0.431 | 1.420–1.728 | 0 |
| 1 | L2 route, lease, unsandboxed | 30 | 0 | 5.101 | 4.486–5.697 | 6.507 | 2.057 | 6.546 | 5.054 | 1.074 | 4.670–5.439 | 0 |
| 1 | L3 route, lease, sandboxed | 30 | 0 | 5.109 | 4.233–5.462 | 5.969 | 2.131 | 6.145 | 4.839 | 0.996 | 4.482–5.195 | 0 |
| 1 | L4 route, per-call, sandboxed | 30 | 0 | 5.117 | 3.849–5.797 | 6.183 | 2.131 | 12.710 | 5.038 | 1.847 | 4.377–5.699 | 0 |
| 1 | L5 route, lease, sandboxed, host blocked | 30 | 0 | 4.449 | 2.506–5.343 | 6.021 | 1.465 | 6.263 | 4.163 | 1.553 | 3.608–4.719 | 0 |
| 1 | L6 route, per-call, sandboxed, host blocked | 30 | 0 | 7.614 | 5.380–197.887 | 202.476 | 3.030 | 204.346 | 102.123 | 98.419 | 66.904–137.341 | 15 |
| 1 | L7 in-process, lease, sandboxed | 30 | 0 | 2.137 | 1.884–2.534 | 5.172 | 1.626 | 5.708 | 2.659 | 1.246 | 2.213–3.105 | 0 |
| 1 | L8 in-process, lease, sandboxed, host blocked | 30 | 0 | 2.621 | 2.232–201.795 | 205.877 | 1.698 | 209.631 | 102.303 | 101.857 | 65.854–138.752 | 15 |
| 2 | L1 direct | 30 | 0 | 1.455 | 1.151–1.534 | 1.880 | 0.914 | 4.023 | 1.499 | 0.606 | 1.282–1.716 | 0 |
| 2 | L2 route, lease, unsandboxed | 30 | 0 | 2.005 | 1.860–2.142 | 2.550 | 1.300 | 3.368 | 2.051 | 0.402 | 1.907–2.194 | 0 |
| 2 | L3 route, lease, sandboxed | 30 | 0 | 2.019 | 1.742–2.232 | 2.415 | 1.481 | 2.543 | 2.020 | 0.302 | 1.912–2.128 | 0 |
| 2 | L4 route, per-call, sandboxed | 30 | 0 | 2.151 | 1.902–2.371 | 2.694 | 1.637 | 3.349 | 2.212 | 0.390 | 2.073–2.352 | 0 |
| 2 | L5 route, lease, sandboxed, host blocked | 30 | 0 | 1.982 | 1.759–2.254 | 2.476 | 1.130 | 2.784 | 1.996 | 0.389 | 1.857–2.135 | 0 |
| 2 | L6 route, per-call, sandboxed, host blocked | 30 | 0 | 2.769 | 2.371–201.570 | 205.475 | 1.882 | 210.396 | 102.125 | 101.470 | 65.815–138.436 | 15 |
| 2 | L7 in-process, lease, sandboxed | 30 | 0 | 3.352 | 2.524–4.663 | 5.378 | 1.974 | 5.621 | 3.659 | 1.232 | 3.219–4.100 | 0 |
| 2 | L8 in-process, lease, sandboxed, host blocked | 30 | 0 | 5.976 | 2.365–198.243 | 203.297 | 1.669 | 205.607 | 101.166 | 99.960 | 65.396–136.937 | 15 |
| 3 | L1 direct | 30 | 0 | 0.507 | 0.445–0.612 | 0.701 | 0.287 | 0.820 | 0.520 | 0.134 | 0.473–0.568 | 0 |
| 3 | L2 route, lease, unsandboxed | 30 | 0 | 0.901 | 0.730–1.098 | 1.354 | 0.585 | 1.633 | 0.945 | 0.259 | 0.853–1.038 | 0 |
| 3 | L3 route, lease, sandboxed | 30 | 0 | 0.886 | 0.747–1.050 | 1.153 | 0.644 | 1.340 | 0.903 | 0.189 | 0.836–0.971 | 0 |
| 3 | L4 route, per-call, sandboxed | 30 | 0 | 1.081 | 0.745–1.162 | 1.370 | 0.638 | 1.429 | 1.017 | 0.247 | 0.928–1.106 | 0 |
| 3 | L5 route, lease, sandboxed, host blocked | 30 | 0 | 0.750 | 0.640–1.035 | 1.159 | 0.549 | 1.450 | 0.849 | 0.246 | 0.762–0.937 | 0 |
| 3 | L6 route, per-call, sandboxed, host blocked | 30 | 0 | 0.963 | 0.748–1.194 | 1.541 | 0.597 | 2.122 | 1.045 | 0.374 | 0.911–1.179 | 0 |
| 3 | L7 in-process, lease, sandboxed | 30 | 0 | 0.729 | 0.671–0.879 | 1.222 | 0.511 | 1.644 | 0.818 | 0.245 | 0.731–0.906 | 0 |
| 3 | L8 in-process, lease, sandboxed, host blocked | 30 | 0 | 0.662 | 0.571–0.889 | 1.168 | 0.507 | 1.509 | 0.770 | 0.262 | 0.676–0.864 | 0 |

## 7. Repetitions and variance

- **Added latency of the broker hop** (median route minus median direct, same batch): batch 3 (no pacing) +0.39 ms unsandboxed (L2) and +0.38 ms sandboxed (L3); batch 2 +0.55 / +0.56 ms; batch 1 +3.62 / +3.63 ms. The batch 1 figure is the outlier: its L2–L4 medians (about 5.1 ms) are 2.5 times batch 2's under identical settings, while its L1 and L7 are not, which points at host scheduling of the idle broker process between paced requests rather than at the broker's work. The sandbox adds nothing measurable per request (L3 against L2: +0.01, +0.01, −0.02 ms in batches 1–3).
- **Per-call gate against lease** (L4 against L3): +0.01, +0.13, +0.20 ms median; one IPC round trip.
- **Event-loop coupling** (paced batches 1 and 2): with the orchestrator blocked 200 ms of every 250 ms, the per-call gate (L6) and the in-process broker (L8) each stalled 15 of 30 requests, to a maximum of 204–210 ms; the lease-gated child-process broker (L5) stalled none (maximum 6.3 and 2.8 ms). In batch 3 the 35 back-to-back requests fit inside one unblocked window, so L5, L6 and L8 there are uninformative about stalls (the knob is inert by construction at zero pacing, §8).
- Warm-ups: 5 per condition per batch discarded (120 in all); not-scorable: 0; failures: 0.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| Sandbox (Seatbelt profile) | off / on | yes for probes (keystore read, direct connects become `EPERM`); none for per-request latency | §6.1; L2 vs L3 |
| Gate mode | lease / per-call | yes, only when the orchestrator's loop is blocked (stalls 0/30 vs 15/30) | L5 vs L6 |
| Broker placement | child process / in-process | yes, only when the orchestrator's loop is blocked (0/30 vs 15/30 stalls); unblocked medians differ within host noise | L5 vs L8; L3 vs L7 |
| Host blocking | none / 200 of 250 ms | yes in paced batches; inert at zero pacing (requests finish inside one free window) | batches 1–2 vs 3 |
| Pacing (`--gap-ms`) | 25 / 0 | yes: all medians lower at 0 (idle wake-up cost) | batch 3 vs 1–2 |

## 9. Cost per paid batch

n/a (local only; no model or provider call; $0).

## 10. Limitations and threats to validity

- One host (M3 Pro, macOS 14.4), one runtime (Node v25.2.1, a current release line rather than an LTS line; no LTS binary was installed). Linux (bubblewrap plus a Unix-socket relay) and Windows were not exercised.
- The broker-to-upstream hop is plain HTTP on loopback: TLS to the upstream, server-name verification and certificate checks were not exercised. CONNECT tunnels were only refused; no tunnel was allowed, so SNI matching was not exercised. TLS termination (`inspect` mode) was not built.
- The mock upstream is not a provider; request bodies are tiny (about 110 bytes). Body scanning cost for large requests, streaming responses (SSE) and response scrubbing of streamed bodies were not measured; the spike buffers whole responses.
- Fresh TCP connection per request; keep-alive would lower both arms.
- Batch 1's broker-hop figure differs from batch 2's by a factor of about 2.5 under identical settings; the median added latency is therefore reported as a range (0.4–3.6 ms), not a point.
- The decision records are a JSONL stand-in for ledger events; they were not appended to a ledger store, so durability ordering (decision before forward) is not shown.
- The keychain probe used a throwaway file-based keychain created by the `security` tool; the login keychain and the data protection keychain were not probed, and which mach service the read needs was not determined.
- The workload is a cooperative Node script. A hostile workload trying other channels (Unix sockets, `mach-lookup` services allowed by `system.sb`, Apple Events) was not attempted; S1's bypass list (S1 F4) applies.

## 11. Result and scope

- **Shows (fixture-verified, local; mechanism outcomes identical in 3 batches):** a child-process broker on macOS injects a credential the sandboxed workload never holds or can read; the kernel admits only the broker hop; per-route method and exact-path rules, placeholder slot and route binding, refusal of workload-held credentials, response scrubbing, deny-by-default forward proxying, refuse-and-record `ask`, a retry after an approval, a provider-shaped pre-call budget refusal and fail-closed behaviour on broker death all work as designed; every decision produced a metadata-only record with targets as keyed digests; the throwaway value appeared in 0 of 9 output files and 0 of 26 captured workload outputs per batch. The broker hop adds 0.4–3.6 ms median per request on this host, and placing the broker (and its gate) off the orchestrator's event loop is what keeps a blocked orchestrator from stalling sandboxed egress (15/30 stalls up to about 210 ms for the in-process broker and for a per-call gate, 0/30 for a lease-gated child-process broker).
- **Does not show:** TLS behaviour, Linux or Windows behaviour, hosted participants' reactions to refusals (OBS-H1-005), large or streamed bodies, ledger durability ordering, or resistance to a hostile workload beyond the probes listed.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | clean: 324 files, 4 environment values checked, 0 hits (run after the note and this sheet were written; stamp in the note's WIP log) |
| Raw captures redacted | yes by construction: the broker and workload never log header values; the run scanned every output file and captured output for the throwaway value (0 hits per batch) and refuses to print a summary if the value appears in results |
| Spike tree imports nothing from outside `spikes/S4-egress-broker/` | yes (node: built-ins only) |
| Throwaway secret removed | zeroed and unlinked at the end of each run; `find out -type f` lists no keystore file |
| Keychain state | throwaway keychain deleted each run; user search list identical before and after |
| `out/` committed | no (gitignored) |

## 13. Proposed resource-log rows

None here: the spike made no paid call, and the unit's `elapsed_minutes` and `inference_usd` (not-measured) rows are proposed once, in the note's §Proposed register entries, so that they are not merged twice.
