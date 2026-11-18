# U6r2 — Public provider and context-edit case coverage

**Stream:** U · **Kind:** review / design addendum
**Researched:** 2026-11-02
**Author:** fresh GPT-6 Astra xhigh worker `/root/u6r2_public_cases`
**Ledger rows covered:** U6r2
**Allocated REQ range:** REQ-DX-800 … REQ-DX-899 (unused)
**Pins:** accepted Heniochos design sources identified by SHA-256 in `U6r2_artifacts/source-read-map.csv`; both frozen unaccepted returns in `frozen-ancestors.json`; no new external repository, runtime or package pin.
**Confidence overall:** medium — concrete source-derived cases and structural checks supplied; fresh independent semantic review and every product evidence gate remain outstanding.

## 1. Scope, frozen history and evidence boundary

This is a separate append-only repair. U6 remains frozen and unaccepted with **7 PASS / 1 PARTIAL / 1 FAIL**; U6r1 remains frozen and unaccepted with **8 PASS / 0 PARTIAL / 1 FAIL**. Neither proposal set has been merged. The full failure report is `docs/planning/reviews/2026-11-02_U6r1_acceptance_provider_failure.md`, recorded 2026-11-02T01:33:05Z. This return does not rescore its eight passing groups or claim acceptance of either ancestor. The manifest preserves all **32 ancestor files**: original primary plus 12 artifacts, first-repair primary plus 18 artifacts, including both return manifests.

U6's 128-row/39-part and U6r1's 190-row/40-part inventories are historical measurements, not proof of semantic completeness. The failed group hid separate web/browser providers behind a coding example and four context edits behind a handle/recovery example. This addendum qualifies U6r1 F1/F2, §3's completeness implication, Question coverage A3 and its proposed FND-U6r1-001. The original count statements themselves stay unchanged.

This unit owns documentation coverage data and examples, no runtime part. Every guide/recipe address is **planned**, every interface is an accepted **proposed pseudotype**, and every new case is **engineered-only**. No example was compiled or run. No paid call, installation, acquisition, browser/server account, model download, Docker use, spike, product code or publication occurred. STOP-PAID remains. Existing requirements and observation gates are unchanged; zero new requirements and zero inferred npm packages.

## 2. Findings

### F1 — Public provider identity must precede grouping

**Claim:** A coding read/edit example cannot discharge the independent web fetch/search or browser adoption contracts, even though they share `ToolProvider` and `ToolRuntime`.
**Status:** VERIFIED as a derivation over accepted design contracts; future behavior not observed.
**Evidence class:** derivation.
**Evidence:** K3 §§3–9 were read in full, especially §6.1 lines1170–1195, §6.5 lines1254–1260 and §6.6 lines1262–1270. They name `heniochos.coding`, `heniochos.web`, `heniochos.browser`, `heniochos.code`, provider search and adapter search, C1 MCP browser and C2 injected-model browser. `public-cases.csv` enumerates their operations before grouping. U1 §§3.1–3.3 and7.1 separate responsibility from package placement and require injected standalone seams.
**Retrieved:** 2026-11-02T01:34:39Z–2026-11-02T01:46:03Z; exact source scopes in `actual-source-reads.csv` and own progress log.
**Counter-evidence:** Not every DTO/tool needs a package or separate guide. File variants share a provider and finite explicit matrix; provider-native browser and diagnostics remain source-declared candidates with missing-binding refusals. No external implementation behavior is asserted.
**Implication for the spec:** DOC-191–195 add distinct provider stories; DOC-184's finite coding cases and DOC-028's separate code-mode cases prevent family-level flattening.
**Outline delta:** CORRECTS OL-004 and OL-064 — standalone breadth must be demonstrated per public responsibility.

### F2 — Context edits require four explicit operations and an honest public seam gate

**Claim:** `replace`, `refresh_prefix`, `rewind` and `omit` require separate concrete calls, projection/epoch oracles and current public-action binding; handle paging and an unspecified recovery preview are insufficient.
**Status:** VERIFIED as design derivation; schema/export convergence remains open.
**Evidence class:** derivation.
**Evidence:** K2 §6.6 lines1124–1148 defines all four cases and E1–E6; §5.2 lines905–919 separates principal inputs from fact-derived state. T2 §4.1 lines299–317 proposes `runs.editContext`, and §4.2 line339 makes context-only rewind distinct from restored-workspace fork. U3 §4.1 lines320–365 supplies immutable operation binding and lost-response reconciliation; U4 §§3.3/3.5 provides typed outcomes and feature refusal.
**Retrieved:** 2026-11-02T01:34:39Z–2026-11-02T01:46:03Z; exact scopes recorded per source.
**Counter-evidence:** K2 gives C0 operation semantics for replace/refresh, while T2's client action is a feature-gated C1 proposal. This is not evidence of an existing C0 executable `ContextPart.edit` export. This addendum does not invent one or promote the client tier.
**Implication for the spec:** DOC-196–199 expose the cases through the actual proposed Engine seam, with X1/X3's C0 in-process binding and receipt schema gate visible.
**Outline delta:** CORRECTS OL-064 — recovery documentation must distinguish projection edits from workspace restoration.

### F3 — Inventory preservation is measurable but does not confer product evidence

**Claim:** The new census retains all190 prior identities/check IDs/routes, adds nine logical facets, changes seven prior rows explicitly and preserves all32 ancestor hashes, with every execution observation still open.
**Status:** VERIFIED for local structural comparison only, as recorded in the final validation artifact.
**Evidence class:** local-measurement.
**Evidence:** `python3 docs/design/U6r2_artifacts/check-repair.py`; `coverage.csv`, `delta.csv`, `delta-from-original128.csv`, `census-summary.json`, ancestor/source manifests and exact preserved observation copies. The checker is read-only and prints its result.
**Retrieved:** exact measurement stamps in `coverage-check.json` and `validation.md`, taken with `date -u +%FT%TZ`.
**Counter-evidence:** All recipes/examples still lack independently observed runnable artifacts, targets, fixture/live/usability/public results. Hashes and 199 rows do not prove semantic coverage; fresh review remains necessary.
**Implication for the spec:** Consume the corrected chain only after independent review; keep all prior proposals and evidence gates open until their actual required evidence exists.
**Outline delta:** CONFIRMS OL-004/OL-064/OL-127 — preserve identity and qualification without manufacturing adoption evidence.

