# T93b drafter's notes

- **Drafted:** 2026-11-28T05:06:57Z (`date -u`), by the T93b insert drafter (claude-code/claude-opus-5-5/xhigh), Phase 3 of a scoped decompose-spec mode=extend.
- **Revised:** 2026-11-28T05:39:22Z (`date -u`), under coordinator ruling 1 for T93b (SHA256 `4a29537b…7cd`), applying ruling 0 (`614784ce…b5c5`) and review 1's eight findings (`6a465e7d…f19f`). See § Revision 1.
- **Evidence:** every cite is re-pinned to 720f65e, T93a's close, read with `git show`, `ls-tree` or `grep`. Between 02bc072 and 720f65e only `packages/sdk/`, `tooling/test/kernel-run.mjs`, `coding-run.mjs`, a new tooling test and T93a's records changed, so every non-helper line cited reads the same. Schema digests are canonical JSON (sorted keys, no whitespace) hashed with `python3 -I -B`. The computed `run-resumed.1.json` digest equals the ledger's pin, `sha256:70509359…8a44`.
- **Not read:** the build worktree.

## The five questions

### 1. The schema change's form

**Rule.** Edit in place, under `heniochos/code-identity@1`. `strategy.id` takes `kernel.strategy.bound@1`'s `id` schema: `identifierPatterns.componentKind`, `maxLength` 256, typed `` `${string}#${string}` ``. The pattern is reused from its source and never retyped. Regenerate the files, and take the version moves the gates size.

**Evidence for "in place":**
- **The grammars are disjoint.** The old grammar is `ID_PATTERN`, `^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$` (`identity.ts:14`), which admits no `#`. The new one is `componentKind`, `^(?:@<npm>/)?<npm>#<ident>$` (`identifiers.ts:22–23`), which requires one. So "widening" is the wrong word: no value with a `strategy` member is valid under both.
- **No conforming real record can be lost.**
  - T41's fold takes `strategy` only from `kernel.strategy.bound` (`effects/src/resume.ts:321–331`).
  - The running identity is the kernel's `strategyBody` output (`kernel.ts:425–451`, :734–741).
  - `kernel.strategy.bound@1` holds that id to `componentKind` (`loop.ts:38–40`).
  - So no run whose records all met their registered schemas could commit a takeover with a `strategy` member. T41's fixture takeovers met `run-resumed@1` with `react` (`resume.test.ts:173`), but their `kernel.strategy.bound` was a fixture schema of its own. Records without one (a plan digest alone, a loop's `codeIdentity`, a participant) validate unchanged.
- **No one else holds the old schema.** `contracts` is `"private": true` (`packages/contracts/package.json:4`), and nothing is published (REQ-ARCH-1210). No leg has run: LEDGER's `nextTicket` is T94 at 720f65e, before GATE-LIVE-0.
- **The only committed non-component value** is T41's synthetic `react` (`effects/test/fixtures/resume.fixture.ts:89–93`), recorded under a fixture schema id (:108).
- **The design names the binding.** R4:286 states it as `kernel.strategy.bound { id, version, knobsHash }`, and R4:346 types `id: string`. T41's `id("strategy")` narrowed it against that.
- **U1:904 (V5)** moves a schema's major "only for incompatible changes". No reader's acceptance of a conforming record changes here. That is a reading, so the ADR marks it for REC.2 (D-T93b-1).

**Why not `@2`.**
- The code identity is in its own schema and inlined in four others, five files in all: `code-identity`, `resume-facts`, `lease-request`, `ledger/run-resumed` and `resume-refusal`. Of the committed schemas, only these five and `kernel/strategy-bound.1.json` contain `knobsHash`.
- So `@2` cascades into a `ledger/run-resumed@2`, a second payload version of `ledger.run.resumed`. "Ledger kinds are never migrated: readers keep upcasters forever" (`versioning.mjs:5–6`; U1:904), and `versioning.mjs` adds a predecessor rule.
- It would still reprint `CodeIdentity`, so it saves no version move.

**What the semver gate sizes it as** (`tooling/api/semver.mjs`):
- **`contracts`: major.** `CodeIdentity` is an export of `./run` (`api/run.api.json:653–672`), and its signature lines change, so `signature-changed` is major (:175–181). Its copies in the internal maps of `compose.api.json`, `harness.api.json` and `index.api.json` change too (:192–197). The five schema-digest changes are `schema-changed` minors (:262–264). In 0.x a minor bump is the breaking position (`bumpSize`, :38–58), so 0.33.1 → 0.34.0.
  - That moves every `contracts` peer range, 22 at 720f65e, to `^0.34.0`, with `CONTRACTS_MAJOR` (`src/factory.ts:89`) and the reference-part literal (`test/fixtures/reference-part.ts:81`). This is ADR-288 decision 8's precedent, and the chain notes' "Checks every ticket must pass".
