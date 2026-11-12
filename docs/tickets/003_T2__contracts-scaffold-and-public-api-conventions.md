# T2 — contracts scaffold and public-API conventions

- **Sequence:** 3 of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T1
- **Run:** `implement-spec spec=docs/tickets/003_T2__contracts-scaffold-and-public-api-conventions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1200 changed lines excl. generated/fixtures

## Goal

Create the `contracts` package (scaffold and root export map) and put the public-API conventions every later part follows into it: the error family (`HeniochosError`, `RefusedError` and the `Refusal` value), the factory and dependency-injection convention, cancellation through `signal`, the stream and handle rules, the diagnostics callback with its warn-once deprecation emitter, the identifier grammars and their validators, adopter-schema normalisation with code-free validation of untrusted schemas, the I-JSON boundary rule, and the `contracts` major check. From the moment this lands, every part ticket is bound by these conventions.

## Load (read these — do not re-read others)

- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `134431b2…8bfa`, the ratified spec with Amendment 1 and its erratum): each id's body row and its section's part table (tier, layer, path and status columns), plus its Appendix A index row for the hook:
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-108](../2_canonical_spec.md#req-req-dx-108), [REQ-DX-124](../2_canonical_spec.md#req-req-dx-124), [REQ-DX-125](../2_canonical_spec.md#req-req-dx-125), [REQ-DX-126](../2_canonical_spec.md#req-req-dx-126), [REQ-DX-127](../2_canonical_spec.md#req-req-dx-127), [REQ-DX-128](../2_canonical_spec.md#req-req-dx-128), [REQ-DX-129](../2_canonical_spec.md#req-req-dx-129), [REQ-DX-130](../2_canonical_spec.md#req-req-dx-130), [REQ-DX-131](../2_canonical_spec.md#req-req-dx-131), [REQ-DX-132](../2_canonical_spec.md#req-req-dx-132), [REQ-DX-133](../2_canonical_spec.md#req-req-dx-133), [REQ-DX-134](../2_canonical_spec.md#req-req-dx-134)
- **Spec sections:** [§4.1](../2_canonical_spec.md#s4-1) (responsibility and boundary of `contracts`; its normative anchor list, the U1-B entries only); [§12.6](../2_canonical_spec.md#s12-6) section text above its table; [§2.4](../2_canonical_spec.md#s2-4) invariants 1 and 5.
- **Spec artifact:** `docs/2_canonical_spec_artifacts/package-graph.csv` (SHA256 `2213cb9f…474b`, Amendment 1), the `contracts` row only.
- **Design-note anchors the rows cite** (re-confirm at build time; no product code exists yet):
  - U1:1364, :1376, :1377, :1378, :1379, :1380, :1381, :1382, :1383, :1384, :1385, :1386 (`docs/design/U1_sdk_packages.md`)
  - U1:417–566, Part U1-B public API conventions (responsibility, interfaces, failure, acceptance) (`docs/design/U1_sdk_packages.md`)
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants`, `§ Operating rules`.
- **Earlier tickets:** T1 (SD-001 package template and export maps; SD-004 Node-line matrix; the LV-11 check registry for the CI checks added here).

## In scope — deliverables