## 3. Census method, provider enumeration and grouping audit

The complete census is `U6r2_artifacts/coverage.csv`: **199 rows, 40 parts, nine added, seven changed, 183 unchanged from U6r1**. DOC-001–190 and their surface identities, human routes and recipe routes are retained. DOC-191–199 add cases, not packages. `delta.csv` stores every exact changed field with before/after values and complete new rows. `delta-from-original128.csv` keeps the original128-to-current comparison visible alongside both frozen histories. `u6-route@1` is unchanged: lowercase/sanitize/trim the identity to a64-character readable slug and append16 hex SHA-256 characters of the original UTF-8 identity; collision refusal remains. Recipe parent/name pairs remain the same40 exact `use-<part>` identities; no recipe installed.

The finite source universe remains69 notes. `source-read-map.csv` retains the original source hashes/read scopes and adds separate U6r2 read scope/disposition/window columns. Twelve accepted sources were reread at relevant bodies; the others are **unchanged historical mappings, not claimed new reads**. `actual-source-reads.csv` identifies the twelve. All247 prior responsibility IDs remain, with corrections to the overbroad context/provider/recovery mappings and granular appended case rows. Historical mapping rows are retained as attributed U6r1 claims; a mechanical copy is not a new audit of their source or a renewed completeness assertion.

The rule is enumerate → source-anchor → positive call → negative oracle → group. Shared implementation, protocol or package is insufficient to merge distinct semantics. `public-cases.csv` is the finite executable-example specification, not an execution report. The following provider census is the first grouping step:

| Named source family or boundary | Explicit coverage | Grouping rationale / disposition |
|---|---|---|
| `heniochos.coding` | DOC-184; CASE-COD-READ/WRITE/EDIT/CASCADE/FIXER/PATCH/GLOB/GREP/SHELL/BACKGROUND/PTY/HANDLES | Finite matrix over one injected ExecHandle provider; every named variant/operation explicit |
| `heniochos.web` fetch | DOC-191; CASE-WEB-FETCH | Separate host/redirect/byte/trust contract |
| `heniochos.web` provider search | DOC-192; CASE-WEB-PROVIDER | Provider execution is reported and route-admitted; no local dispatch |
| Search adapter alternative | DOC-193; CASE-WEB-ADAPTER | Separately admitted package tool through egress; no automatic fallback install |
| `heniochos.browser` MCP local/remote | DOC-194; CASE-BROWSER-MCP-LOCAL/REMOTE/OUTPUT | Shared MCP machinery, distinct browser origin/action/trust/credential/extraction cases |
| `heniochos.browser` in-process adapter | DOC-195; CASE-BROWSER-MODEL | C2 injected model and conserved purpose-tool funding, sandboxed browser |
| Provider-native browser candidate | DOC-195; CASE-BROWSER-NATIVE | Explicit C2 candidate; unsupported until independently bound/admitted, not a shipped family assertion |
| `heniochos.code` | DOC-028; CASE-CODE-CELL/REPLAY/BACKENDS; DOC-080 strategy retained | Isolate and host delegation independent of coding shell; no ambient authority |
| Host `submit` | DOC-184 CASE-COD-SUBMIT, existing DOC-143 | Host-authored final-output tool, not filesystem provider execution; type success still requires K6 acceptance |
| Client `tool_search` / provider hosted tool search | DOC-141 CASE-SURFACE | Hydration/surface responsibility; distinct from web search; native reported search versus pure local index |
| Generic configured MCP providers | DOC-026 CASE-MCP-TRANSPORT/LIST/TASK/INPUT/TRUST | Finite transport, negotiation, listing, trust, result and task matrix; not proxy coverage for browser |
| Optional diagnostics/LSP post-edit hook | DOC-184 CASE-COD-DIAGNOSTICS | C2 source-declared hook with unresolved public binding; planned admitted MCP bridge, typed unsupported until converged |
| Todo/plan, spawn, memory/skills, ask-user | Not K3 built-ins, per §6.1 | Prior map routes to strategies, subagents, instructions and domain/approval input; no invented tool provider or package |

`grouping-audit.md` records the cross-map scan for analogous flattening. Within reread source bodies, registry/pipeline/compiler remain distinct, MCP gains finite nested cases, code mode retains its separate capability path, final submission remains separate from K6 completion, and generic recovery now joins the four edits. Broader prior groups already split by named service/operation remain historical mappings, not fresh semantic endorsements. This repair does not assert that a scan of247 labels equals a full reread of69 notes.

Current reconciliation overrides the old sketches: `heniochos/capability@2` (S3 §3.3, U1 §5.7); `read_handle` at C1 and `read{handle}` at C0 for out/hist/in, `pty_read` for proc, ended proc after resume (U1 §5.6); precondition digests on `effects.effect.dispatched`, not old K3 intent placement (U1 §5.9); `tool` purpose added by T3 §§3.2–3.3. The optional edit fixer keeps its more specific `validation` purpose under K3 §6.2. Source spelling still requiring X1/X3 convergence is never advertised as a runnable export.

## 4. Web provider adoption and oracles

Responsibility: expose bounded fetch and two explicitly different search execution paths to a foreign loop without kernel/compose/server/reference-agent. The adopter supplies public `ToolProvider`, `ToolRuntime`, authority/effect/content/egress/model seams and finite settings. Constructors follow U1's public config/deps convention after schema convergence. `heniochos.web` is a provider ID, not a new npm package. There is no fabricated `webTools()` export.

```ts
// Proposed seam choreography only. admittedWebProvider/runtime/decide/effects/egress
// are injected objects, not asserted imports or a new factory API.
registry = createToolRegistry([admittedWebProvider], { conflicts: 'refuse', sink });
surface = compileSurface({ registry, toolset, model, capabilities, dialect, profile, exposure, hydrated });
prepared = runtime.intake(recordedWebFetchProposal, surface);
// Each valid local call: guard admission -> current decision -> durable effect admission.
outcome = runtime.dispatch(admittedCall, { decide, effects, exec, sink, content, signal, credentials });
// Provider search is received from ModelClient.stream as provider_tool.
// Its effect/usage evidence is recorded as reported; dispatch is NOT called for it.
```

