REANCHOR-DONE T104

Stamp 2026-12-26T16:48:34Z. Worktree `<worktree>`, HEAD `3fecec283ac16c64bd07a5f1b8108daf7aff87ad`, confirmed at the start and the end. START hash matched. Everything was read-only. The scratch directory was created, removed, and checked with `test ! -e`. Every reading below was read at the tip unless it is marked *inferred*.

Scope note (read): between `d1878650` and the tip, `git diff --stat -- packages/` changes only three places: `kernel` (FIX.20, version 0.13.1), `reference-agent/test/**` (T103a to T103h, FIX.19, FIX.20) and `sdk/test/composed-held-attempt.test.ts`. `egress`, `sdk/src`, `compose` and `sandbox` are byte-unchanged since the drafts were read.

**For the coordinator to rule (differs / absent). Nothing is absent.**
- **D1 (A16, ADR numbers):** ADR-442 is now FIX.20's (`docs/adr/ADR-442-a-verify-hold-no-input-answers-ends-the-run.md`). The next free ADR is **ADR-443**. Every drafted ADR-442 to ADR-450 shifts up by one, to ADR-443 to ADR-451. This includes:
  - `scope.md` :15, :49, :57, :109;
  - every part's contract and ledger lines;
  - C9's ADR-446 and ADR-447.
  
  T104's own 2026-12-25 note already says "ADR-443 on". (read)