- **`ledger`: major-sized.** It pins `run-resumed@1`'s canonical digest in `LEASE_SCHEMAS` (`ledger/src/lease.ts:22`), and `ledger.test.ts:270–277` holds it equal to the committed file. The literal is in `ledger/api/index.api.json:905`, so the update is `signature-changed`: 0.15.0 → 0.16.0. No package has a ranged `ledger` dependency (`budget` and `effects` are `workspace:*` dev edges).
- **Nothing else is pinned.** No other affected schema's digest is pinned anywhere; a grep of each found none. `kernel.ts:174` pins `strategy-bound@1`, which stays byte-identical because `loop.ts` is not edited.

**What the schema-pipeline drift gate requires** (`tooling/schema/pipeline.mjs:2–12`):
- every generated file equals a regeneration from the built registry, so `pnpm schemas` rewrites the code identity's own schema, the four that embed it and `src/generated/types.ts`;
- the registry generator re-derives `ledger.run.resumed`'s `maxBodyBytes` (`bound.mjs:207–216`), so `pnpm registry` is run;
- the reports regenerate with `pnpm api`;
- no generated file is hand-edited.

The id's bound moves from 130 bytes (128 by pattern, plus 2) to 1,538 (6 × 256, plus 2), so the cap is expected to move from 3,951 (`registry.ts:373`) to about 5,359. LV-11's `arch-121.registry-drift` and `plat-411.generated-drift` read the same drift.

**Other schemas or kinds embedding the pattern for a strategy id.** None needs the fix:
- `StrategyBinding.id` and `StrategyDeclaration.id` use `componentKind` (`strategy.ts:22–23`, :80–87).
- `kernel.strategy.bound@1` uses the bounded form. `RunHeader.strategy` is `{ schema, payload }` (`run.ts:465`).
- The compaction record's `applied[].strategy` (`context.ts:135`) is a compaction strategy's component *instance* id, `id("component-instance")`, written from `c.instance` (`context/src/compact.ts:883`). It is a different identifier kind, rightly generic.
- `ResumeRefusal` and `LeaseRequest` are not kind bodies. The only kind whose body embeds the code identity is `ledger.run.resumed`.

**Why not import `loop.ts`'s node.** That would close a module cycle: `loop.ts:26` imports `./strategy.js`, `strategy.ts:16` imports `./harness.js`, and `harness.ts:30` imports `./run.js`. The bounded form already appears at `bodies.ts:229–231` and `measurement.ts:67–69` beside `loop.ts:38–40`. AC1's test holds the two committed nodes deep-equal, so they cannot drift.

### 2. The resumer

**Rule.** No change. `packages/effects/src/` changes only if T93b's test shows it must.

**Evidence:**
- The fold copies `{ id, version, knobsHash }` from the first `kernel.strategy.bound` payload as given. It reads them at the top level, since `p.strategy` is undefined for the kernel's body (`resume.ts:321–331`).
- `checkCode` compares `planDigest` and `strategy` by canonical JSON (`canon` and `same`, :299–306; :383–403). The id is compared as an opaque string, with no grammar dependence. The cancel path's takeover facts use the same check (:917–936); unpark (:899–916) re-enters `resume`.
- The kernel's running identity is built from the same `strategyBody` the header records (`kernel.ts:734–741`), and its version pattern equals `semverText`'s (`compose.ts:25–29`; `run.ts:502–507`). So once the schema admits component ids, equal bindings check `equal` and changed ones `mismatch`.
- T78's PR said the fix "moves … T41's fold" (`docs/build/pr/T78.md:111`). On this reading it does not. The fold, `family`, `knobs` and `mode` are not part of the code identity (ADR-161 decision 5).

### 3. The kernel's stand-in

**Rule.** Yes. The stand-in's takeover records `identity: o.code`, as T41's resumer does (`effects/src/resume.ts:573`), and its D-T78-3 comment (`kernel/test/resume-support.ts:98–99`) goes. It is a test-only change.

**Evidence:**
- The stand-in is test code (`kernel/test/resume-support.ts:87–148`). The kernel's `src` builds the full identity already (`kernel.ts:736–741`), and passes it (:2649).
- The kernel suite's ledger checks every takeover body against `contracts/schemas/ledger/run-resumed.1.json` (`kernel/test/support.ts:181–198`, :283–288).
- The suite's strategy id is `@heniochos/kernel-test#loop` (`support.ts:122`), a component id. With the fix, every kernel resume case validates a component-id binding.
- One added assertion, that the takeover's identity equals the header's binding, fails on the old stand-in. No kernel `src` changes, and `kernel` does not move.

