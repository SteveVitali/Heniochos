# U2 — Reference agent: terminal, headless and ACP surfaces

**Stream:** U · **Kind:** design  
**Researched:** 2026-10-26  
**Author:** GPT-6 Astra xhigh · fresh worker `/root/u2_reference`  
**Ledger rows covered:** U2  
**Allocated REQ range:** REQ-DX-300 … REQ-DX-399  
**Pins (screens, not installed artifacts):**
- `vadimdemedes/ink@07972ffe31c5fa3dffa0c13c1333371c6b2dc639` (root licence) and release `vadimdemedes/ink@26d2c3f83008142061c22267482489588cc3823c` (8.0.0), worker-owned bare cache `/Users/stevenvitali/Heniochos/docs/planning/work/U2/audits/vadimdemedes__ink`.
- `anomalyco/opentui@9a52b652ac15e1afcd34c72250dd02fcb15c9066` (interaction/licence) and release `anomalyco/opentui@85339b24a1056b09bc729f488c99d6cfbe3a6125` (0.7.0), worker-owned bare cache `/Users/stevenvitali/Heniochos/docs/planning/work/U2/audits/anomalyco__opentui`.
- `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116`, shared clone `/Users/stevenvitali/heniochos-audits/earendil-works__pi`; HEAD screen distinguished from package-release metadata.
- `agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2`, shared clone `/Users/stevenvitali/heniochos-audits/agentclientprotocol__agent-client-protocol`; revisions `schema-v1.26.0` and draft `schema-v2.0.0-alpha.9`.
- `agentclientprotocol/registry@a14e6a6509c9243aa5bd61d0bcfe86897522f497`, worker-owned bare cache `/Users/stevenvitali/Heniochos/docs/planning/work/U2/audits/agentclientprotocol__registry`; Registry agent schema at this commit, independent of ACP wire version.
- Registry package identities: `ink@8.0.0` shasum `7023d1e0022c44b54ecab3ac91e306fa00129e9b`; `@earendil-works/pi-tui@1.3.0` shasum `13ef584bb071b0c4ca5b2c20bfac0f2642a613a0`; `@opentui/core@0.7.0` shasum `6aa7580be71abe827bd5a28d6e0b5c97e5fb0b7f`.

Accepted program anchors and individual read stamps are identified in source rows; raw source captures remain in worker WIP. Shared clone HEADs were never moved; non-HEAD blobs were read file-at-a-time with auto-gc disabled. The preserved screen summary is [U2_artifacts/evidence-screen.md](U2_artifacts/evidence-screen.md).

**Confidence overall:** medium — architecture follows accepted contracts; terminal usability, distribution and live product behavior remain acceptance obligations, not measured results.

## 1. Decision and evidence boundary

The reference agent is an optional public-SDK composition with three clients: an accessible CLI/TUI, a one-shot headless command, and an ACP agent adapter. They share U4's schema-defined `heniochos/engine@1` interface. Coding ships at C0; research is a second published composition at C1. No surface reaches a private kernel, ledger writer, approval queue or recovery object. A missing public operation blocks that feature until its public seam exists.

Select **Ink as the terminal-renderer candidate**, behind a small presentation adapter; keep a first-class line-oriented renderer that does not load Ink. Framework evidence and admission limits are in §2. Interactive terminal turns use `turns.keepOpen: true`; headless turns use `false`. The default coding definition binds `verifyRetry(toolLoop)` with an explicit task contract; unconfigured tests never become a fabricated pass. C0 keeps `spawns: 0`; an explicitly selected C1 child-enabled composition adopts `subagents@1` with unchanged root cost/token ceilings. These are proposed designs, not existing product capabilities.

Read windows are logged in `docs/planning/work/U2/progress.md`. Accepted inputs are prior-program evidence: their measurements are not re-run or relabelled as this unit's own measurements. L5 is accepted at `1c278c8`; L3's dependency policy was accepted at `b74a51b` during this unit; §§4–6 are binding input, with production parser/validator/native gates still open (FND-L3-011 qualifies fixture timing and initial probes). K6's completion-gate reconciliation remains unaccepted. This note proposes a consistent U2 binding and routes the remaining mapping to convergence.

Scope: terminal presentation, command/output contracts, reference composition defaults, public call coverage, ACP-facing UX, packaging entry points and their acceptance. Protocol semantics stay with U4/H2; execution, effects, custody and authority remain their parts' responsibilities. No product code, paid call, Docker operation, package installation, live hosted write or model download was performed.

## 2. Evidence and comparative choices

### F1 — One engine client preserves the public-API hypothesis only when recovery is public too

**Claim:** A reference product can exercise the accepted parts through the engine contract, but resume, unpark and fork require explicit public engine methods before their UX may ship.
**Status:** VERIFIED (derivation over accepted interface sketches)
**Evidence class:** derivation
**Evidence:** U4 §§3.3–3.4, §3.13 and §5 define one engine with start/send/cancel/close and durable subscriptions; R4 §§3.3/3.8 and §4.9 require a resumer/unpark and a forker. U1 §6.3 V3 forbids internal or experimental imports in the reference agent. A UI calling `Resumer` directly would introduce a second control plane and bypass U4's per-method authority/idempotency rules. Adding schema methods with those rules preserves the architecture; §3.3 specifies the proposed additions.
**Retrieved:** 2026-10-26T18:50:21Z–2026-10-26T18:56:00Z (accepted anchors read)
**Counter-evidence:** U4 could hide resume inside `runs/send`; that still leaves explicit parked recovery, pinned-code refusal and fork without a documented operation. The current sketches are pre-spec, not published API omissions.
**Implication for the spec:** Ship only features with stable public call coverage; route the method additions and tier reconciliation to X1/X3/H2/S7.
**Outline delta:** CONFIRMS OL-084 and EXTENDS OL-123 with a falsifiable public-call census.

### F2 — The terminal must distinguish turn, run, transport and operation outcomes

**Claim:** Collapsing all four lifetimes into a single busy/done flag would falsely report success on an approval wait, disconnect or uncertain mutation.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation
**Evidence:** K1 §§3, 5.10, 6–7 distinguish idle turns, terminal outcomes and driver suspension; U4 §§3.3/3.9/5.3 distinguish `accepted`, `refused`, `unknown`, cursors, resync and disconnection. A transport loss proves neither cancellation nor task completion; an accepted input proves only a committed receipt, not a finished turn. §4 renders these separately and §5 preserves them in machine output.
**Retrieved:** 2026-10-26T18:50:21Z–2026-10-26T18:56:00Z
**Counter-evidence:** A one-shot script often needs only an exit code; §5 supplies one while retaining the richer result envelope.
**Implication for the spec:** A receipt, a turn end and a terminal run result are different records and different labels.
**Outline delta:** EXTENDS OL-005 and OL-123.

### F3 — Defaults are finite and reproducible, but still assumption debt

**Claim:** U2 can adopt `default@1` and the accepted compaction proposal without claiming their values are calibrated.
**Status:** VERIFIED (as a design derivation; effectiveness unmeasured)
**Evidence class:** prior-program, derivation
**Evidence:** K1 §5.11 and open question 12; K2 §§4.3–4.6/8.4 and open question 12; U1 §5.1 rule 6 and §5.3 rule 7; W1 §§6/8.3 and open question 19. Their values are labelled uncalibrated. Changing the surface must not silently change the plan or reset run-wide counters. The debt records in §3.2 identify each adoption, its effect test and its readout.
**Retrieved:** 2026-10-26T18:50:21Z–2026-10-26T18:56:00Z
**Counter-evidence:** A USD 2 ceiling can end useful work early and compaction thresholds can be dormant on a large window. That is why OBS-K1-004 remains open and settings are visible before execution.
**Implication for the spec:** Publish resolved values and debt status; calibration changes the versioned profile and plan digest, never a hidden constant.
**Outline delta:** CONFIRMS OL-005, OL-084; supports T5 conditionally.

### F4 — Authorized presentation is not permission to persist plaintext

**Claim:** Terminal display, headless output and ACP content delivery need a declared presentation boundary while captured content remains encrypted from its first write.
**Status:** VERIFIED (derivation)
**Evidence class:** derivation, operator-statement
**Evidence:** Q-48; U4 §3.3 `content.read/export` and §3.10; S4 §6 secret-path inventory and §§3/4; S3 §4.7 approval binding. A screen needs plaintext in memory, but no transcript log, draft recovery file, renderer debug dump or JSON capture file follows from that need. §§4–6 request content explicitly and forbid implicit client persistence; content export is a separate recorded action.
**Retrieved:** 2026-10-26T18:50:21Z–2026-10-26T18:56:00Z
**Counter-evidence:** A user's terminal recorder, clipboard, shell redirection or ACP editor may retain delivered text. Heniochos cannot erase those external copies; the boundary must be stated, without pretending a TTY check enforces it.
**Implication for the spec:** Machine output is metadata-only by default; content-bearing non-TTY output requires an explicit plaintext presentation/export selection and authority decision.
**Outline delta:** EXTENDS OL-128; preserves Q-48.

### F5 — Competitors establish the command vocabulary, not Heniochos's safety contract

