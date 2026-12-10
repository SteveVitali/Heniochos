# T96 — Headless and CI client

- **Sequence:** 97 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T95
- **Run:** `implement-spec spec=docs/tickets/097_T96__headless-and-ci-client.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Build the reference agent's headless and CI client: one bounded, versioned request (or UTF-8 prompt) in, validated deterministically; `heniochos/cli-request@1` and `heniochos/cli-output@1` with versioned JSON and JSONL framing out; the typed exit-code table and its precedence; signal, broken-pipe and wait-timeout handling that tells cancellation, detach and resumable suspension apart; unattended approvals denied; the `presentation@1` gate before any non-TTY plaintext; bounded buffers that stay correct under slow consumers; and no client persistence of captured content.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§12.1](../2_canonical_spec.md#s12-1): [REQ-DX-315](../2_canonical_spec.md#req-req-dx-315), [REQ-DX-316](../2_canonical_spec.md#req-req-dx-316), [REQ-DX-317](../2_canonical_spec.md#req-req-dx-317), [REQ-DX-318](../2_canonical_spec.md#req-req-dx-318), [REQ-DX-319](../2_canonical_spec.md#req-req-dx-319), [REQ-DX-320](../2_canonical_spec.md#req-req-dx-320), [REQ-DX-321](../2_canonical_spec.md#req-req-dx-321), [REQ-DX-333](../2_canonical_spec.md#req-req-dx-333), [REQ-DX-537](../2_canonical_spec.md#req-req-dx-537)
- **Spec sections:** [§12.1](../2_canonical_spec.md#s12-1) section text above its table (the reference agent and its C0 slice); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-10i and INJ-01r (the conditions AC8 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - U2:737, :738, :739, :740, :741, :742, :743, :755 (`docs/design/U2_reference_agent_cli.md`)
  - U5:698 (`docs/design/U5_distribution.md`)
  - U2-C, the headless and CI client, its framing and failure contract: U2:372–467 (`docs/design/U2_reference_agent_cli.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T11 (SD-035, SD-181: `DecisionPoint`, the approval-continuation schema and the content-release decision type); T62 (SD-119: `ApprovalMediator` and `ApprovalView`); T70 (SD-121: the content export decision); T71 (SD-071: the export profile); T93 (SD-165: the default coding definition); T94 (SD-164: the `sdk` surface and `LiveCoreComposition`); T95 (SD-166: `createReferenceEngine`, the command tree and call map).

## In scope — deliverables

1. **Input (SD-167).** One bounded `heniochos/cli-request@1` request or UTF-8 prompt, validated deterministically, with no terminal interaction and no grant derived from the prompt. (REQ-DX-317)
2. **Output framing (SD-167).** `heniochos/cli-output@1` on machine stdout in U2 §5's versioned JSON and JSONL framing, receipts, events, provisional deltas, authorized content and the final result kept apart; client buffers, frames, attachment counts and presentation caches bounded, with committed-fact and replay correctness kept under a slow consumer. (REQ-DX-318, REQ-DX-333)
3. **Exit codes and incomplete results (SD-167).** The typed exit mapping and precedence of U2 §5, keeping failure cause, verification and usage provenance, with incomplete or unknown output always unsuccessful and preserved as a nonzero result. (REQ-DX-319, REQ-DX-537)
4. **Signals, pipes and waits (SD-167).** The one signal and action dispatcher telling cancellation, detach and resumable suspension apart on a signal, a broken pipe or an expired wait, with bounded draining and no invented settlement. (REQ-DX-320)
5. **Approvals and presentation (SD-167).** Unattended approvals denied when no eligible external mediator exists, rendered through T62's `ApprovalView` (gap MAP-AUTH R12), and a long wait declaring compatible clock, budget and scheduling authority across its bounds; non-TTY plaintext released only after an eligible `presentation@1` or export decision is committed, metadata only until then. (REQ-DX-321, REQ-DX-316)
6. **No client persistence.** Captured content kept encrypted from its first write, and no draft, transcript or debug payload persisted by the client implicitly. (REQ-DX-315)

## Out of scope

