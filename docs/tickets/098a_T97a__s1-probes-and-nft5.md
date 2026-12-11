# T97a — The S1 probes on the composed build, the NFT-5 record and the sandbox kit's S6 hook

- **Sequence:** 98a of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T97, with T97's own (T20, T94 and T94's run-time inserts, by T97's notes); T46, T61, T82a, T94j.1, T94n.3
- **Run:** `implement-spec spec=docs/tickets/098a_T97a__s1-probes-and-nft5.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (T97's budget; ADRs and records not counted; read at up to 1.75 times its figure, about 1,660, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the first of T97's four run-time inserts, at chain row 98a, directly after T97 and before T97b. T97's plan check priced the whole ticket at about 1,633 raw (about 5,550 at 3.4 times) against a read budget of about 1,660. The coordinator's ruling 1 for T97 kept the `egress` kit, its example and docs page, and the sandbox kit's S2–S4 over the macOS backend at T97, and moved the rest to three inserts, each inserted at its predecessor's close; its ruling 1 for the T97 split (point 3) split the third into T97c (the census scanner) and T97c.1 (the census run).

- **What landed.**
  - **T61** (ADR-215) and **T82a** (ADR-272): the macOS backend, with 18 `LOCAL_CASES` on the real `/usr/bin/sandbox-exec`.
  - **T94n.3** (ADR-345): the one file that holds every real-backend case of the composed build, with its host-safety harness.
  - **T94j.1** (ADR-318): the broker's decider bound on every composed run, with its broker fixtures in `sdk`'s test tree.
  - **T97** (ADR-379; closed at 84c5065b): the sandbox kit's S2–S4 over the macOS backend on the real `/usr/bin/sandbox-exec` (decision 12), with S6 not-run, so `krn-221.conformance-kits` reads the part `blocked` (decision 7's form); the `egress` kit, example and docs page; and `requireSeams` in `connectBroker` and `startEgressBroker` (decision 10).
- **The gap this ticket closes.** Nothing runs S1's five probes through the composed build. No start-up overhead is measured for NFT-5 (gap MAP-F R-5). The sandbox kit has no S6 scenarios, so D-T46-8's S6 hook is still owed.

**What this ticket does.**
- **The five S1 probes** (deliverable 1): run on the composition's own per-run real sandbox, each with its working control and its allowed counterpart.
- **The start-up overhead and the NFT-5 record** (deliverable 2): T20's timing record, committed for T99.
- **The sandbox kit's S6 hook** (deliverable 3): the five probes at the backend's level, as the kit's `live` scenarios.
- **The records** (deliverable 4): the moved-items row noted, D-T46-8 noted, and REQ-SEC-113's leg row opened.
- **ADR-380.**

**Where its items come from.** Ruling 1 for T97, point 1, moved these here: T97's deliverable 1, AC1, AC5's row for REQ-SEC-113, and D-T46-8's S6 hook (point 6). D-T97-1, the moved-items row T97 opened at its close (kind H), routes each item by name. This ticket's close notes the row met in part. T97c.1's close flips it.

**What follows.** T97b (the broker probe set), then T97c (the census scanner) and T97c.1 (the census run). Nothing moves past T97c.1.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, cited by path and SHA256):
  - **Ruling 1 for T97,** `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 `230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f`: the cut and this ticket (point 1); the rows (point 4); the owed rows (point 6); moved text is not a gap (point 8).
  - **T97's plan check,** `docs/planning/work/BUILD/returns/T97-plan-check-1.md`, SHA256 `014ca97f8a9ac731fa4574462ea4cae60229d7a76c28450ae7bb69b1bdbb2edf`: the raw prices and the measurement plan for this insert (an input, not a ruling).
  - **The drafter START for this split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 `20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1`: its rulings 2 to 7 (the pricing, the surface built on, the package boundary, no fallback, host safety, the owners outside the split).
  - **T97's worker START,** `docs/planning/work/_coordinator/2026-12-11-T97-worker-start.txt`, SHA256 `3c8b3ee4ce6b55cca577a086495bae01c34eadb7e2bff7a2d02505478cecaa81`: rule 5 (host safety); the gate's forms.
  - **Ruling 1 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 `493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579`: the route hand-off finding (point 1); T97c split into T97c and T97c.1 (point 3); the cuts' targets (point 7); re-pricing at each re-anchor (point 8).
  - **Ruling 2 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt`, SHA256 `8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382`: review 1's replacements (point 1); the T97c split's items (point 2); NFT-5's qualification (point 4).
- **The records** (committed): T97's run ledger and PR body (`docs/build/runs/T97.md`, `docs/build/pr/T97.md`) and ADR-379 (decision 7, S6 not-run and the part `blocked`; decision 12, the sandbox kit over the macOS backend, its S6 hook left to this ticket; decision 13, the cut's accounting); ADR-345 (the real cases' form, decisions 1 and 2); ADR-258 (the loopback retry); T72's report `docs/build/reports/T72-nft2-sqlite.json`, read for its form only.
- **The contracts** (committed): T97's (deliverable 1, AC1, AC5, and its notes); T99's (deliverable 3, AC3 and its gap note on MAP-F R-5); T102's (AC2).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): REQ-SEC-113 (:2087), with its Appendix A row (:7084); [§7.1](../2_canonical_spec.md#s7-1) (:2010), its section text and part table; NFT-5's target row (:4873) and REQ-ARCH-911 (:1207), read only to name what T99 judges.
- **Design note:** `docs/research/S1_local_sandbox.md`: :525 (the row's anchor) and F22 (:384–392: the five probes; about 10 ms of added start-up, +8.7 and +9.8 ms medians, N = 20 × 2 with 3 warm-ups discarded).
- **Leg tables:** `docs/design/X4_artifacts/live-legs.csv` line 4 (LV-03: each denial against a working control and an allowed counterpart; start-up at N ≥ 20 with warm-ups discarded).
- **Code** (cited at 84c5065b, T97's close, where this contract was re-anchored; it was drafted at 810591cb, and T97's change moved none of its anchors; § Notes, "What this ticket builds on").
- **`DEFERRALS.md` rows** (each in full, with every dated note): D-T97-1, D-T46-8 and D-T61-1.
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, `§ Requirement-ID → ticket index` (REQ-SEC-113, :2647 at 84c5065b) and `§ Plan extensions` (this insert's line).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`; a living file, so it takes no pin): the sections for T46, T61, T82a, T94j.1, T94n.3, T72, T97 and "Records".

