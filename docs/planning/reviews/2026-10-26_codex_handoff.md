# Devin Desktop to Codex hand-off (2026-10-26)

Coordinator record, written when the program paused at the operator's request so that coordination can resume in a fresh Codex session on the same machine. It records the state at the pause, what is interrupted, what is pending with the operator, and the practices the Devin Desktop session learned. Read it after `AGENTS.md`, `docs/planning/RESUME.md` and the ledger's CURRENT STATE. The resume prompt the operator pastes into Codex points here.

## 1. State at the pause

- Branch `program/wave-1` (PR #1 against `main`), pushed after the pause commit. `projectStatus: PAUSED`, `pauseRequested: true`, `lastCompleted: E3`, `nextUnit: K5`.
- `plan.mjs check` and the `--planning` build-memory check: 0 violations at the pause.
- Accepted in the Devin Desktop session (2026-10-26), each after a contract check, both sweeps, the term grep and an independent read-only spot-check with 0 FAIL and no repair unit:

| Unit | Note | REQ ids | Spend |
|---|---|---|---|
| U4 server API | `docs/design/U4_server_api.md` | REQ-DX-200–270 | $0 (local Docker Postgres) |
| S6 supply-chain trust | `docs/design/S6_supply_chain_trust.md` | REQ-SEC-300–343 | $0 |
| S4 credentials and egress | `docs/design/S4_credentials_egress.md` | REQ-SEC-400–447 | $0 |
| W1 subagents | `docs/design/W1_subagents.md` | REQ-ORC-100–140 | $0.006 (reserve draw) |
| R4 recovery, fork, replay | `docs/design/R4_recovery_fork_replay.md` | REQ-RUN-400–490 | $0 |
| S2 remote sandboxes | `docs/design/S2_remote_sandbox_manifest.md` | REQ-SEC-500–533 | $0.013 (E2B free tier at list price) |
| I1 promotion pipeline | `docs/design/I1_promotion_pipeline.md` | REQ-IMP-100–141 | $0 |
| R6 durable-engine adapters | `docs/research/R6_durable_engine_adapters.md` | REQ-RUN-500–521 | $0 |
| E3 benchmark interop | `docs/design/E3_benchmark_interop.md` | REQ-EVAL-300–325 | $0.409 (E3 allocation) |

- Major routed findings worth knowing at convergence: FND-S4-022 and FND-S4-023 (keystore masters in backups; the weaker-mode residual; the server-secret conflict with U4), FND-S2-015 (remote fence: in-place resume keeps the sandbox id), FND-I1-014 (canary authorisation; single-run revert; principal edits as promotions), FND-R6-017 (cooperative engine cancel is not compute fencing). All land on X1, X3, L7, S7 and similar units not yet run.

## 2. Interrupted units (recover these first)

Both workers stopped at about 2026-10-26T06:44Z when the Devin session's usage quota ran out. Their `dispatch.csv` rows are `abandoned`; their ledger rows stay `in-progress`, so `plan.mjs ready` does not list them. Recover each as the same unit with its same REQ block and a new dispatch row (meta-plan §9.4). WIP files are a map, not evidence: every cited source is re-read.

| Unit | REQ block | Old dispatch | Last heartbeat | What exists on disk |
|---|---|---|---|---|
| L3 dependency, licence and supply-chain policy | REQ-PLAT-200–299 | 3db77af6 | 2026-10-26T06:42:19Z | Untracked 43-line skeleton `docs/design/L3_dependency_policy.md`; untracked `spikes/L3-shell-parser/` (package.json, inputs/, gitignored node_modules); gitignored `docs/planning/work/L3/` with progress.md, saved fetches (pnpm, npm, uv, Dependabot), a crate-licence scan of `@temporalio/core-bridge` 1.24.0 and the Restate wasm bindings, and the spike lockfile moved there by the coordinator (`spike-shell-parser-package-lock.json`, sha256 c46e5a08df632850d332ad6e48066ade7f4689e0809d69cf8c509bd7abef4184; it trips the term sweep by chance) |
| L5 deployment topologies and packaging | REQ-PLAT-300–399 | 7ef02294 | 2026-10-26T06:44:09Z | Gitignored `docs/planning/work/L5/progress.md` only (reads of accepted notes); no note, spike or Docker object |

Their dispatch readings are the ledger change-log lines stamped 2026-10-26T06:28:27Z (L3) and 2026-10-26T06:39:54Z (L5); their persisted briefs are `docs/planning/briefs/L3.md` and `docs/planning/briefs/L5.md`.

## 3. Ready set and dispatch order after recovery

`plan.mjs ready` at the pause: K5 K6 R5 S1r1 S5 S7 W2 H2 H3 T2 T3 E4 E5 I2 I3 U2 U5 L2 L7 (L3 and L5 are in-progress). Order: highest transitive dependents first, near-ties broken by open or deferred findings whose landing names the unit (`docs/planning/work/_coordinator/order.mjs <ids>` prints both). At the pause: U2 (12 dependents, 9 findings), R5 (12, 8), W2 (12, 5), T2 (12, 2), then the eleven-dependent units led by L7 (80 findings, 45 obligations: heavy), S7 (36), T3 (31) and H2. S1r1 runs only on a GitHub Actions ubuntu runner (Q-44); ask the operator before pushing any workflow file. Next free REQ blocks: PLAT 400–499; DX 300–399; SEC 600–699; RUN 600–699; EVAL 400–499; ORC 200–299; IMP 200–299; KRN 600–699; OBS 200–299; HST 200–299 (check `dispatch.csv` for families not listed).

## 4. Pending with the operator

- **Q-51** (pending; from S2): a second remote-sandbox free-tier account and a local microVM runtime for C1 conformance. Recommended: no, keep OBS-S2-001 and OBS-S2-004 as obligations until X4 plans the C1 rounds. Blocks no unit.
- **OBS-A2-004** (owner: the coordinator): the E2B plan tier (Hobby, inferred from a refused 2-hour timeout) and the remaining credit, which only the operator's E2B dashboard shows.
- **Docker build cache**: one BuildKit cache entry left by E3's verifier builds; removing it needs `docker builder prune`, which only the operator may run.
- **Docker Desktop was not running at the pause** (`docker info` could not reach the socket). Run the read-only health check (`docker info`, `docker system df`) after the operator starts it; do no Docker work until it passes.
- **Q-22 and Q-23** stay pending by design (gates G2 after X3 and G3 at O5).
- **Model and launcher (Q-38)**: Q-38 rules Claude Opus 5.5 (1M) at XHigh for every program context, with workers launched as Devin `subagent_general`. A Codex session cannot satisfy that literally, so the operator must amend Q-38 (record it as a new §Q row and DECISIONS entry) before any dispatch.

## 5. Budget and host

- Q-17 spend: $0.697 of the $150 cap. Remaining per allocation: K4 9.97, S2 14.99, H1 24.76, E3 39.59, S1r1 1.00; reserve 58.99 against the $40 floor (`node docs/planning/tools/budget-status.mjs`).
- Free disk about 30 GiB at the pause. Audit clones about 13 GiB under `~/heniochos-audits/`; this session added partial clones `letta-ai__letta`, `inngest__inngest` (not checked out: read with `git show`), `inngest__inngest-js`, `modelcontextprotocol__registry`, `modelcontextprotocol__servers`, `github__github-mcp-server`, `endojs__endo`, `LavaMoat__LavaMoat` and `agentskills__agentskills`, and fetched extra commits into `openai__codex`, `openclaw__openclaw`, `QwenLM__qwen-code`, `cloudflare__agents`, `vercel__ai` and `vercel__workflow`. Every such pin is a `sources.csv` row (CONVENTIONS §8.1).

## 6. Practices learned in the Devin Desktop session

1. **V14 change-log hygiene.** The newest change-log line that names a done unit id counts as a closure. Besides unit ids and finding ids, incidental tokens trip it: "S3-compatible" was read as the closed authority unit. Write `updatedAt` with the same stamp as the line you append, and test the build-memory checker's exit code directly (`check-build-memory.sh … > file && …`); piping it hides a ✗.
2. **Concurrent supersession.** Two workers in one pair can supersede the same shared finding, each undoing the other's part. After both merge, append one combined coordinator row.
3. **Closed-unit routing.** Workers sometimes address an open question or a landing to a unit that closed while they ran. Append a routing row (FND-<ID>-NNN, `defer`, downstream owners such as X1, X3, L7, O1) and, where needed, a corrected copy of the worker's row.
4. **Spot-check outcomes.** Every acceptance had one independent read-only spot-check (5–9 items, measured figures recomputed from raw outputs, a sample of superseding rows, cross-note checks against notes accepted in the same pair). PARTIAL items became an erratum row FND-<ID>-NNN (`accept`) plus routed cross-note or design-gap rows; a FAIL would open a repair unit `<ID>r1`.
5. **Lockfiles and minified files** can trip the term sweep by chance: move the lockfile unchanged to the WIP path and commit a path-and-version list plus its sha256; deleting a gitignored `node_modules` is fine.
6. **Worker hygiene that held:** paid legs only after `budget-status.mjs --plan`, cheapest tiers, a `STOP-PAID` veto file in the WIP path for reserve draws, hosted participants on `.env` API keys under an isolated HOME, local Docker only above 8 GiB free with each worker removing only its own objects, no new system software, partial-clone reads with `git -c gc.auto=0 -C <clone> show <sha>:<path>`.
7. **Coordinator helper scripts** (gitignored, this machine only): `docs/planning/work/_coordinator/` holds `rows.mjs <ID>` (open or deferred findings and open obligations naming a unit), `order.mjs <ids…>` (transitive dependents, routed findings, obligations), `csvcheck.mjs <note> <ID>` (validates a note's CSV blocks against the register headers and flags superseding ids), `landcheck.mjs <note> <ID>` (new rows whose landing or owner names a done unit), `merge.mjs <note> [--apply]` (appends the note's CSV rows verbatim; dry run without `--apply`), `regcheck.mjs` (column counts of every register). They import `./csv.mjs`; copy the directory to a scratch path or adjust the import paths if you move them.

## 7. Addendum 2026-10-26T17:36Z — Docker running; Q-52 decided

- The operator restarted Docker Desktop. A read-only health check passed at 2026-10-26T17:34:57Z (`docker info`: server 29.1.3, 34 containers, 36 images; `docker system df`: images 32.2 GB, volumes 6.7 GB, build cache 22.3 GB). Free disk 25 GiB. Re-run the check at the start of the Codex session; never prune.
- **Q-52 (amends Q-38):** every program context runs on GPT-6 Astra at Extra High reasoning effort from the Codex session on. Fresh-context workers and spot-checkers use the same model, at most two live; earlier acceptances are not re-run. Still to confirm with the operator before the first dispatch: how fresh-context workers are launched in Codex (from Codex's own help) and which sandbox, network and approval mode they may use. AGENTS.md, RESUME.md and the ledger's model note were updated.
- §4's Docker and Q-38 items are superseded by this addendum; the rest of §4 stands.

## 8. Resume prompt for the Codex session

Paste the block below into a fresh Codex session opened at the repository root.

```text
You are the coordinator for the Heniochos specification program, resuming in a fresh Codex session on this Mac, running on GPT-6 Astra at Extra High reasoning effort (Q-52). Repo root: /Users/stevenvitali/Heniochos, branch program/wave-1 (PR #1 against main). The previous coordinator (Devin Desktop) paused cleanly after both live workers (L3, L5) died on usage-quota exhaustion and recorded Q-52. Follow AGENTS.md and docs/planning/RESUME.md exactly. You are the only writer of shared state (ledger, registers, units.json, OUTLINE_TRACE, DECISIONS). Never push to main, never merge, never run decompose-spec/orchestrate-build/implement-spec, never open accounts or buy anything, never print secret values.

Read first, in full: AGENTS.md; docs/planning/RESUME.md; docs/planning/reviews/2026-10-26_codex_handoff.md (state, interrupted units, pending items, practices, helper scripts, addendum §7); docs/research/CONVENTIONS.md; docs/1_meta_plan.md §8–§9; docs/research-ledger.md (CURRENT STATE, §Q table, last ~12 change-log lines); docs/planning/DECISIONS.md (Q-17, Q-18, Q-38, Q-41 to Q-52); docs/planning/reviews/2026-10-23_cloud_handoff.md §"Remaining gap".

STEP 0 — verify before anything else (names and counts only)
1. git: on program/wave-1; `git fetch origin program/wave-1 && git merge --ff-only origin/program/wave-1`; HEAD at or after the commit that records Q-52. `git status --short` must show exactly two untracked paths left by the interrupted L3 worker (docs/design/L3_dependency_policy.md and spikes/L3-shell-parser/) and nothing else. Anything else, or a failed fast-forward: stop and tell me.
2. Inputs: local-only-docs/confidentiality-terms.txt has at least 50 patterns; .env has ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY, E2B_API_KEY (names only); ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh exists. Do NOT run docs/planning/tools/cloud-bootstrap.sh.
3. Host: `df -h ~` (25 GiB free at the last check); read-only Docker health check (`docker info`, `docker system df`; it passed at 2026-10-26T17:34:57Z). If it errors, do no Docker work and tell me. Never run a destructive or system-wide Docker command.
4. Launcher and permissions (Q-52 fixes the model; these two are still open): verify how this Codex installation runs a fresh-context, non-interactive agent (for example `codex exec`; check `codex --help` and `codex exec --help`, do not guess flags), and propose to me: each worker and spot-checker as a separate process on GPT-6 Astra Extra High, prompt saved to docs/planning/work/<ID>/dispatch-prompt.md, output logged in the WIP path, its process or session id recorded as agent_id, at most 2 live. Ask me which sandbox, network and approval mode workers may use: they need network (gh api, git fetch, web fetches, npm registry), sometimes Docker, and must never commit or push. Do not grant full access without my say-so. Record my answer in the change-log line that lifts the pause.

STEP 1 — orient
Run `node docs/planning/tools/plan.mjs check`, `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --planning docs/research-ledger.md` (treat any "✗" as failure; test the exit code directly, never through a pipe) and `node docs/planning/tools/plan.mjs ready`. Confirm: projectStatus PAUSED, pauseRequested true, lastCompleted E3, nextUnit K5; no `dispatched` rows in docs/planning/registers/dispatch.csv, with L3 (3db77af6) and L5 (7ef02294) `abandoned` while their ledger rows are `in-progress`; §Q: Q-51 pending (operator), Q-52 decided, Q-22 and Q-23 pending by design (gates); ready: K5 K6 R5 S1r1 S5 S7 W2 H2 H3 T2 T3 E4 E5 I2 I3 U2 U5 L2 L7. Report any difference.

STEP 2 — lift the pause (after Step 0 item 4 is settled)
Set pauseRequested false and projectStatus IN_PROGRESS; set updatedAt with the same `date -u +%FT%TZ` stamp as the one change-log line you append (it records the launcher and worker permissions I approved and that you run on GPT-6 Astra Extra High); run both checks and `bash docs/planning/tools/confidentiality-sweep.sh --staged`; commit (repeated -m, no apostrophes in heredocs: macOS bash 3.2) and push to program/wave-1.

STEP 3 — recover L3 and L5 first, then rolling pairs (at most 2 live)
Recovery: re-dispatch L3 (REQ-PLAT-200–299) and L5 (REQ-PLAT-300–399) as the same units with the same REQ blocks: append new dispatch.csv rows (`<ID>,,<stamp>,<stamp>,dispatched,docs/planning/work/<ID>/,PLAT,<first>,<last>`); regenerate the brief (`node docs/planning/tools/plan.mjs brief <ID> > docs/planning/briefs/<ID>.md`); append one dispatch line; commit and push; launch; record agent_id with a launch line; commit and push. Their original dispatch readings are the change-log lines stamped 2026-10-26T06:28:27Z (L3) and 06:39:54Z (L5). Tell each worker: the WIP path, saved fetches and partial files are a map, not evidence; re-read every cited source; L3 may continue or replace its untracked skeleton and spike tree; L3's spike lockfile was moved to docs/planning/work/L3/spike-shell-parser-package-lock.json (sha256 c46e5a08…) because it trips the term sweep by chance.
Then dispatch from `plan.mjs ready`: highest transitive dependents first, near-ties broken by open or deferred findings.csv rows (last row per id) whose landing names the unit; `node docs/planning/work/_coordinator/order.mjs <ids…>` prints both and `rows.mjs <ID>` lists a unit's findings and obligations. At the pause the order was U2, R5, W2, T2, then L7 (heavy: 80 findings, 45 obligations), S7, T3, H2. S1r1 runs only on a GitHub Actions ubuntu runner (Q-44): ask me before pushing any workflow file. Allocate the next free 100-id block per family (hand-off record §3; check dispatch.csv). Each change-log line must not contain any done unit id (refer to accepted units by subject).
Every worker prompt includes: read its persisted brief, AGENTS.md and CONVENTIONS.md in full first; design depth per meta-plan §8; the accepted notes it builds on, named, with anchors (prerequisites plus the open questions accepted notes address to it); every open or deferred findings.csv row naming it, dispositioned in a table (resolved here with a superseding row whose claim text is verbatim and which keeps other units' landings, closing only if every other named unit is accepted and covers its part; routed onward to an unaccepted unit; or out of scope); every open obligation it owns or shares (satisfied only with the required evidence; re-owned rows stay open; status exactly `open` or `satisfied`); the decisions in force (always Q-48: captured content encrypted from its first write; plus Q-41, Q-6/Q-47, Q-20/Q-21 and the unit's own); incremental writing with `date -u` heartbeats in docs/planning/work/<ID>/progress.md and no duplicate skeleton headings; the partial-clone rule (`git -c gc.auto=0 -C <clone> show <sha>:<path>`; no tree-wide grep or log -p on non-HEAD commits; never move a clone's HEAD); new pins as SRC rows with full 40-hex shas, checked with `--allow owner/repo@<sha>`; spikes under spikes/<ID>-<slug>/ with out/ gitignored, lockfiles that trip the term grep moved to WIP with a sha256 and a version list, only its own Docker objects removed, no new system software; paid legs only after `node docs/planning/tools/budget-status.mjs --plan <ID>=<worst case>`, cheapest tier, no frontier, and a STOP-PAID file in the WIP path that vetoes reserve draws; writes only to its own note, `_artifacts/`, WIP path and spike tree; never commits; open questions only to units not yet accepted (accepted units' follow-ups go to X1, X3, L7, O1, …); the CONVENTIONS §6 closing sections with landings and owners naming only unaccepted units; check-citations, both sweeps and the term grep before returning; a summary of at most 25 lines.

STEP 4 — accept each return, one at a time (RESUME "Accept and close" and hand-off record §6)
1. Contract: question coverage accounts for every brief question and acceptance item; every "What I did not examine" item has a disposition; REQ ids inside the allocation; `bash -c 'node docs/planning/tools/check-citations.mjs <note> [--allow …]'` shows 0 FAIL; term grep over note, artifacts and spike tree empty; confidentiality sweep `clean`; `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` 0 hits; `csvcheck.mjs <note> <ID>` and `landcheck.mjs <note> <ID>` pass; no duplicate headings.
2. Independent read-only spot-check by a fresh process on GPT-6 Astra Extra High: 5–9 items prioritising C0 and ADR-feeding claims; measured figures recomputed from raw outputs; a sample of superseding rows; cross-note checks against notes accepted in the same pair; verdicts only.
3. Merge: `merge.mjs <note>` (dry run) then `--apply`; then append the erratum row FND-<ID>-NNN (`accept`), routed rows for design gaps and cross-note conflicts (`defer` to X1, X3, L7, S7 …), routing rows for questions or landings aimed at closed units, and a combined row when two workers superseded the same shared finding; `regcheck.mjs`.
4. Close: ledger row `done` with the note path; dispatch outcome `accepted` with last_heartbeat from progress.md; lastCompleted; updatedAt with the same stamp as the closure line, which names only the closed unit (no other done ids, not even inside finding ids or tokens like "S3-compatible"); both checks; staged sweep; commit; push. A FAIL opens a repair unit `<ID>r1` (append-only).

STEP 5 — report at a checkpoint after each pair, or when I ask: what was accepted; spot-check results and repair units; new §Q rows as focused questions with options and a recommendation; spend against Q-17; the next pair. Still pending with me: Q-51 (recommended: no), the E2B plan tier and credit (OBS-A2-004, owner coordinator), one Docker build-cache entry only I may prune. If I ask to pause: finish in-flight work, set pauseRequested true and projectStatus PAUSED with a stamped line, and push.
```

## 9. Addendum 2026-10-26T17:45Z — operator rulings Q-51 and Q-53; helpers promoted

- **Q-51:** "No, defer to X4" — no second remote-sandbox account, no local microVM runtime; OBS-S2-001 and OBS-S2-004 stay open.
- **Q-53 (Codex operating mode):** workers and spot-checkers are Codex native sub-agents (the `multi_agent` feature is stable and enabled here), each a fresh context on gpt-6-astra at xhigh; fallback a separate `codex exec` process. The coordinator and workers run with full access, bound by the program rules. OBS-A2-004 re-owned to X4 (open). E3's BuildKit cache entry stays; nothing prunes Docker. Coordinator helpers promoted, unchanged in behaviour and with repo-relative paths, to `docs/planning/tools/coordinator/` (README there); the gitignored copies in `docs/planning/work/_coordinator/` are superseded.
- **Codex facts on this Mac:** CLI `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex`, version 0.163.0-alpha.11.2, not on PATH; `~/.codex/config.toml` has `model = "gpt-6-astra"` and `model_reasoning_effort = "xhigh"`; `codex exec` options include `-m`, `-c key=value`, `-s read-only|workspace-write|danger-full-access`, `--dangerously-bypass-approvals-and-sandbox`, `-C <dir>`, `--add-dir <dir>`, `--json`, `-o <file>`, `--ephemeral`.
- Nothing is pending with the operator now except the gates Q-22 (after X3) and Q-23 (at O5). The §8 prompt is superseded by §10.

## 10. Final resume prompt for the Codex session (supersedes §8)

Paste the block below into a fresh Codex session (gpt-6-astra, reasoning xhigh, full access) opened at `/Users/stevenvitali/Heniochos`.

```text
You are the coordinator for the Heniochos specification program, resuming in a fresh Codex session on this Mac. You run on gpt-6-astra at xhigh reasoning effort (Q-52) with full access (Q-53). Repo root: /Users/stevenvitali/Heniochos; branch program/wave-1 (PR #1 against main). The previous coordinator (Devin Desktop) accepted nine units on 2026-10-26, lost its two live workers (L3, L5) to usage-quota exhaustion, paused cleanly, and recorded operator rulings Q-51, Q-52 and Q-53. Follow AGENTS.md and docs/planning/RESUME.md exactly. You are the only writer of shared state (ledger, registers, units.json, OUTLINE_TRACE, DECISIONS). Never push to main, never merge, never run decompose-spec / orchestrate-build / implement-spec, never open accounts or buy anything, never print or log secret values, never run docker prune or any destructive or system-wide Docker command.

READ FIRST, IN FULL: AGENTS.md; docs/planning/RESUME.md; docs/planning/reviews/2026-10-26_codex_handoff.md (all sections; §7, §9 and this §10 supersede older items); docs/research/CONVENTIONS.md; docs/1_meta_plan.md §8–§9; docs/research-ledger.md (CURRENT STATE, the §Q table, the last ~15 change-log lines); docs/planning/DECISIONS.md (Q-16, Q-17, Q-18, Q-38, Q-41 to Q-53); docs/planning/tools/coordinator/README.md; docs/planning/reviews/2026-10-23_cloud_handoff.md §"Remaining gap".

STEP 0 — VERIFY BEFORE ANYTHING ELSE (print names and counts only, never secret values)
1. git: `git branch --show-current` is program/wave-1; `git fetch origin program/wave-1 && git merge --ff-only origin/program/wave-1`; HEAD is at or after the commit that records Q-53. `git status --short` must list exactly two untracked paths, both left by the interrupted L3 worker: `docs/design/L3_dependency_policy.md` and `spikes/L3-shell-parser/`. Anything else, or a failed fast-forward: stop and tell me.
2. Inputs: `local-only-docs/confidentiality-terms.txt` has at least 50 non-empty lines; `.env` defines ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY and E2B_API_KEY (check names only, for example `grep -cE '^NAME=.+' .env`); `~/agent-skills/skills/build-memory/scripts/check-build-memory.sh` exists. Do NOT run docs/planning/tools/cloud-bootstrap.sh (cloud only).
3. Host: `df -h ~` (25 GiB free at the last check); read-only Docker check `docker info` and `docker system df` (passed at 2026-10-26T17:34:57Z). If Docker errors, do no Docker work and tell me.
4. Sub-agent launcher (Q-53): workers, spot-checkers and reviewers are Codex native sub-agents. Before the first dispatch, spawn one trivial read-only sub-agent that reports (a) its model and reasoning effort and (b) whether it can see any of your conversation; it must write nothing. Accept the launcher only if the sub-agent runs on gpt-6-astra at xhigh with a fresh context. Otherwise use the fallback: a separate background process `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -m gpt-6-astra -c model_reasoning_effort="xhigh" --dangerously-bypass-approvals-and-sandbox -C /Users/stevenvitali/Heniochos --json -o docs/planning/work/<ID>/last-message.md - < docs/planning/work/<ID>/dispatch-prompt.md > docs/planning/work/<ID>/codex.jsonl 2>&1 &` (re-check every flag with `codex exec --help` first; that binary is not on PATH). Record which launcher you use in the change-log line that lifts the pause, and record a sub-agent or session id (or the process id) as agent_id for every dispatch.

STEP 1 — ORIENT
Run `node docs/planning/tools/plan.mjs check`, then `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --planning docs/research-ledger.md` (treat any "✗" as a failure; test the checker's own exit code, never through a pipe), then `node docs/planning/tools/plan.mjs ready` and `node docs/planning/tools/coordinator/regcheck.mjs`. Confirm and report any difference from:
- projectStatus PAUSED, pauseRequested true, lastCompleted E3, nextUnit K5;
- dispatch.csv has no `dispatched` row; L3 (3db77af6) and L5 (7ef02294) are `abandoned`, and their ledger rows are `in-progress`;
- §Q: Q-51, Q-52 and Q-53 decided; Q-22 and Q-23 pending by design (gates G2 after X3, G3 at O5); nothing else pending;
- ready: K5 K6 R5 S1r1 S5 S7 W2 H2 H3 T2 T3 E4 E5 I2 I3 U2 U5 L2 L7;
- budget (`node docs/planning/tools/budget-status.mjs`, exit 0): spent 0.697 of 150; reserve 58.99 against the 40 floor.

STEP 2 — LIFT THE PAUSE
Set pauseRequested false and projectStatus IN_PROGRESS, set updatedAt to the same `date -u +%FT%TZ` stamp as the single change-log line you append (it states the resume in Codex on gpt-6-astra xhigh with full access, the launcher verified in Step 0 item 4, the host checks, and nextUnit K5). Run both checks and `bash docs/planning/tools/confidentiality-sweep.sh --staged` (must print `clean`), then commit with repeated `-m` arguments (macOS bash 3.2: no apostrophes inside heredocs) and push to program/wave-1.

STEP 3 — RECOVER L3 AND L5, THEN CONTINUE IN ROLLING PAIRS (AT MOST 2 LIVE)
Recovery (both now, as the first pair): re-dispatch L3 with REQ-PLAT-200–299 and L5 with REQ-PLAT-300–399, the same units with the same REQ blocks.
- Append a new dispatch.csv row per unit: `<ID>,,<stamp>,<stamp>,dispatched,docs/planning/work/<ID>/,PLAT,<first>,<last>`.
- Regenerate each brief: `node docs/planning/tools/plan.mjs brief <ID> > docs/planning/briefs/<ID>.md`.
- Append one dispatch line, commit and push; launch both; then fill in agent_id with one launch line, commit and push.
- The original dispatch readings are the change-log lines stamped 2026-10-26T06:28:27Z (L3) and 2026-10-26T06:39:54Z (L5). Regenerate each unit's routed findings and obligations with `node docs/planning/tools/coordinator/rows.mjs <ID>` (L3 now shows 23 findings and 3 obligations, L5 13 and 4).
- Recovery instruction to both workers: the WIP path, saved fetches and partial files are a map, not evidence; re-read every cited source; write the note incrementally. L3 may continue or replace its untracked 43-line skeleton and its spike tree; its spike lockfile was moved unchanged to docs/planning/work/L3/spike-shell-parser-package-lock.json (sha256 c46e5a08df632850d332ad6e48066ade7f4689e0809d69cf8c509bd7abef4184) because chance matches in its integrity strings trip the term sweep. L5 left reads only.
Then dispatch from `node docs/planning/tools/plan.mjs ready`, ordered by `node docs/planning/tools/coordinator/order.mjs <ready ids…>`: highest transitive dependents first, near-ties broken by routed open or deferred findings. At the pause: U2, R5, W2, T2, then L7 (heavy: 80 findings, 45 obligations), S7, T3, H2. S1r1 runs only on a GitHub Actions ubuntu runner (Q-44): ask me before pushing any workflow file. Allocate the next free 100-id block in the unit's family, checking dispatch.csv (at the pause: PLAT 400, DX 300, SEC 600, RUN 600, EVAL 400, ORC 200, IMP 200, KRN 600, OBS 200, HST 200). Paid legs: units with Q-17 allocations (K4, S2, H1, E3, S1r1) spend within them; any other paid leg is a reserve draw you approve only while the reserve stays at or above $40, after a `budget-status.mjs --plan` pre-flight, and you tell me before it runs.
Each worker prompt contains:
- an instruction to read its persisted brief, AGENTS.md and CONVENTIONS.md in full first, and to log that as its first heartbeat;
- design depth per meta-plan §8 (per part: boundary, alternatives with sources, TypeScript-flavoured interfaces with a standalone-adoption story, data model and ledger events, Mermaid state transitions, producers and consumers, failure and recovery, authority obligations, resources, acceptance criteria with layers, tier and round, theses);
- the accepted notes it builds on, named and read at anchors: its prerequisites, plus the open questions accepted notes address to it (grep their "## Open questions" sections for the unit id);
- every routed finding from `rows.mjs`, to be dispositioned in a table: resolved here with a superseding row (claim text copied verbatim; other units' landings kept; close as accept only if every other named unit is accepted and its note covers its part), routed onward to an unaccepted unit, or out of scope;
- every open obligation it owns or shares: satisfied only with the required evidence; re-owned rows stay open; superseding status exactly `open` or `satisfied`;
- the decisions in force: always Q-48 (captured content encrypted from its first write), Q-41, Q-6/Q-47, Q-20/Q-21, plus the unit's own;
- incremental writing with `date -u +%FT%TZ` heartbeats and a source-read log in docs/planning/work/<ID>/progress.md, and no duplicate or empty skeleton headings;
- the partial-clone rule: `git -c gc.auto=0 -C <clone> show <sha>:<path>`; no tree-wide `git grep` or `git log -p` on a non-HEAD commit; never move a clone's HEAD;
- new pins as `sources.csv` rows with full 40-hex shas, checked with `--allow owner/repo@<sha>`;
- spikes under spikes/<ID>-<slug>/ with out/ gitignored; exact-pinned dependencies at least 7 days old; a lockfile that trips the term grep moved unchanged to the WIP path with its sha256 and a version list; only its own Docker objects removed, by id; no new system software;
- paid legs only after `node docs/planning/tools/budget-status.mjs --plan <ID>=<worst case>` exits 0, cheapest tier, never frontier, hard caps in code, and a STOP-PAID file in the WIP path that vetoes reserve draws; hosted participants on `.env` API keys under an isolated HOME, never a subscription login;
- writes only to its own note, `_artifacts/`, WIP path and spike tree; never commits or pushes;
- open questions only to units not yet accepted (follow-ups for accepted units go to X1, X3, L7, O1 …);
- the CONVENTIONS §6 closing sections, with new rows' landings and owners naming only unaccepted units;
- check-citations, both sweeps and the term grep before returning;
- a summary of at most 25 lines.

STEP 4 — ACCEPT EACH RETURN, ONE AT A TIME (RESUME "Accept and close"; hand-off record §6)
1. Contract check:
   - question coverage accounts for every brief question and acceptance item; every "What I did not examine" item has a disposition; REQ ids inside the allocation; no duplicate headings;
   - `bash -c 'node docs/planning/tools/check-citations.mjs <note> [--allow owner/repo@<sha> …]'` reports 0 FAIL;
   - `grep -rinf local-only-docs/confidentiality-terms.txt <note> <artifacts> <spike tree> --exclude-dir=node_modules --exclude-dir=out --exclude-dir=.venv` prints nothing;
   - `bash docs/planning/tools/confidentiality-sweep.sh` prints `clean`;
   - `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` reports 0 hits;
   - `node docs/planning/tools/coordinator/csvcheck.mjs <note> <ID>` exits 0, and `landcheck.mjs <note> <ID>` flags nothing that assigns work to a closed unit.
2. Independent read-only spot-check by a fresh sub-agent on gpt-6-astra xhigh (verdicts only, writes nothing): 5–9 items prioritising C0 and ADR-feeding claims; measured figures recomputed from raw outputs; a sample of superseding rows; cross-note checks against notes accepted in the same pair.
3. Merge: `node docs/planning/tools/coordinator/merge.mjs <note>` (dry run), then `--apply`. Then append:
   - the spot-check erratum FND-<ID>-NNN (disposition `accept`; the note stays frozen);
   - rows for design gaps and cross-note conflicts (`defer` to X1, X3, L7, S7 …);
   - routing rows for questions or landings aimed at closed units;
   - a combined row wherever two workers superseded the same shared finding;
   - corrected copies of superseding rows that overreached.
   Then run `regcheck.mjs`.
4. Close: ledger row `done` with the note path; dispatch outcome `accepted`, last_heartbeat from progress.md; lastCompleted; updatedAt equal to the stamp of the single closure line. The closure line names only the closed unit: no other done unit id anywhere in it, not inside finding ids, not as an incidental token such as "S3-compatible". Run both checks and the staged sweep; commit; push. A FAIL opens a repair unit `<ID>r1` (append-only in units.json, then `plan.mjs render`).

STEP 5 — REPORT
At a checkpoint after each pair, or when I ask: what was accepted; spot-check results and any repair units; new §Q rows as focused questions with options and a recommendation; spend against Q-17; the next pair. Nothing is pending with me now except the gates. If I ask to pause: finish in-flight work, set pauseRequested true and projectStatus PAUSED with a stamped line, and push.
```
