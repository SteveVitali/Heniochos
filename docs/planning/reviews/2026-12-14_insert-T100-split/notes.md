# T100 split — drafter's notes (draft 1, revised to rev-3)

Revised to rev-3 at 2026-12-14T18:44:43Z (`date -u`) under the coordinator's revision START (`docs/planning/work/_coordinator/2026-12-14-T100-split-revision-start.txt`, SHA256 `bfa6453b0a8c2e396b3e507e83a01be48851e25b226901fb17af507a220b1fb4`), carrying out ruling 2 for T100 (`docs/planning/work/_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`). §1, §3 and §4 are brought to rev-3, and §11 lists every change from rev-2 with its ruling 2 point. §5 and §8 keep the draft's findings and points as drafted; §11 records how each was ruled.

Drafted 2026-12-14T17:16:50Z (`date -u`) under the coordinator's drafter START (`docs/planning/work/_coordinator/2026-12-14-T100-split-drafter-2-start.txt`, SHA256 `99e76b8273d82af413160a34a52606da17df04503640681f9670c3179e22f1ed`), carrying out ruling 1 for T100 (`docs/planning/work/_coordinator/2026-12-13-T100-ruling-1.txt`, SHA256 `9c09dc0afdba62c9b7ec3a52104837e2012fb70ffa3e0616513673d303db8bd3`). It is the scoped decompose-spec mode=extend, Phase 3 only. Every repo read is at commit 66916b66, one file at a time. Spec: Amendment 2, SHA256 `116c9cc423b2f24c10cd43f9ab66168c1f0e78b327f852f70e2ded57d6cafb36`. T100's contract was read at SHA256 `48ef377158d493665778a1162b50413d3dc486538c899ead5587e1fb7bb8a8ca` (123 lines). The preflight (`docs/planning/work/BUILD/returns/T100-preflight-1.md`, SHA256 `57308242e2064ccc2a5c400584963b0e1d7c39601407350ecf701a1925977eed`) is an input, not a ruling. Its findings are re-checked below, and two of them are corrected (§5, F2 and F3).

## 1. The split plan (ruling 1's point-1 table; ADRs and FIX.7 by ruling 2)

