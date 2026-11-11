# Resume the Heniochos specification program

This runbook is for the research, design, synthesis and ratification program in `/Users/stevenvitali/Heniochos`. It does **not** authorize decomposition, implementation, paid spend beyond Q-17, new accounts, publication, or pushing to a remote.

**Operator-requested pause (2026-11-03).** Read `reviews/2026-11-03_pause_handoff.md` and use the matching prompt: `reviews/2026-11-03_claude_code_resume_prompt.txt` or `reviews/2026-11-03_codex_resume_prompt.txt`. It amends the model and launcher wording below for that session.

**Pause lifted (2026-11-04).** A fresh Claude Code session resumed the program under the 2026-11-04 Q-52/Q-53 addendum. Its launcher facts are in AGENTS.md (Pause lifted).

**Operator-requested pause (2026-11-04).** Resume in a fresh Codex session on GPT-6 Astra xhigh. Read `reviews/2026-11-04_pause_handoff.md`, then use `reviews/2026-11-04_codex_resume_prompt.txt`. That prompt amends the model and launcher wording above and below for that session.

**Next Devin handoff (2026-11-02).** The operator directed Claude Opus 5.5 xhigh for the next fresh Devin session and all its fresh workers/reviewers, per the Q-52/Q-53 addendum. This amends Codex-specific model/launcher wording below at that boundary. Read `reviews/2026-11-02_devin_handoff.md`; earlier accepted work stands.

**Current Codex direction (2026-11-05).** The pause is lifted. The operator amended Q-52/Q-53 to explicit GPT-6 Astra **High** for every fresh program context, superseding xhigh wording elsewhere in this runbook and the saved prompt. Verify native runtime metadata; use fresh native sub-agents with `fork_turns=none`. Higher efforts remain unused pending an explicitly settled exception. Recover the runner-only Linux completion as preparation only under the 2026-11-04 checkpoint; phase 2 still needs its own reviewed approval.

**Latest operator-requested pause (2026-11-05; 2026-11-05T17:03:54Z).** The program is PAUSED. The v6 runner-only Linux source candidate is frozen, statically checked and coordinator-hash-verified, but has not received independent v6 review or unit acceptance. Read `reviews/2026-11-05_pause_handoff.md`; the optional current prompt is `reviews/2026-11-05_codex_resume_prompt.txt`. Resume only on explicit operator instruction. Astra High remains current; no new scope or execution is approved.

**Devin resume (2026-11-09; 2026-11-09T16:29:54Z).** The pause is lifted in a fresh Devin session. By explicit operator exception for this session, the coordinator and every fresh context run on Claude Opus 5.5 XHigh, verified node by node in the Devin launcher record (AGENTS.md, Devin launcher). This amends the Astra and Codex launcher wording above and below for this session only. The next step is the independent read-only v6 source review of the Linux completion; phase 2 still needs technical admission, exact-commit review and separate approval.

**Latest operator-requested pause (2026-11-09; 2026-11-09T23:50:29Z).** The program is PAUSED. S1r1's second runner run is valid; its finalization draft has had a peer review (6/4/0) and awaits corrections, freeze, acceptance review and one focused close-or-third-run question. Read `reviews/2026-11-09_pause_handoff.md` and use `reviews/2026-11-09_resume_prompt.txt`.

**Claude Code resume (2026-11-10; 2026-11-10T05:42:34Z).** The same Devin session had already lifted that pause and frozen S1r1's finalization, then stopped on its usage quota. A fresh Claude Code session took over as the one coordinator on Claude Opus 5.5 xhigh, the operator's explicit choice, verified from its transcript. Next: S1r1's fresh acceptance review, then the close-or-third-run question. AGENTS.md (Claude Code resume, 2026-11-10) has the launcher facts.

**Latest operator-requested pause (2026-11-10; 2026-11-10T23:30:31Z).** The program is PAUSED after O3's acceptance, before O4. 89 of 92 units are done, and O4, O5 and O6 remain. No subagent is live, and every proposal is merged. Resume only on the operator's instruction with `docs/planning/reviews/2026-11-10_resume_prompt.txt`, after reading `docs/planning/reviews/2026-11-10_pause_handoff.md`. First settle O3's four recorded qualifications, then run O4, O5 (Q-23) and O6.

**In-session resume (2026-11-10; 2026-11-10T23:38:18Z).** The operator lifted that pause in the same Claude Code session, which continues on Claude Opus 5.5 xhigh. The handoff's remaining work applies.

**Program complete (2026-11-11; 2026-11-11T18:26:39Z).** O4, O4r1, O5 (Q-23, ratified) and O6 are accepted, and the ledger is frozen (`projectStatus: DONE`). There is nothing left to resume in this program. The next step, `decompose-spec` from `docs/decomposition-prompt.md`, needs the operator's separate authorization and runs in its own session.

## Orient (every session)

1. Read `AGENTS.md`, `docs/1_meta_plan.md`, `docs/research/CONVENTIONS.md`, `docs/research-ledger.md` (CURRENT STATE, §Q, change log) and `docs/planning/DECISIONS.md`. Do not load the whole `units.json` or every note into a worker.
2. Run from the repo root:

   ```sh
   node docs/planning/tools/plan.mjs check
   bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --planning docs/research-ledger.md
   node docs/planning/tools/plan.mjs ready
   ```

   Resolve every violation before advancing. Neither checker proves evidence quality or the meaning of an operator ruling.
3. Inspect `docs/planning/registers/dispatch.csv` for units still `dispatched`. For each, check its WIP path and output note:
   - an acceptable note → accept it;
   - otherwise, if no worker is still live → dispatch a recovery of the same unit.

   Never infer completion from a dispatch row or from an agent's summary.

