# Pause handoff — Heniochos specification program

Recorded: 2026-11-03T00:52:48Z. This is an **operator-requested pause** and recovery checkpoint, not an acceptance of the unfinished unit. The operator asked the coordinator to wrap up in-progress work, come to a clean pause, and write separate exact resume prompts for a fresh **Claude Code** session and a fresh **Codex** session. The two prompts are `2026-11-03_claude_code_resume_prompt.txt` and `2026-11-03_codex_resume_prompt.txt`, both in this directory. The pause ruling is recorded in DECISIONS, in the dated Q-52/Q-53 addendum of 2026-11-03.

## 1. Authority and branch

- **Repository:** `/Users/stevenvitali/Heniochos`.
- **Branch:** **program/wave-1**, which is private PR #1 against `main`: https://github.com/SteveVitali/Heniochos/pull/1.
- **Last commit:** the pause commit is the last commit pushed by the Devin coordinator. Verify HEAD and origin when you resume. Later legitimate progress takes precedence over this snapshot. Never reset to this checkpoint, and never repeat an accepted closure.
- **What the coordinator may do:** commit and push incrementally to program/wave-1, after the staged full-surface confidentiality sweep, the secrets sweep and the other required checks.
- **What nobody may do:** push to `main`, merge, publish, buy anything or open accounts, decompose, implement product code, print secrets or proprietary terms, or prune or repair Docker.
- **Program rules:**
  - One coordinator writes all shared state.
  - At most two unit workers or reviewers are live at once. Read-only fan-out is allowed.
  - Workers write only their note, its artifacts, their WIP path and any authorized spike path. Workers never commit or push.
  - Full access stays bound by these rules.
- **What does not travel:** gitignored WIP under `docs/planning/work/`, `.env`, the private term list and the audit clones exist only on this Mac. A cloud session would not have them. Never run the cloud bootstrap on this Mac.

## 2. State to verify

- **Units:** 90 in total — **81 done, 7 open, 2 in progress**. In progress means S1r1 (idle) and X5 (interrupted at this pause). Open means X4 and O1 through O6.
- **CURRENT STATE:** projectStatus **PAUSED**, pauseRequested **true**, lastCompleted **X3**, nextUnit **X5**, blockedOn "(nothing)", round 1.
  - Starting a fresh session with one of the two prompts is the operator's instruction to resume. The new coordinator sets projectStatus IN_PROGRESS and pauseRequested false, with a stamped change-log line.
- **Gates:**
  - **G2 / Q-22 is decided.** Option A was chosen on all eleven items; see DECISIONS Q-22 "G2 ruling" and the §Q cells for Q-3, Q-6, Q-8, Q-9 and Q-22.
  - **Q-23** stays pending until O5.
  - **The S1r1 Linux inventory workflow has no operator approval.**
- **Spend:** the recorded paid subtotal is **USD 0.6984160222 of 150**, leaving a reserve of **USD 58.9920819778** above the 40 floor. Native inference is unknown and unmetered; never record it as zero. No paid test ran in this session. STOP-PAID files remain in every WIP.
- **Register row counts at the pause** (historical row counts, not unique current IDs): sources 1373, findings 3013, observations 836, resources 312, dispatch 101.

Run `node docs/planning/tools/plan.mjs check`, `plan.mjs ready`, the build-memory `--planning` check, `coordinator/regcheck.mjs` and `budget-status.mjs`. Check that the private term file exists with at least 50 non-empty lines, and that `.env` holds the four expected key names (ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY, E2B_API_KEY). Report names and counts only. Docker stays held after the daemon HTTP 500 error; no repair, install or prune is authorized.

## 3. Accepted in the Devin session (2026-11-02T17:11Z – pause); do not redo

