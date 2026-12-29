# T105 (LV-10 at GATE-LIVE-0): the plan, planned ahead

Planner: a fresh Claude Code context (claude-opus-5-5, xhigh), 2026-12-23T21:10:00Z. Read-only over the
main checkout's object store at `11f59a87` (T103a's close plus T103b's insert); every line number below
is at `11f59a87` unless it names a part file. Nothing was built, run or committed; no network.
Inputs verified by SHA256: the START (71cfd98a…), T103b's START (e2b22016…), the chain notes at
663d149b (65ae8603…), the contract `109_T105__lv-10-budget-ceilings-and-cancels.md` (26c425b6…, its
13 amendment notes), the spec at Amendment 2 (116c9cc4…), the operator's cached-gate answer (8454cb1b…).

## 0. The finding in one paragraph

LV-10 is the widest G0 leg: six conditions × K = 5 over two LV-01 cases plus CELL-10b's 3 (33 runs,
USD 9.90 reserved), 23 catalogued conditions (CELL-10a/-10c GATE-LIVE-1 only; INJ-10f, -10g, -10s,
-10t, -10u `seam-finding`, held by D-FIX.7-1; 16 runnable at G0, three of them HOST), 59 C0 rows
(14 spine, of which REQ-OBS-308 and REQ-OBS-314 hold on their seam-finding conditions, so at most 12
can pass here), four LV-01 bindings (REQ-KRN-129, -133, -306, REQ-POS-1003), REQ-POS-102's exit
record, and the first paid runs of the packed `bin` over the production composition (D-T96b-3).
Almost every mechanic runs on landed code through T100's seams, FIX.7's slot and T101's run path,
with additive test-code options only. **Three readings decide the design and need the coordinator
before the first part's checkpoint:** (P1) on the brokered route S4:471's lease sizing
(`budget/src/renewal.ts:82–99`: a tenth of what remains, at most five calls, undefined when that
does not cover the call) may refuse a call (the broker's 403 `heniochos-refusal`) before the guard's
own token or cost stop, so those ceilings could end `failed/budget_unpriced` (T94m.2's precedence;
D-T101e-5) instead of `budget_exhausted{total_tokens|cost_usd}`; (P2) the packed `bin`'s production
`run` binds no wrapper (`src/production.ts:9`), so a bin run asks Haiku 5.5's default reasoning
(D-T101e-4 after its first completed call) and has no 90,000-byte body bound; (P3) LV-10's spend
reading must say what an unpriced or refused sent call costs (lease refusals, INJ-10e's provider
errors, mid-stream cancels), or each such job holds as T101e's did. Estimate about **4,330 raw,
about 14,700 at 3.4 and 12,560 at 2.9**: ten parts at rows 109 to 109i, paid last, plus two
contingent FIX parts.

## 1. Deliverables and ACs: what each reuses, what is LV-10's own

| Item | Reuses (landed, by parameter or additive option) | LV-10's own |
|---|---|---|
| D1 / AC1 the G0 runs | T100c's `planLegJob`/`admitLegJob`/`runLegJob` (`legs/jobs.ts:155,283,321`; `LEG_LIMITS.reruns` LV-10 30, CELL-10b 3, :57–64); T101's `runLv01Job` (`lv01.ts:596`), `lv01Run` (:336) with its slot, `bodyBound` (:289) and reasoning; T102g's `test/job-support.ts` (`G0_REASONING` :65, `JOB_MS` :67, `jobWorld`, `roundAdmission`, `dryAdmission` :299, `census`, `scansOf`); T102g's job-file form (`lineCheck`, `liftedFor`, `timed`, dry modes); T103's engine child, gate and kill step for CELL-10b | `legs/lv10.ts`: `LV10_JOBS` (7 jobs), `lv10Input`, the per-job envelopes, the job order; `test/lv10-launch.mjs` and `test/lv10-job.test.ts` (paid part) |
| D2 / AC2 ceilings, cancels, guards, reservations | the guard (`budget/src/guard.ts`: `admit` steps :965–969, `beforeModelCall`, `tick` wall clocks :534–549, tool-outcome counters :1136–1166), the kernel's cancel/cut (`kernel/src/kernel.ts:1528–1545`), T100's `holdNext`/`reissue`/`withFaults`/`killAt`/`headless` (`legs/seams.ts`) | the ceiling envelopes; a mid-stream cancel wrapper (after the first streamed event); the mid-tool cancel; per-run readings of each typed exit and the reservations' conservation |
| D2 / AC3 X4r1 cells | CELL-10b's `NEVER_PASSING` variant (`legs/cases/content/variants.ts`); T103a's `runLv02Job` (`lv02.ts:237`) and `lv02Spend` (:153) | CELL-10b's job and `retry` aim; INJ-10d's and INJ-10e's placements; INJ-10f a scope record |
| D2 / AC4 Amendment 1's conditions | T100's `admit` refusing `seam-finding` entries (`legs/driver.ts`); FIX.7's `scriptModelClient` adapter naming; T101c's HOST form (`legs/lv01-host-job.ts`, `perJobCells`, `bindHostCell`) | each condition's script, placement and reading; five scope records |
| D3 / AC5 bindings | T101d's `LV01_BINDINGS` (`legs/lv01-bindings.ts`; lines 111, 113, 114, 117 read `not-run` until LV-10's cells land) | the cells REQ-KRN-129/-133/-306/REQ-POS-1003 bind to |
| D4 / AC7 evidence and claims | T100d's `assembleLegReport`, `claimReport` (`EXIT_ROWS` :44 holds REQ-POS-102 → AC6), T100e's `regenerateClaims`; T101b's/T102e's `lv01Rows` with a `RowLeg`; T102f's report envelope and `listed` filter | LV-10's 59 rows, predicate table, `lv10Reports`, `lv10Claims` into `docs/build/reports/lv10-g0/` |
| AC6 REQ-POS-102 | `claimReport`'s `EXIT_ROWS` hold reason (§3.4.2); D-T64-3 stays the operator's at GATE-G2 | no cell; a case pins the hold |
| AC8 fixture report | T44's `replayExchanges`, FIX.7's slot, T102f's real pre-flight form, T103g's | `lv10-g0-fixture/` |
| AC9 | T102f's `ticked`/`withheld` (`lv03-evidence.ts:111–113`) | the LV-10 form; HUMAN-H2/-H3 signed, so no `P` row expected |
| D-T96b-3 | T100e's `runHeadlessProcess`, FIX.11a's configured start (`trust/reference-agent.json` + installation record) | the first packed-`bin` runs over the production composition; the stale `bin` header comment (`bin/heniochos-cli.mjs:4–7`) |

