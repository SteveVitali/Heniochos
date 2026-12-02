# T94l.1 — drafter's notes

Drafted from 2026-12-02T14:13:22Z by the T94l.1 insert drafter (Claude Code, claude-opus-5-5, xhigh), under the coordinator's START `docs/planning/work/_coordinator/2026-12-02-T94l.1-drafter-start.txt` (SHA256 `5e87b8d8…3c98`), and, from 2026-12-02T14:30Z, the coordinator's note applying its ruling 3 for T94l (§ 3). The repository was read only at 7ec430fe, through `git show`, `ls-tree` and `grep`. Nothing outside `inserts/T94l.1/` (less `from-T94l/`) and my scratch directory was written.

## 1. Inputs, re-hashed

Each was re-hashed before it was read, and each equalled the START's or the coordinator's figure:
- the START `5e87b8d8…3c98`;
- T94l's ledger lines `639061e2…9883`, contract `04b411dc…929e` (also pinned as `from-T94l/095l_T94l__round-3-draft.md`), notes `c6bc2f3f…7e7e`, review 1 `10ca5c04…34ea`;
- the round-2 draft `1f5d62b0…f518`;
- rulings 0 `87b74028…dc1`, 1 `c9e0e9f3…d315`, 2 `b9c1e919…caf8` and 3 `6a2c833c…c5bb3` for T94l, and T94l's review 2 `f1dfb1bc…c6b6`;
- for seams only, T94m's draft `d794ef01…441f` and T94n's draft `f8eecd54…4fea`;
- the chain notes `86981369…bdce3`;
- the accepted warnings `bf116fb6…3da` (65 lines).

The spec at 7ec430fe hashes to the manifest's pin, `116c9cc4…fb36`.

## 2. Choices

1. **The hook is the recorder's `requested`, through `RunContextPlane.bind`.** `bind` is synchronous and only moves the held chunks (`run-context.ts:212–224`), and `invariant` calls it too (:390–391). `requested` is the one point that knows the request's stored body (`run-model.ts:265–278`) and runs before `model.call.requested` commits and before the pull that dispatches the request (`kernel.ts:1388–1395`; ADR-310 decision 5). So the binding runs there, once per call and attempt, awaited, and `invariant` keeps holding chunks only. `named` and the plane are internal, so no `sdk` export moves.
2. **"A request whose flow facts would forbid it."** At C0 labels are recorded, never enforced (`flow.ts:1–17`). The request is forbidden when its context fact cannot be bound: a forged input, a refused seal, a failed commit or no holdings. A refused `requested` ends the run `model.record_refused` before dispatch (`kernel.ts:1390–1393`), so the security case is "never sent", with the send-first mutant.
3. **Once per ref, and the prior chain.** Each request binds only segment refs it has not bound, and `context` joins them with the previous context fact as `prior`. That keeps each context's inputs to the new refs, under `FLOW_LIMITS.inputs` (32) in the usual case. A wider join composes through intermediate derivations, which the ADR names.
4. **The rebind sits in `finish`,** after T94k.2's skills rebuild, for the same reason ADR-322 decision 18 gives: the rebind captures and commits, and the rebind's port refuses every capture.
5. **Secret use.** The factory reads the binding before it decides, since the effect must carry the scope. The secret's name, destination and exposure come from an internal `RunBroker` member over the grants it reads at admission (`run-broker.ts:296–305`). A failed check withholds the binding (the START; T94l's brief), and a throwing check denies, as any fault does. I kept withholding, not denying, as settled; a reviewer may weigh a deny, which `egress.basis@1` would carry.
6. **No signal source at C0.** The composed secret-use check has no classifier, scrubber, hook or instruction feeding it, so I dropped round 2's "restriction signal denies" case (it re-tests T70's `restrictVerdict` through a fixture seam) and gave that slot to the fourth security case, no test-only grant in a production default. The ADR marks the absent source for REC.2.
7. **The stage-B case** asserts `foldPresented`'s rebuild equals the decided effect, since the in-process index answers the decider's own effect (`composed-run.ts:1536–1537`). A resumed egress approval is T94n's (ADR-318, Consequences; D-T94j-1).
8. **The disclosure gate** (ruling 3 for T94l). It is T94l's deliverable 3, re-stated here firmly, with review 2's finding 3 (R4) applied: a held run's account never gets a second meter, and the rebuilt meter's key is zero-filled. Finding 4 (R5) is the move itself: the gate comes with T94l's deliverable 1's first, third and fifth cases and deliverable 4's later-erasure case, and T94l's interim refusal is replaced. I added one case for R4's behaviour, since it is new and must fail without its code.
9. **The census entries.** No seam and no component is added, but the census's registered entries need production call sites (`census.mjs:57–99`), and `EGRESS_BUILD` stops naming `createEgressDecider`. So its entry is re-pointed, and the new part entries are registered in T94k.3's form.