| Case | Positive foreign-adopter story | Required negative oracle |
|---|---|---|
| DOC-191 fetch | Fetch synthetic `https://docs.example.test/a` as GET through the allowed broker route, then follow its redirect to separately granted `static.example.test/b`. Record current destination/method/policy per hop. Apply maxBytes bounded by the source5MB ceiling **before** HTML-to-Markdown conversion. | An ungranted hop forwards zero bytes to that destination; denied address/TLS/method or unenforceable tunnel-only GET bound refuses. An oversized body never reaches conversion. No direct Node fetch, DNS or alternate host network path escapes the sandbox's broker-only hop. |
| DOC-192 provider search | On a declared search-capable model route admitted for `model.call` and `net.search`, compile the provider declaration and consume one `provider_tool` report. Record `placement: provider`, `mediation: reported`, source identity and usage provenance. Local dispatcher count is exactly0. | Policy-disallowed declaration is removed before model dispatch. Unknown/absent provider capability cannot be guessed. A requirement for per-call enforcement cannot be satisfied by reported mediation. Missing usage stays missing/unknown with a funding hold, not zero. |
| DOC-193 adapter search | Deliberately choose an independently admitted search adapter, register it as a ToolProvider, validate a bounded query, authorize its provider/destination/secret scopes, record effect admission and dispatch once through egress. | Removal of a provider declaration cannot silently install, select or dispatch an adapter. Missing admitted adapter/host/credential/price produces typed unavailable/denied/unpriced outcome. Credentials are destination-bound, outside prompt/results. |

K3 §6.5 calls fetch `observe` because GET conventionally reads; `openWorld: true` and the host grant preserve the risk that a server changes state. This is not proof that fetching is harmless. Both fetch and adapter search outputs remain untrusted; labels are not an enforcement boundary. S4 §4.3 makes every redirect a new client request: the broker never follows a route redirect for it. Methods/paths/credential injection require route/inspect visibility; a tunnel's host-only enforcement is insufficient when the required bound includes GET. Re-resolve/check addresses and verified TLS under the current policy. Captured queries, URLs where private, arguments/results and spills are encrypted from first write, separate keystore; explicit current export action is needed for plaintext disclosure.

Alternatives rejected: raw host fetch (bypasses S4), substituting generic MCP discovery (does not test redirects/bytes), dispatching a provider report locally (duplicates execution), treating absent provider support as automatic adapter adoption (adds undeclared authority/dependency). These follow K3 §§4.3/5.4/6.5, S3 §4.3 and S4 §§3.4/4.3/4.11. Producers are own loop, admitted provider/adapter and broker; consumers are tool pipeline, content store, ledger and T3 accounting. Structural surface events precede model requests; local `effects.effect.*` and `egress.request.decided` preserve decisions, while provider effects remain reported. No new event family invented.

```mermaid
stateDiagram-v2
  [*] --> Selected
  Selected --> Refused: missing capability adapter route or current grant
  Selected --> LocalAdmitted: fetch or explicitly selected adapter
  LocalAdmitted --> HopChecked: durable local effect and broker policy
  HopChecked --> HopChecked: redirect is a new checked request
  HopChecked --> Refused: forbidden hop or byte limit
  HopChecked --> UntrustedResult: bounded output validation and capture
  Selected --> ProviderReported: admitted model route executes provider search
  ProviderReported --> Recorded: reported effect and usage only
  UntrustedResult --> Recorded
  Recorded --> Held: usage or external outcome unknown
```

Resource contract: finite request/output/redirect/wall ceilings declared in the future fixture manifest, source5MB pre-conversion limit, encrypted spill under K3 output budget, finite T3 reservation before billable dispatch. This unit does not select a new redirect count or price. Broker outage refuses instead of direct retry; uncertain external effects and missing usage remain held; same effect/charge identities govern reconciliation. Tier C1 round2. **Engineered:** source and exact case/route review here. **Fixture-verified:** future fake redirect/provider/usage/egress negative mutants. **Live-executed:** exact admitted provider/adapter/backend evidence under separate authorization. **Public:** foreign loop and published target/evidence identity. T1/T2/T7 support by design; T8 supports only declared interoperability; T10 weakens until the expanded conformance work is sized by X4.

## 5. Browser provider adoption and bounded host/model boundary

Responsibility: independently adopt browser tools through the ordinary tool pipeline, with browser-specific scope, credential and output contracts. It does not make the viewer/browser app an executor. A foreign loop uses `mcpToolbox(servers, {exec, egress, credentials, sink, trust})` and registers its returned providers; the configured local/remote server and tool names come from the admitted listing, never an invented browser factory. C1 default is MCP; C2 in-process integration adds an injected model callback and no hidden client. K3 §§6.6/7.3/7.7/7.9 are the source contracts, refined by S3's current vocabulary and T3 funding.

