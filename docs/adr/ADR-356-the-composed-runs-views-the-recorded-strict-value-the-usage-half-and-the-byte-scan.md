# ADR-356: The composed run's views, the recorded strict value, the usage half and the byte scan

- **Status:** Accepted
- **Date:** 2026-12-08
- **Ticket:** T94n.6a
- **Requirement ids:** REQ-DX-110, as a part: the composed run's usage half, the recorder's strict value, one `inspect` export with the transcript and handle views and each call's strict check, and the byte scan of a composed store, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94o closes the id. Bound, not stamped: REQ-KRN-417 (T54's) and REQ-DX-152 (T35's), REQ-RUN-442 (T38's), REQ-RUN-208 and REQ-RUN-220 (T33's), and REQ-KRN-529 and REQ-KRN-557 (T76's).
- **Spec:** SD-001 and SD-004 (T1), SD-146 to SD-148 (T2), SD-144 (the compaction chain, T75), SD-186 (the byte scan, T72; ADR-244) and SD-164 (T94, its surface half; T94b, its assembly half).
- **Amends:** ADR-302 decision 7's hard-coded `strict` (`{ requested: false, applied: false }` in the recorder, `run-model.ts`): the recorder now records the strict value from the request, the run's bound capability record and the start's warnings (decision 1). This meets ADR-302's Revisit trigger "when a part hands the recorder … a strict echo". ADR-302 takes no note (BM-ADR-01).
- **Consumers:** T94n.7 (its resume work meets the recorded strict value on a resumed run's requests); T94n.8 (its checks read the run's records and may reuse the scan's support); T95 (its flows show a composed run through the export and read the strict warning); T100 (its legs scan composed stores, its AC4); T101, T103, T105, T116 and T117 (their LV legs read the views, the warning, the usage lines and the scan); T94o (its docs page describes them); and REC.2, for the readings below.

## Context

T94g.1's plan check cut the usage half to T94n (its worker ruling 1, cut 3), and T94k.1's cut sent the views, the strict warning and the byte scan there too. Ruling 2 for the T94n split put them in one unit with revision 2; ruling 3 for T94n.6 split that unit at the 2.8-times price, and ruling 4 for T94n.6 moved the strict value here, since its only reader is the warning's check. These rulings shaped it; each is a gitignored work file in `docs/planning/work/_coordinator/`:
- **Rulings 1 to 4 for T94n.6a:** `2026-12-07-T94n.6a-ruling-1.txt` (SHA256 `537ff3885b2e7e4c65ca763be43611210e3e233e1b754e7ef897367b97d86537`: the four deliverables and the drafter's points, the 193-line checkpoint, the own-run case kept, this ADR's header, D-T54-4's reading to this ticket's row), `2026-12-07-T94n.6a-ruling-2.txt` (SHA256 `c53dad4f0e2461e185458e9542fd5ed40c0931931f4e5a1512185ddab9375ccd`: review 1 applied, its three security fixes: T94n.5b's canaries, `keys.db` in the file pass, the second run's extra call), `2026-12-07-T94n.6a-ruling-3.txt` (SHA256 `a0d952b730478c758b797b231666eafb96ae693ef8702639dcb8b842dd696b5e`: the place after FIX.0 and the anchors at T94n.6's close) and `2026-12-07-T94n.6a-ruling-4.txt` (SHA256 `0c51d3db72973005f0237d318b6fbc9c33847b3a3b88363f3a487e5be6704808`: review 2 applied, T94n.6a final: the view's search over raw bytes, `keys.db`'s control, the canaries' forms).
- **Rulings 2 to 5 for T94n.6:** `2026-12-07-T94n.6-ruling-2.txt` (SHA256 `f2531a9ad4592e43f3453f9d518129a88e02854db488ae5a6a79feda33ab5f72`: the strict value through `checkNeeds`, D-T54-4's met-in-part note, the narrowing and the scan's controls), `2026-12-07-T94n.6-ruling-3.txt` (SHA256 `9918503e968eb6a741f9c49267b20063bf58f5a6fdb1c0a91cc38a4be4be9153`: the split, this ticket after T94n.6, D-T53-3 flipped here), `2026-12-07-T94n.6-ruling-4.txt` (SHA256 `2453f9df177791c06c1e6d8895e283c169ec19b44949066980b4217c36815d60`: the strict value's move here) and `2026-12-07-T94n.6-ruling-5.txt` (SHA256 `640e2c3f99f3871fb72b0abb63b99282341d55e70d45108925469d7882498ab9`: T94n.6 final, whose notes § 12 is this ticket's scope).
- **Ruling 2 for the T94n split:** `2026-12-02-T94n-split-ruling-2.txt` (SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`): this unit and its packages.
- **T94g.1's worker ruling 1:** `2026-12-01-T94g.1-worker-ruling-1.txt` (SHA256 `a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c`): the usage half to T94n (cut 3).

## Decision

1. **The recorder's strict value** (`run-model.ts` `strictOf`; ruling 2 for T94n.6, point 2).
   - `requested` is true when one of the request's tools is a strict JSON tool (`t.input.form === "json" && t.input.strict`).
   - Requested, `applied` is `false` when the start's `warnings` carry `strict_not_applied` (`model-aisdk` warns it for each strict JSON tool). Otherwise it is `checkNeeds(record, ["tools.strictSchemas"])`'s over the run's bound record: `true` when it passes with nothing unknown, `"unknown"` when it lists the need or no record is bound, `false` when it refuses. Not requested, it is `false`.
   - It never calls `checkRequest`, which reads `cache` and `limits` unconditionally; the composed record omits both and the census record `cache`.
   - **The record** is the composition's `capabilities`, the one the surface compiled against. It reaches the recorder through one new optional `RunCallsInputs` member, `capabilities` (the worker's name), a getter as `writer` and `client` are, since `capabilities` is declared after `runCalls` in `composed-run.ts`. Unbound (the recorder's unit cases), the value follows the same rules with no record. `stored` is left as landed.
   - Both drafts take it: revision 2's `requestedAssemblyDraft` and revision 1's `requestedDraft`. No landed record moves: every landed composed and census world binds `strictSchemas: false`, so no request carries a strict tool.
2. **The read side** (`run-views.ts`; one export, `inspectComposedRun`, and its result type `ComposedRunView`, the worker's names).
   - It takes `InspectDeps` less `projections`, with `content` required, a run, and `inspect`'s options (`CallOptions` with `at` and `content`), typed inline so no third name is exported. It answers `inspect`'s `RunView` with `projections.transcript` set to `context`'s `TRANSCRIPT` and `projections.handles` to `HANDLE_TABLE`, plus `strict`: for each `model.call.requested` at or before the position, its call, attempt, position, and `checkStrictEcho`'s `state` and `warnings`.
   - **The strict check per call.** The surface the request was sent under is `lastSurface` over the run's records before it, read forward in one pass. Its tools are narrowed to the request's `allowedTools` when its stored assembly names them: a structural read of revision 2's `assembly` through the deps' `content`, parsing the canonical JSON it names. A revision-1 record has no stored assembly, and its check reads the surface unnarrowed. A stored assembly that does not read back refuses the view `request_unreadable` (`context`'s registered code for a recorded request that does not read back), never a check over a guessed surface.
   - So a summariser's call, whose assembly allows no tool, records `requested: false` and reads `consistent`, never `strict_not_requested`.
   - **The warning is derived,** from the surface's and the call's records (D-T54-4's C0 reading): a surface asking strict on a tool, whose call recorded `requested: true, applied: false`, reads `downgraded` with `{ code: "strict_downgraded", detail: { tools: [<the asked tools' surface names>] } }`.
   - It reads only the run's own stream through the deps' reader, appends nothing, and calls nothing that acts on the world. No ref is keyed or compared by its text (ADR-355 decision 6).
   - **Its class** (ADR-296 decision 3): assembly code, with its result type. It returns a promise, so `policy.json`'s `asyncExports` names it, and `reexports.test.ts`' `ASSEMBLY` holds both names.
3. **The usage half** is cases only (`composed-usage.test.ts`; T94g.1's worker ruling 1, cut 3). In the summarising world with the summariser's first reply off its template, the nudge's call is recorded at revision 2 under `compaction` with its own holdings, both summariser calls' usage and cost records and charges carry `compaction`, each charge is one model call with its tokens and cost, the guard's step count does not move across them, and `usageLines` gives a `compaction` line of two calls apart from `main`. No `src` change was needed.
4. **The byte scan** (`test/scan-support.ts`, `composed-scan.test.ts`; ADR-199 decision 7; ADR-244).
   - Three passes over one composed world after its runs exit: the store files (`scanStoreFiles` over the scope's `ledger.db` and the keystore's `keys.db`, each with its journal files); every TEXT column of every table `sqlite_master` lists; and every `blobs` row's bytes, whole. The record and blob passes read the store read-only through `node:sqlite`.
   - **No pass is vacuous:** a pass that reads nothing is a finding, and each must find its positive control: the run's principal in the ledger store's files and in a record, the custody header's `no-escrow` in `keys.db` itself, and a built-in tool's description (`shell`'s) in a blob.
   - **The canaries are the caller's, in every encoding the store could hold:** a text canary's UTF-8 bytes (refused if it holds a character JSON escapes), and a key's raw bytes, lowercase hex and base64.
   - It reports locations only: file and offset, table, column and record kind and sequence, blob digest and offset.
   - **The case:** a bound `AGENTS.md` in a directory unique to the case, rendered into both requests; a command's output and a reply each holding a canary; the fake provider key; the `kek-file` key in each form; and the plain SHA-256 of each body sent. It also reads every captured slot keyed: every `instruction.*` record's references, revision 2's `request`, each flow fact's `derived.content`, each content-class chunk of each stored assembly, and every `model-request` decision's digest, counted against the request records.
   - **The appended scans** (`scanKeys`): T94n.4a's approve-and-retry case (`KEY`, `TOOL_KEY`), T94n.5a's script case (`KEY`, the skill's body, the script's output) and T94n.5b's credentialed MCP case (`TOOL_KEY`, `KEY`), each with its world's `kek-file` key too, under `principal-1`.
5. **The worker's points:**
   - **AC3's strict tool** is `submit`, over a declared final output whose schema is in the strict subset (`composed-output.test.ts`' form). No built-in's schema is in the subset: each uses `minLength`, `minimum`, `pattern` or `oneOf`, so a surface under `strictSchemas: true` with built-ins alone asks strict of nothing.
   - **The support's interface:** `scanWorld(home, canaries, controls, cut?)` and `scanKeys(home, keys, principal?)`, finding the store files and the custody's key file under the world's home by the deployment layout (`.heniochos/data/ledger.db`, `.heniochos/keys/keys.db`, `.heniochos/custody/root/kek-<epoch>.key`).
   - **The mutants:** the hard-coded strict (`composed-strict-mutant.test.ts`, `vi.mock` of `model`'s `requestedAssemblyDraft`) reads `strict_not_requested`; the dropped handle table (`composed-views-mutant.test.ts`, `vi.mock` of `effects/replay`'s `inspect`) shows no table. The dropped narrowing and the other-run read were run as confined edits of `run-views.ts` against their named cases and restored, since the export's file is the one new `src` file and no internal module of it can be mocked. The scan's four mutants are one case emptying each pass's input.
   - **The new files:** `views-support.ts` (the spill world, the summarising world with its strict form, `viewOf`), `composed-views`, `composed-strict` and `composed-usage` cases, `scan-support.ts` and `composed-scan`; AC1 has its own file, so `composed-context.test.ts` is unchanged.
6. **The version:** `sdk` 0.16.0 → 0.16.1 (`export-added`, a minor change, a patch bump in 0.x). `RunCallsInputs` and the recorder are internal; no other package, range or lockfile line moves.

## Consequences

- A composed run under a capability record stating strict schemas records each request's strict echo, and its view reads a downgrade as `strict_downgraded`, derived; every landed world keeps `{ requested: false, applied: false }`.
- A composed run's transcript and handle table are readable at any position through one export, with each call's strict check, read from its own stream.
- The summariser's usage is shown separable on the composed run: under `compaction`, charged no step.
- A composed store is scanned in three passes with controls, and the scans of T94n.4a's, T94n.5a's and T94n.5b's cases now cover records, blobs and `keys.db`.
- The census stays passing with no entry: its world binds `strictSchemas: false`, `checkNeeds` is not reached, and no oracle reads `strict` or a usage record.
- **The readings for REC.2,** held in D-T94n.6a-1:
  1. The strict warning is derived, not a field (D-T54-4's C0 reading); a registered field or a body revision is REC.2's to rule.
  2. The view passes no state or budget fold: REQ-RUN-442's state and budget views are `inspect`'s injected folds, which a caller can pass through `effectsReplay.inspect`.
  3. The scan searches only the encodings it is given (ADR-244): compressed or re-encoded text is not searched, and the canary set is each case's own.
  4. A revision-1 record's check is unnarrowed: a summariser call recorded at revision 1 would read `strict_not_requested` under a strict surface; no composed run records one after T94n.6.
  5. A skill's frontmatter is not a canary: the appended scan of T94n.5a's case searches the body and the script's output, not the `name` and `description` the skills index offers the model (D-T94k.2-1's to rule).
  6. No built-in tool's schema is in the strict subset, so a composed run asks strict only of a tool from outside the built-ins (a declared final output's `submit`, an MCP server's tool).
  7. A stored assembly that does not read back refuses the whole view `request_unreadable`, so an expired or erased assembly would hide the run's other views too.

## Alternatives considered

- **`checkRequest` over the bound record.** Rejected (review 1's blocking finding): it reads `cache` and `limits` unconditionally, which the composed and census records omit, and it refuses where the recorder only records.
- **A durable warning field.** Rejected: REC.2's, as D-T54-4's closure.
- **An un-narrowed check.** Rejected: it reads `strict_not_requested` on every summariser call under a strict surface; its mutant fails AC3.
- **Re-reading the surface with `lastSurface` over every prefix.** Not taken: quadratic in the run's length; the forward pass gives the same surface.
- **A built-in's schema rewritten into the strict subset for AC3.** Rejected: a `tools` change, out of scope; the declared final output's `submit` is in the subset as landed.
- **Putting AC1 in `composed-context.test.ts`.** Not taken: the strict and spill worlds share its helpers through a support file, which the mutant files need, so the usage case joins them.

## Revisit trigger

- REC.2 rules on a reading above.
- A built-in tool's schema enters the strict subset, or a provider's documented strict subset is recorded.
- `inspect` gains a fold the composed view should pass, or the stored assembly's form changes.
- The census's world or a landed world binds `strictSchemas: true`.