## 3. The coordinator's note under ruling 3 for T94l

Applied as it reads:
- the disclosure gate is a firm deliverable (5), with the four moved plaintext cases and review 2's findings 3 and 4;
- it is sized, and the middle is under about 1,750, so no cut is taken; my own conditional plan-check cuts are named in order (§ 6);
- the note on landed contracts routing D-T70-8's decider path is drafted in T94h's note-of-2026-12-02 form (ledger lines § 5.4).

**The note's reach.** L:R3 lists T94e :120, :359; T94h :283; T94j :404, :565, :650; T94j.1 :178, :322, :424, :488; and T94k.1 :417. My START adds "any other committed line naming T94l for flow facts or secret use". So § 5.4 also covers T94 :117 (T94h's note of 2026-12-01), T94g.1 :335 and :391, T94h :38, :92 and :462, T94j :71 and :165, T94j.1 :32, :151, :170 and :283, T94k :326 and T94k.2 :363. Each contract takes one note naming all its lines.

## 4. The seams

- **T94l (directly before).** The check's `releases` is T94l's release authority; the gate sits in T94l's `ReleasePort` adapter and replaces its interim refusal; T94l's export reservation (review 2's R3) is made within the adapter's `decide`, before the gate's reservation before `open`, so the two do not collide. All names are T94l's ADR's. T94l's committed notes section, "For T94l.1: the disclosure gate and the plaintext cases", is the moved text; I read it as the round-3 draft's deliverables 1, 3 and 4 (pinned `04b411dc…`).
- **T94k.3 (census).** No `RunEnv` seam: the flow binding rides `KernelDeps.calls`' recorder; the decider rides the broker client (ADR-318 decision 1); the gate is the engine plane's. The census broker is a stand-in that consults no decider, and no export runs on a census run, so only the flow binding adds census work. T94k.3 has not landed at 7ec430fe; its registered entries and caps are cited from its contract (:124–138, :193).
- **T94j.1.** `EGRESS_BUILD` is the one replacement point (ADR-318 decision 2); `foldPresented` rebuilds through it (`run-egress.ts:182–195, :231–238`). T94j.1's tunnel cases decide unchanged, since a miss naming no binding decides as `createEgressDecider` does.
- **T94k.2.** `finish`'s rebuild comes first; the rebind follows it, before the first request.
- **T94k and T94k.2's labels.** Instruction labels are children of the stored set (ADR-319 decision 5); skill deliveries are `untrusted` `skill_loaded` content (ADR-322 decision 10).
- **T94k.1 and the script insert.** No MCP or script egress reaches the decider at C0 (ADR-321 decisions 8 and 14; ADR-322 decision 17).
- **T94m.** The decider's new denies and asks, and a withheld binding's `placeholder_misplaced`, are counted refusals (`broker.ts:357–370`). The lease gate binds into the connection's deps (`run-broker.ts:178–204`), which T94l.1 does not touch.
- **T94n.** Revision 2's stored segments keep the refs the facts are keyed by; the resumed egress case reads the rebound facts; the reconnection joins `finish`.
- **T94o.** The docs page, the closes, and the second conditional cut.

## 5. The row-by-row binding table

| row and clause | what it asks | the seam here | evidence at 7ec430fe |
|---|---|---|---|
| D-T70-8, flow-fact clause | `createFlowFacts` over the run's sink, a label store sealed through custody, and the store's generations | deliverable 1's binder in `buildRun`, its sink over the handed writer | `flow.ts:91–105, :293`; `composed-run.ts:1624–1631`; `kernel.ts:234–243`; ADR-311 decision 4 |
| D-T70-8, segment clause | the assembled segments mapped to bound facts, so `context` covers each request | the recorder's `requested` through `RunContextPlane.bind`, once per ref | `run-context.ts:139–152, :210–224`; `run-model.ts:254–278`; `kernel.ts:1388–1395`; `assemble.ts:131–134`; `vocabulary.ts:409–443` |
| D-T70-8, disclosure clause | `createDisclosureGate` before `open` (REQ-SEC-716) | T94l's adapter; the owning run's meter, or a held run's own through `StartedRun` | `lease.ts:423–515`; `content.ts:232–248`; `composed-run.ts:294–299`; ADR-305 decisions 1 to 3 |
| D-T70-8, decider-path clause | `checkSecretUse` from the egress decider's path for a credentialed route | two `egress` exports at `EGRESS_BUILD`; one `RunBroker` member | `client.ts:82–166`; `broker.ts:532–580`; `secret.ts:20–96`; `scopes.ts:704, :780–801`; `decide.ts:248–261`; `run-egress.ts:42, :163–169, :182–195`; `run-broker.ts:296–305, :356–363` |
| D-T70-8, rebind clause | the run's facts rebound from their durable records after a restart | the resumer port's `finish` | `composed-run.ts:1327–1360`; `flow.ts:294, :297–310, :377–405, :438–458`; ADR-240 Consequences; ADR-322 decision 18 |
| D-T70-8, release clause | `createContentRelease` | T94l's | T94l's contract, deliverable 1 |
| D-T70-8, T79's methods | `content.read` and `content.export` | met | the row's note of 2026-11-25 |
| D-T94-1 | each insert's items | a dated note at insert and at close | the row's notes to 2026-12-02 |
| REQ-SEC-447's trace | every injected credential traces to a `secret.use` grant | the decision record carrying the requirement; `credentialCensus` | spec:2176; `secrets.ts:507–531` |

**The four security cases,** each failing without its code:
1. a request whose facts are refused is never sent: deliverable 1's fourth case, with the send-first mutant;
2. a credentialed request without its `secret.use` grant never gets its binding: deliverable 3's second composed case, with the restored-decider mutant, and the third part case;
3. a check failure withholds, never relaxes: deliverable 3's third and fourth composed cases, with the skip mutant, and the second part case;
4. no test-only grant reaches a production default: deliverable 4's case, with its mutant.

## 6. The size, by file and by deliverable

Prices from the START: an `sdk` case about 46, a part's case about 40, source about 1.975 times its plan.

| file | plan | middle |
|---|---|---|
| `egress/src/client.ts`, `index.ts` | 37 | 73 |
| `egress/test/` (3 cases) | | 120 |
| `sdk/src/defaults/run-flow.ts` (new) | 80 | 158 |
| `run-context.ts`, `run-model.ts` | 8 | 16 |
| `run-egress.ts`, `run-broker.ts` | 26 | 51 |
| `run-disclosure.ts` (new) | 42 | 83 |
| `composed-run.ts`, `composed-engine.ts` | 24 | 47 |
| `sdk/test/` flow facts (4) | | 184 |
| `sdk/test/` rebind (2) | | 92 |
| `sdk/test/` secret use (5) | | 230 |
| `sdk/test/` production defaults (1) | | 46 |
| `sdk/test/` gate and plaintext export (8) | | 368 |
| `sdk/test/census.ts` | 5 | 10 |
| versions | 2 | 4 |
| **in all** | | **about 1,482** |

- **By deliverable:** 1, about 303; 2, about 171; 3, about 482; 4, about 46; 5, about 466; 6, about 10; shared, about 4.
- **Against the brief's figures:** flow facts about 475 (here 303 + 171 = 474); secret use about 530 (here 482 + 46 = 528, with the signal case traded for the production-defaults case); the gate with the plaintext cases about 400 (here 466, with review 2's R4: about 20 of source and one case).
- **The band:** about 1,093 (source at 1.75, cases at 30 and 33) to 1,789 (source at 2.2, cases at 58 and 46). T94k.2's 16% over its price gives about 1,720 on the middle. T94j.1's composed egress cases ran about 92 lines a case (`composed-egress.test.ts`, 369 lines, four cases), which would add about 230.
- **No cut before review.** The conditional plan-check cuts, in order: the rebind (about 170) to T94n; then the gate with the plaintext export (about 466) to T94o, `sdk`-only, with T94l's interim refusal staying until it lands.
- **The census's cost,** an estimate, not a measurement: a census run makes about four model requests and binds about 13 segment refs, so about 17 flow appends and 17 to 30 captures a run. The worker measures one cell before and after.

