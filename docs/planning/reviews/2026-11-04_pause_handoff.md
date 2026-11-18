# Pause handoff — Heniochos specification program (2026-11-04)

Recorded: 2026-11-04T09:08:05Z. This is an **operator-requested pause** and the recovery checkpoint for the next session. It is not an acceptance of any unfinished unit. The operator asked the Claude Code coordinator three things:
- wrap up the work in flight;
- pause the run safely;
- provide an exact bootstrap and resume prompt for a completely fresh **Codex** session on **GPT-6 Astra Extra High**.

The prompt is `2026-11-04_codex_resume_prompt.txt` in this directory. The ruling is the 2026-11-04 pause addendum to Q-52/Q-53 in DECISIONS.

## 1. Authority and branch

- **Repository:** `/Users/stevenvitali/Heniochos`.
- **Branch:** **program/wave-1**, which is private PR #1 against `main` (https://github.com/SteveVitali/Heniochos/pull/1).
- **Last commit:** the pause commit, "Pause the program and record the Codex resume prompt", whose parent is `cf9697f`. Verify HEAD and origin when you resume. Later legitimate progress takes precedence over this snapshot. Never reset to it, and never repeat an accepted closure.
- **The coordinator may** commit and push incrementally to program/wave-1, after the staged full-surface confidentiality sweep, the secrets sweep and the other required checks.
- **Nobody may** push to `main`, merge, publish, buy anything, open accounts, decompose, implement product code, print secrets or proprietary terms, or prune or repair Docker.
- **Program rules:** one coordinator writes all shared state. At most two unit workers or reviewers are live at once, and read-only fan-out is allowed on the same verified model. Workers write only their own paths and never commit or push. Full access stays bound by these rules.
- **What does not travel:** gitignored WIP under `docs/planning/work/`, `.env`, the private term list and the audit clones exist only on this Mac.

## 2. State to verify

- **Units:** 90 in total. 82 done, 7 open (X4 and O1–O6), 1 in progress (S1r1, which is idle with its recovery prepared but not launched).
- **CURRENT STATE:**
  - projectStatus **PAUSED**, pauseRequested **true**;
  - lastCompleted **X5**, nextUnit **X4**;
  - blockedOn "(nothing) — X4 waits on S1r1; its phase-1 inventory ran; phase 2 needs a reviewed proposal and separate operator approval";
  - round 1.
- **Gates:**
  - Q-22 (G2) is decided, with option A on all eleven items.
  - Q-54 and Q-55 were decided this session (both option A).
  - Q-23 stays pending until O5.
  - **Phase 2 of the runner-only Linux completion has no operator approval.**
- **Spend:** the recorded paid subtotal is **USD 0.7044183637 of 150**, leaving a reserve of **USD 58.9920819778** above the 40 floor. S1r1 has spent USD 0.0060023415 of its USD 1 allocation. Native inference is unknown and unmetered; never record it as zero.
- **STOP-PAID:** present in 40 WIP directories, including S1r1 and X5. Older WIPs predate the practice. S1r1's STOP-PAID SHA256 is `bb0adeb670f7de36f03c5bf756d9ebd284e129976082086569e744a1902cc0ce`.
- **Register row counts at the pause:** sources 1427, findings 3449, observations 871, resources 321, dispatch 102.
- **Checks:** `plan.mjs check` (55 Q rows, 0 violations), `plan.mjs ready` (no unit is ready), the build-memory `--planning` check, `coordinator/regcheck.mjs` and `budget-status.mjs` were all clean at the pause.
- **Private inputs:** the term file has 50 non-empty lines, and `.env` holds four key names (ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY, E2B_API_KEY). Report names and counts only.
- **Remote branches:** program/wave-1 is at the pause commit. The throwaway branch `codex/spike-s1r1-inventory` sits at W `eefb7dfb76ec61c06759ef8f2c7752bf5eb5e9cd`. Leave it in place. Never push to it again, delete it or recreate it. It never merges.

## 3. Done in the Claude Code session (2026-11-04T05:53Z – pause); do not redo

