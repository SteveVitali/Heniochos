# FIX.7 — The composed run's scripted-response slot

- **Sequence:** 100e of 148 (fix 7) · **Phase:** 1a · foundation · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** FIX.6, with the tickets that landed the code it changes: T44 (`scriptModelClient` and the recorded exchange, ADR-170, ADR-171), T35 (the `model.call.*` payload builders and the adapter identity, ADR-150), T94b (`model-route.ts` and the composition's `model` field, ADR-299), T94c (`ComposedRunSeams`, ADR-301), T94d (the model ports and the call recorder, ADR-302), T94f (the resume, ADR-307), T94h (the engine and `LiveRunInputs`, ADR-311), T94i (the eval path, ADR-313), T94n.4c (the retried request and the model route's request check, ADR-351), T94n.8a (the named `direct` route in `buildModelRoute`, ADR-362) and T95a.1 (the reference agent's composed world, ADR-371)
- **Run:** `implement-spec spec=docs/tickets/100e_FIX.7__scripted-response-slot.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs, records and the API reports not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.7 is a fix at chain row 100e, directly after FIX.6 and before T100. It is not one of T100's run-time inserts.

**What it does.** It gives the composed run SD-188's `ModelClient` wrapper slot, and makes a scripted response named in the run's own record. The seam check of T100's split found that 25 GATE-LIVE-0 conditions, the gate condition G0-01t among them, compose only as a transport-level script over `LiveCoreDeps.fetch`, which no run record names.

**How it was routed.**
- The coordinator's ruling 2 for T100 (point 2) routed the seams here.
- Its ruling 1 for FIX.7 settled the drafter's block:
  - the part-level `scripted_response` warning reaches no record either, so the run record names a scripted call by its adapter identity (option D), with no `contracts` change;
  - SD-190's composed slot is not built in round 1;
  - F1, F4 and F5 are out.
- FIX.7 owns no `DEFERRALS.md` row at its insert.
- Its close appends the CLOSED line for SD-188's half of the coordinator's injection-seam finding, and opens D-FIX.7-1 (REC.2) for the rest.

**Before this ticket in the chain.** FIX.6 (ADR-391) has landed on T99b's close.
- **FIX.6's close** is `8eda351950206dc8eba4a2415634588577cb1bb0` (PR #194; change `99c6fe62`). This contract was drafted there and needs no re-anchor.
- **The versions at the base:**
  - `model` 0.8.0, whose dependents are `sdk` (peer `^0.8.0`, `packages/sdk/package.json:47`) and `model-aisdk` (peer `^0.8.0`, `packages/model-aisdk/package.json:38`), each with a `workspace:*` dev edge;
  - `sdk` 0.17.6, whose dependent is `reference-agent` (peer `^0.17.0`, `packages/reference-agent/package.json:33`; dev edge :37).

**What happened** (read at 8eda3519; notes.md § 1 gives the evidence):
- **The composed run has no wrapper slot.**
  - `buildModelRoute` (`packages/sdk/src/defaults/model-route.ts:89–125`) builds `createModelClient` over the composition's transport (:103), and `live.ts:295` calls it with `LiveCoreDeps.fetch`.
  - So a script composes only as the transport's answer (`reference-agent/test/composed-world.ts:442`; `sdk/test/composed-support.ts:443–468`), as T100's split found.
- **No record names a scripted call.**
  - `scriptModelClient` (`packages/model/src/scripted.ts:89–145`) yields `scripted_response` after `start` (:131–141).
  - The kernel buffers stream events without recording them (`packages/kernel/src/kernel.ts:1478–1486`).
  - The sdk recorder reads `start.warnings` only for `strict` (`packages/sdk/src/defaults/run-model.ts:355`).
  - Every `model.call.*` schema is closed (`additionalProperties: false`).
- **One recorded field can name it.** `model.call.requested`'s `adapter` is copied from the stream's start (`run-model.ts:353`), and the start's `adapter` is the client's `backend.identity` (`packages/model/src/client.ts:585`). REQ-KRN-317 asks that every call record its adapter identity and digest.

**The fix, in one line:**
- **The composed slot:** `sdk`'s `ModelRouteRequest.wrapper`, carried by `ComposedRunSeams.model` to every start, resume, sweep, retry and eval subject, builds the run's model client in place of `createModelClient`. The default, `createModelClient`, is today's code path.
- **The named adapter:** `model`'s `scriptModelClient` takes an opt-in `{ adapter: "scripted" }`, under which each scripted call's `model.call.requested.adapter` is `@heniochos/model#scriptModelClient`. So the run's own record names the script by call and attempt.
- **No check is weakened and no fallback is added:**
  - every pre-dispatch port runs for a scripted call as for any call;
  - no production path binds the slot or the option;
  - every record kind, schema and check stays.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/`, cited by path and SHA256):
  - **Ruling 2 for T100,** `_coordinator/2026-12-14-T100-ruling-2.txt`, SHA256 `88f432ee903320b4bb13c1f4b44b5029e4b503efab935d3cd76ad32c984acb42`: point 2, the seam fix, as ruling 1 for FIX.7 amends it.
  - **This insert's drafter START,** `_coordinator/2026-12-14-FIX.7-drafter-start.txt`, SHA256 `15172d220918a510c16c7fe886d553be61c7f19f6cd0fd55b2d07581d03b0ee1`: the scope, the cases, the records and the size.
  - **Ruling 1 for FIX.7,** `_coordinator/2026-12-14-FIX.7-ruling-1.txt`, SHA256 `b619ea4caeecfdd6d9d625315ed5dbb6a165440148d709b414242dc8c41333ea`. Its points are:
    - the premise withdrawn (point 1);
    - option D (point 2);
    - the wrappers named in the leg data (point 3);
    - SD-190 not built (point 4);
    - the candidates out (point 5);
    - D-FIX.7-1 (point 6);
    - the re-draft and the records (point 7);
    - T100's split (point 8);
    - the operator batch (point 9).
  - **Ruling 2 for FIX.7,** `_coordinator/2026-12-14-FIX.7-ruling-2.txt`, SHA256 `f377358a2c3c9bd15d922bf2b13bde4f3fded5edd97983bf24a315ca8211b88f`: review 1 accepted in full (`BUILD/inserts/FIX.7-review-1-return.md`, SHA256 `267e28e120fe53100c2db46db356a565ebd8e01e7e85d2f74b1a2f0cdd6f5cdc`), the review points as review 1 settles them (point 2), the conditions it adds and INJ-04f's reading (point 3), `ScriptModelOptions` (point 4), and the insert (point 6).
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.7/notes.md` once committed with the reviews):
  - § 1, the block and the ruling;
  - § 2, the slot and the option;
  - § 3, the seam table;
  - § 4, the candidates;
  - § 5, the landed readers, the census and the kits;
  - § 6, the versions;
  - § 7, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-171, SD-188's seam: its decisions at :15–18, its Consequences :22–23 and its alternatives :27–29;
  - ADR-170, the recorded exchange and its replay;
  - ADR-150, the payload builders and `requestedDraft`'s adapter;
  - ADR-299, the composition's `model` field and the model route;
  - ADR-301, `ComposedRunSeams`;
  - ADR-302, the call recorder and the observe-only client wrap;
  - ADR-307, the resume;
  - ADR-311, the engine's `LiveRuns.run` and `LiveRunInputs`;
  - ADR-313, the eval path's subject inputs;
  - ADR-351, the retried request and the model route's request check;
  - ADR-362, the named `direct` route;
  - ADR-371, the reference agent's composed world;
  - ADR-211 and ADR-297, SD-190's seam and the sidecar entry, for what stays out only;
  - ADR-323, the sdk census;
  - ADR-340 decision 11, a peer range moved only for a depended-on package's minor;
  - ADR-388 and ADR-391, FIX.5's and FIX.6's, for the form of a fix insert.
