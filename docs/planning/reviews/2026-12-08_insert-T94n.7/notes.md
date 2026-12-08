# T94n.7: the drafter's notes (round 3, at T94n.6a's close)

Revised at 2026-12-08T08:45:32Z from `r1-applied/` (contract `9bb0693c…3d84`, ledger-lines `9cae9650…9b92`, notes `69eb9f64…ff81`) under ruling 5 for T94n.7, which carries out ruling 4's point 8. `round-1/`, `round-2/` and `r1-applied/` are untouched. The contract is written under its insert name, `095n_T94n.7__durable-run-receipt.md` (ruling 3, point 2; ruling 5, point 3), and the old-named working copy is removed; the frozen directories keep it.

## 1. Inputs, each re-hashed equal before reading

- **This round's work files:**
  - ruling 5 for T94n.7, `1231bef0…5325`;
  - ruling 4 for T94n.7, `e86bb72f…bad4`;
  - ruling 3 for T94n.7, `dedb46e3…a5` (point 2: the file name);
  - review 1, `BUILD/inserts/T94n.7/review-1.md`, `3de87e4c…aa5`, the hash ruling 4 gives (findings 1 and 6, and point (a)'s AC8 bullet);
  - the working files, each equal to `r1-applied/` (the hashes above, which ruling 4 gives);
  - `BUILD/tools/accepted-warnings.txt`, `859c5bc6…f258`, 89 lines, as ruling 5 expects (read for the validator run only).
- **Earlier rounds' inputs,** unchanged: the START `33b2b369…ecaa`, rulings 1 and 2, `plan-r2.md` and `plan.md` (`r1-applied/notes.md` § 1).
- **The committed tree at 8e6180f5 only** (T94n.6a's close), read one file at a time with `git show`, `ls-tree` and `grep`, plus the one `archive` for the validator run. No other commit was read this round, no stub was placed, and no other insert's working file was read.
- **One look back.** To compare blobs with 92d070a5 without reading it, my own session transcript was searched once for `ls-tree` blob ids recorded in round 2. None had been recorded, so § 2's confirmation rests on the reads at 8e6180f5 alone.

## 2. The re-anchor at 8e6180f5 (ruling 5, points 1 and 2)

- **Method.** Every `file:line` in the contract and in these notes was read at 8e6180f5.
- **Unchanged since T94n.4c's close** (ruling 5, point 2's last fact), confirmed at 8e6180f5:
  - every `contracts`, `ledger` and `kernel` anchor reads the same text at the same line (the contract's § Load);
  - `ledger/README.md` is blob `fee03ba1` at 8e6180f5, the blob round 2 found at 92d070a5 and 4507151d;
  - `composed-engine.ts` (915 lines) and `composed-engine.test.ts` (203 lines) have each anchor at its round-2 line, but for the corrections below;
  - the versions are unmoved: `contracts` 0.35.6, `ledger` 0.17.2, `kernel` 0.13.0;
  - the landed run ledgers and PR bodies of T94n.5 to T94n.6a and FIX.0 name no path under `packages/contracts/`, `packages/ledger/` or `packages/kernel/`, nor `composed-engine.ts`; each records `kernel` 416 and `ledger` 211 tests; T94n.6a's run ledger has "no `contracts` or other-package `src` change", and T94n.6's PR body "`contracts` and its registry are unchanged".
- **Moved** (round 2's anchor → 8e6180f5's):
  - `sdk/src/defaults/composed-run.ts`:
    - `BuildOptions` :335–355 → :345–366;
    - `startCensusRun`'s start :474 → `startCensusRun` :477–489, its `startRun(request, deps, { census })` at :487;
    - `startRun` :479–552 → :491–575 (`kernel.start` :548);
    - the `admitting` wrap :2000–2032 → :2047–2079, its `createRun(header, ...rest)` at :2052–2053;
    - new anchors: `buildRun` :645, the store's `ledger` :684, `runCalls` with `ledger` and `reader` :702–705, the `capabilities` getter bound :720–721.
  - `sdk/src/defaults/run-model.ts`: the `ledger` seam and its spread :174–181 → :224–231 (`createRun(...a)` :227–228).
  - `sdk/src/defaults/run-context.ts`: the header reads :335, :440 → :386, :492.
  - `sdk/test/live-safety.test.ts`: `TESTS` now ends with T94n.6a's entries, :262–270.
  - `sdk/api/index.api.json`: `RunLedger` :637 → :653 (in `LiveStore`); the namespaces :1036–1051 → :1065–1080.
  - Unmoved: `sdk/package.json:46` (`^0.17.0`), `pnpm-lock.yaml` :225 and :266–268.
- **Corrected** (files unchanged, anchors made exact):
  - `composed-engine.ts`: `launch` :655–692 → :655–693 (review 1, finding 6); the in-memory journal :836–845 → :836–846 (its closing `},`); the committer and its key's close :370–377 → :369–377;
  - `composed-engine.test.ts`: AC1 :44–72 → :44–71 (review 1, finding 6);
  - `tooling/scan/imports.mjs`: `packageOf` :66–72 → :65–72.
- **Added anchors:** `contracts`' `run/seams.ts` (`Ledger.createRun`, :154–159); `ledger`'s `RunLedger.reader` (:278) and the implementation's `headerGroup` call (:1500–1505); `kernel`'s `keyOf` and `add` (:150–155), the commitment (:388), the per-key wait (:391–400), `recordOf` (:105–106) and `kernel.ts:1078`; `composed-engine.ts`' `startEnginePlane` (:352) with `reader` (:357) and `c0Methods` over `runPart` (:847–848); `run-model.ts`' `capabilities` (:121) and `strictOf` (:124–147).
- **Versions at 8e6180f5** (each from its `package.json`): `contracts` 0.35.6, `ledger` 0.17.2, `kernel` 0.13.0, `effects` 0.6.0, `sdk` 0.16.1, `authority` 0.11.1, `egress` 0.6.0, `model` 0.8.0, `model-aisdk` 0.2.0, `instructions` 0.3.1, `budget` 0.4.1, `context` 0.8.0.
- **Tags.** Every [T94n.5], [T94n.5a], [T94n.5b], [T94n.6] and [T94n.6a] tag is dropped, each claim checked at 8e6180f5 (§ 4.6 and § 7). The [T94n.4c] tags, which ruling 2 asked for at T94n.4c's close, are dropped too, since their claims are re-read at 8e6180f5 like every other (§ 12, point 9).

## 3. Round 1's choices, as the split and review 1 leave them

1. **D-T94n.2a-1 is taken in.** Now T94n.7a's (§ 7).
2. **Revision 2 of each kind only where it is needed.** The header's for a `runs/start` run is here; the intent's on the decide path is T94n.7a's.
3. **The journal rebuilds the kernel's receipt from the header group alone.** Kept here, with review 1's skips (§ 4.3).
4. **D-T77-4's `operationId` and `reason` are not taken.** Kept here; the row flips at the close, with them carried by D-T94n.7-1's readings 2 and 3 (ruling 4, point 4).
5. **The not-reloaded case's mutant in `authority/test`.** Now T94n.7a's.
6. **No new `sdk` test file.** Kept here; the receipt's cases join `composed-engine.test.ts`.
7. **`ledger`'s README takes the held-store correction.** Kept here; DOC.0 and T94n.5 to T94n.6a left the file unchanged.

## 4. The design points, with their evidence

### 4.1 The form

- **`heniochos/ledger/run-created@2`.** Revision 1's members are unchanged (`contracts/src/sources/bodies.ts:112–126`: `specVersion`, `conversation`, `principal`, `participantClass`, `correlate?`, `parent?`, `forkOf?`, `continues?`, `task?`, `effectiveEnvelope?`). It adds a required `submission: { operation: operationRef(), request: requestCommitment() }` (`run.ts:228–230`; `identity.ts:154–163`).
  - `OperationRef` is `{ scope, principal, id }`, with `id` the bounded `id("operation")`.
  - The commitment is `{ domain: "scoped-request@1", scope, epoch, digest }`, keyed (`hmac-sha256:`), so no plaintext request reaches the header.
  - `specVersion` stays `heniochos/ledger@1` (`ledger/src/versions.ts:68–89`).
- **Registration** (ADR-304 decision 9): `runCreatedRevisionSources`, one object, appended to `SchemaSources` (:157–225) and `schemaSources` (:227–296) after `requestDecisionSources`, still the last group at 8e6180f5.
- **Exports and reachability.** `RunCreatedBodyV2` is exported from `@heniochos/contracts/run`. Its API report (`api/run.api.json`) already exports `OperationRef`, `RunHeader` and `EffectiveExecutionEnvelope`, and holds `RequestCommitment`, `ContentRef`, `EventSeq` and `StoreScope` as internal. So no declaration becomes newly reachable, which `semver.mjs:193–196` would size `signature-changed`.
  - The root export `RunCreatedBody` is untouched.
  - Its admissions row (`api/admissions.json`, REQ-DX-113) copies `RunCreatedBody`'s (:376: `ledger`, `kernel`, `trace`; `ledger-payload`), as `EffectSettledBodyV2` and `GrantIssuedV2` copied theirs.
- **`kind-fields.json:76`** (`ledger.run.created`): `"versions": [1, 2]`, `"contentSlots": ["task"]` unchanged. Its basis is appended with "; revision 2 adds the run submission's operation and the engine's request commitment (`submission`), written only for a run the engine's `runs/start` launched, from which `ledger`'s receipt journal rebuilds its receipt (D-T77-4; T94n.7, ADR-357)".
- **What `pnpm api` and `pnpm semver` size** (`tooling/api/semver.mjs:164–270`):
  - `contracts`: one `schema-added`, one `payload-version-added` and one `export-added`, all minor-sized, so a patch in 0.x: 0.35.6 → 0.35.7. Every `^0.35.0` range holds.
  - `ledger`: `CreateRunOptions` gains a member, `signature-changed` (major-sized), so 0.17.2 → 0.18.0 (ruling 1, point 1). `createReceiptJournal` and `RUN_CREATED_REVISION` are two `export-added`. `headerGroup` (exported, `index.ts:88`) keeps its signature.
  - `sdk`: § 4.5.
- **No breaking `contracts` change:** no existing body, schema id, type or export changes, and ADR-256 decision 6's in-place header field is not taken.

### 4.2 Every reader of `ledger.run.created`

At 8e6180f5, every schema-id comparison in a package's `src` is on another kind:
- `authority`'s own kinds: `currentRevision` (`kinds.ts:124–138`; "Other kinds are not judged here", :122), `admit.ts:222`, and `continuation.ts:365`, :394 and :629;
- `model.call.requested`: `context`'s `REQUESTED_WITH_ASSEMBLY` (`requests.ts:90`, :147; `oracle.ts:300`) and `sdk`'s `run-flow.ts:400` (T94n.6's);
- `evals`' measurement documents (`record.ts:128`, :166), and `ledger`'s envelope type check (`append.ts:416`).

`egress/src/policy.ts:265`, `sandbox/src/workspace.ts:221` and `testkit/src/bundle.ts:411` compare document schemas, not record kinds. The literal `run-created@1` appears in `src` only in `contracts/src/sources/bodies.ts:125` and `ledger/src/header.ts:45` (`HEADER_SCHEMAS`).

Every reader below selects by kind and reads revision 1's members, which revision 2 keeps, so each reads revision 2 unchanged. `ledger`'s append admits version 2 once `kind-fields.json` lists it (`append.ts:454–459`), and the stores do not check bodies (`append.ts:1–6`; D-T93b-1).

| reader | anchor (8e6180f5) | reads | revision 2 |
|---|---|---|---|
| the spec-version check | `ledger/src/versions.ts:68–89` | `specVersion` | kept |
| the SQLite runs row | `ledger/src/sqlite.ts:812–832` | `principal`, `participantClass` | kept |
| the run search | `ledger/src/search.ts:71` | `conversation` | kept |
| the wait facts | `ledger/src/waits.ts:236–237` | `parent` | kept |
| the header order, and the drafts `ledger` owns | `ledger/src/header.ts:70`; `ledger.ts:1507` | by kind | passes by |
| the conformance suite | `ledger/src/conformance.ts` :799–824, :1250, :1659 | kinds | passes by |
| the kernel's state and header reads | `kernel/src/kernel.ts:2061`, :2080; `state.ts:165` | by kind | passes by |
| `context` | `requests.ts:143`, `state.ts:147`, `transcript.ts:108`, :181, :481 | by kind; `forkOf`, `task` | kept |
| recovery | `effects/src/resume.ts:312` | by kind | passes by |
| `evals` | `runner.ts:294` | by kind, `task` | kept |
| the hand-over's, F7's and the owner index's header read | `sdk/src/defaults/composed-engine.ts:181–196` (`headerOf`; the owner index :442–452) | `principal`, `conversation` | kept |
| the run context | `sdk/src/defaults/run-context.ts:386`, :492 | by kind | passes by |
| the journal (new) | `createReceiptJournal` | `submission` at revision 2 only | reads it |
| tooling tests | `composition-census` :341, `kind-fields` :474, `registry` :56, `scoring-runs` :306, `strategies-kernel` :84, `verifier-sandbox` :525 | kinds | passes by |
| stand-ins (writers at revision 1) | `kernel/test/census.ts:222`, `support.ts:321`, `ledger/test/fixtures/drafts.fixture.ts:39`, `authority/test/continuation-support.ts:257`, `evals/test/verifier-cases.ts:131`, :261 | — | unchanged |

The search, wait-facts, header-order and conformance rows are new this round: they read by the `CREATED` constant (`header.ts:22`), which round 2's search for the literal missed. Each was there at 92d070a5 too, since `ledger` is unchanged. No `testkit` source writes the kind. No committed record is left unreadable: revision 1 stays readable by all, and revision 2 is a superset every reader above reads.

### 4.3 The receipt across a resume and a takeover

- **The store form.** No new stream and no new record kind: the receipt's durable record is the run's own `ledger.run.created` at revision 2, in the header group `createRun` commits at fence 1 (`ledger.ts:1423–1524`, its `headerGroup` call :1500–1505). The journal (`createReceiptJournal`) reads it; `record` appends nothing.
- **`load`'s rebuild** is the kernel's receipt, field for field (`kernel/src/engine.ts:260–272`; `methods.ts:226–271`):
  - `binding.schema` is `{ id: ENGINE_PROTOCOL, digest: digest(json(params)) }` over `ENGINE_METHODS`' `runs/start` entry, `json` being the kernel's JSON round trip (`engine.ts:89`, :142);
  - `binding.target` is the run stream: the kernel's `accepted` sets `target: record.stream` (`methods.ts:112–119`);
  - `accepted` is the header group's end (`HEADER_ENDS`, `methods.ts:40`) as `recordOf`'s `{ stream, seq, hash }` (:105–106), and `targets` is `[]`, since `start` passes none;
  - `result` is `{ run, header: { run, seq }, definition }` (:269–270), with the definition from `compose.plan.bound` (`boundDefinition`, :207–213).

  The composed case compares the first engine's live receipt with the restarted engine's replay, so any drift fails.
- **What `load` skips** (review 1, finding 1; ruling 4, point 2). The store checks the envelope, not the payload (`append.ts:1–6`), and the kernel's `load` calls `add` in its fulfilment callback (`engine.ts:157–165`): a throw there leaves `ready` rejected, so every later engine call fails. `add` keys by principal and id (`keyOf`, :150–151) and keeps the last receipt per key (:152–155). So `load` gives no receipt, and throws for none, for a header it cannot own: a malformed `submission`, another scope's operation or commitment, an operation naming another principal than the body's, or a header with `parent`, `forkOf` or `continues`. `createRun` refuses a malformed or other-scope submission before anything commits, so AC2 serves the malformed case through a stub reader.
- **The single-writer rule.** The header is written once, by `createRun`, before any other holder exists. None of these writes the header:
  - T94n.1's hand-over, which moves the run's driving to a new writer at a new fence;
  - T94n.2's parked-run write form (ADR-339 decision 4), which takes an undriven run over and writes only through the taken-over writer;
  - a resume, which appends `ledger.run.resumed`.

  So the receipt's record has one writer, and no takeover can rewrite it. A restarted engine's `load` reads the same header whichever holder drives the run. The engine's one-live-run claim (`composed-engine.ts:664`) keeps one engine per scope live in this composition.
- **`record`'s check.** For `runs/start`, it reads `binding.target`'s first record and requires revision 2 whose `submission` canonically equals the receipt's operation and commitment. Otherwise it throws, and the kernel answers `outcome-unknown` with `receipt_unrecorded` (`engine.ts:273–280`).
  - For the other methods it holds the receipt in memory for its life, as ADR-312 decision 1 did for all of them.
  - `runs/send`'s retry stays admitted once, by the kernel's input record keying the operation (ADR-312 decision 1).
  - The kernel runs one operation at a time per key (`engine.ts:391–400`), so the wrap's kept request is never overwritten mid-call (review 1, Hunt 3).
- **D-T77-4's `operationId` and `reason`: not taken.** `ledger.run.resumed@1` has no member for an operation, and `ledger.run.unparked@1` none for a reason (D-T77-4's note of 2026-11-25).
  - Taking them means two more `contracts` revisions, with writers in the resumer and in T94n.2's parked-run write form (F7, the parked cancel), and with readers. `plan-r2.md` priced none of them.
  - ADR-312 decision 2 left them to REC.2, and nothing here needs them. F7's and the parked cancel's writes are unchanged.
- **D-T77-4's closure, as ruled** (ruling 4, point 4). The row at 8e6180f5 has the same description, closing evidence and last note as round 2 read (2026-12-07, T94n.3: "Stays OPEN for T94n.7, where it flips with the durable receipt"). AC3 meets the closing evidence for `runs/start`, and its fence-record clause was met at T94n.3 (ADR-345 decision 4). It flips DONE at the close, its note of 2026-11-25 and the store-wide lookup going to D-T94n.7-1's readings 2 and 3. The contract's AC8 takes review 1's bullet word for word, and ledger-lines § 5.1 and § 5.3 carry the insert and close notes.

### 4.4 `ledger`'s first import of `contracts/engine` (review 1 confirmed it, Hunt 5)

- **The graph.** `package-graph.csv:6` gives `ledger` the one dependency `contracts`.
  - The graph and import checks map a specifier to its package by its first two segments (`tooling/scan/imports.mjs:65–72`), so `@heniochos/contracts/engine` is the existing `contracts` edge.
  - At 8e6180f5 `ledger`'s `src` already imports `contracts` subpaths: `/run` 21 times, `/authority` 10, `/harness` 1, beside the root 30 times.
- **The peer.** `ledger/package.json:35–36` holds `@heniochos/contracts` at `^0.35.0`, and `contracts`' export map has `./engine` (`contracts/package.json:18`).
- **The surfaces rule.** `tooling/engine/surfaces.mjs:19` limits the Surfaces layer's imports to `contracts/engine`, `contracts` and `sdk`. `ledger` is in the Run layer, so the rule does not reach it. At 8e6180f5 `contracts/engine` is named in the `src` of `contracts`, `evals`, `kernel` and `sdk`.
- **The entry rule** (ADR-041, `dx-113.contracts-entry`). It reads `contracts`' new types, not their importers. This unit's one new type, `RunCreatedBodyV2`, takes its admissions row (§ 4.1). `ENGINE_METHODS`, `ENGINE_PROTOCOL` and `ReceiptJournal` are imported, not added.

### 4.5 Versions

| package | from (8e6180f5) | to | why | ranges |
|---|---|---|---|---|
| `contracts` | 0.35.6 | 0.35.7 | `schema-added`, `payload-version-added`, `export-added` | every `^0.35.0` holds |
| `ledger` | 0.17.2 | 0.18.0 | `signature-changed` (`CreateRunOptions`), approved by ruling 1, point 1 | `sdk`'s peer `^0.17.0` → `^0.18.0` (`sdk/package.json:46`); `budget` and `effects` take it as `workspace:*` |
| `sdk` | 0.16.1 | as the gate sizes it, expected unmoved | API report unchanged; the peer range | — |
| `kernel`, `effects`, `authority`, `budget`, `egress`, `model`, `context` | — | unmoved | — | — |

- **Why `sdk` is expected unmoved.** Its report reaches `ledger` only through the `ledger` and `ledgerSqlite` namespace re-exports (`sdk/api/index.api.json:1065–1080`) and `RunLedger` by name (:653, in `LiveStore`). `authority`'s pre-1.0 major at T94n.4b (0.9.1 → 0.10.0), reached the same way, left `sdk` at 0.15.0. Review 1 confirmed it (Hunts 6 to 9).
- **The lockfile does not move.** `sdk`'s importer (`pnpm-lock.yaml:225`) records only its `workspace:*` dev links (`@heniochos/ledger`: `specifier: workspace:*`, `version: link:../ledger`, :266–268), not its peer ranges. T94n.6a's PR body has the same for its versions ("no peer range; `pnpm-lock.yaml` did not move").

### 4.6 Ruling 5's facts at T94n.6a's close, and how each meets the forms

1. **Versions.** `sdk` 0.16.1, `contracts` 0.35.6, `ledger` 0.17.2, `kernel` 0.13.0 and `effects` 0.6.0 at 8e6180f5, as ruling 5 gives them; the lockfile unmoved (T94n.6a's PR body). `contracts` 0.35.7 and `ledger` 0.18.0 size from them, and `sdk` from 0.16.1, expected unmoved apart from the peer range (deliverable 5; § 4.5).
2. **`TESTS`.** T94n.6a's entries are `live-safety.test.ts:262–270`, its comment at :262 and `test/composed-scan.test.ts` last at :270. This ticket plans no new `sdk` test file; deliverable 6 places one, if needed, after :270 under a comment naming T94n.7.
3. **`run-model.ts`.** T94n.6a added `RunCallsInputs.capabilities` (:121) and `strictOf` (:124–147, called at :355), and `composed-run.ts` binds the getter (:720–721). The `ledger` seam is `KernelDeps["ledger"]` at :224–231, and its `createRun(...a)` passes every argument to `inputs.ledger.createRun(...a)` (:227–228). `inputs.ledger` is the store's `RunLedger` (`composed-run.ts:684`, passed to `runCalls` at :702–705). The `admitting` wrap calls `calls.ledger.createRun(header, ...rest)` (:2052–2053), so its fifth argument reaches `RunLedger.createRun`'s `options` (`ledger.ts:284–290`) unchanged. T94n.6a's change did not touch the spread.
4. **D-T94n.6a-1** has seven readings: the derived strict warning, the view's folds, the scan's encodings, a revision-1 record's unnarrowed check, a skill's frontmatter, the built-ins outside the strict subset, and an unreadable stored assembly. None is a receipt reading, and D-T94n.7-1's five repeat none.
5. **ADR-356's consumer line** names "T94n.7 (its resume work meets the recorded strict value on a resumed run's requests)". No form here reads or writes a request's `strict`:
   - `submission.request` is the engine call's `RequestCommitment` (`EngineCall.request`, `seams.ts:59`), computed over `{ method, params }` (`engine.ts:388`), not a model request;
   - the journal reads only `ledger.run.created`, `compose.plan.bound` and the header's end;
   - AC3's composed run records each model request's strict value through T94n.6a's recorder, unchanged.

   The resume work is T94n.7a's (ruling 2 for T94n.7, point 3), so the line meets T94n.7a (ledger-lines § 7).
6. **ADR numbers.** ADR-356 is the last ADR at 8e6180f5 (`ls-tree` of `docs/adr/`), so this ticket's stays ADR-357 and T94n.7a's ADR-358.
7. **`contracts`, `ledger`, `kernel` and `composed-engine.ts` unchanged since T94n.4c's close:** § 2.

**The landed consumer lines naming T94n.7** (each read at 8e6180f5):

| ADR | its line | here or T94n.7a |
|---|---|---|
| ADR-352 (T94n.5) | the intent revision carries the mount's `effects.effect.intended` and keeps its `root` readable for the recovery check | T94n.7a |
| ADR-353 (T94n.5a) | the intent revision carries the `skill.script` intent as it carries every intent | T94n.7a |
| ADR-354 (T94n.5b) | the resume work may take a resumed run's credentialed request (D-T94n.5b-1's reading 3) | T94n.7a, or REC.2 |
| ADR-355 (T94n.6) | the resume work meets revision 2's reuse; the registration order follows T94n.6's | the reuse T94n.7a's; the order met here (T94n.6 registered no source) |
| ADR-356 (T94n.6a) | the resume work meets the recorded strict value on a resumed run's requests | T94n.7a (point 5 above) |

**T94n.5b's resume legs.** T94n.5b landed its AC2 resume legs itself (its run ledger: "the unknown key at a start and a resume, the resume with and without presets, with its mutant"), with no PLAN-CHECK. Nothing moves to T94n.7 or T94n.7a (round 2's § 12, point 6, is settled).

