# T94n.6: the drafter's notes (round 2)

Revised from `r1-applied/` (contract `bd4d9711…a45c`, ledger-lines `bf5b6bc7…d063d353`, notes `1a4fc624…f460`) under rulings 1, 2 and 3 for T94n.6, with the drafter START `2026-12-07-T94n.6-drafter-start.txt` (SHA256 `b37e8b1feac1f46948999c215cc39eaaad1b45459438e8457b5fb3ad64c62f11`). `round-1/` and `r1-applied/` are untouched.

## 1. Inputs, each re-hashed equal before reading

- **Rulings for T94n.6:**
  - ruling 1, `39eaa688…0660` (no hash was given for it; it is cited by rulings 2 and 3, and recorded here as read);
  - ruling 2, `f2531a9a…5f72`;
  - ruling 3, `9918503e…be9153`.
- **Review 1** (`review-1.md`, `ded95165…cc03`), read for its findings 1, 2 and 10 and its replacement for C:86.
- **The committed tree, read only through `git show`, `ls-tree` and `grep`:**
  - code and committed contracts at 92d070a5 (T94n.4c's close);
  - T94n.5's committed insert, its chain rows, LEDGER, DEFERRALS and Plan extensions, at bd0d688a.
- **The stubs** (the coordinator named them for the validator run):
  - T94n.5a `r1-applied/`: contract `1a0df36f…eea2`, ledger-lines `29735d69…9835`;
  - T94n.5b `r1-applied/`: contract `53fa6d0f…0df87`, ledger-lines `2a2c5596…df87`.
  - Their notes were read only for their § 7 lines for T94n.6's drafter.
- **T94n.5's `final/notes.md` §§ 11 and 12** (`187a90b1…b98`), read for the form of § 12 below.

Claims on T94n.4c's landed code and contract are marked [T94n.4c]. Claims on T94n.5a's and T94n.5b's drafts, which are stubs, are marked [T94n.5a] and [T94n.5b].

## 2. The re-anchor at 92d070a5 (ruling 3, point 1)

- **What moved since 703807b0** among the files this contract cites (each compared by `git show` hash):
  - `run-model.ts` (T94n.4c: `named` takes the plain digest; the recorder at :276–309, `strict` at :305);
  - `run-flow.ts` (T94n.4c's request check; the rebind at :380–488, `callAt` :384–389, `request`'s `byCall` :533, the check's read :576);
  - `composed-run.ts` (the hook :683–687, `capabilities` :788–790, the takeover's writer :1290, the plane :1547–1588, `named.bind` :1589, `capture` :2200);
  - `composed-run.test.ts` (its reader now at :136–139);
  - `live-safety.test.ts` (T94n.4c's entries).
- **Unchanged:**
  - `run-context.ts`, `records.ts`, `client.ts`, `requests.ts`, `assemble.ts`, `content.ts` and `kernel.ts`;
  - the tests `composed-support.ts`, `census.ts`, `composed-model.test.ts`, `composed-flow.test.ts`, `composed-context.test.ts`, `composed-list-change.test.ts`, `recovery-support.ts` and `flow-support.ts`;
  - `model-aisdk/src/index.ts`, and T94n.6a's anchors (`replay.ts`, `surface.ts`, `transcript.ts`, `handles.ts`, `usage.ts`, `scan.ts`, `sqlite.ts`, `composed-exec-credential.test.ts`, `composed-instructions.test.ts`, `sdk/api/index.api.json`).
- **The tags.** Every seam round 1 took from T94n.4b's deliverables 3 to 8 is T94n.4c's, and tagged [T94n.4c]. T94n.4b keeps the forms and the decision (ADR-349) and its deliverable 1 wording, which takes the amendment note.
- **Versions at 92d070a5:**
  - `contracts` 0.35.6, `model` 0.7.0, `model-aisdk` 0.1.0, `sdk` 0.15.0;
  - T94n.5 and T94n.5a leave `sdk` unmoved, and T94n.5b takes it to 0.16.0 [T94n.5b].
- **T94n.5, T94n.5a and T94n.5b** move `composed-run.ts` (T94n.5's mount root at :821 and its resume) and `live-safety.test.ts`. The worker re-confirms those anchors at T94n.5b's close.
- **ADR numbers:** ADR-352 is T94n.5's, ADR-353 T94n.5a's and ADR-354 T94n.5b's. This ticket's is ADR-355, and T94n.6a's ADR-356.

## 3. Design point 1: the rename (ruling 1, point 1; ruling 2, point 5)

- **The refusal.** `identifierPatterns.componentKind` is `^(?:@NPM/)?NPM#[A-Za-z_$][A-Za-z0-9_$]*$` (`contracts/src/identifiers.ts:13`, :23). `model-aisdk`'s `KIND` is `@heniochos/model-aisdk#aisdk-anthropic-messages` (`model-aisdk/src/index.ts:68`), which names no export.
- **The reach,** by `git grep` at 92d070a5:
  - the string occurs in `packages/` only at `index.ts:68`;
  - elsewhere it appears only in committed history (ADR-302:31, `docs/build/runs/T94d.md:88`, T94g's contract :101, :196 and :343), which stays unchanged.
- **Its uses:**
  - `KIND` is not exported. It is used only in `identity` (:220), which `createAiSdkBackend` (:223) spreads into the backend's identity with `implDigest` (:228–231, a digest over the identity, the adoption and the wire).
  - So the rename moves `implDigest`, and the shipped plan's digest through `coding.ts:197` (`adapter: createAiSdkBackend().identity`). No case or record pins either: `definition.test.ts:219–224` compares digests within one run of the test.
- **Readers that survive:**
  - `model-route.test.ts:176` matches `/model-aisdk/u`;
  - `model-aisdk/test/offline.ts:120` compares against `createAiSdkBackend().identity.kind`;
  - `kit.ts:137` reads the start's kind.
- **The latent fix.** plan@1's `bindings.model.adapter` is `componentIdentity()` (`contracts/src/sources/compose.ts:186`), whose kind takes the same pattern. So the shipped plan's adapter kind validates from the rename.
- **The case:**
  - `model-aisdk` has `@heniochos/contracts` at `^0.35.0` with a workspace dev link (`package.json:37`, :41), so its case reads `identifierPatterns.componentKind` directly.
  - The one line for the shipped plan sits in `definition.test.ts` beside :222, over `compile(definition().plan)`.
- **The gate:**
  - `KIND` and `implDigest`'s value are in no API report, so the rename alone sizes no change. Ruling 4 for T94n.6, point 5 moves `model-aisdk` for provenance, and `AISDK_BACKEND_VERSION` (:52) moves with it (`backend.test.ts:154` reads both). The constant's value is printed (`api/index.api.json:19–24`), so any move sizes `signature-changed`, a pre-1.0 major (`semver.mjs:177–181`, :37–58): 0.2.0, not 0.1.1. `sdk/package.json:48` moves to `^0.2.0`, and `sdk`'s report keeps `model-aisdk` opaque (`sdk/api/index.api.json:1060–1067`). No lockfile line moves: peers are unrecorded, and the dev links are `workspace:*`.
  - `contracts` does not move: no body, pattern, registration or `kind-fields.json` changes.
- **`model`:**
  - `WIRE_VERSION` is `"0.7.0"` (`wire.ts:70`), printed in `api/wire.api.json:66–71`, so the builder's `export-added` moves it to 0.8.0, a pre-1.0 major (ruling 1, point 2).
  - Only `model-aisdk` (`package.json:38` peer, :42 dev) and `sdk` (:47 peer, :70 dev) depend on `model`.
  - `sdk`'s report keeps `model` opaque (`export * as model`; review 1, hunt 10), so `WIRE_VERSION` does not move `sdk`.

## 4. Design point 2: the seam with T94n.4c's decision [T94n.4c]

- **The hook** (`composed-run.ts:683–687`): `broker.turned()`, `named.bind(call, attempt, body)` (the plane's bind, :1589), then `named.request(call, attempt, digest, body)` (:1253, `egress.request`), whose decision is recorded on the run's writer. The recorder then builds the draft (`run-model.ts:299`) and the record commits.
  - The plane stages the chunk manifest and the assembly inside `named.bind`. The recorder reads their references after `named` returns (:290–298), and they commit with the record.
  - A refused decision returns before the record, so the staged blobs never commit.
- **What the decision binds:**
  - T94n.4c's contract :112 gives `body` as "the stored body's reference (`start.request.ref`), whose keyed digest the record carries"; ADR-349:121 and ADR-351:90 name T94n.6 as keeping that digest.
  - `client.ts:565–584` still stores `prepared.body` as one segment under `capture: { requestBody: "digest+artifact" }` (`composed-run.ts:2200`), so that digest stays the body sent.
- **The request check** reads the call's own fact from `byCall` (`run-flow.ts:576`), set by `request` (:533) for each request bound in this process, the resumed run's included. The rebind's join does not touch it.
- **The test readers that move.** `request-check-support.ts`' `requestOf` takes a `model.call.requested`'s digest from `request` (:26–27). `recordsOf.requested` (:50) and `composed-request-attempts.test.ts:141` read it. At revision 2 that is the chunk manifest's digest, so:
  - `c.decided` would no longer equal `c.requested` (`composed-request-check.test.ts:66`; `composed-request-attempts.test.ts:82`);
  - the resumed guard's `resumed` half (:143–148) would fail;
  - its `unbound` half (:149) would pass vacuously, since no decision names a manifest's digest.
  - The re-point reads the body from the last `flow.context.bound` before each record, which T94n.4c's own order assertion fixes (`context`, `permit`, `requested`; `composed-request-check.test.ts:65`).
  - The positive half asserts that a pre-stop decision names the pre-stop body's digest before the unbound check.
- **T94n.4b's wording.** Its committed contract still reads "as `model.call.requested` names the body" (:93, deliverable 1). Ruling 1, point 4 keeps the note only if T94n.4b's final form still needs it, and it does; ledger-lines § 4.3.
- **A retry and a resume** are as round 1 gave them, re-confirmed:
  - `kernel.ts:1676–1704` re-projects each attempt, and `hold(call, attempt)` keys the holdings;
  - reuse reuses chunks, never a body.

## 5. Design point 3: chunk reuse after a resume

As round 1 (`r1-applied/notes.md` § 4) and review 1's fixes give it. The anchors move as follows:
- the plane's reader is now `composed-run.ts:1549`;
- the takeover's writer is :1290;
- the host facts the resumed plane renders are :1569–1577.

`renderMismatch: false` is pinned on the composed resume, and a `true` is a finding (ruling 2, point 4).

## 6. The split (ruling 3, point 3)

- **The seam** is between writing revision 2 and reading it for the user.
  - This ticket keeps round 1's deliverables 1 to 4 and the landed assertions they change.
  - T94n.6a takes round 1's deliverables 5 to 7 and the assertions they change.
- **The one item moved across the seam:** the recorder's strict value, round 1's deliverable 3 strict bullet (`r1-applied` contract :86), to T94n.6a.
  - **The dependency.** The value has no reader but the warning's check (`checkStrictEcho`), so its only case is AC7's warning case with the hard-coded-`strict` mutant (`r1-applied` :209–211). Left here, it would land with no case that fails without it.
  - **The effect here:** revision 2 records `{ requested: false, applied: false }` (`run-model.ts:305`) until T94n.6a, as revision 1 does today. No case of this ticket reads `strict`.
- **Nothing else moves.** The usage half's world (`composed-context.test.ts`' summarising case) needs only the summariser's revision-2 record, which this ticket lands. It does not need the summariser rebuild's case, so the rebuild stays here.
- **Sizes at 2.8 times:** T94n.6 about 1,518 (542 at the earlier prices, with `model-aisdk`'s move); T94n.6a about 1,081 (386). Each is under 1,750; T94n.6 is about the preferred 1,500. There is no planned cut in either part.

## 7. Versions

| package | from | to | why | whose |
|---|---|---|---|---|
| `model` | 0.7.0 | 0.8.0 | `export-added`, with `WIRE_VERSION`'s printed value | the coordinator (ruling 1, point 2) |
| `model-aisdk` | 0.1.0 | 0.2.0 | `implDigest` moved; `AISDK_BACKEND_VERSION` printed, so the smallest passing bump; range `^0.8.0` | the coordinator (ruling 4, point 5) |
| `sdk` | 0.16.0 [T94n.5b] | 0.16.0 expected | internal members only; ranges `^0.8.0` and `^0.2.0` | the gate |
| `contracts` | 0.35.6 | 0.35.6 | no body or pattern changes | — |

The lockfile changes only as the three ranges need, and none moves it (no peer is recorded; the dev links are `workspace:*`, `pnpm-lock.yaml:205–214`, :269–274). Round 1 expected it unchanged (T94n.4b ruling 1, point 5); ruling 1 for T94n.6, point 2 allows it to move with the ranges.

## 8. The seams

- **T94n.4 (landed).** Its scan (`composed-exec-credential.test.ts:65–76`) is T94n.6a's precedent. Nothing here touches its consult.
- **T94n.4a (landed).** Its records carry no request content. Its approve-and-retry case takes T94n.6a's appended scan, not this ticket's. Its not-reloaded case is T94n.7's.
- **T94n.4b (landed, ADR-349).** Its forms and decision are unchanged. Its contract takes ledger-lines § 4.3's wording note, and its recomputation case is re-run on a revision-2 run (AC3).
- **T94n.4c (landed, ADR-351)** [T94n.4c]:
  - its hook's order is the one this ticket's staging and record fit into (§ 4);
  - its request check is untouched by the rebind;
  - its test support's request reader and the two cases' reads re-point (deliverable 5), with each expected value unchanged and the resumed guard given its positive half;
  - its `egress` 0.6.0 and `authority` 0.10.0 are used, not moved.
- **T94n.5 (committed insert).** Its mount changes `composed-run.ts` (:821 and the resume) and `live-safety.test.ts`. Nothing here changes the mount, and its `authority` 0.11.0 and `instructions` 0.3.1 are used, not moved.
- **T94n.5a (stub)** [T94n.5a]. Its § 7 says the recorded request gains only `skill_script`'s declaration, recorded with its `refresh_prefix` edit. That edit opens a new epoch, which AC4's prefix rule already reads. Its script case takes T94n.6a's appended scan.
- **T94n.5b (stub)** [T94n.5b]:
  - its § 7 says "Nothing here changes the recorded request";
  - its `sdk` 0.16.0 is this ticket's base;
  - its credentialed MCP case takes T94n.6a's appended scan;
  - this ticket's `TESTS` entries follow its last.

## 9. The rows

| row | at bd0d688a (last notes) | at the insert | at the close | evidence |
|---|---|---|---|---|
| D-T44-8 | OPEN (2026-11-30; 2026-12-01 ×2) | note: T94n.6, the rename | DONE (date rule) | AC1, AC2; `composed-model.test.ts:118` reads `[[]]` |
| D-T66-5 | OPEN (2026-12-02 ×3) | note: T94n.6 | DONE (date rule), skills index met at T94k.2 | AC2, AC4 |
| D-T94g.1-1 | OPEN (2026-12-02 ×3) | note: cut 2 here, cut 3 T94n.6a's | met-in-part note; flips at T94n.6a's close | AC1 to AC5 |
| D-T94-1 | OPEN (2026-12-07) | note: inserted | note: met part | the ADR |
| D-T52-7, D-T53-3, D-T54-4, D-T75-3 | OPEN | none (T94n.6a's insert) | none (T94n.6a's) | § 12 |
| D-T94k.2-1 | OPEN (REC.2's) | none | none (T94n.6a's scan) | § 12 |
| D-T66-1 to -3 | OPEN (kind V) | none | none | § 7 notes for T101, T103, T116 |
| D-T94n.6-1 | — | — | opened (kind D, REC.2) | the seven readings |

- The rows are byte-identical at 703807b0 and bd0d688a, except D-T94-1.
- A flip needs a UTC date the row does not carry, or a full `date -u +%FT%TZ` stamp it does not carry (`check-history.sh`; chain notes, "Records"). The insert's notes are dated `<date>`, so a close on the insert's UTC date flips with its full close stamp, as T94n.5a's D-T81-5 flip does [T94n.5a].

## 10. The PHASE LOG line, and the size by file

- **The PHASE LOG `inserted` line** (ledger-lines § 3.2) is 1,580 bytes (UTF-8, newline excluded, with the placeholders as written) and 1,604 filled (`<base>` 7 characters, `<chainTip>` `stevenvitali/heniochos-spec1-t94n-5b`, `<rounds>` 2), under 2 KiB.
- **The size by file:**

| file or group | earlier prices | at 1.93 times | at 2.8 times |
|---|---|---|---|
| `model-aisdk/src/index.ts` and its case | 12 | 23 | 34 |
| `sdk/test/definition.test.ts` (the shipped plan's line) | 3 | 6 | 8 |
| `model/src/records.ts`, `index.ts`, versions | 30 | 58 | 84 |
| `model`'s cases | 34 | 66 | 95 |
| `sdk/src/defaults/run-context.ts` | 30 | 58 | 84 |
| `sdk/src/defaults/run-model.ts` | 18 | 35 | 50 |
| `sdk/src/defaults/composed-run.ts` | 7 | 14 | 20 |
| `sdk/src/defaults/run-flow.ts` | 10 | 19 | 28 |
| `sdk`'s new test files | 255 | 492 | 714 |
| `sdk`'s landed test files and support | 130 | 251 | 364 |
| versions, ranges, `TESTS` | 13 | 25 | 36 |
| **total** | **542** | **1,046** | **1,518** |

- **The checkpoint:** deliverables 1 to 3 with their part cases, then AC2's and AC3's composed core, about 254 (about 711 at 2.8 times). The stop-past figure is 1,750 × 254 / 542, about 820.
- **No planned cut.**

## 11. The census

As round 1 (`r1-applied/notes.md` § 10) gives it. `census.ts` is unchanged since 703807b0. Its `assemble` oracle (:104) reads kinds, and `REGISTERED` (:133–182) lists no recorder builder. Per ruling 1, point 3: no entry, and the oracle's strengthening is reading 7 of D-T94n.6-1.

## 12. T94n.6a, the run's readers (moved; for its drafter)

- **What moves.** Numbers and lines are the review-1 draft's (`r1-applied/095n_T94n.6__recorded-request-and-readers.md`, `bd4d9711…a45c`, frozen):
  - deliverable 5, the usage half (:94–98);
  - deliverable 3's strict bullet, the recorder's strict value through `checkNeeds` (:86), with § 6's dependency;
  - deliverable 6, `inspect`'s views and the strict warning, with the summariser's `allowedTools` narrowing (:99–104);
  - deliverable 7, the byte scan (:105–131);
  - deliverable 9's `sdk` line (:142) and deliverable 10's `TESTS` rule for its own files (:152);
  - AC6 (:201–206), AC7 (:207–213), AC8 (:214–219), and AC11's rows for D-T52-7, D-T53-3, D-T54-4 and D-T75-3 (:238–244);
  - Out of scope's "A durable warning field" (:158);
  - Notes' design point 4 (:299–302), REC.2 reading 7 (:336), and the ids REQ-KRN-417, REQ-RUN-442, REQ-RUN-220, REQ-KRN-529, REQ-KRN-557 and REQ-DX-152 (:340–345);
  - the size rows 5 to 7 (:398–400).

  Round 1's notes § 5 (`r1-applied/notes.md`) has the evidence.
- **Re-points since round 1:**
  - **The model-request decision** in the scan's keyed slots (:119, :127) is T94n.4c's on every brokered request [T94n.4c], recorded under T94n.4b's form.
  - **The appended scans** (:125–130) go to T94n.4a's approve-and-retry case, T94n.5a's script case [T94n.5a] and T94n.5b's credentialed MCP case [T94n.5b]. Each takes that case's own fake keys and, for T94n.5a's, the `SKILL.md` text as canaries. T94n.5's follow-on clause (:128) is void.
  - **D-T54-4** takes a met-in-part note at T94n.6a's close and stays OPEN for REC.2 (ruling 2, point 3).
  - **D-T53-3** flips at T94n.6a's close under the date rule (ruling 3, point 4); there is no cut to T94n.8.
  - **D-T94g.1-1** flips at T94n.6a's close, cut 2 met at T94n.6's.
  - **D-T75-3** flips there too, and D-T52-7.
  - **D-T94k.2-1's byte-scan clause** is met by the appended scan of T94n.5a's script case, and takes that note.
  - **T100's byte-scan note** and **T95's `inspect` note** are T94n.6a's amendment notes.
  - **The strict value's capability record** is the composition's `capabilities` (`composed-run.ts:788–790` at 92d070a5), fed to the recorder through one new optional `RunCallsInputs` member.
- **Depends on:**
  - T94n.6: revision 2 on every call, the summariser's included, and its stored assembly's `allowedTools` for the narrowing;
  - T94n.4c (the decision the scan reads);
  - T94n.5a and T94n.5b (the appended scans' worlds).
- **Anchors** (each file unchanged since 703807b0, so round 1's anchors hold at 92d070a5):
  - `effects/src/replay.ts` (`InspectDeps` :270–281, `RunView` :291–303, `inspect` :346–), `effects/package.json:14–17`;
  - `tools/src/surface.ts` (:374–396, :398–403, :439–481);
  - `context/src/transcript.ts:427`, `handles.ts:128`, `usage.ts:54–`;
  - `ledger/src/scan.ts` (:46–51, :53–), `sqlite.ts` (:35, :249–250, :254, :261);
  - `model/src/capabilities.ts` (`checkNeeds` :82–97, :121);
  - `model-aisdk/src/index.ts:273–277`;
  - `composed-exec-credential.test.ts:65–76`, `composed-instructions.test.ts`, `composed-context.test.ts`.
  - Two files have moved since round 1: `run-model.ts`, where `strict` is now at :305, and `composed-run.ts`.
- **Versions:**
  - `sdk` is `export-added` from T94n.6's close (0.16.0 expected) to 0.16.1, as `pnpm semver` sizes it. ADR-296 decision 3's exports table gains the row in T94n.6a's ADR (ADR-356).
  - `model` 0.8.0 and `contracts` 0.35.6 are used, not moved.
- **What it owns:**
  - the notes at its insert for D-T52-7, D-T53-3, D-T54-4 and D-T75-3, and its part of D-T94g.1-1;
  - the flips and notes at its close, as above;
  - T95's `inspect` note and T100's byte-scan note;
  - a REC.2 row at its close, with round 1's reading 7 (the strict warning derived, not a field) and its ADR's.
- **Size** (round 1's prices, with review 1's narrowing and the strict value's `checkNeeds` form):

  | part | earlier | 1.93× | 2.8× |
  |---|---|---|---|
  | the usage half: the nudge's world 30, the charges and lines 30 | 60 | 116 | 168 |
  | the recorder's strict value through `checkNeeds`, its member and wiring | 20 | 39 | 56 |
  | the read side: the export 50; the views with the spill 40, the handles mutant 12, the warning 30, no warning 10, the strict mutant 8 | 150 | 290 | 420 |
  | the summariser's narrowing: `src` 5, its case 7, its mutant 8 | 20 | 39 | 56 |
  | the byte scan: the support 40, the case 60, the three appended calls 18, the three mutants 12 | 130 | 251 | 364 |
  | versions 2, `TESTS` 4 | 6 | 12 | 17 |
  | **T94n.6a** | **386** | **745** | **1,081** |

  The rows, rounded, sum to 1,081 at 2.8 times and to 747 at 1.93 times.
- **Proposed checkpoint:** the read side's `src` (the strict value 20, the export with the narrowing 55), then the views case with its mutant (52): about 127 (about 356 at 2.8 times). The stop-past figure is about 576 (1,750 × 127 / 386).
- **No planned cut.**

## 13. The validator dry run

- **Run once,** in tree mode over a fresh `git archive bd0d688a` copy (T94n.5's committed insert on T94n.4c's close) in the scratch directory, with `TMPDIR`, a `mktemp` shim first on `PATH`, `--json` to a scratch path and `--now` from the clock. The copy then held:
  - T94n.5a's and T94n.5b's `r1-applied` chain rows and contracts, in that order after T94n.5's row, then this row;
  - this Plan extensions line, the PHASE LOG line (`<base>` 92d070a, `<chainTip>` the copy's), `nextTicket` T94n.6 and `updatedAt`;
  - the three amendment notes and the four DEFERRALS notes, each placed once, with `<rounds>` 2.
- **Run at** 2026-12-07T22:10:47Z (`updatedAt` and the Plan extensions lead took 2026-12-07T22:10:38Z; every other `<date>` took 2026-12-07).
- **Result:** exit 0, no violations, 88 warnings. 84 are the accepted lines (`BUILD/tools/accepted-warnings.txt`, 84 lines, every one seen). The other four are the expected ones:
  - `~ ledger: LEDGER nextTicket 'T94n.6' is not the lowest chain row that has not landed ('T94n.5'; …)`, since T94n.5 is unlanded at bd0d688a;
  - the two stubs' `reqindex` lines (T94n.5a, T94n.5b), as their own drafts accept them;
  - this draft's `reqindex` line, ledger-lines § 6.
- The copy and the scratch directory were deleted after the run.

## 14. Points for the coordinator

1. **The strict value's move** (§ 6). It is the one item moved across the seam, named with its dependency. Without it T94n.6 is about 559 in the `checkNeeds` form (about 1,565 at 2.8 times), and its strict value would have no case.
2. **The file name is kept.** `095n_T94n.6__recorded-request-and-readers.md` overwrites the working file, as ruling 3, point 5 directs. "Its readers" now means `readRequest`, `lastRequest`, `checkPrefixStability` and the rebind. A proposed name for T94n.6a is `095n_T94n.6a__run-views-usage-and-byte-scan.md`.
3. **The lockfile** may move with the two `model` ranges (ruling 1, point 2). Round 1's "unchanged" is withdrawn.
4. **`model-aisdk` 0.2.0** (ruling 4, point 5, as review 2 sized it): a patch cannot pass, since `AISDK_BACKEND_VERSION`'s value is printed in its API report. `sdk` stays as the gate sizes it.
5. **ADR-302.** This ticket's ADR amends ADR-302's record of the `adapter.kind` gap (worker ruling 6 for T94d) by closing it with the rename.
