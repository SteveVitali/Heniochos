# T94j — The broker's run-time gates and the approval flows: the decider and an egress ask, `mint` and `revoke`, the approval stages on the composed run, the denied call's answer, approvals and the refold at resume, and strong verification

- **Sequence:** 95j of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i
- **Run:** `implement-spec spec=docs/tickets/095j_T94j__broker-gates-and-approval-flows.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the eleventh of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1). These have landed:

| insert | what it holds | ADRs |
|---|---|---|
| T94 | the surface | ADR-296 |
| T94a | the custody+broker sidecar and the policy-file reader | ADR-297, ADR-298 |
| T94b | `LiveCoreComposition`, its start order, the host port and the per-run macOS sandbox | ADR-299 |
| T94c | the composed coding run's start | ADR-300, ADR-301 |
| T94d | the tools plane, the model ports, the decision point and the real-backend harness | ADR-302, ADR-303 |
| T94e | spend and secrets at admission | ADR-304, ADR-305 |
| T94f | resume and takeover, with the grant set on the record | ADR-306 to ADR-308 |
| T94g and T94g.1 | the context plane | ADR-309, ADR-310 |
| T94h | the engine over the real store | ADR-311, ADR-312 |
| T94i | the eval path and `sdk`'s S0 stage | ADR-313 to ADR-315 |

**The letter map after this ticket** (the coordinator's ruling 0 for T94o; ruling 3 for T94j, point 2):
- T94k: skills, MCP and trust, with T94g.1's instruction set, the `sdk` census and REQ-DX-330's close;
- T94l: content release and data governance;
- T94m: the lease gate, the custody facts, and T94h's in-flight stop;
- T94n: the shared overflow;
- T94o: the `sdk` docs page, and as the split's last insert, the closes of REQ-DX-110 (with its LV-01 leg row) and D-T94-1.

**How this ticket's scope came here.**
- The coordinator's ruling 0 for T94e created this insert for the broker's run-time gates.
- Its rulings 0 and 2 for T94f moved the approval flows and strong verification here.
- Its worker rulings 1 and 2 for T94g.1 moved the resumed run's refold and the denied call's answer here.
- Its ruling 0 for T94j moved the lease gate to T94m, with REQ-SEC-413 whole.

**This ticket:**
- binds the broker's `EgressDecider` on every composed run, and answers an egress `ask` through the approval flows, so a retry after the approval succeeds only on the recorded policy version (D-T59-5's decider clause; REQ-SEC-420, REQ-SEC-421);
- mints a tool placement's credentials at each dispatch and revokes them at its settle, and records the reflection revocation through REQ-SEC-447's `secrets.*` kinds (D-T59-5's `mint`, `revoke` and reflection clauses; REQ-SEC-406);
- binds the approval flows on the composed run (D-T55-6's approval clauses, D-T57-5, D-T58-5, D-T62-4's other deps, D-T65-5's waits and timer):
  - the decide-time ask's record;
  - the kernel's approval waits and timer;
  - stage A through each run's mediator, with the mediator's other deps, `channel` and `proposed`;
  - policy authoring;
  - stages B and C, with the dispatch marker's hook;
- gives a call the kernel denies before any effect its recorded answer, so the next request pairs it (D-T94g.1-1's denied call; D-T94d-2, reading 8);
- binds `resumeApprovals` and the resumed run's refold at a restart (D-T63-3's `resumeApprovals`; D-T78-4's approvals and refold clauses; D-T94g.1-1's cut 1);
- binds the answer case over T94h's approval methods (D-T79-8's and D-T79-6's answer case);
- binds strong verification on the composed run, with the oracle's own placement in the run's admission and a case on real `sandbox-exec` (D-T89a-4's T94 half);
- re-binds every gate it adds at a resumed run's restart, over what T94f leaves (Notes, "What T94f leaves").

The lease gate is deliverable 12, moved to T94m (the coordinator's ruling 0 for T94j, point 1). No conditional item remains (deliverable 13). This ticket closes nothing (Out of scope).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Every mechanism stays in its owning part.

**The reading point.** This ticket is inserted at run time after T94i. Its contract was revised at T94i's close, 45b4576 (PR #130), where these are the versions: `sdk` 0.8.0, `evals` 0.3.0, `contracts` 0.35.3, `kernel` 0.10.0, `context` 0.7.0, `model` 0.6.0, `ledger` 0.16.0, `authority` 0.9.0 and `egress` 0.4.0. `sdk` is `egress`'s only dependent, at `^0.4.0`. So its code citations are at 45b4576, and every T94 to T94i name is cited from its landed ADR. The worker re-confirms every file, symbol, line and name against the tree T94i's close leaves.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/_coordinator/` unless named otherwise, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`;
  - `2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "resume and approvals";
  - `2026-11-29-T94e-ruling-0.txt`, SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498` (point 1), and `2026-11-29-T94e-ruling-1.txt`, SHA256 `010f8b91b38e99cc6953d27660f73c2cce2c95c5b23ba8615aedc900c80a3be6` (points 1 and 2): this insert and its gates;
  - `2026-11-30-T94f-ruling-0.txt`, SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5` (point 2); `2026-11-30-T94f-ruling-1.txt`, SHA256 `c884ed052237939e0e71b024b31c0faed4df1b7c5e7df92dd39ed5f3e7b902b1` (point 3); `2026-11-30-T94f-ruling-2.txt`, SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a` (point 1): the approval flows, the waits and timer, and D-T89a-4;
  - `2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964` (point 5): D-T82-4's `PlacementCredentials` to T94k;
  - `2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a` (point 7): D-T70-8's decider-path clause to T94l;
  - `2026-12-01-T94g.1-worker-ruling-1.txt`, SHA256 `a0d3d091c124d5f913a5421619067ee696340038ad8e5c33f844a962b3cacf1c` (point 1.1), and `2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c` (points 2.4 and 3): the refold and the denied call;
  - `2026-11-30-T94i-ruling-0.txt`, SHA256 `2c2f92db08e62d856952612b4d295ea31e065aee4d013356677466d7b3a227da` (point 4), and `2026-11-30-T94i-ruling-1.txt`, SHA256 `34fadd64467fad1e7af606899823702b3d572c18a3f7ac3c1d2e25b1bdbd1717` (point 3): the forbid layer T94j reuses, and the eval subject's `tests.command`;
  - `2026-11-30-T94m-ruling-0.txt`, SHA256 `6b6604302a80c6d2292e8313822b4fc41b7cbd824b3405ff2d2d41c76b516e2f` (points 1 and 2); `2026-11-30-T94n-ruling-0.txt`, SHA256 `f5784b3f3ebf27813416cc004b600c99982357194ac1bf5cd041d026a9a99f14` (points 1 and 2); `2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`: the letter map, the shared overflow, and the egress ask kept here;
  - the coordinator's rulings for T94j:
    - `2026-11-30-T94j-ruling-0.txt`, SHA256 `b3de83d9a25b39e34cac4ef278dd7ec2ee937e8b34d97d6930b38a1d5ba1db83`;
    - `2026-11-30-T94j-ruling-1.txt`, SHA256 `7e0573d2442c5c3c759422ba4146e5f3a36c3d13f0084bc737f61493fd70e0c5`, with review 1, `docs/planning/work/BUILD/inserts/T94j/review-1.md`, SHA256 `4cdf60a84e95f899deec31109f7bafb167a9fa228448b38711b9765daf9e18d3`;
    - `2026-11-30-T94j-ruling-2.txt`, SHA256 `a6aadbebdbb53be30fba54da770f9847f7b9b8539008d3f38f1ecc08f1fe69f6`;
    - `2026-12-01-T94j-ruling-3.txt`, SHA256 `143b3c5ee7e9492549e36c14dd2e0893b9092f0d7daee7e8c7b8111dde2f6862`;
    - `2026-12-01-T94j-ruling-4.txt`, SHA256 `7b2e580bf215fba8c300a0e9b5fe6eca5f82dc596925b5a03888fb38bead2c57`: the egress ask firm, D-T78-4 met but not flipped, the size with its two plan-check cuts, and the authority-side form ruled out; and the START for this ticket.
- **What T94 to T94i landed** (re-confirm each by name):
  - **ADRs:**
    - ADR-296 (decisions 3 and 10) and ADR-297 (decisions 3 and 9);
    - ADR-301 (decisions 3, 5, 10 and 12) and ADR-303 (decisions 1 to 4);
    - ADR-302 (decision 1: `composedToolPlane`'s adapter) and ADR-305 (decisions 8, 9, 13 and 14: `connectRunBroker`, the order at admission, one run at a time, and the lease gate's fail-closed state);
    - ADR-306 (decision 7: `reopenAuthority`), ADR-307 (decisions 1, 5, 6, 8, 13 and 14: `buildRun`, `handOver`, `runContext` and `runApprovals`, `ResumeBinding`, the broker's restart, and what T94f leaves) and ADR-308;
    - ADR-309 (decisions 6 and 11: call ordinals, `ToolPlane.rejected`) and ADR-310 (decisions 9 to 16, and its point 3 on the denied call);
    - ADR-311 (decisions 3, 4, 5, 10, 12 and 13) and ADR-312;
    - ADR-313 (decisions 7, 8, 12 and 13) and ADR-315.
  - **The run ledgers** `docs/build/runs/T94c.md` to `T94i.md`, `T94g.1.md` among them.
  - **The committed contracts:**
    - `095c_T94c__composed-run-start-and-admission.md`, `095d_T94d__tools-plane-and-model-ports.md` and `095e_T94e__spend-and-secret-bindings.md`;
    - `095f_T94f__composed-run-resume-and-takeover.md` (deliverables 8 and 9);
    - `095g_T94g__context-plane-and-instructions.md` (deliverable 6) and `095g_T94g.1__context-plane-composition.md` (deliverable 6 and AC6);
    - `095h_T94h__engine-over-the-real-store.md` and `095i_T94i__eval-path-and-census.md` (Notes, "D-T89a-4 and the order").
  - **The chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`): from "The composed coding run's start" (T94c) to "The composed eval path and the sdk S0 stage" (T94i), with each section's "Landed facts the later inserts must read".
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin, unchanged at 45b4576). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - for the bindings, each owned by its landed ticket:
    - [REQ-SEC-420](../2_canonical_spec.md#req-req-sec-420), [REQ-SEC-421](../2_canonical_spec.md#req-req-sec-421) and [REQ-SEC-424](../2_canonical_spec.md#req-req-sec-424) (spec:2165–2168);
    - [REQ-SEC-406](../2_canonical_spec.md#req-req-sec-406) (spec:2153) and [REQ-SEC-447](../2_canonical_spec.md#req-req-sec-447) (spec:2176);
    - [REQ-SEC-217](../2_canonical_spec.md#req-req-sec-217) to [REQ-SEC-221](../2_canonical_spec.md#req-req-sec-221) (spec:2267–2271); [REQ-SEC-603](../2_canonical_spec.md#req-req-sec-603) (spec:2280); [REQ-SEC-610](../2_canonical_spec.md#req-req-sec-610) to [REQ-SEC-614](../2_canonical_spec.md#req-req-sec-614) (spec:2286–2290); [REQ-SEC-621](../2_canonical_spec.md#req-req-sec-621) and [REQ-SEC-622](../2_canonical_spec.md#req-req-sec-622) (spec:2295–2296);
    - [REQ-KRN-122](../2_canonical_spec.md#req-req-krn-122) (spec:3014) and [REQ-POS-118](../2_canonical_spec.md#req-req-pos-118) (spec:3032); [REQ-DX-210](../2_canonical_spec.md#req-req-dx-210) (spec:2990);
    - [REQ-KRN-628](../2_canonical_spec.md#req-req-krn-628) and [REQ-KRN-629](../2_canonical_spec.md#req-req-krn-629) (spec:2892–2893).
- **Design anchors** (re-confirm at build time): S4:537 (a reflection's revocation, "proposed basis"); S4 §4.5's decider deadline; S7 §4.2's answer order; E3:463 rule 1 (the verifier's two commands).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T89a and T94a to T94i.
- **The style guide:** `docs/contributing/style.md` (AC15).
- **Code** (at 45b4576; re-confirm against the tree the worker starts from):
  - **The broker's client** (`packages/egress/src/client.ts`):
    - `EgressDeciderDeps` with `point`, `context`, `content`, `record` and `binding` (:82–91);
    - the decider's private mediation constant (:92–99);
    - `createEgressDecider` (:102), with the egress effect on its origin's ordinal (:110, :124), its `ask` (:134–136) and its fault denial (:147–149);
    - the drain's `bindingRevoked` (:387);
    - `load` (:517), `mint`, which refuses a placement with no loaded policy (:675–738, :680), and `revoke`, which forgets the placement's route token and policy (:740–750, :745).
  - **The broker module** (`packages/egress/src/broker.ts`, unchanged since 99fd78f):
    - the refusal count of every reason (:357–369, :525, :727, :787);
    - a metered route (:421–424, :501);
    - the reflection's revocation (:653–666).

    `secrets.ts`: the run's held binding and its reflection count (:260–264), and a revoked binding injects nothing (:297).
  - **Authority** (`packages/authority/src`; `point.ts`, `stage.ts`, `mediator.ts`, `continuation.ts`, `revalidate.ts` and `authoring.ts` unchanged since 99fd78f):
    - `point.ts`: `DecisionPointDeps.requirements` and `current` (:72–75), `requirements` read synchronously (:547), `AuthorityDecisions.approved` (:104–108), and the guard's `use` (:508–531), which reads the call's effect, run and args and consumes a single-use authorization once (:524–528);
    - `decide.ts`: a permit is single-use for an irreversible call or a weakening (:404–413);
    - `stage.ts`: `ApprovalStageDeps` (:115–131);
    - `mediator.ts`: `ApprovalMediatorDeps` (:72–87), `watch` (:93), `resume` (:113) and `scopeOf`'s lookup by ordinal (:237);
    - `continuation.ts`: `standingTtlMs` (:102), `UseDispatch` (:105–109), `ContinuationDeps` with `run`, `route` and `proposed` (:110–128), `hook` (:134), `createApprovalContinuation` (:204), stage B's lookup by ordinal (:610–613, :690–692), stage C's (:895–902) and `tableOf`'s use (:753);
    - `revalidate.ts`: `ResumeApprovals` (:62–71), the deadline's `approval_expired` (:210–211), and `resumeApprovals` with its lookup by ordinal (:294, :314);
    - `authoring.ts`: `PolicyAuthoringDeps` (:51–65), `createPolicyAuthoring` (:210), `binding_changed` (:306, :316);
    - `admit.ts`: `RunAuthority` with `compile` (:139–143), and `tableOf` (:155).
  - **The kernel** (`packages/kernel/src`):
    - `control.ts`: `Timer` (:30) and `ApprovalWaits` (:54–61);
    - `kernel.ts`:
      - `KernelDeps.timer` and `approvals` (:370–374), and the host timer by default (:744);
      - `awaited`, which denies an ask with no waits (:1976–1989), and the turn's close with the suspension (:1990);
      - the unresolved timeout (:2026), and the resume's approvals count (:2855);
    - `resume.ts`: `ResumeBinding.approvals` (:79);
    - `wiring.ts`: `DecisionInputs.context` (:118–119);
    - `approvals.ts`: `ApprovalMediatorPort` and `ApprovalMethodDeps` (:40–51, :58–66).
  - **`sdk`** (`packages/sdk/src/defaults/`):
    - `run-approvals.ts`: `runContext`'s run-only form (:57), and `runApprovals`, whose `channel` defaults false and whose `proposed` answers nothing (:112, :123, :138);
    - `run-decide.ts`: `runDecisions`, whose `point` remembers each decision and whose `gate` recalls it (:53–110);
    - `run-broker.ts`: `connectRunBroker` (:117), with the model placement's `load` and `mint` (:250, :258);
    - `run-tools.ts`: `composedToolPlane`'s adapter, its `begin` and its settles (:229, :280–382);
    - `run-admission.ts`: `runAdmission`'s one placement (:189) and its `resumed` form (:80, :115);
    - `composed-run.ts`: `Resumption` (:209), `buildRun` (:380), the run's approvals (:704, :1057), the resumer's `projections` (:912), and `ResumeBinding` (:1021);
    - `composed-engine.ts`: `approvalMethods` (:544), `run_limit_reached` (:198) and `sweep_pending` (:483);
    - `eval-scorer.ts`: `verifierGuard` (:139).
  - **Contracts:**
    - `src/run/effects.ts`: `MarkerHook` (:63–68) and `EffectPreparation.hook` (:86);
    - `src/authority/seams.ts`: `DecisionPoint.decide` (:63–68), `AuthorizationCall` (:84–88), `AuthorizationGuard` (:95–100) and `ApprovalContinuation` (:182–);
    - `src/sources/egress.ts`: the `secrets.*` bodies (:340–396), with `secrets.reflection.scrubbed`'s `bindingRevoked` (:386–396);
    - `src/generated/registry.ts`: the `secrets.*` kinds (:486–494).
  - **Ledger:** `waits.ts`, `approvalWait` (:105) and `suspendedDraft` (:146).
  - **The sandbox:** `sandbox.ts`, a command's credential environment (:461).
  - **The model:** `wire.ts`, `checkAnthropicRequest` (:85–181), which checks each part on its own and never pairs a call with its result (ADR-310, point 3).
  - **Strong verification** (`packages/verify/src`): `test-command.ts`, `oracleFiles` and `custody` (:116–118), and `TestCommandDeps` (:145–157); `protect.ts`, `PlacementView` and `ProtectionView` (:35–45).
  - **The harnesses:**
    - `tooling/test/verify-protected.test.mjs` (:1–13) and `verify-run.mjs`, T89a's pattern;
    - `tooling/test/sdk-composed-macos.test.mjs`, T94d's real-backend harness (ADR-303 decision 4);
    - `packages/sdk/test/sidecar.test.ts`, T94a's request through the real sidecar to a loopback stub under an address literal;
    - `packages/sdk/test/composed-cells.test.ts`, whose body carries a denied call unanswered (ADR-310, point 3);
    - `packages/sdk/test/engine-access.test.ts` and `engine-resume.test.ts`, T94h's engine and resume forms.
- **`DEFERRALS.md` rows** (each in full, at 45b4576):
  - this ticket's: D-T59-5 (its decider, `mint`, `revoke` and reflection clauses); D-T55-6 (its approval clauses); D-T57-5; D-T58-5; D-T62-4 (its other deps and authoring); D-T63-3 (its `resumeApprovals`); D-T65-5 (its approval waits and timer); D-T78-4 (its approvals and refold clauses); D-T79-8 and D-T79-6 (their answer case); D-T89a-4 (its T94 half); D-T94g.1-1 (cut 1 and the denied call); D-T94d-2 (reading 8); D-T94i-1 (reading 7); D-T94-1;
  - for the boundary only: D-T59-5's lease gate and D-T94h-1's in-flight stop (T94m's), D-T70-8 (T94l's), D-T82-4 (T94k's), D-T94f-2 (T94n's).
- **Earlier tickets:** T55 (ADR-203, ADR-205); T57 (ADR-208); T58 (ADR-209); T59 (ADR-210); T60 (ADR-212, ADR-213); T62 (ADR-218); T63 (ADR-219); T65 (ADR-225); T79 (ADR-262); T89a (ADR-286).

## In scope — deliverables

1. **The broker's decider on every composed run** (D-T59-5's decider clause; REQ-SEC-421; ADR-210 decision 4).
   - The run's broker connection (`connectRunBroker`, ADR-305 decision 8) takes `createEgressDecider` (`client.ts:102`) over:
     - `point`: T94d's decision point (`runDecisions`, ADR-303 decision 1);
     - `context`: `runContext`'s run-only form (`run-approvals.ts:57`; ADR-307 decision 14);
     - `content`: the run's content port, one per erasure scope (ADR-311 decision 4);
     - `record`: the decision's drafts from the point's `drafts`, committed through the run's writer before the verdict returns, inside the decider's deadline;
     - `binding`: the broker's credential binding of the placement's route for a permitted destination, from the placement's loaded policy (T60's pairing).
   - A fault anywhere denies `decider_unavailable` (`client.ts:147–149`).
   - **The tests,** over the real SQLite store and T94a's sidecar, reaching the broker's listener as T94a's sidecar test does:
     - a tunnel miss commits one `authority.decision.recorded` with `net.connect`'s normalized facts only, before the 403, and the deny's code maps onto `egress.basis@1`;
     - a miss's context carries the host clock's instant at the call;
     - the mutant that answers the verdict before its record commits fails.
2. **An egress `ask`, answered by the approval flows** (REQ-SEC-420; ADR-210 decision 5). The egress ask is firmly this ticket's: T94l builds on its builder (the coordinator's ruling 0 for T94n, point 2).
   - **The refusal.** A miss the point answers `ask` is refused at once with 403 `approval_required` and the approval id (`client.ts:134–136`). Its approval request is recorded as deliverable 5 records any decide-time ask.
   - **The lookup.** An egress ask's request names its origin's ordinal (`client.ts:110`), which the tool effect shares, and `proposed(effect: number)` takes only the ordinal (`continuation.ts:126, :611`; `mediator.ts:237`). The ADR states how `proposed` answers an egress approval durably, with a test where a tool ask and an egress ask share one ordinal.
     - **The form,** accepted by the coordinator's ruling 2 for T94j, point 1: `proposed` answers an ordinal's latest durable proposing step, from an index the composition folds from the run's records at its start and at a resume. That step is the tool's intent, or an egress ask's decision once its request is recorded after the intent.
     - The egress effect is rebuilt from the request's recorded `net.connect` arguments (its preview, read back through the run's content reader) through one additive `egress` export, the decider's own effect builder, which `createEgressDecider` then calls. That keeps the decider and the rebuild identical, and keeps the decider's mediation constant (`client.ts:92–99`) out of `sdk`.
     - The index is `runApprovals`' `proposed` (`run-approvals.ts:138`) and the continuation's (deliverable 7). The export sizes `export-added`, a patch before 1.0 (ADR-304 decision 10's reading), so `sdk`'s `^0.4.0` holds; the rebuild calls the builder the decider is built with, and the rebuilt `argsDigest` equals the one the ask recorded (`continuation.ts:690`), as the ADR states.
     - Its C0 limits fail closed, and the ADR records them for REC.2 (ruling 2 for T94j, point 1):
       - a second egress ask on one origin before the first is issued makes the first's stage B refuse `binding_changed`;
       - a re-dispatch of the origin tool effect after its command asked is refused `binding_mismatch`.
   - **The use.** An egress approval passes stages A and B only. Its use is the broker's retry under the pushed version, so no dispatch marker or stage C is involved (stage C reads the effect's intent, `continuation.ts:895–902`).
   - **The push.** Once stage B has minted the grant, the composition recompiles the run's authority (`RunAuthority.compile()`) and pushes the placement's new egress version through `load`, or through `extend` for an extension authorized for the effect (REQ-SEC-424). Either records `egress.policy.loaded` before it pushes (`client.ts:517`). The ADR names which, and what triggers it.
   - **The tests:**
     - an asked miss is refused 403 with its id and holds no connection;
     - after the approval, a retry is refused until the new version is recorded, and then passes;
     - a grant revoked meanwhile denies the retry;
     - a tool ask and an egress ask on one ordinal each pass stage B on their own effect;
     - an egress approval pending at a stop is presented by the index after the resume;
     - the mutant that pushes before recording fails.
3. **`load` and `mint` at a tool placement's dispatch, and `revoke` at its settle** (D-T59-5's `mint` and `revoke` clauses; REQ-SEC-447).
   - Every effect dispatched in a tool placement goes through `composedToolPlane`'s adapter (`run-tools.ts:280–382`; ADR-302 decision 1) or the validator's command (ADR-301 decision 10). At each dispatch, the first included, the composition `load`s the placement's current compiled version, then `mint`s (`client.ts:517, :675–738`). T94e loads only the model placement (ADR-305 decision 9), and `mint` refuses a placement with no loaded policy (`client.ts:680`).
   - The `PlacementCredentials` reach the command as its credential environment (`sandbox.ts:461`). The settle takes `revoke(placement, "settled", effect)` (`client.ts:740–750`), which forgets the placement's route token and loaded policy (`client.ts:745`).
   - The ADR lists each dispatch site and the `expiresAt` it passes, and names how the wrapper tells a dispatch in a tool's `exec` placement from any other, which T94k's MCP calls rely on to skip it (T94k's draft).
   - The model placement's `mint` at admission is T94e's. D-T82-4's MCP placement takes this `mint` in T94k (the coordinator's ruling 0 for T94g, point 5).
   - **The tests,** over a credentialed route that is not on a model preset (a model-preset route is metered, and fails `budget_unavailable` with no lease until T94m, `broker.ts:421–424, :501`; ADR-305 decision 14):
     - each dispatch records `secrets.placement.minted` before its command and `secrets.placement.revoked` after its settle;
     - a second dispatch on the same placement loads and mints again, under a fresh route token;
     - a mutant that skips `revoke` fails.