| Case | Positive call and data path | Negative oracle / limit |
|---|---|---|
| DOC-194 local MCP | Configure one synthetic stdio browser server with exact binary/admission identity and explicit environment. `mcpToolbox` uses ExecHandle; register listing; `runtime.intake` a navigate call to the permitted origin, then `dispatch` the admitted call. Browser process stays sandboxed with broker-only egress. | Missing sandbox/binary/mapping/capability refuses the claimed browser enforcement. Unknown mapping retains irreversible + mcp.call + untrusted output, even if metadata says readOnly. It cannot satisfy a policy requiring origin/action mediation. |
| DOC-194 remote MCP | Configure a synthetic HTTP peer with credential reference and admitted remote mapping; the same pipeline applies `mcp.call` plus mapped `browser{origins,actions}` and current endpoint egress. | No local containment claim for the remote server. Missing remote enforcement/fidelity needed by policy refuses. No account or hosted execution is implied; this is fixture data only. |
| DOC-194 operations/output | Parameterize navigate, act, observe and extract(schema). Admitted act is irreversible/exclusive on browser context; admitted observe/extract classify observe. Validate structured extraction through K3 §4.8; store page content as encrypted untrusted output. | An unadmitted hint never lowers caution; unknown action/origin denies. Invalid extraction gives `tool_error/output_invalid`, discards structured value and labels text accordingly. Page instructions cannot authorize a new action or export. |
| DOC-195 in-process C2 | An admitted browser adapter receives `DispatchSeams.model`; its generate callback makes every model request through the supplied `ModelClient`, under purpose `tool`, finite current route/authority and `BudgetMeter.reserve` before dispatch. Account canonical model receipts once, then settle proven resources. Browser I/O still uses sandbox/egress. | Hidden vendor model calls, absent model seam, unpriced reservation or missing authority refuse. Unknown/aborted usage retains held reservation; retry preserves attempt/charge lineage. A tool callback does not acquire ambient authority. |
| Shared selector credentials | The admitted host-side selector binding names a secret and destination; current `secret.use{name,destination}` authorizes filling the selected field. The model supplies no secret value and sees no resolved value. | Unbound selector/destination or missing custody refuses; credential value must be absent from prompt, result, page capture and logs. S4's published header-slot broker type is not silently extended into a selector API: X1/X3 must bind the exact selector seam before this positive case can execute. |

The source calls an operation `observe` but K3 §3.5's older browser action example lists navigate/act/extract; S3 §3.3 leaves actions structured. The example therefore requires an **explicit admitted action mapping** and treats unresolved/unknown mapping as unsupported. It does not guess that every observe tool maps safely to extract. The current registry/schema must resolve this spelling before the corresponding positive fixture executes. Similarly provider-native browser toolsets remain C2 candidates, CASE-BROWSER-NATIVE: an explicit capability, mapping, credential boundary and reported-mediation admission are prerequisites, not inferred from MCP support.

Alternatives: generic MCP-only coverage is rejected because it omits origins/actions/selectors/model spending; an in-process ungoverned browser SDK is rejected by K3's injected-model rule; direct provider execution is a qualified candidate, not a replacement for host enforcement. S4's separate custody and deny-first routes apply; the selector operation never grants model-visible secret read. Producers are the host loop, server/adapter, credential mediator and ModelClient; consumers are ToolRuntime, authority/effects, captured-content store and T3 accounting. Records use `tools.mcp.*`, `tools.surface.recorded`, `effects.effect.*`, `model.call.*`, egress decisions and budget receipts. Provider/server reports retain their actual provenance.

```ts
// Proposed interfaces already named by accepted sources; no runnable exports asserted.
providers = mcpToolbox(browserServerConfigs, { exec, egress, credentials, sink, trust });
registry = createToolRegistry(providers, { conflicts: 'refuse', sink });
// C2 admitted adapter delegates each generate request into the injected ModelClient.
reservation = meter.reserve({ key, owner, vector, constraints, binding, expected });
// Only after a durable reservation and current admission:
events = model.stream(toolPurposeRequest, { signal, credentials: mediatedHandle, capture });
// Persist canonical usage, account through its cursor, hold unknown components;
// never sum the same reported attempt again as a second local observation.
```

```mermaid
stateDiagram-v2
  [*] --> Mapped
  Mapped --> Refused: unknown origin action credential or required fidelity
  Mapped --> Admitted: current grants and finite resources
  Admitted --> ModelReserved: C2 tool model call
  ModelReserved --> Admitted: recorded model outcome and accounted usage
  ModelReserved --> Held: unknown usage or lost receipt
  Admitted --> BrowserEffect: sandbox or admitted remote boundary
  BrowserEffect --> OutputInvalid: extraction schema fails
  BrowserEffect --> Settled: validated untrusted content
  BrowserEffect --> Held: act outcome or stop proof unknown
```

Unacknowledged cancellation of an irreversible action remains unknown, never automatic repeated click. Browser origin/action grants and current credential destinations do not survive revocation merely because the server connection is cached. Resource expectations are bounded browser contexts, tool wall time/output bytes, model attempts/tokens/cost and queue/concurrency caps declared by the admitted target; no latency or efficacy claim. C1 MCP round2; C2 in-process/native candidates round3. **Engineered:** explicit cases here. **Fixture-verified:** future mapped/unmapped origin/action/schema/secret-leak/budget mutants. **Live-executed:** separately authorized admitted local/remote targets and model accounting. **Public:** independent loop, declared enforcement/fidelity and observed target manifest. T1/T2/T7 support at design level; T3 depends on actual accounting evidence; T8 is qualified interoperability; T10 weakens with unresolved binding work. No thesis gains observed support.

## 6. Coding, code mode and analogous nested responsibilities

DOC-184 is now a parameterized **finite matrix**, not “coding tools” as a label. `public-cases.csv` contains all14 CASE-COD rows with positive calls, refusal oracles, tiers and source anchors. `codingTools({exec})` remains K3's standalone story, adapted to U1's final config/deps convention only when exports converge. Every file/command path goes through injected ExecHandle and current capability@2. No host filesystem implementation is introduced.

| Explicit coding cases | Positive behavior to exercise | Negative or recovery oracle |
|---|---|---|
| read/write/exact edit | Bounded read + continuation; create with absent preimage; unique atomic multi-edit; repeat successful postimage | Protected/outside path denies; stale preimage refuses; second failing edit writes nothing; duplicate match refuses without replace_all; empty old_text only absent/empty file |
| cascade/patch/model fixer | Record winning normalized stage; free-text grammar or JSON patch wrapper; opt-in validation-purpose fixer | Fuzzy ties/short input/complexity cap refuse; no similarity under replace_all; each patch path scoped; fixer default off and separately budgeted |
| glob/grep | Sandbox rg with explicit ignored-file toggle, match/context limits and spill | Missing binary provider_unavailable; invalid regex intake rejection; denied root no dispatch; no code vector index inferred |
| shell/background/PTY | argv preferred; separate string-shell case; exit code as data; background proc handle; three PTY read windows | Unparsed/unsafe syntax stays irreversible; no sandbox typed refusal; explicit env allowlist; hard timeout; proc ended on resume; cancel cleanup; PTY unavailable typed refusal |
| out/hist/in versus proc | C0 read{handle}; C1 read_handle content paging; pty_read for live session | Erased/redacted/expired/missing/unknown distinct; no ordinal reuse; compaction preserves identity; current captured-content authority independent of pure tool classification |
| host submit | Declare task final schema, validate submit, propose finish, call K6 beforeFinish on committed snapshot | Type-valid but semantic predicate false blocks; schema absent no submit; truncated output never repaired; finite repair attempts; no fabricated verified completion |
| C2 diagnostics candidate | Planned admitted language-server/MCP bridge after committed edit | Exact hook still unresolved, so unsupported until X1/X3 binds it; diagnostics do not undo effects or bypass authority |