## 7. Points for the coordinator

1. **The size** is about 1,480 at the middle, against your figure of about 1,400. The difference is the fourth security case (about 46) and review 2's R4 (about 20 of source and one case). No cut is taken; the two conditional cuts are named in order.
2. **§ 5.4's reach** is wider than L:R3's list (§ 3 above). Drop any line T94l's revised insert already notes.
3. **D-T70-8's note (6.2)** records the insert, its form and its flip. If T94l's revised insert note already states the disclosure clause's move, mine does not repeat it: it says only that the clause is inserted here.
4. **T94l's names.** The gate, the four moved cases, the interim refusal's code and the release authority are cited by the names T94l's ADR gives. If T94l's committed notes section differs from the round-3 draft I read, the coordinator reconciles deliverable 5.
5. **T94k.3's census** has not landed. If its census registers neither `createEgressDecider` nor `egressEffect`, deliverable 6 only adds entries.
6. **No landed case** permits a credentialed miss without a `secret.use` grant: the stub's credentialed route permits, so it never reaches the decider (`broker-support.ts:64–83`). AC11 keeps the listing rule.
7. **A test seam** for a forged or stale request fact may be a `ComposedRunSeams` member, a pre-1.0 `sdk` major the START approves; a module-level case avoids it.
8. **The START's `egress` file list** names `decide.ts`, which `egress` does not have at 7ec430fe. The most-restrictive verdict is `authority/src/decide.ts:248–261`, which I read and cite.
9. **The placeholders** are `<date>`, `<base>`, `<chainTip>`, and `<rounds>` for the review count, as T94l's lines use.