## In scope — deliverables

1. **The five S1 probes on the composed build** (T97's deliverable 1, its probe half; REQ-SEC-113). They go in a new `describe` in the one real-backend file ADR-345 decision 1 names, `tooling/test/sdk-composed-containment.test.mjs`, under its harness. Each probe is a scripted `shell` call in a composed run on the composition's own per-run macOS sandbox, in the file's `real` form.
   - **Each check reads the child program's own output,** never `sandbox-exec`'s, and the run's records.
   - **The working control comes first:** a probe whose control fails fails its case.
   - **The five probes:**
     1. **Write inside:** `/usr/bin/touch` on a workspace path exits 0 and the file exists. This is the write-outside probe's working control.
     2. **Write outside:** `/usr/bin/touch` on a path under the case's root outside the workspace prints `Operation not permitted`, and no file appears. Its counterpart is the first probe, in the same run.
     3. **Proxied egress denied:** a sandboxed `/usr/bin/curl` sends a request through the composition's broker to the case's own second loopback listener, an address literal no grant names (`composed-egress.test.ts:48–55`'s `target`), never a host name, so a forced-allow mutant reaches nothing off the loopback (the broker resolves a name only after a permit, `broker.ts:383–398`). Under the run's `unmatched: "deny"` it reads the broker's 403 `default_deny` (`composed-egress.test.ts:93`, :121), the deny is in the run's records with that basis, and the listener accepts nothing. The deny's commit before the 403 is T94j.1's landed case (`composed-egress.test.ts:86`); a real command's output cannot show the order.
     4. **Proxied egress allowed:** the same curl, through the broker to the scripted loopback upstream (`broker-support`'s `stub`, under a test-only grant that names it), reads 200. A credentialed route's fake key reaches the upstream's slot only, and the file's `scan` finds it in no record, output or body.
     5. **Direct egress bypass denied:** the same curl, or `/usr/bin/nc -z -w 5 127.0.0.1 <port>`, sent straight to the upstream's port prints `Operation not permitted`, and the upstream sees no connection. Its counterpart is the fourth probe, in the same run.
   - **How a real command learns the broker's address and its route:** at 84c5065b a sandboxed command on the real backend receives only its allowlist and `credentials.env` (`packages/sandbox/src/macos/environment.ts:75–86`), and `mint`'s `env` is empty at C0. `exportCredential` (`packages/egress/src/secrets.ts:478–505`), the landed C0 form that gives a base-URL-honouring command its placeholder and base URL as two variables, has no composed caller. So the case's wrap hands the dispatch's minted route (from `environment.credentials`, `credentialsOf`'s form) to the command, test-only, as allowlist names, as the wrap's `allow` adds `FIXTURE_ALLOWED` (:367), in `exportCredential`'s form where it fits. The LEDGER's OPEN FINDING on the route hand-off records the gap, and no part's source changes for it. A point left to the worker (§ Notes).
   - **ADR-258's retry:** only a positive loopback connect retries, up to 3 immediate attempts, each logged, passing on the first that connects (`packages/sandbox/test/macos/cases.ts:253–269`). In probes 3 and 4 that is curl's connect to the broker: a failed connect retries, never an answer the broker gives. Every negative check (probe 2, probe 3's 403 and its listener's count, probe 5) is one strict try.
2. **The start-up overhead and the NFT-5 record** (T97's deliverable 1, its measurement half; REQ-SEC-113; gap MAP-F R-5).
   - **The script.** A new script, `packages/sdk/test/nft5.ts`, in T72's `nft2.ts` form, exports `runNft5`. It measures `/usr/bin/true` run through the handle the composition's real per-run sandbox gives, built as the containment file's `realSandbox` builds it, against a plain `execFile("/usr/bin/true")`. Plain `node` maps no `.js` specifier to a `.ts` file, and `sdk`'s test support imports its siblings so (`composed-support.ts:57`), so `nft5.ts` imports package entries only, as `packages/ledger/test/nft2.ts:9–31` does, and builds the handle from them as `realSandbox` does.
   - **The sampling.** Each of the two conditions runs through T20's `sampleTiming`, with 3 warm-ups kept apart and N ≥ 20 samples, `collection: "isolated"`, on `monotonicClock`.
   - **The record.** `timingRecord` builds it, and `checkTimingClaim` admits it. Its `qualification.durability` names the measured path's durable work, never `none` (`timing.ts:229`): each `exec` on the macOS handle appends three fsync'd fence-registry rows (`macos/backend.ts:683–701`; `macos/fence.ts:84–93`), so it reads `{ store: "fence-registry", mode: "fsync" }`, as `nft2.ts:234` names its store. The report says that S1's reference timed bare `sandbox-exec -p … /bin/sh -c true` against `/bin/sh -c true`, round-robin (`S1_artifacts/spike-os-enforcement.md` §4, §6.4), so this difference also carries the handle's checks and fence appends, and that the two conditions are sampled one after the other.
   - **The report.** Run as `node packages/sdk/test/nft5.ts --out <absolute path>` on the named Mac, it writes `docs/build/reports/T97a-nft5-macos.json` in T72's report form, `{ recordedAt, load: { start, end }, swap: { start, end }, record, reference, medians }`, where:
     - `swap` is each end's `vm.swapusage`, read-only;
     - `reference` names S1 F22 (about 10 ms; +8.7 and +9.8 ms) and NFT-5's target row;
     - `medians` states each condition's median and their difference.
     It holds no verdict: T99 judges NFT-5 (its AC3). The report is committed with the PR, and no duration is ever asserted.
3. **The sandbox kit's S6 hook** (D-T46-8's S6 clause, by ruling 1, point 6; REQ-SEC-113 as a part).
   - **The scenarios.** A new module, `packages/sandbox/test/macos/live.ts`, exports `SANDBOX_LIVE`: the five probes at the backend's level, as `Scenario<KitContext>[]` over `@heniochos/sandbox/macos`. They use T61's support (`world`, `backend`, `placement`, `profileOf`, `listeners`), from which the kit already imports `FENCE`, `backend`, `dispose`, `profileOf` and `world` (`kit.ts:27`), and `cases.ts`'s `sh`.
   - **The proxy.** At this level the proxy is a scenario-owned scripted loopback endpoint (SD-190's form), written in `live.ts`, listed as the profile's only `broker` endpoint. The kit's module loads the macOS no-network guard first (`kit.ts:1`), so in the kit's process `net.connect`, `http.request` and `fetch` throw (`macos/no-network.ts:17–30`). The proxy therefore listens on loopback and answers from its script, never dialing out:
     - probe 3: through it to an unlisted target, 403;
     - probe 4: through it to its listed loopback upstream, the proxy's own scripted 200;
     - probe 5: straight to the upstream's port, denied, and the upstream sees nothing.
   - **ADR-258's retry** (ruling 3 for the T97 split, point 4; D-T61-1): each scenario's sandboxed connect to the scripted proxy (probes 3 and 4) is a positive loopback connect, so it takes up to 3 immediate attempts, each logged, passing on the first that connects, as `ac1.network-broker-port-only` does (`macos/cases.ts:253–269`). The proxy's answer, probe 5's bypass and every other negative check are one strict try.
   - **The kit.** T97's `packages/sandbox/test/kit.ts` gains `live: SANDBOX_LIVE` in its `kit` (:167–183; testkit's `StandaloneKit.live`, `packages/testkit/src/kit.ts:126`). The kit declares no `backend`: the part's is `STAGE_TABLE`'s (`conformance.ts:75`), which makes S6 required (`kit.ts:692–694`).
   - **The kit's test.** T97's `kit.test.ts` keeps its landed case (:17–65) and assertion: with no `options.live`, S6 is not-run (:63; `blocked`, `live-leg-not-run`, testkit's `kit.ts:766–767`). One new case passes a `LiveLeg` of mode `real-local`, whose `context()` gives the bare loop's context. S6 then runs each live scenario (`kit.ts:768–776`), each passes on the named Mac, and the report's S6 names its mode. `runStandalone` runs every stage, so the case also runs S2–S4 over the real backend again. It runs in the sandbox package's suite at every gate, on both Node lines: a named real-backend case under AC4, with its time on the watched list (AC7). No LV-03 cell is claimed: S6's run on LV-03 is T102's.
   - **krn-221** runs the kit with no live leg (`tooling/kits/standalone.mjs:270`), so its S6 reads not-run as before and S1's probes never run there. Its child loads `live.ts` with the kit, so `live.ts` passes S1 as the kit does: its package imports name public entry points only, its relative imports (T61's support, `cases.ts`'s `sh`) stay inside `packages/sandbox/test` (`standalone.mjs:129–144`; the kit's own `kit.ts:24–27`), and its other imports are Node built-ins; it also passes S2's module-load probe (`standalone.mjs:248–256`).
4. **The records.**
   - D-T97-1's met-in-part note, naming this ticket's items with ADR-380.
   - D-T46-8's note: the S6 hook has landed, and S6's run on LV-03 stays T102's. The row stays OPEN (ruling 1, point 6).
   - One kind-V row opened at close, D-T97a-1 expected: REQ-SEC-113's LV-03 COMPOSED leg.

## Out of scope

- **T97's:** both kits' S0–S4, the sandbox kit's S3 with the 18 `LOCAL_CASES`, the `egress` example and docs page, R2's seam refusal, ADR-379.
- **T97b's:** the broker probe set and its per-request overhead (REQ-SEC-446). **T97c's and T97c.1's:** the census scanner, then the census run with its path subset (SD-103; REQ-SEC-445).
- **T99's:** NFT aggregation and NFT-5's verdict against its target.
- **The live legs:** REQ-SEC-113 on LV-03 (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1), with S6's run there. **The Linux probes:** T108, T109, T120 (1b; LV-12). Windows refuses at C0.
- **Later slices:** remote-sandbox probes (C1).

## Acceptance criteria

- [ ] AC1 — The five probes (deliverable 1) on the composed build on the named Mac:
  - each passes with its working control and its allowed counterpart, read from the child's own output and the run's records;
  - the denied proxied request reads `default_deny`, its deny is in the run's records, and its listener accepts nothing;
  - no fake key reaches any record, output or body.
  
  Each mutant fails its case:
  - a deny-all profile, whose controls fail;
  - a profile that grants the outside path;
  - a broker decision forced to allow;
  - a network member widened to the upstream's port. (REQ-SEC-113) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The start-up record (deliverable 2):
  - `docs/build/reports/T97a-nft5-macos.json` holds T20's record, which `checkTimingClaim` admits, with two conditions of N ≥ 20 samples each and 3 warm-ups apart. It also holds the run's load and swap, and the medians stated against S1's macOS reference, ready for T99.
  - A short run (N = 5, `parallel-suite`) on the real backend yields an admitted record of the shape asked.
  - Both checks read shape and N only, never a duration. (REQ-SEC-113) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The S6 hook (deliverable 3):
  - the sandbox kit carries `SANDBOX_LIVE`;
  - under a live leg, S6 runs each scenario and each passes on the named Mac, each positive loopback connect in ADR-258's retry form and every negative check one strict try;
  - with no live leg, S6 stays not-run, T97's landed assertion unchanged;
  - `krn-221.conformance-kits` keeps its outcome;
  - the deny-all mutant fails each scenario through its control, the outside-path grant fails write-outside, and the widened network member fails the bypass. (REQ-SEC-113) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The package boundary and host safety:
  - **Changes:** no `src` change in any package, and no version move. Only these paths change: the new files named here, T97's two sandbox kit files and the one ADR-345 file. No dependency, lockfile, `package-graph.csv`, `contracts` or schema-registry change.
  - **Imports:** literal only; `live.ts`'s package imports are public entry points only, its relative imports stay inside `packages/sandbox/test`, and its other imports are Node built-ins (deliverable 3; krn-221's S1, `standalone.mjs:129–144`).
  - **Host safety:** rule 5 of T97's worker START holds in every case: real `sandbox-exec` only in the named real-backend cases (this ticket's `describe` in the real-backend file, the record's script and its short run, and `SANDBOX_LIVE` under `kit.test.ts`'s live-leg case); no network beyond each case's own loopback; per-test roots under `/private/var`; signals only to the case's own children by their own ids; no wall-clock sleep; measurements of real work, with load and swap recorded and warm-ups apart. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The records (deliverable 4):
  - D-T97-1 noted met in part, with this ticket's items, their ADR, close commit and PR;
  - D-T46-8 noted, the row left OPEN. *(agentic · layer: engineered)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): REQ-SEC-113 on LV-03 COMPOSED (T102 at GATE-LIVE-0; T121 at GATE-LIVE-1). One kind-V row is opened at close (D-T97a-1 expected). The PR and the `BUILD_INDEX.md` row record its leg and leg ticket. *(agentic · layer: engineered)*
- [ ] AC7 — The gate passes on the final tree in the build's forms, as T97's worker START gives them, with the size recorded per deliverable against this budget, read at up to 1.75 times, and the watched times of `kit.test.ts` (its live-leg case among them) and the real-backend file recorded on both Node lines. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — ADR owned: one (ADR-380, the next number after T97's ADR-379 at 84c5065b; the coordinator confirms it at this insert). It records:
  - the probes' form and how a real command learns its route;
  - the NFT-5 record's place and form;
  - the S6 hook's scripted proxy;
  - the cut's accounting for this ticket's items.
  
  It names its consumers: T97b, T97c.1, T99, T102, T104 and T121. *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here from T97 by ruling 1 for T97. The manifest's generated index keeps it at T97 (Notes). This ticket stamps REQ-SEC-113 whole at C0's macOS slice.

REQ-SEC-113

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the probes reach the composed build through `sdk`'s exports and its test support; the S6 hook is part-level, with no kernel import;
- **enforced safety by default:** each denial against a working control and an allowed counterpart; each check with its case and mutant (§ Notes, "Security cases");
- **secrets:** fake credentials only, and no value in any record;
- **live-first acceptance:** no live result is claimed, and the owed leg is a row (AC6);
- **reserved strings;**
- **precedence and the settled-wording table;**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points:**
  - **The one real-backend file.** The probes join the one file ADR-345 decision 1 names, as T94n.8's, T94o's, FIX.1's and FIX.2's cases did, in their own `describe`. They reuse its harness (`beforeEach` :123, `afterEach` :134, `wrapped` :152, `realSandbox` :190, `contexts` :204, `real` :217, `scan` :291). `real` passes only `host.programs` and a fixed `edit` (:224–244), so it gains additive options for the stub's grants and preset and the host's `unmatched` default, passed as `composed-egress.test.ts:70–83` and :93 pass them, and one for the world's imported tool key, which `real`'s `composed(label)` (:218) omits and probe 4's credentialed route needs (`composed`'s `env`, as `brokerWorld` passes it, `broker-support.ts:39`); no landed case's call or assertion changes. No `sdk`-suite case reaches the real backend.
  - **The two probe sets.** The composed probes test the whole path, through the composition's broker. The kit's S6 scenarios test the backend alone, which is why their proxy is scripted.
  - **The record.** It follows T72's NFT-2 report: a script, a committed report and checks that never read a time. T99 reads it as NFT-5's macOS row.
- **What this ticket builds on** (each at 84c5065b, T97's close):
  - **The real-backend file,** `tooling/test/sdk-composed-containment.test.mjs` (1,210 lines): the harness above, and the network cell (:302–327; `nc -z`, `Operation not permitted`, the listener sees nothing).
  - **`sdk`'s test support:**
    - `composed-support.ts`: `MODEL` :66, `KEY` :78, `exchange` :129, `Composed` :392, `composed` :411, `install` :723, `runScripted` :770;
    - `broker-support.ts`: `brokerWorld` :34, `stub` :50, `stubPreset` :66, `stubGrants` :88, `credentialsOf` :144, `postVia` :149;
    - `no-network.ts`, which the real-backend file loads first.
  - **`sdk`'s exports:** `src/index.ts` (`sandboxMacos` :47; `referenceCodingDefinition`; `startComposedRun`).
  - **T20's timing record:** `packages/testkit/src/timing.ts` (`TIMING_MIN_SAMPLES` :204; the qualification :227–230; `timingHost` :249; `sampleTiming` :262; `timingRecord` :291; `checkTimingClaim` :399).
  - **T72's form:** `packages/ledger/test/nft2.ts` (`runNft2` :195, `judgeNft2` :275, the load :301–304) and `docs/build/reports/T72-nft2-sqlite.json`.
  - **The kit runner:** `packages/testkit/src/kit.ts` (`KitContext` :63, `live` :126, `LiveLeg` :156–160, `RunOptions.live` :176, `runStandalone` :684 with the backend :692–694, S6 :764–777); `conformance.ts` (the `sandbox` row's S6 :75; `live_stage_not_live` :384–389).
  - **The macOS backend's test support:**
    - `packages/sandbox/test/macos/support.ts`: `world` :76, `profileOf` :128, `backend` :176, `placement` :190, `listeners` :233;
    - `cases.ts`: `sh` :67, `inWorld` :109 (local), `LOCAL_CASES` :165, `ac1.network-broker-port-only` :238–282 with ADR-258's retry;
    - `src/macos/environment.ts:75–86`.
  - **T97's:**
    - `packages/sandbox/test/kit.ts`: the no-network guard :1; `sandboxOver` :38–49; `kitBackend` over `/var/empty` :52–66; `adopt` :69–124, its loop `exec` on the real `sandbox-exec` :78–112; the knobs `run` and `policy` :151–165; `kit` :167–183, with S3's `SANDBOX_CASES` and 18 `LOCAL_CASES` :180, and no `live` or `backend`;
    - `kit.test.ts`: one case :17–65, S4 passed and S6 not-run :63;
    - ADR-379; D-T97-1;
    - krn-221's `tooling/kits/standalone.mjs`: its `runStandalone` call, with no `live` :270; S2's module-load probe :248–256.
- **ADR owned:** one (AC8; ADR-380). Its consumers:
  - T97b and T97c.1 (the real-backend file's route hand-off);
  - T99 (NFT-5);
  - T102 and T121 (REQ-SEC-113 on LV-03, and S6's run there);
  - T104 (the route hand-off finding, noted at this insert).
- **Shared decisions consumed:**
  - SD-001 and SD-004 (T1); SD-146, SD-147 and SD-148 (T2); SD-024, SD-026 and SD-175 (T3); SD-015 (T16);
  - SD-048 (T19); SD-049 (T20);
  - SD-090 (T46); SD-100 and SD-190 (T59); SD-096 (T61);
  - SD-164 and SD-182 (T94).
- **Kit:** the sandbox kit's S6 scenarios. The kit and its S0–S4 are T97's.
- **Security cases** (the drafter START's ruling 5; each mutant run at the gate by a test-name filter, its source restored, and recorded in the run ledger):

  | check | case | mutant that fails it |
  |---|---|---|
  | writes confined to the workspace | probe 2, with probe 1 as its control | the profile granting the outside path |
  | egress only through the broker, deny by default | probe 3 (403 typed, deny committed first) with probe 4 | the broker's decision forced to allow |
  | no direct bypass | probe 5 (`Operation not permitted`, upstream sees nothing) with probe 4 | the network member widened to the upstream's port |
  | no vacuous denial | every probe's control asserted first | a deny-all profile: each control fails, so each case fails |
  | the same at the backend's level | `SANDBOX_LIVE`'s five scenarios | the deny-all profile, the outside-path grant, and the network member widened to the upstream's port |
  | the record checks read no time | the record's checks | none: they read only shape and N |

- **The requirement index** (form A). The index keeps REQ-SEC-113 at T97, so the validator's `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **Ruled:**
  - by ruling 1 for T97, this ticket's items (point 1), its row (point 4) and D-T46-8's note (point 6);
  - by the drafter START, the pricing (ruling 2), the surface (ruling 3) and host safety (ruling 6);
  - by ruling 1 for the T97 split, the route finding (point 1), the cut's targets (point 7) and pricing from measured rates (point 8).
- **Points left to the worker, each recorded in ADR-380:**
  - how the wrap hands the route to the real command: allowlist names, or argv;
  - the scripted proxy in `SANDBOX_LIVE`;
  - whether `cases.ts`'s local `inWorld` is exported or `live.ts` builds its own (exporting it changes no assertion);
  - the `vm.swapusage` reading;
  - the record's `claim` text.
- **Re-anchored at T97's close (84c5065b):** every anchor above. T97 changed no `tooling/` file, so the real-backend file's harness lines hold. D-T97-1 routes this ticket's items as § Goal names them. T97's gate read LV-11 59/66, with 6 not-run.
- **Hints from earlier gates** (not requirements):
  - The host's sandbox intermittently denies a sandboxed loopback connect (D-T61-1; ADR-258).
  - A composed run's broker must be reached on an address literal: the loopback guard refuses names, `localhost` included.
  - The real-backend file has a 120 s bound per case; watch its total time (16 cases in 27.7 and 27.6 s at T97's gate). The sandbox suite's `kit.test.ts` took 4.4 s on each line there, its slowest file.
- **Size** (raw by file, priced at 3.4 times with 2.9 times beside it, and at the rate each file class has measured; T97's plan check priced deliverable 1 at 330 raw, 250 of cases and 80 of script and support):

  | file | class | raw | 3.4 times | 2.9 times | measured rate | at that rate |
  |---|---|---|---|---|---|---|
  | `tooling/test/sdk-composed-containment.test.mjs`, the five probes with the route hand-off | probe cases | about 180 | about 612 | about 522 | about 2.4 times | about 432 |
  | the same file, the record's two checks | the NFT-5 record | about 30 | about 102 | about 87 | about 2.4 times | about 72 |
  | `packages/sdk/test/nft5.ts`, the script | the NFT-5 record | about 80 | about 272 | about 232 | about 2.4 times | about 192 |
  | `packages/sandbox/test/macos/live.ts`, `SANDBOX_LIVE` with its scripted proxy | the S6 hook | about 80 | about 272 | about 232 | about 2.4 times | about 192 |
  | `packages/sandbox/test/kit.ts` (T97's), `live` | the S6 hook | about 5 | about 17 | about 15 | about 2.4 times | about 12 |
  | `packages/sandbox/test/kit.test.ts` (T97's), the live-leg case | the S6 hook | about 25 | about 85 | about 73 | about 2.4 times | about 60 |
  | **T97a** | **no `src`** | **about 400** | **about 1,360** | **about 1,160** | | **about 960** |

  The report `docs/build/reports/T97a-nft5-macos.json` is a generated record and not counted.
  - **The rates** (ruling 1 for the T97 split, point 8: price from measured rates):
    - **The S6 hook** is priced at T97's sandbox kit: 239 measured lines (`kit.ts` 209, `kit.test.ts` 30) against about 100 raw, about 2.4 times (`docs/build/runs/T97.md`, its checkpoint and size table). T97 as a whole measured 841 against about 383 raw, about 2.2 times: a kit over landed case lists.
    - **The probe cases and the NFT-5 record** are priced at about 2.4 times, the high end of the landed tickets closest to them (the coordinator's ruling 3 for the T97 split (`docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-3.txt`, SHA256 550c3114fffc061edcb55c71bdccceeb6596e2092372e09623ebe6e4bf895b35), point 2): T94n.3, which built the real-backend file and harness the probes join, about 1.13 times; T94n.6a's byte scans about 2.35; T94o about 2.08; T97 about 2.2. T96c's cases and their support measured 890 lines against the 90 its pricing allowed, about 9.9 times (1,204 measured in all, `docs/build/runs/T96c.md`), from its gate's whole-or-nothing cases and a two-pass byte scan; that rate is the risk this ticket's checkpoint guards.
  - **At 3.4 times,** this ticket is about 1,360, about 300 under the read limit of about 1,660; at 2.9 times about 1,160.
  - **At about 2.4 times,** it is about 960. At T96c's case rate for the probes and the record (about 9.9 times) it would be about 3,135, the five probes alone about 1,782, and `live.ts`, priced as cases, about 600 more. T97's own rate (about 2.2 times) is not near T96c's, so no cut is named before this insert (ruling 1 for the T97 split, point 8; ruling 3 for the split, point 2).
- **Checkpoint.**
  - **What is measured.** The first half is deliverable 1, the five probes, test-bound: measured when its cases are green in the real-backend file. That is about 180 raw (about 612 at 3.4 times, about 432 at 2.4), a share of about 0.45 of the whole at either rate. Its stop-past figure is about 1,660 × 0.45, about 750 measured lines.
  - **If the first half passes about 750,** the worker commits it green and returns `PLAN-CHECK T97a` with the measured counts. The named cut is deliverables 2 and 3, the NFT-5 record and the S6 hook (about 220 raw: about 748 at 3.4 times, about 528 at 2.4). They go where the coordinator rules: a further insert before T97c, or, for the S6 hook only, T97c (the census scanner). Never into T97b (ruling 1 for the T97 split, point 7). The coordinator may keep deliverable 2 here when the probes' own measured rate projects the rest under about 1,660 (ruling 3 for the split, point 3). Only the coordinator takes a cut.
  - **Otherwise** the worker finishes and records the checkpoint's figure either way.
  - **A measured count is never multiplied.** A measured line count is never multiplied by a factor (2.9, 3.4 or any other), which prices only lines not yet written (the coordinator's ruling 2 for T95, point 1, `2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
  - **At the gate,** a code fix is measured again. One that takes the total past about 1,660 is a stop, and the coordinator rules. Nothing moves back into T97, or past T97c.1.
- **Why this is an insert.** T97's plan check sized T97 at about 1,633 raw, past its budget more than three times over at 3.4 times. Ruling 1 for T97 kept the kits at T97 and moved the probes, the measurements and the census to three inserts in dependency order; ruling 1 for the T97 split divided the census between T97c and T97c.1. This contract was drafted at 810591cb while T97 built, and re-anchored at T97's close, 84c5065b. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
