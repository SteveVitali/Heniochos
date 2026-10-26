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
