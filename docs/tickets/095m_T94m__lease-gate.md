# T94m — The broker's lease gate on the composed run

- **Sequence:** 95m of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1, T94k, T94k.1, T94k.2, T94k.3, T94l, T94l.1
- **Run:** `implement-spec spec=docs/tickets/095m_T94m__lease-gate.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the nineteenth of T94's run-time inserts, at chain row 95m, directly after T94l.1. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1).
- T94 kept the surface (ADR-296). T94a built the custody+broker sidecar and the policy reader (ADR-297, ADR-298). T94b assembled `LiveCoreComposition` (ADR-299). T94c started the composed run up to its command path (ADR-300, ADR-301).
- T94d bound the tools plane and the model's per-run ports (ADR-302, ADR-303). T94e bound spend and each run's broker at admission (ADR-304, ADR-305). T94f bound resume and takeover (ADR-306 to ADR-308). T94g and T94g.1 bound the context plane (ADR-309, ADR-310). T94h bound the engine (ADR-311, ADR-312). T94i bound the `eval` field and S0 (ADR-313 to ADR-315).
- T94j and T94j.1 bound the approval flows and the broker's run-time gates: the late-bound decider, and `load`, `mint` and `revoke` at each dispatch (ADR-316 to ADR-318). T94k to T94k.3 bound the instruction set, trust and MCP with the kernel's late admission, skills and the static prefix, and the `sdk` census (ADR-319 to ADR-323). T94l bound content release and governance (ADR-324, ADR-325), and T94l.1 flow facts with secret use (ADR-326) and the raised composition-census bounds (ADR-327).

The coordinator's ruling 0 for T94j gave this insert the broker's lease gate, with REQ-SEC-413 whole. The coordinator's worker ruling 2 for T94h sent it the in-flight stop (D-T94h-1). Rulings 0 for T94l and 2 for T94l gave it D-T50-4's custody facts and D-T84-5's `authorize` and restore ports. Re-priced at 5643d99a on the coordinator's evidence (ruling 2 for T94m, point 4), the whole came to about 2,730 changed lines at the middle, over the read budget of about 1,750. So it was cut before review, three times (Notes, "The cuts taken"):
- **T94m keeps** the lease gate on a fresh run, with its fail-closed refusal, about 1,150 (Notes, "Size").
- **T94m.1,** new at chain row 95m directly after this ticket, takes the custody facts and D-T84-5's `authorize` and restore ports (Out of scope).
- **T94m.2,** new at chain row 95m directly after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`), takes the turn push and the refusal count, and the turn interrupt with the in-flight stop, about 620, with the `kernel` 0.12.0 change (ruling 6 for T94m, point 1).
- **T94n** (95n) takes the lease gate on a resumed run, about 130 (ruling 5 for T94m, point 2; the T94n split's plan, § 2 item 6).

This ticket:
- binds the broker's lease gate on a fresh composed run: REQ-SEC-413's lease gate and its fail-closed refusal, and no more of that id (D-T59-5's `leases`, `estimate` and `renew` clauses; the coordinator's ruling 0 for T94j, points 1 to 3; ruling 6 for T94m, point 1):
  - the in-child `leases`, over budget's `LeaseBroker` and a lease log in the sidecar child, granted through the run's meter in the orchestrator;
  - the in-child `estimate`, by one additive `model` export and one additive `budget` export;
  - the client's `renew`, the guard's renewal by one additive `budget` export;
- leaves REQ-SEC-413's turn count and third-refusal interrupt "Moved to T94m.2", and a resumed run's lease gate "Moved to T94n", each with its interim (deliverables 3 and 4);
- binds REQ-SEC-418 and REQ-OBS-319 on the composed run's model route, which first crosses the real broker here (ADR-305 decision 14).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/`, the sidecar entry's wiring and one test-only internal option (REQ-DX-110). Every mechanism this ticket adds lives in the part that owns it: the estimate over a body in `model`, and its account vector and the renewal in `budget`.

**The reading point is 179c4f0,** T94l.1's close (PR #138), where T94l (a4cf3c4, PR #137) and T94l.1 have landed. Every name is its landed ADR's and code's. The versions there are `contracts` 0.35.3, `kernel` 0.11.0, `budget` 0.4.0, `model` 0.6.0, `egress` 0.4.2, `keystore` 0.2.1, `ledger` 0.17.1 and `sdk` 0.13.0. The worker re-confirms every file, symbol, line and version against the tree it starts from.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160` (D-T59-5's row);
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`;
  - **the rulings that route this ticket's items,** each in `docs/planning/work/_coordinator/`:
    - ruling 0 for T94j, `2026-11-30-T94j-ruling-0.txt`, SHA256 `b3de83d9a25b39e34cac4ef278dd7ec2ee937e8b34d97d6930b38a1d5ba1db83` (point 1: the lease gate; points 2 and 3: the forms of `estimate` and `renew`; point 4, `interrupt`, is T94m.2's);
    - worker ruling 2 for T94h, `2026-12-01-T94h-worker-ruling-2.txt`, SHA256 `bbb2251a3c93167bd353cfdf7e87fc4815e105cdeb4e3459135e702c7683d157` (point 3: the in-flight stop, D-T94h-1, T94m.2's now);
    - ruling 0 for T94o, `2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3` (the letters, T94o being the split's last insert), as the T94n split's ruling below settles T94n;
    - rulings 0 and 1 for T94m, `2026-11-30-T94m-ruling-0.txt`, SHA256 `6b6604302a80c6d2292e8313822b4fc41b7cbd824b3405ff2d2d41c76b516e2f`, and `2026-11-30-T94m-ruling-1.txt`, SHA256 `2ac3ebed13e7e729cc814af028a0119497422010c75e807d663bf812d5ac2792` (with review 1, `docs/planning/work/BUILD/inserts/T94m/review-1.md`, SHA256 `e6385be159b6e145a3efc0e7ebb9ba7629fe1fd9c2a4b9e33f8f5ae9f49e618e`): the earlier leases on resume, the sidecar's dial, `renew`'s form;
    - ruling 2 for T94m, `2026-12-02-T94m-ruling-2.txt`, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad` (the reading point, the census, the re-price and the cut before review); ruling 3 for T94m, `2026-12-02-T94m-ruling-3.txt`, SHA256 `c4ce7420527971688c717eb87308d4b2abbc8e37ac54dfad7d2ad4c0ee843496` (the cut, the size, `model` 0.7.0, the test-only seam member, the re-route notes and the census stand-in);
    - ruling 4 for T94m, `2026-12-02-T94m-ruling-4.txt`, SHA256 `3d8608b14deb75d2b5719cbe1eee1b29bbf0c23f0c293462b91485ba9501c6ff` (with review 2, `docs/planning/work/BUILD/inserts/T94m/review-2.md`, SHA256 `0379afc9619f8fec78ab76abe3e7a4566eb804804af8d14a811b5358fb8f0c2a`): the review's fixes and the version moves; ruling 5 for T94m, `2026-12-02-T94m-ruling-5.txt`, SHA256 `37f358dab0ad457b932fa8bd8d3b70727c26539b4ccc4635702a6289ff115569`: the reading point 179c4f0 and conditional cut 1 taken; ruling 6 for T94m, `2026-12-02-T94m-ruling-6.txt`, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`: T94m.2, and the test-only option on `BuildOptions`;
    - ruling 0 for the T94n split, `2026-12-02-T94n-split-ruling-0.txt`, SHA256 `b058d861126ff2f013dffa4a3823ea988bbf3b0257700165a2e52ef367d495a5`, with its `plan.md`, SHA256 `daa4aedabfcd6e9d6040d94d7e8953fed3f8291c3d07a6766107fbd1fc3a7b37` (§§ 2, 8 and 12), and `carries.md`, SHA256 `7669c85de15d9aa20ae5fc44a086b45560d2b38c4fb5c6d5ede015a6251c9087`, in `docs/planning/work/BUILD/inserts/T94n-split/`: the units T94n to T94n.5 and T94o, for the boundary;
    - worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455` (the C0 gap for `data.*`, for T94m.1);
  - the later inserts' notes for this ticket, each in its ledger lines' § 8, in `docs/planning/work/BUILD/inserts/`: T94k (`1be8e009…dc13`), T94k.1 (`f6e0a720…81a3f2`), T94k.2 (`5200d61a…16c703`), T94k.3 (`8d114cf7…ccc6`) and T94l (`3d937c62…138ecf`). T94l.1's are its committed contract's (`095l_T94l.1__flow-facts-and-secret-use.md`:267, :386); T94j's are its notes, committed at `docs/planning/reviews/2026-12-01_insert-T94j/notes.md`, §§ 2 and 4.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)), with its dated notes.
- **The earlier inserts' committed contracts,** for the boundary only: T94a's deliverable 3 and its host-safety bullet (`095a_T94a__sidecar-entry-and-policy-reader.md`:339, the real entry's dial to a loopback stub by IP literal); T94e's deliverable on the broker at admission; T94f's broker restart; T94j's deliverable 12 and AC9 ("Moved to T94m"); T94j.1's deliverable 6 (the refusal count); T94l.1's, for the seam and the refusal count (:267, :386), which the interim of deliverable 4 rests on.
- **What T94 to T94l.1 landed** (re-confirm each by name):
  - ADR-297 (T94a): decision 1 (the entry's imports, which this ticket amends), decision 2 (the frame tags; the entry's own frames), decision 3 (a fresh broker module per run, one at a time), decision 4 (the lifeline), decision 5 (the starter's fork options), decision 9 (the in-child deps left to their binders) and decision 10 (the placement table: the budget guard in the orchestrator);
  - ADR-299 (T94b): decision 2 (`keystore()` and `egress(start, deps)`), decision 11 (the model route on the brokered handle);
  - ADR-302 (T94d): decision 7 (`identify`'s charge, and the observe-only wrap of the run's meter);
  - ADR-305 (T94e): decision 1 (the run's accounting stream), decision 3 (one account per run, `acct-<run id>`, the run's `env.budget`), decision 4 (the funded keys), decision 6 (the admission bound), decision 7 (the tariff, a typed input), decision 8 (`connectRunBroker`), decision 9 (the order at admission, the model placement's `load` and `mint`), decision 12 (the scripted exchanges under a run's route base), decision 13 (one run at a time) and decision 14 (until this ticket, a model request through the broker fails closed `budget_unavailable`);
  - ADR-307 (T94f): decision 13 (the journal's history and the broker's restart, `brokerRestartOf`), for the boundary with T94n;
  - ADR-318 (T94j.1): decision 3 (the decider's 2 s deadline, which only this ticket's sidecar entry could inject), decision 5 (`load`, `mint` and `revoke` at each dispatch) and decision 9 (the refusal count, for the interim);
  - ADR-323 (T94k.3): decision 7 (the registered entries), decision 8 (the census world's broker stand-in) and decision 9 (the caps' measured times);
  - ADR-326 (T94l.1): decision 2 (each request covered before `model.call.requested`), decision 10 (the permitting routes, the model route among them, that meet no secret-use check), decision 11 (a run with no policy file refused at admission), decision 12 (`FlowProbe`, a test seam on the internal `BuildOptions`) and decision 13 (the census's entries and times);
  - ADR-327 (T94l.1): decisions 1 and 2 (the census child's cap, 180,000 ms, and the four real-tree cases' bound, 240,000 ms).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - bound here, owned elsewhere: [REQ-SEC-413](../2_canonical_spec.md#req-req-sec-413) (spec:2159) and [REQ-SEC-418](../2_canonical_spec.md#req-req-sec-418) (spec:2163), T59's; [REQ-OBS-319](../2_canonical_spec.md#req-req-obs-319) (spec:1752), T43's; REQ-KRN-308 (spec:1936), T35's; REQ-SEC-521 (spec:2093), T59's.
- **Design anchors** (re-confirm at build time): S4:470 (the pre-call estimate), S4:471 (the lease gate and its default size), S4:699–701 (the broker child, `node:` built-ins only, Q-46); ADR-165 (the broker-lease API; "At C0 the lease log is the broker's own"); ADR-210 decision 7 (the lease gate) and its Consequences (the orchestrator owns the renewal).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate) and T94a to T94l.1.
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (at 179c4f0):
  - **The sidecar entry and the composition:** `sdk/child/sidecar.mjs` (:13–51); `sdk/src/defaults/sidecar.ts`, `startCustodySidecar` (:84); `sdk/src/defaults/live.ts`, `LiveCoreComposition` (:96–122), with `keystore()` (:106) and `egress(start, deps)` (:108; :273–278); `sdk/src/defaults/placement.ts`, `AUTHORITY_PLACEMENTS`.
  - **The run's broker** (`sdk/src/defaults/run-broker.ts`): the header (:1–25); `RunBroker` (:112–163); `connectRunBroker` (:166), whose client deps object binds the decider late (:189–215, :192–194); the model placement `model-<run id>` (:170), its `load` at admission (:341); `dispatch`, `load` then `mint` under the gate's ordinal (:389–407); `settled` (:408–416); `close` (:458–461). `sdk/src/defaults/model-route.ts`, `modelRoutePolicy`, the model placement's policy over the Anthropic Messages preset (:54–74).
  - **The run** (`sdk/src/defaults/composed-run.ts`): `BuildOptions`, internal, with its test-only `flow` (:294–310); `StartedRun` (:329–336); `startRun`, which connects the broker (:419), starts the kernel (:444) and closes the broker after the exit (:448–456); `closingWith` (:488–513); `buildRun` (:522), with `runCalls` (:573); the `createRun` wrap (:1508–1530); the env's rejecting `sink` (:1733). For the boundary, `sdk/src/defaults/composed-resume.ts`: `resumeRun` (:56), its broker over `brokerRestartOf` (:111, :125), the options it forwards (:149–154), its close (:164).
  - **The meter's wrap** (`sdk/src/defaults/run-model.ts`): `runCalls` (:122); the meter wrap (:168–183); `identify` (:216–227).
  - **The broker** (`egress/src/broker.ts`): `BROKER_LIMITS` (:74–80); `BrokerLeases` (:138–146); `BrokerDeps.leases`, `.estimate` and `.wait` (:154–158); `serveBroker` (:284); `own` (:290–292); `counted`, the per-placement, turn and basis count (:358–370); the decider's deadline (:371–377); the lease gate `gate`, its renewal ask and its low-water renewal (:414–455); a refusal's provider-shaped 403 (:502–527); the `turn` and `lease` requests (:913–925).
  - **The client** (`egress/src/client.ts`): `BrokerClientDeps.renew` (:293–294); `EgressBrokerHandle` (:357–401); a renewal answered (:552–558); an unbound `interrupt` (:565–572). `egress/src/policy.ts`: `checkAddresses`, a policy literal admitting a loopback address (:235–250); a `loopback-plain` route to a loopback literal (:318–345); `egress/src/presets.ts`, the model-provider preset (:28, :38–41).
  - **The lease, the guard and the meter** (`budget/src/`):
    - `lease.ts`: the header (:1–17); `LeaseGrant` (:47–59); `LeaseLog` and `createMemoryLeaseLog` (:85–94); `LeaseBroker` and `grant`'s request (:111–129, :114–118); `createLeaseBroker` (:199); `grant` (:268–313), whose reservation id is `lease-…` (:287); `fence` (:315); `reserve` (:322); `close` (:394–416);
    - `guard.ts`: the header's reserve-then-consume (:9–14); `GuardView` (:149–165); `ExecutionGuard`, which has no renewal (:166–192); the guard's reservation ids, `guard~…` (:272–274); `meterCharge` (:771–785); `charge`, which prices a call with estimated usage `unpriced` (:786–848, :818–820); `pending`, its read of `meter.exposure` (:881–894); `afterResponse`, whose `unpricedFails` verdict ends a run `budget_unpriced` (:1090–1105);
    - `meter.ts`: the header (:1–23); `settle`, which releases a reservation's whole remainder on proof from the owner run's accounted records, and `hold` (:880–915);
    - `contracts/src/run/budget.ts`: `BudgetMeter` (:25–60); `contracts/src/generated/types.ts`, `ReservationRequest` (:1405–1417), which carries no expiry.
  - **The estimate:** `model/src/pricing.ts`, the heuristic input count (:448–463) and `estimate` over a `ModelRequest` (:472–); `model/src/dialects.ts` and `wire.ts` (no export parses a dialect's request body); `wire.ts:70`, `WIRE_VERSION`, which follows the package version and prints its value (`api/wire.api.json:66–69`).
  - **The tests this ticket changes or follows:** `sdk/test/composed-flow.test.ts`, T94l.1's case that no public input reaches its probe (:288–300), and `approval-support.ts`, which hands `startRun` its options (:123); `sdk/test/broker-support.ts`, T94j.1's loopback stub on an address literal, its sealed preset with a `loopback-plain` route and the test-only loopback grant (:1–31, :49–84); `sdk/test/census.ts`, `REGISTERED`, 41 entries (:132–181); `sdk/test/placement.test.ts`, T94a's assertion of the entry's import list (:171–176), which gains the two packages; `sdk/test/loopback.ts`; `budget/test/lease.test.ts` (T43's settlement with the orchestrator blocked); `egress/test/broker-cases.ts`, `broker/lease-gate-overshoot-and-refusal-loop (INJ-10w)` (:694–).
- **`DEFERRALS.md` rows** (each in full, at 179c4f0):
  - this ticket's: D-T59-5 (its `leases`, `estimate` and `renew` clauses); D-T94-1;
  - for the boundary only: D-T59-2 (REQ-SEC-413's LV-10 leg), D-T43-4 (REQ-OBS-319's LV-05 leg) and D-T59-4 (REQ-SEC-418's HOST row); D-T43-9; D-T94a-1; D-T94j-2 (REC.2's readings of the refusal count); D-T94h-1 (T94m.2's); D-T50-4 and D-T84-5 (T94m.1's).
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, so it takes no pin): the sections for T43, T59, T60, T64, T65, every section from T85 on, T94c to T94l.1 above all, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T35 (SD-082; REQ-KRN-308); T43 (ADR-165); T59 (ADR-210, ADR-211); T60 (ADR-212); T94 to T94l.1 (their ADRs).

## In scope — deliverables

1. **The lease log in the sidecar child** (D-T59-5's `leases` clause; REQ-OBS-319 bound).
   - **Where it lives,** settled from the code. The broker calls `BrokerLeases` synchronously inside its gate (`broker.ts:138–146, :414–455`), and `LeaseBroker.grant` reserves the lease's vector through a `BudgetMeter` (`lease.ts:111–129, :268–313`), which the run's guard holds in the orchestrator (ADR-297 decision 10; the run's `env.budget`, ADR-305 decision 3). So:
     - one `createLeaseBroker` (`lease.ts:199`) per broker module runs in the child, over a lease log in the child (`createMemoryLeaseLog`, `lease.ts:85–94`), and is passed to `serveBroker` as `leases`;
     - its `grant`'s `meter.reserve` is sent over the entry's own frames to the run's meter in the orchestrator (ADR-297 decision 2).
   - **Rejected:**
     - a second log in the orchestrator with copied entries, which would put lease state on the orchestrator's event loop, against REQ-OBS-319 and ADR-210's "no budget state beyond its lease view";
     - a structural `BrokerLeases` in `sdk`, which would be mechanism in `sdk` (REQ-DX-110).
   - **The entry's imports.** The child now also imports `@heniochos/budget` and, for deliverable 2, `@heniochos/model`. Both are `sdk` peers; each imports only `contracts` and `node:` built-ins, so the child's runtime stays `node:` and TypeBox (S4:700, Q-46; ADR-297 decision 1). The ADR amends ADR-297 decision 1's import list, and decision 9's "over the lease log the guard grants into" (D-T59-5's item cell has it too), since the log is the child's. The entry still forks under ADR-297 decision 5's options, and `AUTHORITY_PLACEMENTS` still holds: the guard stays in the orchestrator, and the child holds only the broker's own lease log.
   - **The sidecar's other deps keep their production values** (ADR-297 decision 9): `network`, `trust`, `own`, `wait` and `now`. So the decider's 2 s deadline stays fixed, and ADR-318 decision 3's production margin stands as T94j.1 measured it. The ADR records that this entry, the one place it could be injected, injects nothing, for REC.2.
   - **The log's lifetime.** The ADR states it, and the generation each broker module writes under (`fence`, `lease.ts:315`). It records for REC.2 the C0 reading of REQ-OBS-319's "durable generation fences": the log lives no longer than its child, and the account side is durable through the meter's journal (`meter.ts:1–23`; ADR-305 decision 1). ADR-165 has "At C0 the lease log is the broker's own" and states `budget.lease.*` unstated, so no lease kind is stated here.
   - **The tests** are deliverable 4's.
2. **`estimate`** (D-T59-5's `estimate` clause; the coordinator's ruling 0 for T94j, point 2).
   - **The gap.** The broker takes `estimate(route, body)` (`broker.ts:156`), and with none every metered call is refused `budget_unavailable` (`:421–425`). `model`'s `estimate` takes a `ModelRequest`, not a body (`pricing.ts:472–`), no `model` export parses a dialect's request body, and the guard's map from a charge to an account vector is internal (`guard.ts:771–785`).
   - **The forms, as ruled:**
     - one narrow additive `model` export: the dialect's pre-call estimate over a request body, for `anthropic-messages`, with S4:470's terms (REQ-KRN-308), returning `null` for a body it cannot read;
     - one narrow additive `budget` export: that estimate's account vector on the account's funded keys (ADR-305 decision 4), by the guard's own mapping (`meterCharge`).
   - Each is red first, and each package moves as the semver gate sizes it. `model`'s `WIRE_VERSION` follows its package version and prints its value (`wire.ts:70`; `api/wire.api.json:66–69`), so any `model` move reprints it and sizes `signature-changed` (`tooling/api/semver.mjs:175–181`), as T94g.1's 0.6.0 was: `model` 0.7.0, the coordinator's approved pre-1.0 major (ruling 3 for T94m, point 3), with `sdk`'s and `model-aisdk`'s ranges at `^0.7.0`. If only a breaking form holds for either export, or a shipped cell's plan digest moves, the worker stops for the operator.
   - **The child's inputs.** The child computes `estimate` from the run's tariff (ADR-305 decision 7) and the account's funded keys (decision 4), handed to it in the entry's own frames at admission, before the model placement's `load` (`run-broker.ts:341`), since the module starts at `connectRunBroker`, before the compile that resolves the envelope (`composed-run.ts:419, :564`). Before them, for a body with no `max_tokens` (S4:470's capability record is not the child's) and, where `money:USD` is funded, for one naming a model whose tariff it was not handed, `estimate` answers `null`. It never reads a file or the network for them. The ADR names the frame.
   - **The charge.** Each attempt reserves the estimate within its lease, and a forwarded call settles at its reservation (ADR-210 decision 7). The account's charge of record stays the guard's, as T94d's `identify` names it (ADR-302 decision 7). The meter folds consumption once from the run's stream (`meter.ts:1–23`). So a model-placement lease's account reservation only holds capacity and is settled at its close (deliverable 3), and a call is never charged twice. The guard charges no `exec` call (`guard.ts:1090–1106` is the kernel's calls only), so settling its lease would release what its calls used (`meter.ts:880–904`) and charge them nowhere. An `exec` lease's reservation is instead held and then reconciled on the run's `AccountMeter` (`run-budget.ts:109`; `meter.ts:905–958`): its settled attempts' amounts and its held ones are consumed, and only the unused rest is released. The ADR states this reading, for REC.2.
   - **The tests,** in `model` and `budget`, red first: a body's estimate equals `estimate` for the same request, and a malformed body answers `null`; the vector equals the guard's charge mapping for the same counts.
3. **`renew` over `LeaseBroker.grant`, and the leases' close** (D-T59-5's `renew` clause; the coordinator's ruling 0 for T94j, point 3, as ruling 1 for T94m, point 4, reads it).
   - **The gap.** `ExecutionGuard` has no renewal (`guard.ts:166–192`), and `grant` takes a caller-sized vector (`lease.ts:111–129`). S4:471 sizes a lease by default to the smaller of 10% of the remaining budget and 5 estimated calls, and no `budget` code holds that rule.
   - **The form, as ruled:** one narrow additive async `budget` export, the guard's renewal. It sizes the lease from the guard's view (`GuardView`, `guard.ts:149–165`) by S4:471's rule, fills the grant request (lease id, expiry, in-flight cap, expected revision, retried on a revision conflict; `lease.ts:47–59, :114–118`), and grants through a `LeaseBroker.grant`-shaped function with the run's meter, answering the lease id or null. A funded key is rounded up to a whole unit, and one the view leaves unbounded (`guard.ts:733–765`) takes the five-call term. The conflict is read from the meter's own outcome, since `grant` answers `lease_unfunded` for any refusal (`lease.ts:299–305`). A retry keeps the lease id, so its reservation id (`lease.ts:287`) is never reserved twice, and takes a new operation. The whole step runs in the guard's own serial order (`guard.ts:412–417`), reached inside `budget` with no member added to `ExecutionGuard`, and a lost child answers null, so that order never hangs: the guard reads a revision and then writes at it (`:541–609, :1035–1079`), so a grant committed between ends the run `failed/budget_meter_unavailable`. The ADR names the per-call estimate and the expiry. It is red first, and `budget` moves as the gate sizes it.
   - **The binding.** `BrokerClientDeps.renew` (`client.ts:293–294`), answered at `:552–558`, is the composition's, read late from the client deps object as the decider is (`run-broker.ts:192–194`). It calls that export with a grant-shaped function that has the child grant the lease over the run's meter (deliverable 1), and answers the lease id. A refused reservation, and a placement that is neither the model's nor an `exec` placement holding a dispatch, answer `null`, which the broker turns into `budget_exhausted` (`broker.ts:436–445`). The broker's background renewal at low water (`:446–451`) takes the same path. Before each grant, in the same step, the placement's earlier leases with no live attempt are closed and settled: left to the run's close, each holds its estimates, so the account runs out at the sum of its calls' estimates, not their charges. The orchestrator answers a child's meter frame only for the grant it requested.
   - **The close.** Ahead of the first group that ends the drive (`closingBefore`'s form, `composed-run.ts:1757–1778`, on every fresh run, not only one with servers, :1525), the composition flushes the broker (`client.ts:884–887`): its batch waits 100 ms and a run's stream takes no append after its terminal, so the last call's decided record would be lost. Every `renew` then answers `null`, a renewal in flight is awaited, and each lease the composition granted is closed in the child (`close`, `lease.ts:394–416`) and its account reservation settled on the meter with the run's accounted records as proof (`BudgetMeter.settle`; `meter.ts:880–903`; an `exec` lease's reconciled, deliverable 2), each step retried on a revision conflict. What a terminal or failed exit leaves is closed in `RunBroker.close` (`run-broker.ts:458–461`; `composed-run.ts:448–456, :488–513`). The composition closes only leases it granted, so a run that never renewed sends nothing. A lease granted to the `exec` placement is closed and settled at its dispatch's `settled`, before the `revoke` that drops it from the broker (`broker.ts:1007–1013`), so none outlives its dispatch, and `renew` answers `null` for that placement once its dispatch has settled. A lease with a live attempt (`lease_live`, `lease.ts:399–403`) is closed in `RunBroker.close` once the broker's stop has cut that attempt, which then holds (`broker.ts:680–683, :1031–1033`). Not on a suspended exit: the run's lease is released before `RunBroker.close` runs (`composed-run.ts:452–455, :494–497`; ADR-307 decision 10), and a taker may already have read the accounting stream (`composed-resume.ts:141`), so nothing is written to it then. With the child gone its log is gone: each reservation the meter accepted for a grant is settled without the close, an `exec` lease's consumed whole. The guard's own reservation carries each held call (`guard.ts:9–14`), and the ADR states that a lease holds up to its vector beside the guard's reservations until it closes. No lease is left reserved but one live at a suspension, T94n's to settle.
   - **A resumed run's lease gate: "Moved to T94n"** (ruling 5 for T94m, point 2; the T94n split's plan, § 2 item 6): the earlier child's `lease-` reservations settled from `meter.exposure` at the restart, the restart's re-binding of `renew`, `turn` and `interrupt`, the resumed run's open turn pushed at the hand-over, and their case and mutant. **The interim,** until T94n lands:
     - `renew`, the child's inputs and the close are bound in `connectRunBroker`, which the restart calls too (`composed-resume.ts:111`), so a resumed run's broker is lease-gated afresh, with no code of its own and no case here;
     - an earlier child's lease reservation stays open on the meter after an unclean end, or after a suspended exit that could not settle it (a resumed run's never can, since the kernel has released its lease by then, `kernel.ts:2871–2876`). Reservations carry no expiry (`types.ts:1405–1417`), and the guard reconciles only its own `guard~` ids (`guard.ts:272–274`), so it holds its vector's capacity, and nothing else;
     - a resumed run's refusals count under no turn, as a fresh run's do until T94m.2 (deliverable 4's interim). Each refused call is still refused.

     The ADR names the interim for T94n.
4. **The lease gate on the composed run's model route** (REQ-SEC-413's lease gate and fail-closed refusal; REQ-SEC-418 and REQ-OBS-319 bound; D-T59-5's "its model calls are lease-gated through the real `LeaseBroker`").
   - **The route.** T94e loads the model placement metered, and its requests reach the broker's route base over T94b's model route (ADR-299 decision 11; ADR-305 decision 9). Before this ticket, every such call fails closed `budget_unavailable` (ADR-305 decision 14), so the tests to T94l.1 reach the model through scripted exchanges under the run's route base (decision 12). This ticket's cases send the model's requests through the real sidecar's broker instead.
   - **The upstream.** `modelRoutePolicy` builds the model placement's policy over the Anthropic Messages preset (`model-route.ts:54–74`), whose upstream is `https://api.anthropic.com` (`presets.ts:38–41`). A forwarded call would resolve that name in the child, which loads no test guard. So:
     - one test-only option on the internal `BuildOptions` (`composed-run.ts:294–310`), in T94l.1's `FlowProbe` form (ADR-326 decision 12; ruling 6 for T94m, point 2, amending ruling 3, point 4), replaces the model placement's policy in a test, through `startRun` and `connectRunBroker` (`run-broker.ts:319`). Nothing exports it, and no public or host input, resume, engine or census start binds it. Its route keeps the model-provider preset's `from`, so the route is metered (`broker.ts:501`), and names a loopback stub by IP literal under `tls: "loopback-plain"`, with the literal in `addresses.literals` (`policy.ts:235–250, :318–345`). That is the form of T94j.1's stub preset (`broker-support.ts:49–84`) and of egress's own INJ-10w case (`broker-cases.ts:694–`). The stub serves the recorded exchanges;
     - production keeps `modelRoutePolicy` unchanged, and no test entry or test hook is added to `sidecar.mjs`. As a second guard, the composition refuses (`config_invalid`) a policy from the option any of whose routes is not from a model-provider preset, so no model route escapes the gate (`broker.ts:501`; ADR-305 decision 14);
     - the ADR names the option, and that no production path sets it.
   - **The turn count and the interrupt: "Moved to T94m.2"** (ruling 6 for T94m, point 1). **The interim:** a refused call is still refused. No `turn` is pushed and `interrupt` stays unbound, so nothing is counted per turn and nothing is interrupted, as today. The broker counts each placement's refusals under no turn (`broker.ts:358–370`), so the model placement's count spans the run (ADR-318 decision 9), and a third same-reason refusal on one placement writes `turnInterrupted: true` on its decided record with nothing interrupted. A resumed run's refusals count the same way. The ADR names the interim for T94m.2.
   - **The tests,** on the composed run over SQLite, through `startRun` (`startComposedRun`'s body, with the option) and the real sidecar child, each a case in `sdk`'s suite:
     - **covered:** calls the lease covers are forwarded. Each one's `egress.request.decided` names its lease and amount, the amount equals deliverable 2's estimate for its body, and the amounts on one lease never exceed its vector. The lease's account reservation is accepted on the run's meter before the first attempt, and no request reaches the stub before its attempt's reservation;
     - **refused:** with the account too short to fund a renewal, the call gets the provider-shaped 403 with `heniochos-refusal: budget_exhausted` (`broker.ts:502–527`), and no request reaches the stub. Under `default@1`'s enforced `cost_usd` the refused call reports no usage, the guard prices it `unpriced` (`guard.ts:792–795, :818–820`), and the run ends `failed/budget_unpriced` (`:1102–1104`), fail closed;
     - **the orchestrator held:** with the orchestrator's event loop held, in T43's form (`budget/test/lease.test.ts`), and the stub off the held thread, the response completes and the attempt settles in the child. Once the loop turns, the call's decided record names its lease and amount (REQ-OBS-319's "independent of orchestrator event-loop progress");
     - **charged once:** after the run's close, the account's consumption equals the guard's charge for the run's calls, each lease's reservation is settled with its unused rest returned, and one the broker moved past was settled at the next renewal (deliverables 2 and 3);
     - **the broker gone** (REQ-SEC-418): with the sidecar child killed, the run's next model call fails with a typed transport error, and nothing is dialled directly. The kill is the test's own, by the child's pid;
     - **the `exec` lease:** an `exec` dispatch's metered call renews a lease of its own, which its `settled` closes and reconciles before the `revoke`, the call's amount consumed on the account, so none is open between dispatches; a mutant that leaves it to the run's close and one that settles it whole each fail (deliverables 2 and 3);
     - **the option's check:** a policy from it with a route not from a model-provider preset is refused `config_invalid`, and the mutant without the check fails;
     - **no public input reaches the option:** set on the request, the deps or the seams it has no effect, and no `sdk` export names it or `startRun` (T94l.1's form, `composed-flow.test.ts:288–300`);
     - **resumed: "Moved to T94n"** (deliverable 3); **interrupted, per turn and the `exec` placement's turn: "Moved to T94m.2".**

     The real 2 s renewal wait is reached by no case, since a declined renewal answers at once.
   - **No cell is claimed live.** Each is fixture-verified. REQ-SEC-413's LV-10 leg is D-T59-2 (T105, then T121), REQ-OBS-319's LV-05 leg D-T43-4 (T104, then T121), and REQ-SEC-418's HOST row D-T59-4 (T104, then T121).

   (REQ-DX-110)
5. **Host safety** (START's rules).
   - **No network and no model call.** The model route's upstream is a loopback stub under an address literal (deliverable 4). Every test file, and every child a test forks that dials but the sidecar, loads a no-network or loopback-only guard first, `sdk`'s where it has one. No name is resolved. The sidecar child is the real entry under the spawn-environment options and loads no test guard; its only dial is the broker's, to the loaded route naming the loopback stub by IP literal (T94a's form, `095a_T94a__sidecar-entry-and-policy-reader.md`:339). Test files that reach the broker's listener load `test/loopback.ts`.
   - **Fake credentials only** (`fakeCredential`, T3's convention). Custody is the `kek-file` provider under the test's root (`test/live-support.ts:35–43`), never the OS keychain.
   - **No real home, environment or policy files.** Every root, home, policy file, custody root and store is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **Children.** A child is killed only by the test that started it, by its pid.
   - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules. Its `homedir()` mutant still fails it.
6. **The seam, the census and the stop rule.**
   - **This ticket adds:** deliverables 1 to 4, their tests and one ADR (AC8).
   - **It changes only these, each as its deliverable states:**
     - `sdk`'s `src/defaults/` and its tests, the earlier inserts' assembly code among them where a binding needs it, with one test-only `BuildOptions` member;
     - `sdk/child/sidecar.mjs`: the lease log, the meter's and the tariff's frames, `leases` and `estimate` (deliverables 1 and 2);
     - in `model`, the one additive export of deliverable 2; in `budget`, the additive exports of deliverables 2 and 3. Each is red first;
     - `sdk/test/census.ts`: one registered entry (below);
     - each package's version and each dependent's peer range, only as the gate's verdict moves them.
   - **It changes none of these:**
     - any other export, value or test assertion ADR-296 to ADR-327 name, beyond adding this ticket's exports in T94's form and the entry's two imports in `placement.test.ts` (deliverable 1);
     - any `src` under `contracts`, `kernel`, `ledger`, `authority`, `effects`, `egress`, `keystore`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `context`, `compose`, `sandbox`, `deployment`, `strategies`, `instructions` or `testkit`, or any other `src` under `model` or `budget`;
     - `tooling/registry/kind-fields.json`, a committed schema, T93's or T93a's data, or any plan digest;
     - `sdk`'s dependencies, `package-graph.csv`, or `pnpm-lock.yaml` beyond regenerated peer ranges;
     - `packages/sdk/README.md` (T94o's).
   - **The census** (T94k.3; ADR-323), which this ticket keeps passing:
     - **No component, seam or run joins it.** This ticket adds no shipped component and no `RunEnv` seam the kernel calls. The lease gate binds into the broker client's deps and the sidecar. No mutant run joins its 49.
     - **One registered entry joins** `test/census.ts`'s 41 (T94k.3's contract, :300; T94l.1's form, ADR-326 decision 13): deliverable 3's `budget` renewal export, a part entry the start binds on the run, with its call site under `src/defaults/`. The child's calls (`createLeaseBroker`, `createMemoryLeaseLog` and deliverable 2's two exports) are in `sidecar.mjs`, which `src/index.ts` does not reach, so they are not registered.
     - **No stand-in change.** No member is added to `EgressBrokerHandle` or `CustodyKeystore`: the lease frames travel the entry's own tag through an `sdk` module, and the census world's broker stand-in has no child behind it, so it carries none. The stand-in's `turn` edit is T94m.2's.
     - **The per-run cost** is none on the stand-in, which grants nothing, so no census run asks `renew` and the close sends nothing. With T94l.1's hook one cell's 13 runs took 3,127 ms at the median, at load 23 to 34 (ADR-326 decision 13), against the child's cap of 180,000 ms and the real-tree cases' bound of 240,000 ms (ADR-327). The worker times the census at its gate. T94k.3's caps stop clause binds, read with ADR-327's bounds, and ADR-327's revisit trigger.
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - the model placement's route cannot reach a loopback stub through a test-only `BuildOptions` member without an `egress` or `authority` change, or without a test hook in the entry;
     - the meter's frames cannot reach the run's meter without a new `egress` request op;
     - `estimate` or the renewal holds only in a breaking form;
     - an exported `sdk` interface must change, a member on `LiveCoreComposition` for the lease frames above all;
     - a case of this ticket needs the turn pushed or the interrupt bound;
     - a lease cannot be closed and settled without a `budget` change beyond deliverable 3's export;
     - a shipped cell's plan digest moves;
     - a name ADR-296 to ADR-327 give is missing, or behaves otherwise than its ADR states;
     - a fresh run's lease gate cannot be bound in `connectRunBroker` without breaking a landed resumed-run case.
7. **Records.**
   - One ADR (AC8).
   - **The deferral rows** (AC7):
     - D-T59-5 takes a dated note naming its `leases`, `estimate` and `renew` clauses met here on a fresh run, with its other T94 clauses landed by the inserts its notes name (T94a, T94b, T94e, T94f and T94j.1). It stays OPEN for T94m.2's `turn` and `interrupt`, T94n's lease gate on a resumed run, T94n.4's credential handle and composed REQ-SEC-521 check, and T97's `BROKER_CASES`;
     - D-T59-2, D-T43-4 and D-T59-4 take dated notes naming the composed binding and its tests, and stay OPEN for their legs;
     - D-T94-1 takes a dated note naming this ticket's items and their evidence, with no flip.

     No row is deleted.
   - **The row it opens:** one kind-D row for REC.2, holding the ADR's readings:
     - REQ-OBS-319's "durable" at C0;
     - the lease's reservation beside the guard's, with one charge;
     - S4:471's lease records, `budget.lease.*`, unstated, with the overshoot recorded on `egress.request.decided`;
     - the fixed decider deadline at the sidecar entry;
     - a broker-refused model call ending the run `failed/budget_unpriced` under an enforced `cost_usd`, and S4:471's 10% term refusing a call whose estimate passes a tenth of the remaining budget, with its rounding.
   - **No leg row of its own,** and no close. REQ-DX-110's LV-01 leg row is opened by the split's last insert, T94o, which closes the id and D-T94-1 (the coordinator's ruling 0 for T94o, point 2).
   - **The move.** The run ledger and the PR body record each moved item with the rulings' paths and SHA256s (§ Load).

## Out of scope

- **Everything T94 to T94l.1 hold,** as ADR-296 to ADR-327 record them: among them the decider, `mint`, `revoke` and the approval flows (T94j, T94j.1), the late admission and MCP placements (T94k.1), the census (T94k.3), content release and governance (T94l), and flow facts with the secret-use step (T94l.1).
- **T94m.1 (95m, new, directly after this ticket),** by the cut before review (Notes): D-T50-4's custody facts (the five `keystore.*` kinds in T94c's form for D-T46-7, and their recorder over the `keystore()` port and `CustodyStart.scoped`'s ports, on a custody control stream); and D-T84-5's `authorize` for `data.policy` and the restore ports, bound into T94l's governance, proven under a test-only identity, with the production guarded identity refusing every policy change at C0 and T94l's refusals not flipped (worker ruling 1 for T94l; ruling 3 for T94m, point 1); its `contracts` change is additive, or the operator rules it. Their design is in this insert's notes.md § 11.4.
- **T94m.2 (95m, new, directly after T94m.1),** by ruling 6 for T94m, point 1: REQ-SEC-413's turn count (the client's `turn`) and third-refusal interrupt, by one narrow `kernel` member (`kernel` 0.12.0); REQ-KRN-122 bound; and D-T94h-1's in-flight stop. Its design is in this insert's notes.md, "For T94m.2".
- **T94n (95n, resume I): the lease gate on a resumed run** (deliverable 3's "Moved to T94n").
- **The other units of the T94n split,** by its ruling 0 and plan: T94n's other items, T94n.1's (D-T94j-1, the recovery operations, the MCP reconnection, the rebind), T94n.2's (the read side among them), T94n.3's (the real cells, D-T64a-1, and strong verification), T94n.4's (the credential handle and the composed REQ-SEC-521 check) and T94n.5's (the script insert).
- **T94o (95o), the split's last insert,** `sdk` and `tooling/test/` only: the `sdk` docs page, the plan's trust binding, the budget notice, and the closes of REQ-DX-110, with its LV-01 leg row, and of D-T94-1.
- **Earlier parts:** the lease API (T43), the broker and its client (T59, T60), the estimate (T35).
- **The live closures:** REQ-SEC-413 on LV-10 (D-T59-2; T105, then T121); REQ-OBS-319 on LV-05 (D-T43-4; T104, then T121); REQ-SEC-418's HOST row (D-T59-4; T104, then T121); REQ-DX-110 on LV-01 (T101, then T121).

## Acceptance criteria

- [ ] AC1 — The lease log in the child (deliverable 1). The child runs one lease broker per broker module over its own log, and each grant is reserved on the run's meter in the orchestrator through the entry's frames. The entry's imports are ADR-297 decision 1's plus `budget` and `model`, its other deps keep their production values, the child still forks under decision 5's options, and the placement table holds. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `estimate` (deliverable 2). The `model` and `budget` exports were red first. A body's estimate equals `estimate` for the same request, a malformed body answers `null`, and the vector equals the guard's charge mapping. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — `renew` and the close (deliverable 3). The `budget` export was red first: it sizes by S4:471's rule, fills the grant request, retries on a revision conflict under one lease id, runs in the guard's serial order (a grant beside the guard's own step ends no run, and a mutant outside that order fails) and grants through a `LeaseBroker.grant`-shaped function with the run's meter. A refused reservation answers `null`, and every granted lease is closed and settled by the run's close, but one live at a suspension. A resumed run's lease gate: "Moved to T94n", its interim in the ADR. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The lease gate on the composed run (deliverable 4), through the real sidecar to a loopback stub, the route set by the test-only option:
  - covered calls are forwarded, each record naming its lease and its estimate, and no lease forwards past its vector;
  - an uncovered call gets the provider-shaped 403 with `heniochos-refusal`, and under the enforced default `cost_usd` it ends the run `failed/budget_unpriced`;
  - a held orchestrator does not stop the child's settlement;
  - the account is charged once, an `exec` call's amount among it, and every lease is settled, an `exec` dispatch's at its `settled`, whose two mutants fail; the last call's decided record is committed;
  - with the broker gone, the model call fails typed with no direct dial;
  - a policy from the option with a route not from a model-provider preset is refused `config_invalid`, and the mutant without the check fails; no public input reaches the option;
  - a resumed run's case and mutant: "Moved to T94n"; the turn count, the interrupt and the in-flight stop: "Moved to T94m.2".

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Host safety (deliverable 5).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child but the sidecar loads its guard, and the sidecar dials only the loopback literal. No name is resolved, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The seam and the census (deliverable 6).
  - A `git diff` against T94l.1's close shows changes only where deliverable 6 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check, and plat-410 reads no `sdk` finding.
  - `test/census.ts` passes with the renewal export registered, with no new mutant and no stand-in change, and the gate records its time against ADR-327's bounds. krn-224 still reads `sdk` passed.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The records (deliverable 7).
  - D-T59-5 takes its dated note and stays OPEN for T94m.2, T94n, T94n.4 and T97. D-T59-2, D-T43-4, D-T59-4 and D-T94-1 take dated notes, D-T59-2's naming REQ-SEC-413's turn count and interrupt as T94m.2's.
  - One kind-D row is opened for REC.2.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC8 — One ADR, ADR-328, the next free number at 179c4f0, re-confirmed at the worker's run.
  - **The broker's lease gate on the composed run.** It records:
    - the lease log in the child, its lifetime, each module's generation, the meter's and the tariff's frames, the amended import list of ADR-297 decision 1, and the production deps it keeps;
    - `estimate`'s two exports, the child's inputs and the charge's reading;
    - `renew`'s export, S4:471's rule, the per-call estimate and the expiry, its rounding and the guard's serial order, the grant-shaped function, the leases' close and settlement with an `exec` lease's reconciliation, and a resumed run's interim, for T94n;
    - the interim for T94m.2: REQ-SEC-413 bound for the lease gate and the fail-closed refusal only, no turn pushed, the interrupt unbound, and the third refusal's record with nothing interrupted;
    - the test-only `BuildOptions` policy option, its check, the loopback stub and the registered renewal entry;
    - each version move.
  - It notes that its items land here by the rulings deliverable 7 names. Each point where the spec, S4, K1, ADR-165 or ADR-210 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` passed;
  - `pnpm api` drift and semver: `model` 0.7.0 (`signature-changed`) and `budget` 0.4.1 (`export-added`), with `sdk`'s and `model-aisdk`'s `model` ranges at `^0.7.0` and `budget`'s `^0.4.0` holding in `kernel` and `sdk`. No exported `sdk` interface changes, so the gate sizes no `sdk` move (0.13.0), as a range alone moved none at T94g;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the broker's lease gate on a fresh composed run, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94o, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part: the body's estimate in `model`, and its vector and the renewal in `budget`. `sdk` prices nothing and estimates nothing;
- **enforced safety by default**: no model request leaves the broker without a reservation on a lease the run's meter funds; a call the lease cannot cover is refused, which under an enforced `cost_usd` ends the run `failed/budget_unpriced`; with the broker gone, no fallback to direct network; no authority-bearing component in a sandbox (REQ-SEC-521);
- **one ledger identity**: each call's decided record on the run's stream, and each lease's account reservation on the run's accounting stream, in one store scope;
- **secrets**: fake credentials only; none logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-05 or LV-10 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, schema ids and refusal bodies exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** one (AC8). Its consumers are:
  - T94m.2, which binds the turn and the interrupt over this connection; T94n, which binds the lease gate on a resumed run; T94o, whose docs page describes it;
  - T95, whose flows run composed runs; T97, whose egress kit runs `BROKER_CASES` through the composed broker; T104 and T105, which run the LV-05 and LV-10 legs over this lease gate;
  - REC.2, for the readings marked in it.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-075 (T43); SD-082 (T35); SD-100, SD-190 (T59); SD-101, SD-102 (T60);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182 (T94a).
- **Kit:** none. `sdk` is a composition. Its census is T94k.3's, and its S0 T94i's.
- **The requirement index** (form A, as T94a to T94l.1 use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp:** REQ-SEC-413, REQ-SEC-418 and REQ-SEC-521 (T59's), REQ-OBS-319 (T43's) and REQ-KRN-308 (T35's). REQ-SEC-413 is bound for the lease gate and the fail-closed refusal only. Each landed at its own layer, and its legs are its own rows. The PR names each binding.
- **Ruled:**
  - by the coordinator's ruling 0 for T94j: the lease gate here (point 1); `estimate` by additive `model` and `budget` exports (point 2); `renew` by an additive `budget` export (point 3);
  - by ruling 1 for T94m: the earlier leases on resume (T94n's now), the sidecar's dial and `renew` through a `LeaseBroker.grant`-shaped function (points 2 to 4);
  - by ruling 2 for T94m: the census, the re-price and the cut before review; by ruling 3 for T94m: the cut to T94m.1 in worker ruling 1 for T94l's form (point 1), its conditional cuts (point 2), `model` 0.7.0 (point 3), the test-only seam (point 4, amended by ruling 6) and the re-route notes at this insert (point 5);
  - by ruling 4 for T94m: review round 2's fixes and the version moves; by ruling 5 for T94m: the reading point 179c4f0, conditional cut 1 taken to T94n (point 2) and the T94n split's routing (point 3); by ruling 6 for T94m: T94m.2 and the interim (point 1), the test-only option on `BuildOptions` with its check and case (point 2), and the registered renewal export with one ADR (point 3);
  - by ruling 1 for T94l, point 2, and T94l's review round 1, finding 1: a new member of an exported interface sizes `signature-changed`.
- **Settled from the code** (notes.md § 3 gives each row's evidence):
  1. **The lease log is in the child** (deliverable 1).
  2. **`estimate`'s charge** is the attempt's reservation within its lease, and the account's charge of record is the guard's (deliverable 2).
  3. **`renew`** sizes by S4:471, fills the grant request and grants through `budget`'s export, over the child's lease broker and the run's meter (deliverable 3).
  4. **The model route reaches a loopback stub only through a test-only option,** since its policy hard-codes the Anthropic upstream (deliverable 4).
  5. **No case here needs the turn pushed.** The gate reads the placement's lease and the estimate and never its turn (`broker.ts:413–458`); a `turn` is read only by the count (`:362, :368`).
- **The cuts taken.** Before review (ruling 2 for T94m, point 4; notes.md § 11.3): on the coordinator's prices (an `sdk` case about 46 lines, a part's case about 40, source about 1.975 times its plan), everything routed here came to about 2,730 at the middle:
  - the lease gate with the in-flight stop, about 1,705;
  - the custody facts, about 670;
  - D-T84-5's `authorize` and restore ports, about 355, with the test-only identity worker ruling 1 for T94l requires.

  That is over the read budget of about 1,750. **The cut before review:** the custody facts and D-T84-5's ports, about 1,025, go to **T94m.1,** new at chain row 95m directly after this ticket. They are one coherent concern: the custody plane's records, and the governance ports that read custody. The restore port's `credentials` is keystore's `backup.restore`, whose `keystore.restore.applied` fact the recorder records, so one ticket's cases show both. The custody facts change `contracts`, `keystore` and `kind-fields.json`, so neither T94o (`sdk`-only) nor a resume insert fits them. T94m keeps the lease gate.

  **Then, before the final review** (ruling 5 for T94m, point 2; the T94n split's ruling 0): the first conditional cut, the lease gate on a resumed run, about 130, to **T94n,** by the split's plan, § 2 item 6. Deliverable 3 states its interim.

  **And** (ruling 6 for T94m, point 1), because T94l.1's landing showed this insert's composed cases under-priced: the turn push and refusal count, and the turn interrupt with the in-flight stop and the `kernel` change, about 620, to **T94m.2,** directly after T94m.1. Deliverable 4 states its interim.
- **This ticket's conditional plan-check cut,** if its own plan check sizes it raw over about 1,750: **the held-orchestrator case,** about 65, to T94o, since it is `sdk`- and `tooling/test/`-only (the split's plan, § 8 item 5). REQ-OBS-319's event-loop clause then rests on T43's `lease.test.ts` and the leg (D-T43-4) until it lands.
- **Points for the coordinator, ruled** (ruling 3 for T94m: point 1 accepts T94m.1 as below; point 3 approves `model` 0.7.0):
  1. **The cut before review:** T94m.1 at chain row 95m, with the custody facts and D-T84-5's ports. Or D-T84-5's ports to T94o, which leaves T94m.1 at about 670 and adds about 355 to T94o.
  2. **`model`'s version.** `WIRE_VERSION` follows `model`'s package version and prints its value, so deliverable 2's additive export may size `model` major, as T94g.1's 0.6.0 was. Then `sdk`'s and `model-aisdk`'s ranges follow. This is a pre-1.0 move outside `contracts`, which the coordinator rules.
- **Points left to the worker, each recorded in an ADR:**
  - the lease log's lifetime and each module's generation;
  - the meter's and the tariff's frames, and their tag;
  - the `model` and `budget` exports' names;
  - the renewal's per-call estimate and expiry;
  - the lease's close-and-settle proof;
  - the test-only option's name.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 179c4f0;
  - every name against its ADR (`connectRunBroker`, `RunBroker`, `runCalls`, `closingWith`, `startRun`, `modelRoutePolicy`, `BuildOptions`, `REGISTERED`);
  - spec:1752, :2093, :2159, :2163, :1936 and :4472; S4:470–471 and :699–701.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a test that dials the broker's listener loads a loopback-only guard (chain notes, T59 and T94a).
  - A new async type export is declared in the package's API policy (chain notes, T90 and T62; T94k.3's gate run 1).
  - A member on an exported interface sizes `signature-changed`, even an optional one (chain notes, T94d).
  - A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - Regenerate the API reports after the last edit (chain notes, T68).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp`. Give every validator run `--json` into scratch (chain notes, T69, T89, T94g and T94g.1).
  - `engine-access.test.ts`'s custody-lost case is watched: it failed twice in development under load (chain notes, T94k.1 and T94k.2).
  - `composed-skills-direct.test.ts` is watched: an unexplained `resume_refused` under load in T94l.1's gate run 2, not reproduced (chain notes, T94l.1).
  - A composed run needs a policy file whose grants cover the model route's secret, else it is refused `config_invalid` at admission (ADR-326 decision 11).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
- **Size.** On the coordinator's prices (ruling 2 for T94m, point 4), about 1,150 changed lines raw at the band's middle (about 1,020 to 1,285), against a read budget of about 1,750. By file, with the deliverables each serves:
  - `sdk/child/sidecar.mjs` (1, 2): a source plan of 70, about 140;
  - `sdk/src/defaults/` (1, 3, 4: the meter's frames, `renew`, the closes, the option and its check): a plan of 110, about 215;
  - `model` (2): a plan of 35, about 70, and two cases, about 80;
  - `budget` (2, 3): a plan of 55, about 110, and four cases, about 160;
  - `sdk/test/` (4): eight cases, about 370;
  - 5 and 6: the scan and the registered entry, about 10.

  By deliverable: 1, 3 and 4's binding with the child, about 355; 2 and 3's exports, about 420; 4's cases, about 370; 5 and 6, about 10.

  **The landing.** Review round 3's fixes (the serial renewal with its case, the superseded leases, the `exec` reconciliation, the drive-end close and flush) add about 110 to the figures above, for about 1,260, and the landings below move with them (about 1,540, and at 1.59 about 2,000). At T94j.1's measured rate for composed broker cases, about 92 lines each with their fixtures, the six cases that reach the broker or a stub add about 275, for about 1,430. T94l.1's kept deliverables measured about 1,415 at its checkpoint against about 890 priced, 1.59 times; at that factor this ticket is about 1,830.

  **The worker's checkpoint:** it builds 1 to 3, then 4's cases with the held-orchestrator case last, and measures before that case. If the count with that case (about 65 to 92) and the records' edits passes about 1,750, it returns the per-deliverable breakdown, and the coordinator rules on the one conditional cut above.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750). The coordinator accepted the eight-way cut it proposed (T94 ruling 1), and its later rulings cut the run plane into the inserts T94c to T94l.1.
  - The coordinator's rulings routed the lease gate, the in-flight stop, the custody facts and D-T84-5's ports here, and this ticket's re-price at 5643d99a cut the last two to T94m.1 before review. Ruling 5 for T94m then cut the resumed run's lease gate to T94n, and ruling 6 the turn and the interrupt to T94m.2.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-02: by worker ruling 1 for T94m (`docs/planning/work/_coordinator/2026-12-02-T94m-worker-ruling-1.txt`, SHA256 364473e1b646c7f4196b8cd0f8cedc4a69fe947611d13f863c2f82c801e87ef6), point 1, conditional cut 2 is taken: deliverable 4's and AC4's held-orchestrator case reads "Moved to T94o" (95o), and REQ-OBS-319's event-loop clause rests on T43's `lease.test.ts` and the leg (D-T43-4) until it lands. By its point 2, an approval wait's `ledger.run.suspended` is an in-place continuation, not the drive's end, so renewals go on after it. By its point 4, a body that repeats a JSON key has no estimate. By worker ruling 2 for T94m (`2026-12-02-T94m-worker-ruling-2.txt`, SHA256 `e0d7aa01fcddf1368235fe0d6d5e80568617b892abcdba0423d55fa63ec19d3d`), the lease frames' channel is held in a module-private map keyed by the connected broker's `endpoint`.

> Amended 2026-12-03: deliverable 4's "interrupted, per turn and the `exec` placement's turn: "Moved to T94m.2"" (its tests' list) stands for the interrupted and per-turn cases, and for the `exec` placement's turn reads "Moved to T94n.1". By the coordinator's ruling 2 for T94m.2 of 2026-12-03 (`2026-12-03-T94m.2-ruling-2.txt`, a gitignored work file, SHA256 `2f0d2e45831dcfb03904587fe2f025b20a96f6fe83fe3a9b7f8b2bf30244d6d6`), point 2, T94m.2 (`095m_T94m.2__turn-and-interrupt.md`; see `00_MANIFEST.md`'s `## Plan extensions` line of 2026-12-03T05:03:10Z) pushes the model placement's turn, and the `exec` placement's push, with its composed case and mutant, is T94n.1's (95n). Until then deliverable 4's interim holds for an `exec` dispatch: its refusals count under no turn, and its third same-reason refusal writes `turnInterrupted: true` with nothing interrupted. Nothing else here changes.

> Amended 2026-12-03: where this contract gives T94n (95n) the lease gate on a resumed run (among them :23, :30, :117, :139, :202 and :220), read T94n.9, the T94n split's unit for budget's lease-module gates on the composed build, at chain row 95n of `00_MANIFEST.md`, by the coordinator's ruling 3 for T94n of 2026-12-03 (`2026-12-03-T94n-ruling-3.txt`, a gitignored work file, SHA256 `601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17`), point 1. The resumed run's open turn pushed at the hand-over, with `turn` and `interrupt` bound on the resume, is T94n.1a's, directly after T94n.1, by the coordinator's ruling 4 for T94n of 2026-12-03 (`2026-12-03-T94n-ruling-4.txt`, a gitignored work file, SHA256 `94ff22de3db1bdd2a92142e8eb37a0c94647e287bfdb23c157da5108bb2cb136`), point 3, which revises ruling 3's point 2. Until it lands, ADR-331 decision 12 stands: a resumed run's refusals count under no turn, and its events interrupt nothing. Each refusal still refuses its own call. Until T94n.9 lands, ADR-328 decision 9 stands: a resumed run's broker is lease-gated afresh, and an earlier child's reservation stays open and holds capacity only. Where :183 and :203 give the first plan's letters, read `plan-r2.md` § 6's, by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, a gitignored work file, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`), points 1 and 2: the credential handle, the composed REQ-SEC-521 check and strong verification are T94n.8's, the read side T94n.6's, and D-T94j-1 and the recovery operations T94n.2's.

> Amended 2026-12-04: where this contract's list of the T94n split's other units (:203) gives T94n.1 D-T94j-1 and the recovery operations, in the split's first plan's letters, read T94n.2, the T94n split's unit at chain row 95n of `00_MANIFEST.md` (`095n_T94n.2__resumed-approvals-and-parked-runs.md`), by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, a gitignored work file, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) with its plan `plan-r2.md` § 3. The line's other letters are also the first plan's, and `plan-r2.md` § 3 gives each item's unit. Nothing else here changes.

> Amended 2026-12-09: where the note of 2026-12-02 above (:372) reads "Moved to T94o" for deliverable 4's and AC4's held-orchestrator case, and where the note of 2026-12-03 above (:376) gives T94n.9 the lease gate on a resumed run, read T94n.9a, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.9 (`095n_T94n.9a__resumed-lease-gate-and-held-runs.md`; see that manifest's `## Plan extensions` line of 2026-12-09T05:40:25Z), by the coordinator's ruling 1 for T94n.9 (`2026-12-07-T94n.9-ruling-1.txt`, a gitignored work file, SHA256 `adc80109bf8c43bbb5b21dfca7cb3b5b5d4ed3e3fca99e165c8203c87bb83104`), point 1, which split unit 10 of `plan-r2.md`. From T94n.9a, an earlier child's `lease-` reservations are settled at the next resume's hand-over: a model lease a committed decided record names released on the run's accounted head, and every other one consumed whole (ADR-364). Until it lands, ADR-328 decision 9 stands, and REQ-OBS-319's event-loop clause rests on T43's `lease.test.ts` and its leg (D-T43-4). Nothing else here changes.
