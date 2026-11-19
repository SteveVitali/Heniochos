# AGENTS.md — Heniochos

## Status

Spec ratified; the specification program is complete and its ledger is frozen (2026-11-11). The repository holds the research and design record and the canonical spec for **Heniochos**: an open-source, TypeScript-first agent platform built as a library of parts (harness, durable execution, sandboxing, one run ledger feeding tracing, evals and experiments, multi-agent orchestration, and hosting of third-party harnesses).

- **The spec:** `docs/2_canonical_spec.md`, ratified by the operator on 2026-11-11 (Q-23, with Q-63 to Q-74), SHA256 `778aeb29d5bc3da29f19dc82ef2b729029a5a2edb463cf0d8b2b2490062ee972`.
- **The hand-off:** `docs/decomposition-prompt.md`, which gives the exact `decompose-spec` run line and every constraint the decomposition must carry.

There is no product code yet. Do not write any, and do not run `decompose-spec`, `orchestrate-build`, `implement-spec` or `build-memory init`, until the operator authorizes the decomposition in a separate session.

## Start here

- **Program:** `docs/1_meta_plan.md`
- **Runbook:** `docs/planning/RESUME.md`
- **State:** `docs/research-ledger.md` (CURRENT STATE, §Q)
- **Contracts:** `docs/planning/units.json` (human view: `docs/planning/WORK_UNITS.md`, generated)
- **Inputs:** `docs/brief.md` (paraphrased, frozen) and `docs/0_landscape_and_scope.md`
- **Decisions:** `docs/planning/DECISIONS.md`
- **Note format:** `docs/research/CONVENTIONS.md`
- **Docs map with edit modes:** `docs/README.md`

## Commands

```sh
node docs/planning/tools/plan.mjs check     # structure, dependencies, decisions, trace, REQ ranges, spike cap
node docs/planning/tools/plan.mjs ready     # units dispatchable now
node docs/planning/tools/plan.mjs levels    # dependency levels (sub-waves)
node docs/planning/tools/plan.mjs brief ID  # bounded worker contract for one unit
node docs/planning/tools/plan.mjs render    # regenerate docs/planning/WORK_UNITS.md after editing units.json
bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --planning docs/research-ledger.md
grep -rinf local-only-docs/confidentiality-terms.txt $(git ls-files) || echo clean   # confidentiality sweep (tracked contents)
bash docs/planning/tools/confidentiality-sweep.sh [--staged]   # full-surface sweep: contents, paths, commit messages, refs; locations only
node --env-file=.env docs/planning/tools/secrets-sweep.mjs     # credential values and key patterns in committable files; names only
node docs/planning/tools/budget-status.mjs [--plan ID=USD]     # Q-17 spend against allocations and the $40 reserve floor
node docs/planning/tools/coordinator/{rows,order,csvcheck,landcheck,merge,regcheck}.mjs …   # coordinator helpers (see its README)
```

In the build worktree, with its own `.toolchain/pnpm/bin/pnpm`:

```sh
pnpm format                   # Prettier over every code file, at a width of 100
pnpm format:check             # the format gate: before every commit that changes code, and before any PR
pnpm lint                     # ESLint with typescript-eslint over every package, the tooling and the examples
pnpm lint:fix; pnpm format    # ESLint's automatic fixes, then the format again (lint:fix exits 1 while a finding remains)
```

## Rules