| Item | Closure | Review | Record |
|---|---|---|---|
| Pause lifted; resume direction recorded | `66c6c30` | — | ledger; DECISIONS Q-52/Q-53 2026-11-04 resume addendum |
| X5 risk register and landscape delta refresh, recovered on REQ-ARCH-1100–1199 | `f555de9` | 7 PASS / 5 PARTIAL / 0 FAIL, accepted with qualifications (FND-X5-018) | `2026-11-04_X5_acceptance.md` |
| Q-54 (macOS evidence) and Q-55 (OTel cost attribute): both option A | `cf9697f` | — | DECISIONS Q-54, Q-55 |
| Q-44 addendum: one runner inventory run approved and executed | `cf9697f` | coordinator record | `2026-11-04_S1r1_inventory_run.md` |

**Launcher evidence.** Every program context in this session was a Claude Code `general-purpose` subagent, launched with explicit model `opus` and effort `xhigh`. Each was verified from its own transcript under `~/.claude/projects/-Users-stevenvitali-Heniochos/fbdbc5d6-fd33-4f5e-b99f-08b24778c5f6/subagents/`, where every assistant entry reads `claude-opus-5-5` and `xhigh`:

| Context | Agent | Assistant entries |
|---|---|---|
| Probe | `acc72c2144b9d2824` | 4 |
| X5 recovery worker | `a097f1ad478c7bead` | 526 |
| Read-only peer | `a33d0a3e04bcaa937` | 277 |
| Read-only reviewer | `a3a34332d0231db57` | 373 |

The runtime records are in `work/_coordinator/X5-*runtime*.json` and `X5-claude-code-launcher-probe.json`. All four had finished before the pause, and none is resumable from Codex. This historical metadata is not rewritten.

**X5 qualifications that later units carry** (FND-X5-018, and the superseding rows on FND-X5-004, -005 and -008 and OBS-002):
- O1's pre-drafting delta must fetch the changelogs of the 49 moved A2-manifest rows and 69 register-pin rows that were dispositioned no impact without a changelog read.
- Bun's release notes were never read. X4 checks Bun 1.4.4's security fixes and L1 conditions (c) and (g).
- macOS 15, 26 and 27 all predate S1 and Q-43. Only 27.2 is later.
- The AI SDK release count is 15, not 17.
- The non-specific keyed-row text is disregarded at synthesis.

**The inventory run.**
- Run 41803735747, attempt 1, ran 08:59:22Z–08:59:36Z.
- The inventory ran to completion and exited 97, a typed incomplete inventory with its facts retained. There were two causes: bubblewrap, socat and ripgrep are absent on image `20261026.354.1`, and `ldd` returned 1 on nine static objects.
- Kernel `7.0.0-1017-azure`. Landlock is in the LSM list. `apparmor_restrict_unprivileged_userns=1`.
- STOP-PAID was released only for that run (08:59:11Z) and restored at 09:00:44Z. No retry.
- Cost: USD 0.0060023415 at list price, cash 0.
- The artifact expires on GitHub at **2026-11-11T08:59:31Z**. The durable copy is in `docs/planning/work/S1r1/inventory-run-41803735747/` (`inventory.json` SHA256 `3eaac7db82def11f05d6b855fa8394c8ae7b623560b87ed183fa51b93aaf1b03`, with a verified hash chain).
- Coordinator records: `work/_coordinator/S1r1-inventory-run-record.json` and `S1r1-inventory-release.json`.

## 4. S1r1: recovery prepared, not launched

**Why it is next.** X4 depends on S1r1, and the only remaining S1r1 path is an inventory-informed phase-2 measurement. Phase 2 needs a reviewed proposal and a **separate operator approval**. The earlier Codex worker `01a1995f-b2b1-71e2-b2ab-799273ffcddc` (gpt-6-astra xhigh) last heartbeated at 2026-11-02T02:48:29Z. Its dispatch row is now **abandoned**; do not duplicate that row.