- `createReferenceEngine`, the command tree and the reference flows: T95. The `sdk` composition: T94. The default definition: T93.
- The approval stages and mediator: T57, T58, T62. The export decision: T70. The engine's methods and frames: T79.
- The basic plain interactive client: T110 (1b).
- Later slices: hosted governance results (REQ-DX-537's C1 slice), and the C1 and C2 slices of REQ-DX-320, -321 and -333 (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-10 (T105; T121), LV-04 (T115, 1b).

## Acceptance criteria

- [ ] AC1 — A request over its bound, an unknown version and malformed input are each refused with the same typed result on every run; the client reads no terminal input; a prompt asking for a grant changes no authority. (REQ-DX-317) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — Machine stdout of a fixture run validates against `heniochos/cli-output@1`, and each of the five output classes appears only in its own frame kind; with a consumer that stops reading, buffers, frames, attachment counts and caches stay at their bounds, and on resume the replayed facts equal the committed ones. (REQ-DX-318, REQ-DX-333) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A table-driven test maps each terminal outcome to its exit code under U2 §5's precedence, carrying failure cause, verification and usage provenance; an incomplete or unknown result exits nonzero and is preserved in the output and in the released examples. (REQ-DX-319, REQ-DX-537) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — SIGINT, SIGTERM, a broken stdout pipe and an expired `--wait-ms` each yield the distinct cancellation, detach or resumable-suspension result, drain within the bound and settle nothing the run did not settle; a resumable run resumes through the CLI. (REQ-DX-320) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — In an unattended run with no eligible mediator, an approval-requiring call is denied; a long wait without compatible clock, budget and scheduling authority is refused; non-TTY plaintext is withheld (metadata only) until a committed eligible decision exists, then released. (REQ-DX-321, REQ-DX-316) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A byte scan of the client's working and temporary paths after a run finds no captured content, draft, transcript or debug payload; content reaching the client is encrypted until an authorized release. (REQ-DX-315) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-315, -317, -318 and -333 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-DX-319, -320 and -537 on LV-10 (T105; T121); REQ-DX-321 on LV-04 (T115, 1b); the HOST row REQ-DX-316 on LV-04's HOST-04a at GATE-LIVE-1 only (T115, 1b), bound to the composed run's build and stores (SR-03). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC8 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-DX-320 on LV-10 by INJ-10i (an expired `--wait-ms` and a broken stdout pipe in the cancel condition's runs, each resumed through the CLI); REQ-DX-333 on LV-01 by INJ-01r (a slow subscriber past its bounded queue that reconnects from its cursor). AC2 and AC4 cover the same branches at fixture layer. The live condition itself is owed to T101, T105 and T121 and recorded by this contract's leg-closure record AC. (REQ-DX-320, -333) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — ADR: SD-167. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-315
REQ-DX-316
REQ-DX-317
REQ-DX-318
REQ-DX-319
REQ-DX-320
REQ-DX-321
REQ-DX-333
REQ-DX-537

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the client reaches parts only through the engine), **enforced safety by default** (encryption from the first write; explicit release before plaintext; unattended deny), **one ledger identity** (no invented settlement; an unknown is typed), **live-first acceptance**, **reserved strings** (`cli-request@1`, `cli-output@1`, `presentation@1`), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-167 CLI request/output schemas, JSONL frames, exit table, signal dispatcher, presentation@1 gate.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-035, SD-181 (T11); SD-015 (T16); SD-119 (T62); SD-121 (T70); SD-071 (T71); SD-165 (T93); SD-164 (T94); SD-166 (T95).
- **Anchors to re-confirm at build time:** U2:737–743, :755 (the row anchors); U2:372–467; U5:698.
- **Kit:** none of its own; the reference agent's docs page is T110's (1b).
- **Open questions and gaps:**
  - Gap MAP-AUTH R12 (class 2): T62 owns the `ApprovalView` contract; this ticket renders it (deliverable 5).
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-10i and INJ-01r for this ticket's residual rows (AC8); nothing here is withheld.

> Amended 2026-11-29: by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, a gitignored work file, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), T94's `LiveCoreComposition` assembly moved to T94b, the run-time insert at chain row 95b of `00_MANIFEST.md` (`095b_T94b__live-core-assembly-and-start-order.md`; see that manifest's `## Plan extensions` line of 2026-11-29T22:43:28Z). Where this ticket names T94 (SD-164) as the source of `LiveCoreComposition`, read T94b's ADR for the assembly and its start order, and T94's ADR for the `sdk` re-export surface. Nothing else here changes.

