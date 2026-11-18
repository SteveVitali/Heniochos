# Round-1 build: pause handoff (2026-11-15)

Recorded 2026-11-15T19:38:07Z by the coordinator, a Claude Code session on Claude Opus 5.5 at xhigh.

**Mode:** frozen once committed; corrections are dated addenda at the end.

## Why the build is paused

The T46 worker stopped mid-ticket when the account's weekly model-usage limit ran out; it resets 2026-11-18 at 09:00 UTC. The operator then asked the coordinator, in these words: "Resume, finish in progress work, and find a safe place to pause. Then carefully draft a prompt for me to use to safely and robustly bootstrap all the relevant context from this session into a fresh Devin session running Opus 5.5 1M on xhigh effort and resume exactly where we left off and finish the work. Write this prompt out for me so I can just copy/paste directly into a new Devin session, and then pause again" (Claude Code session, 2026-11-15).

So this pause also hands the coordinator role to a fresh Devin session. The next session records a `harness-switch` PHASE LOG entry with those words when it resumes.

## Where the build stands

- **Landed and pushed.** T1 to T45 have landed, together with three run-time inserts: T10a (generated types name the registered sources they contain), T34a (documents-yaml cases independent of machine load) and T37a (bounded test parallelism). `program/wave-1` (the founding PR #1) carries all of them and this pause commit. `origin/main` is unchanged at 24af3c2, and PR #1 is the only open PR.
- **The ledger.** `docs/build/LEDGER.md` reads `projectStatus: PAUSED`, `pauseRequested: true`, `lastCompleted: T45`, `nextTicket: T46` and `chainTip: stevenvitali/heniochos-spec1-t45`. OPEN FINDINGS holds one watched item (a Node v26.13.0 `tsc` exit hang, seen once), and the rest are closed.
- **T46 (the sandbox core) is in progress and not committed.**
  - Its work is staged in a git stash in the build worktree: `stash@{0}`, "T46 WIP at pause 2026-11-15", made on branch `stevenvitali/heniochos-spec1-t46`.
  - A byte-exact backup is at `docs/planning/work/BUILD/paused/T46-wip.patch`: 250,306 bytes, a staged-only diff with no untracked files.
  - The stash includes the worker's run ledger, `docs/build/runs/T46.md`. Its Progress section says phases 0 to 4 and the on-disk self-review are done. The gap walk, the final verification (`pnpm typecheck`, `pnpm test:matrix`, `pnpm lv11`), the two commits and the 6.5 close remain.
  - The branch `stevenvitali/heniochos-spec1-t46` has no commits of its own.

## The build worktree and its branches

- **The worktree.** `/Users/stevenvitali/Heniochos-heniochos-spec1`. At the pause it is checked out on `stevenvitali/heniochos-spec1-t45`, and it is clean.
- **The chain.** Each ticket's branch is `stevenvitali/heniochos-spec1-<id lower-case>`, forked from the previous ticket's branch. The chain branches stay local. The only push is a fast-forward of `program/wave-1` at a ticket boundary.
- **The verified toolchain.** It is under the worktree's `.toolchain/`: Node 24.22.2 and 26.13.0, pnpm 10.32.1 and Rust 1.99.1. Always run `.toolchain/pnpm/bin/pnpm`, never Homebrew's pnpm.

## The coordinator's working files

These are gitignored and local to this machine.

- **`docs/planning/work/BUILD/`:**
  - `worker-prompt.md`: the binding worker prompt for Claude Code (SHA256 42e28ae9…2f0c).
  - `worker-prompt-devin.md`: the same prompt for a Devin launcher (SHA256 8965e7fb…08c4). START names `<HARNESS_MODEL>`.
  - `chain-notes.md`: the facts every worker reads. Update it after each landing.
  - `coordinator-followups.md`: the coordinator's open items.
  - `returns/`: each worker's final report, saved byte-exact.
  - `inserts/`: the drafts and reviews of the run-time inserts.
  - `manifest/`: `gen.sh` plus `extensions.json`. The manifest is regenerated only through these, never edited by hand.
  - `paused/`: the T46 backup.
- **`docs/planning/work/BUILD/tools/`:**
  - `land.sh <ID> <agentId> <prev tip>`: the whole boundary. It runs `boundary.sh`, which covers the report save, the ledger, index, validator and history checks, CI, the typecheck and disk. It runs `push-boundary.sh` only if the boundary passes. Never pipe either one's output before checking its exit status.
  - `boundary.sh` and `push-boundary.sh`: the two halves.
  - `vhold.sh` and `vsave.sh`: Claude Code transcript checks.
  - `dverify.mjs`: the Devin check. It reads `sessions.db` read-only and walks every assistant node's `generation_model`. With `--report` it saves the final message byte-exact. It was tested on 2026-11-15 against a recorded 2026-11-09 Devin launch: 109 assistant nodes, all `claude-opus-5-5-xhigh`.
  - Under Devin, run `land.sh` with `HARNESS=devin DEVIN_SESSION=<coordinator session id> EXPECT_MODEL=<verified generation_model>`.

## How a ticket runs

1. **Launch a fresh worker with a hold prompt.** It must reply exactly `WAITING_FOR_VERIFIED_START` and call no tool. Under Devin, launch it as `subagent_general` only; it inherits the coordinator's model.
2. **Verify it from the launcher's own record.** Every assistant node must be on the coordinator's verified model, with zero tool calls.
3. **Send START.** It gives the binding prompt's path and SHA256, the chain notes' path and SHA256, the ticket's contract path, `base_branch` (the chain tip, with its sha), `branch_name`, both spec pins, and the ticket-specific rules from the chain notes and DEFERRALS. Grep for every declaration you cite, because START notes have been wrong before.
4. **When the worker returns `TICKET-DONE`:**
   - check anything risky it reports, in the code itself;
   - run `land.sh`;
   - record findings: OPEN FINDINGS in the ledger, owners for REC.2 in the follow-ups;
   - update the chain notes, then dispatch the next ticket.
5. **When it returns `TICKET-BLOCKED`,** decide whether the block is the operator's (a gate, a licence review, a ruling) or something the build can fix. Ask the operator only for what is genuinely theirs.

Run-time inserts go through a scoped decompose-spec `mode=extend`, as T10a, T34a and T37a did. Draft the contract under `inserts/<ID>/`, review it with a held, verified read-only reviewer until `REVIEW CLEAN`, and commit the contract, the reviews, the manifest regenerated through `gen.sh`, an OPEN FINDINGS line and an `inserted` PHASE LOG entry.

## Standing limits (the operator's, verbatim)

- "no paid execution, acquisition, installs, accounts, Docker repair or prune, publication, main push or merge, retry, or branch re-creation without my explicit authority." Project dependency installs inside the build worktree are covered by the build authorization, as recorded in DECISIONS (the Q-23 build-authorization addendum).
- "One coordinator writes shared state. Workers write only their own paths and never commit or push." (In the build, workers commit only on their own ticket branch, per the binding prompt.)
- "Use actual date -u stamps, and keep accepted history append-only."
- "Write one-line change-log entries with no labels that look like unit ids."
- "Never hand-edit generated files. No proprietary prior-project references."
- "Use repeated -m commit arguments (bash 3.2)."
- "Run the staged confidentiality sweep and the secrets sweep before every commit; push only to program/wave-1."
- "Do not stop at a checkpoint once resumed; pause only when I ask or at a real pending gate."
- "Network for S1r1 work goes only through shell curl GET, gh api GET, git ls-remote or npm view, never model-mediated web tools."
- "Do not send me messages while you are blocked on a foreground subagent."
- Never open `.env` or `local-only-docs/` except through the sweeps. Never print a secret, or a digest, digest prefix or byte length of a local-only file, and never run `hash-local-inputs.sh`.
- The governing request: "Ok, I authohrize all of this in advance. Proceed. At the end we should update the founding PR for the code repo and I'll review before we merge". At the end, update PR #1's description for the operator's review. Never merge.

## The road ahead

- **T46 to T99.** These are ordinary offline tickets, run in the loop. The coordinator's checks before T64 and its other open items are listed in `coordinator-followups.md`.
- **The first real stop: the paid GATE-LIVE-0 legs (T100 onward).** Before them, ask the operator in one batch for HUMAN-H1 (the budget, already in RETURN PASS), HUMAN-H2 (the provider-side spend limit), HUMAN-H7 (any cell beyond the cap) and HUMAN-H3 (the GATE-LIVE-0 release). Never start a paid leg without those releases (Q-57, per gate).
- **GATE-G1 is an operator disposition.** Stop there.
- **At the end of the round,** update PR #1's description and summary for review. That summary must mention:
  - the size overruns;
  - the three inserts;
  - the T30 boundary correction (a failed typecheck was pushed, then fixed by an appended commit);
  - the disk and swap incidents;
  - the open REC.2 items in the follow-ups.

## Machine notes

- **Disk.** The disk filled four times during this build, mostly through macOS swap and other projects' temporary folders. Since T37a, the build's own test runs no longer grow swap. `boundary.sh` prints the free space. Stop and ask the operator below 5 GiB. Only a restart clears swap.
- **Workers.** Each worker uses about 400–700k tokens. A ticket takes 45–75 minutes, and a full matrix run takes several minutes.

## Addendum (2026-11-15T20:32:56Z): T46 landed under Devin; paused again for a fresh Claude Code session

Recorded by the Devin coordinator, session `mutual-pluto`, on `claude-opus-5-5-xhigh`.

- **What the Devin session did.**
  - It resumed from the saved prompt at 19:50Z and verified itself from `sessions.db`: all 12 of its assistant nodes so far read `claude-opus-5-5-xhigh`. The record names no context window.
  - It recorded the harness switch in 0fd3ddb and restored T46's staged work onto that tip, byte-identical to the backup patch.
  - It finished T46 with one fresh `subagent_general` worker, `20c56827`, whose 112 assistant nodes all read `claude-opus-5-5-xhigh`.
  - That worker re-verified the first context's work and fixed three defects before committing. The credential matcher can no longer be dodged by how a path is spelled. `checkProbe` now refuses a failed dimension whose prerequisite is not on REQ-SEC-101's list. The real-process test spawner now checks for an abort that has already happened.
  - It closed T46 in ce7ec0a and ef4bac3. `land.sh` passed and pushed `program/wave-1` = ef4bac3.
  - The restore consumed the T46 stash. The backup patch stays in `docs/planning/work/BUILD/paused/`.
- **Why it paused again.** While the T46 worker ran, the operator wrote three messages in the Devin session (received 2026-11-15T20:25:07Z). Verbatim:
  - "Continue the work that is in progress and when you're able, come to a safe pause point. Then I want you to write out complete robust resume prompt for our old claude session so it can pick up where you left off"
  - "Minor amendment. We're going to bootstrap context and resume from a totally fresh Claude Code session, not the one we were in earlier. Not sure if that changes the substance of the reesume prompt you're drafting, but FYI"
  - "check progress"

  The T46 boundary is that safe pause point.
- **Where the build stands.**
  - The ledger reads PAUSED, `pauseRequested: true`, `lastCompleted: T46`, `nextTicket: T47` and `chainTip: stevenvitali/heniochos-spec1-t46`.
  - `harness:` still reads `devin/claude-opus-5-5-xhigh`; the next session records the switch back.
  - No subagent is live. Nothing is stashed or staged, and no T47 branch exists.
- **How to resume.** Start a fresh Claude Code session with `docs/planning/reviews/2026-11-15_build_resume_prompt_claude_code.txt`. The earlier prompt beside this file, `2026-11-15_build_resume_prompt.txt`, is consumed and is never run again: its restore step has nothing left to restore.
- **Tool change.** `vhold.sh` and `vsave.sh` now require `CC_SESSION`, the coordinator's own Claude Code session id; before, they hard-coded the first Claude Code session's folder. `boundary.sh` and `land.sh` pass it through, so under Claude Code run `CC_SESSION=<id> bash land.sh <ID> <agentId> <prev tip sha>`.
- **The other Claude Code sessions.** The operator opened the transcripts `26b926d1…` (the first coordinator) and `4686cd35…` around 20:07Z. Neither made a tool call after 19:50Z, and neither acts as coordinator while the fresh session does.
- **Records.** These are in `docs/planning/work/_coordinator/`:
  - `2026-11-15-build-resume-coordinator.json` (this session's verification);
  - `2026-11-15-T46-resume-hold.txt` and `2026-11-15-T46-resume-start.txt`;
  - `2026-11-15-T46-resume-worker-launch.json`.

  The T46 report is `docs/planning/work/BUILD/returns/T46.md`.
- **PR #1.** Its description was rewritten at this pause as a review summary. Nothing is merged.