- **D2 (T104's base, notes and dependencies):**
  - § 1's base "T103h's close" is now FIX.20's close, `3fecec28`. The LEDGER reads `chainTip` `stevenvitali/heniochos-spec1-fix-20`, `lastCompleted` FIX.20, `nextTicket` T104.
  - The contract holds **28** notes, not 27, so it will hold 29 after the division's note.
  - The 2026-12-25 note says "this ticket's insert names FIX.20 in its dependencies". Yet the contract's `Depends on` (:5) reads T101 only, and § 3's drafted note does not name FIX.20. (read)
- **D3 (A4 and P16):** the engine child takes no LV-05 request, backend, world, grants or echo key by parameter.
  - In the job path (`evaluate`), the request comes from `lv02Request(j.id, …)`, `ATTENDED` or `appr`'s shape (`test/lv02-engine.child.ts:805–813`).
  - The deps come from `fixtureDeps(job…)` (:692), the world from `jobWorld(input.root)` (:694), and the backend from `f.deps.sandbox`, or `own` on real (:735).
  - `Lv02Deps.input`/`.child` (`legs/lv02.ts:216–217`) carry only `Partial<EngineInput/EngineJob>`, and neither has a request member.
  
  C14 already plans this as T104c's additive input, so P16 reads "not by parameter" and routes to T104c. It is not a stop. (read)
- **D4 (check 6):** 20 lines in `rev-4/` (25 mentions) use FIX.19 or FIX.20 in the hypothetical sense. Both numbers are now landed tickets. The next free FIX number is FIX.21 (*inferred* from the manifest's rows).
- **D5 (A17, re-pricing):** two T103 parts measured above 3.4: T103g at 3.56 and T103h at 3.82. These are the analogues of T104g (evidence and pre-flight) and T104h (paid). *Inferred* projections at those rates:
  - T104g with T104f's cut: 500 raw × 3.56 ≈ 1,780.
  - T104h with T104g's cut: 490 raw × 3.82 ≈ 1,872.
  
  Both pass about 1,750, against rev-4's "no chained cut passes 1,750".
- **D6 (A15, qualification):** the "each ended" form still holds, but LV-02/3 ended `held` and its book entry has `isHeld: true`, so its USD 1.50 stays claimed (details in § 1).

**1. A1 to A17**

| # | reading | where (tip) |
|---|---|---|
| A1 | holds: start, resume, dial, load, writer and ask modes; message lines `ready`, `report`, `run`, `body`, `spent` and the rest | `lv02-engine.child.ts:238` `main`; `legs/lv02-kill.ts:61–91` |
| A2 | holds: `EngineInput.aim` is a union open to further aims (:72); `EngineJob` (:93–144); `bound` (:105); `aimed` | `lv02-engine.child.ts:116`; `lv02-kill.ts` |
| A3 | holds: `boundEngine` passes the eval via `createComposition` (`lv02-engine.child.ts:388–428`, :411–415), trials scored. *Inferred* for j4 (no kill): an aimless key runs the eval to its report with nothing killed (`lv02.ts:374`; `c02c: {}` :109). But `Lv02Key` is a closed union (:67) and `Lv02Job.leg` is LV-02 (:71), so j4 needs an additive key or its own runner (T104c) | as cited |
| A4 | **differs** (D3) | — |
| A5 | holds: `lv02Spend` / `Lv02Spend` | `legs/lv02.ts:158` / :147 (chain notes had :153/:142); the child's `spent` line `lv02-engine.child.ts:852` |
| A6 | holds in the job path: `reasoning: G0_REASONING`, and the slot's `bodyBound` | `lv02-engine.child.ts:757`; `legs/lv01.ts:353` |
| A7 | holds: `hostEntries`; `EntriesInput.hosts` (T103h) | `legs/lv02-cells.ts:629`; :592, :596–600 |
| A8 | holds: `RowLeg`, `lv01Rows`; `lv02Rows` | `lv01-rows.ts:38`, :44; `lv02-rows.ts:21` |
| A9 | holds: `lv02Reports` writes `LV-02-<job>.json` ×5 | `lv02-evidence.ts:361`; `docs/build/reports/lv02-g0/reports/` |
| A10 | holds: `lv02Claims`; `lv02-g0/` holds LV-01 ×3, LV-03 ×2, LV-02 ×5 and `claims.json` | `lv02-evidence.ts:585` |
| A11 | holds: `collectLv02` | `lv02-evidence.ts:238` |
| A12 | holds: `COMMAND` under `env -i` with `LV02_REAL`. FIX.19 changed the order reading to `takeoverOrder` | `lv02-real.test.ts:47–49`; :118–119; `lv02-conditions.ts:266` |
| A13 | holds: launcher, job file, `lineCheck`, `freshRoot` | `test/lv02-launch.mjs`; `test/lv02-job.test.ts`; :163; :197 |
| A14 | holds: all seven words are in T103h's contract (`RERUN-REQUEST` at :249). The run ledger uses all but `RERUN-REQUEST` and `HUMAN-H7` (no re-run happened) | `107h_T103h__g0-paid-runs.md` |
| A15 | holds with qualification (below) | journal |
| A16 | **differs** (D1) | — |
| A17 | see the table below | — |

**A15, the journal** (read only): 26 events, 13 admissions, 13 ends; one release, `GATE-LIVE-0` USD 27.00 (`release-g0`).
- **LV-01/1 to /6:**
  - /1, /2 and /3 ended `held` (`reservation_held`), but their book entries read `isHeld: false` (spent 0, 0 and 0.0147271).
  - /4, /5 and /6 ended `completed`.
  - The re-runs (/2, /3, /6: 9 runs) use up LV-01's allowance of 9.
- **LV-03/1 and /2:** both `completed`.
- **LV-02/1, /2, /4, /5:** all `completed`. LV-02/5's cell is `CELL-02c`.
- **LV-02/3:** ended **`held`**: `reservation_held` at `["trial",5,"call",1]`, spent 0.0342112. Its book entry reads **`isHeld: true`**, so it claims its USD 1.50 reservation (testkit `src/jobs.ts:224–226`) and is not reconciled.
- **Totals:** claimed ≈ USD 1.6519, remaining ≈ USD 25.348. That covers LV-05's 6.00.

"LV-01's six, LV-03's two and LV-02's five admissions, each ended" is still right for the count and for `legChecks`: ended means not busy (`jobs.ts:231–235`). If the fixture is meant to mirror the book's claim, it should write LV-02/3 ended `held` with `isHeld` true (*inferred*).

The admitted events also carry the governing pre-registration (`2026-12-16T07:44:54Z`, cases ts-01, ts-07, ts-06; ts-09 not listed). `admitLegJob` does not check the case list (`jobs.ts:285–322`), and no reading compares a job's case against that list (grep), so C12 holds. `out/t101/STOP-PAID` is present (`test -e`).

**A17, measured counts and rates** (measured ÷ the contract's raw total):

| part | measured | raw | rate |
|---|---:|---:|---:|
| T103 | 1,382 | 525 | 2.63 |
| FIX.18 | 1,093 | 470 | 2.33 |
| T103a | 1,117 | 530 | 2.11 |
| T103b | 1,105 | 450 | 2.46 |
| T103c | 928 | 405 | 2.29 |
| T103d | 1,176 | 440 | 2.67 |
| T103e | 1,277 | 490 | 2.61 |
| T103f | 1,261 | 485 | 2.60 |
| T103g | 1,422 (1,428 with removed lines) | 400 | **3.56** |
| FIX.19 | 213 (227 with removed lines) | 105 | 2.03 |
| T103h | +1,451 / −21 | 380 | **3.82** |
| FIX.20 | 167 | 111 | 1.50 (1.24 against its ledger's 135) |

The counting rules differ: T103g counts added lines only, while FIX.18 and FIX.20 count added plus removed. BUILD_INDEX rows carry no counts, so these come from each `runs/<ID>.md` Size line.

**2. File:line anchors in `scope.md`**
- **Moved** (all in `reference-agent` `legs/lv01.ts`, from T103a's `cell` field and T103c's `overlay` field, +2 and +4 lines):

  | name | draft | tip |
  |---|---:|---:|
  | `Lv01Request.presets` | :151 | :153 |
  | `Lv01Request.verification` | :157 | :159 |
  | `lv01Run` | :334 | :338 |
  | placement's presets | :357, :361 | :361, :365 |
  | `hostPolicy` | :391 | :396 |
  | `lv01Input` | :574 | :579 |
  | `runLv01Job` | :594 | :599 |
  | `bodyBound` | :287 | :291 |
  | P6's slot | :348–351 | :352–355 |
  | `injected.wrap` (C14) | :351 | :355 |

  `lv01Input` now reads `cell: job.cell ?? job.leg` (:582), which is compatible with `lv05Input`.
- **Moved (P16):** `lv02-engine.child.ts:194` is now :275 in plain start mode, and the job path's `base` (j4's path) is :735.
- **Holds** in `reference-agent`:
  - `legs/lv03.ts` :69, :72, :96, :102;
  - `legs/lv03-world.ts` :74, :147;
  - `legs/jobs.ts` :59, :285, :289–316;
  - `legs/evidence.ts:117`;
  - `test/job-support.ts` :65, :247;
  - `legs/dry-run.ts` :96, :299;
  - `test/fixtures/denial.mjs:84`;
  - `test/flow-support.ts:98–100` (`createComposition: create` overrides `more`, :100);
  - `test/install-summary.test.ts:73`;
  - `src/index.ts:41–42`;
  - `legs/driver.ts:75`;
  - `MAX_BODY_BYTES = 90_000` (`lv01.ts:289`);
  - `SEEDED_MATERIAL["INJ-05l"]` `.env` (`cases/case-set.ts:135`).
- **Holds** in `egress`:
  - `presets.ts` :29, :59–79 (`/{name}` :69), :95–100, :104–111;
  - `client.ts` :441 (`pid`), :524 (`routeEnvironment`), :940 (`mint`). The route name `PRESET_NPM_REGISTRY` comes from `authority` `compile.ts:303` `preset:${id}`;
  - `broker.ts` :28, :389–392, :532–533, :535–575, :580 (the comment; the gate call is :581), :677–679, :758–780 (`default_deny` is consulted before the dial at :778).
- **Holds** in `sdk`, `compose` and `sandbox`:
  - `sdk` `sidecar.ts` :14, :87; `live.ts` :280, :301, :308–318, :346; `run-broker.ts` :447, :453, :730 (the refusal itself is at :457–461, as the 16:58:29Z line cites it); `composed-engine.ts:947–972`;
  - `compose` `resolve.ts:315–318`, `secrets.ts:46`;
  - `sandbox` `macos/environment.ts` :48–56, :136.

**3. T104's contract:** 28 `> Amended` notes now, against 27 at `d1878650`. One note was added, at `bc12eba8`:
- **2026-12-25 (FIX.20's):** a verify hold that no input answers now ends `failed/verification_unavailable` (instrument, `verification_held`).
  - T104's insert names FIX.20 in its dependencies, and its ADRs shift (ADR-443 on).
  - Two paths remain open: a model error before any usage ends the run `budget_unpriced`, and a `max_tokens` stop with no tool calls draws an HTTP 400 from Haiku.
  - Each is item 7's job that fails or holds; a re-run happens only by `RERUN-REQUEST`.

**4. LEDGER and DEFERRALS lines**
- The 2026-12-22T16:58:29Z line is still **OPEN**, owner REC.2 (LEDGER:116).
- The 2026-12-14 injection-seam line is **OPEN**, with only its F2 half closed by FIX.7 (:85, :86).
- The 2026-12-15 "at most 114 of 118" line is **OPEN**, owner GATE-G1's readout and REC.2 (:92). T103h's claims also read 114/118.
- D-T69-3 is **OPEN**, owner T104 then T121, unchanged since `d1878650`. None of the 21 kind-V rows for T104, and not D-T101a-1, changed. No D-T104 row exists.
- **No open OPEN FINDINGS line is owned by T104, a T104 part or LV-05.** The 2026-12-11 and 2026-12-15 lines that name LV-05 are closed (:81 by FIX.5, :102 by FIX.9). Lines that bear on T104's parts, with their owners:
  - :153, 2026-12-25T23:35:09Z, owner T105: a NOTE that names T104h's paid trials (a model error before usage ends `budget_unpriced`).
  - :152, REC.2: a request that still ends with the assistant's reply.
  - The 2026-12-23T21:28:43Z lost-lease line, REC.2. *Inferred* to bear on INJ-05m and P13.
  - :148, owner T121: the first-connect NOTE.

**5. What FIX.19 and FIX.20 change**
- **FIX.19** (`b16f51e8`, test code only):
  - `withSources` is now exported (`lv02-engine.child.ts:437`). It forwards every argument to `setup` and `resume`, and keeps the real backend's own `resume`. `reattach` applies off the real path only (:744–745).
  - `takeoverOrder` (`lv02-conditions.ts:266`) feeds the pre-flight's order (A12, the form T104g's pre-flight copies).
  - It does not touch A4 to A6.
  - For P16 and T104c (*inferred*): j4 on ts-07 has no `edit`/`reattach`, so `sourced` is unset and a substituted backend is the `base` directly. Any wrapper a T104 part puts over a provider's `setup` must forward every argument: the real backend reads `request.profile` (`sandbox/src/macos/backend.ts:1033`).
  - Its "half B" (a setup refused after the header leaves the run unended; D-T94e-1 (5), REC.2) is the same class as P9's stall, so every wait needs its own bound.
- **FIX.20** (`ca715dd9`; `kernel.ts:2261`, :2307, :2367–2368):
  - It changes no `reference-agent` child code. Only INJ-02t's expectation changed (`lv02-conditions.test.ts:221–245`), plus `sdk`'s held-attempt case.
  - AC5 (*inferred*): j1 to j3 have no kills, so no hold is expected. A test command that times out unacknowledged now ends `failed/verification_unavailable/instrument/verification_held`, which AC5's per-trial reading must take as not scorable, not as a subject failure.
  - T104h: the verify-hold path no longer makes `continue` turns, so no prefill 400 comes from it. The `max_tokens`-with-no-tool-calls path (:152) remains, and j1 and j4 run ts-07-large-output (*inferred* risk; not seen in LV-01's or LV-02's ts-07 jobs).
  - P16 and A2 to A6: unchanged.

**6. Hypothetical FIX.19 / FIX.20 mentions in `rev-4/`** (rename these; there are no uses in the landed sense):
- `T104/scope.md` :23 (FIX.20), :27 (FIX.19).
- `T104d/108d_T104d__host-steps.md` :18 (×2, including `108d_FIX.19__…`), :44, :58 (FIX.19).
- `T104d/ledger-lines.md` :14, :20, :45, :53 (FIX.19).
- `T104e/108e_T104e__broker-kill-and-custody.md` :18 (×2, including `108e_FIX.20__…`), :21, :42, :55, :94 (FIX.20).
- `T104e/ledger-lines.md` :50 (FIX.20).
- `notes.md` :25 (both), :238 (FIX.20), :241 (both), :242 (FIX.19 ×2), :243 (FIX.20 ×2, FIX.19 ×1).

**7. Other points in § 1 that no longer hold or need care**
- D2's base and note count (above).
- P5's and P9's hypothetical FIX names, and ADR-442 at § 1 :15, :49, :57.
- Deliverable 6's "builds on" list stops at ADR-432. ADR-441 (the journal's continuation, decision 11's paid-job rules for T104 to T107) and ADR-442 are now relevant (*inferred*).
- P16's "a line once a model request has been sent" already exists: the job path's `{t:"body"}` per transport call (`lv02-engine.child.ts:704`) and the gate's `request` (`legs/lv02-gate.ts:103`). C14's planned `sent` line may be redundant; that is T104c's to read (*inferred*).
- T104e's broker kill with a model call in flight may read `failed/budget_unpriced` (the :153 family) (*inferred*).
