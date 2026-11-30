# T94e drafter notes

Drafted by the T94e insert drafter (Claude Code, claude-opus-5-5, xhigh). There were four passes:
- the first draft, from 2026-11-29T21:26:44Z, reading a671c8a;
- revision 1 (§ 12), from 2026-11-29T23:31:39Z, reading e8b5a63;
- revision 2 (§ 13), from 2026-11-30T13:53:22Z, reading ea57d21, T94d's close;
- revision 3 (§ 14), from 2026-11-30T17:57:48Z, reading ea57d21.

Usage limits cut the first draft twice. Each resume re-checked the scratch directory. Every read was `git show`, `ls-tree` or `grep` from the main checkout. Nothing in the build worktree was read, and no git command ran in its checkout.

## 1. Inputs

The START file hashed `8e4d02a4…056e`. Every input of each pass was re-hashed before it was read, and each equalled the hash its message gave.

**The first draft:**
- T94's plan check and run-ledger plan;
- T94's rulings 1 and 2;
- T94c's rulings 0 and 1, draft, ledger lines and notes;
- T94b's draft and ledger lines;
- the T94a worker ruling 1 and T94b ruling 2;
- T94a's review 2;
- the operator decisions record (`0672cee0…584a`), hashed but not read.

**The update during the first draft.** T94b's insert, committed at e8b5a63 (`315cb4e7…885b`).

**Revision 1:** ruling 0 for T94e (`86864443…0498`), ruling 1 (`010f8b91…a3be6`) and review 1 (`329c2c86…c014e`).

**Revision 2:**
- ruling 2 for T94e, `7771168a…659b`;
- T94d's worker rulings 1 to 6, `9fb4e67b…c6cc`, `b2a90452…fc5d`, `5a5bb704…6ff0`, `ec44ad75…8210`, `e866378f…4f59` and `e9c51cb4…9c1f`;
- T94g's ruling 2 `a2e46b2d…9893`, T94h's ruling 0 `8729dbf5…7e8a`, T94i's ruling 0 `2c2f92db…7da`, T94m's ruling 0 `6b660430…2e2f` and T94l's ruling 1 `c9e0e9f3…d315`;
- T94d's review 2 `7247f4c7…c2a8`, T94g's review 1 `e96962c4…7b0b` and T94h's review 1 `e9743298…116b`;
- T94g's ledger lines (`9f55cc21…0c5ad`), § 8, for the spill revision's evidence.

**The landed text at ea57d21,** read with `git show`:
- T94c's and T94d's committed contracts;
- ADR-299 to ADR-303;
- the T94c and T94d run ledgers;
- DEFERRALS;
- the landed `sdk` modules.

The current files hashed `ca077227…7303`, `b12ce96c…7dc` and `2f702d8b…f99f` before revision 2, as the ruling gave them.

## 2. The questions START asks, answered from the code at ea57d21

### 2.1 Spend

- **The kernel's bound and tariff.** `KernelDeps.bound` (`kernel.ts:343–346`) and `tariff` (:347–348) are used at :1409, :874–877, :964–971 and :2199.
- **`default@1` enforces `cost_usd`** (`profiles.ts:32`). A run with no tariff is refused `tariff_bound_missing`, an existing `budget` code (`admission.ts:80–95`).
- **The tariff is a typed input** (ruling 0, point 3), because no part maps a price record to `TariffBound`. The bound is `model`'s estimate, labelled `conservative`.
- **The journal sink.** `createLedgerJournal` takes a sink over `transact`, conditioned on its head (ADR-152). The guard records before it accounts (`guard.ts:541–631, :1090–1101`), so D-T36-6's joint commit reads as met by the conditioned sink and the conserved cursor (ruling 0, point 2).
- **The validator's budget** (new in revision 2). ADR-301 decision 10 and ADR-302 decision 12 leave `ComposedRunSeams.validationBudget` (verify's `ValidationBudget`, `test-command.ts:132–143`) as this ticket's stand-in. So deliverable 1 binds it over the run's guard, for REQ-KRN-133's `validation` purpose.