## 5. The security checks, each with the case that fails without it

| check | case | fails without it |
|---|---|---|
| a retry after a restart is answered, never run twice (REQ-POS-306, REQ-ARCH-202) | AC3's retry | the in-memory journal mutant starts a second run |
| the same operation with another request is refused (REQ-ARCH-202) | AC3's conflict | a journal keyed by operation alone answers it |
| a receipt is recorded only on its own run's header | AC2's `record` cases | the accept-anything mutant |
| no header the journal cannot own stops the engine or answers another's retry (review 1, finding 1) | AC2's `load` cases over a stub reader; `createRun`'s refusal | a `load` that keeps a malformed body |
| the receipt's digests recompute, and the header holds no request bytes (REQ-RUN-208) | AC4: the schema digest from `ENGINE_METHODS` as the kernel takes it, the header's commitment equal to both answers' `requestDigest`, `hmac-sha256:` on the header | a journal rebuilding another method's digest |

## 6. The split (ruling 2, point 3)

- **The seam** is between the two revisions.
  - This ticket keeps round 1's deliverables 1 to 3, with the landed assertions and comments they change (round 1's deliverable 8: `composed-engine.test.ts` :2–3 and AC1's list, `composed-engine.ts` :11 and :836, `ledger.test.ts`' file check) and their versions.
  - T94n.7a takes round 1's deliverables 4 to 7, with the assertions and comments they change and their versions (§ 7).