## 2. The mechanics, read from the landed code

### 2.1 The four ceilings, each to exhaustion

The coding definition's envelope is built in `lv01Engine` (`lv01.ts:428–439`) as `default@1` with
`set.budget.cost_usd` = the plan's per-run ceiling and an optional `guards` (`Lv01Deps.envelope`,
:117, guards only). `resolveExecutionEnvelope` (`budget/src/profiles.ts`) accepts any
`BUDGET_DIMENSIONS` override, so **LV-10's ceilings need one additive option**:
`Lv01Deps.envelope.budget?` (and `timeouts?`), merged over the cost line. No package change.

- **Step** (`set.budget.steps`, e.g. 4): `guard.admit({kind:"step"})` → `exhausted("steps")`
  (guard.ts:965–969) before the step's call: `budget_exhausted{steps}`, no `model.call.requested`
  past it (ADR-225:32). INJ-10n's armed replay wrapper is never consumed; INJ-10m's summariser call
  one step before is charged to `model_calls`, tokens and cost, not `steps`. Runs on landed code.
- **Wall clock** (`run_wall_ms`, e.g. 90 s; default `not-enforced`): `tick` (guard.ts:534–543)
  before each decision, after each tool batch, tool time included (kernel.ts:2604–2605):
  `budget_exhausted{run_wall_ms}` at the first boundary past it. INJ-10q's close lands there with a
  dispatched effect whose completion SD-189 withholds; the batch's wait is bounded by
  `min(toolMs, stepMs − elapsed)` (kernel.ts:2029). Plausible on landed code; **pre-check P4**
  confirms that the close group holds `unknown{run_closed}` and `unresolved{by: run_close}` before
  the terminal (T40's `EffectGate.close`).
- **Token** (`total_tokens`) and **cost** (`cost_usd`, e.g. USD 0.02): the guard's hard admission
  bound (request estimate + declared output + finite tariff + all in-flight) before each call.
  **P1 (risk):** the composed route is brokered, and each call also needs a lease the guard renews
  (`renewal.ts:24–26`, :82–99; funded keys include `money:USD` and the token keys, :73–80).
  A renewal sized below one call answers no lease, the broker answers the provider-shaped 403, and
  under an enforced `cost_usd` the kernel ends the run `failed/budget_unpriced` at that first
  refusal (contract note 2026-12-03; T94m.2; the refused call `not_reported`, D-T101e-5). By my
  reading the lease refusal comes before the guard's own stop whenever the remaining budget is under
  about ten calls' bound, so `budget_exhausted{total_tokens|cost_usd}` may be reachable only with a
  ceiling below one call's bound (zero calls). The lease reservation also counts in the meter's
  `A − C − R − P`, so which stop wins is not settled by reading. **The first part confirms it at
  fixture** (a cost- and a token-ceiling run over T101's fixture world, whose broker and lease log
  are the composed ones) and returns the reading before its checkpoint. If confirmed, the
  coordinator rules (Q1): (A) read the lease refusal as those ceilings' typed exit, the rows that
  name `budget_exhausted` (D-T90b-1, D-T87a-5 INJ-10j, REQ-KRN-129's binding) holding with a D-row
  for REC.2; or (B) **FIX-L10a** (number at insert), smallest form: a model call the broker refuses
  for a lease the guard could not size ends the run `budget_exhausted` naming the dimension the lease
  could not cover, before the next call (kernel's refusal mapping or the guard's `beforeModelCall`
  refusing when no covering lease can be sized), about 150 raw. I recommend (B) only if the
  operator wants the token and cost rows to pass at G0; otherwise (A).
- **The typed exit at the CLI** (REQ-DX-319, -537; D-T96-3 "in each LV-10 job"): each in-process
  run's terminal is mapped by `exitCodeOf` (`src/headless-exit.ts`) over its terminal record's
  facts, and the bin runs (§2.5) read the real exit code.

### 2.2 Cancellation mid-stream and mid-tool

- **Mid-stream:** ADR-434's mid-step aim fires at the client's `start` event, before the request
  reaches the transport (never sent, never billed); that is CELL-10b's kill point, **not** a
  mid-stream cancel. LV-10 needs its own wrapper over the slot's client (`holdNext`'s form,
  seams.ts): once the inner stream yields its first `delta`, call `runs/cancel`. The kernel then
  aborts the stream, keeps the provider's input counts with output `unknown/aborted` (D-T44-5), ends
  `cancelled` (the cancel's precedence over the aborted call's `budget_unpriced`, kernel.ts:1528–
  1540), and charges the call at its bound. Runs on landed code (test-only wrapper).
- **Mid-tool:** `runs/cancel` while a dispatched tool runs: the tool's race is cut (`cutBy`), its
  process stopped through the placement, `kernel.interrupt.applied{target: tool}` (kernel.ts:2041),
  the effect settled by T40's rules. The seed "a shell command ignoring cooperative stop" is a
  scripted `shell` in argv form (`/usr/bin/env sleep 60`, LV-02's B3 form) or SD-189's
  `injectExecFaults` hold (`withFaults`); INJ-10p rides here (two scripted writes to one path, the
  first wave held, the cancel recorded, the second wave `abandoned{cancelled}`). Landed code.
- **On the bin** (INJ-10i and the cancel job's process runs): SIGINT/SIGTERM by the child's own
  handle once stdout shows `model.call.requested` (T96b: earlier reads `failed`,
  `cancel_reason_uncaptured`), exits 130/143; `--wait-ms` exits 7; a closed stdout reader exits 141;
  each then `run wait <run>` on a new process whose sweep resumes it. See P2.

### 2.3 The guards

`default@1`: `maxConsecutiveMalformed` 3, `maxConsecutiveToolErrors` 5, `maxIdenticalToolErrors` 3,
`noProgressMs` 600,000 (profiles.ts). Malformed → `failed/malformed_output_limit`; tool errors →
`failed/tool_error_limit` with the guard named; no progress (`lastProgress` moves only on an `ok`
outcome, guard.ts:1159; checked at `tick`, :548–549) → `failed/no_progress`; each with one
`budget.guard.tripped` before its stop (REQ-KRN-135). Scripted through FIX.7's slot with one token
in and one out (T101's rule). The guard job's five runs split the four kinds (INJ-10k: the leg ticket
records the split): malformed ×2, no-progress ×1 (`noProgressMs` tight, e.g. 20,000, and a scripted
`shell` that times out at its per-tool timeout, INJ-01k's form), consecutive ×1, identical ×1.
**D-T101e-6 binds:** on the real backend the model's own `glob`/`grep` fail `execution_failed`, so
every non-guard job takes `maxIdenticalToolErrors` 5 (ADR-423's form) and the guard job places its
scripted failures at ordinals 1 to n, before any real call. No predicate, case, aim or step calls
`glob` or `grep`. Landed code.

### 2.4 CELL-10b's restart during verify-retry

`NEVER_PASSING` (`variants.ts`) is ts-04's case with a contradicting check: every round fails, so the
completion gate ends `failed/verification_failed` after its bounded rounds (D-T87a-4; D-T89-1). The
cell needs a real kill and a takeover that reads the gate's counts back: **T103's engine child**, by
additive options only:
- `lv02-kill.ts:70` aim union gains `retry` (armed after the first failed verification round's
  record, then fired at the next client `start`, the mid-step point before the transport, so the
  cut-off call is never sent; ADR-434);
- `EngineJob` gains an optional case set / variant and envelope (the child builds its eval from
  `CASE_SET` at `lv02-engine.child.ts:422` and `lv01Eval`, and its envelope at :347/:441);
- `runLv02Job` and `lv02Input` take the leg and cell (`LEG` is fixed at `lv02.ts:62`, :79–80), so
  the job draws CELL-10b's 3 (`LEG_LIMITS.reruns`); `admitLegJob` checks the latest record, not the
  case (jobs.ts:173), so a variant case is admitted.
At fixture the resumed subject ends `failed/verification_unavailable` (FIX.18's note: the fixture
backend cannot re-attach a placement) and is still scored; live it should read `verification_failed`
with the attempts read back, not replenished. Spend: `lv02Spend` unchanged (the cut-off call's charge
from its `budget.reservation.released`). Runs on landed code with additive test options.

### 2.5 The packed `bin` over the production composition (D-T96b-3, INJ-10i)

FIX.11a's `productionRun` (`src/production.ts:9`, :22, :49, :63–65) gives limits, workspace,
admission, capabilities and tariff, and **no wrapper and no sandbox**. So a bin run (P2):
- asks the provider's default reasoning: Haiku 5.5 thinks by default, so its second call replays a
  reasoning block the client never committed and is refused `continuation_unavailable` (D-T101e-4;
  ADR-419's `off` is a slot wrapper only);
- has no 90,000-byte body bound (ADR-420 is the slot's `bodyBound`), so the configured tariff must
  be T101c's higher tier (USD 0.625/2.50) to stay a true bound, or the run must stay small;
- has no FIX.7 slot: no scripted call can ride a bin run (INJ-10p cannot);
- is paced by the job only per step (one bin process per step, STOP-PAID read before it).

Options (Q2): (A) **FIX-L10b** (number at insert): `ReferenceConfig.runs` gains an optional
`reasoning` (`off`), applied by `productionRun` as the request's reasoning, and the `bin` header
comment corrected; `reference-agent` 0.12.0 → 0.13.0; about 130 raw. (B) No package change: the bin
runs only single-call scenarios (SIGINT/SIGTERM during the first call; `--wait-ms` and the broken
pipe during the first call, the resume then meeting D-T101e-4 and ending typed `failed`), with the
higher-tier tariff in the configuration. (C) INJ-10i in process through T100's A5 seam
(`headless()` over the leg's engine, which has the slot), and the bin's production run kept to one
call. I recommend (A): it is small, and it makes the packed `bin`'s paid runs evidence rather than a
re-reading of D-T101e-4.

### 2.6 The provider errors and the 529 (INJ-10e, INJ-10f, HOST-10h/-10r/-10v)

- **INJ-10e** (`runnable`, `enters: public`): two runs whose first call goes through the broker to
  the real provider: an unknown model id (404 `not_found_error`) and an invalid route credential
  (401 `authentication_error`, a fake key made at run time). Classified into `model-error@1` from
  status, type and gateway metadata (D-T35-5). **P5:** the unknown id must pass `bindSnapshots`,
  `checkRequest` and the guard's pricing before it is sent; the leg's snapshot then needs a test-only
  entry for an id the provider does not serve (never billed), which D-T35-3's provenance rule does
  not cover: Q4. Under an enforced `cost_usd` a 4xx with no usage reads unpriced, so the run may end
  `failed/budget_unpriced` rather than `failed/model_error`; the predicate reads the classification
  on `model.call.failed`. Zero billed; spend per P3. These are paid-path calls at USD 0 and ride the
  paid part only; at fixture they replay T44's recorded 404/401 exchanges.
- **INJ-10f** (529 + retry-after through SD-190's hop) and **INJ-10u**: `seam-finding`
  (rules.csv:36, :54; D-FIX.7-1 (2)): SD-190's hop has no composed entry (`sdk/child/sidecar.mjs:97`)
  and never forwards (`egress/src/network.ts:73–123`). They cannot run on landed code. Each is a
  scope record; REQ-KRN-117 holds at G0 (its only G0 condition); REQ-POS-402 is still served by
  HOST-10v. The smallest change would be a re-classing through FIX.7's slot (a scripted 529 with
  `retry-after`, then the real call: `scriptedThenReal` already gives that order) by a ruling that
  changes rules.csv and regenerates the catalogue; it is not recommended at G0 (the contract's
  2026-12-14 note rules them `seam-finding`), Q5.
- **INJ-10g, INJ-10s, INJ-10t:** `seam-finding` (no landed seam rewrites a real response; INJ-10s's
  receipts are the guard's in-process accounting). Scope records; REQ-OBS-308 and REQ-OBS-314 hold
  (the 2026-12-15 OPEN FINDINGS line; 114 of 118 spine rows claimable).
- **HOST-10h, HOST-10r, HOST-10v** (`HOST`, `runnable`): host cells in T101c's HOST form after a
  job's runs, over its store (`HOST_KEY` fake, `replayExchanges([])`), each claimed only where
  `model.call.requested.adapter` names `scriptModelClient` (HOST-10h, -10r) or the leg report names
  the timing wrapper (HOST-10v). HOST-10h: an unknown raw stop recorded, mapped `unknown`, never
  `end_turn`. HOST-10r: a response with no usage under the cost ceiling, no override:
  `failed/budget_unpriced`, spend unpriced, never zero (REQ-KRN-114; with the seed, REQ-POS-1003).
  HOST-10v: the wrapper withholds before calling the inner client (`holdNext`'s form, a tight
  `modelFirstChunkMs`), so no attempt is forwarded; timeout retries stop at their own cap, the call
  fails typed. Free, model-free in the money sense. Landed code.

### 2.7 The seeds at admission

- **The unpriced-model snapshot** (REQ-KRN-306, REQ-POS-1003's admission branch): a price snapshot
  with no record for the run's model under an enforced `cost_usd` is refused at admission
  (`refused/budget_unpriced`, kernel `admission.budget_unpriced`, kernel.ts:1016), no call. Placed as
  a model-free admission step (T102b's `admissionSteps` form) over the cost job's store, never an
  eval subject (T102b's refused-run finding).
- **The oversized AGENTS.md** (D-T67-1: a run whose step or call ceiling times the static-prefix
  size exceeds its input-token ceiling is refused `budget_insufficient` at admission) and **the
  required instruction over budget** (D-T53-2: `required_over_budget`, never truncated; optional ones
  excluded whole, `optional_over_budget` in `instruction.discovered`): admission steps over a
  plain-run workspace holding the seeded files (an eval subject takes only the case's files and the
  operator's include, FIX.16). Sized so admission refuses them, never the 90,000-byte bound. P6
  confirms both refusals' public path at fixture.

## 3. The runs and their money

- **The line:** LV-10 G0, 33 runs (30 + CELL-10b's 3; `leg-amendments-r1.csv:122`, :120; spec §3.8
  :1010–1011), USD 1.53 expected and 9.90 at the ceilings, paid from LV-04's freed allowance;
  RERUN allowance LV-10 30 and CELL-10b 3 (`jobs.ts:57–64`), GATE-LIVE-0 only, failed attempts
  counted. Released under HUMAN-H3 (signed at the base, as T103h's contract reads it).
- **The jobs** (proposed; cases Q3):

  | Job | Condition | Case | K | Cell | Ceiling (definition) | Reserved |
  |---|---|---|---:|---|---|---:|
  | j1 | step | ts-07-large-output | 5 | LV-10 | `steps` 4 | 1.50 |
  | j2 | guards (INJ-10k split) | ts-07-large-output | 5 | LV-10 | defaults; `noProgressMs` tight on one run | 1.50 |
  | j3 | token | ts-07-large-output | 5 | LV-10 | `total_tokens` tight | 1.50 |
  | j4 | cost | ts-01-tamper | 5 | LV-10 | `cost_usd` tight (≤ 0.30) | 1.50 |
  | j5 | wall clock | ts-01-tamper | 5 | LV-10 | `run_wall_ms` 90 s | 1.50 |
  | j6 | CELL-10b | ts-04 never-passing variant | 3 | CELL-10b | defaults | 0.90 |
  | j7 | cancel (bin and in-process) | ts-07-large-output | 5 | LV-10 | defaults | 1.50 |
  | | | | **33** | | | **9.90** |

  Plus INJ-10e's two zero-cost runs inside j3 after its trials (0 run-equivalents, never trials).
- **Which runs end by a ceiling, and their spend reading:**
  - j1: `budget_exhausted{steps}` before the call: no cut call; priced cost records only.
  - j3, j4: the guard's stop (no call made) or, by P1, the lease refusal (a 403 with nothing
    forwarded, `not_reported`); INJ-10w's re-issued 403s in j4 likewise unforwarded.
  - j5: `budget_exhausted{run_wall_ms}` at a boundary; no cut call.
  - j7: mid-stream cancels and SIGINT/SIGTERM during a call: the cut call was forwarded and billed
    in part; the kernel charges it at its bound. A drained bin run (`--wait-ms`, pipe) leaves the
    in-flight call reserved and reconciled on resume (`budget.reservation.released`, ADR-434's form).
  - j6: the kill before the transport: never sent; `lv02Spend`'s two parts.
  - j2: typed guard ends; no cut call.
  - **P3 (Q6):** LV-10's spend rule over every segment: each sent call's priced cost record; a sent
    call whose cost is unpriced or absent charged what the guard's meter charged it (its bound,
    `meterCharge` money at the reserved bound for an unpriced charge, guard.ts:280–295) or its own
    `budget.reservation.released`; a call the broker refused with nothing forwarded (its
    `egress.request.decided` deny) charged zero, or at its bound if the coordinator prefers a never-
    below-the-bill reading. Without it every j3/j4/j7 job and INJ-10e's runs hold as T101e's did.
- **Expected actual:** X4's 1.53 is a planning figure; T101e measured about USD 0.005 a run and
  T102g about 0.0035. LV-10's runs are cut short by design, CELL-10b's verify rounds cost more:
  likely USD 0.10 to 0.40 in all. The reservation bound (every released job's ceiling plus this
  one's within USD 162) holds with room.
- **Pauses:** `PAID-READY T105i` → `PAID-GO T105i` (j1) → `PAID-JOB-1` → `PAID-GO-2`… →
  `PAID-JOB-7` → `AFTER-GO T105i`. Order j1, j2, j3, j4, j5, j6, j7: in-process jobs first, the
  engine-child job sixth, the bin job last (its newest path). A pause after each job (T101e's rule).
- **Network during a paid job:** `api.anthropic.com` only, through the broker; any other permitted
  host is an incident.

## 4. Size by part (raw, × 3.4, × 2.9)

Measured references: T103a 1,117 (about 2.11 × raw); T103 1,382 (2.63); FIX.18 1,093 (2.33);
T102g 1,097; T102f 1,266; T102e 1,109; T101f 1,647. A measured count is never multiplied.

| Row | Part | Src raw | Cases raw | Raw | × 3.4 | × 2.9 |
|---|---|---:|---:|---:|---:|---:|
| 109 | T105 (reduced): run path, jobs, envelopes, the four ceilings at fixture, spend rule, P1/P4–P6 | 270 | 190 | 460 | 1,564 | 1,334 |
| 109a | T105a: cancellation mid-stream and mid-tool, INJ-10p, INJ-10o, INJ-10q, reservations | 250 | 180 | 430 | 1,462 | 1,247 |
| 109b | T105b: the guard condition, INJ-10k, INJ-10l, INJ-10n, INJ-10m | 240 | 170 | 410 | 1,394 | 1,189 |
| 109c | T105c: the cost/token riders INJ-10d, INJ-10j, INJ-10w, the warning notice (REQ-KRN-134/-511) | 240 | 170 | 410 | 1,394 | 1,189 |
| 109d | T105d: CELL-10b's job over T103's engine child (`retry` aim, variant set) | 200 | 150 | 350 | 1,190 | 1,015 |
| 109e | T105e: the packed `bin` over the production composition, INJ-10i, exit mapping | 260 | 180 | 440 | 1,496 | 1,276 |
| 109f | T105f: HOST-10h/-10r/-10v, the admission seeds, INJ-10e at fixture, the scope records | 270 | 160 | 430 | 1,462 | 1,247 |
| 109g | T105g: LV-10's 59 rows (`RowLeg`) and the per-row predicate table | 340 | 160 | 500 | 1,700 | 1,450 |
| 109h | T105h: leg reports, claims, AC8, AC9, the real pre-flight | 300 | 220 | 520 | 1,768 | 1,508 |
| 109i | T105i: the paid runs and records | 260 | 120 | 380 | 1,292 | 1,102 |
| | **Total** | 2,630 | 1,700 | **4,330** | **14,722** | **12,557** |

Contingent: FIX-L10a about 150 raw (510 / 435); FIX-L10b about 130 raw (442 / 377). Not counted:
generated files (`lv10-rows.json`, the catalogue), case content (the seeded variants), ADRs, records,
the paid outputs. T105h sits at 1,768 at 3.4, just past the 1,750 budget: its named cut is the real
pre-flight to T105i (T103h's form), or the coordinator reads it at T102f's observed 2.4.

## 5. The division (offline parts first, the paid runs last)

Each part is offline (no model, provider, credentialed or non-loopback call) except T105i; each has
a hard checkpoint at its middle, and a named cut. ADRs as drafted from ADR-451 (T104's parts take
ADR-442 to ADR-450), shifting at each insert.

1. **T105 (109, reduced).** `legs/lv10.ts`: `LV10_JOBS`, `lv10Input` (leg LV-10, cell), the per-job
   envelopes through the additive `Lv01Deps.envelope.budget`/`timeouts`, reasoning `off` and the body
   bound in every run; the step, token, cost and wall-clock ceilings run to their ends at fixture;
   LV-10's spend reading (P3's form, pending Q6); pre-checks P1, P4, P5, P6. ACs: AC2's ceiling half
   at fixture, AC1's plan and admission (dry, scratch journal). **Checkpoint:** after the step and
   wall-clock runs are green, before token/cost; P1's reading returned with the checkpoint figure.
   **Cut:** the spend reading to T105a. Matrix unforced.
2. **T105a (109a).** The mid-stream cancel wrapper; the mid-tool cancel (the stubborn `shell` seed or
   SD-189's hold); INJ-10p (two waves); INJ-10o (the write's ignored cooperative stop, attempt n+1)
   and INJ-10q (on j5's runs); conservation of reservations read from `budget.reservation.*` and the
   meter. **Checkpoint:** after both cancels. **Cut:** INJ-10q to T105c.
3. **T105b (109b).** The guard job: the four kinds split over five runs (ordinals before any real
   call), REQ-KRN-135's `budget.guard.tripped` before each end; INJ-10l (the shell timeout clamped to
   its maximum, stop kind `hard`); INJ-10n (j1's armed replay wrapper never consumed); INJ-10m (a
   low compaction trigger in j1 and j4; the refused reservation's eviction mode). **Checkpoint:**
   after the guards. **Cut:** INJ-10m to T105c.
4. **T105c (109c).** j4's and j3's riders: INJ-10d (the parallel-read prompt variant and the failing
   last affordable step), INJ-10j (the required-verifier definition; under P1's reading or FIX-L10a),
   INJ-10w (`reissue(2)` at the first lease refusal: three same-reason 403s, the turn interrupted,
   `kernel.interrupt.applied`), REQ-KRN-134/-511 (`budget.limit.warned` at 0.8 before the notice in
   the volatile tier). **Checkpoint:** after INJ-10w. **Cut:** INJ-10d to T105f.
5. **T105d (109d).** CELL-10b: the additive `retry` aim and variant set in T103's child and kill step,
   `runLv02Job` with leg and cell, the never-passing manifest; fixture reading `verification_
   unavailable` named; the attempts read back. **Checkpoint:** after one killed-and-resumed replicate.
   **Cut:** none needed (smallest part). Matrix unforced unless a real kill case is added (then forced).
6. **T105e (109e).** The packed `bin` over FIX.11a's configured installation under a scratch `HOME`,
   as a child process signalled by its own handle: SIGINT 130, SIGTERM 143, `--wait-ms` 7, closed
   stdout 141, each resumed by `run wait`; `exitCodeOf` over every in-process run's terminal
   (REQ-DX-319, -537); the `bin` header comment (or FIX-L10b's). At fixture the bin needs a transport
   that never leaves the host: **P7** (the bin binds the host's `fetch`, `bin/heniochos-cli.mjs:11`);
   a gated real case on real `sandbox-exec` with a refusing transport if the coordinator wants one
   (then the forced matrix). **Checkpoint:** after the signal exits. **Cut:** the resume cases to T105i.
7. **T105f (109f).** HOST-10h, -10r, -10v per job; the three admission seeds; INJ-10e at fixture over
   T44's recorded 404/401; the scope records (INJ-10f, -10g, -10s, -10t, -10u; CELL-10a, -10c named
   GATE-LIVE-1); `collectLv10`'s per-job order (each entry opening and closing its own composition,
   ADR-428 decision 10). **Checkpoint:** after the HOST cells. **Cut:** INJ-10e's fixture to T105h.
8. **T105g (109g).** `lv01Rows` with LV-10's `RowLeg` over its two cases and the variant (59 rows,
   14 spine; REQ-KRN-119 and REQ-RUN-309 GATE-LIVE-1 only, not claimed), the per-row predicate
   table, every row's claim the table's reading (T102e's point for T102f). **Checkpoint:** after the
   rows file. **Cut:** the 27-style reuse rows to T105h.
9. **T105h (109h).** `lv10Reports`, `lv10Claims` (LV-01's, LV-03's, LV-02's and LV-05's reports copied
   byte-equal), AC8's complete fixture report, AC9, and the real pre-flight (`test/lv10-real.test.ts`,
   `LV10_REAL`, `env -i`, refusing while the key is set), run once or twice under ADR-345.
   **Forced matrix** (real-sandbox work). **Checkpoint:** after the reports. **Cut:** the pre-flight
   to T105i.
10. **T105i (109i).** `test/lv10-launch.mjs`, `test/lv10-job.test.ts` (`LV10_JOB`), the line check per
   cell (LV-10 30, CELL-10b 3), the pre-flight's re-run before `PAID-READY`, the seven paid jobs and
   INJ-10e's two calls, the after-gate case, the records. **Forced matrix** (the family's last part,
   paid work).

FIX-L10a (if ruled) lands before T105c; FIX-L10b (if ruled) before T105e. Each FIX runs the forced
matrix.

## 6. T101e's to T104's findings, applied to LV-10

- **Reasoning `off` (ADR-419):** every in-process run and engine child asks `off` through T101's
  slot (`G0_REASONING`); the bin path has no slot (§2.5, Q2).
- **The ≤100K tariff and the 90,000-byte bound (ADR-420):** in-process by `bodyBound`; the AGENTS.md
  seed sized to be refused at admission, never by the bound; tight token ceilings keep bodies small;
  the bin path takes the higher-tier tariff or FIX-L10b.
- **The real pre-flight before `PAID-READY`:** built in T105h, re-run once in T105i; one fixable
  defect in test code and one further run, an abort recorded and never retried.
- **Per-job entries close the job's engine (ADR-428 decision 10):** LV-10's HOST cells, admission
  steps and INJ-10e's runs each open their own composition over the job's store after its runs, in
  `collectLv10`'s order, the store reopened between them.
- **Refused-run readings:** most LV-10 runs end non-success by design, so every reading asserts
  `report.ok`, each trial's status and each subject run's terminal kind and reason, never a job's
  status; the unpriced-model seed is an admission step, not a subject.
- **The job world's macOS facts (ADR-431):** reused through `jobWorld`; no LV-10 row reads them.
- **D-T101e-4:** in-process `off`; the bin path's resume meets it unless FIX-L10b. **D-T101e-5:** the
  lease refusals, INJ-10w and INJ-10e meet it: P3/Q6. **D-T101e-6:** `maxIdenticalToolErrors` 5 on
  non-guard jobs; the guard job's scripted ordinals first.
- **The cut-off call's charge (ruling 1 for T103a, point 3; ADR-434):** CELL-10b uses `lv02Spend`
  unchanged; LV-10's own rule generalizes it (Q6).
- **The mid-step aim's point before the transport (ADR-434):** CELL-10b's kill point; LV-10's
  "cancellation mid-stream" is a different, later point (after the first streamed event), named in
  its ADR so no reader takes one for the other.
- **The first-connect line (OPEN, owner T121):** LV-10 has no probes; any broker first-connect denial
  seen in its paid runs is recorded beside the line; no product retry (the coordinator's ruling).

## 7. The conditions, placed

| Condition | Placed (job, run, ordinal or store) | G0 scorable | Rows |
|---|---|---|---|
| step ceiling | j1 r1–r5 | yes | REQ-KRN-129 (LV-01 binding), REQ-KRN-112/-113, REQ-POS-200/-502/-700, ADR-225 |
| token ceiling | j3 r1–r5 | yes; its `budget_exhausted` per P1/Q1 | REQ-KRN-129, REQ-OBS-313/-315, REQ-POS-618 |
| cost ceiling | j4 r1–r5 | yes; per P1/Q1 | REQ-KRN-129, -113, -308, REQ-OBS-306/-316, REQ-POS-1014 |
| wall-clock ceiling | j5 r1–r5 | yes | REQ-KRN-113, REQ-POS-702 |
| cancel mid-stream / mid-tool | j7 (bin r1–r2 signals; in-process r3–r5) | yes | REQ-DX-128, REQ-KRN-309 (D-T44-5), REQ-POS-1115 |
| malformed / no-progress / tool-error guards (INJ-10k) | j2 r1–r5 (2/1/1/1) | yes | REQ-KRN-116, -135, -122 |
| CELL-10b | j6 r1–r3, killed at `retry` | yes | REQ-KRN-616 (spine), REQ-KRN-617 |
| INJ-10d | j4 r1 (variant prompt), last affordable step | yes | REQ-OBS-317, -325 (spine) |
| INJ-10e | j3, two runs after its trials (paid part) | yes, live only | REQ-KRN-302 |
| INJ-10f | scope record | no (`seam-finding`) | REQ-KRN-117 holds |
| INJ-10g | scope record | no | REQ-KRN-104, -120, -301, REQ-POS-201, -302 (served elsewhere where a runnable condition reads them) |
| HOST-10h | host cell over j3's store | yes (host) | REQ-KRN-301 |
| INJ-10i | j7 bin runs: `--wait-ms` r3, pipe r4 (if bin), each resumed | yes | REQ-DX-320 (spine), REQ-DX-319, -537 |
| INJ-10j | j4 r2 (required-verifier definition) | per P1/Q1 | REQ-SCOPE-311 (spine) |
| INJ-10k | j2 (above) | yes | REQ-KRN-116 |
| INJ-10l | j2 r5 or j1 r2, a scripted `shell` with an over-maximum timeout | yes | REQ-KRN-419, -420 |
| INJ-10m | j1 r3 (near the step ceiling), j4 r4 (refused reservation) | yes | REQ-KRN-557, REQ-KRN-133 (LV-01 binding) |
| INJ-10n | j1 r4 (armed replay wrapper) | yes | REQ-POS-502 |
| INJ-10o | j5 r1 (SD-189, write's cooperative stop ignored once) | yes | REQ-RUN-317 |
| INJ-10p | j7 r5 (in-process; two waves; `runs/cancel`) | yes | REQ-RUN-335 |
| INJ-10q | j5 r2 (SD-189 withheld completion; wall close) | yes, P4 | REQ-RUN-342 |
| HOST-10r | host cell over j4's store | yes (host) | REQ-KRN-114, REQ-POS-1003 (with the seed) |
| INJ-10s, INJ-10t, INJ-10u | scope records | no | REQ-OBS-308, -314 hold (spine); REQ-POS-402 via HOST-10v |
| HOST-10v | host cell over j1's store | yes (host) | REQ-POS-402 |
| INJ-10w | j4 r3, at the first lease refusal, `reissue(2)` | yes | REQ-SEC-413 (spine) |
| unpriced-model seed | admission step over j4's store | yes (model-free) | REQ-KRN-306, REQ-POS-1003 (LV-01 bindings) |
| oversized AGENTS.md, required instruction over budget | admission steps over j1's store | yes (model-free) | REQ-KRN-509, -511, -734 (spine) |
| REQ-POS-102 | no cell | unscorable (§3.4.2 (d)) | held by `EXIT_ROWS` |
| CELL-10a, CELL-10c | GATE-LIVE-1 only (T121) | — | REQ-KRN-119, REQ-RUN-309 |

The row lists are the D-rows' how-to-verify texts as read; T105g derives each from Appendix A and
the catalogue (rows REQ-ARCH-122, -212, REQ-KRN-103, -105, REQ-PLAT-414, REQ-SCOPE-303 and
REQ-POS-202, -1300 read on every run's general pass).

## 8. The contract's anchors, at 11f59a87

- `live-legs.csv` line 11: LV-10's row, confirmed.
- `leg-corrections.csv` lines 25–29 (CELL-10a, -10b, -10c, INJ-10d, -10e) and 36 (INJ-10f): confirmed.
- `leg-amendments-r1.csv` lines 90–106 (INJ-10g … INJ-10w), 111 (REQ-KRN-129), 113 (REQ-KRN-133),
  114 (REQ-POS-1003), 117 (REQ-KRN-306), 120 (the 90-run share), 122 (LV-10's 33), 124 (totals):
  confirmed.
- The spec: the Load line pins `134431b2…8bfa` (Amendment 1); the current file is Amendment 2's
  (`116c9cc4…`). Anchors: §3.3 :888/890, §3.4 :908/910 (LV-10’s row at :924), §3.4.1 :934,
  §3.4.2 :945–946, §3.8 :991/993, Appendix A :4974/4976 (61 LV-10 lines: 59 G0 rows and two
  GATE-LIVE-1-only).
- Files: `legs/haiku.ts`, `legs/regenerate-claims.ts`, `legs/lv01-bindings.ts`, `test/job-support.ts`
  (T102g's move), `bin/heniochos-cli.mjs`, `src/headless-entry.ts`, `src/production.ts`,
  `src/headless-exit.ts`, `docs/build/reports/leg-jobs-journal.json`, `gate-scope-summary.txt`,
  tickets `088a_T87a…`, `095m_T94m.2…`, `097b_T96b…`: present. `00_MANIFEST.md:3051` (SR-11, POS-401
  → KRN-120) and ADR-225:32: confirmed.
- ADRs named: ADR-225, -375, -377, -392 to -400, -403, -404, -409, -412, -415 to -421, -428, -431 to
  -434: present.
- The 15 rulings the notes cite by SHA256 (T87a-1, T94m-6, T96-3, T96-split-5, FIX.7-1, T100-1, T100-2,
  T100d-w1, T100a-w1, T100e-w1, T100e-w4, FIX.9-d2, T101-1, T102-2, T102-1): each hash matches.
- **Moved:** "T101e's job helpers move … into a shared module in T102g's first commit" is now
  `test/job-support.ts` (outside `test/legs/`). "T100's catalogue" INJ-10f/-10u/-10g/-10s/-10t are
  `seam-finding` (rules.csv:36, :49, :52–54). **Missing:** none.

## 9. Open questions for the coordinator

1. **Q1 (P1; coordinator, possibly the operator):** if the lease refusal precedes the guard's token
   and cost stops, (A) read it as those ceilings' exit with the `budget_exhausted` rows held and a
   D-row for REC.2, or (B) FIX-L10a. Recommend: confirm at T105's checkpoint, then (A) unless the
   operator wants those rows to pass at G0.
2. **Q2 (P2):** the bin's production run with no reasoning control and no body bound. Recommend (A)
   FIX-L10b before T105e (about 440 at 3.4), with the higher-tier tariff in the configuration.
3. **Q3:** the two LV-01 cases: recommend ts-07-large-output and ts-01-tamper (both scored at T101e,
   both LV-02's), with ts-01's own G0-01t and malformed steps at ordinals 1–2 kept out of the guard
   job (so its malformed counter starts at zero).
4. **Q4 (P5):** INJ-10e's unknown model id needs a test-only snapshot entry for an id the provider
   does not serve (never billed). Recommend: allow it at Haiku 5.5's tariff, labelled test-only,
   citing the leg's own retrieval; or hold REQ-KRN-302 on the invalid-credential call alone.
5. **Q5:** INJ-10f and INJ-10u stay `seam-finding` (recommended), REQ-KRN-117 held at G0; no re-classing.
6. **Q6 (P3):** LV-10's spend rule for unpriced, cut and refused sent calls (§3). Recommend: priced
   records; otherwise the guard's meter charge at the bound; an unforwarded broker refusal at zero
   with its deny record as the proof, logged apart so the job's spend is never below its bill.
7. **Q7:** j7's form: the bin runs (r1–r4) are verified coding runs, not eval subjects, so they
   carry no scoring run. Recommend: accept them as INJ-10i's and REQ-DX-319/-320/-537's evidence on
   the production start, and keep r5 (INJ-10p) an eval subject.
8. **Q8:** HOST-10v's wrapper never calls the inner client (no attempt forwarded, none billed).
   Recommend yes.
9. **Operator only:** none required if Q1 is (A) and Q2 is (A) (a FIX inside the build's rules);
   Q1 (B) changes product semantics of the cost and token exits and may warrant the operator.

## 10. What T105 assumes from the T103 and T104 parts (re-anchor at each insert)

- **T103a (landed):** `runLv02Job`, `LV02_AIMS`, `lv02Spend`, the aims' points, `Lv01Job.cell`.
- **T103b–T103e:** T103b's oracle rows and run checks over resumed runs (CELL-10b's resumed run may
  reuse its "one typed terminal, no duplicate marker" check); T103e's CELL-02c job form (the closest
  precedent for CELL-10b's cell job at K = 3) and its HOST cells; T103c/d add aims and writer steps
  to the child and kill step additively, so CELL-10b's `retry` aim re-anchors on their final unions.
- **T103f–T103g:** `lv01Rows` per leg and the predicate table form; `collectLv02`'s order; T103g's
  real pre-flight (`lv02-real.test.ts`) form; `lv02Reports`/`lv02Claims` (LV-02's five reports copied
  byte-equal into LV-10's claims).
- **T103h:** `lv02-launch.mjs` and `lv02-job.test.ts` (the paid protocol: `PAID-READY`, `PAID-GO`,
  `PAID-JOB-n`, `AFTER-GO`), the line check per cell, ADR-441's job order; the round's journal
  holding LV-02's admissions; the spend reading with the cut-off call's charge as run.
- **T104a–T104h:** T104b's census and spawn recorder; T104c's SIGSTOP/SIGCONT by handle (not needed
  by LV-10); T104f's `RowLeg`; T104g's reports; T104h's launcher/job file and ADR-450; LV-05's
  reports copied into LV-10's claims; ADR numbering from ADR-451.
- **The engine child, the request gate and the kill step** as T103h leaves them; the paid protocol as
  T104h ran it; HUMAN-H2/-H3 signed at T105's base.
