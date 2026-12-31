# FIX.24 — The production run's reasoning control, request-body bound, price table and envelope

- **Sequence:** 109e (a contingent fix, confirmed by T105's P2) · **Phase:** 1a · legs · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T105d, with the tickets that landed what it changes: FIX.11a (the production configuration, `productionRun` and the `bin`'s start, ADR-404), FIX.11 (the installation record and production identity, ADR-403), T100e (the shipped headless entry and the `bin`'s static check, ADR-399), FIX.7 (the model route's wrapper slot, ADR-392), T101e (reasoning `off` and the body bound on the leg's slot, ADR-419, ADR-420), T101c (the Haiku 5.5 table, ADR-412) and T105 (P2's reading, ADR-453)
- **Run:** `implement-spec spec=docs/tickets/109e_FIX.24__production-run-controls.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (T105's budget, by ruling 1 for T105, point 1; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.24 is a contingent fix at chain row 109e, directly after T105d and before T105e, so before the packed `bin`'s first runs over the production composition (T105e at fixture, T105i paid). **T105's P2 confirmed all four gaps** (ADR-453): the `bin`'s production run binds no reasoning control, no request-body bound and no price table, and runs under `default@1`'s envelope. The four members are ruled in (ruling 1 for T105, Q2; ruling 2 for T105, `docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`, point 4). **Ruling 1 for FIX.24 binds beside this contract** and governs where the two differ.

**What it fixes.** FIX.11a's `productionRun` builds each launch's inputs from `ReferenceConfig.runs` alone, "with no wrapper and no sandbox" (`src/production.ts:35–68`; ADR-404 decision 4), and `CONFIG_SCHEMA` closes `runs` (`src/engine.ts:84–90`, :138; ADR-404 decision 2). So a packed `bin` run:
- asks the provider's default reasoning: Haiku 5.5 thinks by default, `model`'s client never commits a reasoning continuation, so the run's second call replays a reasoning block and is refused `continuation_unavailable` (D-T101e-4; ADR-419's `off` is the leg slot's only);
- has no request-body bound: ADR-420's 90,000-byte bound is the leg slot's `bodyBound` (`legs/lv01.ts:304`), so the guard's ≤100K tariff is not a proven bound on a `bin` run;
- has no price table (`seams.model` is `{ endpoint, capabilities }`, `production.ts:64`; with none, `model`'s client prices every call `unpriced`, `model/src/client.ts:75`, :353–354, and under the shipped coding definition's enforced `cost_usd` the guard ends the run `failed/budget_unpriced` at its first completed call, `budget/src/guard.ts:808–809`, :1140–1141; REQ-KRN-114);
- runs under the shipped coding definition's `default@1` envelope (USD 2.00: `usd("200", 2)`, coefficient 200 at scale 2; `budget/src/profiles.ts:18`, :32), not the USD 0.30 envelope REQ-ARCH-1208 and T105's AC1 require before each call.

ADR-404's revisit trigger names this case: "T105 finds that the packed `bin` needs a member the document does not carry".

**The fix:** `ReferenceConfig.runs` gains four optional members, each validated by `CONFIG_SCHEMA` and `checkedConfig`. A document without them reads and runs exactly as today.
- **On every launch, through `productionRun`:** the reasoning each request asks (`off` at GATE-LIVE-0), a request-body bound refused `bounds_exceeded` before dispatch, and the price table (`ModelRouteRequest.prices`, `sdk/src/defaults/model-route.ts:46`, as `lv01Run` binds it, `legs/lv01.ts:397–402`).
- **On both shipped definitions, where `createReferenceEngine` builds them** (`src/engine.ts:399–402`): the envelope, a `set` over `default@1`, in the settings and the plan bindings, and the bound table's digest recorded beside the plan (D-T35-3), as `lv01Engine` binds the leg's (`legs/lv01.ts:452–470`). The configuration reaches the engine by every route, the document's and an embedder's, so no route drops a configured limit.
- The `bin`'s header comment is corrected to state the start as it now stands.

- **Before this ticket in the chain:** T105d (109d), CELL-10b (confirmed at its close).
- **Its insert:** at T105d's close, directly after row `109d` and before T106's row; T105e's row then follows it. Its insert sets `nextTicket` to it. T105e is inserted at this fix's close.
- **Re-anchored at 00e6d9d6** (T105d's close; ruling 1 for FIX.24, `docs/planning/work/_coordinator/2026-12-31-FIX.24-ruling-1.txt`, SHA256 `f4b432357186999a9032a5530474c6f80057c137af4d0844c9d4ca304ef257dc`; a gitignored work file). It binds beside this contract, and where the two differ, it governs. Its points 3 to 5 change the reviewed draft's route for the envelope and the table's digest.
  - **The lines § Load names** were read at 742923e0, and T105d's close changes no `src/` file they name.
  - **Landed since the draft:** T105c's cost and token riders (ADR-459) and FIX.21's typed exit at a lease no ceiling covers (ADR-457), which a `bin` run under a USD 0.30 envelope can now end by; FIX.22's closing group (ADR-458).
  - **The versions:** `reference-agent` 0.12.0, its `@heniochos/sdk` peer `^0.21.0` and its `@heniochos/contracts` peer `^0.36.0`.
- **This contract's base:** ruling 1 for FIX.24; rulings 1 (Q2) and 2 (point 4) for T105; ADR-453's P2 reading.

## Load (read these — do not re-read others)

- **Rulings and readings:** ruling 1 for FIX.24 (the re-anchor block names it); ruling 1 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-1.txt`, SHA256 `10d3e7181b88ff15fdb59e026429b53e97cd6582b68ebf47a4609c731483f0a6`), Q2; ruling 2 for T105 (`docs/planning/work/_coordinator/2026-12-23-T105-ruling-2.txt`, SHA256 `b15aad7f61a16f411d202dfae50f434f0ab83739ae1cb671cae41a0fe00a204c`), point 4; ADR-453's P2 reading; the drafter's notes as committed at `docs/planning/reviews/2026-12-29_insert-T105-split/notes.md` (§ 7 C3), whose ADR numbers are lower than landed.
- **Spec** (Identity pin `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`): §3.8 (the envelope of USD 0.30 enforced before each model call; the tariff tiers); the rows REQ-DX-317, REQ-DX-320, REQ-KRN-114 and REQ-ARCH-1208 with their Appendix A hooks (by script).
- **Contracts:** FIX.11a's (`101j_FIX.11a__production-configuration-and-bin-start.md`), and T105's.
- **ADRs:** ADR-392, ADR-399, ADR-403, ADR-404, ADR-412, ADR-419, ADR-420, ADR-453, ADR-457.
- **Code** (`reference-agent` unless named): `src/engine.ts` (`ReferenceConfig.runs` :84–90, `ReferenceBindings.definitions` :105, `CONFIG_SCHEMA` :138–192, `checkedConfig` :237–260, the default definitions :399–402), `src/production.ts` (:35–102), `src/headless-entry.ts` (:114–139), `bin/heniochos-cli.mjs` (:1–16), `src/target-manifest.ts`, `test/production.test.ts`, `test/headless-bin.test.ts`, `test/composed-world.ts`, `test/lv10-prechecks.test.ts` (P2, :165–262), `test/legs/lv01.ts` (`asking` :292, `MAX_BODY_BYTES` and `bodyBound` :302–348, `lv01Run` :351–407, `lv01Engine` :445–480) and `test/legs/haiku.ts`; `sdk`'s `src/defaults/model-route.ts` (:36–56, :96–132), `coding.ts` (:184) and `conversation.ts` (:35); `budget`'s `src/profiles.ts` (`resolveExecutionEnvelope` :101); `model`'s `src/capabilities.ts` (`bindSnapshots` :216).
- **Chain notes** (living, no pin): T100e, FIX.11a, T101c, T101e, T105.

