# ADR-310: The composed run's context plane, and earlier steps in the body the model receives

- **Status:** Accepted
- **Date:** 2026-12-01
- **Ticket:** T94g.1
- **Requirement ids:** REQ-DX-110, as a part: the composed run's message projection, its chain binding with the `context` producer, and its earlier steps in the body sent, as `sdk` assembly code adding no mechanism (the instruction set is T94k's by cut 4). Bound here but not stamped (each landed at its owner): REQ-POS-204, REQ-KRN-406, REQ-KRN-414, REQ-KRN-513 and REQ-KRN-310, with T94g's list (REQ-KRN-519 to -521, -523; REQ-POS-300).
- **Spec:** K2 §3.5 (the history tier: "tool calls and results as pairs", K2:405, :412) and §3.6 (the item, K2:550); K4 §8 (the response by reference, K4:912); K1 rows 8, 20–24. Amends ADR-302 decision 7 (the response's form), ADR-196 (the fold's sources and its `tool` items) and ADR-232 (`requestParts`). Builds on ADR-309 decisions 1 to 12 and 15, ADR-301 decision 12, ADR-305 decision 12 and ADR-307 decisions 1 and 4.

## Context

T94g.1 is the composition half of T94g. Its items came here from T94g by the coordinator's worker ruling 1 for T94g (`2026-12-01-T94g-worker-ruling-1.txt`, SHA256 `d095fb5752cdb98ec2fcd27f10e520053e84d8da482b54f4e68611ac9a454e36`) and worker ruling 2 for T94g (`2026-12-01-T94g-worker-ruling-2.txt`, SHA256 `ac24e9d91a0f32c4f2634fe6535737874763e367a9e1ea0e2f788114983a835a`), and their form is the coordinator's rulings 0 to 2 for T94g.1 (`2026-12-01-T94g.1-ruling-0.txt`, SHA256 `d87a3370e3192bcfda164f0f45d4d530ad5c9781367a44552ddbcc8d3fef6bc0`; `-ruling-1.txt`, SHA256 `e401d46b5a1c93abeb1bc834b6f7f65d121dc2433c714a0ea308a4d167029d40`; `-ruling-2.txt`, SHA256 `1f53b6e35c1875e7ede6a4bb0baf9904fb2fb376bfb7dc839ad5a6562e2cb5e0`). All are under `docs/planning/work/_coordinator/`.

