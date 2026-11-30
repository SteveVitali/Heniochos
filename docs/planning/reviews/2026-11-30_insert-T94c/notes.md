# T94c drafter notes

Drafted by the T94c insert drafter (Claude Code, claude-opus-5-5, xhigh), started 2026-11-29T19:04:56Z. Every code citation is at e97e058, T94's close, read with `git show`, `ls-tree` and `grep` from the main checkout. Nothing in the build worktree was read.

## 1. Inputs

Each input was re-hashed before it was read, and every hash equalled START's:
- the START file, `a62cd7e0…8e29`;
- T94's plan checks, `f4858ada…10b4` and `a3197f95…5f24c`, and its run-ledger plan, `f991536d…6160`;
- T94's rulings 1 and 2, `a9ba588a…91d0` and `38e8e59c…05bc`;
- the D-T94-4 routing, `bedb0bce…20e1`;
- T94a's rulings 0 and 1, `eef1caf8…8e13` and `5566ed78…042f`;
- T94b's rulings 0, 1 and 2, `b5f0aec1…2733`, `04a3a4ef…af61` and `d6a6cdce…fbbfb`;
- T94a's draft and ledger lines, `94564c91…5f27` and `64d08c98…c66b`;
- T94b's draft and ledger lines, `b8786931…5e5e` and `f9db01fb…427a`.

## 2. The estimate, and why the scope cannot fit

START's scope is items 1 to 6. Re-read row by row (§ 7), it binds about twenty rows across seven planes of the composed run:
1. compose and the kernel's construction;
2. authority and the sandbox at admission;
3. verification;
4. the tools plane;
5. budget;
6. the model client's per-run ports;
7. the broker's per-run bindings.

Raw estimates by plane, formatted code with tests, before any conditional cut:

| plane | rows and items | raw |
|---|---|---|
| P1 compose and the kernel | D-T94-4 (about 140, or 115 if no `contracts` break), the instance producers (about 120), the run's start and its test support (about 270) | ~530 |
| P2 admission and the sandbox | D-T49-4 (~180), D-T55-6's three bindings (~110, moved in, § 5), D-T46-7 with its two kinds (~230), D-T48-3 (~80), D-T61-4's imported secret (~40), D-T90a-2's admission (~30), D-T64a-1's real-backend cells (~250) | ~920 |
| P3 verification | D-T87a-6 (~90), D-T89-5 (~60), D-T89a-4 (~150) | ~300 |
| P4 the tools plane | D-T68-5 (~200), D-T69-5 (~150, more with its body revision), D-T69-6 and D-T90b-5 (~80) | ~430 |
| P5 budget | D-T36-6 (~100), D-T77a-1 (~55) | ~155 |
| P6 the model client | D-T44-8 (~110), REQ-SEC-440 (~70) | ~180 |
| P7 the broker | D-T59-5's bindings half (~450), D-T32-5's every-run binding (~60), REQ-SEC-521's composed check (~80), D-T61-4's fingerprint refusal (~30) | ~620 |
| T94a's deliverable 4 and AC4 | moved here by the coordinator's ruling 1 for T94a's worker, after this table was first drawn (§ 12) | ~410 |
| **total** | | **~3,545, about 3,100 to 4,100; centre near 3,600 with shared harness growth** |

T94b's two conditional cuts add up to about 130 more: AC6 (about 60) and the AC5 fingerprint case (about 70). T94a's first cut is now taken (in the table), and its second, the placement checks, is not.

**Cross-checks:**
- T94's plan check put about 130 raw per row, including the proof on a real store. Item 2's thirteen rows came to about 1,300.
- T94a's and T94b's drafters each came in about 40% over their plan-check slices (about 1,450 against 1,000, and about 1,475 against 1,050).
- Applied here, item 2 alone is about 1,820, and items 1 and 3 to 5 add about 900. That gives about 2,700, the low end of my range.
- Recent tickets ran 17–90% over their own plan checks (chain notes, T86 to T93a).

So the scope is about 1.8 times the read budget at its low end, before T94a's deliverable 4, and about two times with it. No in-ticket cut of a few hundred lines makes it fit.

## 3. The cut (proposed)

**Three slices, at the plane seams, in dependency order.** Each later slice replaces a listed stand-in of the earlier one, through one typed kernel or part seam.

| slice | holds | raw centre | seam to the next |
|---|---|---|---|
| **T94c (95c)** | P1, P2 without D-T64a-1's cells, and P3's start clauses (D-T87a-6, D-T89-5). That is the run's start up to its command path. | ~1,500 (1,250–1,800) | the kernel's `tools`, `output` and `registry` deps, the model client's `content` and `identify`, and the call recorder |
| **T94d (95d), new** | P4, P6's D-T44-8, D-T64a-1's real-backend cells, D-T90a-2's command path and D-T89a-4. That is the run's work: tool and model calls, and the composed cells on the real backend. | ~1,050 (+60 conditional) | the kernel's `guard` journal, the broker client's per-run deps, and `KernelDeps.credentials` |
| **T94e (95e), new** | P5, P6's REQ-SEC-440, P7, and T94a's deliverable 4 and AC4 with D-T32-5 whole. That is spend and secrets. | ~1,315 (+70 conditional) | — |

**Why this seam.**
- T94c's slice binds `compose`, `kernel`, `authority`, `sandbox`, `effects` and `verify`.
- T94d's binds `tools` and `model`.
- T94e's binds `budget`, `egress` and `keystore` through the broker client.

Each later plane is one kernel dep or one part seam the earlier slice stands in. That is T94b's listed-stand-in pattern, `coding-run.mjs:407–615`'s seams made production one plane at a time. D-T64a-1's cells and D-T90a-2's command path go with the tools plane, because they are commands run through it on the real backend. D-T89a-4 goes there too, because it is T89a's real-backend pattern.

**Why not two slices.** The best two-way cut found was about 1,620 and about 1,600:
- T94c as P1 and P2 with P3's start clauses;
- the rest as one insert.

Both sit within about 9% of the read budget, while recent tickets ran 17–90% over their plan checks. Each would very likely trip its own plan check and split again, costing a further drafting and review round.

