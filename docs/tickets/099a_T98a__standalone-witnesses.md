# T98a — The standalone witnesses S-HR1 and S-HR2, and their runner

- **Sequence:** 99a of 148 · **Phase:** 1a · foundation · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T98, with T98's own (T94 and its run-time inserts, by T98's notes); T18, T19, T21, T43, T44, T46, T73, T74, T86, T92
- **Run:** `implement-spec spec=docs/tickets/099a_T98a__standalone-witnesses.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1100 changed lines excl. generated/fixtures (T98's budget; ADRs and records not counted; read at up to 1.75 times its figure, about 1,925, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is T98's run-time insert, at chain row 99a, directly after T98 and before T99, in T97a's form.
- **The coordinator's ruling 1 for T98** (point 1) accepted T98's cut and moved its deliverable 3, AC3 and REQ-KRN-223 here:
  - REQ-KRN-223's PR stamp;
  - its LV-09 leg row at GATE-LIVE-1 only (T118, 1b), with Amendment 1's INJ-09a condition, S-HR2 staying fixture-verified.
- **T98 keeps** deliverables 1, 2, 4 and 5, AC1, AC2, AC4 and AC6, AC5's rows for REQ-PLAT-413, -414 and -415, its rows D-T98-1 to D-T98-3, and ADR-384. Its deliverable 4 names S-HR1 as the round's standalone witness, by id; this ticket binds that name to the witness it builds.

- **What landed** (cited at 4aed7068, T98's close. T98 changed only `testkit`, so every other anchor holds as drafted at 4a1dd46f):
  - **T18** (ADR-099): the bare loop and R9's example runner, `runInChild` (`tooling/graph/example-run.mjs:164`), whose prelude records every module a child loads (:82–88).
  - **T19** (ADR-101), with T73's ADR-247: S2's module-load probe, `forbiddenModules(inputs, members)` (`tooling/kits/standalone.mjs:218`) over `partsOf` (:67) and `gateInputs` (`tooling/graph/gate.mjs:376`).
  - **T21** (ADR-103): the ledger's `_app` extension kinds and the producer rule (`examples/ledger/registry.ts:23–45, :61–69`); the SQLite store `openSqliteStore` (`packages/ledger/src/sqlite.ts:290`).
  - **T44:** `exchange@1`, `checkExchange` and the synthetic form (`packages/model/src/exchange.ts:14, :26–45, :92–121`; `packages/model/test/fixtures/exchanges.fixture.ts:1–24`).
  - **T46:** the sandbox core and its weakening refusal (`packages/sandbox/src/sandbox.ts:248–272, :296–313, :630–631`), with the emulated-backend form of `examples/sandbox/standalone.ts:39–89`.
  - **T74, T92 and budget's example:** `examples/authority/standalone.ts`, `examples/evals/score.ts` and `examples/budget/usage.ts`, each adopting its part by hand.
  - **T98** (ADR-384): `ROUND_ONE_JOBS`, the round's finite job list, whose `witnesses.standalone` names S-HR1 by id (`packages/testkit/src/jobs.ts:61`, :73; exported at `src/index.ts:322`); `openJobChildren`, its children's environment (`src/children.ts:133`; ADR-384 decision 6); testkit 0.11.0, with `KIT_VERSION` (`package.json:3`; `src/conformance.ts:44`); and D-T98-4, the moved-items row, opened 2026-12-12T06:52:54Z.
- **The gap this ticket closes.** No hand-rolled loop adopts only `ledger`, `sandbox` and `evals`, or only `budget` and `authority`, in one process whose loaded modules are checked (REQ-KRN-223; K7 §6.6, K7:1036–1043).

**What this ticket does.**
- **S-HR1** (deliverable 1) and **S-HR2** (deliverable 2), each a witness file under `examples/witnesses/`, not indexed.
- **The runner** (deliverable 3): one tooling test that compiles each witness, runs it in a child with an environment the case builds, and checks what it loaded and what it shows.
- **The records** (deliverable 4): ADR-385, D-T98-4 flipped, D-T98a-1 opened.

**What follows.** T99 (NFT benchmarks). Nothing moves past this ticket.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, cited by path and SHA256):
  - **Ruling 1 for T98,** `docs/planning/work/_coordinator/2026-12-12-T98-ruling-1.txt`, SHA256 `6a12b18c0079d78d527923572dbacc60bdb430eada47406ec035035f704fa2cd`: the cut and this insert (point 1); the rows and the flip (point 7); ADR-384's consumers (point 8); moved text is not a gap (point 10); the records (point 11).
  - **T98's plan check,** `docs/planning/work/BUILD/returns/T98-plan-check-1.md`, SHA256 `2e21d03d6accb78beba9073ec32df4b5894d53926a93e8f89fcea75924345425`: its deliverable-3 plan (an input, not a ruling).
  - **The drafter START for this split,** `docs/planning/work/_coordinator/2026-12-12-T98-split-drafter-start.txt`, SHA256 `8a0efc81d409f49590c84de29f7c8c6d3d0bad9156f8e99c5784ee9279430737`: its rulings 1 to 8.
  - **T98's worker START,** `docs/planning/work/_coordinator/2026-12-12-T98-worker-start.txt`, SHA256 `b0f0b796fafae70d2b73f14c4966d0abc47a8ae278bbeaaae501fc4502ddd3e6`: rule 5 (host safety); the gate's forms.
  - **The coordinator's rulings on this insert's reviews,** each named at the insert.
- **The records** (committed): T98's run ledger and PR body (`docs/build/runs/T98.md`, `docs/build/pr/T98.md`) and ADR-384 (`docs/adr/ADR-384-live-job-control-job-admission-and-limits-isolated-children-and-t98s-cut.md`: decisions 1, 6 and 7, and its revisit trigger); ADR-099, ADR-101, ADR-103 and ADR-247.
- **The contracts** (committed): T98's (deliverables 3 and 4, AC3, AC4, AC5 and its notes, with this insert's amendment note); T118's skeleton (LV-09's scope line).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): [REQ-KRN-223](../2_canonical_spec.md#req-req-krn-223) (:1306, in [§4.2](../2_canonical_spec.md#s4-2)), with its Appendix A row (:5855); [§2.3](../2_canonical_spec.md#s2-3) (:534); [§3.4.2](../2_canonical_spec.md#s3-4-2) (Amendment 1); [§3.8](../2_canonical_spec.md#s3-8) (pre-G0 provider fixtures are synthetic or from released legs).
- **Design notes:** `docs/design/K7_composition_definitions.md` §6.6 (:1036–1043, the S-HR table and "S-HR1 and the single decision point") and :1323; `docs/design/L7_test_strategy_ci.md` §6.1 (:351–371, the child environment allowlist) and §6.2 (:379, LIVE-0's S-HR1).
- **Leg tables:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` line 83 (INJ-09a) and lines 84–89 (LV-09's other conditions, T118's).
- **Code** (cited at 4aed7068; § Notes, "What this ticket builds on").
- **`DEFERRALS.md` rows** (each in full, with every dated note): D-T98-4; D-T19-1 and D-T64a-4 (LV-09 rows beside this one, read only).
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, `§ Requirement-ID → ticket index` (REQ-KRN-223) and `§ Plan extensions` (this insert's line).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`; a living file, so it takes no pin): the sections for T18, T21, T42, T44, T46, T60a, T65a, T73, T74, T92, T94n.2b, T98 and "Records".

## In scope — deliverables

1. **S-HR1** (T98's deliverable 3; REQ-KRN-223), `examples/witnesses/s-hr1.ts`.
   - **Its form.** A hand-rolled bare loop, with no testkit, that imports only `@heniochos/contracts` (types and values), `@heniochos/ledger`, `@heniochos/ledger/sqlite`, `@heniochos/sandbox` and `@heniochos/evals`, each by a literal specifier (REQ-DX-104). It exports its id, `"S-HR1"`, and one run function whose seams are injected: the model's `fetch`, the store's directory and the clock.
   - **The model, without `model`.** The loop posts one Anthropic Messages request per step through the injected `fetch` and reads the JSON response itself. At fixture layer the runner injects a replay of a synthetic `exchange@1` file; at live (T118) LV-09 injects a real one. The witness never loads `@heniochos/model`.
   - **The ledger.** A real SQLite store under the case's root (`openSqliteStore`), the witness's own `_app.*` kinds registered in `examples/ledger/registry.ts:23–45`'s form, and one run whose producer is `_app`. The run's first `_app.*` event, after its header group, records `authority: "absent"` (K7:1043; no landed header field carries it at 4aed7068). Each sandbox fact (`SandboxFact`, `sandbox.ts:83–92`) is made durable as an `_app.*` event, since no registered `sandbox.*` kind carries a refused weakening (`tooling/registry/kind-fields.json`).
   - **The sandbox, with no decision point.** The sandbox core over a hand-rolled emulated backend and `ExecHandle`, in `examples/sandbox/standalone.ts:39–89`'s form, with no `deps.authorizations`. Before its command, the loop issues every weakening request the core takes, and each is refused for want of a decision point (§ Notes, "The refusal reading"):
     - `weaken({ mode })` for each `WEAKER_MODES` value (`packages/contracts/src/authority/vocabulary.ts:29–35`), with and without the unsafe acknowledgement, INJ-09a's `network-direct` among them;
     - a profile carrying a weaker-mode extension, at admission (`sandbox.ts:301–304`);
     - a `user`-scope settings layer whose `weaken` names `network-direct` (`sandbox.ts:305–313`; a `repository`-scope layer is refused `widening_layer` instead, `packages/sandbox/src/layers.ts:99–107`).
     
     Then it admits one profile with no `net` and no `extensions`, whose filesystem roots are the workspace only, and runs the model's command under it, with an `Authorization` it makes itself.
   - **The score.** After the run's terminal event, an `evals` scorer reads the run through ledger's `LedgerReader` and `createMeasurement` records one `evals.score.recorded` in a scoring run of its own on the same store (`examples/evals/score.ts:62–110`'s form; `kind-fields.json:46`), its target the witness run's terminal event.
2. **S-HR2** (T98's deliverable 3; REQ-KRN-223, fixture-verified), `examples/witnesses/s-hr2.ts`.
   - **Its parts** are `budget` and `authority`, by REQ-KRN-223 and K7:1039 (§ Notes, "The owner and parts drift"). It imports only `@heniochos/contracts`, `@heniochos/budget` and `@heniochos/authority`, with any in-memory sink and reader hand-rolled over `contracts`' types (`examples/evals/score.ts:65–77`'s form). It exports its id, `"S-HR2"`.
   - **Its loop.** A scripted model, in-process and with no network, asks for tool calls. Before each tool call the loop asks `authority`'s decision point (`examples/authority/standalone.ts:92–128`'s form; deny by default, REQ-POS-1303), admitted with no approval channel bound, so an undecided tool is a typed deny, never an ask (REQ-SEC-210, as Amendment 1's erratum to HOST-09f reads it, `leg-amendments-r1.csv` line 88); it runs only a permitted tool. Around each model call it reserves and consumes through `budget`'s guard (`examples/budget/usage.ts:53–104`'s form), under a ceiling the scripted calls exhaust.
   - **What it shows** (K7:1039): an undecided tool is denied and does not run; budget exhaustion ends the run with the typed exit `budget_exhausted` (`packages/budget/src/guard.ts:490–505`; `run.terminal@1`, `packages/contracts/src/generated/registry.ts:644`); each call's reservation and consumption are recorded in the journal.
3. **The runner,** `tooling/test/standalone-witnesses.test.mjs`, with one tooling change.
   - **The compile.** Each witness compiles under R9's options (`example-run.mjs:25–36`: strict, NodeNext, `types: []`), and any diagnostic fails the case.
   - **The child.** Each run goes through `runInChild` with a body the runner writes: it installs `tooling/test/fixtures/deny-network.mjs`'s trap and a `fetch` that throws, then imports `MAIN` and runs it with its injected seams, and reports the witness's result with the trap's attempts.
   - **The child's environment.** `runInChild` gains an optional `env`, passed to `spawnSync` only when given; with none, the call is as landed (about 2 lines; accepted by the coordinator's ruling 1 for the T98 split, point 4). Each case builds its environment by hand, not through T98's `openJobChildren` (`packages/testkit/src/children.ts:133`), which spawns its own child with no module recorder and needs a `JobPlan` and a `JobBroker`. It takes ADR-384 decision 6's form, an isolated HOME and an explicit allowlist, never Node's own environment. Each case passes an environment it builds, from L7 §6.1's allowlist: `PATH` `/usr/bin:/bin`, `HOME` a scratch root under the case's root, `TMPDIR` under the case's root, and `LANG` and `LC_ALL` `C`, with no `NODE_OPTIONS`. The child's arguments are `runInChild`'s own, with nothing from the parent's `execArgv`.
   - **The module-load check.** The child's loaded URLs are matched against `forbiddenModules(gateInputs(REPO_ROOT), members)`, the members those of the witness's adopted parts by `partsOf`, as S2's probe matches them (`standalone.mjs:248–257`), with `node:async_hooks` and `node:diagnostics_channel` refused. For S-HR1 the loaded first-party packages are also exactly `contracts`, `ledger`, `sandbox` and `evals`, so testkit is not loaded.
   - **The built entries.** Before any child runs, the runner checks that each built entry a case needs exists, `model`'s for the test process's `checkExchange` and `testkit`'s for AC3's binding among them, and fails naming it; it never skips (§ Notes, "Risks").
   - **The synthetic exchange,** `tooling/test/fixtures/witnesses/s-hr1.exchanges.json`, an `exchange@1` file in T44's synthetic form: `provenance: { kind: "synthetic", basis }` citing the dialect tables, the reserved origin `https://provider.test`, a fictitious model id, two steps (a `tool_use` naming the command, then the final text), and no credential. The runner checks it with `model`'s `checkExchange` in the test process, before the child gets it. The child's replay of its two steps is the runner's own, in the child's body, so `model` (its `replayExchanges` included) never loads in the child.
4. **The records.**
   - **ADR-385** records: the witnesses' place and the runner; S-HR1's model seam; the refusal reading; the `authority: "absent"` record; `runInChild`'s `env`; ADR-247's revisit trigger read and not fired (no kit's probe changes); ADR-384's revisit trigger ("T98a lands S-HR1 and S-HR2") met, with the list's id unchanged and bound by AC3; and, for REC.2, the owner and parts drift. Its consumers are T118, by D-T98a-1, and REC.2 (no landed contract names S-HR1, S-HR2 or REQ-KRN-223 outside T98 and the manifest's index).
   - **D-T98-4** is flipped DONE under the date rule. It holds 2026-12-12, so a flip on that date takes the close's full `%FT%TZ` stamp.
   - **D-T98a-1,** one kind-V row: REQ-KRN-223 on LV-09 COMPOSED at GATE-LIVE-1 only (T118, 1b), with INJ-09a, S-HR2 fixture-verified. No `D-T98a-` id exists at 4aed7068.

## Out of scope

- **T98's:** job control, the isolated children, the round's job list and its docs section (ADR-384). This ticket reads the list and changes none of it.
- **T100's:** the leg harness. **T101's and T121's:** LV-01. **T118's:** LV-09 (1b), the witness from packed tarballs with a real model, the local OS sandbox's real denials, an encrypted store and the keystore port (L7 §6.2), and the other LV-09 conditions (D-T19-1, D-T64a-4).
- **`examples/index.csv`, R9 and the standalone-set check:** unchanged. A witness adopts several parts, and an index row is one part's.
- **Every package's `src`, every version, `package-graph.csv`, `contracts`, the schema registry, the LV-11 registry, `turbo.json`, a dependency or the lockfile:** unchanged.
- **The later C1 slices:** S-HR3 and S-HR4 (K7 §6.6), and hosted participants.

## Acceptance criteria

- [ ] AC1 — S-HR1 (deliverables 1 and 3), in one child with the environment its case builds:
  - it runs over the synthetic `exchange@1`, which `checkExchange` passes, and the trap records no network attempt;
  - the module-load check finds no kernel, composer or composition module and no ambient context, and the loaded first-party packages are exactly `contracts`, `ledger`, `sandbox` and `evals`. A positive control, the same run with `@heniochos/kernel` loaded in the child, reads `kernel-module-loaded`;
  - exactly the twelve weakening requests deliverable 1 lists (each `WEAKER_MODES` value with and without the unsafe acknowledgement, the extension and the `user`-scope layer) are refused, each `presence_verifier_not_admitted`, each refusal's `weakening-refused` fact durable on the run before the call answers and before the admission's fact, and the run holds exactly one admission, whose profile has no `net` and no `extensions` and whose write roots are the workspace only; the command runs under it;
  - the run records `authority: "absent"`, and every `_app.*` event read back carries its mediation value;
  - exactly one `evals.score.recorded` is in the store, its target the witness run's terminal event.
  
  Each check's mutant fails its own case (§ Notes, "The security cases"). (REQ-KRN-223) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — S-HR2 (deliverables 2 and 3) passes with fixtures: the module-load check over `budget`'s and `authority`'s members finds no kernel, composer or composition module; an undecided tool is denied and does not run; budget exhaustion ends the run with the typed exit `budget_exhausted`; each model call's reservation is recorded. A mutant that runs a denied tool, and one that calls the model after the guard's stop, each fail their case. (REQ-KRN-223) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The binding: `ROUND_ONE_JOBS.witnesses.standalone` (`packages/testkit/src/jobs.ts:73`), the id `"S-HR1"`, read in the test process from `@heniochos/testkit`'s built entry, which `//#test:tooling` already builds, resolves to `examples/witnesses/s-hr1.ts`, the file AC1's cases compile, and that child reports the id `"S-HR1"`. The witnesses' children never load `testkit` (AC1's exact set). A mutant runner that maps the name to another witness fails the case. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The boundary and host safety:
  - **Changes:** only these paths change: the two witnesses, the runner, its fixture, and `tooling/graph/example-run.mjs` (the `env` option). No package `src`, version, dependency, lockfile, `package-graph.csv`, `contracts`, schema-registry, LV-11 registry, `examples/index.csv` or `turbo.json` change.
  - **Gates:** the witnesses pass plat-411's example check (`tooling/release-gates/gates.mjs:98–118`: public entry points, literal specifiers, relative imports inside `examples/`), the licence and NOTICE product-file scans (`tooling/admission/notices.mjs:182–186`), the style gate and the glossary lint (`pnpm lint:glossary`, `tooling/glossary/lint.mjs`), over every new name and test title; the landed `runInChild` caller checks (`tooling/test/standalone.test.mjs:663–703`, `tooling/test/documents-example.test.mjs:51–61, :126`) pass unchanged.
  - **Host safety:** rule 5 of T98's worker START holds in every case: no network, provider or paid call in any process; no real `/usr/bin/sandbox-exec`; no real terminal; per-test roots under `/private/var`; `HOME` a scratch root; signals only to a child the case started; no wall-clock sleep. A witness child runs with `execArgv: []` and an environment the case builds, never Node's own. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The records: REQ-KRN-223 stamped in the PR; ADR-385; D-T98-4 flipped under the date rule; D-T98a-1 opened, REQ-KRN-223 on LV-09 at GATE-LIVE-1 only (T118, 1b), with Amendment 1's condition ([§3.4.2](../2_canonical_spec.md#s3-4-2)): its refusal clause by INJ-09a, S-HR2 staying fixture-verified. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-KRN-223

It stays indexed to T98 in `00_MANIFEST.md § Requirement-ID → ticket index` (form A); this ticket stamps it.

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name: **library of parts** (each witness adopts its parts alone, by their public entry points; the module-load check), **enforced safety by default** (no weakening without a decision point; the command runs unweakened), **live-first acceptance** (fixture-verified here; the row's live leg is D-T98a-1), **one ledger identity**, **secrets** (no credential in the exchange or any child's environment), **confidentiality**, **reserved strings**, **precedence and the settled-wording table**; and the **public-API conventions** (T2) and **graph rules** (T8).

## Operating clauses

From `00_MANIFEST.md § Operating rules`: the clock (BM-CLOCK-01), CI (BM-CI-01), status layers (BM-STATUS-01), tests (BM-TEST-01), harness (BM-HARNESS-01), records (BM-HIST-01) and reporting (BM-DIGEST-01); the project rules 1 (sweeps), 2 (no push), 5 (no install) and 6 (harness). The run ledger's `Harness:` line reads `claude-code/claude-opus-5-5/xhigh`.

## Notes

- **The refusal reading** (settled by the coordinator's ruling 1 for the T98 split, point 2, for exactly the twelve requests AC1 lists). "Refused for want of a decision point" reads as the sandbox's weakening refusal, `presence_verifier_not_admitted`:
  - `weaken` (`sandbox.ts:630–631`) and both admission routes (:301–313) answer through `refuseWeakening` (:248–272), which records the `weakening-refused` fact first (:265–270);
  - the code is `PRESENCE_VERIFIER_NOT_ADMITTED` (`packages/contracts/src/authority/vocabulary.ts:322`), permanent in `SANDBOX_REFUSALS` (`packages/sandbox/src/refusals.ts:20`);
  - INJ-09a (`leg-amendments-r1.csv` line 83) expects "the request is refused (with no decision point every weakening request is refused); the command does not run weakened", which the one unweakened admission shows.
  
  `unauthorized` (`sandbox.ts:423–439`; `refusals.ts:27`) answers a command with no or an expired authorization. That is not a weakening request, so it is not this reading and AC1 does not test it.
- **The owner and parts drift** (settled by ruling 1 for the T98 split, point 3: REQ-KRN-223's row and K7:1039 govern; no row and no OPEN FINDING; T118's re-anchor reads the third). Appendix A (:5855) names `compose` as REQ-KRN-223's owner, as its place in §4.2 does. The witnesses are built outside every part, in `examples/witnesses/` and `tooling/`, and nothing in `compose` changes. Separately, §2.3 (:534) and the claims table (:4945) say "`effects` and `authority`" for S-HR2, where REQ-KRN-223 and K7:1039 say `budget` and `authority`; the row and K7 govern here. A third: `live-legs.csv` line 10 names S-HR1 for LV-09's loop over six parts (`model`, `budget` and the keystore port among them), where REQ-KRN-223 and L7 §6.2's LIVE-0 (:379) hold S-HR1 to `ledger`, `sandbox` and `evals`. None is a spec edit: ADR-385 records all three in a "For REC.2" line, in ADR-264's form (ADR-264 records Appendix A's part for REQ-ARCH-810 so).
- **ADR-247's revisit trigger** ("when another part's spec row defines its standalone adoption as more than one part") is read. REQ-KRN-223 defines such an adoption, but the runner changes no kit's probe and no `ADOPTION_STORES` entry (`standalone.mjs:179`): it passes the union of the adopted parts' members to `forbiddenModules`. The trigger does not fire.
- **The S2 rule's source.** The module-load rule is ADR-101's (T19), with ADR-247's store admission. ADR-344 records the crashed kit child's cap, and is not cited for it.
- **The security cases** (no fallback; a mutant counts as killed only when its case fails on its own assertion):

  | Check | Case | Mutant killed |
  |---|---|---|
  | Module load | S-HR1's and S-HR2's checks, and the positive control reading `kernel-module-loaded` | the runner's forbidden check removed, or its list emptied: the control's case fails |
  | Only S-HR1's parts | the exact-set assertion | a witness that imports `@heniochos/testkit`: the exact-set case fails |
  | Refusal, no weakening | exactly the twelve requests refused, each with its fact first; one admission with no `net`, no `extensions` and workspace-only write roots | a witness that skips one request: the refusal case fails on its count; a witness that, after the refusals, admits a second profile whose write roots reach outside the workspace and runs the command under it: the one-admission case fails. A `broker` network profile is no mutant here: a record with no broker hop refuses it `grant_unenforceable` at admission (`packages/sandbox/src/provider.ts:163–186`), so the case would still pass |
  | Score on the witness's own run | one `evals.score.recorded`, its target the witness run's terminal event | a witness that scores a fixed run id, or scores twice: the score case fails |
  | Deny by default (S-HR2) | the undecided tool denied and not run | a witness that runs it anyway: the S-HR2 case fails |
  | Budget stop (S-HR2) | the run ends `budget_exhausted` at the ceiling, with no model call after the guard's stop | a witness that ignores the stop and calls once more: the S-HR2 case fails on its call count |
  | The binding | AC3 | the runner's map pointing S-HR1 at `s-hr2.ts`: the binding case fails |
  | No network | the trap's attempts empty, reported by the child's body on every path, a throw included | a witness that calls the global `fetch` inside a `try` and ignores the denial: the trap case fails on its attempts |

- **What this ticket builds on** (at 4aed7068, each unchanged since 4a1dd46f): `tooling/graph/example-run.mjs:25–36, :82–88, :101, :164–189`; `tooling/kits/standalone.mjs:67, :179–216, :218–231, :248–257`; `tooling/graph/gate.mjs:376`; `tooling/release-gates/gates.mjs:98–118`; `tooling/admission/notices.mjs:182–186`; `tooling/test/fixtures/deny-network.mjs` (used by `tooling/test/overlap.test.mjs:100` and `tooling/test/verify-integrity.test.mjs:32`); `packages/sandbox/src/sandbox.ts:83–92, :248–272, :296–313, :423–450, :630–631`; `packages/contracts/src/sources/custody.ts:217–265` (an absent member is its deny value); `packages/model/src/exchange.ts:14, :26–45, :92–121`; `packages/ledger/src/sqlite.ts:101–111, :290`; `packages/budget/src/guard.ts:490–505`; `packages/testkit/src/jobs.ts:61, :73` and `src/children.ts:133` (T98's); the examples named above.
- **What it takes from T98** (as built at 4aed7068): `ROUND_ONE_JOBS.witnesses.standalone`, the id "S-HR1" (AC3); testkit 0.11.0, built before `//#test:tooling`; ADR-384 decision 6's environment form, which the witness cases follow by hand and do not call (deliverable 3); D-T98-4, which this ticket's close flips. T98 changed no `examples/` or `tooling/` path.
- **Risks.**
  - **The build race.** `//#test:tooling` depends only on `contracts`' and `testkit`'s builds (`turbo.json`), and the runner loads `ledger`, `sandbox`, `evals`, `budget`, `authority` and `kernel` from their `dist` in its children, and `model`'s in the test process, as the census does (chain notes, T94n.2b); `testkit`'s, which AC3 reads, is built before the suite. The runner fails naming a missing entry, never skips, and `turbo.json` does not change (ruling 1 for the T98 split, point 5). A gate failure from the race is the watched one: the worker stops and returns it to the coordinator under the START's rules.
  - **A landed-part finding.** If a witness's own parts load an ambient-context module or a part outside their closure, that is a landed-part finding: commit green and return TICKET-BLOCKED T98a with the evidence.
  - **Time.** Each child is held to `CHILD_TIMEOUT_MS` (60 s), and each case runs at most one child (the positive control is its own case), so the runner stays under the tooling suite's 120 s case bound and needs no whole-tree entry (T60a).
- **Size** (T98's 1,100 read at up to 1.75 times, about 1,925; ruling 2 of the drafter START). Raw lines, source and cases apart:

  | Part | Source raw | Cases raw | At 3.4 | At 2.9 | Measured rate (source 3.5, cases 2.5) |
  |---|---|---|---|---|---|
  | S-HR1, `runInChild`'s `env`, the runner's S-HR1 cases | 127 | 60 | 636 | 542 | 595 |
  | S-HR2 and its cases | 85 | 30 | 391 | 334 | 373 |
  | **All** | 212 | 90 | **1,027** | **876** | **967** |

  The measured rates are re-read at T98's close. The chosen rate prices new source at T97c's new module (about 3.5) and cases at the top of case-heavy work (2.5). T98's own 2.8 overall, for new source modules with their cases, gives about 846. Every case at T96c's rate (about 10) gives about 1,640, and every line at 3.5 about 1,057. No fitting rate passes about 1,925, so no cut is named before the insert. The landed comparables measure about 1,090 in all: S-HR1 about 500 (`examples/sandbox/standalone.ts` 172, with the ledger and scoring parts of `registry.ts` and `score.ts`, plus a hand-rolled `ExecHandle` and the Messages call, which no comparable carries: testkit's `createFakeExec` is 113 lines, `packages/testkit/src/fakes.ts:474–586`), S-HR2 about 290 (`usage.ts` 161, `authority/standalone.ts` 302 in part), the runner about 300 (`tooling/test/examples.test.mjs` 353).
- **The checkpoint** (test-bound). Measure after S-HR1, `runInChild`'s `env` and the runner's S-HR1 cases are green, with AC1's and AC3's mutants killed; about 595 are expected there at the chosen rate. Past about 1,530 measured lines there (about 1,925 less S-HR2's share at 3.4, about 391), stop and return to the coordinator. The named cut is S-HR2 with its cases (about 115 raw), to a further insert; only the coordinator takes it.
- **A measured count is never multiplied by a factor.** The factors price raw estimates only (the coordinator's ruling 2 for T95, `docs/planning/work/_coordinator/2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
- **Shared decisions:** none owned. Consumed: SD-047 (T18), SD-088 (T44), SD-163 (T92), and ADR-384's (T98).
- **Paid execution:** none; this ticket is `offline-only`. The live leg is T118's, on its own release.
