# ADR-461: The production run's reasoning control, request-body bound, price table and envelope

- **Status:** Accepted
- **Date:** 2026-12-31
- **Ticket:** FIX.24, chain row 109e, under ruling 1 and worker rulings 1 to 4 for FIX.24.
- **Requirement ids:** none stamped. Bound: REQ-ARCH-1208 (a run's cost ceiling, enforced before each model call, which a configured installation can now state) and REQ-KRN-114 (an unpriced call is never counted as zero).
- **Spec:** nothing changes in the spec, a schema, the registry, `contracts` or any package but `reference-agent`. There is no new refusal code and no new export.
- **Amends:**
  - ADR-404 decision 2, by four optional members of `runs`, and decision 4, whose "no model wrapper" now holds only while `runs` states neither `reasoning` nor `maxRequestBytes`;
  - ADR-392 decision 4, by one admitted binding of the wrapper slot. It replaces FIX.11a's AC5 reading that the production `run` binds no wrapper.
- **Builds on:** ADR-399 and ADR-403 (the shipped start and the identity), ADR-412 (the Haiku 5.5 table), ADR-419 and ADR-420 (reasoning `off` and the body bound on the leg's slot), ADR-453 (T105's P2) and ADR-457 (the typed exit at a lease no ceiling covers).
- **Consumers:** T105e and T105i (the packed `bin`'s LV-10 runs), T105f, T121 and REC.2.
- **Evidence:** `packages/reference-agent/test/production-controls.test.ts` (AC1 to AC4), `production.test.ts` (AC5), `headless-bin.test.ts` (the packed `bin`), `tooling/test/scripted-slot.test.mjs` (the admitted binding); the mutants are named in the run ledger `docs/build/runs/FIX.24.md`.

## Context

T105's P2 found that a packed `bin` run could not be given four things that LV-10's paid runs need: a reasoning mode, a request-body bound, a price table, and an envelope below `default@1`'s USD 2.00. ADR-404's revisit trigger names the case. The leg harness has all four, but it binds them in test code.

## Decision

1. **Four optional members of `ReferenceConfig.runs`.** A document or an embedder's configuration without them reads and runs as before.

   | member | form | where it takes effect |
   |---|---|---|
   | `reasoning` | the request's own member, `ModelRequest["reasoning"]` | every request, as estimated and as sent |
   | `maxRequestBytes` | a positive safe integer | every rendered body, before it is sent |
   | `prices` | a `PriceTable` | each launch's `seams.model.prices`, and the digests beside both shipped definitions' plans |
   | `envelope` | an `ExecutionEnvelopeOverrides` over `default@1` | the settings and the plan of both shipped definitions |

2. **The wrapper.** `sdk`'s run inputs carry no reasoning and no body bound, and neither does a definition. The kernel's `prepareRequest` seam is filled by a plan component that `sdk` would have to ship, and it sees no rendered body. So `productionRun` binds one function, `controlledClient` (`src/production.ts`), to `seams.model.wrapper`, and only when one of the first two members is given.
   - It builds `model`'s own `createModelClient` over the same configuration and deps, with the backend bounded and the reasoning asked on `estimate` and `stream` alike. The backend's identity is kept, so a run records the same adapter with and without it.
   - It is exported from its file for its cases, not from the package.
   - **The guard.** `scripted-slot.test.mjs` admits this one binding: one object-literal `wrapper` in `productionRun`, whose value calls or names `controlledClient`. A second binding, another place or another form is a finding, and nine in-memory mutants are committed beside M5 and M6. The script's three names stay barred, so no scripted client can reach the production path.
3. **The body bound** answers as LV-01's leg bound does (ADR-420). A body over the bound, or of a form whose size is not read, is refused `bounds_exceeded`, and nothing is sent. The leg keeps its own copy, since the paid evidence ran through it, and one case holds the two to the same answers.
4. **Both shipped definitions take the envelope and the digests,** in `createReferenceEngine`, where its default definitions are built.
   - The configuration reaches that place from a document and from an embedder alike, so neither route checks a limit and then drops it.
   - The conversation definition is the one a packed `bin` run meets. The shipped entry hands no test command on, so the `bin` refuses every `coding` start before any run.
   - `productionRun` cannot bind an envelope, since it builds a launch's inputs and not its definition. An embedder hands both functions one configuration.
5. **A host's own `definitions` beside `envelope` or `prices` is refused** `config_invalid` at `["config", "runs", <member>]`, before any binding is called. Those definitions carry their own envelope and digests, so the configured ones would bind nothing.
6. **The checks.** The schema closes each member in the form of its `contracts` type, because `budget`'s resolver reads no value outside `budget`, and `model`'s binder throws on a record with no key.
   - `resolveExecutionEnvelope` and `bindSnapshots` then run at configuration. Their refusals are answered `config_invalid` at the member's path, with their own code in the reason. A repeated capability record is refused at `runs.capabilities`.
   - Beside a table, each capability record must name its model. Without one, capabilities are read as before.
   - One rule is stricter than the type: a price record's `denominator` is never zero, since such a record prices nothing.
7. **The envelope's vocabulary is the resolver's own,** raising a limit included. The document is the operator's, owner-only, and every run's header records what it states. A member that round 1 does not serve is refused by the run's own start: `validation.finalOutput` ends the run `refused/unsupported_requirement` with nothing sent.
8. **The `bin`'s header comment** states the start as it now stands, in its own six lines. The `bin`'s calls do not change.
9. **The version:** `reference-agent` 0.12.0 → 0.13.0. The landed `TARGET_DECLARATION_DIGEST` (`sha256:f93d71bd…`) was reproduced first, then recomputed as `sha256:832c1fa0…` for the new version. No other package moves.

## Consequences

- **T105e and T105i can state** reasoning `off`, the 90,000-byte bound, T101c's table and a USD 0.30 envelope in the document under their scratch home.
- **A changed envelope, a changed table, or changed capabilities beside a table changes the definitions.** Probed over a suspended run: with the same members it resumed and its next call completed. With a changed envelope, and with changed capabilities beside a table, its resume was refused `definition_unavailable` and the run was left suspended. A changed table changes the same record and was not probed. The refusal is right, since a run never takes a limit it was not started under. But the start-up sweep drops it, so nothing tells the operator (T105d's OPEN FINDINGS line, REC.2's).
- **`reasoning` and `maxRequestBytes` are not in the definition,** so a resumed run takes them as they stand at the resume.
- **A mode other than `off` still fails at a replayed reasoning block** (D-T101e-4). That fix is REC.2's.
- **A run without a table is not ended `budget_unpriced`.** The guard charges from `runs.tariff`, which every document must state, so an unpriced call's run completes and its `cost_usd` is still charged. The contract's Goal and AC3 and ruling 1 point 6 read otherwise; this corrects them. The table is needed because the call's own cost record is what a reader prices from: LV-10's spend reading takes that record and holds a job whose completed call is unpriced.
- **Nothing compares `runs.tariff`'s price record with the table's entry.** A document that states two prices is charged at one and recorded at the other.
- **The evidence of GATE-LIVE-0 was already over several builds.** The target digest holds `reference-agent`'s own version and no other package's, so one digest covers the reports of four source commits (LV-01 `df8dd1f3`, LV-02 `07ab9c93`, LV-03 `bf5a265b`, LV-05 `4a121902`) while `sdk`, `effects`, `budget` and `kernel` moved. This move makes that visible: LV-10's runs name a digest that no earlier leg's report names.
- **`sdk`'s comment on the slot is out of date.** `model-route.ts:53-54` says no shipped entry binds it. No `sdk` source changes here, so an OPEN FINDINGS line gives REC.2 the comment.

## Alternatives considered

- **The envelope through `configuredStart` and a new binding:** refused. That path runs only for a document, so an embedder's `runs.envelope` would be checked and then ignored.
- **The coding definition alone:** refused. A conversation run would be held to USD 2.00 where the operator stated less, and priced by a table its plan does not name.
- **A new `src/` module for the wrapper:** refused. `scan.test.ts` pins the package's source files.
- **Lowering only:** refused. A definition written in code may raise a limit, and the header records either.
- **Checking the tariff against the table:** not added. The two are separate inputs of `sdk`'s run, and no ruling asks for it.

## Revisit trigger

- A reasoning continuation is committed (D-T101e-4), so that a mode other than `off` works past the first call.
- `sdk`'s run inputs or a definition gain a reasoning mode or a body bound, which would end the need for the wrapper.
- A second production binding of the wrapper slot is asked for.
- The shipped entry gains a test command, so that a `bin` run can start the coding definition.