4. **The reflection revocation** (D-T59-5's reflection clause; REQ-SEC-406, REQ-SEC-447).
   - The broker revokes a binding at its third reflection, and the client records `secrets.reflection.scrubbed` with `bindingRevoked: true` (`broker.ts:653–666`; `client.ts:387`). A revoked binding then injects nothing (`secrets.ts:297`).
   - By the coordinator's ruling 0 for T94j, point 5, that record and REQ-SEC-447's `secrets.*` kinds are the revocation's record, with no `contracts` change. They are registered at 45b4576 (`registry.ts:486–494`; `sources/egress.ts:386–396`).
   - The ADR records D-T59-5's note of 2026-11-17 read this way, for REC.2.
   - **The tests,** through the real sidecar, with a fake credential on a credentialed route that is not on a model preset, and a loopback stub that reflects it:
     - the third reflecting response records `bindingRevoked: true`, and the next request on that binding is not injected;
     - three reflections spread over two dispatches revoke too, since the count is the run's binding's (`secrets.ts:260–264`) and survives `mint` and `revoke`.
5. **The decide-time ask's record, the denied call's answer, and the approval waits and timer** (D-T55-6's `requirements` and ask record; D-T94g.1-1's denied call; D-T65-5's approval waits and timer; REQ-SEC-217, REQ-KRN-122, REQ-POS-118).
   - **The ask's record.** T94d's point takes `requirements` (`point.ts:73`): an asked effect's requirements as captured content, so its approval request commits in the decision's group. Without it, an ask records nothing.
     - `requirements` is read synchronously (`point.ts:547`).
     - So the composition captures an asked effect's requirements before the point decides, through a wrapping `decide` (a Promise, `contracts/src/authority/seams.ts:63–68`) on `runDecisions`' point (`run-decide.ts:93–96`). The ADR names the form.
   - **The denied call's answer** (worker ruling 2 for T94g.1, point 3; D-T94g.1-1). A call the kernel denies before any effect has no record (ADR-303 decision 3, "Not recorded"; D-T94d-2, reading 8). So the next request carries its `tool_call` unanswered, and a real provider may refuse it. `checkAnthropicRequest` admits it today, because it checks each part alone and never pairs a call with its result (`wire.ts:85–181`; ADR-310, point 3).
     - **The form.** One path commits every decision the kernel answers a call with and no effect records: a deny at `env.decide`; once the waits are bound, a deny the revalidator gives an asked call, and `awaited`'s own deny when `suspend` refuses (`kernel.ts:1986–1989`); and, at a resume, an asked call `resumeApprovals` denies, whose step the kernel's re-entry closes with no outcome (`kernel.ts:2350–2363`) while recovery leaves its effect pending (`effects/src/recovery.ts:29`), so the taken-over gate answers it `denied` before the re-entry. That path is the run's own effect gate's `begin` with the remembered decision. A deny settles in its `begin` group (ADR-303 decision 3), so `context`'s fold answers the call with the `denied` settle (ADR-310 decision 11), paired by order, as every answer is (ADR-310 decision 13; `context/src/transcript.ts:229–249`), so the deny's group commits before the batch's next call.
     - The ADR names the path, who commits a kernel ask's decision group, and how the plane's dispatch of an approved call continues an effect so begun. It amends ADR-303 decision 3's "Not recorded", and D-T94d-2's reading 8 is superseded.
   - **The waits.** `KernelDeps.approvals` (`control.ts:54–61`; `kernel.ts:374`) is bound on every composed run in `buildRun` (`composed-run.ts:380`), so a start and a resume both carry it:
     - `suspend`: `ledger`'s `approvalWait` and `suspendedDraft` over the committed request (`waits.ts:105, :146`);
     - `answered`: the mediator's `watch`, or the store's commit notification T94h binds as `wake` (ADR-311 decision 11). `answered` is advisory (`control.ts:57–58`), and the ADR names its source and its credential;
     - `revalidator`: `runApprovals`' (ADR-307 decision 6).
   - **The timer.** `KernelDeps.timer` (`kernel.ts:370`) is one timer the composition takes as an input, the host's by default (`kernel.ts:744`). The timer and the run's clock, the kernel's and `runApprovals`', are injected together.
   - Until now the approval plane failed closed: with no waits bound, the kernel denies an ask (`kernel.ts:1976–1989`). From this ticket on, an ask on a composed run suspends it `awaiting_decision`.
   - **The tests,** on an attended composed run whose user policy layer, under a per-test root, asks for one effect:
     - the ask commits its approval request, with the captured requirements, in its decision's group. Then the turn's close `awaiting_decision` and `ledger.run.suspended` commit in one group (`kernel.ts:1990`);
     - answered, the run continues in place through the revalidator, and nothing before the wait runs again;
     - with the injected timer and clock past the deadline, the call is a typed denial, `approval_expired` (`revalidate.ts:210–211`). A mutant that advances only the timer ends the run `approval_unresolved` (`kernel.ts:2026`);
     - after a denied call, the next request passes `checkAnthropicRequest`, and its body pairs the denied call's `tool_use` with a `tool_result` holding its answer, and, with a permitted call after it in one turn, each `tool_result` with its own `tool_use`;
     - a mutant that drops the denied call's answer fails the pairing assertion. `checkAnthropicRequest` alone does not catch it;
     - mutants: no `requirements` records no request and is denied; no waits denies.
6. **Stage A through each run's mediator, its other deps, and policy authoring** (D-T57-5; D-T62-4's other deps and `createPolicyAuthoring`; REQ-SEC-219, REQ-SEC-603, REQ-SEC-610, REQ-SEC-614).
   - **Stage A** runs only through the mediator `runApprovals` builds for every run, which alone holds the run's writer for it (ADR-307 decision 6). Its `identity` is already the host's `LocalIdentity` behind the closed-session check (ADR-311 decision 10), so this ticket does not bind it again.
   - **The mediator's other deps** (`mediator.ts:72–87`), each bound through `runApprovals`' inputs:
     - `proposed` is deliverable 2's index, in place of `() => undefined` (`run-approvals.ts:138`);
     - `channel` is whether the run's approvals are served now, by T94h's approval methods over the engine plane that holds the run, in place of the `() => false` default (`run-approvals.ts:123`). Without it, `resumeApprovals` invalidates every pending approval, and the mediator holds `route_unavailable`;
     - `issuance` is deliverable 7's continuation's `lookup`;
     - `uncertainty` is the run's recorded clock-uncertainty interval;
     - `enforcement` is the placement's admitted probe, as T94c keeps it;
     - `wake` is T94h's commit notification.

     The ADR names each source, or states one absent at C0 with its default.
   - **Policy authoring:** `createPolicyAuthoring` (`authoring.ts:210`), as D-T62-4 lists its deps. `workspace` is the bound workspace manifest's digest. `fidelity` is the admitted fidelity record's digest, or the C0 stand-in the ADR states. `commit` is the principal's `policy.write`. The ADR states where a committed write goes at C0, or that `commit` refuses typed (for REC.2).
   - **The tests:**
     - an approve answered through the mediator with the request's binding digest commits `authority.approval.resolved` on SQLite, re-decided through stage A's `revalidate` before dispatch;
     - a mismatched digest is refused and recorded, and an ineligible answerer is refused;
     - the route, clock and enforcement holds each refuse their call;
     - a preview whose workspace moved is refused `binding_changed`, with nothing committed (D-T62-4's how-to-verify).
7. **Stages B and C** (D-T58-5; D-T55-6's `approved`; D-T62-4's `mediator.approver`; REQ-SEC-220, REQ-SEC-613).
   - For each run, `createApprovalContinuation` (`continuation.ts:204`) is built over:
     - `run`, and `route`, the run's principal route that the mediator and T94h's `eligible` use (`RunApprovals.route`, ADR-311 decision 10);
     - the run's reader;
     - `ledger`'s `scopeJournal` over the scope's store;
     - `authority` as the run's `RunAuthority`, the reopened one on a resumed run, whose table `tableOf` finds (`continuation.ts:753`; ADR-306 decision 7);
     - `decisions` as `runDecisions`' point and drafts;
     - `approver` as the mediator's;
     - `current` as `runContext`;
     - `proposed` as deliverable 2's index;
     - `dispatch` over the run's effect gate with the effect's ticket;
     - `standingTtlMs` from the run's envelope.
   - An approved call's re-check takes its authorization from the point's `approved` (`point.ts:104–108`). Its preparation takes the stage's `hook(command)` (`continuation.ts:134`) as `EffectPreparation.hook` (`contracts/src/run/effects.ts:86`), through `composedToolPlane`'s adapter.
   - The ADR names where stage B's `continue` is called for an approved resolution.
   - **The tests:**
     - a `run` approval commits its B group on the run's authority control stream and mints one grant;
     - its use dispatches with the C decision in the marker's group;
     - a revoked minted grant denies the use while the carved ask still matches;
     - a mutant that dispatches with no hook fails.
8. **Approvals and the refold at resume** (D-T63-3's `resumeApprovals`; D-T78-4's approvals and refold clauses; D-T94g.1-1's cut 1; REQ-SEC-221, REQ-SEC-621, REQ-SEC-622).
   - **Approvals.** `ResumeBinding.approvals` (`resume.ts:79`) is T63's `resumeApprovals` (`revalidate.ts:294`), bound in `buildRun`'s resume binding (`composed-run.ts:1021`). It runs over:
     - `runApprovals`' revalidator;
     - the mediator's `resume` slice;
     - deliverable 2's index as `proposed`;
     - `runContext`.

     It answers the count that stays pending (`kernel.ts:2855`).
   - **The refold** (worker ruling 1 for T94g.1, point 1.1; worker ruling 2 for T94g.1, point 2.4). T94g's contract, deliverable 6, and T94g.1's AC6 state it, without `resumeInstructions` and `instruction_not_bound`, which follow the instruction set to T94k.
     - The projection is built in `buildRun`, and the resumer's port passes `TRANSCRIPT` and `HANDLE_TABLE` as `projections` (`composed-run.ts:912`; ADR-310 decision 1; ADR-307 decision 3). The ADR states whether a projection of this ticket's own is needed.
     - Every key is the call's ordinal (ADR-309 decision 6).
   - **The landed limits.** A composed resume refuses every re-execution `recovery_unsupported` until T94n (D-T94f-2; ADR-308 decision 1). Re-attaching a recorded placement on the fixture is refused `not_admitted` (D-T94f-2). So each resume case's run is stopped before its first placement, in T94f's and T94h's form (ADR-311 decision 12).
   - **The tests,** each by a fresh composition over the same store, through `resumeComposedRun`:
     - an attended run stopped with an approval pending resumes `awaiting_decision`, with its original deadline kept;
     - one resumed unattended, or with no channel, records the approval's `resume-invalidated` denial and continues, and its next request pairs the asked call's `tool_use` with its `denied` answer;
     - an answer committed before the stop is honoured only after re-validation passes, by a dispatch path the ADR names (the kernel's re-entry closes the step, `kernel.ts:2350–2363`, and recovery leaves the effect `leave_pending`, `effects/src/recovery.ts:29`); if none holds inside the seam, the stop rule fires;
     - the mutant that leaves `approvals` unbound fails the invalidated case;
     - **the refold:** a run stopped after two steps sends, after its resume, a next request whose history holds both steps' items in T94g.1's form; its stable and context chunks by reference wait for revision 2, T94n's (D-T94g.1-1's cut 2; `095g_T94g__context-plane-and-instructions.md`:515; ADR-310 decision 2), so no case asserts them;
     - the ordinal case: with a summariser's call between the two steps, both steps' items are refolded;
     - the mutant projection that reads the kernel's in-memory `history` fails the refold case.

     A parked run's `runs/cancel` keeps `run_not_driven` until T94n (ADR-311 decision 9), so no case cancels one.
9. **The answer case over T94h's methods** (D-T79-8's and D-T79-6's answer case; REQ-DX-210).
   - T94h binds `approvalMethods` (`composed-engine.ts:544`; ADR-311 decision 10) over each run's mediator from `runApprovals`, with `eligible` over `eligibleAnswer` and the run's route, and `credential` from `credentialed` behind the closed-session check. Its listing is empty until this ticket. With deliverable 5, a composed run's ask is pending, so:
     - `approvals/list` answers it with `eligible` for the run's principal;
     - `approvals/answer` with its binding digest resolves it through the mediator, under the principal's own credential (D-T79-6's credential on an answer);
     - another principal's credential is refused before the mediator is asked.
   - A byte scan of the frames, bodies, receipts and errors finds no credential (D-T79-6's how-to-verify).
   - **The landed facts the cases read** (ADR-311 decisions 3, 5 and 13; ADR-312):
     - a run starts through `launch`, one live run at a time (`run_limit_reached`, `composed-engine.ts:198`), after the start-up sweep (`sweep_pending`, :483);
     - receipts are in memory until T94n, so an `approvals/answer` retry after a restart is not replayed. That is a reading ADR-312 already lists.
10. **Strong verification** (D-T89a-4's T94 half; ADR-286; REQ-KRN-628, REQ-KRN-629). It moved here by the coordinator's ruling 2 for T94f, point 1.
    - **The oracle's own placement.** When the run's test command declares `oracleFiles`, the run's admission carries a second `exec` placement, the oracle's, beside the subject's. `runAdmission` admits one placement today (`run-admission.ts:189`; ADR-301 decision 5).
      - The protected entries are denied by a forbid layer of the same form as T94i's eval-subject layer: an `fs.write` forbid over every entry, in both profiles (the coordinator's ruling 0 for T94i, point 4; ADR-313 decision 13).
      - The oracle's root is the handles' writable workspace (D-T89a-4), in T89a's pattern (`verify-protected.test.mjs:1–13`).
      - The validator's `exec` is the oracle placement's handle, not the subject's.
    - **`protection`** (`test-command.ts:156`) answers the two admissions' view (`ProtectionView`, `protect.ts:42–45`): each placement's id, admitted profile and probe report, and the backend's capability record.
    - **`capture`** is keyed in the run's erasure scope, and `custody` (`test-command.ts:118`) is declared as that scope.
    - **An eval subject.** By the coordinator's ruling 1 for T94i, point 3, an eval subject's in-loop `tests-pass` runs the case's `tests.command`, so this protection covers the subject's runs of that command.
    - **The `sdk` tests:**
      - the view is the two admissions';
      - an oracle bound to the subject's handle is refused `oracle_unprotected`, with nothing started, and so is a subject profile that does not deny the entries (D-T89a-4's how-to-verify);
      - the captures are keyed in the run's scope.
    - **The case on real `sandbox-exec`,** in `tooling/test/`, in T89a's pattern, over T94d's real-backend harness (`sdk-composed-macos.test.mjs`; ADR-303 decision 4):
      - the subject's edit of the protected test is refused;
      - the oracle's placement demonstrates a good patch and refutes a bad one;
      - an unprotected oracle refuses `oracle_unprotected` with nothing started.

      No process outlives the case.
    - **The note it owes:** T100's fixture note, D-T89a-4's T100 half (ledger lines § 5).
11. **The gates at a resumed run's restart** (ADR-307 decisions 5, 13 and 14).
    - The resume reconnects the run's broker through `connectRunBroker` with `brokerRestartOf`'s `appended`. This ticket's decider (deliverable 1) and `load`, `mint` and `revoke` (deliverable 3) join that connection on a resumed run as on a fresh one, over the taken-over writer `handOver` binds.
    - This ticket's waits, continuation, `requirements`, index and denied-call path (deliverables 2, 5 and 7) are built in `buildRun`, over `runApprovals` on the taken-over writer and the reopened authority.
    - **The tests:** after a takeover, a miss commits its decision through the taken-over writer, a dispatch loads, mints and revokes, and an ask suspends with stage A's wait. A mutant that binds the fresh run's writer fails.
12. **The lease gate: moved to T94m** by the coordinator's ruling 0 for T94j, point 1, with REQ-SEC-413 whole and the client's `turn`. Points 2 to 4 (`estimate`, `renew` and `interrupt`) are T94m's.
    - Until T94m, a metered model call through the broker fails closed `budget_unavailable` (ADR-305 decision 14). This ticket's tests reach the model through the scripted exchanges under the run's route base, as T94e's do, and its broker cases use routes off the model presets, so none crosses the lease gate.
    - **The refusal count.** The broker counts refusals of every reason, not only budget ones (`broker.ts:357–369, :525, :727, :787`). So this ticket's denies and asks can reach a third same-reason refusal, and record `turnInterrupted: true` with no interrupt bound until T94m.
      - The ADR names each case that reaches one, so that T94m's worker re-runs them once `interrupt` is bound and the turn is interrupted (the coordinator's ruling 0 for T94m, point 2).
13. **The conditional items: none remain.**
    - T94f's fence case went to T94n (the coordinator's ruling 4 for T94f).
    - T94e's two plan-check cuts went to T94n (the coordinator's ruling 3 for T94e).
    - T94g's deliverable 6 is now firm here, as deliverable 8's refold (worker rulings 1 and 2 for T94g.1).
