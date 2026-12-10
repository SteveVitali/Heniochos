# ADR-375: The headless client's request and exit table (SD-167, T96's part; REQ-DX-317, REQ-DX-319, REQ-DX-537)

- **Status:** Accepted
- **Date:** 2026-12-10
- **Ticket:** T96
- **Requirement ids:** REQ-DX-317 (spec :4113; Appendix A :5287), REQ-DX-319 (:4115; :5289) and REQ-DX-537 (:4122; :5379), each held at fixture layer for its C0 slice. Their live legs are D-T96-2 (REQ-DX-317, LV-01) and D-T96-3 (REQ-DX-319 and REQ-DX-537, LV-10). REQ-DX-315, -316, -318, -320, -321 and -333 move to T96a or T96b by the coordinator's ruling 3 for T96 (decision 7); all nine stay indexed to T96 in the manifest.
- **Spec:** §12.1's rows (U2:739, :741; U5:698); U2 §5.1 and §5.2 (U2:372–467), the request, the result record, the exit table and its precedence. Builds on ADR-370 (the call map and `flowUnavailable`), ADR-372 (the onboarding and the conversation view's states), ADR-373 (the target manifest) and ADR-374 (a coding start without a test command refused typed; an `outcome-unknown` answer frees the slot). Amends none.
- **Consumers:**
  - T96a (row 97a): `cli-output@1`'s framing, the run path and the wiring build every result through `exitCodeOf` and `CliResult`, and map a `readInvocation` refusal to exit 2, D-T93a-2's refusal among them;
  - T96b (row 97b): the signal, pipe and wait dispatcher, the unattended deny and the plaintext gate produce outcomes this table already holds, and add no row;
  - T101 and T105, then T121: the live legs D-T96-2 and D-T96-3.
- **Evidence:** `packages/reference-agent/test/headless-request.test.ts` (AC1, 22 cases) and `test/headless-exit.test.ts` (AC3, 30 cases), with the mutants M1 to M16, each run against its named cases and never committed.

## Context

T96's contract owns SD-167: the request and output schemas, the JSONL frames, the exit table, the signal dispatcher and the `presentation@1` gate (six deliverables, AC1 to AC9). Its plan priced past the size budget twice. The coordinator's ruling 2 for T96 (`docs/planning/work/_coordinator/2026-12-10-T96-ruling-2.txt`, SHA256 7d224f15802c2a774b940316457a2e89edd23c1990c496f38f7a0dcfaf781a51) moved D4 and D5 out and kept the exit table whole in T96. At the checkpoint, D1 and D3 measured 1,036 lines, against a raw estimate of 365, and the rest projected past about 2,100. Ruling 3 for T96 (`docs/planning/work/_coordinator/2026-12-10-T96-ruling-3.txt`, SHA256 5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5) closed T96 at D1 and D3 and split the rest in dependency order.

The source keeps the reference agent's scan rules (T95): `sdk`'s public entry point and relative modules only, no `node:` import, and no parse call. A request is therefore decoded through `Response.json()`, checked by `contracts.check`, and read from streams the embedder gives.

## Decision