- **No deliverable crosses the seam.** Neither part reads the other's record, `kind-fields.json` line or export.
  - The receipt is the header's; the intent is the decide group's.
  - `ledger` and `effects` have no edge either way between their changes: `effects` takes `ledger` as `workspace:*` and uses no new `ledger` export.
  - The order is the only tie: `contracts` 0.35.7, then 0.35.8, and the registration order (ruling 2, point 4).
- **The shared lines** (round 1's deliverables 8 and 9, about 18) split about 9 and 9:
  - **Here:** 5 lines of comments and assertions, and 4 of versions (`contracts`, `ledger`, `sdk`'s range).
  - **T94n.7a:** 5 lines of comments and assertions (`composed-restored-calls.test.ts` :12–14 and :218–235's text, `run-takeover.ts` :131–139, `effects/test/surface.test.ts`), and 4 of versions (`contracts`, `effects`).
- **Sizes at 2.8 times:** this ticket about 1,464 (523 at the earlier prices, review 1's finding 1 included), and T94n.7a about 1,336 (477). Each is under the preferred 1,500.

## 7. T94n.7a, the intent revision (moved; for its drafter)

This section was T94n.7a's drafter's scope in round 2. Its code anchors are re-anchored here at 8e6180f5 (ruling 5, point 1), and its tagged claims are checked against the landed code and ADRs; the moved text it points to is unchanged.

- **What moves.** Line numbers are the frozen round-1 contract's (`round-1/095n_T94n.7__receipt-and-intent-revision.md`, `d6199c31…b9ef`); its text there is the text moved, unreviewed.
  - **Goal:** the gaps at :18 (the preview, D-T68-5), :19 (the call's id, D-T94n.2a-1) and :20 (the not-reloaded case, D-T94n.4a-1 reading (2)); "What this ticket does", :24 and :25.
  - **Deliverables:**
    - 4, `effect-intended@2` (:80–83);
    - 5, `effects`' revision export (:84–87);
    - 6, the decide path at revision 2 and the answered ids (:88–90);
    - 7, the not-reloaded case (:91–97).
  - **Deliverable 8's intent half:**
    - the turned interim case, `composed-restored-calls.test.ts:160–184` (:99; unmoved at 8e6180f5), which ruling 1, point 3 has review 1 check with particular care;
    - the helper's cases' title at :218–235 (:100);
    - `run-takeover.ts` :131–139's doc comment and `effects/test/surface.test.ts` (in :102).
  - **Deliverable 9's `effects` line** (in :103), and its `contracts` line re-pointed to 0.35.7 → 0.35.8.
  - **Out of scope:** the nested call's preview (:108).
  - **The acceptance criteria:**
    - AC1's intent half (in :116: `effect-intended@2` admits a body with neither member);
    - AC4 (:133–137), AC5's intent half (:138), AC6 (:139–144) and AC7 (:145);
    - AC8's bullets 2 to 4 (:148–150);
    - AC9's intent half (:153), AC10's `effects` line (in :163);
    - AC11's D-T68-5, D-T94n.2a-1 and D-T94n.4a-1 (:173, :174, :177).
  - **Notes:**
    - design points 1 and 2, their intent halves (:217, :218), and design points 4, 6 and 7 (:220, :222, :223);
    - the census's intent half (:224) and host safety (:225);
    - the bound ids REQ-SEC-203 (T55), REQ-SEC-223 (T30), REQ-RUN-208 (T33, the preview's keyed digest), REQ-RUN-300 (T37), REQ-KRN-415 (T68), REQ-RUN-400 (T41) and REQ-SEC-220 (T58) (:226);
    - ADR-302 decision 10, ADR-304 decisions 7, 9 and 11, ADR-337 decision 6, ADR-340 decisions 3, 6 and 10, and ADR-348 decision 10 (:227);
    - the size rows 4 to 7 (:237–240), and the checkpoint's candidates (:249).
  - **Round 1's notes** (`round-1/notes.md`, `4404928b…9d9af`) have the evidence:
    - § 2.1, its intent half; § 2.2, the `effects.effect.intended` table;
    - § 2.4 (the not-reloaded case), § 2.6 (D-T94n.2a-1) and § 2.7 (the decide path only);
    - § 3 (the census); § 6's AC6 and AC7 rows.
- **The rows and notes that move with it** (round-1 `ledger-lines.md`, `74b0594b…2610`):
  - **D-T68-5:** the insert note (:69–71), re-pointed to T94n.7a; the flip at its close under the date rule.
  - **D-T94n.2a-1:** the insert note (:81–83), re-pointed; the flip at its close. T94n.7's insert gives it only a pointer (this unit's ledger-lines § 5.1).
  - **D-T94n.4a-1:** a dated note at T94n.7a's close that reading (2)'s case landed; it stays OPEN for REC.2. T94n.7's insert gives it only a pointer.
  - **D-T94-1:** its own insert note.
  - **REC.2:** round 1's reading 6 (:105; a tool-initiated call's intent stays at revision 1, its preview read before commit only) goes in T94n.7a's REC.2 row, with its ADR's readings.
  - **T95's amendment note:** the sentence on a model call's preview at revision 2 (in :52).
  - **§ 7's notes for later drafters:** T94n.8's second bullet (:118), T95's second (:133), T100's second (:138), and T94o's intent, mid-batch and not-reloaded items (:127).
- **Depends on:**
  - T94n.7: `contracts` 0.35.7 and its registration, `sdk`'s base, and the `^0.18.0` range;
  - T94n.4a: the asymmetry case's world and kill (`engine-held-answer.test.ts:697–810`, unmoved at 8e6180f5; `docs/build/runs/T94n.4a.md`);
  - T94n.4c: the resumed run's model requests, each decided in the recorder's hook;
  - T94n.6a: the scan support for AC8's appended scans (`test/scan-support.ts`, in `TESTS` at :269).
- **Anchors at 8e6180f5** (round 2's at 92d070a5 in brackets):
  - `composed-run.ts`: the gate's creation :1396 [:1357]; the resume binding's `proposed` :2008 [:1961]; the built run's `gate: () => gate` :2282 [:2235]; the test command's proposal with `preview: args` :1057–1068, `preview` at :1064 [:1018–1029];
  - `run-egress.ts`: the intent read :357–363 (unmoved);
  - `authority/src/kinds.ts`: `currentRevision` :124–138 (unmoved);
  - `contracts/api/admissions.json`: `EffectIntendedBody` :135 (unmoved); `kind-fields.json:39` (unmoved);
  - `run-tools.ts` (T94n.5a's lines, landed): `SkillCall` :301–310 and `SkillExecutor` :312, `runsInPlacement` :343, `proposalOf` :471, `adapter` :510–511, `observed` :704, `seams` :723, `execute` :804.

  The drafter re-anchors at T94n.7's close.
- **New since round 1,** each checked at 8e6180f5:
  - **`skill.script`.** ADR-353's consumer line (landed) has the intent revision carry "the `skill.script` intent as it carries every intent"; the script call is a model's prepared call (`SkillCall.call: PreparedValid`, `run-tools.ts:301–310`), so under deliverable 5 its intent takes revision 2 on the decide path. ADR-352's line has the revision keep the mount's `root` readable for the recovery check: `workspace.materialize`'s intent is kernel-origin and stays at revision 1, whose `root` every reader keeps reading.
  - **The credentialed MCP egress.** ADR-354's line has the resume work "may take a resumed run's credentialed request (reading 3)". T94n.5b landed its own resume legs (§ 4.6), so nothing moves; D-T94n.5b-1's reading 3 stays REC.2's unless T94n.7a takes it.
  - **The recorded request.** ADR-355's line has the resume work meet revision 2's reuse; the not-reloaded case's resumed requests read through it.
  - **The resumed model route.** T94n.4c's request check decides each credentialed model request on the resumed run. `engine-held-answer.test.ts`' asymmetry case is at :697–810 at 8e6180f5, so its world serves the resumed run's scripted exchanges as landed.
  - **The recorded strict value.** ADR-356's line has the resume work meet it on a resumed run's requests (§ 4.6, point 5).
  - **The scan.** AC8's appended scans use T94n.6a's scan support (`test/scan-support.ts`), not T94n.6's.
- **Versions.**
  - `contracts` 0.35.7 → 0.35.8 (`schema-added`, `payload-version-added`, `export-added`).
  - `effects` 0.6.0 → 0.6.1 (`export-added`; `sdk`'s `^0.6.0` holds).
  - `sdk` as the gate sizes it from T94n.7's close, expected unmoved.
  - `authority` 0.11.1 unmoved (its test only); `kernel` unmoved; no lockfile move.
- **What it owns:**
  - ADR-358;
  - the D-T68-5 and D-T94n.2a-1 insert notes and flips, D-T94n.4a-1's close note, and its D-T94-1 notes;
  - T95's preview note;
  - a REC.2 row at its close (D-T94n.7a-1 expected), with reading 6 and its ADR's.
- **Size** (round 1's prices):

  | part | earlier | 2.1× | 2.8× |
  |---|---|---|---|
  | 4, `effect-intended@2`: source 15, registration 2, admissions and `kind-fields.json` 3, schema cases 8 | 28 | 59 | 78 |
  | 5, `effects`: the revision and draft 24, the export 25; cases 60 | 109 | 229 | 305 |
  | 6, the decide path and ids: the site 8, `proposedCalls` 35; the read-back 45, its mutant 12, the scan calls 6; the turned case 40, its mutant 15; the helper's cases 35 | 196 | 412 | 549 |
  | 7, not reloaded: the composed case 110, the `authority` mutant 25 | 135 | 284 | 378 |
  | shared: comments and assertions 5, versions 4 | 9 | 19 | 25 |
  | **T94n.7a** | **477** | **1,002** | **1,336** |

  The rounded rows sum to 1,003 at 2.1 times and to 1,335 at 2.8 times.
- **Proposed checkpoint:** the form and the part, deliverables 4 and 5 with their cases, and deliverable 6's decide-path site: about 145 (about 406 at 2.8 times). The stop-past figure is about 532 (1,750 × 145 / 477).
- **The PLAN-CHECK candidate** (ruling 2, point 3), the coordinator's to rule: D-T94n.2a-1's binding and cases (`proposedCalls` 35, the turned case 40 and its mutant 15, the helper's cases 35). That is about 125, or about 350 at 2.8 times, keeping `call` in the body, with the row staying OPEN. Without it, T94n.7a is about 352 (about 986 at 2.8 times).
- **The seams with T94n.7:**
  - **Registration:** `intendedRevisionSources` after T94n.7's `runCreatedRevisionSources` (ruling 2, point 4).
  - **Shared files:** `contracts/run` gains `EffectIntendedBodyV2` beside T94n.7's `RunCreatedBodyV2`. `kind-fields.json`: T94n.7 changes :76, T94n.7a :39. `api/admissions.json`: one row each.
  - **Versions:** `contracts` from T94n.7's 0.35.7; `sdk` from T94n.7's close, with `^0.18.0` on `ledger` in place.
  - **Headers:** a `runs/start` run's header is revision 2 from T94n.7 on, and T94n.7a's composed cases read it as every reader does. A census run's header stays revision 1; its intents move to revision 2 here.
  - **Tests:** T94n.7 changes `composed-engine.test.ts` and `ledger`'s suite; T94n.7a changes `composed-restored-calls.test.ts`, `composed-tools.test.ts`, `engine-held-answer.test.ts`, `effects`' suite and an `authority` test. No file is changed by both.
  - **ADRs:** ADR-357 then ADR-358. ADR-358 cites ADR-357 for the registration order and the split.
  - **REC.2:** T94n.7's row (D-T94n.7-1 expected) holds round 1's readings 1 to 5, and T94n.7a's reading 6.

## 8. The rows (T94n.7's)

| row | at 8e6180f5 (last notes) | at the insert | at the close |
|---|---|---|---|
| D-T77-4 | OPEN (2026-11-25, 2026-12-01, 2026-12-07: "Stays OPEN for T94n.7, where it flips with the durable receipt") | note | flips DONE (ruling 4, point 4; ledger-lines § 5.3) |
| D-T94h-1 | OPEN (last 2026-12-07, T94n.3: "Stays OPEN for T94n.7 (cut 1, the durable receipt)") | note | flips DONE, all four clauses met |
| D-T94-1 | OPEN; its last note T94n.6a's (2026-12-08T08:22:32Z) | note | dated note naming this part; the closes stay T94o's |
| D-T94n.2a-1 | OPEN (last 2026-12-04); owner and trigger name T94n.7 | pointer: its item is T94n.7a's (ruling 2, point 3) | none: T94n.7a's |
| D-T94n.4a-1 | OPEN (last 2026-12-08, coordinator); its owner names T94n.7 for reading (2)'s case | pointer, as above | none: T94n.7a's |
| D-T68-5 | OPEN; names T94n, not T94n.7 | none (T94n.7a's insert) | none (T94n.7a's) |
| D-T94n.6a-1 | OPEN (2026-12-08T08:22:32Z, opened), seven readings | none | none; D-T94n.7-1 repeats none of its readings |
| D-T94n.7-1 (new) | — | — | opened at the close, kind D, REC.2, five readings (ledger-lines § 5.2) |

- **The pointer notes** are kept (ruling 3, point 4): these two rows name T94n.7 by id in their owner, trigger or closure, and the pointer keeps the obligation findable until T94n.7a's insert.
- **The date rule.** A flip needs a UTC date the row does not carry, or a full `date -u +%FT%TZ` stamp it does not carry (`check-history.sh`; chain notes, "Records"). After the insert, D-T77-4 and D-T94h-1 each carry its `<date>` note, so a close on the same UTC date flips with its full close stamp, as D-T53-3's `DONE 2026-12-08T08:22:32Z` did at T94n.6a's close.
- **The requirement index:** form A. REQ-DX-110 stays indexed to T94 and is stamped as a part (one reqindex warning, ledger-lines § 6). Bound without stamping: REQ-DX-204 and REQ-POS-306 (T77), REQ-ARCH-202 (T9) and REQ-RUN-208 (T33).

## 9. The binding rules

This part has one stopped run and no kill:
- AC3's restart drains the first engine and starts a second over the same world, as T94h's AC3 does (`docs/build/runs/T94h.md`, AC3; `composed-engine.test.ts:154–203`, its restart at :171);
- it has no ask, so "one call per asking step" and the kernel window do not arise;
- no test-only `modelPolicy` is used, and the run takes T94e's scripted exchanges only;
- no case reaches real `/usr/bin/sandbox-exec`.

T94n.7a's resumed and killed cases keep round 1's table (`round-1/notes.md` § 6).

## 10. The PHASE LOG line, and the size by file

- **The PHASE LOG `inserted` line** (ledger-lines § 3.2) is 1,671 bytes (UTF-8, newline excluded, with the placeholders as written). Filled with a 10-character date, `<base>` `8e6180f`, the `<chainTip>` `stevenvitali/heniochos-spec1-t94n-6a` and `<rounds>` 2, it is 1,695, under 2 KiB (T94n.6a's landed line is 1,715). It does not hold the file name.
- **The size by file:**

| file or group | earlier prices | at 2.1 times | at 2.8 times |
|---|---|---|---|
| `contracts` `src` and admissions: the source 22, registration 4, the row 2 | 28 | 59 | 78 |
| `kind-fields.json` | 2 | 4 | 6 |
| `contracts`' schema cases | 10 | 21 | 28 |
| `ledger` `src`: the member and revision 30, the journal 110, finding 1's refusal, skips and comparison 12 | 152 | 319 | 426 |
| `ledger`'s README | 12 | 25 | 34 |
| `ledger`'s cases, both stores: 120, with finding 1's cases 20 and mutant 15 | 155 | 326 | 434 |
| `sdk` `src`: the wrap, `launch`, `BuildOptions`, the `createRun` wrap, the journal | 45 | 95 | 126 |
| `sdk`'s composed cases | 110 | 231 | 308 |
| shared: comments and assertions 5, versions and ranges 4 | 9 | 19 | 25 |
| **T94n.7** | **523** | **1,098** | **1,464** |

The rounded rows sum to 1,099 at 2.1 times and to 1,465 at 2.8 times; the contract's table by deliverable sums to 1,099 and 1,464.

- **The re-price** (ruling 4, point 7; ruling 5, point 3). Re-anchoring moves no price. Review 1's finding 1 is priced item by item at the contract's unit prices: the refusal, the skips and the canonical comparison about 12, their cases about 20 (rows of AC2's landed cases and the stub reader), and the mutant about 15, so about 47, or about 132 at 2.8 times. Ruling 4 carried it as about 20. The totals become about 523, about 1,098 at 2.1 times and about 1,464 at 2.8 times. The checkpoint (deliverables 1 and 2, finding 1 in deliverable 2) becomes about 359, about 1,005 at 2.8 times, and the stop-past figure about 1,201 (1,750 × 359 / 523). Priced at ruling 4's 20, the figures would be about 496 and about 1,389, with the checkpoint 332 (930) and the stop past about 1,171.

## 11. The validator's dry run

- **Run once** (ruling 5, point 4), in tree mode and in the foreground, from 2026-12-08T08:49:23Z to 08:50:20Z. The copy was a fresh `git archive 8e6180f5b28b88b255d4bf7ebbf70cd9fc421bcf` (T94n.6a's close) in the scratch directory, with `TMPDIR` there, a `mktemp` shim first on `PATH`, `--json` to a scratch path, each flag its own word, and `--now 2026-12-08T08:49:14Z` from the clock.
- **No stubs.** The copy held only these drafts, each line placed once at its insert place:
  - this contract under its insert name, and its chain row directly after T94n.6a's (`00_MANIFEST.md:227`, so at :228, before T95's);
  - the Plan extensions line at the section's end, after T94n.6a's, its lead and T95's "line of" taking the full stamp, the reviews path the UTC date;
  - `nextTicket` T95 → T94n.7, `updatedAt` the stamp, and the PHASE LOG line at the log's end (`<base>` 8e6180f, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-6a`);
  - T95's amendment note at its end after a blank line, and the five DEFERRALS notes before each row's closing ` |`;
  - `<rounds>` 2, and every other `<date>` 2026-12-08.
- **Result:** exit 0, no violations, 90 warnings.
  - 89 are the accepted lines (`BUILD/tools/accepted-warnings.txt`, 89 lines, every one seen).
  - The 90th is this draft's `reqindex` line, byte-equal to ledger-lines § 6.
  - No `ledger` line: with `nextTicket` T94n.7, it is the lowest unlanded row. No other line.
- **After the run** neither the contract nor `ledger-lines.md` was edited; only this section of these notes, which the copy does not hold, was filled from its output. The copy was deleted, then the scratch directory, with the 20 temporary files the run left under the scratch `TMPDIR`.

## 12. Points for the coordinator

1. **The file name** is the insert name, `095n_T94n.7__durable-run-receipt.md`, renamed by the slug alone in the places round 2's point 1 lists, T95's amendment note among them: the Run line, the chain row, the Plan extensions line, T95's amendment note, the five DEFERRALS notes and the accepted-warning line (ruling 3, point 2; ruling 4, point 6). § 7's references to `round-1/` keep the old name. The old-named working contract is removed; `round-1/`, `round-2/` and `r1-applied/` keep it.
2. **The chain row's place:** directly after T94n.6a's row (`00_MANIFEST.md:227` at 8e6180f5), as placed in this round's validator copy. `<base>` is `8e6180f` and `<chainTip>` `stevenvitali/heniochos-spec1-t94n-6a`.
3. **D-T77-4 flips at the close** (ruling 4, point 4): AC8's first bullet is review 1's word for word, and ledger-lines § 5.1 (the insert note, now citing ruling 4) and § 5.3 (the close notes, new) carry it under the date rule. `ledger`'s `contracts/engine` import was confirmed by review 1 (Hunt 5).
4. **The pointer notes** on D-T94n.2a-1 and D-T94n.4a-1 are kept (ruling 3, point 4).
5. **`sdk` expected unmoved, and the lockfile unmoved,** confirmed by review 1 (Hunts 6 to 9) and by T94n.6a's landed report (§ 4.5).
6. **T94n.5b's resume legs** landed at T94n.5b, with no PLAN-CHECK; nothing moves (§ 4.6).
7. **ADR-312 stays, amended for `runs/start`, not superseded** (ruling 4, point 5): AC9 says its Revisit trigger is met for `runs/start` alone, ADR-357's header names it under "Amends", and ADR-312 takes no note and no "Superseded by" line. The Hints' ADR line says the same.
8. **The re-price** (§ 10): finding 1 at about 47 rather than ruling 4's about 20, for a total of about 523 (about 1,464 at 2.8 times), under the preferred 1,500. The coordinator may rule the figure down; the figures at 20 are in § 10.
9. **The [T94n.4c] tags are dropped** with the others. Ruling 5, point 1 lists only T94n.5's to T94n.6a's; ruling 2 asked for [T94n.4c] at T94n.4c's close, and every claim it marked is re-read at 8e6180f5. If the coordinator wants them back, they are the "What landed" sentence and the Load's code lead.
10. **The readers table** (§ 4.2) gains four `ledger` readers that read by the `CREATED` constant (search, wait facts, header order, conformance), which round 2's literal search missed. Each reads a member revision 2 keeps, or the kind alone. AC5 names the search and the wait facts.
11. **ADR-356's consumer line** meets no form here: no form reads or writes a request's `strict` (§ 4.6, point 5). It, and ADR-352's to ADR-355's lines for the intent and resume work, pass to T94n.7a (ledger-lines § 7). The contract's Notes record them, and AC9 has ADR-357 say which it meets.
12. **New in the contract** beyond the anchors: Load cites rulings 3 to 5, ADR-345, ADR-354, ADR-356, T94n.6a's run ledger and this insert's `final/notes.md` (unpinned, as T94n.6a's contract cites T94n.6's); Out of scope names a model request's `strict`; the cross-cutting invariants and AC9 name finding 1's check; § Notes lists the five REC.2 readings that AC8 cites.