**Why re-letter rather than move rows into the later inserts.** The grammar allows one suffix letter (`^[0-9]{2,3}[a-z]?_`), so there is no slot between 095c and 095d. Each of T94d to T94g was about 1,300 raw in T94's plan check, at its own threshold. Moving about 1,950 raw into them would put each over.

The dependency order also forbids appending the new slices after T94g:
- resume (old T94d) rebinds the tools plane and restarts the broker (D-T78-4, D-T59-5);
- the census (old T94g) must be last (ruling 2: "T94g comes after T94c and T94e").

So the honest form is re-lettering. The four uncommitted later inserts become T94f to T94i, each with its scope unchanged:
- resume and approvals: T94d to T94f;
- context: T94e to T94g;
- the engine: T94f to T94h;
- eval, census and docs: T94g to T94i.

D-T94-1 takes the coordinator's dated note (ledger-lines § 6).

**The re-lettering's cost.** T94a's and T94b's contracts name the later inserts by letter many times. Both land before T94c's insert commits, so ledger-lines § 5.2 and § 5.3 draft one dated note on each that points every reference to its new insert. If the coordinator rules before T94b's review round 2, T94b's draft could take the new letters in place instead.

## 4. D-T94-4's form

**The evidence** (at e97e058):
- `SLOT_CATALOGUE` (`contracts/src/compose/vocabulary.ts:95–110`) gives `context/compact@1`, `model/request@1` and `tools/args@1` the same kind (`chain`), cardinality (`0..many`) and removability (true), at :102, :104 and :106. They differ only in `key` and `owner`. `SlotContractSchema` has no other member (`sources/compose.ts:47–60`).
- `assemble` refuses a non-function chain filler at create (`assemble.ts:307–309`). `slot(key)` returns guarded fillers, and `chain(key)` calls each as a stage (:396–409).
- `intercept` fronts an object with a proxy whose non-function members read through (`intercept.ts:20–45`). So a guarded `CompactionStrategy` keeps its `instance` and `kind`.
- `resolve.ts:251` sorts a chain slot's members by declared ordering. That is the "ordered strategy list" K7:244 names.

**The forms:**
- **(a) An optional member on `SlotContract`,** naming a chain slot's filler form (stage or strategy), set to the strategy form on `context/compact@1`. compose's check reads it.
  - Semver: `SlotContract`'s printed signature changes (`contracts/api/compose.api.json:412–426`), which `tooling/api/semver.mjs:175–181` sizes `signature-changed`, **major**. `heniochos/slot-contract@1`'s digest also moves, `schema-changed`, minor (:262–263).
  - So the likely verdict is major: `contracts` 0.35.0, all 22 peer ranges, and `CONTRACTS_MAJOR` and the reference literal at `"0.35"`. T90a's additive value on `StrategyDeclaration` sized major in the same way (chain notes, T90a), and so did T93b's honest form.
  - This is the form the routing describes: "keyed by what the catalogue says about the slot".
- **(a′) A sibling export in `contracts/compose`'s catalogue module,** for example a frozen map from chain slot key to filler form, held by a test to name only chain slots of `SLOT_CATALOGUE`.
  - Semver: `export-added`, minor-sized, so `contracts` 0.34.1 with no peer range moving.
  - The catalogue module stays the one source, but `SlotContract` does not carry the shape.
- **(b) A compose-only rule over existing catalogue data.** No existing member tells the three chain slots apart except `key` and `owner`. So (b) is the hard-coded key, which the routing names as the fallback.
  - Semver: a `compose` source change with no export change, so `compose` moves alone.

**Recommendation:** (a), if the coordinator authorizes `contracts` 0.35.0. The precedents are T90a's and T93b's breaking moves, both on operator answers, so the coordinator may want the operator's word. If not, (a′) is the additive alternative. The contract is written for (a), with a stop if START does not authorize the breaking move. A ruling for (a′) changes deliverable 1's form paragraph, its semver bullet, AC1's last clause and AC12's first ADR's member line. Nothing else changes.

## 5. Findings that shape the contract

1. **The instance producers need the kernel's binder to order them.**
   - The ledger attributes each draft to the first header producer whose part owns the kind (`ledger/src/ledger.ts:592–601`, used at :688–692 and :1513).
   - `ledgerOf` appends the composition's producers after `KERNEL_PRODUCERS` (`kernel/src/assembly.ts:45–46`), and `KERNEL_PRODUCERS` names `{ part: "verify" }` (`kernel.ts:229–239`).
   - So ruling 2's route, "through T90's binder option `producers`", can never attribute `tests-pass`'s verdicts to its instance.
   - The contract makes `ledgerOf` place a composition producer that names an instance before the part-only producer of its part. That is a narrow `kernel` change and a coordinator decision point.
   - The alternative, an `sdk` wrapper that reorders producers inside the ledger seam, is mechanism in `sdk` (§12.6: any hook `sdk` needs becomes a typed public seam). The contract records it as rejected.
   - `context` and `instructions` have no part-only producer in `KERNEL_PRODUCERS`, so their instance producers are chosen as they are. The kernel produces none of their kinds at e97e058 (they land with T94g's bindings).
   - Attribution is by part, so the reading is one non-silent composed component per part. The shipped definitions meet it (`sdk/src/defaults/coding.ts:110–158`).
2. **The decision point is the run's start.**
   - D-T55-6's three composition bindings are the point built from `RunAuthority`, the point as the effect gate's `decide` with `drafts`, and its `guard` as the sandbox's `authorizations` (the row's 2026-11-18 note). `createDecisionPoint` returns exactly `point`, `guard`, `drafts` and `approved` (`authority/src/point.ts:92–109, :247`).
   - The run's effect gate requires `decide` and `decisionDrafts` (`effects/src/gate.ts:162–180`), and T94c builds that gate.
   - D-T64a-1's "a policy-denied tool never re-enabled by a permissive sandbox setting", and D-T59-5's "a miss commits the real `authority.decision.recorded`", both need the real point.
   - So the contract proposes moving the three bindings into T94c. D-T55-6's approval clauses stay with resume and approvals (T94f): `requirements`, `current`, the decide-time ask's record and `approved`.
   - This is a coordinator decision point. It is also the contract's second fallback cut.