## In scope — deliverables

1. **Pf1, read first** (recorded in the ADR; ruling 1 for FIX.24, point 2): one non-scripting wrapper on the route's slot, `seams.model.wrapper`, bound by `productionRun` only when `runs.reasoning` or the body bound is given. It builds the default client, `model`'s `createModelClient`, over the same config and deps, its backend bounded and its requests asking the configured reasoning, on `estimate` and `stream` alike. The kernel's `prepareRequest` slot takes a plan component whose filler `sdk` would have to ship, and it reaches no request body, so it is not the smaller form. The wrapper departs from `ModelRouteRequest.wrapper`'s "no document or shipped entry does" (`model-route.ts:53–54`) and meets ADR-392's revisit trigger; it binds no scripted client. A form that needs a `contracts` change or a new package is a stop.
2. **`runs.reasoning`** (optional): the request's own member, `ModelRequest["reasoning"]` (`{ "mode": "off" }` in GATE-LIVE-0's documents; ADR-419's binding, now on the production path), checked closed: `mode` one of the contract's modes, and no unknown field.
3. **`runs.maxRequestBytes`** (optional; the worker may rename it): a positive safe integer; a rendered request body past it, or of a form whose size cannot be read, is refused `bounds_exceeded` before dispatch, as `bodyBound` refuses on the leg's slot (ADR-420). The production form lives in `src/`; the leg's copy stays as the paid evidence ran it, and one case holds the two to the same answers at, under and over one bound.
4. **`runs.prices`** (optional): the run's price table, bound with `runs.capabilities` by `model`'s `bindSnapshots` and handed to each launch as `seams.model.prices`, so a `bin` run's calls are priced. Its digests are recorded beside each shipped definition's plan (deliverable 6; D-T35-3). No real price is written into any new committed file: a case uses a fixture table, and a real document is written at run time under a scratch home from T101c's.
5. **`runs.envelope`** (optional): a `set` over `default@1`, resolved by `budget`'s `resolveExecutionEnvelope` at configuration, and bound into each shipped definition's settings and plan bindings (deliverable 6), so each run's header records it and the guard enforces it before each call. The whole override vocabulary stands: the document is the operator's own, owner-only, and what it states is on every run's header (ruling 1 for FIX.24, point 6).
6. **The definitions route** (ruling 1 for FIX.24, points 3 to 5). `createReferenceEngine`'s default definitions (`src/engine.ts:399–402`) take `config.runs`' envelope and table digests:
   - **both shipped definitions,** the coding and the conversation definition, since `runs`' other members reach every launch and a conversation run under USD 2.00 would drop the operator's limit unsaid;
   - **no change to `HeadlessBindings` or to what `configuredStart` binds,** since the start already hands the configuration on (`src/headless-entry.ts:138`);
   - **a host's own `bindings.definitions` with `runs.envelope` or `runs.prices` is refused** `config_invalid` at the member's path before any binding is called: the host's definitions carry their own envelope and bindings, and a configured limit is never ignored;
   - without the two members, the definitions are the shipped ones unchanged.
