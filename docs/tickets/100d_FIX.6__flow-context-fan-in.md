# FIX.6 — The flow context's fan-in

- **Sequence:** 100d of 148 (fix 6) · **Phase:** 1a · foundation · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T99b, with the tickets that landed the code it changes: T70 (`createFlowFacts`, ADR-240), T94l.1 (`run-flow.ts` and its context fact, ADR-326), T94n.1 (the rebind, ADR-336), T94n.6 (the canonical segment key and the retry's own fact, ADR-355), and T99a (NFT-1's driver and record, ADR-389)
- **Run:** `implement-spec spec=docs/tickets/100d_FIX.6__flow-context-fan-in.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the committed measurement record under `docs/build/reports/` not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.6 is a fix at chain row 100d, directly after T99b and before T100. It is not one of T99's run-time inserts, T99a (100b) and T99b (100c). It closes the fan-in half of the LEDGER's OPEN FINDING on NFT-1's growth (added at T99b's insert): every model request re-joins all of its segment facts. The coordinator's ruling 1 on that finding routes it as option A, in `sdk` only, places it here, and leaves the rest of the finding to REC.2. FIX.6 owns no `DEFERRALS.md` row at its insert. Its close appends the finding's CLOSED line for the fan-in and opens D-FIX.6-1 (REC.2) for the rest.

**Before this ticket in the chain.** T99b (ADR-390) has landed on T99a's close (5108afc2; ADR-389), which landed on FIX.5's (1ffdac80; ADR-388). T99b's close is 9d50783d (PR #193; change 40f81f72).
- **This contract's base.** It was drafted at 5108afc2 (T99a's close) and is re-anchored at T99b's close. T99b changes only `reference-agent`'s tests (`packed-box.ts`, `packed.test.ts`, `nft34.test.ts`, `fixtures/cold-start.mjs`), `nft-lines.ts` and its test, its report and its records [T99b]. None is a path this contract anchors, so each "at 5108afc2" below holds at T99b's close: the coordinator's re-anchor at 9d50783d found `sdk`, `authority`, `contracts`, `kernel`, `ledger` and `tooling`, and `reference-agent`'s `nft1.test.ts` and `support.ts`, unchanged from 5108afc2, and `nft-lines.ts`' `SOURCES.nft1` still naming T99a's record (ruling 1 for FIX.6, point 3).
- **The versions at the base:** `sdk` 0.17.5 (private), whose dependents are `reference-agent` (peer `^0.17.0`, `packages/reference-agent/package.json:33`; its `workspace:*` dev edge :37). `contracts` and `authority` do not move.

**What happened** (read at 5108afc2; notes.md § 1 gives the evidence):

- **Each request re-joins all of its segment facts.** `request` (`packages/sdk/src/defaults/run-flow.ts:512–564`) collects every held chunk's fact, once each, then commits one `flow.context.bound` over all of them with the run's previous context as `prior`. Past `FLOW_LIMITS.inputs` (32, `packages/contracts/src/authority/vocabulary.ts:443`) it composes them through `retained-state` derivations (:537–553; ADR-326 decision 6, "dropping none").
- **So the run stream grows with the square of the run.** A request's m segment facts grow with the run (about 2k plus a constant at step k on T99a's driver, by the diagnosis), so each request past 31 commits ⌈m/32⌉ derivations of about 19 KB. T99a's record fits the per-step overhead at about 85 + 2.60k + 0.0308k² ms (the diagnosis's per-step median of six runs, RMS 8.9 ms), with 4,614 records in 4,407 commit groups a 200-step run (ADR-389, Consequences).
- **The labels do not need it.** `joinFlowLabels` (`packages/contracts/src/authority/labels.ts:50–70`) is commutative, associative and idempotent, and every context joins its `prior` (`packages/authority/src/flow.ts:414–420`). So a context that joins only the facts its chain has not yet joined, plus `prior`, has the same label. S5's model-prompt row asks for the join of all visible inputs and the prior retained state (`docs/design/S5_injection_ifc.md:151`), not for each record to re-cite every earlier segment (ruling 1, point 1).

**The fix, in one line:**
- **Each request's context fact joins only the segment facts not already joined** into a committed context fact of the run's chain, plus `prior`. The composition past `FLOW_LIMITS.inputs` stays, over those facts.
- **Every label is unchanged.** No flow-fact, budget-journal, marker or context-before-request group merges. No `flow.label.bound`, model-output derivation or `flow.context.bound` record is dropped, and no label changes.
- **No check is weakened and no fallback is added.** The fence, lease, budget and flow checks, the rebind and every record kind are unchanged. Only `sdk` changes.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/`, cited by path and SHA256):
  - **Ruling 1 on the NFT-1 growth finding,** `_coordinator/2026-12-13-nft1-ruling-1.txt`, SHA256 `7aba1253d16f8b8924b027f6867b34fb5910bc2019eafa12e8aba22fe9f9d954`: the finding (point 1), the route (option A, `sdk` only; point 2), what goes to REC.2 (point 3), the row and the deadline (point 4), what FIX.6 shows (point 5), the other findings (point 6), the records (point 7) and the operator points (point 8).
  - **This insert's drafter START,** `_coordinator/2026-12-13-FIX.6-drafter-start.txt`, SHA256 `9774c8d551010b9b33119296b6d805b10027593995f6c8cf91d23e1ad9111356`: the scope, the cases, the evidence run, the leak, the records, the size.
  - **The read-only diagnosis,** `BUILD/returns/nft1-diag-1.md`, SHA256 `b624a402ee00a328e522a3c5441975cf08c0c99206e197baa7dbf5de55c18fb3`: an input, not a ruling.
  - **Ruling 1 for FIX.6,** `_coordinator/2026-12-13-FIX.6-ruling-1.txt`, SHA256 `1c7faa95ad6f0513935707ba5777846ec70e50b4046841023f0e812dde75baac`: review 1 accepted in full (`BUILD/inserts/FIX.6-review-1-return.md`, SHA256 `10660576b31407507bceb6f2444b3c3a147e3c3c9ef4a74e3636dc1b6bfe8c9b`), finding 1 by its first option (point 2), the re-anchor at 9d50783d (point 3), the review points (point 4) and the size (point 5).
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.6/notes.md` once committed with the reviews):
  - § 1, the evidence at 5108afc2;
  - § 2, the form, "already joined" and the alternatives;
  - § 3, the consumers;
  - § 4, the cases, the landed assertions and the mutants;
  - § 5, the evidence run;
  - § 6, the leak;
  - § 7, the outdated statements;
  - § 8, the versions, the census and the kits;
  - § 9, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-326, the composed run's flow facts: decision 2 (the hook), decision 3 (once per ref and chunk), decision 6 (the context fact, "dropping none"), decision 7 (the resumed run), decision 12 (`FlowProbe`, internal), decision 13 (the census) and its Consequences (:53–56, the recorder awaited whole; one group per fact);
  - ADR-336, the rebind (decision 7's items at :31–39: re-admission in record order, "taken once", the seeding, M11–M13);
  - ADR-355 decisions 4 to 6 (a retry re-projected with its own flow fact; the rebind's join by record order; the canonical `keyOf`);
  - ADR-240, T70's flow facts (a fact exists only after its record commits; the exposure indicator never clears `prior`'s label, :15–18);
  - ADR-389, T99a's (its Consequences :42–43 and its consumers :8–15) and ADR-387, T99's report form;
  - ADR-325 (a run's fence kept past its exit, `composed-engine.ts:476`) and ADR-311 decision 10 (the approvals of a run not held), for the leak only;
  - ADR-340 decision 11, a peer range moved only for a depended-on package's minor;
  - ADR-374, ADR-386 and ADR-388, FIX.3's, FIX.4's and FIX.5's, for the form of a fix insert.
- **The contracts** (committed): FIX.5's (`100a_FIX.5__minted-route-environment.md`) and FIX.4's (`099a_FIX.4__disclosure-owner-index.md`), for the form; T94l.1's (the flow context's first form) and T99a's (`100b_T99a__nft1-driver-and-caps.md`), for the driver and its `COMMAND`.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin): REQ-ARCH-909 (:1205), REQ-SEC-702 (:2308), REQ-SEC-703 (:2309), REQ-SEC-704 (:2310), REQ-SEC-705 (:2311), §12.6 with REQ-DX-110 (:4436, :4472) and §14.2's NFT-1 row (:4869).
- **The design:** `docs/design/S5_injection_ifc.md` §4.1's `FlowFacts.context` (:135–140), §4.2's join rule and its model-prompt and summary rows (:147–152), its finite limits (:163), and §4.3's recovery (:182).
- **Manifest:** `00_MANIFEST.md`'s `§ Cross-cutting invariants`, `§ Operating rules` and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC8).
- **Code** (read at 5108afc2; re-confirm each at the tree the worker starts from):
  - **`sdk`'s `src/defaults/run-flow.ts`:** the module doc :1–25 (its "then one `flow.context.bound` joins them" at :10–13); `RunFlow` :134–159 (`requests()`'s doc :155); `CoveredRequest` :160–165; `keyOf` and the once-bound table `bound` :307; `byCall` :309; `latest` :310; `covered` :312; `seeded` :346; `segmentFact` :348–390; `rebind` :392–511 (`latest` set at :500); `request` :512–564 (the composition :537–553, the context :554, `latest` set at :556, `covered` pushed at :558); `check` :568–596 (an `arguments` derivation from `latest`); `requestCheck` :597–620 (`byCall`); `requests` :622.
  - **`authority`'s `src/flow.ts`:** `checkInputs` :297–310 (1 to 32 inputs, else `bounds_exceeded`; `prior` counted with them at :415); `derive` :406–413; `context` :414–437 (the record's `inputs` and `prior`, the indicator); `label` :460; `currency` :461–472.
  - **`contracts`:** `labels.ts:50–70` (`joinFlowLabels`); `sources/flow.ts:201` (`flow-context-bound@1`'s `inputs`, `minItems` 1) and :213 (`FlowContextBoundSchema`); `vocabulary.ts:443` (`FLOW_LIMITS`).
  - **The call site:** `run-context.ts:304–324` (`bind(call, attempt, body)`, once per call and attempt); `composed-run.ts:820–829` (`runFlow` built, `options.flow` as the probe), :1761 (`flow.request`), :1978 (`flow.rebind()` in `finish`); `composed-resume.ts:63–70` (`resumeRun` takes `BuildOptions` and builds through `resumedBuild` :130, whose `buildRun` options at :302–309 forward `definitionDigest`, `commit`, `channel`, `sessions`, `held` and `release`, never `flow`: ADR-326 decision 7, "`resumeRun` does not forward the test probe"); `packages/kernel/src/kernel.ts:1418–1425` (the recorder's `requested` awaited whole before the next pull).
  - **Read for the leak only:** `composed-engine.ts:475–479` (`approvalsOf`, `fencesOf`, `budgetsOf`), :619–633 (`keep`, deleting only `budgetsOf`), :844–848 (`approvals` for a run not held), :890 (`fence`); `composed-run.ts:2449–2451` (the closures kept).
  - **Read for the consumers only:** `authority/src/secret.ts` (`checkSecretUse` reads `isAuthentic` and `currency`); `run-disclosure.ts:140–200` (`capturingRun`, by digest); `sdk/test/census.ts:95–245` (no oracle reads a flow record); `ledger/src/append.ts:380–620` (no payload is validated against its kind's schema at append).
  - **Tests:**
    - `sdk`'s `test/flow-support.ts`: `flowWorld` :39, `talk` :68, `windowed` :79, `flowRun` :93–124, `ofKind` :128;
    - `sdk`'s `test/composed-flow.test.ts`: the kinds case :49–79; the flow-cover case :81–156 (its segment loop :120–129, its `toContain` at :126, the prior chain :148–155); the flow-table case :158–229 (its `[32, 8]` at :218 and its digest checks :219–228); the resume case :257–298; the refusal case :331–346;
    - `sdk`'s `test/approval-support.ts`: `startAsking` :131 (its `build` :127–128), `resumeAsking` :174–198 (`resumeRun` at :184);
    - `sdk`'s `test/composed-context.test.ts`: the edit case :447–474 and `redactFirst` :477–506;
    - `sdk`'s `test/composed-rebind.test.ts` (:86–146, the twin records), `composed-scan.test.ts:102–104`, `composed-model.test.ts:115`, `composed-recorded-request.test.ts:71–73`, `request-check-support.ts:30, :44`, `composed-secret-use.test.ts:251, :347`, `run-egress.test.ts:412`;
    - `reference-agent`'s `test/nft1.test.ts`: `OUT` :38, `COMMAND` :40–41, the record's counts :205–206, the record case :270–290, the held-record case :310; `test/nft-lines.ts` (`SOURCES.nft1`, T99a's path); `test/support.ts:62–69` (the case's cleanups).
- **`DEFERRALS.md` rows** (read only): D-T70-2, D-T99-1, D-T99a-1, D-T94l.1-1, D-T94n.1-1 and D-FIX.5-1 (the D-row form).
- **LEDGER:** `OPEN FINDINGS`, the NFT-1 growth line added at T99b's insert, and FIX.5's CLOSED line (the form).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T99a's close as `_coordinator/2026-12-12-chain-notes-at-5108afc2.md`, SHA256 `71f2ec58d4d44d16fea6e4ca39474cffb040621faf73be71cfb53fd42bdf2b8e`): T70, T94l.1, T94n.1, T94n.6, FIX.5, T99a and "Records"; T99b's once the coordinator adds it.

## In scope — deliverables

1. **The fan-in** (ADR-391 decisions 1 to 4, superseding ADR-326 decision 6's "dropping none"). In `run-flow.ts`:
   - **The joined set.** The run flow keeps one set of the segment facts already joined: a fact is added only after the `flow.context.bound` whose join it entered commits, directly or through a `retained-state` derivation. Facts are compared by identity: the once-bound table's value for a key (`keyOf`, the ref and chunk), or the rebind's seeded fact.
   - **The request.** After the segment loop, the request takes `prior` once (the run's `latest`). Its new facts are its distinct segment facts not in the set, in segment order. The context joins them with `prior`.
   - **A request with no new fact** (a retry re-projected over the same chunks, ADR-355 decision 4; a summariser's request over joined history) names its first segment fact again, since `flow-context-bound@1`'s `inputs` holds at least one item (`contracts/src/sources/flow.ts:201`). The join is idempotent, so its label is the same.
   - **The composition stays.** Past `FLOW_LIMITS.inputs`, the new facts (with `prior` counted) compose through `retained-state` derivations over the request's body, as at 5108afc2.
   - **A refusal marks nothing.** A refused segment, derivation or context leaves the set and `latest` unchanged, so the next request joins those facts.
   - **A resume.** The set is the run flow's own, in process, and a resumed run's flow starts with it empty; the rebind is unchanged. So a resumed run's first request joins all of its segment facts once, with the rebound `prior`, and later requests only new ones (design point 3).
   - **`CoveredRequest`** gains `prior` (internal; `run-flow.ts` is not exported). `inputs` stays the facts its context names. The module doc (:10–13) and `requests()`'s doc say so.
2. **The cases** (AC1 to AC5; notes.md § 4), in a new file `packages/sdk/test/composed-flow-fanin.test.ts` over `flowWorld` and `flowRun`, with two helpers in `test/flow-support.ts`:
   - `fullJoin`, the label check computed both ways (AC2);
   - `redactFirst`, moved there from `composed-context.test.ts` (its body unchanged), which then imports it and drops the imports only `redactFirst` used, `err` (:7) and `createGovernance` (:8); `RunRef` (:522) and `refusal` (re-exported at :556) stay.
3. **The landed flow-cover case** (`composed-flow.test.ts:120–129`) reads the chain (AC6), and `approval-support.ts`'s `resumeAsking` takes an optional `build`, forwarded to `resumeRun` beside `channel`. So that AC4's probe is told the resumed run's flow, `composed-resume.ts`'s `resumedBuild` forwards `options.flow` to `buildRun` beside the six options it forwards (:302–309), one line; the engine's `buildOf` never passes `flow` (`composed-engine.ts:720–730`), so only a test reaches it, and ADR-391 records it beside ADR-326 decision 7's "does not forward".
4. **The mutants** (AC7), run and not committed.
5. **The evidence run** (AC9): T99a's `COMMAND` with `T99A_NFT1_OUT` naming `docs/build/reports/FIX.6-nft1-macos.json`, with no test-code change.
6. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - `sdk` 0.17.5 → 0.17.6, a patch;
   - `README.md`'s "Flow facts and secret use" bullet (:321) gains one sentence, and its evidence row (:507) names the new file;
   - the LEDGER's CLOSED line for the fan-in;
   - the close notes on D-T99-1, D-T70-2 and D-T70-6, and D-FIX.6-1 opened (kind D, REC.2);
   - ADR-391.

## Out of scope

- **`contracts`, `authority`, `ledger`, `context`, `kernel`, `reference-agent` and every package but `sdk`.** None changes. The record kinds, their schemas, `createFlowFacts` and `joinFlowLabels` stay. If option A needed one of them, the worker stops and returns.
- **Option B, the whole-run reads** (`packages/ledger/src/sqlite.ts:673–712`; `context`'s `requests.ts`): it moves the `ledger` and `context` API reports. REC.2, through D-FIX.6-1.
- **Option C, group batching:** it changes the durable-before-return contracts and `createFlowFacts`'s one group per fact, and would still miss 5 ms on macOS under `fullfsync`. REC.2.
- **The O(k) content work a step** (the diagnosis's third cause: every chunk redacted and sealed again, `packages/ledger/src/content.ts:533–560`; about four content reads per history item and four transcript folds, `run-context.ts:394–469`). A label stays bounded by the run's distinct provenances. REC.2.
- **NFT-1's macOS p50.** One `fullfsync` group exceeds 5 ms on the named Mac, so the line stays held and provisional; a §14.2 restatement is the operator's (ruling 1, point 8). REC.2.
- **The engine's run maps** (`approvalsOf`, `fencesOf`; § Notes, "The leak"). REC.2.
- **The NFT report's NFT-1 lines.** FIX.6 writes a record, not a report. `nft-lines.ts` reads T99a's record by its fixed path and is `reference-agent` test code, which T99b changes. T106's LV-11 run rebuilds the lines (D-T99-1).
- **Any change to a landed test's world lifetime** (`reference-agent`'s `support.ts:62–69`, `nft1.test.ts`).
- **The live legs.** No LV cell is claimed (T101, T106, T121).

## Acceptance criteria

- [ ] AC1 — Growth bounded (deliverables 1 and 2). One composed run in `flowRun`'s form: 40 answers, each naming one `shell` call to a `talk` program of a few bytes, then "Done", under the reference definition's `default@1` (41 requests; 41 of 100 steps, so no warning or notice). The run completes, and:
  - **no `retained-state` derivation is committed** (each request's new facts fit one record);
  - **each `flow.context.bound` names only new facts:** its `inputs` are exactly, in segment order, its request's distinct segment facts that are no segment of an earlier covered request, or its first segment fact when none is new;
  - **the inputs and groups a step stay flat:** a step is the records from one `model.call.requested` up to the next. The largest count of distinct commit groups (the envelope's `commit`, as `nft1.test.ts:206` counts them) over steps 31 to 40 is at most the largest over steps 2 to 11, and so is the largest sum of the `inputs` lengths of a step's `flow.derivation.recorded` and `flow.context.bound` records (a context's `inputs` alone stays at most 32 at 5108afc2, the composition capping it, so it shows nothing);
  - **every label equals the full join** (`fullJoin`, AC2);
  - the case also records each step's flow-record payload bytes (`JSON.stringify` of the step's `flow.*` payloads) and prints them once, for the PR, without asserting them.

  At 5108afc2 the first three legs fail: the derivations appear once a request holds 32 facts, and the groups and the summed inputs rise with k. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Each label equals the full join, computed both ways (`fullJoin(flow)` in `flow-support.ts`). For each covered request i, in order, with `label` = `flow.facts.label`:
  - **the way 5108afc2 computes it:** `joinFlowLabels` over every segment fact's label of request i and its `prior`'s;
  - **the flat way:** `joinFlowLabels` over every segment fact's label of requests 0 to i, with request 0's `prior` (a resumed run's rebound context) when it has one;
  - each deep-equals `label(fact)` of request i's context.

  It runs in AC1, AC3, AC4, AC5 and AC6, and passes at 5108afc2 and after: it is the invariant FIX.6 keeps. M2 fails it only where a request's new facts hold no model turn (AC5's requests 91, 92 and 94): a new `model-output` fact carries its call's context label, so elsewhere the label is the full join without `prior`. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — Redaction. `flowRun` with `k.before` redacting the run's first tool output at its second request, through `redactFirst` (as `composed-context.test.ts:447–474` does), then two more `shell` answers. The run completes, and:
  - the request after the redaction renders the placeholder under a new chunk (ADR-326 decision 3; `run-flow.ts:215–220`), so its fact is new and is among that context's `inputs`;
  - that context names no fact that is a segment of an earlier covered request (fails at 5108afc2, which names every segment);
  - the redacted output's first fact is not a segment of that request and is in the flat join through its earlier request;
  - every label equals the full join (AC2).

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Resume with T94n.1's rebind. In the landed resume case's form (`composed-flow.test.ts:257–298`): `startAsking`, `until` suspended, stopped `evicted`, then `resumeAsking` with `build: { flow: { observe } }` and one more answer naming a `shell` call the world's backend answers, so the resumed run makes at least two requests. Over the resumed run's flow:
  - **its first request's `prior` is the rebound latest context** (the rebind's last `flow.context.bound` after `ledger.run.resumed`, by its sealed label's digest), and **it names every one of its segment facts** (the re-join; design point 3);
  - **its second request names only facts that are no segment of its first** (fails at 5108afc2);
  - every label equals the full join (AC2), the flat way starting from the rebound `prior`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The request with nothing new, and the refused request, driven directly through `k.before` in the flow-table case's form (`composed-flow.test.ts:158–191`: history-tier chunks with their own refs and chunks, a lineage, the first request's body), over a run whose probe wraps the label store (`FlowProbe.labels`, ADR-326 decision 12) so that, while a flag is set, it refuses to seal a label with more than one source:
  - **request 91** over three new chunks A, each of a root source (a tool result's, as the table's rows are): ok; it names A's three facts;
  - **request 92** over A again: ok; it names exactly one input, A's first fact, with request 91's context as `prior` (fails at 5108afc2, which names three); every committed `flow.context.bound` in the run has at least one input;
  - **request 93** over A and two new root chunks B, with the flag set: refused at its context (B's roots, each of one source, seal and commit; the context's label has many); no `flow.context.bound` commits for it;
  - **request 94** over A and B, the flag cleared: ok; its `prior` is request 92's context, and it names exactly B's two facts (fails at 5108afc2, which names five);
  - **request 95** over 40 new root chunks C, each a tool result's as A's are: ok, composed through `retained-state`; **request 96** over C again: ok; it names exactly one input, C's first fact (fails at 5108afc2 and under M7, which compose C's facts again);
  - every label equals the full join (AC2).

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The landed flow-cover case reads the chain (`composed-flow.test.ts:120–129`; it holds the summariser's compaction, so it is the compaction case). Its `expect(req.inputs).toContain(s.fact)` (:126) becomes: each segment's fact is among its context's `inputs`, or among an earlier covered request's segments in the run. Its comment (:125) says so, and the case calls `fullJoin`. Every other assertion of the case is unchanged: one fact per key, each fact one root or non-`retained-state` derivation, each context's `prior` the one before. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The mutants, each failing its named cases, none committed. The PR names each mutant, its diff and its failing cases:
  - **M1, "dropping none" restored** (the new facts taken as all of them): AC1's first three legs, AC3's second, AC4's second, AC5's requests 92 and 94;
  - **M2, `prior` dropped from the context** (`facts.context(…, {})`): AC2 in AC5 (requests 91, 92 and 94), AC4's first leg, and the landed prior chain (:148–155);
  - **M3, the facts marked joined before the context commits:** AC5's request 94 (it names A's first fact only, not B's two; B's roots share A's provenance, so the label alone would not show it);
  - **M4, an empty `inputs` for a request with nothing new** (`checkInputs` counts `prior`, so it commits): AC5's request 92 (no input, and the "at least one input" leg);
  - **M5, the rebind's seeded facts marked joined:** AC4's first leg;
  - **M6, the composition removed** (the context over all new facts, past 32): the landed flow-table case (:158), its request refused `bounds_exceeded`.
  - **M7, only a context's direct inputs marked** (a composed `retained-state` derivation's own inputs left out of the set): AC5's request 96.

  Each mutant builds before its run is read (chain notes, T97b). *(deterministic · layer: fixture-verified)*
- [ ] AC8 — No other landed assertion changes, and the gate passes on the final tree in the build's forms.
  - **Every other landed assertion passes unchanged,** and the PR lists each file that reads the changed path or counts flow records (notes.md § 4.2):
    - in `sdk`: `composed-flow.test.ts` but AC6's lines, the flow-table case's `[32, 8]` (:218) and its digest checks (:219–228) included; `composed-rebind.test.ts`; `composed-scan.test.ts`; `composed-model.test.ts`; `composed-recorded-request.test.ts`; `composed-request-check.test.ts` with `request-check-support.ts`; `composed-secret-use.test.ts`; `run-egress.test.ts`; `composed-context.test.ts` (its edit case, `redactFirst` imported); and every other `sdk` case;
    - the kits: the composition census (`sdk`'s `test/census.ts`), krn-221's member kits, T97c.1's secret census (`tooling/test/secret-census-run.test.mjs`) reading `secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)`, `tooling/test/sdk-composed-containment.test.mjs` and `tooling/test/sdk-composed-macos.test.mjs`;
    - in `reference-agent`: `nft1.test.ts`'s short-run case and its held-record case (T99a's path, unchanged), and every other case.

    If another must change, the worker stops and returns.
  - **The gate:**
    - forced typecheck;
    - the forced matrix on both Node lines, `pnpm test:tooling` with it;
    - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0: new and changed code follows `docs/contributing/style.md`; its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class; each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
    - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
    - `pnpm api` drift and semver: `sdk` 0.17.6, a patch, with `api/package.api.json` moving only its version line and `api/index.api.json` unmoved; every other package unmoved; `pnpm-lock.yaml` unmoved. If the gate sizes anything else, the worker stops and returns;
    - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
    - the composition census passes, with no entry added (§ Notes, "The census and the kits");
    - krn-221's member kits pass unchanged;
    - both sweeps;
    - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.
  - **Host safety:** the fixture backend only (no real `/usr/bin/sandbox-exec` in any new or changed case), `no-network.js` first, loopback only, per-test temporary roots, no real home, no wall-clock sleep, fake credentials only.

  The PR records the size against this budget, read at up to 1.75 times, with a per-file breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The evidence run (deliverable 5; notes.md § 5). On the final tree, after a forced build (`reference-agent`'s driver imports `sdk`'s `dist`), from `packages/reference-agent`, alone, on AC power, with T99a's rules (its run ledger :15 and :59):
  - **the command:** `COMMAND` (`nft1.test.ts:40–41`) with only `T99A_NFT1_OUT` changed, to `"$PWD/../../docs/build/reports/FIX.6-nft1-macos.json"`; Node 26.13.0 from the toolchain path; `--testTimeout=1800000` for that command only;
  - **around it:** `pmset -g batt` reads AC power before and after; `pmset -g log`'s last Sleep, Wake and DarkWake lines before and after show none inside the window; the load, swap and free disk before and after (the record holds load and swap). A sleep or wake in the window voids the run, which is repeated once; a second void returns to the coordinator;
  - **the record** passes `checkTimingClaim` (the case asserts it) and is committed as written, its SHA256 in the run ledger;
  - **the PR and the run ledger report, beside T99a's record:**
    - the per-step fit: for each of a run's 199 samples by step, the median of its six runs' samples (the warm-up run's and the five measured runs'), fitted by least squares to a + b·k + c·k², with its RMS, and a linear fit's RMS, by a one-off command the run ledger names (`python3 -I -B` or `node`, reading both records, writing nothing tracked); T99a's is about 85 + 2.60k + 0.0308k² ms;
    - the records and commit groups a run and a step (the record's `events` and `groups`), against T99a's 4,614 and 4,407 (23.07 and 22.04 a step);
    - the stream bytes: neither record holds them (the driver writes counts, not bytes), so the PR gives AC1's flow-record bytes a step at 5108afc2 and after, from the case's printed line;
    - p50 and p99 across the runs, and the warm-up run's resident set, each beside T99a's.

  NFT-1 stays held whatever the figures. *(agentic · layer: fixture-verified)*
- [ ] AC10 — ADR owned: one (ADR-391). It records:
  1. the fan-in: the joined set, "already joined" exactly (notes.md § 2.2), the request with nothing new, the composition kept, a refusal marking nothing;
  2. why each label is unchanged (the join's algebra; `prior` always joined), and that this supersedes ADR-326 decision 6's "dropping none" for the record's `inputs` only, keeping the rest of decision 6;
  3. the resume: the rebind unchanged, and the first request's re-join, with its reason (design point 3); and `resumedBuild`'s forwarded `flow` (deliverable 3), which supersedes ADR-326 decision 7's "`resumeRun` does not forward the test probe" for the test probe only (ruling 1 for FIX.6, point 2);
  4. the consumers (notes.md § 3): each reader of `flow.derivation.recorded` and `flow.context.bound`, and how it reads after;
  5. the evidence run's figures beside T99a's (AC9), and that the NFT report's NFT-1 lines stay T99a's for T106;
  6. the forms not taken and why: option B, option C, a joined set kept on the ledger, a set rebuilt by the rebind, `prior` alone as a request's input, an empty `inputs`;
  7. the leak's reading (§ Notes, "The leak");
  8. what it leaves, as D-FIX.6-1's readings.

  It cites, never amends, ADR-326, ADR-336, ADR-355, ADR-240, ADR-389, ADR-387, ADR-325, ADR-311 and ADR-340, and names its consumers (§ Notes). It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC11 — The records (deliverable 6). At the close:
  - **The LEDGER's CLOSED line** for the fan-in half of the NFT-1 growth finding, in FIX.5's CLOSED line's form, citing `(<change>; ADR-391)` (ledger lines § 6.2);
  - **notes, no flips,** on D-T99-1 (FIX.6's record beside T99a's; T106 rebuilds NFT-1's lines), D-T70-2 (a context names only new facts; LV-01 reads its label or its `prior` chain) and D-T70-6 (the same for LV-06's assembled context, retained state and compaction summary, at T116). A note on a row that already names the close's UTC date carries the full `date -u +%FT%TZ` stamp (chain notes, "Records");
  - **opened:** D-FIX.6-1 (kind D, REC.2), with ADR-391's readings and the finding's rest (ledger lines § 5.3).

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-909 and REQ-SEC-704 stay indexed to their owners, T99 and T70, in the manifest's generated index. This ticket stamps each as a part, naming what it holds:
- **REQ-ARCH-909:** NFT-1's measurement after the fix, on T99a's driver run alone by its `COMMAND`, a dated record with N = 5 runs after a warm-up run; NFT-1 stays held (ADR-391 decision 5);
- **REQ-SEC-704:** a composed run's whole model context propagates its label through the prior retained state, so each context's label is the full join of every segment and summary so far, across redaction, compaction and a resume (ADR-391 decisions 1 to 3).

The owners' rows and the LV legs stay theirs: D-T99-1 (LV-11, T106) for REQ-ARCH-909 and D-T70-6 (LV-06, T116 at GATE-LIVE-1) for REQ-SEC-704. D-T70-2 (LV-01, T101) holds T70's other three flow rows, which this ticket binds but does not stamp (§ Notes names them).

REQ-ARCH-909
REQ-SEC-704

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `sdk` assembles `authority`'s `createFlowFacts` as before and adds no mechanism (REQ-DX-110);
  - no new graph edge, no new public export, and no export's signature moves.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **every label unchanged:** AC2 in AC1, AC3 to AC6, with M2 (killed through AC5, AC4's first leg and the landed prior chain);
  - **a refused request marks nothing:** AC5's requests 93 and 94, with M3;
  - **a record's `inputs` never empty:** AC5's request 92, with M4;
  - **the composition kept past 32:** the landed flow-table case, with M6;
  - **a composed fact marked joined:** AC5's request 96, with M7;
  - the fence, lease, budget and flow checks, the secret-use check and the request check read labels and are unchanged (notes.md § 3).
- **one ledger identity:** every record kind and schema is unchanged; no `flow.label.bound`, model-output derivation or `flow.context.bound` is dropped; no group merges; each context still commits before its `model.call.requested`;
- **secrets:** fake credentials only;
- **live-first acceptance:** no LV cell is claimed;
- **reserved strings:** `retained-state`, `flow_fact_unbound`, `flow_fact_unauthenticated`, `flow_commit_failed`, `label_unsealed`, `bounds_exceeded` and `model.record_refused`, exactly as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Why identity.** A segment's fact is its key's once-bound value (`bound`, `run-flow.ts:307`), or a rebind's seeded fact, so the same segment in two requests is the same object. A redaction's re-rendering is a new chunk digest (ADR-326 decision 3), so a new key and a new fact, which is joined; the old fact stays in the chain through `prior`. A compaction's summary is a new `compaction` derivation from `latest`, so it is joined.
  2. **Why the set marks after the commit.** A fact is "already joined" only once a committed context holds it, so the next context's `prior` carries its label. A fact bound for a refused request is in `bound` but not in the set, so the next request joins it (AC5).
  3. **Why a resume re-joins once.** The set is in-process state, and a resumed run's flow is new. The rebind re-derives each recorded context over its own recorded inputs, so every label the set would have marked is already in the rebound `prior`. Rebuilding the set from the rebind would add a second rebind-time structure to save ⌈m/32⌉ derivations once per resume, while the rebind itself commits every flow record of the run again (ADR-336 decision 7). The re-join is idempotent, so the label is unchanged, and the rebind and its cases (M11–M13) stay as landed.
  4. **Why one fact for a request with nothing new.** `prior` alone would pass `checkInputs`, which counts it (`flow.ts:415`), but the record's `inputs` would be empty against `flow-context-bound@1`'s `minItems` 1. The ledger does not validate a payload against its schema at append (`ledger/src/append.ts`), so only a case can hold this (M4). Naming `prior` as the input with no `prior` field would break the chain the landed cases and the rebind read.
  5. **Why one set, not per context.** `latest` moves only forward, by a committed request, or by the rebind, which runs before a run flow's first request (`composed-run.ts:1978`). The kernel awaits each request's flow commits before it pulls again (`kernel.ts:1418–1425`), so requests do not overlap. So every fact in the set is in the chain ending at the `prior` the next request takes.
- **The consumers** (notes.md § 3). None relies on a context naming every segment directly:
  - **the secret-use check and the request check** (`check`, `requestCheck`): `checkSecretUse` reads the fact's authenticity and its label's currency, so an unchanged label gives an unchanged verdict;
  - **the rebind:** it reads each record's `inputs` and `prior` generically and derives each again over them, so a context naming fewer inputs rebinds to the same label;
  - **the disclosure gate's capturing run** (`run-disclosure.ts`): by digest; fewer intermediate labels, no item's coverage moves;
  - **the census, T97c.1's secret census and the byte scans:** no oracle reads a flow record; fewer records are scanned;
  - **the landed cases** in AC8's list: unchanged but AC6's line;
  - **LV-01 at T101 (D-T70-2):** a context's sealed label still joins every source edge; a check that every source reaches a context reads the label or follows `prior`. T101's note says so.
- **The census and the kits.**
  - **The composition census** (ADR-323; `sdk`'s `test/census.ts`) stays passing, with no entry added. No shipped component and no `RunEnv` seam is new. A census cell's requests hold fewer than 32 segment facts, so it commits no `retained-state` derivation before or after; its record counts stay and its contexts name fewer inputs.
  - **krn-221's member kits** run unchanged.
  - **T97c.1's census** reads clean, unchanged.
  - **The real kits** (`sdk-composed-containment.test.mjs`, `sdk-composed-macos.test.mjs`) run unchanged; no case there reads a flow record's inputs.
- **Versions** (notes.md § 8):
  - **`sdk` moves 0.17.5 → 0.17.6, a patch.** `run-flow.ts` is not exported, and `FlowProbe` and `BuildOptions` are internal (ADR-326 decision 12), so `api/index.api.json` does not move; `api/package.api.json` moves its version line (:4).
  - **`reference-agent`'s peer range** `^0.17.0` holds 0.17.6, so by ADR-340 decision 11's rule it does not move. Its `workspace:*` dev edge and the lockfile do not move.
  - `contracts`, `authority`, `ledger`, `context`, `kernel`, `testkit` and every other package stay.
- **The leak** (notes.md § 6). Confirmed: `approvalsOf` and `fencesOf` (`composed-engine.ts:475–477`) are set in `keep` (:621–624) and never deleted; only `budgetsOf` is (:629–631). So an engine keeps one entry per run it started or resumed, each a closure from its run's build (`composed-run.ts:2449–2451`), which may hold that build's scope [inf]. Each lifetime is designed: the fence is kept past exit for an erasure's compute stop (ADR-325; :476), and the approvals answer a run not held (ADR-311 decision 10; :844–848). Ending either needs a rule on which runs may still be erased or answered, an engine-lifetime decision outside the flow, and no suite can show a retention (no `--expose-gc` or `WeakRef` in `sdk`, `reference-agent` or `tooling`). So FIX.6 does not fix it, and D-FIX.6-1 reading (5) routes it to REC.2. NFT-1's resident-set growth across worlds is the case's own retention: its six worlds' cleanups run at the case's end (`reference-agent/test/support.ts:62–69`; ADR-389, Consequences). FIX.6 changes no world lifetime.
- **ADR owned:** ADR-391 (AC10). Its consumers are:
  - **T100:** its dry runs commit the fixed flow; the latest NFT report stays the one whose line is measured;
  - **T101** (D-T70-2, LV-01): each context's label, or its `prior` chain, shows every source;
  - **T106** (D-T99-1, LV-11): the driver rerun over the built packages, which include FIX.6, and NFT-1's report lines rebuilt from that record;
  - **T116** (D-T70-6, LV-06): each assembled context's, retained state's and compaction summary's label, read from the label or the `prior` chain;
  - **T121:** the re-checks at GATE-LIVE-1;
  - **GATE-G1:** NFT-1's held claim with T99a's and FIX.6's figures, each with its Node line (ruling 1, point 6);
  - **REC.2,** for D-FIX.6-1's readings.
- **The records.**
  - **At the insert** (by the coordinator): no `DEFERRALS.md` row changes. The finding's OPEN FINDINGS line stands from T99b's insert. T100, T101, T106, T116, T121, GATE-G1 and REC.2 take notes (ledger lines § 4).
  - **At the close** (ledger lines § 5 and § 6): the CLOSED line; the notes on D-T99-1, D-T70-2 and D-T70-6, no flips; **D-FIX.6-1** (kind D, REC.2) opened. D-T99a-1 holds NFT-6's readings only, so the re-run does not bear on it and it takes no note.
- **The outdated statements** (notes.md § 7). Each is recorded without an edit of a landed record:
  - **ADR-326 decision 6's "dropping none"** (:39): superseded for the record's `inputs` by ADR-391. ADR-326 takes no line (BM-ADR-01). Its Consequences' "coverage is read from the record alone" (:53) still holds for each request's cover and its label; the segments behind a context are read through `prior`. ADR-391 says both.
  - **ADR-389's Consequences** (:42, the growth and the counts, "findings for the coordinator, not for this record to explain"): explained by ruling 1 and superseded as the latest NFT-1 figures by FIX.6's record. Recorded in ADR-391 and D-T99-1's close note. Its consumer line for T100 (:10, the latest dated report per line) stays true, since FIX.6 writes no report.
  - **T99a's run ledger and PR body** (the growth, the groups and the resident set as open findings): records of their time, answered by the LEDGER's finding line and its CLOSED line, and by D-FIX.6-1.
  - **T99b's records,** where they read T99a's growth or counts as current [T99b]: the coordinator's re-anchor found none (ADR-390, T99b's run ledger and its PR body read none of T99a's growth or counts as current), so D-T99b-1 takes no note (ruling 1 for FIX.6, point 3).
  - **D-T70-2's "How to verify"** ("each model context's `flow.context.bound` joins … with every source edge"): true of the label. D-T70-2's close note says how LV-01 reads it.
  - **The chain notes'** T94l.1 and T99a entries: the coordinator's to update.
- **The ids this ticket binds but does not stamp:** REQ-SEC-702, -703 and -705 (T70's; authenticated facts, the join, the indicator: each unchanged and read by the label) and REQ-DX-110 (T94o's close; `sdk` assembly code, no mechanism). The PR names them.
- **The spec.** REQ-SEC-703 asks for the join by reader intersection and least trust with origin and generation edges retained; REQ-SEC-704 asks that labels propagate through whole contexts and retained sessions. S5 §4.2's model-prompt row (:151) asks for the join of all visible inputs and the prior retained state, and its recovery (:182) for labels rebuilt from durable receipts. Each holds of the label, and each edge is retained through `prior`. S5's proposed finite limits (:163, 4,096 nodes and depth 64) are not implemented at C0 (`FLOW_LIMITS` has none), and the `prior` chain's depth already grew one a request at 5108afc2. No spec change is needed, and no `contracts` type changes.
- **Ruled:**
  - **By ruling 1 on the NFT-1 growth finding:** the route (option A, round 1, `sdk` only, no `contracts` change; point 2), what goes to REC.2 (point 3), the row, base and ADR (point 4), what FIX.6 shows (point 5), the leak's handling (point 6) and the records (point 7).
  - **By this insert's START:** the cases, the evidence run, the leak, the versions, the host-safety rules, the ADR and the size.
  - **By ruling 1 for FIX.6:** review 1's findings, finding 1 by its first option (the forwarded `flow`), the review points below as drafted, and the re-anchor at 9d50783d.
- **Review points** (the drafter's choices, for the coordinator):
  1. **The `[32, 8]` at `composed-flow.test.ts:218` does not change** (ruling 1, point 5 expected it to). That case binds 40 facts new to the run (refs 9000 to 9039), so they still compose [32, 8], and its digest checks hold, before and after. The landed assertion that changes is :126 (AC6). AC1 shows the growth instead.
  2. **The re-join at a resume** (design point 3), rather than a set rebuilt by the rebind.
  3. **One fact named again** for a request with nothing new (design point 4).
  4. **`redactFirst` moved** to `flow-support.ts`, not copied (deliverable 2).
  5. **The evidence run reports, never asserts** (AC9), and adds no check of FIX.6's record. T99a's held-record case keeps reading T99a's path.
  6. **The fit as a stop** (§ Stop clauses): a k² term above half T99a's means the fan-in was not the cause the diagnosis ranked first.
- **Points left to the worker,** each recorded in the ADR:
  - the joined set's name and place in `runFlow`;
  - the new test file's helper names, its world labels and run numbers;
  - the talk program and its bytes in AC1, and the asked world's program in AC4;
  - the probe's refusal code in AC5 (an existing registered code, `label_unsealed` or `store_refused`).
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion would change beyond AC6's, or a landed predicate would move (AC8);
  - a label would change in any case, or AC2 fails at 5108afc2;
  - a package other than `sdk` would need a source change, a `contracts` schema or type would change, or a spec change would be needed;
  - the gate sizes a version other than `sdk`'s patch, or moves `api/index.api.json`;
  - any change outside `sdk`'s `src/defaults/run-flow.ts`, the forwarded `flow` in `src/defaults/composed-resume.ts` (deliverable 3), `README.md`, `package.json`, `api/package.api.json` and `test/`, the record `docs/build/reports/FIX.6-nft1-macos.json` and the records;
  - AC9's fit has a k² term above half T99a's (about 0.0154 ms a step²), or the records a run do not fall: the record is committed as written and the coordinator rules before the close.
- **Host safety:** the fixture backend only in every new or changed case; `no-network.js` first; loopback only; per-test temporary roots; no real home; no wall-clock sleep; fake credentials only. The evidence run uses T99a's driver as committed, which runs the fixture backend and the scripted transport.
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at 5108afc2, against the tree the worker starts from (FIX.6's insert commit on T99b's close);
  - `sdk`'s version 0.17.5 and `reference-agent`'s `^0.17.0`;
  - `COMMAND` (`nft1.test.ts:40–41`) and `nft-lines.ts`'s `SOURCES.nft1`, as T99b leaves them;
  - spec :1205, :2308 to :2311, :4436, :4472 and :4869; S5 :135–163 and :182.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e). The `sdk` suite took 180.7 to 184.7 s at FIX.5's gate; AC1 adds one 41-request run.
  - **The driver.** T99a's committed run took 911 s; the worker held 1.5 GB at 5.5 minutes and 3.1 GB near the end (T99a's run ledger :59). Run it alone, after the gate, never beside a matrix.
  - **Mutants.** A mutant's kill must be its case's own assertion, and a mutant must build before its run is read (chain notes, T97b).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4). ADR-391 supersedes one clause of ADR-326, so ADR-326 takes no line.
  - **Watched gates:** the composition census; krn-221; the SIGABRT finding (no real-backend case changes here).
- **Size.** Raw counts, priced at 3.4 times, with 2.9 beside it; the source and the cases apart (notes.md § 9). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050. `redactFirst`'s removal from `composed-context.test.ts` is priced as it stands: a deletion is counted once.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `sdk`'s `src/defaults/run-flow.ts`: the module doc 4, the joined set with its doc 3, `request`'s fan-in 14, `CoveredRequest`'s `prior` 2, `requests()`'s doc 1 | 24 | 82 | 70 |
  | `sdk`'s `README.md`: the bullet and the evidence row | 2 | 7 | 6 |
  | `sdk`'s `package.json` | 1 | 3 | 3 |
  | **source** | **27** | **92** | **79** |
  | `sdk`'s `test/composed-flow-fanin.test.ts` (new): header and imports 20, helpers 18, AC1 22, AC3 20, AC4 26, AC5 34 | 140 | 476 | 406 |
  | `sdk`'s `test/flow-support.ts`: `fullJoin` 16, `redactFirst` moved in with its imports 32 | 48 | 163 | 139 |
  | `sdk`'s `test/composed-flow.test.ts`: AC6 | 7 | 24 | 20 |
  | `sdk`'s `test/approval-support.ts`: `resumeAsking`'s `build` | 3 | 10 | 9 |
  | `sdk`'s `test/composed-context.test.ts`: the import | 1 | 3 | 3 |
  | the same file: `redactFirst` removed | 28 | 28 | 28 |
  | **cases** | **227** | **704** | **605** |
  | **FIX.6** | **254** | **796** | **684** |

  Reports, the lockfile and the record are generated, unmoved or not counted, and the mutants are run, not committed. Review 1's additions, about 9 raw (`composed-resume.ts`'s forwarded option 1, `composed-context.test.ts`'s pruned imports 2, AC5's requests 95 and 96 about 6), about 31 at 3.4 times, are not re-priced: the whole stays near 827, under the read budget.
  - **At the measured rates, by class:**
    - **the source at FIX.4's 1.5 to FIX.3's 2.3** (FIX.5's 1.6 between): about 41 to 62;
    - **the cases at 2.0 to 2.5** (case work), with the removal as it stands: about 426 to 526;
    - **together:** about 467 to 588. FIX.5's 1.6 for the source and 2.5 for the cases give about 569.
    - No fitting rate puts FIX.6 past the read budget of about 1,050, and the 3.4-times price leaves about 254. So no cut is planned beyond the named one.
- **The worker's checkpoint.**
  - **What comes first:** the source, `fullJoin`, AC1 (the file's header, helpers and growth case) and AC6, with the version: about 110 raw, about 374 at 3.4 times and about 319 at 2.9 times. Then the worker measures, and states the measured figure.
  - **The rest** is about 144 raw: AC3, AC4, AC5, `redactFirst`'s move and `resumeAsking`'s option.
  - **The stop-past figure.** If the measured count is above about 493, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown. Here 493 is 1,050 × 374 / 796, so the stop catches a rate above about 4.5 times (493 / 110). The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC3 (redaction) and `redactFirst`'s move go out first, about 81 raw (about 208 at 3.4 times). AC5 then takes one more leg, a request over one of A's refs under a new chunk, as a redaction re-renders it (ADR-326 decision 3), about 6 raw, and the composed redaction case becomes D-FIX.6-1 reading (10).
  - **No split is planned:** the whole is about 796 at 3.4 times, under the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.** T99a's NFT-1 record showed the per-step overhead growing faster than linearly, and a read-only diagnosis at 5108afc2 ranked first the flow context's fan-in in landed `sdk` code. Ruling 1 on the NFT-1 growth finding routed it as option A and placed it here, after T99b and before T100, so that T100's dry runs use the fixed flow, and in any case before T101, whose LV-01 evidence SR-03 binds to the G0 build. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