3. **D-T46-7 needs two kinds stated.** The sandbox core's recorder records `admission`, `reference`, `weakening-refused` and `materialized` facts before it answers (`sandbox/src/sandbox.ts:82–96`).
   - `sandbox.probe.recorded` and `sandbox.session.created` are registered with `versions: "unknown"` and have no `kind-fields.json` entry. Their source payloads are S2:535–552, by `docs/design/X1_artifacts/event-registry.csv:339, :341`.
   - A refused weakening is recorded as authority's deny (D-T31-4, DONE by T74).
   - So T94c states the two bodies additively, in T77a's and T87a's form. This is the contract's first fallback cut.
4. **The reference agent needs the gate to run at all.** `unmetRequirement` reads `validators` as met only with `deps.completion` (`kernel.ts:866–869`), and the run is refused `unsupported_requirement` otherwise (:941–950). So D-T87a-6's and D-T89-5's start clauses stay in T94c, while D-T89a-4 moves with the real-backend cells.
5. **The run's command handle precedes admission.** The kernel takes `env` at start and calls the admission seam inside the run (`kernel.ts:770–777`). The contract asks the ADR to state how the run's handle resolves to the placement admission creates, with a stop if that needs a kernel change.
6. **No `sdk` test asserts `create_failed`.** T94 worked around D-T94-4: `sdk/test/digests.test.ts:180–204` assembles A1, and `reexports.test.ts:24–38` drops `compact` from the conversation definition. So there is no pin to convert, and those tests stay unchanged.

## 6. Requirement-index form

**Form A.** The index keeps REQ-DX-110 at T94. T94c lists only REQ-DX-110 in `## Requirement IDs`, so its one warning is:

```
~ reqindex: ticket 095c_T94c__composed-run-start-and-admission.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'
```

REQ-RUN-216 (T21), REQ-KRN-516 and REQ-KRN-522 (T75) are bound, not stamped. The validator reads every id in that section, prose included (`check-build-memory.sh:1214–1217`), so the contract names them in its Notes only.

## 7. The row-by-row binding table

Each row is re-read at e97e058. "Slice" is the proposed cut's.