Search source limits are200 files/2000 lines by default; PTY windows250ms–30s, <=10000 tokens/read, up to16 live sessions; shell default120s and max30min are **source design knobs**, not performance or executed-limit claims. Their future effect tests belong to each exact admitted target. Captured pre/post images, command text and outputs remain encrypted content. Current U1 §5.9's dispatch-marker precondition placement overrides K3's original intent sketch. `submit` is host-authored pure syntax validation; K6 §§4.2–4.3 owns final semantic completion and current snapshot/fence admission. U2 §3.2's verified coding composition is an optional consumer, never required to adopt the provider.

The separate `heniochos.code` case opens `CodeIsolate.openCell`, runs a source cell, handles each `nested_call` by re-entering ToolRuntime plus guard/decision/effect admission, and feeds a typed result through `Cell.resolve`. A denied nested call is explicit data. Recorded now/random are host callbacks, not ambient clock/random; no filesystem/network/timer imports reach the cell. `llm()` exists only at permitted recursion depth and becomes a budget-carved purpose-subcall, not a hidden browser-style generate call. Every nested effect has parentEffect/nestedOrdinal; replay matches ordinal/binding/argsDigest and serves the recorded result, while mismatch refuses before redispatch. The pure outer script does not make nested side effects pure. Code execution needs its own `code.exec{isolate,limits,bindings}` and never substitutes for OS sandboxing.

CASE-CODE-BACKENDS retains QuickJS-WASM C1 and source-declared C2 V8/Workers/Python alternatives as candidates behind the same seam. Node vm remains rejected. Missing supported/admitted backend refuses; no new package or compatibility promise is inferred. DOC-080 still covers the separate strategy emitting a directive without executable authority.

DOC-026 now has five explicit MCP cases: transports/revision negotiation, paged/cached listing and change, durable Tasks, input-required/legacy roots/sampling, and trust/exposure/result mapping. Without a durable EffectGate, Tasks are not advertised. Resume polls the same encrypted task identity instead of creating again; cancellation without proof stays unknown. C0 input-required refuses; C1 elicitation is an explicit principal.ask; C2 sampling is unsupported unless separately modeled/budgeted. These are case expansions under the existing MCP contract, not new provider families. DOC-141 similarly enumerates strict echo/local validation, per-model edit variants, text wrapping, native/client hydration and exposure. Hosted tool search is not web search. Thus nested public responsibilities are named before grouping; internal normalization fields remain invariants of their owner's case rather than fabricated APIs.

These providers consume authority/effects/sandbox/model/custody seams and produce existing tool/effect/model/content facts. Their foreign-loop consumer owns lifecycle/cancellation. Failure recovery follows current effect identities and known/unknown outcomes, never ad-hoc retries. Alternative giant example/package is rejected by U1 §3/§7.1; a finite matrix under existing routes is smaller and reviewable. No runtime mechanism is newly owned here. **Engineered:** matrix and source joins supplied. **Fixture-verified:** each exact case plus negative mutant remains future. **Live-executed:** platform kill/PTY/model cases require admitted targets and separate authorization. **Public:** independent adopter and closure evidence. C0 round1 baseline, C1 round2 variants/PTY/code/MCP additions, C2 diagnostics/candidates. T1/T2/T7 support; T6 remains contingent on K6 evidence; T9 retains existing backend qualifications; T10's conformance breadth is explicit, not measured minimality.

## 7. Four context edits through the proposed public action

Responsibility: change the P-transcript projection with append-only provenance, epochs and handle continuity. Context editing does **not** erase original content, restore workspace files, clear unknown effects, reset budgets or mint authority. K2 §6.6 provides `ContextEdit` and `ContextEditRecorded`; T2 §4.1 proposes `runs.editContext`. A foreign engine/client can adopt that action around its own loop without kernel, reference CLI or browser app. No executable `ContextPart.edit`, direct RunWriter access, hidden Resumer call or new context factory is invented.

The concrete common fixture is a run at epoch7 with a safe end-of-step4 cursor, a later principal follow-up, and settled suffix effects e12(file edit), e15(test command with recorded exit1) and e16(file read). An unresolved effect e17 remains open work. Content handles out:3 and in:2 already exist. These are **synthetic proposed fixture identities**, not captured runs. Exact cursor/store/run/expected-head and authorized replacement artifacts are bound before submission; future schema validators must reject wrong lineage and split pairs.

```ts
// Actual accepted proposed seam from T2, still gated on public schema/export negotiation.
runs.recoveryOptions({ source, requestedAction }): RecoveryOptions | EngineRefusal;
runs.editContext({ runId, edit: ContextEdit, expectedHead, operationId })
  : ControlOutcome<ContextEditReceipt>;
operations.get({ operationId }): AuthorizedOperationView | EngineRefusal; // U3 proposal

// Explicit planned calls; each has its own immutable request and operation identity.
edit = { op: 'replace', item: completeItem, replacement: authorizedEncryptedRef,
         reason: 'content_state' };                                      // DOC-196
edit = { op: 'refresh_prefix', tiers: ['stable', 'context'],
         reason: 'tool_set_change' };                                    // DOC-197
edit = { op: 'rewind', to: endOfStep4, by: 'principal', reason: 'discard follow-up' }; // DOC-198
edit = { op: 'omit', items: completeStep5Items, by: 'principal', reason: 'hide exchange' }; // DOC-199
```

