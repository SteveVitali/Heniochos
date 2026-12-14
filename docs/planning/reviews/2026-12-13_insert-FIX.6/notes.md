# FIX.6 — drafter's notes

Read at 5108afc2 (T99a's close), one file at a time, through `git show 5108afc2:<path>`. Evidence classes: [code] read in source at 5108afc2; [rec] read in a committed record; [inf] inferred, not observed. `[T99b]` marks a fact taken from T99b's rev-4 contract (`docs/planning/work/BUILD/inserts/T99-split/rev-4/T99b/100c_T99b__cold-start-and-memory.md`, SHA256 bff4f72657189bafe6891b5b8af07e6a4d57a4ab959f82f54807218136a299d7), read for its place and ADR number only.

## 1. The evidence at 5108afc2

- **`request`** (`packages/sdk/src/defaults/run-flow.ts:512–564`) [code]: for each held chunk, `segmentFact` gives its fact (the once-bound value for `keyOf`, a fresh `model-output` or `compaction` derivation, a rebind seed, or a new root); distinct facts collect in `inputs`. While `joined.length + (latest ? 1 : 0) > FLOW_LIMITS.inputs`, they compose through `retained-state` derivations of 32 (:537–553). Then `facts.context(joined, body, latest ? { prior: latest } : {})`; on success `latest`, `byCall` and `covered` move (:554–559). `covered.inputs` is the composed list.
- **The label** [code]: `createFlowFacts.context` joins `[...inputs, prior]` by `joinFlowLabels` (`packages/authority/src/flow.ts:414–420`), seals it, and commits the record with `inputs: inputs.map((f) => f.labeled)` and `prior` (:424–431). `joinFlowLabels` (`packages/contracts/src/authority/labels.ts:50–70`): integrity the worst of endorsed, untrusted, unknown; readers `unknown` if any is, else the canonical union of policies; coverage opaque if any; sources the canonical union. It is commutative, associative and idempotent, so equal input sets give equal labels, byte for byte once sealed.
- **The bound** [code]: `checkInputs` refuses 0 or more than 32 inputs `bounds_exceeded` (`flow.ts:297–300`), counting `prior` for a context (:415). `flow-context-bound@1` requires `inputs` with `minItems` 1 (`packages/contracts/src/sources/flow.ts:201`); `validateDraft` (`packages/ledger/src/append.ts`) checks the envelope, content slots, size and canonical form, never the payload against the kind's schema, so an empty `inputs` would commit [code].
- **The call site** [code]: `RunContextPlane.bind(call, attempt, body)` covers each call and attempt once (`run-context.ts:304–324`); `composed-run.ts:1761` wires `flow.request`; `finish` calls `flow.rebind()` (:1978) before the resumed drive. The kernel awaits the recorder's `requested`, flow commits included, before it pulls again (`packages/kernel/src/kernel.ts:1418–1425`; ADR-326, Consequences). So requests of one run never overlap.
- **The growth** [rec]: T99a's record, 4,614 records in 4,407 groups a 200-step run, per-step overhead about 85 + 2.60k + 0.0308k² ms by the diagnosis's fit (RMS 8.9 ms); the diagnosis's m ≈ 2k + c segment facts a request, ⌈m/32⌉ derivations of about 19 KB each (`BUILD/returns/nft1-diag-1.md` § 2). By that reading a 200-step run commits about 1,400 `retained-state` derivations [inf].

## 2. The form, "already joined" and the alternatives

### 2.1 The form (option A)

- One set of joined facts per run flow. After the segment loop, `prior` = `latest` once. `fresh` = the request's distinct segment facts not in the set, in segment order. If `fresh` is empty, the context names `[inputs[0]]` (its first segment fact). The composition loop runs over that list with `prior` counted. Only on `made.ok` are `fresh`'s facts added to the set, then `latest`, `byCall` and `covered` (with `prior`) move as before.
- About 14 changed lines in `request`, 3 for the set, 2 for `CoveredRequest.prior`, and docs.

### 2.2 "Already joined", exactly

A fact F is already joined for a request R when F is a segment fact (compared by object identity) that was in the new list of a covered request of the same run flow whose `flow.context.bound` committed before R. Equivalently, F is a segment of an earlier covered request of that run flow, since every committed request joins all of its segments that were not already joined.

| Situation | What happens | Why the label is the full join |
|---|---|---|
| Same segment, later request | Same key, same fact (`bound`), excluded | Its label entered an earlier context, which `prior` carries |
| Redaction | The placeholder's rendering is a new chunk digest (ADR-326 decision 3), so a new key and a new fact, joined; the old fact is no segment now | The old fact's label stays in the chain through `prior`, as at 5108afc2 |
| Compaction | The summary is a new `compaction` derivation from `latest`, joined | Same |
| Refused request (segment, derivation or context) | Nothing marked; facts bound for it stay in `bound` and are joined next time | The set holds only facts behind a committed context |
| Uncovered request (no flow input; already covered) | `request` is not called | No change |
| A retry over the same chunks (ADR-355 decision 4: its own flow fact) | Nothing new; names its first fact again | Idempotent join |
| Resume (T94n.1's rebind) | A new run flow, so an empty set; its first request joins all of its facts with the rebound `prior`; later requests only new ones | Re-joining is idempotent; the rebind is unchanged |
| A segment from before the restart | The rebind's seeded fact (`seedOf`), a recovered fact; joined at the first request | Same object the rebound contexts were derived over |

Why one set suffices (no per-context set, no check against `prior`): `latest` moves only by a committed request or by the rebind, which runs once before a run flow's first request (`composed-run.ts:1978`; ADR-336), and requests never overlap (§ 1). So every fact in the set is behind the `prior` the next request takes [code]. A guard against another `prior` would have no reachable state and no killing case.

### 2.3 The alternatives

- **Option B, the whole-run reads** (`packages/ledger/src/sqlite.ts:673–712`, applied before `kinds`; `context`'s requests): the diagnosis's second cause. It moves the `ledger` and `context` API reports and is larger. REC.2 (ruling 1, point 3).
- **Option C, group batching:** fewer fsyncs, but it changes the durable-before-return contracts and `createFlowFacts` (ADR-326's alternative, "One commit group for a request's new segments: needs an `authority` change"), and one `fullfsync` group still exceeds 5 ms. REC.2.
- **A's variants not taken:**
  - *the joined set kept on the ledger* (a record or a field): a `contracts` change;
  - *a set rebuilt by the rebind*: label-correct (the rebound contexts are derived over the seeded, recovered facts), but a second rebind-time structure to save one composition per resume, while the rebind recommits every flow record (ADR-336 decision 7) [code];
  - *`prior` alone as a request's input when nothing is new*: the record would lose its `prior` field, which the landed prior-chain check (`composed-flow.test.ts:148–156`) and the rebind's `callAt` read;
  - *an empty `inputs` with `prior`*: commits (the ledger does not check the schema), but breaks `flow-context-bound@1`'s `minItems` 1;
  - *comparing by label digest instead of identity*: two facts with one label would be merged, which changes nothing in the label but is not the definition the ruling names (by fact identity).

## 3. The consumers of `flow.derivation.recorded` and `flow.context.bound` at 5108afc2

Searched: `packages/*/src` for the kinds and `FLOW_KINDS`; `sdk`, `reference-agent` and `tooling` tests for `retained-state`, `flow.derivation.recorded`, `flow.context.bound`, `FLOW_LIMITS` and `requests()`.

| Reader | What it reads | After FIX.6 |
|---|---|---|
| `authority`'s `flow.ts` (writer; `kinds.ts:73–84` registers the schemas) | builds the records | unchanged |
| `tooling/registry/kind-fields.json:48–50` | content slots `content`, `label`; basis text citing S5:132 | unchanged; the record is still a context over its named inputs and `prior` |
| `sdk`'s `RunFlow.rebind` (`run-flow.ts:392–511`) | every flow record in order; `inputs` and `prior` by label digest; derives each again | generic: a context naming fewer inputs rebinds to the same label; fewer derivations to rebind |
| `sdk`'s `check` and `requestCheck` → `checkSecretUse` (`authority/src/secret.ts`) | the fact's authenticity and its label's currency | label unchanged, so the verdict is unchanged |
| `sdk`'s `run-disclosure.ts:140–200` (`capturingRun`) | every record's referenced digests | fewer intermediate labels referenced; no captured item's coverage moves |
| the run context plane, the kernel folds | ignore flow kinds | fewer bytes only |
| `sdk`'s `test/census.ts` oracles | no flow record | unchanged |
| T97c.1's secret census, the byte scans | every record and table | fewer records; still clean |
| `sdk` tests (§ 4.2) | counts and orders of contexts; `prior`; segments; `[32, 8]` | all unchanged but `composed-flow.test.ts:126` |
| LV-01 at T101 (D-T70-2's how-to-verify) | "each model context's `flow.context.bound` joins … with every source edge" | true of the label; the segments behind a context are read through `prior` (T101's note) |

None relies on direct citation in a way that cannot follow the `prior` chain, so FIX.6 is not blocked.

## 4. The cases, the landed assertions and the mutants

### 4.1 The cases (new file `packages/sdk/test/composed-flow-fanin.test.ts`)

- **AC1, growth:** 41 requests; no `retained-state`; each context names exactly its new facts; groups and inputs over steps 31–40 at most those over 2–11; full join. At 5108afc2 a request holds 32 facts by about step 12 (m ≈ 2k + 9 [inf]), and about 79 by step 35 (three derivations), so the first three legs fail.
- **AC2, `fullJoin`:** both ways, every request. It passes at 5108afc2 (the labels are the invariant); M2 kills it.
- **AC3, redaction:** `redactFirst` at the second request; the third names its new facts only, among them the placeholder's.
- **AC4, resume:** the landed resume case's form with `resumeAsking`'s new `build`; the first resumed request re-joins all, the second names only new ones.
- **AC5, direct drive:** requests 91 to 94 in `k.before` (new A; A again; A and new B refused at the context by a seal that refuses multi-source labels; A and B again). Request 94 names exactly B.
- **AC6, compaction:** the landed flow-cover case (it runs the summariser at `windowed(30_000)`), :126 relaxed to the chain and `fullJoin` added.

### 4.2 The landed assertions that read the changed path or count flow records

| File:line | Reads | At 5108afc2 → after |
|---|---|---|
| `composed-flow.test.ts:58` | the three kinds present | a 2-request run still commits a `model-output` derivation → unchanged |
| `composed-flow.test.ts:107–118` | contexts before each request, its body | unchanged |
| `composed-flow.test.ts:126` | each segment's fact among its context's inputs | **changes** (AC6): a later request names only new facts |
| `composed-flow.test.ts:127–147` | one fact per key; facts = roots and non-`retained-state` derivations | unchanged |
| `composed-flow.test.ts:148–156` | each context's `prior` the one before | unchanged |
| `composed-flow.test.ts:218` | `retained-state` inputs `[32, 8]` | **unchanged**: its injected request binds 40 facts new to the run (refs 9000–9039), so 40 + `prior` still compose [32, 8], and :219–228's digests hold |
| `composed-flow.test.ts:272–280` | the rebound prior; the first turn's derivation | unchanged (the rebind is unchanged) |
| `composed-flow.test.ts:318`, `:345` | no probe from public input; no context on refusal | unchanged |
| `composed-rebind.test.ts:86–146` | the rebind's twin records mirror each record's inputs and prior | generic, unchanged |
| `composed-scan.test.ts:102–104` | contexts count = requests count | unchanged |
| `composed-model.test.ts:115`, `composed-recorded-request.test.ts:71–73`, `request-check-support.ts:30, :44` | the last context before a record | unchanged |
| `composed-secret-use.test.ts:251, :347` | `requests()[0].fact` | unchanged |
| `run-egress.test.ts:412` | `requests().find(call 2).segments[0].fact` | unchanged |

`reference-agent` and `tooling` tests hold none of the searched strings.

### 4.3 The mutants

| Mutant | Diff | Killed by |
|---|---|---|
| M1 | `fresh = inputs` (dropping none) | AC1 legs 1–3; AC3, AC4, AC5's input legs |
| M2 | `facts.context(list, body, {})` | AC2 in AC5 (requests 91, 92, 94); AC4's first leg; :148–155 |
| M3 | add to the set before `facts.context` | AC5's request 94 |
| M4 | `[]` when nothing is new | AC5's request 92 |
| M5 | rebind adds its seeded facts to the set | AC4's first leg |
| M6 | no composition loop | the flow-table case (`bounds_exceeded`) |

## 5. The evidence run

- **Command:** T99a's `COMMAND` (`packages/reference-agent/test/nft1.test.ts:40–41`) with only `T99A_NFT1_OUT` changed to `"$PWD/../../docs/build/reports/FIX.6-nft1-macos.json"`. The driver imports `sdk`'s `dist`, so it runs after a forced build on the final tree. No test-code change: the record case writes whatever path `OUT` names (:38, :269–293), and the held-record case reads T99a's path only (:310).
- **Rules (T99a's run ledger :15, :59):** alone, AC power, pmset's Sleep/Wake/DarkWake lines before and after with none in the window, load and swap before and after (the record holds them), disk free.
- **What the record holds:** load, swap, store settings, T20's timing record (199 samples a run, run 1 with the warm-up run's 199 as warm-ups), events (count, head, tail) and groups a run, resident set. No bytes.
- **The fit:** per step k = 1 to 199, the median of six runs' samples, least squares on 1, k, k², with RMS and a linear fit's RMS, for both records. Expected [inf]: the k² term near zero, since a step's new flow bytes no longer grow with k, so the whole-run reads grow linearly in run bytes; the linear term near the diagnosis's 2.6. About 1,400 fewer records and groups a run [inf].
- **The stop:** a k² term above half T99a's (0.0154) means the fan-in was not the first cause; the coordinator rules.
- **Report lines:** not rebuilt. `nft-lines.ts`'s `SOURCES.nft1` is T99a's fixed path, the builder is `reference-agent` test code T99b changes [T99b], and the START forbids a test-code change for the run. T106's LV-11 run rebuilds them (D-T99-1); REC.2 through D-FIX.6-1 reading (10) if it does not. NFT-1 is held before and after, so no verdict waits on it.

## 6. The leak

- **Confirmed never deleted** [code]: `approvalsOf` and `fencesOf` (`composed-engine.ts:475–477`) are set in `keep` (:621–624); only `budgetsOf` is deleted (:629–631); `approvals(run)` reads `approvalsOf` for any run (:844–848), `fence(run)` reads `fencesOf` (:890).
- **Designed lifetimes** [code]: the fence is "kept past its exit for an erasure's compute stop (ADR-325)" (:476); the approvals answer a run not held through `heldMediator` (ADR-311 decision 10).
- **What each entry holds:** `() => approvals` and `() => admission.sandbox()?.sandbox.fence` built in `buildRun` (`composed-run.ts:2449–2451`). Whether each retains its build's scope is V8's shared closure context [inf].
- **Not NFT-1's resident-set cause:** the case's six worlds stay alive until its cleanups run at the case's end (`reference-agent/test/support.ts:62–69`; ADR-389, Consequences) [code, rec].
- **Route:** not fixed in FIX.6. An exit-time deletion needs a rule on which runs may still be erased or answered (ADR-325, ADR-311), outside the flow; and no suite has `--expose-gc`, `WeakRef` or `FinalizationRegistry` for a case. D-FIX.6-1 reading (5), REC.2.

## 7. The outdated statements and how each is recorded

| Statement | Recorded by |
|---|---|
| ADR-326 decision 6, "dropping none" (:39) | ADR-391 supersedes it for a context record's inputs; no line on ADR-326 (BM-ADR-01) |
| ADR-326 Consequences, "coverage is read from the record alone" (:53) | still true of each request's cover and label; ADR-391 notes the segments are read through `prior` |
| ADR-389 Consequences (:42), the growth and counts as open findings | ADR-391 and D-T99-1's close note; FIX.6's record is the latest |
| T99a's run ledger and PR, the same findings | the LEDGER's finding line (T99b's insert) and its CLOSED line; D-FIX.6-1 |
| T99b's records reading T99a's growth as current [T99b] | the coordinator's note on D-T99b-1 at FIX.6's close, if any (ledger lines § 8.1) |
| D-T70-2's how-to-verify | D-T70-2's close note; T101's note at the insert |
| `run-flow.ts`'s module doc (:10–13) and `requests()`'s doc | FIX.6's own source change |
| The chain notes' T94l.1 and T99a entries | the coordinator |

Not outdated: ADR-326 decision 13 (the first request's 9 roots and 1 context), ADR-336 (the rebind), ADR-355, the `sdk` README's "once per reference and chunk", and the flow-table case's title ("dropping none" of its 40).

## 8. Versions, the census and the kits

- `sdk` 0.17.5 → 0.17.6, a patch; only `package.json:3` and `api/package.api.json:4` name 0.17.5 [code]. No `FlowProbe`, `RunFlow` or `CoveredRequest` in `sdk`'s API reports [code]. `reference-agent`'s peer `^0.17.0` holds it (ADR-340 decision 11). FIX.4's gate moved the same two lines for 0.17.5.
- The composition census: no entry; its runs are short (m < 32), so no derivation before or after; fewer context inputs.
- krn-221, T97c.1's census (`tooling/test/secret-census-run.test.mjs`), `sdk-composed-containment.test.mjs` and `sdk-composed-macos.test.mjs`: no flow-input reads; unchanged.

## 9. The size

| file | raw | 3.4× | 2.9× |
|---|---|---|---|
| `run-flow.ts` | 24 | 82 | 70 |
| `README.md` | 2 | 7 | 6 |
| `package.json` | 1 | 3 | 3 |
| **source** | **27** | **92** | **79** |
| `composed-flow-fanin.test.ts` (new) | 140 | 476 | 406 |
| `flow-support.ts` | 48 | 163 | 139 |
| `composed-flow.test.ts` | 7 | 24 | 20 |
| `approval-support.ts` | 3 | 10 | 9 |
| `composed-context.test.ts` (import) | 1 | 3 | 3 |
| `composed-context.test.ts` (`redactFirst` removed, once) | 28 | 28 | 28 |
| **cases** | **227** | **704** | **605** |
| **FIX.6** | **254** | **796** | **684** |

- Measured rates: FIX.5 1.6, FIX.4 1.5, FIX.3 2.3, case work 2.0–2.5. Source 41–62, cases 426–526, together 467–588; FIX.5's 1.6 and 2.5 give about 569.
- Checkpoint: source, `fullJoin`, AC1, AC6 = 110 raw, 374 at 3.4×; stop past 1,050 × 374 / 796 ≈ 493 measured (a rate above about 4.5×).
- Named cut: AC3 with `redactFirst`'s move, about 81 raw (about 208 at 3.4×); AC5 gains a re-keyed leg (about 6 raw); D-FIX.6-1 reading (10) takes the composed redaction case.