No stop.

## 8. Host safety

My scratch directory, `…/scratchpad/T94l.1-draft/`, held my apply script, the filled PHASE LOG line, the warning lists and the validator copy, and it is deleted after this draft. Nothing was written to the scratchpad root or to `/tmp`. No build, test, install or network was run, and `.env`, `local-only-docs/` and the term list were not opened.

## 9. The validator dry run, and the lengths

**How it ran.** One copy, a `git archive 7ec430fe` extract made in `mktemp -d "<scratch>/T94l.1-draft/copy.XXXXXX"` at 36 GiB free. On it I added a stub T94l row (`| 95l | 095l_T94l__stub.md | …`, after T94k.3's, in the manifest's row form) and a stub contract that stamps nothing. Then I applied the drafts, filled at the clock's time, 2026-12-02T14:39:34Z:
- this contract and its row after the stub's;
- the `## Plan extensions` line;
- the PHASE LOG line, with base `7ec430f`, chain tip `stevenvitali/heniochos-spec1-t94l` and `two` rounds;
- the CURRENT STATE edit;
- the twelve amendment notes;
- notes 6.1 and 6.2, at the end of D-T94-1's and D-T70-8's status cells.

It ran once, in the foreground: `check-build-memory.sh <copy> --json <copy>/.tmp/report.json`, with `TMPDIR` and a `mktemp` shim inside the copy. Every validator temp file stayed there. The copy was deleted at 2026-12-02T14:41:16Z, and its deletion confirmed.