**Prepared at the pause** (verify each before use):
- **Preservation archive** `work/_coordinator/S1r1-preserved-20261104T090508Z/`, with checkpoint `work/_coordinator/S1r1-recovery-checkpoint.json` (SHA256 `d50e3e511ca96bd7dd5c8a5ce6f7a81c07f560e7ce7dcd9214506b8f1f1df074`). It covers 52 files: the WIP, the note, its artifacts and the spike tree. The live files must match it.
- **Refreshed inputs,** written after the archive and outside it:

  | File | SHA256 | Notes |
  |---|---|---|
  | `work/S1r1/routed-at-recovery.txt` | `0cb329c4cb51eb747e88e9e49367c16b3e723d456d613b3de44d5d8d8d6145e2` | 10 findings, 5 obligations; OBS-S6-002 is new |
  | `work/S1r1/findings-at-recovery.json` | `28f06bc021ad784832f26bf3a789df1f261727636c20a7fc1b8bd245cfe37f25` | |
  | `work/S1r1/observation-obligations-at-recovery.json` | `f59cdba6c0c5efc1d99633a84fb48a2096fca398c084dcecc2204f15adfb8788` | |
  | `docs/planning/briefs/S1r1.md` and its WIP copy `brief-at-recovery.md` | `9ccdd3a4cce7184345406d0387846f04a8e8a77786a58f7d6583a284af4e4078` | the only change since dispatch is the Q-44 addendum |

  Re-run `rows.mjs S1r1` and `plan.mjs brief S1r1` and compare them byte for byte. If anything advanced, refresh.
- **Draft recovery section** `work/_coordinator/S1r1-recovery-section-draft.md` (SHA256 `78389de92d499a42ecfed0ac535fb582613564d08947aba31b28052921c316a8`). It is binding content for the active prompt. The base prompt is the archived `work/S1r1/dispatch-prompt.md` (SHA256 `f50c3c62a3d362370f6f975d3b718b0dbcd0c26da61bb6a93b5ae4ec0724b1bf`), which is already in Codex/Astra wording. The draft sets these terms:
  - **Scope:** phase-2 preparation v5 only, with no execution;
  - **Historical WIP:** left intact, with new work in `recovery-*` files and `recovery/`;
  - **Frozen bytes:** previously reviewed bytes, `inventory.py` and the fixtures are preserved;
  - **Network:** a read-only boundary, with no package, archive or binary downloads;
  - **Return token:** READY_FOR_PHASE2_SOURCE_REVIEW_V5, with a frozen checkpoint.

**Recovery procedure:**
1. Prove that no old writer is live. Confirm that the archive and the live files still match.
2. Append a new S1r1 dispatch row on **REQ-SEC-900–999**, carrying the actual fresh worker ID and the stamps. Keep the ledger row in progress. Do not run `allocate_unit.py S1r1`: it refuses a unit that already has a dispatch row.
3. Write the active prompt by appending the draft section to the archived prompt, then save it as a new WIP file. Never overwrite `dispatch-prompt.md`. Launch the worker and verify its runtime metadata.
4. On the READY return:
   - verify the v5 checkpoint;
   - run a fresh read-only independent source review (at least nine groups, primary sources reread);
   - only if that review supports admission, create commit C (source) and commit W (workflow only, checkout pinned to C) in a fresh worktree, `/Users/stevenvitali/heniochos-worktrees/s1r1-linux`, on `codex/spike-s1r1-linux`;
   - run an exact-commit review;
   - then present **one focused phase-2 approval question**: exact branch and commits, one job, its timeout, the artifact cap and retention, a fresh ceiling within the remaining USD 0.9939976585, what it measures, and no retry.
5. Only on explicit approval:
   - recheck that the remote branch is absent, the pricing, C/W, the budget preflight (`--plan S1r1=<ceiling>`), and the sweeps over the unpushed patch history;
   - release STOP-PAID for phase 2 only;
   - push once, retrieve and verify the artifact, restore STOP-PAID, and log the list-price cost. No retry.

   If the operator declines, record that in DECISIONS and ask how to treat X4's S1r1 dependency. Dropping it needs an operator ruling under meta-plan §9.5.