14. **Host safety** (START's rules).
    - **No network and no model call.** The model route is T94e's scripted exchanges under the run's route base. A request through the broker reaches only a loopback stub under an address literal. Every test file, and every child a test forks that dials, loads a no-network or loopback-only guard first, `sdk`'s where it has one.
    - **Fake credentials only** (`fakeCredential`, T3's convention).
    - **No real home, environment or policy files.** Every root, home, policy file, store and backend state root is under a per-test temporary root, removed after. No test passes Node's own environment object.
    - **Children.** A child is killed only by the test that started it, by its pid or the process groups the fence registry recorded.
    - **Real `sandbox-exec`** runs only in `tooling/test/`, in T89a's pattern, over the built packages.
    - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules, and its `homedir()` mutant still fails it.
    - **The validator.** Every `check-build-memory.sh` run takes `--json` into the worker's scratch directory (chain notes, T94g.1).
15. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 11, with their tests and three ADRs (AC14).
    - **It changes only these:**
      - `sdk`'s `src/defaults/` and its tests, the earlier inserts' assembly code among them where a binding needs it;
      - `tooling/test/`: deliverable 10's case;
      - in `egress`, the one additive export of deliverable 2's form (the coordinator's ruling 2 for T94j, point 1), red first, with `egress` moving as the gate sizes it. `sdk`, its only dependent, keeps `^0.4.0` unless the gate requires otherwise.
    - **It changes none of these:**
      - any export, value or test assertion ADR-296 to ADR-315 name, beyond adding this ticket's exports in T94's form;
      - any other `src` under `ledger`, `effects`, `kernel`, `budget`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `verify`, `context`, `compose`, `authority`, `sandbox`, `contracts`, `deployment`, `strategies`, `instructions`, `evals` or `testkit`;
      - `sdk/child/sidecar.mjs` (T94m's, with the lease gate);
      - any `contracts` peer range, T93's or T93a's data, or any plan digest;
      - `sdk`'s dependencies, `package-graph.csv` or `pnpm-lock.yaml`;
      - `packages/sdk/README.md` (T94o's);
      - `verifierGuard` (`eval-scorer.ts:139`; ADR-315), since this ticket takes no authority-side form for it (Notes, "The verifier's guard").
    - **The census.** It lands at T94k, after this ticket, so at this ticket's close krn-224 still reads `sdk` pending (ADR-314 decision 3; T94i's chain note). T94k's census and its missing-binder mutants cover the `RunEnv` seams this ticket newly binds.
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases:
      - a seam ADR-307 decision 14 names is missing, or behaves otherwise than its ADR states;
      - `proposed` cannot tell an egress approval's effect from its origin's without an `authority` change;
      - the run's gate cannot begin a kernel-denied or kernel-asked call's effect from the decide path, or the plane cannot continue one so begun, without a `kernel` or `effects` change;
      - stage C's hook cannot reach the dispatch marker through `composedToolPlane`'s adapter;
      - the oracle's placement cannot join the run's admission through `runAdmission`;
      - an approved egress grant cannot be recompiled into a placement's version without an `authority` or `egress` change beyond deliverable 2's export;
      - a T94 to T94i name is missing, or behaves otherwise than its ADR states.
16. **Records.**
    - Three ADRs, ADR-316 to ADR-318, re-confirmed at the worker's run (AC14).
    - **The deferral rows** (AC13):
      - **Flipped DONE** under the date rule, or carrying their met-not-flipped notes: D-T55-6, D-T57-5, D-T58-5, D-T62-4 and D-T65-5. Each flips only when every earlier clause's ticket has landed it, as its dated notes record. D-T62-4's flip names `proposed` and `channel`, which its coordinator's note of 2026-11-30 gave T94f, as bound here over T94f's defaults (`run-approvals.ts:123, :138`).
      - **Dated notes,** each row staying OPEN for what another ticket holds:
        - D-T78-4: its approvals and refold clauses met here; its checkpoint case over the composition and the action table's re-executions are T94n's (D-T94f-2), so T94n flips it (the coordinator's ruling 4 for T94j, point 2);
        - D-T63-3: its recovery operations, T94n (D-T94h-1), its re-dispatch and unfenced-repeat cases, T94n (D-T94f-2), and its compensation routing, REC.2 (D-T94f-1);
        - D-T59-5: the lease gate, T94m; `BROKER_CASES`, T97;
        - D-T79-8 and D-T79-6: their release clauses, T94l;
        - D-T89a-4: its T100 half;
        - D-T94g.1-1: cut 1 and the denied call met here; cut 4, T94k; cuts 2 and 3, T94n;
        - D-T94d-2: reading 8 superseded by deliverable 5's denied-call record;
        - D-T94i-1: reading 7's authority-side form ruled out here (ADR-316), for REC.2's ruling;
        - D-T94-1.

      No row is deleted.
    - **The rows it opens:** one kind-D row for REC.2, holding the ADRs' readings:
      - the reflection's record (D-T59-5's note of 2026-11-17);
      - the egress approval's proposing step and its limits;
      - `answered`'s source and `channel`'s reading;
      - the policy write at C0;
      - the fidelity digest's stand-in.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by T94o, the split's last insert, which closes the id.
    - **The move.** The run ledger and the PR body record each moved item with the rulings' paths and SHA256s (§ Load).

## Out of scope

- **Everything T94 to T94i hold:**
  - the surface (T94; ADR-296);
  - the sidecar and the policy reader (T94a);
  - the assembly and `sandbox(request)` (T94b);
  - the start and admission (T94c);
  - the decision point, the tools plane and the model ports (T94d);
  - spend and secrets at admission (T94e);
  - resume and takeover, with `runApprovals` and `runContext` (T94f);
  - the context plane (T94g, T94g.1);
  - the engine (T94h);
  - the eval path and S0 (T94i).
- **T94k (95k):** skills, MCP and trust; D-T82-4 whole, with its `PlacementCredentials` over this ticket's `mint` (the coordinator's ruling 0 for T94g, point 5); T94g.1's instruction set with `resumeInstructions`; the `sdk` census and REQ-DX-330's close.
- **T94l (95l):** content release and data governance; D-T70-8 whole, with its decider-path `checkSecretUse` over this ticket's decider (the coordinator's ruling 0 for T94h, point 7); D-T79-8's and D-T79-6's release clauses.
- **T94m (95m):** the lease gate, deliverable 12, with REQ-SEC-413 whole, the client's `turn` and the forms of points 2 to 4 (the coordinator's ruling 0 for T94j); the custody facts; T94h's in-flight stop (D-T94h-1).
- **T94n (95n), the shared overflow:** this ticket's plan-check cuts, if taken; the action table's re-executions and the recovery operations (D-T94f-2, D-T94h-1).
- **T94o (95o), the split's last insert:** the `sdk` docs page, and the closes of REQ-DX-110, with its LV-01 leg row, and of D-T94-1. This ticket closes nothing.
- **Earlier parts:**
  - the broker and its client (T59, T60);
  - the decision point (T55);
  - the approval stages, the mediator, authoring and the revalidator (T57, T58, T62, T63);
  - the kernel's waits (T65);
  - the engine's methods (T79);
  - the protected oracle (T89a).