### 4. The test

**Rule.** A new `tooling/test/kernel-resume.test.mjs`, over the built packages:
- `contracts`, `kernel`, `ledger` and `ledger/dist/sqlite.js`;
- `effects` and `effects/dist/replay.js`;
- `strategies`, `compose`, `testkit` and `budget`, through the helpers.

It runs on the memory store and on a SQLite store over a per-test temporary file, as `scoring-runs.test.mjs:21` and :93 and `verify-run.mjs:15` do.

**The run and the binding:**
- The kernel run is built by T90a's `commandWorld` over T90's `createKernelFromAssembly`, bound to T88's `toolLoop` with no completion gate.
- It is suspended by `stop("evicted")`, which records the stop and releases the lease (ADR-260 decision 3).
- It is resumed through `ResumeBinding.resumer = createResumer(...)` over the same ledger. The resumer's seams are the real `createEffectGate` over the taken-over writer, with stand-ins of decision drafts, revalidate and fence as T41's rig binds them (`resume.fixture.ts:329–342`, :372–397), plus the ledger's chain check and its `decodeEvent` over the real registry.

**The cases:**
- Two changed bindings, a knob and an id, each refused `resume_code_mismatch` with nothing appended. The knob change keeps the composed plan, so its refusal differs only in `strategy.knobsHash`. `verifyRetry`'s filler changes the plan (`kernel-run.mjs:438`, :455–458; `assembly.ts:95`), so its refusal differs in `planDigest` and `strategy.id` (review 1, finding 1).
- The matching kernel then commits one takeover whose `resume.code.identity` equals the header's plan digest and strategy binding, valid against the committed schemas.

**Why the `toolLoop` details:**
- `toolLoop` declares `any`, so an unbound tools plane is refused at admission (ADR-288). `commandWorld` supplies the plane.
- `createKernelFromAssembly` hands `opened` only `createRun`'s writer (`kernel/src/assembly.ts:36–58`), and a verified run's validator appends through it. So the test binds no completion gate. A resumed run's writer and gate are D-T87a-6's and T94's.

**Why red first matters.** The real stores do not check a body against its schema:
- `ledger/src/append.ts:374–599` has no schema check;
- `ledger.ts:464–488`, :1574–1582 records the resume facts "as given".

So before the fix the takeover commits, and the test fails only on its schema assertions. The contract requires those assertions and records the red run.

**The helpers.** `world` builds a memory store only (`kernel-run.mjs:153–154`), and `run` awaits the exit before it returns the handle (:214). So the helper gains additive options over T93a's landed form (`commandWorld`'s `completion` may now be a function of the compile, `kernel-run.mjs:406–410`, :548–549, :574–582): a `store`, a handle hook, the kernel and env returned, and a builder of the world's kernel and env that starts no run. A sibling module is allowed instead. A conflict with T93a's options fires the stop rule.

### 5. The later contracts

- **T94** needs a dated note, drafted in `ledger-lines.md` 5a. T94's contract does not name D-T78-3 or the code identity. But its 2026-11-27 and 2026-11-28 notes bind the resume binding's probe member "at start and after a resume", and through D-T87a-6 and D-T89-5 the takeover clauses ("`KERNEL_PRODUCERS` with the writer on a resumed run's takeover"; "a takeover's gate continuing the record's counts"). D-T78-4 binds `ResumeBinding.resumer` to T41's `createResumer` there.
- **T103** gets a note, drafted in 5b, taken by ruling 0, point 5. Its claim report lists REQ-RUN-404 and REQ-POS-817, and its HOST-02f cell checks resume on a copy of a live store (AC3).
- **No note needed:** T95 and T96 resume through T94's composition and name neither the code identity nor D-T78-3. T105, T116, GATE-G1, GATE-G2 and DOC.4 mention resume only in passing. T41's and T39's contracts are executed.
- **DEFERRALS.** D-T78-3 takes the coordinator's routing note, drafted in 5c. At close, the worker closes D-T78-3, notes D-T78-4 and opens D-T93b-1 (contract AC9). D-T87a-6 and D-T89-5 stay T94's, and T94's note covers them.

## Other choices