6. The S1r1 worker then completes its measurement sheets and note. Then run the internal peer, the freeze and `final-manifest.json`, and a fresh acceptance review (at least nine groups, at least 20 percent of material findings). Merge once, then close S1r1 with a closure line naming only S1r1.

## 5. After S1r1 — remaining sequence

1. **X4 (tier ladder and live-verified core plan).**
   - It must re-present **Q-50** (the build-round budget, deferred to X4) with its C1 live plan, and Q-51 if a second backend is needed.
   - It consumes:
     - the open observations;
     - the G2 conditions (OBS-R6-002, OBS-S7-004, OBS-S4-004/OBS-L6-002, OBS-X3-002, OBS-I1-002, OBS-R2-001/002, and the Q22-1 Linux condition);
     - X5's routed duties (the Bun notes, the macOS probe host per Q-54, the H1 adapter re-pin, the inngest-js licence and sandbox surface);
     - the Q22-6 construction.
2. **O1 → O2 → O3 → O4 → O5 (Q-23 ratification) → O6** (the decomposition hand-off prompt only).
   - O1 repeats the landscape delta immediately before drafting (OBS-002), including the changelog leg.
   - After O6 is accepted, freeze the ledger. `decompose-spec` runs only in a separately authorized session.

## 6. Tooling and cautions

- **Official helpers:**
  - `docs/planning/tools/coordinator/` (rows, order, csvcheck, landcheck, merge, regcheck); read its README;
  - `plan.mjs`, `check-citations.mjs`, `confidentiality-sweep.sh`, `secrets-sweep.mjs`, `budget-status.mjs` and `delta-check.mjs`.
- **Worker-owned tools.** `work/X5/recovery/tools/prefixcheck.mjs <note>` checks superseding rows against the current last rows. It is read-only and needs the note path as an argument.
- **Merging.** `merge.mjs --apply` runs exactly once per acceptance. Check `grep -c` before re-running after any error. Qualification rows are appended only after the unit's own rows merge.
- **Ledger.**
  - Close units one at a time, each with its own stamped change-log line naming only that unit.
  - Name other done units by subject, not by ID; that includes IDs inside finding IDs (V14).
  - `units.json` uses one-space indentation and no EOF newline; render WORK_UNITS after a change.
  - Every stamp comes from `date -u +%FT%TZ`.
  - Use repeated `-m` arguments for commit messages.
- **Evidence boundary.** Worker web reads use plain `curl -sSL` GET, saved with a stamp and SHA256, or `gh api` GET, `git ls-remote` and `npm view`. Model-mediated fetch or search tools are not evidence and are not used.
- **Large notes.** X3 and X5 are each about 2.3–2.4 MB, mostly CSV blocks. Read prose in bounded ranges and parse CSV mechanically.
- **Audit clones.** They are partial clones. Read any non-HEAD file with `git -c gc.auto=0 -C <clone> show <full-sha>:<path>`, one file at a time. Never grep or `log -p` off HEAD tree-wide, and never fetch, move HEAD or run `git status` in a shared clone.
- **Peers and reviewers.** Each is a separate fresh context. Capture each one's final report byte-exact from the tool's own record. Peers are critique only, never acceptance.
- **Codex facts, checked at the pause (2026-11-04, before 09:08:05Z).** `~/.codex/config.toml` sets `model = "gpt-6-astra"` and `model_reasoning_effort = "xhigh"`. The CLI is `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex`, version 0.164.0-alpha.11.1. Native sub-agents expose runtime metadata (model, effort, sandbox, approval), per the Q-53 ruling; earlier records are in `docs/planning/work/*/native-runtime.json`. The fallback is `codex exec -m gpt-6-astra -c model_reasoning_effort="xhigh"`, with its prompt and log in the WIP.

This handoff authorizes no spend, no phase-2 run, and no decision beyond the recorded rulings. Revalidate live state, recover S1r1, and continue through the existing gates.
