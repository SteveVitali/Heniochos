# T94j.1 — drafter's notes

*Sections 0 to 10 record the first draft at 3f24ad2 and revision 1. Section 11 is revision 2, the pre-review revision at T94j's close, a3d72e2. Section 12, "For T94o: strong verification", holds the text that moved to T94o. Where an earlier section disagrees with § 11, § 11 holds. The contract is now `095j_T94j.1__broker-run-time-gates.md`.*

The T94j.1 insert drafter (Claude Code, claude-opus-5-5, xhigh), from 2026-12-01T22:07:07Z to 2026-12-01T22:33:15Z and after, at 3f24ad2. Everything was read from that commit with `git show`, `ls-tree` and `grep`, one file at a time; code at 3f24ad2 is as T94i's close (45b4576) left it, since the insert commit changed only records. Nothing was read in the build worktree.

## 0. Inputs, re-hashed before reading (2026-12-01T22:07Z)

All matched START:
- the START, `49b4c3f0…0f56580`; worker ruling 1 for T94j, `205f27ad…7a5ac`; T94j's plan check, `a0fcac60…0f1`;
- T94j's review 1, `4cdf60a8…e18d3`; review 2, `1f965f2e…9a89`; ledger lines, `eabbd1ac…fb0f`; notes, `7bdb41a4…33ec8`;
- the review-2 START, `adb79471…8874`; the chain notes, `0b96eac8…3f13d94`;
- the rulings review-2's START lists, each re-hashed and read: T94j rulings 0 to 4, T94o, T94m and T94n rulings 0, T94g.1 worker rulings 1 and 2, T94i worker ruling 2;
- the later drafts, re-hashed for seams: T94k `f773272d…`, T94l `1f5d62b0…`, T94m `d794ef01…`, T94n `f8eecd54…`, all as the review-2 START gives them;
- T94j's committed contract at 3f24ad2, `2896b516…0ce4`, which equals the T94j draft file in `inserts/T94j/`.

T94j's drafter's ledger lines and notes were read after the seams below were settled from the code.

## 1. The choices

1. **The slug** is `broker-gates-and-strong-verification`, as START names the insert's scope. If the plan check moves strong verification to T94o, the slug stays, as T94g.1's did.
2. **The numbering.** The contract numbers its own deliverables 1 to 11, and the Goal's table maps each moved one to T94j's number. ACs are renumbered AC1 to AC11; T94j's AC1, AC2 and AC7 become this contract's AC1, AC2 and AC3.
3. **The reviewed base.** T94j's committed text for deliverables 1 to 4 and 10 (round 2 applied) is carried, re-cited at 3f24ad2, with T94j's items dropped and T94j's kept deliverables cited as T94j's.
4. **What came with them, beyond worker ruling 1's list** (each a point for the coordinator, § 5):
   - **the restart's half of T94j's deliverable 11.** Its test ("a miss commits its decision through the taken-over writer, a dispatch loads, mints and revokes") needs deliverables 1 and 3, which T94j no longer builds. This contract's deliverable 6 takes that half; T94j keeps its waits, continuation, capture, index and denied-call path at a restart;
   - **the refusal count** (T94j's deliverable 12, last bullet, and AC9's last sentence). A broker refusal arises only on this ticket's paths: a decider's deny or ask, or a tunnel's `misdirected` (`broker.ts:525, :727, :787`). T94j's kernel-side denials never reach the broker;
   - **the verifier's guard** (T94j's Notes and AC14's first ADR). Its premise is `mint` (ruling 3 for T94j, point 4: "`mint` is yours"; D-T94i-1's note: "since T94j owns `mint`"). The ruling-out is accepted (ruling 4 for T94j, point 4), so this ticket records it, or cites T94j's record if T94j's ADR made it.
5. **No new `authority`, `effects`, `kernel` or `contracts` form.** Every seam settles inside `sdk`'s `src/defaults/`, plus ruling 2's `egress` export.

## 2. The five seams

### Seam 1. The egress ask over T94j's approval flows