| Unit | Closure | Independent review | Record |
|---|---|---|---|
| X2 Cross-system scenario walks | `152a69c` | 13 PASS / 3 PARTIAL / 0 FAIL, accepted with qualifications (FND-X2-014; FND-X2-013 qualified) | `reviews/2026-11-02_X2_acceptance.md` |
| X3 Architecture convergence | `bd50613` | initial **5 / 5 / 2 FAIL** retained (`reviews/2026-11-02_X3_acceptance_readout_failure.md`); accepted *qualified by* X3r1 | `reviews/2026-11-02_X3r1_acceptance.md` |
| X3r1 Readout repair | `bd50613` | 5 PASS / 4 PARTIAL / 0 FAIL, accepted with qualifications (FND-X3r1-010) | `reviews/2026-11-02_X3r1_acceptance.md` |
| Q-22 (G2) | `98324fd` | option A on all eleven items, each with its stated conditions | DECISIONS Q-22 |

**How the qualified acceptance was merged.** First, X3r1's own rows were merged. Then X3's proposed rows were merged verbatim: +33 sources, +495 findings, +99 observations and +4 resources. After those, X3r1's coordinator-only qualification rows were appended (23 findings and 3 observations), followed by one coordinator qualification on FND-X3-001 and the deferred peer and reviewer inference rows.

**The corrected G2 readout.** It is X3r1 §4, which supersedes X3 §15. The interpretation finding FND-X3r1-003 maps the parent anchors and option letters, and reads "after independent X3 acceptance" as meaning after both acceptances. Q-22-dependent rows that say "recommended (Q22-x option A), pending operator" now resolve to A. That resolution is recorded in DECISIONS.

**Launcher evidence.** Every Devin program context in this session was a `subagent_general` subagent, verified from the launcher record: the `generation_model` field of `~/.local/share/devin/cli/sessions.db` read `claude-opus-5-5-xhigh`. This applies to the probe, the workers, the peers and the reviewers. The record is at `work/_coordinator/*-runtime.json`; the ID list is in the ledger change log.

## 4. X5 — recover it on the same block, REQ-ARCH-1100–1199

**The unit.** Risk register and landscape delta refresh.
- Primary note: `docs/research/X5_risks_landscape_delta.md`
- Artifacts: `docs/research/X5_artifacts/`
- WIP: `docs/planning/work/X5/`
- Dispatched at 2026-11-03T00:06:53Z as Devin worker **360b8309** (claude-opus-5-5-xhigh).
- Inputs: 415 routed findings, 34 observations, 28 accepted-note question groups.

**What the pause stopped.** The Devin worker returned **PEER-READY** at its last durable node, 2026-11-03T00:51:55Z. It produced a complete Phase-1 candidate:
- the note, `docs/research/X5_risks_landscape_delta.md` (2,245,276 bytes, SHA256 `dc92a4ea36df996e450dc26b1970cb57b718c0c379abe9f60a597c73770af077`; most of its size is CSV blocks);
- `docs/research/X5_artifacts/`, with 8 CSV/TSV files and a README;
- the peer request, `docs/planning/work/X5/peer-request.md` (SHA256 `88bb77d76927a03b8bfdd476e05e556e004d353de8589f582a5be87c36c727e6`), with 10 focus areas and 18 hash-bound targets.

The worker reports that the candidate passed its own pre-freeze checks: csvcheck, landcheck, prefix, check-citations 0 FAIL, term, confidentiality and secrets. **The coordinator has not verified those checks.** The **internal peer was not run**. There is **no freeze and no final manifest**.

**What the worker reports the candidate contains.** None of this is verified:
- 199 dispositioned delta rows: 87 from the A2 manifest, 19 from standards probes and 93 register pins.
- A 16-risk register.
- 81 discovered-project rows and 57 load-bearing-claim rows.
- 447 superseding rows: 415 findings and 34 observations.
- New rows FND-X5-001…016, OBS-X5-001 and SRC-X5-001…060; requirements REQ-ARCH-1100…1110.
- Two proposed §Q rows:
  - X5-Q1: how to obtain macOS 15/26/27 evidence for the Q-43 re-check;
  - X5-Q2: whether to propose an OTel cost attribute upstream.
- Four observations it says are satisfied: OBS-L1-004, OBS-P9-004, OBS-P11-003 and OBS-P8-005.