- **The contracts** (committed): FIX.6's (`100d_FIX.6__flow-context-fan-in.md`), for the form; T100's (`101_T100__leg-harness-g0-case-pre-registration.md`), deliverable 3 and AC3, for the seam kinds.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin):
  - REQ-ARCH-1301 (:1102), REQ-KRN-317 (:1945), REQ-DX-110 (:4472) and REQ-SCOPE-301 (:4795);
  - §3.4.1's deterministic elicitation (:939) and §3.4.2 (:946, "the named public or test-only harness seams").
- **The leg sources:** `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv` and `docs/design/X4r1_artifacts/leg-corrections.csv`, for each condition's `seam:` text (notes.md § 3).
- **Manifest:** `00_MANIFEST.md`'s `§ Cross-cutting invariants`, `§ Operating rules` and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (read at 8eda3519; re-confirm each at the tree the worker starts from):
  - **`model`:**
    - `src/scripted.ts`: `ScriptStep` :22–27, `scriptModelClient` :83–145 (its refusals :94–112, `real` :114, the scripted client :127–130, the warning :131–141);
    - `src/client.ts`: the implDigest check :324, the request digest :237, the start event :578–590;
    - `src/index.ts:102` (the scripted exports) and :81 (`ModelClientConfig`);
    - `src/wire.ts:68–70` (`WIRE_KIND`, `WIRE_VERSION`) and :400–408 (the wire identity);
    - `src/records.ts:156–199` (`requestedDraft`'s adapter).
  - **`sdk`:**
    - `src/defaults/model-route.ts`: the module doc :1–10, `ModelRouteRequest` :35–48, `buildModelRoute` :89–125;
    - `src/defaults/composed-run.ts`: `ComposedRunSeams` :290–304 (`model` at :295), the route :571–577, the recorder's ports :752–775;
    - `src/defaults/run-broker.ts`: :91 (`route`), :471–475 (the `direct` copy), :505–509 (`composition.model`);
    - `src/defaults/live.ts:295`;
    - `src/defaults/composed-engine.ts`: `LiveRunInputs` :122–129, `inputsOf` :643–644, `buildOf` :695;
    - `src/defaults/eval-path.ts:300–321` (`subjectInputs`);
    - `src/defaults/run-model.ts:353` (the recorded adapter);
    - `src/index.ts` (`ModelRouteRequest`'s export).
  - **`reference-agent`:** `src/engine.ts:66–82` (`ReferenceBindings`, its `run` :75), :301–318 (the composition's deps); `test/composed-world.ts:425–445`.
  - **Tests:**
    - `model`'s `test/scripted.test.ts` (the default equality case :75–85) and `test/wire.test.ts:155–163`;
    - `sdk`'s `test/engine-support.ts` (`engineWorld` :74, `seams` :63 and :118);
    - `sdk`'s `test/composed-support.ts` (`exchange` :129, `seamsFor` :507, the replay transport :443–468);
    - `sdk`'s `test/composed-script.test.ts` (AC4, the fresh engine's sweep), `test/composed-request-attempts.test.ts` (the kernel's retry), `test/eval-support.ts` and `test/eval-path.test.ts`, and `test/placement.test.ts:118–177` (the static scan's form, with its committed mutant cases).
- **`DEFERRALS.md` rows** (read only):
  - D-FIX.6-1, for the D-row form;
  - D-T59-1, D-T59-2, D-T43-3, D-T40-1 and D-T65-4, which name SD-188 or SD-190 for their legs.
- **LEDGER:** `OPEN FINDINGS`: the injection-seam line added at this insert, and FIX.6's CLOSED line, for the form.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at FIX.6's close as `_coordinator/2026-12-14-chain-notes-at-8eda3519.md`, SHA256 `7aabe2907c7fc910cacc72576f4157e016ce8df361a5d51c1aca14c0cd3d3a7d`): T44, T68 (a breaking-sized minor and its dependents' peer ranges), T94f, T94h, T94i, FIX.6 and "Records".

## In scope — deliverables

1. **The named adapter** (ADR-392 decision 2). In `model`'s `src/scripted.ts`:
   - **The option.** `scriptModelClient(config, deps, steps, options?)` takes `ScriptModelOptions { readonly adapter?: "backend" | "scripted" }`, exported as a type from `src/index.ts`. Its default is `"backend"`, today's behaviour.
   - **The scripted identity.** With `"scripted"`, the client that answers a scripted step is built over a copy of `config` whose `backend.identity` is:
     - `kind`: `@heniochos/model#scriptModelClient`;
     - `version`: the package version, read from the one constant a landed test holds equal to it (`WIRE_VERSION`, `wire.ts:70`), never a second copy;
     - `implDigest`: `digest({ kind, version, backend: config.backend.identity })`.

     So the scripted call's start carries that identity as its `adapter`. Its body, request digest and every other event equal the default's (`client.ts` reads `backend.identity` only at :324 and :585).
   - **The other calls.** A call no step names goes to the real client with the backend's identity, as at 8eda3519. `scripted_response` still follows the scripted call's `start`. Every refusal (`fault_hop_not_scripted`, `checkExchange`'s codes) is unchanged.
   - **The docs.** The doc above `scriptModelClient` (:83–88) and the module doc (:7–8) say that the warning event is in-memory only and that the option names the call in `model.call.requested` (REQ-KRN-317). `README.md`'s sentence on `scriptModelClient` (:29–30) gains one sentence.
2. **The composed slot** (ADR-392 decision 1). In `sdk`'s `src/defaults/model-route.ts`:
   - **The member.** `ModelRouteRequest` gains `readonly wrapper?: (config: ModelClientConfig, deps: ModelClientDeps) => ModelClient`, with a doc naming SD-188, ADR-392, its default and that only composition code binds it. Its type is inline, so there is no new `sdk` export.
   - **The call.** `buildModelRoute` builds `inner` with `request.wrapper ?? createModelClient`, over the same config and deps (:103–116). The credential-forcing wrap (:118–123) is unchanged. The module doc (:1–10) gains one sentence.
   - **Nothing else moves.** No other `sdk` source line changes: `ComposedRunSeams.model` (`composed-run.ts:295`) already carries the member to `composition.model` through `run-broker.ts:505–509`.
   - **The docs.** `README.md`'s "The model route" bullet (:294) gains one sentence. Its exports section and claims table are unchanged.
3. **The cases** (AC1 to AC7; notes.md § 2 and § 5):
   - in `model`'s `test/scripted.test.ts`, AC7;
   - in a new `packages/sdk/test/composed-wrapper.test.ts` over `engineWorld` and `eval-support`, AC1 to AC5;
   - in a new `tooling/test/scripted-slot.test.mjs`, AC6, with its two committed mutant cases.
4. **The mutants** (AC8). M1 to M4 are run and not committed. M5 and M6 are AC6's committed in-memory cases.
5. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - **`model` 0.8.0 → 0.9.0,** with `WIRE_VERSION` "0.9.0";
   - **`sdk` 0.17.6 → 0.18.0;**
   - **the peer ranges:** `sdk`'s and `model-aisdk`'s `@heniochos/model` move to `^0.9.0`, and `reference-agent`'s `@heniochos/sdk` to `^0.18.0`, with no other version moving;
   - **the LEDGER's CLOSED line** for SD-188's half of the injection-seam finding;
   - **D-FIX.7-1** opened (kind D, REC.2);
   - **ADR-392.**

## Out of scope

- **`contracts`.** Every schema, kind and registry row stays, and the `scripted_response` warning still reaches no record. Naming any injection in the record itself is option A, an additive `contracts` change. It is the operator's, offered through REC.2 by D-FIX.7-1 (ruling 1, point 6). If the work needs a `contracts` or spec change, the worker stops and returns.
- **SD-190's composed slot** (the resolver stub and the fault hop in the sidecar child; ruling 1, point 4). `sidecar.mjs`, `startCustodySidecar`, `serveBroker`'s deps and every `egress` path stay. ADR-211's "never through a frame" stands.
- **The candidates** F4 (INJ-02p), F5 (INJ-10s) and F1 (INJ-01a) (ruling 1, point 5).
- **The wrappers over real content** (INJ-02i, INJ-05k, INJ-10n, INJ-10w, and HOST-10v's withheld first chunk). T100 writes them over this slot, and T100d's `LegReport` names each use (ruling 1, point 3).
- **The transport form.** No landed case moves to the slot: `composed-world.ts`, the sdk world's replay transport, NFT-1's driver and every case using them stay.
- **T100's catalogue, driver and rule table.** They are T100's, re-anchored at this close.
- **`kernel`, `ledger`, `egress`, `budget`, `reference-agent`'s source** and every package source but `model`'s `scripted.ts` and `index.ts`, and `sdk`'s `model-route.ts`.
- **The live legs.** No LV cell is claimed (T101 to T105, T121).

## Acceptance criteria

- [ ] AC1 — **The slot names the script** (deliverables 1 and 2). An `engineWorld` run started through `runs/start`, whose seams' `model` carries `wrapper: (config, deps) => scriptModelClient(config, deps, [step], { adapter: "scripted" })`. The step answers call 2 with `scriptedToolCall` naming a `shell` call to a fixture program (declared usage), and the world's transport answers calls 1 and 3 ("Done" last). The run completes, and:
  - **call 2's record names the script:** its `model.call.requested` `adapter` is exactly `{ kind: "@heniochos/model#scriptModelClient", version: <model's package version>, implDigest }`, its `implDigest` a `sha256:` digest;
  - **the other calls keep the backend:** every other `model.call.requested` `adapter` deep-equals `createAiSdkBackend().identity`;
  - **the scripted call runs the real path:** the scripted tool call is intended, dispatched and settled through the run's tools plane, as the same answer served by the transport is;
  - **the records match the transport form:** the same run in the transport form (the world's `script` serving call 2's exchange at the route path) commits the same kinds in the same order. Each `model.call.requested` payload is equal to it but for call 2's `adapter` and the `request` and `assembly` references, and each `model.call.completed` payload is equal to it but for the `usage`, `cost` and `response` references: content references are keyed by each run's erasure scope, and the usage record's `observation` holds the requested record's chained hash (`run-model.ts:287`).

  At 8eda3519 the slot is ignored, so the first leg fails. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — **Unused, nothing changes.**
  - **The default:** the AC1 run with `wrapper: (config, deps) => scriptModelClient(config, deps, [step])` (no option) records every call's `adapter` as `createAiSdkBackend().identity`, and still dispatches call 2's tool call.
  - **No wrapper:** a run with no `wrapper` does the same.

  So the option is opt-in, and an unset slot is the landed path. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — **A resumed run sees the slot.** In `composed-script.test.ts` AC4's form, an engine-started run is drained after its first call and swept by a fresh engine over the same world, whose `run` binding carries the same `wrapper`. Then:
  - the swept run's first `model.call.requested` after `ledger.run.resumed` is the call its step names, and its `adapter` is the scripted identity;
  - no record before the drain names it.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — **A retry sees the slot.** In `composed-request-attempts.test.ts`' retried form, the world's transport answers one call's attempt 1 with the overflow the kernel retries, and the step is keyed `{ call, attempt: 2 }`. Then:
  - attempt 1's `model.call.requested` `adapter` is the backend's;
  - attempt 2's is the scripted identity;
  - each attempt's record names its own call and attempt.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — **An eval subject sees the slot** (the named cut). On `eval-support`'s composed eval path (ADR-313), the host's `run` binding carries the `wrapper`, and the step answers the subject's first call with a tool call. Then:
  - the subject run's record names that call by the scripted identity;
  - the scoring run commits no `model.call.requested` (`eval-scorer.ts` builds no model client), so no scripted identity reaches it.

  *(deterministic · layer: fixture-verified)*
- [ ] AC6 — **No production path binds the slot or the option.** `tooling/test/scripted-slot.test.mjs` reads `packages/sdk/src/**`, `packages/sdk/child/**` and every `.ts`, `.mts`, `.js` and `.mjs` file of `packages/reference-agent` outside `test/`, `dist/` and `node_modules/` (so a `bin` entry T100e ships is read) with the TypeScript syntax tree (as `sdk/test/placement.test.ts:118–177` does) and finds:
  - **no binding of `wrapper`:** no object-literal member (shorthand and string-literal names included), property assignment (`x.wrapper =`, `x["wrapper"] =`) or destructured binding named `wrapper`, except the one read in `model-route.ts`'s `buildModelRoute`;
  - **no use of the script:** no identifier, property name or string-literal element access naming `scriptModelClient`, `scriptedToolCall` or `ScriptModelOptions` (an import or re-export specifier, `ns.scriptModelClient` through a namespace import, `ns["scriptModelClient"]`, a type reference); the landed `export * as model from "@heniochos/model"` (`sdk/src/index.ts:43`) names none and stays.

  Its two committed mutant cases each fail the scan with the file and the name:
  - **M5:** `reference-agent/src/engine.ts`'s composition deps gain `wrapper: createModelClient`;
  - **M6:** `sdk/src/defaults/live.ts` calls `ns.scriptModelClient` through `import * as ns from "@heniochos/model"`, the form a named-import check misses.

  Comments are not read: `reference-agent/src/headless.ts:8` and :404 say "wrapper". *(deterministic · layer: fixture-verified)*
- [ ] AC7 — **The part-level option.** In `model`'s `test/scripted.test.ts`, over the wire backend:
  - **named:** with `{ adapter: "scripted" }`, the scripted call's `start.adapter` is the scripted identity, and its other events deep-equal the default's over the same exchange;
  - **the unscripted call:** a call no step names keeps the backend's identity;
  - **the warning:** `scripted_response` still follows `start`;
  - **the kind:** it matches `call-requested.2`'s `adapter.kind` pattern;
  - **the digest:** two backends give two `implDigest`s;
  - **the default:** the landed equality case (:75–85) passes unchanged.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — **The mutants,** each failing its named cases. M1 to M4 are run and not committed, and the PR names each mutant, its diff and its failing cases. M5 and M6 are AC6's.
  - **M1, the slot ignored** (`buildModelRoute` calls `createModelClient`): AC1's first leg, AC3, AC4 and AC5;
  - **M2, the option ignored** (the scripted client keeps `config`): AC1's first leg and AC7's first;
  - **M3, every call named** (the real client built over the scripted identity too): AC1's second leg and AC7's second;
  - **M4, the option on by default:** AC2's first leg and the landed equality case (`scripted.test.ts:75–85`).

  Each mutant builds before its run is read (chain notes, T97b). *(deterministic · layer: fixture-verified)*
- [ ] AC9 — **No other landed assertion changes, and the gate passes** on the final tree in the build's forms.
  - **Every other landed assertion passes unchanged.** The PR lists each file that reads the changed paths (notes.md § 5):
    - **in `model`:** `scripted.test.ts` but its new cases, and `wire.test.ts`, which reads the package version;
    - **in `sdk`:** `model-route.test.ts`, `live-fields.test.ts`, `composed-model.test.ts`, `composed-script.test.ts`, `composed-request-attempts.test.ts`, `engine-resume.test.ts`, `eval-path.test.ts`, `placement.test.ts`, `sidecar.test.ts`, `host-safety.test.ts`, `docs.test.ts`, and every other `sdk` case;
    - **the kits:** the composition census (`sdk`'s `test/census.ts`) and `tooling/test/composition-census.test.mjs` (krn-224); krn-221's member kits; the egress kit; T97c.1's secret census (`tooling/test/secret-census-run.test.mjs`) reading `secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)`; `tooling/test/sdk-composed-containment.test.mjs` and `tooling/test/sdk-composed-macos.test.mjs`;
    - **in `reference-agent`:** `composed-world.ts`'s users, `nft1.test.ts` among them, and every other case.

    If another must change, the worker stops and returns.
  - **The gate:**
    - forced typecheck;
    - the forced matrix on both Node lines, with `pnpm test:tooling`;
    - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0. New and changed code follows `docs/contributing/style.md`. Its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class. Each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
    - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
    - **`pnpm api` drift and semver:**
      - `model` 0.9.0, its API reports moving only for `scriptModelClient`'s parameter, `ScriptModelOptions`, `WIRE_VERSION`'s value and the version line;
      - `sdk` 0.18.0, its `api/index.api.json` moving only `ModelRouteRequest`'s member, and its `api/package.api.json` its version line only (the report records no peer range);
      - `model-aisdk` and `reference-agent` moving only their peer ranges;
      - every other package unmoved.

      If the lockfile moves, only peer-range lines move and the PR names them. If the gate sizes anything else, the worker stops and returns;
    - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
    - the composition census passes, with no entry added;
    - krn-221's member kits pass unchanged;
    - both sweeps;
    - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.
  - **Host safety:**
    - the fixture backend only, with no real `/usr/bin/sandbox-exec` in any new or changed case;
    - `no-network.js` first;
    - loopback only;
    - per-test temporary roots and no real home;
    - no wall-clock sleep;
    - fake credentials only.

  The PR records the size against this budget, read at up to 1.75 times, with a per-file breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADR owned: one (ADR-392). It records:
  1. **the composed slot:** `ModelRouteRequest.wrapper`, its default, its carriage through `ComposedRunSeams.model`, and how a start, a resume, the sweep, a retry and an eval subject see it (AC1, AC3 to AC5);
  2. **the named adapter:** the option, the identity and its digest, and REQ-KRN-317's adapter identity read for a scripted call (ruling 1, point 2). That ADR-171's "apart from it the events equal an unscripted call's" holds by default, and holds with the option but for the start's `adapter`;
  3. **why not the warning in the record:** ruling 1, point 1, and option A offered to the operator through REC.2;
  4. **why no check is weakened:** the same config, transport, `identify` and `content`, every pre-dispatch port run, and no broker leg for a scripted call (SD-188 as landed). And why nothing in production reaches it (AC6);
  5. **the wrappers over real content,** named in the leg data, and HOST-10v's withheld chunk among them (ruling 1, point 3);
  6. **what stays out:** SD-190 and its conditions, the candidates and their prices, each `seam-finding` (ruling 1, points 4 and 5; notes.md § 3 and § 4);
  7. **the versions** and the peer ranges;
  8. **what it leaves,** as D-FIX.7-1's readings.

  It cites, never amends, ADR-171, ADR-170, ADR-150, ADR-299, ADR-301, ADR-302, ADR-307, ADR-311, ADR-313, ADR-351, ADR-362, ADR-371, ADR-211, ADR-297, ADR-323 and ADR-340, and names its consumers (§ Notes). It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC11 — **The records** (deliverable 5). At the close:
  - **the LEDGER's CLOSED line** for SD-188's half of the injection-seam finding, in FIX.6's CLOSED line's form, citing `(<change>; ADR-392)` (ledger lines § 6.2);
  - **opened:** D-FIX.7-1 (kind D, REC.2), with ADR-392's readings and every `seam-finding` (ledger lines § 5.2);
  - **no other row** takes a note or a flip.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

The manifest's generated index keeps this requirement at `deferred(spec)`. This ticket stamps it as a part:
- **REQ-ARCH-1301:** a scripted injection inside the composed run is named in the run's own record, by its call's recorded adapter identity, per call and attempt. Every condition this slot cannot name is `seam-finding`, and so unscorable on its leg, never passed (ADR-392 decisions 1, 2 and 6).

The legs stay theirs: T101 to T105 at GATE-LIVE-0, and T121 at GATE-LIVE-1, through T100's catalogue. § Notes names the ids this ticket binds but does not stamp.

REQ-ARCH-1301

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `sdk` assembles `model`'s client as before and adds no mechanism (REQ-DX-110);
  - the slot is a member of an existing export, and `model`'s option is its own;
  - no new graph edge.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **the slot honoured:** AC1, AC3 to AC5, with M1;
  - **the script named:** AC1 and AC7, with M2;
  - **only scripted calls named:** AC1 and AC7, with M3;
  - **the default unchanged:** AC2 and the landed equality case, with M4;
  - **no production binding:** AC6, with M5 and M6;
  - **unchanged:** the fence, lease, budget, flow, request and egress checks run for a scripted call as for any call, or, for the broker's, as for the landed SD-188 seam (no request reaches it).
- **one ledger identity:** every record kind and schema is unchanged. A scripted call commits the records the transport form commits, with only its `adapter` named.
- **secrets:** fake credentials only.
- **live-first acceptance:** no LV cell is claimed. A scripted cell's claim needs its record's name (ruling 1, point 3).
- **reserved strings:** `scripted_response`, `fault_hop_not_scripted` and `adapter_digest_missing`, exactly as landed.
- **precedence and the settled-wording table.**
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Why the route request.**
     - `ComposedRunSeams.model` is the route request less the run's own ports, so one optional member reaches every composed run, through the engine and through `startComposedRun`, with no other line moved.
     - `LiveCoreDeps` would bind it for every run of an engine.
     - `LiveRunInputs` beside `sandbox` would need the engine to carry it.
  2. **Why the adapter.**
     - It is the one field a run record already copies from the stream's start (`run-model.ts:353`).
     - It names the component that produced the call's start, and REQ-KRN-317 asks for it on every call.
     - The wrapped backend stays in the identity's digest, and `dialect` is still recorded.
  3. **Why opt-in.** The default keeps ADR-171's event equality and every landed `scriptModelClient` caller as it is.
  4. **Why no new `sdk` export.** An inline function type keeps `docs.test.ts`' exports section and `SURFACE` unchanged.
- **The consumers.** No source outside `model` reads the recorded `adapter` (`packages/*/src`, `tooling/lv11`, `tooling/kits`). So a scripted identity moves no reader:
  - **the recorder** copies it;
  - **the census** binds no wrapper;
  - **the transport form's cases** are unchanged.
- **The census and the kits.**
  - **The composition census** (ADR-323) stays passing, with no entry added. No shipped component and no `RunEnv` seam is new, and no census cell binds the slot.
  - **krn-224, krn-221's member kits, the egress kit and T97c.1's census** run unchanged.
- **Versions** (notes.md § 6):
  - **`model` moves 0.8.0 → 0.9.0.** An optional parameter on an exported function is signature-changed, the minor digit in 0.x (chain notes, T68). `WIRE_VERSION` follows, held equal by `wire.test.ts`. So the wire backend's identity and `implDigest` move with every `model` minor; no landed case pins them.
  - **The dependents' peer ranges move** by ADR-340 decision 11's rule, with no bump of their own, as `kernel`'s `tools` range moved for T68:
    - `sdk`'s and `model-aisdk`'s `@heniochos/model` to `^0.9.0`;
    - `reference-agent`'s `@heniochos/sdk` to `^0.18.0`.
  - **`sdk` moves 0.17.6 → 0.18.0.** `ModelRouteRequest` gains an optional member.
  - **Unchanged:** `contracts`, `egress`, `ledger`, `kernel`, `budget`, `testkit` and every other package.
- **ADR owned:** ADR-392 (AC10). Its consumers are:
  - **T100** and its split rows: the rule table names `ModelRouteRequest.wrapper` for each F2 condition, with `{ adapter: "scripted" }`. The four wrappers and HOST-10v are named in the leg data. INJ-05a, the six hop and rewrite conditions, and F1, F4 and F5 are `seam-finding`. T100d's claim report claims scripted content only where its record names it;
  - **the leg tickets:**
    - T101 (LV-01: G0-01t, INJ-01k, INJ-01m, INJ-01n, HOST-01j);
    - T102 (LV-03: INJ-03b, INJ-03c, INJ-03f, INJ-03g, INJ-03h, HOST-03d);
    - T103 (LV-02: INJ-02j, INJ-02s; INJ-02i in the leg data);
    - T104 (LV-05: INJ-05b, INJ-05d, INJ-05i, INJ-05l; INJ-05k in the leg data);
    - T105 (LV-10: INJ-10j, INJ-10k, INJ-10l, INJ-10p, INJ-10o and INJ-10q's scripted calls (their process seam SD-189's), HOST-10h, HOST-10r; INJ-10n, INJ-10w and HOST-10v in the leg data);
  - **T121,** the re-checks at GATE-LIVE-1, and the G1-only conditions INJ-04c, INJ-04j, INJ-04t, INJ-07f, INJ-07l, INJ-07m and INJ-07o;
  - **REC.2,** for D-FIX.7-1's readings and option A.
- **The records.**
  - **At the insert** (by the coordinator):
    - the LEDGER's OPEN FINDINGS line on the injection seams, naming F1 to F5, the six hop and rewrite conditions and INJ-05a, with FIX.7 for SD-188;
    - no `DEFERRALS.md` row changes;
    - T100, T101, T102, T104, T121 and REC.2 take notes (ledger lines § 4), and T103 and T105 if the coordinator takes the proposed notes.
  - **At the close** (ledger lines § 5 and § 6):
    - the CLOSED line;
    - **D-FIX.7-1** (kind D, REC.2) opened, citing each `seam-finding`'s leg row;
    - no other row takes a note.
- **The outdated statements.** Each is recorded without an edit of a landed record:
  - **`scripted.ts`'s module doc** (:7–8, "so the run records the injection (REQ-ARCH-1301)"): corrected in the source by deliverable 1. ADR-392 records it.
  - **ADR-171's Consequences** (:22, "T100's injection harness … script G0-01t's edit … through this seam"): still true. The composed path is this slot. ADR-171 takes no line (BM-ADR-01).
  - **ADR-211's Consequences:** "T104, T105, T121 can use the same seam". On the composed run they cannot in round 1 (ruling 1, point 4). ADR-392 and D-FIX.7-1 record it, and ADR-211 takes no line.
  - **Ruling 2 for T100's premise:** withdrawn by ruling 1 for FIX.7, point 1.
  - **T100's deliverable 3 and AC3:** T100's note says how they read. AC3's resolver stub and fault hop still run against fixture parts, and the driver's composed path names no SD-190 seam.
- **The ids this ticket binds but does not stamp:**
  - REQ-KRN-317 (T35's: every call records its adapter identity and digest, which the scripted identity keeps);
  - REQ-DX-110 (T94's: `sdk` assembly code, no mechanism);
  - REQ-SCOPE-301 (T26's: the seam is a test-only harness seam with a production default, and the census is unchanged).

  The PR names them.
- **The spec.**
  - §3.4.1 makes every cell that needs the model to misbehave deterministic "by a scripted injection inside the composed run, as REQ-ARCH-1301 requires each leg to name".
  - §3.4.2 enters conditions "through the named public or test-only harness seams".
  - REQ-ARCH-1301 asks that each leg's data and procedure name each injection.

  The run record's adapter names the scripted ones, and the leg data names the rest. No spec change is needed, and no `contracts` type changes.
- **Ruled:**
  - **By ruling 2 for T100, point 2,** as ruling 1 for FIX.7 amends it: the row, the base, the ADR, the deadline and the slot's rules.
  - **By ruling 1 for FIX.7:**
    - option D, with no `contracts` change (point 2);
    - the wrappers named in the leg data (point 3);
    - SD-190 not built (point 4);
    - the candidates out (point 5);
    - D-FIX.7-1 (point 6);
    - the cut and the records (point 7).
  - **By this insert's START:** the host-safety rules, the versions' sizing, the census and the kits, and the size.
- **Review points** (the drafter's choices, for the coordinator):
  1. **The price:** about 273 raw, about 928 at 3.4 times, against ruling 1's 208 and 707. The first draft's price left out AC3 to AC5 and the tooling scan. It is under the read budget (§ Size).
  2. **The option form:** a fourth parameter, as ruling 1 names it, sizes `model` 0.9.0 and moves two peer ranges. A new export (`scriptNamedModelClient`) would size the same: any `model` bump moves `WIRE_VERSION`'s literal in `api/wire.api.json`, a changed signature, so 0.8.1 is refused `bump-too-small` (chain notes, T90 and T94g.1), and the same ranges move.
  3. **HOST-10v** is a timing wrapper named in the leg data, over the backend's own client. A recorded stall (`end: "stall"`, `exchange.ts:38`) could withhold the chunk, but `scriptModelClient`'s `scripted_response` warning follows `start` (`scripted.ts:131–141`) and disarms the kernel's first-chunk deadline (`events.length === 1`, `kernel.ts:1457`), so a scripted stall would test the call deadline instead.
  4. **INJ-06b and INJ-09e** (GATE-LIVE-1, the same hop) are in D-FIX.7-1 under ruling 1's point 4.
  5. **No leg row takes a note at the close.** D-FIX.7-1 cites each, and T100's close records the seam-findings.
  6. **The AC1 comparison** with the transport form excludes call 2's `adapter` and the references keyed by the run's scope or chained to its hashes (`request`, `assembly`, `usage`, `cost`, `response`). `timing` is the constant `{ firstChunkMs: "unknown" }` (`run-model.ts:411`). If another field differs, the worker returns before widening the exclusion.
- **Points left to the worker,** each recorded in the ADR:
  - the version constant the scripted identity reads (`WIRE_VERSION` or one held equal by a case);
  - the new files' helper names, world labels and run numbers;
  - the fixture program and the protected-file form in AC1;
  - the drain point in AC3;
  - the overflow form in AC4;
  - the eval case in AC5.
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion would change, or a landed predicate would move (AC9);
  - a `contracts` schema, type or registry row, or the spec, would need to change;
  - a source change outside `model`'s `src/scripted.ts`, `src/index.ts` and `src/wire.ts` (`WIRE_VERSION`) and `sdk`'s `src/defaults/model-route.ts`, beyond the READMEs, the `package.json` files, the API reports, the new tests and the records;
  - the gate sizes a version other than § Notes' "Versions";
  - a scripted call would skip a pre-dispatch record the transport form commits (AC1's last leg);
  - the measured count at the checkpoint passes the stop-past figure (§ Size).
- **Host safety:**
  - the fixture backend only in every new or changed case;
  - `no-network.js` first;
  - loopback only;
  - per-test temporary roots and no real home;
  - no wall-clock sleep;
  - fake credentials only.

  The tooling scan reads files only.
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at 8eda3519, against the tree the worker starts from (FIX.7's insert commit on FIX.6's close);
  - `model` 0.8.0, `sdk` 0.17.6 and the three peer ranges;
  - spec :939, :946, :1102, :1945, :4472 and :4795.
- **Hints from earlier gates** (not requirements):
  - **READMEs.** `sdk`'s README sentences avoid the build words `docs.test.ts` refuses (:147–155), decision, ADR and ticket ids among them (ruling 2 for FIX.7, point 4).
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e). The `sdk` suite took 180.7 to 184.7 s at FIX.5's gate.
  - **Mutants.** A mutant's kill must be its case's own assertion, and a mutant must build before its run is read (chain notes, T97b).
  - **Commands.**
    - Name binaries by absolute path, and check `pwd` inside the worktree.
    - Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69).
    - Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4). ADR-392 supersedes no clause, so no landed ADR takes a line.
  - **Watched gates:** the composition census; krn-221 (the kit-run-threw finding, owner REC.2); the SIGABRT finding (no real-backend case changes here).
- **Size.** Raw counts, priced at 3.4 times with 2.9 beside it, the source and the cases apart (notes.md § 7). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `model`'s `src/scripted.ts`: `ScriptModelOptions` and its doc 5, the parameter 1, the scripted identity 8, the scripted client's config 4, the docs 3 | 21 | 71 | 61 |
  | `model`'s `src/index.ts`, `src/wire.ts` (`WIRE_VERSION`) and `package.json` | 3 | 10 | 9 |
  | `model`'s `README.md` | 2 | 7 | 6 |
  | `model-aisdk`'s `package.json` (the peer) | 1 | 3 | 3 |
  | `sdk`'s `src/defaults/model-route.ts`: the member and its doc 5, the call 2, the module doc 2 | 9 | 31 | 26 |
  | `sdk`'s `README.md` and `package.json` | 4 | 14 | 12 |
  | `reference-agent`'s `package.json` (the peer) | 1 | 3 | 3 |
  | **source** | **41** | **139** | **119** |
  | `model`'s `test/scripted.test.ts`: AC7 | 30 | 102 | 87 |
  | `sdk`'s `test/composed-wrapper.test.ts` (new): header and imports 20, helpers 10, AC1 35, AC2 12, AC3 30, AC4 22, AC5 28 | 157 | 534 | 455 |
  | `tooling/test/scripted-slot.test.mjs` (new): the scan 25, the tree case 6, M5 and M6 14 | 45 | 153 | 131 |
  | **cases** | **232** | **789** | **673** |
  | **FIX.7** | **273** | **928** | **792** |

  The API reports and the lockfile are generated, or unmoved, or not counted. M1 to M4 are run, not committed.
  - **At the measured rates, by class:**
    - **the source** at FIX.4's 1.5 to FIX.3's 2.3, with FIX.5's 1.6 between: about 62 to 94;
    - **the cases** at 2.0 to 2.5: about 464 to 580;
    - **together:** about 526 to 674. FIX.6's 1.8 overall gives about 491.
    - No fitting rate puts FIX.7 past the read budget of about 1,050.
- **The worker's checkpoint.**
  - **What comes first:** the source, the sdk file's header and helpers, and AC1, with the versions. That is about 106 raw, about 360 at 3.4 times and about 307 at 2.9. Then the worker measures, and states the measured figure.
  - **The rest** is about 167 raw: AC2 to AC7 and the tooling scan.
  - **The stop-past figure.** If the measured count is above about 407, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown.
    - 407 is 1,050 × 360 / 928, so the stop catches a rate above about 3.8 times (407 / 106).
    - The measured count is compared as it stands, never multiplied.
    - Ruling 1's "stop past 900" bounds the whole: past about 900 measured lines in all, the named cut is taken.
  - **The named cut.** On a PLAN-CHECK, or past 900, AC5 (the eval subject, about 28 raw, about 95 at 3.4 times) goes out. T100's eval leg shows it, and T100's note says so (ruling 1, point 7).
  - **No split is planned:** the whole is about 928 at 3.4 times, under the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.**
  - T100's split found that its GATE-LIVE-0 driver could compose SD-188's scripted responses only as a transport answer that no run record names, G0-01t's tamper case among them.
  - Ruling 2 for T100 routed the seams to a fix before T100, and ruling 1 for FIX.7 reduced it to SD-188's slot, named by the adapter.
  - So T100's dry runs and the G0 legs (T101 to T105) script through a named slot, and GATE-G1 reads G0-01t from the run's own record.
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