| row | what it asks (short) | the seam | evidence at e97e058 | slice |
|---|---|---|---|---|
| D-T94-4 | `context/compact@1`'s strategy filler through compose | compose's create check over the catalogue's slot contract | `vocabulary.ts:102`; `assemble.ts:307–309`; `context/src/assembly.ts:27–29`; `compact.ts:126–137`; `binders.test.mjs:217–222`; ADR-296 d9 | T94c (first) |
| ruling 2 | instance-bearing producers for composed components (REQ-RUN-216) | `AssemblyDeps.producers` with `ledgerOf`'s order | `kernel/src/assembly.ts:26–27, :45–46`; `kernel.ts:229–239`; `ledger.ts:592–601`; `census.ts:111`; `coding.ts:73, :110–158`; `types.ts:406–415` | T94c |
| D-T49-4 | bind `createAuthority().admit` over the run's `SandboxProvider`, with placement roots, read forbids and egress presets; the egress check as `checkEnforceability`; refuse an unenforceable placement | `KernelDeps.admission`; `AuthorityDeps.egress`; `RunAdmission.backend` | `wiring.ts:113–138`; `admit.ts:82–147`; `authority/src/enforce.ts:62–67`; `egress/src/enforce.ts:41–45`; the row's 2026-11-19 note (kernel half met) | T94c |
| D-T90a-2 | admission over the real probe decides an `any` run; `ResumeBinding.probes` | `KernelDeps.admission` (start); `ResumeBinding.probes` (resume) | `authority/src/enforce.ts:105–131`; ADR-288; `wiring.ts:162–` | T94c (admission); T94d (command path on the real backend); T94f (probes) |
| D-T55-6 | the point from `RunAuthority`; as the gate's `decide` with `drafts`; `guard` as the sandbox's authorizations; the ask's record | `env.decide`; `EffectGateDeps.decide` and `decisionDrafts`; `SandboxDeps.authorizations` | `point.ts:59–109, :247`; `gate.ts:162–180`; `sandbox.ts:103–108`; `coding-run.mjs:444–453` (stand-in today) | T94c (three bindings, moved in); T94f (ask, `requirements`, `current`, `approved`) |
| D-T46-7 | the recorder's binding on the run; the three unstated sandbox kinds | `SandboxDeps.record` to the part sink | `sandbox.ts:82–96`; registry rows (`versions: "unknown"`); X1 registry :339, :341, which cite S2:535–552; D-T31-4 | T94c |
| D-T48-3 | the materialise hook to `materializeWorkspace` through `RunEnv.effects`; the resumed-run clause | `KernelDeps.materialize` | `wiring.ts:139–140`; `kernel.ts:1124–1135`; `materialize.ts:73–89, :237–240` | T94c (start); T94f (resume) |
| D-T87a-6 | `deps.completion` with the validators' seams; `{ part: "effects" }`; no validation record through the part sink in the section; `KERNEL_PRODUCERS` on takeover | `KernelDeps.completion`; `AssemblyDeps.producers` and `opened` | `completion.ts:53–87`; `kernel/src/assembly.ts:22–30`; `coding-run.mjs:464–497`; `kernel.ts:866–869, :941–950` | T94c (start); T94f (takeover) |
| D-T89-5 | `history` and `clock` on the gate; a held attempt closes the turn `awaiting_input`; a takeover continues the counts | `CompletionInputs.history` and `clock` | `completion.ts:31–38, :76–82`; ADR-285 | T94c (start); T94f (takeover) |
| D-T61-4 | composed run refuses a command with an imported secret in the environment; refuses a bound secret by fingerprint | the admission seam over T94b's builder; `MacosBackendDeps.fingerprints` | `backend.ts:419–426`; T94b ruling 1, point 2; the row's 2026-11-19 note | T94c (imported); T94e (fingerprint) |
| D-T89a-4 | the test command's `protection` from the two admissions; `capture` in the erasure scope with `custody` | `TestCommandDeps.protection` and `capture` | ADR-286; `verify-protected.test.mjs`; `verify-run.mjs` | T94d |
| D-T64a-1 | the composed cells of T64a's table on the real backend, the reader's widening refusal (met by T94a), and T64 AC8's workspace-or-project layer | admission and decision on the real backend, through the tools plane | the row; T94a ruling 0, point 4 | T94d |
| D-T68-5 | `OutputCheck`, `propose` over `intake`, `execute` over the executor's mapping, `tools.call.rejected`, repairs and model id, nested parent | `KernelDeps.tools` and `output` | `wiring.ts:99–106`; `coding-run.mjs:288–393` (stand-in today) | T94d |
| D-T69-5 | `execute` over `codingTools`' `run`; `SpillSeam`; settle `spill` (a body revision); the dispatch precondition | `KernelDeps.tools`; the content writer; `context`'s handles | the row; `coding-run.mjs:92–93` (`SPILL` unspilled) | T94d (the revision for REC.2 or `contracts`; the re-executed edit with T94f; the later request with T94g) |
| D-T69-6 | the kernel's timeout outcome through `timeoutOutcome`, or REC.2 | the tools plane's settle | the row's 2026-11-27 note | T94d |
| D-T90b-5 | the effects adapter settles a kernel-stopped call with the kernel's applied stop | the tools plane's effects adapter | `coding-run.mjs:314–333` (the harness's form) | T94d |
| D-T44-8 | the client's `content` port from the run's content writer and reader; `identify`; replay-fetch and `digest+artifact` checks | the model client's per-run seams | the row's 2026-11-16 note | T94d |
| D-T36-6 | the production accounting sink over `transact`, joint commit, history on takeover | the guard's `createLedgerJournal` sink | the row; `coding-run.mjs:109–147` (memory journal today) | T94e (takeover with T94f) |
| D-T77a-1 | `warnFraction` 0.8 and account funding; `ResumeBinding.usage` | `GuardFactory`'s config | the row's 2026-11-25 note; T94's 2026-11-21 note | T94e (fraction, funding); T94f (usage) |
| D-T59-5 (bindings half) | leases, `renew`, `interrupt`, the decider's deps, `keyed`, `append`, `compileBindings`, `bind`, `fingerprints`, `mint` and `revoke`, `content`, reflection revocation, the composed REQ-SEC-521 check; the restart on resume | the broker client's per-run deps | the row and its 2026-11-17 note; T94b ruling 0, item 3 | T94e (restart with T94f) |
| D-T32-5 (whole) | the custody report record (T94a's deliverable 4 and AC4: revision 2, its source, the client seam, the empty list, the census reading, the SQLite records), and revision 2 on every composed run at admission | egress's `bind` with the custody report seam, on the composed run's `bind` (D-T59-5) | T94a rulings 0 and 1; T94a's contract at 7671cd4, deliverable 4 and AC4; the coordinator's ruling 1 for T94a's worker | T94e |
| REQ-SEC-440 | `admitCredentialHandle` in the model route, with `operatorDirect` from the operator layer | `KernelDeps.credentials`; the model route | T94b ruling 2; `egress/src/secrets.ts:445–462` | T94e |
| REQ-SEC-521 | the composed check, re-checking T94a's placement table | tests over the composed run | T94a ruling 1, point 4 (b) | T94e |
| T94a's cuts | deliverable 4 (taken: with D-T32-5 above); repeated placement checks (not taken) | — | T94a ruling 1, point 5; the coordinator's ruling 1 for T94a's worker | T94e (deliverable 4); T94a keeps the checks |
| T94b's cuts | AC6's replay run; AC5's broker-sourced fingerprint case | — | T94b ruling 1, point 2 | T94d (AC6), T94e (AC5), if taken |

## 8. The size by file (T94c's slice)

| file or area | raw |
|---|---|
| `contracts`: the `SlotContract` member and catalogue value | ~15 |
| `contracts`: the two sandbox bodies | ~70 |
| `contracts` peer ranges and reference literal, if form (a)'s break is authorized | ~25 |
| `tooling/registry/kind-fields.json`: two entries | ~25 |
| `compose`: the check, and its tests | ~10 + 45 |
| `kernel`: `ledgerOf`'s precedence, and its test | ~10 + 40 |
| `sandbox`: two draft builders, and their tests | ~40 + 30 |
| `sdk` `src/defaults/`: the run's start ~130, admission ~100, decision point ~40, recorder ~40, materialise hook ~35, completion ~25, producers ~20, re-exports ~10 | ~400 |
| `sdk` tests: compaction ~60, run's start ~120, producers ~60, admission ~100, decision point ~70, recorder and materialise ~110, completion ~90, scan ~15 | ~625 |
| `tooling/test/`: the binders filler ~10; the real-`sandbox-exec` case ~180 | ~190 |
| **total** | **~1,500 (about 1,250 to 1,800)** |

Against a read budget of about 1,750, the headroom is about 17%. The contract's two fallback cuts, in order, are deliverable 6's recorder and kinds (about 250, to T94d) and deliverable 5's decision point (about 110, back to T94f).

## 9. Amendment notes

The grep was of every contract from row 96 on, at e97e058, for `T94`. It finds T95, T96, T97, T98, T99, T100, T103, T104 and T111. Each was read at its mentions:
- **T95, T97, T98 and T100** name T94 as the source of something T94c now holds. These are:
  - T95's flows and its install summary's enforcement;
  - T97's S1 probes through the composed build;
  - T98's "local fail-closed sandbox";
  - T100's composition and its producers.

  Each gets a note (ledger-lines § 5.4 to § 5.7).
- **T96 and T99** name only `sdk`'s surface and `LiveCoreComposition` (T94, T94b). No note.
- **T103** names T94 only in T93b's note, for the resume, which is T94f's. No note from T94c.
- **T104** names SD-182, and its REQ-SEC-521 composed cells are T94e's, so T94e's drafter writes it (ledger-lines § 8).
- **T111** names T94's re-export check. No note.

T94's, T94a's and T94b's own contracts get notes for the cut and the re-lettering (§ 5.1 to § 5.3).

## 10. Points for the coordinator

1. **The cut** (§ 3): three slices, with the four later inserts re-lettered T94f to T94i, and a dated note on D-T94-1. The alternative is to keep the scope whole at about 3,600 raw with T94a's deliverable 4.
2. **D-T94-4's form** (§ 4): form (a) with `contracts` 0.35.0, breaking, every peer range moving. The alternative is (a′), additive. The coordinator may want the operator's word on the breaking move, as T90a and T93b had.
3. **The kernel change** for the instance producers' order (§ 5.1), against ruling 2's "through T90's binder option `producers`" alone.
4. **Moving D-T55-6's three composition bindings into T94c** (§ 5.2), from resume and approvals.
5. **Whether T94b's draft takes the new letters in place** before its review round 2, or keeps them and takes ledger-lines § 5.3's note after it lands.
6. **T94a's deliverable 4's home under the cut** (§ 12). The coordinator's ruling 1 for T94a's worker gives it to T94c, so that the record's schema, producer and every-run binding stay in one ticket. Under the cut that binding is T94e's, so this draft sends deliverable 4 on to T94e with D-T32-5 whole. Keeping it in T94c would put T94c near 1,970 raw, over the read budget, and would split D-T59-5's `bind` clause between T94c and T94e.

## 11. The validator dry run

Run between 2026-11-29T19:38Z and 2026-11-29T19:51:13Z, with `bash ~/agent-skills/skills/build-memory/scripts/check-build-memory.sh . --json <inside>`. `TMPDIR` pointed inside each scratch copy, under my scratch directory, and each copy was deleted afterwards.
- **The baseline** is a `git archive e97e058` copy, unchanged: no violations and 48 warnings, the 48 lines of `accepted-warnings.txt`.
- **The copy with the drafts** is the same archive plus:
  - row 95a's file and row (T94a's draft and its ledger-lines block 1, standing in for the committed 7671cd4 row);
  - row 95b's file and row (T94b's draft and its block 1);
  - this contract and its chain row;
  - this ledger's § 2 line, with its placeholders filled;
  - § 3's PHASE LOG line, with the day form;
  - § 4's CURRENT STATE edit.
