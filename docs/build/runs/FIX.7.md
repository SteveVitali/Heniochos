# Run ledger: FIX.7, the composed run's scripted-response slot

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-14T20:20:22Z (the clock as this ledger was first written; the branch was made at 20:12:41Z)
- Closed: (at close)
- Spec: docs/tickets/100e_FIX.7__scripted-response-slot.md (SHA256 e07c63ca…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-fix-6 at 2c29f5817f3a04a311a3b5813e38c1b9fde0ff7b (FIX.7's insert on FIX.6's close 8eda3519)
- Branch: stevenvitali/heniochos-spec1-fix-7; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-14-FIX.7-worker-start.txt` (SHA256 fee5a2b1…), worker prompt a65c9a4f…, chain notes 7aabe290…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract e07c63ca…; spec 116c9cc4…; package-graph.csv 2213cb9f…; ruling 2 for T100 88f432ee…; ruling 1 for FIX.7 b619ea4c…; ruling 2 for FIX.7 f377358a…; the ledger lines 6947209c….

## Status

- 2026-12-14T20:12:41Z: branch made from 2c29f581, clean. LEDGER CURRENT STATE reads `nextTicket` FIX.7, `chainTip` stevenvitali/heniochos-spec1-fix-6.
- 2026-12-14T20:20:22Z: load 5.19 / 5.57 / 7.18, 16 GiB free, swap 4,581 of 5,120 MB in use, AC power.
- **Blocked: 2026-12-14T20:33:43Z,** at AC1, the first case of the checkpoint, on two stop items (§ Evidence log, "The block"): (1) `scriptedToolCall`'s exchange cannot answer a call on the composed run, whose one backend is model-aisdk's: it ends `error` `{ class: "transport", retryable: true }` there, in the slot form and the transport form alike, a defect in a landed part (T94j's lesson) and a contract form that cannot work on the landed code; (2) AC1's payload comparison differs in `model.call.requested.endpoint.port` (each run's own broker port), a field the contract's exclusion does not name, so the case stops before widening it. Load 8.37 / 9.76 / 7.96, 16 GiB free, swap 4,565 of 5,120 MB, AC power.
  - **Committed as work so far, green** (T94j's lesson; T97b's and T97c.1's form): the source (deliverables 1 and 2), the versions and peer ranges, the API reports, the READMEs, AC7's cases and this ledger. `sdk`'s new case file is held out of the tree, at `<scratch>/composed-wrapper.held.ts` (SHA256 4c48ac70…, 139 lines; the contract's AC1 form, its world labels of equal length), since its one case cannot pass as the contract names it.
  - **The scripted-response diagnostics were restored byte-exact:** `scripted.ts` read e090af93… before the diagnostic and after the restore, and `model` was rebuilt; the restored build reproduces the defect (the probe's aisdk line ends `transport` again). (Prettier then wrapped one line of `scripted.ts`, 405851…, with no other change.)

## Deferrals read

`grep -E '^\| D-' docs/tickets/DEFERRALS.md | grep -E 'FIX\.7([^0-9a-z]|$)' | grep -v '| DONE'` names no row (exit 1): no OPEN row is FIX.7's at its base.

The close's rows (ledger lines § 5): § 5.1, no row takes a note or a flip; § 5.2, D-FIX.7-1 (kind D, REC.2) opened after the file's last row, its `<when>` the date alone (a new row). Read only: D-FIX.6-1 (the D-row form).

## Requirements

- D1 (ADR-392 decision 2): `model`'s `scriptModelClient(config, deps, steps, options?)` with `ScriptModelOptions { readonly adapter?: "backend" | "scripted" }`, default `"backend"`, exported as a type; with `"scripted"`, the scripted call's client is built over a copy of `config` whose `backend.identity` is `{ kind: "@heniochos/model#scriptModelClient", version: WIRE_VERSION, implDigest: digest({ kind, version, backend: config.backend.identity }) }`; unscripted calls keep the backend's identity; `scripted_response` still follows `start`; refusals unchanged; the module doc, the function doc and the README sentence.
- D2 (ADR-392 decision 1): `sdk`'s `ModelRouteRequest.wrapper?: (config: ModelClientConfig, deps: ModelClientDeps) => ModelClient`, inline, with its doc; `buildModelRoute` builds `inner` with `request.wrapper ?? createModelClient` over the same config and deps; the credential-forcing wrap unchanged; the module doc and the README's "The model route" bullet each gain one sentence; no other `sdk` source line moves.
- D3: the cases: AC7 in `model`'s `test/scripted.test.ts`; AC1 to AC5 in a new `packages/sdk/test/composed-wrapper.test.ts`; AC6 in a new `tooling/test/scripted-slot.test.mjs` with its two committed mutant cases (M5, M6).
- D4: the mutants M1 to M4, run and not committed.
- D5: `model` 0.8.0 → 0.9.0 with `WIRE_VERSION` "0.9.0"; `sdk` 0.17.6 → 0.18.0; the peers `sdk`'s and `model-aisdk`'s `@heniochos/model` `^0.9.0`, `reference-agent`'s `@heniochos/sdk` `^0.18.0`; the LEDGER's CLOSED line; D-FIX.7-1; ADR-392.
- Stamped as a part: REQ-ARCH-1301. Bound, not stamped: REQ-KRN-317, REQ-DX-110, REQ-SCOPE-301.

## Acceptance criteria

AC1 the slot names the script (fixture-verified); AC2 unused, nothing changes (fixture-verified); AC3 a resumed run sees the slot (fixture-verified); AC4 a retry sees the slot (fixture-verified); AC5 an eval subject sees the slot (fixture-verified; the named cut); AC6 no production path binds the slot or the option (fixture-verified); AC7 the part-level option (fixture-verified); AC8 the mutants (fixture-verified); AC9 no other landed assertion changes, and the gate passes (fixture-verified); AC10 ADR-392 (engineered); AC11 the records (engineered); the universal phase-gate AC (engineered).

## Plan

- **Anchors re-confirmed at 2c29f581** (all as the contract gives them at 8eda3519): `scripted.ts` :22–27, :83–145 (refusals :94–112, `real` :114, the scripted client :127–130, the warning :131–141), module doc :7–8; `client.ts` :237, :324, :578–590 (`adapter: backend.identity` at :585); `index.ts:102`, :81; `wire.ts:68–70`, :400–408; `model-route.ts` :1–10, :35–48, :89–125; `composed-run.ts:295`, :571–577; `run-broker.ts` :91, :471–475, :505–509; `live.ts:295`; `composed-engine.ts` `LiveRunInputs` :123–129, `inputsOf` :643–644, `buildOf` :695; `eval-path.ts:300–321`; `scripted.test.ts:75–85`; `wire.test.ts:153–163`; `engine-support.ts` (`engineWorld` :74, `seams` :63, :118); `composed-support.ts` (`exchange` :129, the replay transport :443–468, `seamsFor` :507); `placement.test.ts:118–177`. `model` 0.8.0, `sdk` 0.17.6, the peers `^0.8.0` (`sdk/package.json:47`, `model-aisdk/package.json:38`) and `^0.17.0` (`reference-agent/package.json:33`).
- **The source.** `scripted.ts`: `ScriptModelOptions`; a module-level `SCRIPTED_KIND`; the scripted identity computed once after `real` is built (so a backend with no digest is still refused `adapter_digest_missing` by the real client first); `named = options.adapter === "scripted" ? <config with the scripted identity> : config`, used only for the scripted call's client. `WIRE_VERSION` imported from `./wire.js` (the main entry already loads it through `body.ts`). `model-route.ts`: the member, and `(request.wrapper ?? createModelClient)(config, deps)`.
- **The cases.**
  - AC1, AC2: one helper starts one run through `runs/start` in its own `engineWorld`, its call 1 a `shell` call of a fixture program (granted by the host's user layer, answered by the fixture backend), call 2 the `scriptedToolCall` exchange (a `shell` call of the same program, with declared usage), call 3 "Done"; the slot form serves call 2 by the step, the transport form by the world's script.
  - AC3: the drain point is inside call 1's command (a fixture program that waits on the case's gate), so the first call after the takeover is call 2; the fresh engine's run binding carries the same wrapper through `engineWorld`'s `create` option (a wrapped `createLiveCoreComposition` whose `runs.run` adds the wrapper): the sweep reads the run binding during the engine role's start, before a case could set `seams`, and `engine-support.ts` is not a FIX.7 path.
  - AC4: `composed-request-attempts.test.ts`' retried form (`runScripted`, two 9,000-character outputs in a 30,000-token window, then the overflow), the step keyed `{ call: 3, attempt: 2 }`.
  - AC5: `evalWorld` over the one-case version, the host's run binding wrapped through `ask` (the landed eval-path mutant's "asked past" form), the step answering the subject's call 1 with a tool call.
  - AC6: a syntax-tree scan in `tooling/test/scripted-slot.test.mjs`, with M5 and M6 applied in memory to the real files' text.
  - AC7: four new cases in `scripted.test.ts`, the landed ones untouched.
- **Size check** (after planning; raw, then at 3.4 and at 2.9): `model` `scripted.ts` 22 (75, 64); `model` `index.ts`, `wire.ts`, `package.json` 3 (10, 9); `model` README 2 (7, 6); `model-aisdk` `package.json` 1 (3, 3); `sdk` `model-route.ts` 9 (31, 26); `sdk` README and `package.json` 3 (10, 9); `reference-agent` `package.json` 1 (3, 3); source 41 (139, 119). `scripted.test.ts` AC7 32 (109, 93); `composed-wrapper.test.ts` 163 (554, 473: header and imports 22, helpers 18, AC1 36, AC2 12, AC3 35, AC4 16, AC5 24); `scripted-slot.test.mjs` 50 (170, 145); cases 245 (833, 711). **FIX.7: 286 raw, about 972 at 3.4 and 829 at 2.9: under about 1,050, so proceed.** The checkpoint (source, the sdk file's header and helpers, AC1, the versions): about 117 raw, about 398 at 3.4; its stop is past about 407 measured.

## Test matrix

| AC | case | file | layer |
|---|---|---|---|
| AC1 | the slot form and the transport form of one run; call 2's adapter the scripted identity, the others `createAiSdkBackend().identity`, the tool call intended, dispatched and settled, the kinds and the model payloads equal but for the named fields | `packages/sdk/test/composed-wrapper.test.ts` | fixture-verified |
| AC2 | the option unset over the wrapper, and no wrapper: every adapter the backend's, call 2's tool call dispatched | same | fixture-verified |
| AC3 | drained inside call 1's command, swept by a fresh engine whose run binding carries the wrapper: the first request after `ledger.run.resumed` is the step's call, named; none before the drain | same | fixture-verified |
| AC4 | the kernel's retry: attempt 1 the backend's, attempt 2 the scripted identity, each record its own call and attempt | same | fixture-verified |
| AC5 | the eval subject's call 1 named; the scoring run commits no `model.call.requested` | same | fixture-verified |
| AC6 | the tree scan finds nothing; M5 and M6 each fail it with the file and the name | `tooling/test/scripted-slot.test.mjs` | fixture-verified |
| AC7 | named, the unscripted call, the warning, the kind's pattern, two digests; the landed equality case unchanged | `packages/model/test/scripted.test.ts` | fixture-verified |
| AC8 | M1 to M4 run against their named cases by test-name filter, each module built first; M5 and M6 committed | (not committed) | fixture-verified |
| AC9 | the whole gate on the final tree | — | fixture-verified |

## Progress

- Deliverable 1 (`model`'s `scripted.ts`, `index.ts`, `wire.ts`, README): done. `ScriptModelOptions`; the scripted identity built once after the real client (`SCRIPTED_KIND`, `WIRE_VERSION`, `digest({ kind, version, backend })`); `named` used only for the scripted call's client.
- Deliverable 2 (`sdk`'s `model-route.ts`, README): done. `ModelRouteRequest.wrapper?` inline; `(request.wrapper ?? createModelClient)(config, deps)`; the module doc and the README bullet each gain one sentence.
- Deliverable 5's versions: done. `model` 0.9.0 (`WIRE_VERSION` "0.9.0"), `sdk` 0.18.0, the three peer ranges; `pnpm api` moved only `model`'s `index.api.json` (`ScriptModelOptions`, `scriptModelClient`'s parameter and doc hash), `package.api.json` (version) and `wire.api.json` (`WIRE_VERSION`), and `sdk`'s `index.api.json` (`ModelRouteRequest`'s member) and `package.api.json` (version); `pnpm semver` pass (model major `signature-changed` + minor `export-added`, wire major, sdk major; recorded major for both, the 0.x minor); the lockfile unmoved (a frozen offline install: "Lockfile is up to date").
- AC7: done, three new cases in `scripted.test.ts` (the landed cases untouched; the default equality case now sits at :82–92, moved by the new imports).
- AC1: written in the contract's form, held (the block). AC2 to AC6, AC8: not started.
- **Measured so far** (changed lines, a deletion counted once; no factor): source 83 (`scripted.ts` 45, `model-route.ts` 13, `index.ts` 7, `sdk/package.json` 4, `model/README.md` 4, `model/package.json`, `wire.ts`, `sdk/README.md`, `model-aisdk/package.json`, `reference-agent/package.json` 2 each); AC7 73; the held `composed-wrapper.test.ts` 139 (header, helpers, AC1). The checkpoint's part (source, the sdk file's header, helpers and AC1, the versions) reads 222, against its stop past about 407.

## Gap table

## Evidence log

### The block (2026-12-14T20:24Z to 20:33Z)

- **AC1 in the contract's form fails in both forms.** Run 1 (20:24:58Z): both runs end `ledger.run.failed` `{ reason: "budget_unpriced", cause: "policy" }`. Their records: call 1 (the world's `exchange` helper, a `shell` call) completes; call 2, answered by `scriptedToolCall({ call: "toolu_2", name: "shell", argumentsJson: '{"argv":["/fixture/bin/slot"]}', model: "fixture-model-snapshot", usage: <the helper's message-start usage> })`, records `model.call.failed` `{ error: { class: "transport", retryable: true } }`, charged `output_tokens` 256 `estimated`, `cost_usd` `unpriced`. That happens in the **transport form too** (the world's script serving that exchange), so the slot is not the cause.
- **The probe** (`<scratch>/probe/aisdk-probe.mjs`, never in the tree; the global `fetch` refused, a replay fetch only, a fake credential): `createModelClient` over each backend, one request, `scriptedToolCall`'s exchange and five variants of the same tool call:
  - as landed: wire `start, tool_input_delta, tool_call, finish(tool_use)`; **aisdk `start, tool_input_delta, warning usage_incomplete, error { transport, retryable }`**;
  - with `message_stop` appended: aisdk still `error transport`;
  - the sdk helper's full form (`content_block_stop`, `message_delta.usage`, `message_stop`, a message id): aisdk `finish(tool_use)`;
  - without `content_block_stop`, or without the message id: aisdk `finish(tool_use)`;
  - without `message_stop`: aisdk `warning stream_cut, warning usage_incomplete, error transport`;
  - without `message_delta.usage`: aisdk `tool_call, error transport`.

  So over model-aisdk's backend an exchange needs both `message_stop` and a `message_delta` carrying `usage`, and `scriptedToolCall` (`packages/model/src/scripted.ts:49–95` at this tree, :35–81 at the base) emits neither: its `usage` goes into `message_start` only. model-aisdk maps a chunk its provider layer cannot parse to a `transport` failure (`packages/model-aisdk/src/index.ts:473–486`) and gives `finish` only on the provider's finish part (:466–472). The wire backend accepts both forms, so the landed `scripted.test.ts` case passes there. The composed run's model route builds every client over `createAiSdkBackend()` (`packages/sdk/src/defaults/model-route.ts:113`), so on the landed code no `scriptedToolCall` answer can complete on a composed run, in the slot form or the transport form.
- **The smallest fix, tried and restored** (a diagnostic only; `scripted.ts` restored byte-exact, e090af93… before and after, and `model` rebuilt): in `scriptedToolCall`, `message_delta` carries `usage: { output_tokens }` when the declared `usage` has `output_tokens`, and a `message_stop` event follows it (about 8 formatted lines in `scripted.ts`, a FIX.7 path, with no signature change). With it: the probe's aisdk line reads `start, tool_input_delta, tool_call, finish(tool_use)`, the wire line is unchanged; `model`'s whole suite 95/95 (every landed case unchanged, AC7 included); and AC1 in the contract's form passes every leg (both runs `completed`; call 2's `adapter` exactly the scripted identity and calls 1 and 3 `createAiSdkBackend().identity`; both `shell` calls intended, dispatched and settled `ok` in both forms; the same kinds in the same order) but the payload comparison below. Without declared usage the answer still fails over model-aisdk, so a composed step declares its usage, as AC1 does.
- **The payload comparison** (diagnosed with the sdk helper's well-formed exchange as call 2's answer in both forms, so the runs complete; that form is not the contract's, so it is not taken):
  - with world labels of different lengths (`wrapper-slot`, `wrapper-transport`), `estimate.inputTokens` differed by 1 to 4 tokens on every call (953/951 …): each world's root path holds its label, and the request's heuristic estimate reads the body. Labels of equal length (`wrapper-slot-a`, `wrapper-wire-a`) remove it: a test-form point, kept in the held file;
  - **with them, only `model.call.requested.endpoint.port` differs,** on every call (56774 against 56772): each run's own broker route listener (`endpoint` is the request URL's host and port). The contract excludes call 2's `adapter` and the `request`, `assembly`, `usage`, `cost` and `response` references; `endpoint` is a per-run value of the same kind, not in the list. Under the contract's rule the case stops and returns before widening the exclusion.
- **Proposed** (for the coordinator's ruling): (1) the `scriptedToolCall` fix above, in deliverable 1's `scripted.ts`, with its doc naming the two events and a case in AC7 over model-aisdk's backend (`model` cannot import `model-aisdk`, so the case would sit in `model-aisdk`'s tests or in `sdk`'s new file), or else AC1 to AC5's steps answered by a complete Messages exchange (the sdk world's `exchange` helper), leaving `scriptedToolCall` as landed and recording that it serves only the wire backend; (2) `endpoint` added to AC1's exclusion as the run's own broker port.
- **Green at the commit** (the work so far): `model` 95/95 (0.9 s); `sdk` 147 files, 560 passed and 1 skipped (102.6 s, 20:30:21Z–20:32:04Z, load 4.90 → 29.75, swap 4,573 MB), the base's count; the tooling readers `adoption-graph`, `package-rules`, `contracts-peers`, `reference-agent-graph`, `engine-surfaces`, `glossary`, `licence`, `front-door` and `api-report` 9 files, 202 cases; `pnpm lint:glossary` clean; `pnpm typecheck` 50/50; `pnpm format:check` clean; `pnpm lint` 51/51.

## Evidence report