- **The live closures:**
  - LV-04 (T115), whose approval legs run over this ticket;
  - LV-05 (T104), whose broker legs run over it;
  - LV-02 (T103), whose kill with an approval pending resumes through deliverable 8;
  - LV-01 (T101), whose G0-01t runs strong verification. The provider's acceptance of a paired denied call is marked for a live leg (ADR-310), which no later contract names yet; the coordinator routes it.

## Acceptance criteria

- [ ] AC1 — The decider and an egress ask (deliverables 1 and 2).
  - A miss commits its decision with normalized facts only before its 403, and the answer-first mutant fails.
  - An asked miss is refused 403 `approval_required` with its id. After the approval, a retry passes only once the new version is recorded, and a revoked grant denies it.
  - A tool ask and an egress ask on one ordinal each pass stage B on their own effect, and an egress approval pending at a stop is presented after the resume.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `load`, `mint`, `revoke` and the reflection (deliverables 3 and 4).
  - Each dispatch loads and mints before its command and revokes after its settle, and the next loads and mints again under a fresh token. The no-revoke mutant fails.
  - The third reflection, in one dispatch or across two, records `bindingRevoked: true` through `secrets.reflection.scrubbed`, and the binding injects nothing after.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The ask's record, the denied call's answer and the waits (deliverable 5).
  - An ask commits its request with its captured requirements in its decision's group, then the turn's close and the suspension in one group.
  - It continues in place once answered, through the revalidator only.
  - With the timer and clock past the deadline it is denied `approval_expired`, and the timer-only mutant ends `approval_unresolved`.
  - After a denied call, the next request passes `checkAnthropicRequest` with the denied call's answer paired, and the answer-dropping mutant fails.
  - The no-`requirements` and no-waits mutants fail.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — Stage A, the mediator's deps and authoring (deliverable 6).
  - An approve through the mediator commits `authority.approval.resolved` on SQLite, re-decided before dispatch.
  - A mismatched digest, an ineligible answerer and each hold are refused.
  - A moved workspace refuses the preview `binding_changed`.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Stages B and C (deliverable 7). A `run` approval mints in its B group, and its use commits the C decision with the marker. A revoked minted grant denies, and the no-hook mutant fails. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Approvals and the refold at resume, and the answer case (deliverables 8 and 9).
  - A resumed attended run stays `awaiting_decision` with its deadline, and an unattended or channel-less one records `resume-invalidated`. An answer from before the stop is honoured only after re-validation, and the unbound mutant fails.
  - The resumed run's next request holds both earlier steps' items, a summariser's call between them included; the by-reference clause is T94n's, with revision 2. The in-memory-`history` mutant fails.
  - `approvals/list` shows the pending approval with `eligible`. `approvals/answer` resolves it under the principal's own credential, another's is refused, and the byte scan finds no credential.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Strong verification (deliverable 10).
  - The run's admission carries the oracle's placement, with the forbid layer in both profiles, and `protection` answers the two admissions' view.
  - An oracle on the subject's handle, or a subject profile without the denial, is refused `oracle_unprotected`, and the captures are keyed in the run's scope.
  - On real `sandbox-exec`, the subject's edit is refused, the oracle demonstrates a good patch and refutes a bad one, and an unprotected oracle starts nothing.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The gates at a resumed run's restart (deliverable 11): after a takeover, the decider, `load`, `mint`, `revoke` and the waits work over the taken-over writer, and the fresh-writer mutant fails. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — Moved to T94m, by the coordinator's ruling 0 for T94j, point 1, with REQ-SEC-413 whole. Points 2 to 4 are T94m's. The ADR names the cases that reach a third same-reason refusal (deliverable 12). *(deterministic · layer: fixture-verified)*
