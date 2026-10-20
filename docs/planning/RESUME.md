# Resume the Heniochos specification program

This runbook is for the research, design, synthesis and ratification program in `/Users/stevenvitali/Heniochos`. It does **not** authorize decomposition, implementation, paid spend beyond Q-17, new accounts, publication, or pushing to a remote.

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

For each unit in `plan.mjs ready`, up to about 6–8 at once:

1. **Allocate.** Append a `dispatch.csv` row: `unit_id,agent_id,started_at,last_heartbeat,outcome=dispatched,work_path=docs/planning/work/<ID>/,req_family,req_first,req_last`. Allocate the next free 100-id block in the unit's family (e.g. `POS,100,199` for the first P unit).
2. **Persist the brief:** `mkdir -p docs/planning/briefs docs/planning/work/<ID> && node docs/planning/tools/plan.mjs brief <ID> > docs/planning/briefs/<ID>.md`.
3. **One ledger write for the batch.** Set the rows to `in-progress`; set `projectStatus: IN_PROGRESS`; set `nextUnit` to the lowest-id unit still ready; set `updatedAt` from `date -u +%FT%TZ`; append one change-log line listing the dispatched units.
4. **Launch fresh-context workers in parallel**, each given only its persisted brief. Each worker:
   - follows `synthesize-spec mode=run` for exactly that unit;
   - may fan out read-only subagents;
   - writes only its note, `_artifacts/` and its WIP path;
   - ends the note with Open questions, Spec requirements emitted and Proposed register entries.
5. **Spikes.** Before a paid leg runs, confirm Q-24 `provided: yes` and that cumulative `resource-log.csv` spend plus the planned spend stays within $150. Otherwise the leg is not run and becomes an observation obligation.

## Accept and close (one unit at a time)

1. **Contract.** Questions answered, deliverables present, unit acceptance met, CONVENTIONS followed, REQ ids inside the allocation, and no confidentiality breach: `grep -rinf local-only-docs/confidentiality-terms.txt <note> <artifacts>` must print nothing. The term list is gitignored; never copy its terms into a committed file.
2. **Independent spot-check.** A separate fresh context re-reads the cited sources for at least 3 claims or 20 % of findings (whichever is larger), prioritizing claims that feed C0 requirements or ADR candidates. A failure reopens the claim via a repair unit (`<ID>r1`, added to `units.json` and the ledger, append-only).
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