1. **The request, `heniochos/cli-request@1` (D1; `src/headless-request.ts`).** Its members are `schema`, `definition` (a `start` leaf's tag), `input` (`{text}` or `{content: ContentRef}`), `operationId`, `test` (`{argv}`, the verified definition's test argv as data, which T95b's onboarding asks for), `content` (`references` by default, or `plaintext`) and `approvals` (`deny` by default, or `external`). The schema is a plain JSON Schema checked by `contracts.check` with `additionalProperties: false` at every level. It has no grant, scope, policy, workspace or override member, so an authority field is refused as an unknown field. A prompt reaches the request only as `input.text`.
   - **U2's `workspace` and `overrides` are not C0 members.** The workspace is the host's `run` binding (`ReferenceBindings.run`, which places each run's workspace), and C0 serves no public settings patch. A request carrying either is refused as an unknown field; their consumer's ADR adds them.
   - **`content: "plaintext"` is validated only.** Its release gate is T96b's. Until then the client is metadata-only (U2 §5.1).
2. **The command line.** `readInvocation(argv, input)` reads `run` (with `--prompt-file`, `--request-file`, `--definition`, `--test-arg`, `--content`, `--operation-id`, `--format json|jsonl` and `--deltas`), `run wait <run>` and `run inspect <run>`.
   - Every switch's value is checked before any input is read.
   - A request file and a switch naming one of its own members conflict, and the pair is refused. U2's scalar-override precedence applies to the settings patch C0 does not serve.
   - A flow C0 does not serve is refused with ADR-370's `flowUnavailable`, naming its mapping. Any other verb is refused `engine/method_not_found`. `approvals: "external"` is refused `engine/feature_unavailable`, since no eligible mediator is served at C0.
   - `formatOf(argv)` reads the framing first, so that a refusal is framed as the command line asks.
3. **The input.** One input is read to EOF: stdin only for `-`, and a path only through the embedder's `open` reader, never a terminal. Past 1 MiB it is refused `engine/payload_too_large`, without reading on. Invalid UTF-8 is refused `engine/parse` (a fatal `TextDecoder`), and so is malformed JSON. Another request revision is refused `engine/protocol_unsupported` before the schema check. Each fault is refused with its engine-protocol code, the same way on every read.
   - The operation id is the command line's, or one minted once per invocation (`op-<uuid>`, injectable through `mint`). It is never derived from the content, which would make two distinct runs one replay.
4. **The exit table as data (D3; `src/headless-exit.ts`).** `EXIT_TABLE` holds every row of U2 §5.2, in its order: 0, 2, 3, 4, 5, 6, 7, 8, 10, 130, 143, 141. The cancellation, detach and resumable-suspension outcomes, and a run that an unattended deny ends `refused`, are among the rows. `exitCodeOf(facts)` applies U2's precedence:
   1. an invocation refused before admission (2);
   2. a caught SIGINT or SIGTERM (130, 143);
   3. a broken pipe (141);
   4. uncertainty (8): an unknown operation or state, an incomplete output, or a run outcome observed without its own terminal record (a self-review finding, M16);
   5. a definite refusal (3);
   6. the observed state: completed 0; a failure caused by the subject 4, any other failure 6; budget exhausted 5; cancelled 10; running, suspended or parked 7; refused 3.

   `OBSERVED` is `contracts.RUN_OUTCOMES`, plus T95b's view states (`running`, `suspended`, `parked`), plus `not_admitted` and `unknown`.
5. **Kept, never reconstructed.** `verificationOf` returns a completion's own `verification`, `required: true, failed` for `verification_failed`, `required: true, not-scorable` for `verification_unavailable`, and otherwise `not-run`. `usageOf` returns the budget record's dimension, limit, observed and overshoot, with the overshoot's provenance, or `missing`. `CliResult` is the shape of `cli-output@1`'s `result` record: the terminal record as committed, the verification, the usage, content by reference only, `outputComplete` and `exitCode`. The output schema and its framing are T96a's.
6. **The released examples.** `CLI_RESULT_EXAMPLES` holds a verified completion (exit 0) beside an unknown start (exit 8, the `outcome-unknown` answer ADR-374 keeps) and a parked run with incomplete output (exit 8). The tests derive each example's code from its own facts, so none can claim a success its facts do not show (REQ-DX-537).
7. **The split (ruling 3).**
   - **T96a (97a), ADR-376 expected:** D2 (the framing, the bounds, the slow consumer and replay, `run wait` and `run inspect`) and the wiring (the start through T95b's onboarding over a Session wrapper that adds the prompt as the start's task, D-T93a-2's refusal with its exit code and that row's flip, and the exports), with AC2, AC8's INJ-01r branch, and the leg rows for REQ-DX-318 and -333.
   - **T96b (97b), ADR-377 expected:** D4, D5 and D6, with AC4, AC5, AC6, AC8's INJ-10i branch, the leg rows for REQ-DX-315, -316, -320 and -321, and D-T62-2's clause naming the headless renderer.
   - D-T96-1 routes each item. Ruling 2, point 6's design choices bind the inserts: plaintext only through a `presentation@1` destination joined through `createReferenceEngine`'s `createComposition` binding, and a verified start through T95b's onboarding. T96 builds only the first of point 6's rules: the scan's rules, with JSON through `Response.json()`.
8. **Versions.** `reference-agent` moves from 0.4.1 to 0.5.0. `pnpm semver` sizes the change as recorded major, required major, since in 0.x a minor bump is the breaking position. `readInvocation` is declared in `api/policy.json`'s `asyncExports`.
   - The bump changes T95c's `TARGET_DECLARATION.reference.version` and `TARGET_DECLARATION_DIGEST` in `src/target-manifest.ts`. The digest was recomputed with `contracts.digest`, after the method reproduced the recorded 0.4.1 digest. This is data in `src`, and no landed assertion changes (ruling 3, point 5). T96a's and T96b's bumps recompute it the same way.
   - `test/scan.test.ts`' pinned file and import lists gain exactly the two new modules (ruling 2, point 4).

## Consequences

- AC1 and AC3 are fixture-verified, and the three ids' live legs are owed (D-T96-2, D-T96-3). Nothing T96 ships writes, reads a terminal, or calls the engine: `readInvocation` and `exitCodeOf` are pure, apart from the reader the embedder gives.
- A reader the embedder gives that throws (a missing file, for example) propagates its error. T96a's entry, which wires stdin and files, maps it to exit 2.
- `CliResult.view` is typed `object` until T96a's `run inspect` fixes it to T95b's view.
- A row T96a or T96b would need is a new ADR, not an edit of this table.

## Alternatives considered

- **U2's scalar-override precedence between a request file and switches:** not taken. At C0 the only switches a request file could meet name its own members, and silently overriding them would make one invocation's request depend on the order of two sources. Refusing the pair is deterministic.
- **Registering `cli-request@1` and `cli-output@1` in `contracts`' registry:** not needed at C0, and a contracts change is outside T96's scope. `pnpm registry:check` and `pnpm schemas:check` show no drift. A C1 socket client that publishes them is the revisit trigger.
- **Exit 3 for an `outcome-unknown` start:** rejected. ADR-374 keeps that answer as unknown, so it is uncertainty (8), never a settled refusal.
- **A content-derived operation id:** rejected. Two distinct runs of one prompt would replay as one.

## Revisit trigger

The C1 socket client or a published parser kit registers `cli-request@1` or `cli-output@1`. C0 serves a public settings patch or a workspace member. Or T96a or T96b needs an outcome the table does not hold.
