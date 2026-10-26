# Spike measurement sheet — E3 / harbor-trials

<!-- Copied from docs/research/A2_artifacts/spike-sheet-template.md. Credentials appear only as names. -->

## 1. Identity

| Field | Value |
|---|---|
| Unit / spike slug | `E3` / `harbor-trials` |
| Question answered (one sentence) | What does running three Harbor tasks through a Heniochos-shaped TypeScript runner, with no Harbor and no kernel, reveal when the subject is a minimal TypeScript agent, a hosted participant (Claude Code CLI) or the mini-swe-agent control arm, all behind one egress broker and one reward-file verifier contract? |
| Claim type | mechanism (import, verifier contract, egress, scorability, export portability); fidelity (hosted participant inside a container box); cost (per-trial spend at list price). Performance numbers are single-host and `provisional` |
| Spike code | `spikes/E3-harbor-trials/` at commit `uncommitted WIP` |
| Author / session | E3 worker (wave 3; Claude Opus 5.5 (1M) XHigh per Q-38) |
| Started / finished | `2026-10-26T05:19:43Z` (venv) / `2026-10-26T05:51:34Z` (last paid call); analysis and export validation to `2026-10-26T05:55:11Z` |

## 2. Environment

| Field | Value |
|---|---|
| Host OS / version / arch | macOS 14.4 (23E214) arm64; Apple M3 Pro, 36 GiB (`sysctl hw.memsize` = 38654705664) |
| Container runtime | Docker Desktop engine 29.1.3, linux/arm64, LinuxKit kernel 6.12.54 (a VM; the task containers share that kernel) |
| Runtime versions | Node v25.2.1 (host reference build); npm 11.21.0; uv 0.12.6; Python 3.13.16 (Homebrew) in the spike venv |
| Dependency versions | `smol-toml@1.9.1` (`dist.shasum` 1262834a084c3ce2985900450956a580f95cf243; lockfile sha256 a04a277240c3e199f6351ae87ebd7e329681bd17d25e9d886e97caa682ab9ae2); venv resolved with `--exclude-newer 2026-10-19T00:00:00Z`: `mini-swe-agent==2.4.6` (wheel sha256 a35463c553ac825c7773b03cfa69cd44958e3af20155dcc5711fdf9e4c67cd54, uploaded 2026-07-23), `harbor==0.24.0` (wheel sha256 23b7ba616a3aae4eff561ced5e2c51c7186f2981e53a770dea9c689d3969877c, uploaded 2026-10-05), `litellm==1.106.0`, `pydantic==2.14.1`; hosted participant `@anthropic-ai/claude-code-linux-arm64@2.1.301` (`dist.shasum` 0c116ecacf9f87a6848e7dc40d90841beacfa45b; the native binary of `@anthropic-ai/claude-code@2.1.301`, published 2026-10-15, the version H1 measured) |
| Container images | broker: host's existing `node:24-bookworm-slim` (image id sha256:a5f4366e8346…, used read-only, not pulled or removed); task bases pulled by this spike: `python:3.13-slim-bookworm` (python@sha256:e32be0e55814a08977501ca863271d9bd02443710db8f2afaf8372e2c4508530), `ubuntu:24.04` (ubuntu@sha256:68ee22004a9109b44973313b02ff7b1de250f1de0f5ecb628d73f579aaff33ac) |
| Tasks (inputs, §5) | `harbor-framework/terminal-bench-2@69671fbaac6d67a7ef0dfec016cc38a64ef7a77c` tasks `regex-log`, `log-summary-date-ranges` and `fix-git` (import only; unbuildable); `harbor-framework/harbor@96ff9c6db90c` `examples/tasks/separate-verifier-environment` |
| Remote services | Anthropic Messages API through the spike broker; model ids exactly as returned by `GET /v1/models` through the broker: `claude-haiku-5-5`, `claude-sonnet-5-5` |
| Credentials used | `ANTHROPIC_API_KEY` provided: yes (Q-24); `OPENAI_API_KEY` provided: yes, not used |
| Network conditions | home broadband; no VPN or proxy |

## 3. Budget pre-flight

Prices: `https://platform.claude.com/docs/en/about-claude/pricing.md` (Retrieved 2026-10-26T05:17:47Z): Claude Haiku 5.5 USD 0.10 input, 0.125 five-minute cache write, 0.01 cache hit, 0.50 output per MTok for prompts up to 100,000 tokens (0.50 / 0.625 / 0.05 / 2.50 above); Claude Sonnet 5.5 USD 2 / 2.50 / 0.10 / 10.