| Case | Positive projection/record oracle | Refusal and retained-state oracle |
|---|---|---|
| DOC-196 replace, C0 semantics | Replace one complete item's presentation with an already authorized encrypted ArtifactRef, using reason content_state (parameterize credential_pattern/redaction). Append `context.edit.recorded`, epoch8 and changed request manifest; original item event/blob untouched. | Missing/wrong-scope replacement, stale head or unsupported edit refuses. Source and all existing handle bindings stay. Replacing content does not remove the call/result structural pair, prove erasure or erase workspace/verdict/open-work facts. |
| DOC-197 refresh_prefix, C0 semantics | At a safe next-model boundary after an admitted tool/instruction change, refresh selected stable/context tiers; append edit record/epoch8 and record new bytes/digests before next model request. | Invalid tier, missing admitted binding or changed expected head refuses. Historical requests stay immutable; no tool or authority added by prefix text. Prior token-estimation anchor invalidates under T3 §5.1; no stale precision. |
| DOC-198 rewind, C1 | Omit history after step4 exclusively; append new hist span binding, epoch8 and the effects-still-applied receipt at the epoch head. The receipt's settled-effect set is **exactly {e12,e15,e16}**, with each original outcome/ref; it does not invent file rollback or a passing test. | A cursor between call/result, wrong lineage, incomplete prefix or stale/currently denied action refuses. e17 stays unknown/open in S9. out:3/in:2 remain resolvable with original origins; new hist ordinal is above lineage high-water mark. |
| DOC-199 omit, C1 | Omit the complete selected closed step5 item-set, retain step6, append hist binding and epoch8; page omitted span and its nested handles through current content authority. | An item-set splitting a call/result pair, unknown item or stale binding refuses. Source/content and all fact-derived classes persist. Omit does not inherit rewind-only principal-input removal or promise workspace restore. |

K2 E2 mandates step/turn boundaries and no split call-result pair specifically for rewind/omit. The engineered replace/refresh cases also submit at a stable host boundary before next model dispatch; replacement changes item content, not the pair structure. This is a conservative fixture precondition, not a fabricated new lower-level edit API. No request is allowed to observe a partially committed edit/handle/epoch. On crash after commit but before acknowledgement, fold the committed edit and reconcile the same operation; the next request uses epoch8 once, never appends epoch9 for a retry.

**State-manifest oracle:** K2 §5.2's S1 task and S3 pins are not casually discarded. For a principal rewind, E6 removes only rewound S2 later principal inputs from the current manifest; their immutable source/history remains addressable. S4 workspace, S5 plan, S6 verification, S7 recorded runtime facts, S8 handles and S9 open work retain their actual fact-derived state. In this fixture, the file edit e12 is still present, test exit1 is still the recorded verdict evidence, all existing handles remain, and e17 is still open. `omit` changes the projection; no source rule authorizes it to apply rewind's S2 exclusion silently. `replace` changes visible content state; it does not falsify fact-derived classes. `refresh_prefix` updates admitted instruction/tool context, not fact history. Subsequent actual verification may independently invalidate a stale verdict; editing the view does not manufacture a pass.

**Receipt oracle:** enumerate every settled suffix effect, not just known file writes. e12's edit remains applied; e15's command remains executed with its recorded outcome and unknown incidental world effects left unknown; e16 remains an observation, not a mutation to undo. e17 is shown separately as unresolved, not falsely settled. Compare exact effect identities, outcomes and references, not a count or prose summary. Receipt content is encrypted, rendered after current content authorization at the new epoch head, with no hidden raw workspace paths. Only rewind mandates this receipt in K2's source; omit's display must still preserve fact-derived state and must not mislabel itself workspace restoration.

**Action binding:** discover supported method/operation feature first; an unavailable seam returns `engine/feature_unavailable` or negotiated method refusal with no mutation. Preview is advisory, never a permit. Engine admission checks qualified target, expected head, safe boundary, current `run.control`, needed content access/custody, current binding and finite resources; recheck at dispatch where required. A principal action is never a run capability. Loss of authority invalidates plaintext display even for an old accepted receipt. One operationId is bound to immutable request digest and qualified target; same-ID/different-payload refuses. On transport loss, show unknown and query authorized `operations.get` or the converged same-ID method reconciliation. A not-found receipt is not definitive absence of a delayed commit. Never allocate a new ID or change expectedHead automatically; a definite refusal followed by a deliberate revised request needs fresh review/new identity. U3's bounded receipt recovery horizon remains X1/X3 work.

**Tier honesty:** K2's replace/refresh semantics are C0 round1; rewind/omit C1 round2. T2's public client action is a C1 feature-gated proposal. The four calls above are therefore positive **planned** cases through that actual proposal, not a claim that a C0 public ContextPart method exists. X1/X3 must expose a converged C0 in-process edit binding for the C0 cases or keep their public execution unavailable. This is a schema/export gate, not a new product requirement or a silent promotion to C1 semantics.

**Workspace restoration:** `runs.fork({purpose:'rewind',world:snapshot,...})` is a distinct qualified path (T2 §4.2), with source observe/content authority, fresh run.start/grants/budget, eligible snapshot, allowed idempotent reapplication and explicit `workspace_unreconstructable` refusal. Its restored-workspace path stays C2 as T2 specifies. A context receipt never claims that path ran. Ordinary fork C1 in-process/C2 wire qualifications remain unchanged.

```mermaid
stateDiagram-v2
  [*] --> Previewed: supported proposed public action
  Previewed --> Refused: unsafe boundary stale head authority or custody
  Previewed --> Submitted: deliberate immutable request and operation id
  Submitted --> Committed: edit plus epoch handles and receipt
  Submitted --> Unknown: acknowledgement lost
  Unknown --> Committed: same operation reconciles original receipt
  Unknown --> Held: no definitive outcome
  Committed --> Projected: fold source plus append-only edit
  Projected --> NextRequest: new epoch manifest recorded
  Projected --> ContentUnavailable: current access or content state prevents read
```

