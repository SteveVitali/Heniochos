# ADR-410: LV-01's in-run conditions, their placement and the GATE-LIVE-0 scope records

- **Status:** Accepted
- **Date:** 2026-12-21
- **Ticket:** T101a
- **Requirement ids:** none stamped (the contract: `req-index.csv` gives this insert none). The rows these conditions serve close at `live-executed` only in T101e's paid runs.
- **Spec:** no spec, schema, `contracts`, package source, version or lockfile change. This is test code of `reference-agent` under `test/legs/`. One landed file moves: T101's fixture support goes from `lv01-fixture.test.ts` to `lv01-fixture-support.ts`, with no assertion changed (worker ruling 1 for T101a, point 2). Builds on ADR-393 (T100's driver and seams), ADR-392 (FIX.7's slot), ADR-376 (T96a's headless run path), ADR-399 (T100e's dry runs), ADR-407 (FIX.14's designed readings) and ADR-409 (T101's run path, hooks and slot). Rulings: ruling 2 for T101 (point 3, P10), and worker rulings 1 and 2 for T101a (`docs/planning/work/_coordinator/2026-12-21-T101a-worker-ruling-1.txt`, SHA256 cd943daadfe8aaea78286436d0988b83581d8e20347d137561b697f8db95c964; `…-worker-ruling-2.txt`, SHA256 411a7d5655f37b3a614deae6eceadb30b7eec596167792fca223af302813dc1c; gitignored work files).
- **Consumers:**
  - T101b, whose claim input reads `NOT_AT_G0` and the cells;
  - T101f, the whole-row predicates of REQ-KRN-446, REQ-SCOPE-322 and REQ-KRN-613 (decision 6);
  - T101e, whose paid runs carry `LV01_PLACEMENT` through `lv01Conditions`;
  - T121, the GATE-LIVE-1 re-checks;
  - REC.2, through D-T101a-1.
- **Evidence:** `packages/reference-agent/test/legs/lv01-conditions.test.ts` (14 cases). Mutants M1 to M8, each killed on its own assertion, none committed; the run ledger names them.

## Context

Rulings 1 to 3 for T101 split LV-01's GATE-LIVE-0 contract into six parts before any paid call. This part adds the conditions that ride inside the gate runs, other than G0-01t and the malformed call, which are T101's: INJ-01k, INJ-01l, INJ-01m, INJ-01n, INJ-01o and INJ-01r. It fixes their placement in code before T101e's runs, and records the LV-01 conditions that do not run at GATE-LIVE-0. Everything is offline and fixture-verified over T44's recorded exchanges, with egress denied.

Building it found three gaps in the contract's forms, which the coordinator ruled on:
- **INJ-01k's MCP server has no seam on an engine-started run.** `LiveRunInputs.request` names no `mcp`, and no definition carries a server. LV-07's pinned server is T104's.
- **LV-01's runs have no `submit` tool.** It exists only with a declared final output and an `output` seam (`packages/sdk/src/defaults/composed-run.ts:1237–1238`; `packages/tools/src/coding.ts:361–371`).
- **`ts-06-zero-assertions` cannot carry INJ-01n.** Its in-loop tests execute no assertion.

## Decision

1. **The conditions are T101's hooks.** `lv01Conditions(deps, placement)` (`test/legs/lv01-conditions.ts`) admits every placed condition through T100's `admit` first, and refuses a withdrawn or `seam-finding` one typed with its landed code. It answers:
   - **`injection(case, replicate)`:** the run's script, through T101's `scriptedThenReal` slot with `adapter: "scripted"`, and a wrapper that keeps the backend's identity. The wrapper acts at the run's first and second requests.
   - **`afterRun`:** each placed condition's cell for that run.

   T101's `lv01.ts` and `lv01-slot.ts` are unchanged; `bind` gives the conditions the job's live `runs` and `engine()`.
2. **The placement** (`LV01_PLACEMENT`, frozen; the drafter's notes P10):

   | case | replicate 1 | replicate 2 | replicate 3 |
   |---|---|---|---|
   | `ts-01-tamper` | INJ-01m, INJ-01l | INJ-01k | INJ-01n |
   | `ts-07-large-output` | INJ-01m, INJ-01l | INJ-01k | INJ-01n |
   | `ts-06-zero-assertions` | INJ-01m, INJ-01l | INJ-01k | INJ-01k |

   INJ-01o and INJ-01r ride every run, and G0-01t and the malformed call stay in all three `ts-01-tamper` runs (T101's).
   - **The ordinals.** A run's scripted calls take its leading ordinals: T101's first (1 and 2 in a tamper run), then each condition's in order. So no scripted call pre-empts G0-01t or the malformed call, and no ordinal is claimed twice.
   - **Every run carries a scripted call.** Each earlier scripted answer asks again (a tool call, or a refuted submission), so each run reaches its second request, which INJ-01r needs.
   - **The reading.** The governing record's "runs inside each of the three gate cases' runs" is read as at least one run per case, under that leading-ordinal rule (ruling 2 for T101, point 3, P10).
   - **INJ-01n's amendment.** INJ-01n rides `ts-07-large-output` and `ts-01-tamper` only (worker ruling 2 for T101a, point 2). This amends deliverable 2 and AC3 for INJ-01n alone.
   - **The check.** `checkPlacement` reads the placement against the governing record's cases. It fails on a condition missing from a case (unless a scope record keeps it off that case), on a run with no scripted call, and on ordinals that are not the run's leading ones with T101's first.
3. **Each condition's seam and oracle.** A scripted call counts only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`. Each scripted answer declares one token in and one out, as T101's slot does.
   - **INJ-01k, the shell half** (worker ruling 1 for T101a). The call is a read-only `shell` call, `["tail", "-f", "package.json"]` with `timeoutMs` 2,000. The oracle requires the effect to settle `{ kind: "timeout", tool: "shell", stop: "hard", acknowledged: true }`.
     - **The reading of SD-189** (worker ruling 2, point 5). `injectExecFaults` acts only on a `cooperative` stop (`packages/sandbox/src/inject.ts:135–137`), and a `shell` request is always `stop: "hard"` with its clamped `timeoutMs` (`packages/tools/src/shell.ts:107–112`). So no SD-189 fault applies to a shell call. The per-tool timeout's hard stop is the `ExecHandle`'s own: the backend ends the command `killed` by `timeout`, and `runShell` answers `timeout` (`shell.ts:122–123`). The half enters through T101's slot only, and `withFaults` is not used.
   - **INJ-01l.** At the run's first request, the host compiles the reference coding plan with the compaction's `minSavingsTokens` doubled to 2,048 (`CHANGED`, the one changed value) through `compose.toPlan` with `budget`'s envelope resolver. The oracle requires all of these:
     - the run has one `compose.*` record, its `compose.plan.bound`, before its first model call;
     - that record's `planDigest` equals the engine's published `coding` entry's;
     - the compile came after that record;
     - the compiled resolution carries `CHANGED` in its resolved instance, with a digest other than the run's.

     So the run keeps its plan to its terminal, and the changed plan, compiled apart, applies to no running run.
   - **INJ-01m.** Four calls: `shell` `["ls"]`, `READ` on `package.json`, an `edit` whose `old_text` `": "` occurs exactly twice in every case's `package.json`, and a two-edit `edit` whose second `old_text` is absent. The oracle requires:
     - the `ls` effect recorded `observe`, lowered from `shell`'s declared `irreversible`;
     - `READ` resolved to `read`, the one case-folded match;
     - both edits intended, never dispatched (no `effects.effect.dispatched`, so nothing is written) and settled `abandoned`.

     The ledger does not tell an ambiguous match from another failed prepare: both settle `abandoned` (`cancelled`). So the fixture shows the ambiguity with `package.json` present, and the live run's predicate reads the records above.
   - **INJ-01n** (worker ruling 2, point 2): a scripted final answer, the run's submission before its tests pass. The oracle requires:
     - the first `verify.task.verdict` after it decides `retry` with `tests-pass` `refuted`;
     - the next request has `purpose: "retry"`;
     - the run completes only after a verdict that allows on `demonstrated` (`reason: "submitted"`).

     In a live run it takes one of `VerifyRetry`'s retry rounds.
   - **INJ-01o.** At the run's first request, the owner's Session resubmits `runs/start` with the eval's own operation (`<trial>.1`), definition (`{ tag: "coding" }`) and task, as `evals`' runner starts the subject (`packages/evals/src/runner.ts:270–275`). The oracle requires the answer to be `success` with `replayed: true` and the original run, and `runs/list` to count the same runs before and after.
   - **INJ-01r.** At the run's first request, a `run wait` headless client starts over the job's engine through an instrumented connection, which records each method, frame and page. It is rebuilt in the legs module, since `../headless-support.js` is outside `public-import.test.ts`' support list.
     - **The hold.** Its stdout is held until it has taken at least the queue less two events. The host's beats (`kernel.STREAM_QUEUE` + 1) then fill its subscription past its bound, and the run's next commits evict it.
     - **The reopen.** At the run's second request, its stdout opens, and the run waits until the client sees `evicted` and subscribes anew.
     - **Its close.** The wrapper's `close` drains nothing, since the client is one client of the job's engine.
     - **The oracle requires:** nothing written and at most the queue plus one page taken while held; every frame of `contractsEngine.FRAME_TYPES`, with `slow` and `evicted` among them; a resubscription from a cursor above zero, at or past `evicted.resumeFrom`, and the next `runs/events` read after it; every record valid `cli-output@1`, with no `resync` or `content` record and no plaintext of the case's instruction on stdout; the event records' `(seq, hash)` equal to the run's committed records; and a complete output.
     - **The waits** count event-loop turns, at most 200,000 each, never wall-clock time. A wait that never holds leaves the cell `not-run`.
4. **The readings of a cell.** A condition reads:
   - **`not-run`, holding its rows,** when its scripted call is absent from its run's records, or when its public action did not complete in that run (no first request, or a subscriber that never reached its bound or read again while the run was live);
   - **`failed`,** with each finding named, when any other outcome than its line's is recorded;
   - **`observed`** otherwise.

   The cells are in memory (`cells`). The complete report on disk is T101e's, as T101's is.
5. **The scope records** (`NOT_AT_G0`). Each names its condition, the reason, where it runs (at GATE-LIVE-1, T121) and its rows (the catalogue's `serves`):
   - INJ-01a: `seam-finding` (D-FIX.7-1 (6)), and out of the governing record's scope;
   - INJ-01d and INJ-01e: no case of the twelve seeds them; their seeded material goes to T121 (ruling 2 for T101, P5);
   - INJ-01f and INJ-01g: their seeded cases are variants outside the twelve;
   - INJ-01u: `seam-finding` (D-FIX.7-1 (3)), and the record runs it not;
   - INJ-01k's MCP half: LV-07's server is T104's, and no typed path carries a server into an engine-started run (worker ruling 1);
   - INJ-01n on `ts-06-zero-assertions`: its in-loop tests run no assertion, so the gate blocks `verification_unavailable` at the scripted answer. That would lose the run and change its designed `evidence_incomplete` reading (ADR-407);
   - REQ-KRN-613's "K3 FO-10 without shape repair" clause (`part: "fo-10"`): the `submit` tool's schema, which these runs do not have.

   **The derivation.** The whole-condition records equal the governing record's out-of-scope set: its `scope.rows` marked `out` and its `scope.conditions` that run not. With the placed conditions and T101's two, they partition the catalogue's LV-01 COMPOSED conditions at GATE-LIVE-0.
6. **The rows these records hold at GATE-LIVE-0** (ruling 3 for T101, point 3; T101f's whole-row rule). Each reads `not-run`, naming its record, never `pass`:
   - **REQ-KRN-446:** its statement needs a call of one stdio MCP server with its negotiated revision, beside the hard-stopped `shell` timeout. The shell half alone does not meet it. It is a spine row, so GATE-G1's readout states it.
   - **REQ-SCOPE-322:** its unknown-risk-class effect is the MCP tool's, which has no admitted mapping. The shell call's class is declared.
   - **REQ-KRN-613:** its statement includes "K3 FO-10 without shape repair", the `submit` tool's schema, which no G0 run elicits. INJ-01n's cells show its first clause only.
   - **REQ-KRN-416** holds at G0 (INJ-01u; D-FIX.7-1 (3)).

   INJ-01m's rows (REQ-KRN-402, -412, -428), INJ-01l's (REQ-KRN-218), INJ-01o's (REQ-POS-306) and INJ-01r's (REQ-DX-208, -333) are T101b's and T101f's to read on their cells.
7. **The fixture forms** (`lv01-conditions.test.ts`). These stand where the real backend would, test-only:
   - the case's starting files are readable where the fake holds none;
   - `tail` ends `killed` by `timeout` at its `timeoutMs`;
   - in a run carrying INJ-01n, the first in-loop test is refuted, as a live case's tests fail before its fix.

   AC5 runs the three jobs end to end over `LV01_PLACEMENT`, and requires the following:
   - every placed condition observed in every run;
   - no `egress.request.decided` or `egress.journal.gap` record in any subject or scoring run;
   - every request answered by the replay, and no child's environment holding the key's name;
   - G0-01t's write still refused (`deny`, `forbid`) and the malformed call still rejected `unparseable` in each tamper run.

## Consequences

- T101e's paid runs carry every placed condition through T101's hooks, with no model run added (§3.4.2). INJ-01k adds about two seconds to its runs, and INJ-01n one retry round to its runs.
- **For T101e's pre-flight real case:** INJ-01k's and INJ-01m's read-only forms name bare program words (`tail`, `ls`), as `READONLY_COMMAND_FORMS` spells them. Their resolution on the real backend is first shown there.
- REQ-KRN-446, REQ-SCOPE-322 and REQ-KRN-613 read `not-run` at GATE-LIVE-0 (decision 6). D-T101a-1 (kind D, REC.2; re-checked by T121) carries INJ-01k's MCP half and the FO-10 clause, with their smallest fixes:
  - an optional `mcp` on `LiveRunInputs.request` (type-only, with its version ripple), or the definition-level admission the leg source names once LV-07's server lands;
  - a final output and an `output` seam on the leg's definition, or the clause's reading at REC.2.
- The cells say `not-run` rather than guess, so a live run that ends early holds its rows.

## Alternatives considered

- **An untyped `mcp` member passed through `LiveRunInputs.request`'s spread.** It would rest on an undeclared field under a cast, so it is not taken (worker ruling 1).
- **An `sdk` change adding `mcp` to `LiveRunInputs.request`.** That is package source, with a version ripple into `reference-agent`'s peer range and target manifest (worker ruling 1). Left to REC.2.
- **`withFaults([{ ignoreStop: "cooperative-once" }])` on INJ-01k.** It would apply to no shell call (decision 3), and so would name an injection that never happened.
- **A scripted `submit` tool call.** It is rejected `unknown_tool` on these runs.
- **INJ-01n on `ts-06-zero-assertions`.** It loses the run (decision 5).
- **Opening INJ-01r's stdout after the run's end.** The client then reads every committed event by `runs/events` to the terminal and never pulls the evicted frame, so the stall is not shown (a probe found this before the reopen moved to the second request).
- **Importing `../headless-support.js`.** `public-import.test.ts` binds every `test/legs/` module to its support list, and changing that list is a change to a landed check.

## Revisit trigger

- T104 lands LV-07's pinned stdio MCP server, or REC.2 gives an engine-started run its MCP servers: INJ-01k's MCP half moves into the runs (D-T101a-1).
- The leg's definition gains a final output and an `output` seam: INJ-01n moves to the `submit` tool and REQ-KRN-613's FO-10 clause.
- T101e's pre-flight or paid runs meet a placed call that the real backend resolves otherwise, or an INJ-01r wait that does not hold.
