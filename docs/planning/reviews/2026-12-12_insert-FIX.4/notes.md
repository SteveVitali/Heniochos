# FIX.4: the drafter's notes

Drafted 2026-12-12T07:32:59Z at 4aed7068 (T98's close), with T98a's reviewed draft as a stub (it changes no `sdk` path), under the coordinator's drafter START (`_coordinator/2026-12-12-FIX.4-drafter-start.txt`, SHA256 `c0480719ba509bf70a54da846d524a4cba34ce5da410571c275b4d8315eea43c`). Every `file:line` below is read at 4aed7068 unless another commit is named. Harness: claude-code/claude-opus-5-5/xhigh.

Re-anchored 2026-12-12T08:20:05Z at 834d2407 (T98a's close), under the coordinator's REVISION START 1 (`_coordinator/2026-12-12-FIX.4-revision-1-start.txt`, SHA256 `e6ddb50d7e8db7fe56bd148c9d93367e18b68185dcada41493983fdccf626d25`). The base was rev-1: review 1's 22 replacements and the id swap, applied under ruling 1 for FIX.4 (`_coordinator/2026-12-12-FIX.4-ruling-1.txt`, SHA256 `bdf4d4828be61607bd2901d3dbae6caf956dc103e2cd21d88efef5c234efb34f`). T98a changed no package, so every `file:line` read at 4aed7068 holds at 834d2407 (§ 10).

Abbreviations: `ce` = `packages/sdk/src/defaults/composed-engine.ts`; `rd` = `packages/sdk/src/defaults/run-disclosure.ts`; `ec` = `packages/sdk/src/defaults/engine-content.ts`; `eg` = `packages/sdk/src/defaults/engine-governance.ts`; `kc` = `packages/kernel/src/content.ts`.

## 1. The census

### 1.1 The owner index: its writer

| writer | where | what it writes |
|---|---|---|
| `index(run)` | `ce:484–499` | once per run (`indexed`, :483, :485, :490), after `headerOf` (:192, :488) and `reader.erasureScope` (:491): `owners.set(scope, principal)` (:492) and `owning.set(scope, { run, principal, conversation })` (:493–497). Both maps keep one entry per scope, the last `index` to finish. |
| the start-up scan | `ce:500–504` | `index` over `reader.streams()`' run streams, in the store's order, awaited one by one |
| the commit hook | `ce:505–509` | `void index(run)` on every run-stream commit; calls are not chained, so two runs' `index` may finish out of commit order, and two commits of one run may both pass `indexed.has` (:485) before either adds it (:490) |

The engine plane starts with the composition (`live.ts:218–233`), so every run committed to the store after the plane's start is indexed by the hook, wherever it was started: the engine's `runs/start`, a direct `startComposedRun` or `resumeComposedRun`, an eval's scoring run, or a bare `ledger.createRun`.

### 1.2 Where runs share an erasure scope

A run's erasure scope is its conversation's, or its parent's or fork source's, through up to 64 links (`ledger.ts:253`, :619–632, :1395–1398; REQ-RUN-221, REQ-RUN-487). At 4aed7068:

| path | shares a scope? | principals |
|---|---|---|
| the engine's `runs/start` | no: each start mints its own conversation (`ce:775`, `requestOf(launch, ids(), …)`; ADR-311, "each run its own conversation") | one |
| `sdk`'s composed test support (`composed-support.ts:532`), used by T97c.1's census and `sdk`'s direct-start cases | yes: one fixed conversation for every `requestOf` run | `principal-1`, unless a case sets another (`engine-access.test.ts:351–356` starts `principal-2`'s run there) |
| the composed eval's scoring run (`eval-scorer.ts:229–299`, header from `evals/src/scoring.ts:194–222`) | **yes: the scoring run is opened in its subject's conversation** (`scoring.ts:216`) | the evaluation's principal, "never the subject's" (`evals/src/runner.ts:80–81`); `eval-path.test.ts:137` reads `principal-eval` |
| a child or fork (`parent`, `forkOf` in the header) | yes, by the links | any; but no `sdk`, `kernel`, `evals` or `reference-agent` source writes a `parent` or `forkOf` header at 4aed7068 (they are only read: `composed-run.ts:2205`, `ledger/src/header.ts:185–186`) |
| a bare `ledger.createRun` in a run's conversation | yes | as given (`erasure-support.ts:60–` `parkedBeside`, test only) |

The third row is the census's one finding beyond the diagnosis: the composed eval path, which T101's LV-01 runs, puts two runs of two principals in one scope by design.

### 1.3 The readers, and the run or principal each must resolve

Cases: **(1)** a completed run A, then a later run B in the same scope, completed or open (driven outside the engine, or held by it); **(2)** a completed run A, then a later start R refused after its header and before `budget.open` (`composed-run.ts:2210–2223`; T97c.1's row 19, process-env), which also stands for any header-only run with no account: the composed eval's scoring run (no `budget.open` in `eval-scorer.ts`), or `parkedBeside`'s; **(3)** a parent P with a child or fork C (C indexed after P); **(4)** a subject S (principal P1) then its scoring run V (the evaluation's principal Pe) in S's conversation.

| reader | must resolve | resolves at 4aed7068 | (1) | (2) | (3) | (4) |
|---|---|---|---|---|---|---|
| **R1** `owning` → `take` (`rd:292`), then the slot (`acquire`, :297), the held check and live meter (:304), the account (`runAccount` :134–154 via :336), the gate's run (:342) and the operation ref (:194) | the run whose records captured the selected items: "one disclosure, over that run's own account" (ADR-363 decision 1; ADR-305) | the scope's last-indexed run | **wrong account and slot, silently**: B's `acct-B` takes the reserve and release, and B's slot is taken (a resume of B waits on A's export; `rd:398`). If B is driven outside the engine (`held` false), its meter is rebuilt from the store beside B's own live writer, so B's next account append can be stale (ADR-305 decision 2). If B's account is exhausted, a refusal where a delivery is due. If B is held, B's live meter is charged (ADR-364 decision 3) | **a refusal where a delivery is due**: R's account never opened, so `runAccount` rebuilds an empty stream (`rd:147–148`), `view` answers `account_not_open` (`meter.ts:970–974`), `open` answers `disclosure_budget_exhausted` (`rd:344–346`), and the kernel answers `success` with `{ items: 0, stopped }` (`kc:232–236`, :246–248) | as (1) or (2) by C's state: P's export charged to C. Not reachable by any landed path | as (2) for an exporter that passes R3, and R1 then resolves V; see R2 to R4 for who passes |
| **R2** `owners` → `content/read`'s owner check (`ce:887`; `kc:163`) | the principal with read authority over the item: the principal of the run's `ledger.run.created` (ADR-311 :53) | the scope's last-indexed run's principal | right, one principal | right | right if one principal | **wrong**: after V's header, P1 is refused `forbidden` on S's own items, and Pe reads them only where a second principal authenticates: C0's identity authenticates only the owner's sessions (`authority/src/identity.ts:3–12`) |
| **R3** `owners` → `content/export`'s owner check (`kc:209`) | as R2 | as R2 | right | right | right if one principal | **wrong**: P1 refused `forbidden` on S's items; where Pe authenticates (not at C0), it passes, then R1 resolves V (no account): `disclosure_budget_exhausted` |
| **R4** `owners` → governance's `authorize` (`eg:116–148`, :143) for `content.export` (the export reservation, `ec:191`; `eg:173`), `data.erase` (`eg:250`) and `data.policy` | the principal owning the scope | as R2 | right | right | right if one principal | **wrong**: P1 refused `forbidden` on S's scope for the export reservation, the erase and a policy change; Pe allowed |

At 4aed7068 R1 and R3 always agree on the principal, since `index` writes both maps from one header: the run `take` charges is always a run of the caller's principal. FIX.4 keeps that true (§ 2.4).

### 1.4 Other run-by-scope lookups, not the index

| lookup | where | resolves | verdict |
|---|---|---|---|
| `unheld(scopes)` | `ce:842–849` | whether any driven run holds a scope's content port | right by construction: any driven run of the scope |
| `keep`'s exit retire | `ce:608–616` | the exiting run's scope's port, retired directly (`ce:613`), not through `unheld` | right in effect: one run is live at a time, and a later read opens the port again |
| the registry's `erase(scopes)` | `rd:383–389` | every live disclosure naming the scope | right by construction: an erase covers every run of the scope |
| `runAccount`'s scope keys | `rd:139–140` | the run scope's MAC key at `CONTENT_EPOCH` | right: one key per scope, every run's account opened under it |
| ledger governance's erase `inScope` | `ledger/src/governance.ts:676–684` | every open run of the scope | right by construction |
| `runs/list` | `ce:562–563` | runs by principal, not by scope | not a scope lookup |

### 1.5 Effects, in one line each

- **The wrong account and slot, silently** (R1, cases 1 and 3; 2fb3e4ef's delivery, § 3).
- **A refusal where a delivery is due** (R1, case 2; T97c.1's observation; case 4 for Pe).
- **The right answer by chance:** every engine-started run (one run per scope); any export made right after its run (T97c.1's census, op-t97c1-1); R2 to R4 wherever a scope holds one principal.
- **Wrong ownership** (R2 to R4, case 4 only): reachable on the composed eval path, which FIX.4 does not change (§ 2.5; D-FIX.4-1).

## 2. The form, with its reasons

### 2.1 Checked: the diagnosis's form

The diagnosis proposed: the index keeps every run per scope in commit order, and `take` resolves the first of the scope's runs whose committed records reference every selected digest; a selection spanning two runs stays `bounds_exceeded`. Each claim re-checked against the code:
- `ContentRef` names no run (`contracts/src/generated/types.ts:191–200`): confirmed. So the run must be derived, and from records the store already holds.
- A run's records reference what it captured: the ledger commits a blob only with a group whose records reference its digest (`ledger.ts:1057–1065`), and refuses an append whose keyed refs into the run's own scope its store does not hold (`ownContent`, `ledger.ts:424–445`, applied at :1066–1090); and the spilled outputs, task and results a run captures are referenced in its own records (`engine-disclosure.test.ts:231–237`, :643–664 read them so). `ledger`'s public `referencedDigests` (`ledger/src/content.ts:185–198`, exported at `ledger/src/index.ts:235`, in its API report) walks a payload for every artifact ref's digest, so `sdk` needs no new export.
- Digests are keyed per scope (HMAC), so a digest string names one item in one scope; two runs of one scope that capture the same bytes reference one digest. "First" makes that case deterministic and stable: a later run never moves an earlier capture's charge.

### 2.2 The alternatives weighed

| form | verdict | reason |
|---|---|---|
| **(a) the diagnosis's: the scope's runs in commit order, the first whose records cover the selection** | **chosen** | exact by the records; `sdk` only; no new export; no state beyond a list per scope; a later run cannot move it |
| (b) a digest → run index kept at commit | not taken | the commit hook carries no records (`ce:505–509`), so each commit would read its group back; the start-up scan would read every record of every run; more state to keep exact across restarts |
| (c) the store's own capture record (`ownContent`) | not taken | internal to `ledger` (`ledger.ts:425`): reaching it is a `ledger` export and version change, beyond this insert |
| (d) the run named in the request or the `ContentRef` | not taken | a `contracts` change, the operator's |
| (e) refuse a plaintext export from any scope holding more than one run | not taken | refuses the delivery D-T97c.1-3 asks for (case 2) |
| (f) first-write-wins (keep the scope's first run) | not taken | the mirror defect: a later run's own items charged to the first run's account |
| (g) "the last run" or "any open run" when none covers | refused | a fallback; the START forbids it |

### 2.3 What answers when the capturing run is not found

From the registered codes, as `take` answers today:
- **an item no run of the scope references** (a forged or unrecorded digest, an item captured but never recorded, or referenced only on a control or system stream): `forbidden`, "an export needs current read authority over every item", at `["selection"]` (`kc:209–212`'s and `rd:295`'s reason). Nothing is reserved, recorded or decrypted.
- **every item referenced, but by no one run:** `bounds_exceeded` at `["selection"]` (`rd:286–288`'s code), with the reason naming one run's items. ADR-363 decision 7's one-run bound, now held within a scope too: at 4aed7068 such a selection inside one scope was charged to the last run and delivered.
- **no run indexed for the scope:** `forbidden`, as `rd:294–295` answers today, with no path (ruling 1 for FIX.4, point 4).

Ruling 1 for FIX.4 (point 4) accepted both new answers as registered, landed answers for `content/export`, and not a fallback.

### 2.4 The principal check

At 4aed7068 the charged run's principal always equals the caller's (§ 1.3, last paragraph). Under form (a) the capturing run is chosen by records, so in a scope of two principals it may be another principal's (case 4: Pe's export of S's items, which passes R3 by the last-write `owners`). Without a check, FIX.4 would turn 4aed7068's non-delivery into a delivery of P1's items to Pe, charged to P1's run. So the resolution refuses `forbidden` (the same reason) when the capturing run's principal is not the call's authenticated principal (`call.principal?.subject?.principal`, as `kc:162–163` reads it, read optionally, recorded by the registry's `ending`, `rd:399–402`). A call with no principal is refused by the resolver, never by `ending` or `take`. This keeps a landed invariant; it relaxes nothing.

Ruling 1 for FIX.4 (point 3) accepted the check as a landed invariant made explicit. Review 1's finding 6 added AC4's other-principal leg (L4b, § 5) and mutant M6b: at 4aed7068 a header-only `principal-1` run in `principal-2`'s run's scope makes `principal-1`'s export of that run's item pass the kernel's owner check, and the export is charged to the header-only run (`disclosure_budget_exhausted`).

The check sits in the resolver (the engine's `owning` input and the helper it calls), not in `take`, so the three landed unit cases, which call the wrapped handler with an empty call (`engine-disclosure.test.ts:506`, :603, :880), change only their `owning` stub.

### 2.5 What FIX.4 leaves: `owners`

`owners` stays last-write-wins. Its right answer per item is the capturing run's principal, but the kernel's owner seam is synchronous and per item (`owner(ref)`, `kc:96`), bound per scope by `sdk` (`ce:887`), so resolving it per item needs an `sdk` digest index (form (b)), not a `kernel` change, while governance's checks are per scope by their request (`eg:116–148`), and the eval path's case is a design question (whose scope a scoring run's conversation is), not this row's. First-write (the scope's first principal) would grant P1 read of V's verifier output, and "any principal with a run in the scope" would grant Pe read of S's items: each relaxes a check. So ADR-386 names it. Ruling 1 for FIX.4 (point 2) opens D-FIX.4-1 (kind F) at the insert with review 1's text, its latest point T101 (ledger lines § 5.2).
- **At C0 its effect is a denial only.** C0's identity authenticates only the owner's sessions (`authority/src/identity.ts:1–14`), and the evaluation's credential is the owner's auth session (`eval-path.ts:400–406`).
- **Its route is the coordinator's before T101's START:** a read-only diagnosis, then a ruling. The options are an `sdk` digest-index fix insert, a change to where scoring runs sit, or T101's configuration. The operator is asked where the spec does not settle it.

### 2.6 The landed results that change

| item | before | after |
|---|---|---|
| `engine-disclosure.test.ts:487–491`, :576–580, :858–862, the three `owning` stubs | `(scope) => OwningRun` | `async (refs) => ok(OwningRun)`, the run named as before (`run: refs[0].erasureScope`); every assertion unchanged |
| a plaintext selection of two runs' items inside one scope | taken, charged to the last run | `bounds_exceeded`, nothing recorded; no landed case makes one |
| a plaintext export of an item no run's record references | taken, charged to the last run, then `stopped` at its read | `forbidden` before anything; no landed case makes one |
| T97c.1's census, op-t97c1-1 | delivers (A is the scope's only run then) | delivers, unchanged |

## 3. The 2fb3e4ef discrepancy, settled

Read once at 2fb3e4ef: `tooling/test/secret-census-run.test.mjs` (393 lines).
- **Its order in world `k`:** run A, n 61 (:201); run B, n 62, new and completed (:217); row 12's start, n 63, refused at compile (:231); row 19's start, n 64, process-env, refused after its header (:234); **row 1, n 65, `runScripted(k, 65, [])` in the same world and conversation, its model request answered 401** (:237–247), so its header committed and its account opened (`budget.open` precedes the kernel's loop, `composed-run.ts:2221–2223`); row 24's backup (:249–251); then the export (:252–262).
- **So at 2fb3e4ef the scope's last-indexed run was n 65,** whose account was open: the export was taken on n 65's slot and charged to `acct-<65>`, and delivered. That is effect (1), the wrong account, silently, not a correct delivery.
- **At the observed order** (run ledger `T97c.1.md:77`), row 1 had moved to its own lease world (`lw`, 4aed7068's :264–268), so the last run in `k`'s scope before the export was n 64, row 19's, whose account never opened: effect (2).
- **The diagnosis's prediction** ("a failure there too if row 19's start committed its header") missed only that row 1 ran later in the same scope. The cause is unchanged, and 2fb3e4ef confirms it: the export follows the scope's last run.
- **B's resume is not the cause.** `index` adds a run once (`ce:485`), so a resume adds no entry; B's stop and resume only came before row 19. T97c.1's records' attribution to "another run's resume" (§ 4) is inaccurate.

## 4. The consumers

None of these records is edited. Each is recorded as the last column says.

| statement | made outdated by FIX.4 | recorded in |
|---|---|---|
| ADR-363 :6 (the stamp's "the held-run and one-run refusals") | the one-run refusal now also holds inside a scope (by records) | ADR-386 (cites, never amends); D-T97c.1-3's close note |
| ADR-363 decision 1 (:29): `take`'s "the owner index's run for that scope" | the run is the capturing run of the caller's principal | same |
| ADR-363 decision 5 (:38): "The owner index keeps each erasure scope's run, principal and conversation" | it keeps each scope's runs, in commit order | same |
| ADR-363 decision 7 (:40): "A plaintext selection names one run's erasure scope, so one account answers" | the premise fails (runs share scopes); one account answers because the selection must be one run's items | same |
| ADR-363 decision 11 (:50): "the one-run bound" in the order of checks | the bound is by records, inside `take` | same |
| ADR-363's revisit trigger (:71), "a plaintext selection may span several runs" | stands: such a selection is still refused | D-FIX.4-2 reading (4) |
| `run-disclosure.ts:1–7` and :49, :63 (module and type docs) | code docs, changed in the source by FIX.4 | the diff |
| T94l.1's contract :193 ("the gate's meter is the owning run's account"), :197 ("how a selection over several runs reserves, or is refused"), AC6 :204 and :300 (cited by the diagnosis); moved to T94n.9 by its notes of 2026-12-03 (:488) and 2026-12-09 (:498) | "the owning run" now means the capturing run | D-T97c.1-3's close note; ADR-386's consumers line |
| ADR-326 (T94l.1's) | no statement of the owner index (grep at 4aed7068) | none needed |
| T94n.9's contract :38, :77 ("The owner index also keeps each run's erasure scope to its `RunRef`"), :98, :147 ("One run"), :283–284, :333 | as ADR-363's | D-T97c.1-3's close note |
| ADR-364 decision 3 (:43–46), the held branch | stays true for the resolved run | none needed; ADR-386 cites it |
| ADR-311 :53 (`owner`, scope → the principal of the run's `ledger.run.created`) | unchanged by FIX.4; its mixed-principal case is D-FIX.4-1's | D-FIX.4-1 |
| ADR-325 :34 (governance's owner check) | unchanged; D-FIX.4-1's | D-FIX.4-1 |
| T97c.1's run ledger :57 ("Whether another run's resume should spend this export's disclosure budget") and :77, PR body :161, ADR-383 :47 (row 26: "At 2fb3e4ef, where run B was a new run with no stop, the same call at the same point delivered") | the observations stand as observations; their attribution to run B's resume is inaccurate (§ 3) | D-T97c.1-3's close note, citing ADR-386's account of § 3 |
| the chain notes' T97c.1 section ("another run's stop-and-resume … looks like a defect") | as above | the coordinator's (a living file) |
| D-T97c.1-3's compensating control ("T97c.1's census runs its export straight after its run") | lapses at FIX.4's close | D-T97c.1-3's close note |

## 5. Tests and mutants

All in `packages/sdk/test/engine-disclosure.test.ts` (in `live-safety.test.ts`' `TESTS`, :282), whose `run-disclosure.js`, `budget`, `authority` and `ledger` mocks pass through, so its helpers (`exportOf` :195, `accountOf` :202, `entries` :212, `resultOf` :276, `accountAfter` :277) serve the new legs. If those mocks get in the way, a new file is the worker's, under FIX.3's `TESTS` rule.

| leg | setup | asserts | at 4aed7068 |
|---|---|---|---|
| L1 refused start | A (`runScripted` on an `engineWorld`'s `e.k`, one tool result) completed; R, a process-env start in A's conversation (census row 19's form) | R's header committed, no account opened; A's plaintext export delivers its items; reserve and release on `acct-A` | `success`, items 0, `disclosure_budget_exhausted` |
| L1b header-only runs | A; a header-only run of the same principal in A's scope: `parkedBeside` (`erasure-support.ts:60`, the scoring run's form), and a child of A by `parent` | as L1 | as L1 |
| L2 later run | A; B completed in A's conversation | A's export: reserve and release on `acct-A`, `acct-B` unchanged; B's own item: on `acct-B`; an item both captured (one fixed-output command in each): on `acct-A` | charged to `acct-B` each time |
| L3 span | A, B | a selection of A's and B's own items: `bounds_exceeded`, nothing recorded | taken on B, delivered |
| L4 unreferenced | A | an item in A's scope whose digest no record references: `forbidden`, nothing recorded | taken on the scope's last run, then answered after the decision is recorded |
| L4b another principal's item | X of `principal-2` (`startComposedRun` over the engine's store with `spec.principal` set, `engine-access.test.ts:350–360`'s form), then a header-only `principal-1` run in X's conversation (`parkedBeside`) | `principal-1`'s plaintext export of X's tool result: `forbidden`, nothing recorded, X's account unchanged | charged to the header-only run: `disclosure_budget_exhausted` |
| L5 the helper | the resolution helper over stub runs | an unreferenced item and no run, `forbidden`; a split selection, `bounds_exceeded`; an item two runs reference, the first; a covering run of another principal, `forbidden`, nothing read past it; a call with no principal, `forbidden` | n/a |

The legs are the contract's ACs: L1 is AC1, L1b AC2, L2 AC3, L3, L4 and L4b AC4, and L5 AC5. L4b came from review 1's finding 6, under ruling 1 for FIX.4, point 3.

Mutants (run, not committed): **M1** the index last-write-wins (L1, L1b, L2 fail); **M2** the resolution the scope's last run (L1, L1b, L2); **M3** the scope's first run, no coverage (L2's B item; L4); **M4** "any" for "every" (L3); **M5** a not-found fallback to the last run (L4); **M6** the principal check removed (L4b, L5); **M6b** the engine's resolver given the capturing run's principal for the caller's (L4b). Host safety: `./no-network.js` first, as the file has it; the landed fixture backend; no real `sandbox-exec`; per-test roots; no wall-clock sleep.

## 6. Versions

- **`sdk` 0.17.4 → 0.17.5, a patch** (as FIX.3 moved it: chain notes, FIX.3). No export moves: `run-disclosure.ts`, `composed-engine.ts`'s index and `engine-content.ts`'s adapter are internal; `src/index.ts` re-exports from `composed-engine.ts` only the types `LiveClient`, `LiveRunInputs`, `LiveRunLaunch`, `LiveRuns` (:73–78) and from `engine-content.ts` only `ExportDestination` (:80), none changed; `api/index.api.json` names no `OwningRun`, `DisclosureInputs` or `EngineDisclosures`. So `index.api.json` is unchanged, and `package.api.json` moves its version line (:4) only. `pnpm semver` sizes no change, and a recorded patch passes.
- **`reference-agent`'s peer range** `^0.17.0` (`packages/reference-agent/package.json:33`) holds 0.17.5, so by ADR-340 decision 11's rule it does not move; its `workspace:*` dev edge (:37) and the lockfile do not move. No other package depends on `sdk`.
- `kernel` 0.13.0, `contracts` 0.35.8, `ledger` 0.18.0, `budget` 0.4.1, `testkit` 0.11.0 and every other package stay.

## 7. Size, by file

Raw counts, then 3.4 and 2.9 times; source and cases apart.

| file | raw | at 3.4 | at 2.9 |
|---|---|---|---|
| `ce`: the list per scope 4, the serial index 6, the resolver input and its record scan 14, comments 6 | 30 | 102 | 87 |
| `rd`: the helper with its doc 28, `take` and `ending` 9, `DisclosureInputs` and type docs 5, module doc 5 | 47 | 160 | 136 |
| `ec`: the decide comment (:176), if it moves | 1 | 3 | 3 |
| `sdk`'s `package.json` | 1 | 3 | 3 |
| **source** | **79** | **268** | **229** |
| `engine-disclosure.test.ts`: the three stubs 15; the shared-scope fixture 32; L1 22; L1b 22; L2 40; L3 12; L4 12; L4b 15; L5 26; headers 8 | 204 | 694 | 592 |
| **cases** | **204** | **694** | **592** |
| **FIX.4** | **283** | **962** | **821** |

Re-priced at the re-anchor with L4b, about 15 raw (ruling 1 for FIX.4, point 6). At the measured rates, by file class (chain notes at 834d2407):

| rate | class | source (79 raw) | cases (204 raw) | FIX.4 |
|---|---|---|---|---|
| FIX.3's 2.3 (664 against 287 raw) | a fix in `sdk`'s engine source, its cases in `sdk`'s engine tests: **the closest, the one chosen** | 182 | 469 | **651** |
| case-heavy, 2.0 to 2.5, with the source at T98's 2.8 | cases in an existing test file | 221 | 408 to 510 | 629 to 731 |
| T97c.1's 2.5 (902 against about 360) | a census file and its cases | 198 | 510 | 708 |
| T98's 2.8 overall (1,580 against about 555) | new `testkit` source with its cases | 221 | 571 | 792 |
| T98a's 3.7 (1,128 against about 302) | mostly new example source, cases run in a child harness: does not fit | 292 | 755 | 1,047 |

No rate puts FIX.4 past the read budget of about 1,050, so no cut is named beyond the one below. T98a's 3.7, the highest, comes within about 3 lines of it.

**The checkpoint:** after the source but `package.json` (`ce`, `rd`, `ec`): about 78 raw, about 265 at 3.4 times. **Stop past about 289:** 1,050 × 265 / 962. That stop catches a source rate above about 3.7 times (289 / 78). **The named cut:** L1b's child form and L2's shared item, about 18 raw (61 at 3.4); D-T97c.1-3's verify is met without them, and each becomes a D-FIX.4-2 reading.

## 8. The PHASE LOG line

The `inserted` line (ledger lines § 3.2), in UTF-8 bytes with the newline excluded:
- **as written** at this re-anchor, with `<base>`, `<chainTip>` and the rounds filled and `<date>` left: 1,550;
- **filled,** with `<date>` as a UTC date: 1,554.

Both are under the 2 KiB (2,048) limit. Draft 1's line was 1,435 as written and 1,456 filled.

## 9. The validator

One run of `check-build-memory.sh` in tree mode, in the foreground, at 2026-12-12T08:21:06Z, with `TMPDIR`, `--json` and a `mktemp` shim, all in the scratch directory. It ran on a fresh `git archive` of 834d24071b2d944b98788890d68fb36ac7fedb13 (T98a's close), into which FIX.4's insert lines only were placed:
- the chain row, directly after T98a's landed row `99a` (line 254);
- the contract, in `docs/tickets/`;
- the Plan extensions line, at the section's end, after T98a's line;
- the CURRENT STATE edit (`nextTicket` FIX.4, `updatedAt`);
- the PHASE LOG `inserted` line, directly after T98a's `done` line;
- D-T97c.1-3's insert note, at the end of its status cell;
- D-FIX.4-1, after D-T98a-1.

`<date>` was the run's own stamp, 2026-12-12T08:21:06Z, with its UTC date in the reviews path and the PHASE LOG line. Not placed: the close's records (D-T97c.1-3's flip and D-FIX.4-2).

- **Result:** exit 0, **no violations**, 132 warnings.
- **Against `BUILD/tools/accepted-warnings.txt`** (131 lines, SHA256 `6cd7df26da584881cbaa58e36f7b07603edede90fb80555aa485f818df490fcc`):
  - all 131 accepted lines are present, T98a's REQ-KRN-223 line among them;
  - **one more, this insert's `reqindex` line:** `~ reqindex: ticket 099a_FIX.4__disclosure-owner-index.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, the line § 6 of the ledger lines adds;
  - no `nextTicket` line, and no other line.
- The copy was deleted after the run.

Draft 1's run, at 4aed7068 (2026-12-12T07:46:17Z), also exited 0 with no violations and 132 warnings. It placed no CURRENT STATE edit, so it read one `nextTicket` line, and it did not see T98a's accepted line.

## 10. The re-anchor at T98a's close (834d2407)

### 10.1 What T98a and its insert moved

`git diff 4aed7068 834d2407 --stat` lists 19 files, none under `packages/` (`-- packages` is empty):
- ADR-385 and its index line;
- `BUILD_INDEX.md`, `LEDGER.md`, T98a's run ledger and PR body, and its review record;
- the manifest (T98a's row and Plan extensions line), T98's contract (2 lines), T98a's contract, and `DEFERRALS.md` (D-T98-4 flipped; D-T97c.1-3 and D-T98a-1 opened);
- `examples/witnesses/s-hr1.ts` and `s-hr2.ts`, `tooling/graph/example-run.mjs`, and `tooling/test/standalone-witnesses.test.mjs` with its fixture.

So:
- **No anchor moved.** No `sdk`, `kernel`, `ledger`, `budget`, `contracts` or `evals` file changed, and no `sdk` test FIX.4 anchors. `sdk` is 0.17.4 (`package.json:3`, `api/package.api.json:4`), and `reference-agent`'s peer range is `^0.17.0` (:33).
- **Every file:line FIX.4 cites holds.** Review 1's new anchors were spot-read at 834d2407: `authority/src/identity.ts:1–14`; `eval-path.ts:381–389` and :398–406; `eg:21–23` and :139–147; `kc:96`; `ledger.ts:1057–1065` and :1066–1090; `sqlite.ts:453`; `memory.ts:128`; `engine-access.test.ts:277` and :350–360; `scoring.ts:215–222`; `runner.ts:80`; T94l.1's :193; and `engine-disclosure.test.ts:506`, :603 and :880.
- **The records moved:**
  - in the manifest, T98a's `99a` row is at line 254, T99's `100` row at 255, and the Plan extensions section ends at 3293 with T98a's line;
  - the LEDGER reads `nextTicket` T99, `lastCompleted` T98a, `chainTip` `stevenvitali/heniochos-spec1-t98a` and `updatedAt` 2026-12-12T08:02:05Z, and its PHASE LOG ends with T98a's `done` line (427);
  - in `DEFERRALS.md`, D-T97c.1-3 is at line 597 and D-T98a-1, the last row, at 598, with no `D-FIX.4-` id;
  - `docs/adr/` ends at ADR-385, so ADR-386 is next.
- **No unlanded contract** (rows 100 to 148, 51 files) names the disclosure registry, the owner index, a plaintext export, the owning run or `content/export`.
- **T98a as built** is what FIX.4 assumed: the same paths, ADR-385, and no version. Only its PR (#188) and its commits are new, and both are records.

### 10.2 D-T97c.1-3 as committed, against disclosure ruling 1, point 3

| part | point 3 | committed at 834d2407 | for FIX.4 |
|---|---|---|---|
| what | the defect as point 1 states it, with its file:line | point 1's defect, naming files and symbols (`owning`, `i.owning(scopes[0])`) where point 1 gives :493 and :292. It adds that a `ContentRef` names no run, the meter's `account_not_open`, and the `success` with no item | consistent with the contract's Goal; no change |
| found | T97c.1's census (op-t97c1-1), the diagnosis at 4a1dd46f | the same, with the route to FIX.4 before T101 | none |
| owner · trigger | FIX.4 · FIX.4 · the FIX.4 worker | the same, word for word | none |
| how to verify | FIX.4's cases show … or its ADR names what it leaves and why | the same, word for word | AC10 and § 5.3 of the ledger lines stand |
| compensating control | "until FIX.4 lands, T97c.1's census exports straight after its run, and no landed contract exports after another run's start in the same conversation" | "engineered: T97c.1's census runs its export straight after its run, and no landed contract exports after another run's start in the same conversation" | the contract (Notes, the consumers) and § 4 quoted point 3's words; they now quote the row's |
| status | opened at T98a's insert | `OPEN — 2026-12-12T07:12:41Z coordinator: opened at T98a's insert.` | the insert note and the close flip each take a full stamp |

### 10.3 The changes this re-anchor made

Lines are rev-2's. Kinds: **anchor** (a file:line or a commit), **name** (a quoted word or a label), **record** (a ruling, a figure or a ledger line). No change is substantive: no AC, case, mutant or path changed, and the rev-1 contract already held AC4's other-principal leg and M6b.

| file | lines | change | kind |
|---|---|---|---|
| contract | 17–20 | T98a landed (PR #188, a0f3e94d, 834d2407); the base re-anchored; the row's opening at 6daf681b, its verify clause point 3's | record |
| contract | 22 | "What happened": read at 4aed7068, unchanged at 834d2407 | anchor |
| contract | 44–46 | Load: review 1 and ruling 1 for FIX.4 with their SHA256s | record |
| contract | 65 | ADR-385: `[T98a]` dropped, "T98a's" | name |
| contract | 73 | Code: unchanged at 834d2407 | anchor |
| contract | 148 | the chain notes frozen at 834d2407, with their SHA256 | record |
| contract | 178 | Out of scope, `owners`: D-FIX.4-1 opened by ruling 1 for FIX.4, point 2 | record |
| contract | 312 | cross-cutting, no export crosses principals: AC4's other-principal leg and M6b named beside AC5 and M6 | name |
| contract | 344 | consumers: the compensating control quoted as committed | name |
| contract | 365 | the records at the insert: D-FIX.4-1, and the full stamp on D-T97c.1-3's note | record |
| contract | 374–375 | Ruled: by ruling 1 for FIX.4, points 1 to 7 | record |
| contract | 389 | anchors to re-confirm: unchanged at 834d2407 | anchor |
| contract | 408–423 | the size with AC4's other-principal leg (283 raw, 962, 821), the measured rates by class, the checkpoint's rest (205 raw) and stop (289) | record |
| contract | 424–435 | "Points for the coordinator" becomes "Settled by ruling 1 for FIX.4", points 2 to 7 | record |
| ledger lines | 7 | its history: review 1, ruling 1 for FIX.4, the re-anchor | record |
| ledger lines | 8 | its place: "ruling 1" named as ruling 1 on the disclosure observation | name |
| ledger lines | 15–18 | `<base>`, `<chainTip>` and the rounds filled (834d240, t98a, 1) | record |
| ledger lines | 21–25 | the date rule's rows: D-T97c.1-3 holds 2026-12-12, so its note and flip take full stamps; no other row | record |
| ledger lines | 31–34 | the rulings list: ruling 1 for FIX.4; the review record path in T98a's form | record |
| ledger lines | 38 | the chain row's place: after T98a's row (254), before T99's (255) | anchor |
| ledger lines | 41 | the chain row: "seven mutants" (M6b) | record |
| ledger lines | 44 | the Plan extensions place: after line 3293 | anchor |
| ledger lines | 47 | the Plan extensions line: the size, 1 round, ruling 1 for FIX.4, the re-anchor | record |
| ledger lines | 59 | CURRENT STATE: `chainTip` filled, confirmed at 834d2407 | record |
| ledger lines | 61 | the PHASE LOG place: after line 427 | anchor |
| ledger lines | 64 | the PHASE LOG line: base 834d240, ruling 1 for FIX.4, the size, 1 round, `chainTip` | record |
| ledger lines | 71 | § 4: rows 100 to 148 grepped at 834d2407 | anchor |
| ledger lines | 83 | § 5.1: the note's place (line 597) and its full stamp | record |
| ledger lines | 87–93 | § 5.2: D-FIX.4-1 opened by ruling 1 for FIX.4, its lower id, its place, its route | record |
| ledger lines | 125 | § 6: 131 lines with their SHA256; this line is 132 | record |
| ledger lines | 129–136 | § 7: "For the coordinator at FIX.4's re-anchor" becomes "Confirmed at FIX.4's re-anchor" | record |
| notes | 5 | the re-anchor's stamp, START and base | record |
| notes | 72 | § 2.1: `ledger.ts:1057–1065` and :1066–1090 (review 1, finding 8, as the contract has it) | anchor |
| notes | 92–94 | § 2.3: the no-indexed-run answer with no path; ruling 1 for FIX.4, point 4 | record |
| notes | 98–100 | § 2.4: the principal read optionally, refused by the resolver; ruling 1 for FIX.4, point 3, with L4b and M6b | record |
| notes | 106–108 | § 2.5: D-FIX.4-1 opened by ruling 1 for FIX.4, point 2; the C0 denial; its route | record |
| notes | 141 | § 4: T94l.1's :195 is :193 (review 1, finding 4) | anchor |
| notes | 149 | § 4: the compensating control quoted as committed | name |
| notes | 162–167 | § 5: L4b, L5 as AC5's six rows, the legs mapped to the ACs, M6 and M6b, as the rev-1 contract holds them | record |
| notes | 186–202 | § 7: the size with L4b, the measured rates by class, the checkpoint and its stop | record |
| notes | 204–232 | § 8 and § 9: the PHASE LOG bytes and the validator, at 834d2407 | record |
| notes | 234–end | § 10, this section | record |

**Counts:** 42 changes: 9 anchors, 5 names, 28 records, 0 substantive.

## 11. Ruling 2 for FIX.4 (the coordinator's, applied by script)

Ruling 2 for FIX.4 (`_coordinator/2026-12-12-FIX.4-ruling-2.txt`, SHA256 `6babbe70a2dcf8910cf99501a9481a2b86a6258040212f09fbcaa5bbd4696fc4`) routes D-FIX.4-1 for round 1 by configuration, from the read-only diagnosis `BUILD/returns/eval-owner-diag-1.md` (SHA256 `745955777c5bdadfb31a26cede677ebd97a6c2a384d6cc310b4b59836dbdff9c`). At C0 the composed eval's scoring runs carry the host identity's owner principal (ADR-313 decision 5's C0 reading), T100 and T101 take amendment notes at this insert, and REC.2 rules the two-principal form. The script `BUILD/inserts/FIX.4-apply-ruling-2.py` changed the row's unblocked-by, verify and compensating-control cells, § 4 (two notes), § 5.2's route paragraph, § 7's notes for the coordinator, T100, T101 and T107, the Plan extensions line's mention, and the contract's route, consumers and rulings lines. No AC, case, mutant or path of this ticket changed. Where this file's earlier sections say the route is the coordinator's before T101, read this section.