### 2.2 The broker's per-run deps

| dep | where, by ruling 2's letters | evidence at ea57d21 |
|---|---|---|
| each run's `connectBroker` over the sidecar | T94e (T94c connects none; its admission reads the static `BROKER_ENFORCEMENT`) | T94c's contract :202; ADR-301 decisions 5 and 12; `client.ts:248` |
| `append`, `keyed`, `content` | T94e | `client.ts:151–170, :263–276` |
| `compileBindings` and `load` | T94e | `secrets.ts:128`; `client.ts:470–509` |
| `bind`, revision 2 | T94e | `client.ts:540–600` |
| `fingerprints` (compile and sandbox) | T94e | `client.ts:601–615`; `run-sandbox.ts:44–45`; `run-admission.ts:126–132` |
| the model placement's `load` and `mint` | T94e (`ComposedRunSeams.model.credentials`, "T94e") | `composed-run.ts:121`; `model-route.ts:34–46` |
| `credentials.direct` | T94e (REQ-SEC-440) | `secrets.ts:445–462` |
| the decider's deps | T94j, on T94d's `runDecisions` | ADR-303 decision 1; `client.ts:79–140` |
| a tool placement's `mint` and `revoke` | T94j | `client.ts:616–692` |
| the reflection revocation | T94j (point: no `reflection` cause) | `vocabulary.ts:251–258` |
| in-child `leases` and `estimate`, `renew`, `interrupt` | T94m | `broker.ts:136–162, :413–455`; ADR-302 decision 12 |
| `appended` (the restart) | T94f | `client.ts:167` |

**The order at admission.** The composition's own `createRun`, awaited before the loop (`kernel.ts:1025–1058`), commits the held client records after the header group. T94d's `runCalls` already wraps `createRun`'s writer and the meter, observe-only (`run-model.ts:140–157`; ADR-302 decision 7). The two wraps stack, and neither reorders producers. The run's producers gain `{ part: "egress" }` (`composed-run.ts:538`).

