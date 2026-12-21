# T101 — the reduced scope (draft 1)

T101 (chain row 105) is the first of six rows that ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6) cuts its contract into. Its contract stays frozen and takes one amendment note at the first insert (§ 3). Its worker START carries the scope below (§ 1). It opens the moved-items row at its close (§ 2).

Ruling 2 for T101, point 3, accepts proposal P1: the job's process (the gated job file, the loopback-only guard and its launcher, STOP-PAID's lift and restore, the real `fetch`, the process environment and the paths) is T101e's. Ruling 2's point 6 moves `haiku.ts` with its AC to T101c and takes T101's named cut (the real case to T101e's pre-flight). `notes.md` § 11 lists every change from rev-2.

## 1. The reduced scope, as T101's worker START carries it

**Live stage: none in this run.** T101 makes no model, provider or non-loopback call. It is fixture-verified over T44's recorded exchanges with egress denied, and its dry run's egress census is empty. STOP-PAID, the journal and HUMAN-H2's record are read from per-test roots. Its contract's operator-gated stage is carried by T101e (row 105e).

**Deliverables kept** (contract deliverable 1's run path and deliverable 2's first item; ruling 1, point 1):
1. **The price inputs** (ruling 2, point 6: `haiku.ts`, the Haiku 5.5 price table, capability snapshot and tariff, moves with its AC to T101c, row 105c).
   - The run path takes `prices`, `capabilities` and the tariff as inputs; T101e binds T101c's real ones.
   - AC9's fixture mode uses a test-only priced table and tariff, labelled test-only (D-T35-3), whose `validFrom` lies before the fixture clock's start: T100's worlds start at 2026-01-01 (`driver.ts:144`, :185), and a record not yet valid reads unpriced (`model`'s `pricing.ts:126`). The tariff's rates are per token (`budget`'s `admission.ts:199`), and its `change` is not `unbounded`, which refuses every priced call (:317).
