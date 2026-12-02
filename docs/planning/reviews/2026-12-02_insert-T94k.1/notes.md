# T94k.1 — drafter's notes (first drafted as T94k)

**Since the split** (the coordinator's ruling 2 for T94k and rulings 3 and 4 for T94k.1), this draft is T94k.1, re-read at dc38632. § 15 is the current revision, under ruling 6, at 15ba663 (T94k's close); § 14 is the one under ruling 5, § 10 the one under ruling 4, and § 9 the one under ruling 3. §§ 11 to 13 hold the designs that left the contract: "For T94k.2: skills and the static prefix" (with cut 6), "For T94n: cut 1" (with cut 4) and "For T94o: the plan's trust binding" (cut 5). §§ 1 to 8 are the record of the drafts as T94k, at 7e1c450.

The T94k insert drafter (Claude Code, claude-opus-5-5, xhigh) wrote these from 2026-11-30T11:29:50Z to 2026-11-30T12:1xZ, and revised them from 2026-11-30T12:27:15Z and, after a usage-limit stop, from 2026-11-30T17:53:57Z (§ 8), reading the repository at 7e1c450 (T94d's insert commit on T94c's close, 1eb1297) with `git show`, `ls-tree` and `grep`, never the build worktree. They are the coordinator's working notes, not a committed record.

## 1. Inputs, re-hashed before reading

Every input START named matched its SHA256:
- START itself, `0e0c468a…a8f3`;
- T94's plan check `f4858ada…10b4` and run-ledger plan `f9915364…6160`;
- the rulings for T94 (1), T94c (0, 1), T94d (0), T94e (0, 1), T94c's worker (1), T94f (0, 1, 2), T94g (0) and T94h (0, 1), each as START lists it;
- the § 8 sources: T94d's ledger lines `c10ba9d0…0c29`, T94g's contract `1d88325c…f2fa4` and ledger lines `9f55cc21…70c5ad`, T94h's ledger lines `934a59ea…a442`, T94i's ledger lines `d22b2e50…1462`, T94j's contract `33033ad4…c39e` and ledger lines `3372daaf…0149`.

START cites T94g's rulings 1 and 2 without hashes. I read them: `2026-11-30-T94g-ruling-1.txt` hashed `7a07f7130e786c0367a4edf12aebe4ba91626cc3c85648a97da371a202562df8` and `-2.txt` `a2e46b2db5806f3020e09968237a522db094b107e3d9aa05b94176e032c79893`, each equal to the hash T94g's hash-checked ledger lines cite. The spec read at 7e1c450 hashed `116c9cc4…fb36`, the manifest's Identity pin. I did not read T94e's or T94f's drafts, or T94l's or T94m's files, which are being written.

**A disclosure.** At about 2026-11-30T11:37:2xZ my validator-prep script wrote its sample of the filled PHASE LOG line (`phase-filled.txt`, 1,865 bytes, the line in § 3 with sample values, no secret) to `docs/planning/work/BUILD/inserts/` instead of my scratch directory, through a wrong parent path. I moved it to the scratch directory at 2026-11-30T11:37:36Z, checked that nothing of that name remains there, and fixed the script. No other path outside my two directories was written.

## 2. My choices, and the points for the coordinator

These are the first draft's points. The coordinator's rulings 0 and 1 for T94k ruled each of them; § 8 gives the rulings and what changed.

1. **The `kernel` touch: form (a), one optional `KernelAdmission` member, the late admission** (contract deliverable 1). This is the point the coordinator's ruling 2 for T94g (point 3) left open. From the code:
   - the kernel judges admission once, before the header (`kernel.ts:921–992`), and writes a refusal into the header group (`:997–1048`);
   - `admitContext` needs a `RecordedSurface` with its event and `RunContext.at` (`budgets.ts:68–79`; `assemble.ts:71–91`), and the context tier holds the instruction set that T94g compiles only after `opened` (T94g's deliverable 5), so the static prefix has no size before the header;
   - a stdio server's start needs a decided authorization (`mcp-sandbox.test.mjs:264–273`; the core's guard, `sandbox.ts:494–519`), which needs `RunAuthority`, taken as the header commits (ADR-301 decision 5);
   - the seam's causes have no `budget_insufficient` (`wiring.ts:130–131`), though the closure check's fact does (`kernel.ts:981–992`; `table.ts:126`);
   - T90a already ends a started run `refused/enforcement_unavailable` at its first command-path call (`kernel.ts:1686–1688`; ADR-288), so a post-header `refused` terminal by an admission fact has a precedent.

   So one member serves D-T67-3 and D-T82-4's required-server refusal (REQ-KRN-434). Forms not taken: (b) judging before the header, which lacks the inputs; (c) refusing through the projection or a host seam, which ends `failed/seam_fault` (`seams.ts:5`) or the projection's outcome; (d) an `sdk` wrapper inside `createRun`, which ADR-301 decision 4 rejects and whose failure suspends the run (`kernel.ts:1033–1044`). **It needs the coordinator's ruling.** With it, the contract's limits are red-first tests and `kernel` as the gate sizes it, in T94d's and T94g's form.
2. **D-T81-4's record: REC.2's owner ruling** (deliverable 4). The six `skill.*` kinds name owner `skills` (`registry.ts:500–505`), no graph part. `instruction.refused` (`registry.ts:319`, owner `instructions`) is unstated, and putting a skill there misstates it as an instruction source and loses its field path (ADR-265, "AC1's recorded" and "Alternatives considered"). No other registered kind fits. So no additive `contracts` source under an allowed owner exists, and the record is REC.2's. T94k lands the composed part: the input as keyed content, the load facts, and the body's `skill_loaded` delivery. **I settle it this way from the code; the coordinator confirms.**
3. **The cut** (§ 5): cut 1 now, D-T52-7, D-T54-4 and D-T53-3 (about 240) to T94m; cut 2 conditional at the plan check, D-T67-3's `sdk` binding (about 170) to T94m, with the kernel member staying here. The alternative deeper cut is D-T82-4 whole (about 460), to T94n.
4. **Skill resources and scripts as tool calls** (deliverable 3). The row binds "the kernel's permit-bound `ExecHandle`" into `ScriptRun` (D-T81-5), and a permit exists only for a kernel tool call (`wiring.ts:86–98, :213–247`). K5:245 says resource bytes enter "as an actual tool result" and script facts keep "exactly one effect identity". `scriptEffect` always calls `run.gate.run` and checks the proposal is exactly the call (`scripts.ts:244–264`). So the contract has one tool source, the `skill.script` and resource-read definitions as data over `instructions`' exports, with a gate adapter that runs the kernel's permitted effect as the one effect. No part defines those tool definitions at 7e1c450 (`git grep SKILL_SCRIPT_TOOL` finds only `instructions`). If the coordinator reads `sdk`-authored tool definitions as mechanism, the alternative is a principal-input-only script in T94c's validator form (`composed-run.ts:207–242`), which loses the model-proposed call that LV-07's "admitted skill with a sandboxed script" (T117) likely runs. I took the tool form, and flag it.
5. **The MCP placement and its start** (deliverable 5). `RunAdmission.placements` is a list (`admit.ts:115`) and authority compiles `mcp-stdio` (`compile.ts:35`), so each server's placement joins the run's admission, as T94j admits the oracle's. Its start is one effect through the run's gate, as ADR-301's materialise hook and validator run theirs, so the start carries a decided authorization. T94j's `mint` is "at each tool placement's dispatch" through T94d's or T94c's seams (T94j's deliverable 3); the MCP start is a third site, so T94j's ADR should expose `load` and `mint` for it (ledger lines § 8).
6. **Trust's `binding.trust`.** `startComposedRun` binds `compileDefinition`'s resolution, which is `toPlan`'s, with no trust check (`composed-run.ts:155–158, :277`; ADR-296). `resolvePlan` is the only producer of `binding.trust` (`resolve.ts:571–579`), and it checks every non-first-party placement against an admission (`placement.ts:131–144`). So the start resolves the run's plan through `resolvePlan` with `firstParty` from the host, and the stop rule fires if a shipped cell's digest moves or it is refused.
7. **`inspect`'s home** (deliverable 7). No `sdk` or `kernel` code calls `inspect` at 7e1c450 (`git grep "inspect("` finds only `effects` and `deployment`'s own), so the binding is one `sdk` function building `InspectDeps`.
8. **"Revealed"** (deliverable 9). No composed path calls `revealInstruction`: its callers are `instructions`' tests, adopter and docs (`git grep -l revealInstruction`). So the ADR reads "revealed" as the set's rendering into the run's requests, whose chunks T94g stores.

## 3. The row-by-row binding table

| row | what it asks | the seam | evidence at 7e1c450 |
|---|---|---|---|
| D-T80-5 | the journal with `{ part: "trust" }` in its writer context; the run's `trust` producer; the resolver; `trust.load.*` in the run's groups; the reader into `tools-mcp`; `offersInstall` on each surface; `checkAdmissionStore`; `reconcileAdmissions` at each admission; `binding.trust` in the header | `scopeJournal(ledger, context)`; `startComposedRun`'s producers; the host port; the run's writer; `McpClientDeps.admissions`; the run's compiled surfaces; `RunAuthority.compile()`; the run's admission; `resolvePlan` | `journal.ts:20`; `composed-run.ts:407`; `trust.ts:53, :371`; `admission.ts:44, :138, :317, :331, :343, :364, :435`; `client.ts:102–103`; `resolve.ts:534–580`; `source.ts:98–107`; ADR-264 "T94 binds the rest"; `KERNEL_PRODUCERS` has no `trust` (`kernel.ts:230–239`) |
| D-T81-5 | `createSkills`' `yaml`, `authSessions`, `admissions`, `resolver`, `content`; `catalogueChannel` with `SKILL_CATALOGUE_REQUEST` to `compileInstructions`; the index to the assembler's `skills`; each body or resource as `skill_loaded` with its load facts; each script's `ScriptRun` (gate, context, permit-bound handle, budget, proposer, read-only mount) | T94g's compile and `RunContext.skills`; T94h's authentication and input port; T94d's plane and registry; T94f's decision context; T94e's guard; T48's manifest | `skills.ts:69, :89–96, :202, :233, :321, :328–335, :640–709, :711–782, :784–834`; `scripts.ts:48–54, :79–94, :218–271`; `compile.ts:63–72, :85–90`; `assemble.ts:86–91`; `context.ts:77–86`; `materialize.ts:237`; K5:245; ADR-265 "Consequences" |
| D-T81-4 | a refused skill's refusal and input, and each activation, in a record the registry admits, or REC.2's owner ruling | none at C0: REC.2 | `registry.ts:319, :500–505`; ADR-265 "AC1's recorded" and "No `skill.*` kind"; `SkillRefused.input`, `skills.ts:107–112` |
| D-T82-4 | `McpPlacement` (`InteractiveExec`, fence, stop, lifetime, `PlacementCredentials`, protected roots); `admissions`, `content`, `record` under `tools`, a list cache per run, the clock; `unsupported_requirement`; `refresh()` and the surface record before each request, with summaries appended; `tool.version` from the definition; each call through `execute` | an `mcp-stdio` placement in the run's admission; `SandboxHandle.interactive` with a decided authorization; T94j's `mint` and `revoke`; deliverable 1's late admission; T94g's pre-request point; T94d's registry and plane | `client.ts:67–77, :89, :99–134, :270–319, :488–498, :549–590`; `compile.ts:35`; `admit.ts:115`; `sandbox.ts:141, :494–519`; `egress/src/client.ts:616–691`; `mcp-sandbox.test.mjs:264–289`; `coding-run.mjs:297, :370–380, :527–557`; D-T82-4's notes of 2026-11-26 and 2026-11-27 |
| D-T67-3 | `admitContext` in the run's admission with `instructions`' `checkStaticPrefix` and the envelope's ceilings, its refusal in the kernel's admission order; the static budgets in the assembler's configuration; `budgetNotice`'s reader over the last `budget.limit.warned` | deliverable 1's late admission; T94g's projection config and notices; T94e's guard records | `budgets.ts:38–98, :111, :123`; `budget.ts:256`; `assemble.ts:71–91, :111–126`; `kernel.ts:921–992`; `wiring.ts:113–138`; `table.ts:120–126`; ADR-233; ADR-234; D-T67-3's notes of 2026-11-21 |
| D-T52-7 | `TRANSCRIPT` and `HANDLE_TABLE` as `inspect`'s projections | one `sdk` function building `InspectDeps` | `replay.ts:270–282, :346`; `transcript.ts:318`; `handles.ts:128`; no `inspect(` caller in `sdk` or `kernel` |
| D-T54-4 | a downgraded call's warning readable from the run's records, by the accepted C0 derivation | T94g's recorded surface and the call's recorded `strict` (T94d's recorder, T94g's revision 2) | `surface.ts:374, :452–475`; the coordinator's note of 2026-11-16 |
| D-T53-3 | the byte scan over SQLite with the real keystore after the set is compiled, revealed and committed | T94g's compile and stored requests; T72's scan | `scan.ts:46, :53`; ADR-244; `binding.ts:49` with no composed caller; T53's case `cases.ts:471–534` |

**The seams' order.** Every dependency points backward: T94d (the plane, registry, surface, recorder and decision point), T94e (the guard and its warned records), T94f (the decision context and the resume function), T94g (the compile, the projection and its pre-request point, the first surface, `RunContext`, `AssemblerConfig`), T94h (the authentication and input port), T94i (the census, untouched) and T94j (`load`, `mint` and `revoke`). Nothing in T94l or T94m is needed.