**What differs from the draft** (the coordinator's point 1). Landed `startComposedRun` builds the model route from minted credentials, and passes the route's handle as `KernelDeps.credentials`, before the kernel exists (`composed-run.ts:197–209, :534`). `buildModelRoute`'s client carries that handle on every call (`model-route.ts:105–106`). So the model `mint`, which commits after the header, cannot feed a route built before the header. The route and its handle must be resolved lazily inside the run, or the stop rule's `kernel` item fires. Per ruling 2, point 1, the draft records this rather than redesigning around it.

### 2.3 REQ-SEC-440

- **`operatorDirect`** is read from `AuthorityConfig.operator.direct`, bound at admission (ruling 0, point 4). `startComposedRun` passes `ComposedRunDeps.authority` and `identity` into `runAdmission` (ADR-301 decision 5; `composed-run.ts:128–137, :225–240`).
- **No handle is built.** The composition builds no `direct` handle; it admits a caller-given one.
- **The route's handle.** `buildModelRoute`'s client overrides each call's credentials with its own handle (`model-route.ts:105–106`), so the admitted handle is the one the route carries.

### 2.4 The record revisions

- **The custody report record:**
  - T94a's deliverable 4, with `contracts` a patch of 0.35 at 0.35.1;
  - `egress` 0.3.0 to 0.4.0;
  - registered after T94d's `markerRevisionSources` (`schemas.ts:212–274`).
- **The spill revision** (new, ruling 2, point 2):
  - `heniochos/effect-settled@1` has no `spill` (`sources/effects.ts:181–189`);
  - `EffectGate.settle` takes no binding (`contracts/src/run/effects.ts:195–199`);
  - T94d's seam refuses `spill_unrecorded` (`run-tools.ts:69–70, :99–157`; ADR-302 decision 3);
  - the form is `effect-settled@2` with an optional bounded `spill`, written by the gate through new exports only (ruling 1 for T94l, point 2), in `effect-dispatched@2`'s form (`sources/effects.ts:272–286`);
  - `bindingsOf` reads the site at either revision (`handles.ts:118–123`);
  - the T94d case it turns is `composed-tools.test.ts:317`, "edits with prepare's digest pair on its marker, creates with none, refuses an over-budget output at bind, and commits each call with the kernel's one decision", whose over-budget assertions are at :373–384.
- **The preview's home** (new, ruling 2, point 3):
  - the gate's `begin` already receives `EffectProposal.preview` (`sources/effects.ts:120`; `run-tools.ts:264–280`), but `effect-intended@1` has no member for it (:155–166);
  - the narrowest non-breaking form is `effect-intended@2`, with an optional `preview`, written at revision 2 by the gate's `begin` through an added revision export, as T94d's markers are (`drafts.ts:50`). Readers accept both revisions;
  - no `EffectGate` signature changes, because the proposal already carries the preview.

## 3. The estimate (revision 2)

Raw, formatted code with tests, at ea57d21:

| item | raw |
|---|---|
| the meter and guard (D-T36-6, D-T77a-1) | ~255 |
| the validator's budget admission | ~50 |
| the bound and the tariff | ~115 |
| each run's broker and its admission deps | ~300 |
| the admission order, the model placement's `load` and `mint`, the `createRun` wrap and the wraps' composition test | ~90 |
| the custody report record (T94a's deliverable 4 and AC4): `contracts` ~80, `kind-fields.json` ~5, `egress` ~165, the SQLite record test ~160 | ~410 |
| revision 2 on every composed run, with the census case | ~80 |
| the spill revision: `contracts` ~35, `effects` ~95 with tests, `sdk` ~25 with its case ~60 | ~210 |
| the preview's durable home: `contracts` ~15, `effects` ~65 with tests, the `sdk` case ~30 | ~110 |
| the credential handle (cut 2) | ~90 |
| the composed REQ-SEC-521 check (cut 1) | ~80 |
| the fingerprint refusal | ~60 |
| the seam members' removal, the re-exports and the support for the replaced stand-ins | ~60 |
| the scan | ~15 |
| `compileDefinition`'s option | ~10 |
| the registration and the other `kind-fields.json` entries | ~5 |
| **total** | **~1,940 (1,700–2,200)** |

**How the total grew:**
- revision 1's ~1,445;
- the spill revision ~210 and the preview's home ~110;
- the validator's budget ~50 and each run's broker connection ~45, which T94c's landing left here;
- the wraps' composition ~25, the fingerprints' admission pass ~10 and the stand-ins' support ~40.

**The overruns.** T94c landed about 2,627 against its contract's ~1,765, and T94d about 3,250 against ~1,735 (chain notes, T94c and T94d).

**The proposal** (ruling 2, point 7): the centre is over the read budget, so take both plan-check cuts now, to T94n:
- the composed REQ-SEC-521 check, about 80;
- the credential handle, about 90, with its operator-named `direct` run, the zero-binding composed case.

That leaves ~1,770, at the read budget, the position T94c's contract held at about 1,765. T94a AC4's zero-binding record over the real store stays here. A third cut stays ready: D-T61-4's composed case with the validator's budget, about 85, to T94n.

## 4. The cut and the routing (rulings 0 and 2)

- **Ruling 0, point 1, took the broker's run-time gates out** (about 455). By ruling 2's letter map:
  - T94j holds the decider, a tool placement's `mint` and `revoke`, the reflection revocation, the egress ask and the approval flows;
  - T94m holds the lease gate.
- **D-T70-8's decider-path clause** is T94l's (ruling 0 for T94h, point 7).
- **D-T82-4's `PlacementCredentials` clause** is T94k's (ruling 0 for T94g, point 5). So revision 1's § 6.4 note is dropped.
- **The closes,** REQ-DX-110 with its leg row and D-T94-1, are T94n's (ruling 0 for T94m).
- **The plan-check cuts** go to T94n, because neither needs T94j's gates (ruling 2, point 6).

## 5. Requirement-index form

**Form A.** The index keeps REQ-DX-110 at T94. T94e lists only REQ-DX-110 in `## Requirement IDs`, so its one warning is:

```
~ reqindex: ticket 095e_T94e__spend-and-secret-bindings.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'
```

These ids are bound here but not stamped: REQ-SEC-440 and REQ-SEC-447 (T60), REQ-SEC-521 (T59), REQ-KRN-114 (T64), REQ-KRN-134 (T77a) and REQ-OBS-306 (T36).

## 6. The row-by-row binding table

Each row was re-read at ea57d21. The `DEFERRALS.md` line numbers there are unchanged for every row below.

| row | what it asks (short) | the seam | evidence at ea57d21 | where |
|---|---|---|---|---|
| D-T36-6 (:182) | the composition's sink over `transact` on the accounting stream, conditioned; the joint commit; the history on a takeover | `createLedgerJournal`; the meter as `env.budget` | `journal.ts:195–324`; `ledger-journal.test.ts:107–130, :239–268`; `guard.ts:541–631, :1090–1101` | T94e (no flip on the reading alone); T94f (the history) |
| D-T77a-1 (:390) | `warnFraction` 0.8; the funding; `ResumeBinding.usage` | `GuardFactory`; `BudgetMeterConfig.allocation` | `guard.ts:102, :193–215, :1034–1060`; `kernel.ts:299–307` | T94e; T94f (the usage) |
| the validator's budget (ADR-301 decision 10) | the validator's attempt admitted against the run's account | `ComposedRunSeams.validationBudget` | `test-command.ts:132–143, :420`; `composed-run.ts:110–127` | T94e |
| bound and tariff | the request's admission bound and the tariff | `ComposedRunSeams.bound`, `tariff` | `kernel.ts:343–348, :874–877, :964–971, :1409`; `pricing.ts:448–463`; `admission.ts:200–208` | T94e (the tariff a typed input) |
| D-T59-5 (:298), admission clauses | each run's broker, `append`, `keyed`, `content`, `compileBindings`, `load`, `bind`, `fingerprints`, the model placement's `mint` | `connectBroker`; `ComposedRunSeams.model.credentials`; the composition's `createRun` | `client.ts:151–234, :470–680`; `kernel.ts:1025–1058`; `composed-run.ts:197–209, :534`; T94c's contract :202 | T94e |
| D-T59-5, run-time clauses | the decider, a tool placement's `mint` and `revoke`, the reflection revocation; the lease gate | `BrokerClientDeps.decider`, `renew`, `interrupt`; the in-child `BrokerDeps` | ADR-297 decision 9; ADR-302 decision 12 | T94j; T94m |
| D-T59-5, the restart | `appended`, repeating the model placement's `load` and `mint` | `BrokerClientDeps.appended` | `client.ts:167` | T94f |
| D-T32-5 (:161) | the custody report record and revision 2 on every run | egress's `bind` with the report seam | T94a's contract :266–297, :457–465; ADR-297 decision 11 | T94e, whole |
| D-T32-4 (:160) | where each run's custody record lives, for T121 | — | T94a's run ledger | T94e (note) |
| D-T69-5 (:346), settle clause | the spill binding committed with the call's settle | `effects.effect.settled` revision 2; the gate's settle exports | `handles.ts:104–123`; `sources/effects.ts:181–189`; `run/effects.ts:195–199`; `dispatch.ts:83–98, :238–241`; ADR-302 decision 3 | T94e; T94g (the later request); T94f (the re-executed edit) |
| D-T68-5 (:341), preview clause | a permitted call's preview, durable | `effects.effect.intended` revision 2 | `sources/effects.ts:120, :155–166`; `run-tools.ts:264–280`; ADR-302 decision 10 | T94e |
| REQ-SEC-440 | `admitCredentialHandle` with `operatorDirect` | `buildModelRoute`; `KernelDeps.credentials` | `secrets.ts:445–462`; `admit.ts:81–104, :435–441, :539`; `model-route.ts:76–108` | T94e (cut 2, proposed to T94n) |
| REQ-SEC-521 (composed) | re-check the placement table over the running composition | `AUTHORITY_PLACEMENTS` | ADR-297 decision 10 | T94e (cut 1, proposed to T94n) |
| D-T61-4 (:305), fingerprint clause | a bound secret refused by its fingerprint | `RunSandboxRequest.fingerprints`; `spawnGuard` | `run-sandbox.ts:44–45`; `run-admission.ts:126–132`; `sandbox.ts:102, :461–482` | T94e |
| D-T70-8 (:355), decider-path clause | `checkSecretUse` from the egress decider's path | the egress decider | the row | T94l |
| D-T82-4 (:420), `PlacementCredentials` | an MCP placement's credentials | a tool placement's `mint` | the row | T94k |
| D-T94-1 (:502) | the split's moved items | — | the row and its notes of 2026-11-30 | T94e (note); its close T94n |

## 7. The size by file (revision 2, the whole scope; § 14 gives revision 3's)

| file or area | raw |
|---|---|
| `contracts`: the custody report's two sources ~80, the spill revision and its settle export ~35, the intent revision ~15, the registration ~6 | ~136 |
| `tooling/registry/kind-fields.json` | ~8 |
| `egress`, with tests | ~70 + 95 |
| `effects`: the gate writing both revisions through new exports, with its readers; with tests | ~70 + 90 |
| `sdk` `src/defaults/`, ~480: | |
| · the meter and guard ~105, the validator's budget ~20, the bound and tariff ~45 | |
| · the per-run broker and its admission deps ~140, the admission order and the `createRun` wrap ~45 | |
| · the every-run bind ~25, the spill seam's store and bind ~25 | |
| · the credential handle ~30, the fingerprints ~25, the seam members' removal ~10, the re-exports ~10 | |
| `sdk` tests, ~990: | |
| · the meter and guard ~150, the validator's budget ~30, the bound and tariff ~70 | |
| · the broker deps with the connection ~160, the admission order and the wraps' composition ~45 | |
| · the custody record ~160, the every-run binding and the census case ~55 | |
| · the spill case ~60, the preview read back ~30 | |
| · the credential handle ~60, REQ-SEC-521 ~80, the fingerprint refusal ~35 | |
| · the scan ~15, the support for the replaced stand-ins ~40 | |
| **total** | **~1,940; ~1,770 with both cuts taken** |

The custody record's 410 is `contracts` 80, `kind-fields.json` 5, `egress` 165 and the SQLite record test 160, the same figure as § 3.

## 8. Amendment notes

**The grep.** Every contract from row 96 on, at ea57d21, was searched for `T94`. It finds T95 to T100, T103, T104 and T111:
- T95 (5.1), T97 (5.2) and T104 (5.3) take notes;
- T96, T98, T99, T100, T103 and T111 take none, for the reasons ledger-lines § 5 gives.

**The committed T94 inserts:**
- **T94, T94a and T94b** take the gates' move (5.4 to 5.6), with ruling 2's letters: T94j's and T94m's clauses, and T94n's closes.
- **T94d** takes 5.7, which names its spill case and its preview.
- **T94c**'s committed lines (:162, :328, :356) are listed for the coordinator in § 8. Notes on another insert's routing are not this drafter's to write.

## 9. The validator dry run, and the lengths

**The PHASE LOG line (ledger-lines § 3)** was 1,687 bytes as written at revision 2, and 1,688 filled with a day date and "three". Revision 3's figures are in § 14. The base and chainTip are already filled. Every figure is under 2,048.

**Earlier runs:**
- the first draft: two runs on `git archive a671c8a` copies with stub rows 95b to 95d, each 0 violations and 54 warnings, the baseline's 49 plus five expected;
- revision 1: one run on an e8b5a63 copy with stub rows 95c and 95d, 0 violations and 54 warnings, the baseline's 50 plus four expected.

**Revision 2's run.** Two runs went in the foreground, one at a time, each on its own `git archive ea57d21` copy made with `mktemp -d "<scratch>/X.XXXXXX"`. Each had its own `TMPDIR` and `--json` inside it, and was deleted after. Free disk was 15 GiB. An earlier baseline at 14:09Z was cut by the usage limit before the drafts' run, so both were re-run.
- **The baseline** (17:54:28Z to 17:55:04Z) gave no violations and 52 warnings.
- **The drafts' copy** (17:55:11Z to 17:55:45Z) gave no violations and 53 warnings: the baseline's 52 plus exactly one, `~ reqindex: ticket 095e_T94e__spend-and-secret-bindings.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, ledger-lines § 7's line.
- **What the drafts' copy held:** this contract, row 95e after row 95d, § 2's line, § 3's line in day form, § 4's edit (`nextTicket` T95 to T94e), § 5's seven notes and § 6's three notes. No stub rows were needed.
- **The nextTicket warning** from the earlier runs does not fire: T94e is the lowest unlanded row at ea57d21.
- **The grammar:** `095e` is accepted after rows 95a to 95d, all committed.

## 10. Points for the coordinator

Ruling 3 for T94e settled revision 2's points:
- the lazy route and handle (point 2);
- both cuts taken, to T94n (point 1);
- the reflection cause carried into T94j's review round 2 (point 3).

Revision 3 has no new point. § 14 gives what the third cut would leave.

## 11. Judgement calls

- **The moved deliverables keep their text** (ruling 3 for T94e, point 1): deliverables 8 and 9, AC8 and AC9, and deliverable 5's zero-binding composed case, each marked "Moved to T94n", as T94c's AC5 and AC8 read.
- **`content`, `keyed` and `append`** stay in T94e, because `bind` and `connectBroker` need them at admission.
- **The preview's form** is the intent's revision, not a new kind or a sidecar record. The gate's `begin` already receives the preview, so no seam changes.
- **D-T61-4's fingerprint refusal** runs in `sdk`'s suite, because `spawnGuard` is the sandbox core's guard.

## 12. Revision 1 (ruling 1 for T94e)

Applied review 1's ten findings and ruling 0, reading at e8b5a63:
- the T94j order, with D-T70-8's and D-T82-4's clauses;
- the model placement's `mint`;
- the admission order;
- `bindings: []` through the operator-named `direct` run;
- T94b's cuts dropped;
- ruling 0's lines;
- two citations;
- three routing gaps;
- the size;
- T94c's collisions, for the coordinator.

No point went unapplied.

## 13. Revision 2 (ruling 2 for T94e)

Revised from 2026-11-30T13:53:22Z, reading at ea57d21. Each of ruling 2's eight points:

1. **The reading point and the landed names.** Every code citation was re-confirmed at ea57d21. The moved ones are listed below. Each "by the name T94c's (or T94d's) ADR gives" became the landed name with its ADR decision: `startComposedRun`, `ComposedRunSeams`, `runAdmission`, `runCalls`, `runDecisions`, `buildModelRoute`, `buildRunSandbox` and `RunSandboxRequest.fingerprints`, and the stand-in lists of ADR-301 decision 12 and ADR-302 decision 12. The landed differences are recorded as points, not designed around:
   - the route built before the kernel (point 1, § 10);
   - T94c's admission connecting no broker, so the per-run connection is this ticket's;
   - the validator's budget stand-in that names this ticket.
2. **The spill revision** is deliverable 6, with T94d's case at `composed-tools.test.ts:317` named and its assertions (:373–384) turned. The seam allows exactly that change. It registers after `markerRevisionSources` and after deliverable 4's sources.
3. **The preview's home** is deliverable 7, `effect-intended@2`, with the stop for the operator if only a breaking form holds. D-T68-5 takes the note.
4. **The wraps compose.** Deliverable 3 takes the composition case and its mutant, and the stop rule its item.
5. **The routing.** It follows ruling 2's letter map throughout the three files:
   - T94g's review 1 lines in the ledger lines (L105, L115, L133, L152, L159, L166, L168) are rewritten;
   - T94h's review 1 lines are rewritten;
   - D-T70-8's clause reads T94l, D-T82-4's T94k, and § 6.4 is dropped;
   - the closes read T94n.
6. **The plan-check cuts** go to T94n, neither needing T94j's gates (the contract's Notes; ledger-lines § 8).
7. **The size.** About 1,940 by file. Over the read budget, so the proposal is both cuts now, to about 1,770, with a third cut ready (§ 3).
8. **This section.**

**The citations that moved** (a671c8a or e8b5a63 to ea57d21):
- `kernel/src/kernel.ts`:
  - `REQUIRED_SEAMS` :241 to :242;
  - `GuardFactory` :298–306 to :299–307;
  - `KernelDeps` :323–362 to :324–365;
  - `guard` :327 to :328;
  - `bound` :342–345 to :343–346;
  - `tariff` :346–347 to :347–348;
  - `credentials` :348 to :349, with `capture` new at :350–351;
  - the unpriced refusal :871–874 and :961–968 to :874–877 and :964–971;
  - `createRun` :1025–1055 to :1025–1058;
  - `guardOf` :1068–1074 to :1071–1077;
  - the model step :1368, :1406 and :1425 to :1371, :1409 and :1428;
  - the tariff on resume :2196 to :2199;
  - the run handle :2766–2782 to :2772–2788.
- `kernel/src/assembly.ts`: `ledgerOf` :36–58 to :36–65, with T94c's precedence; `createKernelFromAssembly` :61–105 to :68–112.
- `contracts/src/schemas.ts`: `schemaSources` :204–264 to :212–274, ending with `sandboxRecordSources` and `markerRevisionSources`.
- `sandbox/src/sandbox.ts`: the guard's check :459–480 to :461–482. The `guard` member is at :102.
- `tooling/registry/kind-fields.json`: `secrets.bindings.bound` :89 to :91.
- **No longer cited:** T94b's contract's AC5 conditional cut (:526), since T94b took no cut; T94c's "decision point" (now T94d's `runDecisions`, ADR-303); and "by the name T94b's/T94c's/T94d's ADR gives" (now landed names).
- **Unchanged at ea57d21**, re-confirmed:
  - `budget`, `egress`, `ledger`, `keystore`, `authority` and `compose`'s cited sources;
  - `model/src/pricing.ts`;
  - `verify`, `tools`, `context` and `contracts/src/run/effects.ts`;
  - `sandbox/src/macos/backend.ts`'s and `environment.ts`'s cited lines;
  - `sdk/src/defaults/assembly.ts` and `coding.ts`.

**Points I could not apply:** none. The route's order (§ 10, point 1) is recorded for the coordinator as ruling 2, point 1, asks.

## 14. Revision 3 (ruling 3 for T94e)

Revised from 2026-11-30T17:57:48Z, reading at ea57d21.
- **The ruling's hash.** The coordinator's first message gave a placeholder for its SHA256. I hashed the file (`e3fbafeb…96c7`) and did not read it until the coordinator's correction gave that same value.
- **The inputs.** The three files hashed `a468d6f9…c86d`, `f3c5fe4b…552c` and `341a12db…a1e0` before this pass, as the ruling names them.

Each of ruling 3's six points:
1. **Both cuts are taken, to T94n:**
   - deliverables 8 and 9 and AC8 and AC9 keep their text, marked "Moved to T94n";
   - deliverable 5's zero-binding composed case and its mutant are marked moved with deliverable 8, and AC4's record-level zero-binding case stays;
   - Goal, Load, the seam, the stop rule, the records, Out of scope and the Notes say so;
   - D-T59-5's note in the contract (deliverable 13) and in ledger-lines § 6.2 names T94n for `credentials.direct` and the composed REQ-SEC-521 check, and § 6.1 for REQ-SEC-440's and REQ-SEC-521's composed bindings;
   - the notes 5.1 and 5.3 to 5.6 name T94n for them;
   - the chain row, § 2 and § 3 drop them;
   - § 8's note for T94n's drafter carries both, firm, with their sizes;
   - the ADR's planned decisions (AC14) name the move;
   - the third cut is named the worker's plan-check cut in the Notes.
2. **The model route's handle is lazy.** I checked the ruling's reading at ea57d21:
   - the kernel reads `credentials` only at `kernel.ts:1371` and :1428;
   - `createKernelFromAssembly` spreads the deps by reference (`assembly.ts:99–103`);
   - the route's client carries its own handle (`model-route.ts:106`);
   - `runCalls` reads the client and the base URL through closures (`composed-run.ts:191–200`).

   Deliverable 3 now states:
   - **The form.** One handle object is made before the kernel. The route is built inside `createRun` after the model `mint`. The run's `env.model` delegates to the route's client once built, since `kernel.start` takes it before the header. An early read throws a programming error. There is no `kernel` change.
   - **The tests:** the minted base URL and placeholder on the first model call; a late `bind` refusal with no model call and no resolved handle; T94d's `identify` and content cases still passing.
   - **The seam member.** `ComposedRunSeams.model.credentials` is removed: every landed composed case mints through the test broker (`composed-support.ts:315–410`). It is an `sdk` pre-1.0 major, 0.3.0 to 0.4.0, the coordinator's. The cases it touches are `composed-support.ts`'s `modelPlacement`, `seamsFor` and `runScripted`, `composed-admission.test.ts:90`, `composed-run.test.ts:57` and the real-backend harness through the support.

   The Notes' open point 1 is dropped, and AC14 lists the form as a planned decision.
3. **The reflection cause** is the coordinator's to carry into T94j. I edited no T94j file.
4. **The landed differences are accepted** (the per-run broker connection; `validationBudget` in deliverable 1). No change was needed.
5. **The size.** About 1,840 raw (1,610–2,090). That is still over the read budget, so the worker's plan-check cut (the fingerprint case with the validator's budget, about 85) would leave about 1,755.

   | file or area | raw |
   |---|---|
   | `contracts` | ~136 |
   | `kind-fields.json` | ~8 |
   | `egress`, with tests | ~70 + 95 |
   | `effects`, with tests | ~70 + 90 |
   | `sdk` `src/defaults/`: revision 2's 480, less the credential handle's 30, plus the lazy route and handle's 20 | ~470 |
   | `sdk` tests: revision 2's 990, less the credential handle's 60 and REQ-SEC-521's 80, plus the lazy route's cases 35 and the support for the removed seam member 25, and less the moved zero-binding case's 10 | ~900 |
   | **total** | **~1,840** |
   | moved to T94n | ~170 (REQ-SEC-521 ~80, the credential handle ~90) |

6. **This section.**

**The PHASE LOG line** is 1,757 bytes as written, and 1,758 filled with a day date and "three".

**The validator.** One run went in the foreground, from 2026-11-30T18:03:17Z to 18:03:53Z, on a `git archive ea57d21` copy made with `mktemp -d "<scratch>/X.XXXXXX"`, with its own `TMPDIR` and `--json` inside it. Free disk was 15 GiB, and the copy was deleted after.
- **What it held:** this contract, row 95e after row 95d, § 2's line, § 3's line in day form, § 4's edit, § 5's seven notes and § 6's three notes. No stub rows were needed.
- **The result:** no violations and 53 warnings. That is revision 2's ea57d21 baseline of 52, plus exactly one: `~ reqindex: ticket 095e_T94e__spend-and-secret-bindings.md stamps REQ-DX-110 but the manifest index assigns it to 'T94'`, ledger-lines § 7's line. The reqindex lines for 095a to 095d are the baseline's accepted ones.
- **The grammar:** `095e` is accepted after rows 95a to 95d.

**Points I could not apply:** none.