The worker's plan check sized the contract at about 2,530 raw. The coordinator's worker ruling 1 for T94g.1 (`2026-12-01-T94g.1-worker-ruling-1.txt`, SHA256 `a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c`) took the contract's three cuts:
- deliverable 6 (the resumed run's refold and `resumeInstructions`, AC6) to T94j;
- deliverable 3 (`model.call.requested` revision 2, its chunk and assembly storage, AC2's chunk-reuse case and AC3's summariser-rebuild clause) to T94n, so each request stays revision 1 with the client's stored body;
- the summarising case's usage half to T94n.

It held a fourth cut, the instruction compile to T94k, as a measured checkpoint before deliverable 5. The checkpoint measured about 1,780 changed lines, so deliverable 5 was built, and met a stop-rule item (Part 3). The coordinator's worker ruling 2 for T94g.1 (`2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`) took cut 4: deliverable 5, deliverable 8's `fillers` half, the host files reader, `resumeInstructions` on a resume and the census close for `instructions` (REQ-DX-330's close with it) go to T94k with the finding, and the unanswered denied call (item 14) to T94j. D-T94g.1-1 lists every moved item.

**The gaps at c3a4bdd** (T94g's close; ADR-309 decision 15 and the contract's deliverable 7):
- A completed call's `response` was its normalized terminal as canonical JSON (`run-model.ts:253–287`), with counts for calls and reasoning, so an earlier step reached the next request as one text part of that JSON.
- `requestParts` rendered every history chunk as one text part under its role (`assemble.ts:794–798`), so a tool result was a `tool` message holding text, which the composed backend's `checkAnthropicRequest` refuses `tool_message_invalid` (`model/src/wire.ts:151–157`). No chunk named the provider's call id.
- A rejected call's typed error was only `tools.call.rejected`, which the fold did not take (`transcript.ts:93–102`); a settle with no content (`denied`, `timeout`, `cancelled`, `unknown`, `abandoned`, the crash-loop `tool_error`) folded no item.
- The kernel's own rejections (ADR-309 decision 11) reached a plane with no `rejected`.
- The chain reads a `compaction` call's recorded `response` as the summary's text (`compact.ts:577–600`, `:795–814`), so the canonical terminal made every composed summarising compaction fall back to eviction.

## Decision

### Part 1: the composed run's context plane

1. **`runContextPlane`** (`sdk/src/defaults/run-context.ts`, not exported) builds, inside `buildRun`, the run's message projection and `KernelDeps.compaction`, so both carry over a takeover with no resume-side code (ADR-307 decision 1). It replaces ADR-301 decision 12's "the message projection" stand-in: `ComposedRunSeams.project` is removed.
2. **The projection** answers the awaited `MessageProjection` (ADR-309 decision 3) with the plan's assembler (`contextFromAssembly(assembly).assemble`) over:
   - `view`: the P-transcript folded from the run's lineage at each request (`foldLineage`), never the kernel's in-memory `history`;
   - `stable`: the plan by reference (`heniochos/plan@1`, the compiled plan digest) and the composition's system and framework text. No plan member carries a system prompt at C0, so the composition states one; for REC.2;
   - `surfaces`: every `tools.surface.recorded` of the lineage. The tools plane compiles the run's surface but records none (ADR-302), so the projection records the first through `tools`' `recordSurface`, its declarations artifact captured as structural content, before the first request;
   - `context`: the run-start event and the host snapshot (the workspace root, the sandbox backend, the network setting, the platform from the host port, and the granted secrets' names only). It has no skills index (D-T81-5, T94k);
   - `step`: the step's recorded `ledger.step.opened` and its time; `need`: the directive's;
   - `window`: the bound capability record's `limits.contextTokens` (provenance `capability`), else the composition's declared fallback, 200,000, provenance `fallback`; for REC.2 (ADR-251's REQ-KRN-518 reading);
   - `prior`: `lastRequest` over the lineage. With revision 2 cut to T94n it finds none, so no chunk is reused yet.

   Its config is the plan's assembler instance (identity, id, `stepTime` knob) and notices. **The layout:** no capability record states a dialect's layout, so none is guessed: `systemBlocks: "unknown"`, no lookback, `toolAppend: false`; for REC.2. **The counter:** one token per UTF-8 byte, the conservative bound the run's guard admits a request by (ADR-148, `budget/src/admission.ts:288–303`). The chain's thresholds then measure what the guard refuses: with the model's bytes-over-four heuristic the guard refuses `context_exceeded` before any threshold fires. It over-counts real tokens; for REC.2, to be calibrated with a provider count.
3. **The edits' commit point.** Before rendering, `prepareHistory`'s placeholder edits commit through the run's writer, and the lineage is read again, so no request is refused `edits_pending` (K2 §7, group 2). The store's capture redaction removes credential patterns before `prepareHistory` sees them, so on the composed run its edits are content-state placeholders (a redacted, erased or expired item).
4. **`checkPrinted`** runs over each assembled request's chunk text against the handle table folded from the same lineage, so a handle is printed only once its binding has committed (REQ-KRN-546; D-T69-5's later-request clause). Its refusal, like any assembly refusal, is thrown from the projection: the kernel ends the run `failed/internal` (`kernel_exception`), its answer to a throwing projection. `MessageProjection` has no refusal channel; for REC.2.
5. **The holdings and how the projection learns the call (ADR-309 decisions 2 and 6).** The projection and `summary` each keep their last assembly unbound. The first of `invariant(input & { call, attempt })` (main steps, right after the projection) or the recorder's `requested` (every attempt that starts) binds it to that call and attempt. The lineage is not used: the kernel takes a summariser's ordinal before its reservation, and a refused reservation records nothing, so the next main call is one past what the lineage gives. Only the open call's holdings are kept.
6. **`KernelDeps.compaction`'s four members** (ADR-309 decision 1):
   - `chain`: `createCompactionChain` over the plan's strategies (`contextFromAssembly(assembly).compaction`), the `compact` instance's knobs as `limits`, the capability window and the fallback window, the run as lineage and origin, the run's content reader and writer, the counter, and `createStatePort` over the same knobs (never `TASK_STATE_PORT`);
   - `observe`: the fold of the given lineage, each live item's tokens by the counter over its stored bytes or a typed answer's bytes (no revision 2 is recorded before T94n), the last assembly's fixed tiers, the window and the output reserve;
   - `summary`: the same assembler over `SummaryRequest.assembly`, answered as `RequestParts`, a refusal answered as one (decision 9); the kernel applies decision 5's form, no tool definitions and no `toolChoice`;
   - `invariant`: `checkStateInvariant` over the chunks held for the call and attempt it is given.

   **The summariser role** is bound only in a test configuration (`ComposedRunSeams.summariser`): no plan member binds one at C0, so shipped runs compact model-free; REQ-KRN-523's "bound in the plan" is for REC.2. **The dormant report:** `dormantKnobs` per strategy, with the envelope's input ceiling (else its total) as the run's largest input, is `ComposedRun.dormant`.
7. **The instruction set** is T94k's by cut 4 (Part 3). `ComposedRunSeams.fillers` and its stand-in stay until then, and `RunContext.instructions` is left unset.
8. **The `context` producer** (ADR-309 decision 10; AC5's other half). `buildRun`'s `extra` carries `compact`'s instance producer when the plan has one, else a part-only `{ part: "context" }` (A1). `headerProducers` orders it on the header and the takeover alike. On a plan with a `compact` instance, every `context` kind is attributed to that instance, `context.edit.recorded` among them; for REC.2.

### Part 2: earlier steps in the body the model receives (the ruled form, (a) and (b))

9. **`model`'s `responseOf`** (one additive export) builds a completed call's stored response from that attempt's normalized events: `{ v: "heniochos/model/response@1", role: "assistant", content }`, the content in `ModelRequest`'s message parts in block order: each text block, each reasoning block with its continuation reference, and each tool call with the provider's call id, its name and its arguments as sent. A text block the stream never ended follows the ended ones.
10. **`sdk`'s third observe-only wrap** (`runCalls`' `client`, over `env.model`, beside the meter's): it passes every event through unchanged and keeps each attempt's events by call and attempt, and each call's purpose at its first attempt. `recorder.ended` stores the response by reference (K4 §8). **The two forms:** a `compaction`-purpose call's `response` is its text (its text parts, in order, `text/plain`), so the chain's `pendingSummary`, its reply check and the applied summary read it with no `compact.ts` change; every other call's `response` is the stored turn (`application/json`), a retried attempt's too, since the purpose is the call's first attempt's. A reader tells them apart by the call's recorded purpose, and the transcript's fold never takes a `compaction` call (`TRANSCRIPT_PURPOSES`). This amends ADR-302 decision 7; its revisit trigger ("when a part hands the recorder the response bytes") is met.
11. **The fold** (amends ADR-196). `TRANSCRIPT` takes `tools.call.rejected` and `effects.effect.dispatched` among its sources, and its `schemaVersion` is 2:
    - a rejected call folds as a `tool`-role item with `answer: { kind: "rejected", rejection, errors }`;
    - a settle with no content folds as a `tool`-role item whose `answer` is the settled outcome itself;
    - both are `context`-sourced: no blob holds them, and a `tool`-sourced chunk is checked against its persisted blob (`checkPrefixStability`, `requests.ts:194–204`), which they do not have;
    - **a nested effect folds no item.** An effect dispatched while another dispatched effect is unsettled (the materialise hook inside a command's dispatch, `kernel.ts:1897` and `run-parts.ts:154`, or a tool's nested call) answers no call: its dispatch is ignored and its settle folds nothing. The dispatched effect holds its place as an item with no content and no answer, replaced by its settle, and renders nothing;
    - `TranscriptItem` gains one member, `answer?: JsonObject` (K2's `pairId?` is not needed: pairing is by order, item 13).
12. **Where a typed answer becomes bytes:** `prepareHistory` and `spanText` render it as its canonical JSON. `prepareHistory` gives it a structural ref over those bytes; `renderHistory` reuses the prior request's chunk for the same item and bytes, else `seal` captures it, and its trust is `unknown` (a rejection's errors can echo the model's arguments). `liveContent`, `checkPrefixStability` and `requests.ts` are unchanged. A credential pattern in a typed answer is placed as any item's.
13. **The pairing** (amends ADR-232). `requestParts`, from each chunk's bytes and segment alone, renders a `model` chunk holding a stored turn as that turn's parts, and each `tool`-role chunk after it as a `tool_result` on the turn's next unanswered call, in one `tool` message, `isError` for a typed answer (a `context`-sourced chunk). The kernel runs a batch one call at a time (`kernel.ts:2088–2103`) and truncation rejects every call of a turn in order, so order pairs. A `tool` chunk that answers no call (the validator's settle after a turn with no call) renders as the user's text, never as a `tool` message; any other chunk closes the turn. A chunk in any other form renders as before. `assemble`, `readRequest` and the `summarize` view all go through `requestParts`.
14. **The edges:**
    - a malformed call replays with `{}` arguments, its `unparseable` (or `truncated_arguments`) answer explaining it, since a replayed malformed `tool_call` is refused `tool_call_arguments_invalid`;
    - a reasoning block with no continuation (redacted, or none recorded) is not replayed (`continuation_missing`);
    - a credential placeholder inside a stored turn keeps the turn's JSON, so it still pairs; a compaction head and a refreshed prefix are other chunks and close the turn;
    - a call with no proposal (a strategy's `invoke`) is recorded with its raw call `{ name }`, and pairs with no `tool_call`;
    - **for REC.2:** a turn with fewer answers than calls (a batch cut short, or a crash before resume) renders its unanswered calls; K1 row 24's `refused` (`run-tools.ts` answers it with no record) would shift later answers, unreachable at C0; **a call the kernel denies before any effect has no record** (D-T94d-2), so the next request carries it unanswered, which `checkAnthropicRequest` admits and a provider may refuse; a never-dispatched call the kernel answers with a tool error settles `abandoned`, which the fold renders as its answer; a `tool_error` with a message renders as the tool's text, with `isError` unset, since its segment carries no error bit; a `summarize` span's calls and results carry no tool definitions, and whether the provider accepts that is the live leg's (no source in the tree states it).
15. **The call-ordinal rule** (ADR-309 decision 6). Every key this ADR adds is the call's ordinal, never the step's number: the fold's call map and model items, the pairing's turns, the recorder's first-attempt purpose, `pendingSummary`'s purpose map (unchanged) and the projection's holdings.
16. **The composed plane's `rejected`** (ADR-309 decision 11; `run-tools.ts`). It records each call the kernel hands it, `truncated_arguments`, `unknown_tool` (a mode-filtered call among them) and `unparseable`, as `tools.call.rejected@1` through `tools`' `rejectedDraft`, its raw call stored as an intake rejection's is. A truncated call has no directive. A fault in it ends the run as a plane call's does.

### Part 3: the instruction set, cut to T94k

17. **The stop-rule item** (an open point for T94k). Deliverable 5 was built after the checkpoint: `compileInstructions` over the placement's workspace roots, in the `createRun` wrap after the broker's admission, through a new host port reader. A run whose workspace holds no instruction file proceeded. With a bound `AGENTS.md`, the first request's projection was refused `content_missing`, and the run ended `failed/internal`. The cause: `instruction.discovered` references only the stored set (`packages/instructions/src/compile.ts:517–522`), and each bound file's path, scope base, body and label are captured but referenced by no appended record, so the store never commits them (a capture is committed with the first append that references it). No path in this ticket's seam commits them: the content writer's `children` is internal to `request`, `instruction.discovered@1`'s body has no member for the items, and revision 2 (cut to T94n) is recorded after the read. Any fix changes `instructions`, with a `ledger` capture option or a `contracts` revision. Two further points go with it:
    - the materialise hook copies a declared workspace into the placement's root at the first command, after a compile at the header, so its instruction files would not be bound;
    - an absent placement root is refused `root_ambiguous`, which would suspend the run.

    Deliverable 5's code was reverted, so this ticket changes no `instructions` binding and no host port; its two patches went to the coordinator as reference for T94k's insert.

### The versions

18. **The semver gate's verdicts** (accepted by worker ruling 2 for T94g.1, point 4):
    - `context` 0.7.0, a pre-1.0 major: `TranscriptItem` gains `answer` (`signature-changed`), approved by ruling 0 for T94g.1;
    - `model` 0.6.0, a pre-1.0 major: `responseOf` is `export-added`, and `WIRE_VERSION` follows the package version (a test holds it), so its literal sizes `signature-changed`; 0.5.1 was tried first and refused `bump-too-small-signature-changed`;
    - `sdk` 0.6.0, a pre-1.0 major: `ComposedRunSeams` loses `project` and gains `summariser`, and `ComposedRun` gains `dormant`;
    - `kernel`'s and `sdk`'s ranges on `context` move to `^0.7.0`, and `sdk`'s and `model-aisdk`'s on `model` to `^0.6.0`; no other version moves (`kernel` and `model-aisdk` change their manifests only), `contracts` is unchanged, and the lockfile is unchanged.

## Consequences

- **The tests:**
  - `packages/context/test/answers.test.ts` (9 cases, 8 red at the base; the rebuild case held there): the typed answers in seq order, one turn and one `tool` message of paired results, the call-ordinal keys with a `compaction` call between two main steps, the byte-for-byte rebuild of a request holding typed answers with `checkPrefixStability` finding nothing, a nested effect folding no item, an unpaired settle as the user's text, a malformed call and a redacted reasoning block, a credential placeholder inside a stored turn, and a compaction over a span holding a rejected call and a `denied` settle. Every existing `context` case passes unchanged (113).
  - `packages/model/test/response.test.ts` (2 cases, red at the base).
  - `packages/sdk/test/composed-context.test.ts` (13 cases, on the composed run over SQLite with T94e's scripted exchanges): AC2's first case, the kernel's three rejections recorded and answered, the unpaired validation, the summarising case, the skipped-ordinal case, the overflow, `compaction_limit`, the dormant report, the member's fault (`failed/seam_fault`, `seam: 'compaction'`), the spilled handle, the placeholder edit's commit point, and the producers on the reference agent and A1, fresh and resumed.
  - **Mutants**, each run against the case it names and each failing it: the stored terminal, the fold skipping rejections, the history rendered as text, the stand-in projection, an unimplemented `rejected`, a reordering wrap, an unpaired settle paired, purpose keyed by step, holdings keyed by step, the call taken from the lineage, `TASK_STATE_PORT`, a tampered digest, an unbound span and an assembly before the binding commits (`docs/build/runs/T94g.1.md`, § Evidence log).
- **AC10's exceptions taken:** the stand-in projection removed from `test/composed-support.ts`; three cases that read its view now read the body sent (`composed-cells` the denied call, `composed-tools` the failed prepare and the killed shell); and the test tariff's fake rates are a thousandth of T94e's, since each request now carries the run's surface and the conservative bound priced it over the envelope's money ceiling.
- **For REC.2,** each where the spec, K1, K2, K4 or K5 is silent:
  - a prepare-failed call the kernel answers with a tool error settles `abandoned`, and the fold answers with that record (K1 and K3 are silent on which is the model's view);
  - the store's capture redaction strips credential patterns before `prepareHistory` sees them, so its credential placeholders do not arise on the composed run (K2 §7 is silent on the order of the two);
  - the counter's one token per byte, chosen because the guard bounds a request by bytes (ADR-148), so compaction fires before the guard refuses; it over-counts real tokens (K2 is silent on the counter);
  - the stated system prompt, the declared fallback window, the unknown layout, and the summariser role bound only in a test configuration (Part 1, items 2 and 6);
  - an assembly refusal ending the run `failed/internal` (item 4) and the `context` kinds attributed to `compact`'s instance (item 8);
  - the pairing edges of item 14.
- **Point 3 of worker ruling 2 (to T94j).** A call the kernel denies before any effect has no record (D-T94d-2), so the next request carries its `tool_call` unanswered. `checkAnthropicRequest` does not refuse it: it checks each part on its own (`model/src/wire.ts:85–181`) and never pairs calls with results, and the composed case that keeps a policy-denied call denied sends that request and completes (`composed-cells.test.ts`, whose body carries `use toolu_1 shell` with no result). The provider's acceptance is marked for the live leg.

## Alternatives considered

- **(c) A fix in `model-aisdk`,** admitting a text part in a `tool` message. Not taken: it changes `model` and `model-aisdk`, loosens a check K4 states, renders results as user text and the model's own calls as text, and leaves rejections and content-less answers unanswered.
- **(d) An `sdk` reshape of the assembler's parts.** Not taken: the body sent would no longer be `requestParts` over the stored chunks, so the stored assembly, its estimate, `checkPrefixStability` and `lastRequest` would describe a request that was not sent, every reader would need `sdk`'s mapping, and it is `sdk` mechanism.
- **(e) A `kernel` `CallRecorder` change** handing the recorder the attempt's events. Not taken: a second `kernel` major for the hand-over alone (ADR-309, Alternatives); the observe-only wrap is ADR-302's landed pattern.
- **A typed answer's bytes in `liveContent`.** Not taken: `liveContent` answers references, and a typed answer has no blob; a keyed reference needs the scope's key, which `context` does not hold.
- **Capturing a typed answer in `prepareHistory` at each request.** Not taken: a store whose capture is not deterministic gives each request a new chunk, breaking the prefix rule (`state-pres.the-seeded-variants-pass` failed `prefix_unstable` under it); the prior chunk is reused instead.
- **Materialising before the first request,** so the materialise settle precedes every turn. Not taken: it moves ADR-301's hook and still folds the materialisation body, every entry's digest, into the model's context.
- **The model's bytes-over-four heuristic as the counter.** Not taken: the guard bounds a request by bytes, so the guard refuses `context_exceeded` long before a threshold fires.

## Revisit trigger

Revisit if any of these happens:
- T94n lands revision 2, and `observe` should read the recorded segment counts;
- a ruling gives a kernel-path denial a record (D-T94d-2), or the kernel's answer to a never-dispatched call a settle of its own;
- a provider count calibrates the counter, or a capability record states a dialect's layout or a plan member a system prompt or the summariser role;
- a live leg shows the provider refusing a `summarize` span's calls without tool definitions.
