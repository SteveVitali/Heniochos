# FIX.7 — The composed run's scripted-response slot

- **Spec:** `docs/tickets/100e_FIX.7__scripted-response-slot.md` (SHA256 `e07c63ca…`, the START's pin), unedited; worker ruling 1 for FIX.7 amends it for this run (below).
- **Branch:** `stevenvitali/heniochos-spec1-fix-7`, base `stevenvitali/heniochos-spec1-fix-6` at `2c29f581` (FIX.7's insert, on FIX.6's close `8eda3519`). PR stacked (opened by the coordinator at landing).
- **Run:** one worker context, under the coordinator's START (`_coordinator/2026-12-14-FIX.7-worker-start.txt`, SHA256 fee5a2b1…). It stopped at AC1 (TICKET-BLOCKED, 2026-12-14T20:33:43Z) with its work so far committed green and resumed at 20:36:23Z under worker ruling 1 for FIX.7; it stopped at the final gate after runs 1 and 2 (21:14:44Z) and resumed at 21:16:42Z under worker ruling 2; it stopped at run 3's LV-11 (21:39:01Z) and resumed at 21:41:00Z under worker ruling 3. Each stop committed nothing new beyond its work so far.
- **Rulings in the run:** worker ruling 1 for FIX.7 (`_coordinator/2026-12-14-FIX.7-worker-ruling-1.txt`, SHA256 093ec222…): (1) `scriptedToolCall`'s exchange is fixed here, with AC1 as its case and a run-only mutant M7; (2) AC1's comparison excludes `endpoint.port` only, `endpoint.host` compared, the equal-length world labels kept. The contract is not edited; the ruling is its amendment for this run. Worker ruling 2 for FIX.7 (`_coordinator/2026-12-14-FIX.7-worker-ruling-2.txt`, SHA256 81579829…): the two v26 failures in T97b's landed real cases (gate runs 1 and 2) are not FIX.7's; one more whole gate (run 3) on 027bad3d as evidence under addendum 9, and its OPEN FINDINGS line on T97b's death case. Worker ruling 3 for FIX.7 (`_coordinator/2026-12-14-FIX.7-worker-ruling-3.txt`, SHA256 f8325638…): one LV-11 retry, alone, on the same tree, with a 1 s log copier, and its OPEN FINDINGS line on plat-100's unnamed failures.
- **Commits:**
  - the work so far (`feat(model,sdk): FIX.7 the composed wrapper slot and the named adapter (work so far, blocked)`, `80e93316`): deliverables 1 and 2, the versions and peer ranges, the API reports, the READMEs, AC7 and the run ledger, green, before the block (T94j's lesson);
  - the change (`fix(model,sdk): FIX.7 scriptedToolCall completes on model-aisdk, and the composed slot's cases (work so far, gate blocked)`, `027bad3d`): stop 1's fix in `scripted.ts` with `model`'s report, `sdk`'s `test/composed-wrapper.test.ts` (new, AC1 to AC5), `tooling/test/scripted-slot.test.mjs` (new, AC6), ADR-392 and its index row, the run ledger; nothing in the tree changed after it, so it is the change commit (worker ruling 2, point 3);
  - then the close (`docs(build): close FIX.7`): the run ledger, this body, DEFERRALS, BUILD_INDEX and the LEDGER. The CI record (`docs/build/logs/ci-FIX.7.json`) is gitignored; the trace is not recorded (§ Verification).
- **ADR:** ADR-392 records the composed slot (`ModelRouteRequest.wrapper`, its default, its carriage, and how a start, a resume and the sweep, a retry and an eval subject see it); the named adapter (the option, the identity, its digest, REQ-KRN-317's reading, ADR-171's equality kept by default and but for the start's `adapter` with the option); why not the warning in the record (option A, the operator's, through REC.2); why no check is weakened and nothing in production reaches it; the wrappers over real content in the leg data; what stays out (SD-190, F1, F4, F5); the versions; what it leaves (D-FIX.7-1's readings); `scriptedToolCall`'s exchange fix (worker ruling 1, decision 9); and the points left to the worker (decision 10).
- **Requirement ids:**
  - **REQ-ARCH-1301** (spec :1102), stamped as a part, fixture-verified (AC1 to AC7) and engineered (ADR-392): a scripted injection inside the composed run is named in the run's own record, by its call's recorded adapter identity, per call and attempt; every condition this slot cannot name is `seam-finding`, unscorable on its leg, never passed (ADR-392 decisions 1, 2 and 6). It stays indexed `deferred(spec)`.
  - **Bound, not stamped:** REQ-KRN-317 (:1945, T35's), every call records its adapter identity and digest, which the scripted identity keeps (its version and its digest over the wrapped backend's identity); REQ-DX-110 (:4472, T94's), `sdk` assembly code adding no mechanism (one optional member and one `??`); REQ-SCOPE-301 (:4795, T26's), the slot is a test-only harness seam with a production default, the census unchanged and no entry added.

## Summary

T100's split found that SD-188's scripted responses composed on the composed run only as the transport's answer, which no run record names, and that the part-level `scripted_response` warning reaches no record either. FIX.7 gives the composed run SD-188's `ModelClient` wrapper slot and names a scripted call in the run's own record by its adapter identity (ruling 1 for FIX.7, option D), with no `contracts` change.

- **The slot** (`sdk`'s `model-route.ts`): `ModelRouteRequest.wrapper?: (config, deps) => ModelClient`, inline, read once as `(request.wrapper ?? createModelClient)(config, deps)` in `buildModelRoute`. The credential-forcing wrap is unchanged. `ComposedRunSeams.model` already carries the member to `composition.model`, so no other `sdk` source line moves. The module doc and the README's "The model route" bullet each gain one sentence.
- **The option** (`model`'s `scripted.ts`): `scriptModelClient(config, deps, steps, options?)` with `ScriptModelOptions { adapter?: "backend" | "scripted" }`, default `"backend"`. With `"scripted"` the scripted call's client is built over the config with `backend.identity` `{ kind: "@heniochos/model#scriptModelClient", version: WIRE_VERSION, implDigest: digest({ kind, version, backend: <the wrapped backend's identity> }) }`, built once after the real client (which still refuses a backend with no digest). Unscripted calls keep the backend's identity; the warning still follows `start`. The module doc now says the warning is in memory only.
- **`scriptedToolCall`'s exchange** (worker ruling 1, stop 1): its `message_delta` now carries `usage: { output_tokens }` when the declared usage has it, and a `message_stop` event follows, so the composed run's model-aisdk backend finishes it; as landed it ended `transport` there. No signature moves.
- **Unchanged:** every record kind and schema, every check (the fence, lease, budget, flow, request decision and recorder run for a scripted call; no broker leg, as for the landed seam), the `scripted_response`, `fault_hop_not_scripted` and `adapter_digest_missing` strings, every landed case, and every package but `model`, `sdk` and the two peer ranges.

## Deviations

Two, each by worker ruling 1 for FIX.7, which amends the contract for this run without editing it:
- **A landed part changed beyond deliverable 1's list:** `scriptedToolCall`'s exchange in `scripted.ts` (a FIX.7 path), since AC1 in the contract's form cannot pass over the composed run's model-aisdk backend with the landed exchange (§ Verification, "The block"). Its case is AC1 (the scripted call's terminal record), its mutant M7.
- **AC1's comparison excludes `model.call.requested.endpoint.port`** beside the contract's named fields: it is each run's own broker route port (56774 against 56772 in the diagnosis); `endpoint.host` stays compared. The two worlds' labels are of equal length (`wrapper-slot-a`, `wrapper-wire-a`), since a label's length reaches the request estimate through the run's paths.

Otherwise every deliverable is built as the contract gives it, and the named cut (AC5) was not taken.

## The landed assertions this change touches

Each file that reads the changed paths (notes.md § 5) passed unchanged in the gate:
- **in `model`:** `scripted.test.ts`' three landed cases (the equality case now at :81–91, moved by the new imports, its text unchanged) and `wire.test.ts`, which reads the package version against `WIRE_VERSION`;
- **in `sdk`:** `model-route.test.ts`, `live-fields.test.ts`, `composed-model.test.ts`, `composed-script.test.ts`, `composed-request-attempts.test.ts`, `engine-resume.test.ts`, `eval-path.test.ts`, `placement.test.ts`, `sidecar.test.ts`, `host-safety.test.ts`, `docs.test.ts` and every other `sdk` case;
- **the kits:** the composition census (`sdk`'s `test/census.ts`, no entry added) and `tooling/test/composition-census.test.mjs` (krn-224); krn-221's member kits; the egress kit; T97c.1's secret census; `tooling/test/sdk-composed-containment.test.mjs` and `tooling/test/sdk-composed-macos.test.mjs`;
- **in `reference-agent`:** `composed-world.ts`' users, `nft1.test.ts` among them, and every other case. No `reference-agent` source changes; only its peer range moves.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | "names call 2 by the scripted identity, dispatches its tool call, and commits what the transport form commits" (`packages/sdk/test/composed-wrapper.test.ts:165`): call 2's terminal record `model.call.completed` (:170, worker ruling 1); both runs `ledger.run.completed` (:171); the digest a `sha256:` one (:172); adapters `[1,1,model-aisdk]`, `[2,1,scripted]`, `[3,1,model-aisdk]` in the slot form (:173) and model-aisdk's on every call in the transport form (:178); `/fixture/bin/slot` ran twice and both `shell` intents settled `ok` in each form (:181); the same kinds in the same order (:186); `model.call.requested` equal but for call 2's `adapter`, `request`, `assembly` and `endpoint.port`, and `model.call.completed` but for `usage`, `cost` and `response` (:187) |
| AC2 | fixture-verified | "keeps the backend's identity on every call, the option unset or no wrapper, and dispatches call 2's tool call" (:192): for the option unset over the wrapper and for no wrapper, each run completes (:201), every adapter model-aisdk's (:202), call 2's tool call dispatched and settled (:207) |
| AC3 | fixture-verified | "names the swept run's first call after the takeover, and no record before the drain" (:216): an engine-started run drained inside call 1's command (`hangingShell`), swept by a fresh engine over the same world whose run binding adds the same wrapper (`engineWorld`'s `create`); the run completes (:247); before the takeover its last record is the drain's `host_shutdown` suspension (:254), its one request model-aisdk's (:255), no payload naming the kind (:256); the first request after `ledger.run.resumed` is `[2, 1, scripted]` (:257) |
| AC4 | fixture-verified | "names the retried attempt its step keys, and leaves attempt 1 the backend's" (:262): `composed-request-attempts.test.ts`' retried form, run 37; it completes (:286), one `context_overflow` retry (:288); adapters `[1,1]`, `[2,1]`, `[3,1]` model-aisdk's and `[3,2]` scripted (:293) |
| AC5 | fixture-verified | "names the subject's first call by the scripted identity, and its scoring run requests no call" (:303): `evalWorld` over `ONE`, the host's run binding carrying the wrapper through `ask`, asked past itself; the subject completes (:326), its call 1 `[1, 1, scripted]` (:327), every later call model-aisdk's (:328); the scoring run commits no `model.call.requested` (:337) |
| AC6 | fixture-verified | `tooling/test/scripted-slot.test.mjs`: "finds no binding of wrapper and no use of the script in the read tree, and the one admitted read once" (:128); "finds each listed form, and reads no comment" (:139); M5 (:165) and M6 (:177), each failing the scan with the file and the name |
| AC7 | fixture-verified | `packages/model/test/scripted.test.ts`, "the named adapter (FIX.7 AC7; ADR-392)": "names a scripted call by the wrapper's identity, every other event the default's" (:138); "keeps the backend's identity on a call no step names, and the warning after the start" (:151); "gives a kind the requested record's pattern admits, and a digest over the wrapped backend" (:159); the landed equality case (:81) unchanged |
| AC8 | fixture-verified | M1 to M4 and M7 below, each building, each failing its named cases on its own assertion, restored byte-exact, none committed; M5 and M6 committed in AC6 |
| AC9 | fixture-verified | the landed files above unchanged; the gate (§ Verification); § Host safety; § Size |
| AC10 | engineered | ADR-392 |
| AC11 | engineered | the LEDGER's CLOSED line for SD-188's half (F2) of the injection-seam finding; D-FIX.7-1 opened; no other row takes a note or a flip; all in the close commit |
| universal | engineered | the gate green; each new behaviour with a test that fails without it (M1 to M7); REQ-ARCH-1301 stamped; ADR-392; BUILD_INDEX row `100e`; LEDGER advanced; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |

## Mutants

Each applied by a scratch script asserting its one match, its package rebuilt (`pnpm run build`) and the built file read for the change before its run, run against its named cases only by a `-t` filter, then restored byte-exact (`scripted.ts` eb2d7377…, `model-route.ts` 228f4ce2…) and rebuilt; never committed (2026-12-14T20:45:10Z to 20:46:12Z):

| mutant | diff | failing cases (each on its own assertion) |
|---|---|---|
| M1, the slot ignored | `const inner = createModelClient(` in `buildModelRoute` | AC1 :173 (call 2 model-aisdk's); AC3 :257 (call 2 after the takeover model-aisdk's); AC4 :293 (attempt 2 model-aisdk's); AC5 :327 (the subject's call 1 model-aisdk's) |
| M2, the option ignored | the scripted client over `config`, not `named` | AC1 :173 (call 2's entry); AC7's first, `scripted.test.ts:142` |
| M3, every call named | `real` built over `named`, after it | AC1 :173 (call 1's entry the scripted identity); AC7's second, `scripted.test.ts:153` |
| M4, the option on by default | `options.adapter !== "backend"` | AC2 :202 (the unset run's call 2 scripted); the landed equality case, `scripted.test.ts:90` |
| M7, the landed exchange (worker ruling 1) | `scriptedToolCall`'s `message_delta` without `usage`, no `message_stop` | AC1 :170, the scripted call's terminal record `model.call.failed` against `model.call.completed` |
| M5 (committed) | `wrapper: createModelClient,` after `fetch: bindings.fetch,` in `reference-agent/src/engine.ts`, in memory | the scan: `packages/reference-agent/src/engine.ts:<line>: binds wrapper: an object-literal member` |
| M6 (committed) | `import * as ns from "@heniochos/model";` and `ns.scriptModelClient(…)` in `sdk/src/defaults/live.ts`, in memory | the scan: `packages/sdk/src/defaults/live.ts:<line>: names scriptModelClient` |

## Host safety

Every new case runs the fixture backend with `no-network.js` first (the sdk file) or reads files only (the tooling scan), over loopback only, per-test temporary roots, no real home and fake credentials; none uses real `/usr/bin/sandbox-exec`, a TTY or a wall-clock sleep. AC3's hold is `hangingShell`'s program, ended by the drain's stop. `HOME` for every test and mutant run was a scratch root outside the worktree. No incident. One command slip, recorded in the run ledger: a stray `pnpm exec --version` at about 20:42:3xZ (the START forbids `pnpm exec`); it named and resolved no binary, and nothing changed.

## Deferrals

- **Opened (kind D, REC.2):** D-FIX.7-1, ADR-392's readings (1) to (11): every injection condition round 1 leaves `seam-finding`, with its reason and round-2 route, and option A (the additive `contracts` change), the operator's. Reading (10) is void: AC5 was not cut.
- **Noted, flipped or closed:** none (ledger lines § 5.1). SD-188's half (F2) of the LEDGER's injection-seam finding closes by its CLOSED line; the rest stays REC.2's through D-FIX.7-1.

## Versions

`model` 0.8.0 → 0.9.0, with `WIRE_VERSION` "0.9.0": its `api/index.api.json` moves `ScriptModelOptions` (added), `scriptModelClient`'s parameter and doc hash, and `scriptedToolCall`'s doc hash; `api/wire.api.json` moves `WIRE_VERSION`'s value; `api/package.api.json` its version line. `sdk` 0.17.6 → 0.18.0: `api/index.api.json` moves `ModelRouteRequest`'s member line, `api/package.api.json` its version line. The peer ranges move by ADR-340 decision 11's rule, with no bump of their own: `sdk`'s and `model-aisdk`'s `@heniochos/model` to `^0.9.0`, `reference-agent`'s `@heniochos/sdk` to `^0.18.0`; their `workspace:*` dev edges do not move. `pnpm-lock.yaml` is unmoved. No other package moves. No `@heniochos` package has been published, so the fix lands at these pre-release versions.

## Verification

The final gate ran three times on the same tree (027bad3d), and run 3's LV-11 ran once more. Each command went through one helper that read the free disk first and recorded the time, `uptime`, the free disk, the swap, `pmset -g batt`'s first line and pmset's last three Sleep, Wake or DarkWake lines, before and after. The host was on AC power throughout, and pmset's last three lines never moved (the latest a Wake at 16:47:23Z, before the run), so no window holds a host sleep. Runs 1 and 2 are kept as evidence; neither failing case is a FIX.7 path.

**Gate run 1** (the START's signal-death rule):

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 20:50:22Z to 20:50:51Z | 50/50, 26.3 s | 4.67 to 6.09; 4,245 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 20:50:5xZ to 21:02:12Z | exit 1: v24.22.2 pass (51/51, `sdk` 565 and 1 skipped, 275.5 s); v26.13.0 fail (`//#test:tooling` 744 of 745, `sdk`'s task cut by turbo) | peak about 21.7; 4,705 of 5,120 MB |

The v26 failure: T97b's stub case in `tooling/test/sdk-composed-containment.test.mjs` ("reaches the stub through the broker's route, the counterpart, …"): `/bin/echo` under the sandbox died `SIGABRT`, `Assertion failed: (bytes_end <= buffer_end), function is_interned, file intern.c, line 63.` This is the watched sandbox-runtime finding.

**Gate run 2** (the whole-gate rerun after run 1's abort):

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 21:02:56Z to 21:03:26Z | 50/50, 28.0 s | 11.24 to 12.98; 4,705 of 5,120 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 21:03:31Z to 21:13:51Z | exit 1: v24.22.2 pass (51/51, 5 m 58.4 s); v26.13.0 fail (`//#test:tooling` 744 of 745, `sdk`'s task cut) | peak about 25.6; 5,420 of 6,144 MB |

The v26 failure: T97b's death case (`sdk-composed-containment.test.mjs:1616`, "kills the case's sidecar inside its last dispatch"). Through the dead broker's port, curl got the host's denial (`Immediate connect fail for 127.0.0.1: Operation not permitted`) where the case requires `Connection refused`. Its run ended `failed`, never a success. Worker ruling 2 found both failures not caused by FIX.7, and its OPEN FINDINGS line records this one.

**Gate run 3** (worker ruling 2's evidence run; a 15 s sampler logged the load and swap):

| command | window | result | load (1 min); swap |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 21:16:42Z to 21:17:09Z | 50/50, 25.2 s | 5.23 to 9.56; 5,420 of 6,144 MB |
| `TURBO_FORCE=true pnpm test:matrix` | 21:17:14Z to 21:28:07Z | 51/51 on v24.22.2 (5 m 11.8 s) and v26.13.0 (5 m 38.1 s); no signal death | 11.92, peak 38.19 at 21:23:55Z, 14.72; peak 5,984 of 7,168 MB |
| `pnpm lv11` (CONF_TERMS by path, floor 50) | 21:28:24Z to 21:36:33Z | exit 1: 58/66, red on scope-104 `corpus-not-supplied` and on plat-100 (v24.22.2 `fail`, v26.13.0 `pass`) | peak 19.49; 5,872 of 7,168 MB |
| `pnpm lv11`, the retry (worker ruling 3), alone | 21:41:10Z to 21:48:44Z | exit 1: 59/66, 6 not run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), red only on scope-104 `corpus-not-supplied`; scope-107, plat-100 (both lines), plat-410 and krn-224 pass | 4.00, peak 8.14, 3.77; 5,808 to 5,792 MB |
| `pnpm format:check` | 21:49:06Z to 21:49:18Z | clean | 3.13 |
| `TURBO_FORCE=true pnpm lint` | 21:49:20Z to 21:49:55Z | 51/51, 0 cached, 33.1 s | 4.68 |
| `pnpm api` | 21:50:00Z to 21:50:11Z | 85 reports written, the tree clean after (no drift) | 4.08 |
| `pnpm semver` | 21:50:13Z | `pass (0 change(s) against HEAD)`; against the base (`--base 2c29f581`) `pass (5 change(s))`, `model` and `sdk` each `required major, recorded major` (the pre-1.0 reading of 0.9.0 and 0.18.0) | 4.00 |
| `pnpm registry:check`, `pnpm schemas:check` | 21:50:17Z to 21:50:27Z | no drift | 4.15 |

LV-11's plat-100 discards each line's test output (`tooling/matrix/node-lines.mjs:87`). The first copier, every 3 s, saw the v24 tooling log only at 0 bytes, so run 3's failing case is not recorded. In the retry the 1 s copier also saw only the empty v24 log: a line's tooling log survives under a second before the next line's start truncates it. Worker ruling 3's OPEN FINDINGS line records this. The same v24 tooling suite on the same tree passed 745/745 in run 3's matrix. `pnpm-lock.yaml` is unmoved.

The watched times in gate run 3's matrix (v24, then v26):
- **`sdk`'s suite:** 565 passed and 1 skipped, 220.7 and 232.2 s (against 271.4 and 247.0 s at FIX.6). `composed-wrapper.test.ts` 17.7 and 18.7 s, its slowest case AC3 at 7.0 and 7.3 s (AC1 3.1 and 5.1, AC2 3.6 and 2.8, AC4 1.5 and 1.8, AC5 2.5 and 1.8 s). `composed-secret-use.test.ts`' first case 1,144 and 1,129 ms.
- **`model`'s suite:** 95/95, 1.82 and 2.40 s. `scripted.test.ts` 45 and 28 ms, `wire.test.ts` 27 and 31 ms.
- **`tooling/test/scripted-slot.test.mjs`:** 4/4, 294 and 272 ms.
- **`sdk-composed-containment.test.mjs`:** 25/25, 49.1 and 52.1 s. The :932 case took 1,353 and 1,181 ms, the fence across two takeovers 3,175 and 2,901 ms, and T97b's death case 1,104 and 1,479 ms.
- **krn-221:** 87.8 and 91.5 s (the trigger is 600 s). The slowest kit children were `ledger` (13.6 and 15.0 s), `effects` (11.2 and 11.0 s) and `sandbox` (9.5 and 10.9 s).
- **The context kit's shards:** 7.8, 5.1 and 4.3 s; 10.2, 4.9 and 5.2 s.
- **The composition census:** 10/10, 50.0 and 35.8 s, no entry added. Its real-tree cases took 12.0, 11.2 and 12.2 s on v24 and 7.4, 8.3 and 8.3 s on v26.
- **T97c.1's census:** 2/2, clean, 4.9 and 5.7 s.
- **`ledger`'s `append.test.ts:94`:** 6.3 and 7.9 s. **`reference-agent`:** 215 passed and 2 skipped, 63.0 and 57.2 s.
- **The tooling suite:** 745/745, 238.8 and 252.2 s. The package-reading checks:
  - adoption-graph 34.4 and 36.0 s;
  - api-report 40.5 and 30.3 s;
  - licence 8.3 and 7.6 s;
  - package-rules 4.1 and 4.5 s;
  - reference-agent-graph 2.5 and 2.4 s;
  - glossary 742 and 686 ms;
  - engine-surfaces 132 and 167 ms;
  - contracts-peers 58 and 53 ms.

No ADR-267 or ADR-271 trigger fired.

**Development runs** (before the gate): after worker ruling 1's fix, `model`'s suite was 95/95 before and after. `pnpm api` moved only `scriptedToolCall`'s doc hash, and `api-report.test.mjs` passed 6/6. The glossary lint was clean. `sdk` and `model` passed typecheck and lint, and prettier passed on the changed files. AC1 to AC5 passed 5/5 and AC6 4/4.

**The trace:** `build-trace.py record` is not run, as at every earlier ticket in this build. Its measurement reads the harness's session transcripts, which the START keeps this run from reading. There is no `runs/FIX.7.trace.jsonl`, and the validator only warns. **ci:** none-declared (locally-green) (`docs/build/logs/ci-FIX.7.json`).

## Size

Hand-written lines, added plus removed by `git diff --numstat` against `2c29f581`, never multiplied:

| deliverable | files | lines |
|---|---|---|
| 1 and 2, the option, the exchange fix, the slot, their docs and the versions | `scripted.ts` 58, `model-route.ts` 13, `index.ts` 7, `sdk/package.json` 4, `model/README.md` 4, and 2 each in `model/package.json`, `wire.ts`, `sdk/README.md`, `model-aisdk/package.json` and `reference-agent/package.json` | 96 |
| 3, AC7 | `scripted.test.ts` 73 | 73 |
| 3, AC1 to AC5 | `composed-wrapper.test.ts` 339 (new) | 339 |
| 3, AC6 | `scripted-slot.test.mjs` 185 (new) | 185 |
| **in all** | | **693** |

The checkpoint read 286: the source, plus the sdk file's header, imports, helpers and AC1 (its lines 1 to 190). That is under the stop at about 407, so the work went on. The whole is 693 against the 600 budget, read at up to about 1,050, and under the 900 cut, so AC5 stayed. The API reports, ADR-392 and the records are not counted.

## Lint and format exceptions

None: no ESLint directive, `prettier-ignore` comment or `@ts-expect-error` was added, and no style configuration was touched.

## Known limits

- **Only a scripted call is named in the run record,** by `model.call.requested.adapter`. The `scripted_response` warning still reaches no record. Naming any other injection needs option A's additive `contracts` change, which is the operator's (D-FIX.7-1 reading (8)).
- **Every other injection condition stays `seam-finding`** in T100's catalogue, and its rows hold at GATE-LIVE-0 (D-FIX.7-1 readings (1) to (7) and (9)).
- **Reading (10) is void:** AC5 was not cut.
- **Two findings stay open for REC.2,** recorded by worker rulings 2 and 3 in OPEN FINDINGS:
  - T97b's death case met a host denial on v26 in gate run 2, beside the watched sandbox-runtime SIGABRT of gate run 1;
  - LV-11's plat-100 names no failing case, as at gate run 3's v24 tooling line.
- **No LV cell is claimed:** T101 to T105 and T121 own the live legs.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
