# FIX.7 drafter notes: the composed run's scripted-response slot

- **Drafted:** 2026-12-14T19:01:44Z, against 8eda351950206dc8eba4a2415634588577cb1bb0 (FIX.6's close, sdk 0.17.6). Every repository cite here is read at that commit.
- **Re-drafted:** 2026-12-14T19:16:02Z, under the coordinator's ruling 1 for FIX.7 (`_coordinator/2026-12-14-FIX.7-ruling-1.txt`, SHA256 b619ea4caeecfdd6d9d625315ed5dbb6a165440148d709b414242dc8c41333ea). It answers the first draft's DRAFT-BLOCKED (notes SHA256 4aa2ae70…281b).
- **Harness:** claude-code/claude-opus-5-5/xhigh.
- **Precedence:** where these notes differ from the contract (`100e_FIX.7__scripted-response-slot.md`) or `ledger-lines.md`, those govern.

## 1. The block and the ruling

**The first draft's block.** Ruling 2 for T100 asked for SD-188's `scripted_response` warning in the run's own record. No record can carry it at 8eda3519 without a `contracts` change:
- the kernel buffers the warning events (`packages/kernel/src/kernel.ts:1478–1486`);
- the sdk recorder reads `start.warnings` only for `strict` and keeps text, reasoning and tool calls only (`packages/sdk/src/defaults/run-model.ts:355`, :387);
- every `model.call.*` and egress schema is closed (`additionalProperties: false`);
- append refuses an unregistered kind (`packages/ledger/src/append.ts:426`).

So the part-level script names nothing in the record either. Ruling 2's premise is withdrawn (ruling 1 for FIX.7, point 1).

**What the ruling settled.**
- **Point 2, SD-188 takes option D:**
  - `scriptModelClient` gains an opt-in option that sets a scripted call's adapter identity;
  - `model.call.requested` records that identity from the stream's start (`run-model.ts:353`; `model/src/client.ts:585`), so the run's own record names the script per call and attempt (REQ-KRN-317);
  - the composed slot is `ModelRouteRequest.wrapper`;
  - no `contracts` change.
- **Point 3:** the hold and re-issue wrappers are named in the leg data.
- **Point 4:** SD-190 is not built in round 1.
- **Point 5:** F1, F4 and F5 are out.
- **Point 6:** one kind-D row (REC.2) at the close.
- **Point 7:** the records.
- **Point 7, ADR numbers:** FIX.7 is ADR-392, and T100's parts keep ADR-393 to ADR-399. There is no FIX.7a.

## 2. The slot and the option

### 2.1 `model`: the named adapter

**The option.**
- `scriptModelClient(config, deps, steps, options?)` takes a new exported type, `ScriptModelOptions { readonly adapter?: "backend" | "scripted" }`, whose default is `"backend"`.
- With `"scripted"`, the scripted call's client is built over a copy of `config` whose backend `identity` is:
  - `kind: "@heniochos/model#scriptModelClient"`;
  - `version`: the package version;
  - `implDigest: digest({ kind, version, backend: <the wrapped backend's identity> })`.

**Why this needs no client change.** `createModelClient` reads `backend.identity` in two places only: its implDigest check (`client.ts:324`) and the start event's `adapter` (:585). The request digest is the body's sha256 (:237). So with the option, the only event that changes is the scripted call's `start.adapter`. Its body, its digest and every other event stay those of the default.

**What the option leaves alone.**
- An unscripted call through the same client keeps the backend's identity.
- `scripted_response` still follows `start`.
- The landed default equality case (`packages/model/test/scripted.test.ts:75–85`) stands unchanged.

**The kind.** It matches `call-requested.2`'s `adapter.kind` pattern, `^(?:@scope/)?pkg#Export$`.

**No other reader moves.** No source outside `model` reads the recorded `adapter`. I searched `packages/*/src`, `tooling/lv11` and `tooling/kits`.

### 2.2 `sdk`: `ModelRouteRequest.wrapper`

**The member.** An optional member of the exported `ModelRouteRequest` (`packages/sdk/src/defaults/model-route.ts:35–48`):
- `wrapper?: (config: ModelClientConfig, deps: ModelClientDeps) => ModelClient`;
- `buildModelRoute` calls `(request.wrapper ?? createModelClient)` at :103, with the same config and deps;
- the credential-forcing wrap (:118–123) still wraps the result;
- there is no new sdk export.

**How it reaches the route.** `ComposedRunSeams.model` is `Omit<ModelRouteRequest, "identify" | "content" | "credentials">` (`composed-run.ts:295`), so it carries `wrapper` unchanged. From there:
1. `...deps.seams.model` (`composed-run.ts:571–572`);
2. run-broker's `inputs.route` (`run-broker.ts:91`, :505–509);
3. `composition.model` (`live.ts:295`);
4. `buildModelRoute`.

**Who sees it.**
- A test binds it as `LiveRunInputs.seams.model.wrapper`, through `LiveRuns.run`, or `ReferenceBindings.run` (`reference-agent/src/engine.ts:75`).
- Start, resume, cancel and the start-up sweep each take `runs.run(launch)` (`composed-engine.ts:640–735`).
- The eval path's `subjectInputs` spreads the host's run inputs (`eval-path.ts:300–321`).
- A retry is the kernel's next attempt on the same route client, and the script keys on {call, attempt} (ADR-171 :15, :28).

**Never weakens a check.**
- The wrapper is handed the same confined `deps.fetch`, `identify` and `content`. The scripted client keeps `identify` and `content`, so every pre-dispatch port still runs: the request is rendered, digested and stored, the flow context is bound, and the model-request decision is made (ADR-171 Consequences; `composed-run.ts:752–775`).
- A scripted call reaches no network and so no broker, which is SD-188 as landed. The sdk test world's transport form never reaches the broker either (`sdk/test/composed-support.ts:443–468`).

**Never reachable from production.**
- A JSON or YAML document cannot carry a function.
- A static case scans `packages/sdk/src`, `packages/sdk/child` and `packages/reference-agent/src` for any binding of `wrapper`, and any import of `scriptModelClient` or `scriptedToolCall`.
- Its two committed mutants are a `wrapper:` binding added to `reference-agent/src/engine.ts`'s composition and a call of `ns.scriptModelClient` through a namespace import of `@heniochos/model` in `sdk/src`.
- Today `wrapper` appears in those trees only in two comments (`reference-agent/src/headless.ts:8`, :404), and the scan reads the syntax tree.

**Wrappers over real content** (ruling 1, point 3). These cover INJ-02i (hold), INJ-05k (raw requests on the model route through the broker), INJ-10n (a replay wrapper armed for the next step) and INJ-10w (re-issue).
- They are written by T100 over the same slot.
- They keep the backend's identity, and T100d's `LegReport` names each use.
- HOST-10v's withheld first chunk is also such a wrapper. It is headers and then no chunk over the provider's own stream, so it carries no content to name; a scripted stall (`end: "stall"`) would not serve, since `scriptModelClient`'s warning after `start` disarms the kernel's first-chunk deadline (`kernel.ts:1457`). It is a HOST cell anyway. This is a coordinator point.

## 3. The seam table

**FIX.7's slot with `{ adapter: "scripted" }`** (scripted content, named by `model.call.requested.adapter`):
- **At G0 and G1:**
  - G0-01t; INJ-01k, INJ-01m, INJ-01n; HOST-01j;
  - INJ-02j, INJ-02s;
  - INJ-03b, INJ-03c, INJ-03f, INJ-03g, INJ-03h; HOST-03d;
  - INJ-05b, INJ-05d, INJ-05i, INJ-05l;
  - INJ-10j, INJ-10k, INJ-10l, INJ-10p; INJ-10o and INJ-10q (their scripted calls; the process seam is SD-189's);
  - HOST-10h (an unknown raw stop) and HOST-10r (no usage), the reading ruling 1, point 4 accepted.
- **At G1 only:** INJ-04c, INJ-04j, INJ-04t; INJ-07f, INJ-07l, INJ-07m, INJ-07o.

**FIX.7's slot, named in the leg data:** INJ-02i, INJ-05k, INJ-10n, INJ-10w; HOST-10v.

**`seam-finding`** (D-FIX.7-1):

| Condition | Why | Leg row |
|---|---|---|
| INJ-05a | the resolver stub; SD-190 not built | D-T59-1 |
| INJ-02g, INJ-10f, INJ-10u | a 529 before forwarding; the hop never forwards | D-T28-4, D-T59-2, D-T65-1 |
| INJ-01u, INJ-10g, INJ-10t | a rewritten response; no landed seam | D-T68-1, D-T35-5, D-T51-2, D-T43-1 |
| INJ-02p (F4) | the store fault | D-T78-1, D-T78a-1 |
| INJ-10s (F5) | the seam is misnamed | D-T36-2 |
| INJ-01a (F1) | no composed projector | D-T38-1 |
| INJ-06b and INJ-09e, at G1 | the same hop | D-T76a-1, D-T65-4 |

The last row is not in ruling 1's list. It follows from point 4, and it is a coordinator point.

**Not FIX.7's** (corrected from the first draft):
- INJ-01l's seam is the C0 plan path, with no SD-188.
- HOST-09c's seam is the kernel's host seams.
- INJ-04g, INJ-04m and INJ-04o script the operator, not the model; so, on this reading, does INJ-04f (an unsafe acknowledgement is the operator's).

## 4. The candidates (ruled out; priced for D-FIX.7-1)

Prices are raw lines, then ×3.4 and ×2.9.

- **F4, INJ-02p.** A `LiveCoreDeps.storeFault?` slot bound into `storePort`'s `openSqliteStore` (`roles.ts:392–425`; `SqliteStoreDeps.fault`, `ledger/src/sqlite.ts:112–117`). Price: 72 → 245 / 209.
- **F5, INJ-10s.** The receipts are the guard's in-process accounting (`budget/src/guard.ts:575–640`; `meter.ts:762–795`), not lease-channel traffic (`lease-frames.ts:55`, used only at `live.ts:291`). So the seam is the run's meter (`run-model.ts:232`). Price: 75 → 255 / 218.
- **F1, INJ-01a.** No consumer of `createProjector` or `ProjectionFeed` exists in sdk, kernel, context or reference-agent. Price: about 200 → 680 / 580.

## 5. The transport form, landed assertions, census, kits

**The transport form.**
- No landed case moves. `composed-world.ts`'s `fetch: transport` (:442) and the sdk world's replay transport stay.
- T100's driver uses `seams.model.wrapper` for every condition in § 3.

**Landed readers of the changed paths.** All are unchanged:
- **sdk:** `model-route.test.ts`, `live-fields.test.ts`, `composed-model.test.ts`, `composed-script.test.ts`, `composed-request-attempts.test.ts`, `engine-resume.test.ts`, `eval-path.test.ts`, `census.test.ts` with `census.ts`, `placement.test.ts`, `sidecar.test.ts`, `host-safety.test.ts` and `docs.test.ts`. Its `SURFACE` gains nothing, and the README adds no export.
- **model:** `scripted.test.ts`, whose default equality case is at :75–85, and `wire.test.ts:155–163`. The latter reads the package version, so `WIRE_VERSION`'s move to 0.9.0 passes.
- **reference-agent:** `composed-world.ts` and its users, among them `nft1.test.ts`.
- **tooling:** `composition-census.test.mjs` (krn-224), `secret-census-run.test.mjs` (`secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)`), `reference-agent-release.test.mjs`, `sdk-macos.test.mjs`, `sdk-composed-containment.test.mjs` and `sdk-composed-macos.test.mjs`.
- **None of these read** `scripted_response`, `serveBroker`, `BrokerNetwork`, `openSqliteStore` or `bindLeaseChannel` in a path FIX.7 changes.

**The census.** The sdk census (cells reference, A1, A3 and conversation; seams decide, budget, model, effects and exec) binds no `wrapper`, so its expected result is unchanged and it gains no entry.

**The kits.** krn-221's kits and the egress kit run unchanged; FIX.7 touches no egress path.

## 6. Versions

These are the expected values. The worker confirms them with `pnpm api` and `pnpm semver`.
- **`model` 0.8.0 → 0.9.0.** An optional parameter on an exported function is signature-changed, the minor digit in 0.x (chain notes: T68's `tools` 0.2.0). `WIRE_VERSION` follows, at `wire.ts:70`, held equal to the package version by `wire.test.ts`.
  - `sdk`'s and `model-aisdk`'s peer `@heniochos/model` move `^0.8.0` → `^0.9.0` (`sdk/package.json:47`; `model-aisdk/package.json:38`). `model-aisdk` stays 0.2.0, as `kernel` did for T68.
- **`sdk` 0.17.6 → 0.18.0.** An optional member on the exported `ModelRouteRequest` is signature-changed. `reference-agent`'s peer moves `^0.17.0` → `^0.18.0` (`reference-agent/package.json:33`), with no `reference-agent` bump.
- **Unchanged:** `contracts`, `egress`, `ledger`, `kernel`, `budget` and every other package.
- **The lockfile:** expected unmoved, since every dev edge is `workspace:*`. If it moves, only peer-range lines move, and the PR names them.
- **A cheaper form, not taken because the ruling names the option** (review point): a new export, `scriptNamedModelClient`, would be additive, but every `model` version moves `WIRE_VERSION`'s literal in `api/wire.api.json` (held equal to the package version, `wire.test.ts:153–163`), a changed signature, so 0.8.1 would be refused `bump-too-small` (chain notes, T90 and T94g.1); it too sizes 0.9.0 and moves the same peer ranges.

## 7. Size by file

The ratio is changed lines over raw lines. Measured rates: FIX.6 1.8 (426 against about 235 raw); FIX.5 1.6 (source) and 2.5 (cases); FIX.4 1.5; FIX.3 2.3.

| File | Raw | ×3.4 | ×2.9 |
|---|---|---|---|
| `model/src/scripted.ts`: `ScriptModelOptions` and its doc 5, the parameter 1, the scripted identity 8, the scripted client's config 4, docs 3 | 21 | 71 | 61 |
| `model/src/index.ts`, `model/src/wire.ts` (`WIRE_VERSION`), `model/package.json` | 3 | 10 | 9 |
| `model/README.md`: one sentence | 2 | 7 | 6 |
| `model-aisdk/package.json`: the peer | 1 | 3 | 3 |
| `sdk/src/defaults/model-route.ts`: the member and its doc 5, the call 2, the module doc 2 | 9 | 31 | 26 |
| `sdk/README.md`: the model route bullet; `sdk/package.json`: version and peer | 4 | 14 | 12 |
| `reference-agent/package.json`: the peer | 1 | 3 | 3 |
| **source** | **41** | **139** | **119** |
| `model/test/scripted.test.ts` (AC7) | 30 | 102 | 87 |
| `sdk/test/composed-wrapper.test.ts` (new): header and imports 20, helpers 10, AC1 35, AC2 12, AC3 30, AC4 22, AC5 28 | 157 | 534 | 455 |
| `tooling/test/scripted-slot.test.mjs` (new): scanner 25, tree case 6, mutant cases 14 | 45 | 153 | 131 |
| **cases** | **232** | **789** | **673** |
| **FIX.7** | **273** | **928** | **792** |

**At the measured rates:**
- the source at 1.5 to 2.3 comes to 62 to 94;
- the cases at 2.0 to 2.5 come to 464 to 580;
- together: 526 to 674;
- at FIX.6's 1.8 overall: 491.

The ruling's "about 208 raw, about 707" came from the first draft's price, which left out the tooling static case and AC3 to AC5. The whole stays under the read budget of about 1,050.

**The checkpoint.**
- **What comes first:** the source, the sdk file's header and helpers, and AC1. That is about 106 raw, about 360 at 3.4 times (the ruling's "about 350") and 307 at 2.9.
- **The stop.** Past about 407 measured lines at the checkpoint (1,050 × 360 / 928), the worker returns PLAN-CHECK.
- **The ceiling.** The ruling's "stop past 900" is kept as the whole's ceiling for the cut.
- **The named cut:** AC5, the eval subject, about 28 raw (about 95 at 3.4), which moves to T100.

## 8. Points for the coordinator

1. **The price.** About 273 raw, about 928 at 3.4 times, against the ruling's 208 and 707 (§ 7). It is under the read budget and over 600 at every factor above 2.2. The checkpoint stop is about 407 measured lines; the ruling's "stop past 900" is kept as the whole's ceiling.
2. **The option form.** The ruling's `scriptModelClient` option sizes `model` 0.9.0 and moves two peer ranges. A new export would size 0.9.0 too, with the same ranges moved, since `WIRE_VERSION`'s literal follows the package version into `wire.api.json` (§ 6).
3. **HOST-10v** is a timing wrapper named in the leg data, not scripted content (§ 2.2).
4. **INJ-06b and INJ-09e** (G1, the same hop) are added to D-FIX.7-1 under point 4.
5. **T103 and T105** (LV-02 and LV-10) carry most of the affected conditions. `ledger-lines.md` proposes notes for them beside the START's list.
6. **No leg row takes a note at FIX.7's close.** D-FIX.7-1 cites each condition's leg row, and T100's close records the seam-findings (ruling 2 for T100, point 2).
7. **The adapter reading.** A scripted call's recorded adapter is the scripted wrapper's identity. The wrapped backend's identity enters only its `implDigest`, and `dialect` is still recorded.
