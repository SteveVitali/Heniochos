# T97b — The broker probe set on the composed build and its per-request overhead

- **Sequence:** 98b of 148 · **Phase:** 1a · model+compute · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T97a, T97, with T97's own (T20, T94 and T94's run-time inserts, by T97's notes); T59, T60, T94a, T94j.1, T94m, T94n.3, FIX.3
- **Run:** `implement-spec spec=docs/tickets/098b_T97b__broker-probe-set.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 950 changed lines excl. generated/fixtures (T97's budget; ADRs and records not counted; read at up to 1.75 times its figure, about 1,660, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the second of T97's four run-time inserts, at chain row 98b, directly after T97a and before T97c. The coordinator's ruling 1 for T97 kept the kits at T97 and moved the probes, the measurements and the census to three inserts, each inserted at its predecessor's close; its ruling 1 for the T97 split (point 3) split the third into T97c (the census scanner) and T97c.1 (the census run).

- **What landed.**
  - **T59** (SD-100, SD-190): the broker and its scripted endpoints.
  - **T60:** the secret broker, with its reflection scrub.
  - **T94a** (ADR-297): the custody and broker sidecar.
  - **T94j.1** (ADR-318): the decider bound on every composed run, `ask` then approval through the run's continuation, and `sdk`'s broker fixtures.
  - **T94m** (ADR-328): the lease gate before the strict estimate, with D-T94m-1's reading 7.
  - **T94n.3** (ADR-345): the one real-backend file.
  - **T97** (ADR-379): the `egress` kit running `BROKER_CASES` at S3 over the part, with no composed run (decision 5); and R2's seam refusal, under which `connectBroker` and `startEgressBroker` refuse a missing `append` or `keyed` seam (decision 10; `egress` 0.6.1).
  - **T97a** (ADR-380): the S1 probes in the real-backend file, with the dispatch's minted route handed to a real command at the case's wrap, test-only (decisions 1 and 2); and NFT-5's record, in the report form this ticket's overhead record copies (decisions 3 and 4).
- **The gap this ticket closes.** Nothing runs REQ-SEC-446's probe set through the composed build, each to its exact typed outcome. No per-request overhead is measured against S4's macOS reference.

**What this ticket does.**
- **The broker probe set** (deliverables 1 and 2):
  - its request-shape probes in `sdk`'s test tree, over the composed build's sidecar and broker;
  - its OS probes in the real-backend file.
- **The per-request overhead** (deliverable 3): T20's timing record, committed.
- **The records** (deliverable 4): the moved-items row noted, a note on D-T94m-1, and the HOST-05c leg row opened.
- **ADR-381.**

**Where its items come from.** Ruling 1 for T97, point 1, moved these here: T97's deliverable 2, AC2 and AC5's HOST row for REQ-SEC-446. D-T97-1 routes each item by name, and T97a's close noted it met in part. Point 6 gives D-T94m-1's reading 7 to this ticket's gate-refusal probe. This ticket's close notes the row met in part. T97c.1's close flips it.

**What follows.** T97c (the census scanner), then T97c.1 (the census run). Nothing moves past T97c.1.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, cited by path and SHA256):
  - **Ruling 1 for T97,** `docs/planning/work/_coordinator/2026-12-11-T97-ruling-1.txt`, SHA256 `230fea0675d2a33fd63c2a912570dd5fe7be7c04770586a249e19416d7a8887f`: the cut and this ticket (point 1); R2, the seam refusal at `startEgressBroker` and `connectBroker` (point 2); the rows (point 4); D-T94m-1's reading 7 (point 6); moved text is not a gap (point 8).
  - **T97's plan check,** `docs/planning/work/BUILD/returns/T97-plan-check-1.md`, SHA256 `014ca97f8a9ac731fa4574462ea4cae60229d7a76c28450ae7bb69b1bdbb2edf`: the raw prices and the measurement plan for this insert (an input, not a ruling).
  - **The drafter START for this split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-drafter-start.txt`, SHA256 `20a87cf7d071b248da5dec960a597926c2a61a44b78cb20b09888115226f8db1`: its rulings 2 to 7.
  - **T97's worker START,** `docs/planning/work/_coordinator/2026-12-11-T97-worker-start.txt`, SHA256 `3c8b3ee4ce6b55cca577a086495bae01c34eadb7e2bff7a2d02505478cecaa81`: rule 5 (host safety); the gate's forms.
  - **Ruling 1 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-1.txt`, SHA256 `493ec3f8600b332f5534fe01b21533cf6617f1396a94193e34e5d85f7ec26579`: the route hand-off finding (point 1); T97c split into T97c and T97c.1 (point 3); the cuts' targets (point 7); re-pricing at each re-anchor (point 8).
  - **Ruling 2 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-2.txt`, SHA256 `8ed4e5c4c7e5725f7f5f18e4cc28c227131c21fadf554c01a833507189b1d382`: review 1's replacements (point 1); the T97c split's items (point 2); NFT-5's qualification (point 4).
  - **Ruling 3 for the T97 split,** `docs/planning/work/_coordinator/2026-12-11-T97-split-ruling-3.txt`, SHA256 `550c3114fffc061edcb55c71bdccceeb6596e2092372e09623ebe6e4bf895b35`: the comparable landed rates (point 2); T97a's cut and its targets (point 3).
