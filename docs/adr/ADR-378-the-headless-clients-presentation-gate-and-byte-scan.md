# ADR-378: The headless client's presentation gate and byte scan (SD-167, T96c's part; REQ-DX-315, REQ-DX-316)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Ticket:** T96c
- **Requirement ids:** REQ-DX-315 (spec :4111; Appendix A :5285), whole, and REQ-DX-316 (:4112; :5286), at its C0 slice, each held at fixture layer. Their legs are D-T96c-1 (REQ-DX-315 on LV-01 COMPOSED: three cases at GATE-LIVE-0, T101; all cases at GATE-LIVE-1, T121) and D-T96c-2 (the HOST row REQ-DX-316 on LV-04's HOST-04a at GATE-LIVE-1 only, T115, round 1b). Both stay indexed to T96 in the manifest (form A).
- **Spec:** §12.1 (:4067; its export line, :4073); U2 §3.3's `presentation@1` (U2:204); U2 §5 (U2:372–467): the invocations (:379–383, `--format json --content plaintext` at :380), the result and its presentation receipt (:396–405), the frame table (:411–420, the `content` kind at :419), the bounds (:422); the row anchors U2:737 and U2:738.
- **Amends:** ADR-376 decision 4 (the `hello` record says the request's content mode; the `content` record's producer is this gate) and decision 9 (plaintext leaves through this gate, and `content/export` is called). ADR-377's consumer line for T96c holds as written.
- **Consumers:**
  - T101 and T121: REQ-DX-315's LV-01 byte scan at GATE-LIVE-0 and GATE-LIVE-1 (D-T96c-1), in decision 10's form;
  - T110: the docs page names the gate and the JSON framing's rule (decisions 3 and 6);
  - T115: HOST-04a's non-TTY plaintext request under `--format jsonl` (D-T96c-2), over a definition whose completed run's result carries content (Consequences);
  - REC.2: the JSON framing's reading (decision 6), held in D-T96c-3.
- **Evidence:** `packages/reference-agent/test/headless-gate.test.ts` (20 cases: three over T95a.1's composed world, presenting, and seventeen over a fixture run whose export the case answers), `test/headless-scan.test.ts` (5 cases: three in process over the composed world, two in a child process running the built entry), T96a's plaintext-mode case as changed (`test/headless.test.ts`), with the mutants M1 to M7 of `docs/build/runs/T96c.md`, each run against its named cases and never committed.

## Context

T96a (ADR-376) landed the run path with the `content` writer and the presentation cache built and empty: under `content: "plaintext"` its output stayed metadata and references, and `content/export` answered `export_unconfigured`, since the reference engine configured no export destination. T96b (ADR-377) added the live controls and left both unchanged. The coordinator's ruling 5 for the T96 split moved the `presentation@1` gate with its destination's join, and the byte scan, here.

The landed surfaces shape the design:
- `deliver` (`ExportDestination`, `sdk/src/defaults/engine-content.ts:61–68`) takes one plaintext chunk and names no export. T70 hands each item off in chunks of at most 16 KiB and zero-fills each chunk once `deliver` settles (`authority/src/release.ts:457–458`).
- The kernel answers a plaintext export `success` with `{ decision, delivery, items, stopped? }` (`kernel/src/content.ts:246`). The decision is on the principal's authority journal, the `content-disclosure` control stream, never the run's (`authority/src/release.ts:4–6`).
- A drain latches the composition's revocations, so an export after it is refused `authority_revoked` (T94n.9a).
- T96b's first stop interrupts only a record waiting for the queue's room. A record queued with room free is still written (ADR-377 decision 3).
- The JSON framing writes only the final result (ADR-376 decision 4).

## Decision

1. **The destination and its join (`src/presentation.ts`, `src/engine.ts`).** `createReferenceEngine` builds one destination with `createPresentation()` and passes it to its existing `createComposition` binding as `LiveCoreDeps.exports`, so `runHeadless`'s signature is unchanged. Its id is `presentation-1` (`PRESENTATION_DESTINATION`), an `id("destination")`. `presentation@1` names its kind in records and here, never its id. The headless client reaches the buffer through a new `ReferenceEngine` member, `presentation`, which holds the destination and `buffered`.
2. **The buffer and its bound.** `deliver` fills memory and writes nothing.
   - **One export at a time.** `buffered(exporting)` opens one buffer, awaits the export call, closes the buffer and answers the call's answer with the bytes delivered meanwhile, in order. Each call waits for the one before it to close. A chunk delivered while no buffer is open is dropped.
   - **A copy of each chunk.** `deliver` copies each chunk into memory of its own with `new Uint8Array(chunk)`, since T70 zero-fills the chunk once `deliver` settles. A chunk's own `slice` will not do: over the composed store a chunk is a view of a Node `Buffer`, whose `slice` shares its bytes (the composed case read zeros that way before the fix).
   - **The bound** is `PRESENTATION_LIMIT_BYTES`, 4,194,304 bytes per export (64 content chunks of 64 KiB); `createPresentation(limit)` takes another for a test. Past it, every byte the buffer held is zero-filled and dropped, and the buffer answers no bytes. `deliver` still settles, so the export ends and frees its run's slot.
   - Every buffer is zero-filled when it closes, and the gate zero-fills the bytes it was given once it has written them or refused them.
3. **The gate (`src/headless-gate.ts`, `presented`).** It runs under `content: "plaintext"` and `--format jsonl` (`HeadlessInvocation.format`, which `started` now takes), in `started` after `followed` returns the observation and before `ended` writes the result. The connection's close and the entry's drain come later.
   - **The selection** is the result's content references (`resultOf`'s `content`: a completed run's `result`), less any whose erasure scope is `plans`, the plan document's shared scope, which the kernel refuses `forbidden`. An empty selection makes no export.
   - **The export** is `content/export` with `selection`, the destination's id, `plaintext: true` and a fresh `op-<uuid>` operation id, so a replay never answers an earlier export's receipt without its delivery.
   - **Admitted only whole.** The gate writes only when the answer is `success`, names no `stopped`, carries the recorded `decision`, says `delivery: "plaintext"` and counts `items` equal to the selection's length, and the buffer's byte count equals the sum of the references' `byteLength`. `byteLength` measures the stored plaintext: the composed case's 57 bytes are the output's JSON text, as `content/read` gives it.
   - **The cache.** The receipt is kept in T96a's presentation cache (`CliOutput.presentations`, 32 entries) under the reference's key, `<erasureScope>#<epoch>#<digest>`. A reference's records are written only while the cache holds that receipt.
   - **The records.** Every reference's `content` records are built with `contentChunks` before any is written, so bytes that are not UTF-8 write none. They go through `CliOutput.record`, after the run's terminal record and before the result.
4. **Whole or not at all, with a stable code.** Each of these writes no `content` record, discards the buffer and keeps the output to metadata and references, with one line on stderr, the run's own exit and no exit row added:
   - a refused, unknown or unavailable answer: the refusal's own code (`export_unconfigured`, `forbidden`, `bounds_exceeded`, `authority_revoked` and the rest);
   - a protocol error: its `data.code`;
   - a `success` naming `stopped`, whose bytes may end inside an item: the stopped code (`custody_unavailable`, `authority_revoked`, `generation_stale`);
   - a buffer past its bound: `presentation/bound-exceeded`;
   - an answer or a buffer that does not account for the selection: `presentation/count-mismatch`;
   - bytes that are not UTF-8: `engine/parse`.
   The spellings are `PRESENTATION_CODES`, exported. A code that does not match the writer's pattern is written `error`, as T96a built it.
5. **Cut by a stop.** No export is made once `Dispatch.stop` is set (a signal, `"pipe"` or `"wait"`). Once one is made, the gate reads `Dispatch.stop` before each `content` record, and once it is set writes no later record of that export. `presented` then answers that it was cut, `started` passes the cut to `ended` (`At.isCut`), and the result, where one is written, says `outputComplete: false`, whether or not a record was waiting for room. The exit is the table's: 130 or 143 for a signal, 141 with no result for a broken pipe, 8 for an expired `--wait-ms`.
6. **The JSON framing's rule (ruling 7 for the T96 split, point 3).** Under `--format json`, which writes only the final result, a `content: "plaintext"` request makes no `content/export`, records no decision and writes no `content` record. Its result keeps the content references as T96a writes them, and stderr takes `heniochos-cli: presentation/references-only`. The request is not refused: T96's schema, its refusals and ADR-375 are unchanged, and the exit and `outputComplete` are T96a's. This reads U2:405 ("Final JSON contains this envelope and bounded content references") over U2:380's `--format json --content plaintext` example; D-T96c-3 holds the reading for REC.2.
7. **The `hello` record (amends ADR-376 decision 4).** A `run` invocation's `hello` says the request's content mode, `references` or `plaintext`. `run wait` and `run inspect` stay `references`.
8. **Plaintext leaves through the gate (amends ADR-376 decision 9).** The client calls `content/export` only from the gate, and writes a `content` record from a run only through it. The rest of decision 9, as ADR-377 amended it, stands.
9. **The declaration.** `HEADLESS_FLOWS`' `headless` entry gains `content/export` in its `methods`, and T95a's `EXPORT` declaration in its `operations`, as landed. `FLOWS` is unchanged.
10. **The byte scan (`test/byte-scan.ts`; REQ-DX-315).** After the run and its client have ended, it searches every canary's UTF-8 bytes (none holds a character JSON escapes), reports locations only, and fails a pass that read nothing or missed its control. It has two passes:
    - **The paths:** every regular file under the case's root, never following a link: the world's home, with the store under it, the workspace, and a child's temporary root. The controls are the home's user policy, which names the imported secret's grant, and a control file the case writes into each other root.
    - **The store's files:** `ledgerSqlite.storeFiles` and `scanStoreFiles` over the scope's `ledger.db` and the keystore's `keys.db`, with their journal files. The controls are the run's principal in `ledger.db` and the custody header's `no-escrow` in `keys.db`, as in `sdk`'s composed scan (T94n.6a).
    - **The canaries:** the task's text, the model's answer and the approval's preview, each a fixture string.
    - **The five runs (`test/headless-scan.test.ts`).** In process: a completed run, a run under the `ask` option read past the client's deny to its outcome (its captured preview read back to hold the canary), and a run through the gate (its answer shown on stdout). In a child, T96b's form built locally: a run signalled once its model request is held, and a run whose stdout reader is closed before the first record. The child's working directory is the case's root, and its `TMPDIR`, `TMP` and `TEMP` name a temporary root under it; its denial is loaded by `--import` from an absolute file URL, and `contained` checks it. The mutant that spools the task to `os.tmpdir()` fails both child cases (`path tmp/transcript.json`).
11. **The presenting world (tests only).** The shipped `coding` and `conversation` definitions declare no final output, so their completed runs' results carry no content reference, and the gate has nothing to export for them. The composed world gains an `output` option (`test/composed-world.ts`): the engine's definitions in place of the shipped ones, and each run's final-output schemas as the `output` seam. `test/presenting.ts`' `PRESENTING` gives the conversation definition one envelope value, `validation.finalOutput`, in `sdk`'s form (`composed-output.test.ts`), so its completed run's `result` is the reply's JSON text. T96a's plaintext-mode case runs in it.
12. **Versions.** `reference-agent` moves from 0.7.0 to 0.8.0, as `pnpm semver` sizes it: `ReferenceEngine` gains a member, a signature change, so the required bump is major, which in 0.x is the minor. `TARGET_DECLARATION`'s version and `TARGET_DECLARATION_DIGEST` (`sha256:3190a7e7f6030fcccfe44e3f306b41322120b377eec473f69d70e5954ed03410`) are recomputed with `contracts.digest`, after the method reproduced 0.7.0's `sha256:00d54a71…d115`.
13. **The split's accounting, with D-T96-1's flip.** Every item the coordinator's ruling 3 for T96 moved, as ruling 5 for the T96 split divided T96b's, has landed. One row per item:

    | item (D-T96-1) | part | ADR | close and PR | row state |
    |---|---|---|---|---|
    | D2: `cli-output@1` framing, bounds, slow consumer and replay, `run wait`, `run inspect` (REQ-DX-318; REQ-DX-333's C0 slice) | T96a | ADR-376 | 445dca63, #179 | landed; leg D-T96a-1 OPEN |
    | the wiring: the start through T95b's onboarding with the prompt as the task, and the exports | T96a | ADR-376 | 445dca63, #179 | landed |
    | D-T93a-2's headless refusal before admission | T96a | ADR-376 | 445dca63, #179 | landed; D-T93a-2 flips at this close where the date rule allows |
    | ADR-375's hand-offs | T96a | ADR-376 | 445dca63, #179 | landed |
    | AC8's INJ-01r branch | T96a | ADR-376 | 445dca63, #179 | landed (fixture-verified) |
    | D4: the dispatcher (REQ-DX-320's C0 slice) | T96b | ADR-377 | 60189232, #180 | landed; leg D-T96b-1 OPEN |
    | D5: the unattended deny through `ApprovalView`, the long-wait check (REQ-DX-321's C0 slice) | T96b | ADR-377 | 60189232, #180 | landed; leg D-T96b-2 OPEN |
    | AC8's INJ-10i branch | T96b | ADR-377 | 60189232, #180 | landed; T100's entry D-T96b-3 OPEN |
    | D-T62-2's clause naming the headless renderer | T96b | ADR-377 | 60189232, #180 | landed; D-T62-2 OPEN for its own legs |
    | D5: the `presentation@1` gate with its destination's join (REQ-DX-316's C0 slice) | T96c | ADR-378 | this PR, stacked (opened by the coordinator at landing) | landed; leg D-T96c-2 opened |
    | D6: captured content reaches the client encrypted; the byte scan (REQ-DX-315) | T96c | ADR-378 | this PR, stacked | landed; leg D-T96c-1 opened |
    | the readings for REC.2 | T96b, T96c | ADR-377, ADR-378 | #180; this PR | D-T96b-4 OPEN; D-T96c-3 opened |

    T96's own legs are D-T96-2 and D-T96-3. T96 closed at the request and the exit table (1,046 lines, ADR-375), T96a at the run path (1,756 lines), T96b at the live controls (1,673 lines). T96c's measured size is in its run ledger and PR body.

## Consequences

- AC1 to AC3 are fixture-verified, and AC4, AC5 and AC7 engineered. REQ-DX-315's LV-01 leg (D-T96c-1) and REQ-DX-316's HOST-04a leg (D-T96c-2) are owed.
- **The shipped definitions present nothing.** A completed `coding` or `conversation` run has no `result` content reference, so a plaintext request over either makes no export and writes no `content` record, with no stderr code, and the result's `content` is empty. The gate presents a run whose definition declares a final output. HOST-04a's request (T115) must name such a definition, or the leg sees metadata only. Whether a shipped definition should declare one is outside this ticket.
- **Another export to `presentation-1`** from another client of the same engine, while the gate's buffer is open, adds bytes the selection does not account for: the count check discards the buffer and writes nothing (`presentation/count-mismatch`).
- **An export that does not settle** holds the gate, and a signal still cuts it only once the export answers. The destination itself always settles, so only the engine can hold it, and a second signal is the way out (ADR-377 decision 4).
- **No client persistence is shown, not enforced:** the client's modules import no `node:` module (T95's import scan), and the byte scan shows no canary after each run kind. A user who redirects plaintext output makes their own copy (U2:405).
- **Every exit goes through ADR-375's table,** and no row is added.

## Alternatives considered

- **The buffer on `HeadlessIO`,** as T96b added `triggers`: rejected. The destination is the composition's, built with the engine, and an embedder would have to build both and join them. A `ReferenceEngine` member keeps the join in `createReferenceEngine`.
- **Writing each chunk at `deliver`:** rejected (design point 1). No byte reaches stdout before the export's committed answer.
- **Writing the part of a buffer within its bound:** rejected (design point 2). The buffer is written whole or not at all.
- **Refusing a plaintext request under `--format json`:** rejected by ruling 7 for the T96 split, point 3. It would change T96's refusals.
- **Keying the cache by the reference's JSON text:** rejected. The key names the reference's identity (scope, epoch and keyed digest), so member order cannot change it.
- **Reusing T96b's local `child` helper by exporting it:** not taken. The scan's child needs another working directory, a temporary root and an absolute `--import`, so it is built in the same form in the scan's own file, and T96b's cases are unchanged.

## Revisit trigger

A shipped definition declares a final output, or the result gains other content references. A connected client presents plaintext over the wire (C1). T70 delivers whole items, or a `deliver` that names its export. REC.2 rules on the JSON framing's reading (D-T96c-3). Or a leg run finds a canary.
