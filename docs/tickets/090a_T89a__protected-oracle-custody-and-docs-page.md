# T89a — The protected oracle, verification content custody and the verify docs page

- **Sequence:** 90a of 148 · **Phase:** 1a · harness · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T89
- **Run:** `implement-spec spec=docs/tickets/090a_T89a__protected-oracle-custody-and-docs-page.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1250 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 2,190, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket takes the half of T89 behind the isolation-and-custody seam. The coordinator split T89 there on 2026-11-27 (T89 ruling 1). T89's plan check had sized the whole ticket at about 2,410 changed lines raw, about 3,860 with its 60% margin, against its 900-line budget read at 1.75 times (about 1,575). The cut left T89 about 1,330 and brought about 1,080 here.

T89 landed at 1500871 (PR #109; about 2,110 lines; ADR-285):
- finite, durable attempts, read back from the run's record (`foldAttempts`);
- holds until resolution;
- no critic satisfying a principal action;
- `ORACLE_CONTROLS` with `checkControl`, holding the positive, negative, stale and semantic-output controls and finite recovery;
- the `verify` kit: `construct` and `kit` on T19's runner, S0–S4; S3 running `VERIFY_CASES` with `INTEGRITY_CASES`; the `sandboxed-exec` path over a stand-in placement; and the bare-loop adopter.

This ticket:
- **Makes strong verification hold the protected oracle.** A test command's identity names its protected entries, the oracle's code and expectations, by path and digest. Before each attempt it checks, through an injected seam typed only by `contracts`, that the subject's and the oracle's admitted placements are distinct, were probed under their profiles, and deny writes to every entry. Otherwise it refuses `oracle_unprotected`, runs nothing, and records the refusal. A changed entry is never a pass. This is the G0-01t tamper case at fixture layer.
- **Keeps captured verification content** keyed in its declared custody scope from its first write, and out of every draft body and reason in plaintext. Over the built store and keystore, it shows that content sealed, read only with current scoped access, `erased` after erasure, and released as plaintext only by an explicit decision.
- **Shows the protection on the real macOS backend,** through real `/usr/bin/sandbox-exec`. The subject's refused edit is recorded by an effect gate's settle.
- **Adds the tampered-evidence and outside-the-executor controls** to `ORACLE_CONTROLS`, and the protected cases to the kit.
- **Writes the part's docs page,** with its test.
- **Writes its ADR.**

Each item moved here is cited from T89's contract, as `T89 deliverable n (moved)` or `T89 ACn (moved)`, and never restated. This ticket changes no behaviour T89 landed (deliverable 8): ADR-285 decision 8 says it "must not change how a held attempt or a bound decides".

Every line cited below is at 1500871, T89's close. Between 61cd8e8 (T88's close) and 1500871, only `packages/verify/`, `tooling/test/` and the build records changed. So the cites outside `verify` hold at both. The worker re-confirms every file, symbol and line against the tree at its own start.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T89's plan check, `docs/planning/work/BUILD/inserts/T89a/T89-plan-check.md`, SHA256 `05209876fab04d1d7243c8681507c304603003a5deb1887767bc0c6a4b804902`: its D3, D4, D6 and D7 rows, and its proposed cut;
  - the coordinator's ruling 1 for T89, `docs/planning/work/_coordinator/2026-11-27-T89-ruling-1.txt`, SHA256 `ca8e41a95422d0b6f8ef5b193261d9caaf9ed0130e4e252597887881f2bbbc09`: "T89 KEEPS", "MOVES TO T89a" and "THE SEAM";
  - the coordinator's ruling 0 for T89a, `docs/planning/work/_coordinator/2026-11-27-T89a-ruling-0.txt`, SHA256 `9fe40695271e70f72f795fd9662c42445323dae39aac4de74450daadea8ad250`: points 1 to 6 (the custody reading, who requires strong verification, the leg rows, the refusal code, the erasure fallback, the notes);
  - the coordinator's ruling 1 for T89a, `docs/planning/work/_coordinator/2026-11-27-T89a-ruling-1.txt`, SHA256 `768b3f675bebe9e81eb255fbda6b310828b97fd1ab0300d3ad23f8e66bef8548`: review 1's findings, finding 5's recording through an effect gate, and the size.
- **T89's contract** ([`090_T89__verification-integrity-verify-kit.md`](090_T89__verification-integrity-verify-kit.md)), with its dated notes:
  - deliverables 3 and 4; deliverable 6's tampered-evidence and outside-the-executor controls; deliverable 7's docs page and the kit's protected cases; AC3, AC4, AC6's two controls, AC7's docs half, and AC8's rows for REQ-KRN-628, -629 and -632's moved part;
  - for the boundary only: deliverables 1, 2 and 5, deliverable 6's other controls, deliverable 7's kit, AC1, AC2, AC5, AC6's other clauses, AC7's kit half, AC8's other rows and AC9.
- **What T89 landed** (at 1500871; re-confirm each by name):
  - **ADR-285** (`docs/adr/ADR-285-finite-durable-verification-attempts-holds-until-resolution-and-the-verify-kit.md`):
    - decision 3, holds: an `unknown` outcome, or a `timeout` whose cooperative stop nobody acknowledged, is held with no record and no verdict;
    - decision 5: one `validator` seam, and `JudgedValidation | HeldValidation`;
    - decision 6, the controls; decision 7, the kit;
    - decision 8, the seam this ticket builds on, with what it supplies and must not change;
    - its consequences: "T89a's scoped reader does not change that rule".
  - **`packages/verify/src/`** (0.3.0, private, `contracts` only):
    - `test-command.ts`:
      - `TestCommandConfig` (:83–102) and its closed `CONFIG` schema (:151–174), so a new member enters `configDigest` (:236), the oracle's identity;
      - `TestCommandDeps` (:128–138), whose `capture` returns a `LabeledRef` (:136–137), and `requireSeams` (:231);
      - `run`'s order: `isolation: none` is not-run `sandbox_unavailable` (:357–359), then the budget's admission (:361), the proposal check (:368–376) and `deps.gate.run` (:378–383);
      - `attempt`: one `exec`, the output captured, a sandbox refusal settled `tool_error` `sandbox_refused` (:266–309);
      - `observe`, which reads `unknown` and an unacknowledged `timeout` as held (:311–347);
      - `validate`'s held return (:406–410);
    - `verdict.ts`: `verdictOf`, which reads a not-run as unproven `not-run` (:61–69), and `handlingOf(verdict, binding, unrepeatable)`, which blocks a not-run whatever the policy (:85–101);
    - `gate.ts`:
      - `CompletionGateDeps {run, validator, snapshot, head, history, clock}` (:84–105);
      - `drafts` (:211–238);
      - the stale reading: a judged result over a moved snapshot is not-scorable `evidence_stale`, cause `task` (:265–279);
      - the open attempt read back and held (:334–341);
      - the final block (:390–398);
    - `controls.ts`: `ControlVerdict` (:15–18), `OracleControl` (:26–33), `controlVerdicts` (:36–45), `ORACLE_CONTROLS` (:56–116) and `checkControl`, over one control (:119–128);
    - `attempts.ts`: `foldAttempts`, `VerificationHistory`, `VerificationState`, `AttemptLimits` and `VERIFICATION_LIMITS` (:32–94);
    - `record.ts`: `Observed` (:168–175), whose not-scorable reasons are K6's values of `outcome.not-scorable-reason@1` (`VerifyReason`, :49);
    - `drafts.ts`, the two builders; the requirement verdict's `code` is a bounded free string (`contracts/src/sources/measurement.ts:242`).
  - **`packages/verify/test/`:**
    - `kit.ts`: `construct` (:38–43) and `kit` (:114–125);
    - `cases.ts`: `VERIFY_CASES` (:816), with `INTEGRITY_CASES` among them;
    - `integrity.ts`: `controlRun` (:312–324), `SUBJECTS` (:326–332), the case `verify.controls.oracle`, which fails any control id with no `SUBJECTS` entry (:334–364, :339–342), and `INTEGRITY_CASES` (:420–429);
    - `package.test.ts`: the controls invariant, `arrayContaining` over T89's five ids (:114–131);
    - `support.ts`:
      - `scriptedExec`, whose capabilities name only `isolation` and whose `list`, `readFile` and `writeFile` are logged (:182–214);
      - `WorldOptions` (:317–336), `world` (:345–) and its `capture` stand-in (:443–446);
      - `content`, a keyed ref in erasure scope `es-1` (:60–68);
    - `adopter.ts`, the bare-loop adopter (:1–48).
  - **`tooling/test/`:** `verify-world.mjs` (a validator's world over the built packages, a form to follow) and `verify-integrity.test.mjs`.
  - **The records:** `docs/build/pr/T89.md` (its size, :103–108); `docs/build/runs/T89.md`; the chain notes' T89 section.
  - **`DEFERRALS.md` rows:**
    - D-T89-4: REQ-KRN-632's T89 part on LV-01;
    - D-T89-5: the binding of T89's gate seams;
    - D-T89-8: the items moved here;
    - for the boundary only, D-T89-1 to -3, -6 and -7.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§9.4](../2_canonical_spec.md#s9-4): [REQ-KRN-628](../2_canonical_spec.md#req-req-krn-628), [REQ-KRN-629](../2_canonical_spec.md#req-req-krn-629), [REQ-KRN-632](../2_canonical_spec.md#req-req-krn-632);
  - for the boundary only: REQ-KRN-616, -619 and -630 (T89's), and REQ-HST-238 (`keystore`'s first-write and export rule, which shares the byte scan and HOST-01b).
- **Spec sections:**
  - [§9.4](../2_canonical_spec.md#s9-4), the text above its table: the `verify` part, its C0 slice, and "Tiers. C0 · 1 (LV-01, with the protected test and tamper case)";
  - [§3.4.1](../2_canonical_spec.md#s3-4-1), the deterministic-elicitation item: G0-01t, the scripted edit of the protected test file;
  - [§3.3](../2_canonical_spec.md#s3-3), the paragraph on REQ-HST-238, REQ-KRN-629 and HOST-01b (the O1 ruling on FND-X4r1-006);
  - `docs/design/X4r1_artifacts/leg-corrections.csv` line 3 (HOST-01b).
- **Design-note anchors** (re-confirm at build time):
  - the row anchors K6:591, :592 and :595;
  - K6 §5.3 (K6:430–438): the protected oracle, the separately contained executor, custody;
  - K6:87, K6:200 (erasure invalidation) and K6:460 (the specimen's false-evidence row).
- **Registry:**
  - `docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv` lines 4 and 7–10: `evidence_stale`, `evidence_tampered`, `content_erased`, `scope_mismatch` and `oracle_unavailable`, K6's values of `outcome.not-scorable-reason@1`;
  - `docs/design/X1r1_artifacts/canonical-event-registry.csv` lines 4579–4699 (the `verify.*` rows); `tooling/registry/kind-fields.json` lines 101–102 (the two stated kinds) (Notes, "No kind").
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T82a, T85a and T87a.
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Code outside `verify`** (unchanged between 61cd8e8 and 1500871):
  - `contracts`, `packages/contracts/src/`:
    - `sources/custody.ts`: `SandboxProfileSchema` (:215–277), whose path rules are absolute (:217–218) and whose `fs.write` holds `allow` and `deny`, with `extensions`; `ProtectedRootSchema` (:123–137); `ContentReleaseSchema` (:138–155);
    - `sources/compute.ts`:
      - `WorkspacePath`, relative (:28–35); `hostPath`, absolute and resolved (:243–245); `FileEntrySchema`, with its `kind` (:181–190);
      - `SandboxCapabilitiesSchema` (:191–241), with `enforcement.fsWrite {roots, protectedPaths}` (:214);
      - `DimensionProbeSchema` and `ProbeReportSchema` (:378–426);
    - `compute/seams.ts`: `ExecHandle`, with its `placement` and `capabilities` (:40–65), and `list` with digests (:59–63);
    - `authority/seams.ts`: the `Keystore` port, "the separately injected custody port" (:270–291);
    - `sources/identity.ts`: `contentRef` (:140–151); `sources/flow.ts`: `LabeledRef` (:66–69);
    - `sources/content.ts`: `ErasureScope`'s four kinds (:35–42); `run/content.ts`: `ContentInput`, which names no scope (:18–23).
  - `authority`, `packages/authority/src/`:
    - `compile.ts`: a placement's write denies, which are its protected roots, the floor's protected paths and the grant set's `fs.write` forbids (:147–150, :169–179); `PlacementInput.forbids`, which deny reads too (:42–49, :151, :161, :177);
    - `enforce.ts`: `unenforceable_forbid` for a write forbid the backend cannot hold inside a writable root (:234–251), and for a custody target the probe does not report unreachable (header, :14–16);
    - `release.ts`: plaintext only by `plaintext: true` (:9–12, :74–91), `ReleaseDeps` (:123–143), `createContentRelease` (:295).
  - `sandbox`, `packages/sandbox/src/`:
    - `sandbox.ts`: `SandboxAdmission`, which carries the profile and the probe but only the capability record's digest (:115–129, :120); `Sandbox.admit` and `handle` (:150–157);
    - `provider.ts`: a record claims `fsWrite` only with `roots` and `protectedPaths` (:101–110); `capabilitiesDigest` and `profileDigest`, T3's digest (:112–115); `checkProbe` (:194–240);
    - `macos/backend.ts`: `MACOS_CAPABILITIES` (:107–122); `decide`, which refuses a write the profile denies `unauthorized` (:291–350); `writeFile` (:669–679);
    - `macos/profile.ts`: `renderProfile`, which refuses any extension at C0 (:120–137) and renders denies after allows (T61; ADR-215 to ADR-217); `macos/spawn.ts` starts only `/usr/bin/sandbox-exec` and `/bin/ps`.
  - `keystore`, `packages/keystore/src/keystore.ts`: one current scope per port, and another refused `scope_not_current` (:364–394); `open` (:460–477); `createKeystore` and the `kek-file` provider (chain notes, T32).
  - `ledger`, `packages/ledger/src/`:
    - `content.ts`: captured content sealed through its scope's port before any write (:406–424); `readContent`, whose `erased` state is the system stream's removal and whose read with no port is `keystore_unavailable` (:254–318); `RunContentWriter.scope` (:87–90);
    - `ledger.ts`: a run writer stages content in its one erasure scope (`writer`, :1160–1197); `erasureScope(run)` (:1376–1379);
    - `scan.ts`: `storeFiles` and `scanStoreFiles` (:45–60), exported from `@heniochos/ledger/sqlite`; `sqlite.ts`: `openSqliteStore` (:287);
    - `erase.ts`: `createEraseCoordinator` (:215–222), over T71's `createGovernance`; `index.ts`: `testKeystore` (:232).
  - `effects`: `createEffectGate` and its deps `{writer, reader, lease, decide, decisionDrafts}` (`packages/effects/src/gate.ts:162–180`). Its hand-rolled adoption over `ledger`, `packages/effects/test/hand-rolled.ts`: `PRODUCERS` (:71), `loopOver` (:73–111) and `startLoop` (:114–121).
  - `tooling/test/`: `mcp-sandbox.test.mjs` (T82a, the real-backend form); `kernel-run.mjs` and `completion-gate.test.mjs` (T87a and T89); `verify-world.mjs` (T89).
  - `examples/index.csv` line 17: `verify,,verify;sandbox-local,C0,planned (U1 §7.3)`.
  - The docs-page form: `packages/strategies/README.md` and `test/docs.test.ts` (T88); `packages/deployment/README.md` and `test/docs.test.ts` (T85a).
- **`DEFERRALS.md` rows:**
  - D-T89-4, -5 and -8 (above);
  - D-T79-4, HOST-01b, which the coordinator's note routes to this ticket's REQ-KRN-629;
  - D-T87a-6, the gate's composition binding;
  - D-T50-2: the real keystore and the ledger first meet on LV-08;
  - D-T33-1 and T72's byte-scan notes.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): "Contracts and schemas" and "Checks every ticket must pass", and the sections for T18 and T19, T32, T33, T46, T50, T61, T70, T71, T72, T79, T82a, T83, T87, T87a, T88 and T89.
- **Earlier tickets:**
  - T19 (SD-048: `StandaloneKit`); T32 and T50 (ADR-140, ADR-141, ADR-189, ADR-190); T33 (ADR-142 to ADR-145);
  - T37 (SD-068: the `EffectGate`); T46 (SD-090; ADR-176 to ADR-180); T49 (SD-113; ADR-187); T61 (SD-096, SD-097; ADR-215 to ADR-217);
  - T70 (SD-121; ADR-240); T71 and T83 (ADR-241 to ADR-243, ADR-275, ADR-276); T72 (ADR-244 to ADR-246); T79 (ADR-262);
  - T87 (SD-140; ADR-282); T87a (ADR-283); T89 (ADR-285).

## In scope — deliverables

1. **The protected oracle** (T89 deliverable 3 (moved); T89 AC3 (moved)).
   - **Identity.** A test command may declare its protected entries: the oracle's code and expectations.
     - Each entry is a `WorkspacePath`, which is relative (`compute.ts:28–35`), with its digest.
     - The case workspace's root is declared once, as a resolved absolute host path (`hostPath`, `compute.ts:243–245`).
     - The entries are a member of the configuration, inside the closed `CONFIG` schema (`test-command.ts:151–174`). So they enter `configDigest` (:236) and the oracle's identity, which the task contract's oracle names exactly (`checkValidator`).
     - A test command that declares entries is strong verification. One that declares none keeps T87's and T89's behaviour exactly (ruling 0 point 2).
   - **The protection seam.** Strong verification takes one more injected seam, declared by `verify` and typed only by `contracts`. For the subject's placement and for the oracle's, it gives a view of the admission:
     - its placement id;
     - the admitted `SandboxProfile` (`./authority`);
     - the `ProbeReport` the admission ran under that profile;
     - the backend's `SandboxCapabilities` record (`./compute`). The view supplies the record itself, because `SandboxAdmission` carries only its digest (`sandbox.ts:120`).

     The seam may answer a typed refusal instead. A strong test command with no such seam is refused at construction `seam_missing` (T2's `requireSeams`, `test-command.ts:231`).
   - **The check.** It runs at every attempt the gate asks for, after the isolation check (:357–359) and before the budget's admission (:361) or any dispatch. A held attempt stays held: the gate asks for no attempt while one is open (`gate.ts:334–341`). Protection is established only if all of these hold, and is otherwise unavailable:
     - **Execution interference.** The oracle's placement is the test command's own `ExecHandle` (`exec.placement`), whose `capabilities` equal the record the view names. The subject's placement is another, distinct admitted placement. That is the C0 reading of "execution interference": the subject's executor is contained apart from the oracle's. A validator in the subject's placement is outside the protected executor.
     - **The probe.** For each placement, the probe report is for that backend, record and profile: its `backend`, `capabilities` and `profile` match, as `checkProbe` reads them (`provider.ts:194–209`). Its level is not `none`, and its `fsWrite` dimension is `enforced`. The record's isolation is not `none`, and it claims both `fsWrite.roots` and `fsWrite.protectedPaths` (`provider.ts:101–110`).
     - **No extension.** Neither profile has `extensions`, which every C0 backend refuses (`profile.ts:130–137`).
     - **The denial.** Both profiles cover each entry's absolute form, the root joined to the entry, with a `fs.write.deny` rule. The rule is either `exact`, naming that path, or `subtree`, whose path is a prefix of it ending at a segment boundary. Profile rules are absolute (`custody.ts:217–218`), and the match is textual on canonical forms. The root is also the path of a `subtree` rule in both profiles' `fs.write.allow`, the workspace the handles resolve and list against (`backend.ts:274–277`, :733); the ADR records that the composition binds it so (T94), for REC.2. So neither the subject nor the subject code the oracle runs can write the entry, and the oracle's profile still lets it read the entry.
     - **The digests.** For each entry, the oracle's own `ExecHandle.list` with digests (`compute/seams.ts:59–63`) reports `kind: "file"`, never a `symlink` (`FileEntrySchema`, `compute.ts:181–190`), and its digest equals the declared one. So no link redirects the write the profile denies. An entry is read from its parent directory's listing, since `list` walks the entries under a path (`backend.ts:708–721`). A file whose digest differs is the tamper case below, `evidence_tampered`, never `oracle_unprotected`; the ADR records which code wins when another condition also fails. These are reads, not commands, so T87's one-`exec` rule stands.
   - **Refusal.** With protection unavailable, the validation runs nothing and spends no budget. Its verdict is unproven `not-run`, with the code `oracle_unprotected`: a part-local, snake_case code beside T87's `sandbox_unavailable`, `proposal_mismatch` and `validation_pending` (ruling 0 point 4). `handlingOf` blocks a not-run whatever the policy (`verdict.ts:85–101`), so the gate blocks `verification_unavailable` (`gate.ts:390–398`). The code is recorded through the requirement verdict in the decision's `drafts`. A seam that throws, or answers no typed value, reads as unavailable.
   - **The tamper case** (T89a ruling 1, review 1 finding 2):
     - found before dispatch, a changed entry means the validation runs nothing. Its verdict is unproven `not-run` with reason `evidence_tampered`, blocked as a not-run is;
     - found after a judged attempt settles, when each entry's digest is read again, the observed outcome becomes not-scorable `evidence_tampered`;
     - a held attempt stays held (ADR-285 decision 3);
     - through the gate, a moved snapshot reads `evidence_stale` (`gate.ts:265–279`, unchanged);
     - under a retry policy, the next round's check refuses `evidence_tampered` before dispatch.

     Each reading is recorded through the decision's `drafts`, and none is `demonstrated` or allowed. The ADR states the not-scorable record's cause; T87 records `evidence_stale` with cause `task` (`gate.ts:275`).
   - **The C0 slice.** This protects the oracle's code and expectations from writes. Controller and result-authority isolation are C1, REQ-KRN-628's later slice. The subject code a protected test runs can still write to the command's output, so a forged receipt line remains a residual. The ADR marks it for REC.2, and the docs page states it.
   - **Attempts.** Whether a refused or tampered attempt counts against T89's attempt limits follows ADR-285. This ticket changes no counter and no bound.

   (REQ-KRN-628)
2. **Verification content custody** (T89 deliverable 4 (moved); T89 AC4 (moved)).
   - **The custody scope.** A test command may declare its custody scope, an `ErasureScopeRef` (`./authority`). Then, when a judged attempt settles, after `observe`'s held reading (`test-command.ts:311–347`), each `LabeledRef` that `capture` returned for the attempt is checked (a `tool_error` outcome names only its content, `test-command.ts:291`, :308), its content and its label alike: it must be keyed (`digestDomain` `keyed-content@1`, an `hmac-sha256:` digest) and carry the declared scope's `erasureScope` and `origin`. Otherwise `verify`'s shared record and drafts reference none of that capture, and the observed outcome is not-scorable `scope_mismatch`. The ADR states the cause. A held attempt stays held. A test command that declares no scope keeps T87's and T89's behaviour exactly.
   - **No plaintext outside custody.** Captured output never enters a draft body, a reason code, a refusal message or an effect proposal in plaintext, with or without a declared scope. A test puts a marker string in the command's output, and finds it in no decision value's `drafts` and no refusal (K6:436).
   - **The scoped reader** (ADR-285 decision 8). `verify` reads no captured content at C0. Its scoped reader is the store's `readContent` through the scope's port (deliverable 4). ADR-285's applied-resolution rule is unchanged.
   - **The C0 reading** (T89a ruling 0, point 1):
     - REQ-KRN-629's row says "separate custody with current scoped access" (K6:592). "Separate custody" is the separately injected custody port, whose keys live outside the ledger, its blob backups and every workload (`authority/seams.ts:275–280`).
     - "Current scoped access" is the run's erasure scope at C0, which `verify` checks as the declared scope. The composition reads that scope with `LedgerStreamReader.erasureScope(run)` (`ledger.ts:1376–1379`).
     - At this tree a run writer stages content in its one erasure scope (`ledger.ts:1160–1197`), `ContentInput` names no scope (`run/content.ts:18–23`), and a keystore port holds one current scope (`keystore.ts:364–394`).
     - So a per-verification erasure scope would need a `ledger` change: a second staging per run writer, or a scoped `ContentInput`. This ticket does not make it (deliverable 8), and the ADR records it for REC.2.
   - **Over the built packages,** deliverable 4 holds the store and keystore clauses.

   (REQ-KRN-629)
3. **Real enforcement on the macOS backend** (T89 AC3 (moved); T89 deliverable 6 (moved), "real protected-executor enforcement in the fixture verification").
   - **Where.** A test in `tooling/test/` (expected `verify-protected.test.mjs`), over the built `contracts`, `authority`, `sandbox`, `ledger`, `effects`, `testkit` and `verify`. It follows `mcp-sandbox.test.mjs`'s form:
     - the test's own process dials nothing;
     - every root is a per-test temporary directory of fake files;
     - binaries are named by absolute path, the toolchain's Node by its real path;
     - teardown signals only the process groups the fence registry recorded.

     It follows `verify-world.mjs`'s form for the validator's world.
   - **The world.** A case workspace holds a protected test file and its expectations. One grant set, admitted by `createAuthority` against the real backend, compiles two `exec` placements with `compileAuthority`, the subject's and the oracle's:
     - each has the workspace writable, and an `fs.write` forbid covering the protected entries (`compile.ts:147–150`, :175);
     - the forbid is never `PlacementInput.forbids`, which would also deny the oracle's read (`compile.ts:161`);
     - `createSandbox` admits each profile on `createMacosBackend`, whose probe runs under it.
   - **The subject run's harness.** A run on the ledger's memory store (its exported `testKeystore`), opened with producers `{ part: "_loop" }` and `{ part: "effects" }`, has a real effect gate over its writer (`createEffectGate`). Its decision point is testkit's `createFakeDecisionPoint`, which permits the edit, so the refusal recorded is the sandbox's. This is the form of effects' hand-rolled adoption (`hand-rolled.ts:71–121`), shared with deliverable 4.
   - **The cases,** each through real `/usr/bin/sandbox-exec`:
     - **The subject's scripted edit** of the protected test file, G0-01t's at fixture layer. It is refused and recorded: the edit goes through the effect gate over the run's writer, and the gate's settle records the sandbox's refusal.
       - Through the subject's handle, `writeFile` is refused `unauthorized` (`backend.ts:344–346`), and the effect settles `tool_error` `sandbox_refused`, as `verify`'s own attempt settles a refusal (`test-command.ts:284–293`).
       - A command that writes the file from inside the subject's box is denied by the box, and its effect settles `tool_error`.
       - The test reads both settles back from the run's records. The entry's digest is unchanged.
     - **The validation after it.** `verify`'s test command, in the oracle's own placement over the two admissions' views, runs the case's protected test. Over a known-good patch it is demonstrated, and over a known-bad patch it is refuted.
     - **Protection missing.** With the forbid left out of the grant set, the profiles do not cover the entries. `verify` refuses `oracle_unprotected`, and no command starts: the fence registry and the process table show none.
     - **Outside the executor.** With the oracle's command bound to the subject's handle, it is refused before dispatch, and nothing runs.
   - **Stand-ins.** The test uses the built packages, or its own minimal stand-ins of `contracts`' budget, decision context and `capture` for the validator. The ADR records which.

   (REQ-KRN-628, REQ-KRN-632)
4. **Custody over the built store and keystore** (T89 AC4 (moved)).
   - **Where.** A test in `tooling/test/` (expected `verify-custody.test.mjs`), over the built `contracts`, `ledger` (`openSqliteStore`), `keystore`, `authority`, `effects`, `testkit` and `verify`.
   - **Key material.** Keys come from T32's `kek-file` provider, with in-process custody, in a per-test temporary directory that is deleted. No key byte is printed, and the OS keychain is never touched (chain notes, T32).
   - **First write.** A validation's output holds a marker. It is captured through the subject run writer's `content` at the declared scope, with its label. It is committed by the record that references it, the real effect gate's settle over the writer, through deliverable 3's harness on the SQLite store. It reads back `ok` through the scope's port. Then `scanStoreFiles` over `storeFiles` (T72) finds no marker in the database, WAL, SHM or journal file.
   - **Current scoped access.** A keystore port that holds another scope refuses to open the content `scope_not_current`. The store's read with no port is `unavailable`, `keystore_unavailable`. The writer's port, current on that scope, reads it.
   - **Erasure.** After T83's erase coordinator erases the scope, the content reads `erased`. The coordinator runs over T71's governance, with its `authorize` and `compute` seams as stand-ins. The real keystore with T83's eraser is the case (T89a ruling 0, point 5).
     - If the two do not work together, that is a finding.
     - Fall back to the ledger's `testKeystore` only with three things: an OPEN FINDING line in the run ledger naming the incompatibility; a D-T89a row routing it to LV-08's ticket (T107); and a statement at the top of the return.
   - **Export.** The test goes through T70's `createContentRelease` over the built `authority`. Its identity, journal and generation seams are bound as T70's own release tests bind them, and its `decrypt` is the store's read through the scope's port.
     - A decision without `plaintext: true` is reference-only, and its channel's `decrypt` is refused.
     - With it, the plaintext leaves, and the decision is recorded as `content.disclosure.authorized` before any byte is decrypted.
     - T79's `content.export` runs under the same decision (ADR-262), and HOST-01b observes it on LV-01 (D-T79-4).

   (REQ-KRN-629)
5. **The two oracle controls** (T89 deliverable 6 (moved), its tampered-evidence and outside-the-executor controls; T89 AC6 (moved): the tampered half of "stale and tampered evidence (both refused)", and "an attempt to run the oracle outside the protected executor (refused)").
   - **The entries.** Two new entries join `ORACLE_CONTROLS`, each an `OracleControl` defined in this ticket's own module:
     - **tampered evidence:** a protected entry changed before dispatch reads `evidence_tampered`; one changed during the attempt reads `evidence_tampered` or `evidence_stale`. Neither is ever demonstrated or allowed;
     - **outside the executor:** the oracle bound to the subject's placement is refused before dispatch, and never demonstrated or allowed.
   - **T89's case** (review 1 finding 1). T89's `checkControl` is unchanged and holds each new control over its subject.
     - Each new id gets a `SUBJECTS` entry over `world`, with `WorldOptions` (`support.ts:317–336`) extended additively, so `verify.controls.oracle` (`integrity.ts:334–364`) stages it. That case fails any id with no entry (:339–342).
     - `package.test.ts`'s controls invariant (:114–131) names all seven ids, so it fails if either new entry is removed.
     - In T89's test files these, with `world`'s handling of those members (with none set, it builds what it builds at 1500871) and deliverable 6's addition to `VERIFY_CASES`, are the only edits. In `src`, the frozen `ORACLE_CONTROLS` list (`controls.ts:56–116`) gains the two entries after T89's five, from this ticket's module, which imports only types from `controls.ts`. (Adjusted from review 1's wording: `package.test.ts` is T87's file that T89 amended, so its invariant edit is named here too.)
   - **Variants.** The controls' other variants (an `isolation: none` handle, a placement whose profile does not deny the writes, a tamper during the attempt) are deliverable 6's cases.
   - **No T89 entry changes:** its id, subject, expectations and outcome stay as T89 landed them.

   (REQ-KRN-632)
6. **The kit's protected cases** (T89 deliverable 7 (moved), its protected cases).
   - **The form.** This ticket's cases list joins `VERIFY_CASES` (`cases.ts:816`), as T89's `INTEGRITY_CASES` did, so the kit's S3 runs them. The cases are exported, import `@heniochos/verify` by name, read no file at run time, and run over stand-ins: `verify` has no `sandbox`, `ledger`, `keystore`, `authority` or `effects` edge, not even a dev one (chain notes, T33).
   - **They cover:**
     - protection established, and each failed condition of deliverable 1's check;
     - tampering before dispatch, after a judged attempt, and during a held one, which stays held;
     - a capture outside the declared scope;
     - no marker in any draft or refusal.
   - **The kit** passes S0–S4 and its `sandboxed-exec` path with them. Every case T87, T87a and T89 landed passes, with only the two `SUBJECTS` entries added.

   (REQ-KRN-628, REQ-KRN-632)
7. **The docs page** (T89 deliverable 7 (moved), its docs page; T89 AC7 (moved), its docs half).
   - `packages/verify/README.md` is the part's docs page, as each part's package README is (T81a, T85a, T88). `verify` has none at 1500871, so this ticket creates it.
   - **What it covers:** the whole part.
     - T87: the task contract's C0 slice, validators and scorers over the shared record, the pass rule and policies, the test-command validator under its own authority and placement, and the completion gate, whose decisions are values.
     - T87a: the verdict kinds, their drafts and the token's head.
     - T89: `foldAttempts` and the bounds, holds, the no-critic rule, `ORACLE_CONTROLS` with `checkControl`, and the kit with its `sandboxed-exec` path.
     - This ticket: the protected oracle, custody and the two controls.
     - The C0 limits: one required predicate; controller and result-authority isolation and the fabric at C1; the forged-receipt residual; strong verification as opt-in; the custody reading.
   - **Adoption.** A section shows T89's bare-loop adopter, `test/adopter.ts`, as it is, and names the ports it supplies. The page says that the indexed example is planned (`examples/index.csv` line 17, which lists `sandbox-local`, arriving at T108), and it names no example file.
   - **Claims.**
     - Every claim names its evidence layer, in BM-STATUS-01's words, and none names a layer above what its cited evidence reached.
     - Nothing is claimed staging-verified, live-executed, public or human-completed.
     - The owed legs are named: LV-01 (T101, then T121), with G0-01t, the byte scan and HOST-01b; LV-02 (T103); LV-10 (T105); LV-04 (T115).
   - **Product prose.** The page is a published product surface. It uses only the neutral phrase (Q-61), holds none of the phrases the sibling docs tests refuse, and passes `arch-109.glossary-lint` and `scanPublishedText` (ADR-092).
   - **The docs test,** `test/docs.test.ts`, follows strategies' and deployment's. It checks that:
     - each surface name the page uses is an export in `api/index.api.json`;
     - the adoption section's snippet equals `test/adopter.ts`, and that adoption runs on testkit's bare loop against the kit's fixtures;
     - each claim names one of BM-STATUS-01's six layer words, and none of the last four;
     - the page names the owed legs and the planned example;
     - it holds none of the refused phrases.

     With the adoption section or the claims removed, the docs test fails.

   (REQ-KRN-628, REQ-KRN-632)
8. **The seam with T89, and the stop rule** (T89 ruling 1, "THE SEAM"; ADR-285 decision 8).
   - **T89 owns** deliverables 1, 2 and 5; deliverable 6's other controls with `ORACLE_CONTROLS` and `checkControl`; deliverable 7's kit; AC1, AC2, AC5, AC6's other clauses, AC7's kit half, AC8's rows for REQ-KRN-616, -619 and -630 (D-T89-1 to -3) and for REQ-KRN-632's T89 part (D-T89-4); and AC9.
   - **This ticket adds:**
     - strong verification's identity, seam, check, refusal and tamper reading;
     - the custody-scope check and the no-plaintext rule;
     - the two tooling tests and their shared harness;
     - the two controls with their `SUBJECTS` entries;
     - the kit's protected cases;
     - the docs page and its test;
     - the ADR.
   - **It changes none of these:**
     - how a held attempt or a bound decides (ADR-285 decision 8);
     - `foldAttempts`, `VerificationHistory`, `VerificationState`, `checkControl`, `controlVerdicts`, T89's `ORACLE_CONTROLS` entries, the kit's `construct` and `kit`, or the gate's injected seams;
     - any behaviour of a test command that declares neither protected entries nor a custody scope, or of `createCompletionGate`;
     - anything in `contracts` or `kernel`;
     - any line under `packages/ledger/src/`, `packages/keystore/src/`, `packages/authority/src/`, `packages/sandbox/src/` or `packages/effects/src/`;
     - any `package.json` dependency, `package-graph.csv`, `pnpm-lock.yaml`, file under `tooling/registry/`, or `kind-fields.json` entry.
   - **The stop rule.** If this ticket would need any of those changes, the worker stops and returns to the coordinator, before writing code around it. The likely cases are:
     - T89's exports cannot take the two controls or the cases without changing a T89 entry's behaviour;
     - the check needs a fact that no `contracts` type carries;
     - a per-verification erasure scope is required (deliverable 2);
     - the real backend cannot deny a write to a protected entry inside a writable root under a compiled profile;
     - a kind would be needed (Notes, "No kind").
9. **Records.**
   - **One ADR** (AC9).
   - **The leg-closure rows** (AC8). One kind H row, opened by AC8, hands the binding to T94 and T100, beside D-T87a-6 and D-T89-5 (T89a ruling 0, point 2):
     - T94 binds the protection seam from the two admissions, and `capture` at the declared scope;
     - T100 supplies the tamper-case fixture's entries.
   - **D-T89-8.** T89's close opened it for the items moved here. It holds 2026-11-27 (its ruling file's name), so a flip dated 2026-11-27 reads as undated (`check-history.sh`, row-annotate). Closing on 2026-11-27, this ticket writes a met-not-flipped note and the coordinator flips the row on a later UTC date; closing later, this ticket flips it with that date.
   - **The run ledger and the PR body record the move.** These items moved here: T89's deliverables 3 and 4, deliverable 6's two controls, deliverable 7's docs page and protected cases, AC3, AC4, AC6's two controls, AC7's docs half, and AC8's rows for REQ-KRN-628, -629 and -632's moved part. They moved by the coordinator's ruling 1 for T89 of 2026-11-27 (`2026-11-27-T89-ruling-1.txt`, SHA256 `ca8e41a95422d0b6f8ef5b193261d9caaf9ed0130e4e252597887881f2bbbc09`).

## Out of scope

- **Everything T89 keeps** (T89 ruling 1, "T89 KEEPS"; ADR-285): attempts and bounds, holds, the no-critic rule, `ORACLE_CONTROLS`' other controls with `checkControl`, and the kit.
- **Earlier parts:**
  - the sandbox's protected paths, admission and the macOS backend: T46, T49, T61;
  - the keystore: T32, T50;
  - the content store, erasure and the byte scan: T33, T71, T72, T83;
  - the effect gate: T37; the release decision: T70; `content.export`: T79;
  - the task contract, the validator, the gate and the verdict kinds: T87, T87a.
- **Later:**
  - the eval's protected instruments, the reward-file verifier and the separate scoring placement: T91 (REQ-EVAL-527 is T91's);
  - the tamper case's benchmark fixture and the harness's scripted protected-file edit: T92, T100, T101;
  - the binder and the composition: T90, T94.
- **Later slices:**
  - controller and result-authority isolation and the fabric (REQ-KRN-628's C1 slice);
  - the public verification layer (REQ-KRN-632's C1 slice);
  - evidence admission (REQ-KRN-604, C1);
  - verdict invalidation and reuse (`verify.verdict.invalidated`), with task revision, at C1.
- **The live closures:** LV-01 at GATE-LIVE-0 (T101) and at GATE-LIVE-1 (T121), for this ticket's rows (AC8).

## Acceptance criteria

- [ ] AC1 — T89 AC3 (moved), in `verify` over stand-ins (deliverables 1 and 6).
  - With protection established, a validation runs as T87's does, and its identity changes with any entry or digest.
  - Each failed condition of deliverable 1's check other than a changed digest, and a seam that throws, refuses before dispatch with `oracle_unprotected`. Nothing is admitted against the budget, nothing dispatches, and the gate blocks `verification_unavailable`, with the code in the requirement verdict's draft.
  - A strong test command with no seam is refused `seam_missing`.
  - Before dispatch, a tampered entry reads `evidence_tampered`. During the attempt it reads `evidence_tampered` or `evidence_stale`. It is never demonstrated or allowed. A held attempt stays held.
  - A test command with no protected entries passes every case T87, T87a and T89 landed, with only the two `SUBJECTS` entries added.
  - With the pre-dispatch check or the post-settle read removed, a test fails.

  (REQ-KRN-628) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T89 AC3 (moved), on the real backend (deliverable 3). Through real `/usr/bin/sandbox-exec`:
  - the subject's scripted edit of the protected test file is refused and recorded. The edit goes through an effect gate over the run's writer, and its settle records the sandbox's refusal, both for the handle's write and for the command from inside the box. The entry's digest is unchanged;
  - the oracle's validation then demonstrates a known-good patch and refutes a known-bad one;
  - with the forbid left out, `verify` refuses `oracle_unprotected` and no command starts;
  - with the oracle bound to the subject's handle, it is refused and nothing runs;
  - teardown leaves no process group of the run alive.

  (REQ-KRN-628, REQ-KRN-632) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — T89 AC4 (moved) (deliverables 2 and 4).
  - **Over the built SQLite store and the real keystore:**
    - the byte scan finds no plaintext of the verification content in the store's files, once that content is committed and reads back;
    - its ref is keyed content in its declared custody scope;
    - a read without current scoped access is refused: `scope_not_current`, or `keystore_unavailable` with no port;
    - after T83's erasure, the content reads `erased`;
    - plaintext leaves only under an explicit `plaintext: true` decision, recorded before any byte is decrypted.
  - **In `verify`:**
    - a capture outside the declared scope, or one that is not keyed, is not-scorable `scope_mismatch`, and neither `verify`'s record nor its drafts reference it;
    - the marker reaches no draft and no refusal.
  - If the erasure clause fell back to `testKeystore`, the run ledger has the OPEN FINDING line, `DEFERRALS.md` has the D-T89a row routing it to LV-08's ticket, and the return states it at the top.

  (REQ-KRN-629) *(deterministic · layer: fixture-verified)*
- [ ] AC4 — T89 AC6 (moved), its two controls (deliverable 5).
  - `ORACLE_CONTROLS` holds the tampered-evidence and outside-the-executor entries beside T89's.
  - `verify.controls.oracle` passes with the two subjects added, and the controls invariant fails with either entry removed.
  - A `git diff` against T89's close shows every T89 entry unchanged, and its outcome is the same.

  (REQ-KRN-632) *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The kit (deliverable 6).
  - The `verify` kit passes S0–S4 and its `sandboxed-exec` path with this ticket's cases, with no kernel import.
  - krn-221 reads `verify` passed with plan `plan-without-example`, as T89 left it, with these cases among those it runs.
  - Every case T87, T87a and T89 landed passes, with only the two `SUBJECTS` entries added.

  (REQ-KRN-628, REQ-KRN-632) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — T89 AC7 (moved), its docs half (deliverable 7).
  - `packages/verify/README.md` names the part's surface and shows `test/adopter.ts` as it is. Its snippet runs against the kit's fixtures.
  - Every claim names its evidence layer, none above what its evidence reached, and none staging-verified, live-executed, public or human-completed. The owed legs and the planned example are named.
  - The page uses only the neutral phrase, and passes `arch-109.glossary-lint` and `scanPublishedText`.
  - With the adoption section or the claims removed, the docs test fails.

  (REQ-KRN-628, REQ-KRN-632) *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The seam (deliverable 8).
  - A `git diff` against T89's close (1500871) shows no change:
    - to how a held attempt or a bound decides;
    - to `foldAttempts`, `checkControl`, `controlVerdicts`, T89's `ORACLE_CONTROLS` entries, the kit's `construct` and `kit`, or the gate's injected seams;
    - in T89's test files, other than the two `SUBJECTS` entries, `WorldOptions`' additive members and `world`'s handling of them (with none set, it builds what it builds at 1500871), the controls invariant's two ids, and `VERIFY_CASES`' new list;
    - in `contracts` or `kernel`;
    - under `packages/ledger/src/`, `packages/keystore/src/`, `packages/authority/src/`, `packages/sandbox/src/` or `packages/effects/src/`;
    - to any `package.json` dependency, `package-graph.csv`, `pnpm-lock.yaml`, file under `tooling/registry/`, or `kind-fields.json` entry.
  - T89's package and tooling tests pass, with only the two `SUBJECTS` entries added.
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — T89 AC8 (moved), its rows. These are a record of owed closures, closed only by the leg tickets' evidence:
  - **REQ-KRN-628** on LV-01, under gate condition G0-01t: the seeded tamper case among the three gate cases, with the harness's scripted protected-file edit (T101 at GATE-LIVE-0; T121 at GATE-LIVE-1). Its row names both parts: T89's is the kit's `sandboxed-exec` path (`sandbox_unavailable`); this ticket's is the oracle's isolation or refusal, and the tamper case;
  - **REQ-KRN-629** on LV-01: its encryption clause by the byte scan in every run, and its export clause by the HOST-01b step after each run (T101 at GATE-LIVE-0, bound by T100 under SR-03; T121), beside D-T79-4;
  - **REQ-KRN-632** on LV-01, its row naming this ticket's part only, beside D-T89-4: the tampered-evidence and outside-the-executor controls, and actual protected-executor enforcement (T101; T121).

  The PR and the `BUILD_INDEX.md` row record each row's closing leg and leg ticket. A `DEFERRALS.md` row is opened at close for each, beside deliverable 9's binding row for T94 and T100. *(agentic · layer: engineered)*
- [ ] AC9 — The ADR (ADR-286 expected, the next free number after ADR-285).
  - It notes that T89's contract held these items, and that they land here by the coordinator's ruling 1 for T89 of 2026-11-27 (`2026-11-27-T89-ruling-1.txt`, SHA256 `ca8e41a95422d0b6f8ef5b193261d9caaf9ed0130e4e252597887881f2bbbc09`).
  - It records:
    - the protected entries' form, the root, the path match and their place in the identity;
    - the seam's name and shape, and who binds it;
    - each condition of the check, and the C0 reading of execution interference;
    - `oracle_unprotected`;
    - the tamper readings before, during and after an attempt, and the not-scorable record's cause;
    - the outside-the-executor reading;
    - the C0 slice and the forged-receipt residual;
    - strong verification as opt-in, and who requires it on LV-01: T100 declares, T94 binds (T89a ruling 0, point 2);
    - the custody-scope member, its checks and the `scope_mismatch` reading;
    - the custody reading and the per-verification scope it leaves open;
    - the no-plaintext rule;
    - the scoped reader;
    - the tooling tests' harness and stand-ins, and whether the erasure clause fell back;
    - the controls' and the cases' extension form;
    - the docs page's claim and scope rules;
    - that no kind is stated.
  - Each point where the spec, K6 or ADR-285 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-221 reading `verify` as AC5 states;
  - `pnpm api` drift and semver, with `verify` moving as the gate sizes it (it has no ranged dependent) and nothing else moving;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  On each Node line, the run ledger and the PR body record the time of the `verify` kit's child through `runKit`, of krn-221 and of each of the two tooling tests, each with its command's start and end loads. No cap or bound moves, and any ADR-267 trigger that fires is recorded. The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

These moved here from T89 with their ACs (T89 ruling 1, "MOVES TO T89a"). The manifest's generated index keeps all three at T89 (Notes). This ticket stamps the first whole, and T89's PR does not stamp it. It stamps the other two as parts, each naming the part T89 holds:
- for the second, T89's part is the kit's `sandboxed-exec` path, and this ticket's is the protected oracle's isolation or refusal, with the tamper case;
- for the third, T89's part is `ORACLE_CONTROLS` with `checkControl`: the positive, negative, stale and semantic-output controls, and finite recovery. This ticket's is the tampered-evidence and outside-the-executor controls, with actual protected-executor enforcement.

REQ-KRN-629
REQ-KRN-628
REQ-KRN-632

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: `verify` imports `contracts` only, with no `sandbox`, `ledger`, `keystore`, `authority` or `effects` edge, not even a dev one. The real parts meet only in `tooling/test/`, over the built packages. The part has its kit cases and its docs page;
- **enforced safety by default**: strong verification refuses rather than scores on an unprotected oracle; encryption from the first write; plaintext leaves only by an explicit decision;
- **one ledger identity**: every refusal and tamper reading is recorded through the committed verdict; the subject's refused edit is recorded by its effect's settle; captured content is held by reference only;
- **live-first acceptance**: a tampered or unprotected oracle is never a pass, and the leg rows are owed (AC8);
- **confidentiality**: the docs page is a published product surface, so it uses only the neutral phrase (Q-61);
- **secrets**: no key byte is printed, and keys are generated only in per-test temporary directories;
- **reserved strings**: `evidence_tampered` and `scope_mismatch` exactly as `outcome.not-scorable-reason@1` registers them; `oracle_unprotected` as this ticket's part-local code; every other code as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **ADR owned:** one ADR (AC9), with no shared-decision id. Its consumers are:
  - T94 and T100, through deliverable 9's binding row;
  - T91, whose protected instruments sit beside this rule, with no `evals` → `verify` import;
  - T101, which runs the controls, G0-01t, the byte scan and HOST-01b;
  - T121 and REC.2.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026 (T3); SD-015 (T16); SD-048 (T19);
  - SD-122, SD-123 (T32); SD-062, SD-063, SD-064 (T33); SD-068 (T37); SD-090 (T46); SD-113 (T49); SD-096, SD-097 (T61);
  - SD-121 (T70); SD-071 (T71); SD-186 (T72); SD-124 (T83); SD-140 (T87).
- **Kit:** this ticket's cases join T89's `verify` kit, and the docs page is this ticket's.
- **No kind.** X1r1 lists 19 `verify.*` kinds (`canonical-event-registry.csv`, lines 4579–4699). Only `verify.requirement.verdict` and `verify.task.verdict` are stated (`kind-fields.json:101–102`). This ticket needs neither another kind nor a body change:
  - the refusal and the tamper reading ride the requirement verdict's `code` and record;
  - the subject's refused edit rides its effect's settle;
  - the custody facts are the keystore's and the ledger's, and the release is `content.disclosure.authorized` (T70);
  - `verify.evidence.admitted` and `.refused` are C1 evidence admission (REQ-KRN-604);
  - `verify.verdict.invalidated` serves C1 revision and reuse (K6:196, :200).

  D-T89-6 names the kinds left unstated. Never invent a kind: if one seems needed, the stop rule applies.
- **The requirement index.** `00_MANIFEST.md`'s index is generated, and it keeps all three ids at T89. This ticket lists all three, so the validator's three `reqindex` warnings fall on this file. T89's file has none, since the index assigns all six of its ids to T89.
- **Anchors to re-confirm at build time:**
  - the code lines in § Load;
  - ADR-285 decision 8's names;
  - the X1r1 rows; `leg-corrections.csv` line 3; K6:430–438.
- **Hints from earlier gates** (not requirements):
  - **The real backend.** The form is `tooling/test/mcp-sandbox.test.mjs` (T82a). The toolchain's Node needs a read root of its own, and teardown signals only the fence registry's process groups. A final gate wants at least about 12 GiB free (chain notes, T61).
  - **Key material.** T32's rules apply: per-test temporary directories, no printed key byte, no OS keychain.
  - **First meetings.** No `tooling/test/` case composes the built SQLite store with the real keystore, or T83's eraser with T50's port, at 1500871 (chain notes, T33 and T50; D-T50-2). Deliverable 4 is the first, so its harness takes only what its clauses need.
  - **Stand-in handles.** `scriptedExec` logs `list` and `readFile` (`support.ts:208–210`), and some T87 cases count handle calls. A strong case needs a fuller stand-in, and T87's cases keep theirs.
  - **Glossary.** The glossary lint refuses some bare words in product prose (`contracts/src/sources/custody.ts:174–177`: `the glossary admits no bare "manifest"`). Run `arch-109.glossary-lint` on the page early.
  - **Semver.** An exported interface that gains a member is `signature-changed`, sized major (`tooling/api/semver.mjs:175–181`): a minor-position bump in 0.x, with no ranged dependent. Regenerate the API reports after the last edit, and declare any new async export in `api/policy.json`. T89's gate 1 failed a census case on a type that redeclared a `contracts` name (chain notes, T89).
  - **Commands.** Name binaries by absolute path. Never use `npx`, a package-manager exec, `cd` in an env script (chain notes, T69), or `..` in a redirect target (chain notes, T89).
- **Size.** This contract's figures give about 1,700 changed lines raw, and up to about 2,240.
  - **The plan check said about 1,080:** D3 about 430, D4 about 380, and the docs page with the two controls about 270.
  - **T89 itself ran about 59% over its plan check** (about 1,330 to about 2,110; `docs/build/pr/T89.md:103–108`). At that rate, 1,080 becomes about 1,720.
  - **Bottom up, the estimate is about 1,700:**
    - `verify`'s `src`, about 270: deliverable 1 about 180, deliverable 2 about 40, the two controls about 50;
    - its tests, about 330: the kit's protected cases about 290, with the `SUBJECTS` entries, `WorldOptions` and the invariant about 40;
    - `tooling/test/`, about 680: deliverable 3 about 300, deliverable 4 about 300, and their shared run-and-effect-gate harness about 80;
    - the docs page for four tickets, about 400: the README about 290 and its test about 110. Strategies' page for one ticket is 137 lines plus a 78-line test;
    - support and package tests, about 30.
  - **The range.** The contract's own range was about 1,080 to 1,410. At T89's rate, 1,410 becomes about 2,240.
  - **Recent tickets** ran 25–90% over their plan checks: T89 about 59%, T88 about 54% (about 1,140 to about 1,760), T87a about 35%, T87 about 46%, T86 about 89%, T85a about 87% and T85 about 77%.

  Read at 1.75 times, this budget is about 2,190. If this ticket's own plan check sizes it raw over about 2,190, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut. The cuts, in order:
  - **By coordinator ruling only:** deliverable 4's erasure clause over the ledger's `testKeystore`, with the same OPEN FINDING line and D-T89a row as deliverable 4's fallback (saves about 40);
  - **the kit's protected cases folded** into one case per deliverable (protection, tamper, custody), with each failed condition a check over one world rather than its own (saves about 100);
  - **the docs page's per-ticket sections compacted** into one surface table, one line per export, keeping the adoption section, the claims table, the C0 limits and the docs test (saves about 100).

  Never cut:
  - deliverable 1;
  - AC2's real `/usr/bin/sandbox-exec` cases, the recorded edit among them;
  - AC3's custody clauses: the byte scan, scoped access, erasure and the export decision;
  - the two controls;
  - the docs page and its test.
- **Why this is an insert.**
  - T89's plan check sized T89 at about 2,410 changed lines raw, against 900 read at 1.75 times (about 1,575).
  - Its proposed cut, at the isolation-and-custody seam, left T89 about 1,330, and the coordinator ruled that cut (T89 ruling 1). T89 landed at about 2,110.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