**The census** (T94i's § 8 note). No shipped cell holds a skill, MCP or trust component: `coding.ts:97–159` (the strategy, `assemble`, `compact`, `coding-tools`, `output`, `instructions`, `tests-pass`), `overlays.ts:26–42` (A1 drops `compact`; A3 rebinds the strategy and drops `tests-pass`) and `conversation.ts`. So T94k adds nothing the census covers, and `{ part: "trust" }` is part-only.

## 4. The questions START asked, and where the contract answers them

- **Skills:** deliverable 3 and Notes, "The questions this contract settles", 1.
- **MCP:** deliverable 5 and question 2.
- **Trust:** deliverable 2 and question 3.
- **D-T67-3, D-T52-7, D-T54-4, D-T53-3:** deliverables 1 and 6 to 9, and question 4.
- **The two points T94g's note leaves:** § 2, points 1 and 2.

## 5. The size, by file

These are the first draft's figures, before rulings 0 and 1 for T94k. § 8.3 gives the current ones.

Centre figures, changed lines raw, with the range about −13% to +15%. Recent tickets ran 17–90% over their plan checks, and T94b about 55%.

| file | lines | deliverable |
|---|---|---|
| `packages/kernel/src/kernel.ts`, `wiring.ts` | 35 | 1 |
| `packages/kernel/test/` (the late admission) | 80 | 1 |
| `packages/sdk/src/defaults/run-admission.ts` | 30 | 1 (20), 5 (10) |
| `packages/sdk/src/defaults/composed-run.ts` | 35 | 2 (25), 3 (10) |
| `packages/sdk/src/defaults/trust.ts` (new) | 150 | 2 |
| `packages/sdk/src/defaults/host.ts` (the extension reader) | 15 | 2 |
| `packages/sdk/src/defaults/skills.ts` (new) | 280 | 3 |
| `packages/sdk/src/defaults/mcp.ts` (new) | 200 | 5 |
| `packages/sdk/src/defaults/static-prefix.ts` (new) | 65 | 6 |
| `packages/sdk/src/defaults/inspect.ts` (new) | 30 | 7 |
| strict-warning reader, if any | 5 | 8 |
| `packages/sdk/test/` trust | 200 | 2 |
| `packages/sdk/test/` skills | 290 | 3 |
| `packages/sdk/test/` MCP, with the resumed run's reconnection | 250 | 5 |
| `packages/sdk/test/` static prefix and notice | 105 | 6 |
| `packages/sdk/test/` `inspect` | 70 | 7 |
| `packages/sdk/test/` strict warning | 45 | 8 |
| `packages/sdk/test/` byte scan | 90 | 9 |
| the host scan's additions | 10 | 10 |
| **whole** | **about 1,985** (1,730–2,280) | |
| **with cut 1** (7 to 9 to T94m) | **about 1,745** (1,520–2,000) | |
| **with cuts 1 and 2** (and 6's `sdk` side) | **about 1,575** | |

**Against T94g's figure** (about 1,640, ruling 2 for T94g, point 3): D-T80-5 is about 390 here, not 340, with `resolvePlan`'s binding and the configured admissions' commit; D-T81-5 about 580, not 420, with the tool source, the one-effect adapter, the read-only mount and the resume; D-T82-4 about 460, not 360, with its placement in the admission, its decided start and a resumed run's reconnection; D-T67-3 about 170 in `sdk`; and the late admission, about 135, which no row sized. D-T81-4 is smaller (no `contracts` source), and the read side about 240.

**The cut's seam.** Deliverables 7 to 9 read only T94d's and T94g's records; nothing in deliverables 1 to 6 feeds them; and no ticket before T95 consumes them. Deliverable 6's `sdk` side crosses only the late admission. Deliverable 5 (about 460) crosses the trust reader, the late admission and T94j's `mint`, so it is a deeper cut.

**T94m's load.** About 810 to 1,170 firm (T94j's ledger lines § 8); about 1,050 to 1,410 with cut 1; about 1,220 to 1,580 with cut 2; before T94d's, T94h's, T94i's, T94j's and T94l's conditional cuts. If it cannot hold them, the coordinator names T94n.

## 6. The amendment grep

At 7e1c450, `git grep -l T94` over `docs/tickets/` from row 96 on finds T95 to T100, T103, T104 and T111. Reading each at its T94 mentions:
- T95's flows start composed runs, and T94g's note for T95 promises T94k's note for skills, MCP, trust and `inspect`. It takes ledger lines 5.1.
- T100 consumes T72's byte scan (`101_T100…`:23, :37, :70); T94g's § 8 sends its keyed-instruction note here. It takes 5.2 only under no cut.
- T96 to T99, T103, T104 and T111 name nothing in this scope.
- T117 (LV-07) runs these bindings but names no T94 ticket and is a skeleton.

The committed contracts that route this scope elsewhere: T94c's :353 (skills, MCP and trust to T94g), T94d's :96 and :242 (D-T54-4 to T94g), and, under cut 1, T94's (through T94g's insert note) and T94g's (deliverable 7 and its Out of scope). They take 5.3 to 5.6.

Under cut 1, as ruled, T100's note is T94m's, and ledger lines §§ 5.1 to 5.5 are T95's, T94c's, T94d's, T94's and T94g's (§ 8).

## 7. The validator dry run

This is the first draft's dry run. § 8.4 gives the dry run on the revised drafts.

At 2026-11-30T11:38Z to 12:04Z, in a `mktemp -d` copy under my scratch directory built from `git archive 7e1c450`, with `TMPDIR` and `--json` inside it, run once in the foreground with about 50 GiB free:
- stub contracts and chain rows 95e to 95j (`Depends on` pointing backward), this contract as `095k_T94k__skills-mcp-and-trust.md` with its row after 95j;
- the filled Plan extensions line, the filled PHASE LOG line (1,865 bytes), `nextTicket: T94k` and `updatedAt`;
- the DEFERRALS notes 6.1 to 6.4 pasted into their rows' last cells, and notes 5.1 and 5.3 to 5.6 on their contracts, all in their cut-1 forms.

**Result:** exit 0, **0 violations, 54 warnings.** A pristine copy of 7e1c450 gives 0 violations and 52 warnings. The two new ones:
- `~ reqindex: ticket 095k_T94k__skills-mcp-and-trust.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, form A's expected warning (ledger lines § 7);
- `~ ledger: LEDGER nextTicket 'T94k' is not the lowest chain row that has not landed ('T94d'; …)`, an artefact of the dry run's unlanded stubs; at the real commit, T94j's close makes T94k the lowest.

Both copies were deleted after. After the dry run I raised deliverable 5 by a resumed run's MCP reconnection (one clause, one test, one AC phrase) and moved the size figures from about 1,955 to about 1,985; that changes no filename, chain row, header, table cell or line count the validator reads, and the PHASE LOG line keeps its length.

**Lengths** (`wc -c`, without the newline): the PHASE LOG line 1,716 bytes as written and 1,865 filled (limit 2,048); the chain row 1,493; the Plan extensions line 4,964 with placeholders; notes 5.1 to 5.6 from 341 to 1,302; DEFERRALS notes 6.1 to 6.4 from 424 to 746, none holding a `|`.

## 8. Revision 1, under the coordinator's rulings 0 and 1 for T94k and review 1

### 8.1 Inputs and the stop

- Ruling 0, `docs/planning/work/_coordinator/2026-11-30-T94k-ruling-0.txt`, SHA256 `50958313bd1815db557035aecb3f35ac7a02166ccad3ff0cc924b0843f34d250`; ruling 1, `2026-11-30-T94k-ruling-1.txt`, SHA256 `76ce14ab23e3cd558b5e38c2d92abf78fa3ebce31eb6445a497cb38d12beaa8e`; review 1, `BUILD/inserts/T94k/review-1.md`, SHA256 `559790b782ca419ffc183aa94ead81622ac847bee8267a0d85ebe813cde4d50a`. Each matched before I read it, at 12:2xZ, and again on resuming at 17:53:57Z.
- I revised from 2026-11-30T12:27:15Z, still reading at 7e1c450. I rewrote the contract and the ledger lines whole and ran the validator once (12:33Z to 12:35Z, exit 0, 0 violations).
- The account's usage limit then stopped me before `notes.md` was updated. On resuming, the coordinator gave the files' hashes at the stop: contract `11fc5612…`, ledger lines `f5978e8d…` and notes `ef952ca8…`. Each matched on disk. I re-read the contract and the ledger lines and checked every ruled point against them; each was there. I fixed one stale cross-reference (deliverable 4 named the records "deliverable 11"; it is 10). Then I reran the validator in the foreground (§ 8.4), since the contract had changed after the first run.

**Review round 1's disclosure** (ruling 1, point 8): its reviewer wrote an `apply.py` into its own validator scratch copy (`X.AqGHRx`), which it deleted with the copy. It wrote nothing else.

### 8.2 What changed

- **Ruling 0, point 1, and ruling 1, point 4: the late admission.**
  - The member is accepted, no longer "proposed".
  - It is pinned to fresh runs, called after `openTurn` on the first turn (`kernel.ts:2244–2246`). Its fault ends `refused/enforcement_unavailable`, as the pre-header seam's does (`:776–796`).
  - The mode's tool set is fixed before it (`:1123`). The size reads `signature-changed`, with `sdk`'s range following.
  - The tests add the fault case, an admitting mutant and the resumed run.
  - The forms not taken add review 1's "no lighter typed form".
  - "deliverable 1's member or" is gone from the MCP resume.
- **Ruling 0, point 2, and ruling 1, point 6: D-T81-4.** It goes to REC.2 through one kind-D row opened at close, owner REC.2, its form open. At close D-T81-4 is flipped, or noted, naming that row as its record clause's successor (deliverable 10, AC8; ledger lines § 6.3; the PHASE LOG line's "opens one REC.2 row").
- **Ruling 0, point 3: cut 1 taken.** Deliverable 7 and AC6 read "Moved to T94m". The seam list adds deliverables 1 to 6. The [cut 1] and [no cut] alternatives in the ledger lines are gone.
  - T100's note is T94m's, so the ledger lines' amendment notes are 5.1 to 5.5.
  - § 8 gives T94m's drafter each moved row's seams, firm, and the notes it owes.
  - The T94n alternative is dropped. The plan-check cut is D-T67-3's `sdk` binding, to T94m.
- **Ruling 0, point 4: skill tools,** confirmed. With review 1, finding 7:
  - the tool source joins the surface at the first activation, recorded through `recordSurface`;
  - each read's and script's load facts commit under `trust` in the call's settle group;
  - `skill_loaded` is attributed to `compact`'s instance, by T94g's reading;
  - the tool-result reading of a resource is marked for REC.2;
  - a repeated invocation appends no second body (K5:245), with a case.
- **Ruling 1, point 2 (finding 2): the `instructions` export.** One narrow additive export builds `intentOf`'s requirement, shared with `scriptEffect`'s exact-call check. It is red first in `instructions`' suite, sized `export-added`, and the seam list and stop rule name it. Restating `intentOf` in `sdk` is not taken.
- **Finding 1: one `mcpToolbox([server], deps)` per server.** Each `deps` holds the server's own placement, in the review's text, with the stop case, and a two-server case.
- **Ruling 1, point 3 (finding 3): no per-call `mint` or `revoke`.** An MCP call's dispatch neither loads, mints nor revokes its server's placement. There is a case with two MCP calls, and ledger lines § 8 names it for T94j's ADR, with ruling 0's point 5 (`mint` for the MCP start).
- **Finding 5: the store check** runs in the pre-header seam over the probed profiles, refusing `definition_invalid`. If it needs `RunAuthority.compile()`, it refuses `unsupported_requirement` in the late admission.
- **Ruling 1, point 5 (finding 6): `secret.use`.** The review's note is in the contract's Notes ("For the coordinator") and ledger lines § 8, for T117. No T94k case injects a credential: the stub dials nothing, a script's requirement is `network: "none"` (`scripts.ts:155`), and no case sends a credentialed request.
- **Finding 8: the records.** The DEFERRALS notes go "at the end of its row's status cell". D-T81-4's note names its successor row.
- **Finding 9 and ruling 1, point 7: the size,** re-stated below.

### 8.3 The size, by file

About 1,745 kept after cut 1, plus review 1's findings 1 to 3, 4's tests and 7 (about 130): **about 1,875 changed lines raw (about 1,630 to 2,150)**, about 7% over the read budget of about 1,750.

| file | lines | deliverable |
|---|---|---|
| `packages/kernel/src/kernel.ts`, `wiring.ts` | 35 | 1 |
| `packages/kernel/test/` (the late admission, with the fault and mutant cases) | 95 | 1 |
| `packages/instructions/src/` (the requirement export, which `intentOf` calls) | 20 | 3 |
| `packages/instructions/test/` (the export, red first) | 25 | 3 |
| `packages/sdk/src/defaults/run-admission.ts` | 35 | 1 (20), 5 (15) |
| `packages/sdk/src/defaults/composed-run.ts` | 35 | 2 (25), 3 (10) |
| `packages/sdk/src/defaults/trust.ts` (new) | 150 | 2 |
| `packages/sdk/src/defaults/host.ts` (the extension reader) | 15 | 2 |
| `packages/sdk/src/defaults/skills.ts` (new) | 290 | 3 |
| `packages/sdk/src/defaults/mcp.ts` (new) | 205 | 5 |
| `packages/sdk/src/defaults/static-prefix.ts` (new) | 65 | 6 |
| `packages/sdk/test/` trust | 200 | 2 |
| `packages/sdk/test/` skills | 320 | 3 |
| `packages/sdk/test/` MCP | 270 | 5 |
| `packages/sdk/test/` static prefix and notice | 105 | 6 |
| the host scan's additions | 10 | 8 |
| **kept** | **about 1,875** | |
| **with the plan-check cut** (deliverable 6's `sdk` side, about 170, to T94m) | **about 1,705** | |

By deliverable: 1 about 150; 2 about 390; 3 and 4 about 665; 5 about 490; 6 about 170; 8 about 10.

**The plan-check cut.** I read ruling 1, point 7 ("The plan-check cut … goes to T94m") as fixing its destination, not taking it now, as ruling 0, point 3 calls it "Your plan-check cut". The contract keeps it conditional on this ticket's plan check. With the centre about 7% over the read budget, it is likely. If the coordinator meant it taken now, deliverable 6 and AC5 move as the other moved items did, and the ticket is about 1,705.

**T94m's load:** about 1,050 to 1,410 with cut 1, and about 1,220 to 1,580 with the plan-check cut, before the other inserts' conditional cuts.

### 8.4 The validator dry run, on the revised drafts

At 2026-11-30T17:54Z to 17:55:36Z, with 15 GiB free, run once in the foreground. It used a `mktemp -d "<scratch>/X.XXXXXX"` copy (`X.fScyqS`) built from `git archive 7e1c450`, with `TMPDIR` and `--json` inside it, holding:
- stub contracts and chain rows 95e to 95j, and this contract with its row after 95j;
- the filled Plan extensions line, the filled PHASE LOG line (1,914 bytes), `nextTicket: T94k` and `updatedAt` (2026-11-30T17:54:00Z, before the clock);
- notes 6.1 to 6.4 at the end of their rows' status cells, and notes 5.1 to 5.5 on their contracts.

**Result:** exit 0, **0 violations, 54 warnings**, against 52 on a pristine 7e1c450 (§ 7). The two new ones:
- the expected form A line, `~ reqindex: ticket 095k_T94k__skills-mcp-and-trust.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
- `nextTicket 'T94k' is not the lowest chain row that has not landed ('T94d')`, the stubs' artefact.

The copy was deleted after. The earlier run on these drafts (12:33Z to 12:35Z, copy `X.PHjQFF`, deleted) gave the same result before the one-word fix.

**Lengths** (`wc -c`, without the newline):
- the PHASE LOG line, 1,891 bytes as written and 1,914 filled (limit 2,048);
- the chain row, 1,508;
- the Plan extensions line, 5,713 with placeholders;
- notes 5.1 to 5.5, 523 to 1,649;
- DEFERRALS notes 6.1 to 6.4, 526 to 1,177, none holding a `|`.

### 8.5 Points not applied

None. Every point of rulings 0 and 1 and every finding (1 to 9) is applied. Review 1's line list was applied by content, since the rewrite moved its line numbers.

## 9. Revision 2, as T94k.1, at dc38632 (the coordinator's ruling 3 for T94k.1)

### 9.1 Inputs and the reading point

- Ruling 3 for T94k.1, `_coordinator/2026-12-02-T94k.1-ruling-3.txt`, SHA256 `f080c6d1c551936c25f6975a3b98bc86c312300a1aaa1a732c16ecfec6008872`, and ruling 2 for T94k, `2026-12-02-T94k-ruling-2.txt`, SHA256 `16e673ac06e7ce93aaa69396f8dabe6a63d20eea0a116b589800c4d784089434`: each matched before I read it, at 2026-12-02T02:59Z.
- The chain notes matched `892c342f…dd93`, and the drafts T94l `1f5d62b0…f518`, T94m `d794ef01…441f` and T94n `f8eecd54…4fea`.
- My files had moved byte for byte: the contract `f773272d…bae8`, the ledger lines `f5978e8d…98f4` and these notes `296756c9…97b1` matched my return 2.
- I read at dc38632 only, through `git show`, `ls-tree`, `grep` and `diff --stat`. Every file:line is re-cited there.
  - Unchanged since 7e1c450: `instructions`, `tools-mcp`, `tools`, `compose`, `ledger`, `context/src/budgets.ts`, `kernel/src/table.ts` and `seams.ts`, `sandbox/src/sandbox.ts`, the registry's `skill.*` and `instruction.refused` rows, `tooling/api/semver.mjs` and the two harness tests. So their lines stand.
  - Changed, and re-cited: `kernel.ts`, `wiring.ts` and `assembly.ts` (`kernel` 0.10.0); `egress/src/client.ts` (`mint` :689–753, `revoke` :754–764); `authority/src/admit.ts` (`RunAdmission` :115–126); `context/src/assemble.ts`; `sandbox/src/materialize.ts` (:260); and every `sdk` module (`sdk` 0.9.0).
