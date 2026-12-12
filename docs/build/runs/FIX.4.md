# Run ledger: FIX.4, the plaintext export's capturing run

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-12T08:33:53Z (the clock at the branch's creation)
- Closed: 2026-12-12T09:28:31Z
- Spec: docs/tickets/099a_FIX.4__disclosure-owner-index.md (SHA256 03646272…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t98a at ff77e98a054a6674e4a368725434bc67da441c53 (FIX.4's insert on T98a's close 834d2407)
- Branch: stevenvitali/heniochos-spec1-fix-4; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-12-FIX.4-worker-start.txt` (SHA256 74a2c944…), worker prompt a65c9a4f…, chain notes 15e2c6f5…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract; spec 116c9cc4…; package-graph.csv 2213cb9f…; the drafter START c0480719…; ruling 1 on the disclosure observation d5659c89…; the diagnosis 5c088c7e…; review 1 968a5a7c…; rulings 1 (bdf4d482…) and 2 (6babbe70…) for FIX.4; the eval-owner diagnosis 74595577…; the ledger lines f19f9211…; the frozen chain notes 15e2c6f5….

## Status

- 2026-12-12T08:33:53Z: branch made from ff77e98a, clean. Load 2.1 to 2.3, disk 24 GiB free, swap 4.03 of 5.12 GB in use.
- 2026-12-12T09:07:46Z: **BLOCKED in the final gate** (TICKET-BLOCKED FIX.4). The change is committed (`964730e6`). The forced matrix's v26.13.0 tooling leg failed one watched landed real case in `tooling/test/sdk-composed-containment.test.mjs`, T97b's "kills the case's sidecar inside its last dispatch" (§ Evidence log). It is not a timeout and not a signal death. Under the START it is not rerun, and the coordinator rules. Nothing is staged. The close records are not written, and no close commit is made. A fresh context could resume from this ledger, with the close drafts in the scratch directory.
- 2026-12-12T09:28:31Z: **closed, done at fixture-verified**, after worker ruling 1's single rerun of the whole gate (run 2, green). The change is `964730e6`; the close follows. D-T97c.1-3 is flipped DONE, D-FIX.4-2 opened, and D-FIX.4-1 untouched. The watched finding is added to the LEDGER's OPEN FINDINGS.

## Deferrals read

`grep -E '^\| D-' docs/tickets/DEFERRALS.md | grep -E 'FIX\.4([^0-9a-z]|$)' | grep -v '| DONE'` names two OPEN rows, each read in full with every note:
- **D-T97c.1-3** (kind F, this ticket's): the composed engine charges a content export to the scope's last run. Its verify clause: FIX.4's cases show a completed run's plaintext export delivering after a later start in the same conversation was refused after its header, and the export's disclosure reserve and release records landing on the exporting run's own account, never a later run's; or its ADR names what it leaves and why. It holds 2026-12-12 (opened 07:12:41Z, insert note 08:28:09Z), so its flip at the close takes the close's full `date -u +%FT%TZ` stamp (§ 5.3 of the ledger lines).
- **D-FIX.4-1** (kind F, `owners` on the composed eval path): not this ticket's (ruling 2 for FIX.4); neither noted nor flipped.
- Read only: D-T97c.1-2 and D-T70-1 (T101's LV-01 export, which this ticket must land before).

## Requirements

- **D1, the index keeps every run of a scope** (`composed-engine.ts`): `owning` maps each erasure scope to its runs (`OwningRun`, unchanged) in header-commit order; a run enters once; the commit hook's `index` calls run in one serial order; the start-up scan keeps the store's order (`reader.streams()`, confirmed creation order); `owners` unchanged (last write wins).
- **D2, the capturing run** (`run-disclosure.ts`, `composed-engine.ts`): `DisclosureInputs.owning` takes the selection and the call's principal and answers an awaited `Result<OwningRun, Refusal>`; the engine's input awaits the index's pending work, then reads each listed run's committed records through the store's reader with `ledger`'s public `referencedDigests`, stopping at the first run that covers the selection; one internal helper, exported from `run-disclosure.ts` and not from `src/index.ts`, takes the scope's runs, the selection, the principal and a digest reader. Answers: an unreferenced item `forbidden` at `["selection"]`; every item referenced but by no one run `bounds_exceeded` at `["selection"]`; no indexed run keeps the landed `forbidden` with no path; a capturing run of another principal, or a call with no principal, `forbidden`. `ending` records `call.principal?.subject?.principal`; `take`'s order as landed with the resolver after the empty-selection check; docs say the capturing run. The export call's signal passes to the record reads.
- **D3, the cases** AC1 to AC5 in `packages/sdk/test/engine-disclosure.test.ts` (or a new file under FIX.3's rule).
- **D4, the three stubs** take the new shape, every assertion unchanged.
- **D5, the mutants** M1 to M6b, run, never committed.
- **D6, versions and records:** `sdk` 0.17.4 → 0.17.5 (`package.json`, `api/package.api.json`'s version line); D-T97c.1-3's close flip; D-FIX.4-2 opened (kind D, REC.2); ADR-386.
- **Out of scope, confirmed not built:** `owners` and D-FIX.4-1; `kernel`, `contracts`, `ledger`, `budget`, `evals`, `reference-agent`; a selection over several runs (still refused); a digest index or cache; control- or system-stream-only items; a run driven outside the engine beyond the charge; T97c.1's census and every kit; the broker-route finding.

## Acceptance criteria

AC1 a start refused after its header (fixture-verified); AC2 header-only runs in the scope, the scoring run's form and a child (fixture-verified); AC3 a later run's account untouched (fixture-verified); AC4 no capturing run: span, unreferenced, other principal (fixture-verified); AC5 the helper's table (fixture-verified); AC6 the stubs and the mutants (fixture-verified); AC7 no other landed assertion changes (fixture-verified); AC8 the gate (fixture-verified); AC9 ADR-386 (engineered); AC10 the records (engineered); the universal phase-gate AC.

## Plan

- **`composed-engine.ts`:** `owning` becomes `Map<string, OwningRun[]>`; `index` pushes each run once onto its scope's list (the landed `indexed` guard); the start-up scan stays awaited in the store's order (confirmed creation order: `ledger/src/sqlite.ts:453` `ORDER BY id`, the row inserted at the header's commit; `ledger/src/memory.ts:128`, a map's insertion order); the commit hook chains each `index` call onto one promise (`indexing`), a failure swallowed as landed. The registry's `owning` input awaits `indexing`, takes the scope's list and calls `capturingRun` with a digest reader that walks `reader.events(run, options)` through `referencedDigests` (`@heniochos/ledger`, public).
- **`run-disclosure.ts`:** `DisclosureInputs.owning(refs, principal, options)` answers `Promise<Result<OwningRun, Refusal>>`; the exported internal helper `capturingRun(runs, refs, principal, digestsOf)` holds the rule (no run: the landed `forbidden`, no path; no principal: `forbidden` at `["selection"]` before any read; the first run covering every distinct digest, `ok` if its principal is the caller's, else `forbidden` at `["selection"]` with nothing read past it; all referenced but none covering: `bounds_exceeded` at `["selection"]`; otherwise `forbidden` at `["selection"]`); `ending` records `call.principal?.subject.principal` beside the slot (`subject` is required on the type, so the optional read is on `principal`, which the stub cases' empty call lacks); `take` calls the resolver after the empty-selection check and before `acquire`; the module, `OwningRun` and `DisclosureInputs` docs name the capturing run.
- **The cases:** in `engine-disclosure.test.ts` (its mocks pass through), one new describe with a shared-scope world (`sharing`), three fixture programs echoing their own paths, `scripted` over `runScripted`, `resultsIn` (T97c.1's `resultsOf` form), `chargedTo` (delivery plus `accountAfter` on the charged run and every other named run), `written` (decision, system and account counts), and `childOf` (a header-only child of A in another conversation, parked as `parkedBeside` parks).
- **Points left to the worker:** the helper `capturingRun`; the serial index a promise chain; the start-up order as confirmed; the commands `only-a`, `both`, `only-b`; the legs in the landed file, no new file; AC2's child form kept if the ledger admits it.

## Test matrix

| AC | case (in `engine-disclosure.test.ts`, the FIX.4 describe) | mutants |
|---|---|---|
| AC1 | A runs `only-a` and completes; R with the user layer's `secret.use` grant at `exposure: "process-env"` exits `feature_unavailable` with `ledger.run.created` and an empty `acct-R`; A's export of its two settled results delivers on `acct-A`, `acct-R` unchanged, the destination holding them | M1, M2 |
| AC2 | A completes; `parkedBeside(e, A)`, then A's export on `acct-A`; `childOf(e, A)` with its scope asserted equal to A's, then A's export on `acct-A`, both others unchanged | M1, M2 |
| AC3 | A runs `only-a`, `both`; B runs `both`, `only-b`; both complete; the shared digest equal across runs and each item's referencing runs asserted by `referencedDigests`; A-own on A, B-own on B, shared on A, the other account unchanged in each | M1, M2 (A and shared legs), M3 (B leg) |
| AC4 | span [A-own, B-own] `bounds_exceeded` at `["selection"]`; A-own with a zero digest `forbidden` with the reason at `["selection"]`; decisions, system, `acct-A`, `acct-B` unchanged and nothing delivered | M3, M4, M5 |
| AC4 (other principal) | X of `principal-2` (`runScripted` `edit`), `parkedBeside(e, X)`; `principal-1`'s export of X's results `forbidden` with the reason; decisions, system and X's `principal-2` account unchanged, nothing delivered | M6, M6b |
| AC5 | `Disclosure.capturingRun` over stub runs and a recording digest reader: unreferenced, no run, split, two referencing (first), other principal's covering run (nothing read past), no principal | M5, M6 |
| AC6 | the three stubs reshaped, every assertion unchanged; M1 to M6b each run on its named cases | — |
| AC7 | `sdk`'s whole suite, `reference-agent`'s, and the kits in the forced matrix, each landed assertion unchanged | — |

## Progress

- 2026-12-12T08:38Z: baseline `engine-disclosure.test.ts` at ff77e98a, green, 15 cases in 10.5 s (sdk built first).
- 2026-12-12T08:41:41Z: **the checkpoint** (deliverables 1 and 2 with the three stubs' new shape), typecheck green (`tsc -p tsconfig.json` in `sdk`, exit 0, after its build). Measured, formatted (`git diff --numstat`, added + removed): `composed-engine.ts` 32 (+26 −6), `run-disclosure.ts` 86 (+74 −12), the stubs 33 (+18 −15): source 118, with the stubs 151, under the stop at about 289. Proceeding; no PLAN-CHECK.
- 2026-12-12T08:44Z: the six FIX.4 cases written (AC1 to AC5); typecheck green; the file 21/21 (15 landed, 6 new) in 14.3 s on its first full run. AC4's forged digest needed `as const` for the template-literal digest type (a test-only typing fix).
- 2026-12-12T08:45Z to 08:47Z: the seven mutants, first pass, each killed on its named cases (§ Evidence log); sources restored byte-exact and `dist` rebuilt after each.
- 2026-12-12T08:47:13Z: `sdk` 0.17.4 → 0.17.5; `pnpm api` wrote only `packages/sdk/api/package.api.json`'s version line (85 reports, `index.api.json` unchanged); `tooling/test/api-report.test.mjs` 6/6 (20.8 s); `pnpm semver` pass (0 changes against HEAD).
- 2026-12-12T08:48Z: two probes (a stderr line in a scratch-restored copy of the test, each restored byte-exact, nothing committed): AC3's digests are keyed per world, so they differ run to run (one run: A-own `hmac-sha256:89b1707e…`, shared `hmac-sha256:b52a04db…` in both runs, B-own `hmac-sha256:288b1d0f…`); AC1's two items are A's shell result (`e1`, tool `shell`) and its verifier's (`e2`, tool `verify.test-command`).
- 2026-12-12T08:49Z: **the new legs at base:** `composed-engine.ts` and `run-disclosure.ts` set to ff77e98a's text, `dist` rebuilt, the FIX.4 describe run, the sources restored byte-exact and `dist` rebuilt: all six fail. AC1 and AC2 answer `items: 0` where 2; AC3's A leg is charged to `acct-B`; AC4's span and unreferenced legs answer no refusal; AC4's other-principal leg delivers no refusal, records a decision and a system record and leaves X's account unchanged (charged to the header-only run, which has none); AC5 finds no `capturingRun` export.
- 2026-12-12T08:50:23Z to 08:51:43Z: `sdk`'s whole suite over the change, 146 files, 556 passed and 1 skipped (`broker-overhead.test.ts`' env-gated `runIf`, as landed), 80.3 s, exit 0 (load 2.95, swap 4.03 of 5.12 GB); `reference-agent`'s 23 files, 202/202, 18.9 s, exit 0.
- 2026-12-12T08:52Z: AC2 and AC3 gained the runs' `ledger.run.completed` checks (AC3 names B "completed"); the file 21/21 again (14.7 s); prettier, `tsc` and eslint on the three files clean.
- 2026-12-12T08:53:42Z to 08:54:15Z: the seven mutants rerun against the final test file, each killed on its named cases (§ Evidence log). A probe copy (the AC2 parked leg and AC3's own legs removed, restored byte-exact after) showed M1 and M2 also failing AC2's child leg and AC3's shared leg on their own `chargedTo` assertions.
- 2026-12-12T08:55Z: ADR-386 written; the glossary lint clean (9,707 lines, 592 items); `adr-index.sh docs/adr` (the mktemp shim first on PATH, TMPDIR in scratch) added ADR-386's one row; `check-build-memory.sh . --json <scratch>` exit 0 (reqindex warnings only, FIX.4's REQ-DX-110 the accepted one).
- 2026-12-12T08:57:18Z to 08:57:34Z: `pnpm format:check` exit 0; `pnpm lint` 51/51, exit 0. Both sweeps clean on the staged change (confidentiality 50 terms, floor 50; secrets clean). The change committed as `964730e6` (the two `src` files, the test file, `sdk` 0.17.5 with its package report, ADR-386 and its index row).
- **Self-review** (implement-spec Phase 3, the on-disk fallback, since this run spawns no agent): the whole diff of the two `src` files and the test file re-read from disk, with `take`'s landed start (`calls.get`, the one-scope check) and the kernel's export owner check (`kernel/src/content.ts:209–212`) beside it. Findings, none needing a change:
  - `take`'s order is the contract's: the call's record, the one-scope `bounds_exceeded`, the empty selection, then the resolver, then `acquire`; nothing is held before the resolver answers, so a refusal leaves no slot.
  - `capturingRun` reads digests of distinct items only, stops at the first covering run, and refuses a no-principal call before any read; `seen` decides `bounds_exceeded` only when every item is referenced somewhere.
  - The resolver awaits `indexing` as it stands at the call; the chain's `catch` keeps one failed `index` from stopping later ones, as the landed `void … .catch` did.
  - `ending`'s principal is read from the authenticated call (`call.principal`), never a request field; the stub cases' empty call gives `undefined`, which their stubs ignore.
  - No directive or `prettier-ignore` is added; no `engine-support.ts`, `composed-support.ts` or `erasure-support.ts` change; `engine-content.ts` is not touched.
- 2026-12-12T08:58:39Z to 08:58:58Z: the final gate's `TURBO_FORCE=true pnpm typecheck`, 50/50, none cached, exit 0 (load 2.40 to 3.93, disk 24 GiB, swap 4.03 of 5.12 GB).
- 2026-12-12T08:59:01Z to 09:06:20Z: `TURBO_FORCE=true pnpm test:matrix`, exit 1: v24.22.2 passed 51/51, and v26.13.0 failed in `//#test:tooling` on one watched case (§ Evidence log). Turbo then stopped the v26 `sdk` task after 30 of its 146 files, so the v26 `sdk` suite has no total. Load 3.78 at the start and 9.69 at the end; swap 4.03 then 4.02 of 5.12 GB; disk 24 GiB. Under the START (a watched case's failure, not a timeout, not caused by this change as far as the code shows) the gate stops here: no rerun, no LV-11, no close.
- 2026-12-12T09:09:50Z: **worker ruling 1 for FIX.4** (`docs/planning/work/_coordinator/2026-12-12-FIX.4-worker-ruling-1.txt`, SHA256 `56b9b746afc652425603f7f5fce698cd05c636494263dc8fd7014fbb2320596e`, re-hashed and matching). Its rulings: the failure is the landed T97b case's, not FIX.4's; under the operator's addendum 9 the whole final gate reruns once, from its start, on 964730e6 with no change; the close adds the watched finding to the LEDGER's OPEN FINDINGS; a second failure of any landed case, or any signal death, is a stop with no second rerun.
- 2026-12-12T09:10:46Z: **the stopped run's temporary roots, before the rerun.** I listed `$TMPDIR`'s top-level entries modified between 08:58Z and 09:10Z (2,900, from other processes on this host) against every `mkdtemp` prefix in `sdk`'s and `tooling`'s tests (`t94b-`, `heniochos-…`, `hl-ac8-`, `t94n-step-`, `t89-…`, `t91-verifier-`, `t82a-mcp-`, `t97c-census-` and the rest). None matches, so nothing was removed. Two `t94b-` roots of 2026-12-08 and 2026-12-09 predate this run and are not its, so they stay. No process of the run was left (`ps`), and the worktree holds no new untracked path but this ledger.
- 2026-12-12T09:10:56Z to 09:28:09Z: **gate run 2**, the whole final gate on `964730e6`, unchanged, green (§ Evidence log). T97b's sidecar-death case passed on both lines (837 and 1,038 ms), with curl's refused line present (ports 56448 and 58685). The turbo-log copier ran from 09:19:52Z through LV-11 and was stopped by its own task id at 09:27Z.
- 2026-12-12T09:28:27Z: `ci-boundary.sh --ledger docs/build/LEDGER.md --ticket FIX.4 --no-wait --json docs/build/logs/ci-FIX.4.json`: `ci: none-declared (locally-green)`. No CI file is declared, so no GitHub call was made; git ignores the record.
- 2026-12-12T09:28:31Z: the close records written. `docs/build/pr/FIX.4.md` is the PR body. D-T97c.1-3 is flipped DONE in § 5.3's form at the full stamp, and D-FIX.4-2 opened after D-FIX.4-1 with readings (1) to (7). Reading (7) reads "so that case is read only through FIX.4's AC2", since AC2's child form was kept and the ledger lines' conditional is resolved. BUILD_INDEX's row takes seq `99a.0a`. The START names `99a`, but T98a's row already holds it, and the staged history check refuses a reused seq (BM-INDEX-01). So it takes FIX.3's form, `96c.0a` beside T95c's `96c`, and FIX.0 to FIX.2's `95n.0a` to `95n.0c`. LEDGER's CURRENT STATE is set (`nextTicket` T99, `lastCompleted` FIX.4, `chainTip` this branch, `updatedAt`), with the PHASE LOG `done` line and worker ruling 1's watched finding at the end of OPEN FINDINGS.
- **The trace:** `build-trace.py record` is not run, as at every earlier ticket in this build: it reads the harness's session transcripts and task records, which the START keeps this run from reading.
- **Context:** this run's context was compacted once, after the checkpoint (about 08:42Z). The run went on from this ledger and the compaction summary, and re-read the contract, the START, the ledger lines and the drafter's notes from disk.

## Gap table

Rebuilt from a fresh read of the contract's deliverables, acceptance criteria, invariants and notes (437 lines, SHA256 `03646272…` as pinned), against § Requirements and § Acceptance criteria above. No extraction drift. One wording point: D2's `call.principal?.subject?.principal` is built as `call.principal?.subject.principal`, since `subject` is required on the type and the stub cases' empty call lacks `principal` itself.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1 `owning` a list per scope in header-commit order, each run once; `owners` unchanged | fixture-verified | fixture-verified | met | `composed-engine.ts` `index` (`listed.push`, the `indexed` guard); AC1 to AC3; M1 |
| D1 the hook's `index` calls in one serial order | engineered | engineered | met | `indexing = indexing.then(() => index(run)).catch(() => undefined)`; ADR-386 decision 1 |
| D1 the start-up order confirmed | engineered | engineered | met | `ledger/src/sqlite.ts:453` (`ORDER BY id`, the row inserted at the header's commit, :443), `ledger/src/memory.ts:128`; ADR-386 decision 1 |
| D2 the resolver: `owning(refs, principal, options)` awaited, the index's pending work first, records read through `referencedDigests` under the call's signal, stopping at the first covering run | fixture-verified | fixture-verified | met | `composed-engine.ts` registry input; `run-disclosure.ts` `DisclosureInputs`; AC1 to AC4; M2, M3, M6b |
| D2 the helper exported from `run-disclosure.ts`, not from `src/index.ts` | fixture-verified | fixture-verified | met | `capturingRun`; `index.api.json` unchanged; AC5 |
| D2 the two refusals, the no-run answer kept, nothing reserved or recorded | fixture-verified | fixture-verified | met | AC4 span and unreferenced (counts unchanged), AC5; M4, M5 |
| D2 the principal check in the resolver; `ending` records the call's principal; a call with no principal refused by the resolver | fixture-verified | fixture-verified | met | AC4 other principal, AC5's last two rows; M6, M6b |
| D2 `take`'s order; `open`, `revoke`, `erase`, `revokeAll`, `resuming` and `ending`'s end unchanged | fixture-verified | fixture-verified | met | the diff; the landed 15 cases of the file pass unchanged |
| D2 the docs name the capturing run; README's :386 and :546 stay true | engineered | engineered | met | the module, `OwningRun` and `DisclosureInputs` docs; README unchanged |
| D3 the cases AC1 to AC5 in `engine-disclosure.test.ts` | fixture-verified | fixture-verified | met | the FIX.4 describe, 6 cases |
| D4 the three stubs reshaped, assertions unchanged | fixture-verified | fixture-verified | met | the diff touches only each stub's `owning` lines; their cases pass |
| D5 the mutants run, not committed | fixture-verified | fixture-verified | met | § Evidence log; `git status` clean of them |
| D6 `sdk` 0.17.5; ADR-386; D-T97c.1-3 flipped; D-FIX.4-2 opened | engineered | engineered | met | `package.json`, `package.api.json`; ADR-386; DEFERRALS |
| AC1 | fixture-verified | fixture-verified | met | the AC1 case; at base `items: 0` |
| AC2 | fixture-verified | fixture-verified | met | the AC2 case, both forms, the child's scope asserted; at base `items: 0` |
| AC3 | fixture-verified | fixture-verified | met | the AC3 case, digests and referencing runs asserted; at base A's leg on `acct-B` |
| AC4 | fixture-verified | fixture-verified | met | the two AC4 cases; at base neither refused |
| AC5 | fixture-verified | fixture-verified | met | the AC5 table, reads recorded |
| AC6 | fixture-verified | fixture-verified | met | the stubs; M1 to M6b each killed on its own assertion |
| AC7 | fixture-verified | fixture-verified | met | `sdk`, `reference-agent` and the kits pass unchanged in the forced matrix; fake credentials only; host safety |
| AC8 | fixture-verified | fixture-verified | met | § Evidence log, gate run 2 (run 1's landed-case failure ruled by worker ruling 1) |
| AC9 | engineered | engineered | met | ADR-386: items 1 to 6, the cited ADRs, the consumers, the worker's points, the pre-release sentence |
| AC10 | engineered | engineered | met | D-T97c.1-3 DONE at the close's full stamp; D-FIX.4-2 opened |
| Universal AC | engineered | engineered | met | the gate; every new behaviour with a killing mutant and a failure at base; REQ-DX-110 stamped in the PR; ADR-386; BUILD_INDEX and LEDGER; the clauses below |
| Out of scope: `owners`; `kernel`, `contracts`, `ledger`, `budget`, `evals`, `reference-agent`; several runs' items; a digest index or cache; control- or system-stream items; a run driven outside the engine; T97c.1's census and the kits; the broker-route finding | — | — | not built | `git show --stat 964730e6` (only `sdk`, ADR-386 and its index row); ADR-386 decision 6 |
| Invariant: library of parts (no graph edge, public export or signature moves; `referencedDigests` as exported) | engineered | engineered | met | `index.api.json` unchanged; adoption-graph, package-rules and plat-410 pass |
| Invariant: enforced safety by default | fixture-verified | fixture-verified | met | M1 to M6b with their cases |
| Invariant: one ledger identity (a refused export records nothing; a delivered one on its own run's account) | fixture-verified | fixture-verified | met | AC4's counts; AC1 to AC3's `chargedTo` |
| Invariant: secrets; live-first (no LV cell claimed); reserved strings as landed | engineered | engineered | met | fake credentials; no LV claim; the codes and reason asserted as registered |
| Clause: Clock (BM-CLOCK-01) | engineered | engineered | met | every stamp from `date -u` at writing |
| Clause: CI (BM-CI-01) | engineered | engineered | met | `ci: none-declared (locally-green)` |
| Clause: Status layers (BM-STATUS-01) | engineered | engineered | met | each AC's layer above |
| Clause: Gate records | — | — | n-a | no gate in this ticket |
| Clause: Production (BM-PROD-01) | — | — | n-a | `Production mutations: none`; none made |
| Clause: Tests (BM-TEST-01) | engineered | engineered | met | no living-record pin; no landed assertion changed |
| Clause: Harness (BM-HARNESS-01) | engineered | engineered | met | this header; commits trailered |
| Clause: Records (BM-HIST-01) | engineered | engineered | met | appends only, D-T97c.1-3's flip in § 5.3's form; `check-build-memory.sh . --staged` |
| Clause: Reporting (BM-DIGEST-01) | engineered | engineered | met | the layer named in the progress lines and the return |
| Project rule 1: sweeps before every commit | engineered | engineered | met | both sweeps clean on each staged commit |
| Project rules 2 to 6: no push or merge, no hosted CI, no paid execution, no install, the harness | engineered | engineered | met | nothing pushed; no workflow file; no provider call; the lockfile unmoved; `claude-code/claude-opus-5-5/xhigh` |

## Evidence log

- **The new legs at base** (08:49Z; base `src` in place, `dist` rebuilt, restored after): AC1 and AC2 `items: 0` where 2; AC3's A leg on `acct-B`; AC4's span and unreferenced legs not refused; AC4's other-principal leg not refused, a decision and a system record written, X's account unchanged; AC5 no `capturingRun` export.
- **Mutants, final pass** (08:53:42Z to 08:54:15Z; load 3.3 to 4.2; swap 4.03 of 5.12 GB). Each was applied to `src` alone, then `dist` rebuilt (exit 0, so the module builds and loads), then the file run with a `-t` filter naming its cases, then the source restored byte-exact (`cmp`) and `dist` rebuilt (exit 0). The final sources' SHA256: `composed-engine.ts` 3a0df441…, `run-disclosure.ts` 1e441653…. Each failure below is on the case's own assertion:
  - M1 (`const listed: OwningRun[] = []`): AC1 (`chargedTo`: the export refused, `undefined` result), AC2 (its parked leg) and AC3 (A-own);
  - M2 (`return ok(runs.at(-1))` before `capturingRun`): AC1 and AC2 `items: 0`, and AC3's A-own charged to `acct-B`;
  - M3 (`return ok(runs[0])` before `capturingRun`): AC3's B-own charged to `acct-A`, and AC4's unreferenced leg not refused;
  - M4 (`some` for `every`): AC4's span delivered, not refused `bounds_exceeded`;
  - M5 (the final `unread` → `ok(runs[runs.length - 1])`): AC4's forged item taken on B (a decision, two system records, two `acct-B` entries), and AC5 (r2 where `forbidden`);
  - M6 (`ok(run)` for the principal check): AC4's other-principal leg delivered (X's account 7 → 9, the destination received), and AC5 (r3 where `forbidden`);
  - M6b (the engine's input passing the covering run's principal as the caller's): AC4's other-principal leg delivered (7 → 9).
  - A probe copy, with AC2's parked leg and AC3's own legs removed and restored after, showed M1 and M2 failing AC2's child leg and AC3's shared leg too.
- **The gate failure** (`TURBO_FORCE=true pnpm test:matrix`, v26.13.0, `//#test:tooling`, which started at 09:03:19Z; the tooling suite 739 passed and 1 failed of 740, 180.7 s; the full output is in `<scratch>/FIX.4/gate/matrix-run1.log`):
  - **The case:** `test/sdk-composed-containment.test.mjs` > "REQ-SEC-446's OS probes on real sandbox-exec (T97b deliverable 2) > kills the case's sidecar inside its last dispatch: through the broker curl is refused, and sent direct it is denied", × in 1,240 ms.
  - **The error:** `AssertionError: expected [ …(6) ] to include '* connect to 127.0.0.1 port 55053 fai…'` at `test/sdk-composed-containment.test.mjs:1604:23`, `expect(through).toContain(refused)`. The case's own info lines read: `broker connect attempt 1 of 3: exit 0`; `{"end":{"kind":"ended","outcome":{"kind":"failed","reason":"internal","cause":"unknown","errorClass":"tools.dispatch_threw"}},"afterKillMs":58}`; and `* connect to 127.0.0.1 port 55053 failed: Connection refused`, the expected line, printed by the case. The six `through` lines curl actually wrote are not in the log.
  - **The same case on v24.22.2** in the same run passed, its lines the same in form (port 53182, `afterKillMs` 56).
  - **Not a timeout and not a signal death.** No `deaths` entry was raised. Load 3.78 at the matrix's start and 9.69 at its end (5-minute average 8.98), swap 4.02 to 4.03 of 5.12 GB, disk 24 GiB free.
  - **FIX.4's reach into the case.** It makes no content export, so the resolver never runs. `composed()` starts the engine plane, so the owner index runs. Its calls are now chained, each reading one run's header and scope once, as landed, and appending to a list. The failing assertion reads curl's stderr after the case's own `SIGKILL` of the broker. No FIX.4 path writes to the broker, the sandbox or the network.
  - **An unconfirmed reading:** the dead broker's port taken by another listener in the parallel tooling run before curl's connect would give this result. Confirming it needs the case's actual lines, which the case does not print.
- **Worker ruling 1 for FIX.4** (`docs/planning/work/_coordinator/2026-12-12-FIX.4-worker-ruling-1.txt`, SHA256 `56b9b746…`): the failure is the landed case's, not FIX.4's, and the whole gate reruns once on 964730e6 (addendum 9). No temporary root was left to remove (§ Progress).
- **Gate run 2** on `964730e6`, 09:10:56Z to 09:28:09Z, each command's full output saved in scratch, with no rerun, no disk wait and no interruption:

| command | window | result | load (1 min) at start, end | swap used, of total |
|---|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 09:10:56Z to 09:11:15Z | 50/50, none cached | 2.64, 3.46 | 4.02 of 5.12 GB |
| `TURBO_FORCE=true pnpm test:matrix` | 09:11:17Z to 09:19:46Z | 51/51 on v24.22.2 (4 m 17.6 s) and v26.13.0 (4 m 11.1 s): tooling 740, `sdk` 556 (1 skipped), `reference-agent` 202 and `ledger` 217 on each line | 3.26, 6.86 | 4.02 of 5.12 GB |
| `pnpm lv11` (CONF_TERMS by path, floor 50) | 09:19:54Z to 09:27:03Z | exit 1: 59/66 pass, 6 not-run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), as at the base. The one red is scope-104, `corpus-not-supplied`. scope-107, plat-410 and krn-224 pass. The copier's last tooling snapshot reads 740/740 | 6.47, 3.93 | 4.01 of 5.12 GB |
| `pnpm format:check` | 09:27:18Z to 09:27:19Z | exit 0 | 3.57 | 4.01 of 5.12 GB |
| `TURBO_FORCE=true pnpm lint` | 09:27:20Z to 09:27:51Z | 51/51, none cached | 3.57, 5.03 | 4.01 of 5.12 GB |
| `pnpm api` | 09:27:55Z to 09:28:04Z | 85 reports, no drift from HEAD | 5.03 | — |
| `pnpm semver` | 09:28:04Z | pass (0 changes against HEAD, the bump committed) | — | — |
| `pnpm registry:check`, `pnpm schemas:check` | 09:28:04Z to 09:28:09Z | no drift | 5.02 at the end | 4.01 of 5.12 GB |

  Disk was 25 GiB free throughout. `pnpm-lock.yaml` is unmoved. There was no signal death and no `SIGABRT` or `intern.c` line. 16 `TimeoutOverflowWarning` lines appeared across both lines.
- **The watched times, gate run 2** (v24, then v26):
  - `sdk`'s suite 179.1 and 179.1 s;
  - `engine-disclosure.test.ts` 20.5 and 21.0 s (21/21), its slowest case FIX.4's AC4 span and unreferenced case, 1,750 and 1,703 ms;
  - `composed-secret-use.test.ts`' first case 1,236 and 996 ms (2 s decider bound); the file 7.2 and 7.2 s;
  - `ledger`'s `append.test.ts:94` 5,095 and 5,190 ms;
  - krn-221's conformance-kits case 69.2 and 69.0 s;
  - the context kit's shards 6.3 and 5.9 s, 4.5 and 3.5 s, 3.7 and 3.3 s;
  - the composition census 10/10, 34.5 and 30.1 s, its real-tree cases 8.4, 7.7 and 8.1 s (v24) and 6.8, 6.8 and 7.6 s (v26), no entry added;
  - `sdk-composed-containment.test.mjs` 24/24, 39.4 and 40.5 s. Its :932 case took 1,092 and 1,207 ms, the fence across two takeovers 2,951 and 3,108 ms, and T97b's sidecar-death case 837 and 1,038 ms;
  - `sdk-composed-macos.test.mjs` 3/3; `secret-census-run.test.mjs` 2/2, 5.0 and 5.0 s;
  - the tooling suite 180.3 and 178.8 s; `reference-agent` 35.7 and 35.3 s;
  - the tooling checks: adoption-graph 25.5 and 24.9 s, package-rules 3.3 and 3.7 s, contracts-peers 41 and 41 ms, reference-agent-graph 1.8 and 1.9 s, engine-surfaces 226 and 134 ms, glossary 602 and 700 ms, licence 6.2 and 6.4 s, front-door 95 and 82 ms, api-report 27.9 and 28.0 s;
  - `composed-tools.test.ts` 21.7 and 21.7 s; `standalone.test.mjs` 82.2 and 81.3 s; `composed-skills-direct.test.ts` 1.9 and 1.8 s;
  - no revisit trigger (ADR-267, ADR-271) fired.
- **The watched times read in gate run 1, before its stop** (v24.22.2, then v26.13.0 where its task ran):
  - `sdk`'s suite: 182.3 s and 556/556 with 1 skipped on v24; v26 not complete (stopped by turbo after 30 files);
  - `engine-disclosure.test.ts`: 20.4 s and 21.2 s, both 21/21. The slowest cases were FIX.4's AC3 at 1,576 ms (v24) and FIX.4's AC4 span and unreferenced case at 1,895 ms (v26);
  - `composed-secret-use.test.ts`' first case: 1,149 and 959 ms (the files 7.3 and 6.9 s);
  - `ledger`'s `append.test.ts:94`: 5,515 and 5,827 ms;
  - krn-221's conformance-kits case: 71.9 and 71.6 s;
  - the context kit's shards: 6.6 and 6.0 s, 4.4 and 3.8 s, 4.2 and 3.9 s;
  - the composition census: 10/10, 31.5 and 30.5 s; its three real-tree cases on v24 7.2, 7.2 and 7.6 s;
  - `sdk-composed-containment.test.mjs`: 24/24 in 41.9 s on v24, and 23/24 in 40.8 s on v26. Its :932 case took 1,004 and 1,021 ms, and the fence across two takeovers 3,178 and 3,101 ms;
  - `secret-census-run.test.mjs`: 2/2, 5.2 and 4.9 s;
  - the tooling suite: 180.8 s with 740/740 on v24, and 180.7 s with 739/740 on v26;
  - `reference-agent`: 202/202, 35.3 and 34.9 s.

## Evidence report

- **Commits:** `964730e6`, the change; then the close (`docs(build): close FIX.4`), with this ledger, the PR body, DEFERRALS, BUILD_INDEX and LEDGER.
- **Acceptance:** AC1 to AC8 met at fixture-verified, and AC9, AC10 and the universal AC at engineered. REQ-DX-110 is stamped as a part in the PR. REQ-SEC-716, REQ-RUN-221, REQ-RUN-487 and REQ-PLAT-528 are bound, not stamped.
- **Tests:** 6 new cases, each failing at base, and 7 mutants killed on their own assertions. `sdk` 556 with 1 skipped, `reference-agent` 202/202 and tooling 740/740 on each Node line in gate run 2.
- **Owed rows:** D-T97c.1-3 is flipped DONE (§ 5.3's form, at the full stamp 2026-12-12T09:28:31Z). D-FIX.4-2 is opened (kind D, REC.2) with readings (1) to (7); the named cut was not taken, so it has no more. D-FIX.4-1 is untouched.
- **Gate:** run 1 stopped on T97b's landed real case on v26 (an assertion, not a timeout or a signal death). Worker ruling 1 ruled it the landed case's and ordered one whole rerun. Run 2 was green, and the case passed on both lines. The finding is in the LEDGER's OPEN FINDINGS.
- **Size:** 425 hand-written lines by `git diff --numstat` (`composed-engine.ts` 32, `run-disclosure.ts` 86, the test file 305 with the stubs 33, `package.json` 2), never multiplied; the source checkpoint read 118 (stop at about 289).
- **Deviations:** none; the named cut was not taken.
- **CI:** `ci: none-declared (locally-green)`.
