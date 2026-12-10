# ADR-376: The headless client's run path (SD-167, T96a's part; REQ-DX-318, REQ-DX-333)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Ticket:** T96a
- **Requirement ids:** REQ-DX-318 (spec :4114; Appendix A :5288), stamped whole, and REQ-DX-333 (:4121; :5303), stamped at its C0 slice, each held at fixture layer. Their live legs are D-T96a-1 (LV-01; REQ-DX-333 by INJ-01r). Both stay indexed to T96 in the manifest (form A).
- **Spec:** §12.1's rows (U2:740, :755); U2 §5 (U2:372–467): the invocation, the result record, the frame table, the bounds and the producers; `runHeadless`'s form (U2:141); INJ-01r (`leg-amendments-r1.csv` line 12). **Amends ADR-375's consequences:** a reader the embedder gives that throws now exits 2 at this entry (decision 1), and `CliResult.view` is narrowed to T95b's `ConversationView` (decision 7). Builds on, never amends: ADR-375 (the request and the exit table), ADR-372 (the onboarding and the conversation view), ADR-370 (the call map and `VIEW_FLOWS`' form), ADR-371 (the composed world), ADR-373 (the target manifest) and ADR-374 (an `outcome-unknown` start frees the slot).
- **Consumers:**
  - T96b (row 97b): its signal, pipe and wait dispatcher joins this entry, its `ApprovalView` renderer and `presentation@1` gate write through this writer's `approval` and `content` kinds and fill its presentation cache, and it extends `HEADLESS_FLOWS`;
  - T100 and T101: the LV-01 runs drive this client, and T101 runs D-T96a-1's GATE-LIVE-0 cases;
  - T110: the interactive client's reconnect and replay follow the same cursor rules (decision 5);
  - T121: D-T96a-1's GATE-LIVE-1 cases;
  - REC.2: no reading is opened here; the revisit triggers below are its only inputs.
- **Evidence:** `packages/reference-agent/test/headless.test.ts` (9 cases, over T95a.1's composed world) and `test/headless-output.test.ts` (11 cases, over the writer and a fixture run), with the mutants M1 to M11 of `docs/build/runs/T96a.md`, each run against its named cases and never committed.

## Context

T96 (ADR-375) landed the request and the exit table as pure modules with no entry. The coordinator's ruling 3 for T96 (`docs/planning/work/_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5) gave T96a the run path: the start, `cli-output@1`'s framing, the bounds under a slow consumer, `run wait` and `run inspect`, and D-T93a-2's refusal before admission. Rulings 1 to 4 for the T96 split keep every destination, signal and approval answer for T96b, and accept a frame reader on the reference engine's connection as a change inside `reference-agent`.

The landed surfaces shape the design:
- T95b's `onboard` turns every start class but `success` into a refusal (`src/onboarding.ts:99–101`), so the start's class must be kept outside it.
- `runs/subscribe` answers only a subscription id. Its frames are read through the composed engine's `LiveEngine.frames`, which `referenceOf` did not pass on.
- The engine's stream queue is fixed: 256 undelivered frames, `slow` at 128, then `evicted` with `resumeFrom`.
- The composed engine produces no `delta` frame.

## Decision

1. **The entry (`src/headless.ts`).** `runHeadless(engine, argv, input, io): Promise<CliResult>`.
   - **Its arguments.** `engine` is the started `ReferenceEngine`. `argv` and `input` (T96's `HeadlessInput`) are read once with `readInvocation`. `io` is `HeadlessIO`: the embedder's `stdout` and `stderr` writers, the composition's `clock`, and an optional verified `task`.
   - **A refusal of the command line** is framed as `formatOf` reads it and exits 2, before any engine call. **A reader that throws** is refused `engine/invalid_params` at `["input"]` and exits 2 the same way (amends ADR-375's consequence).
   - **The drain.** After the result is written, the entry drains the engine through `close(deadline)`. The deadline is `io.clock` plus `DRAIN_BUDGET_MS` (10,000 ms, U2's proposed budget). The engine's drain measures its deadline against its own clock, so `io.clock` must be the clock the composition was given.
   - **No process member.** The entry reads no terminal, installs no signal handler and touches no `process` member. T96b's dispatcher joins here: it binds the process's stdin, stdout, stderr, signals and exit to this entry's `input` and `io`, and adds its signal, pipe and wait facts to the `ExitFacts` this path gathers.
2. **The start: a Session wrapper over T95b's onboarding.**
   - **The wrapper.** It replaces the Session's `runs.start` with one that adds the prompt, or the request's content reference, as `runs/start`'s `task` (`{ parts: [{ kind: "text" }` or `{ kind: "content" }] }`), and keeps the reply. `onboard` is called with the request's operation id and definition. Its `testArgv` answer is the request's `test.argv`, and its `unverified` answer adds nothing. A verified start's onboarding `task` (the test command less its argv, and the task's fields) is the embedder's `io.task`.
   - **The operation is read from the kept reply, never from `onboard`'s refusal:**
     - `success` is `accepted`, with `receipt.replayed`;
     - `refused-before-mutation` and `unavailable` are `refused` (3);
     - `outcome-unknown` is `unknown` (8, never 3; ADR-375's rejected option);
     - an engine error is `refused`;
     - no reply at all means the onboarding refused before any start: `invalid` (2).
   - **The receipt** names the operation id and the run. A retry under the same id is answered as a replay and starts no second run.
   - **Whether verification is required** is read from the start leaf's `DefinitionEntry.verified`.
3. **D-T93a-2's refusal before admission.** A verified definition started with no test argv is refused by the onboarding's own refusal, `config_invalid` at `["config"]`, before any `runs/start` call and with no record. The client writes `hello` and the result, writes `heniochos-cli: config_invalid` on stderr, and exits 2 through T96's table (operation `invalid`). FIX.3's `config_invalid` at `["fillers","validator"]` is never reached from the client.
4. **The framing (`src/headless-output.ts`).**
   - **The schema.** `CLI_OUTPUT_SCHEMA` is `heniochos/cli-output@1`. `OUTPUT_KINDS` lists U2's eight kinds: `hello`, `receipt`, `event`, `delta`, `approval`, `resync`, `content` and `result`. `CLI_OUTPUT_RECORD` is a plain JSON Schema checked by `contracts.check`: a `oneOf` of one record per kind, each with `additionalProperties: false` and `schema`, `kind` and `outputSeq` required.
   - **The framings.** `--format jsonl` writes one complete JSON object and LF per record, with a client-local, monotone `outputSeq`. An event's engine `cursor` (`{ run, seq }`) is never its `outputSeq`. `--format json` writes only the final result object.
   - **The output classes.** Receipts, committed events, provisional deltas, authorized content and the final result each appear only in their own kind. A delta is written only with `--deltas`, never in the final JSON, and only for a frame after the client's own cursor.
   - **The `hello` record** says `content: "references"`, since no plaintext leaves the client before T96b.
   - **Producers.** This path produces no `approval` record and no `content` record. Their producers are T96b's renderer and gate. The `content` writer, `contentChunks`, is built and tested here over fixture bytes.
   - **Stderr** takes one content-free diagnostic per line, `heniochos-cli: <code>`. The code is the refusal's registered code when it matches `^[a-z][a-z0-9_./-]{0,63}$`, else `error`.
   - **Exactly one `result` record** is written on a graceful end. It is T96's `CliResult`, built from the run's `ExitFacts` and returned by the entry.
5. **The bounds (`OUTPUT_BOUNDS` and the loop's constants).**
   - **Records:**
     - `recordBytes`, 1,048,576 bytes encoded, LF included: an event past it is written as a reference to its committed identity (`{ stream, seq, hash, kind, bytes }`), and any other record past it is not written, so the result says `outputComplete: false`;
     - `chunkBytes`, 65,536 UTF-8 bytes before escaping: a chunk is cut only between code points, and bytes that are not UTF-8 are refused `engine/parse`.
   - **Waiting and dropping:**
     - `queue`, 16 records: the writer waits for room, so a consumer that stops reading stops the client;
     - `deltas`, 4 provisional deltas waiting: a delta never waits, and past its share of the queue it is dropped and counted. The next delta carries the count, and a count left at the end goes in one count-only delta.
   - **The result and the cache:**
     - `attachments`, 64 content references per result: past it the references are cut to 64 and the output is incomplete;
     - `presentations`, 32 receipts in the presentation cache that T96b's gate fills: the oldest entry leaves first.
   - **The loop's constants:** a `runs/events` page of 16 events; at most 3 subscriptions in a row with no event read, after which the observation reads `unknown`; and the 10 s drain budget.
   - **A cut stdout.** A stdout write that throws or rejects cuts the output: no later record is written, and the result says `outputComplete: false` and exits 8, never success from EOF.
6. **The observation loop, with replay and resync.** It runs from the start's cursor 0, or from a waited run's, until the run's terminal record or a suspended or parked head.
   - **The frame reader.** `ReferenceConnection` gains `frames(subscription)`, which `referenceOf` passes through from `sdk`'s exported `LiveEngine.frames`. No `sdk` change is needed.
   - **The cursor is the authority.** Before each read, the client opens `runs/subscribe` from its own cursor. It then reads `runs/events` after that cursor, a page at a time, and writes each event. Frames only wake it: an event frame past the cursor, or `end`. No timer and no poll is used.
   - **Each event must follow the cursor** by its sequence and by its `previous` hash. Otherwise a `resync` record (`store_changed`, `resumeFrom` the cursor) is written before it, never assumed continuity. An event at or behind the cursor is a repeat and is deduplicated by its identity.
   - **Frames:**
     - an `evicted` frame, or a subscription that ends, reopens the subscription from the client's own cursor;
     - an engine `resync` frame is written as a `resync` record, and a `resumeFrom` behind the cursor rewinds the read to it;
     - a `slow` frame is only a warning, since no fact is ever taken from a frame.
   - **Backpressure.** The writer's queue holds the loop, so a stalled consumer holds the client at its queue plus one page. Its engine subscription then fills, and the engine evicts it. Once stdout reads again, the client reopens from its cursor and writes every committed event exactly once (INJ-01r).
   - **A failed read** makes the observation `unknown`, which exits 8.
7. **`run wait` and `run inspect`.**
   - **`run wait <run>`** asks `runs/get`, whose refusal is a refused operation (3). It then observes the run with the same loop and exits by T96's table: a suspended or parked run exits 7. The required verification is read from the definition whose plan digest the run's `compose.plan.bound` names, and is `required: true` when none matches, never relaxed. A run that the start-up sweep has resumed is observed as it runs, since the sweep refuses only a launch (`sweep_pending`). A wait that reads the run's suspended head before the sweep's resume record stops there with 7, as U2's state diagram stops an observation at a suspension.
   - **`run inspect <run>`** answers one result carrying T95b's `conversationView`. Its `observed` is the view's terminal outcome, or its state; a view that ended without its terminal record reads `unknown`. `CliResult.view` is narrowed from `object` to `ConversationView` (amends ADR-375's consequence).
   - Neither mutates the run, and `--wait-ms` is T96b's.
8. **The headless flow's declarations.** `HEADLESS_FLOWS` sits beside `FLOWS`, in `VIEW_FLOWS`' form (ADR-372). It holds one `headless` entry with every method the run path calls:
   - `runs/start`, declared C0, `run.start`, idempotent by `operationId` with a durable receipt, and refusals `not_found`, `conflict`, `config_invalid` and `sweep_pending`;
   - `runs/get`, `runs/subscribe` and `runs/events`, declared as reads.

   `registerFlows` registers it with no issue. `FLOWS`, with its own `headless` row, pinned owner and registered set, is unchanged. The client is its own entry, never a dispatched flow, and T96b extends this entry.
9. **No plaintext and no answer before T96b.** The client calls no `content/export`, writes no `content` record from a run, calls no `approvals/answer`, reads no stdin past its one input and installs no signal handler. An approval of its run waits on the engine's own route until its deadline. Under `content: "plaintext"` the output stays metadata and references.
10. **Versions.** `reference-agent` moves from 0.5.0 to 0.6.0.
    - **The semver verdict.** `pnpm semver` sizes 12 added exports and 5 signature changes as recorded major, required major, since in 0.x a minor bump is the breaking position. The signature changes include `ReferenceConnection`'s added `frames` member, `CliResult.view`'s narrowing and the digest's value.
    - **The policy file.** `runHeadless` is declared in `api/policy.json`'s `asyncExports`.
    - **The target manifest.** `TARGET_DECLARATION`'s version and `TARGET_DECLARATION_DIGEST` (`sha256:48249429a5639ea68af1793c2eac7839e9450db748902a784ea3059d26478596`) are recomputed with `contracts.digest`, after the method reproduced the recorded 0.5.0 digest (ruling 3 for T96, point 5).
    - **The scan and the test support.** `test/scan.test.ts`' pinned lists gain exactly the two new modules. The composed world's test support gains a `clock` option, so a case's drain deadline and its composition share one clock.

## Consequences

- AC1 to AC7 are fixture-verified, and the LV-01 legs of both ids are owed (D-T96a-1).
- **Exit codes.**
  - Every exit goes through ADR-375's table, and no row is added.
  - An `engine.open()` refusal and a `runs/get` refusal of `run wait` are refused operations (3).
  - A suspended head exits 7 even while an approval waits. U2's wait deadline and its 7 are T96b's.
- **Deltas** are exercised only over fixture frames, since the composed engine has no producer. A delta after an older cursor is skipped.
- **The client holds at most** 16 records plus one 16-event page while its consumer stalls. The engine's own queue (256 frames) is what evicts, so the client's replay after an eviction rests on the cursor, never on the client's memory.
- **An abrupt kill or a broken pipe** gives no final line (U2). The client's part is the `outputComplete: false` result while it can still write.

## Alternatives considered

- **Writing the events that frames carry:** rejected. Frames are dropped on eviction, and a frame and a read of the same event would need the client's memory to deduplicate. The cursor read is the one source of written facts.
- **Waking by a timer or a poll:** rejected. The contract names the frame reader as the wake-up.
- **Starting through `runs/start` directly:** rejected. D-T93a-2's refusal must be the onboarding's own, and ruling 2 for T96, point 6, puts the start through T95b's onboarding.
- **Reading the operation from `onboard`'s answer:** rejected. Every class but `success` reads as a refusal there, which would exit 3 on an `outcome-unknown` start.
- **Dropping events, or an unbounded queue, past the bound:** rejected. Committed facts never vanish, and every buffer is bounded.
- **Adding the run path to `FLOWS` or the command tree:** rejected. `FLOWS` and its registered set are pinned as landed (ADR-372's form).

## Revisit trigger

T96b's dispatcher needs a join this entry does not offer, such as an abort of the observation. The composed engine gains a `delta` producer. The engine's stream queue or its frame set changes. Or a C1 socket client, a detach, or a published parser kit registers `cli-output@1`.