## Dispatch a wave (coordinator only)

For each unit in `plan.mjs ready`, with **at most 2 live workers at a time** (Q-18 addendum, 2026-10-20). When a slot frees, run that unit's acceptance spot-check in the slot, then dispatch the next ready unit into it. Order dispatches so that units unblocking Q-21-independent wave-3 work go first.

1. **Allocate.** Append a `dispatch.csv` row: `unit_id,agent_id,started_at,last_heartbeat,outcome=dispatched,work_path=docs/planning/work/<ID>/,req_family,req_first,req_last`. Allocate the next free 100-id block in the unit's family (e.g. `POS,100,199` for the first P unit).
2. **Persist the brief:** `mkdir -p docs/planning/briefs docs/planning/work/<ID> && node docs/planning/tools/plan.mjs brief <ID> > docs/planning/briefs/<ID>.md`.
3. **One ledger write for the batch.** Set the rows to `in-progress`; set `projectStatus: IN_PROGRESS`; set `nextUnit` to the lowest-id unit still ready; set `updatedAt` from `date -u +%FT%TZ`; append one change-log line listing the dispatched units.
4. **Launch fresh-context workers in parallel**, each given only its persisted brief. Each worker:
   - follows `synthesize-spec mode=run` for exactly that unit;
   - may fan out read-only subagents as it sees fit (Q-18 addendum), passing them the standing rules and re-reading any subagent citation it relies on;
   - writes only its note, `_artifacts/`, its WIP path and, for a spike unit, its own `spikes/<ID>-<slug>/` tree;
   - ends the note with Question coverage, What I did not examine, Open questions, Spec requirements emitted and Proposed register entries;
   - for an audit of more than one project (Q-32): uses one read-only subagent per project, examines every applicable slice or marks it `partial(timebox: …)` with the files not read, uses `n/a` only for a slice that does not apply, and records actual minutes per slice. The coordinator restates this in the dispatch message.
     - A worker with only a sequential search helper meets the subagent rule with at least one read-only search pass per project. It writes each project's section to disk before starting the next (Q-32 addendum).
     - Boxes are caps, not targets (Q-33). `partial(timebox: …)` is used only when the slice's box was spent, as its minutes or file-read count must show. A slice stopped earlier is `partial(not read: <files>; deferred to <unit>)`.
5. **Spikes.** Before a paid leg runs, confirm Q-24 `provided: yes` and that `node docs/planning/tools/budget-status.mjs --plan <ID>=<worst case>` exits 0 (CONVENTIONS §9.4). Free or prepaid credit counts at list price (Q-26). Otherwise the leg is not run and becomes an observation obligation.

## Accept and close (one unit at a time)

1. **Contract.**
   - The Question coverage table accounts for every brief question, and every item in What I did not examine has a disposition.
   - Deliverables are present, unit acceptance is met, CONVENTIONS were followed, and REQ ids are inside the allocation.
   - No confidentiality breach: `grep -rinf local-only-docs/confidentiality-terms.txt <note> <artifacts>` must print nothing, and `bash docs/planning/tools/confidentiality-sweep.sh` must print `clean`. The term list is gitignored; never copy its terms into a committed file.
   - No secret: `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` reports 0 hits.
2. **Independent spot-check.** A separate fresh context on the program model (GPT-6 Astra Extra High per Q-52, which amends Q-38), with a read-only instruction, re-reads the cited sources for at least 3 claims or 20 % of findings (whichever is larger), prioritizing claims that feed C0 requirements or ADR candidates. A failure reopens the claim via a repair unit (`<ID>r1`, added to `units.json` and the ledger, append-only).
3. **Merge.** Apply the proposed register entries (sources, findings, observation obligations, resource log); add OL proposals to OUTLINE_TRACE (A1); add §Q rows for operator questions.
4. **Close.** Flip the row to `done` with the note path as evidence; set `lastCompleted: <ID>`; append a change-log line naming `<ID>`, stamped from `date -u` at that moment; update `nextUnit`. Set the `dispatch.csv` outcome to `accepted`.
5. **Validate.** Re-run `plan.mjs check` and the `--planning` check. Then run `plan.mjs render` if `units.json` changed.

Close parallel returns **sequentially**, each with its own stamped change-log line, so `lastCompleted` always names the newest done row (V14).

## Gates and operator questions

- **G1:** after P12 is accepted, present Q-21.
- **G2:** after X3 is accepted, present Q-22.
- **G3:** O5 presents Q-23.
- **Q-24:** credentials; ask once wave 1 is underway.

Present each as focused interactive questions: options, a recommendation, consequences, and the evidence that makes the question timely. Record answers in DECISIONS.md per its convention, then in the §Q decision cell. While a gate waits, keep dispatching independent ready units. Set `pauseRequested: true` only when the operator actually asks for a pause.

## Final sequence

O1 synthesize → O2 fresh-context lens reviews → O3 revise and disposition → O4 readiness audit (meta-plan §11) → O5 ratification (Q-23) → O6 `docs/decomposition-prompt.md`. Freeze the ledger (final change-log line, `projectStatus: DONE`) only after O6 is accepted. `decompose-spec` runs in a separate, explicitly authorized session.

## Never

- Edit generated files by hand (`WORK_UNITS.md`).
- Mark a row done without an accepted note.
- Run two workers on one unit.
- Write secrets anywhere.
- Commit proprietary prior-project references.
- Merge, push or publish without the operator's instruction.
