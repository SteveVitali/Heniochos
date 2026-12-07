# T94h — The composed engine: its seams over the real store, durable receipts, the router's credential, run control and the resume handlers

- **Sequence:** 95h of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1
- **Run:** `implement-spec spec=docs/tickets/095h_T94h__engine-over-the-real-store.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the eighth of T94's run-time inserts. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1).
- T94 kept the surface (ADR-296). T94a built the custody+broker sidecar and the policy-file reader (ADR-297, ADR-298). T94b assembled `LiveCoreComposition`, its start order and the host port (ADR-299).
- T94c started the composed coding run, with its admission and completion gate (ADR-301). T94d bound the tools plane, the model ports and the decision point (ADR-302, ADR-303). T94e bound spend and the broker at admission, with two additive record revisions (ADR-304, ADR-305). T94f resumed the composed run, with the grant set on the record (ADR-306 to ADR-308). T94g bound the kernel's context plane (ADR-309), and T94g.1 the composition's (ADR-310).

T94 ruling 1 gave this slice "the engine, content and governance" (then lettered T94f). The coordinator's ruling 0 for T94c re-lettered it T94h, and T94e's and T94f's rulings routed more engine items here. This contract's drafter sized the whole at about 3,100 changed lines raw (about 2,700 to 3,500) against this budget. The coordinator's ruling 0 for T94h took the drafter's cut: this ticket keeps the engine plane, and content release and data governance go to T94l (Notes, "Size" and "The cut"). The letter map is ruling 2 for T94h's (ruling 0 for T94o): the custody facts are T94m's, the shared overflow is T94n, and the split's last insert is T94o. This ticket:
- binds the in-process engine's four seams over the started store, the supervisor's gate and the host's local identity, in place of ADR-299 decision 12's inputs (D-T79-8, D-T77-4), with `launch` asking the gate's `admit` (D-T85-3's C0 clause);
- makes the run submission's receipt durable on the real store, with its operation and request commitment on its header (D-T77-4; REQ-DX-204, REQ-POS-306);
- binds the router's credential wrapper, its `drop` and the host's closed-session check (D-T79-6), and routes D-T85-3's `verify` clause to a new row for round 2, since no C0 engine call presents a token;
- makes a composed run steerable and cancellable through its input port, and serves T63's recovery operations behind the engine's run control (D-T65-5's input port; D-T63-3's recovery operations);
- binds the approval methods over each run's mediator with an empty listing, the content read, the runs listing, the wake-up and the streams' frames (D-T79-8; D-T79-6's listing credential);
- binds the engine's `runs/resume` and `runs/unpark` handlers over T94f's `resumeComposedRun`, and runs T94f's `composedSweeper` at the engine's start (D-T77-4's notes; D-T84-5's handler clause; REQ-PLAT-315).

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` (REQ-DX-110). Every mechanism this ticket adds lives in the part that owns it: the header's revision in `contracts`, and the run-creation option and the receipt journal in `ledger` (deliverable 11).

