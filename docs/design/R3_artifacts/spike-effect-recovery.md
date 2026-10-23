# Spike measurement sheet — R3 / effect-recovery

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `R3` / `effect-recovery` |
| Question answered (one sentence) | Does every lifecycle boundary × effect-class cell of R3's crash table recover to its specified outcome when the process is killed with SIGKILL at that boundary; do the fence, lease and compute-fencing rules hold; what does the separate dispatch-marker commit cost; and does Gemini CLI's shipped checkpoint restore delete files the run did not create (OBS-P4r1-003)? |
| Claim type | mechanism (matrix, mutants, fence, Gemini legs); performance, provisional and local only (cost leg; timing columns) |
| Spike code | `spikes/R3-effect-recovery/` at commit `uncommitted WIP` (the coordinator decides at acceptance) |
| Author / session | R3 worker (wave 3, fresh context) |
| Started / finished | `2026-10-23T00:05:00Z` (first smoke run; tree written from 2026-10-22T23:58Z) / `2026-10-23T00:18:33Z` (full run ended) |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | Linux 6.18.44-fc-v140 x86_64 (Firecracker microVM, the same VM class R2 measured on); ext4 on `/dev/vda` for both `/tmp` and the repository (`df -T`) |
| CPU / RAM | 4 vCPU "Intel(R) Xeon(R) Processor @ 2.80GHz"; 15.7 GiB |
| Runtime versions | Node `v26.12.0` (R2's verified install under `~/heniochos-audits/_tools/R2/`), bundled SQLite `3.54.0`; git `2.43.0`; npm `10.9.4` (install only) |
| Dependency versions | `spikes/R3-effect-recovery/package-lock.json` (moved unchanged after the run to the gitignored WIP path `docs/planning/work/R3/spike-locks/package-lock.json`, §12) sha256 `66abb99ca8d3d1565e88d70155249e1a64c36d672f5a1477a9faac67c6f793ed` (453 packages, installed with `npm install --ignore-scripts --before=2026-10-15T00:00:00Z`, so every package is past the 7-day floor). Under test: `@google/gemini-cli-core@0.64.0` (npm `dist.shasum` `aa14effb17d2f289f11b9fd4fdc74322652a7aca`, published 2026-10-13T20:40:56Z). The matrix, mutant, fence and cost legs use only `node:` modules. |
| Remote services | none |
| Credentials used | none (no `.env` value is read) |
| Network conditions | the npm install went through the session's agent proxy; the legs make no network call |

Store settings in the mini ledger and the simulated world: `journal_mode=WAL`, `synchronous=FULL`, `BEGIN IMMEDIATE` per commit group, a compare-and-set on `(fence, expected head)` inside each commit (R2 F2), and partial unique indexes for one `intended` per effect, one `dispatched` per (effect, attempt), one `settled` per effect and one `resolved` per effect.

## 3. Budget pre-flight

n/a (local only, $0).

## 4. Commands

```sh
# from the repo root
cd spikes/R3-effect-recovery && npm install --ignore-scripts --no-audit --no-fund --before=2026-10-15T00:00:00Z && cd -
# the crash matrix was generated from the R3 recovery rules (generator kept in the tree for reproducibility)
~/heniochos-audits/_tools/R2/node-v26.12.0-linux-x64/bin/node spikes/R3-effect-recovery/lib/gen-matrix.mjs docs/design/R3_artifacts/crash-matrix.csv
# all legs; the mutants leg runs one pass per mutant over every executable cell
~/heniochos-audits/_tools/R2/node-v26.12.0-linux-x64/bin/node spikes/R3-effect-recovery/run.mjs --leg all --reps 5 > spikes/R3-effect-recovery/out/run-all.log 2>&1
```

## 5. Inputs

| Input | Path or description | sha256 | Notes |
|---|---|---|---|
| Crash matrix (the oracle) | `docs/design/R3_artifacts/crash-matrix.csv` | `82b4527414717e707aaf582c1547fb341d6d5b745eacdb9503025a499a8ecf5e` | 99 cells (11 boundaries × 9 class variants); 6 are n/a by rule, so 93 are executable |
| Class variants | `P` pure; `O` observe; `In` idempotent/natural; `Ik` idempotent/key; `Ip` idempotent/precondition; `C` compensable (absence-safe compensation by key, no probe); `Cp` compensable with probe; `X` irreversible, no probe; `Xp` irreversible with probe | — | each backed by a simulated external system in its own SQLite file (counters, a keyed API that deduplicates, a resource table, a sent-message table, a task table) and one workspace file for `Ip` |
| Gemini fixture | generated per repetition: tracked `src.txt`, `README.md`, an untracked file made before the snapshot, `.gitignore` listing `ignored.log` | — | no secrets; no proprietary material |

## 6. Raw results

Raw output files (all under `spikes/R3-effect-recovery/out/`, gitignored):

| File | sha256 | Size |
|---|---|---|
| `matrix-2026-10-23T00:14:40Z.jsonl` | `0d4d61520db480fb3044701ba8018b3e84bdd19e433b73e6d6ddc4ef0a1b3f20` | 280,038 B (465 cell runs plus header and footer) |
| `mutants-2026-10-23T00:15:50Z.jsonl` | `f0025cb19e25bdc09b8ecc3c79b00601d1f0d3d9b88216d02fcc02a40ce5b382` | 1,267 B |
| `fence-2026-10-23T00:17:14Z.jsonl` | `273380461fb6e2d5faf22bbd3a43ab51fccdf16036357140e1682f213a485140` | 30,945 B (70 test runs) |
| `cost-2026-10-23T00:18:28Z.jsonl` | `025c30d77b13c97ec9c546dd2763c0ac6e5e3b512358fbb304a3c90d91fee19b` | 2,103 B |
| `gemini-2026-10-23T00:18:31Z.jsonl` | `fcbe3d3f3dbb43c114b90785bedf31fb217767527f1e034f335d601cc65f39d3` | 1,794 B |
| `run-all.log` | `816ca8bfccd5973da85d244862cb48d80f5782be67246d91f030d503d3913d86` | 11,292 B; contains no `FAIL` line |

### 6.1 Crash matrix (N = 5 per executable cell)

A cell passes when all of these hold:
- the recovered state of effect 1 equals the row's `final_state`;
- the number of dispatch markers equals `attempts`;
- the simulated world satisfies `world_expectation`;
- exactly one outcome for effect 1 is visible, and it matches the state;
- every event after each takeover carries the new fence, and positions are dense;
- every injected crash was observed as SIGKILL;
- for B4, nothing was visible before recovery; for B1a, the effect was still pending and the world untouched after the first recovery.

| Boundary | Executable variants | Runs | Pass | Fail |
|---|---|---|---|---|
| B0 before decide | 9 | 45 | 45 | 0 |
| B1a pending approval | 9 | 45 | 45 | 0 |
| B1b permitted, not dispatched | 9 | 45 | 45 | 0 |
| B2 marker committed | 9 | 45 | 45 | 0 |
| B3 in flight, not applied | 9 | 45 | 45 | 0 |
| B3h in flight with a durable handle | 7 (P, Ip n/a) | 35 | 35 | 0 |
| B4 applied, not settled | 9 | 45 | 45 | 0 |
| B5 settled, not visible | 9 | 45 | 45 | 0 |
| B6 recovery action interrupted | 8 (X n/a) | 40 | 40 | 0 |
| B7 crash loop (cap 3) | 8 (X n/a) | 40 | 40 | 0 |
| B8 unknown settled, unresolved | 7 (P, O n/a) | 35 | 35 | 0 |
| **Total** | **93** | **465** | **465** | **0** |

600 crash injections across the 465 runs (1,110 driver processes); all 600 were observed as SIGKILL.

Representative recovered states, one repetition (all five repetitions were identical in state, attempts and world):

| Cell | Recovered state | Attempts | World after recovery |
|---|---|---|---|
| B4/P | `settled:ok` | 2 | — |
| B4/O | `settled:ok` | 2 | reads = 2 (attempt 1 never shown) |
| B4/In | `settled:ok` | 2 | value correct, applied twice (natural) |
| B4/Ik | `settled:ok` | 2 | keyed effects = 1 (target deduplicated) |
| B4/Ip | `settled:ok(alreadyApplied)` | 2 | file = post |
| B4/C | `resolved:compensated` | 1 | resources = 0 |
| B4/Cp | `settled:ok(probe)` | 1 | resources = 1 |
| B4/X | `settled:unknown` | 1 | sent = 1 |
| B4/Xp | `settled:ok(probe)` | 1 | sent = 1 |
| B2/X | `settled:unknown` | 1 | sent = 0 |
| B2/Xp | `settled:ok` | 2 | sent = 1 (probe: not applied; one re-dispatch) |
| B1a/X (after approval) | `settled:ok` | 1 | sent = 1 |
| B3h/X | `settled:ok` (via handle) | 1 | sent = 1, no re-call |
| B6/C | `resolved:compensated` | 1 | resources = 0 (compensation re-executed) |
| B7/Ik | `settled:tool_error(crash_loop)` | 3 | keyed effects = 1 |
| B7/C | `resolved:unresolved` | 1 | resources = 0 (applied, never confirmed) |
| B8/Ik | `resolved:applied` | 2 | keyed effects = 1 |
| B8/X | `settled:unknown` | 1 | sent = 1 |

### 6.2 Mutants (one pass over the 93 executable cells each)

| Mutant (rule broken) | Killed | Killing cells |
|---|---|---|
| M1 irreversible effects re-executed on doubt | yes | 3 (B2/X, B3/X, B4/X) |
| M3 idempotency key derived per attempt | yes | 15 (B4, B6, B7, B8 rows of Ik, C, Cp, Xp) |
| M4 outcome made visible before its settle commits | yes | 32 (every B4, B6, B7 cell and B8 except n/a) |
| M6 compensation skipped for in-doubt compensable effects | yes | 5 (B2, B3, B4, B6, B7 of C) |
| M7 no dispatch marker for irreversible effects (outcome-only) | yes | 20 (X and Xp cells; B4/X applies twice) |
| M8 attempt cap counted in process memory | yes | 5 (B7 of P, O, In, Ik, Ip) |

### 6.3 Fence, lease and compute fencing (N = 5 each)

| Test | Variant | Pass | Applications per rep | Final state | Detail |
|---|---|---|---|---|---|
| F1: writer stalls (blocked event loop, 1.5 s) after decide; lease 0.6 s; takeover without compute fencing | Ik | 5/5 | 1/1/1/1/1 | `settled:ok` | stale writer's marker append refused `superseded` (exit 3) in 5/5; takeover after 547–559 ms |
| | X | 5/5 | 1/1/1/1/1 | `settled:ok` | same; takeover 557–575 ms |
| | Cp | 5/5 | 1/1/1/1/1 | `settled:ok` | same; takeover 537–561 ms |
| F2-fenced: writer stalls 2 s inside the external call after its marker; new holder kills it (same host) | Ik | 5/5 | 1 ×5 | `settled:ok` | stale writer SIGKILLed in 5/5 |
| | X | 5/5 | 0 ×5 | `settled:unknown` | never applied, recorded unknown |
| | Cp | 5/5 | 1 ×5 | `settled:ok` | probe: not applied; one re-dispatch |
| F2-unfenced: same, no compute fencing | Ik | 5/5 (hygiene) | 1 ×5 | `settled:ok` | key deduplicated both writers' calls |
| | X | 5/5 (hygiene) | 1 ×5 | `settled:unknown` | the stale writer's call applied after the takeover; its settle was refused |
| | Cp | 5/5 (hygiene) | **2 ×5** | `settled:ok` | **at-most-once violated in 5/5**: the probe saw nothing, recovery re-dispatched, then the stale call landed |
| F3: holder SIGKILLed at B4; lease 30 s | X | 5/5 | 1 ×5 | `settled:unknown` | takeover reason `holder_dead` with no wait for expiry (takeover call 3–4 ms) |
| F3: holder alive and stalled; lease 30 s; recoverer waits 1 s | X | 5/5 | 0 ×5 | `permitted` | recoverer reported `held` in 5/5 (28.9 s of lease left) |
| F4: crash at B4, then 4 recoverers started at once | Ik | 5/5 | 1 ×5 | `settled:ok` | 4 sequential takeovers per run (one `holder_dead`, three `released`); one settle |
| | X | 5/5 | 1 ×5 | `settled:unknown` | same |
| | Cp | 5/5 | 1 ×5 | `settled:ok(probe)` | same |

"Pass (hygiene)" means one settle per effect, dense positions and fence-consistent events. For the unfenced arm, at-most-once is the measured outcome, not a pass criterion.

### 6.4 Cost of the separate dispatch marker (200 effects per repetition)

| Arm | Pre-dispatch latency p50 (µs), per-rep values | Pre-dispatch p99 (µs) | Whole effect p50 (µs) |
|---|---|---|---|
| marker folded into CG-1 (1 pre-dispatch commit) | mean 408 (358–446) | mean 1,761 (1,267–2,402) | mean 769 (685–838) |
| marker as its own commit (2 pre-dispatch commits) | mean 661 (605–729) | mean 2,872 (2,116–4,169) | mean 968 (875–1,080) |

### 6.5 Gemini CLI restore (`@google/gemini-cli-core@0.64.0`, shipped `GitService`; N = 5)

Sequence per repetition:
1. A snapshot taken as for an edit awaiting approval.
2. After the snapshot: the agent's edit to `src.txt`; a shell-made `build/out.txt`; a hand-made `notes.txt`; the user's edit to `README.md`; a gitignored `ignored.log`.
3. `restoreProjectFromSnapshot`.

| Observation after restore | Count |
|---|---|
| agent edit reverted | 5/5 |
| shell output deleted | 5/5 |
| **user's untracked file created after the snapshot deleted** | **5/5** |
| **user's edit to a tracked file reverted** | **5/5** |
| gitignored file survived | 5/5 |
| untracked file that existed before the snapshot survived | 5/5 |

Snapshot 70.8–79.8 ms; restore 62.1–65.1 ms (one tiny project).

## 7. Repetitions and variance

| Condition | N | Mean | Median | Std dev | Min | Max | Not-scorable |
|---|---|---|---|---|---|---|---|
| Final recovery process wall time, all matrix runs (ms, includes Node start-up) | 465 | 63.2 | 61 | 7.6 | 51 | 96 | 0 |
| — B0 | 45 | 62.0 | 61 | 5.7 | 54 | 80 | 0 |
| — B4 | 45 | 64.5 | 62 | 8.7 | 55 | 91 | 0 |
| — B7 | 40 | 65.8 | 65 | 7.2 | 55 | 88 | 0 |
| Takeover after lease expiry (F1, lease 600 ms, renew every 200 ms; ms) | 15 | 556 | 557 | 9 | 537 | 575 | 0 |
| Pre-dispatch p50, folded (µs, per-rep p50s) | 5 | 408 | — | 35 | 358 | 446 | 0 |
| Pre-dispatch p50, separate marker (µs, per-rep p50s) | 5 | 661 | — | 53 | 605 | 729 | 0 |

One warm-up repetition per cost arm was run and discarded (2 in total). The matrix and fence legs are mechanism checks: their five repetitions check determinism, and all were identical in outcome.

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| `fold` (dispatch marker folded into CG-1 for re-executable classes) | true / false | yes | B1b is reachable for P, O, In, Ik only with `fold: false` (matrix runs it that way); cost leg §6.4 |
| compute fencing on takeover | on / off | yes | §6.3 F2: Cp applies twice without it (5/5), once with it (5/5) |
| `maxAttempts` | 3 | yes | B7 rows cap at 3; mutant M8 shows the cap must be durable |
| lease length | 0.6 s / 30 s | yes | F1 takeover at about 0.56 s; F3 live holder held for the full lease; dead holder taken over at once |

## 9. Cost per paid batch

n/a (no paid call).

## 10. Limitations and threats to validity

- **The world is simulated.** Each external system is a local SQLite table whose operations are atomic, so B3 (a crash inside the call) is always "not applied". A real target can half-apply. The table covers that only through the class rules (an in-doubt `irreversible` effect is surfaced whatever happened).
- **Single host.** Compute fencing kills the stale writer by pid on the same host. Remote executors and remote sandboxes (S2) were not exercised. PID reuse is guarded only by the short test duration; the spec requires the process start time as well (§5.3).
- **The mini gate is not the product.** It implements R3's rules faithfully but compactly: one call effect per run, helper effects for probes and compensations, `surface` as the only unknown policy, no approvals channel beyond a recorded resolution, no concurrency between calls of a batch.
- **Process crashes only.** SIGKILL tests process death. OS crashes and power loss rest on SQLite's documented `synchronous=FULL` behaviour (R2 F3), not on this spike.
- **Timing is local and provisional.** One Linux VM. The cost figures depend on `fdatasync` latency on a virtio disk whose flush to the host is not observable (R2's caveat).
- **Gemini leg.** It drives the shipped `GitService` directly. The interactive CLI's selection filter (edit tools in `AwaitingApproval` only) was read at the release tag, not executed, because driving the TUI needs a model and no Gemini credential exists (Q-49 pending).

## 11. Result and scope

- **Shows (mechanism, fixture-verified layer).**
  - Every executable cell of the boundary × class table recovers to its specified outcome under real process kills, with exactly-once visibility and fence-consistent, dense ledgers. The oracle kills six rule-breaking mutants.
  - A stale writer cannot dispatch after a takeover.
  - Compute fencing is necessary for probe-based recovery of at-most-once effects.
  - The separate dispatch marker costs about 0.25 ms per at-most-once effect at p50 on this VM.
  - Gemini CLI's shipped restore deletes the user's post-snapshot untracked files and reverts the user's edits.
- **Does not show.** Behaviour with real tools, real remote services or a real kernel; remote compute fencing; macOS; power-loss durability; live-executed acceptance (AC-R3-7 is X4's live plan).

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs <R3 files>` | recorded in the note's closing checks |
| Raw captures redacted | n/a (no credentials, no HTTP) |
| `bash docs/planning/tools/confidentiality-sweep.sh` | first flagged two coincidental matches inside base64 sha512 `integrity` strings of the generated `package-lock.json` (no proprietary content); clean after the lockfile moved, unchanged (same sha256), out of the committable spike path (2026-10-23T00:42Z), as the L1 spike did. It now lives at the gitignored WIP path `docs/planning/work/R3/spike-locks/`, and the gitignored `node_modules/` tree (third-party files, some of which also match the term list by coincidence) was removed, so the dispatch's term grep over `spikes/R3-*/` prints nothing. The gemini leg reads the lockfile from the spike root to record its digest, so the README restores it before `npm ci` and a rerun. |
| Spike tree imports nothing from outside `spikes/R3-effect-recovery/` except declared deps | yes (it reads `docs/design/R3_artifacts/crash-matrix.csv` as data) |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R3,other_usd,0,USD,actual,"R3 spike effect-recovery: local only (Linux VM); node:sqlite, one npm package tree installed past the floor; no paid calls or services; cost 0 local; spike wall clock about 20 min (tree 2026-10-22T23:58Z to full run end 2026-10-23T00:18:33Z) inside the unit's elapsed_minutes row",2026-10-23T00:18:33Z
```

The unit's `elapsed_minutes` and `inference_usd` rows are proposed once, in the note's closing section.