Alternatives rejected: mutating/deleting source messages (K2 E1), using handle folding as edit proof (failure report), restoring files during context-only rewind (K2 E3/T2), or guessing an executable public method to conceal missing binding (U1/U2 public-only rule). Producers are principal/operator action and engine-bound context host; consumers are P-transcript fold, assembler, handle projection, viewer/client and accounting estimator. Durable data is `ContextEditRecorded{edit,epoch,handles,receipt?}` plus current public operation receipt; exact receipt schema remains X1. Resources: bounded item/span lists, paginated effect receipt, bounded new artifact/manifest, no unbounded full-history read; lower Engine frame/content limits win. No model spend is implied by editing; a later real model request gets ordinary funding. **Engineered:** four calls/oracles here. **Fixture-verified:** independent exact projection/epoch/receipt/handle mutants and crash reconciliation. **Live-executed:** admitted store/engine restart and current-authority target. **Public:** independent adopter and truthful unavailable C0 binding until convergence. T1/T2/T7 support by design; T3 supports estimator invalidation/accounting separation; T10 weakens until the additional public binding is sized. No thesis is observed here.

## 8. Coordinator-only qualification and routing

The following instructions apply only after fresh independent review of this repair. No superseding ancestor CSV row is submitted now because the originals do not yet exist in the shared register. Neither ancestor is described as accepted.

1. Preserve both historical review tallies and all32 hashes. The coordinator first accepts **U6r2** only after its fresh independent review. Then qualify/accept **U6r1** as instruction2 specifies, then qualify/accept **U6** as instruction3 specifies. This is conditional coordinator procedure, not self-acceptance or authorization to merge from this worker.
2. For qualified U6r1, merge its original proposal CSVs unchanged and **immediately append** the FND-U6r1-001 qualification once that original exists, preserving the claim verbatim: **Documentation coverage must join every accepted independently adoptable responsibility to a concrete positive example and refusal oracle before package and target inventory checks**. Retain `open`, full existing rationale, all existing evidence and landings. Append the failed semantic-group history, exact missing families/operations, the now-accepted U6r2's finite case/source joins and remaining schema/target/independent-evidence gates. Counts190 and199 remain historical/design inventories, not completeness or runtime proof.
3. Then, for qualified U6, merge its original proposal CSVs unchanged and **immediately append** the FND-U6-001 qualification once that original exists, preserving the claim verbatim: **Every current part package subpath and released target needs an exact human guide agent recipe public example lifecycle role and executable check joined to one public registry**. Keep `open`, the entire prior rationale/evidence and every original X1/X3/X4/O1 landing. Append that128/39 was historical enumeration, that U6r1's190/40 also missed provider/context cases, and that the **resulting independently reviewed/accepted repair chain including U6r2** is the qualified consumption source. Do not qualify the parent by pointing only at the incomplete first repair. Extend evidence with both addenda, both deltas and this case map; final schema/export/target/executable/usability/public work stays open.
4. Preserve the first repair's exact recipe-name correction and conditional FND-U6-003 qualification. This return makes no new format claim from an unread external specification. The40 identity pairs are carried unchanged; loader/agent-task evidence remains open. Do not replace historical CSV rows or shorten prior rationale/evidence while appending.

| Incoming / preserved item | Disposition here | Resolution / remaining work |
|---|---|---|
| Repair-specific routed findings/observations | None at dispatch (`{}` snapshots) | New U6r2 findings below only |
| FND-U6-001 | Preserve original open proposal; qualify after original merge | Instruction3; X1/X3/X4/O1 unchanged |
| FND-U6-002 | Preserve exact open evidence rule | No product evidence supplied; X4/O1 |
| FND-U6-003 | Preserve inert reader and exact identity repair | Instruction4; original active landings unchanged |
| FND-U6-004 | Preserve selected import/migration rule | No migration execution or scope change; original active landings unchanged |
| FND-U6r1-001 | Preserve open; append qualification after original merge | Instruction2; provider/context map qualifies completeness |
| FND-U6r1-002 | Preserve open scheduling/export contract | First repair's passed group untouched; no new evidence |
| FND-U6r1-003 | Preserve open exact recipe naming contract |40 unchanged pairs, no native loader execution |
| OBS-U6-001–004 | Exact unmerged original proposals remain open | `preserved-parent-observations.csv`; future artifact/target/usability/import/lifecycle evidence |
| OBS-I1-001–003, OBS-E3-001–002, OBS-R5-001–003 | All8 exact historical rows preserved open, no reownership | `preserved-observations.csv`; no runtime/claimed-duration/promotion/export evidence supplied |

No terminal disposition is used for unfinished co-owner work. New follow-ups land only at unaccepted X1/X3/X4/O1. No accepted source owner is assigned new work. No observation is satisfied by this repair.

## 9. Reproducibility, acceptance and return boundary

`check-repair.py` reads/prints only. It independently checks ancestor hashes,69 source hashes, exact199-row delta and original128 retention, all190 route/check identities, no new package rows, recipe names, case/responsibility references and exact CSV mirrors. It does not import an ancestor builder, run a documentation example, modify any ancestor, install anything or write shared state. The own-WIP builder only authors this note's data. `validation.md` records checks and `return-manifest.json` hashes the final primary/artifacts except itself to avoid a self-cycle.

The documentation part's acceptance is **engineered** source-to-case review and structural identity checks, then **fixture-verified** independent executable examples with negative mutants, **live-executed** exact admitted artifact/backend/current authority evidence, then **public** independently consumed guides/recipes and usability/target publication. The latter three did not run. The mechanical PASS reported by the checker is not unit acceptance; coordinator acceptance follows fresh independent semantic review. All original requirements remain unchanged.

## Question coverage