1. **Confidentiality.** `local-only-docs/` (gitignored) may be read for context. Never name, path, quote or cite the proprietary prior project it contains in any committed file. Generic lessons only, without attribution.
2. **Nothing cited that was not read.** Use the finding format, pins and evidence classes in CONVENTIONS.md.
3. **One coordinator writes shared state** (ledger, registers, units.json, OUTLINE_TRACE, DECISIONS). Workers execute one unit each, with at most 2 live at a time and free read-only fan-out (Q-18 addendum). They write only their note, its `_artifacts/`, their WIP path and, for a spike unit, its own `spikes/<UNIT>-<slug>/` tree.
4. **Spikes** are throwaway (`spikes/<UNIT>-<slug>/`), paid legs need Q-24 credentials, total paid spend is capped at about $150 (Q-17), and secrets never enter tracked files. Credentials live in the gitignored repo-root `.env` (names in `.env.example`; load with `node --env-file=.env …`). Never print or log their values.
5. **Stamps** come from `date -u +%FT%TZ` at the moment of writing. History is append-only: accepted notes are frozen and amended by dated addenda.
6. **Never** hand-edit generated files, run `decompose-spec`/`orchestrate-build`/`implement-spec`, push, publish, or open accounts or purchases without the operator's instruction.
7. **Code style.** `docs/contributing/style.md` is the guide.
   - `pnpm format:check` and `pnpm lint` pass before every commit that changes code, and before any PR. `pnpm lint` covers the whole tree: every package, the tooling and the examples. From T66 on, both are part of every ticket's final gate and of the coordinator's boundary.
   - The only ESLint directive allowed is `// eslint-disable-next-line <rule> -- <reason>`, never for the async and error-handling rules, and each one is listed in the PR body under `## Lint and format exceptions`.
   - The style config is `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `tooling/eslint/**`, `tooling/test/style-gate.test.mjs` and `tooling/test/eslint-rules.test.mjs`. A change that loosens it (a rule off or downgraded, a new ignore or override, a width change) needs the operator's own answer in GATE DECISIONS. A change that tightens it needs a contract that names it.

## Operational notes

- **Pushing (operator instruction, 2026-10-21).** The coordinator may commit and push incrementally to the rolling branch `program/wave-1` (PR #1 against `main` on the private repo). Never push to `main` and never merge without the operator. Run `bash docs/planning/tools/confidentiality-sweep.sh --staged` before each commit; before the first push of a new branch, also grep the full patch history and messages of the unpushed commits against the term list.
- **Partial clones.** The audit clones under `~/heniochos-audits/` are partial (`--filter=blob:none`). Tree-wide `git grep` or `git log -p` over a commit other than the checked-out HEAD lazily fetches many blobs and can start a background `gc`. Read baselines one file at a time with `git -c gc.auto=0 -C <clone> show <sha>:<path>`; this fetches only that blob into the object store and never moves HEAD or touches the working tree. Say this in worker and spot-check prompts.
- **Model (Q-52, amending Q-38).** Every program context runs on GPT-6 Astra at Extra High reasoning effort (from the Codex session, 2026-10-26; earlier units ran on Claude Opus 5.5 XHigh under Q-38). Launch each worker, spot-checker, reviewer and audit as a separate fresh context on that same model, never on a router-chosen or lower-tier model; give read-only subagents or processes an explicit read-only instruction. In Codex (Q-53) workers and spot-checkers are native sub-agents (fallback: a separate `codex exec -m gpt-6-astra -c model_reasoning_effort="xhigh"` process; the CLI is `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex`), and the coordinator and workers run with full access, bound by these rules: workers write only their own paths, never commit or push, never prune Docker, never print secrets.
- **Next Devin session (operator direction, 2026-11-02; Q-52/Q-53 addendum).** The next fresh Devin coordinator and every fresh program worker/reviewer/audit use Claude Opus 5.5 at xhigh in separate fresh contexts, with the actual launcher/model verified. This supersedes the Astra/Codex-specific clauses above for that session only; historical runtime and acceptance evidence remain unchanged. Full access remains rules-bound. Read `docs/planning/reviews/2026-11-02_devin_handoff.md`; no model-switch permission needs to be requested again.
- **Devin launcher (verified 2026-11-02).**
  - Launch program contexts as `subagent_general`, which inherits the parent model. `subagent_explore` and custom profiles without a `model:` field are router-selected, so never use them.
  - Verify each context from the launcher's own record. Open `~/.local/share/devin/cli/sessions.db` read-only (`file:…?mode=ro`), take `subagent_heads(session_id, agent_id) → chain_node_id`, and walk `message_nodes.parent_node_id`. Each assistant node's `chat_message.metadata.generation_model` must read `claude-opus-5-5-xhigh`. A subagent's self-report is not evidence: its prompt names no model.
  - Subagents cannot spawn subagents. The coordinator launches any read-only peer a worker requests, then resumes the worker with the peer's exact report.
- **Operator-requested pause (2026-11-03; Q-52/Q-53 pause addendum).** The program is PAUSED. Resume only from a fresh session started with the matching prompt:
  - Claude Code: `docs/planning/reviews/2026-11-03_claude_code_resume_prompt.txt`.
  - Codex: `docs/planning/reviews/2026-11-03_codex_resume_prompt.txt`.

  Read `docs/planning/reviews/2026-11-03_pause_handoff.md` first. Models by tool:
  - Claude Code: Claude Opus 5.5 xhigh, verified from `~/.claude/projects/-Users-stevenvitali-Heniochos/` transcripts. Each assistant entry's `message.model` and `effort` are recorded there, including subagents under `<session>/subagents/`.
  - Codex: GPT-6 Astra xhigh under Q-52/Q-53.
- **Pause lifted (2026-11-04; Q-52/Q-53 Claude Code resume addendum).** The operator resumed in a fresh local Claude Code session; the program is IN_PROGRESS.
  - Launch program contexts as Claude Code `general-purpose` subagents with explicit model `opus` and effort `xhigh`. Verify each from `~/.claude/projects/-Users-stevenvitali-Heniochos/<session>/subagents/agent-<id>.jsonl` (every assistant entry: `message.model` `claude-opus-5-5`, `effort` `xhigh`) and its `.meta.json` (`pickedEffortModel`).
  - Workers do not spawn agents or use WebFetch/WebSearch, which route page content through a model. The coordinator launches peers and resumes the worker with `SendMessage`. Save each final report byte-exact from the subagent transcript.
- **Operator-requested pause (2026-11-04; Q-52/Q-53 2026-11-04 pause addendum).** The program is PAUSED again. This supersedes the two bullets above for the next session. Resume only from a fresh Codex session started with `docs/planning/reviews/2026-11-04_codex_resume_prompt.txt`, after reading `docs/planning/reviews/2026-11-04_pause_handoff.md`. The model is GPT-6 Astra xhigh under Q-52/Q-53: native sub-agents with `fork_turns=none`, `codex exec` as the fallback, each verified from native runtime metadata.
- **Change-log wording.** The `--planning` freshness check (V14) treats the newest change-log line that names done unit ids as a closure. In a dispatch or ruling line, refer to other done units by subject, not by id. Never use short labels that look like unit ids (for example "C2/W2" for exact commits); the check reads them as ids.
- **Interrupts.** An operator message sent while the coordinator is blocked waiting on a worker can cancel every live subagent (this happened at 2026-10-21T18:28Z). Recover per meta-plan §9.4.
- **Commit messages.** macOS ships bash 3.2, which fails on an apostrophe inside `$(cat <<'EOF' … EOF)`. Use repeated `-m` arguments or avoid apostrophes.

- **Codex resume and effort amendment (2026-11-05; recorded 2026-11-05T15:06:39Z).** The operator lifted the pause and changed the default to GPT-6 Astra **High**, superseding the earlier xhigh requirement for fresh contexts. Coordinator, workers, peers, spot-checkers, reviewers and audits use explicit `gpt-6-astra` / `high`; native sub-agents use `fork_turns=none`. Verify model, effort, danger-full-access and approval never from native runtime metadata; stop and ask if unverifiable. Extra High and Ultra are not used without a settled exception. Historical evidence stays unchanged. The runner-only Linux recovery is preparation only until separate phase-2 approval; all other standing limits remain. See the 2026-11-05 Q-52/Q-53 addendum.

- **Operator-requested pause (2026-11-05; recorded 2026-11-05T17:03:54Z).** The program is PAUSED after the active runner-only Linux preparation worker finished and froze v6. Its independent reviewer was never started. Resume only on explicit operator instruction; first read `docs/planning/reviews/2026-11-05_pause_handoff.md` (optional fresh-Codex prompt: `docs/planning/reviews/2026-11-05_codex_resume_prompt.txt`). GPT-6 Astra **High** remains the explicit default under the latest Q-52/Q-53 amendment, with native verification; earlier xhigh wording is historical. No content acquisition, install, execution or phase-2 approval follows from the preparation checkpoint.

- **Devin resume (2026-11-09; recorded 2026-11-09T16:29:54Z).** The operator lifted the pause in a fresh Devin session. The program is IN_PROGRESS. For this session the coordinator and every fresh program context run on Claude Opus 5.5 **XHigh** (launcher slug `claude-opus-5-5-xhigh`) by explicit operator exception; see the 2026-11-09 Q-52/Q-53 addendum.
  - Launch only `subagent_general` and verify every assistant node of each context per "Devin launcher" above. Record each verified launch as JSON in `docs/planning/work/_coordinator/`.
  - Peers use the coordinator-mediated two-phase protocol: the worker returns PEER-READY, and the coordinator launches the peer and resumes the worker with the saved paths.
  - The S1r1 network rule is met only through shell curl GET, gh api GET, git ls-remote or npm view, never the model-mediated web tools.
  - The earlier Astra/Codex clauses are historical for this session.

- **Operator-requested pause (2026-11-09; recorded 2026-11-09T23:50:29Z).** The program is PAUSED, with S1r1 finalization after its internal peer. Resume only on the operator's instruction. Read `docs/planning/reviews/2026-11-09_pause_handoff.md` first and use `docs/planning/reviews/2026-11-09_resume_prompt.txt` for a fresh Devin or Claude Code session. The model and effort are as the operator states at resume (default Claude Opus 5.5 High), verified from that tool's runtime record. All three remote spike branches are consumed and are never pushed or re-created.

- **Claude Code resume (2026-11-10; recorded 2026-11-10T05:42:34Z).** The operator resumed in a fresh local Claude Code session with the saved 2026-11-09 prompt; the program is IN_PROGRESS. The Devin session that had resumed in place stopped on its usage quota after the S1r1 freeze. It must not act as coordinator while this session does.
  - The coordinator and every fresh program context run on Claude Opus 5.5 at **xhigh** by the operator's explicit choice (2026-11-10 Q-52/Q-53 Claude Code addendum).
  - Launch `general-purpose` subagents with explicit model `opus` and effort `xhigh`, hold-then-START. Verify each from `~/.claude/projects/-Users-stevenvitali-Heniochos/<session>/subagents/agent-<id>.jsonl` (every assistant entry `claude-opus-5-5`, `xhigh`) and its `.meta.json`.
  - Workers and reviewers do not spawn agents or use WebFetch/WebSearch. The coordinator mediates peers with SendMessage and saves each final report byte-exact from the transcript.

- **Operator-requested pause (2026-11-10; recorded 2026-11-10T23:30:31Z).** The program is PAUSED after O3's acceptance, before O4; no subagent is live. This supersedes the Claude Code resume bullet above for the next session.
  - Resume only on the operator's instruction. First read `docs/planning/reviews/2026-11-10_pause_handoff.md`, and use `docs/planning/reviews/2026-11-10_resume_prompt.txt` for a fresh Claude Code, Devin or Codex session.
  - The model and effort are as the operator states at resume (default Claude Opus 5.5 High), verified from that tool's runtime record.
  - Next: settle O3's four qualifications (the handoff recommends a small correction unit), then O4, O5 (Q-23) and O6. Never decompose or implement without separate authorization.

- **In-session resume (2026-11-10; recorded 2026-11-10T23:38:18Z).** The operator lifted the 2026-11-10 pause in the same Claude Code session; the program is IN_PROGRESS. The coordinator and every fresh program context stay on Claude Opus 5.5 at xhigh, held and verified as above. The saved resume prompt stays valid only for a later pause.

- **Program complete (2026-11-11; recorded 2026-11-11T18:26:39Z).** O6 is accepted and the research ledger is frozen at ratification, round 1 (`projectStatus: DONE`). Nothing in the specification program remains to resume.
  - The next step is to run `decompose-spec` from `docs/decomposition-prompt.md` (its run line is in §1). It runs only on the operator's separate authorization, in its own session, with the model and effort the operator names.
  - The standing limits still apply: no paid execution, accounts, publication, Docker repair, or push outside `program/wave-1`, without the operator's authority.

- **Build authorized (2026-11-11; recorded 2026-11-11T19:02:22Z).** The operator authorized decompose-spec, build-memory init, orchestrate-build and implement-spec in advance (Q-23 build-authorization addendum). The build runs from `docs/decomposition-prompt.md`, and its results go to the founding PR (#1) for the operator's review before any merge.
  - Paid jobs (Q-57, per gate, with a provider-side spend limit), runner pushes (Q-58), accounts, publication, Docker repair, merges and pushes other than to `program/wave-1` still each need their own release.
  - The specification program's ledger stays frozen; build state lives in the committed build memory.

- **Build paused for a Devin handoff (2026-11-15; recorded 2026-11-15T19:40:13Z).** The round-1 build is PAUSED at T46.
  - **Why.** The Claude Code coordinator's weekly model-usage limit ran out mid-ticket. The operator asked for a safe pause and a handoff to a fresh Devin session on Claude Opus 5.5 (1M) at xhigh.
  - **State.** T1–T45 and the inserts T10a, T34a and T37a have landed on `program/wave-1`. T46's uncommitted work is stashed in the build worktree, with a backup in `docs/planning/work/BUILD/paused/`.
  - **To resume.** Read `docs/planning/reviews/2026-11-15_build_pause_handoff.md` first, then start the new session with `docs/planning/reviews/2026-11-15_build_resume_prompt.txt`. Under Devin, verify every context with `docs/planning/work/BUILD/tools/dverify.mjs` (read-only `sessions.db`). Land each ticket with `land.sh` and `HARNESS=devin`.
  - **Limits.** All standing limits still apply, and nothing is merged.

- **Build resumed in Devin (2026-11-15; recorded 2026-11-15T19:52:50Z).** The operator resumed the round-1 build in a fresh Devin session with the saved 2026-11-15 resume prompt; the build is IN_PROGRESS at T46, and a `harness-switch` PHASE LOG entry records the operator's words.
  - The coordinator runs on `claude-opus-5-5-xhigh`, verified read-only from `~/.local/share/devin/cli/sessions.db` on every assistant node. The launcher record names no context window, so the 1M window is not separately verifiable there.
  - Every worker and reviewer is a fresh `subagent_general` context, held and verified with `docs/planning/work/BUILD/tools/dverify.mjs --expect claude-opus-5-5-xhigh` before START. Tickets land through `land.sh` with `HARNESS=devin`.
  - The authoritative state and procedures stay in `docs/planning/reviews/2026-11-15_build_pause_handoff.md`. All standing limits still apply, and nothing is merged.

- **Build paused for a fresh Claude Code session (2026-11-15; recorded 2026-11-15T20:32:56Z).** T46 has landed (`program/wave-1` = ef4bac3), and the build is PAUSED at the T46 boundary, before T47, at the operator's request. No subagent is live, and nothing is stashed or staged.
  - **To resume.** Read the addendum at the end of `docs/planning/reviews/2026-11-15_build_pause_handoff.md`, then start a fresh Claude Code session (not an earlier one) with `docs/planning/reviews/2026-11-15_build_resume_prompt_claude_code.txt`. The earlier `2026-11-15_build_resume_prompt.txt` is consumed. The Devin session that landed T46 does not act as coordinator again.
  - **Tools.** `vhold.sh` and `vsave.sh` now require `CC_SESSION`, the coordinator's own Claude Code session id. Land each ticket with `CC_SESSION=<id> bash land.sh …`.
  - **Limits.** All standing limits still apply, and nothing is merged.

- **Build resumed in a fresh Claude Code session (2026-11-15; recorded 2026-11-15T20:47:25Z).** The operator resumed the round-1 build at T47 in a fresh Claude Code session (`4a8458b2-ffe3-4b5d-8922-5b9ce31e1298`), not an earlier one, with `docs/planning/reviews/2026-11-15_build_resume_prompt_claude_code.txt`. The build is IN_PROGRESS, and a `harness-switch` PHASE LOG entry quotes the operator's words.
  - **Coordinator runtime.** It was verified from its own transcript as `claude-opus-5-5` at effort `xhigh`. The session opened at `high`: its first 28 entries, all read-only, read `high`. The coordinator stopped and reported this. The operator then switched the effort and wrote "Switched effort to xhigh. Proceed". Every entry from 20:45:58Z on reads `xhigh` (`docs/planning/work/_coordinator/2026-11-15-build-resume-claude-code-coordinator.json`).
  - **Workers and reviewers.** Each is a fresh `general-purpose` subagent with model `opus` and effort `xhigh`, held and then started. Each is verified with `CC_SESSION=4a8458b2-ffe3-4b5d-8922-5b9ce31e1298` `vhold.sh` before START and `vsave.sh` at landing.
  - **Other sessions.** A second fresh session, `9b432ee3…`, also holds the resume marker. It stopped at 20:43:31Z after read-only calls, and it does not act as coordinator.
  - **State and procedures.** They stay in `docs/planning/reviews/2026-11-15_build_pause_handoff.md` and its 2026-11-15T20:32:56Z addendum. All standing limits still apply, and nothing is merged.

## Build memory

This repo uses committed build memory (agent-skills `build-memory` v2). If you are running a
build ticket, read these first:

- **`docs/tickets/DEFERRALS.md` — read it first, every run.** It is the append-only ledger of
  owed work. If your ticket (or a landed prerequisite) unblocks an `OPEN` row, closing it is
  part of your run. Never delete a row; a deferral not in the file did not happen. *(Critical
  Gotcha: skipping this is how obligations silently vanish between sessions.)*
- **`docs/tickets/00_MANIFEST.md`** — the ticket chain: the authoritative order, the four
  build rules, the requirement-ID index. A human can drive the chain from it alone.
- **`docs/build/LEDGER.md`** — the machine state (`nextTicket`, `chainTip`, gate decisions).
  `orchestrate-build` and `drive-build.sh` parse it.
- **`docs/build/`** — the record of what happened: `runs/<ID>.md` (per-ticket run ledgers),
  `pr/<ID>.md` (PR bodies), `BUILD_INDEX.md` (one row per landed ticket), `readouts/` (gates).
- **`docs/adr/`** — decision records; `README.md` is generated (`build-memory adr-index`) —
  never hand-edit it.

Rules that hold across the build: contracts and history are **append-only** (amend by adding a
dated note or a new ADR, never by rewriting a landed file); PRs **stack** (each ticket forks
from the previous ticket's branch); a **gate is a pause, not a block**; **secrets never** enter
any ledger (record `provided: yes/no`); every date comes from `date -u`. Validate with
`bash <skills>/build-memory/scripts/check-build-memory.sh .`, and before a closeout commit with
`check-build-memory.sh . --staged` (history mode: protected records only gain lines, at their ends).