7. **The `bin`'s header comment** (`bin/heniochos-cli.mjs:2–7`): rewritten to state the start as it stands (FIX.11a's configured start, and the members this fix adds); the `bin`'s calls are unchanged, so T100e's static check holds. The comment keeps its six lines, 2 to 7, since T105's P7 case pins line 11 of the file (`test/lv10-prechecks.test.ts:317`).
8. **The checks at configuration:** `CONFIG_SCHEMA` gains the members, each typed; `checkedConfig` refuses an invalid member `config_invalid` at `["config", "runs", <member>]`; an unknown member is still refused; `resolveExecutionEnvelope`'s and `bindSnapshots`' own refusals are answered as `config_invalid` at the member's path, their code named in the reason; a document without the new members reads as today, so T100e's start refusal and FIX.11a's cases are unchanged.
9. **The cases** (`test/production.test.ts`, `test/headless-bin.test.ts`, and a composed case file the worker names; each with its mutant, § Notes): each member's effect on the launch inputs `productionRun` answers or on the definitions the engine compiles, and on a recorded request, header and plan of a run built over them with the fixture backend added by the case (a placed production run would take the composition's own sandbox, real `sandbox-exec`); each refusal; the unconfigured and the old-document cases unchanged; no network, a scratch `HOME`.
10. **The ADR** (ADR-461): the members, Pf1's form and the wrapper reading, the definitions route over both definitions, the refused conflict, the envelope's vocabulary, the header comment. It amends ADR-404 decisions 2 and 4 by the members and the wrapper, and builds on ADR-392, ADR-399, ADR-403, ADR-412, ADR-419, ADR-420 and ADR-453. It records that `model-route.ts:53–54`'s comment no longer holds; the comment's own correction is REC.2's, by an OPEN FINDINGS line, since no `sdk` source changes here.
11. **The version:** `reference-agent` 0.12.0 → 0.13.0 as `pnpm api` and `pnpm semver` size it; the target manifest's version and digest recomputed after the method reproduces the landed digest (FIX.11a's form). No other package moves unless its own report drifts; the worker names each move.

## Refusal codes (no new code)

`config_invalid` and `bounds_exceeded` are registered. If a member needs a code no part registers, stop: the coordinator writes the operator point.

## Out of scope

- The `bin`'s own calls and its static check: unchanged. A sandbox or a scripted client on the production path: never.
- The packed `bin`'s LV-10 runs and INJ-10i: T105e (fixture) and T105i (paid).
- D-T101e-4's fix (committing a reasoning continuation): REC.2's.

## Acceptance criteria

