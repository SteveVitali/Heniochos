PLAN-CHECK T105

I wrote the plan; nothing was built, run, committed or sent over the network. All reads were from the object store at `11f59a87`, and every input hash matched: the START, T103b's START, the chain notes, the contract (13 notes), the spec at Amendment 2, the cached-gate answer, and the 15 rulings the contract's notes cite. Line numbers below are anchored at `11f59a87`.

**Size:** about 4,330 raw, which is about 14,720 at × 3.4 and 12,560 at × 2.9. That is far past 1,750, so I propose ten parts at rows 109 to 109i, offline first and the paid runs last. ADRs as drafted start at ADR-451, since T104's parts take ADR-442 to ADR-450. Estimates at × 3.4 / × 2.9:
- **T105 (reduced):** the run path, the 7 jobs, the per-job ceilings, all four ceilings at fixture, the spend rule and pre-checks P1, P4–P6: 1,564 / 1,334.
- **T105a:** cancellation mid-stream and mid-tool, INJ-10p, -10o, -10q: 1,462 / 1,247.
- **T105b:** the guard job, INJ-10k, -10l, -10n, -10m: 1,394 / 1,189.
- **T105c:** INJ-10d, -10j, -10w and the budget warning (REQ-KRN-134, -511): 1,394 / 1,189.
- **T105d:** CELL-10b on T103's engine child: 1,190 / 1,015.
- **T105e:** the packed `bin` and INJ-10i: 1,496 / 1,276.
- **T105f:** HOST-10h/-10r/-10v, the admission seeds, INJ-10e at fixture, the scope records: 1,462 / 1,247.
- **T105g:** the 59 rows and the predicate table: 1,700 / 1,450.
- **T105h:** reports, claims, AC8, AC9 and the real pre-flight: 1,768 / 1,508. It is just past 1,750; its named cut moves the pre-flight to T105i.
- **T105i:** the paid runs and records: 1,292 / 1,102.

Each part has a checkpoint and a named cut. The forced matrix runs at T105h (real sandbox), at T105i (the family's last part, paid), at each FIX part, and at T105d or T105e only if a real case is added there.

**Mechanics:** most of it runs on landed code with additive test options only. The main one is `Lv01Deps.envelope.budget`/`timeouts`, since `lv01.ts:437` sets only `cost_usd`.
- **Step and wall clock:** these stop in the guard (`guard.ts:965`, `:534–549`) before the next call.
- **Guards:** malformed, no-progress and both tool-error guards at `default@1`. Because of D-T101e-6, every job except the guard job uses `maxIdenticalToolErrors` 5.
- **Cancel mid-stream:** this needs its own wrapper that cancels after the first streamed event. It is a later point than ADR-434's mid-step point, which is before the transport.
- **CELL-10b:** it needs T103's engine child, with additive changes: a `retry` aim (the union at `lv02-kill.ts:70`), a variant case set, and leg/cell inputs for `runLv02Job`.
- **Seam-finding, held by D-FIX.7-1:** INJ-10f, -10g, -10s, -10t and -10u cannot run on landed code. They become scope records, and REQ-KRN-117, REQ-OBS-308 and REQ-OBS-314 hold, so at most 12 of LV-10's 14 spine rows can pass.
- **HOST-10h, -10r, -10v:** host cells through FIX.7's slot; no paid call.

Three risks need your ruling:
- **P1, the lease may end the token and cost ceilings first.** The broker's lease is sized at a tenth of what remains, at most five calls (`renewal.ts:82–99`). By my reading it refuses a call before the guard's own token or cost stop, so those runs would end `failed/budget_unpriced`, not `budget_exhausted`. T105 confirms this at fixture before its checkpoint. If it is confirmed, the fix would be contingent FIX-L10a (about 150 raw), which ends such a run `budget_exhausted` naming the dimension.
- **P2, the `bin` has no reasoning control or body bound.** `productionRun` binds no wrapper (`src/production.ts:9`). A `bin` run therefore uses Haiku 5.5's default reasoning and meets D-T101e-4 from its second call. Contingent FIX-L10b (about 130 raw) gives `runs.reasoning: off` and fixes the stale `bin` header comment.
- **P3, the spend reading for unpriced calls.** Without a rule for unpriced, cut or broker-refused calls, the token, cost and cancel jobs and INJ-10e's runs hold, as T101e's did (D-T101e-5).

**Paid budget:** 33 runs reserving USD 9.90; the X4 figure is 1.53 expected, and I expect about 0.10 to 0.40 actual. RERUN allowance: LV-10 30, CELL-10b 3, drawn only on your ruling, failed attempts counted.
- **Jobs:** step, guards and token on ts-07 (K = 5 each); cost and wall clock on ts-01 (K = 5 each); CELL-10b on the never-passing ts-04 variant (K = 3); cancel on ts-07 (K = 5), with the `bin` runs in it.
- **Extras:** INJ-10e's two provider-error runs ride the token job at USD 0. The admission seeds are model-free steps.
- **Protocol:** `PAID-READY` → `PAID-GO` → a `PAID-JOB-n` pause after each job → `AFTER-GO`. The engine-child job runs sixth and the `bin` job last.

**Assumed from T103/T104 (re-anchor at each insert):**
- **T103's parts:** the engine child, request gate and kill step in their final form after T103c/d's aims; `lv02Spend`'s cut-off charge; T103e's CELL-02c job form; T103g's pre-flight and reports; T103h's launcher, job file, line check and paid protocol.
- **T104's parts:** T104f's `RowLeg`, T104g's reports and T104h's protocol; LV-02's and LV-05's reports copied into LV-10's claims.

**Open questions (my recommendation in brackets):**
- **Q1:** after P1 is confirmed, do the token and cost ceilings read the lease refusal as their exit, or take FIX-L10a? [The lease refusal, with a D-row for REC.2. FIX-L10a changes product behaviour, so the operator may want to decide it.]
- **Q2:** how should the `bin` handle reasoning? [FIX-L10b before T105e, with the higher-tier tariff in the configuration.]
- **Q3:** which two LV-01 cases? [ts-07 and ts-01, both scored at T101e and used by LV-02.]
- **Q4:** INJ-10e's unknown model id needs a test-only snapshot entry for an id the provider doesn't serve. [Allow it, labelled test-only and never billed.]
- **Q5:** INJ-10f and -10u stay seam-finding? [Yes.]
- **Q6:** the spend rule? [Priced records; otherwise the guard's charge at the bound; a broker refusal with nothing forwarded at zero, logged separately.]
- **Q7:** the cancel job's `bin` runs are not scored eval subjects. [Accept them as INJ-10i's evidence on the production start.]
- **Q8:** HOST-10v's wrapper never forwards a request? [Yes.]

The operator is needed only if Q1 goes to FIX-L10a.

**Anchors:** every one the contract's notes name is confirmed at `11f59a87`. One moved: T101e's job helpers now live in `test/job-support.ts`. None is missing. The contract's Load line still pins the Amendment 1 hash.

Plan: `<scratchpad>/T105-plan/plan.md`
