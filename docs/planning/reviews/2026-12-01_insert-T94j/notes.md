# T94j — drafter's notes

The T94j insert drafter (Claude Code, claude-opus-5-5, xhigh) drafted from 2026-11-30T10:07:13Z to 2026-11-30T10:40Z. It read the repository at 99fd78f with `git show`, `ls-tree` and `grep`, and T94c's landed records (ADR-300, ADR-301, `docs/build/runs/T94c.md`, DEFERRALS) at 1eb1297. Every input START names was re-hashed before it was read, and all 21 matched. T94d's and T94i's drafts were not read, as START says.

## 1. The choices

1. **The slug** is `broker-gates-and-approval-flows`. It fits whether or not point 1 is taken, since the decider, `mint` and `revoke` are broker gates too.
2. **The cut (point 1).** The routed firm scope sizes at about 2,050 raw (about 1,895 to 2,205), against about 1,750. The lease gate alone grew from T94e's 235 to about 410 to 720 (§ 4). So the contract proposes deliverable 12, the lease gate, as a cut taken at the insert, to T94m. That leaves T94j at about 1,485, under the read budget, with room for one of the three conditional items.
   - **The seam:** the budget plane against the decision plane. The lease gate's seams are the child's `leases` and `estimate` and the client's `renew` and `interrupt`. Everything else here is run-time authority over the decision point: the decider commits through it, the approval flows answer its asks, and `mint` rides its permits. They share only the connection's deps object at T94e's connection site.
   - **The order:**
     - T94k takes `mint`, and T94l the decider path. T94l's disclosure gate is budget's `createDisclosureGate` over T94e's meter (T94h's ledger lines § 8), not the lease.
     - T94i's census budget call is T94e's meter (T94e's ledger lines § 8).
     - No LV leg comes before T95 (T94e's review 1, as ruling 1 for T94e reports).
     - T94j's own tests reach the model through `replayExchanges`, as T94c's do, so none crosses the broker's model route.
   - **What it keeps together:** the coordinator's cohesion argument for the approval flows here (ruling 0 for T94f, point 2) holds unchanged.
   - **What it costs:** T94m is created now, so the closes move from T94l to T94m (START; ruling 0 for T94h, point 3). That means one more note (5.6 or 5.7) per earlier insert's contract that names the closing insert.
   - The contract keeps deliverable 12 in full, so a declined cut needs no redraft. AC9 then reads "Moved to T94m".
3. **The two plan-check cuts** are named in order: strong verification (about 310), then policy authoring (about 65). Strong verification's seam is the run's admission and the validator, which nothing else here touches, and its dependencies all point backward (T94c's admission, T94d's harness). START gives it here "firmly", so it is a plan-check cut, not an insert-time one.
4. **Three ADRs**, not two. Strong verification has nothing to do with the broker or the approval stages, and it amends ADR-301 decision 5's one-placement admission. ADRs are not counted in the size.
5. **The conditional items** carry a `<taken>` placeholder in deliverable 13, filled at the insert commit, as ruling 0 for T94d, point 6, did for T94d.
6. **The records.**
   - Six rows flip, each under the date rule: D-T55-6, D-T57-5, D-T58-5, D-T62-4, D-T63-3 and D-T65-5. D-T61-4 and D-T78-4 also flip, if their conditional items came here.
   - Six rows take notes and stay OPEN: D-T59-5 (T97's `BROKER_CASES`, and T94m), D-T78-4 (if the refold is not here), D-T79-8 and D-T79-6 (T94l's release clauses), D-T89a-4 (T100) and D-T94-1.
   - D-T63-3 flips with its compensation routing held by T94f's REC.2 row, as T94f's dated note on it records.

## 2. The questions START asks, answered

1. **The lease log's two processes.** Settled from the code: the log lives in the child (deliverable 12).
   - `BrokerLeases` is called synchronously in the broker (`broker.ts:138–146, :413–455, :585–649`). `LeaseBroker.grant` reserves through the meter (`lease.ts:111–131, :268–313`), which lives in the orchestrator (ADR-297 decision 10: the budget guard's process).
   - So one `createLeaseBroker` over a memory log runs per broker module in the child, with `grant`'s `meter.reserve` sent over the entry's own frames (ADR-297 decision 2).
   - `budget`'s one peer is `contracts` (`budget/package.json`), so adding it to the entry keeps the child's runtime what ADR-297 decision 1 states. The ADR amends decision 1's import list.
   - Rejected: a second log in the orchestrator with copied entries, and a structural `BrokerLeases` in `sdk`.
   - This is moot for T94j if point 1 is taken. It is recorded for T94m.
2. **`renew`, `interrupt` and the reflection's cause.** None settles from the code alone. Each is a point for the coordinator (points 3, 4 and 5; § 4).
3. **The decider.**
   - `context`: T94f's provider, in the form T94f's ADR states for a call with no effect (`client.ts:81`; T94f deliverable 9).
   - `record`: T94d's point's `drafts`, committed through the run's writer before the verdict.
   - `ask`: refused 403 at once, and answered by deliverables 5 to 7. The approved grant reaches the broker as a recorded version (REQ-SEC-420).
   - `binding`: T60's dep, which D-T59-5's T60 note names. Its lookup is a point left to the worker.
4. **`mint` and `revoke`.** They go through T94d's adapter and T94c's validator seams. `revoke` forgets the route token and policy (`client.ts:686–687`), so the next dispatch loads the placement again. The contract makes that order explicit.
5. **The approval flows.**
   - The waits: `suspend` over `approvalWait` and `suspendedDraft`, `answered` advisory, and the revalidator T94f's builder makes.
   - The timer is a composition input.
   - Stage A goes through the builder's mediator, with its other deps. Stages B and C go through a per-run continuation, with the hook in T94d's adapter's preparation (`EffectPreparation.hook`).
   - `resumeApprovals` is bound as `ResumeBinding.approvals`.
6. **D-T89a-4.** The oracle's own `exec` placement joins `runAdmission`'s placements beside the subject's, with `fs.write` forbids on the protected entries in both, in T89a's pattern. `protection` answers from the admissions' kept probe reports and profiles, and `capture` and `custody` use the run's erasure scope.

## 3. The binding table

Each row was re-read in full at 99fd78f, with T94c's notes at 1eb1297.

| row | what it asks (cited) | the seam here | the evidence at 99fd78f |
|---|---|---|---|
| D-T59-5, the decider | the decider's `DecisionPoint`, `context`, `content` and `record` | `createEgressDecider` deps on T94e's connection (deliverable 1) | `client.ts:79–88, :99, :131–133, :144–146` |
| D-T59-5, `mint` and `revoke` | `mint` with each placement's dispatch, `revoke` with its settle | T94d's adapter and T94c's validator seams (deliverable 3) | `client.ts:616–679, :681–691`; `sandbox.ts:459–468` |
| D-T59-5, the reflection | `authority.grant.revoked{cause:'reflection'}` | point 5; egress's record meanwhile (deliverable 4) | `broker.ts:653–666`; `client.ts:318–345`; `secrets.ts:296`; `vocabulary.ts:251–258` |
| D-T59-5, `leases` and `estimate` | `BrokerLeases` bound to budget's `LeaseBroker` | the sidecar entry (deliverable 12; points 1 and 2) | `broker.ts:138–156, :413–455`; `lease.ts:85–131, :199`; `pricing.ts:472` |
| D-T59-5, `renew` | the client's `renew` to the guard | point 3 (deliverable 12) | `client.ts:158, :372–378`; `guard.ts:166–191` |
| D-T59-5, `interrupt` | `interrupt` to the kernel's turn interrupt | point 4 (deliverable 12) | `client.ts:160–165, :385–392`; `seams.ts:62–77`; `kernel.ts:2766–2782` |
| D-T55-6, its approval clauses | `requirements`, the ask's record, `approved` | T94d's point (deliverables 5 and 7) | `point.ts:72–75, :104–108` |
| D-T57-5 | stage A per run; the run suspends with its waits; answer and revalidate | the builder's mediator (deliverables 5 and 6) | `stage.ts:115–131`; `mediator.ts:137`; `control.ts:54–61` |
| D-T58-5 | `createApprovalContinuation` per run; `hook`; `standingTtlMs` | deliverable 7 | `continuation.ts:102–134, :204, :753`; `contracts/src/run/effects.ts:63–68, :86` |
| D-T62-4, its other deps and authoring | `issuance`, `uncertainty`, `enforcement`, `wake`, `approver`; `createPolicyAuthoring` | deliverable 6 | `mediator.ts:72–87`; `authoring.ts:51–65, :210, :306` |
| D-T63-3, its `resumeApprovals` | `resumeApprovals` at resume; `resume-invalidated` unattended | `ResumeBinding.approvals` on T94f's resume (deliverable 8) | `revalidate.ts:62–71, :294`; `resume.ts:79`; `kernel.ts:2698` |
| D-T65-5, its waits and timer | `ApprovalWaits` and `Timer` | `KernelDeps.approvals` and `timer` (deliverable 5) | `control.ts:30, :54–61`; `kernel.ts:718, :1830–1843`; `waits.ts:105, :146` |
| D-T78-4, its approvals clause | `approvals` to T63's `resumeApprovals` | deliverable 8 | `resume.ts:79` |
| D-T79-8, its answer case | listing and answering a pending approval | T94h's `approvalMethods` (deliverable 9) | `kernel/src/approvals.ts:40–51, :58–66, :89` |
| D-T79-6, its answer credential | the mediator called with the principal's own auth session | T94h's `credentialed` wrapper (deliverable 9) | `approvals.ts:64–65` |
| D-T89a-4, its T94 half | `protection` from both admissions; `capture` with `custody` | `runAdmission`'s placements and the validator (deliverable 10) | `test-command.ts:116–118, :145–157`; `protect.ts:35–45`; ADR-301 decision 5 |
| D-T94-1 | each moved item by insert | notes only | — |
| D-T61-4 (conditional) | the fence read back on the real backend | T94f's deliverable 6 (deliverable 13) | T94f's contract |
| D-T59-5's REQ-SEC-521 check and credential handle (conditional) | the composed check; `admitCredentialHandle` | T94e's deliverables (deliverable 13) | T94e's ruling 0, point 1 |
| D-T78-4's refold (conditional) | the resumed refold | T94g's deliverable 6 (deliverable 13) | T94g's ledger lines § 8 |
| D-T70-8 (boundary) | `checkSecretUse` on the decider's path | T94l | ruling 0 for T94h, point 7 |
| D-T82-4 (boundary) | `PlacementCredentials` | T94k, over this `mint` | ruling 0 for T94g, point 5 |

**Moves proposed:** only point 1 (deliverable 12 to T94m). No row moves to T94i or T94k.

## 4. The points for the coordinator, with their evidence

1. **The cut** (§ 1, choice 2).
2. **`estimate`.**
   - The broker takes `estimate(route, body: Uint8Array) => AccountVector | null` (`broker.ts:155–156`). With none, every metered call is refused `budget_unavailable` (`broker.ts:421–425`).
   - `model`'s `estimate` takes a `ModelRequest`, not a request body (`pricing.ts:472`). No `model` export parses a dialect's request body (the `dialects.ts` exports). The guard's mapping from a charge to an account vector is internal (`guard.ts:771–785`).
   - So no part export computes it at 99fd78f, and a body parse in `sdk` would be mechanism.
   - **Recommended:** one narrow additive `model` export, the dialect's pre-call estimate over a body (REQ-KRN-308; S4:471), and one narrow additive `budget` export for the vector.
   - **Rejected:** loading the model placement `unmetered` (ADR-210 decision 8; D-T59-5's how-to-verify).
3. **`renew`'s home.**
   - REQ-SEC-413 says "the execution guard renews". `ExecutionGuard` has no renewal (`guard.ts:166–191`), and `LeaseBroker.grant` takes a caller-sized vector (`lease.ts:114–118`). S4:471 sizes the lease by default to "the smaller of 10 % of the remaining budget and 5 estimated calls", and no `budget` code holds that rule.
   - **Recommended:** one narrow additive `budget` export for the size over the guard's view. The composition's `renew` is then assembly over it and the child's `grant`.
4. **`interrupt`.**
   - The broker posts `interrupt` at the third same-reason refusal (`broker.ts:357–369`), and the client hands it to `deps.interrupt` (`client.ts:385–392`). `RunHandle` has `send` and `cancel` (`seams.ts:62–77`), and the kernel's handle adds `stop` (`kernel.ts:2766–2782`). The kernel records `kernel.interrupt.applied` only on a cancel, a tool stop or a child stop (`kernel.ts:1279–1280`). ADR-210 decision 7 expects the host's kernel to interrupt the turn and record it.
   - **Recommended:** (a) a narrow `kernel` member that interrupts the in-flight model step and records `kernel.interrupt.applied{target: "stream"}`, red first.
   - **The others:** (b) `cancel`, which ends the run; (c) a REC.2 reading, since at C0 the kernel's own client is the broker's only metered caller.
5. **The reflection's cause.**
   - `REVOCATION_CAUSES` has six values and no `reflection` (`vocabulary.ts:251–258`). The revoked body's cause is `literals(REVOCATION_CAUSES)` (`sources/authority.ts:601`). The constant's printed signature lists each value (`contracts/api/authority.api.json:5751–5763`), and a changed signature is `signature-changed`, major (`tooling/api/semver.mjs:175–181`).
   - S4:537 marks `cause:'reflection'` a "proposed basis". REQ-SEC-406 (spec:2153) asks only that the broker revoke the binding after three reflections, which it does (`broker.ts:653–666`) and egress records (`client.ts:340`).
   - **Recommended:** (c), a REC.2 reading. Form (a) is the operator's, as addenda 18 and 19 were, and no existing cause (b) fits.

## 5. The size by file

The kept scope, with point 1 taken: about 1,485 (about 1,300 to 1,700).

| file | lines |
|---|---|
| `sdk` `src/defaults/` | about 475 |
| `sdk`'s tests | about 840 |
| `tooling/test/` (strong verification's real case) | about 170 |

The `src` lines break down as: the decider 40, the egress ask 35, `mint` and `revoke` 45, the reflection 5, the ask's record and the waits 60, the mediator's deps and authoring 60, stages B and C 75, `resumeApprovals` 25, the answer case 10, strong verification 80, the restart 30, and the re-exports 10.

The tests break down as: the decider 70, the egress ask 80, `mint` and `revoke` 70, the reflection 40, the ask and the waits 100, stage A and authoring 110, stages B and C 100, resume 80, the answer case 70, strong verification 60, the restart 50, and the scan 10.

**Deliverable 12:**
- `sidecar.mjs` about 70, `sdk` about 100, and its tests about 240: about 410;
- plus the part changes the points allow: `model` about 130 and `budget` about 100 (points 2 and 3), and `kernel` about 80 (point 4 (a));
- so about 410 to 720.

**Against T94f's figure.** T94f's drafter put T94j at about 1,480 firm (T94f's contract, Notes), including D-T70-8's and D-T82-4's clauses and the closes, about 95. The difference comes from:
- the lease gate's three gaps (about +175 to +485);
- REQ-SEC-420's recompile and push, which T94e's figure for the decider did not count (about +115);
- test counts sized per case, as T94c's landing (about 2,627 against a plan check of about 1,690) suggests.

**The conditional items:** the fence case about 230, T94e's two cuts about 170, and T94g's deliverable 6 about 140, for about 540 in all.

## 6. What later contracts take

See ledger lines § 5:
- T95, T97, T100, T103 and T104 each take one note;
- if point 1 is taken, the earlier inserts' contracts that name T94j for the lease gate take 5.6, and those that name a closing insert take 5.7.

T96 takes none, by T94f's ruling 0, point 7's reading (T96:39–40 names T94 only for SD-164 and the composition, and T57, T58 and T62 for approvals).

## 7. The requirement index

Form A, as T94a to T94i use it. The index row is `| REQ-DX-110 | T94 | impl |` (`00_MANIFEST.md`), and T94j lists only REQ-DX-110 under `## Requirement IDs`. Its one warning is:

```
~ reqindex: ticket 095j_T94j__broker-gates-and-approval-flows.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'
```

## 8. The validator dry run, and the lengths

**How it ran.** `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh <copy> --json <copy>/tmp/<name>.json --now 2026-11-30T10:40:00Z`, with `TMPDIR` pointed inside each copy. Each copy was a `git archive 99fd78f` extract in a `mktemp -d "<scratch>/T94j-draft/<name>.XXXXXX"` directory, and both were deleted at 2026-11-30T10:33:28Z.

**The baseline** (the archive unchanged): no violations, and 51 warnings.

**The copy with the drafts** was the same archive plus:
- stub rows 95d to 95i, each a file (T94c's committed contract with its id, sequence and file name changed) and a chain row;
- this contract and its chain row (ledger lines § 1), after row 95i;
- the `## Plan extensions` line (§ 2), filled with a clock time, `two` rounds, a ruling path, a zero SHA256 and `<taken>` as "none";
- the PHASE LOG line (§ 3), filled with the day, base `99fd78f` and chain tip `stevenvitali/heniochos-spec1-t94b`;
- the CURRENT STATE edit (§ 4);
- the DEFERRALS notes §§ 6.1 and 6.2, pasted into D-T94-1's note cell and D-T59-5's status cell.

**The result:** no violations, and 59 warnings, the baseline's 51 plus eight:
- this insert's `reqindex` warning (§ 7);
- six of the same form for the stubs 95d to 95i, which are those inserts' own lines;
- `~ ledger: LEDGER nextTicket 'T94j' is not the lowest chain row that has not landed ('T94c'; …)`. This is an artefact of running at 99fd78f, where T94c to T94i have not landed. At T94i's close it does not fire, and it needs no accepted-warning line.

**The grammar.** `095j` was accepted with rows 95c to 95i present, and no filename or sequence violation was reported. Both DEFERRALS notes parsed, and neither holds a `|`.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,650 bytes as written, and 1,673 filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94i` and `two`. Both are under 2,048;
- the chain row 1,112; the `## Plan extensions` line 3,594;
- the notes 5.1 to 5.7: 912, 1,001, 1,111, 896, 685, 784 and 386;
- the DEFERRALS notes: 6.1 949 and 6.2 562.

## 9. A host-safety disclosure

The first validator copy, at about 2026-11-30T10:29Z, was created by `mktemp -d` with `TMPDIR` set to my scratch directory. On this macOS host that form ignored `TMPDIR`, and the copy landed under the system temp directory (`/var/folders/0r/…/T/tmp.NmjGQX3AvN`).
- It held a `git archive 99fd78f` extract, tracked files only, and the baseline run's output (`base.out` and `base.json`).
- It held no secret: the archive carries no gitignored path, so no `.env` and no `local-only-docs/`.
- I deleted it at 2026-11-30T10:30:10Z and confirmed it gone.
- Both runs were then redone under my scratch directory with an explicit `mktemp -d "<dir>/name.XXXXXX"` template, and the results above are from those.

Nothing was written to `/tmp` or the scratchpad root.

## 10. Revision 1 (the coordinator's rulings 0 and 1 for T94j, with review 1)

I revised from 2026-11-30T10:52:05Z to 2026-11-30T11:05Z, still reading at 99fd78f. Sections 1 to 9 above record the first draft; this section records what changed.

**The inputs.** Each was re-hashed before it was read, and each matched:
- ruling 0, `b3de83d9…db83`;
- review 1, `4cdf60a8…18d3`;
- ruling 1, `7e0573d2…70c5`;
- finding 8's three T94i inputs: ruling 0 for T94i, `2c2f92db…7da`; T94i's revised contract, `c1de6cc8…854c`; and its ledger lines, `d22b2e50…1462`.

### 10.1 Ruling 0

- **Point 1.** The lease gate is T94m's, with REQ-SEC-413 whole.
  - Deliverable 12 and AC9 read "Moved to T94m".
  - D-T59-5 takes note 6.2.
  - § 8 carries the gate firmly to T94m's drafter, with points 2 to 4.
  - T94j closes nothing.
  - The plan-check cuts go to T94m.
- **Points 2 to 4** are recorded in the contract's Notes and in § 8 as T94m's forms.
- **Point 5.** Deliverable 4 cites REQ-SEC-447's `secrets.*` kinds, which are registered at 99fd78f (`registry.ts:486–494`; `egress.ts:385–396`). So there is no point to raise on them. The ADR reads D-T59-5's note of 2026-11-17 this way, for REC.2.
- **Point 6.** The scratch copy was made with `mktemp -d "<scratch>/copy.XXXXXX"`.

### 10.2 Review 1, finding by finding

1. **T94m is T94i's, and its closes are noted there.**
   - The contract gives the docs page and the closes to T94m, firm by the coordinator's ruling 0 for T94i, and says that T94j closes nothing.
   - 5.7 and every closes sentence are deleted.
   - 6.1 takes the review's text, with the ruling's path and SHA256 filled in.
   - § 8's T94m note takes the review's content, and every "if point 1 is taken" is dropped.
2. **The lines that change under ruling 0.**
   - The cut is stated as taken, with ruling 0's path and SHA256.
   - REQ-SEC-413, REQ-SEC-418, REQ-OBS-319 and S4:471 leave § Load and the unstamped ids.
   - The lease-only code cites leave § Load, and the `REVOCATION_CAUSES` cites become `egress.ts:362–396` and `registry.ts:486–494`.
   - Deliverable 4 takes the review's text. Deliverable 12 and AC9 take the review's text.
   - The seam list is `sdk` only, plus finding 3's `egress` export if ruled. "If cut" and the lease readings go. SD-075 and SD-190 go.
   - The Notes record the ruled outcomes, and the cut is firm.
   - In the ledger lines, every "If point 1 is declined" line goes, and so does § 2's `contracts` clause.
3. **The egress ask through stage B.** Deliverable 2 takes the review's text, and the stop rule takes its bullet. The form is in § 10.3.
4. **The ask's groups.** Deliverable 5's first test and AC3 take the review's text: the request commits in its decision's group, then the turn's close and the suspension commit in one group (`kernel.ts:1844`).
5. **The deadline.** The timer and the run's clock are injected together. The deadline case reads `approval_expired` (`revalidate.ts:210–211`), and the timer-only mutant ends `approval_unresolved` (`kernel.ts:1880`).
6. **`requirements`.** A wrapping `decide` captures the requirements before the point decides (`point.ts:547`; `seams.ts:63–68`), and the ADR names the form.
7. **Stages B and C.** `run` and `route` join deliverable 7's list.
8. **Strong verification.**
   - Deliverable 10 cites ruling 0 for T94i, point 4: the forbid layer is of T94i's form, in both profiles.
   - It adds D-T89a-4's "the oracle's root the handles' writable workspace", and its refusal for a subject profile without the denial.
   - § Load gains T94i's ruling 0 and its committed contract.
9. **The broker details.**
   - Deliverable 12 and the ADR (AC14) record the refusal count of every reason reaching `turnInterrupted: true` with no interrupt bound until T94m.
   - The client's `turn` is T94m's, in § 8 and in 6.2.
   - § 8 says that `model` joins `budget` among the child's imports.
10. **The broker tests.** Deliverables 3 and 4 run over a credentialed route that is not on a model preset. Deliverable 4 adds the case that spreads three reflections over two dispatches.
11. **The first load.** Deliverable 3 loads at each dispatch, the first included, then mints (`client.ts:621`).
12. **The records.**
    - D-T78-4 flips at T94j's close either way, and note 6.3 routes its approvals clause here.
    - The size is restated (§ 10.4).
    - 5.6's targets are re-grepped at the insert commit. T94c's :162 is named, and T94e's text is changed in its draft instead.

### 10.3 Finding 3's form

**The gap.** The egress effect takes its origin's ordinal (`client.ts:107, :121`). Every authority lookup passes `proposed` the ordinal only:
- stage B, `continuation.ts:611`, which then checks the effect ref and `argsDigest` (:612–613, :691);
- stage C, `continuation.ts:896`;
- the mediator's `scopeOf`, `mediator.ts:237`;
- `resumeApprovals`, `revalidate.ts:314`.

`ContinuationDeps.proposed` is typed `(effect: number) => ProposedEffect | undefined` (`continuation.ts:126`).

**The form, which needs no `authority` change.**
- `proposed` answers an ordinal's latest durable proposing step, from an index the composition folds from the run's records at start and at a resume. That step is the tool's `effects.effect.intended`, or an egress ask's decision once its request is recorded after it.
- An egress ask's effect is rebuilt from the request's recorded `net.connect` arguments, its preview read back through the run's content reader, through one additive `egress` export: the decider's own effect builder, which `createEgressDecider` then calls. That keeps the decider and the rebuild identical, and it keeps egress's mediation constant (`client.ts:89–96`, not exported) out of `sdk`.
- An egress approval uses stages A and B only. Its use is the broker's retry under the pushed version, and stage C reads the effect's intent (`continuation.ts:895–902`).

**Why it holds.** A tool's own approval runs stages A to C before its command is dispatched, since the marker hook commits with the dispatch (`contracts/src/run/effects.ts:58–68`). So no egress ask on that ordinal exists while the tool's approval still needs `proposed`.

**Its C0 limits fail closed,** and the ADR records them for REC.2:
- a second egress ask on one origin before the first is issued makes the first's stage B refuse `binding_changed`;
- re-dispatching the origin tool effect after its command asked is refused `binding_mismatch`.

**The semver evidence.** A new export is `export-added`, minor, and `egress` moves as the gate sizes it. `sdk`'s range follows only if the gate requires it.

**The alternative.** Passing the approval's request to `proposed` adds a parameter to three printed signatures: `ContinuationDeps`, `ApprovalMediatorDeps`, and `resumeApprovals`' own. A changed printed signature is `signature-changed`, major (`tooling/api/semver.mjs:175–181`). That is a breaking `authority` form, so the worker would stop for the operator.

**So:** finding 3 needs no `authority` change in the recommended form. The point for the coordinator is the one additive `egress` export.

### 10.4 The size, re-stated

The kept scope is about 1,675 (about 1,450 to 1,900).

| file | lines |
|---|---|
| `sdk` `src/defaults/` | about 525 |
| `sdk`'s tests | about 940 |
| `egress` (the export and its tests) | about 40 |
| `tooling/test/` | about 170 |

- **Against ruling 1's restatement.** Ruling 1 restated the first draft's figures: about 1,485 kept, about 2,025 with all three conditional items, and about 1,650 after both plan-check cuts. Findings 3, 4, 5, 6, 10 and 11 add about 190:
  - the egress index (35) and export (40);
  - the shared-ordinal and resumed cases (65);
  - the two-dispatch reflection case (20);
  - the wrapping `decide` and load-before-mint (15);
  - the clock mutant (15).
- **So, re-sized:**
  - about 2,215 with all three conditional items;
  - about 1,840 after both plan-check cuts with all three items, or about 1,300 without them.
- **The next seam,** if the conditional items push it over even then, is deliverable 2's egress ask, about 255 with its index and export.

### 10.5 The validator dry run, and the lengths

**How it ran.** One run, in the foreground, at 2026-11-30T11:00Z, on a `git archive 99fd78f` copy in `mktemp -d "<scratch>/T94j-draft/copy.XXXXXX"`. The copy held:
- stub rows 95d to 95i;
- this contract and its chain row;
- the filled `## Plan extensions` and PHASE LOG lines;
- the CURRENT STATE edit;
- DEFERRALS notes 6.1, 6.2 and 6.3, pasted into D-T94-1, D-T59-5 and D-T78-4.

It was deleted at 2026-11-30T11:01:28Z.

**The result:** no violations, and 59 warnings, the baseline's 51 plus the same eight as before:
- this insert's `reqindex` warning;
- six for the stubs;
- the nextTicket warning, which fires only at 99fd78f.

**The lengths** (`wc -c`):
- the PHASE LOG line, 1,702 bytes as written and 1,725 filled;
- the chain row, 1,243; the `## Plan extensions` line, 4,156;
- notes 5.1 to 5.6: 912, 1,169, 1,150, 896, 779 and 821;
- DEFERRALS notes 6.1 to 6.3: 1,047, 793 and 450, none holding a `|`.

### 10.6 Points not applied as written

- **The size.** Ruling 1, point 4, restates 1,485, 2,025 and 1,650. The revision re-sizes them to 1,675, 2,215 and 1,840 (§ 10.4), because the review's findings add tests and code.
- **The § 8 note for T94m.** It keeps the review's content, but splits it into bullets, to carry the forms of points 2 to 4 and the child's imports beside it.

## 11. Revision 2 (the coordinator's ruling 3 for T94j: the reading point at T94i's close)

I revised from 2026-12-01T21:15:16Z to 2026-12-01T21:35Z. The reading point is now 45b4576 (PR #130, T94i's close), and I read through `git show 45b4576:<path>`, one file at a time. Sections 1 to 10 above record the earlier drafts at 99fd78f; this section records what changed.

### 11.1 The inputs, each re-hashed before it was read

Every one matched the ruling, or this file's earlier records.
- **Ruling 3 for T94j:** `143b3c5e…6f2`.
- **This ticket's own files, before editing:** the contract `33033ad4…c39e`, the ledger lines `3372daaf…0149`, the notes `9b65a36c…49cb`, and my second return `be8663c7…5807`.
- **Ruling 2 for T94j:** `a6aadbeb…69f6`.
- **The letter-map rulings:**
  - ruling 0 for T94o, `47f88f1d…59c3`;
  - ruling 0 for T94m, `6b660430…6e2f`;
  - ruling 0 for T94n, `f5784b3f…9f14`.
- **The rulings behind the refold and the denied call:** worker rulings 1 and 2 for T94g.1, `a0d3d091…cf1c` and `e53e38b4…a97c`.
- **The rulings behind the forbid layer:** ruling 0 for T94i, `2c2f92db…a227da`, and ruling 1 for T94i, `34fadd64…1717`.
- **The work files:**
  - `BUILD/chain-notes.md`, `0b96eac8…3d94`;
  - T94h's ledger lines, `5d0108c1…b273`;
  - T94i's ledger lines, `faf59aea…55c3`;
  - `BUILD/tools/accepted-warnings.txt`, `303817e4…6a67` (58 lines).
- The spec is unchanged at 45b4576 (`116c9cc4…`).

### 11.2 What I read at 45b4576

- **Read in full:** ADR-302, ADR-303, ADR-310 and ADR-315.
- **Read from "Decision" through "Consequences" or "Revisit trigger":** ADR-304 to ADR-309 and ADR-311 to ADR-314.
- **ADR-301** is byte-equal to its 1eb1297 copy, which I read in full before.
- **The chain notes:** their sections from T94c to T94i, in full.
- **The run ledgers T94c to T94i** (T94g.1 among them): their section lists, every line naming T94j, and the gap tables and findings of T94d, T94f, T94g.1 and T94h. I did not read every progress line; § 11.6 says so.
- **The contracts:** T94g's deliverable 6 and AC6, and T94g.1's deliverable 6 and AC6.
- **The DEFERRALS rows,** with every note dated 2026-11-30 or 2026-12-01: D-T94g.1-1, D-T94d-2, D-T94i-1, D-T94f-2, D-T94h-1, and this ticket's own rows.
- **The code:** each cited `sdk`, `kernel`, `egress`, `authority`, `contracts`, `sandbox`, `model` and `verify` site. Eighteen of the files cited at 99fd78f are byte-equal at 45b4576, among them `broker.ts`, `point.ts`, `mediator.ts`, `continuation.ts`, `revalidate.ts` and `control.ts`. The changed files' lines were re-measured.

### 11.3 The ruling's points, as applied

1. **The reading point and the citations.** Every code line is re-cited at 45b4576.
   - **The changed anchors:**
     - `client.ts`: the decider moves to :82–149, `load` to :517, `mint` to :675–738 and `revoke` to :740–750;
     - `secrets.ts`: :260–264 and :297;
     - `kernel.ts`: :370–374, :744, :1976–1990, :2026 and :2855;
     - `wiring.ts`: :118–119; `sandbox.ts`: :461; `admit.ts`: :139–155;
     - `contracts/src/sources/egress.ts`: :340–396.
   - **The new `sdk` sites:**
     - `run-approvals.ts`: :57, :112, :123 and :138;
     - `run-decide.ts`: :53–110;
     - `run-broker.ts`: :117;
     - `run-tools.ts`: :229 and :280–382;
     - `run-admission.ts`: :80, :115 and :189;
     - `composed-run.ts`: :209, :380, :704, :912, :1021 and :1057;
     - `composed-engine.ts`: :198, :483 and :544;
     - `eval-scorer.ts`: :139.
   - The ADRs are ADR-316 to ADR-318.
   - The § 4 edit changes `nextTicket: T95` to T94j.
2. **The letter map.** The census, the instruction set and REQ-DX-330's close are T94k's. The lease gate, the custody facts and the in-flight stop are T94m's. T94n is the shared overflow. The docs page and the closes are T94o's.
3. **The plan-check cuts go to T94n:** strong verification, then policy authoring. The egress ask stays firm (§ 11.5).
4. **The new items:**
   - **The refold** is now deliverable 8's second half. That is T94g's deliverable 6, without `resumeInstructions` and `instruction_not_bound` (T94k's). It keeps its ordinal case and its in-memory-`history` mutant, about 150.
   - **The denied call's answer** is now in deliverable 5. A kernel-denied call is committed through the run's own gate's `begin` with the remembered deny, so the fold answers the call with the `denied` settle. This amends ADR-303 decision 3, and supersedes D-T94d-2's reading 8.
   - **The denied call's cases.** `checkAnthropicRequest` never pairs a call with its result (`wire.ts:85–181`; ADR-310, point 3). So the case asserts the pairing directly, and the answer-dropping mutant fails that assertion, not `checkAnthropicRequest`. About 70.
   - **The verifier's guard:** ruled out (§ 11.4).
   - **The items numbered into existing deliverables.** These additions sit in deliverables 5 and 8, so the deliverable numbers the rulings cite (2, 6, 10 and 12) are unchanged.
5. **The other drafts' notes:**
   - **T94h's:** the answer case runs over `approvalMethods` as landed (`composed-engine.ts:544`), and the mediator's `identity` is not bound again (ADR-311 decision 10).
   - **The code shows two more `runApprovals` gaps:**
     - `channel` defaults false (`run-approvals.ts:123`), so without it `resumeApprovals` invalidates every pending approval;
     - `proposed` answers nothing (`run-approvals.ts:138`).

     Deliverable 6 binds both.
   - **T94i's:** krn-224 reads `sdk` pending at this ticket's close, and T94k's census covers its new seams (AC12, AC15). The old :67, :280, :390 and :430 lines are rewritten.
   - **T94i ruling 1, point 3:** cited in deliverable 10.
   - **Ruling 0 for T94m, point 2:** deliverable 12 and AC9 name the third-refusal cases, for T94m's worker to re-run.
6. **The landed facts, each stated where the draft touches it:**
   - **T94h:** `launch`, one live run and `sweep_pending` (deliverable 9); the resume form (deliverable 8); the in-memory receipts (deliverable 9); one content port per erasure scope (deliverable 1); a parked run's `run_not_driven` (deliverable 8).
   - **T94g and T94g.1:** call ordinals (deliverables 5 and 8); `rejected` and the pairing (deliverable 5); no `instruction.discovered` before T94k (deliverable 8, the refold).
   - **T94f:** `runApprovals` and `resumeApprovals` as landed (deliverables 6 and 8); `recovery_unsupported` until T94n (deliverable 8).
   - **T94e:** `budget_unavailable` before T94m (deliverables 3 and 12).
   - **The versions:** in the Goal. `egress` 0.4.0 has `sdk` as its one dependent, at `^0.4.0`.
7. **The SHA256s** in § Load are all re-hashed (§ 11.1).
8. **The size** is in § 11.7.
9. **The records:**
   - **The chain row** goes after `95i`.
   - **The § 6 notes:** at 45b4576, D-T94-1's notes are in its status cell, so its note is appended there, and the § 6 text now says so.
   - **Note 5.6 is dropped.** The grep found every earlier contract already noting the lease gate as T94m's: T94:109, T94a:621, T94b:533, T94c:542, T94d:166 and :248, T94e:592, and T94f:440.
   - **The notes on later contracts** now follow the notes already placed at T97:85, T104:74, T103:78 and :82, and T100:95.
   - **The conditional items:** none remain. T94f's fence case and T94e's two cuts went to T94n (ruling 4 for T94f; ruling 3 for T94e), and T94g's deliverable 6 is firm here.

### 11.4 Point 4: the verifier's guard. Ruled out.

The authority-side form is a requirement that declares N commands, each consumed once (ADR-315; D-T94i-1, reading 7). It is not taken, and ADR-316 records why:
- **The premise.** T94j's `mint` is the broker's `PlacementCredentials` (`client.ts:675–738`). An `Authorization` is minted by authority's decision point (`decide.ts:404–413`: single-use for an irreversible call or a weakening), which T94d composes (ADR-303 decision 1). Nothing in T94j's seam reaches it.
- **The form needs `contracts`.** `AuthorizationGuard.use(ref, call)` (`contracts/src/authority/seams.ts:95–100`) gets `AuthorizationCall { run, effect?, args? }` (:84–88). The guard reads those alone and consumes a single-use authorization once (`point.ts:508–531`, :524–528). So consuming each declared command once needs the command on the call: a `contracts` signature change, a major, the operator's.
- **A count is wider than ADR-315.** A count taken from the requirement's declared commands would relax single-use for every multi-command `exec` requirement on every run. `verifierGuard` relaxes only the scoring run's dispatching authorization, once, with every other check kept (ADR-315 decisions 1 to 3).
- **It is a spec reading.** Whether one single-use authorization covers E3:463 rule 1's command sequence is a spec reading, which D-T94i-1's reading 7 holds for REC.2.
- **The size.** T94j is over the read budget already (§ 11.7).

So `verifierGuard` stays unchanged, and REC.2 rules.

### 11.5 Routing I could not settle

1. **The egress ask as a plan-check cut.**
   - Ruling 3, point 3, lists the order as strong verification, policy authoring, then deliverable 2's egress ask, all to T94n.
   - The coordinator's ruling 0 for T94n, point 2, says the egress ask is not a conditional item for T94n, because T94l builds on its builder, so a cut egress ask cannot land after T94l.
   - The contract keeps the egress ask firm, and names only the first two cuts. The coordinator's call.
2. **D-T78-4 does not close here.**
   - Ruling 3, point 4, says D-T78-4 closes here with the refold.
   - But D-T94f-2 (worker ruling 3 for T94f) holds "the checkpoint case over the composition", D-T78-4's own clause, and the action table's re-executions, for T94n.
   - So D-T78-4 takes a met-not-flipped note here (its approvals and refold clauses), and T94n flips it. That is deliverable 16 and ledger lines § 6.3.
3. **The size.** The kept centre, about 1,900, is over the read budget of about 1,750.
   - The first plan-check cut, strong verification, about 310, leaves about 1,590. It is `sdk` and `tooling/test/` only, over T94d's harness and T94i's landed forbid layer, so it fits T94n's nature.
   - The coordinator may take it at the insert, or leave it to the plan check.

### 11.6 A point not applied in full

Ruling 3, point 1, asks for the run ledgers to be read. I read the parts of them listed in § 11.2, not every progress line. The ADRs, which I read, and the chain notes' "Landed facts" sections, which I read in full, carry what the contract cites.

### 11.7 The size, at 45b4576

The kept scope is about 1,900 (about 1,650 to 2,150).

| file | lines |
|---|---|
| `sdk` `src/defaults/` | about 575 |
| `sdk`'s tests | about 1,115 |
| `egress` (the export and its tests) | about 40 |
| `tooling/test/` | about 170 |

- **Against ruling 2's figure** (about 1,675 kept):
  - the refold adds about 150: about 20 of `src` inside the 45 with `resumeApprovals`, and 130 of tests;
  - the denied call's answer adds about 70: about 25 of `src` inside the 95, and 45 of tests;
  - `channel` and `proposed` add about 5;
  - in all, about 225 on net.
- **The ruling's estimate** for the refold and the denied call was about 200.
- **No conditional item remains,** and the authority-side form is not taken.
- **After both plan-check cuts:** about 1,525.

### 11.8 The validator dry run, and the lengths

**How it ran.** One run, in the foreground, at 2026-12-01T21:29Z. The copy was a fresh `git archive 45b4576` in `mktemp -d "<scratch>/T94j-draft/copy.XXXXXX"`, with `TMPDIR` and `--json` inside it. It held:
- this contract;
- its chain row after `95i`;
- the filled `## Plan extensions` and PHASE LOG lines;
- `nextTicket: T94j` with `updatedAt`;
- DEFERRALS notes 6.1 to 6.3, in their rows' status cells.

The first attempt stopped before the run, on my own script's check that D-T94-1 ends in a bare `OPEN`. It no longer does at 45b4576, so I fixed the script and rebuilt the copy. The copy was deleted at 2026-12-01T21:30:08Z.

**The result:** no violations, and 59 warnings:
- the 58 lines of `accepted-warnings.txt`, each printed exactly;
- this insert's `reqindex` line.

There was no `nextTicket` warning, and no other warning.

**A tool property, not mine.** The validator's own bare `mktemp` calls (`check-build-memory.sh:202, :204`) ignore TMPDIR on this host. By ruling 1 for T94j, point 5, no workaround is needed.

**The lengths** (`wc -c`):
- the PHASE LOG line: 1,736 bytes as written, and 1,735 filled with a day date and `two`;
- the chain row: 1,337; the `## Plan extensions` line: 4,086;
- notes 5.1 to 5.5: 912, 928, 1,180, 1,077 and 747;
- DEFERRALS notes 6.1 to 6.3: 1,060, 605 and 717. None holds a `|`.