**Claim:** The five requested comparators support session-oriented agent products, but their useful UX patterns do not establish durable approvals, budget completeness or public-parts conformance for this design.
**Status:** PARTIALLY VERIFIED (accepted audits plus Claude official documentation; no usability trial)
**Evidence class:** prior-program, official-docs, derivation
**Evidence:** P3 §2 and §4–5; P4 §§2–3/6/8 read with P4r1 §5 C3–C5/C9; P6 F12–F14 and §4; [Claude CLI reference](https://code.claude.com/docs/en/cli-reference), command table and print/output/fork/permission flags, and [interactive mode](https://code.claude.com/docs/en/interactive-mode), keyboard and `/diff` sections. The table below is a bounded comparison of those sources, not a fresh full-product audit.
**Retrieved:** accepted-note read window 2026-10-26T18:50:21Z–2026-10-26T18:56:26Z; Claude pages/targeted sections 2026-10-26T18:58:20Z (living docs, no version pin)
**Counter-evidence:** Each product offers much more than these slices; feature lists cannot measure discoverability or accessibility. P4r1 specifically prevents transferring opencode V2 restart recovery to Kilo's V1-derived runtime.
**Implication for the spec:** Reuse familiar navigation, queued-input and diff concepts; derive safety and completion from the engine's typed facts.
**Outline delta:** CONFIRMS OL-005 and OL-084; EXTENDS OL-128.

| Comparator and evidence boundary | Useful pattern | U2 disposition |
|---|---|---|
| Claude Code, official docs only; P6 SDK docs-only | Interactive/default command, print mode with text/JSON/stream JSON, resume/fork, permission routing, integrated diff views | Familiar `run`, `resume`, `fork`, `diff`; machine format explicit; no claim about its internal UI framework or durability |
| Codex, accepted P6 public app-server audit, read through U4's newer transport corrections | Threads/turns/items, steer versus interrupt, per-turn settings, typed file/command items, generated API schemas | Render typed work items; show acknowledged steering separately; use durable approval resources rather than connection-bound server requests |
| opencode, P4 V2 audit | Server/client split, event-backed sessions, schema APIs and ACP session operations; broad extension surface | One engine behind all clients; extensions must not gain UI-side authority; renderer choice independent of adopting its core |
| pi, P3 embedding audit and direct pi-tui screen below | Small loop seam, JSON/RPC and SDK entry points, session tree, main-screen terminal renderer | Clear tree/navigation and an embeddable surface; do not inherit its session-store/policy choices or require the coding-agent package |
| Kilo, P4 plus P4r1 completion | ACP full session set, server command, worktree child fan-out, explicit sandbox escalation | Explicit child receipts and review/merge flow at C1; no copied credential files, inferred restart guarantee or unbounded fan-out |

### F6 — Ink is the best current candidate, conditional on the complete release closure and live terminal tests

**Claim:** Ink's Node-compatible manifest and explicit screen-reader output contract make it the strongest candidate of the three screened frameworks, while OpenTUI's current release fails the Node 24 and release-age constraints and pi-tui needs more application-owned accessibility work.
**Status:** PARTIALLY VERIFIED (static manifest/docs/test reads; no framework executed)
**Evidence class:** inspected-code, official-docs, derivation
**Evidence:** `vadimdemedes/ink@26d2c3f83008:package.json#L1-L16`, `vadimdemedes/ink@26d2c3f83008:package.json#L46-L70`, `vadimdemedes/ink@26d2c3f83008:package.json#L103-L115`; docs at pin `vadimdemedes/ink@26d2c3f83008:readme.md#L2778-L2787` and `vadimdemedes/ink@26d2c3f83008:readme.md#L3087-L3113`; `vadimdemedes/ink@26d2c3f83008:test/screen-reader.tsx#L96-L132` and `vadimdemedes/ink@26d2c3f83008:test/screen-reader.tsx#L199-L212` assert labels/roles and stripped ANSI styles. `anomalyco/opentui@85339b24a105:packages/core/package.json#L72-L90`, `anomalyco/opentui@85339b24a105:packages/core/package.json#L135-L138`; docs at pin `anomalyco/opentui@85339b24a105:packages/web/src/content/docs/getting-started/runtime-support.mdx#L13-L37` and `anomalyco/opentui@85339b24a105:packages/web/src/content/docs/getting-started/runtime-support.mdx#L102-L122`. `earendil-works/pi@22dc6c26f3c5:packages/tui/package.json#L16-L32`, `earendil-works/pi@22dc6c26f3c5:packages/tui/package.json#L43-L62`; `earendil-works/pi@22dc6c26f3c5:packages/tui/src/native-platform.ts#L28-L64`; docs at pin `earendil-works/pi@22dc6c26f3c5:packages/tui/README.md#L5-L16` and `earendil-works/pi@22dc6c26f3c5:packages/tui/README.md#L40-L62`; terminal source `earendil-works/pi@22dc6c26f3c5:packages/tui/src/terminal.ts#L199-L210` and `earendil-works/pi@22dc6c26f3c5:packages/tui/src/terminal.ts#L421-L432`. Primary root grants: `vadimdemedes/ink@07972ffe31c5:license#L1-L10`, `anomalyco/opentui@9a52b652ac15:LICENSE#L1-L21`, `earendil-works/pi@22dc6c26f3c5:LICENSE#L1-L21`; interaction qualification: docs at pin `anomalyco/opentui@9a52b652ac15:packages/web/src/content/docs/core-concepts/interaction.mdx#L150-L178` and `anomalyco/opentui@9a52b652ac15:packages/web/src/content/docs/core-concepts/interaction.mdx#L295-L299`; the complete transitive/binary notice inventory was not.
**Retrieved:** raw pinned file fetches 2026-10-26T18:56:26Z–2026-10-26T18:56:29Z; pi reads 2026-10-26T18:56:55Z–2026-10-26T18:58:20Z; registry metadata 2026-10-26T18:56:54Z–2026-10-26T18:56:55Z (individual source rows)
**Counter-evidence:** Ink pulls React/reconciler/Yoga and more dependencies; pi-tui offers direct rendering control and a smaller manifest. Ink calls its screen-reader support basic, and its noninteractive renderer writes the final dynamic frame at unmount. No library here proves accessible streaming or terminal cleanup on our target matrix.
**Implication for the spec:** Select Ink behind an adapter, keep plain output independent, and make L7 terminal/AT tests and execution of the accepted L3 closure policy by L4/L7 release gates. No fork is selected and no framework code is copied.
**Outline delta:** EXTENDS OL-012/OL-128; qualifies T9 and T10.

| Candidate | Runtime/distribution evidence | Presentation tradeoff | Decision |
|---|---|---|---|
| Ink 8.0.0 | Node ≥22; ESM compiled JS/types; React ≥19.3 peer; Yoga dependency; MIT root grant; published 2026-10-03T11:23:24.474Z | Screen-reader labels/roles/states have static tests; noninteractive dynamic frame deferred until unmount | **Select candidate** for rich terminal only; exact complete closure still needs admission under accepted L3 policy and Node 24 execution by L4/L7 |
| pi-tui 1.3.0 | Node ≥22.19; native helper files shipped, optional loader; MIT; published 2026-10-15T19:14:02.843Z | Main/alternate screen and raw keyboard control; missing Windows helper may lose Shift+Tab distinction; no accessibility guarantee inferred | Keep as replacement candidate if Ink closure or live accessibility fails; do not call it native-free |
| OpenTUI 0.7.0 | Node ≥26.4 with experimental FFI, or Bun; platform native packages; SEA extracts assets; published 2026-10-25T20:49:02.183Z | Rich focus/input; application owns Tab order and text labels; no browser accessibility tree | Exclude current version from baseline: Node 24 incompatibility and <7-day age; Node support exists, so “Bun-only” would be stale |
| Node line renderer (`readline`/streams) | Accepted Node floor, no TUI dependency | Lower visual density; normal text selection and no frame rewrite | Mandatory plain/headless fallback and screen-reader default |
| Build a new rich terminal framework | No upstream adoption evidence | Would own layout, input protocols, Unicode, cleanup and AT behavior | Reject for C0 scope; own only the small view adapter |

The package digests from registry metadata are Ink `7023d1e0022c44b54ecab3ac91e306fa00129e9b`, pi-tui `13ef584bb071b0c4ca5b2c20bfac0f2642a613a0`, OpenTUI `6aa7580be71abe827bd5a28d6e0b5c97e5fb0b7f`. These are candidate identities, **not installed/tested/admitted artifacts**. No direct-package age result covers a peer, transitive, optional, WASM or target-specific closure. Release takes L3 §§4–6 as accepted policy; remaining execution belongs to L4/L7. A newly found dependency failure blocks rich mode's release; it never relaxes the age floor or changes the runtime silently.

### F7 — ACP permissions are an adapter exchange over a durable engine resource

**Claim:** ACP can carry the reference agent's interaction without making an editor's permission response the authoritative approval record.
**Status:** VERIFIED (specification shape and derivation; adapter unimplemented)
**Evidence class:** specification, derivation, prior-program
**Evidence:** `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.json#L341-L376` defines permission requests; `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.json#L1129-L1157` defines allow/reject once/always hints; `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.json#L3436-L3469` defines stop reasons; `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.json#L5643-L5678` distinguishes cancelled from selected permission responses. R4 §7 gives agent session/load/resume/fork mapping; U4 §3.8 and S3 §4.7 keep decisions in the engine.
**Retrieved:** 2026-10-26T18:56:26Z–2026-10-26T18:58:20Z
**Counter-evidence:** ACP's smaller stop vocabulary loses Heniochos cause/verification distinctions, and a client can disconnect before an answer. Full fidelity therefore needs typed metadata and conformance tests, not an assertion that every editor renders every field.
**Implication for the spec:** §6 maps to durable approvals, negotiates only supported features and preserves richer results in namespaced metadata without calling failures `end_turn`.
**Outline delta:** CONFIRMS OL-099; EXTENDS OL-123.

## 3. Part U2-A — reference composition and public call boundary

### 3.1 Responsibility, alternatives and standalone adoption

The composition binds admitted public parts, chooses defaults and exposes the command entry point. The engine owns control and state. The renderer consumes an authenticated `Session`; it owns only input drafts, focus, viewport, selected run and a last-seen cursor. It does not own authoritative run state. A third party can run the CLI against its own conforming engine or reuse its exported renderer with a `Session`, without adopting the Heniochos kernel. A parts adopter can also use the published coding/research definition documents with another surface. The composition itself is optional, not a new mandatory subsystem.

Alternatives: embedding `createAgentSession`-style product APIs is attractive but carries product discovery/storage policy (P3 §4); direct UI calls to parts create a second control plane (F1); an ACP-only core lacks the full engine resource contract (U4 §3.2). The chosen engine client keeps the local C0 convenience and the same schema on C1 transports.

Proposed public pseudo-signatures, not implementation:

```ts
// reference-agent: only stable exports; no imports from ./experimental or source paths
createReferenceEngine(config: ReferenceConfig, deps: PublicBindings): Promise<Engine & Closable>
runTerminal(session: Session, io: TerminalIO, options: TerminalOptions): Promise<ClientExit>
runHeadless(session: Session, request: HeadlessRequest, io: HeadlessIO): Promise<CliResult>
referenceCodingDefinition(input: CodingInputs): DefinitionDocumentJson
referenceResearchDefinition(input: ResearchInputs): DefinitionDocumentJson // C1
// C0 factory composes public server/createEngine and deployment/custody seams;
// X1 settles package placement of engine construction (U4 keeps server composition C1).
```

`ReferenceConfig` carries definition/profile/model references and a deployment profile, never provider secret values. `PublicBindings` carries public factories or existing parts. The factory can instantiate the accepted public assembly binders and engine; after construction every surface uses only `Engine.open` and its `Session` APIs. No surface gets a `RunWriter`, lease, mutable `KernelState`, custody root or raw recovery object. `--connect` replaces construction with a generated client; it does not introduce different UX semantics.

### 3.2 Binding, defaults and assumption records

Reference coding uses `@scope/strategies#verifyRetry` around `#toolLoop`, `context#assemble.tiered`, `context#compact.summarizeOldest`, coding tools, repair→strict argument chain, bounded output handles, admitted instruction sources and `verify#testCommand`. U1's `/@major` slot spelling and strategy package correction replace K7's illustrative kernel exports. Safety defaults are Q-41 sandbox on/fail-closed, deny-first authority and brokered credentials. All are ordinary definition/settings bindings and part of the resolved plan; the UI cannot bypass them.

**Completion contract proposed pending K6:** `verify.stopOn: [tests-pass]` resolves to one `TaskContractRef` naming the same validator instance and declared pass predicate consumed by `verifyRetry`; the strategy cannot request a validator absent from that contract. The interactive onboarding asks for the task's test argv as data or presents an explicitly unverified conversation definition. Headless `--definition coding-verified` refuses admission when the test command is missing. A failing test allows at most two repair rounds after the first test; an errored/not-scorable validator blocks completion with `verification_unavailable` (no infinite interactive escalation). An ordinary conversational answer may end a turn with `verification.not-run`; it cannot be labelled a verified coding deliverable. The UI displays verification independently from the model's prose.

**A3 overlay:** remove `tests-pass`, clear `verify.stopOn`/the resolved task's required validators **and rebind control to `@scope/strategies#toolLoop`**. This is one declared compound treatment, not an isolated validator-only factor. The offline test scorer remains fixed in its separate verification environment. Record the three changes and new plan digest; if an experiment wants a pure gate toggle, it needs a separately specified strategy preserving all other behavior. This closes U2's binding ambiguity, not K6/X1's schema reconciliation or the causal interpretation in X4’s execution of the accepted experiment design.

| Profile field | U2 adoption |
|---|---|
| `default@1` budget | steps 100; model_calls 150; total_tokens 3,000,000; cost_usd 2.00; tool_calls 300; sandbox_ms 1,200,000; turn_wall_ms 1,800,000; spawns 0; recursion_depth 0 |
| Other dimensions | `input_tokens`, `output_tokens`, `run_wall_ms`, `ledger_events` explicitly `not-enforced` where K1 permits C0; total token and active-turn wall limits remain finite; no absent-field infinity |
| Guards | malformed 3; identical tool errors 3; consecutive tool errors 5; no progress 600,000 ms; parallel calls 4 |
| Timeouts | first chunk 60,000 ms; model call 600,000 ms; tool call 120,000 ms; step 900,000 ms; approval 900,000 ms; all waits consume active-turn wall |
| Retry and validation | maxAttempts 3; initial 1,000 ms; factor 2; cap 60,000 ms; jitter and retry-after honored; final-output repair 1; `streamRecovery: retry_step`; `onExhausted: end` |
| Steering | proposed `maxQueued: 16`, `followUpWhenIdle: true`; queue full is visible typed refusal; never discard a prompt silently |
| Interactive lifetime | `turns.keepOpen: true`; end of an answered turn → idle; `/close` ends the run; no automatic budget reset between turns |
| Headless lifetime | `turns.keepOpen: false`; one admitted task; no terminal read or unsolicited approval dialog |
| Compaction | trigger at 0.8 window, constrained by output reserve; target 0.45; keep min(20,000 tokens, 0.15 window); summary cap 2,000; one summary repair; at most 2 compactions/turn; overflow shrink [0.7, 0.5, 0.35] with 1 attempt by default |
| Compaction completeness | deterministic state carrier on; proposed `stateBlockBudgetTokens: 4096`, `minSavingsTokens: 1024`; explicit fallback model role and refusal when no context-window fact/fallback; model-free eviction on refused summary reservation or overflow |
| C1 optional `coding-subagents` | adopts `subagents@1`: lifetime spawns 8, depth 1, concurrent children 4, queue 60 s, cancel grace 10 s; **same root token/USD ceilings**, carved rather than multiplied; ordinary coding remains single-agent |

`resolveEnvelope('default@1', overrides)` is the public `budget` export per U1; every effective field is recorded before the first call. Named model profiles may narrow/override compaction only as recorded rules with capability evidence. `--budget`/`--model` changes before start yield a different plan. Mid-run widening is a public decided effect, not a terminal flag; absent a public extension method the UI offers a new run with explicit settings, never mutates the old one.

| Debt ID | Assumption and reason | Re-check and owner/readout |
|---|---|---|
| AD-U2-01 | All adopted K1 ceilings/guards/timeouts are useful bounds, not calibrated optima; retain upstream proposal to avoid unsupported tuning | OBS-K1-004, proposed execution owner L7 with X4, preserving E2's accepted design/history; distribution of each consumed dimension and knob-effect cases; revisit on model/profile change and before default profile freeze |
| AD-U2-02 | K2's compaction values preserve useful history; 4096 state tokens/1024 minimum saving are explicit U2 provisional values, not measurements | L7 fixture for every knob and forced overflow; X4 live compaction comparison before public performance claims; model/window/template change invalidates evidence |
| AD-U2-03 | Two repair rounds and a 16-input queue bound useful interactive work | L7 effect tests plus X4 coding trials; revisit before public default freeze; three total verification attempts are charged as validation |
| AD-U2-04 | Child-enabled C1 benefits from W1's provisional fan-out profile | OBS-W1-002 stays open, proposed execution owner L7 with X4 using E2's accepted experiment design; profile visible as uncalibrated, opt-in, root envelope fixed |

Each record has `assumption`, `because: design-hypothesis`, source references, model/capability predicate, profile digest, `onModelChange: true`, and a 90-day maximum re-check interval. Publishing a hypothesis does not satisfy its observation obligation. A due rule cannot be used as an experiment factor without the profile rules' required disposition.

### 3.3 Public operations that must exist before the corresponding flow ships

These additions extend **the same engine method registry**, with generated in-process and wire forms. They are proposals to X1/X3 and H2/S7, not claims that U4 already defined them. No private fallback is allowed. Expected-head comparisons prevent a stale view from silently changing a newer run.

```ts
// Proposed stable additions to contracts/engine and generated Session APIs.
// Every mutation has operationId, authority, committed receipt and accepted/refused/unknown.
runs.resume({runId, expectedHead, code: 'pinned', operationId}): ControlOutcome<ResumeView>
runs.unpark({runId, expectedHead, reason, code: 'pinned', operationId}): ControlOutcome<ResumeView>
runs.fork({source: Cursor, purpose, world, openItems: 'refuse', operationId}): ControlOutcome<ForkView>
runs.diff({runId, view: 'recorded-effects', at?: Cursor}): DiffView | EngineRefusal
runs.diff({runId, view: 'workspace-current', expectedWorldHead?: Digest, operationId}): ControlOutcome<DiffView>
// C1 ACP new-session needs a committed idle run, without sending an empty prompt to a model.
runs.start({definition, activation: 'await_input', conversation?, operationId}): ControlOutcome<Started>
// Minimal non-TTY presentation/export profile, proposed C0 clarification of U4 content/export.
content.export({scope: {runIds}, profile: 'presentation@1', plaintext: true,
  destination: {kind: 'client-stream'}, operationId}): ControlOutcome<ExportReceipt>
```

`ResumeView` is a content-free projection of R4's report: state, resumed/revalidated/invalidated counts, unknown effect ordinals, refusals and cursor. No writer or lease escapes. `unpark` requests a gated resume with S7's eligible principal and records `ledger.run.unparked` in that resume's first group, as R4 requires; it does not clear a code/custody/recovery hold. Refused admission leaves the run parked and appends no premature unpark. `fork` returns the new run id, source anchor, world binding and prefix-identity status; never live authority. `DiffView` contains mode, base/head identity, `ArtifactRef`, changed-path count, completeness and stale/unknown flags. Private paths and hunks are captured content accessed through `content.read`. `workspace-current` is the explicitly mutating control variant: it requires an operation id, an eligible observe authorization over the run’s bound workspace, and a decided sandbox observation through the normal effect boundary; its committed result contains the captured diff reference. It includes user changes; `recorded-effects` shows only known effect artifacts and is labelled incomplete if shell writes lack a patch. No arbitrary host `git` execution in the renderer. The recorded-effects variant is a pure authorized projection at a committed cursor. For workspace-current, the engine validates `expectedWorldHead` where supplied and returns a typed precondition refusal on mismatch; it never silently retargets the observation. `DiffView` adds observation identity, observed-at bounds, base/head digests and `consistency: atomic | best-effort`. If the backend cannot provide an atomic snapshot, the view says best-effort and detects/report changes during collection where possible; it is not a safe apply/approval precondition. Retry with the same operation id returns the original captured observation/result, even if the workspace has since changed; an explicit refresh uses a new id and new authority check. Unknown observations are reconciled by the engine, not replaced with a fresh read under the old id. All captured paths/hunks are encrypted from first write.

Resume/unpark/diff and basic plaintext presentation belong to C0 in process; their wire operations follow at C1. Fork is C1 in process, **wire C2 per U4/R4 unless X3 explicitly promotes it**. The ACP agent may use in-process fork at C1 only behind its negotiated feature flags. `activation: await_input` is C1. `presentation@1` authorizes output over the authenticated client stream; it is not a client-specified file path on the server. Its receipt must commit before plaintext bytes leave. U4's table calls C0 export “no content”; X1/X3 must reconcile that with this minimal Q-48 headless path or keep C0 headless metadata-only. The client does not treat a flag as an authority grant.

### 3.4 Every user flow has a public call map

| Flow | Stable public entry points used; no direct part access | Tier / unavailable behavior |
|---|---|---|
| Start coding/research | `Engine.open`, `definitions.validate/put/get`, `runs.start`, `runs.subscribe`, `content.read` | coding C0, research C1; admission issues shown before any model call |
| Explain selected definition and defaults | `definitions.get`, `server.discover`, returned plan/envelope references via `runs.get/events` | C0; unsupported feature named |
| Follow-up / steer | `runs.send(whenBusy: follow_up|steer)`; receipt then committed input event | C0; unknown receipt never shown as delivered |
| Sessions / attach | `runs.list/get/events/subscribe`; titles require `content.read` | C0 in process; C1 socket; observe does not acquire a driver |
| Close / cancel / detach | `runs.close` / `runs.cancel` / close subscription/session | C0; detach never calls cancel |
| Resume / unpark | proposed `runs.resume/unpark` (§3.3) | C0 in process; refuse feature if absent |
| Fork / continue completed run | proposed `runs.fork`, then subscribe new id | C1 in process, C2 wire; no UI-only clone or workspace reset |
| Approve / deny | `approvals.list/watch`, `content.read(preview)`, `approvals.answer(bindingDigest)` | C0 list/answer and run events; C1 cross-run watch; unsupported class disabled |
| Diff / patch review | proposed `runs.diff`, then `content.read` | C0; missing method disables current-workspace view, not a local shell fallback |
| Headless run / wait / inspect | start/get/subscribe/events; explicitly selected presentation export | C0; no TTY reads; result envelope §5 |
| ACP agent | public `expose` adapter receives only `Session`; start idle/send/subscribe/approvals and proposed recovery/fork | C1, feature-gated; schema negotiation §6 |
| Serve local/team | public `server` + deployment supervisor factories; clients `engine-client.connect` | C1, `--tier local|team`; team requires accepted auth/store prerequisites |
| Research evidence / child status | run events and content references; `runs.get/list` for child run ids | C1; no direct retrieval SDK or Spawner calls from UI |
| Notifications | `server.sinks.list/put/test/delete` under server-admin/sink-owner authority | C1; notification never answers approval |

### 3.5 Data, lifecycle, failure, resources and acceptance

Producers: admitted definitions, public engine, tools, kernel, budget, authority and recovery parts. Consumers: all three surfaces, third-party engine clients, eval and trace projections. Durable facts remain their existing kinds: `compose.plan.bound`, `ledger.run.*`, `ledger.turn.*`, `ledger.input.*`, `kernel.strategy.bound`, `authority.approval.*`, `effects.effect.*`, `context.compaction.recorded`, and `subagents.child.*` at C1. UI layout/focus creates no ledger events. A composition census stores instance identity, exercised call, first event or declared silence and fixture id in a release/test artifact, not fabricated run events.

```mermaid
stateDiagram-v2
  [*] --> resolving
  resolving --> refused: definition or custody or enforcement unavailable
  resolving --> connected: public engine session opened
  connected --> admitted: plan and envelope accepted
  admitted --> running: first input committed
  running --> idle: turn ends and keepOpen
  idle --> running: next input committed
  running --> awaitingDecision: durable approval
  awaitingDecision --> running: decided answer or deadline deny
  running --> suspended: driver stopped
  suspended --> running: public pinned resume
  suspended --> parked: crash loop
  parked --> suspended: public authorized unpark
  running --> terminal: engine terminal event
  idle --> terminal: public close
  connected --> detached: subscription closed
```

Renderer failure restores terminal modes and reports a metadata-only diagnostic; a connected daemon run continues, whereas an embedded engine must drain/suspend safely before its host exits. A missing key yields unavailable content and no fabricated transcript. Restore `store_changed` forces re-listing and displays L5's recovery hold; an apparently empty old backup never authorizes an irreversible retry. No client raises a ceiling, weakens sandboxing or supplies grants from repository config. An unresolved engine mutation keeps its original operation id through reconciliation.

Resource targets are explicit hypotheses: 200 rendered transcript items, lazy pages of 100 metadata events, at most 1 MiB visible content per expanded item before paging, frame coalescing at most 20 Hz, no animation in plain/reduced-motion mode, and U4's advertised transport queue limits. Large content stays referenced; renderer caches are memory-only and cleared on scope switch/exit. These limits do not constrain the ledger or drop committed facts. No startup, memory or frame-latency measurement is claimed.

Acceptance: **engineered** — stable exported factories, schema methods and complete call map; **fixture-verified** — import/API-report scan rejects internal/experimental/deep imports, identical plan/events across rich/plain/headless, all bound components exercised (K7 census), tiny-budget and missing-sandbox refusals; **live-executed** — one real coding case, real sandbox/ledger/eval, kill/resume and one deliberate budget stop (K1's minimal composition artifact); **public** — source definition, API/command docs, census and admitted artifact manifests published together. L7 runs these gates; X4 schedules live rounds. C0 round 1, C1 after the live core. T1/T2/T5/T6/T7 **supports** by design; T8 **weakens** novelty of a terminal product by itself; T9 **supports** TS surfaces but **weakens** a zero-native distribution interpretation; T10 **supports conditionally** with wire/fork/children outside C0. T3 is exercised by declared overlays; T4 is displayed with hosting fidelity, not claimed by this native composition.

## 4. Part U2-B — interactive terminal and plain interaction

### 4.1 Responsibility, entry points and alternatives

`heniochos` starts interactive mode when stdin/stdout are TTYs. `--ui plain` explicitly selects the line renderer; `--screen-reader` implies plain output, no animation, no alternate screen and no token-by-token announcements. `--color never` and `NO_COLOR` suppress colour; state always has a text label. Non-TTY use selects the headless contract or prints usage if the input is ambiguous; it never hangs awaiting a hidden keypress. No mouse-only function exists. Rich output is optional convenience; plain mode supports the same permitted controls.

The composition starts with a concise resolved summary: workspace boundary, model/profile, coding/research definition, sandbox enforcement, budget, verification command and custody availability. It does not print credential values or secret paths. Errors link to a typed remedy such as installing an admitted helper or selecting a supported backend. It never suggests a blanket bypass to fix enforcement.

Alternatives are a full-screen multipane application, a scrollback-first chat and a line-only CLI. Choose a scrollback-first rich transcript with temporary overlays; it preserves ordinary terminal navigation and limits layout state. At narrow widths a diff becomes unified and panels stack. The line-only renderer is the accessibility baseline, not a reduced-authority mode. Framework comparison is F6.

### 4.2 Concrete flows and ASCII wireframes

**Start → work → review.** Enter submits when idle; while running the prompt selector states `queue next turn` or `steer next step`. The default is queue, not a surprising interrupt. Ctrl+Enter or `/steer` selects steering only where the terminal can distinguish it; the command works everywhere. Multiline paste is inserted as a draft and never executed as a slash command or approval. A committed receipt changes `sending` to `queued`/`steering`; application of the event changes it to `applied`.

```text
Heniochos  coding-verified     run 01...A    LOCAL / sandbox enforced
model: chosen-model   profile: default@1 [uncalibrated]  verify: pnpm test
budget: $0.42 / $2.00 [estimated]   steps 12 / 100   turn 02:14 / 30:00
-----------------------------------------------------------------------
You       Repair the date parser and run its tests.
Agent     Inspecting the parser.
[DONE]    read src/date.ts                 [open content]
[DONE]    edit src/date.ts                 +8 -2 [review recorded patch]
[RUNNING] pnpm test                       elapsed 4 s [view output]
[PENDING] new registry destination        [review approval A7]
-----------------------------------------------------------------------
Next input: [queue next turn]  /steer changes this explicitly
> |
/help  /sessions  /diff  /approvals  /status  /cancel  /close  /detach
```

**Approvals.** Arrival adds a notice and badge; it never steals input focus. `/approvals` opens a durable list. Select a row to fetch the authoritative preview, show the complete normalized target/argv/scope plus a paged diff or body, and offer only authority-advertised choices. Deny is the initial selection; Enter on the initial dialog does not approve. A separate deliberate `approve once` action confirms the selected normalized scope. Paste cannot activate it. `human-interactive` is unavailable unless S7's service attests presence; `isTTY`, a client flag or a keystroke alone is not the attestation. Unattended clients cannot obtain it.

```text
Approval A7    pending until 19:20Z    class: principal    run 01...A
Requested by: tool install_dependencies     effect 18
Target: registry.example:443    mode: route    methods: GET, HEAD
Credential: package-registry [broker-held; value never shown]
Preview: 3 pages; exact arguments digest 7fd...   [page 1/3]
Scope: once   [run/standing only if authority offers them]
Decision: [Deny]  [Review full request]  [Approve once...]
No decision recorded.  Esc returns to the approval list.
```

The preview carries the exact `bindingDigest`. Any revalidation/staleness error refreshes the resource and requires a new deliberate answer; a changed preview cannot inherit the previous click. `already_resolved` names the recorded resolver/outcome and disables controls. Deadline expiry shows `denied: deadline`, distinct from an explicit deny. Dismissing a view does not resolve it. The scope picker never synthesizes wildcard grants.

**Diff safety.** `/diff` defaults to recorded effect patches, with run/effect/base/content digests; `/diff --workspace` explicitly includes all current workspace edits, labelled as such. Binary changes, renames, mode changes, deleted files, truncated hunks and stale bases have textual markers. Hunk navigation works by keyboard and as numbered pages in plain mode. Approval previews are distinct from after-the-fact diffs: approving an old displayed patch cannot apply a changed patch. A diff view has no automatic apply/revert/commit/push action. A requested revert is a new decided edit with current preconditions, never a hidden workspace reset.

```text
Changes: recorded effects at seq 41     completeness: 1 shell edit unknown
  1  src/date.ts       +8 -2    effect 14   [base matches]
  2  test/date.test.ts +3 -0    effect 17   [base matches]
Selected 1 / 2               unified diff, page 1 / 2
--- src/date.ts @ before
+++ src/date.ts @ after
@@ parseDate @@
- old branch
+ validated branch
[Previous] [Next] [Full content] [Current workspace view] [Back]
```

**Session navigation and forks.** `/sessions` lists IDs/status/age and authorized titles, distinguishing conversation, run and turn. Selecting a running run attaches; selecting suspended offers inspect/resume; parked offers inspect/authorized unpark/cancel, with the blocking reason. Resume is pinned-code by default and never replays settled effects. Completed runs are immutable; a follow-up starts an explicitly related new run via fork where supported, otherwise the UI offers a new task and says history is not being continued.

```text
Conversation C1
  run A  completed / verified    18:10Z
  |-- run B  idle                fork of A @ seq 32 / shared workspace
  `-- run C  suspended: parked   fork of A @ seq 32 / copy-at-head
Selected C: five resumes without progress; no automatic retry
[Inspect] [Show recovery reason] [Request unpark] [Cancel]

Fork preview: source A @ seq 32, quiescent boundary
History: inherited    Workspace: copy-at-head [validity checked by engine]
External effects: jailed replay policy    New run and new budget required
[Back] [Create fork]   No filesystem rollback is implied by this choice.
```

The fork screen names inherited effects, workspace mode and whether the historical workspace is reconstructible. `workspace_unreconstructable`, non-boundary, open-effect and erased-content refusals stay visible. Snapshot-restored historical files are C2 per R4; C1 does not promise “undo all files.” The UI consumes lineage fields from public run summaries; if those fields are absent, the tree feature is unavailable until the schema exposes them.

**Disconnect/reconnect.** Freeze outgoing controls, mark provisional deltas as incomplete, retain the last committed cursor in memory and reconnect with bounded backoff. Re-list pending approvals before enabling answers. Retry an uncertain mutation only with its original operation id. A control receipt does not settle an effect reported unknown; recovery probes/reconciliation are engine work. `store_changed` clears stale selection and reports a recovery hold; history loss shows a gap and earliest cursor, not a continuous transcript. Deltas are not replayed. A failed reconnect offers retry, metadata inspection and detach, never an invented final answer.

### 4.3 Keyboard, accessible output, state and resources

| Action | Rich mode | Plain/screen-reader equivalent |
|---|---|---|
| Navigate controls | Tab/Shift+Tab, visible named focus; numbered command fallback | numbered actions or slash command; normal line editing |
| Inspect tool/diff/content | focus + Enter; page keys; escape to transcript | `/show <item>` and `/page next`; labelled beginning/end |
| Status changes | coalesced text badges, optional motion disabled | one line per committed transition; one completed content block, no delta chatter |
| Cancel run | `/cancel`; Ctrl+C with an empty draft while running invokes the same explicit run cancellation | `/cancel`; signal handling as §5 |
| Exit versus cancel | `/detach` closes client; `/close` closes idle run; `/cancel` cancels run | same commands; no ambiguous “stop” button |
| Help | `/help` and focusable help | full text command list and exact permitted choices |

Ordinary draft text is not silently cleared by a cancellation shortcut; it remains in memory for the user to review. Ctrl+C when editing clears/returns to a visible command prompt without approving anything; a second action is required for run cancellation if the draft had focus. Rich raw-mode handling and process signals must share one documented action dispatcher; `SIGINT` when no editable draft is active follows §5. No default shell escape (`!`) executes arbitrary text outside the engine.

All untrusted text is rendered as text: strip executable terminal control sequences including OSC clipboard/title commands, escape bidi/control characters visibly where needed, and do not auto-open URLs or images. UTF-8, combining marks, CJK width, wrapping, resize and pasted CR/LF receive fixtures. Do not remove meaningful language characters to make width calculations simpler. Long command arguments can be paged/copy-reviewed; the summary never pretends a truncated body is the authoritative request. Clipboard/export actions require explicit user selection; no automatic persistence. A local encrypted draft feature, if later added, must use the same custody/content path, not a plaintext settings file.

```mermaid
stateDiagram-v2
  [*] --> observing
  observing --> drafting: user types
  drafting --> sending: submit with operation id
  sending --> queued: accepted receipt
  sending --> uncertain: connection lost
  uncertain --> queued: same operation id reconciled
  uncertain --> refused: definite refusal
  observing --> reviewing: user opens approval or diff
  reviewing --> answering: deliberate eligible answer
  answering --> observing: decision committed or already resolved
  reviewing --> observing: dismiss without answering
  observing --> disconnected: transport lost
  disconnected --> observing: replay and approval refresh complete
```

No surface invents durable UI state. Producers are principal input and engine facts; consumers are the renderer/assistive technology and public Session commands. Authority is checked by the engine on every action and content read. Plain output uses normal stream backpressure; rich output uses §3.5's bounded viewport/cache. Renderer exceptions restore cursor, raw mode, bracketed paste and alternate screen in a finally path; an uncatchable kill is tested for the terminal's recoverable state and documented remedy, not guaranteed cleanup.

Acceptance: **engineered** — one view/action model, named focus order, plain parity and sanitization; **fixture-verified** — all flows with keyboard only, 40/80/120-column layouts, resize, Unicode, malicious OSC/bidi, approval arrival during paste, expired/stale/already-resolved approvals, disconnect at every mutation boundary; **live-executed** — macOS/Linux terminal runs plus VoiceOver and an additional screen-reader/platform combination selected by L7, with disabled colour/motion; **public** — documented shortcuts, limitations and supported cells. C0 round 1 for plain/rich single run, C1 for trees/children/socket reconnect. T2/T7 **supports**; T10 **weakens** from terminal/AT test work and is mitigated by line-mode parity. No accessibility compliance claim exists before those live cells pass.

## 5. Part U2-C — headless and CI client

### 5.1 Responsibility, boundary and invocation

Headless mode is a deterministic transport from one explicit request to typed engine facts and a process exit. It never reads a terminal, launches onboarding, accepts consent embedded in a prompt, or changes policy because stdout is redirected. A third party can embed `runHeadless(Session, request, io)` or parse the versioned output without the TUI. The pure formatting layer accepts public engine projections, not internal ledger rows. Alternatives are a final JSON object only (simple but loses early run identity), raw engine events only (lacks a client result and process contract), or an interactive mode with `--yes` (cannot prove eligible authority). Provide final JSON and framed JSONL, with identical semantics; human text is explicitly non-machine-stable. Claude's print/stream formats and pi's JSON/RPC separation motivate the distinction (F5), not the safety semantics.

```text
heniochos run --definition coding-verified --prompt-file task.txt --format jsonl
heniochos run --request-file request.json --format json --content plaintext
heniochos run wait <run-id> --format jsonl --wait-ms 30000
heniochos run inspect <run-id> --format json
heniochos acp --protocol v1
heniochos serve --tier local
```

`--prompt-file -` reads one bounded UTF-8 prompt until EOF; `--request-file -` reads one JSON request instead. They are mutually exclusive, stdin is never a multiplexed control channel, and neither content nor credentials belong in process arguments. Proposed input maximum is 1 MiB before admission; larger inputs use declared content references. Request fields are definition/profile/model references, prompt or content references, cwd/workspace binding, public envelope overrides, operation id, output preference and explicit authority references. Unknown fields, invalid UTF-8, malformed JSON and conflicting switches fail before creating a run. Deterministic argument precedence is CLI scalar override > request > named profile; the resolved plan records every override. Secrets remain broker/custody references. No tool subprocess inherits the entire client environment.

```ts
type HeadlessRequest = {
  schema: 'heniochos/cli-request@1'; definition: DefinitionRef;
  input: {text: string} | {content: ContentRef}; operationId: string;
  workspace: WorkspaceRef; overrides?: PublicSettingsPatch;
  content: 'references' | 'plaintext'; approvals: 'deny' | 'external';
};
type CliResult = {
  schema: 'heniochos/cli-output@1'; kind: 'result'; outputSeq: number;
  runId?: RunId; cursor?: Cursor; operation: ControlOutcomeSummary;
  observed: RunStatus | 'not_admitted' | 'unknown'; terminal?: TerminalOutcome;
  verification: VerificationSummary; usage?: BudgetSummary;
  content: ContentRef[]; outputComplete: boolean; exitCode: number;
};
```

`TerminalOutcome`, verification and usage retain accepted typed causes and actual/estimated/missing provenance. They are not reconstructed from assistant text. Final JSON contains this envelope and bounded content references, not an in-memory transcript. Plaintext content mode uses an explicit authorized `presentation@1` receipt (§3.3) before bytes are emitted. Until that convergence is accepted, C0 headless is metadata/reference-only. Human terminal presentation remains a separate authorized view. The client never writes a transcript/debug spool automatically; a user choosing plaintext and redirecting it deliberately creates an external copy beyond Heniochos erasure control.

### 5.2 Framing, streaming and failure contract

JSONL is UTF-8 with one complete JSON object and LF per line; stdout contains no logs, ANSI sequences, progress bars or package banners. Stderr receives bounded, content-free diagnostics with stable error codes. Records share `schema`, `outputSeq` (client-local monotone integer) and `kind`. `cursor` is the opaque engine cursor, never interchangeable with `outputSeq`.

| Kind | Meaning and durability |
|---|---|
| `hello` | schema/version, selected format, content mode and feature support; not run admission |
| `receipt` | engine accepted/refused/unknown operation with operation id and run id if known; accepted means committed input only |
| `event` | committed, authorized engine event projection with cursor and content references; replay can repeat a cursor |
| `delta` | optional opt-in provisional text; droppable, never authoritative, absent in final JSON and after replay |
| `approval` | durable id/class/deadline/state and preview reference; never a request for stdin consent |
| `resync` | retention gap/store change/earliest cursor; consumers must refresh rather than assume continuity |
| `content` | explicitly authorized plaintext chunk with content reference, offset and final flag; separate from metadata events |
| `result` | exactly one on a graceful ending when stdout remains writable; terminal facts or an explicitly nonterminal/unknown observation |

Proposed maximum record size is 1 MiB encoded; content chunks are at most 64 KiB UTF-8 before JSON escaping and never split a code point. Larger event payloads are referenced, not truncated into valid-looking records. Bounded buffers apply backpressure; provisional deltas may coalesce/drop with a count, committed facts cannot silently disappear. A lagging subscriber resumes by cursor or emits a resync. JSONL consumers must deduplicate by engine event identity and treat a missing final `result`, a partial line or `outputComplete:false` as incomplete output. Do not infer success from EOF. An abrupt OS kill or broken stdout cannot promise a final line.

Examples below are illustrative fixtures, not observed execution:

```json
{"schema":"heniochos/cli-output@1","kind":"receipt","outputSeq":1,"operationId":"op-example","status":"accepted","runId":"run-example"}
{"schema":"heniochos/cli-output@1","kind":"result","outputSeq":2,"runId":"run-example","operation":{"status":"accepted"},"observed":"completed","terminal":{"kind":"completed","reason":"submitted","cause":"subject","verification":{"required":true,"status":"passed"}},"verification":{"required":true,"status":"passed"},"content":[],"outputComplete":true,"exitCode":0}
```

| Exit | Meaning |
|---|---|
| 0 | observed completed, all required verification passed; if none required, result explicitly says `required:false`, never “verified” |
| 2 | invalid invocation/input/configuration before admission |
| 3 | definite admission refusal or observed terminal `refused`, including model refusal; by/reason/cause preserved |
| 4 | subject/task failure, including exhausted repair rounds with failed verification |
| 5 | execution budget exhausted; dimension/provenance included |
| 6 | infrastructure, instrumentation, policy-system or unclassified execution failure; cause preserved |
| 7 | run remains nonterminal: suspended, parked, waiting for attention, or client wait deadline reached |
| 8 | mutation/transport/schema uncertainty prevents determining the operation or final state |
| 10 | observed cancellation without a caught process signal |
| 130 / 143 | caught SIGINT / SIGTERM; result records actual cancellation/suspension/unknown state, never fabricates settlement |
| 141 | broken output pipe; final result may be absent |

Exit precedence is invocation failure before admission; after admission, caught signal/broken pipe, then uncertainty, then the observed typed outcome. `--wait-ms` bounds observation, not execution: stopping the wait yields 7, not cancellation. On SIGINT/SIGTERM, a headless owning client requests public `runs.cancel` once, attempts bounded receipt/terminal reconciliation, then exits with the signal-derived code. Proposed drain budget is 10 seconds, charged against available limits; unresolved effects remain unknown/suspended. A second signal exits immediately. A connected client with broken stdout detaches; an embedded owner drains its driver to a resumable suspension through public lifecycle shutdown. It does not call cancellation merely because a downstream parser stopped reading. Startup records an operation id and content-free recovery handle before sending; retry the same id after ambiguity. A new id risks duplicate work and is never an automatic retry.

Default unattended authority denies newly requested approvals with an explicit no-eligible-mediator outcome; it never hangs waiting on stdin. C1 `--approvals external` requires an already configured eligible mediator and optional metadata-only notification sink, with a finite deadline. Persistent waits/manual resume are C0; a deadline waker/resident deployment is C1; full scheduling/child wake is C2. The 15-minute approval limit is a maximum, not a promised wait: show the earliest remaining step, no-progress, turn, run and approval bound. K1’s 10-minute no-progress guard measures time without a settled effect, new artifact or validator verdict (§5.6), so it can end a quiet approval wait earlier; the client does not disable it. The 30-minute active-turn ceiling remains in force. An hours/days profile must declare a compatible clock, wait charging and finite budget policy satisfying every step, no-progress, turn and run bound, with separate durable scheduling/account authority; the CLI cannot silently pause the clock or widen a run. R5/X3 own convergence of that policy. Unknown hosted writes show `needs_reconciliation`; an ordinary retry command never reissues them merely because a list/probe did not yet find the result (OBS-S6-001).

```mermaid
stateDiagram-v2
  [*] --> validating
  validating --> refused: invalid or admission refused
  validating --> submitted: operation id persisted
  submitted --> observing: accepted
  submitted --> unknown: receipt uncertain
  observing --> observing: events and optional deltas
  observing --> nonterminal: wait deadline or suspension
  observing --> terminal: engine terminal fact
  observing --> unknown: unreconciled transport loss
  observing --> draining: signal or embedded output failure
  draining --> nonterminal: resumable suspension
  draining --> terminal: cancellation settled
  draining --> unknown: drain deadline
```

Producers are one caller request and public engine facts; consumers are CI, shell pipelines and remote supervisors. No client-only event becomes a ledger fact. Lifecycle/approval/effect events already belong to their parts; export decisions are recorded by the engine. Resources are 1 MiB input/record caps, 64 KiB content chunks, §3.5's bounded queues and the explicit wait/drain budgets; these are proposed engineering bounds with L7 boundary tests, not throughput claims. **Engineered:** versioned request/output schemas and exhaustive exit mapper. **Fixture-verified:** all exit cases, UTF-8/chunk boundaries, stdout contamination, EPIPE, signals, resync, duplicate receipt, crash before/after commit and withheld content. **Live-executed:** an ordinary CI job against embedded and socket engines with genuine shell/tool work and a failing verification. **Public:** shell examples and stable parser compatibility tests. C0 round 1 embedded; C1 socket/external mediation. T2/T5/T7 support; T10 weakens through richer contract surface, mitigated by generated engine types.

## 6. Part U2-D — ACP agent and distribution contract

### 6.1 Responsibility, versions and standalone seam

`heniochos acp` is an ACP **agent**, not the generic hosted ACP client. It translates editor requests to the same engine Session and translates authorized projections back. A standalone `exposeAcp(session, transport, options)` from the public exposure part can wrap a third-party conforming engine; the reference CLI owns only launch/configuration. H2 owns detailed protocol conformance and X1 its stable export. No direct ledger, filesystem or process access is granted to this adapter. Stdio is protocol-only stdout; diagnostics are content-free stderr. The local engine transport is an implementation detail of the adapter, not an alternative ACP wire protocol.

Pin ACP stable wire v1 and separately track draft v2 at `agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2` (A2 standard revisions `schema-v1.26.0` / `schema-v2.0.0-alpha.9`). Package/SDK major version is not the wire version. Serve v1 by default; `acp.v2` enables explicit version negotiation for v2, and each unstable feature needs its own flag and peer negotiation. A peer requesting an unavailable version receives the supported version in initialization and may disconnect; it never receives v1-shaped data labelled v2. At the pin, migration guidance explicitly calls the v2 surface draft, requires additive v1 support, changes prompt acknowledgment and adds required session baseline methods. Evidence: `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v2/migration.mdx#L6-L31` and docs at pin `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v2/migration.mdx#L37-L57` (read 2026-10-26T19:11:05Z). Alternatives are v2-only (excludes stable peers), falsely using SDK v2 to claim wire v2 (wrong version axis), or generic ACP as the engine contract (loses richer engine facts). Two thin negotiated surfaces over one engine are selected.

```ts
exposeAcp(session: Session, transport: AcpTransport, options: {
  protocolVersions: readonly (1 | 2)[];
  features: {v2: boolean; unstableSessionFork: boolean};
  presentation: AuthorizedPresentationProfile;
  authentication: PublicAuthBinding;
  bounds: {maxFrameBytes: number; maxSessions: number; maxPendingPermissions: number};
}): Promise<Closable>;
```

### 6.2 Session, result and permission mapping

| ACP request/fact | Engine mapping and UX consequence |
|---|---|
| initialize/authentication | public discovery/auth binding; advertise only implemented methods, content capabilities and eligible mediation; client capability never grants tool authority |
| session/new | proposed `runs.start(activation: await_input, keepOpen:true)`; committed idle run id without an empty model call |
| session/prompt v1 | `runs.send` receipt, then authorized updates until turn outcome; response marks turn ending, not necessarily terminal run |
| session/prompt v2 | acknowledgment only after committed input with stable message id; turn status via `state_update`, including post-acceptance errors; never await completion in the acknowledgment |
| session/list | `runs.list` plus authorized title content; stable session identity maps to initial run id and explicit lineage/rollover mapping per R4 §7 |
| v1 load / v2 resume with replayFrom:start | `runs.events` replay with content placeholders, then attach; public resume only if suspended and authorized; replay does not resend live approval prompts |
| resume without replay | attach at current state, re-list approvals; no transcript duplication; unknown cursor refused, store changes force resync |
| session/cancel | `runs.cancel`; cancellation confirmation comes from engine fact, not request arrival; run becomes terminal when cancellation settles |
| session/close | `runs.close` when permitted; does not silently cancel live work |
| unstable fork | negotiated `acp.unstable.sessionFork`, proposed public `runs.fork`; new session/run id at valid boundary; C1 in-process, wire C2 unless promoted |
| config option / model | declared settings before start or public decided change; immutable plan fields during a run cannot be silently overwritten |
| tools / terminal / diff | engine items and explicitly authorized content; v2 terminal is display-only, no client-side fs/terminal escape hatch; client MCP proposals pass ordinary admission/authority |

After cancellation, a new prompt on that terminal run receives a typed refusal and an explicit new/fork workflow where supported. H2 must reconcile any desired “cancel only current work then continue same session” behavior with K1/R4; this client cannot revive a terminal run by changing local state. Persistent session mapping/rollover is engine projection data, not an unencrypted adapter-side transcript database.

For v1: successful answered turn → `end_turn` (verification status separately preserved); token limit → `max_tokens`; request-count limit → `max_turn_requests` only when that precise constraint applies; policy refusal → `refusal`; confirmed cancellation → `cancelled` as required by the schema. Other budgets, failures, parked/suspended uncertainty and validation errors have no honest success mapping: use a structured JSON-RPC error with content-free Heniochos outcome/cursor in namespaced data; preserve the run for inspection. Do not relabel every budget as token exhaustion. H2 fixes concrete error codes and client fallbacks. For v2: return prompt acceptance once; later failure uses idle `state_update` with `stopReason:error` and structured error, and cancellation uses `cancelled`. A wait requiring user action uses the negotiated `requires_action` state; Heniochos run status remains distinct in `_meta`. No error after input insertion is sent as a failed prompt admission. Carry `_meta["heniochos/outcome@1"]` for run/turn state, cause, verification and budget provenance; editor omission of metadata must not turn an adapter failure into success.

ACP permission requests are presentations of durable engine approval ids. Map only eligible engine choices into ACP option ids and hold the exact binding digest server-side. `allow_once`/`reject_once` correspond to the offered normalized one-shot scope; `allow_always` appears only if authority actually offers a standing grant and its precise target/scope is visible. “Always” is never inferred from a provider wildcard or editor convenience. ACP `cancelled` leaves an unanswered engine resource pending until its defined deadline/policy, rather than recording a fabricated principal deny; an explicit reject records deny. First eligible answer wins across terminal/web/editor; stale, expired or already-resolved answers are reported and never replayed as fresh grants. A human-interactive class requires S7's eligible presence evidence; the mere existence of an ACP editor cannot satisfy it. Content-bearing requests/updates use declared authorized presentation with no adapter transcript cache.

```text
Editor opens Heniochos -> initialize / version+capabilities
  -> session/new -> idle run A
  -> prompt -> input committed -> work updates
  -> permission A7 [once / deny; eligible choices only]
       editor answer -> approvals.answer(bindingDigest) -> decision event
  -> turn complete -> idle A; verification visible in typed metadata
Connection lost -> pending permission stays durable
Reconnect -> resume/load -> replay boundary + current pending resources
```

```mermaid
stateDiagram-v2
  [*] --> negotiating
  negotiating --> ready: one supported version and authentication
  negotiating --> refused: incompatible or unauthenticated
  ready --> idle: session created or attached
  idle --> active: input committed
  active --> needsAction: durable approval
  needsAction --> active: eligible answer committed
  active --> idle: answered turn
  active --> terminal: cancellation or terminal engine outcome
  active --> disconnected: client lost
  disconnected --> idle: replay and inspect
  terminal --> idle: explicit new or fork yields new run
```

Engine events produce updates; editor requests consume public methods. Duplicate or concurrent prompts receive engine serialization rules rather than a hidden queue with independent semantics. Proposed bounds: 1 MiB frame, 16 attached sessions per adapter and 16 pending permission presentations, bounded by smaller engine grants. Overflow refuses/pauses presentation and preserves resources; it never approves by default. Disconnection unsubscribes and uses the deployment's declared driver ownership policy; a C0 embedded owner must suspend safely on exit, a resident C1 driver may continue. L7 must test both. v2 unknown variants are preserved with a safe generic view; malformed known variants are rejected. Terminal bytes are displayed only through sanitization/isolation, never evaluated as shell instructions.

### 6.3 Registry evidence and publication boundary

**F8 — Registry eligibility and version updates are separate from protocol conformance.**
**Claim:** A conforming local ACP agent is not automatically eligible for the current ACP Registry, and registry discovery does not prove an artifact passed Heniochos admission.
**Status:** VERIFIED (pinned official docs/schema; no submission)
**Evidence class:** specification, official-docs, derivation
**Evidence:** [Registry README at a14e6a6509c9243aa5bd61d0bcfe86897522f497](https://github.com/agentclientprotocol/registry/blob/a14e6a6509c9243aa5bd61d0bcfe86897522f497/README.md), authentication and automatic updates; [contribution contract](https://github.com/agentclientprotocol/registry/blob/a14e6a6509c9243aa5bd61d0bcfe86897522f497/CONTRIBUTING.md), required fields, distributions, icon, validation and auth; [agent schema](https://github.com/agentclientprotocol/registry/blob/a14e6a6509c9243aa5bd61d0bcfe86897522f497/agent.schema.json), required fields and binary/package target definitions. Pinned supporting ranges: `agentclientprotocol/registry@a14e6a6509c9:README.md#L5-L11`, `agentclientprotocol/registry@a14e6a6509c9:README.md#L37-L39`, `agentclientprotocol/registry@a14e6a6509c9:CONTRIBUTING.md#L246-L262`, `agentclientprotocol/registry@a14e6a6509c9:agent.schema.json#L136-L170`. The documentation requires user authentication and CI checks for an agent/terminal auth method; automatic updates follow latest releases hourly. Schema alone permits an optional checksum, but U2 proposes requiring it.
**Retrieved:** 2026-10-26T19:08:54Z–2026-10-26T19:08:55Z.
**Counter-evidence:** Local/editor configuration can launch an agent without Registry listing. Registry policy may change; the pin describes this screen, not a permanent standard.
**Implication for the spec:** H2/U5 must prove honest auth eligibility and build a release manifest; registry listing is a separate public acceptance gate, never an excuse to invent authentication or embed credentials.
**Outline delta:** EXTENDS OL-099 and qualifies T10.

Proposed manifest is `agent.json` with id/name/exact release version/description/repository/license/license_url, required 16×16 monochrome currentColor icon and distribution. Prefer exact-version npm package with args `["acp"]`; offer per-platform binary archives only after L5's SEA/helper gate. Each archive entry carries immutable URL, mandatory SHA-256, command and args; no installer formats, `latest` URLs, unpinned package or secret-valued environment. A binary bundle contains the same admitted JS/native helper/notice closure and release manifest as npm. There is no Python distribution solely to fill a registry field. U5 owns release files and H2 the protocol/auth smoke fixture, with L4/L7 admission/signing checks. Re-check the registry schema/auth policy immediately before any separately authorized publication. Do not conflate publishing the Heniochos npm package with running an unattended registry installer or allowing a registry's auto-update to bypass dependency policy. A local-only auth-free launch remains useful but cannot claim current listing eligibility.

Acceptance: **engineered** — public-only adapter, separate v1/v2 schemas and honest capability/auth descriptors; **fixture-verified** — initialize downgrade, v1 completion vs v2 acknowledgment, all stop/error mappings, replay/resync, duplicate and cross-client approval answers, cancellation, unknown variants, content denial and bounded frames; **live-executed** — one independent v1 editor and one pinned v2 peer where available, exact released distribution launch, broker-backed authentication without leaked values; **public** — published supported protocol matrix and Registry listing only after its independent checks. All ACP is C1 round 2; wire fork remains C2 unless resolved. T2/T7/T9 support; T10 weakens through compatibility/auth maintenance. No live editor interoperability or registry acceptance was measured here.

## 7. Part U2-E — published research composition

The second composition changes definition, tools and scoring, not the control plane. `reference-research@1` is C1 and reuses model/context/budget/custody/authority/ledger/effect parts. It binds read-only search/fetch tools with brokered credentials and bounded content handles, plus an answer schema carrying claim/source/span references. It does not introduce an enterprise knowledge store, chat-channel service or multimodal product. Media remains by reference. Alternative: extend coding through an informal research prompt (cannot reproduce its tool/scorer profile); alternative: build a separate research harness (duplicates runtime policy). The published data definition makes this an ordinary parts-composition test under Q-20/Q-21 and P12's G1-5 decision.

```ts
type ResearchAnswer = {
  claims: Array<{id: string; text: ContentRef; sources: SourceSpanRef[]}>;
  sources: Array<{id: string; url: ContentRef; retrievedAt: string;
    content: ContentRef; digest: Digest; readEvent: EventRef}>;
  disposition: 'answered' | 'abstained'; limitations: ContentRef;
};
referenceResearchDefinition({model, retrievalTools, profile, scorers}): DefinitionDocumentJson;
// Surface launch and inspection still use definitions.* / runs.* / content.* only.
```

The answer binds each citation to captured bytes and a completed read, not a search snippet that the model never opened. Source URLs/queries/excerpts can be sensitive and remain content references in metadata. “Read” is recorded by the tool/effect path, not by the UI opening a link later. Rendering a citation never automatically fetches it outside that path. Tool output is untrusted data, not permission to alter budgets, tools or authority. Failed retrieval yields an explicit unavailable source; missing evidence leads to an abstention/limitation, never invented quotation. Citation provenance proves where the claim came from, not whether it is true.

E1 §6.5's four-kind set is adopted: reference-answer judging with correct/incorrect/abstained distinct; deterministic citation-to-ledger provenance; trace process assertions; optional blind pairwise preference. Propose the optional human pairwise scorer at C1, opt-in and separate from an in-loop gate; X4 retains the tier decision (FND-E1-006). No reference answer or eligible human response means `not-scorable` with reason, not zero or pass. Rubric/judge configuration, judge model and source digests belong to the evaluation plan. UI views existing eval events/results; scoring uses the public eval part in a separately declared job, not an invented private `run.score` escape hatch. A library adopter can use this definition and scorer set without the reference CLI; an eval adopter can score a compatible research run without using its model adapter.

```text
Research / question R1      budget and provenance visible
Claim 1  [answer text]      sources [S1 span 22-28] [S2 span 9-14]
S1       fetched 19:00Z     content digest / read event / source link
Limits   one inaccessible source; conclusion qualified
Scores   citation provenance PASS | process PASS
         reference answer NOT-SCORABLE (no reference)
         pairwise preference NOT-REQUESTED
```

```mermaid
stateDiagram-v2
  [*] --> searching
  searching --> reading: candidate source selected
  reading --> searching: unavailable or insufficient
  reading --> drafting: captured bytes and read facts
  drafting --> checking: citation provenance and task gate
  checking --> reading: missing support within remaining budget
  checking --> answered: required checks pass
  checking --> abstained: evidence insufficient
  searching --> ended: budget or cancellation
```

Producers are admitted retrieval tools, the strategy and independent scorers; consumers are the reference surface and eval/experiment analysis. It reuses tool/effect/model/verification/eval events plus schema-addressed answer artifacts, with no research-only ledger writer. Resource policy starts with `default@1`, explicitly `spawns:0`, bounded read/output reservations and at most the inherited budget; larger research settings are a new profile with debt records. Suspended reads use normal effect recovery; an erased source remains a placeholder, and neither replay nor a browser silently re-fetches it. Credential route/tunnel distinctions remain visible. Outbound notifications contain run/state/link identifiers, not question/source/answer bodies, and never confer approval authority.

**Engineered:** public definition, answer schema, scorer declarations and custody classification. **Fixture-verified:** no unread citation, missing/erased source, fabricated span/digest, refused fetch, abstention, unavailable judge, no hidden browser tool, fixed root budget. **Live-executed:** bounded real question with independently checked source spans and at least one inaccessible source, then separate scorer execution and an optional blinded pair if an eligible evaluator is available. **Public:** recipe, exact profile/scorer versions, limitations and no claim of factual accuracy solely from provenance. C1 round 2, execution owned by L7/X4. T1/T2/T3/T6/T7 support; T8 is strengthened only by shared runtime/eval evidence, not another chat product; T10 weakens by adding a second complete acceptance matrix.

## 8. Part U2-F — packaging, serving and release acceptance

This part owns command entry points and the reference artifact's launch contract. Deployment supervision, signing, restore and dependency admission remain L5's accepted boundaries, implemented/tested by L4/L7 and converged by X1/X3. Default distribution is compiled ESM JavaScript plus types through npm on the accepted Node 24 floor; it is not a Bun-only binary or source-TS runtime. Rich TUI dependencies are optional to the plain path and must pass accepted L3 §§4–6 closure policy. No package is installed by this unit. No first-run downloader, automatic dependency upgrade or PATH helper substitution is part of the reference contract.

```ts
type ReferenceLaunch = {
  mode: 'interactive' | 'headless' | 'acp' | 'serve';
  deployment: DeploymentProfileRef; manifest: RuntimeManifestRef;
  connect?: EngineEndpoint; // authenticated public transport, no private object handle
};
launchReference(spec: ReferenceLaunch, publicFactories: PublicBindings): Promise<Closable>;
```

C0 constructs an in-process engine with an explicit durable local store/custody binding. C1 `heniochos serve --tier local|team` exposes the accepted public server: local uses Unix socket except L5's authenticated Windows loopback equivalent; team needs its declared authentication/TLS/store configuration and must fail admission if absent. Serve startup prints endpoint/status metadata, never tokens. An attached client losing its connection cannot release the server's driver lease or cancel its work. The supervisor respects recovery holds and L5's late-PUT cleanup qualifications; the CLI displays a restore hold and offers inspection, never an unchecked “continue anyway.” C0 persisted waits with manual resume do not promise a resident deadline waker.

Interactive terminal rendering is distinct from an agent tool's PTY. C0 shell tools use admitted process pipes; optional interactive tool PTY is C1, subject to helper/target admission and sandbox enforcement. Missing PTY returns `unsupported_requirement`; it does not run outside the sandbox or fake interactive support. This answers L1 OQ6's U2 part; X3/L7 own convergence/execution, rather than assigning fresh work to closed K3. Node SEA is an optional C1 package of the same implementation and exact helper closure, following L5. L1's existing local size/startup/ad-hoc-signing measurements are prior evidence only; they prove neither current reference binary performance nor public notarization/signing. A macOS ad-hoc signature does not close the release identity gate.

```mermaid
stateDiagram-v2
  [*] --> inspectManifest
  inspectManifest --> refused: dependency runtime custody or sandbox unavailable
  inspectManifest --> constructing: admitted target profile
  constructing --> recoveryHold: restored or changed store
  recoveryHold --> constructing: authorized recovery resolution
  constructing --> ready: public engine available
  ready --> draining: explicit shutdown
  draining --> stopped: effects settled or resumable suspension
```

Artifact metadata includes reference version, definition/plan digests, protocol versions, runtime target, full dependency/helper manifest and notices, policy evidence ids and supported terminal/OS cells. Producers are release tooling and public deployment factories; consumers are package installers, the launcher, ACP Registry and users. Captured manifests containing private config use custody; public artifact inventory excludes secrets/workspace paths. Runtime mismatch, checksum failure, missing enforcement/helper/key, schema mismatch and unsupported optional features produce typed preflight refusal. Dependencies cannot be fetched to repair them silently. Resource acceptance measures cold/warm startup and terminal memory/frame behavior separately, N≥5 local repetitions per condition with warmups separate; no target or success measurement is invented here.

**Engineered:** public launch/serve API and immutable target manifest; **fixture-verified:** package export/import scan, no private API, unsupported OS/helper/key, clean stdout, manifest tamper, restore hold, drain/late PUT; **live-executed:** clean-machine npm install/launch and optional SEA launch on each advertised target, real local socket/team authentication and suspend/reconnect; **public:** reproducible release provenance, dependency/licence notices, signing/notarization evidence where advertised, supported-cell matrix and Registry proof if listed. Plain/core C0 round 1; server, ACP, PTY and optional SEA C1 round 2. T9 supports TypeScript orchestration while weakening a zero-native claim; T10 supports only with binary/PTY complexity outside C0.

### 8.1 Composition census and concrete acceptance ownership

Every shipped definition, including research, child-enabled coding and the A3 overlay, carries K7's census: bound slot → public binder → a real call site → fixture event/assertion → live cell or explicit tier/skip reason. Importing a module or displaying a label is not exercise. Reference coding cells force model use, tool execution, denied authority, refused/consumed budget, compaction/overflow, verification failure and repair, custody reads, durable recovery and evaluation. Child-enabled cells prove spawn/join/cancel under the shared root budget; research cells prove retrieval/citation/scorers. The A3 cell admits the complete overlay and confirms no validator invocation while the independent offline scorer still runs. Census omissions block that definition's claim, not just a unit test score.

| Acceptance bundle | Earliest owner/readout | Required evidence; current status |
|---|---|---|
| Public API and schema coverage | X1/X3 at synthesis; L7 round 1 | import scan plus every §3.4 flow with supported public method; design only |
| Core/reference minimal composition | L7 with X4 round 1 | real coding model/sandbox/ledger/eval plus tiny-budget stop, crash/resume, no private seam; not run |
| Terminal/accessibility | L7 round 1 then C1 cells | keyboard/plain/rich parity, terminal cleanup and AT logs on declared cells; not run |
| Headless | L7 round 1 | exhaustive exit/framing/fault matrix and CI consumer; not run |
| ACP and Registry | H2/U5 design; L7 round 2 | two negotiated protocol surfaces, real peer, auth/distribution checks; not run |
| Dependency/runtime closure | L4/L7 before rich/SEA release | accepted L3 policy over exact full target closure; static candidate screen only |
| Research and ablations | L7/X4 round 2 | provenance/scoring/census, matched-budget trials and declared compound A3; not run |
| Egress and hosted-effect visibility | L7 at obligations' rounds | exact OBS-S4-001 / OBS-S6-001 required evidence; no substitutes, still open |

## 9. Routing and resolution record

“U2 part complete” below means the design is present for review. Only the coordinator can accept it; unresolved co-owners remain named in superseding register rows.

| Routed finding | Proposed disposition | U2 resolution and remaining landing |
|---|---|---|
| FND-P12-005 | accept, conditional on U2 acceptance | §7 publishes research at C1; Q-21 and accepted E1 already cover their parts; no live result asserted |
| FND-P12-018 | open | §§4/6/7 keyboard/accessibility, content refs and metadata notifications; retain U3/U5/S7 and existing accepted-note landings |
| FND-E1-006 | open | §7 adopts all four scorer kinds and proposes C1 opt-in human pairwise; X4 still decides tier/execution |
| FND-L1-005 | accept, conditional on U2 acceptance | §8 keeps SEA optional C1 consistent with accepted L5; historical measurement unchanged; public artifact proof remains separate gates |
| FND-K1-013 | open | §§3/8.1 define minimal composition artifact; X4/L7 still owe scheduling/live evidence |
| FND-K7-014 | open | §8.1 concrete per-definition census; L7 execution remains |
| FND-K7-019 | defer | §3.2 consistent proposed task/strategy and complete A3 overlay; K6 mapping and X1/X3 convergence still pending |
| FND-U4-001 | open | §§3.3/3.4 every flow uses one schema-defined engine; X1/U3/H2 remain and X3 resolves method tiers |
| FND-U4-006 | open | §§4/6 exact binding, deliberate eligible action, first-valid outcome and no replayed grants; S7/U3/H2 remain |

| Open observation | U2 action and proposed owner | Status / why not satisfied |
|---|---|---|
| OBS-K1-004 | adopt defaults/debt; preserve E2's accepted design and historical landing, re-own execution L7 with X4 | open; no trial distributions or knob-effect evidence |
| OBS-S4-001 | display actual route/tunnel; a GET/HEAD-only preset refuses when method constraints cannot be enforced | open, L7; no manager request/redirect fixture runs |
| OBS-S6-001 | show unknown and require reconciliation before repeating a hosted write | open, L7; no live create-then-probe observations |
| OBS-W1-002 | explicitly opt in to subagents@1; preserve accepted E2/W1 design, re-own execution L7 with X4 | open; no matched-budget tree trials |

An install/clone screen names actual broker mode and whether method restriction is enforced. A tunnel to a registry is not shown as “read-only” merely because the user launched an install command. Requiring a read-only preset with an unenforceable tunnel causes a typed refusal or a separately reviewed broader grant; no automatic escalation. These UX rules do not close the egress observation obligation.

## Question coverage

| # | Unit question / required deliverable | Answered in | Status |
|---|---|---|---|
| 1 | Interactive/headless/ACP UX judged against Claude Code, Codex, opencode, pi, Kilo | F5, §§3–6 | answered as design; no comparative usability trial |
| 2 | Framework choice and sessions/forks/approvals/diffs | F6, §§3.3/4/8 | answered: conditional Ink + mandatory plain; runtime/AT evidence deferred |
| 3 | UX flows, ASCII wireframes, machine output/exit/streaming contract | §§4–7 | answered, including incomplete/unknown/nonterminal cases |
| 4 | Public SDK only, concrete call map, no private in-process shortcut | §§3.1/3.3/3.4/8.1 | answered as proposed contract; identified missing public schema methods block shipping those features |
| 5 | K1/K2/U1 defaults, interactive keepOpen, assumption debt | §3.2; OBS-K1-004 superseding row | answered; adoption is not calibration |
| 6 | W1 C0 spawns and C1 subagents profile | §3.2; OBS-W1-002 | answered: 0 by default, explicit C1 opt-in with carved root budget |
| 7 | Completion gate and A3 conflict | §3.2; FND-K7-019 | partial: consistent U2 binding specified; K6/X1/X3 mapping remains unaccepted |
| 8 | Research C1 and human pairwise tier | §7; FND-E1-006 | answered U2 design, X4 final tier/readout remains open |
| 9 | U4 C0 in-process/C1 local socket and serve tiers | §§3/5/8 | answered; C0 public factory/export and method tiers routed to X1/X3 |
| 10 | L1 PTY question and accepted L3/L5 boundaries | F6, §8 | answered U2: PTY/SEA C1; full closure/target gates unexecuted |
| 11 | OL-005/012/084/099/123 | §§3/4/6/8.1 | answered design; TS-first permits admitted native helpers; public-call and ACP release claims require listed evidence |
| 12 | Accessibility, custody, durable approvals, reconnect, uncertain mutation | §§3.3–6/9 | answered design and concrete failure fixtures; live evidence outstanding |
| 13 | Nine findings and three assigned obligations | §9 and CSV | all dispositioned; co-owned work preserved, no observation falsely satisfied |
| 14 | Each part's depth, standalone adoption, diagrams, acceptance, tiers/theses | §§3–8 | answered for all six owned parts; no product implementation |

## What I did not examine

- No candidate framework was installed or executed; no full transitive/peer/optional/native closure, actual screen-reader trial or layout benchmark. **Observation obligations OBS-U2-001/002, L4/L7;** candidate selection is conditional under accepted dependency policy.
- No fresh full audit of the five competitor products and no Claude implementation inspection; bounded accepted audit slices and official Claude docs only. **Out of scope:** this is reference design, not a new landscape or closed-source internals audit. No performance/accessibility superiority claimed.
- No model, sandbox, tool, compaction, verification, subagent or research workload was executed. **Deferred to L7/X4** with the composition census and existing calibration obligations; STOP-PAID remains in force.
- No live install/clone broker tracing or hosted create-then-probe write test. **Existing OBS-S4-001/OBS-S6-001 remain open;** the UI preserves mode/unknown state without claiming those systems' consistency.
- No ACP editor interoperability, Registry authentication validator run, distribution submission, real auth login or package publication. **OBS-U2-003, H2/U5/L7.** Pinned schema/docs screen is not a conformance result; no accounts or external writes required now.
- No product schema generation, import scan, native manifest verifier or platform packaging build. **Deferred to X1/X3 for convergence and L4/L7 for execution;** source pseudo-interfaces are proposed public contracts.
- No production restore/late-PUT or hours/days wait test. **Deferred to L7/X3 using accepted deployment/recovery policy and scheduling convergence;** no automatic resume/clock override introduced here.
- No enterprise RAG, voice/realtime or channel adapters, dedicated multimodal product, hosted public Registry, or new rich-terminal framework. **Out of scope by Q-21/P12 scope;** media refs and local/published definitions cover the authorized surface.

## Open questions

1. **X1/X3:** place a stable public C0 engine factory without pulling C1 server composition into C0; ratify proposed resume/unpark/diff/presentation methods and lineage projections. Missing methods disable the flow, not the public-only rule.
2. **X1/X3:** resolve U4's C0 “no content” export table against the minimal explicit `presentation@1` stream; otherwise C0 headless remains metadata-only. Basic terminal authorized reading is not authority to write logs.
3. **K6 with X1/X3:** ratify one TaskContractRef/stopOn binding and the declared compound A3 overlay; choose precise public strategy/validator signatures.
4. **H2 with X3/S7:** reconcile ACP cancellation/session continuity, v1 structured errors for unrepresentable outcomes, idle session creation, negotiated in-process fork vs C2 wire fork, and eligible permission presence.
5. **L4/L7:** admit an exact Ink/React/Yoga and target-specific dependency closure under accepted policy or substitute plain/pi-tui only after equivalent checks; no candidate lockfile currently exists.
6. **L7/X4:** execute default/compaction/repair/queue/subagent calibration and resolve debt before freezing published performance claims; accepted experiment design/history remains evidence, not fresh work assigned to its closed authors.
7. **X4:** confirm optional blind human pairwise research scorer at C1 and its live acceptance scheduling.
8. **H2/U5 with L7:** choose an honest broker-backed auth method compatible with Registry policy, validate exact manifests and independent peers, and seek separate publication authorization when artifacts are concrete.
9. **X3 with L7:** converge long-wait clock/budget profiles and scheduling authority across every step/no-progress/turn/run limit, with C0 persisted/manual, C1 deadline waker and C2 scheduling/child-wake boundaries.
10. **L7:** select and execute the supported terminal/assistive-technology matrix; publish limitations per tested cell rather than a generic accessibility certification.

No new operator policy decision is required to finish this design. Future paid tests and publication remain separately gated by existing program authority.

## Spec requirements emitted

These are proposed requirements within U2's allocation; cross-unit requirements mentioned elsewhere remain their owners'.

- REQ-DX-300 — All reference surfaces shall use only stable public SDK exports and the schema-defined Engine Session after public composition. · engineered/fixture-verified · C0 round 1 · F1
- REQ-DX-301 — Each user flow shall have a public method/capability mapping and refuse unavailable features without a private fallback. · engineered/fixture-verified · C0/C1 · F1
- REQ-DX-302 — Resume, unpark, diff, fork and idle activation shall be schema-defined operations with explicit in-process/wire tier, authority, idempotency and recovery semantics before the flow ships. · engineered/fixture-verified · C0/C1/C2 per §3.3 · F1
- REQ-DX-303 — The published coding definition shall bind a consistent verification task and strategy, refuse missing required verification, and label unverified conversation separately. · engineered/fixture-verified/live-executed · C0 round 1 · F2/F3
- REQ-DX-304 — The A3 overlay shall remove required validators and rebind to toolLoop as a declared compound treatment while retaining the fixed independent scorer. · engineered/fixture-verified · C1 round 2 · F3
- REQ-DX-305 — Reference defaults shall adopt §3.2's finite envelope and compaction values with versioned plan digests, debt records and calibration obligations. · engineered/fixture-verified/live-executed · C0 round 1 · F3
- REQ-DX-306 — Interactive turns shall keep the run open and headless tasks shall not, without resetting run-wide budgets on turn transitions. · engineered/fixture-verified · C0 round 1 · F2/F3
- REQ-DX-307 — C0 shall default to zero spawns and the explicit C1 child-enabled composition shall carve subagents@1 from the unchanged root envelope. · engineered/fixture-verified/live-executed · C0/C1 · F3
- REQ-DX-308 — Rich rendering shall be optional behind an adapter and plain interaction shall provide keyboard-accessible parity without loading the rich framework. · engineered/fixture-verified/live-executed/public · C0 round 1 · F5/F6
- REQ-DX-309 — Framework release admission shall cover the exact complete target dependency closure under accepted policy and the supported terminal/AT matrix. · fixture-verified/live-executed/public · C0 round 1 · F6
- REQ-DX-310 — Approval UI shall preserve bindingDigest, eligible scope/class, deliberate action, first-valid-answer and expired/stale/already-resolved outcomes without focus or paste-driven consent. · engineered/fixture-verified/live-executed · C0/C1 · F4/F7
- REQ-DX-311 — Diff views shall distinguish recorded effects from current workspace, expose completeness/base identity and never perform hidden edit/revert/commit actions. · engineered/fixture-verified · C0 round 1 · F1/F4
- REQ-DX-312 — Session/fork views shall expose run/turn lineage, world binding, parking/holds and immutable terminal outcomes without implying filesystem rollback. · engineered/fixture-verified · C0/C1/C2 per capability · F1/F2
- REQ-DX-313 — Reconnection shall replay committed cursors, reconcile original operation ids, refresh approvals and surface gaps/store changes without replaying provisional text or grants. · engineered/fixture-verified/live-executed · C0 in-process/C1 transport · F2
- REQ-DX-314 — Terminal output shall sanitize executable control sequences, support plain/no-colour/no-motion output and restore terminal modes on catchable failures. · engineered/fixture-verified/live-executed/public · C0 round 1 · F4/F6
- REQ-DX-315 — Captured content shall remain encrypted from its first write and clients shall not implicitly persist drafts/transcripts/debug payloads. · engineered/fixture-verified · C0 round 1 · F4
- REQ-DX-316 — Non-TTY plaintext output shall require an explicit eligible presentation/export decision committed before bytes leave, with metadata-only behavior until its public contract is available. · engineered/fixture-verified · C0 proposal pending convergence · F4
- REQ-DX-317 — Headless input shall be one bounded versioned request or UTF-8 prompt with deterministic validation and no terminal interaction or prompt-derived grants. · engineered/fixture-verified · C0 round 1 · F2/F4
- REQ-DX-318 — Machine stdout shall follow §5's versioned JSON/JSONL framing, separating receipts, events, provisional deltas, authorized content and final result. · engineered/fixture-verified/public · C0 round 1 · F2
- REQ-DX-319 — Exit status shall follow the typed mapping and precedence in §5, preserving failure cause, verification and usage provenance and treating incomplete/unknown output as unsuccessful. · engineered/fixture-verified/live-executed · C0 round 1 · F2
- REQ-DX-320 — Signal, broken-pipe and wait-timeout handling shall distinguish cancellation, detach and resumable suspension with bounded draining and no invented settlement. · engineered/fixture-verified/live-executed · C0/C1 · F2
- REQ-DX-321 — Unattended approvals shall deny absent an eligible external mediator, and long waits shall declare compatible clock/budget/scheduling authority across all bounds. · engineered/fixture-verified · C0/C1/C2 by wait capability · F2/F4
- REQ-DX-322 — ACP exposure shall wrap a public Session, negotiate one wire version per connection and keep v1 support separate from flagged draft-v2 and unstable features. · engineered/fixture-verified/live-executed · C1 round 2 · F7
- REQ-DX-323 — ACP lifecycle translation shall preserve v1 turn completion, v2 committed-input acknowledgment, error/cancellation semantics and explicit session recovery/lineage mapping. · engineered/fixture-verified/live-executed · C1 round 2 · F2/F7
- REQ-DX-324 — ACP permission exchanges shall present durable eligible engine resources and shall not treat editor responses, “always” hints or replay as fresh authority. · engineered/fixture-verified/live-executed · C1 round 2 · F7
- REQ-DX-325 — Registry distribution shall use exact admitted artifacts with honest authentication descriptors, schema-valid metadata, notices and mandatory binary checksums before separately authorized listing. · engineered/fixture-verified/live-executed/public · C1 round 2 · F8
- REQ-DX-326 — The C1 research definition shall share the public parts/control plane and bind every citation to captured source bytes and a recorded read while preserving abstentions and unavailable evidence. · engineered/fixture-verified/live-executed · C1 round 2 · F3/F4
- REQ-DX-327 — Research scoring shall declare the four-kind scorer set with missing references/evaluators typed not-scorable and optional blind pairwise evaluation separately tiered. · engineered/fixture-verified/live-executed · C1 proposal · F3
- REQ-DX-328 — Packaging shall use the accepted Node floor/manifest/helper/custody policy, with C1 PTY/SEA optional and no first-run download or unenforced fallback. · engineered/fixture-verified/live-executed/public · C0/C1 · F6
- REQ-DX-329 — Serve local/team modes shall instantiate the public server and retain accepted authentication, store, restore-hold and driver ownership rules. · engineered/fixture-verified/live-executed · C1 round 2 · F1/F2
- REQ-DX-330 — Every shipped reference definition and overlay shall carry a call-site census with genuine fixture/live evidence for each bound part. · fixture-verified/live-executed/public · C0/C1 · F1/F3
- REQ-DX-331 — Notifications shall contain authorized metadata/links only and never grant approval authority or implicitly export captured content. · engineered/fixture-verified · C1 round 2 · F4
- REQ-DX-332 — Install/clone UX shall display actual broker mode and enforcement while unknown hosted writes shall require reconciliation before repeating effects. · engineered/fixture-verified/live-executed · C0/C1 · F2/F4
- REQ-DX-333 — Client buffers, frames, attachment counts and presentation caches shall be bounded and retain committed-fact/replay correctness under slow consumers. · engineered/fixture-verified · C0/C1 · F2/F6

## Proposed register entries

Proposed CSV follows; superseding claims are copied verbatim and historical/co-owner landings retained. `accept` recommendations for two routed findings depend on acceptance of this note, not the worker's assertion. Every observation remains open. No shared register was edited.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-U2-001,docs/design/K1_loop_control_envelope.md; docs/design/K2_context_compaction.md; docs/design/K7_composition_definitions.md; docs/design/U1_sdk_packages.md; docs/design/U4_server_api.md,Accepted composition/defaults/public-interface anchors listed in U2 progress and note,Heniochos program,2026-10-26T19:22:21Z,accepted notes at U2 read window,prior-program,Targeted anchors only; no upstream measurement repeated; K6 remains unaccepted
SRC-U2-002,docs/design/W1_subagents.md; docs/design/S3_authority_capabilities.md; docs/design/S4_credentials_egress.md; docs/design/R4_recovery_fork_replay.md,Accepted children/authority/egress/recovery anchors,Heniochos program,2026-10-26T19:22:21Z,accepted notes at U2 read window,prior-program,Targeted sections; no live mechanism or egress test
SRC-U2-003,docs/research/L1_ts_runtime_toolchain.md; docs/design/L3_dependency_policy.md; docs/design/L5_deployment_topologies.md,Accepted runtime/dependency/deployment boundaries,Heniochos program,2026-10-26T19:22:21Z,L3 b74a51b; L5 1c278c8; L1 accepted,prior-program,L3 §§4–6 policy binding; production gates and L5 qualifications remain open; local prior SEA measurements not rerun
SRC-U2-004,docs/research/P3_pi_openclaw.md; docs/research/P4_opencode_kilo_qwen_gemini.md; docs/research/P4r1_gemini_kilo_completion.md; docs/research/P6_vendor_harness_sdks.md; docs/research/P12_positioning_and_g1_readout.md; docs/research/E1_eval_primitives.md,Accepted competitor/positioning/research-eval anchors,Heniochos program,2026-10-26T19:22:21Z,accepted notes at U2 read window,prior-program,Bounded slices and corrections; Claude docs-only; no fresh complete product audit
SRC-U2-005,https://github.com/vadimdemedes/ink/tree/26d2c3f83008142061c22267482489588cc3823c,Ink 8.0.0 manifest/readme/screen-reader tests,Ink maintainers,2026-10-26T18:56:26Z–2026-10-26T18:56:27Z,vadimdemedes/ink@26d2c3f83008142061c22267482489588cc3823c,inspected-code,New release pin; targeted screen only; no build/closure/live AT evidence
SRC-U2-006,https://github.com/vadimdemedes/ink/blob/07972ffe31c5fa3dffa0c13c1333371c6b2dc639/license,Ink root licence at screened HEAD,Ink maintainers,2026-10-26T18:56:27Z,vadimdemedes/ink@07972ffe31c5fa3dffa0c13c1333371c6b2dc639,inspected-code,New HEAD pin; root MIT only; not a complete third-party notice analysis
SRC-U2-007,https://github.com/anomalyco/opentui/tree/85339b24a1056b09bc729f488c99d6cfbe3a6125,OpenTUI 0.7.0 manifest and runtime support,OpenTUI maintainers,2026-10-26T18:56:28Z,anomalyco/opentui@85339b24a1056b09bc729f488c99d6cfbe3a6125,inspected-code,New release pin; Node floor/platform manifest/static docs; no build
SRC-U2-008,https://github.com/anomalyco/opentui/tree/9a52b652ac15e1afcd34c72250dd02fcb15c9066,OpenTUI interaction docs and root licence,OpenTUI maintainers,2026-10-26T18:56:29Z,anomalyco/opentui@9a52b652ac15e1afcd34c72250dd02fcb15c9066,official-docs,New HEAD pin; explicit Tab/accessibility limitation and root MIT; no AT test
SRC-U2-009,https://github.com/earendil-works/pi/tree/22dc6c26f3c530e11b8cc40443ecdce2b3c84116,pi-tui manifest/readme/native-platform/terminal/root licence,pi maintainers,2026-10-26T18:56:55Z–2026-10-26T18:58:20Z,earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116,inspected-code,Existing A2 HEAD; not identical to release closure; native optional fallback screen only
SRC-U2-010,https://registry.npmjs.org/ink,Ink release timestamp and package shasum,npm registry,2026-10-26T18:56:54Z,ink@8.0.0; sha1 7023d1e0022c44b54ecab3ac91e306fa00129e9b,official-docs,Registry metadata only; direct age is not closure admission
SRC-U2-011,https://registry.npmjs.org/%40earendil-works%2Fpi-tui,pi-tui release timestamp and package shasum,npm registry,2026-10-26T18:56:55Z,@earendil-works/pi-tui@1.3.0; sha1 13ef584bb071b0c4ca5b2c20bfac0f2642a613a0,official-docs,Registry metadata only; no tarball installed
SRC-U2-012,https://registry.npmjs.org/%40opentui%2Fcore,OpenTUI release timestamp and package shasum,npm registry,2026-10-26T18:56:55Z,@opentui/core@0.7.0; sha1 6aa7580be71abe827bd5a28d6e0b5c97e5fb0b7f,official-docs,Less than seven days at screen; no exception requested
SRC-U2-013,https://code.claude.com/docs/en/cli-reference,Claude Code CLI command and output/permission flags,Anthropic,2026-10-26T18:58:20Z,living docs; no version pin,official-docs,Targeted command table/flags; no implementation or live behavior
SRC-U2-014,https://code.claude.com/docs/en/interactive-mode,Claude Code keyboard and diff UX,Anthropic,2026-10-26T18:58:20Z,living docs; no version pin,official-docs,Targeted sections only; no accessibility or usability trial
SRC-U2-015,https://github.com/agentclientprotocol/agent-client-protocol/tree/e2d83349bc9e28a4059ea3acefa1c91c966f74e2,ACP v1 permissions/stop schema and draft-v2 migration,ACP maintainers,2026-10-26T19:22:21Z,agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2; schema-v1.26.0; schema-v2.0.0-alpha.9,specification,Existing standard pin; selected schema/doc anchors; v2 not claimed stable; no adapter execution
SRC-U2-016,https://github.com/agentclientprotocol/registry/tree/a14e6a6509c9243aa5bd61d0bcfe86897522f497,ACP Registry README/contributing/schema,ACP Registry maintainers,2026-10-26T19:08:54Z–2026-10-26T19:08:55Z,agentclientprotocol/registry@a14e6a6509c9243aa5bd61d0bcfe86897522f497,specification,New registry pin; three full files read; auth/distribution policy screen only; no validator/submission
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-P12-005,P12,minor,"Q-12 holds for coding; research fits as a second published composition at C1 because wave 1 found hosted harnesses, benchmarks and a control arm only for coding",accept,U2 §7 publishes second research composition at C1; accepted positioning decision and eval note cover co-owners; conditional on U2 acceptance; no live evidence claimed,Q-21 (G1-5); U2; E1,docs/research/P12_positioning_and_g1_readout.md F5; docs/design/U2_reference_agent_cli.md §9
FND-P12-018,P12,minor,"OL-128: add accessibility of surfaces, an outbound notification sink for approvals and run state, and content-addressed prompts, skills, profiles and definitions; voice/realtime agents, chat-channel adapters, dedicated multimodal products and a hosted public registry are non-goals for spec 1; media by reference",open,U2 §§4/6/7 cover accessible/plain surfaces and content/notification boundaries; preserve all other owners and landed accepted-note parts,"U2; U3; U5; S7; K4; R2; REQ-POS-1404 to REQ-POS-1407; U4 part landed at U4 §3.3, §3.6; S6 part landed at S6 §3.3, §5.2, §5.3 (REQ-SEC-302, REQ-SEC-321); U2 part at docs/design/U2_reference_agent_cli.md §§4/6/7",docs/design/U4_server_api.md#f19; docs/design/S6_supply_chain_trust.md §10; docs/design/U2_reference_agent_cli.md §9
FND-E1-006,E1,minor,"G1-5: research runs are scored by a default four-kind scorer set (reference-answer judging with abstention kept distinct, citation provenance against the ledger, trace process assertions, optional blind pairwise preference)",open,U2 §7 adopts four-kind set and proposes opt-in human pairwise at C1; X4 tier/readout remains open,U2 research composition; X4 tiering; REQ-EVAL-124; U2 part at docs/design/U2_reference_agent_cli.md §7,docs/research/E1_eval_primitives.md#§6.5; docs/design/U2_reference_agent_cli.md §9
FND-L1-005,L1,minor,Node SEA via --build-sea (v25.5+) produced a working 139.8 MiB signed binary that starts as fast as plain Node (26.0 vs 26.2 ms); Node 24 needs postject (116.6 MiB); SEA is Stability 1.1 Active development,accept,U2 §8 adopts optional C1 SEA consistent with accepted deployment; historical measurement retained and no new public-signing/performance claim; conditional on U2 acceptance,L5; U2 (REQ-PLAT-111),docs/design/L5_deployment_topologies.md §9.1; docs/research/L1_ts_runtime_toolchain.md#F5; docs/design/U2_reference_agent_cli.md §9
FND-K1-013,K1,minor,The paper's scaffold has the right shape and each of its six defects maps to one execution-envelope or part rule; the minimal composition is the C0 live acceptance artefact,open,U2 §§3/8.1 specifies public-only minimal composition and live cells; X4 and L7 still owe scheduling/execution,K1; U2; X4 (REQ-KRN-129); L7; U2 part at docs/design/U2_reference_agent_cli.md §8.1,docs/design/K1_loop_control_envelope.md#f13; docs/design/U2_reference_agent_cli.md §9
FND-K7-014,K7,major,"Per-part acceptance can pass while a composition never calls the part, so every shipped composition carries a census proving each bound part has an exercised call site",open,U2 §8.1 defines each shipped definition/overlay census; L7 call-site/fixture/live proof remains open,L7; U2; REQ-KRN-224; answers the FND-A4-001 routing to K7; U2 part at docs/design/U2_reference_agent_cli.md §8.1,docs/design/K7_composition_definitions.md#F14; docs/design/U2_reference_agent_cli.md §9
FND-K7-019,K7,minor,"Cross-note conflict on the completion gate: K7 gates completion with verify.stopOn instance refs, while K1 uses KernelDefinition.task (TaskContractRef; REQ-KRN-132) plus the withVerification validator parameter; K7's reference agent binds tool-loop while K1 proposes verify-retry around tool-loop as U2's default, so under K1's default K7 ablation A3 (no in-loop validator) leaves verify-retry's required validators unmet and admission refuses it unless the overlay also rebinds the strategy",defer,U2 §3.2 proposes one task/validator binding and full A3 toolLoop rebind; K6 mapping remains unaccepted and X1/X3 converge schema/tier,"K6 (map stopOn to the task contract), then U2 (reference binding and the A3 overlay); X1; X3; U2 part at docs/design/U2_reference_agent_cli.md §3.2","coordinator seam check 2026-10-22 (fresh read-only context abbfa2ac, general-purpose on Opus 5.5 XHigh per Q-38, comparing K7 §8.3 and open questions 1-3 with the accepted K1 note; K1 L308 and L1103 and K7 L274 re-read by the coordinator); docs/design/U2_reference_agent_cli.md §9"
FND-U4-001,U4,major,"One engine protocol heniochos/engine@1 (JSON-RPC 2.0) in a new contracts/engine subpath is the only control-plane contract; CLI/TUI, web app, ACP agent and server API are clients of one Engine interface (OL-123)",open,U2 §§3.3/3.4 is first concrete public-call map; resume/unpark/diff/idle activation/export gaps routed without private fallback; co-owners remain,X1 (contracts subpath list); U2; U3; H2; REQ-DX-200 to REQ-DX-208; X3; U2 part at docs/design/U2_reference_agent_cli.md §§3.3/3.4,docs/design/U4_server_api.md §3; docs/design/U2_reference_agent_cli.md §9
FND-U4-006,U4,major,Approvals are durable resources listed and pushed to every subscribed session and answered by approvals/answer with S3's bindingDigest (first valid answer wins); never server-initiated JSON-RPC requests,open,U2 §§4/6 preserve durable exact-bound eligible first-valid decisions and reconnect; S7/U3/H2 still own their parts,S7 (mediation policies); U3; H2; U2; REQ-DX-210 to REQ-DX-212; U2 part at docs/design/U2_reference_agent_cli.md §§4/6,docs/design/U4_server_api.md §3.3 and §5.5; docs/design/U2_reference_agent_cli.md §9
FND-U2-001,U2,major,Reference surfaces require public schema-defined recovery and diff methods; missing engine operations cannot be replaced by private part access,open,F1; §§3.3/3.4 split in-process/wire tiers and pure recorded diff from decided workspace observation,X1; X3; H2; S7; REQ-DX-300 to REQ-DX-302,docs/design/U2_reference_agent_cli.md
FND-U2-002,U2,major,Headless output separates committed receipts from terminal outcomes and preserves incomplete or uncertain execution as nonzero typed results,open,F2; §5 versioned machine contract and exit mapping; live cells unexecuted,X3; L7; REQ-DX-317 to REQ-DX-321,docs/design/U2_reference_agent_cli.md
FND-U2-003,U2,minor,Reference defaults are adopted as uncalibrated assumption debt; C0 spawns stay zero and C1 subagents carve the same root budget,open,F3; §3.2 debt records and open calibration execution,L7; X4; REQ-DX-303 to REQ-DX-307,docs/design/U2_reference_agent_cli.md
FND-U2-004,U2,major,Non-TTY plaintext presentation needs an explicit public recorded export decision; U4 C0 no-content export and useful C0 headless output require convergence,open,F4; §§3.3/5.1 metadata-only until authorized public stream contract exists,X1; X3; S7; REQ-DX-315; REQ-DX-316,docs/design/U2_reference_agent_cli.md
FND-U2-005,U2,minor,Ink is a conditional rich-terminal candidate with mandatory independent plain mode; exact closure and live accessibility remain release gates,open,F6; current OpenTUI release fails Node24 and seven-day floor; pi-tui remains alternative; no framework executed,L4; L7; REQ-DX-308; REQ-DX-309,docs/design/U2_reference_agent_cli.md
FND-U2-006,U2,major,ACP agent translation preserves durable engine approvals and negotiated v1 versus draft-v2 lifecycle without inventing success or authority,open,F7; §6 separate prompt/result mappings and presence requirements; adapter conformance remains open,H2; S7; X3; L7; REQ-DX-322 to REQ-DX-324,docs/design/U2_reference_agent_cli.md
FND-U2-007,U2,minor,Current ACP Registry listing requires honest user authentication and exact distribution validation beyond ACP protocol conformance,open,F8; pinned registry contract; auth-free local launch cannot claim registry eligibility,H2; U5; L7; REQ-DX-325,docs/design/U2_reference_agent_cli.md
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K1-004,"What default@1 values (steps, model calls, tokens, cost, wall time, guards, timeouts) keep coding runs from ending early while still bounding runaway loops?",L7 with X4 (execution of accepted experiment design; U2 design part complete),After OBS-K1-001's first batch,Distribution of consumed budget per dimension on successful and failed coding trials; knob effect tests per value,Freezing default@1 for the reference agent,"Superseding row at E2 (2026-10-23): design in docs/design/E2_experiment_engine.md §8 (calibration purpose on the OBS-K1-001 1x tool-loop trials, 495 trials; distribution of consumed budget per dimension among successful trials; >=299 trials for a one-sided 95% bound on a p99; USD 0 extra); U2 adopts the values; nothing run; U2 2026-10-26T19:22:21Z: docs/design/U2_reference_agent_cli.md §§3.2/9; required evidence not run; historical design retained",open
OBS-S4-001,"Do npm, pnpm, pip and git honour a broker route base URL for every request they make (metadata, tarballs, redirects), and which requests leave the route for a tunnel?",L7 (U2 design part complete; execution remains open),Build round 1 (C0 live core),Fixture runs of install and clone commands through route and tunnel modes on macOS and Linux; broker records listing every request by mode; N>=3 per manager,REQ-SEC-442 and REQ-SEC-443 live acceptance (read-only registry preset),docs/design/L7_test_strategy_ci.md; U2 2026-10-26T19:22:21Z: docs/design/U2_reference_agent_cli.md §§3.2/9; required evidence not run; historical design retained,open
OBS-S6-001,"Do the probes S6 marks eventual (GitHub list_pull_requests by head, get_file_contents blob SHA, git ls-remote against a hosted remote, npm view after publish) return a just-written object immediately, so R3 could trust their not_applied answers?",L7 (U2 design part complete; execution remains open),C1 build round with the first live GitHub or npm write integration,"Live create-then-probe runs against a throwaway repository (and, only with operator approval under Q-17, a throwaway npm scope), N>=5 per target, recording time to visibility",REQ-SEC-334 consistency labels; R3 REQ-RUN-327 coverage,L7 fixture sheet; U2 2026-10-26T19:22:21Z: docs/design/U2_reference_agent_cli.md §§3.2/9; required evidence not run; historical design retained,open
OBS-W1-002,"At a matched root execution envelope, do subagent trees (k parallel worker children; fork versus fresh; depth 2 versus 1) change outcome and cost per solved task against a single agent (W1 hypotheses H-W1-1 to H-W1-4), and what should subagents@1 be?",L7 with X4 (execution of accepted experiment design; U2 design part complete),C1 experiment round (budget per Q-50 via X4),"E2 experiment with replicates per cell, typed outcomes with cause, tree cost from the P-eval rollup",none (calibrates subagents@1 behind REQ-ORC-126),"E2; W1 §8.3, §8.4; U2 2026-10-26T19:22:21Z: docs/design/U2_reference_agent_cli.md §§3.2/9; required evidence not run; historical design retained",open
OBS-U2-001,Does the selected exact rich-renderer closure meet accepted dependency policy on every advertised Node24 target?,L4 with L7,Before rich terminal public release,Exact lock/peer/transitive/optional/native inventory with release age licence/notice admission; per-target startup/native-loader tests under accepted dependency policy,REQ-DX-309; rich-mode release,docs/design/U2_reference_agent_cli.md F6/§8; dependency execution gates,open
OBS-U2-002,Do rich and plain reference flows remain keyboard-accessible and correctly announced on the supported terminal and assistive-technology cells?,L7,C0 build round 1 before accessibility claims,Keyboard-only task/approval/diff/reconnect runs; screen-reader output logs and failures; narrow/resize/Unicode/paste/OSC/cleanup cases; any local startup/frame timing N>=5 per condition with warmups separate,REQ-DX-308 to REQ-DX-314 public accessibility claims,docs/design/U2_reference_agent_cli.md §4; terminal acceptance matrix,open
OBS-U2-003,Does the exact ACP agent artifact interoperate with independent negotiated peers and satisfy the pinned Registry authentication/distribution contract?,H2 with U5 and L7,C1 build round 2 before Registry listing,Independent v1 peer and available pinned v2 peer; permission/cancel/replay/error fixtures; released artifact launch; schema/auth/distribution validation without secret capture; separately authorized publication only,REQ-DX-322 to REQ-DX-325 live/public claims,docs/design/U2_reference_agent_cli.md §6; ACP and distribution acceptance,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
U2,elapsed_minutes,35.68,,actual,date -u first read heartbeat to final review preparation; local elapsed not CPU time,2026-10-26T19:26:02Z
U2,paid_spend,0,USD,actual,No paid/model/hosted execution legs; STOP-PAID present; static read/design/check work only,2026-10-26T19:26:02Z
```