**The result:** exit 0, no violations, and 67 warnings. All 65 accepted lines were printed, plus two:
- this insert's `reqindex` line, the accepted line of ledger lines § 7, byte for byte;
- `nextTicket 'T94l.1' is not the lowest chain row that has not landed ('T94k.3'; …)`, from the unlanded rows.

No other warning appeared, and the stub added none.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,529 bytes as written, and 1,554 as filled. Both are under 2,048;
- the chain row: 1,267; the `## Plan extensions` line: 4,382 as written;
- notes 5.1 to 5.3: 1,169, 1,176 and 806;
- § 5.4's notes: T94 720, T94e 500, T94g.1 576, T94h 747, T94j 811, T94j.1 1,053, T94k 436, T94k.1 541, T94k.2 485;
- the DEFERRALS notes: 6.1 695 and 6.2 806, neither holding a `|`.

## 10. The revision under the coordinator's ruling 1 for T94l.1

Revised by 2026-12-02T15:08:40Z, at 7ec430fe. Sections 1 to 9 record the first draft; where its size (§ 6), points (§ 7) or lengths (§ 9) differ, this section stands.

### 10.1 Inputs, re-hashed

Each equalled its figure: ruling 1 for T94l.1 `e4563674…206f`; review 1 for T94l.1 `72b66d87…1882`; and the three files the review newly cites, T94l's ledger lines `d021b075…362e`, T94l's notes `3ee01425…a4dc` (§ 11, :371–428, read in full) and ruling 0 for T94l.1 `4ecaac6a…bc89`.

### 10.2 Each replacement

- **D1, D2:** applied as written. A failed check denies the miss `default_deny`, and the broker refuses it before `credentialPlan`. Ruling 1, point 1's word change ("withhold(s)" to "deny/denies") is applied in the composed cases, AC4, the invariant, note 5.1 and note 6.2. It is also applied where the same reading stood elsewhere: AC10's ADR list, Out of scope's T94m entry, the chain row, the `## Plan extensions` line, the PHASE LOG line and § 8's T94m note.
- **The deny case.** It is the integrity case: the upstream receives no part of the request, and the broker's `egress.request.decided` carries the deny. The skip mutant and a withhold mutant both fail it, since a withheld request is stripped and still dialled (review 1, finding 6). The flow case asserts the same reach.
- **D1's "the ADR records the check's failed predicates and code beside the permit's decision record."** I kept the text as written. No registered kind holds a secret-use verdict, and a new kind would be a `contracts` change outside this seam. So the ADR states where the predicates and code show, and the REC.2 row takes their durable record as a reading.
- **R1 to R16:** applied as written. R6's text replaced cut 1's interim in the size notes; R8 to R10 changed the Load and the cuts' sentence; R12 replaced the rebind's placement sentence; R13 the stage-B paragraph; R14 the census timing; R15 the gate's ADR list; R16 the `releases` input.
- **L:R1:** applied, modified. Its "the withheld binding" reads "the denied miss", to agree with D1 by ruling 1, point 1.
- **L:R2 to L:R5:** applied as written. § 8's figures follow the re-sized cuts (about 185 and 495).

### 10.3 The permitting route's gap (ruling 1, point 4)

Recorded where R2, R3 and L:R1 put it:
- in the contract, in the invariant, deliverable 3's gap paragraph, AC10, the REC.2 row and Out of scope, as the `egress` change the coordinator routes;
- in note 5.2, by L:R1;
- in note 6.3, a new dated note on D-T70-3, in the other notes' form, naming the gap and the routed change.

Beside the coordinator's insert note, deliverable 9 and AC9 ask the worker for a dated note on D-T70-3 at close, recording the decider's path checked at fixture. Drop it if the coordinator holds the insert note enough.

### 10.4 The size

About 1,570 at the middle (band about 1,180 to 1,880). The additions over the first draft are:
- the deny's reach, the withhold mutant and the narrowed route: about 30 of tests and 4 of source;
- R1's generations reader and R4's seeded table: about 14 of source;
- R5's checks: about 10;
- R7's delivered chunks and R15's settled reservation: about 15 of tests and 12 of source;
- R16: about 4.