- **The records** (committed):
  - T97's and T97a's run ledgers and PR bodies (`docs/build/runs/T97.md`, `docs/build/runs/T97a.md`, `docs/build/pr/T97.md`, `docs/build/pr/T97a.md`);
  - ADR-379: R2, option (a), the seam refusal (decision 10), which names this ticket a consumer beside the kit's `BROKER_CASES` (decision 5); the cut's accounting (decision 13);
  - ADR-380: the probes' form, `real`'s additive options and ADR-258's retry (decision 1); the route hand-off (decision 2); the NFT-5 record's form and place (decisions 3 and 4);
  - ADR-318, ADR-328 and ADR-345;
  - `docs/build/reports/T97a-nft5-macos.json`, read for its form only.
- **The contracts** (committed): T97's (deliverable 2, AC2, AC5, and its notes); T104's (deliverable 2 and AC3: HOST-05c).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin): REQ-SEC-446 (:2175), with its Appendix A row (:7217); [§7.2](../2_canonical_spec.md#s7-2) (:2127), its section text and part table.
- **Design note:** `docs/design/S4_credentials_egress.md`:
  - :1438 (the row's anchor);
  - F11 (:169: +0.39 ms unpaced, +0.55 and +3.62 ms paced, N = 30 per condition, and the Seatbelt profile adds nothing measurable per request);
  - F12 (:180: each probe's outcome).
- **Leg tables:** `docs/design/X4r1_artifacts/leg-corrections.csv` line 18 (HOST-05c: the REQ-SEC-446 probe set, model-free on the host, N ≥ 5, overhead against the S4 macOS reference); `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` line 62 (INJ-05k: "HOST-05c stays the host probe set").
- **Code** (cited at 264fc1ee, T97a's close; § Notes, "What this ticket builds on").
- **`DEFERRALS.md` rows** (each in full, with every dated note): D-T97-1, with T97a's met-in-part note; D-T97a-1 (REQ-SEC-113's LV-03 COMPOSED leg row, opened at T97a's close, the form of this ticket's leg row); and D-T94m-1.
- **Manifest:** `00_MANIFEST.md`: `§ Cross-cutting invariants`, `§ Operating rules`, `§ Requirement-ID → ticket index` (REQ-SEC-446, :2781 at 264fc1ee) and `§ Plan extensions` (this insert's line).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`; a living file, so it takes no pin): the sections for T59, T60, T94a, T94j.1, T94l.1, T94m, T94n.3, T94n.4, FIX.3, T97, T97a and "Records".

## In scope — deliverables

1. **The request-shape probes on the composed build** (T97's deliverable 2, its probe half; REQ-SEC-446).
   - **Where.** A new test file, `packages/sdk/test/broker-probes.test.ts`, with new support, `packages/sdk/test/probe-support.ts`. It imports `./loopback.ts` first.
   - **The world.** The composed build's SQLite store and T94a's sidecar child, through T94j.1's broker world and T94m's lease fixtures. The scripted loopback upstream is `broker-support`'s `stub`, `stubPreset` and `stubGrants`. A probe client stands in for the sandboxed command, as T94j.1's `CALLER` does, holding its dispatch's minted route (`credentialsOf`).
   - **The seams.** Every probe that starts a broker client (`connectBroker`, `packages/egress/src/client.ts:512`) or a standalone broker (`startEgressBroker`, :984), the gate-refusal and broker-death probes among them (ADR-379, Consumers), passes the `append` and `keyed` seams. A missing one throws `RefusedError` `seam_missing` at `["deps", name]` before any frame or fork (:518, :989; ADR-379 decision 10). A client the composition starts through `composition.egress` takes the composition's own deps, which decision 10 lists among the callers passing both.
   - **The probes.** Each yields its exact typed outcome: its status and its `heniochos-refusal` basis from `EGRESS_BASES` (`egress/src/policy.ts:29–52`), as the egress case lists in `packages/egress/test/` assert it (each probe's line below), with its `egress.request.decided` basis. The deny-by-default probes run under the host's `unmatched: "deny"` and read `default_deny` (`composed-egress.test.ts:93`, :121); the gate refusal reads 403 `budget_exhausted` with the provider-shaped `permission_error` body (`composed-lease.test.ts:127–131`), and its sibling 403 `budget_unavailable` (:461):
     - **Proxied allow:** 200 at the upstream, with the fake key in its `x-api-key` slot only, and in no frame, record or body.
     - **Unknown route token:** 407 `proxy_auth_required` (`broker-cases.ts:179–183`).
     - **Method:** 403 `method_not_allowed` (`cases.ts:628–630`; through the broker, `broker-cases.ts:633`).
     - **Path outside the route:** 403 `path_not_allowed` (`cases.ts:634–635`).
     - **Dot segment:** 403 `path_refused`, never normalized (`cases.ts:644–649`).
     - **Misplaced placeholder:** 403 `placeholder_misplaced`, for each of the body, a second header and another route's slot (`secret-cases.ts:498–501`).
     - **Slot mismatch** (a foreign value in the slot): 403 `credential_slot_mismatch` (`secret-cases.ts:504–507`).
     - **Reflection:** a reflecting upstream (`stub(reflect)`) answers, and the client reads the response scrubbed, the reflection recorded. Three reflections revoking a binding is T60's.
     - **Absolute-form and CONNECT:** each to the case's own second loopback listener, an address literal no grant names, never a host name, 403 `default_deny`; the listener accepts nothing.
     - **`ask` then retry:**
       - an asked destination answers `approval_required` with its approval id, and no connection is held;
       - approved through the run's one continuation (T94j.1's origin-scoped `ask` grant, `egressAsk`), the retry answers 200 on the carved grant at the pushed version.
     - **Gate refusal** (D-T94m-1's reading 7):
       - a model-route request whose body holds only recorded keys, with `max_tokens`, on an account too short is refused by the pre-call gate's provider-shaped 403, as T94m's refused case reads, and nothing reaches the upstream;
       - the same request with an unrecorded key (`temperature`) is refused `budget_unavailable`.
     - **Broker death, through the broker:** the probe client's own dispatch mints its route first. Then, inside the stand-in's program, the case kills its sidecar child by its own handle (`Composed.brokers`, `composed-support.ts:403`) and awaits its death in bounded turns, as T94m's lease-gone case does (`composed-lease.test.ts:219–225`). The client's route request then fails with the typed transport error (`ECONNREFUSED` at the broker's port), and the upstream accepts no connection. The kill never precedes the dispatch: after it, every dispatch's `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`; `client.ts:544–556`). Its mutant re-sends direct after the refusal, in T94n.8a's `fallingBack` form (`composed-lease.test.ts:527–570`), and the upstream's count fails it.
   - **Unknown is never a success.** An `outcome-unknown` answer is an unknown result to a probe, never a success (FIX.3).
2. **The OS probes on the real backend** (T97's deliverable 2, the probes that need the OS; REQ-SEC-446). They go in a new `describe` in the one real-backend file ADR-345 decision 1 names, `tooling/test/sdk-composed-containment.test.mjs`, under its harness, beside T97a's `describe` for its deliverable 1 (:1309–1428).
   - **T97a's form.** Each case is one composed run in the file's `real` form (:236), with T97a's additive options: `env` (the world's imported tool key), `grants`, `unmatched`, `presets` and `route` (ADR-380 decision 1). The dispatch's minted route reaches the command through the wrap's `o.route` (`wrapped`, :171), as T97a's `handOver` gives it (:1245–1265; decision 2): `FIXTURE_ROUTE_KEY` and `FIXTURE_ROUTE_BASE` in `exportCredential`'s `{ recipient: "command", channel: "environment" }` form, and `HTTPS_PROXY` in S4's C0 tunnel-client form. The hand-off is test-only; the LEDGER's OPEN FINDING of 2026-12-11 records the gap, and its fix is the coordinator's ruling before T102. The upstream counts the connections it accepts, as T97a's `upstream` does (:1279–1296).
   - **The checks** read each denial from the child's own output, each working control first.
   - **ADR-258's retry, in T97a's form.** Every positive sandboxed connect to the broker (the direct connect's counterpart) takes T97a's `retried` loop (:1270–1274): only curl's exit 7, a failed connect, retries, at once, up to 3 attempts, each logged as `broker connect attempt <n> of 3: exit <code>`, and any answer the broker gives ends it. Every negative check is one strict try: the keystore reads, the direct connect, and both legs of broker death.
   - **Keystore read:** a sandboxed `/bin/cat` of the case's keystore file and of its KEK file (`kek-file` custody) prints `Operation not permitted`, beside a workspace read that succeeds.
   - **Direct connect:** a sandboxed `/usr/bin/nc -v -z -w 5`, or `curl -v`, straight to the upstream's port prints `Operation not permitted`, and the upstream sees no connection. `nc -z` without `-v` prints nothing on a refused connect, and curl without `-v` prints only `Couldn't connect to server` (`docs/build/runs/T97a.md`; ADR-380, Alternatives). Its counterpart, a request through the broker, reads 200.
   - **Broker death, its direct leg:** the kill falls inside the case's last dispatch, after its route is minted and before its command runs. An additive awaited hook on the case's wrap, run before `t.exec` (`wrapped`, :165–177), kills the case's own sidecar child by its own handle (`real`'s `k`, :237; `Composed.brokers`, `composed-support.ts:403`) and awaits its death. A later dispatch cannot run the leg, because its `load` is refused `egress_unavailable` before its command runs (`run-broker.ts:560–563`; `client.ts:544–556`). That one command runs both legs, read from its standard error at the wrap (`o.stderr`), since the store's keyed content goes with the sidecar (`composed-lease.test.ts:523–525`). A sandboxed `curl -v` through the broker's port prints curl's own line ending `Connection refused`, and the same curl sent direct prints `Operation not permitted`. Exit 7 alone never passes the first leg: the host's intermittent loopback denial also exits 7, printing `Operation not permitted` (ADR-258). A denial there fails the case, is never retried, and is reported to the coordinator. Its control, a request through the broker reading 200 in `retried`'s form, runs in an earlier dispatch of the same run. The case reads the run's end as it falls after the kill and raises no bound (D-T94a-1's 15 s keystore refusal included). The worker records that end, its time and curl's exact refused line on the named Mac in ADR-381.
3. **The per-request overhead** (T97's deliverable 2, its measurement half; REQ-SEC-446).
   - **The script.** A new script, `packages/sdk/test/broker-overhead.ts`, in T72's `nft2.ts` and T97a's `nft5.ts` form (ADR-380 decision 3), exports `runBrokerOverhead`. It imports package entries only, so plain `node` runs it (`packages/sdk/test/nft5.ts:11–32`).
   - **The conditions.** Route requests through the composed broker to one scripted loopback upstream, and direct requests to the same upstream, each through T20's `sampleTiming`: 3 warm-ups apart, N ≥ 5 samples (20 taken), `collection: "isolated"`, on `monotonicClock`, the two conditions one after the other.
   - **The record.** `timingRecord` builds it and `checkTimingClaim` admits it. Its `qualification.durability` names the route path's durable work, never `none` where the path writes (`packages/testkit/src/timing.ts:229`). Each route request through the composed broker is decided and recorded in the run's store: its `authority.decision.recorded` and its `egress.request.decided`, as T97a's egress case reads them (the real-backend file, :1391–1402). So the record names that store and its sync mode in T72's form, `{ store: "sqlite", mode }`, with the mode read from the script's own store (`store.describe().capabilities.durability.mode`; `packages/ledger/test/nft2.ts:188`, :234), as T97a's names its fsync'd fence appends (ADR-380 decision 3).
   - **The report.** Run as `node packages/sdk/test/broker-overhead.ts --out <absolute path>` on the named Mac, it writes `docs/build/reports/T97b-broker-overhead-macos.json` in T97a's report form (`nft5.ts:210–237`; ADR-380 decision 4): `{ recordedAt, load: { start, end }, swap: { start, end }, record, reference, medians }`.
     - `load` is `loadavg()` at each end, and `swap` each end's `/usr/sbin/sysctl -n vm.swapusage` line.
     - `medians` holds each condition's nearest-rank median and their difference.
     - `reference` names S4 F11 (+0.39 ms unpaced, +0.55 and +3.62 ms paced, N = 30 per condition; `docs/design/S4_credentials_egress.md:169`) and states F11's form beside this record's. F11 timed a route request through the spike's child-process broker against a direct request to the same mock upstream, a fresh TCP connection per request, about 110-byte bodies, no TLS, 5 warm-ups per condition discarded (§6.4, :123), in one unpaced and two paced batches (`docs/design/S4_artifacts/spike-egress-broker.md` §6.4, §7). This record times route requests through the composed build's broker, with its decider and its records, the conditions sampled one after the other.
     - No spec row sets a per-request figure (REQ-SEC-446 asks for the overhead reported against this reference), so the report names no target. It holds no verdict.
   - **The checks.** In `broker-probes.test.ts`, as T97a's two checks read its report (the real-backend file, :1445–1495):
     - a short run (N = 5, `parallel-suite`) yields a record `checkTimingClaim` admits, in the committed record's shape;
     - the committed report holds T97a's keys in that order, an admitted record with N ≥ 5 per condition and warm-ups apart, its durability, load and swap at both ends, the medians, F11 named in its reference, and no verdict.
     
     No duration is asserted.
4. **The records.**
   - D-T97-1's met-in-part note, after T97a's, naming this ticket's items with ADR-381.
   - D-T94m-1's note: the gate-refusal probe meets reading 7. The row stays OPEN for REC.2.
   - One kind-V row opened at close, D-T97b-1, in D-T97a-1's form: the HOST row REQ-SEC-446 on LV-05's HOST-05c. No `D-T97b-` id exists at 264fc1ee.

## Out of scope

- **T97's:** the `egress` kit (S0–S4, with `BROKER_CASES` at S3), the `startEgressBroker` example and docs page, R2's seam refusal, ADR-379.
- **T97a's:** the S1 probes, NFT-5's record, the sandbox kit's S6 hook (ADR-380). **T97c's and T97c.1's:** the census scanner, then the census run with its path subset (SD-103; REQ-SEC-445).
- **REC.2's:** D-T94m-1's readings.
- **The live legs:** HOST-05c on LV-05 (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1). **The Linux probes:** T108, T109, T120 (1b). Windows refuses at C0.
- **Later slices:** C1 egress paths (OAuth token sets, `process-env` placements beyond REQ-SEC-412's C0 refusal, remote placements).

## Acceptance criteria

- [ ] AC1 — The request-shape probes (deliverable 1): each probe REQ-SEC-446 lists that runs in `sdk`'s tree yields its exact typed outcome on the composed build. A looser outcome fails its case (another status, another reason, or an unknown answer read as success). Each mutant fails its case:
  - a decider allowing a miss (the absolute-form and CONNECT probes);
  - the route token check accepting an unknown token (the 407 probe);
  - route judging skipped, so the request's method and path, dot segments included, pass unjudged (the method, path and dot-segment probes, each failing);
  - a substitution outside the bound slot;
  - the reflection scrub removed;
  - the asked miss forwarded before approval;
  - the pre-call gate skipped;
  - a fallback to a direct call after broker death. (REQ-SEC-446) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The OS probes (deliverable 2): on the named Mac, the keystore read and the direct connect are each denied by the OS beside their working counterparts, and broker death is refused through the broker and denied direct. Each positive connect to the broker takes ADR-258's retry in T97a's form, and every negative check is one strict try. Each mutant fails its case: a profile granting the keystore path, and a network member widened to the upstream's port. (REQ-SEC-446) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The per-request overhead (deliverable 3): the committed report, in T97a's report form, holds T20's admitted record, with two conditions of N ≥ 5 samples (20 taken) each and warm-ups apart, and the route path's durability. It also holds the run's load and swap, and the medians stated against S4's macOS reference, with F11's form beside its own and no verdict. A short run yields an admitted record of the shape asked. Neither check reads a duration. (REQ-SEC-446) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The package boundary and host safety:
  - **Changes:** no `src` change in any package, and no version move. Only these paths change: the new files named here and the one ADR-345 file. No dependency, lockfile, `package-graph.csv`, `contracts` or schema-registry change.
  - **Imports:** literal only.
  - **Host safety:** rule 5 of T97's worker START holds in every case: the upstream is a scripted loopback endpoint (SD-190's form), and the only child signalled is the case's own sidecar, by its own handle. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The records (deliverable 4):
  - D-T97-1 noted met in part, with this ticket's items, their ADR, close commit and PR;
  - D-T94m-1 noted, the row left OPEN. *(agentic · layer: engineered)*
- [ ] AC6 — Leg closures, a record of the owed legs (closed only by the leg tickets' evidence): the HOST row REQ-SEC-446 on LV-05's HOST-05c (T104 at GATE-LIVE-0; T121 at GATE-LIVE-1), bound to the composed run's build and stores (SR-03). One kind-V row is opened at close, D-T97b-1. The PR and the `BUILD_INDEX.md` row record its leg and leg ticket. *(agentic · layer: engineered)*
- [ ] AC7 — The gate passes on the final tree in the build's forms, as T97's worker START gives them, with the size recorded per deliverable against this budget, read at up to 1.75 times. The watched times are recorded on both Node lines: the real-backend file at its new count against T97a's 20/20 in 32.9 and 30.5 s, and `sdk`'s suite with `broker-probes.test.ts` and its slowest case against 176.7 and 172.0 s. No bound is raised. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — ADR owned: one, ADR-381, the next number at 264fc1ee (T97a took ADR-380), as T97's note of T97a's insert names it. It records:
  - each probe's expected outcome and where it runs;
  - the gate-refusal probe's reading 7;
  - the overhead record's place and form;
  - the cut's accounting for this ticket's items.
  
  It names its consumers: T97c.1, T104, T121 and REC.2 (reading 7). *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here from T97 by ruling 1 for T97. The manifest's generated index keeps it at T97 (Notes). This ticket stamps REQ-SEC-446 whole at C0's macOS slice.

REQ-SEC-446

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the probes reach the composed build through `sdk`'s exports and its test support;
- **enforced safety by default:** deny-by-default egress, each probe to its exact outcome, each check with its case and mutant (§ Notes, "Security cases");
- **secrets:** fake credentials only, and no value in any frame, record or body;
- **live-first acceptance:** no live result is claimed, and the owed leg is a row (AC6);
- **reserved strings;**
- **precedence and the settled-wording table;**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points:**
  - **Two homes for the probes.** The probes the broker decides run in `sdk`'s suite, through the composed build's own sidecar and broker. F11 found the Seatbelt profile adds nothing per request, so a loopback client stands in for the sandboxed command, as T94j.1's does. The three probes the OS decides run in the real-backend file, since no `sdk`-suite case reaches the real backend (ADR-345 decision 1).
  - **The alternative** (the plan check's): all 14 probes as a sandboxed curl in the real-backend file. It is a point for the coordinator (`notes.md`): it costs more real-backend time, and reaches the `ask` continuation only through the real file's world.
  - **Reading 7.** It binds every metered request here. The gate-refusal probe sends a strict body, so its refusal is the gate's, never the estimate's; its sibling shows the estimate's own refusal.
- **What this ticket builds on** (each at 264fc1ee, T97a's close; neither T97 nor T97a changed the `sdk` support and test files cited here, `egress/src/policy.ts` or `secrets.ts`, so their lines are as drafted at 810591cb):
  - **`sdk`'s test support:**
    - `broker-support.ts`: `brokerWorld` :34, `stub` :50, `stubPreset` :66, `stubGrants` :88, `egressAsk` :98, `credentialsOf` :144, `postVia` :149, `connectVia` :171;
    - `composed-support.ts`: `KEY` :78, `composed` :411, `runScripted` :770;
    - `lease-support.ts`, with T94m's refused and broker-gone cases in `composed-lease.test.ts`;
    - `loopback.ts`;
    - `sidecar.test.ts` (the child killed by its own handle).
  - **`egress` 0.6.1:** `src/client.ts`: `createEgressDecider` :129; `connectBroker` :512, which calls `requireSeams` at :518; `startEgressBroker` :984, which calls it at :989, before its fork (ADR-379 decision 10). `src/secrets.ts:170`: only `provider-key` and `service-token` bind at C0.
  - **T20's timing record** (`packages/testkit/src/timing.ts`: `durability` :229–230, `sampleTiming` :262, `timingRecord` :291, `checkTimingClaim` :399), and **T97a's** `packages/sdk/test/nft5.ts` (`runNft5` :144; the report :210–237) with its report, `docs/build/reports/T97a-nft5-macos.json`.
  - **The real-backend file,** `tooling/test/sdk-composed-containment.test.mjs`: 20 cases at 264fc1ee (16 before T97a), 32.9 and 30.5 s on v24 and v26 at T97a's gate.
    - **Its harness:** :135–323 (:123–291 at 810591cb); `wrapped` :165 with `o.route` :171; `real` :236, with T97a's options; `scan` :315.
    - **T97a's block:** :1236–1428. It holds `handOver` :1245, `retried` :1270, `upstream` :1279 and `target` :1298, and the `describe` for its deliverable 1 at :1309, with the writes case :1310 and the egress case :1341. The `describe` for its record's two checks is :1445–1495.
- **ADR owned:** one (AC8; ADR-381). Its consumers:
  - T97c.1 (the keystore-read form, census row 5);
  - T104 and T121 (HOST-05c on LV-05);
  - REC.2 (reading 7's outcome).
- **Shared decisions consumed:**
  - SD-001 and SD-004 (T1); SD-146, SD-147 and SD-148 (T2); SD-024, SD-026 and SD-175 (T3); SD-015 (T16); SD-049 (T20);
  - SD-090 (T46); SD-100 and SD-190 (T59); SD-101 and SD-102 (T60);
  - SD-164 and SD-182 (T94).
- **Kit:** none of its own. The `egress` kit is T97's.
- **Security cases** (the drafter START's ruling 5; each mutant run at the gate by a test-name filter, its source restored, and recorded in the run ledger. A mutant counts as killed only when its case fails on the probe's own outcome assertion, never on a host loopback denial (ADR-258); a mutant run whose failure reads such a denial is run again (ruling 5 for the T97 split, point 3)):

  | check | case | mutant that fails it |
  |---|---|---|
  | deny by default | absolute-form and CONNECT 403 | the decider allowing a miss |
  | only a known route token | unknown token 407 | the token check accepting an unknown token |
  | the route's shape | method, path and dot segment, each 403 with its reason | route judging skipped (each of the three fails; ruling 5 for the T97 split, point 2) |
  | substitution only in the bound slot | misplaced placeholder (three places) and slot mismatch, each 403 | substitution outside the slot |
  | no reflected value | reflection scrubbed and recorded | the scrub removed |
  | `ask` holds nothing until approved | `approval_required`, then 200 on the carved grant | the asked miss forwarded |
  | the gate before the call | provider-shaped 403 on a strict body; `budget_unavailable` on an unrecorded key | the pre-call gate skipped |
  | fail closed on broker death | `ECONNREFUSED` through the broker; `Operation not permitted` direct | a fallback to a direct call |
  | the keystore unreadable | `Operation not permitted` beside a workspace read | the profile granting the keystore path |
  | no direct connect | `Operation not permitted`, upstream sees nothing | the network member widened |
  | exact outcomes only | every probe reads its status and its reason | none: an unknown or a looser outcome fails the case |

- **The requirement index** (form A). The index keeps REQ-SEC-446 at T97, so the validator's `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **Ruled:** by ruling 1 for T97:
  - this ticket's items (point 1);
  - its row (point 4);
  - D-T94m-1's reading 7 (point 6).
- **Points left to the worker, each recorded in ADR-381:**
  - the raw-request helper in `probe-support.ts` (since `postVia` posts to one route only);
  - how the account is made too short for the gate's refusal;
  - the reflecting upstream's count;
  - the overhead's request shape;
  - the overhead record's `qualification.durability`, the store and mode of the route path's records.
- **Confirmed at T97a's close** (264fc1ee; the coordinator's revision START 3 for the T97 split):
  - every anchor above;
  - `egress` 0.6.1, with R2's refusal (option (a));
  - T97a's `describe`, `real`'s options, the route hand-off, the retry loop and the report form;
  - D-T97-1 with T97a's met-in-part note, and D-T97a-1;
  - the gate's figures, above.
- **Hints from earlier gates** (not requirements):
  - The decider's deadline is 2 s.
  - An ask from the unmatched default can never be approved: the cases use an origin-scoped `ask` grant (T94j.1).
  - The loopback guard refuses the global `fetch`, so the transport is `node:http` (T94m).
  - A composed route request records its own `secret.use` permit before the request's decision (T94n.4's consult), so a case that reads the run's decisions expects both, as T97a's egress case does (T97a).
  - In a composed run, a scripted call whose argv held an empty element (`-d ''`) did not run; T97a's bypass uses `-X POST` (`docs/build/runs/T97a.md`, its progress log).
  - The host denied probe 4's first broker connect in each of T97a's three gate runs, and the retry's second attempt connected. Probe 3, the run's second broker connect, connected on its first attempt on both Node lines of the matrix run (`docs/build/runs/T97a.md`).
- **Size** (raw by file, priced at 3.4 times with 2.9 times beside it, and at the rate each file class has measured; T97's plan check priced deliverable 2 at 410 raw, 360 of cases and 50 of support):

  | file | class | raw | 3.4 times | 2.9 times | measured rate | at that rate |
  |---|---|---|---|---|---|---|
  | `packages/sdk/test/probe-support.ts` | support | about 60 | about 204 | about 174 | about 2.4 times | about 144 |
  | `packages/sdk/test/broker-probes.test.ts`, the 12 request-shape probes and their sub-cases | `sdk`-suite cases | about 230 | about 782 | about 667 | about 2.4 times | about 552 |
  | the same file, the overhead record's two checks | report checks | about 15 | about 51 | about 44 | about 2.27 times | about 34 |
  | `tooling/test/sdk-composed-containment.test.mjs`, the three OS probes | real-backend probe cases | about 90 | about 306 | about 261 | about 1.28 times | about 115 |
  | `packages/sdk/test/broker-overhead.ts`, the script | script | about 60 | about 204 | about 174 | about 2.96 times | about 178 |
  | **T97b** | **no `src`; about 335 of cases, 120 of support** | **about 455** | **about 1,547** | **about 1,320** | | **about 1,023** |

  The report `docs/build/reports/T97b-broker-overhead-macos.json` is a generated record and not counted.
  - **The rates** (ruling 1 for the T97 split, point 8: price from measured rates):
    - **Three classes are priced at T97a's own** (`docs/build/runs/T97a.md`, its size table; 787 measured against about 400 raw, about 2.0 times in all):
      - the real-backend probe cases at its deliverable 1, 231 against about 180, about 1.28 times;
      - the script at `nft5.ts`, 237 against about 80, about 2.96 times;
      - the report checks at its record's two checks, 68 against about 30, about 2.27 times.
    - **The `sdk`-suite probes and their support** match no class of T97a's. They are priced at about 2.4 times, the high end of the comparable landed rates (ruling 3 for the T97 split, point 2: T94n.3 about 1.13, T94n.6a about 2.35, T94o about 2.08, T97 about 2.2).
  - **At 3.4 times,** this ticket is about 1,547, about 113 under the read limit of about 1,660; at 2.9 times about 1,320. **At the measured rates** it is about 1,023. Review 3's broker-death hook and the two mutants' cases add about 15 raw to deliverable 2 (ruling 5 for the T97 split, point 4): about 470 raw, about 1,600 at 3.4 times, 1,365 at 2.9 and about 1,055 at the measured rates, all under the read limit; the checkpoint and its stop-past figure stand.
  - **No cut is named before this insert.** With its support at the measured rates (about 322), this ticket passes about 1,660 only once its cases land above about 4.0 times their raw lines. T97a's case classes landed at about 1.28 and 2.27 times (ruling 1 for the T97 split, point 8; ruling 3 for the split, point 2). T96c's case rate (about 9.9 times; about 3,533 for this ticket, with support at 1.8 times) stays the risk the checkpoint guards.
- **Checkpoint.**
  - **What is measured.** The first half is deliverable 1 without the record checks: `probe-support.ts` and the 12 request-shape probes, test-bound, measured when those cases are green. That is about 290 raw (about 986 at 3.4 times, about 696 at the measured rates).
  - **Its share** of the whole is about 0.64 at 3.4 times and about 0.68 at the measured rates. Its stop-past figure is the lower, about 1,660 × 0.64, about 1,060 measured lines (about 1,130 at the measured rates' share).
  - **If the first half passes about 1,060,** the worker commits it green and returns `PLAN-CHECK T97b` with the measured counts. The named cut is deliverable 3, the overhead (script and checks: about 75 raw, about 255 at 3.4 times, about 212 at the measured rates). If needed, deliverable 2 goes with it (about 90 raw: about 306 at 3.4 times, about 115 at the measured rate). They go, by the coordinator's ruling, to T97c.1 (the census run, whose real-backend rows sit in the same file; about 572 under the read limit at 3.4 times) or to a further insert before T97c. T97a took no cut: it landed whole at 787 measured lines, its checkpoint at 203 (ADR-380 decision 6). Only the coordinator takes a cut.
  - **Otherwise** the worker finishes and records the checkpoint's figure either way.
  - **A measured count is never multiplied.** A measured line count is never multiplied by a factor (2.9, 3.4 or any other), which prices only lines not yet written (the coordinator's ruling 2 for T95, point 1, `2026-12-09-T95-ruling-2.txt`, SHA256 `76881533c21cbe349c3d2050acf4c0d612db8d692354bae831706db84c44132a`).
  - **At the gate,** a code fix is measured again. One that takes the total past about 1,660 is a stop, and the coordinator rules. Nothing moves back into T97 or T97a, or past T97c.1.
- **Why this is an insert.** T97's plan check sized T97 past its budget more than three times over at 3.4 times. Ruling 1 for T97 moved the broker probe set here, after T97a and before the census (T97c and T97c.1, by ruling 1 for the T97 split), whose route hand-off its OS probes reuse. This contract was drafted at 810591cb while T97 built, and re-anchored at T97a's close (264fc1ee) before its insert. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