1. **`contracts` scaffold.** The package from T1's template, its root export map and subpath layout, TypeBox as its one runtime dependency, no I/O and no import side effects; the TypeBox definitions written here are picked up by T3's schema pipeline when it lands.
2. **Error and refusal conventions (SD-146, SD-147).** `HeniochosError` with its stable `<part>/<code>` code, part, `retryable`, `cause` and a cross-copy brand, and no captured content in its message or JSON form; `RefusedError` carrying the `Refusal` value shape; the rule that expected failures are values of the operation's outcome type and what alone may throw. (REQ-DX-126, REQ-DX-127)
3. **Factory, cancellation, stream and handle conventions (SD-148, SD-150, SD-151).** `createX`/`openX(config, deps)` with JSON-compatible validated config, seams-only `deps`, no environment, file or registry reads, injected clock, ids and randomness, and a typed refusal on a missing seam or invalid config; the trailing `signal?: AbortSignal` option and its cancelled-variant rule; `AsyncIterable` event streams with one terminal event and early-exit release, web byte streams, plain promises, synchronous pure folds and decisions, idempotent `close()`. (REQ-DX-128, REQ-DX-129, REQ-DX-130, REQ-DX-131)
4. **Diagnostics (SD-152).** The injected diagnostics callback (parts never write to stdout or stderr) and the once-per-process deprecation emitter with its code. (REQ-DX-134)
5. **Identifier grammars and validators (SD-153).** One grammar and validator per identifier kind REQ-DX-132 lists, field-name casing and the reserved `_` prefix. (REQ-DX-132)
6. **Adopter schemas and I-JSON (SD-154).** Normalisation of adopter schemas (JSON Schema or `StandardJSONSchemaV1`) once at registration to JSON Schema 2020-12 with the `schema_unconvertible` refusal and only the normalised form recorded; the one code-free validator engine, validating a schema from an untrusted source without generating code, which T3's bounded `Check` (REQ-PLAT-226) later applies its bounds over, so no second engine is built; no TypeBox, zod, Effect or Node-stream type in a public signature; the I-JSON rule for records crossing a boundary. (REQ-DX-124, REQ-DX-125, REQ-DX-133)
7. **The `contracts` major (SD-149).** A CI check that each package peers on `contracts`, and each satellite on its core package, at a caret range of the major; a part refuses with `contracts/version_mismatch` against an incompatible `contracts` major. (REQ-DX-108)

## Out of scope

- The schema pipeline, drift gate, `canonicalize`/`digest`/`keyedDigest` and the 2^53 refusal inside them, and the identity and ref types: T3.
- The ledger-event envelope, typed outcomes and `outcome@1`, and the contract registry: T5.
- The declaration census, API reports, semver classifier and the deprecation registry and lint (which consume SD-152): T6.
- The `contracts` S0 stage and the testkit scaffold: T7. The package-graph and package-rule gate: T8.
- The `contracts` docs page: T12. Each part's own use of these conventions: that part's ticket.
- The live closures: LV-01 (T101; T121 at GATE-LIVE-1), LV-07 (T117), LV-09 (T118), LV-10 (T105; T121), LV-11 (T106; T121), LV-13 (T119).

## Acceptance criteria