> Amended 2026-12-09: this ticket also depends on T95a, the run-time insert at chain row 96a of `00_MANIFEST.md`, after T95 (`096a_T95a__call-map-and-resume-operations.md`; see that manifest's `## Plan extensions` line of 2026-12-09T17:44:44Z). By the coordinator's ruling 1 for T95 of 2026-12-09 (`2026-12-09-T95-ruling-1.txt`, a gitignored work file, SHA256 `ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3`), T95 was split four ways: T95 keeps `createReferenceEngine`, the command tree and the policy files, and the call map, the `engine/feature_unavailable` refusal and the resume and unpark operations are T95a's (ADR-370). The session and diff views, the install summary and the onboarding go to T95b (row 96b), and packaging and release admission to T95c (row 96c), each inserted at the previous one's close with its own note. Where this ticket names T95 (SD-166) for the call map or the reference flows, read T95a's ADR: the headless flow's entry in the call map, the refusal a C1 flow returns, and the declared resume operation, which AC4's resumable run resumes through. D-T93a-2's headless refusal stays this ticket's; its onboarding half is T95b's, by the coordinator's ruling 2 for the T95 split (`2026-12-09-T95-split-ruling-2.txt`, SHA256 `a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c`). Nothing else here changes.

> Amended 2026-12-10: this ticket also depends on T95a.1, the run-time insert at chain row 96a after T95a (`096a_T95a.1__composed-world-and-resume-flows.md`; see that manifest's `## Plan extensions` line of 2026-12-10T02:36:53Z). By the coordinator's ruling 1 for T95a of 2026-12-09 (`2026-12-09-T95a-ruling-1.txt`, a gitignored work file, SHA256 `6e8b29e218b9ec6935df6c614c2b0232ccbd7799c1e677c993217455e777382c`), T95a closed with the call map, the refusal and the operations' declarations (ADR-370), and the composed world, with resume and unpark run over it, moved on to T95a.1 (ADR-371). Where this ticket's note of 2026-12-09 reads T95a's ADR for the declared resume operation that AC4's resumable run resumes through, read ADR-370 for the declaration and ADR-371 for its run over a composed world: the scripted transport and the fixture backend, the parked run, and a retry of a resume or an unpark under its original `operationId`, which resends the first attempt's head, since the engine matches a retry on its whole request. Nothing else here changes.

> Amended 2026-12-10: this ticket also depends on T95b, the run-time insert at chain row 96b of `00_MANIFEST.md`, after T95a.1 (`096b_T95b__session-diff-and-install-views.md`; see that manifest's `## Plan extensions` line of 2026-12-10T05:11:33Z). By the coordinator's ruling 1 for T95 of 2026-12-09 (`2026-12-09-T95-ruling-1.txt`, a gitignored work file, SHA256 `ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3`), the session view, the C0 diff view and the install summary are T95b's (ADR-372), and so is the onboarding, by the coordinator's ruling 2 for the T95 split (`2026-12-09-T95-split-ruling-2.txt`, SHA256 `a56b1b688ef569ecb25a79b6dbaf5450740c2b5f75d2dab86c4b57449b8d311c`). Where a headless inspect shows a run, read T95b's session view: a projection of the run's records with its lineage, world binding, parking and holds and immutable terminal outcome; the headless output frames stay this ticket's. The onboarding's answer port and its run labels are T95b's, and a coding start whose run has no test command throws in `sdk` before the run starts (`config_invalid` at `["fillers","validator"]`, ADR-371 decision 1): the Session answers `outcome-unknown` (`handler_fault`) and that engine's live-run slot stays claimed, so a CLI never sends one. D-T93a-2's headless refusal, before admission and with its exit code, stays this ticket's, and so does that row's flip. Nothing else here changes.

> Amended 2026-12-10: this ticket also depends on T95c, the run-time insert at chain row 96c of `00_MANIFEST.md`, after T95b (`096c_T95c__packaging-and-release-admission.md`; see that manifest's `## Plan extensions` line of 2026-12-10T07:30:39Z). By the coordinator's ruling 1 for T95 of 2026-12-09 (`2026-12-09-T95-ruling-1.txt`, a gitignored work file, SHA256 `ac3884a582a67ecc5ad12850649008ad1d6fe87c325255e4356e051682a632e3`), the reference agent's packaging and release admission are T95c's (ADR-373): the manifest's Node floor, the target manifest, the typed preflight, the packed box (with its missing-sidecar refusal) and the release admission over the exact closure. The headless client this ticket adds joins that package: it starts through the same preflight, adds no dependency, and keeps the packed box and the release test green. Nothing else here changes.

> Amended 2026-12-10: this ticket also depends on FIX.3, the fix insert at chain row 96c of `00_MANIFEST.md`, after T95c (`096c_FIX.3__slot-release-and-typed-refusals.md`; see that manifest's `## Plan extensions` line of 2026-12-10T08:55:33Z). By the coordinator's rulings 1 and 2 for T95b of 2026-12-10 (`2026-12-10-T95b-ruling-1.txt` and `2026-12-10-T95b-ruling-2.txt`, gitignored work files, SHA256 `fce81a6d1b4b34ef2509196c37a3ad232c7183f5f52600cd67145273af8b16b9` and `d1d825be1c349aa6e580337979e6b61249759753ba33721413d30a93d620401e`), FIX.3 (ADR-374) answers a coding start whose run has no test command `refused-before-mutation`, `config_invalid` at `["fillers","validator"]`, appending nothing, and frees the engine's live-run slot and the run's broker before it answers. A start or resume that throws after its claim also frees them, and is answered `outcome-unknown` (`handler_fault`). Where this ticket's note of 2026-12-10 on T95b says such a start throws in `sdk` and keeps that engine's slot, read FIX.3's typed refusal instead. A CLI still never sends such a start, and D-T93a-2's headless refusal, before admission and with its exit code, stays this ticket's, as does that row's flip. Nothing else here changes.

> Amended 2026-12-10: this ticket was split three ways by the coordinator's rulings 2 and 3 for T96 of 2026-12-10 (`2026-12-10-T96-ruling-2.txt` and `2026-12-10-T96-ruling-3.txt`, gitignored work files, SHA256 `7d224f15802c2a774b940316457a2e89edd23c1990c496f38f7a0dcfaf781a51` and `5df3a53a7eca422de3c9918538b167a69e605648fb8e7aa8789279a1d3d5d4e5`). Its first plan check sized it at about 1,395 changed lines raw (about 3,069 at 2.2 times) against its 1,200-line budget read at 1.75 times (about 2,100); its second, at its checkpoint, measured deliverables 1 and 3 at about 2.7 times their raw prices, and it closed at 1,046 measured lines (PR #178). This ticket kept deliverable 1 (the request), deliverable 3 (the exit table, whole, every row as data), AC1, AC3, AC7's rows for REQ-DX-317, -319 and -537, and AC9's ADR for what it built (ADR-375). Two run-time inserts after it take the rest, each committed at the previous one's close with its own `## Plan extensions` line: T96a, chain row 97a (`097a_T96a__headless-run-path.md`; see that manifest's line of 2026-12-10T13:26:10Z), takes deliverable 2, the wiring, D-T93a-2's refusal and that row's flip, AC2, AC8's INJ-01r branch and AC7's rows for REQ-DX-318 and REQ-DX-333 (ADR-376); T96b, chain row 97b, inserted at T96a's close, takes deliverables 4, 5 and 6, AC4, AC5, AC6, AC8's INJ-10i branch, AC7's rows for REQ-DX-315, -316, -320 and -321, and D-T62-2's clause naming the headless renderer. D-T96-1 routes each item. All nine ids stay indexed to this ticket (form A). Their outcomes go through this ticket's exit table and add no row. Where this ticket's notes of 2026-12-09 and 2026-12-10 read the declared resume operation as the one AC4's resumable run resumes through, read the coordinator's ruling 1 for the T96 split (`2026-12-10-T96-split-ruling-1.txt`, SHA256 `976a376b539bc7e168dcf0058118add0a439f000777185bc9dd3091b00692e8e`, point 2): T96b resumes the run through the CLI by either path its base serves, that operation or a later invocation's start-up sweep, and ADR-377 names it. Nothing else here changes.