- [ ] AC10 — The conditional items (deliverable 13): none remains, and the run ledger records where each went. *(agentic · layer: engineered)*
- [ ] AC11 — Host safety (deliverable 14).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child loads its guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC12 — The seam (deliverable 15).
  - A `git diff` against T94i's close shows changes only where deliverable 15 allows them.
  - Each new `sdk` export is under `src/defaults/` and classed for T94's no-mechanism check. plat-410 reads no `sdk` finding, and krn-224 reads `sdk` pending.
  - T93's, T93a's and T94's to T94i's tests pass unchanged, except the export lists they hold. Those that held the approval plane closed, or a denied call unanswered (`composed-cells.test.ts`), move under this AC.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC13 — The records (deliverable 16).
  - The rows deliverable 16 names are flipped DONE under the date rule, or carry their met-not-flipped notes.
  - The noted rows each take a dated note naming the clause met here and the rest's ticket, and stay OPEN.
  - The REC.2 row is opened.
  - The PR and the run ledger record each move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC14 — Three ADRs, ADR-316 to ADR-318, re-confirmed at the worker's run.
  - **The broker's run-time gates on the composed run.** It records:
    - the decider's deps and `runContext`'s run-only form;
    - the egress approval's proposing step, its index and its limits, with the ruled export;
    - the ask's recompile and push, and its trigger;
    - `mint`'s and `revoke`'s dispatch sites, `expiresAt`, and the load-then-mint order;
    - the reflection's record through REQ-SEC-447's kinds, with D-T59-5's note read for REC.2;
    - the refusal count reaching `turnInterrupted: true` with no interrupt bound until T94m, and each case that reaches it, for T94m's worker;
    - the restart's re-binding;
    - **the verifier's guard:** the authority-side form ruled out, with its evidence (Notes, "The verifier's guard"), for REC.2's ruling on D-T94i-1's reading 7.
  - **The composed run's approval flows.** It records:
    - the wrapping `decide` for `requirements`;
    - the denied call's recorded answer, who commits a kernel ask's decision group, and how a begun effect is continued (amending ADR-303 decision 3);
    - the waits, `answered`'s source, and the timer and clock;
    - the mediator's deps, `channel` and `proposed`, and their sources;
    - authoring's `fidelity` and `commit`;
    - the continuation's deps, the hook's path, and where `continue` is called;
    - `resumeApprovals`' binding and the refold, with whether a projection of its own is needed;
    - the answer case's credential path.
  - **Strong verification on the composed run.** It records:
    - the oracle's placement in the admission, amending ADR-301 decision 5's one-placement admission;
    - the forbid layer of T94i's form;
    - the protection view's sources;
    - `capture`'s scope and `custody`;
    - the real case's harness.
  - Each notes that its items land here by the rulings § Load names. Each point where the spec, S4, S7 or K1 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC15 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `sdk` and `egress`, as the gate sizes them, each dependent peer range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit, with `--json` into scratch.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown, and the real-`sandbox-exec` case's time on each Node line. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes).