| # | Question / deliverable / criterion | Answered in | Status |
|---|---|---|---|
| Q1 | Hidden provider/context cases | §§2–3; provider census; cases/map | answered as design derivation |
| Q2 | Concrete web/browser/coding examples/refusals and tiers | §§4–6; DOC-191–195; CASE-COD/MCP/CODE | answered at engineered layer |
| Q3 | Append-only chain/census/qualification/evidence gates | §§1/3/8–9; deltas and manifests | answered; independent review pending |
| D1 | Focused addendum, full census/source map/delta, hashes, read-only checks, coordinator instructions | note and artifact manifest | answered source-only |
| A1 | Both frozen returns, all artifacts and review counts unchanged | §1;32-file manifest/check | locally verified; neither accepted |
| A2 | Distinct web/browser authority/egress/model/credential/output | §§4–5;8 explicit provider cases | engineered; runtime unavailable until converged/admitted |
| A3 | Named families and nested cases before grouping | §3; finite public-cases.csv; grouping audit | answered within explicit reread scope; historical maps labeled |
| A4 | Four concrete edits, safe boundaries, immutable source, epochs/handles/receipt/current action | §7; DOC-196–199 | engineered; C0 binding gate explicit |
| A5 | Retain190 IDs/checks/routes, exact field delta, naming, zero inferred packages | §3; check/deltas/recipe identities | locally verified |
| A6 | Requirements/observation gates unchanged, zero new product REQ | §§1/8–9; exact observation copies | answered; all unexecuted |
| A7 | Conditional ancestor qualification only after original merge | §8 | answered; coordinator action pending |
| A8 | Fresh review, closing sections, citations/CSV/landing/hygiene | §9; validation.md | local checks supplied; fresh independent review pending |

## What I did not examine

- Third-party runtime implementations, package releases, current external web docs and historic spikes: out of scope. This repair derives only from accepted Heniochos contracts and does not reassert their external behavior as newly verified.
- Full69-note bodies:12 selected source bodies were reread, all247 historical responsibility/check labels screened. The other57 sources are unchanged attributed history. X1/X3 must repeat the semantic join for later amendments/release convergence; no universal reread claim.
- Exact runnable exports, ContextEditReceipt schema, C0 in-process context action binding, selector credential seam and browser observe-action mapping: deferred to X1/X3. Typed unsupported is mandatory until the existing public obligations are converged; no private shortcut.
- Runnable fixtures, local/remote browsers, provider models, byte/PTY/kill enforcement, real restart and usability/accessibility tasks: deferred to X4's separately authorized evidence plan and the preserved observations. No corresponding evidence supplied.
- Eight passing first-repair groups: not rescored. Their bytes/routing are preserved; changed census fields are only the explicit semantic repair recorded by delta.

## Open questions

1. X1/X3: what exact current public schema/export binds C0 replace/refresh, C1 edit receipts, browser observe/action mapping and selector-only credential filling while preserving the accepted semantics and current operation reconciliation?
2. X4: which exact admitted artifact/runtime/backend tuples and finite independent positive/negative cells realize the199-row census, including candidates only after their public seam exists, without promoting engineered cases to fixture/live/public?
3. O1: after actual chain acceptance, how will synthesis qualify both earlier completeness implications and expose the remaining public-binding/evidence gates?

No operator ruling, purchase or execution permission is needed for this completed source-only return.

## Spec requirements emitted

None. REQ-DX-800–899 is unused. The existing original coverage requirements remain unchanged; this repair supplies missing concrete instances and preserves every observation gate.

## Proposed register entries

Only new U6r2 rows follow, with exact artifact mirrors. No ancestor finding is prematurely superseded. No new or satisfied observation is proposed. Coordinator alone merges after independent review.


### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-U6r2-001,docs/design/U6r2_artifacts/actual-source-reads.csv,Reread accepted public provider context and authority contracts,Heniochos,2026-11-02T01:46:03Z,12 source SHA-256 identities; full K3 sections3–9; targeted others,derivation,Accepted design contracts only;57 other notes carry historical attribution without a reread claim
SRC-U6r2-002,docs/design/U6r2_artifacts/frozen-ancestors.json,Both frozen unaccepted returns and original review history,Heniochos,2026-11-02T01:48:20Z,32 SHA-256 identities,local-measurement,U6 7PASS1PARTIAL1FAIL and U6r1 8PASS0PARTIAL1FAIL preserved; neither proposal set merged
SRC-U6r2-003,docs/design/U6r2_artifacts/coverage.csv,Corrected census with exact190-row and original128 deltas,Heniochos,2026-11-02T01:46:03Z,199rows;9added;7changed;183unchanged;40parts,local-measurement,No new packages; counts do not establish semantic completeness or runnable product evidence
SRC-U6r2-004,docs/design/U6r2_artifacts/public-cases.csv,Explicit provider and four-operation context case matrix,Heniochos,2026-11-02T01:46:03Z,37 planned cases;284 responsibility mappings,derivation,Engineered-only positive calls and refusal oracles; candidates/public bindings remain explicitly gated
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-U6r2-001,U6r2,major,Documentation must enumerate each named public tool provider family and its nested adoption cases before grouping shared interfaces or packages,open,F1/F3; DOC191–195 and finite coding MCP surface and code-mode cases repair the observed provider flattening; current capability handles effect markers funding and selector gates retained; exact schema target and independent evidence still outstanding,X1 schema export and browser action selector binding; X3 provider and semantic convergence; X4 admitted targets and executable evidence; O1 qualified accepted-chain synthesis,docs/design/U6r2_public_case_coverage.md sections3–6; docs/design/U6r2_artifacts/public-cases.csv; docs/design/U6r2_artifacts/source-responsibilities.csv
FND-U6r2-002,U6r2,major,Context-edit adoption must exercise replace refresh_prefix rewind and omit through current public action binding while preserving append-only source epochs handles exact effect receipts and fact-derived state,open,F2/F3; DOC196–199 use the actual proposed runs.editContext and current operation reconciliation; C0 operation semantics do not imply an existing C0 method; no workspace restoration or observation satisfaction; original proposals must exist before coordinator qualification,X1 ContextEditReceipt and C0 in-process public binding; X3 current authority operation and projection convergence; X4 exact independent context-edit cases; O1 qualified accepted-chain synthesis,docs/design/U6r2_public_case_coverage.md sections7–8; docs/design/U6r2_artifacts/public-cases.csv
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U6r2,inference_usd,,USD,not-measured,Worker inference cost not available locally; coordinator accounts once,2026-11-02T01:48:20Z
U6r2,paid_model_calls,0,calls,actual,No paid provider hosted browser or model calls; source reads and documentation checks only,2026-11-02T01:48:20Z
U6r2,elapsed_minutes,,minutes,not-measured,Actual date-u stamps in own progress; no measured active-effort total,2026-11-02T01:48:20Z
```