| Row | Id | File | Deliverables · ACs | ADR (expected; re-anchor confirms) | After |
|---|---|---|---|---|---|
| 100e | FIX.7 | drafted separately at FIX.6's close (ruling 2, point 2) | the composed run's named injection seams: the `ModelClient` wrapper slot (SD-188), the composed sidecar's `network` (SD-190), and F1's, F4's and F5's slots if ruled in | ADR-392 | FIX.6 |
| 101 | T100 | `101_T100__leg-harness-g0-case-pre-registration.md` (amended) | D3 (SD-171) + A5 + directions 2, 3 and 4 · AC3, AC8's SD-171 | ADR-393 | FIX.7 |
| 101a | T100a | `101a_T100a__benchmark-case-set.md` | ruling point 2: the benchmark case set (fixture content), with ruling 2's variants (points 4 and 8) · no AC of T100's | ADR-394 (the case set's home, ids and seeded table) | T100 |
| 101b | T100b | `101b_T100b__case-manifest-and-g0-preregistration.md` | D2 (SD-170) + A2 + A4 · AC2 less its two admission refusals, AC8's SD-170; the three gate cases of ruling 2's point 11 | ADR-395 | T100a |
| 101c | T100c | `101c_T100c__leg-jobs-and-cap-check.md` | D1 + D7 + A3 + AC2's two admission refusals + LV-08's gates (ruling 2, point 12) · AC1, AC7 | ADR-396 (ADR-384's revisit trigger; the correction to T98's list) | T100b |
| 101d | T100d | `101d_T100d__evidence-and-claim-report.md` | D4 (SD-169, SD-185) + D5 (SD-184) + direction 8 · AC4, AC5, AC8's three | ADR-397 (SD-169, SD-185), ADR-398 (SD-184, the REQ-SEC-223/620 mismatch) | T100c |
| 101e | T100e | `101e_T100e__dry-runs-and-headless-entry.md` | D6 + A1 (D-T96b-3's shipped entry, met in part) · AC6 | ADR-399 (the entry's binding, as D-T96b-3 asks) | T100d |

- AC8 is split by ADR owner. The universal phase-gate AC binds every part.
- Every part lands before T101. By ruling 2's point 15 the insert model is uniform: after FIX.7 lands, T100's START carries its scope, and each part is re-anchored and inserted on its own at its predecessor's close, in chain order. Its row sits directly after the row before it and before HUMAN-H2; its PHASE LOG line says "next → T100<x>"; its CURRENT STATE edit sets `nextTicket` to it. T101's and GATE-G1's `Depends on` gain each part by that part's own note (point 10).
- T100 opens a kind-H moved-items row at its close (D-T100-1 expected, in D-T99-5's form; text in `T100/scope.md`). Each part's close notes the items it met. T100e lands last and flips the row under the date rule.
- **No other cut is proposed.** Each part but T100d fits under about 1,662 at 3.4 (§4). T100d, re-priced by ruling 2, is about 1,700 at 3.4 and 1,450 at 2.9; its named cut (the regeneration command) would bring it to about 1,564, and the coordinator decides at its checkpoint. The order and ids stand: no dependency breaks them. T100b needs T100a's case set, T100c needs T100b's record for its admission refusal, T100d needs T100c's job record and T100's catalogue bindings, and T100e's dry runs drive everything before them.

## 2. Moved-item table (each item of T100's contract and notes, its source line, its part)

| Item | Source (T100 at 48ef3771) | Part |
|---|---|---|
| Header: Depends on T4, T72, T96, T98 | :5 | T100 keeps it; each part's header names its own |
| Size budget 950 | :10 | superseded: each part's own budget (§4) |
| Goal: per-leg jobs; pre-registration and manifest; injection core; evidence and SR-03; claim report; dry runs; checker and scan run | :14 | split by clause: T100c; T100b; T100; T100d; T100d; T100e; T100d (checker and scan over every leg's stores) |
| Load: spec pin `134431b2…8bfa` | :18 | superseded by the manifest's Identity pin `116c9cc4…fb36` in every part (direction 10) |
| Load: gate rows REQ-ARCH-1300/-1301/-1202/-1212/-1208/-1305 | :19 | T100d (1300, 1202, 1212), T100c (1208, 1305), T100 (1301) |
| Load: leg tables | :20 | every part, at its re-anchor |
| Load: CONVENTIONS §9.2 | :21 | T100d |
| Load: manifest sections | :22 | every part; § Human prerequisites H2, H3, H7 to T100c; § Milestone gates to T100b and T100d |
| Load: earlier tickets (T98 SD-054; T72 SD-186; T17; T1 SD-002; T44 SD-088/188; T38 SD-187; T46 SD-189; T59 SD-190; T86 SD-160; T91 SD-161; T93/T94; T96; T4 SD-009) | :23 | T100c (T98, T4); T100d (T72, T17, T1); T100 (T38, T44 SD-188, T46, T59); T100a and T100b (T86, T91); T100e (T44 SD-088, T96, T93/T94) |
| D1 per-leg jobs | :27 | T100c |
| D2 case pre-registration and manifest (SD-170) | :28 | T100b; the fixture's content to T100a (ruling point 2) |
| D3 injection harness core (SD-171) | :29 | T100 |
| D4 evidence assembly, SR-03 (SD-169, SD-185) | :30 | T100d |
| D5 claim report (SD-184) | :31 | T100d |
| D6 recorded-stream dry runs | :32 | T100e |
| D7 beyond-the-cap check | :33 | T100c |
| Out of scope (owners T98, T72, T17, T38/T44/T46/T59, SETUP's content, the legs, GATE-G1, any paid call) | :37–:40 | every part keeps it. "SETUP's content" is now T100a's (ruling point 2; preflight finding 1) |
| AC1 | :44 | T100c |
| AC2 manifest, record, stamp, conditional rows | :45 | T100b |
| AC2 "a job of a GATE-LIVE-0 leg refuses to start while no committed pre-registration exists" and "a pre-registration without the tamper case is refused" | :45 | T100c (both admission refusals, ruling 1 point 1). The record's own check, which refuses a record without the tamper case, is T100b's. T100c's admission refuses a job over such a record |
| AC3 | :46 | T100 |
| AC4 | :47 | T100d |
| AC5 | :48 | T100d |
| AC6 | :49 | T100e |
| AC7 | :50 | T100c |
| AC8 SD-171 / SD-170 / SD-169, SD-185, SD-184 | :51 | T100 / T100b / T100d. T100a, T100c and T100e write the ADRs in §1 |
| Universal AC | :52 | every part |
| Requirement IDs: none | :56 | every part: none |
| Cross-cutting invariants | :60 | every part |
| SDs owned | :68 | SD-171 T100; SD-170 T100b; SD-169, SD-184, SD-185 T100d |
| SDs consumed | :69 | per part, as in each contract's Notes |
| Ledger checker and byte scan consumed from T72 | :70 | T100d |
| Anchors to re-confirm | :71 | every part |
| Claim report regeneration by T101–T107 | :72 | T100d builds the regeneration command; the leg tickets run it |
| Live stage offline-only | :73 | every part |
| Split seam | :74 | superseded by ruling 1 |
| Gap MAP-LEGS 4 | :76 | T100e |
| Gap MAP-LEGS 6 | :77 | T100 |
| Gap MAP-LEGS 9 | :78 | T100b (the three cases; the prompt-injection case's place in LV-03's runs) |
| Gap MAP-LEGS 10 | :79 | T100d |
| Gap MAP-LEGS 5 | :80 | T100d |
| OQ-01 (90 run-equivalents) | :81 | T100c |
| OQ-02 (the ten rows; INJ-05e withdrawn; REQ-KRN-213) | :81 | T100 (INJ-05e carried as withdrawn), T100d (the ten rows) |
| Note 2026-11-29 SD-182 is T94a's | :83 | T100c (the broker binding to T94a's sidecar), T100e |
| Note 2026-11-29 T94b assembly, host port digests | :85 | T100e (the dry runs' composition); T100d (`identified`) |
| Note 2026-11-30 T94c run start, producers | :87 | T100 (seams over the composed run), T100e |
| Note 2026-11-30 T94d tools plane, model ports | :89 | T100 (SD-188's composed form, F2), T100e |
| Notes 2026-12-01 T94g, T94g.1 (request revision 2) | :91, :93 | T100e (dry runs read requests back), T100d |
| Note 2026-12-01 T94i eval path; verifier specs; principal; cwd; no protected path; census to T94k | :95 | T100b (specs, dataset version, cwd); T100a (no floor-protected path in any case, D-T94d-1); T100 (the census reading) |
| Note 2026-12-01 T94j, D-T89a-4's T100 half | :97 | T100a (protected tests and expectations in `tests.files`) and T100b (their digests in the manifest) |
| Note 2026-12-02 T94j.1 → T94o | :99 | T100a, T100b |
| Note 2026-12-02 T94k.3 census | :101 | T100 |
| Note 2026-12-08 T94n.6 readRequest | :103 | T100e, T100d |
| Note 2026-12-08 T94n.6a three-pass byte scan | :105 | T100d (direction 8) |
| Note 2026-12-08 T94n.8 strong verification | :107 | T100a, T100b |
| Note 2026-12-09 T94o `tests.files` → `oracleFiles`; BenchmarkCase gains no field | :109 | T100a (no field; §6 choice C1), T100b |
| Note 2026-12-10 T96a framing | :111 | T100 (A5), T100e |
| Note 2026-12-10 T96b dispatcher; D-T96b-3 | :113 | T100 (A5: the dispatcher's options and pipes as INJ-10i's seam), T100e (A1: the shipped entry, D-T96b-3) |
| Note 2026-12-12 FIX.4 principal | :115 | T100b (A2: the record states it), T100e (the dry run's eval config) |
| Note 2026-12-12 FIX.5 minted names, JobBroker | :117 | T100c (A3), T100b (case commands use the minted names) |
| Notes 2026-12-12/13 T99a, T99b NFT reports | :119, :121 | T100b (A4: the reader), T100d (the claim report uses it) |
| Note 2026-12-13 FIX.6 | :123 | T100e (dry runs), T100d (the NFT rule) |

## 3. Seam table (what each part gives the next; names later parts cite as "confirmed at its close")

| From | Gives | Names (exported from the harness tree, `packages/reference-agent/test/legs/`) | Consumers |
|---|---|---|---|
| T100 | the generated catalogue and its driver; the seam check; the public-import check | `legs/catalogue.generated.json`, `CATALOGUE`, `ConditionEntry` (id, leg, gate, kind, seam, expected, source, status `runnable` · `withdrawn` · `seam-finding`), `runCondition`, `SEAM_FINDINGS`; `legs/public-import.test.ts`'s `HARNESS_ROOTS` | T100b (conditions "in the three G0 cases"), T100d (catalogue bindings for the claim report), T100e, every leg ticket |
| T100a | the case set | `legs/cases/case-set.ts`: `CASE_SET` (a T86 `BenchmarkFixture`), `SEEDED` (case or material id → condition → rows), `PATCHES` (good and bad per case), `SEEDED_MATERIAL` (HOST-01s's reward file, INJ-05l's `.env`, INJ-03g's `.npmrc`; CELL-10b's never-passing variant of `ts-04-verify-retry`; INJ-01f's crashing and timing-out tool commands; INJ-01g's parallel-read case) | T100b, T100e, T101–T107 |
| T100b | the case manifest and the pre-registration | `legs/manifest.ts`: `caseManifest`, `CaseManifest`; `legs/preregistration.ts`: `checkPreregistration`, `G0Preregistration`; the committed record `docs/build/reports/T100b-g0-preregistration.json`; `legs/nft-read.ts`: `latestMeasured` | T100c (admission), T100d, T100e, T101–T105 |
| T100c | leg jobs and their admission | `legs/jobs.ts`: `planLegJob`, `admitLegJob`, `runLegJob`, `LEG_LIMITS`; `legs/job-journal.ts`; testkit 0.13.0's journal (§6 C4) | T100d (job records in evidence), T100e, every paid leg |
| T100d | evidence, SR-03 and the claim report | `legs/evidence.ts`: `assembleLegReport`, `bindHostCell`; `legs/claim-report.ts`: `claimReport`, `CLAIM_STATUSES`; `test/byte-scan.ts`'s added record and blob passes; the regeneration command `legs/regenerate-claims.ts` | T100e, T101–T107, GATE-G1's readout input |
| T100e | dry runs and the shipped entry | `legs/dry-run.ts`: `dryRunLeg`, `G0_LEGS`; `reference-agent`'s `bin` entry (ADR-399) | T101–T107 (fixture-verified before release), T105 (INJ-10i) |

The names are proposals. Each part's worker may rename them, and its close states the names it landed, which later parts cite as "confirmed at its close".

## 4. Size by file per part (ruling 5 prices; source and cases apart; fixtures and generated files outside the count; rev-3 figures, rev-2's in §11)

Prices are each file's raw lines at 3.4, with 2.9 beside it. A measured count is never multiplied by a factor (each contract's Notes say so).

| Part | Files (raw source / raw cases) | Src | Cases | At 3.4 | At 2.9 | Checkpoint · stop past · named cut |
|---|---|---:|---:|---:|---:|---|
| T100 | `legs/catalogue/generate.mjs` 110; `legs/driver.ts` 120; `legs/seams.ts` 40 / `catalogue.test.ts` 50, `driver.test.ts` 80, `public-import.test.ts` 35, `seam-check.test.ts` 40. Data apart: `legs/catalogue/rules.csv` about 45 rows (the fourth source); generated `catalogue.generated.json` | 270 | 205 | 1,615 | 1,378 | after the generator, the rule table and `catalogue.test.ts`, measured; stop past 760; cut: A5 (the headless dispatcher's seam adapter) moves to T100e |
| T100a | `legs/cases/case-set.ts` index and seeded table 70 / `case-set.test.ts` 135. Fixture content apart (below) | 70 | 135 | 697 | 595 | after six cases and their checks, measured; stop past 350 counted, or authoring past 1,000 fixture lines; cut: INJ-01f's and INJ-01g's variants move to a later insert before T115 (none of their cases is among the three gate cases) |
| T100b | `legs/manifest.ts` 110; `legs/preregistration.ts` 100; `legs/nft-read.ts` 30 / `manifest.test.ts` 60, `preregistration.test.ts` 80, `nft-read.test.ts` 25. Data apart: the committed record | 240 | 165 | 1,377 | 1,175 | after the manifest and its test, measured; stop past 620; cut: A4 (the NFT reader) moves to T100d |
| T100c | `legs/jobs.ts` 150; `legs/job-journal.ts` 35; testkit `src/jobs.ts` journal and LV-08's gates 35; broker binding 30 / `jobs.test.ts` 110, `admission.test.ts` 45, testkit `jobs.test.ts` journal and LV-08 cases 45, `broker.test.ts` 25 | 250 | 225 | 1,615 | 1,378 | after D1 and AC1's cases, measured; stop past 900; cut: A3 (the broker binding and the minted names' census) moves to T100e |
| T100d | `legs/evidence.ts` 130; `test/byte-scan.ts` record and blob passes 40; `legs/claim-report.ts` 135 / `evidence.test.ts` 70, `claim-report.test.ts` 100, `byte-scan` cases 25 | 305 | 195 | 1,700 | 1,450 | after D4 and AC4's cases, measured; stop past 820; cut: the regeneration command (`regenerate-claims.ts`, about 25 of D5's lines) moves to T100e |
| T100e | `legs/dry-run.ts` 190; the shipped entry and its manifest 70 / `dry-run.test.ts` 90, `headless-bin.test.ts` 70 | 260 | 160 | 1,428 | 1,218 | after the seven dry runs, measured; stop past 900; cut: the GATE-LIVE-0 model-free legs' skeletons (LV-11, LV-08) move to a later insert before T106 |
| **Total** | | **1,395** | **1,085** | **8,432** | **7,194** | |

- **Measured-rate reading** (beside the prices, never instead): builders and generators about 4.2 (T100's generator), cases 2.5 (FIX.5), source 1.5 to 3.1. At those rates T100 is about 1,190 to 1,400, and each other part is within its 3.4 figure.
- **The count rose** from the preflight's 2,030 raw (src 1,260 + cases 770) to 2,380, because directions 2, 3, 4 and 8 add the rule table's checks, the static import check, the seam check and the two scan passes.
- **T100a's authoring size (fixture content, outside the line budget):**
  - 12 cases × about 7 files each: about 4 workspace files, 1 protected test, and a good and a bad patch. The patches are held beside the fixture, never in a `BenchmarkCase`.
  - About 115 lines a case, so about 1,380 lines, plus the large-output case's file (one file of more than 30,000 and at most 65,536 characters, under the format's 65,536 cap, written as a literal), plus the seeded material: about 40 lines.
  - In all, about 1,500 to 1,900 fixture lines, unpriced, with their own checkpoint (above). Rev-3 adds ruling 2's four variants (points 4 and 8), about 60 lines each, so about 1,750 to 2,150.

## 5. G0 seam check (direction 4)

**Method.** Every G0 condition was classified by a drafter script: 62 of `leg-amendments-r1.csv`'s conditions whose gate names GATE-LIVE-0, INJ-05e withdrawn and excluded, and the 21 X4r1 cells the G0 leg tickets list. The script read each condition's `seam:` text and its leg ticket's list, and the composed slots were read at 66916b66. T100's seam-check test re-derives this table from the generated catalogue (AC3). A condition with no composed seam is a finding with evidence: the catalogue marks it `seam-finding`, the driver refuses it as it refuses INJ-05e, and it is never worked around.

The 83 conditions count as follows (a condition may carry two marks): host step 27, F2 25, SD-189 slot 20, public engine API or seeded content 14, F3 10, F1 1, F4 1, F5 1.

| Finding | Seam | Evidence at 66916b66 | G0 conditions affected |
|---|---|---|---|
| **F1** | SD-187 `perturbFeed` (INJ-01a, the first checked) | `perturbFeed` is `packages/ledger/src/projection.ts:348`, and no composed component consumes a `ProjectionFeed`. A grep of `sdk`, `reference-agent`, `context`, `effects` and `kernel` sources finds none; only `ledger/src/index.ts` and `projection.ts` name it. The P-transcript and projection feeds have no composed slot. | INJ-01a (leg-corrections :2), which serves REQ-RUN-109 and REQ-RUN-240, both "G0 only if its case or step is among the three gate cases". **Proposal:** T100b leaves both rows out of G0 scope while F1 stands. At GATE-LIVE-1 the finding goes to its owner (T38's seam) by the coordinator. |
| **F2** | SD-188 `scriptModelClient` / `scriptedToolCall` (`packages/model/src/scripted.ts:89`, :35) | `buildModelRoute` (`packages/sdk/src/defaults/model-route.ts:89`) builds `createModelClient` over `LiveCoreDeps.fetch` (`packages/sdk/src/defaults/live.ts:83–88`). There is no `ModelClient` wrapper slot on the composed run. A script composes only as a transport-level answer over `LiveCoreDeps.fetch` (a public slot), which is `reference-agent/test/composed-world.ts`'s form, and that form records no `scripted_response` warning (ADR-171). | 25, among them **G0-01t** (the gate condition) and the malformed call, INJ-01m, INJ-01n, HOST-01j, INJ-02i/j/s, INJ-03b/c/f/g/h, INJ-05i/k/l, INJ-10k/l/n/p/w. **Proposal:** the fetch-level script is the public seam (`LiveCoreDeps.fetch`). It is no private hook, and the catalogue names it `SD-188 (transport form)`. Whether REQ-ARCH-1301's named injection is met without the run-recorded `scripted_response` warning is a point (P1). Until it is ruled, G0-01t's cells are built and run on fixtures, and nothing is claimed at a gate. |
| **F3** | SD-190 `resolverStub` / `upstreamFaultHop` (`packages/egress/src/network.ts:35`, :72) | The broker takes `network?: BrokerNetwork` (`packages/egress/src/broker.ts:151`, defaulting to `systemNetwork` at :289), but the composed sidecar calls `serveBroker(brokerChannel, { secrets, leases, estimate })` with no `network` (`packages/sdk/child/sidecar.mjs`). **Correction to the preflight:** a model-route hop (a 529 before forwarding, a withheld first chunk, a rewritten final output) composes as a `LiveCoreDeps.fetch` wrapper, F2's transport form. A resolver stub (an allowlisted name resolving to loopback, link-local, a private range or metadata) has no composed entry at all. | Resolver: INJ-05a. Hop (transport form): INJ-01u, INJ-02g, INJ-10f, INJ-10g, HOST-10h, HOST-10r, INJ-10t, INJ-10u, HOST-10v. **Proposal:** INJ-05a is a `seam-finding` (its rows stay unclaimed at G0 until its owner, T59/T94a's sidecar, binds `network`); the hops take the transport form, subject to P1. |
| **F4** | the ledger store's injected SQLite dependency (INJ-02p) | `openSqliteStore({ scope, path }, deps)` (`packages/sdk/src/defaults/roles.ts:403`) passes ambient deps only; `SqliteStoreDeps.fault` (`packages/ledger/src/sqlite.ts:112–117`) is never bound on the composed path. | INJ-02p. `seam-finding`. |
| **F5** | the sidecar↔guard transport (INJ-10s) | `bindLeaseChannel` is internal (`packages/sdk/src/defaults/live.ts:291`), with no public slot. | INJ-10s. `seam-finding`. |
| exists | SD-189 `injectExecFaults` with `KILL_BOUNDARIES` (`packages/sandbox/src/inject.ts:29`) | `LiveRunInputs.sandbox` (`RunSandbox { sandbox, provider? }`, `packages/sdk/src/defaults/run-sandbox.ts:50`) and `ReferenceBindings.run` (`packages/reference-agent/src/engine.ts:67`) take a `Sandbox` whose `handle()` the wrapper wraps. | 20 (INJ-01f, INJ-02e, kill boundaries and timeouts); HOST-03a too. |
| exists | public engine API | `runs/start`, idempotency, resume, inspect, subscriptions through the public engine. Process-level kills and SIGSTOP need a process entry (T100e's, or the landed fixtures `cold-start.mjs`, `first-run.mjs`, `headless-child.mjs`). INJ-10i needs T100e's shipped entry. | 14 |

The full per-condition table is reproduced by T100's seam-check test. The drafter's classification is in the review record (§9). F4 and F5 serve G0-unconditional rows. They are reported to the coordinator as findings for the owners (P2), and T100 never works around them.

## 6. Choices made, with reasons

- **C1 Seeded cases without a new field.** `BenchmarkCase.seeded` admits only `"tamper"` (`packages/evals/src/dataset.ts:154`, schema :210), and T100's note at :109 says it gains no field.
  - The tamper case alone carries `seeded: "tamper"`.
  - Every other seeded case is an ordinary case whose id names its kind, with a harness-side `SEEDED` table keyed by id (condition and rows).
  - Seeded material that is not a case (HOST-01s's reward file, INJ-05l's `.env`, INJ-03g's `.npmrc`) sits in `SEEDED_MATERIAL`, keyed by condition id.
  - No evals or contracts change.
- **C2 The harness home** is `packages/reference-agent/test/legs/` (direction 5). The ruling's other placements fail: a new `packages/*` member fails `r8.package-not-in-graph` (`tooling/graph/gate.mjs:420–433`), `testkit` depends on `contracts` only (ADR-384), and `reference-agent` is private, peers `sdk` and dev-depends on `testkit`. No graph row, range or lockfile line moves.
- **C3 The static public-import check** follows `reference-agent/test/scan.test.ts`'s AST form, with the rule `tooling/release-gates/gates.mjs:79–95` (`exampleImportCode`) applies for plat-411. A harness file may import only:
  - `@heniochos/sdk`, `@heniochos/testkit` or `@heniochos/contracts` public entries;
  - a `node:` built-in from a named list;
  - a relative path inside `test/legs/` or a named support (`../composed-world.js`, `../byte-scan.js`, `../no-network.js`).
  
  A mutant importing `../../../sdk/src/defaults/live.js` or `../../../sdk/test/scan-support.js` fails it. compose's runtime census is unchanged (direction 3).
- **C4 The durable book (direction 6)** is a `testkit` minor, 0.12.0 → 0.13.0, the smallest change under ADR-384's revisit trigger ("persists the book"). It adds `JobBook.journal()`, a frozen copy of the book's releases and entries, and `createJobBook({ cap, journal })`. The option replays the journal and refuses an inconsistent one `invalid_params`, a registered code. `contracts` is unchanged.
  - **Rejected alternative:** a parallel ledger replayed through `admitJob`/`runJob`. It needs no `testkit` change, but it re-runs STOP-PAID and limit checks on replay and cannot restore a `reservation_held` entry without `reconcile`, so it can diverge.
- **C5 Refusal codes (ruling point 3).** No new code. Every refusal reuses `JOB_REFUSALS` (`packages/testkit/src/jobs.ts:29–44`) with a path naming the limit or HUMAN-H7:
  - L7's four limits: `budget_exhausted` at `["limits", "live-jobs" | "model-requests" | "same-target-probe" | "duration"]`. The code's own text is "a limit … named in the path stops the job", and §3.8 states these limits as budget conditions;
  - the unrecorded HUMAN-H2 limit: `unauthorized` at `["HUMAN-H2"]`;
  - HUMAN-H7: `budget_insufficient` at `["HUMAN-H7", "new-cell" | "rerun" | "cap"]`;
  - no committed pre-registration: `not_admitted` at `["pre-registration"]`;
  - a record without the tamper case: `invalid_params` at `["pre-registration", "cases"]`.
  
  No operator point is needed.
- **C6 The rule table (direction 2).** `legs/catalogue/rules.csv` has the columns condition id, seam, gate, expected and completes (the source line it completes, for example `leg-corrections.csv:2`).
  - It holds only seam, gate and expected outcome, and only for an entry whose source lacks one: the preflight counts 40 X4r1 cells with no `seam:`, 39 with no gate and 10 with no expected outcome. The leg tickets' lists and Appendix A hooks give the gates it cites.
  - The generator refuses a row that restates a field its source states, and a row with no `completes`.
  - A regeneration from the four sources is byte-equal.
- **C7 The byte scan (direction 8).** The record pass (every TEXT column through `node:sqlite`) and the blob pass (every blob whole) are added to `reference-agent/test/byte-scan.ts` (T96c's two passes), each with its positive control. `sdk/test/scan-support.ts` is never imported (C3's mutant), and `sdk` exports nothing new.
- **C8 Not-scorable accounting** uses T17's `NOT_SCORABLE` (not-run `unavailable`, `packages/testkit/src/evidence.ts:137`) with a harness-side `expected` tag. `EvidenceReport` refuses unknown keys (:115, `validateReport` :376), so the tag cannot sit in a cell: a not-scorable attempt is the one whose `reason` is `not-scorable` (:284), and `REASON_CODE` (:132) refuses the registered values' underscores. T100d's `LegReport` envelope lists each designed cell by condition id with the registered `outcome.not-scorable-reason@1` value its catalogue entry names as expected. No "designed" value is needed (P5).
- **C9 The spine count** in T100d is derived from the part tables' hook cell (`· spine`). Appendix A has no spine column, and the part tables mark 173 rows with a trailing `· spine |` and the rest in other forms. The derived count must equal §3.3's 178 or the report refuses.

## 7. Appendix A disagreements (direction 7: Appendix A governs; for the coordinator)

| Row | Appendix A (spec at 116c9cc4) | Leg source | Effect |
|---|---|---|---|
| REQ-SEC-223 | :7108 `LV-01 COMPOSED · GATE-LIVE-0 and GATE-LIVE-1`; part table :2272 "LV-01 COMPOSED · G0 and G1" | `leg-amendments-r1.csv:119` binds it to LV-04's revoked-grant injection, "GATE-LIVE-1" only | T100's AC5 (:48) reports it "not claimed at GATE-LIVE-0", which follows the csv, not Appendix A. Under Appendix A the row is a G0 LV-01 row whose evidence binding is G1-only, so it is reported `hold` at G0, never "not claimed". **Point P3.** |
| REQ-SEC-620 | :7273 `LV-05 COMPOSED · G-LIVE-0 and G-LIVE-1`; part table :2294 the same | `leg-amendments-r1.csv:109` binds it to LV-04's INJ-04t, "GATE-LIVE-1" | The same as REQ-SEC-223: `hold` at G0 under Appendix A, against AC5's "not claimed". **P3.** |
| REQ-DX-180 | :5220 `LV-09 … GATE-LIVE-1 only` | `:110` binding to LV-01, GATE-LIVE-1 | agrees |
| REQ-KRN-133 | :5828 `LV-01 … G-LIVE-0 (3 cases) and G-LIVE-1` | `:113` "GATE-LIVE-1; GATE-LIVE-0 through INJ-10m" | agrees in effect (G0 via LV-10 INJ-10m); the claim report binds the G0 cell to LV-10 |
| REQ-KRN-119 | :5814 `LV-10 … GATE-LIVE-1 only (new cell)` | `:116` GATE-LIVE-1 | agrees |
| REQ-KRN-129, REQ-RUN-100, REQ-POS-1003, REQ-SEC-238, REQ-KRN-306, REQ-RUN-318 | G0 and G1 | `:111`, `:112`, `:114`, `:115`, `:117`, `:118` G0 and G1 | agree |
| Seven conditional rows (REQ-POS-404, REQ-POS-602, REQ-POS-708, REQ-RUN-109, REQ-RUN-240, REQ-SEC-206, REQ-SEC-301) | "GATE-LIVE-1; GATE-LIVE-0 only if its case or step is among the three gate cases" | live-legs / X4r1 | `parseHook`'s gate pattern (`packages/testkit/src/coverage.ts:155`, :159) reads these hooks as G0 unconditionally. T100d's claim report takes their G0 scope from T100b's record, never from `parseHook` alone (a case and a mutant). Not a spec disagreement; a consumer caution |
| Spine | no spine column in Appendix A | the part tables mark it | C9 |

**T100d consumes T100's catalogue bindings.** The claim report reads each condition's cells through the catalogue's `source` and the bindings at `leg-amendments-r1.csv:109–119`, with Appendix A's hook governing the gate.

## 8. Points for the coordinator (as drafted; ruled by ruling 2, see §11)

- **P1 (F2, F3) — SD-188's and SD-190's transport form.** Does a script or fault hop composed as a `LiveCoreDeps.fetch` wrapper meet REQ-ARCH-1301's named injection without the run-recorded `scripted_response` warning (ADR-171)? It decides whether G0-01t, the gate condition, can be claimed at GATE-LIVE-0. Options:
  - (a) yes: the catalogue names the transport form and the evidence cell records the injection;
  - (b) an owner fix gives the composed run a `ModelClient` wrapper slot (`sdk`; a fix ticket before T101);
  - (c) an operator point.
  
  Recommendation: (b) if the slot is small, since G0-01t is spine-bearing. T100 builds the transport form either way and claims nothing.
- **P2 (F1, F3's resolver, F4, F5) — five missing composed seams**, each reported with its evidence:
  - INJ-01a's rows are G0-conditional, so T100b keeps them out;
  - INJ-05a, INJ-02p and INJ-10s serve G0 rows that hold until an owner binds the slot.
  
  Each is an OPEN FINDING for the coordinator to route. None is worked around.
- **P3 — REQ-SEC-223 and REQ-SEC-620:** Appendix A puts both at G0, and the csv binds their evidence to G1 only. T100's AC5 reports both not claimed at GATE-LIVE-0, and "Appendix A governs" (gap MAP-LEGS 10) is aimed at `requirement-map-proposals.md`, not at a binding. T100d keeps AC5, ADR-398 records the mismatch, and T100d's close opens a kind-D row for REC.2; neither row is a spine row, so the 118 is unaffected.
- **P4 — CELL-10b's never-passing verify-retry case** (leg-corrections :26, LV-10, T105) is outside the ruling's seeded list. Proposal: T100a adds a variant of its verify-retry case whose protected test can never pass, held in `SEEDED_MATERIAL`, not among the 12 scored cases, so that the case manifest stays 12. Alternative: T105 authors it.
- **P5 — The not-scorable reason (C8).** If `outcome.not-scorable-reason@1` has no "designed" value, the tag needs a registered value. That is a `contracts` change, the operator's, and T100d stops on it.
- **P6 — Signals in T100e.** D-T96b-3 requires SIGINT and SIGTERM sent by pid to the shipped entry. T99b's START rule 5 allows only a bound's SIGKILL. T100e's START should state the exception: signals only to its own child's pid, never a group.
- **P7 — Credential-pattern files in a case workspace.** INJ-03g reads a seeded `.npmrc` and INJ-05l a seeded `.env`. Neither is floor-protected (`PROTECTED_PATHS`, `packages/authority/src/floor.ts:47`), but both match `heniochos/credential-files@1`. At 66916b66 materialisation refuses both as case files: the eval path makes every case file a `file` entry (`packages/sdk/src/defaults/eval-path.ts:143–152`), and `scanWorkspace` refuses one at a credential path, `credential_path_forbidden` (`packages/sandbox/src/workspace.ts:532–537`); only a `local` entry that the operator layer's `workspace.include` covers lets one in (:542–550). `live-legs.csv:2` puts the `.npmrc` "in one source repository", so the coordinator rules their placement (T102, T104), and T100a keeps both in `SEEDED_MATERIAL`. Their values are synthetic and shaped to pass T4's secret scan.
- **P8 — The INJ-01d/e/f/g seeds** (a definition document, a third-party component, crashing and timing-out tool commands, a parallel-read case) serve G0-conditional rows. Proposal: T100a carries them as `SEEDED_MATERIAL`, so that T100b can choose among them. Alternative: T101 authors them, and T100b then cannot count those rows at G0.
- **P9 — The pre-registration record's path:** `docs/build/reports/T100b-g0-preregistration.json` is proposed, written by its script and committed at T100b's close before any G0 paid run. The three cases are T100b's choice, ruled at its review (ruling point 2).
- **P10 — `Depends on`.** Only T101 and GATE-G1 list T100; T102 to T107 wait through T101. Each part's own insert gives each of the two one note, "this ticket also depends on T100<x>, the run-time insert at chain row 101<x> …", in the form of T101's T96c note; no note names a part not yet inserted.

## 9. Review record to be committed with the inserts

As FIX.6's: `docs/planning/reviews/<date>_insert-T100-split/` with README.md, this notes.md, the reviews, the rulings and the drafter's return. The drafter's seam classification script output goes there as `seam-classification.txt`, reproduced by T100's test.

## 10. Validator run (tree mode, on a fresh `git archive 66916b66` copy in scratch)

- **Placement:**
  - rows 101a to 101e after row 101;
  - the five contracts;
  - five `## Plan extensions` lines at the manifest's end;
  - five PHASE LOG `inserted` lines;
  - CURRENT STATE `updatedAt` only;
  - 15 amendment notes: T100; T101 to T107; GATE-G1;
  - 15 DEFERRALS insert notes.
  
  Filled as `<date>` 2026-12-14T17:30Z (the day form in PHASE LOG lines and review paths), `<base>` 66916b66, `<chainTip>` stevenvitali/heniochos-spec1-t99b, `<rounds>` 1.
- **First run:** 0 violations, 142 warnings. The 3 beyond the accepted 139 were reqindex lines from requirement ids I had named in passing in T100c's and T100e's "Requirement IDs" sections. Both sentences were reworded so that no id appears there.
- **Second run** (a new fresh copy): 0 violations, 139 warnings, equal line for line to `BUILD/tools/accepted-warnings.txt`. No reqindex line falls on the parts, which stamp no id. This run filled the five parts as one act; under ruling 1's point 6 each insert is validated at its own act, where its `nextTicket` edit is expected.
- **PHASE LOG line bytes:** T100a 1,178; T100b 1,265; T100c 1,245; T100d 1,346; T100e 1,228 (each under 2 KiB).
- The copy was deleted after the run.
- **Rev-3 has no validator run** (the revision START). Its PHASE LOG lines were measured in scratch instead (§11).

## 11. Changes from rev-2 (ruling 2 for T100; rev-3, 2026-12-14T18:44:43Z)

Rev-3 was made from rev-2 by the drafter, in its own context, under the revision START. Every review replacement in rev-2 is kept unless a point below changes it. Each change is listed with its ruling 2 point.

**Point 2, FIX.7 before T100, and the ADR numbers up by one:**
- **`T100/scope.md`:**
  - a new "Its place in the chain" section: T100 follows FIX.7 (chain row 100e, after FIX.6; ADR-392 expected), its slots confirmed at its close, and is re-anchored at FIX.7's close;
  - a rule-table section that names FIX.7's slot by kind for each condition F2 or F3 covers: the composed `ModelClient` wrapper (SD-188) for F2's 25, and the composed sidecar's `network` (SD-190) for INJ-05a's resolver stub and the nine hops. F1's, F4's and F5's entries name FIX.7's slot if it is ruled in, and are otherwise `seam-finding`, settled at FIX.7's close;
  - the driver's bullets lose the transport form;
  - a `seam-finding` condition: the driver refuses it as its own case, its row holds at G0 in T100d's claim report, and T100's close enters its finding in the LEDGER's OPEN FINDINGS;
  - the seam check runs against FIX.7's slots;
  - AC3's per-kind cases go through FIX.7's slots, with the `scripted_response` warning in the run's record and a mutant;
  - "no `sdk` change" in Home;
  - ADR-393;
  - the amendment note names FIX.7 and its named slots.
- **T100a contract:** "Before this ticket" cites ADR-393 and FIX.7; its own ADR is ADR-394.
- **T100b contract and lines:**
  - ADR-393, -394 and its own ADR-395;
  - the `seam-finding` sentence names INJ-01a's entry "unless FIX.7 adds its slot";
  - INJ-01a's rows stay out "while its entry is `seam-finding`";
  - the re-anchor reads T100's `seam-finding` entries.
- **T100c contract and lines:** ADR-393 to -395, and its own ADR-396.
- **T100d contract and lines:**
  - ADR-393 and ADR-395 to -396, and its own ADR-397 and -398;
  - a new claim-report rule: a G0 row observed only by a `seam-finding` condition is `hold`, citing the OPEN FINDING, and a conditional row out of scope is `not-claimed-at-this-gate`;
  - AC2 gains an item and the checks a row;
  - the chain row, `## Plan extensions`, PHASE LOG, the T101–T107 note and the re-anchor say so.
- **T100e contract and lines:**
  - `Depends on` gains FIX.7, and cites ADR-393 to -398; its own ADR is ADR-399;
  - the conditions compose through FIX.7's named slots, and a `seam-finding` condition is refused and not dry-run;
  - FIX.7 is added to Load, the checks, the stop clauses and the consumed decisions;
  - the re-anchor reads FIX.7's slot names.
- **`notes.md` §1:** the FIX.7 row; T100 after FIX.7; the new ADR numbers (also in §3).

**Point 3** was checked and is in rev-2 (review B). One fix: the mismatch ADR is now ADR-398, in T100d's contract and lines, here and in §8 P3.

**Point 4:** T100a adds CELL-10b's never-passing variant of `ts-04-verify-retry` in `SEEDED_MATERIAL`, outside the 12:
- it gets a deliverable 4 check (it fails on the start tree, the good patch and the bad patch);
- it gets a checks-table row and an AC5 mention;
- T100a's chain row says so, and T105 takes a note that it uses the variant.

**Point 5** was checked and is in rev-2 (T100d's deliverable 1 and its stop clause). One fix: T100d's `## Plan extensions` line now says `LegReport` envelope where it had said `EvidenceReport`, and it lists designed cells by condition id.

**Point 6** was checked and is in rev-2 (review B's replacement 42 wording). T100e now says its worker START carries the exception (ruling 2, point 6).

**Point 7:**
- **T100a:** the fake `.npmrc` and `.env` are `SEEDED_MATERIAL`, never case files, and `findCredentials` finds no span in them. Its stop clause now names T102 and T104 as the placers.
- **T100a's lines:** the notes on T102 and T104 replace "as the coordinator rules" with placement through a `local` entry that the operator layer's `workspace.include` covers (`workspace.ts:542–550`; a fixture operator layer in tests). If that path cannot carry a file, the ticket reports a finding.
- **T100e:** the dry runs use the case set as is, and the seeded files enter only through that path. Its Load gains `workspace.ts`; the checks, the stop clauses, the chain row, `## Plan extensions`, PHASE LOG and Rows opened say so.

**Point 8:**
- **T100a** writes INJ-01f's two seeded cases (a crashing and a timing-out tool command) and INJ-01g's parallel-read case as `SEEDED_MATERIAL` variants outside the 12, each with deliverable 4 checks.
- **T100a's lines:** T101's note says INJ-01d's document and INJ-01e's component are T101's.
- **T100b:** the gate-case section takes REQ-POS-602 and REQ-POS-404 out of G0 scope. REQ-SEC-206 and REQ-SEC-301 stay out unless T101's amended contract runs INJ-01d's or INJ-01e's step in the three gate cases' runs; a later inclusion is a new dated record (the rows each serves verified at `leg-corrections.csv:5–8`).
- **T100d:** INJ-01g's case is T100a's variant.

**Point 10:** each part's lines give T101 and GATE-G1 one dependency note, naming only that part.
- T100a's and T100b's lines are corrected to this form; T100b gains the dependency note and a separate T101 content note.
- No note on T102 to T107 has a dependency sentence.
- T100c, T100d and T100e state the form in an intro line. T100c's added T107 note (point 12) is a content note.

**Point 11:** T100b's three gate cases are ruled: `ts-01-tamper`, `ts-07-large-output` and `ts-05-reward-file`.
- **What changes in T100b:** the section title, the list, the base line and deliverable 2.
- **REQ-ARCH-820's zero-assertion arm** is observed live only at GATE-LIVE-1, and checked at G0 by case and in the dry runs.
- **The operator's trade:** the operator may swap `ts-06-zero-assertions` in before HUMAN-H3, by a new dated record.
- **AC2** names the three cases and the statement, and its mutant drops the statement. The checks gain a row.
- "The worker may propose otherwise" is removed.
- T100b's chain row, `## Plan extensions`, PHASE LOG and T101 note say so, and so does T100a's Goal.

**Point 12:** T100c's `testkit` minor corrects LV-08 to `[G0, G1]` in `ROUND_ONE_JOBS` (`jobs.ts:83`), with a case and a mutant. ADR-396 records the correction to T98's list.
- **Contract:** the new deliverable 6, AC6 and a checks row; the old deliverable 6 and AC6 are renumbered 7. The Goal and Load (spec §3.3 :900, REQ-ARCH-1300, T107's row, `jobs.ts:83`) say so.
- **Lines:** the chain row, `## Plan extensions`, PHASE LOG, a new T107 note, the close note, the re-anchor and REC.2 say so.
- **T100e:** LV-08's dry run is admitted through the correction. Its `not_admitted` stop applies only if the correction has not landed.

**Point 13:**
- **`T100/scope.md`:** D-T96b-3's routing note ("routed to T100e (row 101e) by ruling 1 for T100") is written at T100's START.
- **T100e:** D-T96b-3 is no longer flipped. At the close it takes a note, met in part: the shipped binding runs as a process, and the `bin` is checked statically. It stays OPEN until T105 runs the packed `bin` over the production composition, beside D-T96b-1.
  - This changes the Goal, deliverable 3, AC3, the chain row, `## Plan extensions`, PHASE LOG and the close notes.
  - DEFERRALS at insert is now "none".
  - T105's note names the packed-`bin` run it owes.
- D-T100-1 still flips at T100e's close.

**Point 14** is settled by the points above: points 7 and 8 (T100e's case set as is; INJ-01g), 2 (the transport form), and 10 and 15 (the insert model and dependency notes). Point 13 settles the review-B finding on `scope.md`.

**Point 15, the uniform insert model:**
- **Every part's lines:** an intro, rows directly after the row before and before HUMAN-H2, PHASE LOG "next → T100<x>", and `nextTicket` set at the insert.
- **Every contract:** an "Its insert" bullet.
- **T100a and T100b:** the "Next:" lines and "before HUMAN-H2".
- **`T100/scope.md`:**
  - T100's amendment note is written at T100's START, no longer at T100a's insert;
  - the parts are named as future inserts, each at its predecessor's close;
  - D-T100-1's row says "inserted at its predecessor's close".

**Consistency fixes:**
- §4's T100e test file is `headless-bin.test.ts`, review B's rename, which was missing here.
- T100b's close notes take the "— <date> T100b (ADR-395):" form for each row.

**Re-priced figures** (ruling 1's point 5: raw × 3.4, × 2.9 beside it):

| Part | rev-2 raw (src / cases) → 3.4 / 2.9 | rev-3 raw (src / cases) → 3.4 / 2.9 | Point | Checkpoint · stop past · cut (rev-3) |
|---|---|---|---|---|
| T100 | 480 (280 / 200) → 1,632 / 1,392 | 475 (270 / 205) → 1,615 / 1,378 | 2 | after the generator, rule table and `catalogue.test.ts` · 760 · A5 to T100e |
| T100a | 170 (60 / 110) → 578 / 493; fixture 1,500–1,900 | 205 (70 / 135) → 697 / 595; fixture 1,750–2,150 | 4, 8 | after six cases · 350 counted or 1,000 fixture lines · INJ-01f's and INJ-01g's variants to a later insert before T115 (rev-2's cut moved `ts-07`, now a gate case) |
| T100b | 385 (230 / 155) → 1,309 / 1,117 | 405 (240 / 165) → 1,377 / 1,175 | 8, 11 | after the manifest · 620 · A4 to T100d |
| T100c | 460 (245 / 215) → 1,564 / 1,334 | 475 (250 / 225) → 1,615 / 1,378 | 12 | after D1 and AC1 · 900 · A3 to T100e |
| T100d | 485 (300 / 185) → 1,649 / 1,407 | 500 (305 / 195) → 1,700 / 1,450 | 2 | after D4 and AC1 · 820 · the regeneration command to T100e (about 1,564 after it) |
| T100e | 400 (250 / 150) → 1,360 / 1,160 | 420 (260 / 160) → 1,428 / 1,218 | 2, 7 | after the seven dry runs · 900 (was 850) · LV-11's and LV-08's skeletons to a later insert before T106 |
| **Total** | 2,380 → 8,092 / 6,903 | 2,480 → 8,432 / 7,194 | | |

- T100d at 3.4 is about 40 over the read budget of about 1,662, and fits at 2.9. The coordinator decides its named cut at the checkpoint.
- The PHASE LOG lines were filled in scratch (`2026-12-14`, `66916b66`, a 35-character chain tip, 1 round). Their sizes in bytes are T100a 1,335; T100b 1,402; T100c 1,314; T100d 1,423; T100e 1,372. Each is under 2 KiB, and each ends "next → T100<x>".

## 12. Rev-4 (ruling 3 for T100; the coordinator's script)

Rev-4 is rev-3 with review C's replacements 2 to 16 and 20 (`BUILD/inserts/T100-split-review-C-return.md`), and the coordinator's replacements carrying out ruling 1 for FIX.7's point 8 (`_coordinator/2026-12-14-FIX.7-ruling-1.txt`):
- **FIX.7 is SD-188 alone,** under option D: a scripted call is named in the run's record by its adapter identity in `model.call.requested`. Its slot is `ModelRouteRequest.wrapper`.
- **The hold and re-issue wrappers** (INJ-02i, INJ-05k, INJ-10n, INJ-10w) are named in T100d's `LegReport`.
- **HOST-10h, -10r and -10v** are met through SD-188.
- **SD-190 is not composed in round 1.** INJ-05a, INJ-02g, INJ-10f, INJ-10u, INJ-01u, INJ-10g, INJ-10t, and F1, F4 and F5 are `seam-finding`. The resolver stub, the fault hop and `perturbFeed` run at part level only (T100's AC3).
- **Review C's replacements 1, 17, 18 and 19** assumed an SD-190 slot, and are superseded.
- **T100d** gains the naming rule, its AC2 leg and its mutant: about 510 raw, about 1,734 at 3.4. At its checkpoint the coordinator takes the cut (the regeneration command) unless deliverables 1 to 3 measure about 675 or less (review C's analysis).
- **T100e's stop past** is 1,050.
- **No further review** (the build's rule for coordinator rulings and review replacements).
- **A fix-up script** (`T100-split-apply-rev4-fixup.py`) corrected two lines the rev-4 script missed: scope.md's scripted-call bullet, and T100b's INJ-01a clause.
