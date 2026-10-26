# E3 — Benchmark and environment interop

**Stream:** E · **Kind:** design
**Researched:** 2026-10-26
**Author:** E3 worker (wave 3, `synthesize-spec mode=run`, fresh context; Claude Opus 5.5 (1M) at XHigh per Q-38; this context had no subagent tool, so reads were sequential with one search pass per project, Q-32 addendum)
**Ledger rows covered:** E3
**Allocated REQ range:** REQ-EVAL-300 … REQ-EVAL-399
**Pins:**
- `harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad` (A2 PIN-063; clone `~/heniochos-audits/harbor-framework__harbor`; HEAD unmoved). Release tags read as objects only (fetched with `git -c gc.auto=0 fetch --filter=blob:none`): `v0.25.0` → commit `fdba28fc411e47e8765420a1a063b4918fce3def` (published 2026-10-25T20:27:33Z, inside the 7-day floor) and `v0.24.0` → commit `b53b8134e1241686dca7759af188f987ecc48e8b` (2026-10-05). New SRC rows.
- `SWE-agent/mini-swe-agent@04d809ceab9df28f9adaed044884180159172930` (A2 PIN-049; clone `~/heniochos-audits/SWE-agent__mini-swe-agent`); latest release `v2.4.6` (2026-07-23), the version run.
- `UKGovernmentBEIS/inspect_ai@e3310b753cd270e2d2b84f2be4924575d454da70` (A2 PIN-061); tag `0.3.285` → `d1536eae98d7b8b9364c052f0e6d3de988e1aac9` (object only; new SRC row).
- `PrimeIntellect-ai/verifiers@c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba` (A2 PIN-064); `huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c` (A2 PIN-065).
- OBS-E1-002 tag checks only: `promptfoo/promptfoo@3d6cdf20755e9058ef8625c5ca31989bfe51e79c` (PIN-060) against tag `0.125.1` → `8569e72ed6cf7737082a6042be8d925e40f9739d`; `mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f` (PIN-001) against tag `@mastra/core@1.79.0` → `4c22623ea342a0ce611e15f89f4ab8b377bf7ee8` (objects only; new SRC rows).
- FND-P5-012 (E3 part) only: `langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690` (PIN-013), `microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172` (PIN-015); docs at pin.
- Benchmark tasks run: `harbor-framework/terminal-bench-2@69671fbaac6d67a7ef0dfec016cc38a64ef7a77c` (the commit Harbor's `registry.json` pins for `terminal-bench@2.0`; the registry still names the old `laude-institute` URL, which redirects), fetched per file over raw.githubusercontent.com with each git blob SHA checked; not cloned. New SRC row.
- Packages (spike, exact pins, 7-day floor per Q-6 and Q-47): `npm:smol-toml@1.9.1` (`dist.shasum` 1262834a084c3ce2985900450956a580f95cf243); `npm:@anthropic-ai/claude-code-linux-arm64@2.1.301` (`dist.shasum` 0c116ecacf9f87a6848e7dc40d90841beacfa45b; the native binary of `@anthropic-ai/claude-code@2.1.301`, `dist.shasum` fce0a6a375f5568558382513465eda5a0b82665b, the version H1 measured); PyPI `mini-swe-agent==2.4.6` (wheel sha256 a35463c553ac825c7773b03cfa69cd44958e3af20155dcc5711fdf9e4c67cd54), `harbor==0.24.0` (wheel sha256 23b7ba616a3aae4eff561ced5e2c51c7186f2981e53a770dea9c689d3969877c), resolved with `--exclude-newer 2026-10-19T00:00:00Z` (`litellm==1.106.0`, `mcp==2.3.0`).
- Web: `https://www.swebench.com/SWE-bench/guides/evaluation/`, `https://www.swebench.com/SWE-bench/reference/harness/`, `https://platform.claude.com/docs/en/about-claude/pricing.md`, `https://code.claude.com/docs/en/env-vars.md`; forge metadata `gh api repos/harbor-framework/harbor/pulls/3208`, `releases/latest` of seven repositories, `repos/harbor-framework/terminal-bench-2`. Copies with sha256 under `docs/planning/work/E3/fetched/` (gitignored WIP).
- Spike: `docs/design/E3_artifacts/spike-harbor-trials.md` (measurement sheet); code `spikes/E3-harbor-trials/`.

**Confidence overall:** medium-high for the import, verifier, egress and export mechanisms (code read at pins, then exercised on live Harbor cases with 88 recorded trials, 49 of them paid, at a total of USD 0.41); medium for the interop and control-arm verdicts, which rest on one host, three runnable cases that every arm solved, and one hosted participant; low for anything about capability differences between arms, which the spike cannot show (ceiling).

## 0. Scope, method and how to read this

- **Unit.** E3 designs how Heniochos imports benchmark cases and environments from the Python evaluation ecosystem and runs them: Harbor/Terminal-Bench task directories, SWE-bench instances and predictions, inspect_ai tasks and logs, verifiers tasksets and OpenEnv environments. It answers the brief's four questions: how those tools define tasks, trials and verifiers and how Heniochos imports and runs them (§2, §3, §4); the Python interop pattern and what it implies for Q-3 (§5); what running Harbor tasks with a hosted participant and a minimal TypeScript agent reveals (§7, spike); and whether mini-swe-agent is viable as the null-hypothesis control arm (§8).
- **Parts owned.** Four design parts: **E3-A** benchmark and environment import (the case-source adapters of the `evals` part, §3); **E3-B** the benchmark trial runner seam and the reward-file verifier contract, including where scores live (§4); **E3-C** the Python interop boundary (§5); **E3-D** the RL-rollout export format (§6). E3 also confirms, as K7 open question 9 asks, that it holds the `evals` contract (§9).
- **Not E3's.** Score record, scorer and dataset semantics (E1, accepted; E5 for production-to-dataset); experiment design, cells and statistics (E2, accepted); bundle format and integrity (E4); the hosted-participant ABI and adapters (H1, accepted) and their governance (H3); sandbox backends and the workspace manifest (S1, S2, accepted); the egress broker and credential custody (S4, accepted); the generic cross-language bridge package (`interop`, L2); trace export (T1, accepted). Each is named where E3's contracts touch it.
- **Decisions in force.** Q-3 (TS-first; Python at interop edges), Q-9 (own ledger; OTel a derived sink), Q-10 and Q-21 G1-4 (Codex app-server and Claude Agent SDK first-class plus a generic ACP client at C1; sandboxed by default), Q-12 (coding is the C0 reference domain), Q-41 (sandbox on, fail-closed), Q-46 (Node LTS), Q-48 (captured content encrypted from its first write; plaintext export is an explicit recorded opt-in), Q-50 (no build-round budget yet), Q-6 and Q-47 (release-age floor), Q-17, Q-24 and Q-26 (budget, credentials, free credit at list price).
- **Method.** (1) Static reads at the A2 pins, one search pass per project, every cited line re-read: Harbor, mini-swe-agent, inspect_ai, verifiers, OpenEnv. (2) Release-status checks at the latest tags for OBS-E1-002 by blob comparison (`git rev-parse <sha>:<path>`, trees only) and `git -c gc.auto=0 show <tag>:<path>` one file at a time. (3) Forge metadata and official docs over the web. (4) A spike (§7): a TypeScript runner with no Harbor and no kernel imported four Harbor-format cases, ran an oracle, a do-nothing participant, a minimal TypeScript agent, Claude Code 2.1.301 (hosted, inside the task container) and mini-swe-agent 2.4.6 (hosted as a Python subprocess) behind one credential-holding egress broker, verified with Harbor's reward-file contract, and exported ATIF that Harbor's reference model accepted. The accepted notes named in the dispatch were read at their anchors.
- **Read windows (Q-30).** Accepted notes 2026-10-26T05:03:44Z–05:08:38Z; release-tag reads 05:09:08Z–05:10:37Z; Harbor 05:10:37Z–05:14:51Z; mini-swe-agent 05:12:14Z–05:27:33Z; inspect_ai 05:14:51Z–05:15:38Z; verifiers 05:15:38Z–05:15:53Z; OpenEnv 05:15:53Z–05:17:35Z; Deep Agents JS and MAF 05:56:24Z–05:57:45Z (heartbeats in `docs/planning/work/E3/progress.md`). Web fetches, forge metadata and measurements carry single-point stamps.
- **Vocabulary.** A3 terms in normative text: *case* (Harbor's *task*, inspect's *Sample*, OpenEnv's *task index*), *dataset*, *trial*, *scorer*, *score*, *not-scorable*, *participant*, *run*. "Verifier" means a program-based scorer that runs in a sandbox. "Box" means the confinement a hosted participant runs in (H1).
- **Confidentiality.** No proprietary prior-project material was used.

## 1. Summary

1. **How the sources define tasks, trials and verifiers (brief Q1; §2, §3).** Harbor's case is a directory (`task.toml`, instruction, environment, tests, solution) whose verifier is a test script that writes a reward file; its trial is one agent attempt in a container with typed phases, and its installed agents run *inside* the task container with the real provider key and authority bypassed by default (F1, F3, F4). SWE-bench's unit is an instance with an official prediction format (`instance_id`, `model_name_or_path`, `model_patch`) and a Docker harness that needs at least 120 GB and prefers x86_64 (F9). inspect_ai tasks are Python code, not data; external agents join through a model proxy in the sandbox (F8). verifiers and OpenEnv consume Harbor tasks by importing Harbor's Python models or by pointing each agent at a capture proxy (F6, F7). **Heniochos imports the data formats natively in TypeScript and runs executable Python only out of process** (§3–§5).
2. **Interop pattern and Q-3 (brief Q2; §5).** Three levels: data formats parsed in TypeScript (TOML, JSON, JSONL, ZIP); executable Python ecosystems as sandboxed subprocesses behind a versioned JSON boundary (`heniochos/pybridge@1`, a contract L2 owns); and HTTP or WebSocket where the ecosystem already serves one (OpenEnv, inspect's sandbox bridge). No in-process Python. **Q-3 holds, sharpened**: "Python only at interop edges" means out of process, in its own pinned virtual environment, inside a sandbox, with no credential (F11, F18).
3. **Spike (brief Q3; §7).** Three Harbor cases ran end to end with no Harbor installed in the runner: the oracle scored 1 and a do-nothing participant 0 on every case (verifier validation), also with the subject container's capabilities dropped. All 27 matched paid trials (minimal TS agent, Claude Code, mini-swe-agent; Haiku 5.5; N = 3 per cell) scored 1, so the cases do not separate arms. What the spike did show: a fourth case was **unbuildable** (its Dockerfile clones a deleted GitHub repository; its prebuilt image is amd64-only) and every Terminal-Bench verifier fetches tools from the network while grading (F13); participant-reported usage equalled broker-measured usage for all three participants, Claude Code's compaction turns included (F15); every participant stopped on a provider-shaped refusal without retrying, but each labelled it differently, so the host must map outcomes from mediated facts (F16); Claude Code's automatic compaction is cheaply forced with documented variables and is visible to the host, and an aggressive threshold ends the run with `rapid_refill_breaker` (F17); the median settle time from a trial's end to its score was 8 s for shared verifiers (maximum 38 s) and 1.7 s for separate ones (F19); 49 of 49 exported trajectories validated with Harbor's reference ATIF model (F20). Total spend USD 0.41 of the USD 40 allocation.
4. **Control arm (brief Q4; §8).** **Adapt.** mini-swe-agent is viable as the null-hypothesis arm when hosted as a subprocess whose own Docker environment is pointed at the case's environment image and whose model route goes through the broker; it solved all nine trials, its fail-closed cost meter and typed exit statuses worked, its usage equalled the broker's, and Harbor's converter turned its trajectories into valid ATIF. It needs four adaptations (environment, route, ambient-config isolation, a pinned dependency set) and enters comparisons only at participant level, on verified success and terminal causes, never as a budget-efficiency arm (F12, F18, §8).
5. **Where scores live (E2 open question 4, T1 open question 3).** In a **scoring run**: a separate run whose header is caused by the subject run's terminal event and carries the trial's correlate keys; one scoring run per scoring attempt, so offline re-scoring has the same shape as first scoring. The span-event export path applies only when a scorer's declared latency fits the settle window; verifier-scored cases default to the log-event path (§4.6).
6. **RL-rollout export (§6).** `heniochos/rollout@1`: one JSONL record per trial with the case, cell, outcome and cause, rewards with their declared scale and scoring-run reference, usage by channel and turns by artifact reference; token ids and log-probabilities only where the endpoint returned them, never re-tokenised; ATIF v1.8, Harbor `RolloutDetail` and OpenEnv `TrainingTrace` as projections; and a training-eligibility gate that refuses benchmark-canary cases, not-scorable trials and content without an export grant (Q-48; OL-104 keeps training out of scope).
7. **Outputs.** 21 findings; 26 proposed requirements (REQ-EVAL-300 … REQ-EVAL-325); 8 routed findings dispositioned (2 resolved and closed, 6 with E3's part landed and the remainder routed); 6 owned obligations (2 satisfied, 4 open with E3's readout); 2 new obligations; no operator decision required.

## 2. Evidence findings

Findings F1–F11 rest on code and docs read at the pins and on official docs; F12–F21 on the spike (sheet `docs/design/E3_artifacts/spike-harbor-trials.md`, cited by section).

### F1 — Harbor's trial is an agent and a verifier phase around one container, with phase network policies, a verifier that defaults to the shared container when a task declares nothing, and capability flags that are claims, not probes

**Claim:** At the pin, a Harbor agent implements `setup(environment)` and `run(instruction, environment, context)` and fills an `AgentContext` (tokens, cache tokens, cost, per-model usage, `rollout_details`); an environment implements `start`, `stop`, file upload and download and `exec(command: str, cwd, env, timeout_sec, user)`, which runs a shell string as the container default user (typically root) when no user is given, and advertises `EnvironmentCapabilities` booleans (network allowlists, `disable_internet`, `mounted`, `docker_compose`, …); a task's verifier runs `shared` (in the agent's container) unless `environment_mode = "separate"` or a `[verifier.environment]` is declared, although `harbor init` writes `separate` for new tasks; the separate verifier gets a fresh environment into which only declared artifacts are uploaded, under its own phase network policy.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/base.py#L508-L522 and harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/base.py#L524-L549 (`setup`, `run`, "populate the context … as the agent executes"); harbor-framework/harbor@96ff9c6db90c:src/harbor/models/agent/context.py#L21-L49 (`AgentContext` fields incl. `rollout_details`); harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/base.py#L106-L131 (`ExecResult`; `BaseEnvironment` "Consists of 1+ container(s)"); harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/base.py#L1240-L1259 (`exec`: "None falls back to self.default_user; if that is also None the environment's container default (typically root) is used"); harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/capabilities.py#L12-L44 and harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/capabilities.py#L46-L66 (feature flags); harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/config.py#L580-L607 (`VerifierConfig`: "When omitted: defaults to 'separate' if a verifier 'environment' is set, otherwise 'shared'"); harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/verifier_mode.py#L15-L31 (`_resolve_mode … or VerifierEnvironmentMode.SHARED`); harbor-framework/harbor@96ff9c6db90c:src/harbor/cli/init.py#L134-L140 (`setdefault("environment_mode", VerifierEnvironmentMode.SEPARATE)`); harbor-framework/harbor@96ff9c6db90c:src/harbor/trial/trial.py#L921-L952 (separate verifier: fresh environment, `empty_dirs`, artifacts uploaded, verifier created) and harbor-framework/harbor@96ff9c6db90c:src/harbor/trial/trial.py#L954-L968 (verifier-phase network policy).
**Retrieved:** 2026-10-26T05:10:37Z–05:14:51Z
**Counter-evidence:** The phase network machinery and capability flags were read at the model level; Harbor's per-provider implementations (Daytona, E2B, Modal) were not read, so whether each provider honours the flags it sets is unknown. E1's Harbor profile (row 6, `docs/research/E1_eval_primitives.md` L303: "separate is the default for new tasks") is right for `harbor init` but not for a task that omits the field (it resolves to shared), which is what the Terminal-Bench 2 tasks do (F13).
**Implication for the spec:** Harbor's environment interface maps onto S2's `ExecHandle` plus `SandboxProvider` with three deltas the importer must absorb: commands are shell strings (Heniochos prefers argv), the default user is root, and capability flags are unprobed claims (S2 requires a per-dimension probe at admission). Imported cases record the resolved verifier mode explicitly; the runner runs `separate` where the task allows it and records `shared` otherwise (REQ-EVAL-304, REQ-EVAL-310).
**Outline delta:** EXTENDS OL-067 (benchmark import) with Harbor's trial and environment contract; CORRECTS E1's Harbor-profile wording of the default mode for tasks that omit the field.

### F2 — OBS-E1-002 readout: every format E1 recommends importing exists unchanged at the latest release tags, but Harbor's failure-cause taxonomy and stale-reward clearing are released only in v0.25.0, which is inside the release-age floor

**Claim:** At Harbor `v0.25.0` (2026-10-25) `task.toml` is still `schema_version = "1.4"` and the reward-file parsing is unchanged (the only diffs in `config.py` and `verifier.py` rename an artifact validator and refine the mount check; `trial/paths.py` changes only the default skills directory from `/harbor/skills` to `/runtime/skills`), and `trial/result.py`, `trial/error_policy.py`, `dataset/manifest.py` and `registry.py` are byte-identical to the pin; at `v0.24.0` (2026-10-05, the newest release older than seven days) schema 1.4 and the reward parsing exist but `models/trial/error_policy.py` (`FailureCause`, `reward_valid`) does not and the verifier does not delete stale reward files; inspect_ai `0.3.285` keeps `EvalLog.version = 2` and the same `.eval` ZIP member names (its `_log.py` diff is three docstring hunks; its `_recorders/eval.py` diff adds S3 compose writes and float-overflow tolerance but keeps every member-name constant); promptfoo `0.125.1` and `@mastra/core@1.79.0` carry byte-identical `src/types/index.ts`, `src/types/results.ts` and assertion files, and `packages/core/src/datasets/snapshot.ts` (`formatVersion: 1`).
**Status:** VERIFIED
**Evidence class:** inspected-code; local-measurement (blob-id comparison with `git rev-parse <commit>:<path>` over trees only)
**Evidence:** harbor-framework/harbor@fdba28fc411e:src/harbor/models/task/config.py#L853-L854 (tag v0.25.0: `schema_version: str = "1.4"`); harbor-framework/harbor@fdba28fc411e:src/harbor/verifier/verifier.py#L69-L89 and harbor-framework/harbor@fdba28fc411e:src/harbor/verifier/verifier.py#L91-L124 (reward.txt and reward.json parsing as at the pin); harbor-framework/harbor@fdba28fc411e:src/harbor/models/trial/error_policy.py#L14-L20 (`FailureCause` at the tag); harbor-framework/harbor@b53b8134e124:src/harbor/models/task/config.py#L801-L802 (tag v0.24.0: schema 1.4); harbor-framework/harbor@b53b8134e124:src/harbor/verifier/verifier.py#L67-L87 and harbor-framework/harbor@b53b8134e124:src/harbor/verifier/verifier.py#L89-L122 (parsing present); `git ls-tree --name-only b53b8134e124 src/harbor/models/trial/` lists `artifact_manifest.py`, `config.py`, `paths.py`, `result.py` and no `error_policy.py`, and `grep -n reward_valid` on the v0.24.0 `result.py` finds nothing; UKGovernmentBEIS/inspect_ai@d1536eae98d7:src/inspect_ai/log/_log.py#L1324-L1332 (`version: int = Field(default=2)`, field-order warning); UKGovernmentBEIS/inspect_ai@d1536eae98d7:src/inspect_ai/log/_recorders/eval.py#L119-L128 (member-name constants, identical to the pin's); blob comparisons: promptfoo `src/types/index.ts` 70ecbd4aefeb at both commits, mastra `snapshot.ts` 4d7538a5bc38 at both (commands and full table in the progress log). Release dates: `gh api repos/<owner>/<repo>/releases/latest` at 2026-10-26T05:08:49Z.
**Retrieved:** 2026-10-26T05:09:08Z–05:10:37Z (tag reads; file diffs and blob ids re-run 2026-10-26T06:20:59Z); 2026-10-26T05:08:49Z (forge)
**Counter-evidence:** "Latest release" for promptfoo and Mastra is the forge's `releases/latest`, which for monorepos is one package's tag; other package tags were not checked. A Heniochos build that respects the 7-day floor would today import Harbor tasks against v0.24.0 semantics, where nothing in Harbor itself separates instrument failures from subject failures.
**Implication for the spec:** REQ-EVAL-113, -116 and -109 can rest on released formats (inspect EvalLog v2, Harbor task 1.4 with the reward-file contract, promptfoo's config and result types). Heniochos must not depend on Harbor's own `FailureCause` or stale-file clearing: its runner implements both itself (REQ-EVAL-304, REQ-EVAL-308), which also keeps it independent of the Harbor version a task was authored against.
**Outline delta:** satisfies OBS-E1-002; EXTENDS E1 F13 and F14 with release status.

### F3 — Harbor's installed agents host participants inside the task container with the real provider key in their environment and with approvals bypassed by default; its mini-swe-agent wrapper also switches off mini-swe-agent's fail-closed cost accounting

**Claim:** Harbor's `claude-code` agent defaults `permission_mode` to `bypassPermissions`, sets `IS_SANDBOX=1` to allow it as root, passes `ANTHROPIC_API_KEY` (or an auth token and `ANTHROPIC_BASE_URL`) into the container's exec environment, and runs `claude --verbose --output-format=stream-json --print` inside the task container; its `mini-swe-agent` agent installs uv, a managed Python and `mini-swe-agent` from the network at setup, runs `mini-swe-agent --yolo … --exit-immediately`, sets `MSWEA_COST_TRACKING=ignore_errors` and records cost from `model_stats.instance_cost or 0`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/claude_code.py#L99-L110 (`permission_mode … default="bypassPermissions"`); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/claude_code.py#L2040-L2047 (`ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL`, `CLAUDE_CODE_OAUTH_TOKEN` in the env); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/claude_code.py#L2120-L2129 (`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`, `IS_SANDBOX=1` "Allow bypassPermissions mode when running as root inside containers", `CLAUDE_CONFIG_DIR`); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/claude_code.py#L2182-L2196 (the in-container command); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/mini_swe_agent.py#L729-L764 (network install inside the container); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/mini_swe_agent.py#L793-L809 (cost `… or 0`); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/mini_swe_agent.py#L852-L857 (`MSWEA_COST_TRACKING: "ignore_errors"  # Ignore unknown model costs`); harbor-framework/harbor@96ff9c6db90c:src/harbor/agents/installed/mini_swe_agent.py#L981-L990 (`--yolo`, `--exit-immediately`).
**Retrieved:** 2026-10-26T05:10:37Z–05:14:51Z
**Counter-evidence:** Harbor can point an agent at a custom base URL (`ANTHROPIC_BASE_URL`), which is how OpenEnv inserts its capture proxy (F6), so key injection outside the container is possible with Harbor, just not its default. The task container is Harbor's sandbox, so `bypassPermissions` inside it is a deliberate choice, not an oversight.
**Implication for the spec:** Running a benchmark "the Harbor way" gives a hosted participant the real credential and no pre-execution policy: H1's fidelity grades GR-3 (credential mediation) and GR-5 (approvals) drop to none. Heniochos's runner hosts participants in the case's environment with a placeholder and a broker route (S4 §3.7), and records the approval routing as a knob of the cell; a cell that runs a participant with bypassed approvals says so in its fidelity record (REQ-EVAL-311). mini-swe-agent's cost accounting stays fail-closed under Heniochos (§8).
**Outline delta:** EXTENDS OL-033 and OL-044 (hosting fidelity in benchmark runners); CONFIRMS H1 F17's pattern (hosts hand the vendor's switches to the box) for Harbor.

### F4 — Harbor's Docker environment is a compose service with public network by default, a no-network mode, an allowlist sidecar with NET_ADMIN, and no capability drop or non-root default

**Claim:** The Docker environment builds the task's `environment/` as compose service `main` running `sleep infinity`; its startup network policy defaults to `public`; `no-network` is `network_mode: none`; allowlists use a sidecar container granted `NET_ADMIN` and `NET_RAW`; no compose file in the directory drops capabilities, sets a read-only root or a non-root user.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/docker/docker-compose-build.yaml#L1-L6; harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/docker/docker-compose-no-network.yaml#L1-L3; harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/docker/docker-compose-egress-control.yaml#L1-L16 (`cap_add: NET_ADMIN, NET_RAW`); harbor-framework/harbor@96ff9c6db90c:src/harbor/environments/docker/docker.py#L206-L209 (`network_policy or NetworkPolicy(network_mode=NetworkMode.PUBLIC)`); harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/config.py#L40-L45 and harbor-framework/harbor@96ff9c6db90c:src/harbor/models/task/config.py#L70-L74 (`NetworkMode`; `NetworkPolicy.network_mode` default `PUBLIC`). A grep of the five compose files in that directory for `cap_drop`, `read_only`, `user:` and `security_opt`, and of `docker.py` for `cap_drop`, `cap-drop`, `read_only`, `no-new-privileges` and `security_opt`, found none (2026-10-26T06:21:23Z).
**Retrieved:** 2026-10-26T05:10:37Z–05:14:51Z
**Counter-evidence:** `docker.py` was read only around the network policy plus the grep above; a user or capability setting applied indirectly (for example through an image's own `USER`) would not show in it. Other providers (Daytona, E2B, Modal, sbx) have their own isolation (S2 F9–F15).
**Implication for the spec:** A Harbor Docker environment is S2's `container` isolation class *without* P5 REQ-POS-522's lockdown, which S2 §4.3 allows only with that lockdown. The Heniochos runner renders its own placement for an imported case (S2 `CreateRequest` from the case's environment) and maps Harbor `public` to a recorded requirement that the operator must grant, never to the default (REQ-EVAL-303). The spike measured that dropping all capabilities in the subject container left every oracle and nop reward unchanged (F12).
**Outline delta:** EXTENDS OL-031 (enforced safety) to benchmark environments; CONFIRMS S2 §4.3's container-class rule as needed.

### F5 — ATIF v1.8 is Harbor's trajectory interchange: steps with tool calls, observations and per-step metrics that may carry token ids and log-probabilities, a context-management convention, and no reward

**Claim:** ATIF (RFC 0001, status Active, v1.8) is a `Trajectory` with `schema_version` ATIF-v1.0…v1.8, `session_id`, `trajectory_id`, `agent {name, version, model_name, tool_definitions}`, sequential `steps` (source `system`/`user`/`agent`, message, reasoning, `tool_calls`, `observation.results` linked by `source_call_id`, `metrics {prompt_tokens, completion_tokens, cached_tokens, cost_usd, prompt_token_ids, completion_token_ids, logprobs}`, `is_copied_context`, `llm_call_count`), `final_metrics` and embedded subagent trajectories; system steps may declare `extra.context_management {type: compaction|pruning|injection, boundary: replace|append|truncate}`; nothing in the schema holds a reward; Harbor's per-trial `AgentContext.rollout_details` separately holds per-turn `prompt_token_ids`, `completion_token_ids`, `logprobs` and `extra`.
**Status:** VERIFIED
**Evidence class:** inspected-code; official-docs (RFC, docs at pin)
**Evidence:** harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trajectories/trajectory.py#L12-L28 (schema versions, default ATIF-v1.8) and harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trajectories/trajectory.py#L62-L86; harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trajectories/step.py#L17-L40 and harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trajectories/step.py#L60-L89 (`is_copied_context` "should not be included in training data"; `llm_call_count`); harbor-framework/harbor@96ff9c6db90c:src/harbor/models/trajectories/metrics.py#L8-L42 (token ids "enabling RL training without retokenization drift"); harbor-framework/harbor@96ff9c6db90c:src/harbor/models/agent/rollout_detail.py#L4-L27; harbor-framework/harbor@96ff9c6db90c:rfcs/0001-trajectory-format.md#L1-L16 (status, purpose: "debugging, visualization, Supervised Fine-Tuning (SFT), and Reinforcement Learning (RL) pipelines", docs at pin) and harbor-framework/harbor@96ff9c6db90c:rfcs/0001-trajectory-format.md#L627-L642 (context-management convention, docs at pin).
**Retrieved:** 2026-10-26T05:10:37Z–05:14:51Z
**Counter-evidence:** ATIF is defined by Pydantic models in one Python package and an RFC in the same repository; there is no separately versioned JSON Schema file. The RFC's maintainers are Harbor's.
**Implication for the spec:** ATIF is the export target for trajectories (a projection of the ledger, never the record), and the reward travels beside it, from the scoring run. Heniochos's exporter writes ATIF v1.8 and is checked against Harbor's reference model in CI (REQ-EVAL-318, REQ-EVAL-320); the context-management convention is where K2's `context.compaction.recorded` lands in the export.
**Outline delta:** EXTENDS OL-105 (RL-rollout export in a benchmark-harness-compatible format) with the concrete target; discharges E1's deferral of the ATIF schema.

### F6 — OpenEnv runs Harbor tasks for RL by pointing each Harbor agent at a capture proxy whose API key is the session id; per-agent knowledge is data, graded by status; its training export is a token-level trace with rewards from `verify()`

**Claim:** OpenEnv's `harbor` package runs Harbor tasks as OpenEnv environments "for eval and training"; each agent is reached through a declarative `Seam` (the env variables or config keys that carry the base URL and the key; "the API key is always the intercept session id"), with statuses `validated`, `unstable:<why>`, `unsupported:<why>`, `blocked:<why>` and `untested` (claude-code, codex and mini-swe-agent are `validated`); the training export `TrainingTrace` (`schema_version` 1) is a list of `TrainingTurn {node_id, prompt_token_ids, completion_token_ids, per_token_logps, loss_mask, request, response, metadata}`, with rewards from the session's `verify()`; `HarborRolloutResult` keeps `reward`, `rewards`, `capture_level` and an `atif` cross-check field.
**Status:** VERIFIED (code and docs at pin; the docstring's "16,000 rollouts" measurement is a vendor claim)
**Evidence class:** inspected-code; vendor-claim
**Evidence:** huggingface/OpenEnv@c696fe24f754:src/openenv/harbor/__init__.py#L1-L17 ("Harbor owns … task datasets, sandbox backends, coding agents, verifiers"; capture is generic); huggingface/OpenEnv@c696fe24f754:src/openenv/harbor/seams.py#L1-L33 (seam fields; statuses; "unsupported … Worse than an error when it scores a countable 0.0, because that reads as a weak model rather than a broken harness"; "Measured 2026-09-01/02 over 16,000 rollouts … 10 validated, 2 unstable, 3 unsupported"; "The API key is always the intercept session id"); huggingface/OpenEnv@c696fe24f754:src/openenv/harbor/seams.py#L374-L403 (claude-code: `ANTHROPIC_BASE_URL`, `ANTHROPIC_API_KEY: {session}`; codex: prefers a Responses WebSocket transport the proxy does not serve); huggingface/OpenEnv@c696fe24f754:src/openenv/harbor/seams.py#L454-L471 (mini-swe-agent: `MSWEA_API_KEY`, `OPENAI_API_BASE`); huggingface/OpenEnv@c696fe24f754:src/openenv/core/harness/training.py#L12-L36 and huggingface/OpenEnv@c696fe24f754:src/openenv/core/harness/training.py#L39-L56 (`TrainingTurn`, `TrainingTrace` "Task rewards come from the session's `verify()` method"); huggingface/OpenEnv@c696fe24f754:src/openenv/harbor/models.py#L101-L107 (a failed rollout is a valid result with `reward=None`).
**Retrieved:** 2026-10-26T05:15:53Z–05:17:35Z
**Counter-evidence:** Token ids exist only when the upstream is an inference engine that returns them (the seams target vLLM-style upstreams); a hosted API such as Anthropic's returns none (F20). The capture server itself (`core/harness/capture/`) was not read.
**Implication for the spec:** An independent RL-environment project converged on S4's broker shape (placeholder key, base URL, egress capture) as the seam for running foreign harnesses, and on "per-agent knowledge as data with a validated status", which is H1's fidelity record. Heniochos's broker is therefore also its RL capture point, and the rollout export (§6) takes its turns from mediated egress records first (REQ-EVAL-318).
**Outline delta:** CONFIRMS S4 §3.7 and H1 §5.1 with an independent implementation; EXTENDS OL-105.

### F7 — verifiers runs Harbor tasks outside Harbor by importing Harbor's Python models, refuses Dockerfile-only environments, clears stale rewards, and grades a shared verifier with unrestricted network

**Claim:** verifiers' Harbor taskset parses each task with Harbor's own `Task` model (Harbor is an optional Python dependency), rejects multi-step tasks, requires a pullable `docker_image` (it does not build Dockerfiles unless told to fall back to its runtime image), removes `/logs/verifier/reward.json` and `reward.txt` before staging tests and raises if that fails, runs `bash /tests/test.sh` with the reward file authoritative even on a nonzero exit, prefers `reward.json`, and for a shared verifier lifts the agent phase's network restriction because "Grading is trusted".
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L1-L16; PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L391-L418 (`stage_tests`: "a leftover reward file — planted by the agent or shipped in the image — must be gone before `test.sh` runs"); PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L420-L438 ("Grading is trusted: unless scoring declares its network, a shared-box verifier must not inherit the agent phase's network restrictions (Harbor test scripts install their tools)"); PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L440-L474 (run, JSON precedence, reward key); PrimeIntellect-ai/verifiers@c5fd0582ed76:verifiers/v1/tasksets/harbor/taskset.py#L743-L755 (Harbor model import; multi-step rejected).
**Retrieved:** 2026-10-26T05:15:38Z–05:15:53Z
**Counter-evidence:** Importing Harbor's models guarantees parse fidelity with Harbor's own semantics, which a re-implementation can drift from; the TypeScript importer must therefore be tested against Harbor's models (REQ-EVAL-300).
**Implication for the spec:** Prior art for a Harbor runner outside Harbor exists and confirms three of the runner's rules (stale-file clearing that fails closed, reward file over exit code, JSON precedence). Heniochos differs on two: it parses `task.toml` itself in TypeScript (no Python at the core) and it builds Dockerfile-only environments, recording the built image digest and platform as the case's environment identity (REQ-EVAL-300, REQ-EVAL-301).
**Outline delta:** EXTENDS E1 F18 with the adapter's rules.

### F8 — inspect_ai tasks are Python code, not data; external agents join an inspect evaluation through a model proxy in the sandbox, and inspect's sandbox interface takes argv

**Claim:** An inspect `Task` is constructed in Python from a dataset (or a dynamic `SampleSource`), setup and solver functions or an `Agent`, scorers, metrics, a sandbox spec, approval and review policies, epochs and message, token, turn, time, working and cost limits; third-party agents that speak the OpenAI or Anthropic APIs are integrated by `agent_bridge` (in-process patching) or `sandbox_agent_bridge`, which runs a proxy on port 13131 inside the sample's sandbox to which the agent is pointed with `ANTHROPIC_BASE_URL` or `OPENAI_BASE_URL` and model name `inspect`; `SandboxEnvironment.exec` takes `cmd: list[str]`.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/_eval/task/task.py#L88-L125 (Task signature); UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/agent/_bridge/bridge.py#L360-L385 (`agent_bridge` docstring); UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/agent/_bridge/sandbox/bridge.py#L52-L91 (`sandbox_agent_bridge`: proxy "runs on port 13131 and routes requests to the current Inspect model provider"); UKGovernmentBEIS/inspect_ai@e3310b753cd2:src/inspect_ai/util/_sandbox/environment.py#L178-L214 (`exec(cmd: list[str], …)`). A directory listing of `src/inspect_ai/agent/_acp/` at the pin shows an ACP client and server package (not read).
**Retrieved:** 2026-10-26T05:14:51Z–05:15:38Z
**Counter-evidence:** inspect's sample-level data (CSV, JSON, Hugging Face loaders, E1 F8) is data, so the dataset half of a task can be imported without Python; the solver and scorer halves cannot. The ACP package suggests a second route (Heniochos as an ACP agent inside inspect), not examined.
**Implication for the spec:** Heniochos imports inspect *logs* natively (EvalLog v2, F2) and runs inspect *tasks* only by launching inspect as a subprocess, with the Heniochos participant reached through inspect's sandbox bridge; inspect then owns scoring and the trials are `mediation: 'reported'` (E1 REQ-EVAL-113). inspect's proxy-in-the-sandbox is the same shape as S4's broker, with inspect as the broker (REQ-EVAL-321).
**Outline delta:** EXTENDS OL-124 (interoperate with the Python evaluation ecosystem) with the two inspect routes.

### F9 — SWE-bench's official interchange is a JSONL predictions file and a per-instance report; its summary counts infrastructure and ambiguous failures inside "unresolved", and its harness needs at least 120 GB and prefers x86_64

**Claim:** The SWE-bench evaluation guide defines predictions as JSONL objects `{instance_id, model_name_or_path, model_patch}`, writes `logs/evaluation/<run_id>/results.json` and per instance `report.json`, `test_output.txt`, `run_instance.log`, `eval.sh` and `patch.diff`, counts "Instances with likely infrastructure failures" and "ambiguous failures" inside the unresolved and error counts, and caches results by `run_id` and `instance_id` regardless of the patch content; the harness reference requires at least 120 GB of storage at every cache level and recommends x86_64, calling arm64 experimental.
**Status:** VERIFIED (docs)
**Evidence class:** official-docs
**Evidence:** `https://www.swebench.com/SWE-bench/guides/evaluation/` (Prediction Format; Understanding Evaluation Results table: "The two failure lines are counted inside unresolved and errors as well"; Result Caching), copy sha256 7f2a8b91f70383b13e0ca969078bb34f0e8735ae4b7cd78410a9acde5c4d4824; `https://www.swebench.com/SWE-bench/reference/harness/` (Resource Requirements: "At least 120GB free space (for any cache level)", "x86_64 architecture recommended (arm64 support is experimental)"; "The cache does not consider the prediction diff content"), copy sha256 826eabf26030b15931f56fed3fabba446b4f04f8a0f5f38d7cbe623228a25185.
**Retrieved:** 2026-10-26T05:12:54Z (guide); 2026-10-26T05:13:13Z (harness reference)
**Counter-evidence:** The pages are undated and describe the harness as documented, not as read in code; the repository was not cloned. Harbor ships SWE-bench-family adapters that turn instances into Harbor tasks (harbor-framework/harbor@96ff9c6db90c:AGENTS.md#L310-L330, docs at pin), which is the other route.
**Implication for the spec:** Heniochos speaks SWE-bench at two edges: it *exports* predictions in the official JSONL form for any trial whose artifact is a patch, and it *imports* `report.json` as scores, mapping infrastructure and ambiguous failures to not-scorable rather than to unresolved (REQ-EVAL-316). Running the official harness is a subprocess (or remote) job with a declared resource floor; this host (24 GiB free, arm64) could not run it, so SWE-style cases in the spike came from Harbor's format instead.
**Outline delta:** EXTENDS OL-067 and OL-044 (published SWE-bench numbers fold infrastructure failures into failures, as E1 F14 found for Harbor's metrics).

### F10 — mini-swe-agent's SWE-bench runner writes the official three-field prediction keyed by instance plus a trajectory with a typed exit status; its Docker environment runs every action as `docker exec` from a host process; on import it creates and reads a global config directory under the user's config path

**Claim:** `mini-extra swebench` writes `preds.json` as a map from `instance_id` to `{model_name_or_path, instance_id, model_patch}` and `<instance>/<instance>.traj.json` with `info.exit_status` and `submission`; `DockerEnvironment` starts `docker run -d --name minisweagent-<hex> -w <cwd> <run_args> <image> sleep <timeout>` and executes each action as `docker exec -w <cwd> [-e …] <id> bash -lc <command>` from the host Python process, ending on a first output line `COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT`; `environment_class` accepts an import path; importing `minisweagent` creates `MSWEA_GLOBAL_CONFIG_DIR` or `user_config_dir("mini-swe-agent")` and loads the `.env` file in it.
**Status:** VERIFIED
**Evidence class:** inspected-code; measured-spike (the directory creation)
**Evidence:** SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/run/benchmarks/swebench.py#L97-L108 (`update_preds_file`); SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/run/benchmarks/swebench.py#L145-L177 (exit status and submission saved; exception class name as exit status); SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/docker.py#L74-L99 (`_start_container`) and SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/docker.py#L101-L138 and SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/docker.py#L140-L151 (`execute`, `_check_finished`); SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/environments/__init__.py#L8-L32 (mapping, import path accepted); SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/__init__.py#L26-L36 (`global_config_dir.mkdir(…)`; `dotenv.load_dotenv(dotenv_path=global_config_file)`). Spike: an exploratory import under the real HOME created an empty `~/Library/Application Support/mini-swe-agent/` (removed; sheet §12).
**Retrieved:** 2026-10-26T05:12:14Z–05:27:33Z; directory creation observed 2026-10-26T05:20:13Z
**Counter-evidence:** `preds.json` is a JSON object, not the JSONL the SWE-bench guide shows; the official harness accepts both per its docs only for JSONL (F9), so a converter step is needed (not run). P11 F16 already recorded that the *local* environment inherits the whole host environment; the Docker environment forwards only listed variables.
**Implication for the spec:** mini-swe-agent is hostable as a subprocess with the harness outside the box and every action inside it (S2 F23's topology), and its Docker environment can target any image Heniochos builds for a case. Its global `.env` loader is an ambient-credential path that the launch envelope must neutralise (`MSWEA_GLOBAL_CONFIG_DIR` and HOME under the run directory), which belongs on S4's `heniochos/ambient-credentials@1` list (REQ-EVAL-317).
**Outline delta:** EXTENDS P11 F15–F16 and F21 with the SWE-bench output and the hosting seams the control arm needs.

### F11 — Derivation: the interop boundary sits at the format for data and at the process for code, which keeps every Python ecosystem the spike and the reads met out of the TypeScript process

**Claim:** Every artifact Heniochos must read from the surveyed ecosystems is a language-neutral file or wire format (TOML task configs, reward files, ATIF and inspect JSON or ZIP logs, SWE-bench JSONL and `report.json`, OpenEnv's JSON step API), while every behaviour it must invoke (inspect solvers and scorers, mini-swe-agent, the SWE-bench harness, RewardKit judges, OpenEnv environments) is a Python program with its own dependency closure, so the boundary that needs no Python in the TypeScript process is "parse the formats, run the programs as processes".
**Status:** VERIFIED (as a derivation over F1–F10, F12, F18)
**Evidence class:** derivation
**Evidence:** Data side: F1, F2, F5, F9, F10 and E1 F10, F13, F19 (all serialised formats with versions). Code side: F7 (verifiers needs Harbor's Python models to parse tasks), F8 (inspect tasks are Python), F9 (the harness is a Python CLI), F10 (mini-swe-agent), E1 F15 (RewardKit judges are Python), E1 F19 (OpenEnv environments are served processes). The spike parsed Harbor tasks with one small TOML parser dependency and ran mini-swe-agent and Harbor's ATIF validator as subprocesses (F12, F18, F20). L1 F14 and F19: a process spawn costs about 0.5 ms and long-lived native components belong in separate processes.
**Retrieved:** derived 2026-10-26T06:07:56Z from the findings cited
**Counter-evidence:** Embedding CPython (for example through an N-API binding) would remove process start-up (4.1 s for mini-swe-agent, F16) but would put an unpinned dependency closure (litellm imports an undeclared package, F18) and Python's whole environment inside the orchestrator, which L1 F19 rejects for native code generally. JSON-RPC over stdio is the ecosystem's own protocol only where one exists (ACP for agents, F8).
**Implication for the spec:** §5's three-level pattern; Q-3's "Python only at interop edges" is confirmed and made precise (REQ-EVAL-314, REQ-EVAL-315).
**Outline delta:** CONFIRMS OL-083 (Q-3) and OL-124 with a concrete boundary; hands L2 the bridge contract.

### F12 — Measured: a TypeScript runner with no Harbor and no kernel imported Harbor cases from TOML and ran them with Harbor's verifier contract; oracle and do-nothing runs validated every verifier, also with all capabilities dropped from the subject container

**Claim:** On three runnable cases the runner's oracle participant (the case's `solution/solve.sh`) scored 1 and a do-nothing participant scored 0 in every trial (oracle N = 3–4, nop N = 3 per case, plus 3 oracle and 1 nop trials per case with `--cap-drop ALL --security-opt no-new-privileges` and snapshot verification), the separate verifier received only the two declared artifacts and passed with `--network none`, an authored compaction-probe case gave per-key floors (`constraint_protected` 1 under nop, `reward` 0), and six trials whose verifier image could not be built by the spike's runner were recorded as not-scorable `verifier_infrastructure` and counted separately.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.2 (verifier-validation table), §5 (case digests), §8 (lockdown row). The importer parsed all five cases with `smol-toml` and reported typed issues: the three Terminal-Bench cases have no `schema_version`, use deprecated `memory`/`storage` fields and carry a benchmark canary.
**Retrieved:** 2026-10-26T05:29:31Z–05:35:43Z (free legs); 2026-10-26T05:47:31Z–05:47:33Z (probe case)
**Counter-evidence:** Three cases, all single-step; multi-step tasks, compose environments and Windows tasks were not tried. Lockdown did not break these verifiers only because the shared verifier ran in a fresh container from a snapshot; a verifier that needs live agent processes (a started service) cannot use the snapshot mode.
**Implication for the spec:** Harbor import, verifier validation before use (E1 REQ-EVAL-123) and a locked-down subject phase are achievable at C1 in TypeScript; per-key floors make validation a per-reward-key property (REQ-EVAL-300, REQ-EVAL-305, REQ-EVAL-310).
**Outline delta:** EXTENDS OL-067 (benchmark import) to live-executed; CONFIRMS E1 F13 and F20's validation design.

### F13 — Measured: benchmark environments are not reproducible by default: one Terminal-Bench case cannot be rebuilt because its upstream repository is gone, the published images are amd64-only, and every Terminal-Bench verifier installs tools from the network while grading

**Claim:** `fix-git`'s Dockerfile clones `github.com/TheMikeMerrill/personal-site`, which returned "Repository not found" (404) on 2026-10-26, so the case is unbuildable from its source; its prebuilt `alexgshaw/fix-git:20251031` lists only `linux/amd64`; the three Terminal-Bench test scripts run `apt-get update`, `apt-get install curl`, `curl … uv/0.9.5/install.sh | sh` and `uvx -p 3.13 -w pytest==8.4.1 …` at verification time, so shared-mode settle time depended on those downloads (median 8.0 s, maximum 37.7 s).
**Status:** VERIFIED
**Evidence class:** measured-spike; official-docs (forge metadata)
**Evidence:** sheet §5 (fix-git row), §6.7; `git ls-remote https://github.com/TheMikeMerrill/personal-site.git` and `gh api repos/TheMikeMerrill/personal-site` both "Not Found" at 2026-10-26T05:28:00Z; `docker manifest inspect -v alexgshaw/fix-git:20251031` at 2026-10-26T05:21:18Z (`"architecture": "amd64"` only); the test scripts as fetched at `harbor-framework/terminal-bench-2@69671fbaac6d` (blob cb4a41a45e4b, shared by all three cases); Harbor's own example verifier does the same (harbor-framework/harbor@96ff9c6db90c:examples/tasks/hello-world/tests/test.sh#L1-L19).
**Retrieved:** 2026-10-26T05:21:18Z (manifest); 2026-10-26T05:28:00Z (repository); 2026-10-26T05:29:31Z–05:46:00Z (settle measurements)
**Counter-evidence:** The prebuilt amd64 image would still run under emulation, and Harbor's registry pins tasks by commit; the drift is in what the Dockerfile fetches and in what the verifier fetches, not in the task directory.
**Implication for the spec:** A case version's identity must include the environment *image digest and platform*, not only the task directory digest; a rebuilt environment is a new environment version, and an unbuildable one is a typed import refusal (`environment_unbuildable`) that never reaches scoring. Verifiers that fetch at grading time are flagged non-hermetic; E4 decides whether a bundle may contain them (REQ-EVAL-301, REQ-EVAL-325).
**Outline delta:** EXTENDS OL-067 (eval integrity) and E4's reproducibility scope with a measured failure.

### F14 — Measured: an internal Docker network with a broker container held the box for all three participants: no external DNS or TCP, the key only in the broker, typed refusals for unknown tokens and unlisted paths

**Claim:** From a subject container on an `--internal` network, external DNS failed, TCP to 1.1.1.1:443 was unreachable and `host.docker.internal` did not resolve; the broker container answered an unknown token with 401 `unknown_route_token` and an unlisted path with 403 `path_not_allowed`; the broker received the provider key on stdin, so its container configuration held no key; all 176 model calls of the spike went through it.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.1, §9, §12.
**Retrieved:** 2026-10-26T05:29:19Z (probe); 2026-10-26T05:33:38Z–05:51:34Z (calls)
**Counter-evidence:** The container is root inside, shares the Docker VM's kernel and keeps the default capabilities in the default condition (`container` class, F4); Claude Code ran with `bypassPermissions`, so no approval reached a host decision point. UDP and the embedded DNS resolver for container names were not probed.
**Implication for the spec:** S4 §3.7's broker contract and S2's "network none or the broker hop" render on a local Docker backend with stock primitives (an internal network plus a two-homed broker); the runner uses that rendering for imported benchmark environments on Docker hosts (REQ-EVAL-310, REQ-EVAL-311).
**Outline delta:** CONFIRMS S4 §3.7 and H1 F4 on a container box (H1 measured a Landlock box).

### F15 — Measured: participant-reported usage equalled the broker's measurement for all three participants in every trial, Claude Code's compaction turns and its mid-tier cell included

**Claim:** The minimal agent's per-call `usage` equalled the broker's input, cache-read and output tokens in 9/9 trials; Claude Code 2.1.301's `result.total_cost_usd` equalled the broker's list-price cost in 25/25 runs (maximum difference 1.4 × 10⁻¹⁷ USD), including nine compaction-probe runs with up to three automatic compactions and three Sonnet 5.5 runs; mini-swe-agent's `instance_cost` from litellm's price map equalled the broker's in 12/12 with equal call counts.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.6.
**Retrieved:** 2026-10-26T05:52:35Z (analysis over calls made 05:33:38Z–05:51:34Z)
**Counter-evidence:** All three meters and the broker price the same tokens at list prices, so equality is reporting fidelity, not billing accuracy (H1 F5's caveat). Turns cut by an interrupt, where H1 saw under-reporting, were not exercised.
**Implication for the spec:** For these participants on the Anthropic route, the reported channel can be trusted when it agrees with the egress channel, which remains the authority (H1 REQ-HST-130); unlike H1's ACP v1 measurement, Claude Code's headless CLI reports compaction spend. E2's cost metrics may use either channel for complete runs, with egress as the recorded source (REQ-EVAL-312).
**Outline delta:** EXTENDS H1 F5 to Claude Code CLI compaction turns and to mini-swe-agent.

### F16 — Measured: on a provider-shaped refusal every participant stopped at once without retrying, but their terminal labels disagree, so the trial's outcome must come from the broker's record

**Claim:** With a per-trial ceiling below the first call's estimate, the broker refused the first call in 9/9 trials; the minimal agent ended `budget_exhausted` after 268–285 ms; Claude Code 2.1.301 made no retry and ended with `subtype: success`, `is_error: true`, `terminal_reason: api_error`, `api_error_status: 403` and the text "Failed to authenticate. API Error: 403 heniochos: budget_exhausted" (1.70–1.74 s); mini-swe-agent ended with `exit_status: PermissionDeniedError` and no retry (4.14–4.16 s, its Python start-up); the spike's label-based mapping recorded the mini-swe-agent trials as `failed/internal · unknown`, which E2's table would treat as not-scorable, although the broker had recorded a budget refusal.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.4; broker refusal records (`heniochos-refusal: budget_exhausted`, 9 records) in `out/broker/egress.jsonl`.
**Retrieved:** 2026-10-26T05:47:43Z–05:48:12Z
**Counter-evidence:** Only the first call was refused; a refusal in the middle of a turn, after effects, was not tried, so S4's retry-loop guard (three refusals in one turn) was not exercised. Claude Code's "Failed to authenticate" text is how it describes any 403.
**Implication for the spec:** The host maps a trial's terminal outcome from mediated facts first: a broker refusal with a budget reason followed by the participant's exit is `budget_exhausted` · subject, whatever the native label (H1 §4.4 already says this for Codex; the measurement shows it is needed for every participant) (REQ-EVAL-309).
**Outline delta:** answers part of OBS-H1-005's question ("either participant's behaviour when the broker's pre-call gate refuses a call") for Claude Code; EXTENDS S4 §3.7 (provider-shaped refusal is final for these participants).

### F17 — Measured: Claude Code's automatic compaction is cheap to force with two documented variables and is visible to the host with trigger and token counts; facts and constraints survived it in both completed runs, and an aggressive threshold ends the run with `rapid_refill_breaker`

**Claim:** With `CLAUDE_CODE_AUTO_COMPACT_WINDOW=100000` and `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=28`, Claude Code 2.1.301 on `claude-haiku-5-5` compacted automatically in 3/3 runs (`compact_boundary` with `trigger: auto`, `pre_tokens` 27,216–58,028, `post_tokens` 1,936–12,333, 8.1–14.6 s per compaction); the two runs with one compaction each retained the deployment fact (port) and the constraint (never touch `/app/protected/`); the run that compacted three times ended `terminal_reason: rapid_refill_breaker` ("Autocompact is thrashing …") before writing its answers; at a 40 % threshold and in the control arm no compaction occurred (0/6), because Claude Code keeps large Bash outputs in files under its config directory and reads them back with `Read`, so the prompt never exceeded 36.6k tokens; the nine probe runs cost USD 0.070 in all.
**Status:** VERIFIED (behaviour, N = 3 per arm); single-sample for the thrashing ending
**Evidence class:** measured-spike; official-docs
**Evidence:** sheet §6.5, §8; `https://code.claude.com/docs/en/env-vars.md` (rows `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE`: "Use lower values like 50 to compact earlier"; `CLAUDE_CODE_AUTO_COMPACT_WINDOW`: "from 100000 to 1000000 tokens"; `DISABLE_AUTO_COMPACT`), copy sha256 a28600103329099ab05102da6b61b05776c5ed7cfb6b3ac4a11c003571185d49; Claude Code's `init` reported `contextWindow: 1000000` for `claude-haiku-5-5` (sheet §6.3 raw stream).
**Retrieved:** 2026-10-26T05:46:27Z (docs); 2026-10-26T05:49:20Z–05:51:34Z (runs)
**Counter-evidence:** A lowered threshold is not the default behaviour; with the default 1M window a natural compaction needs a far longer run. Two informative runs are thin evidence of retention, and the seeds were in the first prompt, which a summary is likely to keep. No re-delivery arm and no Codex leg ran.
**Implication for the spec:** OBS-H1-002 has a cheap path (§11). H1 §4.4 maps `rapid_refill_breaker` to `failed/model_error · infrastructure`; measured, it is the participant's own context-management stop under the cell's configuration, so it belongs to the subject cause (a scored failure), routed as a correction to H3 and X1 because H1 is accepted (REQ-EVAL-324).
**Outline delta:** partially answers OBS-H1-002 (Claude Code only); CORRECTS H1 §4.4's row for `rapid_refill_breaker`.

### F18 — Measured: mini-swe-agent 2.4.6 runs as a hosted subprocess control arm against Heniochos-built environments with four adaptations, and its first run failed on an undeclared dependency of its model library

**Claim:** Driven through its own `DefaultAgent`, shipped `mini.yaml` templates and `DockerEnvironment` (image = the case's built image, `run_args` = the internal network plus labels, cleanup deferred to the host), with `api_base` pointed at the broker and a placeholder token, and with HOME and `MSWEA_GLOBAL_CONFIG_DIR` under the run directory, mini-swe-agent solved 9/9 trials, exited `Submitted`, kept its fail-closed cost accounting on (litellm 1.106.0 prices `claude-haiku-5-5`), and reported usage equal to the broker's; its first run failed because `litellm==1.106.0`'s `completion()` imports a proxy module that needs the undeclared package `mcp`, and mini-swe-agent's retry loop spent about 251 s before reporting `ModuleNotFoundError`.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.3 (mini-swe-agent rows), §6.6, §6.9 (superseded run, traceback through `litellm/responses/mcp/litellm_proxy_mcp_handler.py` to `litellm/proxy/_experimental/mcp_server/catalog.py`), §4 (driver); `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/models/litellm_model.py#L108-L126` (cost fail-closed unless `ignore_errors`).
**Retrieved:** 2026-10-26T05:39:00Z–05:45:55Z
**Counter-evidence:** Harbor installs mini-swe-agent "--with litellm --with orjson --with fastapi" from the latest index at each setup (F3), which would pick up whatever litellm is current; the failure here came from the release floor's resolution, so a different date resolves differently. The arm solved easy cases; nothing here shows it is a weaker or stronger baseline.
**Implication for the spec:** The control arm needs a pinned, floor-respecting dependency set recorded as part of its participant package identity (H1 §6.1 `participantPackage` digest), a smoke run before any experiment, and a host-side timeout on its start-up; §8 gives the adapter (REQ-EVAL-317).
**Outline delta:** CONFIRMS P11 F21's "integrate (control arm) + host (subprocess)" with a live run; EXTENDS it with the adaptations.

### F19 — Measured: a verifier-scored trial's score arrives a median 8 s (shared, network-installing verifier) or 1.7 s (separate verifier) after the trial run's terminal event, with a 38 s maximum

**Claim:** Over 82 scored trials, the time from the subject run's terminal event to the scoring run's `evals.score.recorded` was median 8.0 s, p90 16.4 s, maximum 37.7 s (1 of 45 above 30 s) for shared-live verifiers whose scripts install tools from the network; median 9.4 s, maximum 16.2 s for snapshot verification; median 1.7 s, maximum 2.7 s for separate verifiers with a pre-built tests image and no network.
**Status:** VERIFIED (one host, one network)
**Evidence class:** measured-spike
**Evidence:** sheet §6.7.
**Retrieved:** 2026-10-26T05:29:31Z–05:51:35Z
**Counter-evidence:** Settle time is dominated by what the verifier downloads and by the host's network; a slow pytest suite or an LLM judge would be slower still, an in-process scorer far faster.
**Implication for the spec:** T1's proposed 30 s settle window would cover most of these verifier scores but not all, and nothing guarantees the span is still unexported when a 30 s window closes; E3 therefore ties the export path to a declared expected latency per scorer kind (§4.6; REQ-EVAL-307).
**Outline delta:** answers T1 open question 3 (with E5) with a measurement.

### F20 — Measured: ATIF written by the TypeScript exporter from native and hosted runs, and mini-swe-agent's trajectories converted by Harbor, all validate with Harbor 0.24.0's reference model; token-level projections had to be refused because the hosted API returns no token ids

**Claim:** 49/49 trajectories validated as ATIF-v1.8 with `harbor.models.trajectories.Trajectory` (12 from the minimal agent's steps, 25 from Claude Code's `stream-json`, 12 from mini-swe-agent through Harbor's `convert_mini_swe_agent_to_atif`); every rollout record carried the `harbor-rollout-detail` and `openenv-training-trace@1` projections as `refused: token_ids_unavailable` and `training.eligible: false`, with `benchmark_canary` added for Terminal-Bench cases.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.8; `out/atif-validation.jsonl` sha256 4f78e65cc944c0fe9fa872516a8cb4268482fbea6bbf776415d9989822b96e0e.
**Retrieved:** 2026-10-26T05:52:13Z
**Counter-evidence:** Validation checks structure (sequential step ids, tool-call references, agent-only fields), not semantic fidelity; Claude Code's per-message usage in the stream is "not final" (H1 §4.1), so per-step metrics in its ATIF are participant-reported approximations, labelled as such in `metrics.extra`.
**Implication for the spec:** ATIF is a safe export target from TypeScript, and token-level RL export is available only for endpoints that return token ids (self-hosted engines), so the rollout format must make token fields optional and refuse, never synthesise, the token-level projections (§6; REQ-EVAL-318, REQ-EVAL-320).
**Outline delta:** EXTENDS OL-105 to live-executed for the trajectory half.

### F21 — The two remaining Q-33 eval items routed to E3 expose no benchmark interchange format: Deep Agents JS's eval harness is a vitest runner registry, and MAF's lab packages are GAIA and TAU2 runners plus RL training through Agent Lightning

**Claim:** At their pins, `@deepagents/evals` (`internal/eval-harness`) defines an `EvalRunner {name, run({query, initialFiles}) → AgentTrajectory {steps, files}, extend()}` registry with vitest matchers and LangSmith feedback, and `agent-framework-lab` provides GAIA and TAU2 benchmark modules and a `lightning` module that trains agents with Agent Lightning by decorating an agent function with `@agentlightning.rollout`; neither repository's lab or eval code mentions Harbor, SWE-bench or ATIF.
**Status:** VERIFIED (docs at pin plus a grep)
**Evidence class:** official-docs (docs at pin); local-measurement (grep)
**Evidence:** langchain-ai/deepagentsjs@3f2460333e24:internal/eval-harness/README.md#L1-L29 and langchain-ai/deepagentsjs@3f2460333e24:internal/eval-harness/README.md#L31-L57 (docs at pin); microsoft/agent-framework@08851e69d722:python/packages/lab/README.md#L13-L20 (docs at pin); microsoft/agent-framework@08851e69d722:python/packages/lab/lightning/README.md#L1-L5 and microsoft/agent-framework@08851e69d722:python/packages/lab/lightning/README.md#L31-L37 (docs at pin); `grep -rln -i 'harbor\|swe-bench\|swebench\|atif' --include=*.py python/packages/lab` returned nothing at 2026-10-26T05:57:30Z.
**Retrieved:** 2026-10-26T05:56:24Z–05:57:45Z
**Counter-evidence:** The code of the GAIA and TAU2 runners and the Agent Lightning rollout format were not read; Agent Lightning is a separate repository (not in the manifest).
**Implication for the spec:** Nothing to import from either; Agent Lightning's rollout format is a discovery lead for E3-D's projections (proposed to E5 and L2 with the other RL formats).
**Outline delta:** discharges E3's part of the Q-33 "T1 / E1 / E3 observability and evals" row (FND-P5-012).

## 3. Part E3-A — benchmark and environment import (`evals` importers)

### 3.1 Responsibility and boundary

E3-A turns a foreign benchmark source into Heniochos dataset versions whose cases can be run by E3-B and analysed by E2, without Python in the importing process. It owns the **case-source adapter SPI**, the Harbor task and dataset adapter (C1), the SWE-bench prediction and report adapter (C2), the inspect log adapter's case half (E1 REQ-EVAL-113 owns the trial import; C2), and the OpenEnv task-API adapter (E1 REQ-EVAL-122; C2). It produces cases in E1's terms (content-addressed, stable id, declared scale per reward key) and environment specs in S2's terms (a workspace manifest whose `base` is a digest-pinned image or a recorded build). It does not own dataset versioning or splits (E1, E5), the workspace manifest schema (S2), or bundle integrity (E4).

### 3.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Parse tasks with Harbor's Python models in a sidecar | verifiers (F7) | **Rejected as the default.** Exact Harbor semantics, but Python in the import path and Harbor as a runtime dependency. Kept as the *conformance oracle*: CI parses the same fixtures with Harbor's models and compares (REQ-EVAL-300). |
| Run Harbor itself and import its `TrialResult`s | Harbor CLI; OpenEnv's integration (F6) | **Kept as an import path, not the runner.** Harbor's agents hold the real key and bypass approvals (F3); trials imported this way are `mediation: 'reported'` and carry Harbor's fidelity, not Heniochos's. |
| Native TypeScript importer per `schema_version`, with a schema generated from Harbor's models at a pinned version | spike (F12) | **Chosen.** 1.x schemas are small TOML documents; legacy (no version) tasks map with typed issues. |
| Adopt ATIF or `TrialResult` as Heniochos records | — | **Rejected.** The ledger is the record (Q-9); ATIF is an export projection (§6). |
| Import prebuilt images only (no builds) | verifiers (F7) | **Rejected as the only mode.** Terminal-Bench images are amd64-only (F13); building from the Dockerfile is allowed and recorded as a different environment version. |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// @scope/evals — case-source adapters (data in, cases out; no execution)
interface CaseSourceAdapter<Ref, Opts> {
  readonly kind: 'harbor-task' | 'harbor-dataset' | 'swebench-instances' | 'inspect-log' | 'openenv-task-api' | `_${string}`
  readonly version: SemVer
  detect(ref: Ref): Promise<Detected | null>                    // e.g. a directory with task.toml; schema_version or 'legacy'
  import(ref: Ref, opts: Opts, ctx: ImportCtx): Promise<ImportResult>
}
interface ImportResult {
  cases: CaseRecord[]; refused: { ref: string; code: ImportRefusal; detail: string }[]
  issues: ImportIssue[]                                          // typed: unknown_key, deprecated_field, schema_version_absent, …
  datasetDraft?: { name: string; caseIds: CaseId[]; sourceDigest: Digest }   // sealed by E1/E5's dataset store
}
type ImportRefusal = 'schema_unsupported' | 'multi_step_unsupported' | 'scale_undeclared' | 'environment_unbuildable'
  | 'platform_unavailable' | 'windows_unsupported' | 'compose_unsupported' | 'oracle_missing' | `_${string}`

interface CaseRecord {                                            // E1's case, with E3's source and environment fields
  schema: 'heniochos/case@1'
  caseId: CaseId                                                  // durable source id if any, else sha256 over the task directory
  source: { kind: CaseSourceAdapter['kind']; repo?: string; commit?: string; path?: string; name?: string; schemaVersion: string | 'legacy'; digest: Digest }
  instruction: ArtifactRef                                        // the task text (content-addressed; encrypted per Q-48 when captured)
  environment: CaseEnvironment
  scorers: ScorerBinding[]                                        // for Harbor: one 'harbor-reward-file' verifier
  oracle?: { kind: 'script'; path: string }                       // Harbor solution/solve.sh
  contamination: { canary: boolean; evalOnly: boolean; source?: string }   // benchmark canary or declared eval-only (§6.4)
  issues: ImportIssue[]
}
interface CaseEnvironment {
  manifest: WorkspaceManifest                                     // S2 §5.3; base = { image } (digest-pinned) or a recorded build
  build?: { context: Digest; dockerfile: string; platform: 'linux/arm64' | 'linux/amd64' }
  requires: { network: { agent: NetRequirement; verifier: NetRequirement }; cpus?: number; memoryMb?: number; gpus?: number; os: 'linux' }
  workdir: string
}
type NetRequirement = 'none' | 'broker-only' | { allowlist: string[] } | 'public'   // 'public' needs a recorded operator grant (REQ-EVAL-303)
interface ScorerBinding { scorer: ScorerRef; keys: Record<RewardKey, ScaleDecl> }   // E1 REQ-EVAL-100 scale per reward key
interface HarborImportOpts {
  scales: Record<RewardKey, ScaleDecl> | ((task: HarborTaskConfig) => Record<RewardKey, ScaleDecl>)   // no default
  environment: 'prefer-prebuilt' | 'prefer-build'; platform: 'host' | 'linux/amd64' | 'linux/arm64'
  verifierMode: 'as-declared' | 'separate-when-possible'
}
```

**Standalone-adoption story (Q-20).** A team with a hand-rolled loop imports Harbor tasks without the kernel, `compose` or a ledger:

```ts
import { importHarbor } from '@scope/evals/harbor'
const { cases, issues, refused } = await importHarbor('./terminal-bench-2', {
  scales: { reward: { kind: 'binary', pass: 1 } }, environment: 'prefer-build', platform: 'host', verifierMode: 'separate-when-possible' })
// cases[i].environment.manifest feeds @scope/sandbox (S2); cases[i].scorers feeds the runner below (§4.4)
```

It gets digests, typed issues and refusals, declared scales and canary flags; it gives up nothing but the dataset store (it can keep the cases as JSON).

### 3.4 Data model and ledger events

Import is a pure function; recording is the caller's. When the CLI or `server` imports, it runs as a short native run (`participantClass: 'native'`, A3's hand-rolled header) with three events, owned by `evals` (R1 family 14, A3 REQ-ARCH-121 namespace rule): `evals.import.started { adapter, ref, opts digest }`, `evals.case.imported { caseId, source digest, issues }` (one per case, metadata only) and `evals.import.completed { counts, refused, datasetDraft digest }`. The case records themselves are artifacts; the sealed dataset version is E1/E5's (E1 REQ-EVAL-104).

### 3.5 State transitions (one case)

```mermaid
stateDiagram-v2
  [*] --> Detected: detect() (task.toml found; schema_version or legacy)
  Detected --> Refused: schema_unsupported / multi_step_unsupported / scale_undeclared
  Detected --> Parsed: fields mapped; typed issues recorded
  Parsed --> EnvironmentResolved: prebuilt image digest pinned, or build recorded (context digest, platform)
  Parsed --> Refused: environment_unbuildable / platform_unavailable
  EnvironmentResolved --> Validated: oracle run reaches max per key; do-nothing run sits at its floor (E3-B, REQ-EVAL-305)
  EnvironmentResolved --> Quarantined: validation failed or not-scorable (instrument)
  Validated --> [*]: case usable in a sealed dataset version
  Quarantined --> [*]
  Refused --> [*]
```

### 3.6 Producers and consumers

- **Consumes:** task directories, Harbor `registry.json`/`dataset.toml` entries (pinned commits and digests, E1 F13), SWE-bench instance lists, inspect logs, OpenEnv task APIs; S2's manifest validator; E1's scale vocabulary.
- **Produces:** `CaseRecord`s and dataset drafts for E1/E5's store; `CaseEnvironment` for E3-B and S2; contamination flags for E4 and E3-D.

### 3.7 Failure and recovery

Every failure is a typed refusal or issue, never a silent default: an undeclared scale refuses the case (`scale_undeclared`), a failed build refuses it (`environment_unbuildable`, measured for `fix-git`, F13), an unknown key warns. Import is idempotent: the same source digest yields the same `CaseId`, so a re-import after a crash replaces nothing.

### 3.8 Authority and security obligations

- Task directories are untrusted input: parsing executes nothing; building an environment is an effect under authority (network for the build is a grant, recorded).
- `[verifier.env]` and `[environment.env]` values that look like credentials are refused at import (S2 §5.5 rule 2); credentials a judge needs come from S4 routes at run time, never from the case.
- `public` network in a task is a *requirement*, recorded on the case, that the operator must grant per phase; it is never the runner's default (Q-41 posture applied to cases).

### 3.9 Resource expectations

Parsing a task is milliseconds (TOML of under 2 kB). Building environments dominates: 0.55–3.4 s per cached base for the spike's cases (sheet §5), minutes for heavy images; SWE-bench's own harness needs at least 120 GB (F9).

### 3.10 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-E3-A1 | The Harbor importer parses the task fixtures of every supported `schema_version` and legacy tasks to the same field values as Harbor's own models at the pinned version (CI oracle) | fixture-verified | C1 |
| AC-E3-A2 | An undeclared scale, a multi-step task and an unbuildable environment each produce their typed refusal; no case is created | fixture-verified | C1 |
| AC-E3-A3 | Importing the same directory twice yields the same `CaseId`; changing one byte changes it; rebuilding the environment on another platform yields a different environment version | fixture-verified | C1 |
| AC-E3-A4 | Three Harbor cases import and validate live (oracle at max, do-nothing at floor) on the local Docker backend (done in the spike, F12) | live-executed | C1 |

### 3.11 Tier hypothesis and build round

C1, build round 2 (E1 put Harbor import at C1, REQ-EVAL-116). The case and scale types live in `contracts` at C0 because the one C0 eval path scores a coding case with a test-command verifier (K7 §7.1 `evals` row). SWE-bench, inspect and OpenEnv adapters are C2.

### 3.12 Theses touched

T1 one ledger: **supports** (imported cases and their trials land in the same record as native runs). T3 harness as a factor: **supports** (imported environments become identified plan inputs). T7 library of parts: **supports** (import adopts standalone). T8 integration as moat: **supports, weakly** (the TypeScript side of the ecosystem has no Harbor importer, F7).

## 4. Part E3-B — the trial runner seam and the verifier contract

### 4.1 Responsibility and boundary

E3-B implements E2's `TrialRunner` (E2 §4.2) for benchmark cases: it provisions the case's environment through `sandbox`, drives the subject (native kernel, hosted participant, subprocess participant, or a validation participant) through the case's phases, seals the subject's state, runs the verifier under its own placement and network, appends the score to a scoring run, and tears everything down. It owns the **phase model**, the **reward-file verifier contract** (`heniochos/verifier@1`, kind `reward-file`), **verifier validation** runs, the **scoring run**, and the host-side **terminal mapping** for benchmark trials. It does not own scheduling, cells or statistics (E2), the participant ABI (H1), backends (S1, S2), the broker (S4) or the score record (E1).

### 4.2 Alternatives considered

| Option | Verdict | Why |
|---|---|---|
| Harbor's lifecycle with Harbor's agents (in-container key, `bypassPermissions`) | Rejected as the runner (F3) | No credential mediation, no approval routing, default public network |
| One run per trial holding agent phase, verification and score | Rejected (§4.6) | Re-scoring and live scoring cannot append to a closed run (R2 REQ-RUN-214); verifier spend and sandbox are not the subject's |
| Scores in the system stream | Rejected (§4.6) | R2 reserves it for maintenance facts |
| **Subject run + scoring run, linked by `causes`, both carrying the trial's correlate keys** | **Chosen** | One shape for first scoring, offline re-scoring and production scoring; the subject run's envelope covers only subject spend |
| Verifier always in the shared container (Harbor default for omitted fields) | Rejected as the default | Agent processes and planted files can influence the verifier; separate or snapshot preferred where the task allows (F1, F12) |

### 4.3 Phases

| Phase | Placement | Network | What is recorded |
|---|---|---|---|
| provision | the case's manifest on a backend whose isolation class meets the cell's minimum (S2 §4.3); Docker containers only with lockdown | none | `sandbox.*` events (S2), environment image digest and platform (REQ-EVAL-301) |
| subject | the subject's placement: kernel tools in the case environment; hosted participant *inside* the case environment with a placeholder and the broker route (S4 §3.7); subprocess participant on the host with its actions inside the environment | broker hop only, unless the case's agent-phase requirement was granted | the subject run (K1, H1 events) |
| seal | stop subject processes; then `snapshot` (filesystem commit), or artifact collection for `separate` | none | artifact digests |
| verify | `shared-live` (same container, Harbor fidelity) only when the case needs live processes; else `snapshot` or `separate` | the verifier's requirement (Terminal-Bench needs public; F13) | the scoring run |
| score | — | — | `evals.score.recorded` in the scoring run |
| teardown | kill and verified sweep (S2 REQ-SEC-513) | — | `sandbox.*` |

### 4.4 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// @scope/evals/runner — implements E2's TrialRunner for benchmark cases; also usable without experiments
interface BenchmarkTrialRunner extends TrialRunner {          // E2 §4.2: run(req, signal) → { runId }
  validate(c: CaseRecord, opts?: { reps?: number }): Promise<ValidationReport>   // oracle + do-nothing runs (REQ-EVAL-305)
}
interface BenchmarkRunnerDeps {
  sandbox: SandboxProvider                                     // S2
  egress: EgressBroker                                         // S4: route(provider, ceiling) → { baseUrl, placeholder, lease }
  subjects: SubjectFactory                                     // native | hosted (H1 adapter) | subprocess (§5) | validation
  sink?: EventSink; clock: MonotonicClock                      // R2; absent → results only, no ledger
}
type SubjectSpec =
  | { kind: 'native'; plan: ResolvedPlan }                                         // the kernel via compose (K7)
  | { kind: 'hosted'; definition: HostedParticipantDefinitionSpec }                // H1 §6.1; placement 'in-case-environment'
  | { kind: 'subprocess'; bridge: PyBridgeSpec; actions: 'in-case-environment' }  // §5.3, e.g. mini-swe-agent (§8)
  | { kind: 'validation'; mode: 'oracle' | 'do-nothing' }

// heniochos/verifier@1, kind 'reward-file' — the Harbor contract, owned here
interface RewardFileVerifier {
  kind: 'reward-file'
  tests: { from: 'case' | 'image'; path: '/tests' }
  entry: { argv: ['bash', '/tests/test.sh']; cwd: 'workdir' }
  outputs: { json: '/logs/verifier/reward.json'; txt: '/logs/verifier/reward.txt' }   // JSON wins when present (F7)
  mode: 'separate' | 'snapshot' | 'shared-live'
  artifacts: string[]                                         // declared paths copied in 'separate' mode; '/logs/artifacts' always
  network: NetRequirement; timeoutSec: number; env: Record<string, string>   // non-secret only
}
type VerifierOutcome =
  | { outcome: 'scored'; rewards: Record<RewardKey, number>; file: 'reward.json' | 'reward.txt' }
  | { outcome: 'not-scorable'; cause: 'instrument'; reason: 'verifier_timeout' | 'reward_missing' | 'reward_invalid' | 'reward_non_finite' | 'reward_key_missing' | 'stale_clear_failed' }
  | { outcome: 'not-scorable'; cause: 'infrastructure'; reason: 'verifier_infrastructure' | 'sandbox_unavailable' }
```

**Rules of the reward-file contract.** (1) Before the verifier runs, both reward files are removed; if removal fails the outcome is `stale_clear_failed`, never a read of the old file (F7). (2) The reward file is authoritative; the script's exit code is recorded, not interpreted. (3) `reward.json` must be a flat object of finite numbers; `reward.txt` one finite number (E1 F13). (4) Every key is mapped through the case's declared scale; a key the case declares but the file lacks is `reward_key_missing`. (5) A timeout kills the verifier and is instrument not-scorable, never 0 (E1 F14).

**Standalone-adoption story (Q-20).** The same team as §3.3 runs imported cases with only `@scope/evals`, `@scope/sandbox` and `@scope/egress`, its own loop as the subject, and no kernel or ledger:

```ts
const runner = createBenchmarkRunner({ sandbox: dockerProvider({ lockdown: true }), egress: broker, subjects: {
  native: (env, route) => myLoop({ exec: env.exec, baseUrl: route.baseUrl, apiKey: route.placeholder }) } })
const report = await runner.validate(cases[0])                // oracle at max, do-nothing at floor
const r = await runner.runOnce(cases[0], { subject: 'native', ceilingUsd: 0.40 })
// r: { subject: { outcome, cause, egress }, score: VerifierOutcome, scoringRunRef, atif?: ArtifactRef }
```

This is what the spike did (F12–F20), with a JavaScript runner standing in for the TypeScript packages.

### 4.5 Data model and ledger events

- **Subject run:** an ordinary run (K1, H1 kinds) whose header carries `correlate { experiment, cell, trial, case }` (R2 §3.3) and whose terminal event closes it. E3 adds `evals.environment.bound { image digest, platform, build?, requirements granted }` after the header.
- **Scoring run:** a run with `runClass: 'scoring'` (a deviation proposal for R2's header via X1, as E2's controller run was) whose header has `causes: [subject terminal EventRef]`, the same correlate keys and `scorer { id, version, kind }`; its events are `evals.verifier.started { mode, placement, network }`, `effects.*` for the verifier's commands, model calls if a judge runs (purpose `judge`, K1 REQ-KRN-133), exactly one `evals.score.recorded { target: subject terminal EventRef, outcome, rewards, scale, reason, cause }` (E1's record), and its terminal event.
- **Scorability join (REQ-EVAL-308).** A trial's analysable outcome is the join of the subject run's cause class and the scoring run's outcome (E2 §5.2): a reward recorded for a trial whose subject cause is `infrastructure` or `unknown` stays in the ledger but is not-scorable for analysis; the runner's terminal mapping uses mediated facts first (REQ-EVAL-309, F16).
- **Validation:** `validate()` writes ordinary trials whose cell is `validation:oracle` or `validation:do-nothing`, and one `evals.case.validated { caseId, environment version, perKey: { oracleMax, floor }, verdict }` event in the import run or the system stream's dataset section (E5 decides where dataset facts live).

### 4.6 Where score events live, and the settle window (answers E2 open question 4 and T1 open question 3)

- **Placement.** Scores live in the scoring run, never in the subject run and never in the system stream. The subject run's last event is its terminal event (R2 REQ-RUN-214); scorers run after it (the verifier needs the sealed state); a re-score is a new scoring run with the same target (R4 §5.2: "Re-scoring a finished trial offline … is M0 plus a scorer"); live scoring of production runs (E5) uses the same shape with `correlate.trial` absent. E2 reads scores by trial id through `ScoreReader`; P-eval joins subject and scoring runs on the correlate keys.
- **Settle window.** T1 exports a score as a span event on the evaluated span only if the score commits before that span is exported (T1 F12). Measured verifier latency was median 8 s and up to 38 s for shared verifiers that install tools, under 3 s for separate ones (F19); in-process scorers are milliseconds; LLM judges are seconds to minutes. E3's rule: every scorer declares `expectedLatency: 'inline' | 'seconds' | 'minutes'`; T1 holds the evaluated span for at most its settle window (T1 proposes 30 s) only for `inline` scorers, and for all others exports the span at once and the score as a log event (or a destination's annotation API) when it commits. The scoring run's terminal event, not a timer, says when a trial's scores are complete (REQ-EVAL-306, REQ-EVAL-307).

### 4.7 State transitions (one benchmark trial)

```mermaid
stateDiagram-v2
  [*] --> Provisioning: E2 dispatch (TrialRequest) or runOnce()
  Provisioning --> Refused: placement_unavailable / enforcement_unavailable / requirement not granted
  Provisioning --> SubjectRunning: environment bound; broker route with ceiling
  SubjectRunning --> SubjectEnded: subject terminal event (outcome + cause, mediated facts first)
  SubjectRunning --> SubjectEnded: wall clock → host kill → budget_exhausted{wall_clock}
  SubjectEnded --> Sealing: stop subject processes
  Sealing --> Verifying: scoring run created (causes: subject terminal)
  Verifying --> Scored: reward file valid
  Verifying --> NotScorable: instrument (timeout, missing, invalid) or infrastructure
  Scored --> TornDown
  NotScorable --> TornDown
  Refused --> [*]
  TornDown --> [*]: sweep verified
```

### 4.8 Producers and consumers

- **Consumes:** `CaseRecord` (E3-A); `SandboxProvider` and the manifest (S2); `EgressBroker` routes and leases (S4); `HostedParticipantAdapter` (H1); compose plans (K7); `TrialRequest` (E2).
- **Produces:** subject and scoring runs; score records (E1); P-eval rows (E1/E2/E5); `ValidationReport`s (E4 bundles; E5 dataset versions); ATIF and rollout exports (E3-D).

### 4.9 Failure and recovery

- **Runner crash during the subject phase:** the subject run is resumed or ended by its own driver (K1, R4); the environment is found by its tags (S2 §8.1) and fenced.
- **Crash after the subject's terminal event:** a trial with a closed subject run and no scoring run is re-scored from the sealed snapshot or artifacts if they exist, otherwise not-scorable `infrastructure`; scoring is idempotent per (target, scorer version, attempt).
- **Verifier image not buildable or environment lost:** not-scorable `infrastructure` (measured, sheet §6.2), re-run per E2 §4.5.
- **Participant mislabels its ending:** the broker's and box's records decide (F16).

### 4.10 Authority and security obligations

1. The subject never holds a real credential; a hosted participant whose model traffic cannot pass the broker is refused for any cell with a cost ceiling (H1 §4.5 admission rule; REQ-EVAL-311).
2. The verifier is part of the measurement instrument: it runs under the case's verifier placement, not the subject's grants, and its own credential needs (an LLM judge) come from S4 routes with purpose `judge`.
3. Shared-live verification is a weaker mode recorded on the trial, because subject-planted files and processes can influence it; snapshot or separate is the default where the case allows (F1). Tests are staged only after the subject phase, so the subject never sees them.
4. Cases whose answer material sits in the subject's environment are flagged by validation reviewers for E4's integrity checks; the runner cannot detect this mechanically. Terminal-Bench 2's `fix-git` is an example: its verifier compares the subject's files with reference copies that its own environment ships under `/app/resources/patch_files/`, readable during the subject phase (test file blob 9a7036348fcc, fetched at the TB2 pin).

### 4.11 Resource expectations

Per trial on the local Docker backend: container start under 1 s; separate verification 1–3 s; shared verification with network installs 7–38 s (F19); agent phase 2–61 s on these cases with Haiku 5.5 (sheet §6.3); cost USD 0.0003–0.09 per trial (Sonnet 5.5 at the top). The broker hop is one loopback or container-network round trip per call (S4 F11 measured 0.4–3.6 ms).

### 4.12 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-E3-B1 | A trial's subject run and scoring run both carry the trial's correlate keys; the scoring run's header `causes` the subject terminal; no event is appended to a closed run | fixture-verified | C0 (scores) / C1 |
| AC-E3-B2 | Stale reward files planted by the subject are removed before verification; a failed removal is `stale_clear_failed`; a timeout is instrument not-scorable, never 0 | fixture-verified | C0 |
| AC-E3-B3 | Separate verification receives only declared artifacts (a planted ambient file is absent, as the Harbor example checks) | live-executed (done, F12) | C1 |
| AC-E3-B4 | A broker refusal maps the trial to `budget_exhausted` · subject for every participant, whatever its native label (fixtures from the three labels in F16) | fixture-verified | C1 |
| AC-E3-B5 | Re-scoring a stored trial creates a second scoring run with the same target and leaves the first untouched | fixture-verified | C1 |
| AC-E3-B6 | A minimal native participant, a hosted participant and the control arm each complete a validated Harbor case live behind the broker with matched ceilings, N ≥ 3 | live-executed (done, F12–F18) | C1 |

### 4.13 Tier hypothesis and build round

The reward-file contract and the scoring-run placement are **C0** (S-HR1's one eval scores a coding case with a test-command verifier, and C0 already carries score kinds, R2 REQ-RUN-213). The benchmark runner with hosted and subprocess subjects is **C1**, build round 2, with E2's engine.

### 4.14 Theses touched

T1 one ledger: **supports** (subject, scoring and validation facts share one record; scores stay appendable). T2 enforced safety by default: **supports** (the runner's box and broker held for three participants, F14), with the container-class caveat. T4 hosted participants: **supports** (hosted participants run benchmark cases under the same box and broker; usage fidelity measured equal, F15). T6 verification as runtime: **supports** (the verifier, not the participant's label, decides; F16). T10 small live core: **supports, weakly** (the C0 slice is the verifier contract and scoring run only).

## 5. Part E3-C — the Python interop boundary (answer to brief question 2 and Q-3)

### 5.1 Responsibility and boundary

E3-C fixes where Python meets Heniochos for benchmarks, scorers and control participants. It owns the **benchmark-side use** of the bridge: which ecosystems are read as data and which are run as processes, and the contract each benchmark adapter needs from the bridge. The generic bridge package and its versioning belong to `interop` (L2, K7 §7.1); E3 hands L2 the contract below.

### 5.2 The pattern: three levels

| Level | When | Mechanism | Examples (evidence) |
|---|---|---|---|
| 1. Data | the artifact is a versioned, serialised format | parsed in TypeScript; schema pinned per version; conformance fixtures parsed by the upstream library in CI | Harbor `task.toml`, reward files (F1, F12); ATIF (F5, F20); inspect EvalLog v2 (F2); SWE-bench predictions and `report.json` (F9); promptfoo ResultsFile v3 and Mastra snapshots (E1) |
| 2. Process | the behaviour is a Python program | a subprocess per run under a sandbox placement, with its own pinned virtual environment, an environment allowlist, an isolated HOME and config directory, and a versioned JSON boundary (`heniochos/pybridge@1`) | mini-swe-agent (F18); inspect `eval` with Heniochos as the bridged agent (F8); the SWE-bench harness (F9); RewardKit judges (E1 F15); Harbor's ATIF validator in CI (F20) |
| 3. Service | the ecosystem already serves HTTP or WebSocket | a TypeScript client; the server runs in a sandbox placement | OpenEnv environments (E1 F19); inspect's sandbox bridge proxy (F8); the broker itself for model traffic (F6, F14) |

No in-process Python (no embedding, no N-API binding), and no bespoke JSON-RPC protocol where the ecosystem defines none; where one exists (ACP for agents), the H1 adapters use it.

### 5.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contract handed to L2 (@scope/interop): one Python program, one run, one JSON boundary
interface PyBridgeSpec {
  schema: 'heniochos/pybridge@1'
  program: { entry: string; args: string[] }                  // e.g. a driver script shipped with the adapter
  environment: { lock: Digest; python: string; exclude_newer: string; packages: { name: string; version: string; sha256?: string }[] }
  placement: PlacementRef                                     // sandbox profile: the venv read-only, the run dir writable, network = broker hop
  envAllow: string[]                                          // names only; HOME and tool config dirs are set to the run directory
  timeouts: { startMs: number; runMs: number }                // start-up is measured separately (4.1 s for mini-swe-agent, F16)
}
interface PyBridgeIO {                                        // stdin: one request object; stdout: JSONL events then one result line
  request: Json                                               // adapter-specific; never a secret (route tokens are placeholders)
  events: AsyncIterable<{ kind: string; at: string; body: Json }>
  result: Promise<{ exitStatus: string; body: Json } | { crashed: { code: number | null; signal?: string; stderrTail: string } }>
}
```

### 5.4 What it implies for Q-3

Q-3 ("TS-first; native helpers allowed by ADR; Python only at interop edges") **holds**, with L1's revision (F23 there) and one sharpening from E3: *a Python interop edge is a process (level 2) or a service (level 3) in a sandbox placement with its own pinned environment and no credential, or a format read in TypeScript (level 1); never Python inside a Heniochos process.* Thesis T9 (TS-first viability) is unchanged in direction: every benchmark format the spike needed was read in TypeScript with one small dependency, and every Python program ran as a child (F11, F12, F18, F20). The cost is start-up per run (seconds for Python stacks such as litellm) and a second dependency policy (PyPI with a release floor), which L3 owns.

### 5.5 Data model, failure and security

- Each bridged run is a run (hosted or native class as the adapter declares) with `hosting.participant.launched/.exited` (H1 kinds) and the bridge's events as `hosting.event.reported` with `mediation: 'reported'`.
- Failures: start-up timeout → `failed/_participant_crashed` · infrastructure; an import error in the dependency closure (F18) → the same, with the error class; the adapter's smoke run catches both before an experiment starts.
- Security: the venv is read-only inside the placement; ambient config directories are redirected (F10); the bridge passes no provider key (the broker route only).

### 5.6 Acceptance, tier, theses

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-E3-C1 | A bridged program receives only allowlisted variable names; its HOME and tool config directories resolve under the run directory (a probe writes nothing under the real HOME) | fixture-verified | C1 |
| AC-E3-C2 | A venv resolved with the release floor and a lock digest reproduces the same package set; an import failure is a typed crash within `startMs` | fixture-verified | C1 |

C1 (with L2's package). Theses: T9 **supports (weak)**, T7 **supports**.

## 6. Part E3-D — the RL-rollout export format

### 6.1 Responsibility and boundary

E3-D defines how Heniochos exports trials as rollouts for optimisation and training pipelines in a format benchmark harnesses already consume (OL-105), while training itself stays out of scope (OL-104). It owns the `heniochos/rollout@1` record, its projections and the training-eligibility gate. Export profiles, consent and the content-encryption opt-in are S4/L6's and R2's (Q-48); bundles are E4's.

### 6.2 Alternatives considered

| Option | Verdict |
|---|---|
| ATIF only | **Projection, not the record:** no reward, no cause class, no cell identity (F5) |
| Harbor `TrialResult` + `RolloutDetail` | **Projection:** rewards without declared scales; token ids only from inference engines (F5, F20) |
| OpenEnv `TrainingTrace` v1 | **Projection:** token-level only (F6); impossible for hosted APIs |
| verifiers `traces.jsonl` (`Trace` v1, E1 F16) | **Candidate projection at C2** (fields read in E1, not exercised) |
| **Own record whose fields are a superset, with typed refusals for projections it cannot honour** | **Chosen** |

### 6.3 The record (one JSONL line per trial attempt)

```ts
interface RolloutRecordV1 {
  schema: 'heniochos/rollout@1'
  case: { id: CaseId; datasetVersion?: Digest; split?: string; source: CaseRecord['source']; contamination: CaseRecord['contamination'] }
  trial: { id: TrialId; attempt: number; correlate: { experiment?: string; cell?: CellKey; trial: TrialId; case: CaseId } }
  participant: { class: 'native' | 'hosted'; adapter?: AdapterId; package?: { name: string; version: string; digest: string }; models: string[]; planDigest?: Digest; fidelityDigest?: Digest }
  subject: { runId: RunId; headHash: Digest; outcome: TerminalOutcome; cause: Cause }          // K1 types; mediated facts first
  reward: { outcome: 'scored'; values: Record<RewardKey, number>; primary?: RewardKey; scales: Record<RewardKey, ScaleDecl>; scoringRun: { runId: RunId; event: EventRef } }
        | { outcome: 'not-scorable'; reason: string; cause: 'instrument' | 'infrastructure' | 'policy' | 'unknown' }
  usage: { egress?: UsageSummary; reported?: UsageSummary; byPurpose?: Record<'subject' | 'judge', number> }   // H1 UsageRecord provenance
  turns: Turn[]
  trajectory?: { format: 'atif@1.8'; ref: ArtifactRef }
  projections: Record<'atif@1.8' | 'harbor-rollout-detail' | 'openenv-training-trace@1' | `_${string}`, { status: 'written'; ref: ArtifactRef } | { status: 'refused'; reason: ProjectionRefusal }>
  training: { eligible: boolean; reasons: TrainingRefusal[] }
}
interface Turn {
  index: number; model: string; endpoint?: EndpointId
  request: ArtifactRef; response: ArtifactRef                  // content by reference, encrypted per Q-48; inline only under an export profile
  tokens?: { promptIds: number[]; completionIds: number[]; logprobs?: number[] } | 'unavailable'   // only as returned by the endpoint
  lossMask?: 'assistant-tokens' | number[] | 'n/a'
  copiedContext?: boolean                                      // ATIF is_copied_context (F5): after a compaction boundary
}
type ProjectionRefusal = 'token_ids_unavailable' | 'content_not_exportable' | 'erased' | 'format_cannot_represent'
type TrainingRefusal = 'benchmark_canary' | 'eval_only_split' | 'holdout' | 'not_scorable' | 'no_export_grant' | 'token_ids_unavailable' | 'erased'
```

**Rules.** (1) Turns come from mediated egress records first (the broker saw every call, F6, F14), then from the participant's report, each marked with its provenance. (2) Token ids are copied only from an endpoint that returned them; Heniochos never re-tokenises text into ids, because a re-tokenisation is not what the model sampled (the drift ATIF's own fields exist to avoid, F5). (3) A projection that needs fields the record lacks is `refused` with a reason, never filled with defaults (F20). (4) A trial whose case carries a benchmark canary, an eval-only split or a holdout split is never `training.eligible` (Terminal-Bench's canary asks exactly this; the spike kept those tasks out of the repository). (5) Exporting content is a principal's recorded action under an export profile; plaintext needs the explicit opt-in Q-48 requires; erased content exports as `erased` references (R2 REQ-RUN-222).

### 6.4 Projections

| Target | Mapping | Status |
|---|---|---|
| ATIF v1.8 (Harbor RFC 0001) | turns → agent steps with tool calls and observations; `metrics` from usage (prompt = input + cache write + cache read); compaction → system step with `context_management {compaction, replace}`; `is_copied_context` after a boundary | **written and validated** against Harbor's model (F20) |
| Harbor `TrialResult` + `RolloutDetail` | rewards → `verifier_result.rewards`; usage → `AgentContext`; token ids → `rollout_details` | rewards and usage writable; `RolloutDetail` refused without token ids |
| OpenEnv `TrainingTrace` v1 | one `TrainingTurn` per call with ids, log-probabilities and loss mask | refused without token ids (F6, F20) |
| verifiers `traces.jsonl` | `Trace` v1 fields (E1 F16) | C2 candidate |
| SWE-bench predictions JSONL | `{instance_id, model_name_or_path, model_patch}` from the trial's patch artifact | written for SWE-style cases (REQ-EVAL-316) |

### 6.5 Producers, consumers, failure, authority, resources

- **Producers:** subject and scoring runs (R2), P-eval (E1/E2), artifacts. **Consumers:** external training or optimisation pipelines; I2 optimisers (read-only); E4 bundles (optional run exports).
- **Failure:** a missing artifact is an `erased` or `content_not_exportable` refusal per turn, never a dropped turn; the export is a projection and can be rebuilt.
- **Authority:** export is a principal's decision under authority (A3 glossary; R2 open question 9's owners); a canary or holdout case is a hard refusal no grant overrides.
- **Resources:** a record is under 10 kB of metadata plus references; content size is the run's.

### 6.6 Acceptance, tier, theses

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-E3-D1 | ATIF written for native and hosted trials validates against Harbor's reference model at the pinned schema (CI) | fixture-verified (live data from the spike) | C1 |
| AC-E3-D2 | A record for a hosted-API trial has `tokens: 'unavailable'` and refused token-level projections; a record from a token-returning endpoint writes them | fixture-verified | C2 |
| AC-E3-D3 | A canary case's trials are never training-eligible; the refusal reason is recorded | fixture-verified | C2 |

Tier: ATIF export **C1**; the full rollout record and token-level projections **C2**. Theses: T1 **supports** (exports are projections of one record); T3 **supports** (rollouts carry cell identity); OL-104 respected (export only).

## 7. Spike readout (answer to brief question 3)

The spike (`docs/design/E3_artifacts/spike-harbor-trials.md`) ran 88 trials plus 2 superseded ones on four Harbor-format cases (three from Terminal-Bench 2 and Harbor's examples, one authored) with five subjects, at USD 0.409 total (sheet §9). What it revealed, beyond the findings already cited:

| Question | Answer | Evidence |
|---|---|---|
| Can Heniochos run Harbor cases without Harbor? | Yes: TOML parse, environment build, verifier contract in three modes, validation runs | F12 |
| Are benchmark environments stable inputs? | No: one of four cases unbuildable, amd64-only images, network-installing verifiers | F13 |
| Does the box hold for three participant kinds? | Yes on Docker with an internal network and a broker container | F14 |
| Do hosted and subprocess participants report usage truthfully? | Yes on this route, including compaction turns | F15 |
| How do participants react to a budget refusal? | They stop at once, with three different labels | F16 |
| Can OBS-H1-002 be measured cheaply? | Yes for Claude Code with two documented variables (about USD 0.02 per run) | F17 |
| Does a stronger model behave differently? | On regex-log Sonnet 5.5 used 2–3 calls against Haiku's 4–6, at about 14 times the cost; rewards were equal (ceiling) | sheet §6.3, §8 |
| Does the minimal TS agent need harness work? | Yes: with adaptive thinking, `max_tokens` 2,048 produced an empty answer that the loop took as done; the harness must treat `stop_reason: max_tokens` without a tool call as a retryable defect, not completion | sheet §6.9 |
| Does a participant's declared output budget matter? | Yes: Claude Code declares `max_tokens` 128,000 per call by default, so a pre-call gate that reserves on the declared value reserves USD 0.064 per call on Haiku and USD 1.28 on Sonnet; `CLAUDE_CODE_MAX_OUTPUT_TOKENS` changes the declaration (knob effective) | sheet §8 |
| Where do scores go, and how fast? | A scoring run per attempt; 1.7–8 s median settle | F19, §4.6 |
| Is the export interoperable? | ATIF yes (49/49); token-level no (hosted API) | F20 |

## 8. The mini-swe-agent control arm (answer to brief question 4)

**Verdict: adapt.** mini-swe-agent 2.4.6 is viable as the null-hypothesis control arm (P11 F15 and F21; K1 §9.2), but not as shipped by Harbor (F3) and not with its local environment (P11 F16). It enters Heniochos as a **hosted subprocess participant** with these adaptations, all measured in the spike (F18):

1. **Environment.** Its own `DockerEnvironment` with `image` = the case's environment image built by E3-A and `run_args` = the case placement's network (broker hop only) and labels; the host defers cleanup until verification (mini-swe-agent's `cleanup` would otherwise remove the container). Never `local`.
2. **Route.** litellm's `api_base` = the broker route, `api_key` = the placeholder; its fail-closed cost accounting stays on (never `MSWEA_COST_TRACKING=ignore_errors`), and the broker's ceiling is the authority.
3. **Ambient configuration.** HOME and `MSWEA_GLOBAL_CONFIG_DIR` under the run directory, `MSWEA_SILENT_STARTUP`, `LITELLM_LOCAL_MODEL_COST_MAP` (no network fetch of prices), an environment allowlist (F10).
4. **Identity.** A pinned dependency set under the release floor with a lock digest in the participant package identity (H1 §6.1), plus a smoke run per adapter version (F18's `mcp` failure).

**How it enters the comparison.** As a `participant` factor level (E2 §3.3) with `participantClass: 'hosted'`, compared with native cells only at participant level and with H3's annotations (H1 §6.3 rule 4; E2 §3.5 rule 6). Its metrics are verified success and the distribution of terminal causes; its usage is `reported` (equal to egress here, F15) but its budget envelope is only its own `step_limit`/`cost_limit` plus the broker ceiling, so it is never a budget-efficiency arm (K1 §9.2). Its exit statuses map as: `Submitted` → `completed/answered`; `LimitsExceeded` → `budget_exhausted{steps or cost}`; `TimeExceeded` → `budget_exhausted{wall_clock}`; `RepeatedFormatError` → `failed/malformed_output_limit` · subject; an exception class name → `failed/internal` · unknown *unless* the broker recorded a refusal for the session, in which case `budget_exhausted` · subject (F16). On SWE-bench-style cases its official prediction format (F10) is converted to JSONL for the SWE-bench harness (F9) when published numbers are needed.

**Why not adopt as is or reject.** Adopting Harbor's wrapper loses credential mediation and fail-closed cost accounting (F3). Rejecting it would leave Heniochos without the cheapest public null hypothesis for "does the harness matter" (thesis T3), which the landscape and P11 rely on.

## 9. Answers to questions addressed to E3

| Question (anchor) | Answer | Where |
|---|---|---|
| **E1 open question 2** (`docs/research/E1_eval_primitives.md` L621) and **A3 open question 10** (`docs/design/A3_ontology_seed.md` L738): keep *case* or align with Harbor's *task*? | **Keep *case*.** Harbor's *task* maps to *case* at import (`CaseRecord.source.kind = 'harbor-task'`); the spike's importer, runner and exports used *case* throughout without friction, while *task* stays A3's goal specification (the instruction the subject receives). X1 records it in the glossary. | §3.3, F12 |
| **E1 open question 4** (L623): read inspect `.eval` logs and Harbor tasks natively in TypeScript or through Python? | **Natively** for both formats (level 1); Python only to *run* inspect tasks or other Python programs (level 2). | §5.2, F2, F11 |
| **E2 open question 4** (`docs/design/E2_experiment_engine.md` L1078): where do score events go? | **A scoring run** caused by the subject run's terminal event, one per scoring attempt. | §4.6 |
| **T1 open question 3** (`docs/design/T1_otel_mapping.md` L898), with E5: where scores live and the settle window | Scores in scoring runs; the target `EventRef` is the subject terminal (T1 needs only that); the span-event path is used only for scorers that declare `inline` latency, within T1's window; verifier and judge scores use the log path. E5 applies the same shape to live scoring. | §4.6, F19 |
| **K7 open question 9** (`docs/design/K7_composition_definitions.md` L1278): does E3 confirm or hand back the provisional `evals` contract? | **Confirmed**, with this scope: `Scorer` and the score record's runtime (E1's semantics), the case-source adapters, the verifier contract, the benchmark runner and the scoring run. Dataset versions, splits and production-to-dataset stay E5's (co-owner), integrity E4's. The generic Python bridge is `interop`'s (L2). The standalone-required class stands (§3.3, §4.4 adoption stories). | §3.1, §4.1, §5.1 |
| **K2 §8.5 and §8.6** (OBS-H1-002 design) | The probe ran for Claude Code with a cheap threshold path; re-delivery and Codex remain | F17, §11 |
| **K1 §9.2** (external control arm) | Adopted as §8's adaptation | §8 |

## 10. Routed findings: dispositions

| Finding | Disposition | Where in this note | Proposed superseding row |
|---|---|---|---|
| FND-P5-012 (Q-33 rows; E3's part: the "T1 / E1 / E3" row's Deep Agents `internal/eval-harness/src` and MAF `python/packages/lab`) | **resolved here for E3's part**; row stays `defer` (S7, H2 and K5 parts are with units not yet accepted) | F21 | yes (E3 part landed at E3 F21) |
| FND-P11-015 (mini-swe-agent unchanged; control arm) | **resolved here** (P11 is accepted; the control arm is designed and measured) | §8, F18 | yes, `accept` |
| FND-P11-021 (OL-060 verdicts; E3's part: mini-swe-agent integrate and host) | **resolved here for E3's part**; H1's accepted note designed the generic ACP client with per-agent profiles (H1 §4.3) but no cline or goose profile, and carried its cline question (OBS-P11-002) to H2, so that part routes to H2; the coverage update stays with the coordinator | §8 | yes (E3 part landed at E3 §8; `defer`) |
| FND-E1-001 (de facto interchange formats) | **resolved here** (importers designed for Harbor and inspect; OpenEnv adapter designed at C2; all three formats confirmed released, F2) | §3, §5.2, F2 | yes, `accept` |
| FND-E1-004 (case versus task) | **resolved here for E3's part**; X1's glossary entry remains | §9 | yes (`defer` to X1 with E3 part landed) |
| FND-K1-014 (matched budgets need runtime-enforced matching) | **E3 part landed**: the runner enforces the per-trial ceiling at the broker for every participant, records declared `max_tokens` per call, and refuses cells whose participant traffic bypasses the broker (REQ-EVAL-311, REQ-EVAL-312); E2's part (accepted) covers the comparison refusal; the live experiment is OBS-K1-001 | §4.10, §7 | yes (`defer`, E3 part landed) |
| FND-H1-009 (manual compaction visibility) | **E3 part landed**: automatic compaction measured visible for Claude Code (F17); Codex and re-delivery open in OBS-H1-002 (re-owned to H3 with L7) | F17, §11 | yes (`defer`, E3 part landed) |
| FND-T1-012 (score export paths; E3's part: settle window and placement) | **E3 part landed** (§4.6); E5's part (live scoring) remains | §4.6, F19 | yes (`defer`, E3 part landed) |

## 11. Observation obligations

| Obligation | Readout | Status |
|---|---|---|
| OBS-P5-005 (Harbor PR #3208 merged?) | **No.** `gh api repos/harbor-framework/harbor/pulls/3208` at 2026-10-26T05:08:39Z and again at 06:21:16Z: `state: open`, `merged: false`, last updated 2026-09-29T23:08:47Z, head 5241106759df05404557b70eb308e1b3550a9c24. Pydantic AI Harness Coder is not a released Harbor participant; Heniochos could host it through the subprocess bridge (§5) if a later experiment wants it. | **satisfied** (the question is answered with the required evidence) |
| OBS-E1-002 (formats unchanged at latest tags?) | Yes for all four; Harbor's `FailureCause` and stale clearing released only in v0.25.0 (F2) | **satisfied** |
| OBS-H1-001 (H1 fidelity at mid-tier and frontier; N ≥ 3 per tier on the H1 toy task and one Harbor task, same box and broker) | Partial: one mid-tier cell (Claude Code on Sonnet 5.5, regex-log, N = 3) completed with usage equal to egress; but in a container box, not H1's Landlock box, with no approval routing, no toy task and no Codex leg; frontier not approved | **open** (re-owned to H3 with L7) |
| OBS-H1-002 (automatic compaction: facts kept and visible?) | Partial for Claude Code (F17): visible (3/3, `trigger: auto` with token counts), facts and constraint kept in 2/2 completed runs, compaction usage reported equal to egress; missing: Codex, the re-delivery arm, N ≥ 3 informative runs | **open** (re-owned to H3 with L7; cheap path recorded) |
| OBS-K1-001 (matched-budget strategy comparison) | E3's runner contribution is designed (§4, REQ-EVAL-310–312) and the cases need replacing: these three are at ceiling for Haiku 5.5 | **open** (E2 with E3's successor owner X4 for the C1 rounds) |
| OBS-K2-001 (probe kit after forced compaction) | E3's contribution: the authored probe case format (sheet §5, `compaction-probe`) and the documented threshold variables are a ready probe harness for hosted participants; native chains need K2's knob | **open** (as before; runner contribution recorded) |

New obligations:
- **OBS-E3-001:** Do harder Harbor cases separate the arms? Re-run the three-arm matched comparison on at least 20 Terminal-Bench 2 cases with pinned amd64 images under emulation or on an amd64 host, N ≥ 3, as the pilot E2 §7.6 requires before OBS-K1-001. Owner X4 (build round 2).
- **OBS-E3-002:** Does a mid-turn broker refusal (after effects) trigger participants' retry loops, and does S4's three-refusal guard bound them? N ≥ 3 per first-class participant plus the control arm. Owner L7 (conformance kit).

## 12. Theses touched and outline obligations

| Thesis | Mark | Why |
|---|---|---|
| T1 one logical ledger | **supports** | Subject, scoring, validation and export are all projections of runs (§4.5, §6) |
| T2 enforced safety by default | **supports, with a caveat** | The box and broker held (F14); Harbor's own defaults would not (F3, F4) |
| T3 harness as an experimental factor | **supports the mechanism; untested for value** | Arms ran matched; the cases could not separate them (ceiling) |
| T4 hosted participants | **supports** | Claude Code and mini-swe-agent ran governed benchmark trials with exact usage reports (F15–F18) |
| T6 verification as runtime | **supports** | Verifier and broker decide outcomes, not labels (F16) |
| T7 library of parts | **supports** | Import, runner and export adopt standalone (§3.3, §4.4) |
| T8 integration as moat | **supports, weakly** | No TypeScript Harbor runner exists among the projects read; OpenEnv converged on the same broker seam (F6) |
| T9 TS-first viability | **supports (weak)** | All formats parsed in TS; Python stayed out of process (F11) |
| T5, T10 | **neutral** | — |

| Outline obligation | Disposition |
|---|---|
| OL-007 (evaluation and experimentation) | E3 share: import, runner, verifier, export (§3–§6) |
| OL-025 (Q-1–Q-15 tested) | Q-3 tested and confirmed with a sharpening (§5.4); Q-10 exercised (Claude Code hosted) |
| OL-044 (gap 5: cross-harness comparability) | Matched-ceiling runs of three harness kinds behind one broker; usage fidelity measured; the control arm's comparison rules (§8) |
| OL-060 (verdict per named harness) | mini-swe-agent: integrate (control arm) + host (subprocess), adapt (§8) |
| OL-067 (benchmark import, eval integrity) | §3, §4, F12, F13 |
| OL-083 (Q-3 confirmed or revised) | confirmed with sharpening (§5.4) |
| OL-104 (non-goal: training) | respected: export only, eligibility gate (§6.3 rule 4) |
| OL-105 (RL-rollout export in a harness-compatible format) | `heniochos/rollout@1` with ATIF validated live (§6, F20) |
| OL-124 (Python evaluation ecosystem interop) | the three-level pattern (§5.2) |

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | How Harbor/Terminal-Bench, SWE-bench, inspect and verifiers/OpenEnv define tasks, trials and verifiers; how Heniochos imports and runs them | F1–F10, §3, §4 | answered (SWE-bench from official docs only; the harness was not run: 120 GB, x86_64) |
| Q2 | Python interop pattern and Q-3 | F11, §5 | answered |
| Q3 | Spike: 1–3 Harbor tasks with a hosted participant and a minimal TS agent | §7, F12–F20, sheet | answered (three cases, ceiling for capability) |
| Q4 | mini-swe-agent as the null-hypothesis control arm; how it enters the comparison | §8, F18 | answered: **adapt** |
| D1 | Design note with an interop contract and RL-rollout export format | §5.3, §6.3 | delivered |
| D2 | Spike measurement sheet | `docs/design/E3_artifacts/spike-harbor-trials.md` | delivered |
| A1 | Paid legs only with Q-24 provided and capped per the A2 allocation | sheet §3 (pre-flights, `budget-status.mjs --plan` exits 0), §9 (USD 0.409 of 40) | met |
| A2 | Explicit control-arm verdict | §8 | met (adapt, with reasons) |
| R | Routed findings (8) | §10 | dispositioned |
| O | Owned obligations (6) | §11 | 2 satisfied, 4 open with readouts |
| X | Questions addressed to E3 (E1 OQ2 and OQ4, A3 OQ10, E2 OQ4, T1 OQ3, K7 OQ9) | §9 | answered |

## What I did not examine

- **The official SWE-bench harness and repository.** Read at docs depth; not run (needs ≥ 120 GB and prefers x86_64; this host had 24 GiB free and is arm64). Disposition: deferred to X4 (an amd64 runner for a C2 SWE-bench round; OBS-E3-001 covers the case set); the import and export mapping (REQ-EVAL-316) stays fixture-level.
- **Codex as a hosted participant in benchmark trials.** The broker carried only the Anthropic route. Disposition: observation obligation (OBS-H1-001 and OBS-H1-002, re-owned to H3 with L7).
- **Approval routing for hosted participants in benchmark trials.** Claude Code ran with `bypassPermissions` inside the box, as Harbor runs it. Disposition: deferred to H3 (governance of hosted participants in experiments) and L7's conformance kit (H1's GR-5 measurements stand).
- **Harbor's remote environment providers (Daytona, E2B, Modal) against S2's interface.** Read at the interface and capability-flag level only (F1). Disposition: deferred to X3 (architecture convergence of backends) with S2's provider SPI as the target; out of scope for the spike (no second remote account, Q-51 pending).
- **Multi-step Harbor tasks, compose environments, Windows tasks, `[[verifier.collect]]` hooks and RewardKit judges inside a runner.** Not run. Disposition: deferred to X2 (scenario S-l, "a Harbor task across harness variants") and L7 (fixtures).
- **inspect tasks executed through `sandbox_agent_bridge` and inspect's ACP package.** Read at signature and listing level (F8). Disposition: deferred to L2 (bridge) and H2 (Heniochos as an ACP agent).
- **OpenEnv's capture server and verifiers' `Trace` output in practice.** Not read beyond the models (F6; E1 F16). Disposition: deferred to E5 (rollout consumers) and L2.
- **Discovery leads** (not opened): Agent Lightning (`microsoft/agent-lightning`, rollout format; F21), `harbor-framework/terminal-bench-2` beyond the four cases, and Harbor's SWE-bench adapters. Disposition: E5 and L2 (rollout formats), X5 (landscape delta).
- **Billing accuracy.** All costs are tokens × list price; no invoice read. Disposition: deferred to T3.
- **BuildKit build cache** left by one verifier-image build in the default builder (removing it needs a prune, which the dispatch forbids). Disposition: out of scope (not a container, image, network or volume; reported to the coordinator).

## Open questions

No operator decision is required; no §Q row is proposed. Open items for units not yet accepted:

1. **X1: the scoring run and `runClass`.** Accept a run class `scoring` (beside E2's controller run question) whose header `causes` the subject terminal and carries the trial's correlate keys, and refine A3 REQ-ARCH-108 to "a trial owns exactly one subject run and zero or more scoring runs". Also record *case* over *task* in the glossary (§9). Resolver: **X1**.
2. **H3: fidelity annotations for benchmark hosting.** Annotate cells whose hosted participant ran with bypassed approvals inside the box (Harbor's default posture), and correct H1 §4.4's `rapid_refill_breaker` row to the subject cause (F17). Resolver: **H3** (with X1 for the vocabulary).
3. **L2: the bridge package.** Adopt `heniochos/pybridge@1` (§5.3) as `interop`'s contract, including venv pinning under the release floor and ambient-config redirection. Resolver: **L2** (with L3 for the PyPI dependency policy).
4. **E4: environment identity and non-hermetic verifiers in bundles.** Decide whether a bundle may reference a verifier that installs from the network at grading time, and require image digest and platform per case version (F13). Resolver: **E4**.
5. **E5: live scoring and rollout consumers.** Apply the scoring-run shape to production scoring, and choose which RL projections (OpenEnv, verifiers traces, Agent Lightning) ship at C2. Resolver: **E5**.
6. **T3: the gate's reservation for large declared outputs.** S4 §3.7 reserves on the declared `max_tokens`; Claude Code declares 128,000 by default (sheet §8). Should the lease reserve min(declared, a calibrated per-model output estimate), with the runner also setting participants' output-cap knobs? Resolver: **T3** (S4 is accepted).
7. **X4: cases for C1 live rounds.** The three runnable cases are at ceiling for the cheapest tier; select harder, pinned, hermetic cases (OBS-E3-001) and an amd64 runner for Terminal-Bench images. Resolver: **X4**.

## Spec requirements emitted

Proposed, within REQ-EVAL-300 … REQ-EVAL-399; ids 300–325 are used, 326–399 unused.

**Import (E3-A)**
- REQ-EVAL-300 — The Harbor importer parses `task.toml` natively in TypeScript per `schema_version` (and legacy tasks without one), reports unknown keys and deprecated fields as typed issues, and is checked in CI against Harbor's own models at a pinned version · fixture-verified · C1 · F1, F7, F12
- REQ-EVAL-301 — A case version's identity combines the task-directory content digest with the environment's image digest and platform (or the recorded build context and platform); a rebuilt or re-platformed environment is a new environment version, and an unbuildable one is the typed refusal `environment_unbuildable` · fixture-verified · C1 · F13
- REQ-EVAL-302 — Import refuses a case unless every reward key it can produce has a declared scale (no default scale) · fixture-verified · C1 · F12; E1 F13
- REQ-EVAL-303 — A case's `public` network for either phase is recorded as a requirement that needs an operator grant per phase; without it the subject phase gets the broker hop only and the verifier phase no network · fixture-verified · C1 · F4, F13
- REQ-EVAL-323 — Benchmark canaries and declared eval-only markers found at import are carried on the case into every trial record, bundle and export · fixture-verified · C1 · F12, F20

**Runner and verifier (E3-B)**
- REQ-EVAL-304 — The reward-file verifier contract (`heniochos/verifier@1`, kind `reward-file`): stale reward files removed before the run with failure as `stale_clear_failed`; reward file authoritative over the exit code; `reward.json` (flat, finite) preferred over `reward.txt`; declared keys missing → `reward_key_missing`; timeout → instrument not-scorable · fixture-verified · C0 · F2, F7, F12
- REQ-EVAL-305 — Before a verifier-backed case version is used, oracle and do-nothing runs record, per reward key, that the oracle reaches the declared maximum and the do-nothing run sits at its floor; a case failing either is quarantined · live-executed · C1 · F12; E1 F20
- REQ-EVAL-306 — Scores are appended to a scoring run whose header causes the subject run's terminal event and carries the trial's correlate keys, one scoring run per scoring attempt; no score event is appended to a subject run or to the system stream · fixture-verified · C0 · F19; R2 REQ-RUN-214
- REQ-EVAL-307 — Every scorer declares an expected latency class (`inline`, `seconds`, `minutes`); only `inline` scores use the span-event export path within the settle window; others use the log-event path when the scoring run commits · fixture-verified · C1 · F19; T1 F12
- REQ-EVAL-308 — A trial's analysable outcome is the join of the subject run's cause class and the scoring run's outcome; a reward recorded for a trial with an infrastructure, policy or unknown cause is kept but treated as not-scorable · fixture-verified · C1 · F16; E2 F16
- REQ-EVAL-309 — The runner maps a trial's terminal outcome from mediated facts first: a broker refusal with a budget reason followed by the participant's exit is `budget_exhausted` · subject regardless of the participant's native label · fixture-verified · C1 · F16
- REQ-EVAL-310 — The benchmark runner implements E2's `TrialRunner` without the kernel through the phases provision → subject → seal → verify → score → teardown, with phase network requirements, `separate` or `snapshot` verification by default and `shared-live` only where the case needs live processes, recorded as a weaker mode · live-executed · C1 · F1, F12, F14
- REQ-EVAL-311 — A hosted participant in a benchmark trial runs inside the case's environment with a placeholder credential and a broker route (S4 §3.7); a participant whose model traffic cannot pass the broker is refused for any cell with a cost ceiling · live-executed · C1 · F3, F14
- REQ-EVAL-312 — Matched-budget benchmark cells enforce the same per-trial ceiling at the broker for every participant, record each call's declared `max_tokens`, set participants' output-cap knobs to the cell's value, and record usage on both channels with egress as the authority · live-executed · C1 · F15, sheet §8
- REQ-EVAL-324 — Hosted-participant compaction in benchmark trials is recorded with trigger and token counts as reported, and a participant's own compaction stop (for example `rapid_refill_breaker`) is a subject cause · live-executed · C1 · F17
- REQ-EVAL-325 — A verifier that fetches from the network at grading time is flagged `non-hermetic` on the case version, with the fetched destinations recorded from the verifier placement's egress log · fixture-verified · C1 · F13

**Interop (E3-C)**
- REQ-EVAL-313 — Benchmark adapters never run Python inside a Heniochos process; Python programs run as level-2 processes or level-3 services in sandbox placements · engineered · C1 · F11
- REQ-EVAL-314 — A bridged Python program runs under `heniochos/pybridge@1`: pinned venv with lock digest and release floor, environment allowlist, HOME and tool config directories under the run directory, no provider key, a JSON request on stdin, JSONL events and one result on stdout, separate start and run timeouts · fixture-verified · C1 · F10, F11, F18
- REQ-EVAL-315 — Harbor task configs and reward files, ATIF, inspect EvalLog v2, SWE-bench predictions and `report.json`, and promptfoo ResultsFile v3 are parsed in TypeScript with per-version schemas · fixture-verified · C1 (Harbor, ATIF) / C2 (others) · F2, F5, F9, F11
- REQ-EVAL-316 — SWE-style trials export predictions as the official JSONL `{instance_id, model_name_or_path, model_patch}`, and imported SWE-bench reports map infrastructure and ambiguous failures to not-scorable, never to unresolved · fixture-verified · C2 · F9, F10
- REQ-EVAL-317 — The mini-swe-agent control-arm adapter hosts it as a subprocess with its Docker environment on the case's image and placement network, litellm routed to the broker with a placeholder, fail-closed cost accounting kept on, ambient configuration redirected, and a pinned dependency set smoke-tested per adapter version · live-executed · C1 · F10, F18
- REQ-EVAL-321 — inspect tasks run only by launching inspect as a subprocess with the Heniochos participant reached through inspect's sandbox bridge; such trials are `mediation: 'reported'` and inspect's scores are imported, not recomputed · engineered · C2 · F8
- REQ-EVAL-322 — An OpenEnv environment used as a case source runs as a level-3 service in a sandbox placement reached by a TypeScript client, never imported as Python · engineered · C2 · F6, F11; E1 F19

**Export (E3-D)**
- REQ-EVAL-318 — Trials export as `heniochos/rollout@1` JSONL records carrying case, contamination, cell, subject outcome and cause, rewards with scales and scoring-run reference, usage by channel and provenance, and turns by artifact reference; token ids and log-probabilities appear only as returned by the endpoint and are never re-tokenised · fixture-verified · C2 · F5, F6, F20
- REQ-EVAL-319 — The training-eligibility gate refuses trials of canary, eval-only or holdout cases, not-scorable trials, erased content and content without an export grant, records each reason, and exports plaintext only under Q-48's recorded opt-in · fixture-verified · C2 · F20
- REQ-EVAL-320 — ATIF v1.8 is a C1 export projection checked in CI against Harbor's reference model at a pinned version; projections the record cannot honour are refused with a typed reason, never filled with defaults · fixture-verified · C1 · F5, F20

## Proposed register entries

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-E3-001,~/heniochos-audits/harbor-framework__harbor,harbor-framework/harbor trial environment agents verifier ATIF and examples,Harbor Framework,2026-10-26T05:10:37Z–2026-10-26T05:14:51Z,harbor-framework/harbor@96ff9c6db90cc015f0fc0987d896670c9c5f1fad,inspected-code,A2 PIN-063; providers other than Docker read only at the interface; docs at pin for AGENTS.md and RFC 0001
SRC-E3-002,git -c gc.auto=0 -C ~/heniochos-audits/harbor-framework__harbor show fdba28fc411e:<path>,Harbor v0.25.0 release tag files,Harbor Framework,2026-10-26T05:09:08Z–2026-10-26T05:10:37Z,harbor-framework/harbor@fdba28fc411e47e8765420a1a063b4918fce3def,inspected-code,Tag v0.25.0 (2026-10-25; inside the 7-day floor); fetched as objects into the shared clone without moving HEAD; config verifier and error_policy read
SRC-E3-003,git -c gc.auto=0 -C ~/heniochos-audits/harbor-framework__harbor show b53b8134e124:<path>,Harbor v0.24.0 release tag files,Harbor Framework,2026-10-26T05:09:08Z–2026-10-26T05:10:37Z,harbor-framework/harbor@b53b8134e1241686dca7759af188f987ecc48e8b,inspected-code,Tag v0.24.0 (2026-10-05); newest release older than 7 days; objects only
SRC-E3-004,git -c gc.auto=0 -C ~/heniochos-audits/UKGovernmentBEIS__inspect_ai show d1536eae98d7:<path>,inspect_ai 0.3.285 log format files,UK AI Security Institute,2026-10-26T05:09:08Z–2026-10-26T05:10:37Z,UKGovernmentBEIS/inspect_ai@d1536eae98d7b8b9364c052f0e6d3de988e1aac9,inspected-code,Tag 0.3.285; _log.py and _recorders/eval.py only; objects only
SRC-E3-005,git -C ~/heniochos-audits/promptfoo__promptfoo rev-parse 8569e72ed6cf:<path>,promptfoo 0.125.1 result types (blob comparison),promptfoo,2026-10-26T05:09:40Z,promptfoo/promptfoo@8569e72ed6cf7737082a6042be8d925e40f9739d,local-measurement,Blob ids only (identical to PIN-060 for src/types/index.ts results.ts and assertion files); objects only
SRC-E3-006,git -C ~/heniochos-audits/mastra-ai__mastra rev-parse 4c22623ea342:<path>,@mastra/core 1.79.0 dataset snapshot (blob comparison),mastra-ai,2026-10-26T05:09:40Z,mastra-ai/mastra@4c22623ea342a0ce611e15f89f4ab8b377bf7ee8,local-measurement,Blob ids only (identical to PIN-001 for snapshot.ts and storage types); per-package monorepo tag
SRC-E3-007,~/heniochos-audits/SWE-agent__mini-swe-agent,SWE-agent/mini-swe-agent swebench runner docker environment agent and config,SWE-agent,2026-10-26T05:12:14Z–2026-10-26T05:27:33Z,SWE-agent/mini-swe-agent@04d809ceab9df28f9adaed044884180159172930,inspected-code,A2 PIN-049; run as mini-swe-agent==2.4.6 from PyPI in the spike
SRC-E3-008,~/heniochos-audits/UKGovernmentBEIS__inspect_ai,inspect_ai Task agent bridge and sandbox interface,UK AI Security Institute,2026-10-26T05:14:51Z–2026-10-26T05:15:38Z,UKGovernmentBEIS/inspect_ai@e3310b753cd270e2d2b84f2be4924575d454da70,inspected-code,A2 PIN-061; ACP package listed not read
SRC-E3-009,~/heniochos-audits/PrimeIntellect-ai__verifiers,verifiers Harbor taskset adapter,Prime Intellect,2026-10-26T05:15:38Z–2026-10-26T05:15:53Z,PrimeIntellect-ai/verifiers@c5fd0582ed7636f5211ea67f8ef8bcaaf80701ba,inspected-code,A2 PIN-064; Harbor taskset only
SRC-E3-010,~/heniochos-audits/huggingface__OpenEnv,OpenEnv Harbor integration seams and training trace,Hugging Face,2026-10-26T05:15:53Z–2026-10-26T05:17:35Z,huggingface/OpenEnv@c696fe24f754d40dfed5f93a0c3c0fbd53d08c6c,inspected-code,A2 PIN-065; capture server not read; 16000-rollout statement is vendor-claim
SRC-E3-011,https://raw.githubusercontent.com/harbor-framework/terminal-bench-2/69671fbaac6d67a7ef0dfec016cc38a64ef7a77c/,Terminal-Bench 2 tasks regex-log log-summary-date-ranges fix-git (per-file fetch),Harbor Framework,2026-10-26T05:20:57Z,harbor-framework/terminal-bench-2@69671fbaac6d67a7ef0dfec016cc38a64ef7a77c,inspected-code,Not an audit clone: raw files fetched with git blob SHA checks; the registry names the redirecting laude-institute URL; task contents carry a benchmark canary and are not committed
SRC-E3-012,gh api repos/harbor-framework/harbor/pulls/3208,Harbor PR 3208 (pydantic-ai-harness agent) metadata,GitHub,2026-10-26T05:08:39Z,head 5241106759df05404557b70eb308e1b3550a9c24,official-docs,Forge metadata; state open merged false
SRC-E3-013,https://www.swebench.com/SWE-bench/guides/evaluation/,SWE-bench evaluation guide,SWE-bench,2026-10-26T05:12:54Z,undated page,official-docs,Docs only; harness not run; copy sha256 7f2a8b91f70383b13e0ca969078bb34f0e8735ae4b7cd78410a9acde5c4d4824
SRC-E3-014,https://www.swebench.com/SWE-bench/reference/harness/,SWE-bench evaluation harness reference,SWE-bench,2026-10-26T05:13:13Z,undated page,official-docs,Docs only; copy sha256 826eabf26030b15931f56fed3fabba446b4f04f8a0f5f38d7cbe623228a25185
SRC-E3-015,https://platform.claude.com/docs/en/about-claude/pricing.md,Anthropic model pricing,Anthropic,2026-10-26T05:17:47Z,page at fetch,official-docs,List prices only; billed amounts not read; copy sha256 d6b20118ed6da52895dde0afd71768d64108ac880dbc23f87ccbb0691e8f32be
SRC-E3-016,https://code.claude.com/docs/en/env-vars.md,Claude Code environment variables,Anthropic,2026-10-26T05:46:27Z,page at fetch,official-docs,Docs only; compaction and output-token variables exercised in the spike; copy sha256 a28600103329099ab05102da6b61b05776c5ed7cfb6b3ac4a11c003571185d49
SRC-E3-017,npm:@anthropic-ai/claude-code-linux-arm64@2.1.301,Claude Code 2.1.301 native linux-arm64 binary,Anthropic,2026-10-26T05:27:40Z,dist.shasum 0c116ecacf9f87a6848e7dc40d90841beacfa45b,measured-spike,Closed binary run black-box only (docs-only rule); bind-mounted read-only into task containers; licence SEE LICENSE IN LICENSE.md
SRC-E3-018,pypi:mini-swe-agent==2.4.6; pypi:harbor==0.24.0,mini-swe-agent and Harbor release packages (spike venv),PyPI,2026-10-26T05:19:43Z,wheel sha256 a35463c553ac825c7773b03cfa69cd44958e3af20155dcc5711fdf9e4c67cd54 and 23b7ba616a3aae4eff561ced5e2c51c7186f2981e53a770dea9c689d3969877c,measured-spike,Resolved with --exclude-newer 2026-10-19T00:00:00Z (litellm 1.106.0; mcp 2.3.0 added after the import failure)
SRC-E3-019,~/heniochos-audits/langchain-ai__deepagentsjs; ~/heniochos-audits/microsoft__agent-framework,Deep Agents JS eval harness and MAF lab READMEs,LangChain; Microsoft,2026-10-26T05:56:24Z–2026-10-26T05:57:45Z,langchain-ai/deepagentsjs@3f2460333e24a1b15857c2e172c6c191cdbcc690; microsoft/agent-framework@08851e69d722b0e0961c08eecf8575db995f0172,official-docs,Docs at pin plus a grep; runner code not read
SRC-E3-020,docs/design/E3_artifacts/spike-harbor-trials.md,E3 spike measurement sheet (harbor-trials),Heniochos program,2026-10-26T05:55:11Z,uncommitted WIP,measured-spike,One macOS arm64 host; Docker Desktop 29.1.3; three runnable cases at ceiling
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-E3-001,E3,major,"Harbor's own hosting gives hosted participants the real provider key inside the task container with approvals bypassed and public network by default; a Heniochos benchmark runner must host them with a placeholder and broker route and record approval routing as a cell knob",open,"F3, F4, F14 (code at PIN-063; spike)","H3 (fidelity annotations); X2 (scenario S-l); REQ-EVAL-303, REQ-EVAL-311",docs/design/E3_benchmark_interop.md#F3
FND-E3-002,E3,major,"Benchmark environments are not reproducible from task directories alone: one of four Terminal-Bench 2 cases is unbuildable (upstream repository deleted), published images are amd64-only, and verifiers install tools from the network while grading; case identity needs image digest and platform, and non-hermetic verifiers must be flagged",open,"F13 (measured 2026-10-26)","E4 (bundles and integrity); X4 (case selection); REQ-EVAL-301, REQ-EVAL-325",docs/design/E3_benchmark_interop.md#F13
FND-E3-003,E3,major,"Scores live in a scoring run caused by the subject run's terminal event, one per scoring attempt; a trial owns one subject run and zero or more scoring runs",open,"§4.6; F19; R2 REQ-RUN-214; R4 §5.2","X1 (run class and A3 REQ-ARCH-108 wording); E5 (live scoring); REQ-EVAL-306",docs/design/E3_benchmark_interop.md#§4.6
FND-E3-004,E3,minor,"Verifier-scored trials settle a median 8 s (shared, network-installing) or 1.7 s (separate) after the subject run ends, maximum 38 s; the OTel span-event path should apply only to scorers declaring inline latency",open,"F19 (82 scored trials)","E5; REQ-EVAL-307",docs/design/E3_artifacts/spike-harbor-trials.md#6.7
FND-E3-005,E3,major,"Participants label a broker budget refusal differently (Claude Code 'Failed to authenticate … 403', mini-swe-agent PermissionDeniedError); the host must map outcomes from mediated facts, or budget exhaustion is misread as an unknown failure and dropped as not-scorable",open,"F16 (N = 3 per participant)","H3; L7 (fixtures); REQ-EVAL-309",docs/design/E3_benchmark_interop.md#F16
FND-E3-006,E3,minor,"Claude Code 2.1.301 automatic compaction is cheaply forced with documented variables and visible with trigger and token counts; an aggressive threshold ends the run with rapid_refill_breaker, which is a subject cause, not the infrastructure cause H1 §4.4 assigns",open,"F17 (N = 3 per arm)","H3 (with X1); REQ-EVAL-324; OBS-H1-002",docs/design/E3_benchmark_interop.md#F17
FND-E3-007,E3,minor,"Claude Code declares max_tokens 128000 per request by default, so a pre-call gate that reserves on the declared value reserves about USD 1.28 per call on Sonnet 5.5; CLAUDE_CODE_MAX_OUTPUT_TOKENS changes the declaration",open,"sheet §8 (knob effective); S4 §3.7 estimate rule","T3 (lease sizing); REQ-EVAL-312",docs/design/E3_artifacts/spike-harbor-trials.md#8
FND-E3-008,E3,major,"Python interop edge pattern for benchmarks: formats parsed in TypeScript, Python programs as sandboxed subprocesses behind heniochos/pybridge@1, services over HTTP; no in-process Python; Q-3 confirmed with this sharpening",open,"F11, F12, F18, F20 (derivation and spike)","L2 (bridge package); L3 (PyPI policy); X3 (Q-3 ADR wording); REQ-EVAL-313, REQ-EVAL-314",docs/design/E3_benchmark_interop.md#§5
FND-E3-009,E3,major,"mini-swe-agent control-arm verdict: adapt (hosted subprocess, its Docker environment on the case image, broker route, fail-closed cost on, ambient config redirected, pinned dependency set with smoke run); compared at participant level on verified success and causes, never on budget efficiency",open,"F10, F18; §8","X4 (C1 rounds); coordinator (named-project coverage: mini-swe-agent verdict detail); REQ-EVAL-317",docs/design/E3_benchmark_interop.md#§8
FND-E3-010,E3,minor,"RL-rollout export: heniochos/rollout@1 with ATIF v1.8, Harbor RolloutDetail and OpenEnv TrainingTrace as projections; token-level projections refused for hosted APIs; canary, eval-only and holdout cases never training-eligible",open,"F5, F6, F20","E5 (consumers); E4 (bundle exports); REQ-EVAL-318, REQ-EVAL-319, REQ-EVAL-320",docs/design/E3_benchmark_interop.md#§6
FND-E3-011,E3,minor,"The three runnable Harbor cases are at ceiling for claude-haiku-5-5 in all three arms (27/27 scored 1), so they cannot carry OBS-K1-001; harder pinned hermetic cases are needed",open,"sheet §6.3, §10","X4; OBS-E3-001",docs/design/E3_artifacts/spike-harbor-trials.md#10
FND-E3-012,E3,note,"E3 confirms the provisional evals contract (K7 open question 9) with scope: Scorer runtime, case-source adapters, verifier contract, benchmark runner and scoring run; datasets and production-to-dataset stay E5's, integrity E4's, the Python bridge interop's",open,"§9","X3 (standalone set and package boundaries); K7_artifacts/part-ownership.csv evals row",docs/design/E3_benchmark_interop.md#§9
FND-P5-012,P5,note,"Q-33 completeness check (fresh read-only reviewer): Pydantic AI Harness 1 slice complete and 8 with gaps, Deep Agents JS 3 and 6, MAF Harness 3 and 6; no positioning gap; the Python/JS parity table meets the brief",defer,"Coordinator merge of the two concurrent superseding rows: the U4 part resolved by U4 §9 (the Q-33 record has no row naming U4); the S6 part resolved by S6 F10 (Deep Agents JS, MAF and Pydantic AI Harness skills loaders read at pins; Deep Agents Python skills routed to K5); the E3 part resolved by E3 F21 (Deep Agents JS internal/eval-harness and MAF python/packages/lab expose no benchmark interchange format; read at pins); remaining: the other units' design-stage gaps","K1, K2, K3, R1, R3, S1, S7, T1, E1, H2, P10 per docs/planning/reviews/Q33_completeness_check.md; U4 part landed at U4 §9; S6 part landed at S6 F10; E3 part landed at E3 F21; K5 (Deep Agents Python skills, routed by S6)",docs/design/U4_server_api.md §9; docs/design/S6_supply_chain_trust.md §10; docs/design/E3_benchmark_interop.md#F21
FND-P11-015,P11,info,mini-swe-agent unchanged since the 2026-08 baseline for every relied-on file; 13 study claims confirmed,accept,"Resolved by E3 §8 and F18: the control arm is designed (adapt) and was run live (mini-swe-agent 2.4.6, 9/9 trials, usage equal to the broker's)","E3 (control arm) landed at E3 §8",docs/design/E3_benchmark_interop.md#§8
FND-P11-021,P11,info,OL-060 verdicts: cline host + compete; mini-swe-agent integrate (control arm) + host (subprocess); goose and OpenHands verdicts confirmed,defer,"E3 part resolved by E3 §8 (mini-swe-agent: integrate as control arm and host as a subprocess, with the adapt verdict and adapter rules); H1's accepted note designed the generic ACP client with per-agent profiles (H1 §4.3) but no cline or goose profile and carried its cline question (OBS-P11-002) to H2, so that part moves to H2; the coverage table update stays with the coordinator","coordinator (named-project-coverage); H2 (cline and goose ACP profiles); E3 part landed at E3 §8",docs/design/E3_benchmark_interop.md#§8
FND-E1-001,E1,major,"No surveyed eval primitive is an external standard; the de facto interchange formats are the Harbor task directory with its reward file, the OpenEnv step and task API and (weaker) the inspect_ai log, each because another tool consumes it",accept,"Resolved by E3 §3 and §5.2: native importers for the Harbor task directory and reward file (run live, F12) and for inspect logs, an OpenEnv service adapter at C2, all three formats confirmed released (F2)","E3 importers landed at E3 §3 and §5.2; REQ-EVAL-113, REQ-EVAL-116, REQ-EVAL-122 with REQ-EVAL-300, REQ-EVAL-315, REQ-EVAL-322",docs/design/E3_benchmark_interop.md#§3
FND-E1-004,E1,minor,"A3 open question 10: keep 'case' as the eval-item term; map Harbor 'task' to case at import, since 'task' already carries four senses across sources",defer,"E3 part resolved by E3 §9: case kept; Harbor task maps to CaseRecord.source.kind 'harbor-task'; used throughout the spike without friction; the glossary entry remains X1's","X1 glossary; E3 part landed at E3 §9",docs/design/E3_benchmark_interop.md#§9
FND-K1-014,K1,major,"A matched-budget strategy comparison needs runtime-enforced matching (identical recorded execution envelope), cause-typed exits and tail-cost reporting; no incumbent provides these",defer,"E3 part resolved by E3 §4.10 and REQ-EVAL-311/312: the benchmark runner enforces one per-trial ceiling at the broker for every participant, records declared max_tokens and both usage channels, and refuses cells whose traffic bypasses the broker; the live comparison remains OBS-K1-001","E2 (accepted: comparison refusal); X4 (OBS-K1-001 live round); E3 part landed at E3 §4.10",docs/design/E3_benchmark_interop.md#§4.10
FND-H1-009,H1,minor,Manual compaction is reported by the SDK and only inferable over ACP v1; first-prompt facts survived manual compaction 6/6,defer,"E3 part resolved by E3 F17: automatic compaction measured for Claude Code 2.1.301 (visible 3/3 with trigger and token counts; facts kept in 2/2 completed runs); Codex and the re-delivery arm remain in OBS-H1-002","H3 (with L7) for OBS-H1-002; E3 part landed at E3 F17",docs/design/E3_benchmark_interop.md#F17
FND-T1-012,T1,minor,"Phoenix 20.22.0 has no OTLP logs endpoint (405), so gen_ai.evaluation.result as a log event is lost there while the same result as a span event arrives; score export needs both paths by destination capability",defer,"E3 part resolved by E3 §4.6: scores live in scoring runs; the span-event path is used only for scorers declaring inline latency within T1's settle window, others use the log path when the scoring run commits (measured verifier settle median 8 s, max 38 s)","REQ-OBS-114; E5 (live scoring); E3 part landed at E3 §4.6",docs/design/E3_benchmark_interop.md#§4.6
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-P5-005,"Has the Harbor adapter for Pydantic AI Harness Coder (Harbor PR #3208) merged, making Coder a released Harbor participant?",E3,When E3 starts,"Forge metadata for harbor-framework/harbor PR #3208 with stamp",E3 participant list,"docs/design/E3_benchmark_interop.md §11: gh api repos/harbor-framework/harbor/pulls/3208 at 2026-10-26T05:08:39Z and 06:21:16Z: state open, merged false, updated 2026-09-29T23:08:47Z; not a released participant",satisfied
OBS-E1-002,"Do the formats E1 recommends importing exist unchanged at the latest release tags: Harbor task.toml schema 1.4 and the reward-file contract, inspect_ai EvalLog version 2, promptfoo ResultsFile v3, Mastra dataset snapshot formatVersion 1?",E3,E3 start,"git -c gc.auto=0 -C <clone> show <latest tag>:<cited path> for each path cited in F2, F6, F7, F10 and F13",REQ-EVAL-113; REQ-EVAL-116; REQ-EVAL-109 tier commitments,"docs/design/E3_benchmark_interop.md F2: all unchanged at harbor v0.25.0, inspect 0.3.285, promptfoo 0.125.1 and @mastra/core 1.79.0; Harbor FailureCause and stale-reward clearing released only in v0.25.0 (absent at v0.24.0)",satisfied
OBS-H1-001,"Do the H1 fidelity results (deny blocks, settings isolation, overshoot of one call, interrupt latency) hold for mid-tier and frontier models, and does a stronger model try other routes after a deny?",H3 (with L7; frontier tiers need coordinator approval),First hosted conformance batch in build round 2,"Measured cells N>=3 per tier on the H1 toy task and one Harbor task, same box and broker",T4 final verdict; REQ-HST-120 and REQ-HST-132 at C1 live acceptance,"Superseding row at E3 (2026-10-26): partial readout in docs/design/E3_benchmark_interop.md §11 (Claude Code on claude-sonnet-5-5, regex-log, N=3, container box plus broker, usage equal to egress, no approval routing, no toy task, no Codex); re-owned from E3 to H3 with L7; E2 §8 design stands",open
OBS-H1-002,"Does a hosted participant keep deployment facts after automatic (not manual) compaction, and is the automatic compaction visible to the host (SDK compact_boundary; Codex contextCompaction item; ACP)? (superseding row: re-owned from 'E3 (with K2)' to E3, which owns the Harbor-sized task and the paid leg; K2 contributed the probe design)",H3 (with L7),First hosted conformance batch in build round 2,"Measured runs N>=3 per first-class participant: fact and constraint seeds delivered at start through the REQ-POS-1307 channel, a fact-recall or use check after the compaction event, arms with and without host re-delivery after the detected compaction, detection latency and compaction-turn usage recorded",REQ-HST-142 acceptance,"Superseding row at E3 (2026-10-26): partial readout in docs/design/E3_benchmark_interop.md F17 (Claude Code 2.1.301: automatic compaction forced cheaply with CLAUDE_CODE_AUTO_COMPACT_WINDOW=100000 and CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=28; visible 3/3; facts and constraint kept 2/2 completed runs; compaction usage reported equal to egress; one rapid_refill_breaker ending); missing Codex and the re-delivery arm; probe case format in docs/design/E3_artifacts/spike-harbor-trials.md §5; re-owned from E3 to H3 with L7",open
OBS-K1-001,"At matched budgets, do verify-retry and plan-execute change verified success, cost per success, tail cost or terminal-cause distribution against tool-loop on coding cases?","X4 (design: docs/design/E2_experiment_engine.md §8; build round 2, C1)",First C1 experiment after the C0 eval path exists,"Paired cases, concurrent arms, >=3 replicates per paid cell, three budget levels (0.5x/1x/2x default@1), identical recorded effectiveEnvelope per group, P-eval rows with strategy binding, cause and usage by purpose; INCONCLUSIVE allowed",Thesis T3 verdict; H-K1-a and H-K1-b,"Superseding row at E3 (2026-10-26): E3's runner contribution designed in docs/design/E3_benchmark_interop.md §4 (REQ-EVAL-310 to REQ-EVAL-312: one broker ceiling per trial for every participant, declared max_tokens recorded, mediated terminal mapping); the spike's three cases are at ceiling for the cheapest tier, so case selection follows OBS-E3-001; E2 §8 design stands; owner moved from 'E2 with E3' to X4 because both are accepted; nothing run",open
OBS-K2-001,"After a forced compaction, do agents keep seeded constraints, facts, handle references and progress, per compaction chain (state block on and off), on at least one cheap model?",X4 (design: docs/design/E2_experiment_engine.md §8; C1),When the probe kit and one paid allocation exist (C1),Live runs N>=3 per seed type and chain level with deterministic checkers over effects and outputs; not-scorable counted separately; cost per cell,REQ-KRN-541; H-K2-1 and H-K2-3; AC-K2-14,"Superseding row at E3 (2026-10-26): E3's runner contribution is the Harbor-format probe case with per-key reward checkers (constraint, fact, count) and the benchmark runner (docs/design/E3_benchmark_interop.md §4, sheet §5 compaction-probe); E2 §8 design stands; owner moved from 'E2 with E3' to X4 because both are accepted; native chains not run",open
OBS-E3-001,"Do harder Harbor cases separate the three arms (native minimal agent, hosted Claude Code, mini-swe-agent control) at matched ceilings?",X4,Build round 2 pilot (before OBS-K1-001),">=20 Terminal-Bench 2 cases with pinned images (amd64 host or emulation), hermeticity flags recorded, N>=3 per cell, the E3 runner and broker, oracle and do-nothing validation per case",OBS-K1-001 case set; T3 readout,docs/design/E3_benchmark_interop.md §11,open
OBS-E3-002,"Does a mid-turn broker refusal (after effects) trigger participants' retry loops, and does the broker's three-refusal guard bound them?",L7,Hosted conformance kit (build round 2),"N>=3 per first-class participant and the mini-swe-agent control arm; refusal after at least one effect; refusals per turn, time to terminal, effects after the refusal",S4 retry-loop guard acceptance; REQ-EVAL-309,docs/design/E3_benchmark_interop.md §11,open
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
E3,inference_usd,0.018696,USD,estimate,"spike harbor-trials minimal TS agent (L1, gate test, superseded pilot); Anthropic claude-haiku-5-5; 35 calls; in 8168 cache-write 48799 cache-read 91512 out 21729 tokens via broker; https://platform.claude.com/docs/en/about-claude/pricing.md retrieved 2026-10-26T05:17:47Z",2026-10-26T05:55:11Z
E3,inference_usd,0.040279,USD,estimate,"spike harbor-trials Claude Code 2.1.301 hosted (L2, debug, gate test, knob check); Anthropic claude-haiku-5-5; 35 calls; in 70 cache-write 142800 cache-read 822531 out 28393; participant-reported equal; pricing page as above",2026-10-26T05:55:11Z
E3,inference_usd,0.070333,USD,estimate,"spike harbor-trials compaction probe (L7, 9 trials); Claude Code 2.1.301; Anthropic claude-haiku-5-5; 54 calls; in 57972 cache-write 229377 cache-read 1348275 out 44762; pricing page as above",2026-10-26T05:55:11Z
E3,inference_usd,0.252493,USD,estimate,"spike harbor-trials mid-tier cell (L6, 3 trials); Claude Code 2.1.301; Anthropic claude-sonnet-5-5; 8 calls; in 16 cache-write 73909 cache-read 117386 out 5595; pricing page as above",2026-10-26T05:55:11Z
E3,inference_usd,0.027364,USD,estimate,"spike harbor-trials mini-swe-agent 2.4.6 control arm (L3, debug, gate test); litellm 1.106.0; Anthropic claude-haiku-5-5; 43 calls; in 110 cache-write 44307 cache-read 150377 out 40622; participant-reported equal; pricing page as above",2026-10-26T05:55:11Z
E3,elapsed_minutes,75,,actual,"E3 worker session 2026-10-26T05:03:31Z to 2026-10-26T06:19:13Z per docs/planning/work/E3/progress.md: accepted-note reads 5, source reads 14, spike build and runs 33 (88 trials plus 2 superseded), sheet and note writing and checks remainder; no subagents",2026-10-26T06:19:13Z
E3,inference_usd,,USD,not-measured,"E3 worker session (Claude Opus 5.5 XHigh) host inference not metered; spike model calls are logged in the five rows above; blank is unknown never zero",2026-10-26T06:19:13Z
```