**What the code says.**
- The decider calls `deps.point.decide` and then `deps.record(decision, effect)` (`client.ts:132–133`). The point drafts nothing at all for an ask whose requirements were not captured, or whose preview fails `checkPreview` (`point.ts:544–556`). So with no capture, an egress ask's `record` commits no decision and no request: the 403 carries an approval id that nothing can answer. T94j's deliverable 5 adds the capture (a wrapping `decide` on `runDecisions`' point, `run-decide.ts:93–97`).
- Stage A needs the asked effect's intent (`stage.ts:598–600`, `stale-submission` otherwise). An egress ask's ordinal is its origin's (`client.ts:110`), so stage A works only if that origin is a begun gate effect. Deliverable 3's `load` passes the dispatch's gate ordinal as the origin (seam 3), and that effect's intent is in its `begin` group.
- Stage B, the mediator and `resumeApprovals` look the effect up by ordinal through `proposed` (`continuation.ts:610–613, :690–692`; `mediator.ts:237`; `revalidate.ts:314`). Stage B mints from the effect's requirements (`continuation.ts:736–746`, `mint_without_ask` otherwise).
- `authority.decision.recorded` records the proposal's `origin`, `egress` among its literals (`contracts/src/sources/authority.ts:633`). So the index can tell an egress ask's decision from a tool's.

**What this ticket binds over T94j:**
- the capture on the point the decider calls;
- T94j's `proposed` index, which answers a tool's intent; this ticket adds the egress step;
- stage A through each run's mediator, unchanged;
- the continuation, and the call site of stage B's `continue` for an approved resolution, where this ticket's recompile and push run for an egress approval;
- T94j's resume binding, whose index fold presents a pending egress approval.

**What T94j must expose:** one `proposed` value the mediator, the continuation and `resumeApprovals` share, so one extension reaches all three; a point with the capture that the decider can take; and a place after stage B's issued grant where the push runs. If T94j keeps any private, this ticket changes T94j's `sdk` code to expose it, which deliverable 10 allows.

**Gate sizing:** none. `runApprovals`, `runDecisions` and `connectRunBroker` are not exported from `sdk/src/index.ts` (`index.ts:63–100` exports only `ComposedToolPlane`'s type among these modules).

**The alternative, in the stop rule:** passing the approval's request into `proposed`, a breaking `authority` form (ruling 2 for T94j, point 1).

### Seam 2. `mint` at a dispatch, against stage C's hook

**What the code says.**
- The gate's `dispatch` commits stage C's drafts and the marker as one group (`gate.ts:663–705`). Nothing can sit between stage C's decision and the marker.
- Stage C can still refuse (`hook_refused`, `gate.ts:684–686`), and an approved call's re-check can deny and settle `recheck_denied` (`gate.ts:597–607`).
- The validator's command runs inside the gate's `run`, in `attempt`, after its marker (`composed-run.ts:563–574`).
- The built-ins' commands run from the executor, after the adapter's `begin` has returned from the gate's `dispatch` (`run-tools.ts:336–343, :418`; `tools/src/dispatch.ts:251–252`).

**The form: after the marker.** The order at a dispatch:
1. `begin`, in T94j's decide-path form;
2. `prepare`'s reads (no command);
3. the gate's `dispatch`, with stage C's drafts and the marker;
4. `load`, then `mint`;
5. the command or commands, with the credentials;
6. the settle;
7. `revoke`.

**Why this order:**
- credentials exist only for a use stage C admitted and the marker records;
- one order serves the tool path and the validator's path;
- T94j's hook and its adapter's `begin` are untouched; this ticket's code sits on the per-call handle and executor (`run-tools.ts:390–421`) and the validator's handle (`composed-run.ts:551–562`);
- a failed `load` or `mint` is a typed tool error for the call, no command runs, and the settle records it.

**For REC.2:** a crash between the marker and the command leaves the effect in doubt, as it would anyway. A `secrets.placement.minted` with no revoke is void, because the resumed run's broker is a new module (`brokerRestartOf`; ADR-307 decision 13) and the old route token is gone.

**Gate sizing:** none.

**The alternative, in the stop rule:** `load` and `mint` between the ticket and the gate's `dispatch`, revoking on every refused dispatch. That changes T94j's adapter, and mints for uses stage C may still refuse.

### Seam 3. The call's number

**What the code says.**
- The tools plane numbers proposals with its own counter (`run-tools.ts:245–246, :260`), and the gate assigns its own ordinal (`gate.ts:432`). They diverge once any other effect is on the gate (T94j's F1).
- The adapter's ticket holds the gate's ordinal (`run-tools.ts:304, :377`), and the validator's `attempt` holds `permit.effect` (`composed-run.ts:569`).
- The broker keeps one origin per loaded placement (`broker.ts:242–255`) and stamps every request's facts with it (`:546, :739`). The decider keys the egress effect on it (`client.ts:110`). A placement loaded with no origin denies every miss `default_deny` before the point is asked (`client.ts:105–107`).

**The form:**
- `load({ id, origin })` and `mint({ id, run, origin, expiresAt })` take the dispatch's own gate ordinal, never the plane's counter.
- The ordinal is read from the ticket, in the form T94j's decide path leaves it. T94j now starts the gate's effect on the decide path and carries the gate's ordinal (worker ruling 1 for T94j, point 3), so the approval request, stages B and C, `resumeApprovals`, `mint`'s origin and the egress ask share one number.
- A case puts an effect on the gate first, and asserts the minted origin and the egress decision's ordinal equal the call's gate ordinal; the plane's-counter mutant fails it.

**Gate sizing:** none.

**The alternative, in the stop rule:** if a dispatch site had no gate ordinal at its command, a `kernel` or `effects` change. None was found.

### Seam 4. The per-dispatch wrapper

**What the code says.**
- A tool definition declares where it executes: `TOOL_PLACEMENTS` is `sandboxed-exec`, `component-host`, `mcp-stdio`, `mcp-http`, `in-process`, `isolate` or `provider` (`tools/src/stop.ts:15–24`).
- Every built-in but `submit` declares `sandboxed-exec` (`coding.ts:293`); `submit` is `in-process` (:341).
- The adapter has the call's definition (`p.tool.definition`, `run-tools.ts:278`).
- T94k's harness model dispatches an MCP call through the same `tools.dispatch` with another executor (`tooling/test/coding-run.mjs:370–380`), so a wrapper keyed on the adapter alone would mint for MCP calls.
- The credential environment must be the placement's own (`sandbox/src/macos/environment.ts:75–82`), and travels on each `ExecRequest` (`sandbox.ts:460–470`); `tools` builds requests with no credentials (`shell.ts:112`, `files.ts:317`), so the composition stamps them on the per-call handle.

**The form:** the wrapper takes a dispatch whose command runs in the run's `exec` placement: a call declaring `sandboxed-exec`, and the validator's command. It passes by:
- an `in-process` call;
- an MCP call, which keeps its server's start credentials (T94k);
- the materialisation's host-side copy;
- a nested call, which runs under its parent's credentials and origin. A placement holds one loaded origin, and the kernel runs a batch's calls one at a time (`kernel.ts:2090–2101`), so only a nested call can overlap its parent.

**For REC.2:** a nested call's egress is attributed to its parent's origin.

**Gate sizing:** none.

**The alternatives, in the stop rule:** `provenance.kind` (`coding.ts:238`; T94k's draft :206), or the placement's compiled kind (`compile.ts:65–70`). The declared execution placement is preferred: it says where the command runs, which is what credentials are for.

### Seam 5. T94l extends deliverable 2's builder

**What the code and T94l's draft say.**
- The decider builds the effect inline. It stores `{ kind: "net.connect", scope }` through `content`, with the scope's origin as `{ ordinal }`, and requires `net.connect` over the scope with the origin as `{ run, ordinal }` (`client.ts:110–131`).
- T94l adds a `secret.use` scope to the recorded arguments and the requirements "by a builder that extends T94j's exported builder, without changing its print", and wants the ask rebuild to use the extended builder (T94l's draft :176–179, :252, :309).

**The form:**
- The export builds the effect from `{ run, ordinal }`, the stored arguments' `ContentRef` and their parsed value. It derives the requirements from the value and stores nothing.
- `createEgressDecider` stores the value and calls it.
- The ask rebuild reads the recorded arguments and calls the same builder with the same reference, so the rebuilt `argsDigest` is the reference's digest, the recorded one (`continuation.ts:690`), with no second write.
- T94l's export wraps it and keeps its print. The composition holds `{ decider factory, builder }` as one value, so T94l swaps both.

**Gate sizing:**
- `egress` `export-added`, a patch before 1.0 (ADR-304 decision 10's reading: `effects` 0.5.3 was an `export-added` patch), so `egress` is 0.4.1;
- `sdk`'s `^0.4.0` holds;
- the refactor leaves `EgressDeciderDeps` and `createEgressDecider` printing as before.

**The alternative, in the stop rule:** a changed signature, `signature-changed`.

## 3. The binding table

| row | what it asks | the seam here | evidence at 3f24ad2 |
|---|---|---|---|
| D-T59-5, the decider clause | bind the decider's `DecisionPoint`, `context`, `content` and `record` to the run's authority and ledger | deliverable 1: a late-bound `decider` on `connectRunBroker`'s client | `run-broker.ts:138–161` binds no decider; `client.ts:410–418` denies without one; `composed-run.ts:285–298, :493` |
| D-T59-5, T60's pairing | a permit pairs with the route's binding | deliverable 1's `binding`, from the placement's loaded policy | `client.ts:90, :145–146`; `broker.ts:561–562` |
| D-T59-5, `mint` and `revoke` | `mint` with each placement's dispatch, `revoke` with its settle | deliverable 3's wrapper, after the marker | `client.ts:675–750`; `run-tools.ts:270–421`; `composed-run.ts:551–574`; `sandbox.ts:460–470` |
| D-T59-5, the bindings for a tool route | (implied by `mint`: a placement's routes must carry bound bindings) | deliverable 3: the admission binds the `exec` placement's credentialed routes | `run-broker.ts:245–257`; `secrets.ts:216–228`; `compile.ts:253–269`; `client.ts:684–692` |
| D-T59-5, the reflection | the revocation recorded (read through ruling 0 for T94j, point 5) | deliverable 4, composed cases only | `broker.ts:651–669`; `client.ts:387`; `registry.ts:486–494`; `sources/egress.ts:386–396` |
| REQ-SEC-420 (T59) | an ask refused at once; the grant recompiled, pushed and recorded before a retry | deliverable 2, over T94j's stages A and B | `client.ts:134–136, :517–557`; `broker.ts:542–557`; `continuation.ts:736–746` |
| REQ-SEC-421 (T59) | normalized facts; the decision recorded before the verdict | deliverable 1's `record` and late binding | `client.ts:118–133`; `point.ts:544–556` |
| REQ-SEC-424 (T59) | every request attributed to a placement and an origin effect | deliverable 3's `load` origin, the gate ordinal | `client.ts:543`; `broker.ts:546, :739`; `gate.ts:432` |
| REQ-SEC-447 (T60) | credential use recorded by name and binding | deliverables 3 and 4 | `sources/egress.ts:363–396` |
| D-T89a-4, the T94 half | `protection` from the two admissions; `capture` in the run's scope with `custody` | deliverable 5 | `test-command.ts:116–118, :145–157`; `protect.ts:30–45`; `run-admission.ts:189` |
| D-T94-1 | each insert notes its items | records | — |
| D-T82-4 (boundary, T94k) | `PlacementCredentials` over this `mint` at an MCP start | seam 4's discriminator | `tools/src/stop.ts:15–24`; T94k :206 |
| D-T70-8 (boundary, T94l) | `checkSecretUse` on the decider's path | seam 5's builder | T94l :170–188 |
| D-T94i-1 (boundary, REC.2) | reading 7, the authority-side form | deliverable 7's record | ruling 4 for T94j, point 4 |
| D-T94f-2 (boundary, T94n) | the re-attach of a recorded placement on a resume | deliverable 2's resumed case waits | ADR-311 decision 12 (`ADR-311…md`:64–65) |
| D-T94h-1, D-T94d-2, D-T94g.1-1, D-T79-6, D-T79-8 | T94m's stop; T94j's denied call and answer case | none here | — |

## 4. Seams found beyond the five

1. **The decider must be bound late.** The broker is connected before `buildRun` on both paths (`composed-run.ts:285–298`; `composed-resume.ts:111–124`), and `runDecisions` is built inside `buildRun` (:493). `buildRun` already binds `identify` and `content` late for the same reason (:385, :436–437).
2. **The origin rule.** A miss on a placement loaded with no origin denies `default_deny` without asking the point (`client.ts:105–107`). So deliverable 1's decider decides nothing on a tool's request until deliverable 3 loads with the origin; its tests run inside a dispatch. The model placement stays origin-less (`run-broker.ts:250`).
3. **`record`'s context.** `EgressDeciderDeps.record` gets the decision and the effect only (`client.ts:88`), and `drafts` needs the context the point decided under. The ADR names how.
4. **The tool placement's bindings at admission.** T94e compiles bindings over the model route's policy only (`run-broker.ts:245–249`). A `secret.use` grant for a non-model destination is refused `secret_unbound` (`secrets.ts:216–228`; ADR-305 decision 10). `mint` injects only bound bindings (`client.ts:684–692`). So T94j's "credentialed route that is not on a model preset" cannot exist on a composed run today. Deliverable 3 compiles each grant over the placement whose routes declare its destination, and binds all in the one `secrets.bindings.bound`; the `exec` placement's routes come from its bound presets (`compile.ts:42–48, :253–269`).
5. **The resumed egress approval's composed case.** T94j's deliverable 2 asked that "an egress approval pending at a stop is presented by the index after the resume". An egress ask needs a dispatched command, so a recorded placement. The fixture refuses re-attaching one `not_admitted` until D-T94f-2's insert (ADR-311 decision 12, lines 64–65). So the case here is the index folded afresh from the store, and the composed form joins D-T94f-2's cases (T94n, or T94o by D-T94f-2's row).
6. **A dispatch's credentials when the broker is gone.** "Every tool dispatch carries credentials minted for it" (T94j's invariant), so a failed `load` or `mint` runs no command (deliverable 3).

## 5. Points for the coordinator

*(Ruled by the coordinator's ruling 0 for T94j.1; § 10.1 gives each outcome.)*

1. **Deliverable 11's restart half** comes here (deliverable 6), since it binds deliverables 1 and 3. T94j's deliverable 11 keeps its own gates. The note on T94j's contract (ledger lines 5.1) says so. About 75.
2. **The verifier's guard.** Its premise is `mint`, now this ticket's. Deliverable 7 records the ruling-out, or cites T94j's ADR if T94j recorded it. **If T94j's ADR recorded it,** drop D-T94i-1's note 6.6 and the D-T94i-1 clause in ledger lines 5.1, and deliverable 7 cites it.
3. **The refusal count's naming** comes here (deliverable 7), since only this ticket's paths reach the broker.
4. **The REC.2 readings** of this ticket go on T94j's kind-D REC.2 row as a dated note (deliverable 11), not a new row. If T94j's close names no such row, this ticket opens its own; confirm.
5. **The plan-check cuts go to T94o, not T94n:** strong verification (about 370), then the reflection's composed cases (about 90). T94o is `sdk` and `tooling/test/` only, as both are, and T94n holds about 2,750. Nothing from T94k to T94n needs either. Confirm T94o can take them.
6. **The notes on the earlier inserts' contracts.** START asks for notes on "every later contract". T94g.1's insert commit (86c903f) also noted the earlier inserts' contracts (T94, T94b to T94g) that named T94g. Ledger lines 5.7 drafts one note each for T94 to T94i, optional.
7. **`sdk`'s version.** T94j moves `sdk` (up to 0.9.0, as its START approved). This ticket's decider, wrapper and index are internal. A member on an exported interface (for example, the oracle's placement on `ComposedRunRequest`) is a pre-1.0 major, which the coordinator approves at START.
8. **The boundary notes** 6.4 (D-T82-4), 6.5 (D-T70-8) and 6.6 (D-T94i-1) re-point text that names T94j for a T94j.1 item. Each is optional.
9. **T94n's resumed egress case** (§ 4, item 5), about 40, joins D-T94f-2's cases. It goes in T94n's § 8 note, or to T94o if D-T94f-2's cases move there.
10. **START's temp-file premise does not hold on this host** (§ 8). The validator's bare `mktemp` ignores TMPDIR, so without a shim its files land in the user temp directory.

No point needs a `kernel`, `effects`, `authority` or `contracts` form, and none is the operator's.

## 6. The size

*(First draft's figures. § 10.4 re-sizes at the band's middle by ruling 1 for T94j.1, point 7.)*

From T94j's worker's figures for this half (about 1,230 raw: D1 160, D2 370, D3 180, D4 90, D10 370, with shared support), plus what § 4 found. Composed test files run 30 to 58 lines per case (T94j's plan check: `composed-broker` 465 lines for 8 cases, `engine-access` 371 for 12, `composed-resume` 168 for 4).

**By deliverable** (source + tests):

| deliverable | lines | of which |
|---|---|---|
| 1, the decider | 160 | src 50 (late binding, deps, `record`'s context, `binding`), tests 110 (3 cases) |
| 2, the egress ask | 370 | `egress` 15 + 25; `sdk` index step 60, push 50; tests 220 (5 cases) |
| 3, `load`, `mint`, `revoke` | 265 | src 115 (wrapper, order, ordinal, discriminator, nested, failure 85; admission's bindings 30); tests 150 (7 cases) |
| 4, the reflection | 90 | src 5, tests 85 (2 cases) |
| 5, strong verification | 370 | src 110, `sdk` tests 80, `tooling/test/` 180 |
| 6, the restart | 75 | src 15, tests 60 (1 case, 1 mutant) |
| shared | 90 | support 60, moved assertions 15, export lists 10, the scan 5 |
| **total** | **about 1,420** | range about 1,250 to 1,650 |

**By file:** `egress` about 40; `sdk` `src/defaults/` about 415; `sdk`'s tests about 785; `tooling/test/` about 180.

**Against the read budget** (about 1,750): at the recent 12 to 22% over plan checks (T94g.1 1,836, T94h 2,117, T94i 2,128 landed), the landing would be about 1,600 to 1,730.

**The plan-check cuts, in order, to T94o:**
1. deliverable 5, strong verification, about 370;
2. deliverable 4's composed cases, about 90.

Both cuts leave about 960. **Not cuts:** deliverables 1 to 3 (T94k takes `mint`; T94l the decider and the builder), and deliverable 6, which is small and proves the takeover carries the gates.

## 7. The later drafts

Every line in T94k, T94l, T94m and T94n that names T94j for the decider, the egress ask, `mint`, `revoke`, the reflection, the wrapper or strong verification is in ledger lines § 8, by draft and line. T94o has no draft yet; its drafter's note is there too.

Two lines are stale beyond the letter:
- T94m :242 and :377 list the egress ask as a cut to T94n. It is firm (ruling 4 for T94j, point 1).
- T94n :149 lists strong verification as T94j's plan-check cut to T94n. It is now T94j.1's, cut to T94o if taken.

## 8. The validator dry run, and the lengths

**The copy.**
- Built at 2026-12-01T22:30Z with `mktemp -d "<scratch>/X.XXXXXX"` from `git -C /Users/stevenvitali/Heniochos archive 3f24ad2`, then every draft applied, placeholders filled. The script was `python3 -I -B`.
- The placeholders: `<date>` as 2026-12-01T22:30:34Z, or the day where the form takes one; `<base>` as `3f24ad2`; `<chainTip>` as `stevenvitali/heniochos-spec1-t94j`; `<rounds>` as `two`.
- What was applied:
  - the contract;
  - the chain row after T94j's `95j` row, before row 96;
  - the Plan extensions line at the manifest's end;
  - the PHASE LOG line at the ledger's end, with the CURRENT STATE edit;
  - notes 5.1 to 5.5, and 5.7's eleven optional notes;
  - the six DEFERRALS notes, each before its row's closing `|`.

**The runs:** three, each in the foreground, `--json` into the scratch directory, TMPDIR in the same shell: the first on the drafts, then one after each of two small wording edits to the contract (the Goal's sentence on deliverable 11's half, and a bold lead-in), the last on the final contract on the same copy. All three gave the same result.
- **Result: 0 violations, 61 warnings, exit 0.**
- 59 are the accepted lines, every one present.
- One is the new `reqindex` line for 095j_T94j.1, exactly as ledger lines § 7 gives it.
- One is `~ ledger: LEDGER nextTicket 'T94j.1' is not the lowest chain row that has not landed ('T94j'; …)`. It comes only from T94j being unlanded at 3f24ad2, as START allows; at T94j's close, T94j has landed and the warning goes.

**The temp files.**
- START says the validator's two bare `mktemp` calls (`check-build-memory.sh:202, :204`) honour TMPDIR. On this host they do not: with TMPDIR exported, `mktemp -u` and `mktemp -u -t x` both printed paths under the user temp directory (`/var/folders/…/T/`), and created nothing.
- So the run took a PATH shim, `<scratch>/bin/mktemp`, which sends a template-less call to `/usr/bin/mktemp "$TMPDIR/tmp.XXXXXXXX"` and passes any other call through. A `-u` self-test printed paths inside the scratch tmpdir, creating nothing.
- After the first run, 17 files were in the scratch tmpdir. The validator's `newtmp` runs inside `$(…)`, so its trap never removes them. Without the shim they would have been left in the user temp directory.
- Nothing was written outside the two allowed directories. The scratch directory, the copy and those files are deleted at the end (§ 9).

**The lengths,** by `wc -c`, filled as above, without the newline:

| line | bytes |
|---|---|
| the PHASE LOG line (§ 3) | 1,537, under 2,048 |
| the Plan extensions line (§ 2) | 2,902 |
| the chain row (§ 1) | 1,122 |
| notes 5.1 to 5.5 | 1,535, 659, 921, 722 and 689 |
| 5.7's template | 469, before its items and lines |
| DEFERRALS notes 6.1 to 6.6 | 737, 581, 433, 443, 396 and 602 |

No DEFERRALS note holds a `|`.

## 9. Host safety

- Read-only on the repository, one file at a time from 3f24ad2. No `git` command ran in the build worktree, and no build, test or install ran.
- No network. `.env`, `local-only-docs/` and the term list were never opened.
- Written: the three output files in `docs/planning/work/BUILD/inserts/T94j.1/`, and the scratch directory `…/scratchpad/T94j.1-draft/` (the copy, three small scripts, the shim, the report and the validator's temp files). The scratch directory is deleted at the end of the run, and the return says when.

## 10. Revision 1 (the coordinator's rulings 0 and 1 for T94j.1, with review 1)

From 2026-12-01T22:58:49Z, still at 3f24ad2. Re-hashed before reading, each matching: ruling 1 for T94j.1 `cdff32da…e269`; ruling 0 for T94j.1 `f018e53d…b36`; review 1 `57225284…a872`; worker ruling 2 for T94j `1eb736d8…b39`; my first files `d8391322…585e`, `5410265a…cdb`, `9bab79fd…911b`. The review's exact text is used wherever it gives it.

### 10.1 Ruling 0, point by point

1. **Deliverable 11's broker half** stays here (deliverable 6). Worker ruling 2 for T94j, point 1, now says so to T94j's worker. Note 5.1 cites it.
2. **The verifier's guard** is recorded once. Deliverable 7 already cites T94j's record if it exists. Ledger lines § 6 now gives the exact drops if T94j recorded it: note 5.1's two phrases, note 6.6, and § 3's two mentions.
3. **The third-refusal cases** are named here (deliverable 7, citing worker ruling 2 for T94j, point 2).
4. **REC.2:** the readings go as a dated note on T94j's REC.2 row, re-pointed to its id at the pre-review revision (contract deliverable 11; ledger lines § 3).
5. **The cuts** go to T94o, in order (contract Notes; ledger lines § 8).
6. **§ 5.7's notes** all stay: review 1 checked all eleven, and each names T94j for a moved item, with no landed note naming T94j.1. § 2 and § 3 count sixteen noted contracts.
7. **`sdk`'s version:** the contract names the likely member, deliverable 5's oracle placement on `ComposedRunRequest`, as a pre-1.0 major for START (deliverable 10).
8. **The boundary notes** 6.4 to 6.6 each add what no landed note says (D-T82-4's "through T94j's `mint`", D-T70-8's "after T94j's decider", D-T94i-1's "for T94j's revision to consider"), so each stays.
9. **The four seams:**
   - the late-bound decider stands;
   - the admission's bindings stay inside `sdk`'s admission binding, and the stop rule names an `egress`, `authority` or `keystore` change;
   - the composed-resume egress case goes to T94n with D-T94f-2;
   - the ADR states how `record` gets its context.
10. **The tooling fact** is recorded in § 8 and here.

### 10.2 Review 1, finding by finding

1. **Stage B for an egress approval** (blocking). Taken as the review words it, in deliverable 2's push bullet.
   - A new bullet before it gives the evidence: the kernel waits only on a proposed call's ask (`kernel.ts:1976–1993`), an egress ask comes from a dispatched call (`client.ts:134–136`), and `wake` is `composed-engine.ts:352`, over `onCommit` (:345).
   - A second `continue` for one resolution is answered as committed (`continuation.ts:604–607`). So this ticket's call and T94j's site cannot both mint.
   - The case is in deliverable 2's tests and AC1. The stop rule's seam 1 names a `kernel` or `authority` change. The size adds about 50.
2. **Load** (blocking). Worker ruling 2 for T94j and ruling 0 for T94j.1 are added after T94j's plan check, with ruling 1 for T94j.1 and review 1. The Goal's sentence and the REC.2 row's citation take the review's text.
3. **Ruling 0's other lines.** Each replacement is taken as given:
   - the `sdk` member;
   - the `keystore` stop;
   - T94n for the resumed case;
   - T94j's REC.2 row in § 3;
   - sixteen contracts;
   - the verifier-guard drops, written as exact replacements so the sentences still read.
4. **A command's credentials.** The review's sentence is appended to dispatch step 5 (`exportCredential`, `secrets.ts:479–505`; `mint`'s empty `env`, `client.ts:735`). The ADR names the source of the variables, or the C0 stand-in. AC10 and the REC.2 list carry it.
5. **The refusal count per dispatch.** The review's sentence is appended to deliverable 7 and § 8's T94m bullet, with the evidence. The broker keeps a placement's count and turn on the placement (`broker.ts:248–252, :358–370`), `revoke` deletes the placement (:1007–1012), and `load` re-creates it (:883–891).
   - One more fact from the same lines: a `load` on a placement still loaded keeps its first origin and token (:883–891), and versions only rise (:866–871).
   - So a skipped `revoke` mis-attributes the next dispatch's requests. Deliverable 3's step 7 says so, and the push bullet states the in-flight `load`'s rule.
6. **Notes landing twice.** The review's sentence is in ledger lines § 6.
7. **The later drafts' lines.** Each is named in § 8:
   - T94k: the "insert before T94k" lines;
   - T94l: :175, :430, :330 and :420;
   - T94m: :53, :201 and :219;
   - T94n: :46 and :351, with D-T94f-2 and the resumed egress case for T94n's START.

   The review's replacement for :204 is kept as "it joins D-T94f-2's cases there (ruling 0 for T94j.1, point 9)", inside the rewritten paragraph, without the comma the literal replacement would leave.
8. **The size** is re-sized at the band's middle (§ 10.4). The review's sentence is in the contract's "Against the read budget".
9. **Nits.**
   - The counter cites read :246.
   - The fold note is on dispatch step 3 (`gate.ts:500–515, :983`).
   - The `remembered` map is in deliverable 1's `point` bullet (`run-decide.ts:93–101`), with the ADR naming which point the decider takes.

### 10.3 What changed, by file

- **Contract:**
  - the Goal's sentence and Load's four records;
  - deliverable 1's `point` bullet;
  - deliverable 2's stage-B bullet, push and test;
  - deliverable 3's steps 3, 5 and 7, and the admission binding's scope;
  - deliverable 7's two bullets;
  - deliverable 10's `sdk` member and two stop-rule bullets;
  - deliverable 11's REC.2 list;
  - AC1 and AC10;
  - Notes: what T94j leaves, the points for the worker, the later inserts, and the size.
- **Ledger lines:**
  - the header;
  - § 2 and § 3, with sizes, counts, the own `continue` and the REC.2 row;
  - note 5.1, citing worker ruling 2 for T94j;
  - § 5's framing and § 5.7's status;
  - § 6's two framing paragraphs and the verifier-guard drops;
  - § 8's five bullets.

### 10.4 The size, at the band's middle

About 44 lines a case, with finding 1's case. The contract's Notes hold the detail.

| deliverable | lines | of which |
|---|---|---|
| 1, the decider | 180 | src 50, tests 130 (3 cases) |
| 2, the egress ask | 465 | `egress` 15 + 25; `sdk` src 120 (index 60, push 50, own `continue` 10); tests 265 (6 cases) + 40 (finding 1's case) |
| 3, `load`, `mint`, `revoke` | 425 | src 115, tests 310 (7 cases) |
| 4, the reflection | 95 | src 5, tests 90 (2 cases) |
| 5, strong verification | 420 | src 110, `sdk` tests 130 (3 cases), `tooling/test/` 180 |
| 6, the restart | 105 | src 15, tests 90 (a case and its mutant) |
| shared | 90 | support 60, moved assertions 15, export lists 10, the scan 5 |
| **total** | **about 1,780** | about 1,500 at 32 a case; about 2,100 at 58 |

**By file:**
- `egress` about 40;
- `sdk` `src/defaults/` about 425;
- `sdk`'s tests about 1,130;
- `tooling/test/` about 180.

**Against the read budget.** At the band's middle the kept scope passes the read budget of about 1,750, so the first plan-check cut is likely. The cuts to T94o stand in order:
1. strong verification, about 420, which leaves about 1,360;
2. the reflection's composed cases, about 95, which leaves about 1,265.

### 10.5 The validator dry run, and the lengths

**The copy.**
- A fresh `mktemp -d "<scratch>/X.XXXXXX"` copy from `git -C /Users/stevenvitali/Heniochos archive 3f24ad2`, with every draft applied at 2026-12-01T23:03:48Z, placeholders filled as in § 8.
- What was applied:
  - the contract, the chain row, the Plan extensions line, the PHASE LOG line and the CURRENT STATE edit;
  - all § 5 notes: 5.1 to 5.5 and § 5.7's eleven;
  - all six § 6 notes.

  That is 22 notes. The apply script was `python3 -I -B`.

**The run:**
- one run, in the foreground, `--json` into scratch, with TMPDIR and the `mktemp` PATH shim inside the scratch directory;
- the shim's self-test printed paths inside it, creating nothing;
- the run left 17 files in the scratch tmpdir and none elsewhere.

**Result: 0 violations, 61 warnings, exit 0.**
- All 59 accepted lines are present, and none is missing.
- The new `reqindex` line for 095j_T94j.1 matches ledger lines § 7 exactly.
- The `nextTicket` warning ("not the lowest chain row that has not landed ('T94j')") comes only from T94j being unlanded at 3f24ad2.

**The lengths,** filled, without the newline:

| line | bytes |
|---|---|
| the PHASE LOG line | 1,584, under 2,048 |
| the Plan extensions line | 3,086 |
| the chain row | 1,122 |
| notes 5.1 to 5.5 | 1,757, 659, 921, 722 and 689 |
| DEFERRALS notes 6.1 to 6.6 | 737, 581, 433, 443, 396 and 602 |

No DEFERRALS note holds a `|`. The scratch directory is deleted at the end of the run.

### 10.6 Points not applied as written

- **Review 1, finding 7, ledger lines :204.** The literal replacement would leave "cases, there"; the paragraph is rewritten for finding 7's T94n point, with the review's words kept.
- **Review 1, finding 3, the 5.1 drops.** A literal drop of "and D-T94i-1" would leave "D-T59-5, D-T89a-4;". § 6 gives the drops as exact replacements instead, with the same effect.

## 11. Revision 2: the pre-review revision at T94j's close (the coordinator's ruling 2 for T94j.1)

From 2026-12-02T00:57:13Z, reading at a3d72e2 (T94j's close on `stevenvitali/heniochos-spec1-t94j`, base 3f24ad2).
- **Re-hashed before reading:** ruling 2 for T94j.1, `dee61d4b…0789`. Worker ruling 2 for T94j was read at revision 1 and matched `1eb736d8…b39`.
- **What I read at a3d72e2:**
  - ADR-316 and ADR-317 in full;
  - `git diff --stat` and `--numstat 3f24ad2 a3d72e2`, and the `sdk` diffs of `run-tools.ts`, `composed-run.ts`, `run-decide.ts`, `run-use.ts`, `run-waits.ts` and `run-approvals.ts`;
  - T94j's close notes on DEFERRALS, and D-T94j-1 and D-T94j-2;
  - `revalidate.ts:120–215`, `gate.ts:1300–1340` and `fold.ts:50–131`, unchanged since 3f24ad2;
  - the manifest row and the ledger state.

### 11.1 Point 1: the citations

Every `packages/sdk/` file:line in the contract, the ledger lines and § 12 is re-read at a3d72e2. `run-broker.ts`, `eval-scorer.ts` and every other package are unchanged by T94j's diff, so their citations stand.

What moved:

| file | moved citations |
|---|---|
| `composed-run.ts` | the broker's connection :303; `buildRun` :398; the late bindings :454–455; `runDecisions` :511; the exec handle :551; `validatorExec` and `validatorGate` :604–628; `handOver` :798 |
| `run-tools.ts` | the counter :287 and :325; the adapter :335–488; `seams` and the executor :509–528; `nested` :643–665 |
| `run-admission.ts` | the one placement, now :194 |
| `run-approvals.ts` | `RunContext` :68 |

### 11.2 Point 2: T94j's forms, named

Every "the form T94j's ADR gives" is replaced by the landed form, with its ADR decision and file:line at a3d72e2.

**The decide path (F1; ADR-316 decision 1).**
- `decidePath` (`composed-run.ts:1134–1156`) calls the plane's `begin` (`run-tools.ts:624–641`). The gate decides the call once and commits its intent with that decision, and the proposal's `effect` becomes the gate's (:637).
- The adapter continues the begun ticket (:343–356). `load` and `mint` key on that ticket's ordinal (`run-tools.ts:343, :415`), or the validator's `permit.effect` (`composed-run.ts:623`).

**The requirements capture and the index (ADR-316 decision 2; ADR-317 decisions 1 and 6).**
- `runDecisions`' wrapping `decide` captures an ask's requirements through the run's content writer, keyed by the effect and its argument digest (`run-decide.ts:90–94, :139–146`; the capture input at `composed-run.ts:521`).
- The point no longer remembers decisions (the review-1 nit on `remembered` is moot).
- The index is `presentedAt` (`composed-run.ts:1160–1162`): the plane's in-process map (`run-tools.ts:292, :642`), else `foldBegun` (:1163–1209). The mediator, the continuation, the waits, the uses and `resumeApprovals` read it.
- **A finding.** `foldBegun` keys each decision's origin by its effect's ordinal (:1177–1178), and folds every request against that ordinal's intent (:1189–1207). An egress ask recorded on a tool's ordinal would fold as the tool's arguments under the egress requirements, with origin `egress`. So the egress step extends `foldBegun` as well as `presentedAt`.
  - This is an extension for decisions T94j never produced: no decider was bound. A tool's ask folds as before. It is not a stop.

**Stage B's site and its seal (ADR-317 decisions 2 and 3; F5).**
- B runs only in the waits' revalidator, when it first permits a waited call under its approved answer (`run-waits.ts:101–115`, `issue` :109–110; `run-use.ts:78–96`).
- ADR-317's Alternatives reject "B at the answer's commit" for a tool call.
- The kernel waits only in `awaited` (`kernel.ts:1976–1993`), and an egress ask has no waited call.
- **So T94j's site is not reached for an egress approval, and this ticket's own call is needed** (review 1, finding 1).
- It goes through the run's one continuation, whose `current` is the sealed context naming `RunAuthority.bound` (`run-approvals.ts:218–240`), so it passes the same seal.
- `issue` keeps a tool use's key by ordinal (`run-use.ts:63, :93`). The ADR says whether the egress call goes through it.

**Stage C, the marker and the latest authorization (ADR-317 decision 2; ADR-316 decision 6; F4).**
- The adapter's `send` dispatches through `runUse.use` with stage C's hook and the re-check (`run-tools.ts:384–421`; `run-use.ts:148–197`). C and the marker are one group (`gate.ts:663–705`).
- The command's request passes the per-call handle (`run-tools.ts:490–508`) to `runExec`, which stamps the latest authorization (`composed-run.ts:588–603`).
- **The order:**
  1. the decide path's begin;
  2. `prepare`'s reads;
  3. stage C and the marker;
  4. `load`;
  5. `mint`;
  6. the command, with its latest authorization and the credentials;
  7. the settle;
  8. `revoke`.

**A deny after the effect began, and the no-route deny (F2; ADR-316 decisions 3 and 4).**
- A tool's later deny is answered through `gate.answer` (`run-waits.ts:78–100`).
- With no channel, `suspend` has the run's revalidator settle the approval's system denial and the gate answer the call (`run-waits.ts:124–155`).
- **An egress ask takes the same revalidator's system denial,** after its request commits in `record` and before the verdict. The revalidator checks the presented effect's ordinal and argument digest (`revalidate.ts:146–155`), so it needs the index's egress step, and re-decides now (:213–215).
- The broker still answers 403 `approval_required` with the id, since the decider maps an `ask` decision to that verdict (`client.ts:134–136`).
- No `gate.answer` is needed: the origin's effect has dispatched. At a resume, `waits.answer` on a settled origin returns `not_pending_approval`, which it tolerates (`run-waits.ts:97`; `gate.ts:1327–1328`).

**`resumeApprovals` and the resume fold (ADR-317 decision 6).** The binding (`composed-run.ts:1064–1091`) runs `foldBegun`, then `resumeApprovals` over the index, and answers each denied call through the gate. It counts every approval still pending (:1090), an egress one among them (§ 8 for T94n).

**No stop.** Every form serves a deliverable here inside `sdk`'s `src/defaults/`, without changing T94j's landed behaviour for a tool call and without an `authority`, `effects`, `kernel` or `contracts` change.

**One more fact, from the effects fold.** An egress request folds onto its origin's effect record (`fold.ts:85–103`). After that effect's marker its state is unchanged, since markers rule before the approval flag (`fold.ts:127–130`). The ADR names whether `record`'s drafts carry the origin as their effect scope.

### 11.3 Point 3: D-T94j-1

| case | depends on | where it goes |
|---|---|---|
| deliverable 5's restart case | F6. A resumed run stopped before its first placement is refused `enforcement_unavailable` at its first command-path call, and one with a placement cannot be re-attached (ADR-316 decision 9; ADR-311 decision 12). So no resumed dispatch can run: no load, mint, revoke or miss. | T94n, beside F6. Note 6.6 on D-T94j-1. The binding stays here (AC3, engineered). |
| the composed-resume egress case | D-T94f-2's re-attach, and F7 if it resumes attended | T94n, already there by ruling 0 for T94j.1, point 9 |
| the index-level case for a pending egress approval | none: it folds a store's records over the run's reader, with no takeover and no answer | stays here |
| the tool-and-egress-on-one-ordinal case | none: a fresh, channelled run, as T94j's `composed-stages` cases are | stays here |
| the no-channel case | none | stays here |
| the approved-egress-ask case | none | stays here |

No case here depends on F3, which bears on `gate.answer`'s binding for a pending effect. An egress ask's origin is never pending.

### 11.4 Point 4: strong verification moved; the rename and renumbering

- **The file** is `095j_T94j.1__broker-run-time-gates.md`, retitled as ruled. The old file is removed from the output directory.
- **Moved to T94o:**
  - deliverable 5, with AC3, T100's note, the `tooling/test/` case, the oracle member and its ADR;
  - REQ-KRN-628 and REQ-KRN-629, which the index maps to T89.

  They are in § 12.
- **Renumbered:**

| was | now |
|---|---|
| deliverables 6, 7, 8, 9, 10 and 11 | deliverables 5, 6, 7, 8, 9 and 10 |
| deliverable 7's verifier-guard bullet | a one-line pointer to ADR-316 decision 8 |
| AC4 to AC11 | AC3 to AC10 |
| the old AC3 | T94o's |
| two ADRs | one, ADR-318 |

- **Deliverable 5, the restart** (AC3), is now binding-only here, at layer engineered, with its case in T94n.
- **The seam** drops `tooling/test/`, and host safety drops the real-`sandbox-exec` clause.
- **The `sdk` member** (ruling 0, point 7). With the oracle gone, no exported interface is expected to change: the decider, the wrapper and the index are internal, and `sdk/src/index.ts` exports only `ComposedToolPlane`'s type among these modules (:100). So `sdk` moves from 0.9.0 as the gate sizes it.

### 11.5 Point 4: the size, against T94j's measured lines

**T94j's numstat in `packages/sdk`:** 2,203 changed lines.
- **`src`, 1,125:** `run-use.ts` 199, `run-waits.ts` 200, `composed-run.ts` 277, `run-tools.ts` 220, `run-approvals.ts` 131, `run-decide.ts` 80, the rest 26. Its plan check had about 500 for that half, so it ran about 2.2 times.
- **tests, 1,070:** support 279 (its plan had 110), and 17 new cases in 6 files (`composed-approvals` 6, `composed-mediator` 4, `composed-resume-approvals` 2, `composed-stages` 2, `engine-approvals` 1, `run-decide` 2), about 46 lines a case beyond support. Its plan had about 925 plus 110.
- **The API report and `package.json`,** 8.

**So this ticket's `src` is sized per item from T94j's landed binding modules, its tests at 46 lines a case, and its support at about 150.**

| deliverable | lines | of which |
|---|---|---|
| 1, the decider | 220 | `src` 80, 3 cases 140 |
| 2, the egress ask | 615 | `egress` 25 + 25; `sdk` `src` 195 (index and fold 70, push 60, own `continue` 40, no-route denial 25); 8 cases 370 |
| 3, `load`, `mint`, `revoke` | 495 | `src` 175 (wrapper 110, validator site 20, admission bindings 45); 7 cases 320 |
| 4, the reflection | 95 | `src` 5; 2 cases 90 |
| 5, the restart | 15 | `src` only; its case is T94n's |
| shared | 180 | support 150, moved assertions 15, export lists 10, the scan 5 |
| **total** | **about 1,620** | about 1,400 to 1,900 |

**By file:**
- `egress` about 50;
- `sdk` `src/defaults/` about 480;
- `sdk`'s tests about 1,090;
- `tooling/test/` 0.

**The remaining plan-check cut,** to T94o: deliverable 4's composed cases, about 95, which leaves about 1,525. There is no further cut: deliverables 1 to 3 are T94k's and T94l's base.

### 11.6 Point 5: the records

- **ADR-318** is the next free number at a3d72e2 (`docs/adr/` holds no ADR-318).
- **The verifier's guard** is ADR-316 decision 8's, and T94j noted D-T94i-1 (2026-12-02). So the conditional replacements are applied:
  - note 5.1 drops the guard and D-T94i-1;
  - note 6.6 on D-T94i-1 is dropped;
  - § 3's two mentions go.
- **REC.2:** note 6.7 on D-T94j-2 routes this ticket's readings there, and the contract's deliverable 10 names D-T94j-2.
- **Notes 6.1 to 6.3,** trimmed against T94j's close notes:
  - 6.1 keeps the insert, its row, the T94o move and the T94n restart case;
  - 6.2 is dropped, since nothing is left;
  - 6.3 says the move on to T94o.
- **Notes 6.4 and 6.5** stay. T94j noted neither D-T82-4 nor D-T70-8, and their landed text still names T94j.
- **Note 6.6 on D-T94j-1** is new (point 3).
- **§ 5.7 and notes 5.1 to 5.5:**
  - note 5.4 on T100 names T94o;
  - note 5.1 sends deliverable 10 on to T94o;
  - § 5.7's table gains T94o items and lines for T94, T94c, T94d, T94f and T94i, each line classified by reading it at a3d72e2.
- **The chain row** goes after line 197. The PHASE LOG names base a3d72e2 and chainTip `stevenvitali/heniochos-spec1-t94j`. The CURRENT STATE edit takes `nextTicket` from T95 to T94j.1.

### 11.7 Point 6: § 8

The strong-verification lines now read T94o: T94k :39 and :296; T94m :242 and :377; T94n :149, :163 and :351.

T94n :228 reads T94j.1 for the decider, `mint` and `revoke`. Revision 1 said ":228 reads T94j.1 for strong verification", but :228 names no strong verification, so that is corrected.

**A new seam for T94k :195.** It admits its MCP placement "as T94j admits the oracle's own placement". The oracle now lands in T94o, after T94k, so T94k's MCP placement is the first second placement in `runAdmission` (`run-admission.ts:194`), and T94o's oracle follows T94k's form. § 8 says so to both drafters.

### 11.8 Point 7: the validator dry run, and the lengths

**The copy.**
- A fresh `mktemp -d "<scratch>/X.XXXXXX"` copy from `git -C /Users/stevenvitali/Heniochos archive a3d72e2`.
- What was applied:
  - the renamed contract;
  - the chain row after line 197;
  - the Plan extensions line;
  - the PHASE LOG line, with the CURRENT STATE edit;
  - notes 5.1 to 5.5 and § 5.7's eleven, with their T94o sentences;
  - notes 6.1 and 6.3 to 6.7: six notes, 6.2 being dropped.

  That is 22 notes in all. The apply script was `python3 -I -B`.
- **The run:** one, in the foreground, with `--json`, TMPDIR and the `mktemp` PATH shim inside the scratch directory.
- **Result:** exit 0, 0 violations, 60 warnings. All 59 accepted lines are present, none missing. The one new line is `~ reqindex: ticket 095j_T94j.1__broker-run-time-gates.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, exactly as ledger lines § 7 gives it. There is no `nextTicket` warning, since T94j's BUILD_INDEX row is in at a3d72e2. The run left 17 files in the scratch tmpdir and none elsewhere. The scratch directory is deleted after.
- **The lengths,** filled (`<date>` the day, or 2026-12-02T01:10:59Z for the Plan extensions line's first; `<rounds>` two), without the newline:

| line | bytes |
|---|---|
| the PHASE LOG line | 1,589, under 2,048 |
| the Plan extensions line | 3,395 |
| the chain row | 1,049 |
| notes 5.1 to 5.5 | 2,046, 644, 906, 726 and 674 |
| notes 6.1 and 6.3 to 6.7 | 694, 426, 443, 396, 617 and 775 |

  No DEFERRALS note holds a `|`.
- After the run, § 5.7's template closing sentence was changed from "T94j keeps the approval flows." to "The approval flows stay T94j's.", a wording change of the same shape that the validator does not parse.

**A host-safety disclosure.** While keeping a copy of the old contract for § 12, one `cp` wrote `old-contract-r2.md` (63,312 bytes) to the scratchpad root, which START forbids. Within the same minute it was moved into `<scratch>/T94j.1-draft/` (moved by 2026-12-02T01:06:45Z), and it goes with that directory's deletion. Nothing else was written outside the two allowed directories.

## 12. For T94o: strong verification

The coordinator's ruling 2 for T94j.1, point 4, moved this from T94j.1 at its insert. It is T94j's committed deliverable 10, with review 1 for T94j.1 applied and its citations re-read at a3d72e2, for the coordinator to carry into T94o's START. T94o is `sdk` and `tooling/test/` only, and this fits it.

### 12.1 The deliverable (as review 1 left it, re-cited at a3d72e2)

**Strong verification** (D-T89a-4's T94 half; ADR-286; REQ-KRN-628, REQ-KRN-629). It is T94j's deliverable 10, by the coordinator's ruling 2 for T94f, point 1, worker ruling 1 for T94j, point 1, and ruling 2 for T94j.1, point 4.
- **The oracle's own placement.** When the run's test command declares `oracleFiles`, the run's admission carries a second `exec` placement, the oracle's, beside the subject's. `runAdmission` admits one placement at a3d72e2 (`run-admission.ts:194`; ADR-301 decision 5). T94k's MCP placement is the first second placement before T94o (T94k's draft :195), so the oracle follows its form.
  - The protected entries are denied by a forbid layer of the same form as T94i's eval-subject layer: an `fs.write` forbid over every entry, in both profiles (the coordinator's ruling 0 for T94i, point 4; ADR-313 decision 13).
  - The oracle's root is the handles' writable workspace (D-T89a-4), in T89a's pattern (`tooling/test/verify-protected.test.mjs:1–13`).
  - The validator's `exec` is the oracle placement's handle, not the subject's (`validatorExec`, `composed-run.ts:604–616`). T94j.1's per-dispatch wrapper mints for the oracle's placement at its command, under that placement's own id (`macos/environment.ts:75–82`).
- **`protection`** (`test-command.ts:156`) answers the two admissions' view (`ProtectionView`, `protect.ts:42–45`): each placement's id, admitted profile and probe report, and the backend's capability record.
- **`capture`** is keyed in the run's erasure scope, and `custody` (`test-command.ts:118`) is declared as that scope.
- **An eval subject.** By the coordinator's ruling 1 for T94i, point 3, an eval subject's in-loop `tests-pass` runs the case's `tests.command`, so this protection covers the subject's runs of that command.
- **The `sdk` tests:**
  - the view is the two admissions';
  - an oracle bound to the subject's handle is refused `oracle_unprotected`, with nothing started, and so is a subject profile that does not deny the entries (D-T89a-4's how-to-verify);
  - the captures are keyed in the run's scope.
- **The case on real `sandbox-exec`,** in `tooling/test/`, in T89a's pattern, over T94d's real-backend harness (`tooling/test/sdk-composed-macos.test.mjs`; ADR-303 decision 4):
  - the subject's edit of the protected test is refused;
  - the oracle's placement demonstrates a good patch and refutes a bad one;
  - an unprotected oracle refuses `oracle_unprotected` with nothing started.

  No process outlives the case.
- **The note it owes:** T100's fixture note, D-T89a-4's T100 half (T94j.1's ledger lines 5.4).

### 12.2 Its AC (T94j.1's AC3 as review 1 left it)

- The run's admission carries the oracle's placement, with the forbid layer in both profiles, and `protection` answers the two admissions' view.
- An oracle on the subject's handle, or a subject profile without the denial, is refused `oracle_unprotected`, and the captures are keyed in the run's scope.
- On real `sandbox-exec`, the subject's edit is refused, the oracle demonstrates a good patch and refutes a bad one, and an unprotected oracle starts nothing.

*(deterministic · layer: fixture-verified)*

The gate AC adds the real-`sandbox-exec` case's time on each Node line to the PR's size record.

### 12.3 Its ADR (T94j.1's second ADR as review 1 left it): strong verification on the composed run

It records:
- the oracle's placement in the admission, amending ADR-301 decision 5's one-placement admission, after T94k's MCP placement;
- the forbid layer of T94i's form;
- the protection view's sources;
- `capture`'s scope and `custody`;
- the real case's harness.

It notes its items' rulings, and marks each point where the spec or K1 is silent for REC.2.

### 12.4 Its seam, stop clauses and the oracle member

- **It changes:**
  - `sdk`'s `src/defaults/` and its tests: `runAdmission`'s second placement, the validator's handle, `protection`, `capture` and `custody`;
  - `tooling/test/`: the real case.
- **The oracle member.** The oracle's placement on `ComposedRunRequest` (an exported interface, `composed-run.ts:150` at a3d72e2), or its id and root derived with no member. A member sizes `sdk` `signature-changed`, a pre-1.0 major the coordinator approves at T94o's START against `sdk`'s version then. Its ADR names the placement's id and root source.
- **Stop clauses:**
  - the oracle's placement cannot join the run's admission through `runAdmission`, in T94k's second-placement form or its own;
  - the validator cannot take the oracle's handle;
  - the protection view cannot be answered from the two admissions;
  - any change outside `sdk` and `tooling/test/`.
- **Host safety:** real `sandbox-exec` runs only in `tooling/test/`, in T89a's pattern, over the built packages. A child is killed only by the test that started it.

### 12.5 Its records and its Load

- **D-T89a-4:** its T94 half met at T94o, its T100 half T100's. The insert note on D-T89a-4 (T94j.1's ledger lines 6.3) and T100's note (5.4) already name T94o.
- **Bound, not stamped:** REQ-KRN-628 and REQ-KRN-629 (T89; spec:2892–2893). The REQ index does not change. LV-01 (T101), whose G0-01t runs strong verification, runs over it.
- **Load:**
  - ruling 2 for T94f, point 1;
  - the coordinator's ruling 0 for T94i, point 4, and ruling 1, point 3, by the SHA256s T94j's Load gives;
  - T94j's committed contract, deliverable 10 and AC7;
  - T94i's contract, Notes "D-T89a-4 and the order";
  - ADR-286, ADR-301 decision 5, ADR-303 decision 4 and ADR-313 decision 13;
  - `verify/src/test-command.ts` (:116–118, :145–157) and `protect.ts` (:30–45);
  - `tooling/test/verify-protected.test.mjs`, `verify-run.mjs` and `sdk-composed-macos.test.mjs`;
  - the chain notes' "The protected oracle…" (T89a) section;
  - D-T89a-4 in full.

### 12.6 Its size

At T94j's measured rates:

| item | lines |
|---|---|
| `sdk` `src` | about 110 (`runAdmission`'s second placement, the validator's oracle handle, `protection`, `capture` and `custody`) |
| `sdk` tests | about 140 (3 cases at 46) |
| `tooling/test/` | about 180 |
| **total** | **about 430** |

If T94j.1's plan check takes its reflection cut, about 95 more follow it.