- Read for the carries: ADR-302, -305, -307, -309, -310, -311, -316 and -318 at their decisions; the chain notes' sections T94d to T94j.1; `kernel/src/control.ts:47–50`; and `sdk`'s `composed-run.ts`, `run-admission.ts`, `run-tools.ts`, `run-broker.ts`, `run-context.ts`, `run-approvals.ts`, `run-decide.ts`, `composed-engine.ts`, `run-budget.ts` and `host.ts`.

### 9.2 What changed

- **The split and the rename** (ruling 2 for T94k; ruling 3, point 1). The contract is `095k_T94k.1__skills-mcp-and-trust.md`, titled T94k.1. Its chain row is 95k, directly after T94k's, and its branch `stevenvitali/heniochos-spec1-t94k-1`. It depends on T94 to T94k, with T94g.1 and T94j.1. The old-named file was removed from this directory (the rename).
- **T94k's forms** (point 2): its compile and `channels` input, its committed set, its resume rebind and its host files reader are cited as "the form T94k's ADR gives". After the cuts, T94k.1 itself reads none of them; they are in the moved deliverables 3 and 6.
- **The census** (point 3): every census line is T94k's. T94k.1 keeps it passing and adds nothing it covers, with a stop case if a shipped cell gains a skill, MCP or trust component.
- **The carries** (point 4), each re-checked at dc38632:
  - **The cuts' receiving inserts.** Cut 1 stays T94n's. The static-prefix cut is `sdk`-only, since the kernel member stays here, so it goes to T94o (deliverable 6).
  - **:96, the resume rebind.** The late admission is pinned to fresh runs, since the kernel calls no admission on a resume (`run-admission.ts:77–82`). The skills catalogue's rebind is the skills insert's own, in `buildRun` (ADR-307 decision 1, ADR-316 decision 7, ADR-318 decision 7). So is the MCP servers' reconnection, here.
  - **:55 and :138.** There is no compile "at `opened`". The compile is T94k's form (deliverable 3).
  - **:149 and :257.** `InputPort` is `kernel/src/control.ts:47–50`, not an `sdk` file. It holds `capture` and `commit` only. An invocation names its `PrincipalAuthSession` in its own typed content, checked over the engine's guarded `LocalIdentity`, the one `runApprovals` takes (`run-approvals.ts:157`; `composed-engine.ts:279–296`; ADR-311 decisions 8 and 10). This is in deliverable 3.
  - **The per-dispatch wrapper.** `runsInPlacement` (`run-tools.ts:240–242`; ADR-318 decision 5): MCP calls skip it. The server-start `mint` is the broker's as T94j.1 landed it, in the validator's order (`composed-run.ts:640–673`), through a `RunBroker` form for the MCP placement, since `dispatch` and `settled` serve only the `exec` placement (`run-broker.ts:133–135`).
  - **:514's T94m figure.** It is replaced: T94m's draft gives about 1,350, and its § 8 note is updated.
  - **:195.** The MCP placement is the first `runAdmission` admits beside the `exec` one (`run-admission.ts:51, :194`). The oracle's is T94o's.
  - **The endpoint.** `buildRun` adds the run's broker listener to `AuthorityConfig.broker` (`composed-run.ts:541–543`; ADR-318 decision 6). An MCP placement's egress compiles against it.
  - **The credentialed route.** T94j.1 binds over the model and `exec` placements only (`run-broker.ts:295–325`). In `sdk`, `RunBroker`'s admission step also compiles each `secret.use` grant over each MCP placement's egress, so a grant its routes declare binds there, in the one `secrets.bindings.bound`. The placement's `mint` at the start then gives its routes. No other part's source changes.
  - **"T94d to T94j"** reads T94k throughout, and nothing treats T94j as the last insert before this one.
  - **The rows.** Notes go on D-T80-5, D-T82-4, D-T67-3, D-T81-4, D-T81-5 and D-T94-1, each saying only what T94k.1 takes or moves on.
  - **The kernel member.** Still accepted and sized `signature-changed`. `kernel` is 0.10.0. `sdk` is 0.9.0 at dc38632, and its version at START follows T94k's close.
- **Form (d) of the late admission** is re-stated. T94e landed work inside the composition's `createRun` wrap after the header (ADR-305 decision 9), so that wrap exists. But its refusal suspends the run `recording-degraded` (ADR-305 decision 10; D-T94e-1), never `refused/<cause>`.
- **The first surface.** T94g.1 records it at the first request (`run-context.ts:205–225`). Only the static prefix, now T94o's, needs it earlier. T94k.1 extends the record to each changed surface, for the MCP list changes.
- **Moved deliverables keep their full text,** marked "Moved". T94n's draft cites cut 1's design and tests from this contract (its :57, :131, :137, :141, :245), so the receiving inserts cite rather than restate. Cut 1's two facts moved since: the body the byte scan reads is the client's stored body, since revision 2's storage is T94n's (D-T94g.1-1), and the strict echo is read from T94d's revision-1 record.

### 9.3 The row-by-row table for the kept rows, at dc38632

| row | what it asks | the seam | evidence at dc38632 |
|---|---|---|---|
| D-T80-5 (less the load facts) | the journal with `{ part: "trust" }`; the run's producer; the resolver; the reader into `tools-mcp`; `offersInstall`; `checkAdmissionStore`; `reconcileAdmissions`; `binding.trust` | `scopeJournal`; `buildRun`'s `extra` and `headerProducers`; the host port; `McpClientDeps.admissions`; the plane's surfaces; the pre-header probes or the late admission; the run's admission; `resolvePlan` | `journal.ts:20`; `composed-run.ts:436–445`; `assembly.ts:42`; ADR-307 decision 4; `trust.ts:53, :231, :371`; `admission.ts:44, :138, :317, :331, :343, :364, :435`; `run-admission.ts:166–188`; `resolve.ts:534–580`; `composed-run.ts:732–745` |
| D-T82-4 | `McpPlacement`; the client's deps; `unsupported_requirement`; `refresh()` and the surface before each request, with summaries; `tool.version`; each call through `execute` | an `mcp-stdio` placement in `runAdmission`; a gated start under `latestAuthorization`; `RunBroker`'s MCP form and admission bindings; the late admission; `runContextPlane`'s pre-request point; the plane's late sources | `client.ts:67–77, :99–134, :270–319, :488–498, :549–590`; `run-admission.ts:44–83, :194`; `run-decide.ts:73`; `run-broker.ts:109–141, :295–325`; `composed-run.ts:541–543, :640–673, :1008`; `run-tools.ts:240–242, :307–320, :595`; `run-context.ts:205–225, :297–301`; `egress/src/client.ts:689–764`; ADR-318 decisions 5 and 6 |
| D-T67-3 (the kernel member) | the refusal "in the kernel's admission order" | one optional `KernelAdmission` member after `openTurn` | `kernel.ts:774–779, :801–823, :947–1018, :1149, :1832–1834, :2387–2393`; `wiring.ts:124–148`; `table.ts:120–126`; ADR-305 decision 10 |

### 9.4 The size, at the band's middle, and the cuts

**Calibration** (ruling 3, point 5): T94j landed 45% over the coordinator's figure, and T94j.1 14% over its plan check, so a figure lands at about 1.14 to 1.45 times. The read budget is about 1,750.

**Before any cut,** re-sized at dc38632, about 2,010 raw, landing about 2,290 to 2,915:

| deliverable | lines |
|---|---|
| 1, the late admission | 150 |
| 2, trust | 390 (the load facts about 30 of it) |
| 3 and 4, skills, with the `instructions` export, the `buildRun` rebind, the auth-session form and the surface at activation | 745 |
| 5, MCP, with the first second placement, `RunBroker`'s MCP form, the credentialed route and the plane's late sources | 600 |
| 6, the static prefix and the notice | 170 |
| 10, the host scan | 10 |

With only the static-prefix cut, it is about 1,840 (landing about 2,100 to 2,670): still over. So I take two cuts now, for the coordinator's ruling:
- **Cut 2: skills, to T94n** (about 745). It is the weakest seam left. It meets this ticket only at the trust reader, the resolver and the late admission, all typed and landing first. It holds the one non-`sdk` change, the `instructions` export, so it cannot go to T94o. It also takes D-T80-5's load-facts clause, since the skills loader is its only loader at C0.
- **Cut 3: the static prefix's `sdk` binding, to T94o** (about 170). It is `sdk`-only, and it joins the late admission, which stays here.

The alternative, MCP (about 600, `sdk`-only) to T94o instead of skills, would leave about 1,265 here (landing about 1,440 to 1,835). It would put both of the late admission's users, MCP and the static prefix, in T94o, after the member, and leave T94o with about 770 more. I did not take it.

**Kept, by file** (the middle; range about −13% to +15%):