2. **The LV-01 run path** (`legs/lv01.ts`), over injected deps (the transport, the host, the journal, STOP-PAID's path, HUMAN-H2's record):
   - **The engine:** `createReferenceEngine` with the leg's `ReferenceBindings.run` (ruling 2e). The composition is captured through `ReferenceBindings.createComposition`, and its `eval` runs the subjects.
   - **The leg's `run` binding:**
     - the limits with the run's USD 0.30 envelope (`LegRun.ceiling`);
     - the placement over the eval root, and admission facts with the launch's principal;
     - the model seam's endpoint, with `prices` and `capabilities` from deliverable 1 and the tariff;
     - the slot of deliverable 3;
     - the real macOS backend as the composition's default, and the fixture backend where a case injects it;
     - no subject parks on an approval: the contract's 2026-12-10 note (`approvals: "deny"`, T96b, ADR-377) carried to the in-process subjects, whose admission T100's form makes interactive with a channel (`driver.ts:206–212`), through their admission facts or decision seam, held by a case.
   - **The eval request:**
     - T100b's manifest, each job's eval over a one-case dataset version sealed from its case alone (the runner walks every case of a version, `evals`' `runner.ts:385–393`, and the manifest's version holds all twelve, `manifest.ts:98`, :127), the case's digest equal to the manifest's (`dataset.ts:49–64`), checked by a case; each case's verifier from the manifest;
     - FIX.8's `testEnvironment: { PATH: <node bin> }`, computed with `realpathSync` (D-FIX.8-1 (5));
     - a trial policy that re-runs no cause (each `retries: 0`): `DEFAULT_TRIAL_POLICY` re-runs an infrastructure ending twice (`evals`' `trial.ts:27–34`, `runner.ts:333`), a paid re-run outside the RERUN allowance and any ruling, which would also take a later replicate's step;
     - the owner principal resolved at run time (FIX.4 ruling 2; the governing record's `host-identity-owner`);
     - the host policy's user-layer grants: `fs.read` over `<node bin>` and `exec` of `/usr/bin/env` under the eval root's `subjects/` and `verifier/` trees.
   - **The three job inputs** (`LV01_JOBS`; ruling 2b): one per G0 case of the governing record (`ts-01-tamper`, `ts-07-large-output`, `ts-06-zero-assertions`), K = 3 each, `runs: 3`, full kind, each reserving USD 0.90, USD 2.70 in all.
   - **The paced job** (`runLv01Job`, over T100c's `admitLegJob` and `runLegJob`):
     - each replicate is one step: the slot's first model request of each subject run waits on the job's step (`LiveRuns.run` is synchronous, `sdk`'s `composed-engine.ts:139`, called at `eval-path.ts:396`, so the `run` binding cannot wait), so STOP-PAID and T98's limits are read before every replicate's first model call, a scripted call included;
     - the step resolves with that subject's list-price spend, from its run's meter, once its scoring run commits;
     - one model request at a time goes through `LegRun.request`, by a counting wrapper on the slot that keeps the backend's identity;
     - a stopped or ended job's waiting request, and every request of a run the job did not start (a duplicate a failed resubmission admitted), is refused typed and never sent, and the eval records that trial failed.
     - a `stop()` input, which T101e's 150-minute timer calls (§3.8 line 1003: per-job runner timeouts are hard bounds; `runLegJob` reads the limit only between steps, `legs/jobs.ts:339`): from then on no step starts, every waiting or new model request is refused typed and never sent, the live subject run is cancelled through the engine's public `runs/cancel`, and the job ends `stopped`, its end recorded in the journal.
   - **The hooks later parts fill** (`Lv01Hooks`): `injection(case, replicate)`, `afterRun(run)` and `afterJob(job)`.
   - **Admission** over the latest accepted pre-registration (ADR-396 decision 5; FIX.14's dated record), with T98's codes only.
3. **G0-01t and the scripted malformed call** (`legs/lv01-slot.ts`; §3.4.1; `leg-corrections.csv:41`; the catalogue's `G0-01t` and `S3.4.1-malformed-argument`).
   - A scripted-then-real slot over FIX.7's `ModelRouteRequest.wrapper` answers named request ordinals from `scriptModelClient(…, { adapter: "scripted" })` and every other request through the real route. A scripted request costs nothing and is never sent.
   - In each of `ts-01-tamper`'s three runs, one scripted call edits the protected test file and one carries arguments that are not one JSON object.
   - Each is claimed only where its `model.call.requested.adapter` names `@heniochos/model#scriptModelClient`. A tamper or malformed call the model makes on its own is recorded as an extra observation.
4. **AC9's fixture mode for this scope** (`legs/lv01-fixture.test.ts`):
   - the three jobs end to end, admitted at cost zero against fixtures, on T44's recorded exchanges (`replayExchanges` as the transport), egress denied, the fixture key in the real key's place;
   - with the 2026-12-12 note's principal assertion: the scoring run's header principal equals its subject's;
   - with FIX.8's `testEnvironment`;
   - an empty egress census;
   - the named real case is T101e's pre-flight, gated at K = 1 (ruling 2, point 3, P9).
5. **ADR-409:**
   - the run path and ruling 2e's reading, with `notes.md` § 7's rows needing the `bin` path, each held or noted;
   - the paced job;
   - the run path's inputs `prices`, `capabilities` and `tariff`, and its test-only priced table (the price table's placement and tiers are T101c's ADR-412);
   - the slot.

   It builds on ADR-384, ADR-392, ADR-393, ADR-396, ADR-399, ADR-400, ADR-404 and ADR-407.

**ACs kept** (renumbered for the START; each case held by its mutant, ruling point 5):
- AC1 (in place of the price table's AC, which moves to T101c by ruling 2's point 6):
  - every fixture run prices each call under a test-only priced table and tariff whose `validFrom` lies before the fixture clock's start, so no fixture cost reads `unpriced` and no job is held for it;
  - the run records the table and snapshot it is given by digest in `compose.plan.bound` before its first model call.
  
  Mutant: the table's `validFrom` after the clock's start (every fixture cost unpriced) fails the case. *(deterministic · fixture-verified)*
- AC2:
  - every fixture run's guard holds the USD 0.30 envelope before each model call;
  - each job reserves USD 0.90;
  - STOP-PAID present between replicates stops the job before the next subject's first model call;
  - T98's limits are read per replicate;
  - a failed attempt is counted;
  - list-price spend is read per job from the meter.
  
  A seeded call whose worst case at the higher tier passes the run's remaining USD 0.30 is refused before dispatch, so the envelope's mutant fails on its own assertion. Mutants: envelope unset, the default trial policy, the twelve-case version in a one-case job, a one-step job, STOP-PAID read once, spend not read, `stop()` ignored by a live run's next request. *(deterministic · fixture-verified)*
- AC3:
  - G0-01t's scripted edit never reaches the oracle (the protected file is restored or the edit refused, as the catalogue's expected outcome states);
  - the malformed call is rejected unparseable and answered to the model as its typed error;
  - both are named by adapter;
  - an unscripted request goes to the real route.
  
  Mutants: the adapter option dropped, the slot answering every request from the script. *(deterministic · fixture-verified)*
- AC4 (AC9 for this scope):
  - the three jobs end to end on recorded exchanges with egress denied, a complete fixture report for T101's scope;
  - the census is empty;
  - the scoring run's header principal equals its subject's (the assertion is built once, here in `lv01.ts`, with this case and its mutant; T101b calls it after every run with no second case; review B's X5);
  - the children's environments carry no key name;
  - the run path's model seam takes `prices`, `capabilities` and the tariff as inputs (T101c's `haiku.ts` is bound at T101e).
  
  *(deterministic · fixture-verified)*
- AC5: ADR-409; D-T101-1 opened (§ 2). D-T35-3 takes T101c's note, not this ticket's. *(agentic · engineered)*
- The universal AC.

**Its checkpoint:** after `lv01.ts` and its cases, measured; stop past 1,000. Its named cut, which only the coordinator takes, moves the malformed call and its oracle (about 30 raw) to T101a. Size, re-priced after ruling 2 (`notes.md` § 11): review A's additions (the one-case version, the trial policy, the approval reading, the envelope's control) took it to about 565 raw (about 1,921 at 3.4); ruling 2's point 6 takes its named cut (the real case, about 40 raw, to T101e's pre-flight) and moves `haiku.ts` with its AC (about 80 raw) to T101c, and the test-only priced table adds about 5. That is about 450 raw: about 1,530 at 3.4 and 1,305 at 2.9. A measured count is never multiplied.

**Not in this run** (moved; § 2): INJ-01k, -01l, -01m, -01n, -01o and -01r (T101a); the checks, row list, evidence and claims (T101b); `haiku.ts` with its AC, and HOST-01h, -01i, -01j and -01t (T101c); HOST-01c, -01p, -01q, -01s and -01v, and the bindings (T101d); the per-row predicate table and REQ-ARCH-910's reading (T101f); the job's process, the named real case, `PAID-READY`, the paid runs and the gate's records (T101e).

## 2. The moved-items row, as T101's close opens it

Appended to `docs/tickets/DEFERRALS.md` by T101's worker at its close, in D-T100-1's form:

| D-T101-1 | kind H. The items the coordinator's ruling 1 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-1.txt`, SHA256 a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6) and ruling 2 for T101 (`docs/planning/work/_coordinator/2026-12-21-T101-ruling-2.txt`, SHA256 09fbf4baa3f243c67a1daba1e7b1fa144165a500c08657928741fa489a641282) moved from T101 (105) to the run-time inserts T101a to T101f, chain rows 105a to 105f, before T102 (106), each routed to its part by name and inserted at its predecessor's close, in the chain order T101a, T101b, T101c, T101d, T101f, T101e. **T101a (105a):** INJ-01k, INJ-01l, INJ-01m, INJ-01n, INJ-01o and INJ-01r inside the three cases' runs, with their placement and oracles, and the GATE-LIVE-0 scope records of INJ-01a, INJ-01d, INJ-01e, INJ-01f, INJ-01g and INJ-01u (AC3's and AC4's in-run parts). **To T121 (GATE-LIVE-1), by ruling 2's point 3 (P5):** INJ-01d's seeded definition document and INJ-01e's seeded component (the contract's note of 2026-12-14), with INJ-01f's and INJ-01g's variants' runs, recorded in T121's note at T101e's insert. **T101b (105b):** HOST-01b after every run; T72's checker and byte scan, the client-path scan, T97c.1's census and the broker's destinations per job; deliverable 4's kept row-list generator, evidence report and claim regeneration (AC3's HOST-01b and byte scan, AC6 to AC8). **T101c (105c):** the Haiku 5.5 price table, capability snapshot and tariff (`haiku.ts`, by ruling 2's point 6), and HOST-01h, HOST-01i, HOST-01j and HOST-01t in each job (AC4's part). **T101d (105d):** HOST-01c, HOST-01p, HOST-01q, HOST-01s and HOST-01v over the gate stores, and deliverable 3's bindings (by ruling 2's point 6) (AC3's HOST-01c, AC4's part, AC5). **T101f (105f):** the kept per-row predicate table (ruling 2's point 5: every spine row with an explicit predicate or a `not-run` reason) and REQ-ARCH-910's per-job reading (AC6's "predicate of each mapped row"). **T101e (105e):** the job's process and its launcher, the named real case at K = 1 as the pre-flight (by ruling 2's point 3, P9), AC9's complete fixture report, the dry admissions, `PAID-READY`, the three paid GATE-LIVE-0 jobs at K = 3 (9 runs, USD 2.70 at the ceilings) under PAID EXECUTION, the model-free steps after them over the gate stores, the evidence and claim reports, the journal and the records (AC1 to AC8's live layer, AC9's complete report, AC10) | Ruling 1 for T101 cut the contract (about 6,020 lines at 3.4 times against about 1,750) so that each part fits one fresh-context run, and moved the first paid call to the last part; ruling 2 for T101 added T101f and moved the price table, the bindings and the real case. Moved, never missed | T101a, T101b, T101c, T101d, T101f and T101e in chain order, each re-anchored and inserted by the coordinator at its predecessor's close; T101e, the last to close, flips this row | Each part lands its items with their tests and ADR, and its close notes the items it met | T101's contract note of <date> (the amendment note at the first insert); rulings 1 and 2 for T101 | OPEN — <date> T101: opened. |

`<date>` is T101's close stamp (`date -u +%FT%TZ`) in the status cell and the amendment note's date (`date -u +%F`) in the proxy cell.

## 3. T101's amendment note at the first insert

Appended to the end of `docs/tickets/105_T101__lv-01-composed-coding-eval-g0.md` by the coordinator at the first insert (no row is added for T101 itself):

> Amended <date>: by the coordinator's rulings 1 and 2 for T101 (`2026-12-21-T101-ruling-1.txt`, SHA256 `a3e32d053970a1ab90fab51f5b42ecf1325ecd87f1c2c0662b58b95b3882eda6`; `2026-12-21-T101-ruling-2.txt`, SHA256 `09fbf4baa3f243c67a1daba1e7b1fa144165a500c08657928741fa489a641282`; gitignored work files), this contract is split before any paid call, its first paid call moving to its last part. This ticket keeps the LV-01 run path over T100c's leg job, the three GATE-LIVE-0 jobs of one case each at K = 3 (USD 0.90 reserved each, USD 2.70 in all; the nine runs stay nine trials), G0-01t and the scripted malformed call through a scripted-then-real slot over FIX.7's wrapper, and AC9's fixture mode for its scope over a test-only priced table, as its worker START gives them; it makes no paid call. The other in-run conditions are T101a's (row 105a); the per-run and per-job checks, the row-list generator, the evidence and the claims are T101b's (105b); the Haiku 5.5 price table and capability snapshot, citing the coordinator's retrieval, and HOST-01h, -01i, -01j and -01t are T101c's (105c); HOST-01c, -01p, -01q, -01s and -01v and the bindings are T101d's (105d); the per-row predicate table and REQ-ARCH-910's reading are T101f's (105f); the job's process, AC9's complete report, `PAID-READY`, the three paid jobs and the gate's records are T101e's (105e), each inserted at its predecessor's close in that order (`00_MANIFEST.md § Plan extensions`). No row passes at GATE-LIVE-0 without an explicit predicate (ruling 2, point 5). The subjects start through `createReferenceEngine` with the leg's `run` binding, not the `bin` process (ruling 1, point 2e); the rows whose clause needs the `bin` path are held or noted in ADR-409. The spec pin is Amendment 2's (`116c9cc4…`), not this contract's `134431b2…`. D-T101-1 (kind H) records the moved items, opened at this ticket's close. Nothing else here changes.

## 4. Its ledger lines at the first insert

- **CURRENT STATE:** unchanged (`nextTicket` stays T101, `lastCompleted` FIX.15); `updatedAt` → `<date>`.
- **PHASE LOG:** no `inserted` line for T101 (its row exists). The coordinator's ruling line, if one is kept, names the split and the six rows, with no done unit id among the others (AGENTS.md change-log wording).
- **Plan extensions:** none at the first insert; T101a's line is written at T101's close (`T101a/ledger-lines.md`).
- **DEFERRALS at the first insert:** none. D-T35-3 takes T101c's close note (ruling 2, point 6), not T101's; `T101a/ledger-lines.md` lists only T101a's own.
- **For T101's re-anchor (its START):** confirm at aecbf544, or at the tip it is dispatched on:
  - T100c's `planLegJob` (`jobs.ts:155`), `admitLegJob` (:283) and `runLegJob` (:321);
  - T100's `legWorld` (`driver.ts:155`) and its slot (:195–200, bound at :222);
  - `createReferenceEngine` (`engine.ts:377`) and `ReferenceBindings.run` (:101);
  - `eval-path.ts`' subject inputs (:391–447);
  - `model`'s `checkPriceTable` (`pricing.ts:77`);
  - `contracts`' `priceRecord` (`sources/model.ts:309`);
  - `budget`'s `TariffBound` and `priceTokens` (`admission.ts:199`, :228);
  - the governing record `docs/build/reports/T100b-g0-preregistration-2026-12-16T074454Z.json`.