- **Name, place and phase.** The file is `094b_T93b__code-identity-strategy-id.md`. It depends on T41, T78 and T93a, the last for sequence only. The phase is `1a · run`, as T41 and the fix insert T56a are. The validator's grammar accepts the name (`FNAME_RE`, `^[0-9]{2,3}[a-z]?_…`), and `94b` after `94a` follows the `83a`–`83c` and `91a`–`91b` precedents. The validator run below found no filename or sequence finding.
- **Requirement ids.** It stamps none, in T90a's form. The touched rows are listed as related in Notes: REQ-RUN-404, -401, -402 and REQ-POS-817 (T41's), REQ-KRN-107 (T88's) and REQ-DX-132 (T2's). Because the `## Requirement IDs` section names no id, no reqindex warning arises.
- **Budget.** 350 changed lines, excluding generated files and fixtures, read at 1.75 times as about 610. Bottom up it is about 300: `contracts` about 75, `ledger` about 2, the kernel suite about 16, and the tooling test with its helpers about 210. At T88's 54% overrun that is about 460, inside 610. The cuts are named, each needing a coordinator ruling.
- **No refactor of `loop.ts`.** Changing it risks `strategy-bound.1.json`'s pinned digest (`kernel.ts:174`).

## Points for the coordinator

Ruling 0 settled the six points raised in the first return:
1. The honest type form, with `contracts` 0.34.0 — written in.
2. The `lease.ts:22` digest — accepted and named.
3. The real stores' body checking — D-T93b-1, REC.2.
4. `@1` in place — accepted on the U1 V5 reading.
5. The T103 note — taken.
6. The helpers — additive over T93a's landed form, with a stop on a conflict.

Two points remain open. Ruling 1 sends them to the operator:
- (i) 0.34.0 against the brand-keeping 0.33.2;
- (ii) `@1` in place against `@2`.

The drafts follow ruling 0. The coordinator applies a different answer to the version lines at commit, and an `@2` answer means a further revision.

## Revision 1: the findings

- **Finding 1 — adjusted (line numbers only).** Applied to the contract's refusals paragraph and its first-case bullet, and to this file's "The cases". The cites are moved to 720f65e: `kernel-run.mjs:434`, :451–454 became :438, :455–458, since T93a added four doc lines above them. `assembly.ts:95` is unchanged.
- **Finding 2 — applied.**
  - (a) Ruling 0 is in Load, and its points are cited at deliverable 3's `contracts` (1) and `ledger` (2), at Out of scope and Notes' "The real stores" (3), and at Notes' "The form" (4).
  - (b) "The other form" is added, and AC8 records both type forms.
  - (c) The helpers are additive over T93a's landed form, and deliverable 8 has the conflict stop.
  - (d) In `ledger-lines.md`, the T103 conditional is deleted and 5b is retitled "taken".
- **Finding 3 — applied.** "the cancel path's takeover facts (:917–936)", and `resumeRun` :2609–2752. Both were checked at 720f65e.
- **Finding 4 — applied.** The probes sentence, citing `kernel.ts:2723–2742`.
- **Finding 5 — applied.** "a builder of the world's kernel and env that starts no run".
- **Finding 6 — applied.** The wording is in the contract's Notes, in the Plan extensions and PHASE LOG lines, and in this file's question 1.
- **Finding 7 — applied.** The T92a/T93a date-rule form, in AC9.
- **Finding 8 — applied, with one adjustment.**
  - "the code identity's own schema and the four that embed it" is applied in the contract and in both ledger lines.
  - The `support.ts` rewording is applied, but at `:4–6`, not `:3–5`: at 720f65e the clause runs from line 4 ("refuses what a real store") to line 6 ("fails its committed schema").
  - chainTip reads "(unchanged)".
- **Also re-pinned.**
  - The base paragraph now names 720f65e and what T93a changed.
  - The peer-range count (22) and registry cap (3,951) are re-checked at 720f65e.
  - AC1 now reads "byte-identical to 720f65e's", and AC8 "expected ADR-295 after T93a's ADR-294".
  - The chain notes' T93a section is added to Load.
  - `ledger-lines.md` now gives base 720f65e and nextTicket T94 → T93b.

## The validator

`check-build-memory.sh` ran in tree mode over fresh `mktemp -d` copies of `git archive 720f65e`, under the drafter's scratch directory, with `TMPDIR` and `--json` inside them. The copies were deleted afterwards. Every placeholder was filled with a stamp no later than the clock: `2026-11-28`, `2026-11-28T05:39:22Z` and two rounds.
- **Baseline,** 720f65e alone: no violations and 48 warnings, all `reqindex`, on earlier inserts' files.
- **All drafts applied:**
  - the contract;
  - the chain row and the Plan extensions line;
  - the T94 and T103 notes;
  - the D-T78-3 note;
  - the PHASE LOG line after T93a's `done` line, base 720f65e;
  - CURRENT STATE: `nextTicket` T94 → T93b, with `updatedAt`.

  The result was no violations and the same 48 `reqindex` warnings. There was no `ledger` or `clock` warning, and none on T93b's file.
