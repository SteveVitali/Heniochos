# T94l — drafter's notes

The T94l insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these from 2026-11-30T11:24:56Z, reading the repository at 7e1c450 (T94d's insert commit on T94c's close, 1eb1297), under the coordinator's START `docs/planning/work/_coordinator/2026-11-30-T94l-drafter-start.txt` (SHA256 `2549776baaec159fe362162d4b4db74cd1fcbfa3233676ca54c176c7ff3936b6`, re-hashed equal before reading).

## 1. Inputs, re-hashed

Every input START names was re-hashed before it was read, and each equalled START's figure:
- T94's plan check `f4858ada…10b4` and run-ledger plan `f9915364…6160`;
- the rulings: T94 ruling 1 `a9ba588a…91d0`; T94c rulings 0 `40fb80c1…63f8` and 1 `a5ce26ee…d123`; T94d ruling 0 `95089638…9e59a91`; T94e rulings 0 `86864443…0498` and 1 `010f8b91…a6be6`; T94c worker ruling 1 `100ed17e…02f6dc`; T94f rulings 0 `7828c0a7…39e5`, 1 `c884ed05…02b1` and 2 `eeb23843…2d30d2a`; T94g ruling 0 `fef3839a…b964`; T94h rulings 0 `8729dbf5…7e8a` and 1 `27f569b9…8356835`;
- the drafts: T94f's contract `14c1fa1b…bfba`; T94h's contract `db027412…e3a6` and ledger lines `934a59ea…b5a442`; T94i's ledger lines `d22b2e50…f1462`; T94j's contract `33033ad4…c39e` and ledger lines `3372daaf…0149`.

The repository was read only through `git -C /Users/stevenvitali/Heniochos show 7e1c450:<path>`, `ls-tree` and `grep` at 7e1c450, and T94c's run ledger at 1eb1297. Neither the build worktree's files nor `/Users/stevenvitali/Heniochos-heniochos-spec1` were touched. T94k's and T94m's drafts were not read. The coordinator's ruling 0 for T94i was not read: its path, SHA256 and point 1 are cited from D-T94-1's committed note at 7e1c450, which quotes them.

## 2. Choices

1. **The slug** is `content-release-and-governance`, and the file `095l_T94l__content-release-and-governance.md`.
2. **One release authority per store scope.** `covers` answers from the decisions one `createContentRelease` instance holds in memory (`release.ts:299, :394–400, :498–510`). So the engine's `content/export`, governance's `release` (`governance.ts:186–189`, which `exportRuns` asks at :836–838) and each run's secret-use check (`secret.ts:39`) must share one instance, or a current export decision would be invisible to two of the three. Deliverable 1 binds it once, over the started store.
3. **D-T79-7's provenance: a narrow additive `ledger` governance member (START's point 5, first item, settled from the code).**
   - The composition cannot append a `data.*` fact: only the governance module's system writer may (`governance.ts:22–23`; `ledger.ts:500–513`), and the append path refuses any other producer `governance_writer_only` (`ledger.ts:725–735`).
   - `copy` records an in-store copy only (`governance.ts:784–815`).
   - `exportRuns` exports whole runs: it reads every record of the runs named, and under an `include` profile needs a current release for every ref those records hold (`governance.ts:816–905`). A reading over it would either record no items (profile `none`: no sources and `items: 0`) or demand releases for content the export does not carry.
   - The body fits as it stands (`bodies.ts:606–624`): an external destination with its id and two digests, sources at most 16, `copies: []`, the item count, the principal and the purpose. So `contracts` does not change.
   - The member makes each content export visible to erasure: `Governance.erase` reports every external copy whose sources the erasure reached (`governance.ts:709–716`). Deliverable 4's composed test holds that.
4. **D-T70-8's decider-path clause cannot be met over T94j's decider as it stands (point P1).**
   - `checkSecretUse`'s authority predicate needs a verified authorization whose effect carries a `secret.use` requirement containing the route's secret and destination (`secret.ts:60–68`). `contains` refuses across kinds (`scopes.ts:783`).
   - `createEgressDecider` builds an effect that requires `net.connect` only (`client.ts:119–128`), and asks `binding` after the permit (:142–143).
   - So the check over the decider's own permit always fails "authority".
   - The broker consults the decider only on a route request's policy `ask`, and injects only when the permit's binding pairs with the route's (`broker.ts:532–565`); an unpaired request presenting the placeholder is refused `placeholder_misplaced` (`secrets.ts:314–320`). So withholding the binding is a fail-closed answer with an existing basis.
   - Form (b) is recommended: one additive `egress` member, back-compatible when absent, giving the decided effect the binding's `secret.use` requirement and running the check before the binding returns. The effect's requirements stay in the part that builds the effect, and T94j already makes that builder an `egress` export. Form (a) does it in `sdk` alone, by hand-building and deciding a second effect.