**Before any merge, every claimed satisfaction needs independent verification that its exact `required_evidence` was actually met.** Further cautions:
- New-pin code was read through `gh api` contents paths, which `check-citations` cannot resolve against a clone.
- Landscape facts are time-sensitive. They were read 2026-11-03T00:07Z–00:51Z, and the release-age floor dates are relative, for example "Langfuse v4.72.0 clears 2026-11-05" and "Node v26 LTS clears 2026-11-04". A recovery worker must re-fetch with fresh stamps and recompute every floor and age against the resume date. It must not reuse the old reads as evidence.

**Preservation.** The exact bytes at the pause are archived at `docs/planning/work/_coordinator/X5-paused-20261103T005226Z/`, with `work/_coordinator/X5-pause-checkpoint.json` holding the paths, sizes and SHA256s. The dispatch row is marked **abandoned (paused)** at its last durable heartbeat. Worker inference is recorded once as not-measured. Do not duplicate that row.

**Status of the draft.** No X5 proposal is merged, no requirement is accepted, and no final manifest or freeze exists. The candidate is an **unaccepted draft**. Do not commit it as a completed return, and do not infer anything from its VERIFIED labels.

**Recovery procedure** (the same pattern as this session's X2 recovery):
1. Prove that no old writer is live. The Devin worker cannot be resumed from Claude Code or Codex. Confirm that its files have not changed since the archive checkpoint.
2. Preserve the old WIP. Write new heartbeats and reads to `recovery-progress.md` and `recovery-source-read-log.*`.
3. Append a new X5 dispatch row on the **same 1100–1199 block**, carrying the actual fresh worker ID and the stamps. Keep the ledger row in progress. Do not run `allocate_unit.py X5`: it rejects an existing dispatch row, and recovery is deliberate.
4. Regenerate the brief. Re-run `node docs/planning/tools/coordinator/rows.mjs X5` and compare the output byte for byte with `docs/planning/work/X5/routed-at-dispatch.txt`. If anything advanced, refresh the at-dispatch JSON files.
5. Write the active recovery prompt. Start from the archived `docs/planning/work/X5/dispatch-prompt.md`, which already carries the X5 scope, the read-only network boundary, context discipline and the two-phase peer/freeze protocol. Replace only the Devin launcher and model wording with the new tool's wording. Add a recovery section covering: the unaccepted draft, the historical WIP left intact, the need to reread every source, and the fact that new pins become proposed rows.
6. The fresh worker rereads every source it cites. It may continue or revise the draft. Read-only network reads are allowed only as the prompt specifies.
7. The worker then runs: the internal peer, a final source-read index, the freeze, and `docs/research/X5_artifacts/final-manifest.json`.
8. The coordinator verifies the manifest and snapshots the frozen return. It then launches a **separate fresh read-only acceptance review**, covering nine substantive groups and at least 20 percent of material findings, with primary sources reread.
9. A FAIL opens a genuine repair unit (X5r1). An interruption or capacity error alone does not.

## 5. After X5 — remaining sequence

1. **X4 (tier ladder and live-verified core plan)** depends on **S1r1**. The S1r1 Linux inventory workflow has **no operator approval**.
   - Once no independent ready work remains (after X5 closes), present the exact approval packet as one focused question: `work/_coordinator/S1r1-inventory-approval.md` and `S1r1-inventory-exact-review.json`.
   - The packet covers:
     - private branch `codex/spike-s1r1-inventory`;
     - source C `be5caae64037bbefdda68ce3fc298c7a1d927502` and workflow W `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd`;
     - worktree `/Users/stevenvitali/heniochos-worktrees/s1r1-inventory`;
     - one Ubuntu 24.04 job, a five-minute timeout, attempt 1 only, at most 1 MiB of artifact kept seven days, and a USD 0.10 planning allowance;
     - inventory only.
   - Only after explicit approval: recheck that the remote branch is absent, Actions usage, pricing, the exact C/W commits, the budget preflight and the sweeps; release STOP-PAID for inventory only; then restore it. There is no automatic retry, and phase 2 needs a separate approval.
   - The phase-2 v4 source checkpoint (`ca2204d`, 7 PASS / 2 PARTIAL / 0 FAIL) is unexecuted and unadmitted.
   - If the operator declines, record it in DECISIONS. Ask how to treat X4's S1r1 dependency (an operator ruling under meta-plan §9.5 is required to drop a dependency). Do not drop it on your own judgment.
2. **X4.** It must re-present **Q-50** (the build-round budget, deferred to X4) with its C1 live plan, and Q-51 if a second backend is needed. It consumes the 99 open observations and the G2 conditions.
3. **O1 → O2 → O3 → O4 → O5 (Q-23 ratification) → O6** (decomposition hand-off prompt only). After O6 is accepted, freeze the ledger. `decompose-spec` runs only in a separately authorized session.

## 6. Tooling and cautions

**Official helpers.** `docs/planning/tools/coordinator/` (rows, order, csvcheck, landcheck, merge, regcheck); read its README. Also `plan.mjs`, `check-citations.mjs`, `confidentiality-sweep.sh`, `secrets-sweep.mjs`, `budget-status.mjs` and `delta-check.mjs`.

**Gitignored `_coordinator` convenience scripts.** Inspect each one before use.
- `refresh_next.py` and `allocate_unit.py` were patched in this session to treat X5 like X1–X3, so that routed inputs live in WIP files instead of inline. Backups are `*.bak-20261103`.
- `allocate_unit.py` refuses units that already have a dispatch row.
- Never rerun one-shot acceptance or merge helpers, or frozen worker builders.

**Merging pitfalls**
- `merge.mjs --apply` appends a note's CSV blocks verbatim. Run it exactly once per acceptance; check `grep -c` before re-running after any error. This session hit a Python f-string apostrophe error after a successful merge, and recovery meant re-running only the remaining steps.
- Qualification rows from a repair unit are appended only after the parent's rows merge.

**Ledger rules**
- Close units one at a time, each with its own stamped change-log line naming only that unit.
- Do not name other done units' IDs (including inside finding IDs such as `FND-X3r1-…`) in a closure line; use subjects. V14 freshness treats the newest line naming done IDs as a closure.
- `units.json` uses one-space indentation and no EOF newline. Run `plan.mjs render` after any change.
- Every stamp comes from `date -u +%FT%TZ` at the moment of writing.
- macOS bash 3.2 fails on an apostrophe inside `$(cat <<'EOF' … EOF)`, so use repeated `-m` arguments for commit messages.

**Large notes.** The X3 note is about 2.4 MB because of its CSV blocks. Read prose in bounded ranges and parse CSV mechanically.

**Audit clones.** They are partial (`--filter=blob:none`). For any non-HEAD read, use `git -c gc.auto=0 -C <clone> show <full-sha>:<path>` one file at a time. Never grep or `log -p` tree-wide off HEAD, never move HEAD, and never run `git status` on a shared clone.

**Peers and reviewers.** Each must be a separate fresh context. Capture each one's final report byte-exact from the tool's own record when possible. Peers are critique only, never acceptance.

**Per-tool facts**
- **Devin:** `subagent_general` inherits the parent model, and subagents cannot nest, so the coordinator launched each worker's requested peer itself.
- **Claude Code:** the transcript JSONL under `~/.claude/projects/-Users-stevenvitali-Heniochos/` records `message.model` and `effort` per assistant entry. Subagent transcripts are under `<session>/subagents/agent-*.jsonl`, with `meta.json` beside them. This was checked on this Mac on 2026-11-03 against an older session: `claude-opus-5-5`, `xhigh`, sidechain entries included.
- **Codex:** `~/.codex/config.toml` sets `model = "gpt-6-astra"` and `model_reasoning_effort = "xhigh"`. The CLI is `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex`. Native sub-agents expose runtime metadata (model, effort, sandbox, approval), as in the Q-53 ruling.

This handoff authorizes no spend, no architectural decision beyond the recorded G2 ruling, and no Linux-workflow action. Revalidate live state, recover X5, and continue through the existing gates.