- **The result:** no violations, and 52 warnings, the baseline's 48 plus four new:
  - `~ reqindex: ticket 095a_T94a__sidecar-entry-and-policy-reader.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (T94a's, in its ledger lines);
  - `~ reqindex: ticket 095b_T94b__live-core-assembly-and-start-order.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (T94b's, in its ledger lines);
  - `~ reqindex: ticket 095c_T94c__composed-run-start-and-admission.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (this insert's, ledger-lines § 7);
  - `~ ledger: LEDGER nextTicket 'T94c' is not the lowest chain row that has not landed ('T94a'; …)`. This is an artefact of running at e97e058, where T94a and T94b have not landed. At T94b's close it does not fire, and it needs no accepted-warning line.
- **The grammar.** `095c` was accepted with rows 95a and 95b present, and no filename or sequence violation was reported.
- **The PHASE LOG line:** 1,964 bytes with the placeholders as written, and 1,987 bytes filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94b` and `two`. Both are under 2,048.
- **Four runs.** I ran the copy with the drafts four times as the drafts changed. The last run is on the files as returned. Each gave the same 52 warnings and no violation.

## 12. The coordinator's note on T94a's first cut

The note came mid-draft, after § 2's table was first drawn. It cites the coordinator's ruling 1 for T94a's worker, `docs/planning/work/_coordinator/2026-11-29-T94a-worker-ruling-1.txt`, SHA256 `a651e057c3b677e9fd24ddff3b1464279710ffa7db6b5e963bc8fc231cd65585`, re-hashed equal and read.
- **What the ruling says.** T94a's deliverable 4 and AC4 (about 410 raw) move to T94c with D-T32-5 whole, because T94c binds revision 2 to every composed run, so the record's schema, its producer and its binding stay in one ticket. T94a's second cut is not taken, and T94b's two cuts stay conditional.
- **What I read.** T94a's committed contract at 7671cd4 (SHA256 `87170d16…6693` as `git show` gives it): deliverable 4 (:266–297), AC4 (:457–465), the stop rule (:375–382) and the Notes' cuts (:609–611).
- **Where it goes under the cut.** The every-run binding is recorded through egress's `bind` on the composed run, which is D-T59-5's `bind` clause ("then `bind` in the header group after `authority.grants.bound`", the row's 2026-11-17 note). That clause is in the spend-and-secrets slice, T94e. So the ruling's own reason puts deliverable 4 in T94e with it. T94c's slice is unchanged at about 1,500, and T94e becomes about 1,315, with T94b's AC5 cut (about 70) still conditional.
- **If the cut is not ruled,** T94c's whole scope is about 3,600 raw, and deliverable 4 is T94c's as the ruling says.

## 13. Revision 1 (the coordinator's ruling 1 for T94c)

Revised from 2026-11-29T21:14:24Z, reading at 7671cd4, T94a's insert commit. Every input was re-hashed equal:
- ruling 1, `docs/planning/work/_coordinator/2026-11-29-T94c-ruling-1.txt`, `a5ce26ee…d123`;
- ruling 0, `2026-11-29-T94c-ruling-0.txt`, `40fb80c1…63f8`;
- review 1, `docs/planning/work/BUILD/inserts/T94c/review-1.md`, `d229c349…ef7a`;
- the operator decisions record, `2026-11-20-operator-decisions.txt`, `0672cee0…584a`, which is addendum 19, item 27's hash as review 1 cites it. I hashed it and did not read it; the operator's words are quoted from ruling 0.

**The reading point.** `git diff --stat e97e058 7671cd4` changes no package, only docs: T94a's insert, its reviews, six contracts' notes, the manifest's 95a row, and four DEFERRALS flips (D-T78-3, D-T86-2, D-T92-4 and D-T93-3, none of them mine). So every code line the draft cites at e97e058 holds at 7671cd4, and the contract now names 7671cd4.

Re-checked at 7671cd4:
- every row's line (D-T94-1 :502, D-T94-4 :505, D-T49-4 :246, D-T46-7 :233, D-T64a-1 :317, D-T56-5 :281, D-T55-6 :276);
- T94a's cited lines: deliverable 4 :266–297, AC4 :457–465, the stop rule :375–382 (its `contracts` and store-record items :378–379), and the one-run-at-a-time limit :197 and :492.

**Ruling 0, applied.**
- Point 1: the cut and the re-lettering. The ledger lines' conditional is dropped and `<cut ruling>` is filled.
- Point 2: form (a) by the operator's answer, addendum 19, item 27, so the stop on an unauthorized break is gone. (a′) is dropped from the ledger lines, and the ADR records both forms with their verdicts, as T93b's did.
- Point 3: the `kernel` change, narrowed to `tests-pass`'s precedence, red first.
- Point 4: D-T55-6's three bindings moved in.
- Point 5: T94a's deliverable 4 to T94e.
- Point 6: T94b takes the new letters in place, so § 5.3 is deleted.

**Ruling 1's coordinator points, applied.**
- **Selection (finding 4).** D-T56-5's selection clause moves into T94c. The review's text replaces the decision-contexts stand-in line, and deliverable 4's `RunAdmission` list gains `selection`, with its preset and command rules in the grants record. D-T56-5 takes a dated note, and the stop rule is reworded.
- **Bound and tariff (finding 5).** They go to T94e as listed stand-ins, with the review's text. They are in T94e's Out of scope, the ledger's T94e drafter note, and D-T94-1's note.
- **The cut order (findings 15 and 16).** The first cut is now the real-`sandbox-exec` case to T94d. The second is deliverable 5 to T94d with D-T87a-6's real-authority clause. The recorder cut is dropped, following the ruling's list of two.
- **The borderline point.** `heniochos/slot-contract@1` is edited in place, with the reading in deliverable 1 and AC12.
- **Notes for later inserts.**
  - T94d gets the conditional cuts.
  - T94e gets the bound and tariff, the one-run-at-a-time limit for its per-run broker, and the `^0.35.0` reading of T94a's deliverable 4.
  - T94f gets D-T56-5's other clauses.

**Review 1's eighteen findings, applied.**
1. § 5.3 deleted; § 2 and § 3 now read six contracts. The re-lettering bullet in § 8 is deleted.
2. § 6: the review's three replacements and its added sentence, in its exact text.
3. Deliverable 4 takes the review's exact text:
   - a `createAuthority` for each run's admission;
   - the order of `deps.header`, `recorded` and `RunAuthority`;
   - `env.decide` deferring to the point;
   - a bounded-wait test.
4. Selection, as above.
5. Bound and tariff, as above.
6. D-T49-4 and D-T46-7 flip or carry their met notes, with D-T64a-1's D-T46-7 cells. The four rows take their notes with their inserts. This is in deliverable 11 and AC11.
7. Deliverable 7 and AC7 take the section and clock cases.
8. Ruling 0's lines:
   - L46: ruling 0, the addendum and ruling 1 in Load;
   - L104: authorization;
   - L257: the stop rule;
   - L309: AC1;
   - L142: red first;
   - L16, L175, L275, L454, L468 and L473 cite ruling 0;
   - the ledger lines' conditional, `<cut ruling>`, `<contracts move>` and (a′).
9. Deliverable 1 and the seam list cite the 22 peer ranges, `CONTRACTS_MAJOR` (`factory.ts:89`) and the reference literal (`reference-part.ts:81`). Load records where `slot-contract@1` is read, and why no plan digest moves.
10. § 5.5 takes the review's sentence on revision 2.
11. Deliverable 4's real-backend test and AC4 bind T94b's AC5 probe report.
12. Deliverable 6 takes the core `admit` sentence.
13. Deliverable 4 takes `deps.store`, `deps.ids` and `deps.identity`, in the review's text.
14. The producer is `{ part, instance, version }`, with the instance's `identity.version`.
15. The second cut goes to T94d, and the real-`sandbox-exec` case is the first cut.
16. The size centre is restated at about 1,700 to 1,850, with the real case at about 300.
17. Deliverable 2 takes the review's sentence. T94a's note (§ 5.2) and T94e's drafter note carry the limit.
18. The small fixes:
    - § 1 reads "before row 96";
    - § 5.2 reads "the text above this note";
    - § 5.1 reads "the note of 2026-11-29 above";
    - `limits` is in deliverable 7;
    - T94e's drafter note has the `^0.35.0` reading.

**Points I could not apply:** none.

**Two judgement calls:**
- § 5.3 is kept as a "(deleted)" heading rather than renumbered, so the review's and the coordinator's references to § 5.4 to § 5.7 stay valid.
- Ruling 1 names two cuts, and the old recorder cut is not among them. It is no longer offered.

**The size, as revised:**

| file or area | raw |
|---|---|
| `contracts` | ~110 |
| `kind-fields.json` | ~25 |
| `compose` | ~55 |
| `kernel` | ~50 |
| `sandbox` | ~70 |
| `sdk` `src/defaults/` | ~430 |
| `sdk` tests | ~715 |
| `tooling/test/` | ~310 |
| **total** | **~1,765, about 1,700 to 1,850** |

That is at the read budget, with both cuts ready: the real-`sandbox-exec` case (~310) and the decision point (~110), each to T94d.

**The PHASE LOG line:** 1,888 bytes as written. Filled with a day date, a 7-character base, `stevenvitali/heniochos-spec1-t94b` and "two" rounds, it is 1,911 bytes, and 1,913 with "three". Both are under 2,048.

**The validator dry run.** It ran from 2026-11-29T21:20Z to 21:23:54Z on two `git archive 7671cd4` copies under my scratch directory, each with its own `TMPDIR` and `--json` inside it, and both were deleted after.
- **The baseline copy** had no violations and 49 warnings.
- **The drafts' copy** had stub row 95b (T94b's current draft and its ledger lines' § 1 row) and every block of these ledger lines applied:
  - row 95c after 95b;
  - § 2's line;
  - § 3's line, in day form;
  - § 4's CURRENT STATE edit;
  - § 5's six notes, appended to T94's, T94a's, T95's, T97's, T98's and T100's contracts;
  - § 6's note, in D-T94-1's status cell;
  - this contract.
- **The result:** no violations, and 52 warnings. That is the 49 at baseline plus three, all expected:
  - `~ reqindex: ticket 095c_T94c__composed-run-start-and-admission.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (§ 7's line);
  - `~ reqindex: ticket 095b_T94b__live-core-assembly-and-start-order.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (the stub's, T94b's own);
  - `~ ledger: LEDGER nextTicket 'T94c' is not the lowest chain row that has not landed ('T94a'; …)`. T94a and T94b have not landed at 7671cd4, and the warning does not fire at T94b's close.
- **A first pass** also warned `~ clock: LEDGER.md updatedAt … is later than the clock`, because I had filled `<date>` with a time ahead of the clock. Re-stamped to a past time, it does not fire. It is a fill artefact, not a property of the lines.
- **The grammar:** `095c` was accepted with rows 95a (committed) and 95b (stub) present.

## 14. Revision 2 (the coordinator's ruling 2 for T94c)

Revised from 2026-11-30T03:39Z, reading at 0d25cef, T94b's close, with `git show` on the main checkout's object store, which holds 0d25cef. Nothing in either checkout was changed.

**Inputs re-hashed, all equal to the ruling's:**
- ruling 2 (`35aba92b…f2f4`);
- T94b review 2 (`5e49a3f8…bf0d`);
- T94d rulings 0 and 1 (`95089638…a59a91`, `eae248ef…bae8`) and T94d review 1 (`5302e780…ff99c`);
- T94e rulings 0 and 1 (`86864443…0498`, `010f8b91…c3be6`), T94e review 1 (`329c2c86…014e`) and T94e's ledger lines (`b12ce96c…7dc`);
- T94b's worker rulings 1 and 2 (`d711fbbe…9023`, `22931d16…7646`).

I read ADR-297, ADR-298 and ADR-299, and T94a's and T94b's run ledgers, at 0d25cef.

**What moved between 7671cd4 and 0d25cef.** The commits are 7feabe3 and a671c8a (T94a), and e8b5a63, d964a1e and 0d25cef (T94b). They change `keystore`, `model` (`client.ts`, `wire.ts`), `model-aisdk` (`index.ts`), `sdk`, and add `tooling/test/sdk-macos.test.mjs`. In the docs they add T94b's contract, row 95b, two Plan extensions lines, four phase-log lines, eight DEFERRALS edits, and T94b's notes on T95 to T100 and T103.

**Code citations, old and new.** None of the draft's cited code ranges moved. Each cited file is either unchanged at 0d25cef or changed outside the cited lines:
- unchanged: `sdk` `assembly.ts` (:76–80, :94–136, :142–156, :171–178, :205–221), `completion.ts` (:26–87), `coding.ts` (:45, :54–59, :73, :110–158) and `digests.test.ts` (:180–204);
- changed outside the cited lines: `reexports.test.ts`, whose :24–38 workaround is unchanged;
- unchanged: every `kernel`, `compose`, `context`, `contracts`, `authority`, `effects`, `egress`, `sandbox`, `ledger` and `budget` file, and `kernel-run.mjs`, `coding-run.mjs`, `binders.test.mjs` and `verify-protected.test.mjs`.

Still true at 0d25cef: `contracts` is 0.34.0, with 22 `^0.34.0` peer ranges in `packages/*/package.json`, `CONTRACTS_MAJOR` at `factory.ts:89` and the reference literal at `reference-part.ts:81`. `sdk` is 0.1.4.

**Citations replaced by landed names** (ruling 2, point 1):

| old (in the draft) | new |
|---|---|
| "T94a's ADRs for SD-182 and SD-200: the sidecar's starter, the placement table, the one-run-at-a-time limit (T94a's contract at 7671cd4, :197 and :492)" | ADR-297 decisions 3, 5, 8, 9 and 10: `startCustodySidecar`, `CustodySidecar`, `holdImportedSecrets`, the limit (with the contract as a second source), the unbound in-child deps and `AUTHORITY_PLACEMENTS`; ADR-298 decisions 1, 6 and 8, `readPolicyFiles` and `HostPolicies` |
| "T94b's ADR for SD-164's assembly half: … the per-run sandbox builder …" | ADR-299 decisions 1, 2, 6, 7, 8, 10, 11, 12, 13 and 16: `createLiveCoreComposition`, the six fields, `createCompositionHost`, `implDigests`, the roots, `sandbox(request)` (`run-sandbox.ts:36–53`), `model(request)` (`model-route.ts:34–51`), the stand-in list, the URL fix and `sdk` 0.1.4 |
| "T94b's real-`sandbox-exec` tooling case, by the name T94b's ADR gives it" | `tooling/test/sdk-macos.test.mjs` |
| "the output of T94a's policy-file reader, by the name T94a's SD-200 ADR gives it" | `readPolicyFiles`' `policies` over `CompositionRoots.policyFiles` (ADR-298 decisions 1 and 8; ADR-299 decision 6) |
| "the protected roots T94b's layout names" | ADR-299 decision 8's roots |
| "a factory over T94b's per-run sandbox builder" | a factory over `sandbox(request)`, with `record` and `authorizations`, whose `RunSandbox.provider` authority probes |
| "the implementation digests T94b's host port computes" | `createCompositionHost`'s `implDigests` (ADR-299 decision 7) |
| "T94b's `store` field" | `store()` (ADR-299 decision 2) |
| "T94b's issue" (unread digest) | `release_unreadable` (ADR-299 decision 7) |
| "the sink T94b binds the fence's recorder to" | `RunSandboxRequest.record`, on the part sink whose fence recorder ADR-299 decision 10 binds |
| "the next free numbers after T94b's" (AC12) | "after ADR-299, re-confirmed at the worker's run" |
| the anchors line (L475) | the landed names at 0d25cef |
| "Code (at 7671cd4 …)" and the reading-point paragraph | 0d25cef |

**Records, old and new.**
- **D-T94-1** (`DEFERRALS.md:502`, unmoved). At 7671cd4 its row ended in a bare `| OPEN |`. At 0d25cef, T94a's and T94b's notes of 2026-11-29 sit at the end of its sixth cell, before `| OPEN |`. So § 6's note now goes after T94b's note, before `| OPEN |`.
- **Every other row I cite** is at the same line as at 7671cd4: D-T94-4 :505, D-T49-4 :246, D-T46-7 :233, D-T64a-1 :317, D-T56-5 :281, D-T55-6 :276, D-T48-3 :241, D-T61-4 :305, D-T87a-6 :453, D-T89-5 :463, D-T90a-2 :476, D-T21-1 :108, D-T32-5 :161, D-T59-5 :298, D-T89a-4 :470 and D-T65-5 :326.
- **The manifest.** Row 95b is at :188, so row 95c goes between it and row 96. `## Plan extensions` ends with T94b's line of 2026-11-29T22:43:28Z.
- **The LEDGER.** Its PHASE LOG ends with "2026-11-30 — T94b done" (:296). CURRENT STATE reads `nextTicket: T95`, `lastCompleted: T94b`, `chainTip: stevenvitali/heniochos-spec1-t94b` and `updatedAt: 2026-11-30T00:11:03Z`.
- **The amended contracts.** T95's, T97's, T98's and T100's contracts end with T94b's notes of 2026-11-29. T94's and T94a's are unchanged since 7671cd4.
- **The placeholders.** `<base>`, `<chainTip>` and T94b's landing facts are filled: 0d25cef, `stevenvitali/heniochos-spec1-t94b`, and PR #122 at about 2,720 lines. T94a's facts are a671c8a and PR #121, at about 2,230 lines (its run ledger :223).

**Ruling 2's points, applied:**
1. **The reading point and names.** The reading point is 0d25cef, with the landed names above, AC12 after ADR-299, and the versions re-confirmed. The records are re-placed.
2. **The host-held fillers.**
   - Deliverable 2's bullet on `definitionComponents` says `validator` is real and `tools` and `instructions` are stand-ins (ADR-299 decision 12).
   - The stand-in list gains `tools` (T94d, D-T69-5) and `instructions` (T94g, D-T66-5).
   - AC2 and AC12 name them.
3. **T94j.**
   - L141 reads "T94e (admission deps and credential admission) and T94j (run-time gates)".
   - The Notes' decision-point cut names T94j's decider.
   - The insert lists (Goal, Out of scope, Notes) gain T94j after T94i.
   - In the ledger lines, the T94e drafter note keeps only T94e's clauses, and a new T94j note takes the run-time clauses, the decider and the two closes.
4. **The closes.** REQ-DX-110's and D-T94-1's closes are T94j's: deliverable 11's leg row, the Requirement IDs section, Out of scope and the T94i note. The census and REQ-DX-330 stay T94i's.
5. **D-T89a-4 and the stop signal.**
   - D-T89a-4 is T94f's: in the Load boundary list, deliverable 7's "Left to T94f", Out of scope and the T94f note, with the protection note moved there.
   - The stop signal is T94d's: in the stand-in list and the T94f note ("without its output check and stop signal").
6. **T94b's cuts.**
   - Deleted: the AC6 conditional in Out of scope, the AC5 conditional (keeping T94a's sentence), and the AC5/AC6 clauses of D-T94-1's note and § 8.
   - The Notes say neither cut was taken.
7. **The URL fix.**
   - Deliverable 2's tests now say each call goes to `<route base>/v1/messages` under the base's path, with `replayExchanges` as the transport and nothing depending on the origin-only join (ADR-299 decisions 11 and 13).
   - Deliverable 2 and AC2 gain a route-base case.
   - Deliverable 9 cites both decisions.
   - The stop rule gains "a model call over T94b's route needs any change under `model/src/` or `model-aisdk/src/`", and the unchanged-`src` list gains `model-aisdk`.
8. **D-T94-1's note.** It gives each item's home at T94c's commit. The items moved since (D-T89a-4 to T94f; D-T59-5's run-time clauses and the two closes to T94j) name their rulings and leave the detail to those inserts' notes. It is 1,421 bytes as written and 1,425 filled, under 2 KiB.
9. **The size.** The centre is about 1,795, within the stated 1,700 to 1,850. Ruling 2 adds only the two filler stand-ins and the route-base assertions, about 30. Both cuts stay ready, in ruling 1's order, each to T94d.
10. **This section.**

**One point for the coordinator** (ruling 2, point 1's "a name … differs").
- ADR-299 names no package-test provider for `sandbox(request)`. On darwin facts `buildRunSandbox` builds the real macOS backend (`run-sandbox.ts:69–80`). Off darwin it builds none and the core refuses `backend_missing` or `os_unsupported` (decision 10). So the draft's "the package-test stand-in T94b's ADR names" named nothing.
- I did not redesign around this. Deliverable 2 now states the reading deliverable 4's `sdk` tests already used: in `sdk`'s suite, the admission's `backend` and the run's command handle are a listed stand-in over testkit's exec and probe fakes, in place of `sandbox(request)`, which runs only in the `tooling/test/` case.
- Your ruling decides between two options:
  - the reading as stated;
  - an injected provider seam on `sandbox(request)`, which would be an `sdk` change to T94b's landed surface and is outside this contract's allowed changes.

**Points I could not apply:** none.

**Lengths.**
- The PHASE LOG line is 1,783 bytes as written, now that the base and chain tip are literal. Filled with a day date and "two" rounds it is 1,782, and 1,784 with "three".
- D-T94-1's note is 1,421 bytes as written and 1,425 filled.

**The validator dry run.** It ran from 2026-11-30T03:56Z to 04:15:23Z, slowed by a host load average near 40. It used two `git archive 0d25cef` copies in a `mktemp -d` directory under my scratch directory, each with its own `TMPDIR` and `--json` inside it, and both were deleted after.
- **The baseline copy** had no violations and 50 warnings.
- **The drafts' copy** had every block applied, with no stub row, since rows 95a and 95b are on the chain at 0d25cef:
  - row 95c after 95b;
  - § 2's line after T94b's;
  - § 3's line after "2026-11-30 — T94b done", in day form;
  - § 4's CURRENT STATE edit, stamped before the clock;
  - § 5's six notes at the ends of T94's, T94a's, T95's, T97's, T98's and T100's contracts;
  - § 6's note after T94b's in D-T94-1, before `| OPEN |`;
  - this contract.
- **The result:** no violations, and 51 warnings. The one new warning is § 7's line, `~ reqindex: ticket 095c_T94c__composed-run-start-and-admission.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. The `nextTicket` warning of the earlier dry runs no longer fires, since T94a and T94b have landed.