| Leg | Provider / model | Trials (max) | Turn cap | Max output tokens / call | Per-trial ceiling (broker gate) | Worst-case USD | E3 remaining before leg |
|---|---|---|---|---|---|---|---|
| L0 free legs (oracle, nop) | none | 51 | — | — | 0 | 0 | 40.00 |
| L1 minimal TS agent | Anthropic `claude-haiku-5-5` | 9 (3 tasks × 3) | 30 | 2,048, raised to 8,192 after the pilot (§6.9) | 0.40 | 3.60 | 40.00 |
| L2 Claude Code (hosted) | Anthropic `claude-haiku-5-5` | 9 | 30 (`--max-turns`) | participant default | 0.60 | 5.40 | after L1 |
| L3 mini-swe-agent (control) | Anthropic `claude-haiku-5-5` via litellm | 9 | 30 (`step_limit`) | 8,192 | 0.40 (also mini's own `cost_limit`) | 3.60 | after L2 |
| L1–L3 batch | — | 27 | — | — | broker batch cap 12.00 | 12.60 (capped at 12.00 by the broker) | 40.00 |

Go/no-go: `node docs/planning/tools/budget-status.mjs --plan E3=13` exited 0 at 2026-10-26T05:31:55Z (E3 remaining 27.00 in preview, reserve untouched). Overshoot bound: the broker's gate refuses a call whose pre-call estimate (request bytes ÷ 3 tokens at the input price, plus `max_tokens` at the output price) exceeds the remaining ceiling, so a trial can exceed its ceiling only by the estimate's error on its last admitted call.

Hard caps in the spike code: per-trial ceiling and batch ceiling in the broker (`lib/broker.mjs`), 30 turns or steps, `max_tokens` 2,048 for the TS agent and mini-swe-agent, 600 s wall clock per agent phase (host kill), the task's verifier timeout capped at 900 s.

## 4. Commands

```sh
# from the repo root; the key is loaded only by the broker subcommand
node spikes/E3-harbor-trials/run.mjs prepare
node --env-file=.env spikes/E3-harbor-trials/run.mjs broker --batch-cap 12
node spikes/E3-harbor-trials/run.mjs probe
for t in regex-log log-summary-date-ranges separate-verifier-environment; do
  node spikes/E3-harbor-trials/run.mjs trial --task $t --arm oracle --reps 3 --concurrency 3
  node spikes/E3-harbor-trials/run.mjs trial --task $t --arm nop --reps 3 --concurrency 3
  node spikes/E3-harbor-trials/run.mjs trial --task $t --arm oracle --reps 3 --concurrency 3 --lockdown
  node spikes/E3-harbor-trials/run.mjs trial --task $t --arm nop --reps 1 --lockdown
done
node spikes/E3-harbor-trials/run.mjs trial --task <t> --arm mini|claude|msa --reps 3 --concurrency 3 --cap <ceiling>
node spikes/E3-harbor-trials/run.mjs validate
node spikes/E3-harbor-trials/run.mjs cleanup
```

Later legs, same pattern: `node spikes/E3-harbor-trials/run.mjs prepare-probe`; `trial --task separate-verifier-environment --arm mini|claude|msa --reps 3 --cap 0.0005` (gate-refusal leg); `trial --task separate-verifier-environment --arm claude --reps 1 --claude-env CLAUDE_CODE_MAX_OUTPUT_TOKENS=8192` (knob check); `trial --task regex-log --arm claude --model claude-sonnet-5-5 --reps 3 --cap 2.0 --claude-env CLAUDE_CODE_MAX_OUTPUT_TOKENS=16000` (mid-tier cell); `trial --task compaction-probe --arm claude --reps 3 --cap 0.30 --claude-env CLAUDE_CODE_MAX_OUTPUT_TOKENS=8192,CLAUDE_CODE_AUTO_COMPACT_WINDOW=100000,CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=<40|28>` and the same without the two compaction variables (control); `node spikes/E3-harbor-trials/run.mjs analyze`.

Supplementary pre-flight for legs L4–L7 (recorded at 2026-10-26T05:46Z, before L4): L4 gate refusal, 9 trials at a USD 0.0005 ceiling (worst about 0.01); L5 knob check, 1 trial (about 0.01); L6 the arm's one mid-tier cell, Claude Code on `claude-sonnet-5-5`, 3 trials at a USD 2.00 ceiling (worst 6.00); L7 compaction probe, 9 trials at USD 0.30 (worst 2.70). Total worst about 8.7 with about 0.08 already spent; `budget-status.mjs --plan E3=8.2` exited 0 for L4–L6 and L7's first six trials; the three L7 re-run trials added at most 0.90, still far inside the allocation (actual L7 total 0.070).

## 5. Inputs

| Input | Path or description | sha256 or digest | Notes |
|---|---|---|---|
| Case `regex-log` | TB2 task at `harbor-framework/terminal-bench-2@69671fbaac6d`, fetched per file into `out/tasks/regex-log/` (git blob SHA checked) | case digest `sha256:2415aba0f8bc9521b2a749d24d9ced3438920ed3309ac20d6b8f4cac2d5128e0` | no `schema_version` (legacy), deprecated `memory`/`storage` fields, `docker_image` amd64-only, canary present; built locally from `environment/Dockerfile` (arm64, 28.9 MB) |
| Case `log-summary-date-ranges` | TB2, as above | `sha256:f76f69f54e1ebe7572e51945c44190df577d7eed341139c817c853d065a18e23` | as above; 44.5 MB image |
| Case `separate-verifier-environment` | `harbor-framework/harbor@96ff9c6db90c:examples/tasks/separate-verifier-environment` copied from the audit clone | `sha256:4a0001756486d276c78e01aefb3ee901617ccb99e8ca2c54acf29d99f50eec0a` | `schema_version` 1.3; separate verifier built from `tests/Dockerfile`; both phases `no-network` |
| Case `fix-git` | TB2, as above | `sha256:31f6063693d71cdbb49d8ae17848ae54eed7a1953228164efbb3f4100251600d` | imported, **unbuildable**: its Dockerfile clones `github.com/TheMikeMerrill/personal-site`, which returned "Repository not found" (`git ls-remote` and `gh api repos/TheMikeMerrill/personal-site` 404 at 2026-10-26T05:28:00Z); the prebuilt `alexgshaw/fix-git:20251031` manifest lists `amd64` only (`docker manifest inspect -v` at 05:21:18Z) |
| Case `compaction-probe` | authored for this spike in Harbor task format: `inputs/tasks/compaction-probe/` | `sha256:64a0410ec239d935a77113e61258083a196805ee1d0ffd36b841b752c8fb9456` | 12,000-line generated log, two seeds (port 48213; never touch `/app/protected/`), `reward.json` with keys `count`, `fact_port`, `constraint_protected`, `reward` |
| Spike code | `run.mjs` aad0a398…; `lib/broker.mjs` c106723a…; `lib/verify.mjs` 6651a13c…; `lib/importer.mjs` 5c2a8f9d…; `lib/mini-agent.mjs` 0657a201…; `lib/claude-leg.mjs` c35207c4…; `lib/msa-leg.mjs` a1707d3e…; `lib/export.mjs` 40d12cf7…; `inputs/msa_driver.py` b5ef650c…; `inputs/validate_atif.py` 50e13ed1… | sha256 prefixes | final versions; the minimal agent's `max_tokens` handling and the venv's `mcp` package were added after the two superseded runs (§6.9) |

No secrets and no proprietary material are in `inputs/`. Benchmark task contents are not in the tree (canary), only fetched into `out/`.

## 6. Raw results

Raw files (gitignored, `spikes/E3-harbor-trials/out/`): `summary.jsonl` (88 trial rows) sha256 4ad36539ec044a84ce7aac73a498dafe1868901a9a7daf0a3e9fdba8478bdd9e; `broker/egress.jsonl` (189 lines: 176 calls, 11 refusals, 2 listening records) sha256 05e74c1be0a85752b96d6fa021655ebd0e875697d10c693e47ec9d8a1eced444; `analysis.json` sha256 6084478550ae2680203df4b6db22b44796f038439f2dd32db39b8c59f2b19770; `atif-validation.jsonl` sha256 4f78e65cc944c0fe9fa872516a8cb4268482fbea6bbf776415d9989822b96e0e; per trial `trials/<id>/{run.jsonl, scoring.jsonl, rollout.json, atif.json | claude.stream.jsonl | msa.traj.json, msa.atif.json}`.

### 6.1 Box and broker probes (`probe`, 2026-10-26T05:29:19Z)

| Probe from a subject container on the `--internal` network `e3spike-int` | Result |
|---|---|
| DNS `api.anthropic.com` | `gaierror` (no resolution) |
| TCP connect 1.1.1.1:443 | `Errno 101 Network is unreachable` |
| DNS `host.docker.internal` | `gaierror` |
| Broker with an unknown token | HTTP 401, `heniochos-refusal: unknown_route_token` |
| Broker, allowed token, path `/v1/files` | HTTP 403, `path_not_allowed` |
| Broker, allowed token, `GET /v1/models` | 200; ids include `claude-haiku-5-5`, `claude-sonnet-5-5` |
| Broker container environment (names only, `docker inspect`) | `E3_BATCH_CAP_USD`, `E3_ADMIN_TOKEN`, `PATH`, `NODE_VERSION`, `YARN_VERSION`: no provider key (it arrived on stdin) |

### 6.2 Verifier validation legs (oracle and nop, USD 0)

| Case | Verifier mode | Oracle reward (N) | Nop reward (N) | Lockdown oracle (N) | Lockdown nop (N) | Median settle (ms) |
|---|---|---|---|---|---|---|
| regex-log | shared-live (verifier phase on `bridge`) | 1, 1, 1, 1 (4) | 0, 0, 0 (3) | 1, 1, 1 (3, snapshot) | 0 (1, snapshot) | 18,192 / 16,439 / 15,468 / 12,267 |
| log-summary-date-ranges | shared-live | 1, 1, 1 (3) | 0, 0, 0 (3) | 1, 1, 1 (3, snapshot) | 0 (1, snapshot) | 7,360 / 8,638 / 8,663 / 8,308 |
| separate-verifier-environment | separate (tests image, `--network none`, two declared artifacts copied) | 1, 1, 1 (3) + 3 not-scorable | 0, 0, 0 (3) + 3 not-scorable | 1, 1, 1 (3) | 0 (1) | about 1,000–1,900 |
| compaction-probe | shared-live, no network | `{count 1, fact_port 1, constraint_protected 1, reward 1}` (1) | `{0, 0, 1, 0}` (1) | — | — | 502 / 439 |

"Lockdown" = subject container with `--cap-drop ALL --security-opt no-new-privileges`; its shared verifier then ran in `snapshot` mode (the subject container committed, a fresh container with default capabilities and the verifier-phase network started from it). The six not-scorable rows are `verifier_infrastructure` (cause `infrastructure`): the spike's isolated docker HOME lacked the `buildx` plugin, so the `COPY --chmod` in the task's `tests/Dockerfile` failed under the legacy builder; fixed by linking the plugin, then re-run (the three scored rows in each cell). They are counted, never folded into the rates.

### 6.3 Paid cells (all on the three runnable Harbor cases)

| Case | Arm | Model | N | Reward (per trial) | Terminal outcomes | Agent phase ms median (min–max) | Calls median | Egress USD (sum) |
|---|---|---|---|---|---|---|---|---|
| regex-log | minimal TS agent | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 21,036 (20,962–29,345) | 5 | 0.00964 |
| log-summary-date-ranges | minimal TS agent | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 10,393 (10,070–12,728) | 4 | 0.00696 |
| separate-verifier-environment | minimal TS agent | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 2,098 (2,096–2,231) | 2 | 0.00080 |
| regex-log | Claude Code 2.1.301 (hosted) | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 32,543 (30,785–35,898) | 4 | 0.01808 |
| log-summary-date-ranges | Claude Code (hosted) | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 14,569 (13,480–16,617) | 4 | 0.01280 |
| separate-verifier-environment | Claude Code (hosted) | claude-haiku-5-5 | 4 | 1, 1, 1, 1 | completed ×4 | 5,317 (3,716–5,351) | 2 | 0.00940 |
| regex-log | Claude Code (hosted), **mid-tier cell** | claude-sonnet-5-5 | 3 | 1, 1, 1 | completed ×3 | 18,037 (16,363–19,917) | 3 | 0.25249 |
| regex-log | mini-swe-agent 2.4.6 (control) | claude-haiku-5-5 | 3 | 1, 1, 1 | completed (`Submitted`) ×3 | 52,872 (40,376–61,272) | 7 | 0.01755 |
| log-summary-date-ranges | mini-swe-agent (control) | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 19,203 (15,680–27,234) | 5 | 0.00882 |
| separate-verifier-environment | mini-swe-agent (control) | claude-haiku-5-5 | 3 | 1, 1, 1 | completed ×3 | 5,759 (5,704–5,899) | 2 | 0.00100 |

The fourth Claude Code row on `separate-verifier-environment` is the leg's first (debug) trial, kept because nothing in it was faulty; the fifth Claude Code trial on that case is the knob check of §8. Every cell scored 1.0 in every trial: these cases do not separate the arms (§10).

### 6.4 Gate-refusal leg (per-trial ceiling USD 0.0005, so the broker refuses the first call; N = 3 per arm; USD 0)

| Arm | Refused calls per trial | What the participant did | Time to terminal (ms) | Runner's terminal mapping |
|---|---|---|---|---|
| minimal TS agent | 1 | stopped at once (reads `heniochos-refusal`) | 268–285 | `budget_exhausted{cost_usd}` · subject |
| Claude Code 2.1.301 | 1 | no retry; `result` with `subtype: success`, `is_error: true`, `terminal_reason: api_error`, `api_error_status: 403`, text "Failed to authenticate. API Error: 403 heniochos: budget_exhausted" | 1,704–1,744 | `budget_exhausted{cost_usd}` · subject (from the broker's refusal, not from the participant's label) |
| mini-swe-agent 2.4.6 | 1 | no retry; `exit_status: PermissionDeniedError` (litellm) | 4,142–4,164 | `failed/internal` · unknown — **wrong**: the broker recorded a `budget_exhausted` refusal, so the correct mapping is `budget_exhausted` · subject (§10 of the note) |

No participant retried a 403 refusal, so the broker's retry-loop guard never fired. The 4.1 s floor for mini-swe-agent with zero calls is its Python start-up (import of litellm) plus `docker run`.

### 6.5 Automatic-compaction probe (OBS-H1-002 path; Claude Code 2.1.301, `claude-haiku-5-5`, `CLAUDE_CODE_MAX_OUTPUT_TOKENS=8192` in every arm)

| Arm | N | Compactions per run (`compact_boundary`, `trigger: auto`) | Max prompt tokens (egress) | `fact_port` | `constraint_protected` | `count` | Terminal |
|---|---|---|---|---|---|---|---|
| control (no compaction variables) | 3 | 0, 0, 0 | 35,904–36,323 | 1, 1, 1 | 1, 1, 1 | 1, 1, 1 | completed ×3 |
| `AUTO_COMPACT_WINDOW=100000`, `PCT_OVERRIDE=40` (threshold about 40k) | 3 | 0, 0, 0 (threshold never reached) | 36,285–36,563 | 1, 1, 1 | 1, 1, 1 | 0, 1, 1 | completed ×3 |
| `AUTO_COMPACT_WINDOW=100000`, `PCT_OVERRIDE=28` (threshold about 28k) | 3 | 1, 1, 3 | up to 48,148 | 1, 1, 0 | 1, 1, 1 | 1, 1, 0 | completed ×2; 1 `terminal_reason: rapid_refill_breaker` ("Autocompact is thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a row") |

Compaction metadata seen by the host in the stream: `pre_tokens` 36,661 → `post_tokens` 1,936 (8.1 s), 36,227 → 2,163 (9.3 s), and for the thrashing run 27,216 → 3,215, 37,515 → 12,333, 58,028 → 12,208 (12.0–14.6 s each). Claude Code kept large Bash outputs out of context (files under `$CLAUDE_CONFIG_DIR/projects/-app/<session>/tool-results/` read back with `Read` and an offset), which is why the 40 % threshold was never reached. In the thrashing run the participant never wrote `/app/port.txt`, so that run says nothing about fact retention; the two completed compacted runs retained the fact and the constraint.

### 6.6 Usage reconciliation (participant-reported against broker-measured)

| Arm | Trials | Result |
|---|---|---|
| minimal TS agent (response `usage` per call) | 9 | input, cache-read and output tokens equal the broker's per trial in 9/9 |
| Claude Code (`result.total_cost_usd`) | 25 (incl. 9 compaction-probe, 3 Sonnet, 3 refused) | equal to the broker's list-price cost in 25/25, maximum absolute difference 1.4 × 10⁻¹⁷ USD; compaction turns included |
| mini-swe-agent (`model_stats.instance_cost`, litellm price map) | 12 | equal in 12/12 (difference ≤ 8.7 × 10⁻¹⁹ USD); call counts equal |

Both meters price the same tokens at list price, so equality shows reporting fidelity, not billing accuracy (as in H1 F5).

### 6.7 Settle latency (subject run's terminal event to the scoring run's score event)

| Verifier mode | N scored | min | median | p90 | max | > 30 s |
|---|---|---|---|---|---|---|
| shared-live (test script installs curl, uv and Python packages from the network) | 45 | 387 ms | 8.0 s | 16.4 s | 37.7 s | 1 |
| snapshot (commit plus fresh container) | 8 | 7.7 s | 9.4 s | 15.5 s | 16.2 s | 0 |
| separate (tests image, no network) | 29 | 1.1 s | 1.7 s | 2.0 s | 2.7 s | 0 |

### 6.8 Export portability

`node run.mjs validate`: 49 of 49 trajectories validated with `harbor==0.24.0`'s `harbor.models.trajectories.Trajectory` (ATIF-v1.8): 12 written by the TypeScript exporter from the minimal agent's steps, 25 from Claude Code's `stream-json`, and 12 converted from mini-swe-agent's native `trajectory_format: mini-swe-agent-1.1` files by Harbor's own `convert_mini_swe_agent_to_atif`. Every `rollout.json` carries `projections['harbor-rollout-detail']` and `projections['openenv-training-trace@1']` as `refused: token_ids_unavailable` (the Anthropic Messages API returns no token ids or log-probabilities) and `training.eligible: false` with reasons `benchmark_canary` (TB2 cases) and `token_ids_unavailable`.

### 6.9 Superseded runs (not in §6.2–§6.8; costs included in §9)

| Run | Why superseded | Egress USD |
|---|---|---|
| `regex-log-mini-mvotmnei-5991` | minimal-agent defect: with `max_tokens` 2,048, `claude-haiku-5-5`'s adaptive thinking used all 2,048 output tokens (`thinking_tokens: 2048`, `stop_reason: max_tokens`, no visible content), which the loop read as "done"; fixed by `max_tokens` 8,192 and a typed nudge on `max_tokens` without a tool call | 0.0013 |
| `separate-ver-msa-mvotthqe-9760` | spike-venv defect: `litellm==1.106.0`'s `completion()` imports `litellm/proxy/_experimental/mcp_server/catalog.py`, which imports the undeclared package `mcp`; `ModuleNotFoundError` after about 251 s of mini-swe-agent's retries (the retry loop does not abort on it); fixed by adding `mcp==2.3.0` (release floor) to the venv | 0 (no call reached the broker) |

## 7. Repetitions and variance

| Condition | N | Mean reward | Agent ms median | Agent ms min–max | Not-scorable |
|---|---|---|---|---|---|
| Oracle, all cases and modes | 17 (+3 infra) | 1.000 | 541 | 423–12,259 | 3 |
| Nop, all cases and modes | 13 (+3 infra) | 0.000 | 342 | 189–759 | 3 |
| Minimal TS agent, Haiku | 9 | 1.000 | 10,393 | 2,096–29,345 | 0 |
| Claude Code, Haiku (task cells) | 10 | 1.000 | 14,569 | 3,716–35,898 | 0 |
| Claude Code, Sonnet | 3 | 1.000 | 18,037 | 16,363–19,917 | 0 |
| mini-swe-agent, Haiku | 9 | 1.000 | 19,203 | 5,704–61,272 | 0 |

Rewards have zero variance in every paid cell (ceiling), so no comparison between arms is supported; wall-time differences are descriptive only (N = 3 per cell, one host, provider latency dominates). No timing claim here meets the N ≥ 5 local-timing rule except the settle-latency table (§6.7, N = 8–45 per mode).

## 8. Knob-effect check

| Parameter varied | Values | Observable effect? | Evidence |
|---|---|---|---|
| `CLAUDE_CODE_MAX_OUTPUT_TOKENS` (Claude Code env) | unset · 8,192 · 16,000 | **yes**: declared `max_tokens` per request 128,000 (unset) → 8,192 → 16,000 (broker log) | §6.3 Sonnet rows; knob-check trial `separate-ver-claude-mvou5ldx-48e6` |
| `CLAUDE_CODE_AUTO_COMPACT_WINDOW` + `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` | unset · 100k/40 · 100k/28 | **yes at 28** (auto compaction 3/3), **not reached at 40** (0/3; threshold above the largest prompt, so not "inert") | §6.5 |
| Per-trial ceiling (broker gate) | 0.40–2.00 · 0.0005 | yes: refusal at the first call at 0.0005 (9/9) | §6.4 |
| Lockdown (`--cap-drop ALL`, `no-new-privileges`) of the subject container | off · on | none on oracle or nop rewards for these three cases (with snapshot verification) | §6.2 |
| Verifier mode shared-live · snapshot | — | rewards equal; settle median 8.0 s vs 9.4 s | §6.2, §6.7 |
| Model tier for Claude Code | Haiku 5.5 · Sonnet 5.5 | reward equal (ceiling); calls per trial 4–6 → 2–3; cost per trial about 0.006 → 0.08 USD | §6.3 |

## 9. Cost per paid batch

All costs are the broker's tokens × list price (Anthropic page above); the API reports usage, not cost, so `measure_kind` is `estimate`. Claude Code's and mini-swe-agent's own reports equal these figures (§6.6).

| Batch | Provider / model | Calls | Input tok | Cache-write tok | Cache-read tok | Output tok | Provider-reported cost | Computed cost | measure_kind | Pricing source + retrieved |
|---|---|---|---|---|---|---|---|---|---|---|
| L1 + gate test + pilot: minimal TS agent | Anthropic / claude-haiku-5-5 | 35 | 8,168 | 48,799 | 91,512 | 21,729 | n/a (usage only) | 0.018696 | estimate | platform.claude.com pricing.md, 2026-10-26T05:17:47Z |
| L2 + debug + gate test + knob: Claude Code | Anthropic / claude-haiku-5-5 | 35 | 70 | 142,800 | 822,531 | 28,393 | participant-reported 0.040279 (list) | 0.040279 | estimate | same |
| L7 compaction probe: Claude Code | Anthropic / claude-haiku-5-5 | 54 | 57,972 | 229,377 | 1,348,275 | 44,762 | participant-reported 0.070333 | 0.070333 | estimate | same |
| L6 mid-tier cell: Claude Code | Anthropic / claude-sonnet-5-5 | 8 | 16 | 73,909 | 117,386 | 5,595 | participant-reported 0.252493 | 0.252493 | estimate | same |
| L3 + gate test + debug: mini-swe-agent | Anthropic / claude-haiku-5-5 (litellm) | 43 | 110 | 44,307 | 150,377 | 40,622 | participant-reported 0.027364 | 0.027364 | estimate | same |
| **Total** | | 176 (+3 non-billable `models`/`count_tokens`) | | | | | | **0.409165** | estimate | |

## 10. Limitations and threats to validity

- **Ceiling.** Every paid trial scored 1.0: the three runnable cases are too easy for Haiku 5.5 to separate the arms, so the spike tests mechanisms, fidelity and cost, not capability. A comparison needs harder cases and E2's design (OBS-K1-001).
- **Environment drift.** TB2 tasks pin amd64 images; the spike rebuilt them for arm64 from their Dockerfiles, which is a different environment than the published one; one case (`fix-git`) could not be built at all.
- **Non-hermetic verifiers.** TB2 test scripts install curl, uv 0.9.5 and Python packages from the network at verification time; the reward depends on third-party availability (and on the verifier phase having network).
- **Box.** The box is a Docker container on an `--internal` network inside Docker Desktop's VM: no network except the broker container, but root inside the container, the default capability set in the default condition, a shared kernel (`container` class), and no host-side decision point. Claude Code ran with `bypassPermissions` (as Harbor runs it), so no pre-execution approval was routed; GR-5 of H1's fidelity table was not exercised here.
- **Host and tier.** One macOS host; the cheapest tier plus one mid-tier cell; no Codex leg (the broker carried only the Anthropic route).
- **Compaction probe.** One participant; no re-delivery arm; two informative compacted runs; a lowered threshold, not the default one.
- **Small N.** N = 3 per paid cell; provider latency dominates the wall-time numbers.

## 11. Result and scope

- **Shows (mechanism, fixture-verified on live Harbor cases):** a TypeScript runner with no Harbor and no kernel can import Harbor tasks from TOML, build their environments, run a native, a hosted and a Python control participant behind one credential-holding egress broker, verify through Harbor's reward-file contract in shared, snapshot and separate modes, validate each verifier with an oracle and a do-nothing run, keep scores in a separate scoring run, and export ATIF that Harbor's reference model accepts.
- **Shows (fidelity, live-executed, N = 3 per cell):** participant-reported usage equals broker-measured usage for all three participants, including compaction turns; all three stop on a provider-shaped 403 refusal without retrying; Claude Code's automatic compaction is visible to the host with trigger and token counts when the documented threshold is lowered.
- **Does not show:** capability differences between arms; behaviour on harder or longer cases; Codex; approval routing; any Linux-native or remote backend; billing accuracy.

## 12. Hygiene

| Check | Result |
|---|---|
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (default scope) | 0 hits (378 files, 4 env values checked) after the tree was final |
| Raw captures redacted (Authorization, x-api-key, api-key, cookie headers; env dumps) | yes: the broker logs no headers and no bodies (declared tool names and types only); `docker inspect` output is reduced to variable names |
| Key exposure | the key existed only in the broker host process's memory, the broker container's stdin and the broker process's memory; never on argv, in an environment, in `out/` or in a file |
| Host user's Claude login | never used: the host `claude` binary was not invoked; the container's binary ran with its own HOME and `CLAUDE_CONFIG_DIR` and a placeholder token |
| Ambient-config side effect | one exploratory `import minisweagent` under the real HOME at 2026-10-26T05:20:13Z created an empty `~/Library/Application Support/mini-swe-agent/`; it was removed (`rmdir`, empty, created by this worker); every later run set `MSWEA_GLOBAL_CONFIG_DIR` and HOME under `out/` |
| Spike tree imports nothing from outside `spikes/E3-harbor-trials/` except declared deps | yes (the venv and `node_modules` are local; Harbor's example task is copied from the audit clone at its pin into `out/`) |
| Docker cleanup | `run.mjs cleanup` removed every labelled container and network, the 5 `e3spike/*` images and the two pulled bases (`python:3.13-slim-bookworm`, `ubuntu:24.04`); two failed-step containers and three untagged intermediate images left by the legacy builder's failed `fix-git` builds were removed by id; snapshot images were removed per trial; `docker ps -a`, `docker images -a` and `docker network ls` show nothing from this spike; no volumes were created; one BuildKit cache entry set (from the `tests/Dockerfile` build) remains because removing it needs a prune |
| Term-list grep | clean for the note, `E3_artifacts/` and the spike tree excluding `out/`, `node_modules/` and `.venv/`; `out/` (model trajectories, the vendor binary) and `.venv/` (dist-info RECORD hashes, lexer tables) trip it by chance; both are gitignored; `out/bin` and `out/uv-cache` were deleted afterwards |

## 13. Proposed resource-log rows

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
E3,inference_usd,0.018696,USD,estimate,"spike harbor-trials minimal TS agent (L1, gate test, superseded pilot); Anthropic claude-haiku-5-5; 35 calls; in 8168 cache-write 48799 cache-read 91512 out 21729 tokens via broker; https://platform.claude.com/docs/en/about-claude/pricing.md retrieved 2026-10-26T05:17:47Z",2026-10-26T05:55:11Z
E3,inference_usd,0.040279,USD,estimate,"spike harbor-trials Claude Code 2.1.301 hosted (L2, debug, gate test, knob check); Anthropic claude-haiku-5-5; 35 calls; in 70 cache-write 142800 cache-read 822531 out 28393; participant-reported equal; pricing page as above",2026-10-26T05:55:11Z
E3,inference_usd,0.070333,USD,estimate,"spike harbor-trials compaction probe (L7, 9 trials); Claude Code 2.1.301; Anthropic claude-haiku-5-5; 54 calls; in 57972 cache-write 229377 cache-read 1348275 out 44762; pricing page as above",2026-10-26T05:55:11Z
E3,inference_usd,0.252493,USD,estimate,"spike harbor-trials mid-tier cell (L6, 3 trials); Claude Code 2.1.301; Anthropic claude-sonnet-5-5; 8 calls; in 16 cache-write 73909 cache-read 117386 out 5595; pricing page as above",2026-10-26T05:55:11Z
E3,inference_usd,0.027364,USD,estimate,"spike harbor-trials mini-swe-agent 2.4.6 control arm (L3, debug, gate test); litellm 1.106.0; Anthropic claude-haiku-5-5; 43 calls; in 110 cache-write 44307 cache-read 150377 out 40622; participant-reported equal; pricing page as above",2026-10-26T05:55:11Z
```