This ticket is inserted at run time after T94g.1. Its code citations are at e134308, T94g.1's close (PR #128). T94c to T94g.1 landed before it, so their names are the landed names, cited by ADR decision. The worker re-confirms:
- every file, symbol and line against the tree it starts from;
- every T94 to T94g.1 name against ADR-296 to ADR-310 and their landed code.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`, and its run-ledger plan, `T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the owed-row table's rows for this ticket's ids;
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "MOVES TO SEVEN RUN-TIME INSERTS", its "engine, content and governance" entry;
  - the coordinator's ruling 0 for T94c, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`: the re-lettering (point 1);
  - the coordinator's ruling 1 for T94e, `docs/planning/work/_coordinator/2026-11-29-T94e-ruling-1.txt`, SHA256 `010f8b91b38e99cc6953d27660f73c2cce2c95c5b23ba8615aedc900c80a3be6`: point 2, D-T70-8's decider-path clause, which ruling 0 for T94h (point 7) moves on to T94l;
  - the coordinator's rulings 0, 1 and 2 for T94f, `docs/planning/work/_coordinator/2026-11-30-T94f-ruling-0.txt` (SHA256 `7828c0a76a7d99b0e4eeb759257a7f8493c99831e41084960f58f0a47b1439e5`; point 2, D-T79-8's and D-T79-6's empty listing; point 4, D-T63-3's recovery operations), `2026-11-30-T94f-ruling-1.txt` (SHA256 `c884ed052237939e0e71b024b31c0faed4df1b7c5e7df92dd39ed5f3e7b902b1`; point 3, D-T65-5's input port) and `2026-11-30-T94f-ruling-2.txt` (SHA256 `eeb2384330cf0206f7e264c92ea818aa832a4559d7c443a7f2aa74d88cd30d2a`);
  - the coordinator's ruling 0 for T94g, `docs/planning/work/_coordinator/2026-11-30-T94g-ruling-0.txt`, SHA256 `fef3839aaa7fd67e725062f36e25b4b716e9a4eddd7e7c843cdfd3ffeb05b964`: T94k, at row 95k after T94j, is skills, MCP and trust;
  - the coordinator's worker ruling 2 for T94g.1, `docs/planning/work/_coordinator/2026-12-01-T94g.1-worker-ruling-2.txt`, SHA256 `e53e38b479665f4b49ecb7e09e6dbad190cdd092dba82aab5fb8332ab400a97c`: point 2, the instruction set and REQ-DX-330's census close to T94k;
  - the coordinator's ruling 0 for T94o, `docs/planning/work/_coordinator/2026-11-30-T94o-ruling-0.txt`, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`: T94n the shared overflow, and T94o the split's last insert, with the `sdk` docs page and the closes;
  - the coordinator's ruling 1 for T94l, `docs/planning/work/_coordinator/2026-11-30-T94l-ruling-1.txt`, SHA256 `c9e0e9f385ef128d8f32f187be01344ebd64b9f08c41710b4168116804dcd315`: point 2, a new member on an exported interface sizes `signature-changed`;
  - the coordinator's ruling 0 for T94h, `docs/planning/work/_coordinator/2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`: the cut to T94l (point 1), D-T77-4's form (point 4), the definitions store (point 5), the token checks (point 6) and D-T70-8's decider-path clause (point 7);
  - the coordinator's ruling 1 for T94h, `docs/planning/work/_coordinator/2026-11-30-T94h-ruling-1.txt`, SHA256 `27f569b96768d55418e919d5c1f83b307494ce0c061a597fe939744a08356835`, with review 1, `docs/planning/work/BUILD/inserts/T94h/review-1.md` (SHA256 `e9743298b370dd3da7a1baa7e1911e1d38d2b29a732f973aeae23b6fb207116b`): the additive header form (point 2), the `verify` row's owner (point 3) and the size (point 5);
  - the coordinator's ruling 2 for T94h, `docs/planning/work/_coordinator/2026-12-01-T94h-ruling-2.txt`, SHA256 `c7704007a579cb7c22b4fa6bb8ea1049c442fad689c391e19146d45e74f2b03d`: the reading point at e134308, the letter map (point 2), T94g.1's notes for this draft (point 3), the landed facts (point 4) and the approved `ledger` major (point 5).
- **What T94 to T94g.1 landed** (re-confirm each by name):
  - ADR-296 (decision 3, the export classes); ADR-297 (decision 3, the one-run-at-a-time limit); ADR-299 (decision 1, `LiveCoreDeps.engine`; decision 2, the `engine()` field; decision 3, the start order and `admit()`; decision 5, the two custody paths and the note for T94h on `authorize` and `verify`; decision 12, the engine's seams as inputs; decision 14, the export classes, `LiveEngine` among them);
  - ADR-301 (T94c): `startComposedRun(request, deps)` (decision 1), the plan store (decision 2), the instance producers (decision 4), `runAdmission` with the host's `LocalIdentity` as `identity` (decision 5), and the stand-in "the engine's seams: T94h (D-T77-4)" (decision 12);
  - ADR-302 and ADR-303 (T94d): the tools plane and `runCalls`' observe-only `createRun` wrap (ADR-302 decision 7); `runDecisions`, and which paths record a decision (ADR-303 decisions 1 and 3), with D-T94d-2's reading 8: a denied call on the kernel path records no `authority.decision.recorded`;
  - ADR-304 and ADR-305 (T94e): the two additive revisions and their registration order (ADR-304 decision 9); the meter's request key, the conversation scope's MAC key (ADR-305 decision 3); the `createRun` wrap's admission order (decision 9); a refusal after the header suspends the run (decision 10); one run at a time (decision 13); before T94m, a model request through the broker fails closed `budget_unavailable` (decision 14);
  - ADR-306 to ADR-308 (T94f): `reopenAuthority` (ADR-306 decision 7); `resumeComposedRun(request, deps, { unpark? })` and `buildRun` (ADR-307 decision 1); `runContext` and `runApprovals` (decision 6); the gate and `composedSweeper`, which T94h runs at the engine's start (decision 12); `sdk` 0.5.0's removals (Consequences); on a composed resume every re-execution is refused `recovery_unsupported` until T94n binds the action table (ADR-308 decision 1; D-T94f-2);
  - ADR-309 (T94g): `kernel` 0.10.0 and `KernelDeps.compaction` (decisions 1 and 14); call ordinals (decision 6); `ToolPlane.rejected` (decision 11);
  - ADR-310 (T94g.1): `sdk` 0.6.0, with `ComposedRunSeams.project` removed and `.fillers` kept until T94k, `context` 0.7.0 and `model` 0.6.0, with `kernel` and `sdk` on `context ^0.7.0` and `sdk` and `model-aisdk` on `model ^0.6.0` (decision 18); the records a composed run writes, `model.call.requested` at revision 1 until T94n, `context.compaction.recorded`, `context.edit.recorded` and `tools.call.rejected`, with no `instruction.discovered` before T94k (decisions 2, 6, 7 and 16); a call denied before any effect goes unanswered until T94j (Consequences); D-T94g.1-1's four cuts.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472), this ticket's part;
  - for the bindings, each owned by its landed ticket:
    - [REQ-DX-204](../2_canonical_spec.md#req-req-dx-204) (spec:2986) and [REQ-POS-306](../2_canonical_spec.md#req-req-pos-306) (spec:3054);
    - [REQ-DX-202](../2_canonical_spec.md#req-req-dx-202) (spec:2985), [REQ-DX-210](../2_canonical_spec.md#req-req-dx-210) (spec:2990), [REQ-DX-213](../2_canonical_spec.md#req-req-dx-213) (spec:2991), [REQ-DX-214](../2_canonical_spec.md#req-req-dx-214) (spec:2992) and [REQ-POS-215](../2_canonical_spec.md#req-req-pos-215) (spec:3045);
    - [REQ-KRN-121](../2_canonical_spec.md#req-req-krn-121) (spec:3013) and [REQ-SEC-634](../2_canonical_spec.md#req-req-sec-634) (spec:2303);
    - [REQ-PLAT-310](../2_canonical_spec.md#req-req-plat-310) (spec:4679) and [REQ-PLAT-315](../2_canonical_spec.md#req-req-plat-315) (spec:4683);
  - for the routed `verify` clause only: [REQ-SEC-436](../2_canonical_spec.md#req-req-sec-436) (spec:2420) and [REQ-DX-241](../2_canonical_spec.md#req-req-dx-241) (spec:4180), both C1 and `deferred(round-2)` in the index (`00_MANIFEST.md:766, :2719`); for the sweep's `bound` reading, REQ-RUN-612 (spec:1836, C2).
- **Manifest:** `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`; `§ Plan extensions`, this insert's line and the lines for T65a (the 1.75 reading and the style gate), T78a and T94a to T94g.1.
- **The style guide:** `docs/contributing/style.md` (AC14).
- **Code** (at e134308; re-confirm against the tree the worker starts from):
  - **The engine** (`packages/kernel/src`):
    - `engine.ts`: `EngineDeps` (:67–74), the seam check (:129–133), a retry's match on the commitment (:209–225), a receipt the journal failed to record (:273–280), the router's `authorize` call (:342–351), the committer's call over `{ method, params }` less `operationId` (:385–388), and the index rebuilt from `load` (:157–165);
    - `methods.ts`: the header's end kinds (:39), `CredentialedAuthority` (:60–66), `LaunchRequest` (:67–72), `RunMethodDeps` (:73–87), `runHost` (:159–170), `credentialed` (:172–196), the definition digest check (:206–213, :260–268), `start` (:226–271), `run_not_driven` (:217–222), `cancel` (:301–329) and `c0Methods` (:375–390);
    - `approvals.ts`: `ApprovalMediatorPort` (:40–51), `RunApprovals` (:53–57), `ApprovalMethodDeps` (:58–66) and `approvalMethods` (:89);
    - `content.ts`: `ContentMethodDeps` with its synchronous `owner` (:92–111, :96) and `contentMethods` (:157);
    - `streams.ts`: `StreamDeps` (:42–47), `Streams` with `frames`, `heartbeat` and `close` (:48–60), and `createStreams` (:82);
    - `runs.ts`: `ResumeHandlerDeps` (:54–69), the refusal before a takeover (:97–111), the takeover's acceptance (:134–138), `resume_refused` (:150–153), `runEnv`'s fault (:240–247) and `resumeHandlers` (:194);
    - `definitions.ts`: C0's scope (:1–6), `DefinitionStore` (:30–43) and `memoryDefinitions` (:59);
    - `control.ts`: `InputPort` (:47–50);
    - `kernel.ts`: `KernelDeps.ledger` (:342), `inputs` (:371–372) and `compaction` (:387), `KernelRunHandle.stop` and `Kernel`'s entry points (:408–418), the header's `createRun` call with four arguments (:1051–1057), `send` refused without `inputs` (:2644–2647), the input's commitment of `{ input, whenBusy }` (:2648, :2675) and its first admission (:2681–2690), and `cancel` refused for an undriven run and without `inputs` (:2735–2744);
    - `assembly.ts`: `ledgerOf`, which wraps `createRun` with four arguments (:55–82).
  - **The engine's contracts** (`packages/contracts/src`): `engine/seams.ts`, `EngineAuthority` (:45–50) and `ReceiptJournal` (:83–91); `engine/registry.ts`, `ENGINE_METHODS`; `sources/run.ts`, `OperationReceiptSchema` (:245–257), `RunHeaderSchema` (:444–469), `ResumeFactsSchema` (:550–561) and `RunUnparkedBodySchema` (:562–569); `sources/bodies.ts`, `RunCreatedBodySchema` (:104–126); `sources/loop.ts`, `InputReceivedBodySchema` (:192–206); `sources/approval.ts:161–178`, stage A's resolution with its `operation` and `request`; `sources/compose.ts:232`; `schemas.ts`, `schemaSources` and its revisions' order (:281–284); `tooling/registry/kind-fields.json:71`, `ledger.run.created`'s entry.
  - **The deployment gate** (`packages/deployment/src`): `supervisor.ts`, `EngineConnection.drain` (:70–72), `EngineStart` with its `limits` (:85–90), `EnginePort` (:99–102), `DeploymentGate` (:109–119) and the gate's one `verify` call (:294); `profile.ts:66–68`, the limits' `activeRuns`.
  - **`sdk`** (`packages/sdk/src/defaults`):
    - `live.ts`, `LiveCoreDeps.engine` (:73–80), the engine seam check (:130, :141–149), the engine port's construction (:173) and `admit()` (:248); `roles.ts`, `LiveEngine` (:69–72) and `enginePort` with its drain stub (:280–309); `host.ts`, the host port;
    - `composed-run.ts`, `startComposedRun` (:245), `buildRun` (:350) and the `createRun` wrap at admission (:902–922); `run-model.ts`, `runCalls` (:115) and its observe-only `createRun` wrap (:156–157); `run-admission.ts`, `runAdmission` (:89);
    - `run-approvals.ts`, `runContext` (:54) and `runApprovals` (:109); `composed-resume.ts`, `resumeComposedRun` (:43–47), its gate before any kernel call (:54–58) and `composedSweeper`, which binds no `bound` (:144–176).
  - **Authority** (`packages/authority/src`): `identity.ts`, `LocalIdentity` (:105–120), which opens and authorizes auth sessions and closes none, `authenticated` (:222–240), the session object (:288–305) and `authorize` (:337–339); `operations.ts`, its header (:1–21), `METHODS` (:56–63), `RecoveryOperationsDeps` (:106–114), `createRecoveryOperations` (:139) and the cancel's captured reason (:205–210).
  - **T41's resumer** (`packages/effects/src/resume.ts`): `Resumer` with `unpark` and `cancel` (:242–262).
  - **The ledger** (`packages/ledger/src`): `ledger.ts`, `LedgerWriter.content` (:196–197), `LedgerStreamReader` with `stream`, `content` and `streams` (:232–251), `Wake` (:252–256), `OpenRun` (:263–268), `CreateRunOptions` (:270–273), `RunLedger` with `open`, `createRun` and `onCommit` (:274–297), and an uncaptured reference refused `content_unresolved` (:1056–1078); `sweep.ts`, `SweeperDeps` with `bound` and `gate` (:49–57) and the standings (:125–131).
  - **compose**: `src/resolve.ts:468–470`, the resolution's `definitionDigest`.
  - **keystore**: `src/keystore.ts:81–98`, `ScopeKeys` and `ScopeKeyRequest`.
  - **The packages that take `ledger`:** `sdk`'s peer range `^0.16.0` (`packages/sdk/package.json:46`), its only range; `budget` and `effects` take it as a `workspace:*` dev edge.
  - **The harnesses' stand-ins this ticket replaces:** `packages/kernel/test/engine-support.ts` (the authority :32–60, the journal :62–73) and `packages/sdk/test/live-support.ts`'s engine seams.
- **`DEFERRALS.md` rows** (each in full, with every dated note):
  - this ticket's: D-T77-4; D-T79-8 (its engine clauses); D-T79-6 (its wrapper, `drop` and the listing credential); D-T85-3 (its last two clauses); D-T63-3 (its recovery operations, with T94f's correction note that the re-dispatch cases are T94n's); D-T65-5 (its input port); D-T84-5 (the handlers' and the sweep's engine clauses); D-T94-1;
  - for the boundary only: D-T79-7, D-T70-8, D-T71-6, D-T83-3, D-T84-5's restore ports and `authorize`, D-T79-8's release and export clauses, and D-T79-6's credential on the release (T94l's); D-T50-4 (T94m's); D-T79-8's and D-T79-6's answer case, D-T65-5's approval waits and timer and D-T63-3's `resumeApprovals` (T94j's); D-T94f-2 and D-T94g.1-1 (T94n's and their own inserts').
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T31, T41, T42, T50, T63, T65, T77, T78, T78a, T79, T84 and T85, the sections T94 to T94g.1 add, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T31 (ADR-136, ADR-138); T41 (ADR-161, ADR-162); T42 (ADR-163, ADR-164); T63 (ADR-219); T65 (ADR-224, ADR-225); T77 (ADR-256); T78 and T78a (ADR-260, ADR-261); T79 (ADR-262); T85 (ADR-279); T94 to T94g.1 (ADR-296 to ADR-310).

## In scope — deliverables

1. **The engine's seams, bound at the engine role's start** (D-T79-8's engine clauses; ADR-299 decisions 1, 2 and 12).
   - **Where.** The engine port (`roles.ts:280–309`) builds `EngineDeps` (`engine.ts:67–74`) when the supervisor starts it, from `EngineStart` (`supervisor.ts:85–90`: the admitted limits, the store's id and the gate) and the started store's slot. So every seam reads the ready store and the gate, and none exists before the engine role starts.
   - **`LiveCoreDeps.engine` stops being an input.** ADR-299 decision 1 makes it a required input with three required seams (`live.ts:78–79, :130, :141–149`). The composition now binds all four itself. The ADR states the API change (the member removed, or optional with the composition's own binding when absent), and the semver gate sizes `sdk`. T94b's tests that hold the `["deps", "engine", <seam>]` refusal move with it, under AC11.
   - **The four seams:**
     - `authority` is `credentialed(identity)` (`methods.ts:172–196`) over the host's `LocalIdentity`, the one `runAdmission` binds as `identity` (ADR-301 decision 5), behind deliverable 5's closed-session check. So the router, each run's authority and the recovery operations ask one identity;
     - `commit` is budget's `requestCommitter` over a store-scoped request key, the same committer deliverable 6's input port takes. The key is released once at the engine role's start and held, stable across engine and custody restarts and erasure, so `deps.commit`, which runs before any handler (`engine.ts:388`), never reaches custody per call. T94e's meter key is the conversation scope's MAC key (ADR-305 decision 3), which no call before `runs/start` has; the ADR names the store-scoped key's source, custody-held, never a constant (keystore's released scope keys, `keystore.ts:81–98`, are one candidate, though each belongs to one erasure scope, :82–88). If no custody-held key serves without a part change, the stop rule fires;
     - `receipts` is deliverable 4's journal;
     - `methods` is `c0Methods(…)` (`methods.ts:375–390`) over deliverables 2, 3, 6, 7, 8 and 9. Each C0 method is bound exactly once, or the set is refused.
   - **The host.** The run host is the composition's own `RunHost`, which lists its handles; `runHost()` cannot (`methods.ts:159–170`). Every run `launch`, the resume handlers or the sweep drives is held by it.
   - **The drain.** The engine connection's `drain(deadline)` (`supervisor.ts:70–72`) replaces the stub that reports nothing to drain (`roles.ts:304–305`). It stops each held run with the host-shutdown driver stop (`KernelRunHandle.stop`, `kernel.ts:408–411`; ADR-260's driver stops), and reports `completed` and the count suspended by the deadline. A run still driven at the deadline is reported, never hidden.
   - **Call ordinals.** No binding here reads a model call by its step number. Wherever one reads a call, it keys on the call's ordinal (ADR-309 decision 6).
   - **The tests,** over the real SQLite store under a per-test temporary root, T94a's sidecar, T94b's model route, and T94c's to T94g.1's bindings. The model's exchanges are T94e's scripted exchanges as `deps.fetch` (ADR-310, Consequences), so no request reaches the broker's listener, which fails closed `budget_unavailable` until T94m (ADR-305 decision 14):
     - after `start(profile)`, the `engine()` field's engine answers `session/hello` and `server/discover`, and every C0 method of `ENGINE_METHODS` has a handler;
     - no seam is a stand-in: the composition takes no engine input, and a source scan of the new modules finds none of T77's or T94b's stand-in names;
     - a drain while a composed run is driven records its `ledger.run.suspended { driverStop: "host_shutdown" }`, reports `suspended: 1`, and stops custody last.
2. **`launch`** (D-T79-8's `launch` clause; D-T85-3's `admit` clause; REQ-DX-203).
   - **The gate first.** `RunMethodDeps.launch` (`methods.ts:73–87`) asks the gate's `admit()` (`supervisor.ts:111–112`) before anything. A refusal starts nothing and is answered refused before mutation, with the gate's code. This is D-T85-3's `admit` clause, left OPEN for T94h.
   - **One live composed run.** One live composed run across `runs/start`, `runs/resume`, `runs/unpark` and the sweep, at most the lesser of `limits.activeRuns` (`supervisor.ts:86–87`; `profile.ts:66–68`) and the sidecar's one broker (ADR-297 decision 3; ADR-305 decision 13; D-T94a-1, reading 1). The host is the composition's own `RunHost`, which lists its handles, and every handler- or sweep-driven run is held by it. A start, resume or unpark past that bound is refused before any record, with a typed code the ADR names, before the open broker module's own `config_invalid` refusal is reached. The gate's `admit` counts nothing (chain notes, T85a), so this rule is the composition's.
   - **The run.** `launch` then starts the stored definition's run through `startComposedRun(request, deps)` (ADR-301 decision 1; `composed-run.ts:245`), or an unexported form over the same `buildRun`, since deliverables 6 and 7 need each run's `approvals()`, decision point and context, which `startComposedRun` and `resumeComposedRun` drop (`composed-run.ts:281`; `composed-resume.ts:134`) and `ComposedRun` never yields (ADR-307 decision 6; REQ-POS-221's check, its printed type unchanged); deliverable 9's adapter does the same:
     - the stored document read as the published definition `startComposedRun` compiles, with every producer `buildRun` adds carried (T94k's later among them);
     - the run's principal from `LaunchRequest.principal`, its task from `LaunchRequest.task`, and its operation and request commitment as deliverable 4 records them; and the run's other inputs, `ComposedRunRequest`'s `run`, `spec`, `limits`, `placement`, `workspace`, `admission` and `verification` and `ComposedRunDeps`' `authority`, `identity` and `seams` (`composed-run.ts:129–186`), each from a source the ADR names: the host port and the composition's own fields where they serve (`readPolicyFiles` over `CompositionRoots.policyFiles` and the host's `LocalIdentity`, ADR-301 decision 5), and otherwise one composition input that replaces `LiveCoreDeps.engine` (`live.ts:73–80`), holds none of the engine's four seams, and carries the per-run seams ADR-299 decision 12 lists and the run defaults T94i and T95 extend, as the gate sizes it;
     - the handle returned to `runMethods`, whose host holds it.
   - **A refusal after the header** suspends the run (ADR-305 decision 10): `runs/start` answers with the header's end record, and the run's exit is a suspension, which frees the one-live-run slot.
   - **The definition's digest on the plan binding.** `runs/start` refuses to answer unless the header's `compose.plan.bound` names the stored definition's digest (`methods.ts:206–213, :260–268`). compose's resolution writes `"sdk-built"` there (`compose/src/resolve.ts:468–470`), which the schema admits beside a digest (`contracts/src/sources/compose.ts:232`). The ADR weighs two forms from the code, and the semver gate sizes the chosen one:
     - compose takes the definition's digest as an optional input its resolution records, a narrow additive `compose` change, red first, in a form the gate sizes;
     - `startComposedRun` binds the digest on the resolution before the plan binder, as data.

     No plan digest moves: the worker shows `planDigest` does not cover `definitionDigest`, or the stop rule fires.
   - **The tests:**
     - `runs/start` over `{ tag: "coding" }` drives a composed run that ends `completed`. It answers once its header group commits, with the header cursor and the stored definition's digest, which `compose.plan.bound` records;
     - with custody lost, `runs/start` is refused with the gate's code, and the store holds no new run;
     - a second `runs/start`, and a `runs/resume` of another run, while the first run is driven, are each refused with the ADR's code, appending nothing;
     - a mutant `launch` that skips `admit` fails the custody-lost case.
3. **The definitions store** (D-T79-8's "durable definitions store" clause; accepted by ruling 0 for T94h, point 5).
   - **The gap.** Only `memoryDefinitions()` exists (`definitions.ts:59`). The `definitions/*` methods are C1, so at C0 only `runs/start` and its embedder reach the store (`definitions.ts:1–6`; REQ-DX-202's C0 subset). No part has a durable store, and `compose.definition.loaded` is registered with `versions: "unknown"`.
   - **The C0 reading,** accepted by ruling 0 for T94h, point 5. At each engine start the composition stores the shipped definitions in a memory store and tags each by its name. A definition is stored under the digest of its canonical form, so a tag resolves to the same digest after a restart. An inline definition lives for the engine's life. A resumed run recompiles its definition in its own process (ADR-307 decision 2), but `resumeComposedRun` compiles `request.definition` (`composed-resume.ts:116`) and a handler holds only the `RunRef`, so deliverable 9's adapter, the sweep's `resume` and a parked run's cancel, whose `Resumer.cancel` takes the run's `CodeIdentity` (`effects/src/resume.ts:144–146, :253–256`), read the definition from this store by the digest `compose.plan.bound` records (deliverable 2). After a restart a run under a shipped definition resumes, and one under an inline definition is refused typed, appending nothing, by a code the ADR names. The ADR records the reading for REC.2.
   - **The tests:** after a restart (a fresh composition over the same SQLite file), `{ tag: "coding" }` resolves to the digest the first engine recorded; a run started under `{ tag: "coding" }` resumes after the restart, and `runs/resume` of a run started under an inline definition is refused typed, appending nothing.
4. **The run submission's durable receipt** (D-T77-4; REQ-DX-204, REQ-POS-306; ADR-256 decisions 5 and 6). **This deliverable is the first conditional plan-check cut** (Notes, "Size").
   - **The gap.** No `ReceiptJournal` (`engine/seams.ts:83–91`) is implemented in any `src`; T77's is a test stand-in (`engine-support.ts:62–73`). `ledger.run.created@1` and `RunHeader` carry no operation (`bodies.ts:104–126`; `run.ts:444–469`), and REQ-DX-204 records the operation "on the event the operation produces".
   - **The header's operation: the additive record form** (ruling 0 for T94h, point 4; ruling 1, point 2; ruling 2, point 5).
     - **The form.** An optional member on `ledger`'s `CreateRunOptions` (`ledger.ts:270–273`), `createRun`'s fifth argument (:284–290), carries the run's operation and the engine's request commitment. The kernel calls `createRun` with four arguments (`kernel.ts:1051–1057`) on `KernelDeps.ledger` (:342), which the composition supplies and `ledgerOf` wraps with four (`kernel/src/assembly.ts:55–82`). The composition's own `createRun` wrap at admission (`composed-run.ts:902–922`) adds the option for a run `launch` starts, and T94d's observe-only wrap passes every argument on (`run-model.ts:156–157`). No `kernel`, `RunSpec` or `RunHeader` change.
     - **The record.** `heniochos/ledger/run-created@2` carries the two members, as a new `contracts` export registered after every other source, after `grantsBoundRevisionSources` (`schemas.ts:281–284`; ADR-304 decision 9; ADR-306 decision 2), with the old constant unchanged (chain notes, T66), and `kind-fields.json`'s entry (:71) at versions `[1, 2]`. The worker re-confirms the order at its base.
     - **The semver evidence.** `run-created@2` is a patch of `contracts` 0.35 (`export-added`; 0.35.3 at e134308). The API report prints each exported interface whole, so the optional member sizes `ledger` `signature-changed` (ruling 1 for T94l, point 2), a pre-1.0 major: `ledger` 0.16.0 to 0.17.0, approved by ruling 2 for T94h, point 5. `sdk`'s `ledger` peer range follows to `^0.17.0`, range-only, its only range on `ledger`; `budget` and `effects` take `ledger` as a `workspace:*` dev edge, so neither moves. The in-place form, an optional member on `RunSpec`, `RunHeader` and `run-created@1`, sizes `contracts` breaking: ADR-256 decision 6 records it so, as T64's `effectiveEnvelope` sized, and T94c's in-place `slot-contract@1` member took `contracts` from 0.34 to 0.35 (ADR-300).
     - **The stop.** If only the in-place (breaking) `contracts` form holds, the worker stops before writing code, and the coordinator puts it to the operator, as addenda 18 and 19 were.
   - **The commitment reaches `launch`.** The engine commits `{ method, params }` less `operationId` (`engine.ts:385–388`), and `LaunchRequest` carries no request (`methods.ts:67–72, :234–238`). The ADR names how `call.request` reaches `launch` with no `kernel` change (for example, the composition's `runs/start` entry passes it on).
   - **The journal.** One narrow, additive `ledger` export implements `ReceiptJournal` over the scope's store, red first:
     - `load` folds every stream of the store (`LedgerStreamReader.streams` and `stream`, `ledger.ts:232–251`) into the receipts it can rebuild, in record order. A receipt is rebuilt only where its record holds the engine's own commitment (`engine.ts:388`). `runs/start`'s header records it. The ADR states how `load` rebuilds the rest of the original receipt from the run's records (the method's `binding.schema`, the header's end as `accepted`, and `result`'s `run`, `header` and `definition`; `engine.ts:260–272`; `methods.ts:269–270`). `contracts`' `Ledger.createRun` keeps its four parameters (`contracts/src/run/seams.ts:154–159`): the option is passed where the composition holds `ledger`'s own `RunLedger`.
     - `runs/send` and `runs/unpark` are left out of `load`: `ledger.input.received.request` is the kernel's commitment of `{ input, whenBusy }` (`kernel.ts:2648, :2675`), and `ledger.run.unparked` holds none (`run.ts:562–569`). A retry after a restart reaches the handler, and the kernel answers the first admission (`kernel.ts:2681–2690`). Each is a reading for REC.2, as are `runs/resume`, whose `ResumeFacts` hold no operation (`run.ts:550–561`), `runs/cancel`, `approvals/answer` and `content/export`.
     - `record` appends nothing. Where a method's record names the operation (`runs/start`'s header `ledger.run.created`, `ledger.input.received`, `ledger.run.unparked`, T57's resolution, `approval.ts:161–178`), it checks that record is committed and names this operation, and refuses otherwise (`engine.ts:273–280`). A receipt of `runs/cancel` or `runs/resume` is accepted and held for the engine's life.

     The journal is `ledger`'s because the store and its streams are, and the kernel has no `ledger` edge (ADR-256 decision 6).
   - **The tests,** on the composed engine over SQLite:
     - after an engine restart, `runs/start` resubmitted with its `operationId` returns the original receipt with `replayed: true`, derived from the store, and the run's `ledger.run.created` names the operation and the engine's commitment;
     - the same id with another request is refused `operation_conflict`, before any record;
     - a `runs/send` retry after a restart admits nothing twice (REQ-POS-306);
     - `runs/cancel` and `runs/resume` answer `success`, their receipts held by `record`;
     - a mutant journal that keeps receipts in memory fails the restart case;
     - in `ledger`'s own suite, on memory and SQLite: `createRun` records `run-created@2` only when the option is given; `load` rebuilds the start receipt; `record` refuses a receipt whose record names another operation;
     - `registry:check` and `schemas:check` read no drift.
5. **The router's credential, and the token checks** (D-T79-6's wrapper, `drop` and listing credential; D-T85-3's `verify` clause, routed by ruling 0 for T94h, point 6).
   - **The credential.** `credentialed(identity)` holds each authorized auth session's credential in memory only (`methods.ts:172–196`). Its `credential` is deliverable 7's approval and content methods' (`approvals.ts:64–65`; `content.ts:104–105`).
   - **`drop` and the close.** `LocalIdentity` opens and authorizes auth sessions and closes none at C0 (`identity.ts:105–120`). So "when an auth session closes or is evicted" reads at C0 as the host's in-process client closing its binding. The engine field gives the host one close per bound credential, by the name the ADR gives, which calls `drop(session)` and closes that client's subscriptions (`Streams.close`, `streams.ts:58–59`). `drop` only forgets the held copy (`methods.ts:177–195`), and the identity would authenticate the same credential again (`identity.ts:222–240, :337–339`). So the engine's `authority` is `credentialed` over the identity behind the composition's closed-session check: a session the host's close named is refused `not_authenticated` before the identity is asked. The ADR records the reading for REC.2.
   - **The token checks.** ADR-299 decision 5 records that `EngineAuthority.authorize` is synchronous (`engine/seams.ts:45–50`) and the gate's `verify` is not (`supervisor.ts:117–118`). No C0 engine call presents a token: the engine's credential is the in-process session object `LocalIdentity` opened (`identity.ts:288–305`), `kernel/src` has no token check, and the gate's `verify` is called only inside `deployment` (`supervisor.ts:294`). Server session tokens and their custody verification are C1 (REQ-DX-241, spec:4180; REQ-SEC-436, spec:2420), both `deferred(round-2)` in the index (`00_MANIFEST.md:766, :2719`). So, by ruling 0 for T94h, point 6, and ruling 1, point 3, D-T85-3's `verify` clause goes to a new kind-H row this ticket opens at its close (deliverable 12), and D-T85-3 closes here for its C0 clauses. REQ-PLAT-310's fail-closed rule is met on the engine's custody paths: `admit` refuses on custody's loss, and the ledger's sealed reads go through the custody port, which refuses `custody_unavailable` itself (ADR-299 decision 5).
   - **The tests:**
     - the router asks the identity once per call, and a credential whose session's ceiling lacks the action is refused before the handler runs;
     - after the client's close, a call with the dropped session's credential is refused `not_authenticated` before the identity is asked, and reaches no method;
     - a byte scan of every frame, event body, receipt and error of a composed run finds no credential (D-T79-6's how-to-verify; T79's form, `c0-content.test.ts`), over the records a composed run writes at this base (ADR-310);
     - with custody lost, `runs/start` is refused, and `content/read` of captured content refuses `custody_unavailable` with no plaintext.
6. **Run control: the input port and the recovery operations** (D-T65-5's input port, by the coordinator's ruling 1 for T94f, point 3; D-T63-3's recovery operations, by its ruling 0, point 4; REQ-KRN-121, REQ-SEC-634).
   - **The input port.** `KernelDeps.inputs` (`kernel.ts:371–372`; `InputPort`, `control.ts:47–50`) is bound in `buildRun` (`composed-run.ts:350`), which `startComposedRun` and `resumeComposedRun` share (ADR-307 decision 1), so a fresh and a resumed composed run each carry it:
     - `capture` captures the input into the run's erasure scope through the run's content writer (`LedgerWriter.content`, `ledger.ts:196–197`);
     - `commit` is deliverable 1's request committer.

     Without it, `send` and `cancel` are refused `seam_missing` (`kernel.ts:2644–2647, :2738–2744`). From this ticket on, a composed run is steerable and cancellable.
   - **The recovery operations.** For each run, `createRecoveryOperations` (`operations.ts:106–114, :139`) is built over the host's `LocalIdentity`, and over the point, the revalidator and the current context: `runDecisions`' point (ADR-303 decision 1), and `runApprovals`' revalidator and `runContext` (ADR-307 decision 6; `run-approvals.ts:54, :109`), over the reopened authority on a resumed run (ADR-306 decision 7). It answers records only, and each commit is its owning part's (`operations.ts:1–21`): a cancel through T41's `Resumer.cancel`, an unpark through `Resumer.unpark` (`effects/src/resume.ts:242–262`) under the kernel's `unpark` (deliverable 9), an attest through the gate's principal resolution, and a compensation or an undo through the gate's `begin` (D-T63-3's clause). Every re-execution on a composed resume is refused `recovery_unsupported` until T94n binds the action table (ADR-308 decision 1; D-T94f-2), and the re-dispatch cases are T94n's (D-T63-3's note), so no case here depends on one.
   - **Behind the engine's run control.** The C0 run-control methods are `runs/cancel`, `runs/close`, `runs/resume` and `runs/unpark` (`ENGINE_METHODS`). `runs/cancel` refuses a run this engine does not drive, `run_not_driven` (`methods.ts:217–222, :301–306`; `kernel.ts:2736`), so a parked or suspended run has no cancel today. The composition's one `runs/cancel` handler (`c0Methods` refuses a second, `methods.ts:378–381`) answers:
     - a driven run through `runMethods`' cancel;
     - a run with no live handle through the operations' `cancel` and the resumer's `cancel`, after T94f's generation gate. The operations take the reason as captured content (`operations.ts:205–210`), the store refuses an uncaptured reference `content_unresolved` (`ledger.ts:1056–1078`), and `Resumer.cancel` takes prebuilt drafts and keeps its writer (`effects/src/resume.ts:252–262`). The ADR states how the reason is captured into the run's erasure scope before the takeover.

     The ADR states this routing as assembly by the host's handles. If it needs more than that routing, the stop rule fires. Attest, compensation and undo have no C0 engine method (REQ-SEC-634's C0 slice): the composition exposes each run's operations for T95's flows by the name the ADR gives, and the ADR marks the absent methods for REC.2.
   - **The tests,** on the composed engine over SQLite:
     - a principal input sent twice with one operation is admitted once (`ledger.input.received`), and a steer is applied from its record at the next step boundary, recorded before that step's model request (REQ-KRN-121);
     - `runs/cancel` of a driven run ends it `cancelled`, with its reason captured;
     - `runs/cancel` of a parked run commits `ledger.run.cancelled` through the resumer's cancel, its reason captured in the run's erasure scope, with no recovery and no effect retried;
     - a compensation is decided through the revalidator's `compensation` purpose, and a grant revoked meanwhile refuses it with nothing recorded; an attest records `effects.effect.resolved` by `principal`;
     - a credential without `run.control` is refused before any operation;
     - mutants: no input port fails the send case, and a `runs/cancel` that skips the gate fails a retention-expired parked run's case.
7. **The approval methods, and the content read** (D-T79-8's mediator, owner and read clauses; D-T79-6's listing credential; the coordinator's ruling 0 for T94f, point 2; REQ-DX-210, REQ-DX-213).
   - **The approvals.** `approvalMethods` (`approvals.ts:58–66, :89`) is bound over:
     - `runs`, deliverable 8's listing;
     - `approvals(run)`, the run's mediator from `runApprovals` (ADR-307 decision 6) as `ApprovalMediatorPort` (`approvals.ts:40–51`), with `eligible` over T57's `eligibleAnswer` and the run's route. Its `identity` authenticates nobody at e134308 (`run-approvals.ts:121–122`), so `list` throws on that answer (`authority/src/mediator.ts:184–186, :353`) and `approvals/list` would answer `engine/overloaded`: the composition binds it to the host's `LocalIdentity` behind deliverable 5's closed-session check, so `list` takes the principal's own credential (D-T79-6's listing credential), and the ADR amends ADR-307 decision 6. With no approval waits bound nothing is pending, so an answer finds none until T94j;
     - `credential`, deliverable 5's.

     The approval plane fails closed until T94j: with no approval waits bound, the kernel denies an ask (T94f's AC8), and a call denied before any effect goes unanswered until T94j (ADR-310, Consequences). So the listing is empty, and the answer case over a pending approval is T94j's.
   - **The content read.** `contentMethods` (`content.ts:92–111, :157`) is bound with:
     - `read`, the ledger's controlled read (`LedgerStreamReader.content`, `ledger.ts:240–241`);
     - `owner(ref)`, synchronous (`content.ts:96`), the principal of the run whose erasure scope holds the ref, from an index of erasure scope to principal that the composition fills from each run's `ledger.run.created`, since a `ContentRef` carries only its erasure scope;
     - `credential`, deliverable 5's;
     - no `exports`, so every `content/export` is refused `export_unconfigured` before any release call (REQ-POS-215; chain notes, T79).

     `release` and `provenance` are listed stand-ins naming T94l (D-T79-7; D-T79-8's release and export clauses; D-T79-6's credential on the release), each a `contracts` type, and no `sdk` export is one.
   - **The tests:**
     - `approvals/list` on a composed run answers an empty list, after the mediator was asked with the principal's own credential; `approvals/watch` pushes none;
     - the run's owner reads a captured item from SQLite through custody, presented only on `present: true`; an erased item reads `erased`, and a missing one `missing`;
     - `content/export` is refused `export_unconfigured` with no release call and nothing recorded.
8. **The runs listing, the wake-up and the streams** (D-T79-8's listing, `hold`, `wake` and frames clauses; REQ-DX-208).
   - **The listing.** `runs(principal)` is T42's listing over the store: its runs (`RunLedger.open` and `reader.streams`, `ledger.ts:247–248, :275–276`), each whose `ledger.run.created` names the principal. The ADR states its order.
   - **The wake-up.** `wake(run, after)` resolves on the store's commit notification for the run's stream past `after` (`onCommit`, `ledger.ts:296–297`; `Wake`, :252–256). It is a hint, never an answer.
   - **The streams.** `createStreams` (`streams.ts:82`) over the listing and `approvalMethods`' `views`. The engine field delivers each subscription's `frames` (`streams.ts:53`) to its in-process client, through an additive `LiveEngine` member the ADR names, with `heartbeat` on the host's beat.
   - **The tests:** `runs/list` shows the principal's composed runs and no other principal's; a `runs/subscribe` client receives a composed run's committed events (among them the records ADR-310 names), then `replay_complete`, then `end` after its terminal; a wake-up mutant that never resolves still ends the subscription at the run's exit.
9. **The resume handlers, and the start-up sweep** (D-T77-4's note of 2026-11-25; D-T84-5's handler clause; T94f's § 8 note for this drafter; REQ-PLAT-315, REQ-POS-405).
   - **The handlers.** `resumeHandlers` (`runs.ts:54–69, :194`) is bound with `reader`, the store's reader, whose `head` and `events` settle each answer (`runs.ts:57–58`), and:
     - `kernel`, an adapter over `resumeComposedRun(request, deps, { unpark? })` (ADR-307 decision 1; `composed-resume.ts:43–47`);
     - `runEnv`, the run's seams; the ADR states how `runEnv` and the adapter divide them, since `resumeComposedRun` builds the run's seams through `buildRun`;
     - `hold`, deliverable 1's run host;
     - `wake`, deliverable 8's.

     `Kernel.resume` and `Kernel.unpark` return a handle at once (`kernel.ts:416–418`). `resumeComposedRun` asks T84's gate (`composed-resume.ts:54–58`) and reopens the authority before any kernel call, and returns a refusal there typed, appending nothing; a refusal inside the kernel reaches the handle's exit as `resume_refused` (ADR-307 decision 1). So the adapter returns a handle at once, and a refusal by the gate or the reopen becomes that handle's exit, `resume_refused` with the typed refusal, appending nothing. The handler answers it as a refusal before any takeover (`runs.ts:150–153`), never as `runEnv`'s `unavailable` `ledger_unavailable` (`runs.ts:240–247`). The ADR states the adapter, with no `kernel` change. If it cannot, the stop rule fires.
   - **D-T77-4's re-confirmations** on the composed run: an engine-bound run is resumed only through these handlers, and ADR-261 decision 4's class mapping holds over the real resumer and gate, with `sandbox.fence.applied` between the takeover and a crash-loop park.
   - **The sweep.** T94f's `composedSweeper(deps, resume)` (ADR-307 decision 12; `composed-resume.ts:144–176`) runs at the engine role's start, before `launch` admits a run (REQ-PLAT-315), and every run it drives is held by deliverable 1's host. Its `bound` (`sweep.ts:53–54`) answers no run at C0: `composedSweeper` binds none. No active engine binding exists (REQ-RUN-612 is C2, spec:1836; `sweep.ts:53`), and a run this engine drives holds a live lease (`sweep.ts:127–128`). The ADR states this reading of D-T77-4's note for REC.2, and the sweep's `limit` (REQ-PLAT-315's "bounded"; `sweep.ts:78`); since `composedSweeper` awaits each resumed run's exit (`composed-resume.ts:164`), it also states whether the engine role's start awaits the sweep or `launch` is refused until the sweep ends.
   - **The tests,** each by a fresh composition over the same store:
     - `runs/resume` on an evicted composed run is answered `success` naming its takeover, and the run completes, its verification passed;
     - `runs/resume` on a run past its retention is refused through the handle's exit, `resume_refused` with the gate's code, appending nothing (D-T84-5);
     - `runs/unpark` of a parked run appends one `ledger.run.unparked` with the call's operation, and a repeat appends nothing;
     - a crash-loop park is answered by its class, with the fence record between the takeover and the park;
     - at a restarted engine's start, the sweep resumes an eligible run and skips a parked run's lineage;
     - mutants: a handler `kernel` that skips the gate fails the retention case, a sweep `bound` that answers this engine's runs fails the sweep case, and an engine started before the sweep fails it too.
10. **Host safety** (START's rules).
    - **No network and no model call.** The model route is T94b's, its exchanges T94e's scripted ones as `deps.fetch`, with placeholder headers. Every test file, and every child a test forks that dials, loads a no-network guard first, `sdk`'s where it has one.
    - **Fake credentials only** (`fakeCredential`, T3's convention).
    - **No real home, environment or policy files.** Every root, home, policy file, store and backend state root is under a per-test temporary root, removed after. No test passes Node's own environment object.
    - **Children.** A child is killed only by the test that started it, by its pid or the process groups the fence registry recorded.
    - **Real `sandbox-exec`** runs only in `tooling/test/`, in T89a's pattern. This ticket adds no such case.
    - **The scan.** T94b's source scan of `packages/sdk/src/` holds over this ticket's new modules. Its `homedir()` mutant still fails it.
11. **The seam, and the stop rule.**
    - **This ticket adds:** deliverables 1 to 9, their tests and two ADRs (AC13).
    - **It changes only these, each as its deliverable states:**
      - in `contracts`, `heniochos/ledger/run-created@2` by a new export registered after every other source, its regenerated outputs and version: a patch of 0.35 (deliverable 4);
      - `tooling/registry/kind-fields.json`, `ledger.run.created`'s entry at versions `[1, 2]`;
      - in `ledger`, the optional `CreateRunOptions` member and `createRun`'s record of it, and the receipt journal export, their tests and version: `signature-changed`, the pre-1.0 major `ledger` 0.17.0 that ruling 2 for T94h, point 5, approved;
      - the workspace packages whose range on `ledger` follows, range-only: `sdk`'s peer range to `^0.17.0`, its only one; `budget` and `effects` take `ledger` as a `workspace:*` dev edge and do not change;
      - in `compose`, only the resolution's definition digest, if deliverable 2's ADR takes that form, as the gate sizes it;
      - `sdk`'s `src/defaults/` and its tests, the earlier inserts' assembly code among them where a binding here needs it, T94b's tests on `deps.engine`, and additive `LiveEngine` members for the client's auth session, close and frames, as the semver gate sizes them.
    - **It changes none of these:**
      - any export, value or test assertion ADR-296 to ADR-310 name, beyond adding this ticket's exports in T94's form, deliverable 1's `LiveCoreDeps.engine` and the run-input member that replaces it (deliverable 2), `runApprovals`' stand-in `identity` (deliverable 7), and additive `LiveEngine` members for the client's auth session, close and frames, as the semver gate sizes them;
      - any `src` under `kernel`, `authority`, `budget`, `effects`, `egress`, `keystore`, `model`, `model-aisdk`, `tools`, `tools-mcp`, `verify`, `context`, `deployment`, `sandbox`, `strategies`, `instructions` or `testkit`;
      - any `contracts` peer range, or any peer range but `sdk`'s on `ledger`; T93's or T93a's data; any plan digest;
      - `sdk`'s dependencies beyond that range, `package-graph.csv` or `pnpm-lock.yaml`;
      - `packages/sdk/README.md` (T94o's).
    - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases:
      - only the in-place (breaking) `contracts` form records the header's operation: the worker stops before writing code, for the operator (ruling 0 for T94h, point 4);
      - a rebuilt receipt cannot carry the engine's commitment without a `kernel` change or a new kind;
      - no custody-held, store-scoped request key serves the engine's committer;
      - a refusal by the gate or the reopen cannot reach the resume handler's answer through the handle's exit without a `kernel` change;
      - the parked run's cancel needs more than routing by the host's handles;
      - a parked run's cancel reason cannot be captured into its erasure scope before the takeover;
      - the definition digest moves a plan digest;
      - a T94c to T94g.1 name is missing, or behaves otherwise than its ADR states.
12. **Records.**
    - Two ADRs (AC13).
    - **The deferral rows** (AC12):
      - **Flipped DONE** under the date rule, or carrying their met-not-flipped notes: D-T77-4; and D-T85-3 for its C0 clauses, its `verify` clause routed to the new row below (ruling 0 for T94h, point 6);
      - **Dated notes,** each row staying OPEN for the clauses another insert holds, none repeating a landed note:
        - D-T79-8: its engine clauses met here;
        - D-T79-6: its wrapper, `drop` and listing credential met here;
        - D-T63-3: its recovery operations met here;
        - D-T65-5: its input port met here;
        - D-T84-5: the handlers' and the sweep's engine clauses met here;
        - D-T94-1.

      No row is deleted.
    - **The rows it opens:**
      - one kind-H row for D-T85-3's `verify` clause: the engine's token checks through the gate's `verify` once a C1 server session token exists (REQ-DX-241, REQ-SEC-436). Its owner is round 2's decomposition, and its trigger round 2's extend (decompose-spec mode=extend), as D-T94b-1 names T109's round-1b extend (ruling 1 for T94h, point 3);
      - one kind-D row for REC.2 holding the ADRs' readings: the definitions store at C0, "closes or is evicted", the one live run, the absent attest, compensation and undo methods, the receipts `load` does not rebuild, a resume's `operationId` and an unpark's reason that no record carries (D-T77-4's note of 2026-11-25), and the sweep's `bound`.
    - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the split's last insert, T94o, which closes it.
    - **The move.** The run ledger and the PR body record it. These items came here by the coordinator's ruling 1 for T94 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), its ruling 0 for T94c, its rulings 0 and 1 for T94f, and its rulings 0 to 2 for T94h (`2026-11-30-T94h-ruling-0.txt`, SHA256 `8729dbf51ca0256595db4587be3e8581e34aa19e2065150e11dd213c542b7e8a`; `2026-11-30-T94h-ruling-1.txt`, SHA256 `27f569b96768d55418e919d5c1f83b307494ce0c061a597fe939744a08356835`; `2026-12-01-T94h-ruling-2.txt`, SHA256 `c7704007a579cb7c22b4fa6bb8ea1049c442fad689c391e19146d45e74f2b03d`).

## Out of scope

- **Everything T94 to T94g.1 hold:** the surface (ADR-296); the sidecar and the policy reader (ADR-297, ADR-298); the assembly, the host port and the start order (ADR-299); the composed run's start (ADR-301); the tools plane, the model ports and the decision point (ADR-302, ADR-303); spend and the broker at admission (ADR-304, ADR-305); the resume, `runApprovals`, the gate and `composedSweeper` (ADR-306 to ADR-308); the kernel's context plane (ADR-309, T94g) and the composition's (ADR-310, T94g.1).
- **T94i (95i):** the `eval` field, S0 and the census. REQ-DX-330 closes at T94k (worker ruling 2 for T94g.1, point 2).
- **T94j (95j):** the decider, `mint` and `revoke`, the reflection revocation, the approval flows and the egress ask: listing and answering a pending approval over this ticket's approval methods, with D-T79-6's credential on an answer; D-T65-5's approval waits and timer; D-T63-3's `resumeApprovals`.
- **T94k (95k): skills, MCP and trust,** with the instruction set and REQ-DX-330's close; producers it adds through `buildRun` are carried by `launch` and the handlers.
- **T94l (95l), content release and data governance** (ruling 0 for T94h, point 1):
  - `content/export` over T70's release, with the provenance record on `data.copy.published` and the export configuration (D-T79-7; D-T79-8's release and export clauses), and D-T79-6's credential on the release;
  - D-T70-8 whole, with its decider-path `checkSecretUse` clause (ruling 0 for T94h, point 7);
  - T71's governance module (D-T71-6); the erase coordinator (D-T83-3); T84's restore ports and `authorize` (D-T84-5).
- **T94m (95m): the lease gate and the custody facts,** D-T50-4 firm there.
- **T94n (95n), the shared overflow:** T94d's real-`sandbox-exec` cells, the read side and every earlier cut, the action table's re-executions (D-T94f-2) and D-T94g.1-1's cuts; and this ticket's two conditional cuts, if taken (Notes, "Size").
- **T94o (95o), the split's last insert:** the `sdk` docs page, and the closes of REQ-DX-110, with its LV-01 leg row, and D-T94-1 (ruling 0 for T94o).
- **D-T85-3's `verify` clause:** round 2's decomposition, by the row this ticket opens.
- **Earlier parts:** the engine, its router and receipts seam (T77); its methods (T79); the resume handlers (T78a); the recovery operations (T63); the input port (T65); the sweep (T42); the deployment supervisor (T85); local identity (T31).
- **The live closures:** REQ-POS-306 on LV-01 (T101); REQ-DX-204, -210 and -213 on LV-04 (T115); REQ-PLAT-315 on LV-02 (T103, CELL-02c); REQ-PLAT-310 on LV-05 (T104).

## Acceptance criteria

- [ ] AC1 — The engine's seams (deliverable 1).
  - After `start`, the `engine()` field's engine serves every C0 method, with no engine input and no stand-in seam.
  - A drain suspends a driven composed run `host_shutdown`, reports it, and stops custody last.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — `launch` (deliverable 2).
  - `runs/start` drives a composed run to `completed`, answering after its header with the stored definition's digest recorded.
  - With custody lost, it is refused with the gate's code and no run. A second concurrent start, or a resume of another run, is refused typed with nothing appended. The skip-`admit` mutant fails.
  - No plan digest moved.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — The definitions store (deliverable 3), accepted by ruling 0 for T94h, point 5. After a restart a tag resolves to the recorded digest and its run resumes, and an inline-started run's resume is refused typed with nothing appended. The reading is in the ADR. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The run submission's durable receipt (deliverable 4).
  - A `runs/start` retry is answered from the store with `replayed: true`, and `ledger.run.created` names the operation and the engine's commitment. A `runs/send` retry admits nothing twice. A conflicting retry is refused before any record. `runs/cancel` and `runs/resume` answer `success`. The in-memory mutant fails.
  - `ledger`'s suite holds `createRun`'s option and the journal on memory and SQLite.
  - The gate's verdicts are recorded: `contracts` a patch, `ledger` 0.17.0 with `sdk`'s range following, and no `kernel` change. `registry:check` and `schemas:check` read no drift.
  - If the plan check takes this deliverable's cut, this AC reads "Moved to T94n".

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The credential and the token checks (deliverable 5).
  - The router asks the identity per call, a closed session is refused `not_authenticated` before the identity is asked, and the byte scan finds no credential.
  - With custody lost, starts and sealed reads fail closed. The `verify` clause's routing is in the ADR.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Run control (deliverable 6).
  - An input is admitted once and a steer applied from its record. A driven run's cancel ends it `cancelled`, and a parked run's goes through the resumer's cancel with its reason captured.
  - A compensation goes through the revalidator, and a revoked grant refuses it. An attest records its resolution. A credential without `run.control` is refused.
  - Both mutants fail.
  - If the plan check takes the second conditional cut, the recovery-operation clauses read "Moved to T94n".

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — Approvals and the content read (deliverable 7). The listing is empty after the mediator is asked with the principal's credential. The owner's read goes through custody and is presented only on request. An export is refused `export_unconfigured` with no release call. *(deterministic · layer: fixture-verified)*
- [ ] AC8 — The listing, the wake-up and the streams (deliverable 8). The listing is the principal's. A subscription receives committed events, `replay_complete` and `end`, and the never-waking mutant still ends. *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The resume handlers and the sweep (deliverable 9).
  - A resumed run is answered by its takeover and completes. A gate-refused resume comes back through the handle's exit as `resume_refused` and appends nothing. An unpark appends once.
  - A crash-loop park's class holds with the fence record. The sweep resumes an eligible run and skips a parked lineage.
  - The three mutants fail.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC10 — Host safety (deliverable 10).
  - The scan holds over the new modules, and its mutant fails.
  - Every root is temporary, every dialling child loads the no-network guard, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC11 — The seam (deliverable 11).
  - A `git diff` against the base shows changes only where deliverable 11 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's no-mechanism check. plat-410 reads no `sdk` finding.
  - T93's, T93a's and T94's to T94g.1's tests pass unchanged, except the export lists they hold and T94b's `deps.engine` tests. krn-224's `sdk` reading is still pending.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC12 — The records (deliverable 12).
  - D-T77-4, and D-T85-3 for its C0 clauses, are flipped DONE under the date rule, or carry their met-not-flipped notes.
  - The noted rows each take a dated note naming the clause met here, and stay OPEN.
  - The kind-H row for D-T85-3's `verify` clause (owner round 2's decomposition) and the REC.2 row are opened.
  - The PR and the run ledger record the move with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC13 — Two ADRs, the next free numbers after T94g.1's ADR-310, starting at ADR-311, re-confirmed at the worker's run.
  - **The composed engine.** It amends ADR-299 decisions 1, 5, 12 and 14. It records:
    - where the seams are bound, `LiveCoreDeps.engine`'s change, the store-scoped request key's source and its hold;
    - the host and the drain;
    - `launch`: the gate, the one-live-run rule and its code, a refusal after the header, the definition digest's form;
    - the definitions store's reading;
    - the credential, `drop`, the closed-session check and the close, and D-T85-3's `verify` clause routed to round 2's row;
    - the input port in `buildRun`, the recovery operations, the `runs/cancel` routing with the reason's capture, and the exposed operations;
    - the approval and content bindings, the owner's index, with the stand-ins naming T94l;
    - the listing's order, the wake-up and the frames' delivery, with the additive `LiveEngine` members;
    - the resume handlers' adapter over `resumeComposedRun`, the gate's and the reopen's refusal through the handle's exit, and `composedSweeper` with its `bound`.
  - **The run submission's durable receipt.** It amends ADR-256 decision 6. It records:
    - the header's operation: the additive record form, both forms weighed with their semver verdicts, as T93b's and T94c's did, and `ledger`'s approved major;
    - how the engine's commitment reaches `launch`;
    - the journal, its `load` and `record`, and each method's reading after a restart, marked for REC.2.
  - Each notes that its items land here by the rulings deliverable 12 names. Each point where the spec, U4, L5 or R4 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC14 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` pending;
  - `pnpm api` drift and semver: `contracts` (a patch), `ledger` (0.17.0, the approved major), `compose` and `sdk`, as the gate sizes them, `sdk`'s `ledger` range following; if deliverable 4 is cut, `contracts` and `ledger` do not move here. `sdk`'s pre-1.0 major, which `LiveCoreDeps.engine`'s change sizes, is the coordinator's call at the plan check. A breaking `contracts` size is the stop rule's;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the composed engine's seams over the real store, its durable receipts, its run control and its resume handlers, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94o, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: the composition uses public exports only, through row 52's edges. Every mechanism lives in its owning part: the header's revision in `contracts`, the run-creation option and the receipt journal in `ledger`, the methods in `kernel`, the operations in `authority`;
- **enforced safety by default**: no run is admitted unless the gate admits it; a credential reaches only the methods its session authorized, a closed session reaches none, and none is recorded; no export leaves without configuration; a resume the gate refuses appends nothing;
- **one ledger identity**: the run submission's receipt is derived from the scope's one store, and its operation is on its own header;
- **secrets**: fake credentials only; no value logged, and none in an argument or the environment;
- **live-first acceptance**: no LV-01, LV-02, LV-04 or LV-05 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, methods and schema ids exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADRs owned:** two (AC13), from ADR-311. Their consumers are:
  - T94j, whose answer case runs over the approval methods and the credential;
  - T94k, whose producers `launch` and the handlers carry;
  - T94l, whose content release, provenance and governance bind over the engine's identity, credential, run host and content methods;
  - T94o, whose docs page describes the composed engine;
  - T95, whose `createReferenceEngine` and resume and unpark flows run over this engine; T96, a client of it; T103, whose LV-02 resumes go through its handlers and its start-up sweep; T101, T104 and T115, which run legs over it;
  - round 2's decomposition, for the `verify` row; REC.2, for the readings marked in each ADR.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3); SD-045 (T8);
  - SD-110 (T31); SD-073 (T41); SD-074 (T42); SD-120 (T63); SD-130 (T65); SD-141 (T77); SD-017 (T85);
  - SD-164 (T94, its surface half; T94b, its assembly half); SD-182, SD-200 (T94a).
- **Kit:** none. `sdk` is a composition, and its census and S0 are T94i's. This ticket adds no composed component.
- **The requirement index** (form A, as T94a to T94g.1 use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp.** Each is owned by a landed ticket, and its legs are that ticket's rows:
  - REQ-DX-204 and REQ-POS-306 (T77);
  - REQ-DX-202, REQ-DX-203, REQ-DX-208, REQ-DX-210, REQ-DX-213 and REQ-POS-215 (T79); REQ-POS-405 (T78);
  - REQ-KRN-121 (T65); REQ-SEC-634 (T63); REQ-PLAT-315 (T42); REQ-PLAT-310 (T85).

  This ticket makes their composed bindings, so its PR names each one. Stamping them would add `reqindex` warnings naming tickets that already landed.
- **The coordinator's rulings on the drafter's points:** ruling 0 for T94h took the cut to T94l (point 1), made the header's operation additive first, the breaking form stopping the worker for the operator (point 4; ruling 1, point 2), accepted the definitions store's C0 reading (point 5), routed D-T85-3's `verify` clause to a new row (point 6; ruling 1, point 3), and sent D-T70-8's decider-path clause to T94l (point 7). Ruling 2 for T94h moved the reading point to e134308, applied the T94o letter map (the closes and the docs page are T94o's, D-T50-4 is T94m's, the shared overflow is T94n), and approved `ledger`'s major (point 5).
- **Points left to the worker, each recorded in an ADR:** the engine's binding site and `LiveCoreDeps.engine`'s change; the store-scoped request key's source; the one-live-run code; the definition digest's form; the header member's name; how the commitment reaches `launch`; the journal's export name; the client's close and the closed-session check; the `runs/cancel` routing, the reason's capture and the operations' exposure; the owner's index; the listing's order; the frames' delivery; the resume adapter and `runEnv`'s share.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at e134308, against the tree the worker starts from;
  - every T94c to T94g.1 name, against its ADR and landed code: `startComposedRun`, `buildRun` and the `createRun` wraps, `runAdmission`'s `identity`, `runDecisions`, `runCalls`, the meter's key, `resumeComposedRun`, `runContext`, `runApprovals`, `composedSweeper`, and the revisions' order in `schemaSources`;
  - the spec lines in § Load.
- **Hints from earlier gates** (not requirements):
  - A tooling test loads each package from its `dist`, so it needs the build (`kernel-run.mjs:10`).
  - New test files import the package's no-network module first, and a new async type export is declared in the package's API policy (chain notes, T90).
  - The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T93a).
  - Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, or `..` in a redirect target (chain notes, T69 and T89).
  - A final gate wants at least about 12 GiB free (chain notes, T61).
  - A body's revision is kept additive by a new export, registered last, with the old constant unchanged (chain notes, T66; ADR-304, ADR-306).
  - The API report prints each exported interface whole, so a new member, even an optional one, sizes `signature-changed` (ruling 1 for T94l, point 2).
  - Tests run vitest with the build's `--testTimeout` (`tooling/bin/turbo.mjs`); a direct vitest call needs the same flags (ADR-305, Consequences).
  - T77's engine transcript and T79's C0 transcript replay over stand-in handlers; this ticket's bound methods must not change either transcript (`packages/kernel/test/fixtures/`).
- **Size.** This contract's drafter sized T94 ruling 1's "engine, content and governance" slice, with the items T94e's and T94f's rulings routed here, at about 3,100 changed lines raw (about 2,700 to 3,500). Ruling 0 for T94h took the cut. Recent landings ran well past their plan checks: T94c about 2,627, T94d 3,250, T94e 2,750, T94f 2,190, T94g 1,393 and T94g.1 1,836, their plan checks about 20 to 90% under.
  - **By file, at e134308:**
    - `contracts`: `run-created@2`, its export and `kind-fields.json`, about 50, with about 15 of tests;
    - `ledger`: the `CreateRunOptions` member and `createRun`'s record about 25, and the receipt journal about 100, with about 110 of tests on both stores;
    - `sdk`'s `ledger` peer range: 1;
    - `compose`: the definition digest, about 10, with about 20 of tests, if that form is taken;
    - `sdk` `src/defaults/`, about 580: the engine's seams, the key's hold and `LiveCoreDeps.engine` about 90, the listing host and the one-live-run rule across all drivers about 45, `launch` with the commitment about 70, the definitions about 25, the listing and wake-up about 45, the drain about 25, the streams' delivery and `LiveEngine` members about 30, the credential's close and closed-session check about 30, the approvals over `runApprovals` about 25, the content read and the owner's index about 45, the recovery operations, `runs/cancel` and the reason's capture about 65, the input port in `buildRun` about 20, the resume adapter and `composedSweeper`'s run about 55, and the re-exports about 10;
    - `sdk`'s tests, about 690: the engine and `launch` about 120, the receipts about 70, the listing, streams and wake-up about 60, the credential, the closed session and the byte scan about 55, the approvals about 40, the content read about 40, the operations about 85, the input port about 60, the handlers, the gate's refusal through the exit and the sweep about 120, the drain about 30, and the scan's additions about 10.

    That is about 1,600 (about 1,350 to 1,950), at the threshold ruling 2 names, with about 9% headroom under the read budget.
  - **The first conditional cut,** if this ticket's own plan check sizes it raw over about 1,750 (ruling 0 for T94h, point 3; ruling 1, point 5; ruling 2, point 7, whose receiving insert ruling 0 for T94m (`docs/planning/work/_coordinator/2026-11-30-T94m-ruling-0.txt`, SHA256 `6b6604302a80c6d2292e8313822b4fc41b7cbd824b3405ff2d2d41c76b516e2f`), point 1, and ruling 0 for T94n (`docs/planning/work/_coordinator/2026-11-30-T94n-ruling-0.txt`, SHA256 `f5784b3f3ebf27813416cc004b600c99982357194ac1bf5cd041d026a9a99f14`), point 1 supersede: T94n is the shared overflow for every conditional item): deliverable 4, the run submission's durable receipt, about 370, to T94n at row 95n. This ticket then binds an in-memory `ReceiptJournal` under `src/defaults/`, named in the ADR as T94n's seam; deliverable 1's no-stand-in clause and AC1 exempt it, and D-T77-4 stays OPEN. The closes stay at T94o.
  - **The second conditional cut,** at the next-weakest seam, if the plan check still sizes it over the read budget after the first: deliverable 6's recovery operations behind `runs/cancel`, about 150 (about 65 of `src` and 85 of tests), to T94n, the shared overflow. The input port stays here, so every driven run stays steerable and cancellable; a parked run's `runs/cancel` then keeps the kernel's `run_not_driven` until T94n, and D-T63-3 stays OPEN for its recovery operations. The worker returns the per-deliverable breakdown, and the coordinator rules each cut.
- **The cut** (taken by ruling 0 for T94h, point 1). The whole slice, about 3,100 raw, could not fit one ticket. The weakest seam is between the engine's own plane and content release and data governance:
  - the engine binds `content/export` with no configured destination, so it is refused `export_unconfigured` before the release or the provenance recorder is reached (REQ-POS-215; `content.ts:92–111`). Those two stay listed stand-ins until T94l;
  - governance, the erase coordinator and T84's restore ports have no C0 engine method (`ENGINE_METHODS`), and bind over the engine's identity, credential and run host, which this ticket leaves.

  So T94l, at row 95l after T94k, takes D-T79-7, D-T79-8's release and export clauses, D-T79-6's credential on the release, D-T70-8 with its decider-path clause, D-T71-6, D-T83-3, and D-T84-5's restore ports and `authorize`. D-T50-4's custody facts are T94m's, firm there, by ruling 2's letter map. Review round 1 found nothing in T94i, T94j or T94k that needs a T94l item, so its dependencies all point backward.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750). The coordinator accepted its eight-way cut (T94 ruling 1).
  - T94c's ruling 0 re-lettered this slice, the rulings for T94e and T94f routed its items, and ruling 0 for T94h cut it.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider, `mint` and `revoke`, the reflection revocation and the egress ask (:279), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2, 3 and 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-2.txt`, a gitignored work file, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`; `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`; `2026-12-02-T94k-ruling-5.txt`, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract gives T94k skills, MCP and trust, or the producers it adds through `buildRun` (:40, :117, :280, :413), read by item (ruling 3, point 2): skills and the static prefix (D-T81-5, D-T81-4, D-T80-5's load-facts clause, and D-T67-3's `sdk` binding, the static-prefix admission and the budget notice) are T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`); trust and MCP (D-T80-5's other bindings with `{ part: "trust" }`, D-T82-4 whole with its `PlacementCredentials` clause, and D-T67-3's kernel member, the late admission) are T94k.1's, the run-time insert at chain row 95k after T94k (`095k_T94k.1__trust-and-mcp.md`). Where this contract or its notes give T94k REQ-DX-330's close or the `sdk` census (:41, :278, :280, :468), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). The instruction set stays T94k's (:41, :54, :280). Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (`095k_T94k.1__trust-and-mcp.md`, the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T80-5's other bindings and D-T82-4 whole, T94k.1 takes D-T80-5's bindings less `resolvePlan`'s `binding.trust`, and D-T82-4 less its refresh clause, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Nothing else here changes.

> Amended 2026-12-02: where the text or notes above give T94k.1 (the run-time insert at chain row 95k of `00_MANIFEST.md`, after T94k) D-T82-4 whole, or D-T82-4 less its refresh clause, that clause is T94k.2's, the run-time insert at chain row 95k after T94k.1 (`095k_T94k.2__skills-and-static-prefix.md`; see that manifest's `## Plan extensions` line of 2026-12-02T12:10:45Z): each MCP connection refreshed before each model request, the changed surface recorded before it with its `refresh_prefix` edit and install check, and each changed summary appended, never rewritten, by the coordinator's ruling 5 for T94k.1 of 2026-12-02 (`2026-12-02-T94k.1-ruling-5.txt`, a gitignored work file, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`), point 5. Of what the notes above give T94k.2, a skill script's execution (D-T81-5's script clause) goes to a later insert with an `authority` change, and the budget notice (D-T67-3's notice clause) to T94o (95o), by the coordinator's ruling 1 for T94k.2 of 2026-12-02 (`2026-12-02-T94k.2-ruling-1.txt`, SHA256 `d5ff7bdb07c7ee73c144e791adcf5b3f47b117a3bd8b1b40bf1177181e8bb519`), points 3 and 7. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`), point 5, where this contract or its notes give T94l D-T84-5's restore ports and `authorize` (:284, :462), read T94m, the run-time insert at chain row 95m of `00_MANIFEST.md`, beside D-T50-4's custody facts. Its other content and governance items stay T94l's (`095l_T94l__content-release-and-governance.md`), less those T94l.1's insert notes re-point. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's rulings 2 and 3 for T94l of 2026-12-02 (`2026-12-02-T94l-ruling-2.txt`, a gitignored work file, SHA256 `b9c1e919cb19d3d217b3d0d487b2c80331888de4a574a4a61dd8a6abd7d0caf8`, point 5; `2026-12-02-T94l-ruling-3.txt`, SHA256 `6a2c833c900954cb34e39de79a51e02cb7ab3356797eee210d7415f56d1c5bb3`, point 3), where this contract or its notes give T94l D-T70-8, whole or with its decider-path clause (:38, :92, :283, :462), D-T70-8's flow-fact, segment, rebind, disclosure and decider-path clauses are T94l.1's, the run-time insert at chain row 95l after T94l (`095l_T94l.1__flow-facts-and-secret-use.md`). Its release clause, with the rest of content release and data governance, stays T94l's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 2 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-2.txt`, a gitignored work file, SHA256 `e9451b71df3ba24860b4727f3e7419bc6335562f9a8a2b63a5dead17947290ad`), point 4, the run-time insert T94m (`095m_T94m__lease-gate.md`, chain row 95m of `00_MANIFEST.md`) was cut before review. D-T50-4's custody facts, the five `keystore.*` kinds and their recorder over the `keystore()` port and custody's per-scope ports, and D-T84-5's `authorize` for `data.policy` and the restore ports, are T94m.1's, the run-time insert at chain row 95m directly after T94m. Where this contract or its notes name T94m for those, read T94m.1. At C0 no principal session carries `data.policy`, so the production binding refuses every policy change, and the bindings are proven under a test-only identity (the coordinator's worker ruling 1 for T94l, `2026-12-02-T94l-worker-ruling-1.txt`, SHA256 `f3a9d195358dd57916efbda390aad4f724a666b328c2b87fdbab8fdd88705455`). The lease gate stays T94m's. Nothing else here changes.

> Amended 2026-12-04: where this contract gives T94n its second conditional cut, deliverable 6's recovery operations behind `runs/cancel`, which the coordinator's worker ruling 1 for T94h (`2026-12-01-T94h-worker-ruling-1.txt`, a gitignored work file, SHA256 `c0ea56c726b054df919323f0dad5caa1d8ccd6e74b9692c662ab3441f853bf37`) took (:286, :322, :457), read T94n.2, the T94n split's unit at chain row 95n of `00_MANIFEST.md` (`095n_T94n.2__resumed-approvals-and-parked-runs.md`), by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) with its plan `plan-r2.md` § 3. Deliverable 6's design stands with one change. A parked run's cancel reason is captured after the takeover, through the taken-over writer, not before it, since before the takeover the run holds no lease and no writer of its own. The operations stay off `ComposedRun`, because T95's contract names none of them. Nothing else here changes.

> Amended 2026-12-07: where this contract gives the fence record between a takeover and a crash-loop park (:216, :222, :329), which the coordinator's worker ruling 2 for T94h (`2026-12-01-T94h-worker-ruling-2.txt`, a gitignored work file, SHA256 `bbb2251a3c93167bd353cfdf7e87fc4815e105cdeb4e3459135e702c7683d157`), point 1, moved to T94n (ADR-311 decision 12), read T94n.3, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.2b (`095n_T94n.3__real-backend-containment.md`), by the coordinator's ruling 2 for the T94n split of 2026-12-02 (`2026-12-02-T94n-split-ruling-2.txt`, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`) with its plan `plan-r2.md` § 3, on the real backend. The rest of D-T77-4's re-confirmations stays as landed, and its durable receipt is T94n.7's. Nothing else here changes.