This ticket stamps it as a part, naming what it holds: the broker's run-time gates, the approval flows, the denied call's answer and the refold on the composed run, and its strong verification, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94o, the split's last insert, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part:
  - the decider, the client and the egress effect's builder in `egress`;
  - the stages, the mediator, authoring, the revalidator and the guard in `authority`;
  - the waits in `kernel` and `ledger`;
  - the fold and its pairing in `context`;
  - strong verification in `verify`;
- **enforced safety by default**:
  - a miss is decided and recorded before any dial, and an ask is refused at once;
  - no approval is answered outside the mediator, and no approved effect is dispatched without a current decision;
  - every tool dispatch carries credentials minted for it, revoked at its settle;
  - a single-use authorization stays single-use in `authority`;
  - no strong verification runs without the oracle's protection shown;
- **one ledger identity**: every decision, denial, approval, issuance, use and credential record commits on the run's store, and a resume reads approvals, their proposing steps and the history from it alone;
- **secrets**: fake credentials only; no value logged, and none in an argument, the environment or a frame;
- **live-first acceptance**: no LV-01, LV-02, LV-04 or LV-05 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes and schema ids exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** three, ADR-316 to ADR-318 (AC14). Their consumers are:
  - T94k, whose MCP placement takes this ticket's `mint`; T94l, whose `checkSecretUse` sits on this ticket's decider; T94m, which re-runs the third-refusal cases and binds its lease gate into this ticket's connection deps;
  - T95, whose approval and resume flows run over it; T97, whose egress kit runs through the composed broker; T100, whose fixture declares the protected entries;
  - T101, T103, T104 and T115, which run their legs over it;
  - REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3);
  - SD-100 (T59); SD-101, SD-102 (T60); SD-114 (T55); SD-117 (T57); SD-118, SD-078 (T58); SD-119 (T62); SD-120 (T63); SD-196 (the marker hook);
  - SD-164 (T94, T94b); SD-182 (T94a).