By deliverable: 1 about 310; 2 about 185; 3 about 520; 4 about 45; 5 about 495; 6 about 10; shared about 5. The middle is under about 1,750, so cut 1 is not taken now (ruling 1, point 5). T94k.2's 16% on the middle gives about 1,820, past the budget, so the checkpoint before the rebind will likely decide cut 1 on measured figures, with R6's interim.

### 10.5 Points for the coordinator

1. **The size:** about 1,570 at the middle, under 1,750, so no cut is taken. With T94k.2's overrun it is about 1,820, so cut 1 (the rebind, about 185, to T94n, with R6's interim) is likely at the plan check.
2. **D1's record** of the check's predicates and code: as § 10.2 reads it, with no new kind and a REC.2 reading. If the coordinator wants a durable record now, it is a `contracts` change and a stop.
3. **L:R1** is applied with "the denied miss" for "the withheld binding".
4. **D-T70-3** takes the coordinator's insert note (6.3). Deliverable 9 also asks the worker for a close note; that one is optional.
5. **The routed `egress` change** is named in Out of scope as the coordinator's to route with the pre-live security work; nothing here depends on it.

No stop.

### 10.6 The dry run, and the lengths

**How it ran.** I recreated my scratch directory, then made one fresh `git archive 7ec430fe` copy in it with `mktemp -d`, at 36 GiB free. On the copy I added a stub T94l row and a stub contract that stamps nothing, then every draft, filled at the clock's time, 2026-12-02T15:07:47Z:
- this contract and its row;
- the `## Plan extensions` line;
- the PHASE LOG line;
- the CURRENT STATE edit;
- the twelve amendment notes;
- notes 6.1 to 6.3, at the end of the status cells of D-T94-1, D-T70-8 and D-T70-3.

It ran once, in the foreground, with `TMPDIR`, `--json` and a `mktemp` shim inside the copy. The copy was deleted at 2026-12-02T15:08:40Z, and its deletion confirmed.

**The result:** exit 0, no violations, and 67 warnings. All 65 accepted lines were printed, plus two:
- the `reqindex` line, byte-equal to ledger lines § 7;
- `nextTicket 'T94l.1' … ('T94k.3'; …)`.

Nothing else was printed.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,618 as written, 1,643 filled;
- the chain row: 1,366; the `## Plan extensions` line: 4,761;
- notes 5.1 to 5.3: 1,164, 1,342 and 806; § 5.4's notes unchanged;
- the DEFERRALS notes: 6.1 695, 6.2 918 and 6.3 900, none holding a `|`.

### 10.7 Host safety

As in § 8: only my scratch directory and `inserts/T94l.1/` (never `from-T94l/`) were written. No build, test, install or network was run, and `.env`, `local-only-docs/` and the term list were not opened. The scratch directory is deleted after this revision.

## 11. The pre-review revision under the coordinator's ruling 2 for T94l.1, at a4cf3c4

Revised by 2026-12-02T16:44:33Z, reading the repository at a4cf3c4, T94l's close (PR #137). Where §§ 1 to 10 differ, this section stands.

### 11.1 Inputs, re-hashed

Each equalled its figure:
- ruling 2 for T94l.1, `271004da…389f0`;
- the chain notes, `53e577ad…c025`, whose T94k.3 and T94l sections I read in full;
- the accepted warnings, `6080238c…7ac6` (66 lines).

I read ADR-323 to ADR-325 at a4cf3c4. T94l's committed notes, `docs/planning/reviews/2026-12-02_insert-T94l/notes.md` (`2dbba6b1…5f87`), hold § 11 at :371–428, byte-equal to the work file's (`diff` empty), so the contract now cites the committed record.

### 11.2 T94l's landed forms, named

- **The release authority:** `engineRelease`, `EngineRelease.authority` (`engine-content.ts:83–88, :115`; ADR-324 decision 1). The gate and the check's `releases` take it.
- **The adapter's `decide`:** its interim refusal `plaintext_unavailable` comes first (`:56–57, :171–180`), then the 16-scope bound, the reservation and T70's `decide` (`:181–211`); then `open` (`:212`).
  - The gate replaces the interim refusal and reserves before `open`.
  - `prepare` goes before the release's `decrypt` (`:152–158`), and the `handoff` around its `deliver` (`:159–165`).
  - The ADR amends ADR-324 decision 2.
