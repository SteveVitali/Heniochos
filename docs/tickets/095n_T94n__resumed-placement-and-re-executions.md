# T94n — The resumed placement, the run's admission at the hand-over and the action table's re-executions

- **Sequence:** 95n of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94, T94a, T94b, T94c, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1, T94k, T94k.1, T94k.2, T94k.3, T94l, T94l.1, T94m, T94m.1, T94m.2, T94m.3
- **Run:** `implement-spec spec=docs/tickets/095n_T94n__resumed-placement-and-re-executions.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the twenty-third of T94's run-time inserts, at chain row 95n, directly after T94m.3, and the first of the T94n split's units. The coordinator split T94 on 2026-11-28 at the seam between `sdk`'s static surface and its running composition (T94 ruling 1).
- **What landed.** T94 to T94m.2 landed the surface, the sidecar, the assembly, the composed run and its planes, the composed resume and its takeover, the engine, the census, governance, flow facts and secret use, the broker's lease gate on a fresh run, the custody facts, and the turn and its interrupt (ADR-296 to ADR-333).
- **T94m.3** landed the held store's lane, retention `authorize` at C0 and the restore ports (ADR-334; PR #142, closed at cadf25dc).
- **The split.** The first T94n draft overflowed. The coordinator's ruling 2 for the T94n split accepted `plan-r2.md`, which re-plans the rest at recalibrated prices as T94n, T94n.1 to T94n.9 and T94o.

**Where its items come from.**
- **T94f** landed the composed resume with an action table that refuses every re-execution typed (`recovery_unsupported`, naming the tool). Its worker ruling 3 moved the re-executions and most of its AC3 and AC5 cases to T94n (ADR-308 decisions 1 and 3; D-T94f-2).
- **Review 1 of this contract** found that recovery dispatches before the resumed run's broker is admitted. The coordinator's ruling 4 for T94n, point 2, moves the run's one admission into the hand-over, in T94f's reading of its refused hand-over.

This ticket:
- **Re-attaches the placement.** It re-attaches a resumed run's `exec` placement to its own recorded session, at the taker's generation. Today that is refused `not_admitted` (ADR-311 decision 12; ADR-321 decision 17, "What stays T94n's").
- **Binds the three executes.** It binds the action table's three executes in place of T94f's refusals:
  - materialise's `rematerialize` (D-T48-3);
  - the built-ins' re-executed edit (D-T69-5);
  - the test command's re-execution, whose intent and attempt come from one additive `verify` export (the coordinator's ruling 2 for T94n, point 1).

  Each re-executed command or call carries the authorization that recovery's revalidation minted (point 4).
- **Shows the placement cases.** It shows AC3's placement cases that stay here:
  - re-dispatch, with the revoked-grant denial;
  - an open materialisation reading `recovery_required`;
  - the checkpoint case over the composition;
  - T94f's deliverable 3 mutants list.
- **Admits the run at the hand-over.** A resumed run's broker is admitted and its account opened inside the hand-over, before recovery dispatches anything. A refusal there, or a later one, closes what the admission opened and releases the lease, and the run stays open (ruling 4, point 2).

**Three cuts are taken,** two before review and one after review 1.
- **To T94n.3** (the coordinator's ruling 2 for T94n, point 3): the stand-in fence read-back and the unfenced repeat go to T94n.3, beside D-T61-4's real read-back. D-T94f-2 and D-T63-3 stay OPEN for them.
- **To T94n.9** (the coordinator's ruling 3 for T94n, point 1): the lease gate on a resumed run (ADR-328 decisions 8 and 9) goes to T94n.9. It takes with it T94m.2's host-stop lease (ADR-331 decision 13) and ruling 2's point 2 whole: the pinned lease-id copy, its pin on the real lease child, and the fail-closed case.
  - Until it lands, ADR-328 decision 9 and ADR-331 decision 13 stand. A resumed run's broker is lease-gated afresh.
  - An earlier child's reservation, and a host-stopped run's live lease, stay open and hold capacity only. Nothing is released or under-charged.
- **To T94n.1a** (the coordinator's ruling 4 for T94n, point 3): the resumed turn's push and `interrupt` binding go to T94n.1a, directly after T94n.1, beside the `exec` placement's push and D-T94m.2-1. Until it lands, ADR-331 decision 12 stands: a resumed run's refusals count under no turn, and its events interrupt nothing. Each refusal still refuses its own call.

Each moved item is cited by its source and its `DEFERRALS.md` id, and never restated. `sdk` gains only assembly code under `src/defaults/` and test support, and no export (REQ-DX-110). `verify` gains one export, with its intent and attempt moved unchanged.

**The reading point is cadf25dc,** T94m.3's close (PR #142; ADR-334). Every file, line and version below is read there (ruling 4, point 1). The first drafts read 0d081b55. T94m.3 changed none of the `src` files cited here (`git diff 0d081b55 cadf25dc`), and its test support's lines are cited at cadf25dc.
- **The versions at the reading point** are:
  - `sdk` 0.14.0;
  - `verify` 0.4.1, with `sdk`'s range on it `^0.4.0`;
  - `kernel` 0.12.0, `effects` 0.5.3, `sandbox` 0.8.0, `tools` 0.4.2, `budget` 0.4.1 and `authority` 0.9.0.

  Each is read from its package's `package.json`.

The worker re-confirms every file, symbol, line and version against the tree it starts from.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - **T94 ruling 1:** the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`.
  - **The rulings that route this ticket's items,** each in `docs/planning/work/_coordinator/`:
    - **Worker ruling 3 for T94f,** `2026-12-01-T94f-worker-ruling-3.txt`, SHA256 `a7181e067c85b967678d46b7150b7f2b9be45b1cce03ea7184e084c219a32e2f`. It moved the re-executions and the moved AC3 and AC5 cases to T94n (D-T94f-2).
    - **Ruling 5 for T94m,** `2026-12-02-T94m-ruling-5.txt`, SHA256 `37f358dab0ad457b932fa8bd8d3b70727c26539b4ccc4635702a6289ff115569`. It moved the resumed run's lease gate to T94n. Ruling 3 for T94n moves it on to T94n.9.
    - **Ruling 2 for T94m.2,** `2026-12-03-T94m.2-ruling-2.txt`, SHA256 `2f0d2e45831dcfb03904587fe2f025b20a96f6fe83fe3a9b7f8b2bf30244d6d6`. Point 2 sends the `exec` placement's push to T94n.1; point 3 sends D-T94m.2-1 to T94n.1. Ruling 1 for T94n.1 moves both to T94n.1a, as ruling 4 for T94n states.
    - **Rulings 0, 1 and 2 for the T94n split:**
      - `2026-12-02-T94n-split-ruling-0.txt`, SHA256 `b058d861126ff2f013dffa4a3823ea988bbf3b0257700165a2e52ef367d495a5`;
      - `2026-12-02-T94n-split-ruling-1.txt`, SHA256 `51208a9fe6b2a6e2b46559c89ac8e3500513e5c7dd2f5a2d7c9c2b239479bbf7`;
      - `2026-12-02-T94n-split-ruling-2.txt`, SHA256 `c0dbbf832b983002a333d9c83cf3a59501e46996086de1a63d623b4a73baa46c`.

      They come with the split's frozen plan, `docs/planning/work/BUILD/inserts/T94n-split/plan-r2.md`, SHA256 `3df3e0fe854b41d6f0527b71462a1d779e5adb13d54e485fdf557b651745f67b`, and `carries-r2.md`, SHA256 `79a75d28892c8b073b226aaceb7546c9ac42f6399898bb96d07d1006045821ab`, each with its § 2 and § 3 "T94n". Two earlier files are also cited: the first plan, `plan.md`, SHA256 `daa4aedabfcd6e9d6040d94d7e8953fed3f8291c3d07a6766107fbd1fc3a7b37` (§ 2, items 1 to 3 and 6, the design base), and `carries.md`, SHA256 `7669c85de15d9aa20ae5fc44a086b45560d2b38c4fb5c6d5ede015a6251c9087`.
    - **The coordinator's START for this insert's drafter,** `2026-12-03-T94n-r2-drafter-start.txt`, SHA256 `cfd386c2baa37db5ce6a175ef454fc81a59f0de1483696354e1ce85758437a7a`. Its "The versions" says: `sdk` as the gate sizes it from T94m.3's close, and any other package's change is the coordinator's.
    - **The coordinator's ruling 2 for T94n,** `2026-12-03-T94n-ruling-2.txt`, SHA256 `fa9da71c0c8a91fa114196c0cb46cc4f209d7ba9c4f7463428de3b6b5f130096`:
      - point 1: the `verify` export;
      - point 2: the pinned lease id, now T94n.9's;
      - point 3: the cut to T94n.3;
      - point 4: the `sdk`-only forms and the re-executed command's authorization.
    - **The coordinator's ruling 3 for T94n,** `2026-12-03-T94n-ruling-3.txt`, SHA256 `601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17`:
      - point 1: the resumed lease gate to T94n.9;
      - point 2: the resumed turn stays here, revised by ruling 4, point 3;
      - point 3: the checkpoint;
      - point 4: the records under the cut.
    - **The coordinator's ruling 4 for T94n,** `2026-12-03-T94n-ruling-4.txt`, SHA256 `94ff22de3db1bdd2a92142e8eb37a0c94647e287bfdb23c157da5108bb2cb136`, on review 1:
      - point 1: review 1's replacements, and the reading point cadf25dc;
      - point 2: the run's one admission moves into the hand-over, in T94f's reading of its refused hand-over (ruling 4 for T94f, point 5);
      - point 3: the resumed turn's push and `interrupt` binding go to T94n.1a, revising ruling 3's point 2;
      - point 4: the re-price and the checkpoint.
    - **The coordinator's ruling 5 for T94n,** `2026-12-03-T94n-ruling-5.txt`, SHA256 `2428d41e5ce1c1476fe295fc0aa3b4ff6eccc8b14c7b7af5dcd1e2d71ef72427`, before the final review:
      - point 1: the admission awaited inside `recover`, after the crash-loop guard;
      - point 2: the port's broad catch, the ADR naming the landed answer it replaces;
      - point 3: the credential's window to that resume's exit, stated, with `RunBroker.close` called once;
      - point 4: the size at its margin.
    - **The operator's decisions,** `2026-11-20-operator-decisions.txt`, SHA256 `abd6c0160e0a0200f8b1a4f3149abecc32b22035928c095cdb5247e4dada8b8c`, as addendum 22 left it. No item of this ticket rests on an operator decision, and `plan.md` § 13's decisions keep their units.