- [ ] AC1 — `runs.reasoning`: every request of a run built over a configured production run's launch inputs asks the configured mode, read from its recorded request; without the member, the request is as today. Mutants: the member ignored (the request carries no mode); the wrapper asking on `stream` alone (the estimate differs). *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The body bound: a request past it is refused `bounds_exceeded` before dispatch, nothing sent; the leg's bound and the production one answer alike at one bound. Mutants: the bound dropped; the comparison off by one. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `runs.prices`: a configured run's completed call records its priced cost, and the run does not end `budget_unpriced` there; each shipped definition's plan names the table's digest beside it. Mutants: the table dropped (the run ends `failed/budget_unpriced` at its first completed call); the digest dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — `runs.envelope`: a coding run's and a conversation run's header each record the configured envelope (its `cost_usd` among it), enforced before each call, for a document's configuration and for an embedder's own; a host's own definitions with either member are refused at its path. Mutants: the member ignored (the header records `default@1`'s USD 2.00); the conversation definition left out; the conflict's refusal dropped. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The configuration's checks: each invalid member refused at its path; an unknown member refused; an unconfigured installation and an old document unchanged (T100e's and FIX.11a's cases pass unchanged). Mutant: the schema left open (an unknown member admitted). *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The `bin`'s header comment states the start as it stands; its calls and T100e's static check unchanged. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The ADR written; the version move and the target digest named; D-T96b-3 and D-T101e-4 noted. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR (none); anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

None. The rows it cites are stamped at their own tickets; § Goal names them.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **enforced safety by default** (default-on; every member validated, an unknown one refused; nothing widens), **one ledger identity** (a priced call recorded; an unknown cost typed), **library of parts** (public imports only), **secrets** (no key or real price in a committed file), **live-first acceptance**.

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The checks** (no fallback; each held by its case and mutant):

  | Check | Case | Mutant killed |
  |---|---|---|
  | the configured reasoning reaches every request | AC1 | the member ignored |
  | the body bound refuses before dispatch | AC2 | the bound dropped |
  | a production call priced, its digest beside the plan | AC3 | the table dropped |
  | the configured envelope enforced | AC4 | the member ignored |
  | the envelope reaches both shipped definitions, by either route | AC4 | the conversation definition left out |
  | a host's definitions with a configured limit refused | AC4 | the refusal dropped |
  | the two body bounds answer alike | AC2 | the comparison off by one |
  | the schema stays closed | AC5 | the schema left open |

- **Host safety:** FIX.15's worker START, rule 5: per-test roots, no real home (a scratch `HOME`), no wall-clock sleep, fake credentials only, no network beyond loopback. The packed `bin` runs only as FIX.11a's offline case runs it, as a child by its own handle. No real-backend case is planned.
- **Points left to the worker:** the members' names; Pf1's form; the cases' files.
- **Stop clauses:**
  - a member needs a `contracts` change, a new package or a new code;
  - the `bin` file's calls must change (T100e's static check);
  - a landed case changes its result other than a pin on the header comment's text;
  - Pf1's only form would bind a scripted client on the production path;
  - the envelope or the table's digest cannot reach the definitions `createReferenceEngine` compiles, or the table each launch's `seams.model.prices`, without a change outside `reference-agent`.
- **Size** (raw lines at 3.4 with T105d's measured 2.42 beside it):

  | Part | Source raw | Cases raw | At 3.4 | At 2.42 |
  |---|---:|---:|---:|---:|
  | `runs.reasoning` and the body bound (Pf1's form) | 30 | 50 | 272 | 194 |
  | `runs.prices` | 10 | 15 | 85 | 60 |
  | `runs.envelope` | 15 | 20 | 119 | 85 |
  | the definitions route, both definitions and the refused conflict | 15 | 25 | 136 | 97 |
  | the schema and checks | 10 | 25 | 119 | 85 |
  | the header comment and the version | 5 | 10 | 51 | 36 |
  | **Total** | 85 | 145 | 782 | 557 |

  - **Checkpoint:** after `runs.reasoning` and the body bound with AC1's and AC2's cases green, measured; stop past 350 (priced about 272 at 3.4 to that point). No cut: the fix is whole or not inserted, its four members ruled in (ruling 2 for T105, point 4).
  - **A measured count is never multiplied by a factor** (ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Its gate form** (the operator's cached-gate rule, `docs/planning/work/_coordinator/2026-12-23-operator-answer-cached-gate.txt`, SHA256 `8454cb1bf2e81f2fe87b5ce5747dfce9554bda1cf18bd6f949332c5daab34906`): **`TURBO_FORCE=true pnpm test:matrix`** (a FIX ticket), with typecheck and lint forced.
- **For T105e and T105i:** the configured document under the scratch home sets `runs.reasoning` to `{ "mode": "off" }`, the body bound at 90,000 bytes, T101c's table and the `cancel` job's envelope (USD 0.30 and `maxIdenticalToolErrors` 5); a `bin` run then meets neither D-T101e-4 nor an unpriced first call, and its header records the USD 0.30 envelope, which T105i's stop on a `bin` run's envelope reads.
- **Shared decisions consumed:** SD-167 (T96), SD-169 to SD-171 (T100), SD-188 (T44, through FIX.7). **Owned:** none; the ADR records this fix's decisions.
- **Paid execution:** none.