5. **The rebind after a restart is settled by ADR-240, with a stop rule.** ADR-240's Consequences say the composition rebinds from the durable records and that no C0 rebuild exists (ADR-240:55–61). `recover` takes only a fact this binder minted in process (`flow.ts:294, :297–310, :438–443`). So the contract asks for a replay through the public `bind`, `derive` and `context`, faithful to each sealed label, and fires the stop rule if none is faithful; an `authority` member would then be the coordinator's ruling. Chain notes T70 record the same owed item.
6. **The disclosure gate's owner is a worker point with a stop rule.** `DisclosureGateConfig` takes an account and a run (`lease.ts:447–452`), and the meter is T94e's per run. An export is a principal action that can follow its run's close. The ADR states the reading; the stop rule fires if no meter is reachable without a part change.
7. **D-T50-4's five kinds: T94c's form for D-T46-7, additive first (START's point 5, second item, settled).** T94c stated its two sandbox kinds by a bounded body each in a `contracts` source registered last, a `kind-fields.json` entry at `[1]`, and a draft builder each in `sandbox` (T94c's deliverable 6; ADR-301). The five `keystore.*` kinds are registered `versions: "unknown"` with no `kind-fields.json` entry (`registry.ts:349, :351–354`). They are not system kinds (`system.ts:32–53`), so they go on a control stream of the scope the ADR names. `keystore.initialized` (`registry.ts:350`) is not D-T50-4's and stays as it is.
8. **The size (point P2).** With deliverable 10 the ticket is about 1,830 raw, over the read budget, so I recommend taking the cut at the insert. The contract is written with the cut conditional, as START directs, and its Notes say what changes when it is taken.
9. **The next seam** is deliverable 9 (D-T84-5's `authorize` and restore ports, about 150): the recovery hold and the policy change are read by nothing else here, and without `authorize` every policy change is refused (`governance.ts:440–450`), which fails closed.
10. **The closes.** By D-T94-1's committed note (ruling 0 for T94i, point 1), T94m is the split's last insert and closes D-T94-1 and REQ-DX-110 with its LV-01 leg row. T94h's ledger lines § 8 still say T94l closes them; ruling 0 for T94i supersedes that, as T94i's ledger lines § 8 record.
11. **The ruling placeholder.** The contract's Load names `<T94l ruling>` for points P1 and P2; the coordinator fills it with its ruling's path and SHA256.
12. **One REC.2 row** holds the ADRs' readings; no kind-H row is opened, since every owed item lands here or at T94m by name.
13. **T95 takes the one amendment note.** T94h's note on T95 defers content export and governance to "T94l's own note". T96 names T70 and T71 directly for the export decision and the profile, so it takes none. No contract names T94 for erasure, retention, restore or the custody facts.

## 3. The row-by-row binding table

Each row is read in full at 7e1c450 (`docs/tickets/DEFERRALS.md`, line in brackets).

| row | what it asks | the seam | the evidence at 7e1c450 | where |
|---|---|---|---|---|
| D-T79-7 [403] | `contentMethods`' `provenance` to T71's `data.copy.published` on the system stream: destination, sources, item count, principal, purpose | `ContentMethodDeps.provenance`; one additive `Governance` member | `content.ts:82–91, :108–109, :241–245`; `governance.ts:22–23, :784–815, :816–905`; `ledger.ts:500–513, :725–735`; `bodies.ts:606–624` | T94l, deliverable 4 |
| D-T79-8 [404], its release and export clauses | `release` over T70's `createContentRelease`; the explicit export configuration | `ContentMethodDeps.release` and `exports` | `content.ts:73–80, :103–107, :204–208`; `release.ts:123–156, :295` | T94l, deliverables 1 and 2; its engine clauses T94h's, its answer case T94j's |
| D-T79-6 [402], its credential on the release | the release called with the principal's own auth session through the wrapper | the release's `decide` over the identity | `content.ts:104–105, :215–225`; `release.ts:328–335` | T94l, deliverable 1; the wrapper, `drop` and listing T94h's, an answer T94j's |
| D-T70-8 [355] | `createFlowFacts`; T66's segments to bound facts; `createContentRelease`; `createDisclosureGate` before `open`; `checkSecretUse` on the decider's path; facts rebound after a restart | the flow binder per run, the request hook, the release authority, the gate inside the release port's `open`, the decider path (P1), the rebind at resume | `flow.ts:92–105, :293–310, :438–459`; `release.ts:123–143`; `lease.ts:423–515`; `secret.ts:20–73`; `scopes.ts:783`; `client.ts:79–149`; `broker.ts:532–565`; ADR-240:55–61 | T94l, deliverables 1, 3, 5 and 6 (the decider clause by ruling 0 for T94h, point 7) |
| D-T71-6 [362] | `keystore` to T32's port, `erasureBody` to `erasureAppliedBody`, `stop` to the kernel's cancel, `release` to T70's `covers`; every in-store copy through `Governance.copy` | `GovernanceDeps` | `governance.ts:176–196, :377`; `keystore.ts:210–238`; `live.ts:214–216` | T94l, deliverable 7 |
| D-T83-3 [427] | `authorize` over T31's identity (generation, ownership, `data.erase` and `content.export`); `compute` over T61's fence; `destinations`; `governance` as D-T71-6's; every in-store copy through `reserve` and `copy` | `EraseCoordinatorDeps` | `erase.ts:90–120, :215–220`; `compute/index.ts:78`; `fence.ts:164`; `vocabulary.ts:269, :281` | T94l, deliverable 8 |
| D-T84-5 [433], its `authorize` and restore ports | `GovernanceDeps.authorize` over T31's identity for `data.policy`; `RestorePorts`: keystore's restore, the source's fence, the source's system stream | `GovernanceDeps.authorize` and `.restore` | `retention.ts:146–154`; `governance.ts:158–169, :440–450`; `keystore.ts:149–163` | T94l, deliverable 9 (the next seam); the gate T94f's and T94h's |
| D-T50-4 [250] | the five `keystore.*` bodies registered and appended on the custody stream | a `contracts` source, `kind-fields.json`, five `keystore` builders, an `sdk` recorder | `registry.ts:349, :351–354`; `kind-fields.json` (no entry); `system.ts:32–53`; `keystore.ts:139–195`; ADR-189:58 | T94l, deliverable 10, the conditional cut to T94m |
| D-T94-1 [502] | each insert lands its named items and notes the row; the split's last insert closes it | the coordinator's insert note; T94l's close note | D-T94-1's notes at 7e1c450, the last naming T94m as the split's last insert | noted here; closed at T94m |

## 4. START's questions, answered

1. **Content release and export** (D-T79-7, D-T79-8, D-T79-6). Deliverables 1, 2 and 4: one release authority, its deps from the store, the identity and the configured destinations; `exports` an explicit input, none by default; the provenance through one `ledger` member, no `contracts` change; the credential through the identity at `decide`.
2. **The flow facts** (D-T70-8). Deliverables 3, 5 and 6: the binder's deps; the segments mapped at a composition hook before each request; `createContentRelease` as above; the disclosure gate before `open`, its owner a worker point; the rebind by ADR-240's consequence with a stop rule; `checkSecretUse` on T94j's decider path in the coordinator's form (point P1).
3. **Governance** (D-T71-6, D-T83-3, D-T84-5). Deliverables 7, 8, 9 and 11: each bound over the started store, custody and the host, and each exposed for T95's flows, since `ENGINE_METHODS` holds no erase, retention or restore method.
4. **The custody facts** (D-T50-4). Deliverable 10, in T94c's form, on a control stream; the conditional cut to T94m.

## 5. The size, by file

Raw changed lines, excluding ADRs and records, with point P1 in form (b):

| file | src | tests | total |
|---|---|---|---|
| `ledger` (the provenance member) | 35 | 60 | 95 |
| `egress` (the secret-use step, form (b)) | 30 | 50 | 80 |
| `sdk` `src/defaults/` and its tests | 625 | 650 | 1,275 |
| **without deliverable 10** | | | **about 1,450 (1,250 to 1,750)** |
| deliverable 10: `contracts` bodies 90, `kind-fields.json` 10, `keystore` builders 50 + 70, `sdk` recorder 45 + 70, the custody stream's cases the rest | | | about 380 |
| **with deliverable 10** | | | **about 1,830 (1,600 to 2,150)** |

`sdk`'s 625 by deliverable: the release and its `ReleasePort` adapter 70, the export configuration 35, the disclosure gate 45, the provenance binding 15, the flow binder's deps 45, the request mapping 60, the rebind 60, the secret-use check's inputs 40, governance 40, the erase coordinator 110, `authorize` and the restore ports 80, the surface and re-exports 25.

`sdk`'s tests, 650: the release and the export 110, the disclosure gate 45, the provenance 30, the flow facts 95, the rebind 50, secret use 60, governance 60, the erase coordinator 110, retention and restore 70, the surface and the scan 20.

Under form (a) of point P1, `egress` drops out and `sdk` gains about 50, so the totals fall by about 30.

**Against T94h's figure.** T94h's drafter put this slice at about 1,600 with the decider clause (T94h's notes, "Size"). The difference is the provenance member and the disclosure gate, both new code, and the secret-use step that P1 needs. Recent tickets ran 17–90% over their plan checks, and T94b about 55% over, so even the 1,450 firm figure has about 17% headroom.

**The cuts, in order:**
1. deliverable 10, D-T50-4's custody facts, about 380, to T94m: recommended at the insert (P2);
2. deliverable 9, D-T84-5's `authorize` and restore ports, about 150, to T94m, if the plan check still sizes the ticket over about 1,750.

**T94m with them.** T94j's ledger lines § 8 put T94m at about 810 to 1,170 firm. T94l's two cuts would add about 380 and 150, to about 1,340 to 1,700, before T94h's or T94i's conditional cuts. Whether T94n is needed is the coordinator's call.

## 6. Points for the coordinator

- **P1. D-T70-8's decider-path form.** (b), one additive `egress` member, is recommended over (a), `sdk` alone (§ 2, item 4; contract Notes, "Point P1").
- **P2. The size.** Take deliverable 10's cut at the insert (§ 5).

Settled from the code, for review round 1 to check: D-T79-7's provenance is a `ledger` member (§ 2, item 3), and D-T50-4's kinds take T94c's form (§ 2, item 7).

## 7. The validator dry run, and the lengths

**How it ran.** Two runs, each in the foreground, one at a time, of `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh <copy> --json <copy>/tmp/<name>.json --now 2026-11-30T11:40:00Z`, with `TMPDIR` pointed inside the copy. The copy was a `git archive 7e1c450` extract in `mktemp -d "<scratch>/T94l-draft/copy.XXXXXX"`, made at 2026-11-30T11:33:30Z and deleted at 2026-11-30T11:35:10Z, its deletion confirmed. Free space was 9 GiB at the start of the session and 46 GiB before the runs. `--now` is the stamp filled into the drafts, a few minutes after the runs.

**The baseline** (the archive unchanged): no violations, and 52 warnings.

**The copy with the drafts** was the same archive plus:
- stub rows 95e to 95k, each a file (T94c's committed contract with its id, sequence and file name changed) and a chain row after 95d;
- this contract and its chain row (ledger lines § 1), after row 95k;
- the `## Plan extensions` line (§ 2), filled with a clock time, `two` rounds, form (b) of P1 and the cut left to the plan check;
- the PHASE LOG line (§ 3), filled with the day, base `1eb1297` and chain tip `stevenvitali/heniochos-spec1-t94c`;
- the CURRENT STATE edit (§ 4);
- the DEFERRALS note § 6.1, at the end of D-T94-1's status cell.

**The result:** no violations, and 61 warnings, the baseline's 52 plus nine:
- this insert's `reqindex` warning (ledger lines § 7);
- seven of the same form for the stubs 95e to 95k, which are those inserts' own lines;
- `~ ledger: LEDGER nextTicket 'T94l' is not the lowest chain row that has not landed ('T94d'; …)`. This is an artefact of running at 7e1c450, where T94d to T94k have not landed. At T94k's close it does not fire, and it needs no accepted-warning line.

**The final run.** After two wording edits to the contract (deliverable 6's "On a route request", and deliverable 1's custody-lost case), the drafts were applied again to a fresh `git archive 7e1c450` copy in `mktemp -d "<scratch>/T94l-draft/final.XXXXXX"` and checked once more, in the foreground, with `--now 2026-11-30T11:45:00Z`, at 48 GiB free. The result was the same: no violations, and the same 61 warnings. That copy was deleted at 2026-11-30T11:37:39Z, its deletion confirmed.

**The grammar.** `095l` was accepted with rows 95c to 95k present, and no filename or sequence violation was reported. The D-T94-1 note parsed, and holds no `|`.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,616 bytes as written, and 1,668 filled at its longest (a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94k`, `three`, form (a) and the cut taken at insert). Both are under 2,048;
- the chain row 1,170; the `## Plan extensions` line 3,248 as written, 3,427 as filled for the run;
- note 5.1: 1,083;
- the DEFERRALS notes: 6.1 655 as written (850 filled at its longest) and 6.2 440, neither holding a `|`.

## 8. Host safety

- No network, no build, no test and no install was run. Python ran as `python3 -I -B`, from scripts in my scratch directory, outside the copy.
- Nothing was written outside `docs/planning/work/BUILD/inserts/T94l/` and my scratch directory, `…/scratchpad/T94l-draft/`. Nothing went to the scratchpad root or to `/tmp`. The copy was made with an explicit `mktemp -d "<dir>/copy.XXXXXX"` template, and it landed inside the scratch directory.
- `.env`, `local-only-docs/` and the term list were not opened.

## 9. The revision under the coordinator's rulings 0 and 1 for T94l

Revised from 2026-11-30T11:57:06Z, still reading at 7e1c450. Each input was re-hashed before it was read, and each equalled the coordinator's message: ruling 0 `87b74028…55dc1`, review 1 `10ca5c04…ab34ea`, ruling 1 `c9e0e9f3…d315`. Sections 2 to 8 above record the first draft. The contract, the ledger lines and this section carry the revision.

### 9.1 What changed

**Ruling 0.**
- Point 1, P1: form (b), the decider's effect carrying the binding's `secret.use` requirement, as ruling 1, point 2, corrects it (below).
- Point 2, P2: D-T50-4's custody facts went to T94m at the insert.
  - Deliverable 10 is a pointer only, and AC9 reads "Moved to T94m by the coordinator's ruling 0 for T94l, point 2".
  - The title and the Goal drop the custody facts.
  - `contracts` src, `kind-fields.json` and `keystore` joined the "changes none of these" list, and the custody stop case left the stop rule.
  - The ledger lines' 6.2 note on D-T50-4 is unconditional. Their § 8 gives T94m the custody facts firmly, in T94c's form for D-T46-7, on a control stream.
  - Deliverable 9, D-T84-5's `authorize` and restore ports, is the plan-check cut, about 150, to T94m.
- Point 3: the two settled readings stand, worded as new exports (finding 1).
- Point 4: § 8 puts T94m at about 1,440 to 1,800 firm, and says its drafter may need to propose a T94n.
- Point 5: the Load names both rulings and review 1 by path and SHA256, in place of `<T94l ruling>`. The ledger lines have no ruling placeholder left.

**Ruling 1 and review 1.**
- **Finding 1 (ruling 1, point 2): new exports, not members.**
  - Deliverable 4 takes the review's text: "One new `ledger` export in `governance.ts` does it. It appends through the governance writer (`governanceSystem`, `ledger.ts:503–518`), so the one-writer rule holds, and `Governance` and `GovernanceDeps` keep their printed signatures".
  - Deliverable 6 takes "A new `egress` export, a factory over `EgressDeciderDeps` with the check injected (`egress` peers only `contracts`), runs the check".
  - The Goal, the seam's lists and the Notes follow. The seam forbids any change to those printed signatures, to `createEgressDecider`'s, to T94j's builder's, or to any peer range, `sdk`'s `^0.3.0` and `^0.16.0` among them.
  - The stop rule adds "a form here sizes `signature-changed` in `egress` or `ledger`", and AC14 makes that size the stop rule's.
  - The Load cites `tooling/api/semver.mjs:175–181` and `sdk/package.json:41, :46`.
- **Finding 2 (ruling 1, point 3).** Deliverable 6 takes the review's text for the composed egress ask: the scope goes into the recorded arguments, through a builder over T94j's, and the ask rebuild uses it. It adds the stage-B test. § 8 carries the ask into T94j's review round 2.
- **Finding 3 (ruling 1, point 4).**
  - The test list takes the review's replacement and its added bullet.
  - The skip mutant fails the forged-fact case.
  - AC11 takes the review's sentence on T94j's and T94k's cases.
  - The deliverable adds a paragraph: a missing grant denies or asks (`decide.ts:248–261`; REQ-SEC-447, spec:2176).
- **Finding 4.** The rebind sends each re-admitted root through `bind`, then `recover` (`flow.ts:377–386, :445–453`).
- **Finding 5.** Deliverable 4 adds the 16-scope bound in the `ReleasePort` adapter, with its test.
- **Finding 6.** Deliverable 3's test takes the review's wording (`stopped: disclosure_budget_exhausted`, `items: 0`). Its handoff bullet adds `prepare` before each `decrypt`, and names the ADR as the place for the callers of `revoke` and `erase`. AC2 follows.
- **Finding 7 (ruling 1, point 5).** Deliverable 8 takes the review's sentence on the export reservation, with a test, and AC7 follows.
- **Finding 8.** AC12 takes the review's D-T50-4 sentence, and adds D-T84-5's branch for the cut.
- **Finding 9.** Re-sized below.
- **Ruling 1, point 6.** § 8 names the seam collisions in T94h's and T94j's drafts for the coordinator to carry.

### 9.2 One point added, for the coordinator

T94h's form for D-T77-4 is an optional member on `ledger`'s `CreateRunOptions` (T94h's deliverable 4, under its ruling 1, point 2). By finding 1's rule (`tooling/api/semver.mjs:175–181`), a new member of a printed interface sizes `signature-changed`, major, and `sdk`'s `^0.16.0` on `ledger` would move (`sdk/package.json:46`). § 8 asks T94h's review round 2 to check that form against the gate. I edited no T94h file.

### 9.3 Points not applied as written

- **REQ-PLAT-530 and REQ-PLAT-312 stay in the bound ids.** The review's list puts the Notes' line on them under point 2. They stay because deliverable 7 binds `erasureBody` to keystore's `erasureAppliedBody`, which builds REQ-PLAT-530's record, and deliverable 9's `credentials` port is keystore's no-escrow restore (REQ-PLAT-312). Only the custody kinds left. The Load cites both under those deliverables.
- **The size is about 1,540, not 1,520** (finding 9's estimate). The per-file count below adds about 90 for findings 2 and 4 to 7, where the review estimated about 70.

### 9.4 The size, by file

Raw changed lines, excluding ADRs and records:

| file | src | tests | total |
|---|---|---|---|
| `ledger` (the provenance export in `governance.ts`) | 35 | 60 | 95 |
| `egress` (the secret-use factory and the builder over T94j's) | 40 | 65 | 105 |
| `sdk` `src/defaults/` and its tests | 650 | 690 | 1,340 |
| **kept** | | | **about 1,540 (1,330 to 1,850)** |
| the plan-check cut, deliverable 9: `sdk` 80, tests 70 | | | about 150 |
| **after the cut** | | | **about 1,390** |

`sdk`'s 650: the release, its `ReleasePort` adapter and the 16-scope bound 75; the export configuration 35; the disclosure gate with `prepare` 50; the provenance binding 15; the flow binder's deps 45; the request mapping 60; the rebind 65; the secret-use inputs and the ask rebuild's builder 45; governance 40; the erase coordinator with the export reservation 120; `authorize` and the restore ports 80; the surface and re-exports 20.

`sdk`'s tests, 690: the release and the export 110; the bound 10; the disclosure gate 45; the provenance 30; the flow facts 95; the rebind 50; secret use with the approved ask's stage B 80; governance 60; the erase coordinator with the reservation 120; retention and restore 70; the surface and the scan 20.

The kept figure is about 88% of the read budget. Recent tickets ran 17–90% over their plan checks, so the plan check is likely to take deliverable 9, which is separable: nothing else here reads the recovery hold or `authorize` (`governance.ts:446–450`).

### 9.5 The validator dry run, and the lengths

**How it ran.** One copy, a `git archive 7e1c450` extract made at 2026-11-30T12:01:54Z in `mktemp -d "<scratch>/T94l-draft/copy.XXXXXX"`, at 46 GiB free. On it, two runs, each in the foreground and one at a time, of `check-build-memory.sh <copy> --json <copy>/tmp/<name>.json --now 2026-11-30T12:10:00Z`, with `TMPDIR` inside the copy. The copy was deleted at 2026-11-30T12:03:15Z, and its deletion confirmed. `--now` is the stamp filled into the drafts, a few minutes after the runs.

**The baseline:** no violations, and 52 warnings.

**With the drafts:** stub rows 95e to 95k (T94c's contract renamed) and their chain rows; this contract and its row after 95k; the filled `## Plan extensions` line; the PHASE LOG line, filled with base `1eb1297` and chain tip `stevenvitali/heniochos-spec1-t94c`; the CURRENT STATE edit; and notes 6.1 and 6.2, at the end of D-T94-1's and D-T50-4's status cells.

**The result:** no violations, and 61 warnings, the baseline's 52 plus nine:
- this insert's `reqindex` warning, the accepted line of ledger lines § 7;
- seven of the same form for the stubs;
- `nextTicket 'T94l' … ('T94d')`, an artefact of the unlanded rows at 7e1c450.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,719 bytes as written, 1,742 as filled for the run, and 1,744 filled at its longest (a 7-character base, `stevenvitali/heniochos-spec1-t94k`, `three`). All are under 2,048;
- the chain row 1,248; the `## Plan extensions` line 3,948 as written;
- note 5.1: 1,083;
- the DEFERRALS notes: 6.1 887 and 6.2 595, neither holding a `|`.

### 9.6 Host safety

As in § 8. My scratch directory was recreated for this revision, at `…/scratchpad/T94l-draft/`, and deleted after it. Nothing was written to the scratchpad root or to `/tmp`, and no file outside `inserts/T94l/` was edited.

## 10. The pre-review revision under the coordinator's ruling 2 for T94l, at 7ec430fe

Revised from 2026-12-02T13:56:03Z. Ruling 2 (`2026-12-02-T94l-ruling-2.txt`) was re-hashed against the coordinator's message and equalled it, `b9c1e919…caf8`. Then every input it names was re-hashed, and each equalled its figure:
- rulings 0 `87b74028…55dc1` and 1 `c9e0e9f3…d315`, review 1 `10ca5c04…ab34ea`, and drafter return 2 `c2d0285f…c743`;
- the chain notes `86981369…bdce3`;
- the T94k series' ledger lines: T94k `1be8e009…dc13`, T94k.1 `f6e0a720…a3f2`, T94k.2 `5200d61a…c703` and T94k.3 `8d114cf7…cc6`;
- the accepted warnings `bf116fb6…3da`;
- my three files as returned: the contract `1f5d62b0…c252f518`, the ledger lines `84cad8d9…4874` and the notes `883bb76f…21a3`.

The repository was read only through `git show`, `ls-tree`, `grep` and `diff --quiet` at 7e1c450 and 7ec430fe. Sections 2 to 9 above record the earlier rounds; this section and the two rewritten files carry this one.

### 10.1 What I read at 7ec430fe

- The chain notes' sections for T94c to T94k.2, and ADR-305, ADR-311 and ADR-318 by their decisions. I also checked ADR-310's projection and holdings, ADR-319's labels and ADR-322's `finish` where a binding meets them.
- T94k.3's committed contract, for the census's seams, world and cap.
- The DEFERRALS rows in scope, with every dated note since 7e1c450.
- The contracts from row 96 on that name T94 or T94l.
- **Re-citing.** I checked each cited file for change between 7e1c450 and 7ec430fe (`git diff --quiet`):
  - unchanged, so the line numbers hold: `kernel/src/content.ts`; `authority`'s `release.ts`, `flow.ts`, `secret.ts`, `scopes.ts`, `decide.ts`, `continuation.ts` and `identity.ts`; `contracts`' `vocabulary.ts` and `bodies.ts`; `budget/src/lease.ts`; `ledger`'s `governance.ts`, `ledger.ts`, `system.ts`, `erase.ts`, `retention.ts` and `journal.ts`; `keystore/src/keystore.ts`; `egress/src/broker.ts`; `sandbox/src/macos/fence.ts`; `sdk`'s `run-sandbox.ts`; and `tooling/api/semver.mjs`;
  - changed and re-read: `egress`' `client.ts` and `secrets.ts`, `kind-fields.json` (its two lines unchanged), `contracts/src/compute/index.ts` (`ComputeFence` now :80), and `sdk`'s `live.ts`, `roles.ts` and `package.json`;
  - newly cited: `composed-engine.ts`, `run-egress.ts`, `run-broker.ts`, `run-context.ts`, `composed-run.ts` and `context/src/assemble.ts`.

### 10.2 The landed facts that changed the contract

- **The letter map.** The split's last insert, with the closes and the docs page, is T94o, not T94m (D-T94-1's notes; the T94k series' § 8). T94m is the lease gate and the custody facts. T94n is the shared overflow, being split.
- **One content port per erasure scope** (ADR-311 decision 4). Governance must destroy through `CustodyStart.scoped`, or an erase is blocked `scope_in_use`. Deliverable 5 binds it, with a mutant. The release's decrypt retires the scope's port as the engine's read does.
- **The meter** (ADR-305 decisions 1 and 3). Each run's account is `acct-<run id>` on the store's accounting control stream, and a resume rebuilds its meter from the stream (ADR-307). So the disclosure gate's owner is the owning run's account, rebuilt from the store. The request key and a multi-run selection are left to the ADR, with the stop rule.
- **The stand-ins** are at `composed-engine.ts:580–582, :595, :597`. The owner index is at `:333–343`, and the run host at `:181`, with `handles()` at `:588`.
- **The fence:** each run sandbox's `fence` (`composed-run.ts:1036`), or the recorded placements (`:266`).
- **T94j.1's egress landing** (ADR-318): `egressEffect` with its print fixed, `EGRESS_BUILD` as the one place to replace, the late-bound decider, and `RunBroker.binding` in route mode. All of it now matters only to T94l.1 (§ 8).

### 10.3 The T94k series' § 8 notes, applied

- **T94k's § 8.4:**
  - Depends on gains T94g.1, T94j.1, T94k, T94k.1, T94k.2 and T94k.3;
  - the Goal names each landed insert by its landed scope and ADRs;
  - every "after T94k", "T94k's close" and "T94 to T94k" reads T94k.3;
  - the Load's ruling 0 for T94g is dropped as no longer bearing;
  - the census is T94k.3's (deliverable 10, AC8);
  - the instruction labels go to T94l.1's note.
- **T94k.1's:** trust and MCP read as T94k.1's. Its MCP placement compiles no egress, which is T94l.1's note now. Its server identities are run content (deliverable 5's grep).
- **T94k.2's:** skills, the static prefix and MCP list changes read as T94k.2's. Its skill deliveries are run content (deliverable 5's grep). No skill script runs before the script insert, which is T94l.1's note.
- **T94k.3's § 8.1:**
  - each census line reads T94k.3's;
  - krn-224 reads `sdk` passed (AC8, AC11);
  - the three new items are answered by deliverable 10's census reading: no `RunEnv` seam, no registered entry, and no stand-in member;
  - the "which census" line goes with the egress step to T94l.1's note.

### 10.4 The census (ruling 2, point 3)

T94l gives no shipped cell a component, and adds no `RunEnv` seam the kernel calls. The release, the gate, the provenance, governance and the coordinator are bound in the engine plane at the engine role's start (`startEnginePlane`), outside `buildRun`. T94l adds no member to the census world's stand-ins (the keystore port, `EgressBrokerHandle`): governance uses `CustodyStart.scoped`, which exists. So the census needs no entry, and passes with `test/census.ts` unchanged. Every census run's own work is unchanged by T94l.

The flow binding, which does add work to every census run, moved to T94l.1. § 8 gives its drafter the timing note under the 60 s cap.

### 10.5 The egress approvals' open item (ruling 2, point 4)

No T94l case relies on an approved egress grant. An export's destination is an in-process fixture adapter, and erasure dials nothing. The one case that does rely on one, the approved credentialed ask's stage B, moved to T94l.1. § 8 has it use T94j.1's test-only origin-scoped `ask` grant (`sdk/test/broker-support.ts`, `egressAsk`). Nothing depends on the `authority` insert routed before T115.

### 10.6 The re-price, and the cuts taken before review (ruling 2, point 5)

**The prices:** an `sdk` case about 46 lines; a part's case about 40 (33 to 46); source about 1.975 times its plan at the band's middle (1.75 to 2.2).

**The round-2 scope at 7ec430fe, at the middle:**

| deliverable (round 2) | source plan → middle | cases → middle | total |
|---|---|---|---|
| 1 the release | 55 → 109 | 5 sdk → 230 | 339 |
| 2 the export configuration | 20 → 40 | 2 → 92 | 132 |
| 3 the disclosure gate | 40 → 79 | 3 → 138 | 217 |
| 4 the provenance | ledger 25 → 49; sdk 10 → 20 | 2 ledger → 80; 3 sdk → 138 | 287 |
| 5 flow facts | 100 → 198 | 6 → 276 | 474 |
| 6 secret use | egress 37 → 73; sdk 30 → 59 | 3 egress → 120; 6 sdk → 276 | 528 |
| 7 governance | 22 → 43 | 4 → 184 | 227 |
| 8 the erase coordinator | 67 → 132 | 4 → 184 | 316 |
| 9 authorize and restore | 40 → 79 | 4 → 184 | 263 |
| 11 the surface; 12 the scan | 15 → 30 | 1 → 46; +10 | 86 |
| **all** | | | **about 2,870** |

The middle was well over about 1,750, so two cuts were taken before review:
- **T94l.1, new, directly after T94l, about 1,000:** round 2's deliverables 5 and 6, D-T70-8's flow, rebind and decider-path clauses. They are one coherent concern: T70's flow facts and the check that reads them. They need `egress` exports, so they cannot go to T94o, and they share no seam with T94m's lease gate or custody facts. They follow T94l, since the check takes T94l's release authority.
- **T94m, about 265:** round 2's deliverable 9, D-T84-5's `authorize` and restore ports, ruling 0's plan-check cut. Its `credentials` port is keystore's `backup.restore`, whose `keystore.restore.applied` fact is T94m's custody recorder's. That makes it the custody facts' seam. It is `sdk`-only, so T94o is the alternative if T94m's own size calls for one. T94m's figure rises to about 1,705 to 2,065.

**T94l kept, at the middle,** with the landing range from the two multipliers and 40 to 52 lines a case:

| deliverable (now) | source | tests | total |
|---|---|---|---|
| 1 the release | 109 | 230 | 339 |
| 2 the export configuration | 40 | 92 | 132 |
| 3 the disclosure gate | 79 | 138 | 217 |
| 4 the provenance (`ledger` 129, `sdk` 158) | 69 | 218 | 287 |
| 5 governance | 43 | 184 | 227 |
| 6 the erase coordinator with the reservation | 132 | 184 | 316 |
| 7 the surface | 30 | 46 | 76 |
| 8 the scan's additions | — | 10 | 10 |
| **T94l** | **502** | **1,102** | **about 1,605 (1,400 to 1,800)** |

**By file:** `ledger` about 130 (source 49, two kit cases 80); `sdk` `src/defaults/` about 455; `sdk`'s tests about 1,020 (22 cases and the scan's additions).

**The conditional plan-check cuts, in order:**
1. deliverable 3, the disclosure gate, about 215, to T94l.1 (D-T70-8's disclosure clause). Plaintext exports fail closed before `open` until it lands;
2. deliverable 6, the erase coordinator with the export reservation, about 315, to T94o (`sdk`-only).

Both leave about 1,070.

### 10.7 Versions, records and ADRs (ruling 2, points 6 and 7)

- **Versions.** `ledger` 0.17.0 gains one export, `export-added`, a patch. `sdk` moves from T94k.3's close as the gate sizes it, and a pre-1.0 major is approved. `contracts` (0.35.3) and `egress` (0.4.1) do not move here. A breaking `contracts` move is a stop.
- **The chain row** reads 95l, directly after T94k.3's 95k row.
- **The PHASE LOG line** takes `<base>` and `<chainTip>` at T94k.3's close.
- **The CURRENT STATE edit** is nextTicket T95 to T94l.
- **The notes,** re-grepped at 7ec430fe, say only what T94l takes:
  - T95's 5.1 is the "own note" T94h's note promised, now naming T94m for policy changes and the recovery hold;
  - the DEFERRALS notes are D-T94-1 (the two cuts only, since T94h's note of 2026-12-01 already lists T94l's rows), D-T70-8 and D-T84-5 (the moves), and D-T50-4 (the custody facts' move, which no landed note on that row records);
  - T97's, T104's and T117's notes are T94l.1's.
- **The ADRs** are the next two after T94k.3's ADR-323, re-confirmed at the worker's run.

### 10.8 The dry run, and the lengths

**How it ran.** One copy, a `git archive 7ec430fe` extract made at 2026-12-02T14:07:11Z in `mktemp -d "<scratch>/T94l-draft/copy.XXXXXX"`, at 36 GiB free. On it, two runs, each in the foreground and one at a time, of `check-build-memory.sh <copy> --json <copy>/tmp/<name>.json --now 2026-12-02T14:30:00Z`, with `TMPDIR` inside the copy. The copy was deleted at 2026-12-02T14:08:26Z, and its deletion confirmed.

**The baseline:** no violations, and 65 warnings, exactly the coordinator's 65 accepted lines.

**With the drafts** (this contract and its row after T94k.3's; the filled `## Plan extensions` line; the PHASE LOG line with base `a94a4c9` and chain tip `stevenvitali/heniochos-spec1-t94k-3`; the CURRENT STATE edit; notes 6.1 to 6.4 at the end of D-T94-1's, D-T70-8's, D-T84-5's and D-T50-4's status cells): no violations, and 67 warnings. Every accepted line was printed, plus two:
- this insert's `reqindex` line, the accepted line of ledger lines § 7;
- `nextTicket 'T94l' … ('T94k.3')`, from T94k.3's unlanded row.

No other warning appeared.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,639 bytes as written, 1,664 as filled for the run, and 1,666 filled at its longest (a 7-character base, `stevenvitali/heniochos-spec1-t94k-3`, `three`). All are under 2,048;
- the chain row 1,075; the `## Plan extensions` line 3,585 as written;
- note 5.1: 908;
- the DEFERRALS notes: 6.1 546, 6.2 388, 6.3 349 and 6.4 474, none holding a `|`.

### 10.9 Points for the coordinator

1. **The cuts taken before review:**
   - **T94l.1, new at row 95l after T94l, about 1,000:** flow facts, their rebind and `checkSecretUse` on T94j.1's decider. The coordinator creates its row and drafter START; § 8 is its brief;
   - **D-T84-5's `authorize` and restore ports to T94m, about 265:** this lifts T94m to about 1,705–2,065. T94o is the alternative receiver.
2. **The conditional plan-check cuts:** the disclosure gate to T94l.1, then the erase coordinator to T94o.
3. **The census:** no entry is needed here. T94l.1 owes the census timing check.
4. **T95's note** names T94m for policy changes and the recovery hold, which fail closed until it lands.

No stop.

### 10.10 Host safety

My scratch directory, `…/scratchpad/T94l-draft/`, held only my scripts, a copy of the round-2 contract and the validator copy, and it is deleted after this revision. Nothing was written to the scratchpad root or to `/tmp`, and no file outside `inserts/T94l/` was edited. No build, test, install or network was run, and `.env`, `local-only-docs/` and the term list were not opened.

## 11. For T94l.1: the disclosure gate and the plaintext cases

The coordinator's ruling 3 for T94l, point 3, moved these from T94l before its review round 3 (review 2, finding 4; R5). They are T94l's deliverable 3, deliverable 1's first, third and fifth cases, deliverable 4's later-erasure case, and deliverable 2's delivered-chunks clause, as the contract stood at SHA256 `04b411dcd4d59b8e6153133d645d96da2dfc77ca50cf583eef2d0b1f546f929e`, with review 2's R4 applied to the meter. Each is cited at 7ec430fe, for the coordinator to carry into T94l.1's START, beside its other D-T70-8 clauses. The text below is byte for byte, except that the deliverable's heading drops its "conditional plan-check cut" sentence. Until T94l.1 lands, T94l's `ReleasePort` adapter refuses a plaintext export before `open` with a typed code its ADR names, and a reference-only export passes (§ 11.5).

### 11.1 The deliverable (T94l's deliverable 3, R4 applied)

3. **The disclosure budgets before `open`** (D-T70-8's disclosure clause; REQ-SEC-716).
   - **The gate.** A plaintext export reserves budget's disclosure budgets through `createDisclosureGate` (`lease.ts:458–515`) before the release's `open`.
   - **The meter.** `DisclosureGateConfig` takes an account and a run (`lease.ts:447–452`), and an export is a principal action that may follow its run's close. Each run's account is `acct-<run id>`, journalled on the run store's accounting control stream, and its meter is `createBudgetMeter` over that journal (ADR-305 decisions 1 and 3), which a resume rebuilds from the stream's history (ADR-307). So the gate's meter is the owning run's account, rebuilt from the store for a run no handle holds. A held run's account never gets a second meter, since a rival journal's commit makes the live meter's next append stale (ADR-305 decision 2): the gate reserves on that run's own meter, reached as `startRun` keeps its approvals (`composed-run.ts:294–299`), or a plaintext export of a held run's content is refused with a typed code. A rebuilt meter's request key, the scope's MAC key (ADR-305 decision 3), is zero-filled and the scope's port retired after the export unless a driven run holds it. The ADR states:
     - the request key it commits under;
     - how a selection over several runs reserves, or is refused;
     - the capture and recipient budgets and the operation, marked for REC.2 where L6 and S5 are silent.

     If no meter is reachable for the owning run without a part change, the stop rule fires.
   - **The handoff.** The channel's `handoff` runs through the gate's `handoff`, so its last current check and the start of the send share one step of the barrier's order with `revoke` and `erase` (`lease.ts:441–445`). Each `decrypt` follows the gate's `prepare` (`lease.ts:439–440`). The ADR names what calls the gate's `revoke` and `erase`.
   - **The tests:**
     - with the budget exhausted, the answer carries `stopped: disclosure_budget_exhausted`, `items: 0`, and nothing is decrypted (`content.ts:232–248`);
     - a revocation ordered before a handoff cancels it;
     - a mutant that opens before reserving fails the exhausted case.

### 11.2 The plaintext cases

From T94l's deliverable 1's tests (its first, third and fifth cases), on the composed engine over the real SQLite store under a per-test temporary root and T94a's sidecar:
     - a plaintext export to a configured destination records `content.disclosure.authorized` before any byte, decrypts each item through custody, and hands it off in bounded chunks; a byte scan of every frame, event body, receipt and error then finds no credential and no plaintext;
     - a revocation ordered before a handoff refuses it and zero-fills the queue;
     - with custody lost, a plaintext export is refused, and no byte leaves.

From T94l's deliverable 2's tests (its delivered-chunks clause):
   - **The tests:** a configured fixture destination under the test's temporary root receives exactly the delivered chunks

From T94l's deliverable 4's tests (its later-erasure case):
     - on the composed engine: each `content/export` is in the provenance index beside its `content.disclosure.authorized` record, and a later erasure of a source scope reports that export among its `external` copies (`governance.ts:709–716`);

T94l keeps that case's first half, for a reference-only export, whose record names no source scope (review 2, R11).

### 11.3 Its AC (T94l's AC2, and AC1's and AC3's plaintext halves)

- [ ] AC2 — The disclosure budgets (deliverable 3).
  - With the budget exhausted, the answer carries `stopped: disclosure_budget_exhausted` and `items: 0`, with nothing decrypted. A revocation before a handoff cancels it, and the open-before-reserve mutant fails.
  - The owner's meter, its request key and the callers of `revoke` and `erase` are in the ADR.

  *(deterministic · layer: fixture-verified)*

From AC1: "A plaintext export to a configured destination is recorded before any byte and decrypts through custody, and the byte scan finds no credential or plaintext." "a revocation before a handoff purges it." "With custody lost, no byte leaves."

From AC3: "and a later erasure reports it as external."

### 11.4 Its ADR clause (T94l's first ADR)

    - the disclosure gate, its owner's meter and request key, the budgets, `prepare` before each `decrypt`, and the callers of `revoke` and `erase`, or its move to T94l.1;

T94l.1's ADR records it, amending T94l's ADR for the interim refusal it ends. It adds R4's held-run rule and the request key's zero-fill.

### 11.5 The interim T94l.1 ends

Until T94l.1 lands, T94l's `ReleasePort` adapter refuses a `plaintext: true` request in its `decide`, before T70's `decide`, with a typed code T94l's ADR names. Nothing is recorded or decrypted. A reference-only export passes, and T94l's AC1 holds a case showing both. T94l.1 replaces that refusal with this deliverable's gate. T94l's delivery adapters, routed by `recipient.id` (`release.ts:139`), and its `decrypt`, which retires the scope's port after each read unless a driven run holds it, are first exercised by T94l.1's plaintext cases, one of which shows no scope's port left open after the export.

**Its price at the band's middle:** the deliverable about 217 (source plan 40, three `sdk` cases); the four plaintext cases about 184 (four `sdk` cases); R4's held-run rule and key zero-fill about 65 (source plan 8, one `sdk` case). About 465 in all, of which ruling 3's "about 400" is the first two.

## 12. The revision under the coordinator's ruling 3 for T94l, with review 2, at 7ec430fe

Revised from 2026-12-02T14:30:21Z. Ruling 3 (`2026-12-02-T94l-ruling-3.txt`) was re-hashed against the coordinator's message before it was read, and equalled it, `6a2c833c…5bb3`. So did review 2 (`review-2.md`), `f1dfb1bc…b6b6`, which I then read in full. The repository was read only through `git show` at 7ec430fe. Every anchor the review's replacements cite was re-read there and holds:
- `composed-engine.ts:137`, `:181`, `:193`, `:279–295` and `:416–428`;
- `composed-run.ts:294–299`;
- `custody.ts:871–873`;
- `governance.ts:184`, `:239–242`, `:739`, `:795`, `:857`, `:872–875` and `:938–942`;
- `erase.ts:712`; `content.ts:79` and `:106–107`; `release.ts:139`; `bodies.ts:613`;
- `test/live-support.ts:34–39`; `roles.ts:215`.

### 12.1 Each replacement

| replacement | disposition | why |
|---|---|---|
| R1 | applied | deliverable 5's `authorize` |
| R2, R2b | applied | deliverable 5's tests; AC5 |
| ruling 3, point 2's case | added | deliverable 5: "a closed session's erase, and its export's reservation, are each refused `not_authenticated` before any record"; AC5 |
| R3 | applied | deliverable 5's export reservation, as written |
| R4 | applied | in the moved deliverable, notes.md § 11.1, since the meter left with cut 1 |
| R5 | applied, as a cut taken | deliverable 8 names the move, deliverable 1 keeps its reference-only and refusal halves, and the four plaintext cases are in § 11.2. **Modified:** deliverable 2's delivered-chunks clause moved too, since a reference-only export delivers no byte; deliverable 2's case now shows a reference-only export to a configured destination receiving no byte |
| R6 | applied | the Notes' conditional cut, with the interim |
| R7 | modified | the figure with both cuts is about 975 at my per-file prices, which count review 2's fixes; the Notes state R7's 890 beside it |
| R7b | applied, as a cut taken | AC2 reads "Moved to T94l.1 …", and AC1's and AC3's plaintext halves moved with it |
| R8, R9, R10 | applied | deliverable 5 (governance) |
| R11 | applied | deliverable 3's `ledger` case. The composed case keeps its first half, for a reference-only export naming no source scope; its later-erasure half is in § 11.2 |
| R12 | applied | deliverable 2. A test bullet was added for the start-time refusal, since every new behaviour needs one |
| R13 | applied | deliverable 4 |
| R14 | modified | "a driven run's sandbox fence or meter" reads "a driven run's sandbox fence": the meter left with cut 1 |
| R15, R16 | applied | deliverables 6 and 7 |
| R17 | applied | deliverable 10's D-T70-8 note, which also names the disclosure clause (ruling 3) |
| L:R1, L:R4, L:R5 | applied | § 8 (T94m, T94n) |
| L:R2, L:R2b | applied | note 6.1, which also names the disclosure clause with the plaintext cases. Note 6.2 names the disclosure-budget clause too |
| L:R3 | applied | § 5, with the new 5.2 (a) on T94f's contract and (b) on T94h's. The D-T70-8 decider-path notes are T94l.1's (§ 8) |
| L:R6 | applied, as a cut taken | the `## Plan extensions` line names the disclosure gate with the plaintext cases (about 400) as taken by ruling 3. The erase coordinator is the one conditional cut |
| L:R7 | applied, as a cut taken | § 8's T94l.1 size: about 1,400, or about 1,465 with R4 priced in |

Nothing was left unapplied.

### 12.2 The interim (ruling 3, point 3)

A plaintext export is refused in the `ReleasePort` adapter's `decide`, before T70's `decide`, with a typed code the ADR names. So the engine answers refused with nothing recorded or decrypted (`content.ts:226–229`). Refusing in `open` instead would record the decision first and answer `accepted` with `stopped` (`content.ts:232–248`). A reference-only export passes. Deliverable 1's first case shows both, with the byte scan.

### 12.3 The size, by deliverable and by file

At the band's middle (source plan × 1.975; an `sdk` case 46, a `ledger` kit case 40):

| deliverable | source plan → middle | cases → middle | total |
|---|---|---|---|
| 1 the release, with the interim refusal | 55 → 109 | 2 → 92 | 201 |
| 2 the export configuration, with the start-time id check | 25 → 49 | 2 → 92 | 141 |
| 3 the provenance | ledger 25 → 49; sdk 10 → 20 | 2 ledger → 80; 3 sdk → 138 | 287 |
| 4 governance, with the ports' retirement | 32 → 63 | 4 → 184 | 247 |
| 5 the erase coordinator, with the reservation and the closed-session case | 72 → 142 | 5 → 230 | 372 |
| 6 the surface, with the interim refusals | 15 → 30 | 1 + assertions → 56 | 86 |
| 7 the scan's additions | — | 10 | 10 |
| **T94l** | | | **about 1,345** |

- **By file:** `ledger` about 130 (source 49, tests 80); `sdk` `src/defaults/` about 415; `sdk`'s tests about 800 (17 cases, the added assertions and the scan).
- **The landing range:** about 1,180 to 1,510, from 1.75 to 2.2 times the plan and 40 to 52 lines a case.
- **Against ruling 3's "about 1,325":** about 20 higher, because R12's start-time id check carries a case and R13's retirement a source line per call.
- **The conditional plan-check cut:** deliverable 5, about 370, to T94o, leaving about 975.

**Cut 1's figure:** the gate about 217 (source plan 40, three cases) and the four plaintext cases about 184 come to about 400, as ruling 3 says. R4's held-run rule and key zero-fill add about 65, so T94l.1's figure is about 1,465 (§ 8).

### 12.4 The dry run, and the lengths

**How it ran.** One copy, a `git archive 7ec430fe` extract made at 2026-12-02T14:37:22Z in `mktemp -d "<scratch>/T94l-draft/copy.XXXXXX"`, at 36 GiB free. On it, two runs, each in the foreground and one at a time, of `check-build-memory.sh <copy> --json <copy>/tmp/<name>.json --now <the clock>`, with `TMPDIR` inside the copy. The baseline ran at `--now 2026-12-02T14:37:22Z`. The drafts were filled with the stamp `2026-12-02T14:38:36Z`, read from the clock just before, and checked at `--now 2026-12-02T14:38:36Z`. No stamp was ahead of the clock. The copy was deleted at 2026-12-02T14:40:18Z, and its deletion confirmed.

**The baseline:** no violations, and 65 warnings, the coordinator's 65 accepted lines.

**With the drafts** (this contract and its row after T94k.3's; the filled `## Plan extensions` line; the PHASE LOG line with base `a94a4c9` and chain tip `stevenvitali/heniochos-spec1-t94k-3`; the CURRENT STATE edit; notes 6.1 to 6.4 at the end of D-T94-1's, D-T70-8's, D-T84-5's and D-T50-4's status cells): no violations, and 67 warnings. Every accepted line was printed, plus two:
- this insert's `reqindex` line, the accepted line of ledger lines § 7;
- `nextTicket 'T94l' … ('T94k.3')`, from T94k.3's unlanded row.

No `clock` warning appeared, and no other.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,692 bytes as written, and 1,719 filled at its longest (a 7-character base, `stevenvitali/heniochos-spec1-t94k-3`, `three`, a day date). Both are under 2,048;
- the chain row 1,049; the `## Plan extensions` line 4,042 as written;
- notes 5.1 908, 5.2 (a) 551 and 5.2 (b) 581;
- the DEFERRALS notes: 6.1 756, 6.2 506, 6.3 349 and 6.4 474, none holding a `|`.

### 12.5 Points for the coordinator

1. **Cut 1, taken.** The disclosure gate and the plaintext cases are in notes.md § 11 (lines 371 to 428), byte for byte, for T94l.1's START. With review 2's R4, T94l.1's figure is about 1,465.
2. **The interim refusal is in the adapter's `decide`,** so nothing is recorded (§ 12.2).
3. **R5's reach.** Deliverable 2's delivered-chunks clause also moved, since only a plaintext export delivers.
4. **T94l is about 1,345,** about 20 over ruling 3's figure, for the reasons in § 12.3. The conditional cut leaves about 975.
5. **Notes to carry:** 5.2's notes on T94f's and T94h's contracts are T94l's. The D-T70-8 decider-path notes on T94e, T94h, T94j, T94j.1 and T94k.1 are T94l.1's (§ 8).
6. **T94m** stays at about 1,705 to 2,065 with D-T84-5's items. Its own revision decides whether it splits.

No stop.

### 12.6 Host safety

My scratch directory, `…/scratchpad/T94l-draft/`, held only my two scripts, a clock-stamp file and the validator copy, and it is deleted after this revision. Nothing was written to the scratchpad root or to `/tmp`, and no file outside `inserts/T94l/` was edited. No build, test, install or network was run, and `.env`, `local-only-docs/` and the term list were not opened.

## 13. The pre-review re-check at T94k.3's close, under the coordinator's ruling 4 for T94l

Re-checked from 2026-12-02T15:03:48Z. Ruling 4 (`2026-12-02-T94l-ruling-4.txt`) was re-hashed against the coordinator's message before it was read, and equalled it, `56a7e594…07c0`. These were re-hashed and equalled their figures:
- the chain notes `32d0a60e…5b91`;
- the accepted warnings `bf116fb6…3da`;
- my three files as returned: the contract `c7576a61…8b89`, the ledger lines `d021b075…362e` and the notes `3ee01425…a4dc`.

I read ADR-323 and the chain notes' T94k.3 section at 6d43787 (PR #136). The repository was read only through `git show` and `git diff` at a94a4c9, 7ec430fe and 6d43787.

### 13.1 The lines re-cited

`git diff --stat a94a4c9 6d43787` shows that T94k.3 changed, of my cited files, only `sdk`'s `composed-run.ts` and `package.json`. `git diff --quiet a94a4c9 6d43787` holds for every other cited file: `composed-engine.ts`, `roles.ts`, `live.ts`, `run-egress.ts`, `run-broker.ts`, `run-context.ts`, `test/live-support.ts`, `kernel/src/content.ts`, `authority`'s `release.ts`, `identity.ts`, `decide.ts`, `flow.ts`, `secret.ts`, `scopes.ts` and `continuation.ts`, `contracts`' `vocabulary.ts`, `bodies.ts`, `compute/index.ts` and `engine/registry.ts`, `context/src/assemble.ts`, `budget/src/lease.ts`, `ledger`'s `governance.ts`, `ledger.ts`, `erase.ts` and `journal.ts`, `keystore`'s `keystore.ts` and `custody.ts`, `egress`' `client.ts`, `secrets.ts` and `broker.ts`, `kind-fields.json` and `tooling/api/semver.mjs`.

**`packages/sdk/src/defaults/composed-run.ts`, at 6d43787:**

| cited for | was (a94a4c9) | now | where |
|---|---|---|---|
| the recorded placements recovery's fence stops | :266 | :278 | contract Load; deliverable 5's `compute` |
| `StartedRun` | :294–299 | :325–330 | contract Load and deliverable 9's census reading; ledger lines § 8 (T94l.1) |
| the run sandbox's `fence` | :1036 | :1096 | contract Load, deliverable 5 and deliverable 9 |
| `runEgress` and `broker.decide` | :955–970 | :1015–1030 | ledger lines § 8 (T94l.1) |
| the composed env with its rejecting `sink` | :1624–1631 | :1704–1707 | ledger lines § 8 (T94l.1) |
| the resumer port's `finish` | :1327–1365 | :1397–1435 | ledger lines § 8 (T94l.1) |

**`packages/sdk/package.json`:** `ledger ^0.17.0` is still :46. The version is 0.12.1, and `tools` is 0.4.2. The contract's version line says so, and the seam sizes `sdk`'s move from 0.12.1.

**Left as moved:** notes.md § 11.1 is byte for byte, so its `composed-run.ts:294–299` stands. It reads :325–330 at 6d43787, and ledger lines § 8 gives T94l.1's drafter the new line.

### 13.2 The census, re-confirmed (ruling 4, point 2)

At 6d43787 the census passes for `sdk`, and krn-224 reads it passed (ADR-323; chain notes, T94k.3). T94l keeps it passing with no change to `test/census.ts`:
- **No shipped cell gains a component.** The release, the export configuration, the provenance export, governance and the coordinator are no plan's instances.
- **No `RunEnv` seam is added** to the five the kernel calls (ADR-323 decision 4). Every binding is in the engine plane at the role's start. The coordinator's `compute` reads a driven run's fence through an internal `StartedRun` member, which is no seam and no counted call.
- **No stand-in member is needed.** The census world drives `startCensusRun` over `startRun` and `buildRun`, never the engine plane (ADR-323 decisions 1 and 8). T94l adds no member to `CustodyKeystore` or `EgressBrokerHandle`. The engine plane's custody input gains `CustodyStart.scoped`, an existing member, outside the census world.
- **No new registered entry is required.** ADR-323 decision 7's 39 entries are the parts the start binds on the run, and T94l binds its parts in the engine plane. Any entry the worker chooses to register has its production call site in `startEnginePlane`, reachable from `src/index.ts`.

Deliverable 9's census reading now says this, citing ADR-323. The ledger lines' § 8 note for T94l.1 cites ADR-323 decisions 1, 7, 8 and 9 for its flow binder, which does run on every census run.

### 13.3 The records (ruling 4, point 3)

- **The chain row** sits directly after T94k.3's `95k` row. The dry run confirmed it.
- **The PHASE LOG line** now carries base `6d43787` and chain tip `stevenvitali/heniochos-spec1-t94k-3` in place of the placeholders. Its other placeholders are `<date>` and `<rounds>`.
- **The CURRENT STATE edit** is nextTicket T95 to T94l. At 6d43787 the lines read `nextTicket: T95` and `updatedAt: 2026-12-02T14:59:40Z`, with `lastCompleted: T94k.3` and `chainTip: stevenvitali/heniochos-spec1-t94k-3`.
- **The notes, re-grepped at 6d43787.** T94k.3's close changed only `DEFERRALS.md` among the tickets, noting D-T94-3, D-T26-1, D-T94-1 and D-T94g.1-1. My four DEFERRALS notes repeat none of them, and the rows they go on (D-T94-1, D-T70-8, D-T84-5, D-T50-4) still end in a `OPEN — …` status cell. No contract took a note at T94k.3's close, so notes 5.1 and 5.2 stand.
- **The ADRs** are ADR-324 and ADR-325, named in AC10.
- **The size** is unchanged at about 1,345, since no re-cite moved it.

### 13.4 The dry run, and the lengths

**How it ran.** One copy, a `git archive 6d43787` extract made at 2026-12-02T15:07:09Z in `mktemp -d "<scratch>/T94l-draft/copy.XXXXXX"`, at 36 GiB free, with no stub. On it, two runs, each in the foreground and one at a time, of `check-build-memory.sh <copy> --json <copy>/tmp/<name>.json --now <the clock>`, with `TMPDIR` inside the copy:
- the baseline at `--now 2026-12-02T15:07:09Z`;
- the drafts, filled with the stamp `2026-12-02T15:07:51Z` read from the clock, and checked at `--now 2026-12-02T15:07:51Z`.

The copy was deleted at 2026-12-02T15:08:27Z, and its deletion confirmed.

**The baseline:** no violations, and 65 warnings, the coordinator's 65 accepted lines.

**With the drafts** (this contract and its row after T94k.3's; the filled `## Plan extensions` line; the PHASE LOG line; the CURRENT STATE edit from T95; notes 6.1 to 6.4): no violations, and 66 warnings. Every accepted line was printed, plus this insert's `reqindex` line, the accepted line of ledger lines § 7. No `nextTicket` warning appeared, and no `clock` warning or other.

**The lengths** (`wc -c`, without the newline):
- the PHASE LOG line: 1,718 bytes as written, and 1,719 filled (a day date and `three`), under 2,048;
- the chain row 1,049; the `## Plan extensions` line 4,254 as written;
- notes 5.1 908, 5.2 (a) 551 and 5.2 (b) 581;
- the DEFERRALS notes: 6.1 756, 6.2 506, 6.3 349 and 6.4 474, none holding a `|`.

### 13.5 Points for the coordinator

1. Only `composed-run.ts` moved under T94k.3, and the six cites are re-pointed (§ 13.1). notes.md § 11.1 keeps its byte-for-byte `:294–299`, which reads `:325–330` now.
2. The census answer holds on all four counts (§ 13.2). T94l.1's flow binder is the one later item that adds work to every census run, and its note cites ADR-323's measured 2 s for the 49 runs.
3. The PHASE LOG line now names base and chain tip, so only `<date>` and `<rounds>` remain for you to fill.

No stop.

### 13.6 Host safety

My scratch directory, `…/scratchpad/T94l-draft/`, held only my two scripts, a path file and the validator copy, and it is deleted after this re-check. Nothing was written to the scratchpad root or to `/tmp`, and no file outside `inserts/T94l/` was edited. No build, test, install or network was run, and `.env`, `local-only-docs/` and the term list were not opened.