- **The configuration:** `LiveCoreDeps.exports` with `ExportDestination` (`live.ts:93`; `engine-content.ts:60–67`), which the plaintext cases configure through `composed`'s `exports` (`composed-support.ts:335`).
- **The provenance:** `recordContentExport` (`ledger` 0.17.1), and the later-erasure case's external copies (`governance.ts:794–801`).
- **The serial order:** `serially` (`composed-engine.ts:348–354`) and `retire` (`:616`). The gate's port retirement and the rebuilt meter's zero-fill run in it (ADR-325 decision 2).
- **The held run's meter:** an internal `StartedRun` member (`composed-run.ts:326–333`), kept by the engine as `StartedRun.fence` is (`composed-engine.ts:356–357, :445`; ADR-325 decision 4).
- **The exposed members:** `LiveCoreComposition.governance()` and `.erasure()` (`live.ts:112, :114`). They are named only as T94l's in the Load; this ticket uses neither.

### 11.3 The lines re-cited

In files T94k.3 or T94l changed, from 7ec430fe to a4cf3c4:

| file | 7ec430fe | a4cf3c4 |
|---|---|---|
| `composed-run.ts` `StartedRun` | :294–299 | :326–333 (now with `fence`) |
| `grantedSecrets`' call | :370 | :420 |
| `extra` | :499–506 | :550–557 |
| the recorder's `named` | :515, :524, :1260 | :566, :575, :1336 |
| `runEgress` and the late decider | :955–970 | :1021–1036 |
| the context plane | :1219–1259 | :1295–1335 |
| `finish` | :1327–1360 | :1403–1436 |
| the skills rebuild, its lease release, the servers | :1340–1344, :1341–1348, :1345–1347, :1351–1358 | :1416–1420, :1417–1424, :1421–1423, :1427–1434 |
| `presentedAt` and `foldBegun` | :1536–1542 | :1612–1618 |
| the env and its `sink` | :1624–1631 | :1710–1713 |
| `composed-engine.ts`, the engine's read | :586–592 | :643–650 |
| `ledger/src/governance.ts`, external copies | :709–716 | :794–801 |
| `composed-support.ts`, `SECRET_USE` | :461 | :465 |

**Newly cited:**
- `engine-content.ts`: :56–57, :60–67, :83–88, :115, :152–158, :159–165, :170–212;
- `composed-engine.ts`: :348–354, :356–357, :445, :608–616, :618–627, :652;
- `live.ts`: :93, :112, :114;
- `test/census.ts`: `REGISTERED` :133–155, with :154 and :155;
- `test/engine-export.test.ts`: :54 and :81;
- `census.mjs`: :96–98.

**Confirmed unchanged** by an empty `git diff 7ec430fe a4cf3c4`:
- `egress`, `authority`, `contracts`, `context`, `kernel` and `budget`;
- `sdk`'s `run-model.ts`, `run-context.ts`, `run-egress.ts`, `run-broker.ts` and `run-approvals.ts`;
- `broker-support.ts`, `composed-egress.test.ts` and `run-egress.test.ts`;
- `census.mjs` and `semver.mjs`;
- the spec and ADR-318.

Their cites stand.

### 11.4 What else changed in the contract

- **The census** (deliverable 6) now cites the landed `REGISTERED` list: `createEgressDecider` and `egressEffect` (`census.ts:154, :155`) are re-pointed to the two new exports, and `createFlowFacts` and `checkSecretUse` are added.
  - I dropped `createDisclosureGate` from the additions. T94l registered none of its engine-plane parts (ADR-325 decision 8), and the gate is the engine plane's.
  - The timing check names the landed baselines: a cell's 13 runs 1.09–1.35 s, all 49 about 2.0 s, and a real-tree case 4.5–5.6 s at T94k.3's gate and 7.3–10.7 s at T94l's.