- **The contracts:**
  - **T94f's** (`095f_T94f__composed-run-resume-and-takeover.md`): deliverable 3's cases, its hand-over and its mutants list, deliverable 5's re-executed edit, and its dated notes;
  - **T94m's** (`095m_T94m__lease-gate.md`), for the close and for the interim the cut to T94n.9 leaves;
  - **T94m.2's** (`095m_T94m.2__turn-and-interrupt.md`), for the interim the cut to T94n.1a leaves.
- **What landed** (re-confirm each by name):
  - ADR-185 (T48: materialise once, before a placement's first command) and ADR-221 (one decision per call; T64a's permit handle);
  - ADR-239 (T69's built-ins and their digest pair) and ADR-260 decision 6 (the effect seam and the checkpoint conformance case);
  - ADR-296 decision 3 (no mechanism in `sdk`);
  - ADR-301 decisions 8, 9 and 12 (the materialise hook and the stand-in sandbox);
  - ADR-302 decisions 3 and 4 (the adapter's precondition and the marker's revision 2);
  - ADR-307 (the hand-over and its refusal) and its decisions 8 and 9 (`ResumeBinding` and the holder generation);
  - ADR-308 (the moved cases, the interim table and its revisit trigger);
  - ADR-311 decision 12 (the fixture's refusal of a re-attach);
  - ADR-316 and ADR-317 decision 6 (the re-decision's authorization; `resumeApprovals` over the run's revalidator);
  - ADR-318 (the validator's dispatch: `load`, `mint`, `revoke`);
  - ADR-321 decision 17 (the recorded session a resume attaches);
  - ADR-323 decisions 8 and 9, and ADR-327 (the census, its caps and bounds);
  - ADR-328 decisions 8 and 9 (the close, and the resumed run's interim the cut keeps);
  - ADR-331 decisions 12 and 13 (the interims the cuts to T94n.1a and T94n.9 keep);
  - ADR-334 (T94m.3's).
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - this ticket's part: [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110) (§12.6, spec:4472);
  - bound here, owned elsewhere:
    - T39's: [REQ-POS-901](../2_canonical_spec.md#req-req-pos-901) (spec:1469) and [REQ-RUN-313](../2_canonical_spec.md#req-req-run-313) (spec:1597);
    - T41's: [REQ-RUN-307](../2_canonical_spec.md#req-req-run-307) (spec:1591) and [REQ-RUN-400](../2_canonical_spec.md#req-req-run-400) (spec:1620);
    - T40's: [REQ-RUN-309](../2_canonical_spec.md#req-req-run-309) (spec:1593);
    - T78's: [REQ-POS-208](../2_canonical_spec.md#req-req-pos-208) (spec:3041).
- **Manifest:** `00_MANIFEST.md`:
  - `§ Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate) and T94a to T94m.3.
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (at cadf25dc):
  - **The resume** (`sdk/src/defaults/`):
    - `composed-resume.ts` (208 lines): the handle (:162) and `closingWith(handle, broker.value)` (:164);
    - `composed-run.ts`: the resumer's takeover hook (:1426–1447), with `admission.resumed` and its throw (:1442–1445) and `handOver` (:1446); the port's `finish` (:1456–1489), with its `broker.admit` and `budget.open` (:1461–1468) and its refusal's release (:1474–1476); the port (:1490–1495); and the `recovery` binding (:1498–1502), whose `actions: recoveryActions()` is at :1501;
    - `run-takeover.ts`: `recordedRun` (:36–70), with its session pick (:62–64), and `recoveryActions` (:118–137).
  - **The placement:**
    - `sandbox/src/records.ts:71–78`: the recorded session's body, which has no `run`;
    - `sandbox/src/sandbox.ts:597–613`: `attach`, which refuses `not_admitted` on a placement, run or backend mismatch (:603–611);
    - `run-parts.ts`: `placementHandle` (:103–);
    - `sdk/test/composed-support.ts`, the fixture backend, at cadf25dc: `placements` (:211), `handleOf` (:225–231), `create` (:281–) and `resume` (:292).
  - **The gate's recovery** (`effects/src/gate.ts`):
    - `reattempt` (:1157–1255): its digest check (:1168–1173), the precondition taken from the first marker (:1195), and `retry.execute(a.permit)` (:1240);
    - `recovering` (:1280–1300): `request.actions.propose(subject)`, called synchronously (:1286), the revalidator (:1289), and `request.actions.execute(subject, permit, options)` (:1299);
    - `resume` (:1488–1519), whose denied re-check settles `abandoned`;
    - `act` (:1522–);
    - `effects/src/recovery.ts`: `RECOVERY_TABLE`, `atMostOnce`, `recoveryAction` and `needsStop` (:28–70).
  - **Materialise:**
    - `run-parts.ts`: `materializeHook` (:213–265), its `propose` (:245–257) and `prior` (:268–288);
    - `sandbox/src/materialize.ts`: the module's rules (:10–16), `rematerialize` (:253–257), and `materializeWorkspace`'s prior check (:260–292).
  - **The built-ins:**
    - `tools/src/coding.ts`: `BuiltinRun` (:89–94) with `precondition` (:93), `run` (:108) and `prepare` (:110);
    - `tools/src/files.ts:177–180` (`alreadyApplied`);
    - `run-tools.ts`: the imports of `dispatch` and `intake` (:101–103), `refsOf` (:453–), the precondition from `prepare` (:491–527), and the plane's `execute` (:749–).
  - **The test command:**
    - `verify/src/test-command.ts`: `TEST_COMMAND_SPEC` (:88–92), `TestCommandIntent.purpose` (:129–130), `createTestCommand` (:252–), `intentOf` (:277–296) and `attempt` (:298–345);
    - `verify/src/index.ts:78–90` and `verify/api/policy.json`;
    - `composed-run.ts`: the test command's seams (:873–876, :1160–1196), with `propose` (:1166–1182), and `validatorExec` and `validatorGate` (:815–870).
  - **The authorization:**
    - `composed-run.ts`: `minted`, `decided`, `redecided` and the recording `point` (:773–797), `currentFor` (:799), `runExec` (:801–814), and `handOver`'s `runApprovals` call with `point: decisions.point` (:1103–1109);
    - `run-approvals.ts`: `createRevalidator` over `inputs.point` (:257–264);
    - `run-decide.ts`: `RunDecisions` (:43–56);
    - `authority/src/point.ts:507–530`: the guard's `absent`, `forged`, `mismatched` and `reused`.
  - **The admission at the hand-over** (ruling 4, point 2):
    - `effects/src/resume.ts`: the `effects` hook, synchronous (:116–120), `gateOf` (:603–604) and its unawaited call (:632), `gate.recover` with the resumer's guard (:684–693), and `recovery_refused` (:700–705);
    - `effects/src/gate.ts`: `recover`'s guard, after the fence and before the fold (:1628–1645);
    - `kernel/src/kernel.ts`: `declined` (:2931–2934), and the resumer's call, whose catch answers a throw `suspended` `ledger_unavailable` (:2969–2977);
    - `composed-run.ts`: `closingWith` (:500–530), and the fresh start's admission with `closingBefore` (:1540–1570);
    - `run-broker.ts`: `close` (:185–186, :520–524), the `not_admitted` refusals before `admit` (:314–320, :450–455), and `admit` (:331–);
    - `run-leases.ts`: `end` and `close` (:199–214).
  - **The census** (`sdk/test/`): `census.ts:1–10, :133–181` and `census-world.ts`.
  - **The tests this ticket follows** (`sdk/test/`):
    - `composed-resume.test.ts` (168 lines; the stop-and-resume case, :58–116), `composed-resume-approvals.test.ts`, and `composed-skills-direct.test.ts`'s resumed catalogue case (:132–), whose `digest_mismatch` is refused in `finish`, after the hand-over;
    - `composed-lease.test.ts`'s close case (:175–), whose renewal after the close answers null;
    - `lease-support.ts`, with `modelStub`, `stubModelPolicy`, `leaseWorld` and `startLeased` (:48–128);
    - `live-support.ts`, with the profile's custody `kek-file` (:35–43, unchanged at cadf25dc);
    - `live-safety.test.ts`, with its `TESTS` list (:180–205 at cadf25dc) and its readers check (:245–259);
    - `kernel/test/resume-support.ts:187–209` (`checkpointFindings`).
- **`DEFERRALS.md` rows** (each in full, at cadf25dc):
  - **this ticket's:** D-T94f-2, D-T48-3, D-T69-5, D-T63-3, D-T78-4 and D-T94-1;
  - **for its records:** D-T94f-1 (reading (8) and its withdrawal) and D-T61-4;
  - **for the boundary only:**
    - D-T94m-1 (T94n.9's readings);
    - D-T59-5 (its resumed `turn` and `interrupt`, T94n.1a's; its resumed lease, T94n.9's);
    - D-T94m.2-1 and D-T94m.2-2 (T94n.1a's);
    - D-T64a-1;
    - D-T94c-1 and D-T89-5;
    - D-T77a-1;
    - D-T94j-1;
    - D-T94h-1.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, so it takes no pin): the sections for T41, T48, T61, T63, T64, T69, T78 and T94f to T94m.2, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:** T39, T40 and T41 (recovery and the resumer); T48 (ADR-185); T63 (the revalidator); T69 (ADR-239); T78 (ADR-260); T89 (the test command); T94 to T94m.3 (their ADRs).

## In scope — deliverables

1. **The placement re-attach** (D-T94f-2's ground; ADR-311 decision 12; ADR-321 decision 17, "What stays T94n's").
   - **The gap.** `recordedRun` (`run-takeover.ts:36–70`) keeps the `exec` placement's last `sandbox.session.created` (:62–64). That body names no run (`sandbox/src/records.ts:71–78`). `attach` compares the digest of `reference.run ?? null` with the admission's run, and refuses `not_admitted` (`sandbox.ts:603–611`). So a run evicted after its placement cannot re-attach it, and it is placed afresh instead.
   - **The form** (ruling 2, point 4).
     - `recordedRun` returns `SandboxSessionRef`'s five fields, `{backend, provider, run, placement, fence}`. Its `run` is the stream's own run, never a value read from the record.
     - `placementHandle` (`run-parts.ts:103–`) attaches it at the taker's generation, as ADR-307 decision 9 binds.
   - **The fixture backend** (ruling 2, point 4).
     - **Today** its `resume` (`composed-support.ts:292` at cadf25dc) builds a new `createFakeExec`, so a re-attached placement's files reset.
     - **The change:** it keeps the placement's files from `placements` instead (:211, :225–231 at cadf25dc), in `sdk`'s own test support. `placements` lives in one backend object, so both compositions are given the same fixture backend, as a real sandbox outlives the process; `createFakeExec` takes files as UTF-8 text (`testkit/src/fakes.ts:454–455, :486`), so the kept bytes are decoded. No `sandbox` or testkit change.
   - **The cases** (`sdk`, over the composed run on the SQLite store; each resume is by a fresh composition):
     - **The re-attach.** A run evicted after its placement, with a file written there, is resumed. Its `exec` placement is attached at the taker's generation, not placed afresh. The file is still there, and the next command runs. A mutant `recordedRun` that leaves `run` out is refused `not_admitted` at the first command, and fails the case.
     - **The generation.** The resumed run's commands on the re-attached placement carry the taker's generation, never the recorded one. A mutant attaching at the recorded generation fails the case (T94f's mutants list). The `stale_fence` refusal is `sandbox`'s own case (`sandbox/test/macos/generation.test.ts`).

   (REQ-DX-110)
2. **The action table's three executes** (ADR-308 decision 1; D-T94f-2, D-T48-3, D-T69-5; ruling 2, points 1 and 4).
   - **Where recovery calls them.** For each open effect, `effects`' gate builds a retry:
     - its `presented` is `request.actions.propose(subject)`, called synchronously (`effects/src/gate.ts:1286`);
     - it re-decides through the run's revalidator (:1289);
     - from `reattempt` it runs `request.actions.execute(subject, permit, options)` (:1299, through `retry.execute(a.permit)` at :1240);
     - before that, it refuses `digest_mismatch` if the presented `argsDigest` or `args.digest` is not the intent's (:1168–1173).

     Which effects reach it is the table's (`effects/src/recovery.ts:28–70`):
     - a permitted, never-dispatched effect is dispatched;
     - an in-doubt one is re-executed only where its class and plan allow it;
     - an at-most-once one is never re-executed: its recompute or re-execute plan reads as surfaced (`recoveryAction`, `effects/src/recovery.ts:56–68`), and its probe or compensation needs recorded stop evidence first (`needsStop`, :70–72).
   - **An async `recovery`.** `ResumeBinding.recovery` (`composed-run.ts:1497–1502`) is awaited before the resumer. It reads each open effect's committed intent and the content of its arguments first, so `propose` can rebuild each proposing step synchronously from the record alone. `recoveryActions` (`run-takeover.ts:118–137`) becomes the table over them.
   - **`propose`** rebuilds the step by its tool. It uses the intent's stored `args` and `argsDigest`, and builds the requirements with the same builder the first proposal used. A step it cannot rebuild (another tool, or arguments it cannot read) is refused `recovery_unsupported`, naming the tool, as T94f's table refuses every step today. The gate calls `propose` unguarded (`effects/src/gate.ts:1286`), and neither `recover` (:1664) nor the resumer (`effects/src/resume.ts:684`) catches its throw. So the refusal rejects `resumer.resume`, nothing of that effect runs, and the port's catch (deliverable 4) answers `resume_refused` `recovery_unsupported`, with the leases closed, the lease released and the run open. It is not surfaced, as `run-takeover.ts:115`, ADR-307 decision 8 and ADR-308 decision 1 read, and the ADR says so.
   - **`execute`**, by the intent's tool:
     - **`workspace.materialize`** (D-T48-3). It runs `rematerialize(request, deps, permit)` (`sandbox/src/materialize.ts:253–257`) over the hook's own inputs and the re-attached session (deliverable 1).
       - The hook's inputs (`run-parts.ts:213–265`) are the workspace's manifest, root and scope; the gate, context, admission and recorder; and `propose`, `result` and `prior`.
       - It starts again from an empty staging directory, and a partial tree is never served (:10–16).
     - **The built-ins' edit** (D-T69-5; T94f's deliverable 5). It goes through `tools`' public `intake` and `dispatch` (imported at `run-tools.ts:101–103`), over a recovery adapter.
       - The adapter's `BuiltinRun` (`tools/src/coding.ts:89–94`) carries the run's `runExec` (`composed-run.ts:801–814`; a `DispatchPermit` holds no handle, `contracts/src/run/effects.ts:90–102`), the re-decided authorization, and the precondition the first marker recorded (the permit's; `effects/src/gate.ts:1195`).
       - So a file already at its post-image reports `alreadyApplied` (`tools/src/files.ts:177–180`).
     - **The test command.**
       - **Its intent** comes only from `verify`'s new export.
       - **Its one-command attempt** runs through `validatorExec` under the dispatch body `validatorGate` wraps around a fresh attempt (`composed-run.ts:840–871`: `broker.dispatch`, the credentials, the attempt, then `broker.settled`), factored out and shared, never restated. Recovery calls `execute` directly (`effects/src/gate.ts:1299`), never `validatorGate`'s `g.run`, and a `DispatchPermit` carries no authorization (`contracts/src/run/effects.ts:90–102`). So the shared body takes the authorization it stamps: a fresh attempt keeps `minted.get(permit.effect)` (:848), which only a fresh `decide` fills (:782–787), and every re-execution sets `dispatching` from `redecided.get(permit.effect)`, never from `minted`. So the dispatch's `load`, `mint` and `revoke` hold as on a fresh run (ADR-318).
       - **What reaches `execute`.** Its default class is `irreversible` (`test-command.ts:88–92`), so only a permitted, never-dispatched command gets there. One in doubt is surfaced and never run again (REQ-POS-901), unless a configured spec makes it re-executable. **The broker is admitted before that dispatch,** by deliverable 4. Without it, `broker.dispatch` refuses `not_admitted` (`run-broker.ts:314–320, :450–455`), so the re-dispatched command, and any execute that opens a dispatch's credentials (`run-tools.ts:594–611`), would settle `sandbox_refused` and run nothing.
   - **The `verify` export** (ruling 2, point 1; the seam is in deliverable 6).
     - **Its form:** one exported constructor, `testCommandAttempt(config, deps)` or the name the glossary lint accepts. It returns the intent for a purpose, and the one-command attempt.
     - **What moves:** `intentOf` (`test-command.ts:277–296`) and `attempt` (:298–345) move out of `createTestCommand` unchanged, and `createTestCommand` calls the export. Its behaviour does not change, and every landed `verify` case passes unchanged.
     - **What `sdk` builds from it:** `sdk`'s re-execution builds its intent only from the export, with the purpose `validation` (:129–130), and proposes no other requirement. Its proposal is `composed-run.ts:1166–1182`'s mapping, shared and never restated.
     - **Why** (ruling 2, point 1): the requirement is what recovery re-decides on. A copy that drifted would re-decide on a requirement `verify` never proposed. That fails open, and no landed case would see it.
   - **The authorization** (ruling 2, point 4).
     - **The gap.** Recovery's revalidation goes through the run's revalidator. That revalidator is built over `runApprovals`' `point` (`run-approvals.ts:257–264`), which `handOver` passes as `decisions.point` (`composed-run.ts:1109`), not as the recording wrapper (:780–797). So no `sdk` map holds the authorization it mints.
     - **The form:**
       - recovery's re-decisions are recorded by effect ordinal in `redecided` by a recovery-only recorder over the `point` and `approved` that `handOver` passes to `runApprovals` (`composed-run.ts:1109–1110`), which the revalidator answers through (`authority/src/revalidate.ts:175, :214, :274`): while the gate's `recover` runs, each permit's authorization is filed under `redecided`, and otherwise each answers unchanged. The recording wrapper (`composed-run.ts:780–797`) is not it: the revalidator calls its `decide`, which files under `minted` and `decided`, and the kernel's decide path answers from `decided` (:1652);
       - each execute's command or call carries `redecided.get(permit.effect)`.
     - **Without it,** the sandbox core's guard refuses the command `absent` or `forged` (`authority/src/point.ts:507–530`), and no process runs.
   - **The cases** (`sdk`, over the composed run on the SQLite store; each resume is by a fresh composition):
     - **Materialise.** A run is evicted inside its workspace copy, and after the takeover its in-doubt materialisation is re-executed through `rematerialize`. The effect settles `ok` once, its fact is recorded, and the placement's next command sees the tree.
     - **The edit.** A run is killed between the edit's write and its settle. The resume settles it once with `alreadyApplied: true`. A mutant that presents no precondition fails (T94f's deliverable 5).
     - **The test command.** A permitted, never-dispatched command is dispatched after the takeover. Exactly one command runs through the validator's placement, and its dispatch settles.
     - **The requirement** (ruling 2, point 1). The requirement that recovery re-decides on equals two others: the one the export's intent gives, and the one the run's first proposal recorded. A mutant that builds it in `sdk`, with one scope field changed, fails.
     - **The authorization** (ruling 2, point 4; ruling 4, point 2). The re-executed command runs admitted (deliverable 4), and carries the authorization that recovery's revalidation minted for its effect. A mutant that passes the unwrapped `decisions.point`, or the recording wrapper, or drops the authorization, leaves the command refused by the guard with no process, and fails.
   - **In `verify`'s own suite,** red first: one case for the export. Its intent's requirement equals the one in the proposal `createTestCommand` makes. Its attempt runs exactly one command, through the given `exec` and under the given fence.

   (REQ-DX-110)
3. **AC3's placement cases** (D-T94f-2; ADR-308 decision 3; T94f's deliverable 3), less the cut (ruling 2, point 3).
   - **Re-dispatch** (D-T63-3's re-dispatch clause; REQ-RUN-307, REQ-RUN-309).
     - A permitted, never-dispatched effect is re-dispatched through the revalidator under current authority.
     - If its grant was revoked meanwhile, the re-check denies it, and it settles `abandoned` with `recheck_denied` (`effects/src/gate.ts:1488–1519`), with nothing dispatched.
     - A mutant gate with no revalidator fails the case.
   - **The open materialisation** (D-T48-3's resumed-run clause; T94f's deliverable 3, "The workspace").
     - An open materialisation reads `recovery_required` (`sandbox/src/materialize.ts:269–292`) until recovery settles it.
     - Once recovery settles it through deliverable 2's execute, the workspace is served from its fact, and nothing is proposed again under the key.
     - A mutant hook that proposes again under the key fails the case.
   - **The checkpoint case** over the composition (ADR-260 decision 6; REQ-POS-208; D-T78-4).
     - Over a fresh run's records and a resumed run's, with its re-executions, every side-effecting call runs only after its intent, which carries its `effect.class@1` class.
     - Its log is one the test records, each committed intent (a writer wrap) and each executed command or write (the fixture backend's exec) in one order, since `checkpointFindings` reads both (`kernel/test/resume-support.ts:190–193`). The check takes `checkpointFindings`' form (`kernel/test/resume-support.ts:187–209`). It is restated as a check in `sdk`'s test, not imported from `kernel`'s test support.
     - A mutant plane that runs a call before its intent fails the case.
   - **T94f's deliverable 3 mutants list** (`095f_T94f__composed-run-resume-and-takeover.md`, "The mutants"), for its cases that are here or that landed at T94f:
     - producers appended after `KERNEL_PRODUCERS` fail the verdict case;
     - a lease left held fails the `released` case;
     - a gate with no revalidator fails the re-dispatch case;
     - an attach at the recorded generation fails the generation case (deliverable 1);
     - a hand-over that skips the route fails the minted-base case;
     - a port that passes `onRefusal: "close"` fails the changed-definition case.

     Beside them, a `propose` given an intent whose arguments it cannot read is refused `recovery_unsupported`: the resume answers `resume_refused` `recovery_unsupported` (deliverable 4's catch), nothing of the effect runs, the run's lease is released, and the run stays open. The refused hand-over's mutant goes to T94n.1 with its case.
   - **Moved by the cut** (ruling 2, point 3), to T94n.3:
     - the unfenced repeat, denied `revalidation-failed`, `stop_evidence_unrecorded`;
     - the fence record's read-back over the stand-in fence.
   - **Not here** (`plan-r2.md` § 2), to T94n.1:
     - the crash-reconstructed stop;
     - the refused hand-over's recurrence;
     - a resumed `any` run with no probe report.

   (REQ-DX-110)
4. **The run's one admission at the hand-over** (ruling 4, point 2; review 1, finding 2). It follows T94f's reading (ruling 4 for T94f, point 5): the resume repeats the admission steps at the hand-over, and if the refusal recurs, the lease is released and the run stays open, with its takeover recorded.
   - **The gap.** The gate's `recover` runs inside `resumer.resume` (`effects/src/resume.ts:684`). The resumer port admits the broker only in `finish`, after `resumer.resume` returns (`composed-run.ts:1456–1468`). So each execute of deliverable 2 that dispatches would meet `not_admitted` (`run-broker.ts:314–320, :450–455`).
   - **Where.** `broker.admit` and `budget.open` move out of `finish` into the resumer's takeover hook (`composed-run.ts:1426–1447`), after `admission.resumed` passes, over the taken-over writer.
     - **The hook is synchronous** (`effects/src/resume.ts:116–120`), and the resumer calls it unawaited (:603–604, :632). The admission is async. So the hook binds the admission, and the gate it returns runs it inside `recover`. The request's guard is wrapped, so the admission is awaited once the resumer's crash-loop guard passes: after the fence, and before the fold and any action (`effects/src/gate.ts:1628–1645`). A run the guard parks is never admitted. `handOver` builds the gate and dispatches nothing.
     - **A refusal there** throws `RefusedError`, as `admission.resumed`'s does (`composed-run.ts:1443–1445`).
     - **`finish` no longer admits.** The skills rebuild and the MCP list stay in `finish`.
   - **The refused hand-over.** Today a throw from the hand-over rejects `resumer.resume`. The kernel answers it `suspended` `ledger_unavailable`, with the lease kept (`kernel/src/kernel.ts:2969–2977`). Only `finish`'s refusals release the lease and answer typed (`composed-run.ts:1474–1476`).
     - **The port's catch.** So the port's `resume` and `unpark` (:1490–1495) catch a refusal the hand-over throws. They release the lease the hook recorded, after the close below, and answer the refusal typed: `resume_refused`, with its code (`kernel.ts:2931–2934`). The run stays open, with its takeover recorded.
     - **Which refusals.** This is T94f's refused hand-over as its reading states it. It covers the admission's refusal, and also `admission.resumed`'s and `runApprovals`' (:1141–1143), and `propose`'s `recovery_unsupported`, which leaves `recover` uncaught (deliverable 2).
   - **A later refusal.** `resumer.resume` may answer a refusal, or no writer, after the hand-over admitted, or `finish`'s rebuild may refuse. Then `finish` closes what the admission opened, and releases the lease, before it returns.
     - **The close.** It is `broker.leases.end()` (`run-leases.ts:199–204`), the close a fresh run makes ahead of the group that ends its drive (`closingBefore`, `composed-run.ts:1558–1565`; ADR-328 decision 8):
       - the broker's batch is flushed;
       - every renewal answers null, and one in flight is awaited;
       - each lease is closed and settled.

       An `exec` lease is held and reconciled, so what a settled attempt consumed stays consumed (ADR-328 decisions 8 and 9).
     - **The broker's stop** stays `closingWith`'s, at the handle's exit (`composed-run.ts:500–530`; `composed-resume.ts:164`). The exit follows the refusal, before any model call.
       - It stops the child, and with it the credential the admission minted.
       - Each dispatch's credentials are revoked at its own settle (ADR-318).
       - No lease is left for that close (ADR-328 decision 9).
       - **The window** (ruling 5, point 3): from the admission inside `recover` to that resume's exit, the credential is live and no run uses it. `RunBroker.close` stays called once, by `closingWith` (`run-broker.ts:520–524`).
   - **The cases** (`sdk`, over the composed run on the SQLite store; each resume is by a fresh composition):
     - **Admitted.** The re-executed test command (deliverable 2) runs admitted: the restarted broker's admission records precede its dispatch, and exactly one command runs. A mutant that leaves the admission in `finish` settles the command `sandbox_refused` with no process, and fails. The authorization case (deliverable 2) shows both.
     - **Refused after the hand-over.** The case runs over `lease-support.ts`'s world. In the resume, recovery re-dispatches the test command, and one model-placement renewal is granted after the admission, once the test has sent a model request body through the restarted broker: `renew` answers null until the child posts that body's estimate (`run-leases.ts:179–185`; `child/sidecar.mjs:51–66`), and a resume refused in `finish` makes no model call of its own. `composed-lease.test.ts:175–`'s probe gives the renewal's shape. The resume is then refused in `finish`: the skills tree changed since the start, so it is refused `digest_mismatch`, as `composed-skills-direct.test.ts:132–` refuses it. After its exit:
       - no lease of the resume is open, and nothing a settled attempt consumed is released;
       - a renewal answers null, the broker is closed, and no credential it minted is live;
       - the run is open, with its takeover recorded, and the next resume's takeover reads `released`.

       A mutant `finish` that skips the close leaves the lease open, and one that keeps the lease is not `released`. Each fails.
   - **The landed cases.** None changes its assertions.
     - **`composed-skills-direct.test.ts:132–`.** Before, the resume admitted in `finish`, was refused `digest_mismatch`, and released the lease. After, it is admitted in the hand-over, and `finish` closes the leases before the release. Its assertions are unchanged.
     - **`admission.resumed`'s and `runApprovals`' refusals.** Before, they ended `suspended` `ledger_unavailable` with the lease kept. After, they end `resume_refused` with their code, and the lease is released. No landed case reaches them: at cadf25dc, `packages/sdk/test` asserts `resume_refused` only at `composed-resume.test.ts:165` and `composed-skills-direct.test.ts:155`, and `ledger_unavailable` nowhere.

     The worker re-runs T94f's resume cases and the census, each green. The resume cases are `composed-resume.test.ts`, `composed-resume-approvals.test.ts`, `composed-restart.test.ts:44`, `composed-trust.test.ts:124` and `engine-resume.test.ts`, with the resumed cases of `composed-skills-direct`, `composed-instructions`, `composed-mcp`, `composed-context` and `composed-flow`.
   - **The stop** (ruling 4, point 2). If the form needs a change outside `sdk`, or T94f's refused hand-over to behave otherwise than its reading, the worker stops and returns.

   (REQ-DX-110)
5. **Host safety.** No case reaches a provider, the network or the real host:
   - **The no-network guard** (`import "./no-network.js"`) comes first in every new test file.
   - **No provider calls.** Model calls go only to the loopback stub or the scripted exchanges.
   - **Fake credentials only** (`fakeCredential`, T3's convention). Custody is the `kek-file` provider under the test's root (`test/live-support.ts:35–43`), never the OS keychain.
   - **No real home, environment or policy files.** Every root, home, custody root, store and staging directory is under a per-test temporary root, removed after. No test passes Node's own environment object.
   - **The scan's test list.** Each new test file and support module joins T94b's `TESTS` list (`test/live-safety.test.ts:180–205` at cadf25dc), as T94l's, T94m.1's and T94m.3's did. So its check covers them (:245–259): every host port has all seven readers, and no test reaches the real home or environment.
   - **Children.** A child is killed only by the test that started it, by its pid.
   - **No real `sandbox-exec`.** The composed cases run over the fixture backend of T94h's world. The real-backend cases are T94n.3's.
6. **The seam, the census and the stop rule.**
   - **This ticket adds:** deliverables 1 to 4, their tests and one ADR (AC8).
   - **It changes only these, each as its deliverable states:**
     - **`sdk`'s `src/defaults/`:**
       - `run-takeover.ts` (`recordedRun` and the action table);
       - `composed-run.ts` (the `recovery` binding, the test command's shared mapping, the authorization's record, `validatorGate`'s reuse, and the admission in the takeover hook, with the port's catch and `finish`'s close);
       - `run-tools.ts`, only for the recovery adapter over `intake` and `dispatch`;
       - `run-parts.ts`, only to keep the materialise hook's inputs for `rematerialize`;
       - at most one new module for the action table, classed for T94's no-mechanism check;
     - **`sdk`'s tests and test support:** the fixture backend's `resume` in `composed-support.ts`, the new case files, and the scan's `TESTS` list;
     - **in `verify`, nothing else:**
       - `src/test-command.ts` (the export, with `intentOf` and `attempt` moved unchanged);
       - its index export (`src/index.ts:78–90`);
       - its API report;
       - its policy entry (`api/policy.json`), only if the API check asks for one;
       - one case in a new test file (the kit's `test/cases.ts` unchanged);
     - **each package's version,** its API report and each dependent's peer range, only as the gate's verdict moves them.
   - **It changes none of these:**
     - any other export, value or test assertion that ADR-296 to ADR-334 name, beyond deliverables 1 to 4's;
     - any `sdk` export's print, so `sdk`'s API report does not move;
     - any `src` under `contracts`, `effects`, `sandbox`, `tools`, `kernel`, `budget`, `egress`, `authority`, `ledger`, `keystore`, `model`, `model-aisdk`, `tools-mcp`, `context`, `compose`, `deployment`, `strategies`, `instructions`, `documents-yaml` or `testkit`;
     - any of `verify` beyond its seam;
     - the lease paths, which are T94n.9's: `run-leases.ts`, `lease-frames.ts`, `run-broker.ts`'s lease members and `sdk/child/sidecar.mjs`;
     - the resumed turn's paths, which are T94n.1a's: `composed-resume.ts` and `run-model.ts`;
     - the fresh start's admission (`composed-run.ts:1540–1570`);
     - `test/census.ts` and `test/census-world.ts`;
     - T93's or T93a's data, or any plan digest;
     - `sdk`'s dependencies, `package-graph.csv`, or `pnpm-lock.yaml` beyond regenerated peer ranges;
     - `packages/sdk/README.md` (T94o's) and `packages/verify/README.md`.
   - **The census** (T94k.3; ADR-323; ADR-327). Nothing this ticket binds touches a run-bound part that a census run reaches:
     - **What the census drives.** It drives fresh starts only: `startCensusRun` over `startRun` and `buildRun` (`test/census.ts:1–10`). Its registered entries are the parts a fresh start binds (:133–181).
     - **When this ticket's code runs.** Only on a resume. The re-attach, the admission and the executes run in the resumer's takeover and its `recover`, and the close in the port's `finish`. The fresh start's admission is unchanged. Each touches the run's writer, broker and placement only there.

     So no shipped cell gains a component, no `RunEnv` seam is added, no stand-in gains a member, no registered entry is added, and no run gains a cost. `test/census.ts` is re-run once and passes unchanged, and the gate records its time against ADR-327's bounds. T94k.3's caps stop clause binds.
   - **The sidecar** (ADR-328 decisions 1 and 2): no frame, tag or child code.
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - **The re-attach** needs a `sandbox` or testkit change, or a record revision that names the run (`plan.md` § 2's design point). That is the coordinator's to rule, and a breaking `contracts` change is the operator's.
     - **The gate** refuses a rebuilt proposal for a reason the record cannot answer, or `propose` cannot be synchronous without an `effects` change.
     - **`verify`'s export** cannot move `intentOf` and `attempt` unchanged, or the gate sizes `verify` a major (ruling 2, point 1).
     - **The authorization** cannot reach the re-executed command without changing how the revalidator or the approval flows behave (ADR-316, ADR-317).
     - **The admission** cannot be awaited before `recover` acts without a change outside `sdk` (an async `effects` hook among them), or it needs T94f's refused hand-over to behave otherwise than its reading (ruling 4, point 2).
     - **A landed name** that ADR-296 to ADR-334 give is missing, or behaves otherwise than its ADR states.
7. **Records.**
   - **One ADR** (AC8).
   - **The deferral rows** (AC7):
     - **D-T48-3:** flipped DONE under the date rule, or given its met-not-flipped note: recovery's `execute` through `rematerialize`, and the resumed-run clause (served, or recovered, never proposed again under the key).
     - **D-T94f-2:** a dated note naming its items met here. It stays OPEN for T94n.1 (AC5 and AC3's three hand-over cases) and T94n.3 (the stand-in read-back and the unfenced repeat, by ruling 2, point 3), and flips at the later of their closes.
     - **D-T63-3:** a dated note that its re-dispatch case is met. It stays OPEN for:
       - the unfenced repeat (T94n.3);
       - the recovery operations (T94n.2);
       - the compensation routing (REC.2).
     - **D-T69-5:** a dated note that the re-executed edit is met. It stays OPEN for the durable spill handle's refold (T94n.1).
     - **D-T78-4:** a dated note that the checkpoint case and the action table's executes are met. It stays OPEN for the ordinal case and F7 (T94n.2).
     - **D-T94f-1:** a dated note that reading (8)'s interim, the action table's typed refusal, ends here for the three executes. A step `propose` cannot rebuild is still refused `recovery_unsupported`, which the ADR marks. The row stays OPEN for REC.2.
     - **D-T94-1:** a dated note naming this ticket's items and their evidence, with no flip.

     D-T94m-1, D-T59-5 and D-T94m.2-2 take nothing here. The resumed lease's readings join D-T94m-1 at T94n.9 (ruling 3, point 4). The resumed turn's D-T59-5 note, and any D-T94m.2-2 reading, come at T94n.1a (ruling 4, point 3). No row is deleted.
   - **The row it opens:** one kind-D row for REC.2, at the next free id at the close (D-T94n-1 expected). It holds the ADR's readings:
     - the recorded session's `run`, taken from the stream, not the record;
     - `propose`'s rebuild from the record alone, and its `recovery_unsupported`;
     - materialise re-executed from the hook's inputs at the resume, not those of the first attempt;
     - the test command's re-execution held to the `dispatch` row by its default class;
     - the path recovery's authorization takes;
     - the admission's place in the hand-over, awaited at the gate's guard, and the refused hand-over answered at the port;
     - each other point the ADR marks.
   - **No leg row of its own,** and no close. REQ-DX-110's LV-01 leg row is opened by the split's last insert, T94o, which closes the id and D-T94-1.
   - **The move.** The run ledger and the PR body record each moved item with the rulings' paths and SHA256s (§ Load), and name the three cuts.

## Out of scope

- **Everything T94 to T94m.3 hold,** by their ADRs. Among them:
  - the resume, its takeover, hand-over and holder generation (T94f, ADR-307 and ADR-308);
  - the approval flows' resume (T94j, ADR-317);
  - the broker's lease gate on a fresh run (T94m, ADR-328);
  - the turn and the interrupt on a fresh run (T94m.2, ADR-330 and ADR-331);
  - the held store's lane and retention (T94m.3, ADR-334).
- **This insert's three cuts:**
  - the stand-in fence read-back and the unfenced repeat, to T94n.3 (ruling 2, point 3);
  - the lease gate on a resumed run, to T94n.9 (ruling 3, point 1). It goes with T94m.2's host-stop lease and ruling 2's point 2: the pinned lease id, its pin and the fail-closed case. Its interim is ADR-328 decision 9 and ADR-331 decision 13;
  - the resumed turn's push and `interrupt` binding, to T94n.1a (ruling 4, point 3). Its interim is ADR-331 decision 12.
- **The rest of the split** (`plan-r2.md` § 2):
  - **T94n.1:**
    - AC5, and AC3's crash-reconstructed stop, refused hand-over and resumed `any` run;
    - the MCP reconnection and the rebind.
  - **T94n.1a:** the resumed turn's push and binding (ruling 4, point 3), and the `exec` placement's push with D-T94m.2-1 (ruling 1 for T94n.1).
  - **T94n.2:** D-T94j-1, the recovery operations behind `runs/cancel`, and D-T94c-1 with D-T89-5.
  - T94n.3 to T94n.9, and T94o.
- **Earlier parts:**
  - the gate's recovery and the resumer (T39, T40, T41);
  - materialise (T48);
  - the revalidator (T63);
  - the built-ins (T69);
  - the kernel's resume (T78);
  - the test command (T89).
- **The live closures:** REQ-DX-110 on LV-01 (T101, then T121).

## Acceptance criteria

- [ ] AC1 — The re-attach (deliverable 1).
  - A resumed run's `exec` placement is attached to its own recorded session at the taker's generation, and its files and next command hold.
  - The run-less and recorded-generation mutants each fail.
  - No `sandbox` or testkit change.

  *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The executes (deliverable 2).
  - Each of the three executes replaces T94f's refusal for its tool, and a step `propose` cannot rebuild is still refused `recovery_unsupported`, and the resume is answered `resume_refused` with the lease released and nothing of that step run.
  - The materialise, edit and test-command cases pass, and the edit's no-precondition mutant fails.
  - The requirement case and its `sdk`-built mutant hold, and so do the authorization case and its mutant.
  - `verify`'s export case passes, and every landed `verify` case passes unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC3 — AC3's placement cases (deliverable 3).
  - Re-dispatch under a revoked grant settles `abandoned` with `recheck_denied`, with nothing dispatched.
  - An open materialisation reads `recovery_required` until recovery settles it, and is then served, never proposed again.
  - The checkpoint case passes over the composition.
  - Each mutant in deliverable 3's list fails its case.
  - The cut items read "Moved to T94n.3".

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The admission at the hand-over (deliverable 4).
  - A resumed run's broker is admitted, and its account opened, in the hand-over before recovery acts. The re-executed test command runs admitted, and the in-`finish` mutant fails.
  - A resume refused after the hand-over leaves no lease open, nothing a settled attempt consumed released, the broker closed, and no credential it minted live. Its lease is released and the run stays open. Each mutant fails.
  - A refusal the hand-over throws is answered `resume_refused`, with the lease released.
  - T94f's resume cases and the census pass unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — Host safety (deliverable 5).
  - Every root and store is temporary, custody is `kek-file` under it, and every new test file loads the no-network guard and joins the scan's `TESTS` list.
  - No case reaches a provider or real `sandbox-exec`, and no test kills a child it did not start.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The seam and the census (deliverable 6).
  - A `git diff` against T94m.3's close (cadf25dc) shows changes only where deliverable 6 allows them.
  - Each changed `sdk` module is under `src/defaults/` and is classed for T94's no-mechanism check, and plat-410 reads no `sdk` finding.
  - `sdk`'s API report does not move.
  - `test/census.ts` passes unchanged, and the gate records its time against ADR-327's bounds. krn-224 still reads `sdk` passed.
  - There is no change to `sdk/child/sidecar.mjs`, `lease-frames.ts` or `run-leases.ts`.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The records (deliverable 7).
  - D-T48-3 is flipped DONE under the date rule, or carries its met-not-flipped note.
  - D-T94f-2, D-T63-3, D-T69-5, D-T78-4, D-T94f-1 and D-T94-1 take dated notes.
  - One kind-D row is opened for REC.2.
  - The PR and the run ledger record the three cuts with the rulings' paths and SHA256s, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC8 — One ADR (`sdk`, `verify`), numbered the next free number at the tip and re-confirmed at the worker's run (ADR-335, after T94m.3's ADR-334): **the composed resume's re-attach, the admission at the hand-over and the action table's re-executions**. It records:
  - the re-attach's form, with the session's `run` taken from the stream, and the fixture backend's kept files;
  - the async `recovery`, `propose`'s rebuild and its `recovery_unsupported`, answered `resume_refused` at the port and not surfaced as ADR-307 decision 8 and ADR-308 decision 1 read, and each execute's form;
  - `verify`'s export as the coordinator's ruling 2 for T94n (`2026-12-03-T94n-ruling-2.txt`, SHA256 `fa9da71c0c8a91fa114196c0cb46cc4f209d7ba9c4f7463428de3b6b5f130096`), point 1, rules it, with its version and why a restatement in `sdk` would fail open;
  - the path the re-executed command's authorization takes;
  - the admission's place in the hand-over, the refused hand-over answered at the port, and the close a later refusal makes, as the coordinator's ruling 4 for T94n (`2026-12-03-T94n-ruling-4.txt`, SHA256 `94ff22de3db1bdd2a92142e8eb37a0c94647e287bfdb23c157da5108bb2cb136`), point 2, and its ruling 5 (`2026-12-03-T94n-ruling-5.txt`, SHA256 `2428d41e5ce1c1476fe295fc0aa3b4ff6eccc8b14c7b7af5dcd1e2d71ef72427`), points 1 to 3, rule them. It names the landed answer the port's catch replaces (a hand-over throw read `suspended` `ledger_unavailable` with the lease held, and now reads `resume_refused` with the lease released), and states the credential's window: from the admission inside `recover` to that resume's exit, the credential is live and no run uses it;
  - the three cuts, by ruling 2, point 3, by the coordinator's ruling 3 for T94n (`2026-12-03-T94n-ruling-3.txt`, SHA256 `601cc761317fc7ffcbc6424d1bce1ea832243eaf9e8163a1223c4ee11aeb2e17`), point 1, and by ruling 4, point 3, with their interims. ADR-328 decision 9 and ADR-331 decision 13 stand until T94n.9, and ADR-331 decision 12 until T94n.1a;
  - the census reading and the versions.

  It notes that it answers ADR-308's revisit trigger in part (the executes and AC3's placement cases here; the rest at T94n.1 and T94n.3), ADR-321 decision 17's "What stays T94n's", and ADR-311 decision 12. Each point where the spec, R3 or K1 is silent is marked for REC.2. *(agentic · layer: engineered)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 reading no `sdk` finding and krn-224 reading `sdk` passed;
  - `pnpm api` drift and semver:
    - `verify` export-added (0.4.2 from 0.4.1). If the gate sizes a major, the worker stops and returns (ruling 2, point 1);
    - `sdk` as the gate sizes it from 0.14.0 (T94m.3's close), with its API report unchanged;
    - `sdk`'s `^0.4.0` range on `verify` holds;
    - no other package moves;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's running composition (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the resumed placement's re-attach, the action table's three executes over `verify`'s export, and the run's admission at the hand-over, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and the split's last insert, T94o, closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:** the composition uses public exports only, through row 52's edges. `verify` owns the test command's intent and attempt, `sandbox` owns `rematerialize`, `tools` owns `intake` and `dispatch`, and `effects` owns the table and its order (ADR-296 decision 3). `sdk` binds;
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **No re-dispatch under a revoked grant:** deliverable 3's re-dispatch case, and its no-revalidator mutant.
  - **No open materialisation re-executed or served before recovery settles it,** with `recovery_required` read until then: deliverable 3's case, and its re-propose mutant.
  - **No requirement re-decided that `verify` did not propose:** deliverable 2's requirement case, and its `sdk`-built mutant.
  - **No re-executed command without the authorization recovery minted:** deliverable 2's authorization case, and its mutant.
  - **No re-executed effect presented with other arguments than its intent's:** `effects`' `digest_mismatch` (`effects/src/gate.ts:1168–1173`), a landed check. Each of deliverable 2's cases presents the intent's stored arguments.
  - **No step re-executed that `propose` cannot rebuild:** it is refused `recovery_unsupported`, nothing of it runs, and the resume is answered `resume_refused` with the lease released (deliverable 3's assertion).
  - **No re-executed dispatch before the run's one admission:** deliverable 4's admitted case, and its in-`finish` mutant.
  - **No lease or admission left open by a resume refused after the hand-over:** deliverable 4's refused case, and its two mutants.
  - **The resumed turn** (by ruling 4, point 3, this is T94n.1a's). Until then, ADR-331 decision 12 stands: a resumed run's refusals count under no turn, and its events interrupt nothing. Each refusal still refuses its own call.
  - **The lease checks** (by ruling 3, point 1, these are T94n.9's):
    - no resumed child reserving past the fail-closed refusal;
    - no lease left reserved, or released when it should be consumed;
    - the lease-id pin, and the unmatched reservation.

    Until T94n.9, nothing is released or under-charged (ADR-328 decision 9).
  - **The unfenced repeat** (by ruling 2, point 3, this is T94n.3's). Until then, `authority` denies a repeat of a settled `unknown` effect (the gate's `repeatOf`, `effects/src/gate.ts:440–448`) `revalidation-failed`, `stop_evidence_unrecorded` unless a recorded `repeatFence` is presented (`authority/src/decide.ts:353–357`), and the table never re-executes an at-most-once effect (`effects/src/recovery.ts:56–68`). So nothing repeats unfenced, though the composed case is not shown here.
  - **No public input reaches a test seam:** this ticket adds no test-only member or option to any `src` type, and `sdk`'s API report does not move;
- **one ledger identity:** the re-attached session's `run` is the stream's own run, and every re-execution settles on the run's own effect;
- **secrets:** fake credentials only, and no key, secret or credential in a body or a log;
- **live-first acceptance:** no LV-01 cell is claimed from fixtures;
- **reserved strings:** the kinds and refusal codes exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one (AC8). Its consumers are:
  - T94n.1, T94n.2 and T94n.3, whose resumed cases stand on the re-attach and the executes (`plan-r2.md` § 2, "Why this order");
  - T94n.1a, whose resumed turn push needs the broker this ADR admits at the hand-over (ruling 4, point 3);
  - T94n.9, which adds the resumed lease gate beside this ADR's admission;
  - T94o, whose docs page describes it;
  - REC.2, for the readings marked in it.
- **Shared decisions consumed:**
  - SD-001 and SD-004 (T1);
  - SD-146, SD-147 and SD-148 (T2);
  - SD-024, SD-026 and SD-175 (T3);
  - SD-045 (T8);
  - SD-164 (T94, its surface half; T94b, its assembly half);
  - SD-182 (T94a).
- **Kit:** none. `sdk` is a composition, and its census is T94k.3's. `verify`'s kit (`test/cases.ts`, `test/kit.ts`) is unchanged.
- **The requirement index** (form A, as T94a to T94m.3 use it). `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94. This ticket lists the id, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list.
- **The ids this ticket binds but does not stamp:**
  - REQ-POS-901 and REQ-RUN-313 (T39's);
  - REQ-RUN-309 (T40's);
  - REQ-RUN-307 and REQ-RUN-400 (T41's);
  - REQ-POS-208 (T78's).

  Each landed at its own layer, and its legs are its own rows. The PR names each binding.
- **Ruled:**
  - **By worker ruling 3 for T94f:** the re-executions and the moved AC3 and AC5 cases to T94n (ADR-308).
  - **By ruling 5 for T94m:** the resumed lease gate to T94n, moved on to T94n.9 by ruling 3 for T94n.
  - **By ruling 2 for T94m.2:** the `exec` placement's push and D-T94m.2-1 to T94n.1, moved on to T94n.1a by ruling 1 for T94n.1.
  - **By rulings 0 to 2 for the T94n split:** this insert and its scope, at recalibrated prices (`plan-r2.md` § 3).
  - **By ruling 2 for T94n:**
    - point 1: the `verify` export;
    - point 2: the pinned lease id, which goes to T94n.9 with ruling 3;
    - point 3: the cut to T94n.3;
    - point 4: the `sdk`-only forms and the authorization.
  - **By ruling 3 for T94n:**
    - point 1: the resumed lease gate to T94n.9;
    - point 2: the resumed turn stays here, revised by ruling 4;
    - point 3: the checkpoint;
    - point 4: the records.
  - **By ruling 4 for T94n:**
    - point 1: review 1's replacements, and the reading point cadf25dc;
    - point 2: the run's one admission at the hand-over;
    - point 3: the resumed turn to T94n.1a;
    - point 4: the re-price.
  - **By ruling 5 for T94n:** the admission inside `recover` (point 1), the port's broad catch (point 2), the credential's window (point 3) and the size (point 4).
  - **By the drafter START's "The versions":** `sdk` as the gate sizes it from T94m.3's close.
- **Settled from the code** (each at cadf25dc):
  1. **A recorded session names no run,** so `attach` refuses it (`sandbox/src/records.ts:71–78`; `sandbox.ts:603–611`). The re-attach needs `run` from the stream, not a `sandbox` change.
  2. **The gate calls `propose` synchronously** (`effects/src/gate.ts:1286`), so the intent's arguments are read before the resumer, in an async `recovery` (`composed-run.ts:1497–1502`).
  3. **Recovery's re-decision reaches no `sdk` map** (`composed-run.ts:1109`; `run-approvals.ts:257–264`), so a re-executed command would carry no authorization the guard accepts (`authority/src/point.ts:507–530`).
  4. **The test command's default class is `irreversible`** (`test-command.ts:88–92`), so the table re-runs it only from the `dispatch` row (`effects/src/recovery.ts:28–70`).
  5. **An open materialisation refuses `recovery_required`** (`sandbox/src/materialize.ts:269–292`), and `rematerialize` starts from an empty staging directory (:253–257).
  6. **The resumer's takeover hook is synchronous, and the broker is admitted only after `recover`** (`effects/src/resume.ts:116–120, :632, :684`; `composed-run.ts:1456–1468`). So the admission is awaited inside `recover`, at its guard. A refusal thrown there is caught at the port, since the kernel answers a throw `ledger_unavailable` with the lease kept (`kernel/src/kernel.ts:2969–2977`).
  7. **`verify`'s `intentOf` and `attempt` are closures** inside `createTestCommand` (`test-command.ts:277–345`). `sdk`'s proposal records only `{argv}` (`composed-run.ts:1166–1182`).
- **Points left to the worker, each recorded in the ADR:**
  - the export's name, and its return type's;
  - the action table's module and its shape;
  - the recovery-only recorder's form (deliverable 2, "The authorization"), never the recording wrapper;
  - the recovery adapter over `intake` and `dispatch`;
  - where in `recover` the admission is awaited (the wrapped guard, or another `sdk`-only point after the guard and before the fold), and the port's catch;
  - the test files' names.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, read at cadf25dc;
  - every name against its landed ADR (`recordedRun`, `recoveryActions`, `materializeHook`, `validatorGate`, `redecided`, `admission.resumed`, `RunLeases.end`, `closingWith`);
  - spec:4472, :1469, :1591, :1593, :1597, :1620 and :3041.
- **Hints from earlier gates** (not requirements):
  - **Exported names.** A member on an exported interface sizes `signature-changed`, even an optional one (chain notes, T94d). The glossary lint refuses a bare "session", "runtime", "envelope" or "manifest" in an exported name (chain notes, T11 and T31), so the export's name avoids them.
  - **The API policy.** A new async export is declared in the package's API policy (chain notes, T18; T94m's gate run 1). The export's constructor is synchronous, and its attempt is a member.
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp`. Give every validator run `--json` into scratch (chain notes, T69, T89, T94g and T94g.1).
  - **Disk.** A final gate wants at least about 12 GiB free (chain notes, T61).
  - **Variables.** Set a command chain's variables before any step that can fail (chain notes, T94m.1).
  - **Watched from T94m.2's gate:** `sdk`'s resume case ("is rebuilt after the takeover…"), the `ledger` kit under swap pressure (ADR-333), and krn-221 near ADR-267's 600 s trigger (chain notes, T94m.2). This ticket adds resumed cases beside the first, and deliverable 4 re-runs it.
  - **The move.** The move of `intentOf` and `attempt` counts in the diff as added lines (about 68), and the size below counts it.
- **Size** (the coordinator's ruling 2 for T94n, point 3; its ruling 3, points 1 to 3; its ruling 4, points 2 to 4).
  - **The prices.** On the earlier prices (an `sdk` case about 46 lines, a part's case about 40, source about 1.975 times its plan), and at 1.7 times those, the coordinator's rate for new inserts. Re-priced at cadf25dc with ruling 2's points 1 and 4, after the three cuts, and with ruling 4's admission:

  | deliverable | earlier prices | at 1.7 times |
  |---|---|---|
  | 1, the re-attach: `run-takeover.ts` 15; the fixture backend's kept files 8; two `sdk` cases 92 | about 115 | about 196 |
  | 2, the executes. `sdk` source 167: `plan-r2.md`'s 305 less its three cases, less 10 because the intent comes from the export, plus 10 for the authorization's record. `verify` source 98: the constructor's frame, its index line and its policy entry, about 30, plus the moved `intentOf` and `attempt`, about 68. `verify`'s one case 40. Five `sdk` cases 230: materialise; the edit; the test command; the requirement and its mutant; the authorization and its mutant | about 535 | about 910 |
  | 3, AC3's placement cases: re-dispatch 46; the open materialisation 46; the checkpoint case about 60; the mutants list about 83 | about 235 | about 400 |
  | 4, the admission at the hand-over: source 40 (the hook's admission over the wrapped guard, the port's catch, `finish`'s close, and the hand-over's comment); the admitted assertions and mutant on deliverable 2's test-command and authorization cases, 20; the refused-after-the-hand-over case with its two mutants, over the lease world, 60 | about 120 | about 204 |
  | 5 to 7: shared source, support and the scan's `TESTS` entries | about 20 | about 34 |
  | **T94n** | **about 1,025** | **about 1,743** |

  - **By file,** at the earlier prices and at 1.7 times:
    - `sdk`'s `src/defaults/`: 232 and 394;
    - `verify`'s `src/` and its policy: 98 and 167;
    - `verify`'s case: 40 and 68;
    - `sdk`'s cases: 637 and 1,083;
    - `sdk`'s test support: 13 and 22;
    - the scan: 5 and 9.
  - **Against review 1's round.** Review 1's round left T94n at about 1,009 (about 1,715). Ruling 4 moved the resumed turn's push and binding to T94n.1a, about 104 (about 177), and added the admission here, about 120 (about 204). The margin under the read budget is about 7 lines at 1.7 times.
  - **Against `plan-r2.md`'s figure.** `plan-r2.md` priced T94n at about 910 (about 1,547 at 1.7 times). Re-priced whole with ruling 2's points and T94m.2's three items, it came to about 1,299 (about 2,208). Three cuts brought it down, and one item came in:
    - ruling 2's cut, about 105, from `plan-r2.md`'s 910;
    - ruling 3's cut, the resumed lease gate with T94m.2's host-stop lease and the pinned lease id, about 290 (about 493), to T94n.9;
    - ruling 4's cut, the resumed turn, about 104 (about 177), to T94n.1a;
    - ruling 4's admission, about 120 (about 204), added here.

    What `verify`'s export and ruling 2's two `sdk` cases add stays here: about 230.
  - **Without the move.** If the move's lines are not counted as changed, T94n is about 957 (about 1,627).
  - **At the landed ratios.** The last five inserts landed at these ratios to the earlier prices: T94m.3 about 0.92 (`docs/build/runs/T94m.3.md`), T94m.2 about 1.07, T94m.1 about 1.27, T94l.1 about 1.59 and T94m about 1.78. At those, T94n lands near 943 to 1,825. It passes the read budget only above about 1.71 times the earlier prices.
- **The worker's checkpoint** (ruling 3, point 3; ruling 4, point 4).
  - **What comes first.** The worker builds first what the rest rests on, in this order:
    - deliverable 1: the re-attach, the fixture's kept files and their cases;
    - deliverable 4: the admission, which deliverable 2's dispatches need, and its cases;
    - deliverable 2: the executes, `verify`'s export and its case, the authorization, and their five cases.

    That is about 770 at the earlier prices, about 1,309 at 1.7 times. Then it measures.
  - **The rest** is about 255 at the earlier prices: deliverable 3 and the shared lines.
  - **The stop-past figure.** If the count is above about 1,315, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-deliverable breakdown. Here 1,315 is 1,750 × 770 / 1,025.
  - **No conditional cut is left in this ticket.** The coordinator rules any overflow at the checkpoint.
- **The cuts:**
  1. **The stand-in fence read-back and the unfenced repeat** (about 105, about 180 at 1.7 times), to T94n.3 beside D-T61-4's real read-back (ruling 2, point 3). D-T94f-2 and D-T63-3 stay OPEN for them. Until T94n.3, `authority` denies an unfenced repeat `stop_evidence_unrecorded` (`authority/src/decide.ts:353–357`; `effects/src/gate.ts:440–448`), and the table never re-executes an at-most-once effect (`effects/src/recovery.ts:56–68`); the composed cases are not shown.
  2. **The lease gate on a resumed run** (about 290, about 493 at 1.7 times), to T94n.9 (ruling 3, point 1). It takes with it T94m.2's host-stop lease (ADR-331 decision 13) and ruling 2's point 2: the pinned lease-id copy, its pin on the real lease child, and the fail-closed case for an unmatched reservation or lease.
     - **The interim:** until T94n.9, ADR-328 decision 9 and ADR-331 decision 13 stand. A resumed run's broker is lease-gated afresh, and an earlier child's reservation, and a host-stopped run's live lease, stay open and hold capacity only.
     - **Why the interim fails closed:** nothing is released or under-charged.
     - **D-T59-5** stays OPEN for it.
  3. **The resumed turn's push and `interrupt` binding** (about 104, about 177 at 1.7 times), to T94n.1a after review 1 (ruling 4, point 3), beside the `exec` placement's push and D-T94m.2-1. Its push needs the broker admitted, which deliverable 4 gives here, so the dependency points backward.
     - **The interim:** ADR-331 decision 12 stands until T94n.1a. A resumed run's refusals count under no turn, and its events interrupt nothing.
     - **Why it holds:** each refusal still refuses its own call.
     - **D-T59-5** stays OPEN for it.
- **Why this is an insert.**
  - **T94's plan check** sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750). The coordinator accepted the eight-way cut it proposed (T94 ruling 1), and its later rulings cut the run plane into the inserts T94c to T94m.3.
  - **The first T94n draft** overflowed. The T94n split re-planned the rest as eleven units at recalibrated prices (`plan-r2.md`), of which this is the first.
  - **Before review,** the coordinator's rulings 2 and 3 for T94n cut it to about 1,715 at 1.7 times. After review 1, its ruling 4 moved the resumed turn to T94n.1a and the admission here, at about 1,743.
  - **Reviews.** Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-12-04: where this contract's list of the T94n split's other units gives T94n.2 D-T94c-1 with D-T89-5 (:406), read T94n.8, the T94n split's unit for strong verification, planned at chain row 95n of `00_MANIFEST.md`, for D-T94c-1 with D-T89-5's takeover clause. The coordinator's ruling 2 for T94n.2 of 2026-12-03 (`2026-12-03-T94n.2-ruling-2.txt`, a gitignored work file, SHA256 `aac5778ac1a33c11db49e359d6d1924f62b7f7bb862bfb6b29445149ea1d1c5e`), point 2, moved them on from T94n.2 (`095n_T94n.2__resumed-approvals-and-parked-runs.md`) before review. The line's other items stay T94n.2's. Nothing else here changes.

> Amended 2026-12-04: where this contract leaves D-T78-4 open for the ordinal case and F7 (T94n.2) (:373), and gives T94n.2 D-T94j-1 (:406), read T94n.2b, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.2a (`095n_T94n.2b__resumed-approved-calls.md`), for the ordinal case, F7's held approve's dispatch, the answered-before-stop call's dispatch and the flips of D-T78-4 and D-T94j-1, by the coordinator's worker rulings 1 and 2 for T94n.2 of 2026-12-04 (`2026-12-04-T94n.2-worker-ruling-1.txt`, a gitignored work file, SHA256 `1054718cd77f69ed7e38b5947189ff2687be7cd12b00df764ad8d8c9b803d6ef`; `2026-12-04-T94n.2-worker-ruling-2.txt`, SHA256 `e18706d8c2641409a555c36e8e81609db1e951020fb8f4a1dc14be798c9cba63`). Nothing else here changes.

> Amended 2026-12-09: where this contract gives T94n.9 the lease gate on a resumed run, with T94m.2's host-stop lease and ruling 2's point 2 (the pinned lease-id copy, its pin on the real lease child and the fail-closed case for an unmatched reservation or lease) (:40–42, :399, :519–524 and :653–656), read T94n.9a, the run-time insert at chain row 95n of `00_MANIFEST.md` after T94n.9 (`095n_T94n.9a__resumed-lease-gate-and-held-runs.md`; see that manifest's `## Plan extensions` line of 2026-12-09T05:40:25Z), by the coordinator's ruling 1 for T94n.9 (`2026-12-07-T94n.9-ruling-1.txt`, a gitignored work file, SHA256 `adc80109bf8c43bbb5b21dfca7cb3b5b5d4ed3e3fca99e165c8203c87bb83104`), point 1. There an unmatched reservation is consumed whole, and a settlement that cannot complete refuses the resume (ADR-364). Until it lands, ADR-328 decision 9 and ADR-331 decision 13 stand. Nothing else here changes.