| file | lines | deliverable |
|---|---|---|
| `packages/kernel/src/kernel.ts`, `wiring.ts` | 35 | 1 |
| `packages/kernel/test/` (the late admission) | 95 | 1 |
| `packages/sdk/src/defaults/run-admission.ts` (the member; the MCP placements) | 35 | 1 (20), 5 (15) |
| `packages/sdk/src/defaults/composed-run.ts` (`extra`, the resolved plan, the inputs) | 35 | 2 (25), 5 (10) |
| `packages/sdk/src/defaults/trust.ts` (new) | 140 | 2 |
| `packages/sdk/src/defaults/host.ts` (the extension reader) | 15 | 2 |
| `packages/sdk/src/defaults/mcp.ts` (new: the placements, the gated start, the toolbox calls, the refresh, the reconnection) | 200 | 5 |
| `packages/sdk/src/defaults/run-broker.ts` (the MCP placement's form and bindings) | 30 | 5 |
| `packages/sdk/src/defaults/run-tools.ts` (late sources, the MCP executor) | 40 | 5 |
| `packages/sdk/src/defaults/run-context.ts` (a changed surface's record) | 15 | 5 |
| `packages/sdk/test/` trust | 180 | 2 |
| `packages/sdk/test/` MCP | 290 | 5 |
| the host scan's additions | 10 | 10 |
| **kept** | **about 1,120** (about 970 to 1,290) | landing about 1,280 to 1,620 |

**By deliverable, kept:** 1 about 150; 2 about 360; 5 about 600; 10 about 10.

**The plan-check cuts, in order,** if this ticket's own plan check sizes it raw over about 1,750:
1. deliverable 5's resumed-run reconnection (about 60), to T94o, `sdk`-only;
2. deliverable 2's `resolvePlan` binding (about 80), to T94o, `sdk`-only.

### 9.5 The answers ruling 3's return asks for

- **The static prefix's receiving insert:** T94o. Its binding is `sdk`-only: `admitContext` in the late admission, `AssemblerConfig.budgets` and `budgetNotice` in `runContextPlane`. The kernel member it needs stays here.
- **The MCP placement's credentialed route:** bound at admission, in `sdk`. `RunBroker`'s admission step (`run-broker.ts:295–325`) compiles each `secret.use` grant's binding over each MCP placement's compiled egress, after the model's and the `exec` placement's. A grant the placement's routes declare binds there in the one `secrets.bindings.bound`. The broker's `mint` for that placement, after the start's marker, gives its `routes`, and `revoke` at the connection's close forgets them. A grant no placement declares stays `secret_unbound`. Its egress compiles against the run's broker endpoint, which `buildRun` adds (ADR-318 decision 6). No `egress`, `authority` or `contracts` source changes.

### 9.6 The validator dry run

2026-12-02T03:12:57Z to 03:13:33Z, 43 GiB free, one run in the foreground. The copy (`X.0agE1J`) was a fresh `git archive dc38632` under my scratch directory, with `TMPDIR` and `--json` inside it and a `mktemp` shim first on its `PATH`. It held:
- a stub chain row and contract for T94k, `095k_T94k__stub.md`, after T94j.1's `95j` row;
- this contract and its row after the stub's;
- the filled Plan extensions line, and the PHASE LOG line (1,656 bytes) with `nextTicket: T94k.1` and `updatedAt` 2026-12-02T03:10:00Z;
- notes 6.1 to 6.5 at the end of their rows' status cells;
- 5.1 on T95, 5.2 on T94c, and 5.3 on T94, T94b, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1 and the stub.

**Result:** exit 0, **0 violations, 62 warnings.** Compared line by line with `BUILD/tools/accepted-warnings.txt`, every one of its 60 lines was printed, plus two more:
- this ticket's form A line, `~ reqindex: ticket 095k_T94k.1__skills-mcp-and-trust.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
- `~ ledger: LEDGER nextTicket 'T94k.1' is not the lowest chain row that has not landed ('T94k'; …)`, which the stub alone causes: T94k has not landed.

The shim kept the validator's 17 temp files inside the copy's `TMPDIR`. The copy was deleted after.

A first build of the copy, at 03:12:49Z, used an `updatedAt` stamp later than the clock. I deleted it unrun and rebuilt it with 03:10:00Z.

### 9.7 Lengths

`wc -c`, without the newline:
- the PHASE LOG line, 1,633 bytes as written and 1,656 filled (limit 2,048);
- the chain row, 1,219;
- the Plan extensions line, 4,530 with placeholders;
- notes 5.1 to 5.3, 734 to 1,415;
- DEFERRALS notes 6.1 to 6.5, 439 to 918, none holding a `|`.

### 9.8 Points for the coordinator, and stops

1. **The two cuts now:** skills to T94n and the static prefix to T94o (§ 9.4). The alternative is MCP to T94o instead of skills.
2. **The title and slug.** With cut 2, the file's slug `skills-mcp-and-trust` names skills, which this ticket no longer holds. I kept the slug the ruling gave, and titled the contract "trust and MCP". Renaming it is the coordinator's call.
3. **The `secret.use` note for T117** (§ 8 of the ledger lines), unchanged in substance.
4. **T94n's references** to "T94k's committed contract" for cut 1 now read T94k.1's (ledger lines § 8).
5. **T94o's two plan-check cuts from this ticket,** if taken (§ 9.4).

No stop. Nothing outside this directory and my scratch directory was written.

## 10. Revision 3, at dc38632 (the coordinator's ruling 4 for T94k.1)

### 10.1 Inputs

- Ruling 4 for T94k.1, `_coordinator/2026-12-02-T94k.1-ruling-4.txt`, SHA256 `be3ff033a0859cc3557a7ee6190d17206c4fe90f7347a8f836a5b89162d1d60a`, matched before I read it, and again at 05:5xZ.
- My files stood as returned: the contract `8dc3ffb1…047ae`, the ledger lines `9aacf4b8…79040` and these notes `20043413…09f`.
- The reading point stays dc38632. New reads, all at dc38632 through `git show` and `grep`, or by `grep` of the drafts in review:
  - the DEFERRALS rows D-T67-3, D-T80-5, D-T81-4 and D-T81-5 (§ 11's records);
  - `req-index.csv` (`docs/planning/reviews/2026-11-12_decomposition/_artifacts/plan/req-index.csv`), its T67 and T81 rows (§ 11.7);
  - T117's contract's tail: it holds no `> Amended` note (§ 5.4 of the ledger lines);
  - the LEDGER's T94j.1 `inserted` line, for how `base` and `chainTip` are filled;
  - the drafts T94l `1f5d62b0…f518`, T94m `d794ef01…441f` and T94n `f8eecd54…4fea`, unchanged, for their "skills, MCP and trust" and T94k lines (ledger lines § 8).

### 10.2 What changed

- **The rename** (point 3). The contract is `095k_T94k.1__trust-and-mcp.md`, with its title kept. The old-named file was removed from this directory. The ledger lines take the new name.
- **The moved designs left the contract** (point 2):
  - Deliverables 3, 4 and 6, with AC3, AC5 and AC9, are now in § 11, byte for byte as return 3 held them. Deliverables 7 to 9, with AC6, are in § 12.
  - In the contract, each keeps its number as one line: "Moved to T94k.2 (the moved-items table)" or "Moved to T94n (the moved-items table; cut 1)". No cross-reference shifts.
  - The Goal holds one moved-items table, in T94j.1's form: the receiving insert, the deliverable as return 3 numbered it, its subject and its DEFERRALS ids.
  - The Goal's letter map names T94k.2 directly after this ticket. Out of scope has a T94k.2 row, and its T94n and T94o rows give only what each now takes.
- **Load** (point 4):
  - It cites ruling 4.
  - It states once that this ticket cites none of T94k's forms, and that the pre-review revision at T94k's close re-checks that, re-cites the `sdk` lines and the version, and fills `<base>` and `<chainTip>`.
  - T94k's ADRs are read only for the census and the `sdk` version.
  - The ADRs for the moved deliverables only (ADR-265, -233, -234, -196, -201, -244) are dropped. The boundary rows name T94k.2 and T94n.
- **Deliverables 1, 2 and 12; AC11; the stop rule.**
  - Deliverables 1 and 2 name T94k.2 where they named T94n or T94o. Deliverable 12 cites ruling 4, and its D-T80-5 and D-T67-3 notes name T94k.2.
  - The stop rule and AC11 name T94c's to T94j.1's ADRs, not T94k's, since this ticket cites none of T94k's forms.
- **Notes:**
  - The ADRs' consumers name T94k.2.
  - "Ruled" adds ruling 4.
  - "For the coordinator" says the T117 note is appended at the insert commit, with its text in the ledger lines.
  - The anchors drop "and T94k's".
  - "Size" is re-stated by deliverable and by file (§ 10.3).
  - "Why this is an insert" adds ruling 4.
- **The ledger lines:**
  - The chain row, the Plan extensions line and the PHASE LOG line name the new file and T94k.2 directly after. They drop the moved items' destinations, except "to T94k.2".
  - Notes 5.1 to 5.3 and 6.1 to 6.4 say only what T94k.1 takes. The D-T81-4 and D-T81-5 notes (old 6.5) are dropped.
  - 5.4 is new: the T117 `secret.use` note, with `<date>`.
  - § 7 has the new filename.
  - § 8 adds T94k.2, corrects the three drafts' "skills, MCP and trust (T94k)" lines, re-points T94n's cut-1 citations to § 12, and gives T94o only the two conditional cuts.
  - The `<N>` placeholder is gone, since ruling 4 settles the cuts.

### 10.3 The size

**This ticket:** about 1,120 changed lines raw (about 970 to 1,290), landing about 1,280 to 1,620 at 1.14 to 1.45 times, under the read budget of about 1,750. By file and deliverable, unchanged from § 9.4, it is the contract's Notes table:

| file | lines | deliverable |
|---|---|---|
| `packages/kernel/src/kernel.ts`, `wiring.ts` | 35 | 1 |
| `packages/kernel/test/` | 95 | 1 |
| `packages/sdk/src/defaults/run-admission.ts` | 35 | 1 (20), 5 (15) |
| `packages/sdk/src/defaults/composed-run.ts` | 35 | 2 (25), 5 (10) |
| `packages/sdk/src/defaults/trust.ts` (new) | 140 | 2 |
| `packages/sdk/src/defaults/host.ts` | 15 | 2 |
| `packages/sdk/src/defaults/mcp.ts` (new) | 200 | 5 |
| `packages/sdk/src/defaults/run-broker.ts` | 30 | 5 |
| `packages/sdk/src/defaults/run-tools.ts` | 40 | 5 |
| `packages/sdk/src/defaults/run-context.ts` | 15 | 5 |
| `packages/sdk/test/` trust | 180 | 2 |
| `packages/sdk/test/` MCP | 290 | 5 |
| the host scan's additions | 10 | 10 |
| **total** | **about 1,120** | |

**By deliverable:** 1 about 150; 2 about 360; 5 about 600; 10 about 10.

**A correction.** Summed, the scope before the cuts was about 2,035: 1,120 kept plus T94k.2's 915. § 9.4 and return 3 said about 2,010; the figure for deliverable 2 there, 390, included the load facts' 30 that the skills figure, 745, also held. No ruling turns on it: both are over the read budget, and the kept and moved figures stand. The Plan extensions line says about 2,035.

**The contract's bytes:** 77,656 at return 3, and 63,025 now (`wc -c`).

### 10.4 The validator dry run

From 2026-12-02T05:55:48Z to 05:56:43Z, with 42 GiB free. One run, in the foreground, 05:55:53Z to 05:56:27Z.

**The copy** (`X.B1G6fA`) was a fresh `git archive dc38632` under my scratch directory, with `TMPDIR` and `--json` inside it and the `mktemp` shim first on its `PATH`. It held:
- a stub chain row and contract for T94k, `095k_T94k__stub.md`, after T94j.1's `95j` row, depending on T94 to T94j.1;
- this contract, `095k_T94k.1__trust-and-mcp.md`, with its row after the stub's;
- the Plan extensions line and the PHASE LOG line, filled with stand-ins of the placeholders' lengths:
  - `<date>` 2026-12-02;
  - `<base>` and `<T94k close>` a3d72e2;
  - `<chainTip>` stevenvitali/heniochos-spec1-t94k;
  - `<rounds>` 2;
  - `<T94k PR>` PR #133;
- `nextTicket: T94k.1`, and `updatedAt` 2026-12-02T05:53:00Z, before the clock;
- notes 6.1 to 6.4 at the end of their rows' status cells;
- 5.1 on T95 and 5.2 on T94c;
- 5.3 on T94, T94b, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1 and the stub;
- 5.4 on T117.

**Result:** exit 0, **0 violations, 62 warnings**, and the JSON report agrees. Compared line by line with `BUILD/tools/accepted-warnings.txt`, every one of its 60 lines was printed, plus two more:
- this ticket's form A line, `~ reqindex: ticket 095k_T94k.1__trust-and-mcp.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'` (the ledger lines' § 7);
- `~ ledger: LEDGER nextTicket 'T94k.1' is not the lowest chain row that has not landed ('T94k'; superseded-by/deferred/unused gate-cell tokens and HUMAN rows skipped)`. The stub alone causes it, since T94k has not landed, and it goes on T94k's close.

The shim kept the validator's 17 temp files inside the copy's `TMPDIR`. The copy was deleted at 05:56:43Z, and my scratch directory after these notes were written.

### 10.5 Lengths

`wc -c`, without the newline:
- the PHASE LOG line: 1,547 bytes as written and 1,568 filled (limit 2,048);
- the chain row: 1,179;
- the Plan extensions line: 4,656 with placeholders, and 4,650 filled;
- notes 5.1 to 5.4, as written: 1,185, 781, 672 and 1,115;
- DEFERRALS notes 6.1 to 6.4, as written: 848, 638, 593 and 644, none holding a `|`.

### 10.6 Points for the coordinator, and stops

1. **T94k.2's figure** is about 915 raw, landing about 1,045 to 1,330 (§ 11.2). How revision 2's added 80 splits by file is my estimate.
2. **The pre-cut total** was about 2,035, not 2,010 (§ 10.3). Nothing turns on it.
3. **Two notes are now unplaced** (§ 11.6). With 5.1 and 5.2 saying only what T94k.1 takes:
   - T94c's :353 still gives T94g "skills";
   - T95's :102 still carries T94g's promise of a note on the skills bindings.

   T94k.2's insert, or T94k's, should note each for skills.
4. **The moved text is verbatim,** so its first lines still say T94n or T94o. §§ 11.1 and 12 say how to read them.
5. **D-T67-3's `sdk` binding leaves two conditional lists:** T94m's (:242, :378) and T94n's (:150). It is now T94k.2's firm scope, so T94n's conditional load falls by about 170.
6. **Ruling 3 for T94k** is cited in § 11.7 only as ruling 4 cites it. I have not read it.
7. **The `secret.use` note for T117** is the ledger lines' 5.4, with `<date>`.

No stop. Nothing outside `inserts/T94k.1/` and my scratch directory was written.

## 11. For T94k.2: skills and the static prefix

This section is T94k.2's starting point (ruling 4 for T94k.1, points 1 and 2). It is committed with T94k.1's review record, and the coordinator carries it into T94k.2's drafter START.
- **The insert:**
  - file `095k_T94k.2__skills-and-static-prefix.md`, chain row 95k directly after T94k.1's;
  - branch `stevenvitali/heniochos-spec1-t94k-2`;
  - it depends on T94 to T94k.1, with T94g.1 and T94j.1.
- **Its scope:**
  - D-T81-5, whole;
  - D-T81-4's composed part, with its REC.2 record;
  - the `instructions` requirement export;
  - D-T80-5's load-facts clause;
  - D-T67-3's `sdk` binding, with ADR-233's and ADR-234's budget notice;
  - cut 6, MCP list changes (D-T82-4's refresh clause; REQ-KRN-435), which T94k.1's drafter took under ruling 5 for T94k.1, point 5 (§ 11.8).
- **When:** the coordinator launches T94k.2's drafter on this revision's return, at 15ba663. Its pre-review revision comes at T94k.1's close (ruling 6 for T94k.1, point 3).
- **T94k's landed names** (ADR-319, at 15ba663) replace every "form T94k's ADR gives" in this section:
  - the compile site's channel input, `RunSetChannels` (decision 3; `sdk/src/defaults/run-instructions.ts:34–38`, `:44`);
  - the set holder's `current()` and `fold` (decision 4; `run-instructions.ts:27–33`);
  - the rebind, `rebindRunSet` (decision 9; `run-instructions.ts:127–145`), in `buildRun` before the assembly (`composed-run.ts:729–736`);
  - the wrap's order (decision 2; `composed-run.ts:1186–1255`): the header, `broker.admit` and `budget.open`, then the hand-over, a declared workspace's materialisation, the compile and `instruction.discovered`;
  - the host files reader, `host.instructionFiles()` (decision 1; `sdk/src/defaults/host.ts:62–63`, `:95–96`).

  Inside the wrap the kernel's part sink refuses `header_order`, so a record appended there takes the handed writer (decision 6; `RunRecordRoute`, `run-records.ts:33–40`).

### 11.1 The moved text, byte for byte

Below are deliverables 3, 4 and 6, and AC3, AC5 and AC9, as T94k.1's return 3 held them (contract `8dc3ffb1bfb0a6671d61e7bd8972b6efe3e18d99505e2c49508a2c40dd1047ae`). They are byte for byte, except ruling 6's corrections to T94k's landed names, which § 15.3 lists. AC3, AC5 and AC9 were already single moved lines there, each with its own wording, so they move as they stood.

They are verbatim, so read them this way:
- **The destination.** Each block's first line says "Moved to T94n" or "Moved to T94o", and "for T94n (or T94o) to cite", as ruling 3 placed them. By ruling 4 for T94k.1, point 1, all of them are T94k.2's.
- **Deliverable numbers:**
  - "deliverable 1" is T94k.1's late admission, "deliverable 2" its trust and "deliverable 5" its MCP. "The stop rule" is T94k.1's deliverable 11, which T94k.2 restates as its own (§ 11.4).
  - "deliverable 3" and "deliverable 4" name each other, and both are T94k.2's.
- **The skills index.** Deliverable 6's "the skills index once T94n lands" reads "the skills index, which T94k.2 lands with it".
- **T94k's forms** are ADR-319's, named above, and ruling 6 replaced each "form T94k's ADR gives" with them.
- **The citations.** Every file:line is at dc38632, except `compile.ts:92`, re-cited at 15ba663. Every other file cited here is unchanged at 15ba663, by `git diff dc38632 15ba663`.

3. **Moved to T94n** by the coordinator's ruling 3 for T94k.1, point 5 (`docs/planning/work/_coordinator/2026-12-02-T94k.1-ruling-3.txt`, SHA256 `f080c6d1c551936c25f6975a3b98bc86c312300a1aaa1a732c16ecfec6008872`), as this ticket's cut 2, with AC3: **skills on the composed run** (D-T81-5, whole; D-T81-4's composed part; D-T80-5's load-facts clause). Its design, for T94n to cite:
   - **The loader.** `createSkills(config, deps)` (`instructions/src/skills.ts:321`) runs once per run. Its `config.generation` is the run's current generations, which the ADR sources. Its six seams (`:89–96`, refused without any, `:202`):
     - `files`: `host.instructionFiles()`, the same `InstructionFiles` port T94k's compile reads through (`instructions/src/skills.ts:89–90`; ADR-319 decision 1). T94k.2 adds no host member (T94k's review 1, L:R17);
     - `content`: the run's content port, in the run's erasure scope, late-bound to the writer `buildRun` hands over (ADR-307 decision 5);
     - `yaml`: `documents-yaml`'s parser, the instance T94a's policy reader injects (ADR-298), or the one the ADR names;
     - `admissions`: deliverable 2's reader;
     - `resolver`: deliverable 2's resolver;
     - `authSessions`: a check over the engine's guarded `LocalIdentity`, the identity `runApprovals` takes (`sdk/src/defaults/run-approvals.ts:157`; `composed-engine.ts:279–296`; ADR-311 decisions 8 and 10). An auth session verifies when that identity authorizes it and its session is not closed.
   - **The catalogue and the compile.** The principal's skill selection (`SkillSource[]`), an input the ADR names, is catalogued before T94k's instruction compile, and the catalogue's load facts commit in the run's group. `catalogueChannel(catalogue)` (`skills.ts:233`) is the compile's `channels`, with `SKILL_CATALOGUE_REQUEST` (`:69`) in its selection's `versions` (`compile.ts:66, :92`), so `instruction.discovered` binds the catalogue's version (ADR-265). It joins T94k's compile through `compileRunSet`'s channel input, `RunSetChannels` (`run-instructions.ts:34–38`, `:44`; ADR-319 decision 3). The compile is not at `opened`. It runs in the `createRun` wrap, after the header, `broker.admit` and `budget.open`, and after the hand-over and a declared workspace's materialisation (`composed-run.ts:1186–1255`; ADR-319 decision 2), so the catalogue is built before it. Records the catalogue appends inside the wrap take the handed writer (ADR-319 decision 6).
   - **The index.** `skills.index(catalogue)`'s items are `RunContext.skills` (`context/src/assemble.ts:89`), added to `runContextPlane`'s assembly input (`run-context.ts:265–269`). Its load facts commit before the first request.
   - **An explicit invocation.**
     - It reaches the run only as a principal input. T94h's `InputPort` (`kernel/src/control.ts:47–50`) holds only `capture` and `commit`, and no principal's auth session. So the invocation reads the auth session its own input names: a typed invocation in the input's captured content carries a `PrincipalAuthSession`, which `authSessions` checks (above). A forged, closed or other principal's session activates nothing (`not_authenticated`). The ADR names the content form, and how an invocation is told from other input at `runContextPlane`'s pre-request point (`run-context.ts:297–301`).
     - The composition activates the named skill (`activate`, `skills.ts:640–709`). It commits the body's delivery as `context.message.appended{purpose: skill_loaded}` (`contracts/src/sources/context.ts:77–86`), with its load facts, before the next request (K5:245). The ledger attributes that message to `compact`'s instance, or to `{ part: "context" }` on A1 (ADR-310 decision 8).
     - A second invocation of the same skill appends no second full body. The ADR names its already-loaded receipt (K5:245).
     - A model proposal or a text mention activates nothing (`skills.ts:645–651`).
     - If the session cannot be checked through that identity without an engine or `kernel` change, the stop rule fires.
   - **Resources and scripts are model tool calls,** each exactly one effect (K5:245; the coordinator's ruling 0 for T94k, point 4).
     - One tool source the ADR names holds a resource read and `skill.script` (`SKILL_SCRIPT_TOOL`, `instructions/src/scripts.ts:48`). Its definitions are data written in `sdk` over `instructions`' exports.
     - The source joins the run's plane, registry and surface at the run's first activation, as deliverable 5's servers join them, since `read` and `script` need an activation (`skills.ts:716–719, :790–792`). That surface change is recorded before the next request, as deliverable 5 records a changed surface. Before any activation, the run's surface holds no skill tool.
     - Neither tool's definition declares `sandboxed-exec`, so neither takes T94j.1's per-dispatch wrapper (`runsInPlacement`, `run-tools.ts:240–242`); a script's command runs under the call's permit (below). The ADR states each tool's `execution` and effect spec.
     - A resource read's delivery is its call's tool result (K5:245, "an actual tool result"). D-T81-5's text names `skill_loaded` for "each body or resource delivery". The ADR marks this tool-result reading of a resource for REC.2.
     - Each read's and script's load facts (`skills.ts:742–756, :797–803, :831–833`) commit on the run's writer under `trust`, in the call's settle group, in the form the ADR names. This meets D-T80-5's load-facts clause.
   - **The requirement export** (the coordinator's ruling 1 for T94k, point 2).
     - The `skill.script` definition's `requires(args)` returns `intentOf`'s exact requirement. The plane takes a call's requirements from `authority.requires(args)` before the kernel decides (`tools/src/requirements.ts:101–110`; `intake.ts:320, :348`). `scriptEffect` refuses a proposal whose requirements are not `[intent.requirement]` or whose `timeoutMs` differs (`scripts.ts:244–258`).
     - At dc38632, no `instructions` export builds that requirement: `intentOf` is module-private (`:126–170`), and `index.ts:93–102` exports neither it nor a builder.
     - So one narrow additive `instructions` export builds the requirement from the script call's arguments and the run's mount: the argv with the mount-joined path, the `cwd` and `network: "none"`. It is the same function `intentOf` uses, so the two cannot drift. It is red first in `instructions`' own suite, sized by the gate (`export-added`), and `instructions` moves as the gate sizes it. Restating `intentOf` in `sdk` is not taken. If the export cannot be additive, the worker stops before writing code around it.
   - **Each script call's `ScriptRun`** (`scripts.ts:83–94`) is the run's own:
     - `gate`: an adapter whose `run` takes the call's effect, which the decide path began with the gate's ordinal (ADR-316 decision 1). So the call's intent, decision, dispatch and settle are one effect identity, and the gate decides no second effect;
     - `context`: the call's decision context, `runContext`'s (`run-approvals.ts:70`; ADR-307 decision 6);
     - `exec`: `permit.exec`, the kernel's permit-bound handle, which stamps the call's latest authorization (ADR-316 decision 6);
     - `budget`: a `ScriptBudget` over the run's guard (`runBudget`, `run-budget.ts:176`; ADR-305 decision 5);
     - `propose`: the plane's proposal for the call, which passes `scriptEffect`'s exact-call check;
     - `mount`: where the placement shows the admitted tree, read-only, through T48's workspace manifest (`sandbox/src/materialize.ts:260`) and the run's compiled profile, as the ADR names;
     - `fence`: the placement's holder generation, read from the ledger (ADR-307 decision 9).
   - **A resumed run** rebuilds its catalogue through `skills.resume(recorded, selection)` (`skills.ts:175–179`), from the digest the run's `instruction.discovered` binds, never re-admitting anything. T94f names no item for it, so this rebind is the skills insert's own, built in `buildRun`, which serves a start and a resume alike (ADR-307 decision 1; ADR-316 decision 7; ADR-318 decision 7). It rides T94k's rebind, `rebindRunSet` (`run-instructions.ts:127–145`; ADR-319 decision 9), in `buildRun` before the assembly (`composed-run.ts:729–736`). The bound catalogue version comes from the holder's `fold` (`run-instructions.ts:31–32`; ADR-319 decision 4).
   - **The refused skill** (D-T81-4's composed part). A refused skill's `SKILL.md` bytes are captured through the run's content port as keyed content (`SkillRefused.input`, `skills.ts:107–112`), and its load facts commit in the run's group. Its durable record is REC.2's (deliverable 4).
   - **The tests,** on the composed run over SQLite, with one admitted skill under a per-test temporary root and the recorded-exchange model fixture:
     - `instruction.discovered` binds the catalogue's version, and the first request's context tier holds the index;
     - an explicit invocation's body enters once as untrusted `skill_loaded` content, attributed to the principal, with its load facts; a second invocation of it appends no second full body; a model proposal, a mention and a forged session activate nothing;
     - the first activation records a surface holding the skill tools before the next request;
     - the skill's script runs once as a decided `skill.script` effect in the sandboxed placement, charged to the run's budget, with one intent, one settle and its load facts under `trust`; a mutant that lets the gate propose a second effect fails; a denied script runs nothing;
     - a resource read returns its delivery as the call's tool result, with its load facts;
     - a refused skill's input is behind a keyed reference, with its load fact;
     - a run resumed through `resumeComposedRun` rebuilds the recorded catalogue, and a tree changed since refuses the resume's catalogue `digest_mismatch`;
     - in `instructions`' suite, red first: the new export's requirement equals the one `scriptEffect` checks, for a call with and without arguments.
4. **Moved to T94n** with deliverable 3 (cut 2), with AC9: **D-T81-4's record, REC.2's owner ruling** (the coordinator's ruling 0 for T94k, point 2; ruling 1, point 6). Its reading, for T94n to cite:
   - **No allowed record exists at dc38632.** The six `skill.*` kinds name owner `skills` (`contracts/src/generated/registry.ts:500–505`), which no graph part is (ADR-103), so stating them changes a registry owner (ADR-265, "No `skill.*` kind"). `instruction.refused`, owner `instructions` (`registry.ts:319`), is unstated. Carrying a skill in an `instruction.*` record misstates it as an instruction source and has no field path (ADR-265, "AC1's recorded" and "Alternatives considered"). No other registered kind carries a refused skill's typed refusal or an activation.
   - **So no `contracts` source is added for it.** The skills insert lands the composed part (deliverable 3) and, at its close, opens one kind-D row whose owner is REC.2, naming the refused skill's and the activation's record, and its form, as open. D-T81-4 takes a dated note naming that row as the successor of its record clause, so the record has one owner.

**Deliverable 6** (a new list, so it keeps its number when rendered):

6. **Moved to T94o** by the coordinator's ruling 3 for T94k.1, points 4 and 5, as this ticket's cut 3, with AC5: **the static-prefix admission and the budget notice** (D-T67-3's `sdk` binding; ADR-233, ADR-234). It is `sdk`-only: deliverable 1's member stays here, and nothing here changes another part for it. Its design, for T94o to cite:
   - **The refusal.** In deliverable 1's late admission, once T94k's instruction set is committed (in the wrap, before the kernel's loop: ADR-319 decision 2), read through the set holder's `current()` (`run-instructions.ts:29–30`; ADR-319 decision 4), and the first surface is recorded, `admitContext` (`context/src/budgets.ts:61`) runs. Its inputs are `runContextPlane`'s stable plan, the recorded surface and the run's context (the instruction set, the skills index once T94n lands, and the host snapshot), with its layout and counter (`run-context.ts:74–84, :178–182`).
     - The first surface is recorded at the first request today (`surfaced`, `run-context.ts:205–225`), so `runContextPlane` records it in the late admission instead, once the servers have connected, and its surface holds their tools.
     - Its `checkStaticPrefix` is `instructions`' (`instructions/src/budget.ts:256`), and its ceilings are mapped from the resolved execution envelope, as the ADR states.
     - A refusal (`static_budget_exceeded` or `budget_insufficient`) refuses the run `budget_insufficient` through deliverable 1's member.
     - The admission's size equals the first request's two tier counts (ADR-233).
   - **The static budgets.** `AssemblerConfig.budgets` (`assemble.ts:125`) is set in `runContextPlane`'s config (`run-context.ts:171–177`), from a source the ADR names. No shipped plan declares one, so shipped runs cap no static tier. The cases set it in a test configuration, and the ADR marks the source for REC.2.
   - **The notice.** `budgetNotice` (`budgets.ts:123`) joins the config's notice providers (`run-context.ts:175`). Its `BudgetWarnings` reader is a projection of the run's last committed `budget.limit.warned` before the step, which the run's guard commits at `RUN_WARN_FRACTION` (`run-budget.ts:55`; ADR-305 decision 5; D-T67-3's note of 2026-11-21): `event` is that record's reference, and the three members are read by name.
   - **The tests,** on the composed run over SQLite:
     - an inconsistent static prefix is refused `refused/budget_insufficient` with no model call, and equality admits; one token over a declared static budget refuses;
     - the helper is called once per admission with the counted size;
     - after a recorded `budget.limit.warned`, the next request carries the notice line, keyed by its dimension and event; a mutant that reads the first warning fails.

- [ ] AC3 — Moved to T94n (ruling 3 for T94k.1, point 5; cut 2), as deliverable 3 words it: the catalogue in `instruction.discovered` and the index in the context tier; an invocation's body once as untrusted, attributed `skill_loaded` content, with a repeated invocation, a proposal, a mention and a forged session activating nothing; the surface at the first activation; one decided `skill.script` effect in the sandbox, charged to the budget, with its load facts, and the second-effect mutant; a resource read as its call's tool result; the `instructions` export red first; a refused skill's keyed input; and the resumed catalogue.
- [ ] AC5 — Moved to T94o (ruling 3 for T94k.1, points 4 and 5; cut 3), as deliverable 6 words it: an inconsistent prefix refused `refused/budget_insufficient` with no model call, equality admitting, a static tier one token over its budget refused, the helper called once, and the notice after a recorded `budget.limit.warned`, with its mutant.
- [ ] AC9 — Moved to T94n with AC3 (cut 2), as deliverable 4 words it: the ADR's reading of why no registered record admits a refused skill or an activation, and the kind-D row for REC.2 succeeding D-T81-4's record clause.

### 11.2 The size, by file

**Re-priced under ruling 5** (revision 4), by § 14.4's method:
- an `sdk` case costs about 46 lines;
- source costs about 1.75 times its plan figure;
- a case is one bullet of a test list.

That gives **about 1,375 at the middle**, with a band of about 890 to 1,720 that is also its landing range. That is under the read budget of about 1,750. Revision 3's 915 was at the old prices.

| file | plan | middle | deliverable |
|---|---|---|---|
| `packages/instructions/src/` (the requirement export, which `intentOf` calls) | 20 | 35 | 3 |
| `packages/instructions/test/` (the export, red first; 1 case) | | 46 | 3 |
| `packages/sdk/src/defaults/composed-run.ts` (the skills inputs; the catalogue's rebind in `buildRun`) | 25 | 44 | 3 |
| `packages/sdk/src/defaults/skills.ts` (new: the loader's seams, the catalogue, the index, the invocation and its auth-session check, the skill tool source at the first activation, `ScriptRun`, the load facts) | 320 | 560 | 3 |
| `packages/sdk/src/defaults/static-prefix.ts` (new, with its calls in `run-admission.ts` and `run-context.ts`: the admission, the static budgets, the notice's reader) | 65 | 114 | 6 |
| `packages/sdk/src/defaults/run-context.ts` (cut 6: the refresh at the pre-request point, a changed surface's record, the summaries) | 15 | 26 | cut 6 |
| `packages/sdk/src/defaults/mcp.ts` (cut 6: the connections' refresh, and the install check on each later surface) | 25 | 44 | cut 6 |
| `packages/sdk/test/` skills (7 cases) | | 322 | 3 |
| `packages/sdk/test/` static prefix and notice (3 cases) | | 138 | 6 |
| `packages/sdk/test/` MCP list change (1 case) | | 46 | cut 6 |
| **total** | | **about 1,375** | |

**By deliverable:**
- 3, skills, about 1,005, including D-T80-5's load facts and the `instructions` export;
- 4, D-T81-4's record, about 0: the ADR's reading and one REC.2 row;
- 6, the static prefix, about 250;
- cut 6, MCP list changes, about 115.

**How the plan figures were built.** They start from § 8.3's table, with revision 2's added 80 split by this drafter's estimate (§ 9.4). Cut 6's figures are T94k.1's earlier ones for the same code. T94k.2's own plan check re-sizes all of it.

### 11.3 The seam with T94k.1

T94k.2 meets T94k at ADR-319's names (§ 11's header) and T94k.1 only at typed names that land first. Its pre-review revision re-cites each from T94k.1's two ADRs, ADR-320 and ADR-321, and code:
- **The late admission** (T94k.1's deliverable 1):
  - T94k.1 adds the optional `KernelAdmission` member, and `runAdmission`'s seam implements it. It connects the MCP servers. The admission store's check runs before the header, not in the member (review 2, finding 7).
  - The static prefix (deliverable 6) is one more step in that member, after the servers connect. It reads the set through the holder's `current()`, committed in the wrap before `openTurn` (ADR-319 decisions 2 and 4). It refuses `budget_insufficient` through the member.
  - T94k.2 changes no `kernel`.
- **Trust** (T94k.1's deliverable 2):
  - `admissionReader(journal, principal)` is `createSkills`' `admissions`.
  - The `ExtensionResolver`, over the host port's installed-extension reader, is its `resolver`.
  - `{ part: "trust" }` in `buildRun`'s `extra` is the producer the load facts commit under.
  - D-T80-5's load-facts clause is T94k.2's. T94k.1's D-T80-5 note names only its own part.
- **The surface** (T94k.1's deliverable 5):
  - T94k.1 makes the plane, its registry and its surface take late sources and recompile before the first surface. T94k.1 checks that first surface for an install tool.
  - T94k.2 builds a changed surface's record before the next request (cut 6, § 11.8). It serves both MCP list changes and the skill tool source at the first activation, and checks each later surface for an install tool.
  - The skill tool source joins the plane through T94k.1's late-source path.
  - The first surface, which the static prefix measures in the late admission, holds the MCP servers' tools.
- **A resume** (T94k.1's deliverable 5):
  - At T94k.1 a resume naming a required MCP server is refused before the writer's hand-over, and T94n's cut 4 reconnects the servers later.
  - The skills catalogue's rebind is built in `buildRun`, and needs neither the reconnection nor the plan's trust binding (T94o's cut 5). A resume that T94k.1 refuses runs no rebind.

### 11.4 The stop clauses

**T94k.2 changes only these:**
- in `instructions`, the one additive requirement export, with its tests and the version the gate sizes (`export-added`), each dependent's range following;
- in `sdk`, new assembly code under `src/defaults/`, and these, only to take skills and the static prefix:
  - `startComposedRun`'s request (the skill selection);
  - `buildRun`'s skills inputs and the catalogue's rebind;
  - `instructionSet`'s call to `compileRunSet`, only to pass the catalogue as `RunSetChannels`;
  - `runContextPlane`'s config (`budgets`, the notice provider) and its assembly input's `skills`;
  - the first surface's record, moved into the late admission;
  - one step in `runAdmission`'s late admission;
  - for cut 6: `runContextPlane`'s pre-request point, to refresh each stale connection and record a changed surface with its summaries.

**It changes none of these:**
- `kernel`;
- any `src` under `contracts`, `context`, `effects`, `ledger`, `authority`, `budget`, `egress`, `tools`, `tools-mcp`, `compose`, `sandbox`, `documents-yaml` or `testkit`;
- `package-graph.csv`, `tooling/registry/kind-fields.json` or any committed schema;
- `packages/sdk/README.md` (T94o's);
- any export, value or test assertion that ADR-296 to ADR-319 or T94k.1's ADR-320 and ADR-321 name, beyond its additions;
- T94k.3's census, which comes after it and covers its seams.

**The stop rule.** The worker stops and returns to the coordinator before writing code around any of these:
- the `instructions` export cannot be additive;
- the auth session cannot be checked through the engine's guarded `LocalIdentity` without an engine or `kernel` change;
- the catalogue cannot join the compile through `RunSetChannels` (ADR-319 decision 3), or needs a compile point other than the wrap's (decision 2);
- `createSkills`' `files` cannot take `host.instructionFiles()` without a new host member;
- a record the catalogue or a skill appends inside the wrap cannot take the handed writer (ADR-319 decision 6);
- the skill tool source cannot join the plane at the first activation through T94k.1's late-source path without a `tools` change;
- an activation's or a refused skill's durable record would need a `contracts` change. Deliverable 4 adds none, and the record goes to REC.2's row;
- the first surface cannot be recorded in the late admission, or `admitContext`'s inputs cannot be had there, without a `context` or `kernel` change;
- the notice's reader needs a `budget` change, or no `budget.limit.warned` is committed on the composed run as D-T67-3's note of 2026-11-21 reads it;
- a shipped cell gains a skill component (T94k.3's census), or a plan digest moves;
- a name that T94k's or T94k.1's ADRs give is missing, or behaves otherwise than the ADR states;
- (cut 6) the summaries need a `contracts` change, or the refresh cannot reach T94k.1's connections without a `tools-mcp` change.

### 11.5 The records

- **Its ADR.** One, or two if the static prefix reads better apart, numbered after T94k.1's ADR-321 and re-confirmed at the worker's run. It records:
  - the loader's six seams, with the skill selection, generations and `yaml` sources;
  - the catalogue's join to T94k's compile through `RunSetChannels`, and the index;
  - the invocation's content form and auth-session check;
  - the activation, its `skill_loaded` attribution and the already-loaded receipt;
  - the skill tool source at the first activation, with each tool's `execution` and effect spec;
  - a resource read as its call's tool result (for REC.2);
  - the load facts' form under `trust`, which meets D-T80-5's clause;
  - the `instructions` export and its `export-added` verdict;
  - `ScriptRun`'s bindings;
  - the catalogue's resume rebind;
  - the refused skill's keyed input;
  - D-T81-4's reading, with why no registered record admits a refused skill or an activation;
  - the static prefix in T94k.1's late admission: the first surface's record there, and the ceilings' mapping;
  - the static budgets' source (for REC.2), and the notice's reader;
  - (cut 6) the refresh before each request, a changed surface's record and its install check, and the record or notice the summaries ride;
  - each point where the spec, K5, S6 or ADR-265 is silent, marked for REC.2.
- **The rows it notes at its close:**
  - D-T81-5: flipped DONE under the date rule, or its met-not-flipped note;
  - D-T81-4: a dated note naming its composed part met and the REC.2 row as the successor of its record clause;
  - D-T80-5: its load-facts clause met. It stays OPEN for `resolvePlan`'s `binding.trust`, T94o's (cut 5), which closes it;
  - D-T67-3: its `sdk` binding met. With T94k.1's member landed, the row flips DONE, or takes its note;
  - D-T82-4: its refresh clause met. With T94k.1's clauses landed, the row flips DONE under the date rule, or takes its met-not-flipped note;
  - D-T94-1: a dated note naming its items and their evidence, with no flip.
- **Its REC.2 row:** one kind-D row, owner REC.2, opened at its close. It names the refused skill's and the activation's durable record, and its form, as open (D-T81-4; ADR-265, "No `skill.*` kind"; `contracts/src/generated/registry.ts:319, :500–505`).
- **No leg row of its own:**
  - REQ-DX-110's LV-01 row is T94o's.
  - T117 (LV-07) runs one admitted skill with a sandboxed script over it. Any live leg row for skills is T117's.
- **REQ-DX-110** is stamped as a part, in form A. Its accepted warning is `~ reqindex: ticket 095k_T94k.2__skills-and-static-prefix.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`.

### 11.6 The open points

- **T94k's landed forms** are ADR-319's, named in § 11's header and cited in § 11.1 at 15ba663. The drafter re-reads ADR-319 and confirms each.
- **T94k.1's landed names:**
  - the late admission member and `runAdmission`'s order;
  - the reader and resolver instances;
  - the plane's late-source path, and the first surface's install check;
  - the resume check's refusal, which T94k.2's rebind follows.
- **The inputs and forms the ADR names:**
  - the skill selection, the generations source and the `yaml` instance;
  - the invocation's content form, and how it is told from other input;
  - the already-loaded receipt;
  - the skill tool source, with each tool's `execution` and effect spec;
  - the load facts' form in the call's settle group;
  - the admitted tree's mount;
  - the static budgets' source, and the ceilings' mapping from the execution envelope.
- **The skills notes on committed contracts** (re-grepped at 15ba663):
  - T94c's :353 still gives T94g "skills". T94k's insert did not note it, so T94k.2's insert does, for skills; T94k.1's 5.2 notes it for trust and MCP only.
  - T95's :102 was placed by T94k's insert: its note of 2026-12-02 routes the skills bindings to T94k.2.
- **The size.** T94k.2's own plan check re-sizes § 11.2. Its cut, if one is needed, is the coordinator's.

### 11.7 What its drafter loads

- **The rulings:**
  - the coordinator's rulings 0, 1 and 2 for T94g (SHA256s as T94k.1's contract cites them);
  - rulings 0, 1 and 2 for T94k, and ruling 3 for T94k, `2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`, which makes T94k.2 skills and the static prefix (point 1);
  - rulings 3 to 5 for T94k.1, `2026-12-02-T94k.1-ruling-3.txt`, SHA256 `f080c6d1c551936c25f6975a3b98bc86c312300a1aaa1a732c16ecfec6008872`, `2026-12-02-T94k.1-ruling-4.txt`, SHA256 `be3ff033a0859cc3557a7ee6190d17206c4fe90f7347a8f836a5b89162d1d60a`, and `2026-12-02-T94k.1-ruling-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`, with review 2, `review-2.md`, SHA256 `dd2a84bcc9fc13b13b304be44fa25e0185dffab3164fecca0460dcb14ceef651`, and ruling 6 for T94k.1, `2026-12-02-T94k.1-ruling-6.txt`, SHA256 `b5c2eef5b5b4dc6290fef0511108ce94a918a77ecc9f4851cd725da0bf2191f4`.
- **The ADRs:**
  - ADR-265 (skills); ADR-233 and ADR-234 (the static prefix and the notice); ADR-103 (the graph's parts); ADR-298 (the policy reader's `yaml`);
  - ADR-305 decision 5; ADR-307 decisions 1, 5, 6 and 9; ADR-310 decision 8; ADR-311 decisions 8 and 10; ADR-316 decisions 1, 6 and 7; ADR-318 decisions 5 and 7;
  - ADR-319, decisions 1 to 4, 6 and 9, with the chain notes' T94k section ("Landed facts the later inserts must read", T94k.2); and T94k.1's two, ADR-320 and ADR-321.
- **The rows** (at the tree it reads, each in full): D-T81-5, D-T81-4, D-T80-5, D-T67-3 (with its note of 2026-11-21), D-T82-4 (for cut 6) and D-T94-1.
- **The requirement ids it binds but does not stamp.** `req-index.csv` at dc38632 indexes these to their owners, and the drafter reads each body row:
  - T81's: REQ-KRN-700, REQ-KRN-706 to -712, REQ-KRN-735 and -736, REQ-SCOPE-205 and REQ-SEC-321;
  - T67's: REQ-KRN-508 to -511;
  - T82's REQ-KRN-435 (the summaries; cut 6).
- **The code anchors** are in § 11.1 and § 11's header. The re-cited lines are at 15ba663, and the rest at dc38632, unchanged at 15ba663. Its pre-review revision re-cites them against T94k.1's close.

### 11.8 Cut 6: MCP list changes

**Why.** T94k.1's drafter took this under ruling 5 for T94k.1, point 5. Re-priced on review 2's evidence, T94k.1 was still over the read budget after cuts 4 and 5 (about 1,880). T94k.2 already builds a changed surface's record before the next request for its skill tools, so the record has one builder.

**The seam.** It meets T94k.1 at the typed `McpConnection` (`tools-mcp/src/client.ts:118–134`), whose members are:
- `stale()`;
- `refresh()`, true when the listing changed (`:488–498`);
- `summaries`, appended in order and never rewritten.

**Until it lands,** T94k.1's run keeps its first surface. A list change offers the model nothing new, since nothing calls `refresh` (`:488–498`).

**The size** is about 115 at round-2 prices (§ 11.2). **Its record** is D-T82-4's refresh clause.

Below is the text return 4 of T94k.1's contract held for this cut (contract `885b917c5a3126c40dd57c9fc9833172527545311b4fa03bf4ef93aec46f3035`), byte for byte. In it:
- "deliverable 5" is T94k.1's MCP;
- the install check's clause is from T94k.1's deliverable 2.

**Deliverable 5's bullet:**

   - **Before each request,** at `runContextPlane`'s pre-request point (`run-context.ts:297–301`), each stale connection is refreshed. `surfaced` records only the first surface (`run-context.ts:205–225`), so it records a new `tools.surface.recorded` whenever the plane's current surface differs from the last recorded one (`recordSurface`, `surface.ts:374`), before that request. Each new `summaries` entry is appended to the context, never rewritten (REQ-KRN-435). The ADR names the record or notice the summaries ride. If it needs a `contracts` change, the stop rule fires.

**Its case:**

     - a list change records a new surface before the next request, with its summary appended;

**AC4's clause:** "A list change records a new surface before the next request, its summary appended."

**Deliverable 2's install check, for its later surfaces** (T94k.1 now checks the first only):

   - **The install check.** Each surface the run compiles and records is checked with `offersInstall` (`trust.ts:371`): the first, and each one an MCP list change makes. The ADR states the outcome of a non-empty answer, for REQ-SEC-313 (the tools left off the surface, or the run refused).

## 12. For T94n: cut 1

This section holds cut 1's design, by the coordinator's ruling 0 for T94k, point 3, as ruling 0 for T94m places it, and ruling 4 for T94k.1, point 2. It is committed with T94k.1's review record.

T94n's draft (`f8eecd5418a0b56a594e921e96ade21bc14e5cd44a4bc0f0829d837042ab4fea`) cites this design from "T94k's committed contract" at these lines:
- :57 (the deliverables and AC "marked 'Moved'");
- :131 (D-T52-7, "deliverable 7");
- :137 (D-T54-4, "deliverable 8");
- :141 (D-T53-3, "deliverable 9");
- :245 (its AC3, "as T94k's committed contract's AC for it words it").

T94n's revision re-points each to this section: deliverables 7 to 9 and AC6 below.

**How to read the text.** Below are deliverables 7 to 9 and AC6, exactly as T94k.1's return 3 held them (contract `8dc3ffb1bfb0a6671d61e7bd8972b6efe3e18d99505e2c49508a2c40dd1047ae`).
- "Deliverable 7" in 8 and 9 names the first of the three, all T94n's.
- "The form T94k's ADR gives" (deliverable 9) is ADR-319's, at 15ba663. The set is compiled in the `createRun` wrap, with `instruction.discovered` through the handed writer (decision 2). The stored set names every bound file's refs as its children, so they commit with it (decision 5).
- Every file:line is at dc38632, and unchanged at 15ba663 except `context/src/transcript.ts`, which deliverable 7 cites by name only (T94k added its fold rule, ADR-319 decision 7).

**Two facts moved since T94n's draft, both reflected below:**
- The request body is the client's stored body, since revision 2's chunk storage is T94n's own (D-T94g.1-1), so the byte scan reads that body.
- The strict echo is read from T94d's request record, revision 1.

T94m's draft sizes cut 1 at about 240 (its :367).

7. **Moved to T94n** by the coordinator's ruling 0 for T94k, point 3 (`docs/planning/work/_coordinator/2026-11-30-T94k-ruling-0.txt`, SHA256 `50958313bd1815db557035aecb3f35ac7a02166ccad3ff0cc924b0843f34d250`), cut 1, as ruling 0 for T94m places it, with AC6: **`inspect`'s views** (D-T52-7). Its design, for T94n to cite:
   - One `sdk` assembly function under `src/defaults/`, which the ADR names, builds a composed run's `InspectDeps` (`effects/src/replay.ts:270–282`): `reader` and `verify` from the scope's ledger, `content` from the reader, and `projections.transcript` and `.handles` as `TRANSCRIPT` and `HANDLE_TABLE` (`context/src/transcript.ts`; `handles.ts`), as the resumer port already passes them (ADR-307 decision 3). The ADR states whether `state` and `budget` are bound.
   - **The tests:** an `inspect` (`replay.ts:346`) of a composed run at a position shows the P-transcript and the handle table at that position, a spilled handle among them; with the projections unbound, the views are absent.
8. **Moved to T94n** with deliverable 7 (cut 1), with AC6: **the strict-downgrade warning** (D-T54-4). Its design, for T94n to cite:
   - On the composed run, a downgraded call's warning is read from the run's records: `checkStrictEcho` (`tools/src/surface.ts:452–475`) over the run's last recorded surface before the call and the call's recorded `strict`, from T94d's recorder. That is the coordinator's accepted C0 reading of 2026-11-16.
   - **The tests:** a scripted exchange whose echo reports `applied: false` on a surface that asked strict reads `strict_downgraded` from the records alone; a consistent call reads `consistent`.
9. **Moved to T94n** with deliverable 7 (cut 1), with AC6: **the byte scan** (D-T53-3). Its design, for T94n to cite:
   - On the composed run over SQLite with the real keystore: the workspace holds an `AGENTS.md` with marker text and a marker path. T94k compiles the set and commits it (the form T94k's ADR gives), and the set is rendered into at least one request, whose body the model client stores (T94d's capture; revision 2's chunk storage is T94n's, D-T94g.1-1). Then `scanStoreFiles` (`ledger/src/scan.ts:53`; ADR-244), over the store's files with the content blobs and every committed record, finds no marker. Every `instruction.*` content slot holds a keyed reference.
   - **A positive control:** the markers read back through the run's content port, and a scan of the workspace finds them.
   - **"Revealed."** No composed path calls `revealInstruction` (`instructions/src/binding.ts:49`) at dc38632: its callers are `instructions`' own tests, adopter and docs. So the ADR reads D-T53-3's "revealed" as the set's rendering into the run's requests, for REC.2. Its live leg stays D-T53-1's (LV-07 COMPOSED, T117).

- [ ] AC6 — Moved to T94n (ruling 0 for T94k, point 3; cut 1), as deliverables 7 to 9 word it: `inspect` of a composed run shows the P-transcript and the handle table at the position asked; a downgraded call's warning reads from the records alone; the byte scan over SQLite and the real keystore finds no marker, every `instruction.*` slot is keyed, and the positive control holds.

### Cut 4: the resumed run's MCP reconnection

**Why T94n** (ruling 5 for T94k.1, point 5). It joins T94n's resume cluster:
- D-T94f-2's composed-resume egress case;
- the restart's dispatch case (D-T94j-1, F6).

Both touch `composed-resume.ts`, the file review 2's R21 names.

**The interim, at T94k.1.** A resume whose configuration names a required server is refused with a typed refusal before the writer's hand-over. One naming only optional servers proceeds without them, and records that it did.
- T94n's reconnection replaces that refusal. Its ADR says so.
- T94k.1's required-server case becomes a reconnection case. T94n's allowed changes should name that case.

**The seam** with T94k.1:
- the MCP placements in `runAdmission`;
- the gated one-shot start, with the broker's `mint` and `revoke` before the terminal;
- `buildRun`, shared by a start and a resume (ADR-307 decision 1).

**The size:** about 115 at round-2 prices. That is source of about 40 (the reconnection in `buildRun` and the reopen in `composed-resume.ts`) at 1.75 times, and one case.

**Its records.** There is no row of its own: D-T82-4 names no resume, so this is D-T94-1's item. A required server's failure on a resume is marked for REC.2.

**The moved text.** Below is the text return 4 of T94k.1's contract held, with review 2's R21 applied (ruling 5, points 4 and 5). In it:
- "deliverable 11" is T94n's own seam list;
- "records a new surface only if a listing changed" uses T94k.2's changed-surface record (cut 6), which lands first.

   - **A resumed run** reconnects its configured servers before its first request, in `buildRun`, which serves a start and a resume alike (ADR-307 decision 1; ADR-318 decision 7). It reconnects at the writer's hand-over (ADR-307 decision 5) or at the first pre-request point, as the ADR states, and records a new surface only if a listing changed. `resumeComposedRun` reopens authority with the `exec` placement only (`composed-resume.ts:93–98`), so it reopens with the MCP placements too, as the start admitted them, or no MCP placement compiles to `load` and `mint`; deliverable 11's `sdk` list takes that reopen. A required server's failure on a resume ends it as the ADR states, for REC.2, since the late admission is not called there.

**Its case**, as return 4 held it:

     - a run resumed through `resumeComposedRun` reconnects its server before its first request, and that request's surface holds the server's tools;

**AC4's clause:** "A resumed run reconnects its server before its first request."

**R21, as review 2 wrote it:** «and records a new surface only if a listing changed.» ⇒ «and records a new surface only if a listing changed. `resumeComposedRun` reopens authority with the `exec` placement only (`composed-resume.ts:93–98`), so it reopens with the MCP placements too, as the start admitted them, or no MCP placement compiles to `load` and `mint`; deliverable 11's `sdk` list takes that reopen.»

## 13. For T94o: the plan's trust binding

This is cut 5, by the coordinator's ruling 5 for T94k.1, points 2 and 5. It is committed with T94k.1's review record, and the coordinator carries it into T94o's drafter START. It is `sdk`-only.

**Its rule.** ADR-301 decision 1 stands: an unidentified plan keeps `toPlan`'s resolution.

**Its records.** D-T80-5 stays OPEN for `binding.trust`, and T94o closes it once T94k.1's bindings and T94k.2's load facts have landed.

**The seam** with T94k.1:
- the trust reader's records, by component kind;
- the host port's first-party digests (the installed release's);
- `compileDefinition` (`composed-run.ts:424–428`);
- the plan binder (`:746–759`), with T94h's `definitionDigest` (ADR-311 decision 6).

**The stop clauses:**
- `resolvePlan` moves an identified shipped cell's digest, or refuses one;
- `compileDefinition`'s compile options cannot reach `resolvePlan` without a `compose` change;
- an unidentified plan's start changes (T94c's case at `composed-run.test.ts:152–158`).

**The size:** about 115 at round-2 prices. That is source of about 40 (in `composed-run.ts` and `trust.ts`) at 1.75 times, and one case.

**Its anchors,** at 15ba663 (re-cited by ruling 6 for T94k.1 where T94k changed the file):
- `compose/src/resolve.ts:534–580`, with `binding.trust` at :578;
- `compose/src/source.ts:98–107`, `ResolveContext`;
- `compose/src/placement.ts:56–62` and `:131–140`, which this drafter re-read at dc38632, unchanged at 15ba663;
- `sdk/src/defaults/assembly.ts:116–120` and `:204–208`, also re-read;
- `sdk/test/composed-run.test.ts:152–158`, re-cited at 15ba663;
- ADR-301 decision 1, cited by review 2 at ADR-301:16 and :113.

**The moved text.** Below is the text return 4 of T94k.1's contract held, with review 2's R15 to R17 applied (ruling 5, point 2).

**Deliverable 2's bullet:**

   - **The plan's trust binding.** The run's plan is resolved through compose's `resolvePlan` (`resolve.ts:534–580`) over the source `compileDefinition` compiles (`composed-run.ts:424–428`). Its `ResolveContext` holds `compileDefinition`'s compile options (`assembly.ts:116–120`), `run`, `firstParty` (the installed release's digests, from the host port) and `admissions` (the reader's records, by component kind). Its digest equals `compileDefinition`'s, and its binding is what the plan binder binds (`composed-run.ts:746–759`), with T94h's `definitionDigest` set on it as now (ADR-311 decision 6). That binding holds `trust` when an in-process placement relied on an admission (`resolve.ts:578`), so `compose.plan.bound` lists the in-process admission ids. A placement refused by trust refuses the start with compose's issues. A component with no digest is never first-party, so `checkPlacement` refuses it `trust/not_admitted` (`placement.ts:56–62`, `:131–140`), while ADR-301 decision 1 starts an unidentified plan, for REC.2 (`composed-run.test.ts:152–158`). So `resolvePlan` resolves only an identified plan, and an unidentified one keeps `toPlan`'s resolution as now (the coordinator's point). An identified shipped cell relies on no admission, so its binding is unchanged (ruling 0 for T94k, point 5).

**Its case:**

     - the run's plan resolution, called directly since the composed run assembles only the parts' own kinds (`assembly.ts:204–208`), lists a test plan's admitted in-process component's admission id in `binding.trust`, with the plan digest unchanged when only the ids change; a shipped cell's binding is unchanged;

**AC2's clause,** as return 4 held it, brought to R17's case:

  - the run's plan resolution, called directly, listing an in-process admission id in `binding.trust` with the digest unchanged, and a shipped cell's binding unchanged;

**R15 to R17, as review 2 wrote them:**
- R15 «Its `ResolveContext` holds `run`, `firstParty`» ⇒ «Its `ResolveContext` holds `compileDefinition`'s compile options (`assembly.ts:116–120`), `run`, `firstParty`»
- R16 «A shipped cell relies on no admission (`placement.ts:131–144`), so its binding is unchanged (ruling 0 for T94k, point 5).» ⇒ «A component with no digest is never first-party, so `checkPlacement` refuses it `trust/not_admitted` (`placement.ts:56–62`, `:131–140`), while ADR-301 decision 1 starts an unidentified plan, for REC.2 (`composed-run.test.ts:144–150`). So `resolvePlan` resolves only an identified plan, and an unidentified one keeps `toPlan`'s resolution as now (the coordinator's point). An identified shipped cell relies on no admission, so its binding is unchanged (ruling 0 for T94k, point 5).»
- R17 «a test plan with an admitted in-process component records `compose.plan.bound` listing its admission id» ⇒ «the run's plan resolution, called directly since the composed run assembles only the parts' own kinds (`assembly.ts:204–208`), lists a test plan's admitted in-process component's admission id in `binding.trust`»

## 14. Revision 4, at dc38632 (the coordinator's ruling 5 for T94k.1)

### 14.1 Inputs

- Ruling 5 for T94k.1, `_coordinator/2026-12-02-T94k.1-ruling-5.txt`, SHA256 `d6944da9bb024cd45bda0844ea6a399f1eaac2a94cf2977a2593f60f3337d847`, and review 2, `review-2.md`, SHA256 `dd2a84bcc9fc13b13b304be44fa25e0185dffab3164fecca0460dcb14ceef651`. Each matched at 2026-12-02T06:18:51Z, before I read it.
- My files stood as return 4 gave them: the contract `885b917c…f3035`, the ledger lines `946644b6…10475` and these notes `a5beabb1…baf78`.
- **I re-read at dc38632**, through `git show`, the lines review 2 cites for its blocking findings and the advisories I apply:
  - `authority/src/compile.ts:180–194` and `:232–234`;
  - `composed-run.ts:374–390`, `ledger/src/ledger.ts:1117–1121` and `egress/src/client.ts:759–764`;
  - `kernel.ts:1605–1607`, `:1802–1805`, `:1814–1818`, `:2366–2370` and `:2597–2601`;
  - `tools/src/definition.ts:528–531`, `authority/src/admit.ts:4–7`, `run-admission.ts:179–186` and `tools-mcp/src/client.ts:327–336` and `:440–500`;
  - `assembly.ts:116–120` and `:204–208`, `compose/src/placement.ts:56–62` and `:131–140`, and `composed-run.test.ts:144–150`;
  - `composed-resume.ts:85–100` and `:128–150`.

  Each says what review 2 says. The terminal's append is at `kernel.ts:2601`, two lines after the cited :2599. I did not read ADR-301's own lines; § 13 cites them as review 2's.
- **New reads for this revision:**
  - D-T82-4 in full at dc38632: it names no resume, so cut 4 has no row of its own;
  - the registry's `tools.mcp.*` kinds (`registry.ts:523–525`), and `client.ts:267` and `:299–301`, for the optional servers' record;
  - the kernel's test files, for the price of a `kernel` case: 7,540 lines over 203 cases, and the admission and refusal cases at 28 to 61 lines;
  - T94j's and T94j.1's run ledgers at dc38632, for the calibration (T94j's "Calibration" and checkpoint; T94j.1's plan and PR size).

### 14.2 The replacements

| replacement | where | applied? |
|---|---|---|
| R1 | contract, Goal | as written |
| R2 | deliverable 5, the broker endpoint | as written |
| R3 | deliverable 5, the route | as written; the bullet's lead now reads "No credentialed route" |
| R4 | deliverable 5, its case | as written |
| R5 | AC4 | as written |
| R6, R7 | Notes, "For the coordinator" | as written, plus ruling 5's sentence on the operator's question |
| L:R8 | the chain row | as written |
| L:R9 | the Plan extensions line | as written |
| L:R10 | the PHASE LOG line | as written |
| L:R11, L:R12 | note 5.4 (T117) | as written, plus the operator's question with the narrow form (one placement per grant) |
| L:R13 | note 6.3 (D-T82-4) | as written |
| L:R14 | § 8, T94l | as written |
| R15 to R17 | the plan's trust binding | applied to the moved text in § 13, not the contract (ruling 5, point 2) |
| R18 | deliverable 5, the credentials | as written. Added: ruling 5, point 3's rule (no unrecorded `revoke` taken as done, and no reliance on the broker's teardown), the `closingWith` mutant case, and AC4's clause |
| R19 | deliverable 5, the surface | as written; deliverable 1's "mode's tool set" now points to it |
| R20 | deliverable 1, "When" | as written |
| R21 | the resumed run's reconnection | applied to the moved text in § 12, "Cut 4" (ruling 5, point 4) |
| R22 | deliverable 5, no per-call credentials | modified as ruled: its last clause now reads "and the ADR records a gated restart for REC.2". Its case is conditional on `tools-mcp`'s own fixture breaking the stream unchanged; otherwise the run ledger says why there is none |
| R23 | deliverable 2, the store check | as written; deliverable 1's `sdk` side no longer runs the store check in the late admission |
| L:R24 | § 8, T94l | as written |
| L:R25 | § 8, the drafts' lines | as written |
| :108 | deliverable 1's gap | marked for the pre-review re-check at T94k's close; no form assumed |

### 14.3 What else changed

- **Cuts 4 and 5, firm** (point 5). Each left the contract as one "Moved" line in its deliverable, and its case and AC clause left with it. The moved-items table has rows for both, and for cut 6.
  - **Cut 4** is in § 12, "Cut 4". The fail-closed resume replaces it in deliverable 5: a typed refusal before the writer's hand-over for a required server, and for optional servers a proceed-and-record. Each has a case, red first, and AC4 says so.
  - **Cut 5** is in § 13. D-T80-5 stays OPEN for `binding.trust`, and T94o closes it.
- **Cut 6, MCP list changes, to T94k.2** (§ 14.4). It left deliverable 5 as one "Moved" line. Its case and AC clause went with it, and so did the install check's later surfaces. It is in § 11.8, and § 11's size, seam, stop clauses, records and open points take it.
- **D-T82-4** now stays OPEN at T94k.1 for its refresh clause, and T94k.2 closes it:
  - deliverable 12, AC10 and note 6.3 say so;
  - the chain row, the Plan extensions line, the PHASE LOG line and notes 5.1, 5.3 and 6.1 name only T94k.1's part.
- **Deliverables 11 and 12, AC11, the invariants and Notes** follow the changes:
  - the stop cases drop the route, the registry and `resolvePlan`, and add the revoke's point, the restart and the resume check;
  - REQ-KRN-435 leaves the bound list;
  - the anchors drop `resolvePlan`'s and the refresh's lines, and add review 2's.
- **§ 8 of the ledger lines:**
  - the letter map, and the T94k.2, T94n and T94o bullets, take cuts 4 to 6;
  - T94n's names the resume cluster that ruling 5 gives;
  - T94o receives cut 5 only.

### 14.4 The size, re-priced

**The method** is the contract's Notes, "Size":
- a case is one bullet of a test list, as review 2 counted them;
- an `sdk` case costs about 46 lines, and a `kernel` case about 33;
- source costs about 1.75 times its plan figure.

**Before cut 6,** after cuts 4 and 5, the middle was about 1,880. That is over the read budget of about 1,750, so this drafter took cut 6 to T94k.2 (about 115).

**After cut 6, T94k.1 is about 1,760 at the middle**, at the read budget within its rounding. The conditional reissue case adds about 46. The band, which is also the landing range, is about 1,190 to 2,260.

| deliverable | source (plan, middle) | cases | middle |
|---|---|---|---|
| 1, the late admission | 55, 96 | 6 `kernel` cases, 198 | about 295 |
| 2, trust | 130, 228 | 5, 230 | about 455 |
| 5, MCP | 255, 446 | 12, 552 (and 1 conditional, 46) | about 1,000 |
| 10, the host scan | 10 | | 10 |

The by-file table is in the contract's Notes.

**The moved parts, at the same prices:**
- cut 4 to T94n, about 115;
- cut 5 to T94o, about 115;
- cut 6 to T94k.2, about 115.

**T94k.2, re-priced** (§ 11.2), is about 1,375 at the middle, with a band of about 890 to 1,720. Its 915 was at the old prices.

**The next cut, if the coordinator reads about 1,760 as over:** nothing smaller here cuts without opening a fail-open window or undoing a ruled item. So it would be MCP, deliverable 5 at about 1,000, in its own insert directly after this one, the alternative ruling 4 declined.

### 14.5 The validator dry run

From 2026-12-02T06:34:44Z to 06:35:33Z, with 42 GiB free. One run, in the foreground.

**The copy** (`X.v2gDOf`) was a fresh `git archive dc38632` under my scratch directory, with `TMPDIR` and `--json` inside it and the `mktemp` shim first on its `PATH`. It held:
- the stub T94k row and contract, after T94j.1's `95j` row;
- this contract and its row after the stub's;
- the filled Plan extensions and PHASE LOG lines, as in § 10.4, with `updatedAt` 2026-12-02T06:32:00Z, before the clock;
- notes 6.1 to 6.4 at the end of their rows' status cells;
- 5.1 on T95 and 5.2 on T94c;
- 5.3 on T94, T94b, T94d to T94j.1 and the stub;
- 5.4 on T117.

**Result:** exit 0, **0 violations, 62 warnings**, and the JSON report agrees. Compared line by line with `BUILD/tools/accepted-warnings.txt`, every one of its 60 lines was printed, plus two more:
- this ticket's form A line, `~ reqindex: ticket 095k_T94k.1__trust-and-mcp.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`;
- the stub's `~ ledger: LEDGER nextTicket 'T94k.1' is not the lowest chain row that has not landed ('T94k'; superseded-by/deferred/unused gate-cell tokens and HUMAN rows skipped)`.

The shim kept the validator's 17 temp files inside the copy's `TMPDIR`. The copy was deleted at 06:35:33Z, and my scratch directory after these notes were written.

### 14.6 Lengths

`wc -c`, without the newline:
- the PHASE LOG line: 1,559 bytes as written and 1,580 filled (limit 2,048);
- the chain row: 1,243, with 6 cells;
- the Plan extensions line: 5,067 with placeholders, and 5,061 filled;
- notes 5.1 to 5.4, as written: 1,304, 781, 733 and 1,469;
- DEFERRALS notes 6.1 to 6.4, as written: 1,085, 776, 870 and 644, none holding a `|`.

### 14.7 Points for the coordinator, and stops

1. **Cut 6, MCP list changes, to T94k.2.** I took it under point 5, since the middle after cuts 4 and 5 was about 1,880.
   - Why T94k.2: it already builds the changed-surface record for its skill tools, so the record has one builder, and T94k.2 has room (about 1,375).
   - The interim is fail-closed: the first surface stands, and a list change offers nothing new.
   - D-T82-4 now stays OPEN at T94k.1, and T94k.2 closes it.
   - T94o was the other `sdk`-only home.
2. **T94k.1 is about 1,760 at the middle,** at the budget within its rounding, or about 1,805 with the conditional case. Its band reaches about 2,260. If you read that as over, the next cut is MCP into its own insert (§ 14.4).
3. **The optional servers' resume record.** Its candidate is the client's own `tools.mcp.refused` (`seam_missing`) for a server given no placement. The worker confirms it, or stops if a `contracts` change is needed.
4. **T94n's reconnection replaces T94k.1's fail-closed refusal,** and changes T94k.1's required-server case. T94n's allowed changes should name that case (§ 12, "Cut 4").
5. **R22's rule needs a one-shot stamping `exec`:** a second start is refused, so a reissue answers `provider_unavailable`.
6. **The kernel case price (33)** is my own measurement at dc38632. Review 2 said only "lighter".
7. **Ruling 3 for T94k** is still cited only as ruling 4 cites it. I have not read it.

No stop. Nothing outside `inserts/T94k.1/` and my scratch directory was written.

## 15. Revision 5, at 15ba663 (the coordinator's ruling 6 for T94k.1): the pre-review revision at T94k's close

### 15.1 Inputs

- **Ruling 6 for T94k.1,** `_coordinator/2026-12-02-T94k.1-ruling-6.txt`, SHA256 `b5c2eef5b5b4dc6290fef0511108ce94a918a77ecc9f4851cd725da0bf2191f4`, matched at 2026-12-02T09:05:18Z, before I read it.
- **The other inputs, each matched:**
  - ruling 3 for T94k, `_coordinator/2026-12-02-T94k-ruling-3.txt`, SHA256 `2822158e6cda4870018e916bfcb96fe5ea6acc2318b945368c9cbdcf72417a86`, now read;
  - the chain notes, SHA256 `dd1b46bac60e55ed05fd1cfcf0cdc4752c85165aa13764916580d9a6fe3de0d6`, at their T94k section;
  - the accepted-warnings list, SHA256 `4b86291e7336cb1a76e47dfc608841d7ace345b871008e19847835569499e792`, 61 lines;
  - my return 5, SHA256 `1421b6d4d6be1e0c7597c6ff4b0046116b54f907d332bea2ff9f6de22258505d`.

  My files stood as return 5 gave them: `6546103a…cb5c`, `f5827d74…f330` and `623d1d6e…044`.
- **Read at 15ba663** through `git show`, `diff` and `grep`:
  - ADR-319, in full;
  - `git diff --stat dc38632 15ba663`, and the diffs of `host.ts`, `run-records.ts` and `instructions/src/compile.ts`;
  - `run-instructions.ts`, in full;
  - the regions of `composed-run.ts` that this contract cites;
  - T94k's insert notes on the committed contracts and on the DEFERRALS rows;
  - T94k's contract at :31 and :232;
  - T94k's review 1, L:R17;
  - `instructions/src/skills.ts:86–97`;
  - the LEDGER's CURRENT STATE, and the manifest's `95k` row.

  The drafts T94l `1f5d62b0…f518`, T94m `d794ef01…441f` and T94n `f8eecd54…4fea` are unchanged.

### 15.2 The lines re-cited

In the files T94k changed (each from dc38632 to 15ba663):

| file | cite | dc38632 | 15ba663 |
|---|---|---|---|
| `sdk/src/defaults/composed-run.ts` | `ComposedRunRequest` | :148–169 | :150–171 |
| | `ComposedRunSeams` | :174–192 | :176–192 |
| | `runAdmission`, with the broker endpoint | :539–556, :541–543 | :542–559, :544–546 |
| | `validatorGate` | :640–673 | :643–676 |
| | the plan binder (§ 13) | :732–745 | :746–759 |
| | the registry | :763 | :777 |
| | the plane | :973–996 | :996–1019 |
| | `runContextPlane` and its `surface` | :1001–1008, :1008 | :1024–1031, :1031 |
| | `resumed` | :1057 | :1081 |
| | the `createRun` wrap | :1162–1182 | :1186–1207, with `instructionSet` at :1208–1255 |
| | the kernel's deps, with `producers`, `opened` and `resume` | :1264–1307, :1302–1304 | :1337–1380, :1375–1377 |
| | unchanged: `startRun` (:298–330), `closingWith` (:374–390), `buildRun` (:409), `compileDefinition` (:424–428), `producersOf` (:432), `extra` (:436–445) | | |
| `sdk/src/defaults/host.ts` | `CompositionHost` | :77–90 | :82–97 |
| | `compositionRoots` | :93–112 | :99–119 |
| `instructions/src/compile.ts` | `CompileDeps.channels` (§ 11.1) | :88 | :92 |
| | `InstructionSelection.versions` | :66 | :66 |
| `sdk/test/composed-run.test.ts` | the unidentified plan's case (§ 13) | :144–150 | :152–158 |

**New citations** at 15ba663:
- `run-instructions.ts`: `InstructionSetHolder`, :27–33, with `current()` at :29–30 and `fold` at :31–32; `RunSetChannels`, :34–38, and `RunSetInputs.channels`, :44; `rebindRunSet`, :127–145;
- `run-records.ts:33–40`, `RunRecordRoute`;
- `composed-run.ts`: the records' route, :515–521; the set holder and the resume's rebind, :729–736;
- `host.ts`: `instructionFiles`, :62–63 and :95–96.

**Confirmed unchanged by `git diff --name-only dc38632 15ba663`:**
- `kernel`;
- `authority`;
- `egress`;
- `ledger`'s `ledger.ts` and `journal.ts`;
- `tools` and `tools-mcp`;
- `sandbox`;
- `instructions`' `admission.ts`, `trust.ts`, `skills.ts`, `scripts.ts`, `budget.ts`, `binding.ts` and `index.ts`;
- `compose`;
- `context`, except `transcript.ts`, which § 12 cites by name only;
- `contracts`;
- in `sdk`: `run-admission.ts`, `run-tools.ts`, `run-broker.ts`, `run-context.ts`, `run-decide.ts`, `composed-resume.ts`, `run-approvals.ts`, `composed-engine.ts`, `run-budget.ts`, `assembly.ts`, `coding.ts`, `overlays.ts` and `conversation.ts`;
- `sdk/package.json:44`, still `^0.10.0` on `kernel`;
- the tooling files cited.

### 15.3 § 11's changes, for T94k.2's drafter

- **The header:**
  - its "When" line reads as ruling 6, point 3 gives it;
  - a new bullet names ADR-319's forms with their lines: `RunSetChannels`, `current()` and `fold`, `rebindRunSet`, the wrap's order and `host.instructionFiles()`;
  - it notes the part sink's `header_order` inside the wrap.
- **§ 11.1's preface** says the text is return 3's, byte for byte, except these corrections, and that every file:line is at dc38632 except `compile.ts:92`.
- **§ 11.1's text:**
  - **:503, `files`:** "`host.instructionFiles()`, the same `InstructionFiles` port T94k's compile reads through (`instructions/src/skills.ts:89–90`; ADR-319 decision 1). T94k.2 adds no host member (T94k's review 1, L:R17)".
  - **The catalogue:** `compile.ts:88` becomes :92. "By the form T94k's ADR gives" becomes `RunSetChannels` (decision 3). "Where T94k's ADR places it" becomes the wrap's order (decision 2), with the handed writer for any record inside the wrap (decision 6).
  - **The resume:** "T94k's resume rebind…, by the form T94k's ADR gives" becomes `rebindRunSet` in `buildRun` before the assembly (decision 9), with the bound catalogue version from the holder's `fold` (decision 4).
  - **The static prefix:** "(the form T94k's ADR gives)" becomes the set committed in the wrap (decision 2) and read through `current()` (decision 4).
- **§ 11.3:** T94k.2 meets T94k at ADR-319's names. The static prefix reads `current()`. T94k.1's ADRs are ADR-320 and ADR-321.
- **§ 11.4:**
  - one allowed change: passing the catalogue as `RunSetChannels`;
  - three stop cases: the channel input or the compile point, a host member for `files`, and a record inside the wrap;
  - the census is T94k.3's;
  - the ADR range now reads ADR-296 to ADR-319.
- **§ 11.5:** its ADR is numbered after ADR-321. D-T80-5 stays OPEN for `binding.trust`, T94o's, which closes it; revision 4 had it flip at T94k.2.
- **§ 11.6:**
  - T94k's forms are landed;
  - T94c's :353 is T94k.2's to note for skills, since T94k's insert did not;
  - T95's :102 was placed by T94k's insert.
- **§ 11.7:**
  - ruling 3 for T94k, by path and SHA256, and ruling 6;
  - ADR-319's decisions, with the chain notes' T94k section;
  - ADR-320 and ADR-321.
- **§ 12's preface** (for T94n) names ADR-319 decisions 2 and 5 for its deliverable 9's form. **§ 13** re-cites the plan binder and T94c's case at 15ba663.

### 15.4 Notes dropped as repeats

T94k's insert (1fe7cd5) routed trust and MCP to T94k.1 by item, on twelve contracts and on D-T67-3, D-T80-5, D-T82-4 and D-T94-1.

**Dropped:**
- **6.4 (D-T67-3),** whole: the row's note of 2026-12-02 already gives T94k.1 its kernel member.
- **5.1's sentence** that the trust and MCP bindings are T94k.1's.
- **5.3's routing** ("of the skills, MCP and trust work…, T94k.1 takes trust…, MCP… and D-T67-3's kernel member").
- **6.1's** "T94k.1 is inserted with trust and MCP", its list of what T94k.1 takes, and its REQ-DX-110 and T94o sentences.
- **6.2's and 6.3's** plain routing to T94k.1.

**Kept,** since none repeats a landed note:
- **The narrowing.** Since ruling 5, T94k.1 takes D-T80-5's bindings less `binding.trust`, and D-T82-4 less its refresh clause.
  - On contracts: 5.3 on eleven of the twelve and on T94k's own contract (:31, :232), and the same sentence in 5.1 for T95.
  - On rows: 6.1, 6.2 and 6.3.
- **5.1's other parts:** T95's dependency on T94k.1, which T94k's note does not give, its read of T94k.1's ADRs, and the fail-closed resume.
- **5.2,** T94c's :353 for trust and MCP, which T94k's insert left unnoted.
- **5.4,** T117's `secret.use` note.
- **6.1's fail-closed resume,** and 6.3's design sentences: one placement, the gated start, `revoke` before the terminal, and no grant over an MCP placement.

### 15.5 What else changed

- **The contract:**
  - **The reading point** is 15ba663, and the Goal's letter map names T94k.3.
  - **Load** cites ruling 6 and ruling 3 for T94k, and says once that this ticket uses none of ADR-319's forms. It names the three landed facts it reads: the wrap's order, the `header_order` refusal inside it, and the rebind's place.
  - **:108 is settled** against ADR-319 decision 2: the set is committed in the wrap, before `openTurn` and the late admission.
  - **Deliverable 5** gains "No record inside the wrap". Its resume check sits beside the rebind (`composed-run.ts:729–736`).
  - **The versions:** `kernel` 0.11.0, and `sdk` 0.11.0 if `signature-changed`, each approved.
  - **The ADRs** are ADR-320 and ADR-321.
  - **The census:** each "T94k's census" line now names T94k.3's, with krn-224 reading `sdk` pending.
  - The Goal's pre-cut figure reads 2,035.
- **The ledger lines:**
  - `<base>`, `<chainTip>`, `<T94k close>` and `<T94k PR>` are filled with 15ba663, `stevenvitali/heniochos-spec1-t94k` and PR #133;
  - CURRENT STATE moves `nextTicket` from T95 to T94k.1;
  - the Plan extensions line names T94k.3;
  - § 8 takes 15ba663, adds T94k.3's drafter, and reports the T94k forms re-check as done.

### 15.6 The size

Unchanged: about 1,760 at the middle, or about 1,805 with the conditional case. No re-cite moves it, and ADR-319 adds no work here. None of this ticket's records appends inside the wrap.

### 15.7 The validator dry run

From 2026-12-02T09:14:41Z to 09:16:07Z, with 36 GiB free. One run, in the foreground.

**The copy** (`X.xJvwhF`) was a fresh `git archive 15ba663` under my scratch directory, with no stub, with `TMPDIR` and `--json` inside it and the `mktemp` shim first on its `PATH`. It held:
- this contract, with its row directly after T94k's `95k` row;
- the filled Plan extensions and PHASE LOG lines, with `nextTicket` from T95 to T94k.1 and `updatedAt` 2026-12-02T09:12:00Z, before the clock;
- notes 6.1 to 6.3 at the end of their rows' status cells;
- 5.1 on T95 and 5.2 on T94c;
- 5.3 on T94, T94b, T94d, T94e, T94f, T94g, T94g.1, T94h, T94i, T94j, T94j.1 and T94k;
- 5.4 on T117.

**Result:** exit 0, **0 violations, 62 warnings**, and the JSON report agrees. Compared line by line with `BUILD/tools/accepted-warnings.txt` (61 lines), every accepted line was printed, plus one more, this ticket's form A line: `~ reqindex: ticket 095k_T94k.1__trust-and-mcp.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`. There was no `nextTicket` warning.

The shim kept the validator's 17 temp files inside the copy's `TMPDIR`. The copy was deleted at 09:16:07Z, and my scratch directory after these notes were written.

### 15.8 Lengths

`wc -c`, without the newline:
- the PHASE LOG line: 1,583 bytes as written and 1,580 filled (limit 2,048);
- the chain row: 1,243;
- the Plan extensions line: 5,109 as written and 5,110 filled;
- notes 5.1 to 5.4, as written: 1,140, 945, 540 and 1,469;
- DEFERRALS notes 6.1 to 6.3, as written: 558, 565 and 741, none holding a `|`.

### 15.9 Points for the coordinator, and stops

1. **The narrowing notes** are on thirteen contracts (5.1 and 5.3) and three rows (6.1 to 6.3).
   - T94k's landed notes give T94k.1 "D-T82-4 whole" and "D-T80-5's other bindings". Cuts 5 and 6 narrowed those after T94k's insert.
   - Mine say only what T94k.1 now takes. Where `binding.trust` and the refresh clause went, T94o's and T94k.2's inserts say.
   - If you would rather one note named both, it is a single sentence each.
2. **T94c's :353 for skills** is T94k.2's to note (§ 11.6). T95's :102 is placed.
3. **§ 11.1 is no longer purely byte for byte.** Ruling 6's corrections to ADR-319's names are listed in § 15.3, and the rest stands as return 3's.
4. **The ledger lines' § 8** has a new T94k.3 bullet: its census covers T94k.1's seams. These are the late admission member, `{ part: "trust" }`, the MCP inputs on the request, and the resume check.
5. **None of T94k.1's run records appends inside the wrap,** so the handed-writer route is not exercised. Deliverable 5 says so, with the rule if the ADR places one there.

No stop. Nothing outside `inserts/T94k.1/` and my scratch directory was written.