- **The ADR** is ADR-326. It amends ADR-324 decision 2.
- **D-T70-8's close** reads T94l's met `createContentRelease` clause.
- **AC11** names T94l's interim case, `engine-export.test.ts:54`, whose plaintext half (:81) this ticket replaces.
- **The size** is unchanged: the census entries are one line fewer, which rounds away. It is about 1,570.

### 11.5 The records, re-grepped at a4cf3c4

- **The chain row** sits directly after T94l's `95l` row, before row 96. No T94m row is in the chain.
- **The PHASE LOG line** is filled with base `a4cf3c4` and chain tip `stevenvitali/heniochos-spec1-t94l`, as the ruling fixes them. `<date>` and `<rounds>` stay for the coordinator.
- **The CURRENT STATE edit** is nextTicket T95 to T94l.1. At a4cf3c4 it reads T95, with `updatedAt` 2026-12-02T16:31:26Z.
- **The notes on committed contracts** (§ 5.5's lines) are unchanged at a4cf3c4. Among those contracts, only T94h changed, by a note appended at its end, whose wording leaves room for mine: "less those T94l.1's insert notes re-point".
  - T94l's insert noted T95, T94f and T94h, and none of mine repeats those.
  - **New, 5.4:** a dependency note on T95, as each T94 insert has given it, since its plaintext export passes only over this ticket's gate. Drop it if the coordinator gives T95 its own.
- **The DEFERRALS notes.**
  - 6.1 (D-T94-1) no longer repeats T94l's insert note: it names "the items the coordinator's T94l insert note of 2026-12-02 names for it", then this insert's form and cuts.
  - 6.2 (D-T70-8) reads its `createContentRelease` clause as met, from T94l's close note.
  - 6.3 (D-T70-3) is unchanged; that row has no note since T70.

### 11.6 The dry run, and the lengths

**How it ran.** One fresh `git archive a4cf3c4` copy, in `mktemp -d` under my scratch directory, at 16 GiB free, with no stub. I applied every draft, filled at the clock's time, 2026-12-02T16:43:32Z:
- the row after T94l's;
- the contract;
- the Plan extensions line;
- the PHASE LOG line;
- the CURRENT STATE edit, from `nextTicket: T95`;
- notes 5.1 to 5.5, thirteen in all;
- notes 6.1 to 6.3.

It ran once, in the foreground, with `TMPDIR`, `--json` and the `mktemp` shim inside the copy. The copy was deleted at 2026-12-02T16:44:33Z.

**The result:** exit 0, no violations, and 67 warnings: the 66 accepted lines and the one `reqindex` line of § 7, byte-equal. There is no `nextTicket` warning, and nothing else.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line, 1,672 as written and 1,673 filled;
- the chain row, 1,366;
- the Plan extensions line, 5,071;
- the contract notes:
  - 5.1 1,164, 5.2 1,342, 5.3 806 and 5.4 647;
  - § 5.5: T94 720, T94e 500, T94g.1 576, T94h 747, T94j 811, T94j.1 1,053, T94k 436, T94k.1 541 and T94k.2 485;
- the DEFERRALS notes, 6.1 521, 6.2 956 and 6.3 900, none holding a `|`.

### 11.7 Points for the coordinator

1. **The T95 dependency note (5.4)** is new. It is drafted in the T94 inserts' form; keep or drop it.
2. **`createDisclosureGate` is not registered**, matching T94l's reading of its engine-plane parts (ADR-325 decision 8). Register it only if the coordinator reads the census otherwise.
3. **The chain notes name a T94m.1** for D-T84-5's ports, but no committed record names one. The contract's letter map keeps T94m, as T94l's committed contract does (:213), and ledger lines § 8 adds a parenthesis.
4. **The free disk** was 16 GiB at the dry run, down from 36. A final gate wants about 12 GiB (chain notes, T61).

No stop.

### 11.8 Host safety

Only my scratch directory and `inserts/T94l.1/` (never `from-T94l/`) were written. The scratch directory is deleted after this revision. No build, test, install or network was run, and `.env`, `local-only-docs/` and the term list were not opened.