- [ ] AC1 — `contracts` imports with no side effects, declares TypeBox as its only runtime dependency, and performs no I/O (a test loads it with file, network and environment access stubbed to throw). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `HeniochosError` round-trips through JSON with code, part, `retryable` and `cause`; a second copy of the module recognises it by brand; a test seeds captured content into a failing call and asserts it appears in neither the message nor the JSON form. (REQ-DX-127) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A reference operation with an outcome type returns its expected failures as values and throws only for a construction refusal, a broken documented precondition or an infrastructure fault; a test covers each of the four paths. (REQ-DX-126) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — A reference `createX` reads no environment, file or registry (asserted with those stubbed to throw), uses the injected clock, ids and randomness, and throws `RefusedError` with a typed `Refusal` for a missing seam and for invalid config. (REQ-DX-131) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Aborting a reference operation settles it with its cancelled variant, or rejects with the caller's `signal.reason` where it has none. (REQ-DX-128) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — A reference event stream emits exactly one terminal event; breaking out of iteration early releases what it owns; byte streams are web `ReadableStream<Uint8Array>`; `close()` is idempotent. (REQ-DX-130, REQ-DX-129) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — An API-report fixture over `contracts` shows no effect-system, TypeBox, zod, Effect or Node-stream type in a public signature, and decisions and folds as synchronous pure functions; this is REQ-DX-129's property evidence, re-read on LV-11 over the composed build, listed as not live-verified. (REQ-DX-129, REQ-DX-124) *(deterministic · layer: fixture-verified)*
- [ ] AC8 — A part fixture that writes to stdout or stderr fails a test; diagnostics reach the injected callback; a deprecation code is emitted once per process however often it fires. (REQ-DX-134) *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Each identifier validator accepts valid and rejects invalid examples of its kind (table-driven, every kind REQ-DX-132 lists, plus field casing and the `_` prefix). (REQ-DX-132) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — An adopter JSON Schema and a `StandardJSONSchemaV1` schema normalise to JSON Schema 2020-12 at registration and only the normalised form is recorded; an unconvertible schema is refused with `schema_unconvertible`. (REQ-DX-124) *(deterministic · layer: fixture-verified)*
- [ ] AC11 — Validating an untrusted schema never generates code: a test fails if the validation path reaches `Function`/`eval` or a schema compiler. The engine is exported as the one validator engine for untrusted schemas, the one T3's `Check` runs over. (REQ-DX-125) *(deterministic · layer: fixture-verified)*
- [ ] AC12 — The I-JSON check rejects class instances, dates, maps, bigints, implicit absence and integers at or above 2^53 in a boundary record. (REQ-DX-133) *(deterministic · layer: fixture-verified)*
- [ ] AC13 — A CI check (registered in T1's LV-11 entry point) fails when a fixture package declares `contracts` outside a caret-major peer range, and when a fixture satellite does not declare its core package as a peer at a caret range of the major (or declares it as a regular dependency); loading a part against an incompatible `contracts` major refuses with `contracts/version_mismatch`. (REQ-DX-108) *(deterministic · layer: fixture-verified)*
- [ ] AC14 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-DX-133 and -134 on LV-01 (T101 at GATE-LIVE-0, T121 at GATE-LIVE-1); REQ-DX-128 on LV-10 (T105; T121); REQ-DX-124, -126, -127 and -130 on LV-09 (T118); REQ-DX-125 on LV-07 (T117); the CI rows REQ-DX-108 and -132 on LV-11 (T106; T121); REQ-DX-131 on LV-13 CI-13a (T119). The leg evidence binds back to this PR. The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket, and, where the leg runs later (every leg named here does), a `DEFERRALS.md` row is opened at close. *(agentic · layer: engineered)*
- [ ] AC15 — Amendment 1 leg conditions ([§3.4.2](../2_canonical_spec.md#s3-4-2); `leg-amendments-r1.csv`), for the two cells first written as unscorable: REQ-DX-125 by INJ-07f on LV-07 (COMPOSED, +0 model runs, GATE-LIVE-1; T117): the run lists and calls an unadmitted MCP server's tool whose annotations claim read-only, expecting the irreversible class, exclusive concurrency, untrusted output and a scoped `mcp.call` requirement whatever the annotations say, with its schema validated without generating code; REQ-DX-124 by HOST-09g on LV-09 (HOST, +0 model runs, GATE-LIVE-1; T118): one unconvertible schema, expecting refusal with `schema_unconvertible` and only normalised schemas recorded. AC10 and AC11 cover the same branches at fixture layer, and the leg evidence binds back to this PR. The live condition itself is owed to T117 and T118 and recorded by this contract's leg-closure record AC. *(deterministic · layer: fixture-verified)*
- [ ] AC16 — ADRs: one per owned shared decision below, including where the normaliser and validators sit under the `contracts` row of `package-graph.csv`. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-DX-108
REQ-DX-124
REQ-DX-125
REQ-DX-126
REQ-DX-127
REQ-DX-128
REQ-DX-129
REQ-DX-130
REQ-DX-131
REQ-DX-132
REQ-DX-133
REQ-DX-134

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (the normative graph's `contracts` rule and the factory rule), **live-first acceptance**, **confidentiality** (no captured content in errors), **reserved strings** (exact registered spellings only), **precedence and the settled-wording table**. These conventions themselves become the manifest's public-API conventions item, binding every later part ticket.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (each recorded in an ADR): SD-146 `HeniochosError`; SD-147 `RefusedError` and the `Refusal` shape, expected failures as outcome values; SD-148 the factory convention; SD-149 the `contracts` major check; SD-150 `signal` and the cancelled variant; SD-151 stream and handle rules; SD-152 diagnostics callback and warn-once deprecation emitter; SD-153 identifier grammars and validators; SD-154 adopter-schema normalisation and the one code-free validator engine for untrusted schemas (T3's bounded `Check`, REQ-PLAT-226, applies its bounds over it and builds no second engine).
- **Shared decisions consumed:** SD-001 and SD-004 (T1).
- **Anchors to re-confirm at build time:** U1:1364–1386 and the U1-B part anchors; the `StandardJSONSchemaV1` interface version at its then-current release under the floor.
- **Open questions and gaps:**
  - OQ-02 (answered, Mixed; Amendment 1, §3.4.2): INJ-07f and HOST-09g define the LV-07 and LV-09 cells first written as unscorable (AC15); none stays undefined.
  - Gap MAP-MS R1 (class 2, ordering): T2 and T6 land before every part ticket, which the chain order already gives.