- **Kit:** none. `sdk` is a composition, and its census is T94k's.
- **The requirement index** (form A, as T94a to T94i use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp.** Each is owned by a landed ticket, and its legs are that ticket's rows:
  - REQ-SEC-420, REQ-SEC-421 and REQ-SEC-424 (T59); REQ-SEC-406 and REQ-SEC-447 (T60);
  - REQ-SEC-217, REQ-SEC-219 and REQ-SEC-610 (T57); REQ-SEC-220 and REQ-SEC-613 (T58); REQ-SEC-603 and REQ-SEC-614 (T62); REQ-SEC-221, REQ-SEC-621 and REQ-SEC-622 (T63);
  - REQ-KRN-122 and REQ-POS-118 (T65); REQ-DX-210 (T79); REQ-KRN-628 and REQ-KRN-629 (T89).

  This ticket makes their composed bindings, so its PR names each one. Stamping them would add `reqindex` warnings naming tickets that already landed.
- **What T94f leaves** (ADR-307 decision 14, as landed):
  - `runContext`, with its run-only form for the egress decider;
  - the broker's restart, which this ticket's decider, `mint` and `revoke` join;
  - `runApprovals`, one mediator and one revalidator per run, with `identity` bound by T94h, and `channel` and `proposed` left for this ticket;
  - `ResumeBinding.approvals`, unbound;
  - the reopened table registered for `tableOf`;
  - `KernelDeps.approvals` and the point's `requirements`.
- **The coordinator's rulings on the drafter's points:**
  - **Ruling 0 for T94j:**
    1. the lease gate is T94m's, with REQ-SEC-413 whole;
    2. its `estimate` is a narrow additive `model` and `budget` pair, T94m's;
    3. its `renew` is a narrow additive `budget` export, T94m's;
    4. its `interrupt` is a narrow additive `kernel` member, T94m's;
    5. the reflection is recorded through REQ-SEC-447's `secrets.*` kinds, with no `contracts` change.
  - **Ruling 2 for T94j:** the egress ask's additive `egress` export, with its limits as REC.2 readings.
- **The verifier's guard** (ruling 3 for T94j, point 4; ADR-315; D-T94i-1, reading 7). **The authority-side form is ruled out here**, as the coordinator's ruling 4 for T94j, point 4, accepts, for REC.2's ruling. ADR-316 records the evidence:
  - **The premise does not hold.** This ticket's `mint` is the broker's `PlacementCredentials` (`client.ts:675–738`). An `Authorization` is minted by the decision point (`point.ts`; `decide.ts:404–413`), which T94d composes (ADR-303 decision 1). Nothing in this ticket's seam touches it.
  - **A per-command form needs a `contracts` change.** The guard's `use(ref, call)` sees the call's run, effect and args only (`AuthorizationCall`, `contracts/src/authority/seams.ts:84–88`; `point.ts:508–531`). So "each declared command consumed once" needs the command on the call. That changes `AuthorizationGuard`'s printed signature, which sizes `signature-changed`, a `contracts` major, the operator's.
  - **A count is wider than ADR-315.** A count of uses, taken from the requirement's declared commands, would relax single-use for every multi-command `exec` requirement in every run. ADR-315's relaxation is the scoring run's alone, and checks every use but consumption.
  - **Whether one single-use authorization covers a declared command sequence** (S3's single-use rule against E3:463 rule 1) is a spec reading, which D-T94i-1's reading 7 already holds for REC.2.
  - **The size.** This ticket is over the read budget (below).

  So `verifierGuard` stays, unchanged.
- **Points left to the worker, each recorded in an ADR:**
  - the decider's `binding` lookup;
  - `load` against `extend` for an approved egress grant;
  - `mint`'s `expiresAt`;
  - `answered`'s source and `channel`'s;
  - the mediator's `uncertainty` and `enforcement` sources;
  - authoring's `fidelity` and `commit`;
  - where stage B's `continue` is called;
  - the wrapping `decide`'s form, and the denied-call path's;
  - the egress export's name;
  - whether the refold needs a projection of its own;
  - the oracle placement's id.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at 45b4576, against the tree the worker starts from;
  - every T94c to T94i name against its ADR and landed code: `startComposedRun`, `buildRun`, `runAdmission`, `runDecisions`, `composedToolPlane`, `connectRunBroker`, `brokerRestartOf`, `handOver`, `runContext`, `runApprovals`, `resumeComposedRun`, `approvalMethods`' binding, the `credentialed` wrapper, `wake`, the eval subject's forbid layer, `verifierGuard`, and `sdk-composed-macos.test.mjs`;
  - the spec lines in § Load.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a test that dials the broker's listener loads a loopback-only guard (chain notes, T59 and T94a).
  - A new async type export is declared in the package's API policy, and a new `contracts` export needs its `api/admissions.json` entry (chain notes, T62, T90 and T94e).
  - A member on an exported interface sizes `signature-changed`, even an optional one (chain notes, T94d).
  - A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61). If three tooling cases go red together, check `id -un` first (chain notes, T94h).
  - Stage B's and C's v4 bodies face ADR-153's rule: no reference to a record of their own commit group (chain notes, T57 and T58).
- **Size.** This contract's drafter re-sized it at 45b4576, with honest test counts, after the coordinator's ruling 3 for T94j. Recent landings: T94g.1 1,836, T94h 2,117 and T94i 2,128 changed lines.
  - **The kept scope:** about 1,900 (about 1,650 to 2,150). Per file:
    - **`sdk` `src/defaults/`, about 575:**
      - the decider 40; the egress ask's recompile 35 and its index 35; `load`, `mint` and `revoke` 50; the reflection 5;
      - the ask's record with the wrapping `decide`, the denied-call path and the waits 95; the mediator's deps with `channel` and `proposed`, and authoring 65; stages B and C 75;
      - `resumeApprovals` and the refold 45; the answer case 10; strong verification 80; the restart 30; the re-exports 10;
    - **`sdk`'s tests, about 1,115:**
      - the decider 70; the egress ask 80 with the shared-ordinal and resumed cases 65; `mint` and `revoke` 70; the reflection 60;
      - the ask and the waits 115, and the denied call's answer with its mutant 45;
      - stage A and authoring 110; stages B and C 100;
      - resume 80, and the refold with its ordinal case and mutant 130;
      - the answer case 70; strong verification 60; the restart 50; the scan 10;
    - **`egress`, about 40:** the effect builder's export about 15, and its tests about 25;
    - **`tooling/test/`, about 170:** strong verification's real case.
  - **Against ruling 2's figure** (about 1,675 kept): the refold and the denied call's answer add about 225. No conditional item remains (deliverable 13). The authority-side guard is not taken.
  - **The plan-check cuts,** in order, each to T94n (the coordinator's ruling 3 for T94j, point 3):
    1. deliverable 10, strong verification, about 310, with AC7 and T100's note. Its seam is the run's admission and the validator, which nothing else here touches, and it reuses T94i's landed forbid layer;
    2. deliverable 6's policy authoring, about 65, with AC4's third clause.

    Both cuts leave about 1,525.
  - **The egress ask is not a cut.** T94l builds on its builder (the coordinator's ruling 0 for T94n, point 2), and the coordinator's ruling 4 for T94j, point 1, corrects ruling 3's listing of it as a third cut.
  - **The centre, about 1,900, is over the read budget,** so the first plan-check cut is expected. Neither cut is taken at the insert; the worker's plan check decides on measured figures (the coordinator's ruling 4 for T94j, point 3).
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750), and the coordinator accepted its eight-way cut (T94 ruling 1).
  - The coordinator's ruling 0 for T94e created T94j for the broker's run-time gates. Its rulings for T94f, T94g, T94g.1, T94h and T94j routed the approval flows, strong verification, the refold and the denied call's answer here, and other items on.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, this contract was cut at its own seam after its plan check. Its deliverables 1 to 4, the decider, the egress `ask` with `egress`' one additive export and `proposed`'s egress step, `load` and `mint` at each dispatch with `revoke` at its settle, and the reflection revocation, with AC1 and AC2, moved to T94j.1, the run-time insert at chain row 95j after this one (`095j_T94j.1__broker-run-time-gates.md`; see that manifest's `## Plan extensions` line of 2026-12-02T01:40:46Z). By the coordinator's worker ruling 2 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-2.txt`, SHA256 `1eb736d8d27585d5a0dfbb54efdf77b5ecdaa81baa65595a0ffdf31c97bbab39`), points 1 and 2, deliverable 11's re-binding of the decider and of `load`, `mint` and `revoke` at a restart went with them, with that half of AC8, and so did deliverable 12's naming of the cases that reach a third same-reason refusal, with AC9's last sentence. So did deliverable 15's `egress` export, deliverable 16's note on D-T59-5, the first ADR of AC14, and the REC.2 readings of the reflection's record and of the egress approval's proposing step and its limits, which T94j.1 adds to D-T94j-2. Its deliverable 10, strong verification, with AC7, deliverable 15's `tooling/test/` case, deliverable 16's note on D-T89a-4 and the third ADR of AC14, moved to T94j.1 by the same ruling and on to T94o, the split's last insert, chain row 95o, by the coordinator's ruling 2 for T94j.1 of 2026-12-02 (`2026-12-02-T94j.1-ruling-2.txt`, SHA256 `dee61d4b13ebef5214f59108fce1d7987747cf8f82f7f4f8db91545b1ade0789`), point 4. This ticket's `proposed` answers a tool's intent, and the egress step joins it at T94j.1. Read T94j.1 and T94o for the moved items; this ticket kept deliverables 5 to 9 and the rest of 11 for its approval flows (ADR-316, ADR-317). Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract gives T94k skills, MCP and trust, D-T82-4 with its `PlacementCredentials` over `mint`, or its MCP calls (:30, :70, :165, :203, :204, :403, :565), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where this contract or its notes give T94k the `sdk` census, its missing-binder mutants, krn-224's conversion or REQ-DX-330's close (:30, :356, :403, :573), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). T94g.1's instruction set with `resumeInstructions` stays T94k's (:30, :280, :403). Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2 and 3 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`, point 5; `2026-12-02-T94l-ruling-3.txt`, SHA256 `6a2c833c900954cb34e39de79a51e02cb7ab3356797eee210d7415f56d1c5bb3`, point 3), where this contract or its notes give T94l D-T70-8, whole or its decider-path `checkSecretUse` over the decider, or the egress builder T94l builds on (:71, :165, :404, :565, :650), D-T70-8's flow-fact, segment, rebind, disclosure and decider-path clauses, with that builder's extension, are T94l.1's, the run-time insert at chain row 95l after T94l (`095l_T94l.1__flow-facts-and-secret-use.md`). D-T79-8's and D-T79-6's release clauses stay T94l's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 6 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-6.txt`, a gitignored work file, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`), point 1, where this contract or its notes name T94m for the client's `turn` or `interrupt`, the refusal count by turn, the third same-reason refusal's turn interrupt and the cases that reach one, or the in-flight stop (D-T94h-1), read T94m.2, the run-time insert at chain row 95m of `00_MANIFEST.md` after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`). The lease gate, with the in-child `leases` and `estimate` and the client's `renew`, stays T94m's (`095m_T94m__lease-gate.md`). Until T94m.2 lands, no `turn` is pushed and `interrupt` stays unbound. Nothing else here changes.

