# T77 — Engine protocol and registry

- **Sequence:** 78 of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T65
- **Run:** `implement-spec spec=docs/tickets/078_T77__engine-protocol-and-registry.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1240 changed lines excl. generated/fixtures

## Goal

Declare the engine protocol `heniochos/engine@1` as one TypeBox registry in `contracts/engine`, generate and commit its derived artifacts with a CI drift check, and build the in-process engine around it: `createEngine` as an optional kernel export, the principal-action router that asks `authority` before every method, `operationId` receipts with replay, the finite expanded method set with receipt listing, and the typed result classes every control-plane mutation returns. Every surface is a client of this one interface.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§9.6](../2_canonical_spec.md#s9-6): [REQ-ARCH-221](../2_canonical_spec.md#req-req-arch-221), [REQ-ARCH-230](../2_canonical_spec.md#req-req-arch-230), [REQ-DX-200](../2_canonical_spec.md#req-req-dx-200), [REQ-DX-204](../2_canonical_spec.md#req-req-dx-204), [REQ-DX-220](../2_canonical_spec.md#req-req-dx-220), [REQ-DX-244](../2_canonical_spec.md#req-req-dx-244), [REQ-DX-250](../2_canonical_spec.md#req-req-dx-250), [REQ-DX-251](../2_canonical_spec.md#req-req-dx-251), [REQ-DX-253](../2_canonical_spec.md#req-req-dx-253), [REQ-POS-306](../2_canonical_spec.md#req-req-pos-306), [REQ-POS-316](../2_canonical_spec.md#req-req-pos-316)
  - [§13.7](../2_canonical_spec.md#s13-7): [REQ-SCOPE-110](../2_canonical_spec.md#req-req-scope-110), [REQ-SCOPE-313](../2_canonical_spec.md#req-req-scope-313)
- **Spec sections:** [§9.6](../2_canonical_spec.md#s9-6) section text above its table and its engine method inventory (the C0 methods); [§3.4.2](../2_canonical_spec.md#s3-4-2) and `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` rows INJ-04h, INJ-04p, INJ-01o and HOST-01p (the conditions AC9 names).
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - A1:694 (`docs/research/A1_inputs_and_obligations.md`)
  - A4:580 (`docs/research/A4_prior_program_lessons.md`)
  - P3:1012, :1022 (`docs/research/P3_pi_openclaw.md`)
  - U4:979, :983, :999, :1023, :1028, :1029, :1031 (`docs/design/U4_server_api.md`)
  - X1:895, :904 (`docs/design/X1_ontology_convergence.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`.
- **Earlier tickets:** T2 (SD-151: the stream convention); T5 (SD-029: the contract registry and exact-entry admission); T6 (SD-157: schema-id versioning); T31 (SD-110: the local principal, session and principal-method registry); T51 (SD-127: `kernel.*` payloads); T65 (SD-130: `PrincipalInput` and the steering queue).

## In scope — deliverables

1. **The registry and its generators (SD-141).** One protocol, `heniochos/engine@1` (JSON-RPC 2.0), declared once in TypeBox in `contracts/engine`: methods, frames, errors, feature tags and the principal-action extension; the derived JSON Schema 2020-12 bundle, OpenAPI 3.1 document, TypeScript client, router table, reference documentation and transcript skeleton generated and committed; CI regenerating each and failing on any difference; CI checking that each method has its action, transcript and documentation entry and that each frame type and error code is documented. (REQ-DX-250, REQ-DX-251, REQ-DX-253, REQ-DX-200)
2. **One engine interface, in process (SD-141).** The in-process binding as the C0 binding of the one operation set, with one conformance suite every later binding must pass; every user surface a client of the `Engine` interface, reaching no part directly and embedding no kernel semantics; `createEngine` as an optional kernel export with explicit, recipient-authorized presentation and metadata by default, and no hidden UI or private imports. (REQ-DX-220, REQ-SCOPE-110, REQ-SCOPE-313, REQ-ARCH-230)
3. **The principal-action router.** Each registry method declaring its principal action, which the router puts to `authority` for the principal subject before the method runs; token scopes acting only as a cap on what a session may ask; a build failure for any action-less method outside the two exempt discovery methods the row names; the finite expanded method and action set, with receipt listing and its horizon. (REQ-DX-244, REQ-ARCH-221)
4. **Receipts, replay and result classes.** A client-chosen `operationId` on every mutating method in process, recorded on the event the operation produces, a retry answered with the original receipt and `replayed: true`; run submissions idempotent by key across restarts; each boundary-crossing mutation returning exactly one of `unavailable`, `refused-before-mutation` with its not-accepted flag, `outcome-unknown` or success, an `outcome-unknown` never retried automatically. (REQ-DX-204, REQ-POS-306, REQ-POS-316)

## Out of scope

- The C0 methods' behaviour (`runs.start`, definitions, stream frames, approvals as resources, `content.read`, `content.export`) and full C0 surface conformance: T79. `runs.resume` and `runs.unpark`: T78.
- The kernel census and composition closure: T90. The sdk and reference-agent clients: T94, T95; the headless client: T96.
- Later slices: every wire transport (stdio NDJSON, Unix socket, WebSocket, HTTP + SSE), the generated wire client's `unknown` and retry, the server wrapper, and the rest of the method inventory (the C1 slices of REQ-ARCH-221, -230, REQ-DX-200, -204, -220, -244 and REQ-SCOPE-313) (hand-off §5.1).
- The live closures: LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1), LV-04 (T115, 1b), LV-11 (T106; T121).

## Acceptance criteria

- [ ] AC1 — The registry is the only declaration of methods, frames, errors, feature tags and actions; the six derived artifacts generate from it and are committed; a CI check regenerates them and fails on a seeded one-byte difference; a CI check fails on a method lacking a transcript or documentation entry and on an undocumented frame type or error code. (REQ-DX-250, REQ-DX-251, REQ-DX-253) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The in-process engine passes the binding conformance suite over one recorded transcript; a graph check finds no surface package importing a part other than through the `Engine` interface, and no kernel semantics in a surface; `createEngine` is exported from `kernel` only, presents content only on an explicit recipient-authorized request with metadata by default, and has no hidden UI or private import. (REQ-DX-200, REQ-DX-220, REQ-SCOPE-110, REQ-SCOPE-313, REQ-ARCH-230) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A router spy shows `authority` asked with a principal subject before each method runs, and a denied method does not run; a session cannot exceed its token's scopes; the build fails on a registry method other than `session/hello` and `server/discover` with no action; the expanded method and action set is finite and enumerable; receipts are listable within their horizon. The PR maps each clause of REQ-ARCH-221 to its in-process C0 test or to the C1 transport slice its tier cell names, citing X1:895. (REQ-DX-244, REQ-ARCH-221) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A mutating call carries its `operationId` on the produced event; the same call retried returns the original receipt with `replayed: true`, and the same id with a changed payload is refused; a run submission repeated with its key, before and after an engine restart, returns the original submission and admits nothing twice; each mutation returns exactly one of the four result classes, and an `outcome-unknown` result triggers no automatic retry. (REQ-DX-204, REQ-POS-306, REQ-POS-316) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-ARCH-230, REQ-DX-200, -220, REQ-POS-306, REQ-SCOPE-110 and -313 on LV-01 (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1); REQ-ARCH-221, REQ-DX-204, -244 and REQ-POS-316 on LV-04 (T115, 1b); the CI rows REQ-DX-250, -251 and -253 on LV-11 (T106; T121). The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC6 — Amendment 1 conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2)): REQ-DX-204 on LV-04 by INJ-04h (a disconnect, reattach from the last committed cursor and a retry with the same `operationId`) and INJ-04p (an identical and a changed retry); REQ-POS-306 on LV-01 by INJ-01o (a resubmission while the run is live) and HOST-01p (a resubmission after an engine restart on the LV-01 store, model-free). AC4 covers the same branches at fixture layer. The live condition itself is owed to T101, T115 and T121 and recorded by this contract's leg-closure record AC. (REQ-DX-204, REQ-POS-306) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — ADR: SD-141. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-ARCH-221
REQ-ARCH-230
REQ-DX-200
REQ-DX-204
REQ-DX-220
REQ-DX-244
REQ-DX-250
REQ-DX-251
REQ-DX-253
REQ-POS-306
REQ-POS-316
REQ-SCOPE-110
REQ-SCOPE-313

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the kernel and its engine are optional compositions; surfaces reach parts only through the engine), **enforced safety by default** (every method passes current authority), **one ledger identity** (receipts are ledger facts), **live-first acceptance**, **reserved strings** (only exact registered methods admit; no pattern registers one), **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-141 Engine registry source, MethodSpec, principal-action extension, frames, errors, router, receipts.
- **Shared decisions consumed:** SD-001, SD-004 (T1); SD-146, SD-147, SD-148, SD-151 (T2); SD-024, SD-026 (T3); SD-029 (T5); SD-157 (T6); SD-015 (T16); SD-110 (T31); SD-127 (T51); SD-130 (T65).
- **Anchors to re-confirm at build time:** U4:979–1031 (the row anchors); X1:895, :904; P3:1012, :1022; A1:694; A4:580.
- **Kit:** none of its own; the kernel census is T90's.
- **Size:** MAP-HAR R-SIZE names this candidate near the ceiling; its named fallback split is the generators (REQ-DX-250, -251, -253) against the router and receipts. The split stays the coordinator's.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed): Amendment 1 defines INJ-04h, INJ-04p, INJ-01o and HOST-01p for this ticket's residual rows (AC6); nothing here is withheld.