> Amended 2026-12-04: where this contract gives T94n a parked run's `runs/cancel` (:293), D-T78-4's flip (:370) and D-T63-3's recovery operations (:371), read T94n.2, the T94n split's unit at chain row 95n of `00_MANIFEST.md` (`095n_T94n.2__resumed-approvals-and-parked-runs.md`), by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, a gitignored work file, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) with its plan `plan-r2.md` § 3. The same holds for the four cases the coordinator's worker rulings 4 and 5 for T94j (`2026-12-01-T94j-worker-ruling-4.txt`, SHA256 `2069d77a0239118cdec61af7b419fc6f6efd1842adb209aa8467c291d90e8824`; `2026-12-01-T94j-worker-ruling-5.txt`, SHA256 `20efbdfb319e2cdf6374ef5152f691a6b2cc466288510cb133cb157c51da8149`) moved to T94n (D-T94j-1): deliverable 8's answered-before-stop case (:287) and ordinal case (:290), and deliverable 11's ask after a takeover (:325), with F7. A parked run's approval is answered, and its `runs/cancel` served, through one write form: a takeover through the composition's resumer, the write through the taken-over writer, then the run's own hand-over or close. Nothing else here changes.

> Amended 2026-12-04: where the note of 2026-12-04 above gives T94n.2 deliverable 8's answered-before-stop case (:287) and ordinal case (:290), and F7, read T94n.2b, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.2a (`095n_T94n.2b__resumed-approved-calls.md`), for the answered-before-stop call's dispatch on the resume, F7's held approve's dispatch and the ordinal case, by the coordinator's worker rulings 1 and 2 for T94n.2 of 2026-12-04 (`2026-12-04-T94n.2-worker-ruling-1.txt`, a gitignored work file, SHA256 `1054718cd77f69ed7e38b5947189ff2687be7cd12b00df764ad8d8c9b803d6ef`; `2026-12-04-T94n.2-worker-ruling-2.txt`, SHA256 `e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63`). F3, the ask after a takeover, F7's write form and its refusals stay T94n.2's. Nothing else here changes.
