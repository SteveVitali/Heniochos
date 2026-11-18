# T2 — Local trace viewer, time travel and debugging UX

**Stream:** T · **Kind:** design  
**Researched:** 2026-10-26  
**Author:** T2 fresh-context worker, GPT-6 Astra xhigh  
**Ledger rows covered:** T2  
**Allocated REQ range:** REQ-OBS-200 … REQ-OBS-299  
**Pins:** accepted local contracts listed in §1, read 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z, with targeted mapping/accounting rereads 2026-10-26T20:04:26Z–2026-10-26T20:05:04Z; comparison pages fetched at the individual stamps in F1/F2 and sources.csv. No new repository or package pin. MCP direction inherited from `docs/research/A2_artifacts/standards-pins.csv`, row MCP (`2026-07-28`, older `2025-11-25`); H2 owns the server implementation and re-check.  
**Confidence overall:** high for the explicit contract derivation; medium for usability and incumbent comparison, which are document screens, not observed product sessions. No viewer, model call, benchmark, accessibility session or hosted experiment was executed.

## 1. Decision, scope and inherited contracts

Build a local viewer of the ledger through the public engine. Its default is **Inspect recorded run**. A position slider reads a committed prefix; it cannot resume execution or roll back files. **Check replay**, **Resume run**, **Create fork**, **Run changed continuation**, and **Serve until divergence** are separate actions with different authority, effects and guarantees. Every mutating action returns the engine's accepted/refused/unknown result. Do not put a generic “Replay” button above these meanings.

Own four cooperating parts: **A, recorded exploration and comparison** (§3); **B, recovery action presentation** (§4); **C, protected content and trace links** (§5); **D, bounded agent inspection** (§6). These are design responsibilities, not four mandatory packages. U3 owns the web composition and visual implementation; the viewer uses the generated `engine-client`/Session only. R4 owns execution/recovery, T1 owns span mapping/export, T3 owns accounting, H2 owns MCP, S7 owns approval policy/presence, and X1/X3 converge public schemas. Nothing here implements product code or grants the browser direct store, keystore, filesystem, provider or participant access.

Read anchors used as **accepted design specifications**, not new runtime evidence:

| Contract | Anchors consumed and consequence |
|---|---|
| `docs/design/R4_recovery_fork_replay.md` | §§3.8,4.3–4.9,5.2–5.5,5.7–5.9,6, OQ10: exclusive fork boundaries, seven displayed modes including hosted qualifications, ordinal diff, content refusal and world binding |
| `docs/design/T1_otel_mapping.md` | F2/F16, §§3.3,3.5–3.8,5, OQ8: deterministic identity, root/child distinction, honest timing/status, refs and export provenance |
| `docs/design/R2_ledger_design.md` | §§4.3–4.5,6: typed content, lazy references, pure rebuildable projections and per-run coverage |
| `docs/design/U4_server_api.md` | §§3–6,8.1–8.2: one public engine, discovery, receipts, durable approval resources, cursor/resync/backpressure, authenticated content reads and revocation |
| `docs/design/U1_sdk_packages.md` | §4: public stable exports, single schema source, plain data, explicit absence, promises/AsyncIterable/AbortSignal, no ambient dependencies |
| `docs/design/U2_reference_agent_cli.md` | §§3.3–3.5,4.2–4.3,5.2: proposed resume/unpark/fork/diff APIs, recorded/current-workspace distinction, no private fallback, output/lifetime semantics; qualification FND-U2-009 supplies explicit revocation UX |
| `docs/design/S3_authority_capabilities.md`; `docs/design/S4_credentials_egress.md` | S3 basis vocabulary, §4.7,§9.3; S4 §§5.10–5.11,8.6–8.7: approval answer versus current permit, content reads versus export, custody failures |
| `docs/design/E2_experiment_engine.md`; `docs/design/K2_context_compaction.md` | E2 §§3.3–3.4,4.4–4.5,5.2: cell/trial/attempt identity, missingness and separate judge budget; K2 §§4.7,5.2–5.3,6.3–6.5: state/handle provenance, lineage, hosted compaction limits |
| `docs/design/R5_scheduling_triggers.md` | §6: waiting/overdue/parked/held are different, actual wake capability and original due time remain visible; no wake guarantee with no process |
| `docs/research/P1_mastra_voltagent.md`; `docs/research/P1r1_mastra_evented_persistence.md` | P1 F15/F20 and completion F7/F8: Studio precedent, closed VoltOps boundary, corrected persistence scope; the completion is inherited evidence, not a new source-code audit |

Directions Q-20/Q-21 require standalone adoption and public APIs; Q-41 forbids an implicit sandbox downgrade; Q-48 requires encrypted captured content from its first write, separate custody, zeroization and explicit recorded plaintext export. Q-6/Q-47 apply to any later implementation dependencies. Q-52/Q-53 govern this worker. All numeric UI bounds below are proposed test conditions, not measured latency or memory results.

## 2. Findings and comparative choices

### F1 — Trace navigation is established; durable action semantics remain a separate contract

**Claim:** The screened public interfaces establish tree/trajectory navigation, timing and comparison workflows as precedents, but do not establish that a trace-view action satisfies Heniochos's fenced recovery modes.
**Status:** PARTIALLY VERIFIED — documentation and accepted audit evidence; no live UI inspection.
**Evidence class:** official-docs; specification; derivation
**Evidence:** P1 F15 describes Studio's run/trace/score/dataset surfaces and source-to-dataset capture, with its own caveat that rendering was not run. P1r1 F7/F8 correct the evented-workflow persistence reading: same-run time travel and conditional terminal snapshot retention. [VoltOps tracing](https://voltagent.dev/observability-docs/tracing/overview/) documents waterfall/node views and status/duration/token/cost filters. [Langfuse best practices](https://langfuse.com/docs/observability/best-practices) documents trace trees/agent graphs and per-generation cost/token inspection; its [responsive timeline](https://langfuse.com/changelog/2026-08-28-responsive-timeline) documents fit, pan and zoom. [Phoenix first traces](https://arize.com/docs/phoenix/tracing/tutorial/your-first-traces), “Grouping Operations” and “Viewing Your Traces,” shows parent/child execution trees; [its playground](https://arize.com/docs/phoenix/prompt-engineering/how-to-prompts/using-the-playground), “Comparing Prompts,” describes separate model/prompt variants. [LangSmith View traces](https://docs.langchain.com/langsmith/view-traces) describes Trajectory/Turns/Details with context and metrics; [experiment comparison](https://docs.langchain.com/langsmith/compare-experiment-results) documents per-example comparisons and two-experiment text diffs.
**Retrieved:** local reads 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z; VoltOps/Phoenix/LangSmith View 2026-10-26T19:43:51Z; Langfuse timeline 2026-10-26T19:43:26Z; Langfuse best practices/LangSmith experiment comparison 2026-10-26T19:43:59Z.
**Counter-evidence:** The old LangSmith `compare-traces` URL redirected to [Manage a trace](https://docs.langchain.com/langsmith/manage-trace) at 2026-10-26T19:42:49Z; the current View page contains no compare action. This screen therefore makes no claim that arbitrary two-trace comparison is currently available or absent. Phoenix prompt comparison and LangSmith experiment comparison are not evidence for historical-world restoration. No conclusion about missing competitor capabilities follows from a short screen.
**Implication for the spec:** Match navigation and comparison affordances; label Heniochos operations by their own guarantees and expose the exact evidence supporting each outcome (§§3–4).
**Outline delta:** CONFIRMS OL-006 and EXTENDS OL-065 — the viewer is a governed debugger, with explicit recovery semantics.

### F2 — Agent trace inspection is useful as a separate read-only surface

**Claim:** VoltOps explicitly documents scoped, read-only MCP trace/log inspection, supporting an optional Heniochos inspection adapter that cannot control runs.
**Status:** VERIFIED for documented interface; UNVERIFIED for service enforcement.
**Evidence class:** official-docs; derivation
**Evidence:** [VoltOps MCP](https://voltagent.dev/observability-docs/mcp/) lists project discovery, trace search/get and log search/get tools; separate observability tokens can narrow projects and expire. It warns that trace content is untrusted. The derivation is that reading an incident needs no run-start, replay, approval or policy-write action; those would widen the inspection task's authority unnecessarily.
**Retrieved:** 2026-10-26T19:43:26Z.
**Counter-evidence:** Read-only does not mean confidential: trace content can enter the inspecting model's context and leave through its provider. A token's label does not prove server-side enforcement. No VoltOps token was created or used.
**Implication for the spec:** Adopt bounded metadata-first inspection, with independently authorized content disclosure and no mutation tools (§6); leave protocol hosting to H2.
**Outline delta:** EXTENDS OL-065 — machine inspection reuses the human viewer's evidence references.

### F3 — A position and an operation must be represented independently

**Claim:** A historical cursor identifies evidence, while an execution operation additionally requires a mode, new or existing run identity, world binding, present authority and a typed receipt.
**Status:** VERIFIED as derivation over accepted contracts, not implemented behavior.
**Evidence class:** derivation; specification
**Evidence:** R4 §§4.3–4.6,5.2–5.3,6.1 separates M0/M1/M2/M3/M4a/M4b/H and makes forks new runs; U4 §§3.3,3.9 gives accepted/refused/unknown and per-request authorization. If one slider both changed a cursor and resumed a driver, a read could acquire effects without a distinct principal decision. The separation in §4 prevents that ambiguity by construction.
**Retrieved:** 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z.
**Counter-evidence:** Most users need only inspect and continue; seven unlabeled modes would be burdensome. Primary labels explain the action, and an always-visible mode/effect summary provides precision without making users memorize mode codes.
**Implication for the spec:** Bind every execution control to §4.2; unsupported public seams disable the action rather than falling back to private calls.
**Outline delta:** EXTENDS OL-065 — satisfies R4 AC-R4-18 at design level.

### F4 — A trace diff is a positional comparison, not evidence of causal equivalence

**Claim:** Two recorded positions can be aligned by ordinal and compared honestly only when lineage, coverage, content state and measurement identity remain visible.
**Status:** VERIFIED as derivation.
**Evidence class:** derivation; specification
**Evidence:** R4 §6.1 uses run-local ordinals, continuing from a fork seed; E2 §§3.3–3.4 and 5.2 defines cell/trial identity and missing data; K2 §6.5 gives sibling handles distinct bindings. Equal ordinals after divergence can refer to different work, and unrelated step 7s have no shared causal prefix. Unavailable content cannot yield a text-equality claim.
**Retrieved:** 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z.
**Counter-evidence:** A semantic alignment heuristic could improve navigation but could also conceal removed or reordered work. It is excluded from the initial normative diff; later heuristics must be separately labelled and retain ordinal mode.
**Implication for the spec:** Show exact inherited alignment up to the exclusive fork boundary, positional alignment afterwards, and “unrelated runs: step ordinals only” where appropriate (§3.4).
**Outline delta:** EXTENDS OL-065 — two-run diff preserves uncertainty and experiment scope.

### F5 — Displaying content creates a security boundary even in a local browser

**Claim:** Trace content must remain inert, authorized, memory-resident presentation data; exporting it and sending it to an inspecting model are separate disclosure decisions.
**Status:** VERIFIED as derivation, with runtime enforcement untested.
**Evidence class:** derivation; specification
**Evidence:** Q-48; R2 §§4.3–4.5; S3 §9.3; S4 §§5.10–5.11; U4 §§3.10,6.4–6.6. A read permission neither authorizes durable plaintext nor grants script execution. HTML, URLs, images, filenames and exception bodies can originate in tools/model output. Executing them would turn evidence into authority; §5 makes rendering inert and export explicit.
**Retrieved:** 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z.
**Counter-evidence:** A user may intentionally copy displayed text or make an external export, and browser/runtime memory cannot promise cryptographic zeroization. Controlled caches can be cleared; previously exported copies cannot be recalled. The design makes those limits visible rather than claiming end-to-end erasure of user downloads.
**Implication for the spec:** Typed absence, no active raw HTML/SVG, no automatic remote loads, no plaintext browser persistence; separate content.read/content.export and inspection disclosure (§§5–6).
**Outline delta:** CONFIRMS OL-006 and EXTENDS OL-065 under Q-48.

### F6 — Revocation requires both a visible client transition and a current dispatch decision

**Claim:** An approval may remain a valid historical answer while the corresponding dispatch is refused under current authority, and the viewer must show both facts.
**Status:** VERIFIED as contract derivation; runtime fixture remains open.
**Evidence class:** derivation; specification
**Evidence:** S3 §4.7 item 3 explicitly revalidates after approve; U4 §§3.9,6.6 evicts `auth_changed`; FND-U2-009 and OBS-U2-004 require disabled stale controls and reauthentication. Therefore “approved” cannot be rendered as “will run” or restored as a fresh grant after reconnect.
**Retrieved:** 2026-10-26T19:44:29Z (register read); accepted anchors within the §1 read window.
**Counter-evidence:** A disconnected client may not receive the eviction frame. It must disable controls on disconnect too; server-side revalidation is the protection even when the client display is stale.
**Implication for the spec:** §5.3 defines the revoked-state flow and acceptance fixture; OBS-U2-004 stays open until executed.
**Outline delta:** EXTENDS OL-065 — authority-aware debugging includes failed revalidation.

### F7 — Cost overlays require accounting coverage rather than an invented grand total

**Claim:** Recorded spend, estimates, unknown usage, served provenance and budget reservations must remain distinct, with inclusive and exclusive scopes preventing double counting.
**Status:** VERIFIED as derivation; exact T3 contract remains pending.
**Evidence class:** derivation; specification
**Evidence:** E2 §4.4 separates reservation, consumption and judge spend; R4 §6.2 CF5 makes served calls count as steps without new spend; T1 §§3.6–3.7 separates root/child/measurement traces; K2 F16 and §4.7 distinguish compaction accounting and reported hosted facts. Summing parents, children and repeated inherited prefixes counts some calls several times. Missing hosted usage cannot be replaced by zero.
**Retrieved:** 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z; targeted accounting reread 2026-10-26T20:04:26Z–2026-10-26T20:05:04Z.
**Counter-evidence:** Reserving a ceiling is appropriate for enforcement even when usage is missing (E2), but is not a measured invoice. A total over a complete priced population is meaningful; the UI may show it when completeness is established.
**Implication for the spec:** §3.5 defines a bounded display adapter and routes exact amount/provenance vocabulary to T3/X1 rather than claiming it is settled.
**Outline delta:** EXTENDS OL-065 — cost display includes its uncertainty and scope.

### F8 — Cursor coverage and capability discovery are prerequisites for trustworthy navigation

**Claim:** A local viewer must expose its applied cursor, omissions and available operations so that a stale or incomplete view cannot be mistaken for complete history or live permission.
**Status:** VERIFIED as derivation; bounds unmeasured.
**Evidence class:** derivation; specification
**Evidence:** R2 §6 makes projections rebuildable and gives drops/lag; U4 §§3.3,5.3–5.4,8.1 defines feature negotiation, resync and bounded queues; R5 §6.3 requires real wake capability; U2 §§3.3–3.4 prohibits missing-method private fallbacks. Paging is necessarily partial before completion, so the UI must display that boundary and avoid treating EOF/disconnect as a run terminal event.
**Retrieved:** 2026-10-26T19:41:37Z–2026-10-26T19:44:29Z.
**Counter-evidence:** Always showing every transport detail would distract from diagnosis. The main view shows concise freshness/coverage state; an expandable metadata panel holds the complete cursor and projection evidence.
**Implication for the spec:** Use the bounds, explicit failure states and accessible alternatives in §§3.6,5.4; forbid unbounded all-history fetches on page load.
**Outline delta:** CONFIRMS OL-006 and EXTENDS OL-065.

## 3. Part T2-A — recorded exploration, timeline, comparison and cost

### 3.1 Responsibility, alternatives and standalone adoption

A reads authorized run summaries, committed projections and lazily requested content. It never imports the kernel, replays a model, polls a filesystem or changes the execution record. A hand-rolled loop implementing the public read subset of `heniochos/engine@1` can supply its own bounded fold; the viewer then works without the reference agent or composer. If only events are available, show a paged event table; structured state/lineage panels require their advertised projection features. Unknown event kinds remain visible as metadata with a schema-support badge.

| Alternative / comparison | Evidence and decision |
|---|---|
| Trace tree as the whole product | Studio and Langfuse establish the tree; Phoenix's tutorial shows the same diagnosis path (F1). Keep tree navigation, add ledger decisions/recovery evidence rather than pretending the tree alone differentiates Heniochos. |
| Graph first | VoltOps documents waterfall and node-based views (F1). Prefer a synchronized tree and timeline for ordered diagnosis; a later graph can be another projection. No visual workflow builder is introduced (Q-21). |
| Conversation only | LangSmith documents trajectory and details (F1). Keep a readable transcript beside exact event selection; distinguish conversation, run, turn and trace identities. |
| One “Compare” metric | LangSmith's experiment diff and Phoenix's independent prompt variants are useful precedents (F1), but positional debug comparison has neither experimental pairing nor an inferential verdict by itself. Keep them visibly different. |
| Import OTLP into a second viewer database | T1/R2 already define P-span and P-replay. Rejected: exported loss/sampling would be promoted to truth and content would gain another custody path. Read the ledger projections; link out to the configured destination. |

### 3.2 Public read interfaces and data

These are **proposed stable Engine additions** for X1/X3, not claims that U4 already exposes them. Add schemas to the same registry and generated clients; do not duplicate R4's `RunView`, `ViewDiff`, `ReplayReport` or T1's identity algorithms. All queries take U1 `CallOptions`; limits are clamped by the server, pages/cursors opaque and bound to the authenticated scope. Wire feature tags are negotiated individually. Read methods need `run.observe`; captured fields additionally use `content.read`.

```ts
interface TraceCoverage {
  at: Cursor; head: Cursor; sourceHeadHash: Digest; projection: { id: string; version: number }
  complete: boolean; omittedKinds: EventKind[]; earliestAvailable: Cursor
  freshness: 'current' | 'catching_up' | 'disconnected' | 'held' | 'unknown'
}
interface ViewerSlice {                 // content-free projection envelope; no plaintext title/path/argv
  coverage: TraceCoverage; state: RunViewMetadata
  nodes: Page<TraceNode>; selected?: EventRef; availableViews: string[]
}
interface TraceNode {
  source: EventRef; close?: EventRef; parent?: EventRef; kind: EventKind
  turn?: number; step?: number; effect?: number; attempt?: number
  mediation: 'native' | 'mediated' | 'reported' | 'reconstructed' | 'unknown'
  outcome: TypedOutcome | 'unknown'; content: ArtifactRef[]
}
runs.inspect({at: Cursor, include, selection?: EventRef, page?, limit?}): ViewerSlice | EngineRefusal
runs.timeline({runId, after?, until?, kinds?, page?, limit?}): Page<TimelineEntry> | EngineRefusal
runs.compare({a: Cursor, b: Cursor, align: 'turn' | 'step' | 'effect', page?, limit?}): ComparisonPage | EngineRefusal
runs.lineage({runId, relation: 'ancestors' | 'children' | 'forks' | 'conversation', page?, limit?}): Page<RunLink> | EngineRefusal
```

`TraceNode.mediation` above is a **presentation union**: `native`/`unknown` are display states, not additions to the durable envelope vocabulary. Preserve the original envelope value alongside it when present. Captured labels, paths, arguments, input text, errors, summaries and custom agent names with unproven provenance are content references, including K2 handle labels; do not copy the frozen `label: "shell …"` example into metadata (R4's label qualification remains with X1).

`runs.inspect` delegates to R4 `at(ref)` and the relevant R2/K2/T1 projections; `timeline` delegates to R4 `timeline`; `compare` delegates to R4 `diff`; `lineage` is the R4/W1 lineage projection. They return metadata and refs, not private writer/lease objects. Existing `runs.get/list/events/subscribe/watch` remain the start/follow/paging path. The namespace `runs.compare` deliberately avoids U2's `runs.diff`, which means recorded effect patches or a current workspace observation. A comparison page states both frozen cursors, alignment basis, continuation boundary, completeness and missing-side states.

**No extra execution ledger.** Producers remain ledger/effects/authority/context/model/hosting/measurement parts. Consumers are the viewer, H2 inspection and third-party clients. Selection, expansion, filtering, pan and scroll are ephemeral client state. Source events include `ledger.run.*`, `ledger.turn.*`, `ledger.step.*`, `model.call.*`, `effects.effect.*`, `authority.*`, `context.compaction.recorded`, verification and measurement facts. Run links come from headers; P-span ids are derived by T1. Late records do not rewrite a previously inspected cursor.

### 3.3 Concrete flow: locate → inspect → explain

1. Open local viewer; authenticate/negotiate; list authorized runs. Default columns are run id, committed state/cause, age, native/hosted fidelity, cost basis/coverage and attention state. Titles are lazy content reads. Filters over status, kind, time, participant and cost apply to authorized metadata; any future full-text search needs separately authorized content indexing and is outside this unit.
2. Select a run; subscribe from the last committed cursor. A running run shows **Following live commits**. Pin a cursor to stop following while the run continues; a badge counts newly available committed events. **Return to live** changes the subscription/view only, never the driver.
3. Tree selection synchronizes timeline, transcript and inspector by source event. A span opens the source range, including non-OTel turn/compaction/approval/measurement events. No event disappears because its destination renders it as unknown.
4. **Before step 12** calls inspect at its boundary and explicitly excludes future records. **Step 12 evidence** pins a second cursor through that step's selected committed head and shows directive → request manifest/chunks → model response → proposed effect/class → decision/basis → dispatch/settlement. The interface never inserts a later request into a purported before-step snapshot.
5. A missing causal fact is shown as missing/opaque; the UI does not infer hidden reasoning. Recorded summaries/reasoning artifacts are labelled by source and disclosure policy. Opaque provider continuation blocks stay non-displayable unless a supported public presentation projection explicitly exposes a permitted summary.

```text
Heniochos / Local traces          Connection: authorized     [Run list]
Conversation C7 / Run A / root trace 8a...   native   FAILED: subject
View: INSPECT at seq 184    Head: 191 (+7)    [Return to live]
Coverage: complete through 184    projection replay@1     [Details]
+---------------------------+------------------------------------------+
| Tree / source position    | Timeline: seq order / display-time bars  |
| v Run A                   | 0s       5s       10s      15s            |
|   Turn 2                  | |--------------------------|             |
|    Step 11                | |===model===|                            |
|    Step 12 [selected]     |             |==model==|                  |
|     effect 19 test        |                      |==| failed         |
|     approval 20           |                         [wait......]     |
|   Child B [reported]      | [own cursor B:31; clock relation unknown] |
+---------------------------+------------------------------------------+
| Step 12 evidence through A:184  [Before step] [Compare] [Actions...]   |
| Directive -> Request -> Response -> Intent -> Decision -> Settlement |
| effect 19: irreversible / workspace / attempt 1 / failed             |
| decision: permit; basis grant; recorded then / current grant unknown  |
| args [Read authorized content]   output out:8 [Read]   [Raw metadata]  |
| Costs: USD 0.42 known subtotal [estimated]; 1 call unknown             |
+----------------------------------------------------------------------+
```

The timeline orders each run by `seq`, uses event `at` for display, and marks missing end/duration as open/unknown. Parallel-child bars overlap; durations are not summed into elapsed wall time. Cross-run causal edges are explicit; clock skew or absent monotonic timing is labelled, not silently repaired. T1's cancelled/unset versus error mapping is retained alongside the richer terminal cause; a generic red span never replaces run outcome/cause.

Scheduler details are a read-only subpanel: original due time, actual observed/start time, overdue age, last applied cursor, next wake, retry count and hold reason. `waiting`, `overdue`, `parked`, `restore-held`, `engine-held` and `driver unavailable` remain separate. “Wake capability: none; processing on manual resume” is shown when applicable. A timer fired or wake accepted is not run completion. R5 clock/account/fence/target-acceptance TTL proposals remain synthesis work, not implemented guarantees; no schedule-control button is introduced here.

### 3.4 Concrete flow: compare two runs or positions

Select A and B, freeze their cursors, then pick ordinal alignment. For a source/fork, show the inherited prefix through `forkOf.seq - 1` as shared evidence; each side's post-boundary facts retain its own identity. After divergence, equal step/effect ordinals are only positions, not the same action. Unrelated runs use step ordinals only and say so; turn/effect alignment controls are disabled unless the relation justifies them. Missing/extra ordinals are rows, never shifted away by matching text.

```text
COMPARE / INSPECT only         [Swap sides] [Alignment: step ordinal]
A @ 184  source sha...         B @ 92  fork of A before step 12
Shared prefix: A < seq 153     Continuations: positional, not causal
+-----------------------------+--------------------------------------+
| A: step 12 / model M1        | B: step 12 / model M2                 |
| request digest hmac:a...     | request digest hmac:b...              |
| chunks 1-6 shared           | chunk 7 changed by declared overlay   |
| effect 19: test -> failed   | effect 19: read -> ok                 |
| out:8 [content erased]      | out:8 [different binding; Read]       |
| USD .08 estimated           | USD .05 estimated + 1 unknown        |
+-----------------------------+--------------------------------------+
No output equality claim: left content erased.  [Next differing row]
Identity: dataset/case not bound -> DEBUG COMPARISON, no experiment verdict
[Open source event A] [Open source event B] [Recovery actions on B...]
```

Panels compare plan and execution-envelope digests, adapter/model/route/profile bindings, authority and budget settings, request-chunk identities, context epoch/state-manifest digest, qualified handle origin, effect class/attempts/outcomes, verification and cost. Content diff is requested per side and paged as inert text; a denied side stays denied. Across erasure scopes, keyed digest inequality says nothing about plaintext inequality. “Same bytes” needs a valid same-scope identity or an explicitly authorized byte comparison, with its method shown. Structural equality and unknown fields remain distinct.

Experiment-linked pairs additionally display `(experiment, cell, case, replicate, attempt/rerunOf)`, dataset version/split, scorer id/version and analysis identity. A debug pair has no significance test or “winner.” Scores show rubric judging and optional pairwise judging as separate instruments (U2 FND-U2-010); missing/not-scorable/excluded counts remain separate from failures. R4 counterfactual comparisons show `continuation-given-prefix` and prefix identity; dirty/rerendered prefixes cannot be presented as same-prefix whole-run evidence. Dataset promotion, rescoring and experiment launch belong to E4/E5/U3; this viewer may navigate to their authorized surface but provides no unbound execution button.

**Recorded changes versus current workspace.** A separate patch tab uses U2 `runs.diff(view:'recorded-effects')`, with explicit incomplete shell-write coverage. **Observe current workspace** calls its governed `workspace-current` variant, acquires a fresh decided observe result, and shows observation id, base/head, time bounds and atomic/best-effort consistency. Retrying its operation id returns that observation; refreshing creates a new operation id. Neither view can apply/revert/commit/push files. A changed workspace observation cannot silently replace a historical recorded patch or serve as an approval precondition.

### 3.5 Cost and latency overlays

The presentation consumes T3's eventual accounting projection; until its feature/schema is available the panel shows **Accounting detail unavailable**, retaining existing recorded usage facts. This is a proposed display adapter, not a replacement budget meter:

```ts
interface CostDisplay {
  scope: { run: RunId; through: Cursor; includeChildren: boolean; includeInherited: false }
  knownSubtotal: { amount: string; currency: string; basis: 'measured' | 'estimated' | 'mixed' } | 'unknown'
  coverage: { pricedCalls: number; unknownCalls: number; pendingCalls: number; complete: boolean }
  lines: { source: EventRef; purpose: string; amount: string | 'unknown'; currency: string
           basis: 'measured' | 'estimated' | 'served'; provenance: EventRef | Digest
           fidelity: 'mediated' | 'reported' | 'native' | 'unknown' }[]
  budget: { limit: BudgetView; consumed: BudgetView; reserved: BudgetView; remaining: BudgetView }
}
```

Rules derived in F7:

- Default cost is **new spend of this run**, excluding inherited prefix. A separate **source prefix cost** is historical context, never charged again. M4b served entries show zero *new* spend only when their served provenance is known, and still count as steps. An original charge remains on its source call.
- Exclusive node cost counts unique call/attempt identity; inclusive totals include descendants once. Parent/root values are not summed with their children. Compare different currencies separately. For different price tables, preserve original amount/basis and table digest; never silently reprice one side.
- “Measured” identifies a reported billing/cost source; “estimated” identifies token × pinned price or another declared estimator. Hosted provider reports and mediated meters retain both values if they disagree. An unavailable usage report shows unknown, even if enforcement consumed its full reservation.
- Main, compaction, judge, retry, child and other recorded purposes are separately selectable. Judge spend is outside the subject budget. Chart filters say whether hidden lines remain in totals. Reservation is displayed beside spend, not added as expenditure; finite remaining budget comes from the meter, not client subtraction of incomplete lines.
- Input/output/cache/reasoning tokens retain the owning schema's mutually overlapping or disjoint meaning; no naive sum of every token field. Cache savings and hypothetical future fork cost are estimates only if a versioned estimator produced them; otherwise unavailable.
- Latency shows total wall interval, model first-chunk latency when recorded, active execution, queue/approval/input waiting and backoff separately. No first-chunk or hosted-internal timing is invented from span timestamps. Overlaps and clock uncertainty prevent a false sum-to-total chart.

T3 receives the requested basis/provenance/coverage/purpose/served contract as FND-T2-004, and X1/X3 reconcile field names. These display rules do not claim a measured price advantage for forks.

### 3.6 Transitions, failures, bounds and acceptance

```mermaid
stateDiagram-v2
  [*] --> discovering
  discovering --> unavailable: unsupported feature or denied
  discovering --> loading: authenticated read subset
  loading --> inspecting: committed page and coverage
  inspecting --> following: explicit return to live
  following --> inspecting: pin cursor
  inspecting --> comparing: select second authorized cursor
  comparing --> inspecting: leave comparison
  following --> stale: disconnect or slow eviction
  stale --> loading: reconnect and cursor reconciliation
  loading --> gap: missing retained prefix or unsupported fold
  gap --> inspecting: acknowledged partial metadata view
  inspecting --> revoked: auth_changed
  following --> revoked: auth_changed
  comparing --> revoked: auth_changed
  revoked --> discovering: fresh authentication
```

Failures preserve semantics: a broken chain is an integrity refusal with first bad position; an unsupported fold offers raw authorized metadata, no fabricated state; projection lag shows applied versus head cursors; lost prefix shows earliest available boundary; missing content shows a typed placeholder. Closing the viewer closes its session/subscriptions and clears controlled caches, not the run. Renderer failure produces a content-free diagnostic and can reconnect; it does not create a terminal run result.

Proposed bounds: 100 rows per metadata page (server clamp), 200 mounted tree/transcript rows, four expanded content panes, 64 KiB chunks and at most 1 MiB displayed per pane before explicit paging, 8 MiB total decoded content cache, 4 MiB pending metadata budget, and at most 20 render updates/second. The lower negotiated server bound wins. Collapsed branches and distant timeline ranges are summarized with counts and coverage; zooming requests bounded pages. Abort obsolete queries; a million-event run must not trigger a million-row download or unbounded in-browser fold. An expensive full verify is a separate cancellable operation (§4), not a hidden consequence of opening a run.

| Gate | Concrete acceptance |
|---|---|
| **engineered** | Stable public read methods, projection coverage/drop list, complete call map and four synchronized selection identities. |
| **fixture-verified** | AC-T2-A1: source/fork/unrelated pairs, sibling equal handle ids with different origins, missing ordinals, crossed clocks, partial/erased content, duplicate delivery and late events retain correct labels; compare does zero model/tool dispatch. AC-T2-A2: a million-event synthetic run stays within declared buffers/page bounds; filters never silently drop facts or reinterpret totals; all cost provenance/unknown cases remain distinct. |
| **live-executed** | OBS-T2-001: real local ledger with long native and hosted runs, cost disagreement and compaction cases; instrument memory, paging, cancel and reconnect on reference hosts. No target latency is claimed before these measurements. |
| **public** | Publish supported projections, omissions, limits, keyboard/plain workflow and the measured host/browser matrix; document that a debug comparison is not an experimental verdict. |

Tier: C0 keeps CLI inspection already owned by U2; **C1 round 2** adds local browser recorded exploration/diff/cost, conditional on stable public seams; no viewer prerequisite for the C0 live core. A directly implemented public engine read subset is enough for standalone adoption. T1/T7 **supports**; T3 **supports conditionally** through identity-aware comparison; T4 **supports with declared opacity**; T8 **weakens** novelty of ordinary trace navigation; T10 **supports conditionally** by deferring the browser beyond C0.

## 4. Part T2-B — execution controls and recovery previews

### 4.1 Boundary, public interfaces and alternatives

B turns an explicit principal action into a public Engine request. It neither implements R4 nor invokes an underlying `Resumer`/`Forker` directly from the UI. Its standalone adoption is the same action model against any conforming engine, even one composed around a hand-rolled loop. An inspection-only adopter supplies no control features; all reads continue working.

Alternatives: a generic replay button hides R4's distinct effects (F3); an embedded browser executor would bypass U4 and Q-21; a “reset files then rerun” shortcut contradicts R4 world binding. Keep separate action names and one public preview/submit protocol. U2's accepted `runs.resume/unpark/fork` proposals are reused without a private implementation fallback.

Additional **proposals to X1/X3**, including the public hook needed to make each action reviewable:

```ts
runs.recoveryOptions({source: Cursor, requestedAction}): RecoveryOptions | EngineRefusal
// Advisory metadata only: legal boundaries, current state/holds, supported modes, required authority,
// default world/prefix policy, current head hash and refusal codes; never a permit or secret grant set.
runs.verify({runId, until: Cursor, admittedCode: Digest, operationId}): ControlOutcome<VerifyJob>
// VerifyJob exposes bounded status/report/cancellation through generated public operation methods.
runs.counterfactual({spec: CounterfactualSpec, expectedSourceHead, operationId}): ControlOutcome<ForkView>
runs.editContext({runId, edit: ContextEdit, expectedHead, operationId}): ControlOutcome<ContextEditReceipt>
```

`VerifyJob` is a public, bounded report computation, with proposed `runs.verification.get/cancel({operationId})` methods in the same registry (wire names `runs/verification.get` and `runs/verification.cancel`). Cancel stops this computation only, never the source run. It uses an admitted, digest-pinned deterministic-shell implementation in a no-egress, no-world-dispatch execution environment, not arbitrary code pasted into the viewer. `run.control` plus required content reads conservatively gates it; a later narrower principal action requires X1/S7 convergence. Receipt reconciliation preserves the operation id; report metadata may be audited in the system stream, while M1 appends nothing to the source run. Code execution for `pure` recomputation is not permission to invoke an external tool.

For each mutation, the engine validates the expected source/head/binding, current authority, sandbox, custody, available feature and budget at admission and again at dispatch where required. A preview is never an authorization token. If any bound premise changes, return typed conflict/refusal and request a fresh deliberate submission after the UI refreshes. Operation id retry means reconciliation of the original request, never “try again with new defaults.” Display refuses stale-receipt plaintext after a session's authority changes (§5.3).

### 4.2 Complete action map (AC-R4-18)

**Legend:** `O` = authorized `run.observe`; `C` = current `run.control`; `S` = new-run `run.start`; `R` = `content.read` for each needed item; `A` = eligible `approval.answer`; `E` = explicit `content.export`. These are principal actions checked by the engine, not capabilities acquired by the browser. Read-only presentation and lifecycle controls have explicit **none** when no R4 execution mode applies. Every button/command in this note is one of these rows or ephemeral navigation within it.

| UI action | R4 operation / mode | Public call; effects and authority | Availability / typed limit |
|---|---|---|---|
| Run list / filter / attach / return to live / raw metadata | projections / **M0 inspect** | `runs.list/get/events/subscribe/watch`; O; no world effect | C1 browser; unsupported cross-run watch falls back to explicitly refreshed authorized pages, not hidden execution |
| Tree node / scrub / Before step / Step evidence / costs / state / handles | `at(ref)` / **M0** | proposed `runs.inspect`; O, then R for content; no world effect | exact cursor/coverage; chain/version/history refusal or item states |
| Timeline / zoom / kind filter / next event | `timeline(run)` / **M0** | proposed `runs.timeline`; O; no world effect | bounded pages; incomplete range labelled |
| Compare / swap / next difference / select side | `diff(a,b,{align})` / **M0** | proposed `runs.compare`; O for both, R independently; no world effect | positional alignment; denied side not leaked |
| Conversation tree / parent / child / fork navigation | `conversationTree`/lineage / **M0** | proposed `runs.lineage`, then `runs.get/subscribe`; O per related run | invisible relations omitted without exposing titles/counts; no graph traversal beyond grants |
| Recorded patch view | recorded projection / **M0** | U2 `runs.diff({view:'recorded-effects',at})`, then R | incomplete shell-write patches labelled |
| Observe current workspace / refresh | **none**, new observation | U2 `runs.diff({view:'workspace-current',operationId,expectedWorldHead})`; C and decided `observe` workspace effect, R for hunks | fresh observation, not historical replay; unknown/precondition failure/atomicity caveat |
| Check replay / check selected prefix | `verify(run,participant,{until})` / **M1 verify** | proposed `runs.verify`; C+R; all recorded external results served; no world dispatch or model spend | C1 after public seam; admitted code only; divergence/report or `participant_opaque`, content refusal |
| Cancel check / inspect check report | cancel verify computation / **M1 job lifecycle** | proposed `runs.verification.cancel/get`; same job authority; no source effects | cancellation does not cancel run; incomplete check is not verified |
| Resume suspended run | `Resumer.resume` / **M2 resume** | U2 `runs.resume({code:'pinned',expectedHead,operationId})`; C+R; recovery effects per §4.3 and current grants | C0 in process, C1 wire; held/parked/closed/code mismatch/history/custody refusal |
| Request unpark | `unpark` then gated pinned resume / **M2** | U2 `runs.unpark({reason,expectedHead,operationId})`; S7-eligible C+R; same recovery rules | no clearing recovery/restore/code hold; unpark recorded only with admitted resume |
| Regenerate selected response / continue from boundary / continue finished run | `fork({purpose:'continue'})` / **M3 fork** | U2 `runs.fork({source,world,openItems,operationId})` (default refuse); O+R on source, S for new run, fresh grants/budget | C1 in process; **C2 wire** unless X3 promotes; `fork_point_not_boundary`, `fork_point_open`, content/world refusal |
| Edit earlier input and continue / change model, overlay or tool result | `counterfactual({mode:'live',changes})` / **M4a counterfactual** | proposed `runs.counterfactual`; source O+R, S and fresh budget; live continuation under jail | C1 semantics in process; wire execution no earlier than C2 fork; `factor_alters_prefix`, content/world refusal |
| Serve matching continuation, then run changed continuation | `counterfactual({mode:'gated'})` / **M4b counterfactual-gated** | same public method; source O+R and S; copy-bounded effects before divergence, M4a after | C2; explicit source ordinals/digests, `effects.replay.diverged`; unavailable for opaque participant |
| Rewind context only | K2 context edit / **none** | proposed `runs.editContext({edit:{op:'rewind'},expectedHead,operationId})`; C; no world rollback | feature-gated C1 client proposal; editable safe boundary required; engine returns effects-still-applied receipt |
| Rewind with restored workspace | `fork({purpose:'rewind',world:snapshot})` / **M3** | `runs.fork`; source O+R, S; decided workspace preparation then live fork | C2; snapshot + allowed idempotent reapplication only, else `workspace_unreconstructable` |
| Hosted inspect / resume / fork | R4 **H qualification** on M0/M2/M3 | same public APIs routed by engine to admitted adapter; no direct participant socket/handle in browser | M1/M4b `participant_opaque`; historical fork `participant_fork_at_head_only`; M2/M3 only if adapter declares support |
| Review approval / read preview | approval projection / **M0** | `approvals.list/watch`, R for exact preview | unavailable/erased preview disables approve; dismiss changes nothing |
| Approve / deny | decision resource / **none** | `approvals.answer({approvalId,bindingDigest,approve,scope,operationId})`; A; no effect executed by the UI; current authority decides later dispatch | stale, expired, ineligible or already-resolved state; no source approval authorizes fork |
| Cancel run / close idle run | lifecycle control / **none** | `runs.cancel` / `runs.close`; C; engine cancellation/recovery contract, unknown effects remain unknown | distinct from detach and check cancellation; receipt is not proof all effects stopped |
| Read content / page / full text | lazy evidence read / **M0** | `content.read` with purpose display or review; R; no world effect | typed absence/denial/custody states (§5) |
| Copy/download plaintext | principal disclosure / **none** | explicit `content.export({plaintext:true,profile,destination,operationId})`; E; receipt before bytes | subset/destination-bound export proposal; no client flag substitutes for grant |
| Open configured trace destination / resolve trace reference | evidence navigation / **M0** plus explicit outbound navigation | proposed server link methods (§5.2), then user opens approved origin; O and destination visibility; R separately for reverse content | destination unsupported/unexported/unknown; no automatic trace export or credential forwarding |
| Authenticate / retry connection / detach / layout and page controls | **none**, client/session lifecycle | `Engine.open`/generated reconnect; subscription/session close; ephemeral focus/filter state | detach never resumes/cancels; auth refresh cannot replay grants |
| Inspect via MCP | **M0 only** | H2 adapter over read subset (§6) | content omitted by default; all control methods absent |

No **Retry effect**, **approve all**, arbitrary tool execution, file apply/revert, provider credential entry, grant widening, schedule change or export-to-new-destination shortcut exists. Such features require their owning public contracts and independent authority; they are not implied by a debugger menu.

### 4.3 Per-class rules shown in the preview

Every preview expands the complete effective policy; its summary does not replace R4's per-class table.

| Fact/class | M0 | M1 | M2 in doubt | M3/M4 inherited prefix | M3/M4a live suffix | M4b matching suffix |
|---|---|---|---|---|---|---|
| `pure` | display | recompute/compare only | recompute | served | live | recompute/compare |
| `observe` | display | serve result | retry attempt under recovery policy | served | live if allowed | workspace reads in copy; external result served |
| `idempotent` | display | serve result | same key/precondition retry | served | new key if allowed | copy-only reexecute/check; external served |
| `compensable` | display | serve result | declared probe/compensation, else unknown | served | fresh authorization | copy-bounded reexecute/check; external served |
| `irreversible` / spawn | display | serve result | declared probe/handle, else unknown; no blind reissue | served; children not rerun | fresh authorization; jail denies external class above observe | copy-bounded sandbox effects compared; external and child results served |
| model call | display | response served, request checked | cut-off attempt reconstructed failed then eligible retry; provider effects above observe may have run, no automatic resend | served | fresh model call | serve only matching request at same step/purpose/attempt; else switch live |
| approval / grant | historical fact | answer served, verdict checked | current revalidation | history only | decide anew | history while matching, new authority after divergence |

For default time-travel/counterfactual `replay@1`: model egress only to bound endpoints, no external effect above `observe`, workspace writes only in the fork's own copy, only granted read hosts and model credential use. S7 owns the final preset. A model call enabling provider-executed tools above `observe` is denied before live dispatch under this jail. Other declared policies can only be chosen through the engine's authorized options; the viewer cannot manufacture a broader grant. Hosted rows say **participant internals opaque; enforcement only at mediated boundaries** and display recorded versus reported evidence separately.

### 4.4 Concrete flow: fork, refusal and unknown result

At a selected boundary, open Actions → **Create fork**. The engine's advisory options distinguish valid boundaries and show whether the source prefix contains an unsettled effect, model call or approval. Default `openItems:'refuse'`; advanced detach is a separately labelled choice only when the public schema supports it. Detached effects become `inherited_unknown`; pending approvals become source-owned/abandoned. Neither is silently executed in the new run.

```text
CREATE FORK / mode fork (M3)                Source A before step 12
Source prefix: events < 153    Source head: 191 / hash ...
New run: yes    Prefix identity: exact pending check    Source unchanged
Workspace: [none] [copy-at-head: unavailable] [snapshot: C2 unavailable]
Reason: workspace_unreconstructable (later workspace effects: 22, 25)
External effects: jailed; no external writes or provider write tools
Inherited: 11 settled effects; 0 open approvals; 1 unknown effect
Budget: new finite envelope required       Approval: new decisions
Result guarantee: same recorded prefix; continuation is a new sample
[Back] [Review permitted choices] [Create fork: disabled until valid]
```

`shared`/`copy-at-head` are valid only when R4's later-workspace-effect test passes; copying today's files does not recreate an earlier workspace. `snapshot` requires the declared snapshot and eligible reapplication. `as-is` needs explicit acknowledgement and marks `prefixIdentity:'dirty'`; it cannot enter a same-prefix counterfactual cell. `none` disables workspace tools. Forks stay in the source erasure scope before C2; unsupported cross-scope forks refuse. The source head at creation is stored for later comparison, even though the source is not written.

A **Run changed continuation** preview additionally shows every `ForkChange`, change digest, exact/rerender prefix policy and effect boundaries. An input edit is captured under the new run's content path, not browser persistent storage. Tool-result substitution changes the fork's context only, never the world. A stable-prefix-changing factor returns `factor_alters_prefix`; a deliberate rerender marks the change and loses the same-prefix guarantee. M4b prominently shows **Serving source / divergence at … / live now**; divergence is expected mode transition, not an execution error.

On submit: create one operation id, disable duplicate submission, retain metadata necessary for reconciliation and show **Submitting; no committed receipt yet**. Accepted links to the new run and records its actual bindings. Refused preserves the reason and offers only non-executing inspection or an explicit revised request with a new id. Unknown shows **Outcome unknown; reconcile this operation**, retries only that id, and never starts a second fork automatically. After revocation, reconciliation needs fresh authentication/current authorization and cannot leak an earlier result's content.

```mermaid
stateDiagram-v2
  [*] --> selecting
  selecting --> preview: requested action and source cursor
  preview --> unavailable: feature or authority or world refuses
  preview --> submitting: deliberate action with operation id
  submitting --> accepted: committed receipt
  submitting --> refused: definite refusal
  submitting --> uncertain: transport outcome unknown
  uncertain --> submitting: reconcile same id under current authority
  preview --> stale: head or binding or auth changed
  stale --> selecting: refresh authorized options
  accepted --> observing: follow new or resumed run
  observing --> serving: gated continuation
  serving --> live: recorded divergence
  observing --> complete: run terminal fact
```

### 4.5 Data, failure, resources and acceptance

B consumes public current options and committed records. Engine/R4 produces `ledger.run.created` with fork binding, `ledger.run.resumed`, parked/unparked facts, normal effect/authority/context events, M4b `servedFrom` and `effects.replay.diverged`, and a verify report artifact. UI previews are not ledger decisions. Content-changing requests go through the encrypted writer; no captured preview is persisted in localStorage. A receipt means admission/commit, not successful completion; cancellation retains unknown outcomes and provider-may-have-run warnings.

Resources: one active mutation per matching action/source in a view, bounded pending operation metadata, no background model calls, explicit finite new-run budgets, cancellable bounded verify jobs with event/time/CPU/output limits advertised by the server. Limits exhausted in verify produce incomplete/refused status, never “pass.” The renderer may abandon a preview or detach; only an explicit control request changes a run.

| Gate | Concrete acceptance |
|---|---|
| **engineered** | AC-T2-B1: every §4.2 control has a stable public method, mode, effect/authority summary and disabled unsupported state; mechanically compare this map with R4 §6.1/AC-R4-18 and U2's public proposals. |
| **fixture-verified** | AC-T2-B2: exercise every mode × effect class, fork boundary and later-workspace-write case; M0/M1 dispatch nothing, M2 never redispatches settled effects, new forks get new grants/budgets, M4b switches at first recorded divergence. AC-T2-B3: lose response before/after commit, retry same id, revoke after preview, cancel verify and detach; assert no duplicate run or historical mutation. |
| **live-executed** | OBS-T2-002: native crash/resume, regenerate, invalid historical world, real jailed continuation and admitted verify; hosted inspect/resume/head-fork only on declared adapter cells. Use existing live-round authority/budget, not an approval implied by this note. |
| **public** | Publish mode/effect/authority matrix, guarantees and tested adapter cells; ship no control before its engine feature and conformance gate pass. |

Tier: C1 round 2 for local inspection and M1, and in-process M3/M4a where a legitimate public embedding supplies them. **A browser connected over U4 transports does not gain C1 fork just because its server is on localhost**: wire fork and wire counterfactual remain C2 unless X3 explicitly promotes them. M4b and snapshot restoration are C2. Context-only edit is a new public-seam proposal and stays disabled until accepted. T1/T2/T6/T7 **supports**; T3 **supports conditionally**; T4 **supports with opacity**; T5 **supports** via explicit assumptions; T10 **weakens** if all modes are pulled into the first live core, avoided by this tiering.

## 5. Part T2-C — protected content, revocation and trace links

### 5.1 Boundary, content states and alternatives

C owns presentation behavior at the authenticated engine/browser boundary. It neither owns keys nor changes source erasure. A standalone viewer uses `Session.content` and public reference/link methods; the same typed placeholders work without an OTel exporter. Alternatives are plaintext local caches, active HTML previews and bearer links; each would bypass the reader/destination decision in Q-48/U4 (F5). Choose lazy memory-only content, inert rendering and ordinary authenticated links.

| State returned / observed | Display and safe next action |
|---|---|
| `ok` | media type/size/origin and bounded authorized page; load more explicitly; source cursor remains visible |
| `erased` | “Content erased” plus permitted erasure reference; no retry-to-restore action, no model reconstruction |
| `redacted` | “Redacted” with authorized reason/replacement reference; replacement is another authorized read, not original bytes |
| `expired` | “Removed by retention”; cannot infer erasure or recover from an exporter automatically |
| `missing` | “Content unavailable: missing blob/key”; distinguish custody warning; not “erased” without an erasure record |
| `denied` / not visible | content refused, action disabled; an unauthorized resource returns the engine's non-oracular not-found/denied semantics, not a helpful existence leak |
| corruption/authentication failure | integrity error; preserve metadata/first bad reference; no rendering of partial unverified bytes; exact U4 error shape converges in X1 |
| custody locked/unavailable | typed custody refusal and eligible reauthentication/unlock route; no browser keystore access |
| held elsewhere / participant-internal | placement/fidelity status, not a fabricated `ContentRead` enum variant; show authorized owner/route only if returned; no hidden remote fetch or force-takeover |
| unknown schema/field or dropped projection field | “Unknown / not observed / omitted by projection” with cause; never empty text, zero or success |

Captured model/tool output is untrusted evidence. Render plain text by default; a supported Markdown mode strips raw HTML and disables active links/images until an explicit safe navigation action. No scripts, event handlers, forms, executable SVG, embedded iframes, automatic remote images/fonts/media or executable downloads. Source text never becomes a command, CSS, URL template, DOM id or event handler. JSON is a bounded inert tree, never evaluated. Display suspicious bidi/control characters where they could misrepresent an identifier or executable command, while preserving ordinary language text. Truncated arguments/patches show a visible truncation marker and a full paged preview; no partial preview can masquerade as the exact approval target.

The browser receives no keystore material or provider/destination secret. Engine endpoints use U4 same-origin authentication, Origin checks and request headers; UI asset and content handlers enforce a restrictive content-security policy, no content sniffing, no inline active content and no automatic third-party analytics. Captured responses use `Cache-Control: no-store`; exclude them from service-worker caches, IndexedDB, localStorage, crash reports, telemetry, persistent search indexes and filenames/window titles. Memory caches are keyed by principal/session generation, scope and ref, bounded in §3.6, and discarded on revocation, erasure notification, scope switch or exit. JS memory cleanup is not claimed as cryptographic zeroization; custody zeroization is S4's engine responsibility.

**Reads and exports differ.** Expanding evidence uses `content.read`. Controlled Copy/Download buttons use explicit recorded `content.export` with `plaintext:true`, a selected profile and a destination; commit the receipt before bytes leave. U2's `presentation@1` client-stream profile is inherited as a proposal, not silently assumed to exist. T2 additionally needs a **subset of selected refs/ranges** or a server-produced bounded selection artifact, so copying one item cannot export an entire run. This addition goes to X1/X3 in FND-T2-002. Unsupported subset export disables the button. The preview shows refs/byte bound, content states, source scope, destination and that exported plaintext is outside key-erasure control. Manual OS/browser capture of already displayed bytes cannot be recalled or fully prevented; do not claim a universal clipboard boundary.

### 5.2 Deterministic link-out and reverse-reference flow (T1 OQ8)

Use T1's public identity helper in the engine: root-run trace identity, opening-event plus role span identity. A child shares its root trace; a fork, scorer, trial or rollover successor is a separate root linked by causes. Conversation id is never substituted for trace id. Local turns, approvals, compactions and measurement runs retain their Heniochos kinds even when a destination lacks a GenAI operation name (FND-T1-002).

Proposed public metadata seams, independent of provider credentials:

```ts
server.traceDestinations({runId}): Page<VisibleTraceDestination> | EngineRefusal
server.traceLink({runId, event?: EventRef, destinationId}): TraceLinkResult | EngineRefusal
server.resolveTraceReference({deploymentAlias, traceId, spanId?, contentRef?}): TraceResolution | EngineRefusal
// Each result includes configured destination id/origin, mapped source, profile/mapping version,
// exportedThrough/head hash where known, visibility and export/availability state; no secret/ticket in URL.
```

Outbound sequence: select **Open trace destination** → list only configured destinations visible to this principal → show origin, export status/profile and coverage → request a validated link → deliberate open in a separate context with no opener and no referrer. It performs **navigation, not export**. If no matching export was acknowledged, say **Not exported / pending / sampled out / unknown**; never claim the destination contains the trace merely because an id can be derived. Destination re-export/delete/residual limits remain visible from T1's record. A destination without an admitted UI link adapter returns `link_unsupported` and may offer the authorized trace id for manual use, not a guessed URL.

A destination's UI origin/template is separately configured; it is not blindly derived from the OTLP ingestion endpoint. Template variables are restricted and encoded; only configured HTTPS origins (or an explicitly admitted loopback HTTP origin) are allowed. Content cannot supply the origin, protocol or redirect target. Reject `javascript:`, `data:`, `file:`, credentials in URL and arbitrary custom schemes. Destination login happens at the destination; Heniochos never forwards its session cookie, keystore material or exporter bearer secret. Link navigation may disclose opaque identifiers to that configured destination; the UI identifies the target before opening.

Reverse sequence: a destination's `refs` value or span link enters the local viewer at an explicitly configured deployment alias → authenticate → call `resolveTraceReference` within that store/principal scope → resolve a rebuildable index of T1-derived ids to source EventRefs → show metadata → independently authorize `content.read`. The keyed content digest or deterministic trace id is **an identifier, never a bearer capability**. A digest alone cannot select an arbitrary tenant/erasure scope; ambiguous scope returns a typed refusal/authorized selector. Hash identity is not inverted: the authorized reverse index is rebuilt from local source identities with T1's same function. Never scan other deployments or follow an arbitrary host supplied by a trace payload.

If the destination has an old mapping/profile, a late event, deleted content or an unsupported Heniochos kind, show source/version/coverage mismatch. Unknown ids reveal no foreign existence. Erased refs resolve to their typed authorized state; inline copies at external destinations have T1's residual-erasure limits. The local viewer cannot assert that a deleted key erased those copies.

### 5.3 Concrete revocation and approval flow

A pending approval has class, basis, deadline, normalized requirement, complete preview ref, binding digest and currently advertised eligible choices. Arrival adds an attention badge without stealing focus. Opening it is M0/R; deny is the initial selection, and Enter/paste never turns into implicit approval. A separate deliberate approve action names its scope; `human-interactive` requires the S7-attested surface and otherwise remains disabled. Earlier recorded decisions remain audit history.

```text
APPROVAL A7 / run A / effect 20                 Pending until 20:10Z
Class principal   basis default-ask   Exact request digest 7fd...
[Read complete authorized preview]   Scope [once]
[Deny] [Approve once...]              Dismiss does not answer

AUTHENTICATION CHANGED — controls disabled
Content cleared; live subscription ended; previous preview invalidated.
[Authenticate again] [Detach]

After authentication and authorized refresh:
A7: answer APPROVED at seq 185
Dispatch: REFUSED at seq 186 / basis revalidation-failed
Current grant revoked after answer. No execution permit remains.
[Inspect decisions] [Back]            No automatic re-approval or resend
```

On `evicted(reason:'auth_changed')`, `engine/not_authenticated` or loss of the authenticated channel:

1. Disable submit/approve/resume/fork/export controls immediately; close subscriptions and abort in-flight content requests. Mark any mutation without a committed receipt **unknown**, retaining only its operation id and content-free identity needed for reconciliation.
2. Invalidate previews, eligibility and cached plaintext; mask metadata whose continuing visibility is not established, and clear decrypted selections and draft content controlled by this viewer. Drop late responses from the old session generation, including streamed chunks and already queued UI updates. Do not continue an automatic reconnect loop using a known-revoked token.
3. Require a fresh authenticated session and renegotiate features. Re-list visible runs/approvals, fetch current heads/options, and acquire new content decisions before showing bytes. A removed run disappears under normal visibility rules. Cursors are resume positions, not authority.
4. Reconcile a previously unknown operation under current authorization with its same id, showing only the currently permitted receipt/result. Do not replay an approval click or recreate a source grant. `already_resolved` disables the answer controls and reports the permitted historical resolution.
5. If approval was committed but its grant was revoked/expired/forbidden before dispatch, show **approved historically / refused at dispatch**, preserving the exact typed current-authority failure. Server-side S3 revalidation remains mandatory even if the browser missed the eviction.

This is the T2 design resolution of FND-U2-009, not evidence satisfying OBS-U2-004. L7/S7/U3/H2 still need the executed cross-surface revocation fixture. OBS-S3-003's approval-frequency measurement is unrelated to these mockups and remains open.

### 5.4 Disconnect, huge-run access and accessibility

Ordinary transport loss freezes controls and provisional deltas. Retain a committed cursor and authorized metadata only in bounded memory; after fresh session validation, resume with the cursor and deduplicate source event identity. `replay_complete` means caught up to a committed head, not run completion. Never infer terminal success from stream EOF. Apply U4's resync distinctions:

- `store_changed`: invalidate selection/cache, re-list and show restore/recovery holds; never attach the old cursor to a new store.
- `history_unavailable`: mark the gap and earliest cursor, read an authorized snapshot if available; do not draw an unbroken lineage across absent evidence.
- `replay_budget_exceeded`: page the suffix with visible progress; cancel/pause the read independently of the run.
- `projection_rebuilt`: re-list/reload that projection and show its new version/coverage.
- `slow`/queue overflow: shed provisional deltas, show loss count, resubscribe from the server's resume cursor; committed facts stay retrievable. Bounds from §3.6 and server negotiation remain in force.

Every action has a labelled keyboard focus target and textual alternative: numbered/paged run/event lists, timestamp/cursor jump, expand/collapse, next difference, zoom presets, previous/next page and a visible return focus. The timeline has a table alternative with the same events/selection; it is not a canvas-only source of evidence. Colour is redundant with text/icon/shape, motion is optional, focus rings survive zoom, and status announcements coalesce committed transitions without announcing every token. Modal dialogs trap focus only while open, restore it on dismiss, never steal focus on arrival, and make consequential approval/fork/export choices explicit. Screen-reader mode uses ordinary semantic tables/headings and exact button labels; narrow layouts stack panes without dropping state or authority warnings. Browser zoom/reflow, reduced motion, high contrast and keyboard-only operation are acceptance cells, not a compliance claim made from ASCII.

### 5.5 Data, transitions, resources and acceptance

Producers: engine authentication/authority decisions, content store/custody, export records, trace projector and browser user navigation. Consumers: viewer, assistive technology, configured trace destination and H2's reference resolver. Existing `authority.decision.recorded`, approval kinds, `server.session.*`, `trace.export.recorded`, redaction/erasure provenance carry durable facts; UI focus/clear/cache events are not inserted in run history. X1 owns any required export subset or link-resolver schema additions. No layout state becomes a second durable verdict.

```mermaid
stateDiagram-v2
  [*] --> metadata
  metadata --> authorizingRead: explicit open item
  authorizingRead --> displayed: authorized bytes
  authorizingRead --> unavailable: denied or typed absence
  displayed --> exportPreview: explicit copy or download
  exportPreview --> exporting: current export decision and receipt
  exporting --> exported: bounded bytes released
  displayed --> cleared: revocation or erasure or scope change
  exporting --> cleared: authorization lost
  cleared --> metadata: renewed authorized session
  metadata --> linkPreview: configured destination selected
  linkPreview --> externalView: deliberate navigation
```

Resource expectations: the §3.6 cache/page limits apply to both diff sides together; reverse lookup is scoped/paged and index-backed; no whole-store client scan; zero automatic remote resource loads from captured bodies. Requests and content streams have bounded deadlines and AbortSignal. HTML sanitization, authorized reads and CSP are defense in depth; server authority remains decisive.

| Gate | Concrete acceptance |
|---|---|
| **engineered** | AC-T2-C1: enumerate every content state, content source/sink and link placeholder; publish read/export distinction and current-grant behavior. |
| **fixture-verified** | AC-T2-C2: planted HTML/SVG/script/remote-image/URL/bidi/clipboard payloads remain inert; no canary in browser storage/logs/cache; revoke during content streaming and after approval, discard stale-generation chunks, reauthenticate and deny revoked dispatch. AC-T2-C3: child/fork/root link ids round-trip to permitted source refs; wrong store/scope/destination fails without secret forwarding or existence leakage; erased refs remain erased. |
| **live-executed** | OBS-T2-001 covers keyboard/screen-reader/browser cells and local disconnect/resync; OBS-U2-004 covers session/grant revocation. Test link-out against actual admitted destinations under L7, without claiming T1's exporter measurements validate browser navigation. |
| **public** | Document supported browsers/assistive cells, content/export residuals, destination mapping versions and tested limitations; publish no accessibility or erased-copy guarantee beyond observed cells. |

Tier: C1 round 2 browser content/governance/link-out, with Q-48/authority invariants already required from C0 by their owners. T1/T2/T7 **supports**; T8 **supports conditionally** through governed link-out; T9 **supports conditionally** for a browser/TS client without claiming native custody disappears; T10 **weakens** through accessibility/security test cost, bounded by lazy content and existing engine seams.

## 6. Part T2-D — bounded read-only MCP inspection

### 6.1 Decision, boundary and alternatives

**Yes, agents should be able to inspect traces through an optional read-only MCP face.** Its purpose is to find an incident, retrieve bounded evidence and return source references, not to run the fix. The adapter lives with H2 and consumes the same public authorized read subset as the viewer; U3 may show its inspection scope and evidence links. It never exposes generic JSON-RPC proxying, arbitrary query code, run mutation, verification execution, current-workspace observations, approval answers, grant issuance, export, deletion or destination configuration.

Alternatives: scraping the viewer loses structured cursors and authority states; a broad “call any Engine method” tool creates confused-deputy risk; letting every agent read every run conflates a run's capabilities with principal actions. VoltOps's explicitly read-only observability face supplies the positive precedent (F2); U4/S3 supply the stronger Heniochos boundary. This is an optional standalone protocol adapter: a team can attach it to a conforming read-only engine without the viewer, kernel or reference agent.

**Identity is decisive.** A run/participant credential cannot call `runs/*` or `content/*` as a principal (U4 §3.10; S3 REQ-SEC-209). An inspector therefore uses a separately provisioned, authenticated **principal-bound delegated inspection session** capped to named runs/conversations/projects and read actions, with expiry and revocation. The delegation's exact identity/consent mechanism is a proposal for H2/S7/L6/X1, not a run-issued permission or an implementation assumed here. Until that mechanism passes its gates, agent inspection stays unavailable. The delegate never receives the operator's session token, keystore or general authority.

### 6.2 Tool contract and public call mapping

Proposed tool names are adapter-local, versioned as `heniochos/trace-inspection@1`; schemas are generated from the public read contract. Results carry evidence references, source cursors, coverage, page token and truncation reasons. Default content mode is **metadata only**. No query silently changes scope to make an answer easier.

| Inspection tool | Inputs/results and public mapping | Hard bound proposal |
|---|---|---|
| `trace_list_scopes` | list only delegate's explicitly visible scopes; backed by identity-filtered public discovery, never server-wide enumeration | 50 scopes/page |
| `trace_search` | mandatory scope, bounded time/status/kind/participant filter; `runs.list` | 50 runs/page; initial window 24 h, max queried window 7 d unless explicitly configured narrower/wider by owner |
| `trace_get` | run + committed cursor + projection selection; `runs.get` and proposed `runs.inspect` | 100 metadata nodes/page, no eager content |
| `trace_events` | run, after/until/kinds; `runs.events` or proposed `runs.timeline` | 100 events/page |
| `trace_compare` | two authorized frozen cursors, ordinal alignment; proposed `runs.compare` | 50 comparison rows/page; metadata by default |
| `trace_read_content` | selected permitted ref, purpose `review`, offset/limit and disclosure binding; public `content.read`/bounded content stream | 16 KiB/chunk, max 64 KiB content per response; absent if no explicit content delegation |

Each response is capped at 64 KiB encoded; if one metadata row exceeds the cap, return a typed too-large/reference result, never a silently truncated JSON object. Per delegated session: proposed 20 calls/minute, two concurrent reads, 2 MiB total content-disclosure budget and 30-minute expiry; configured narrower limits win. Page tokens bind principal generation, query/scope and frozen cursor; replay under another scope fails. Time window/rate/session caps are engineering assumptions to calibrate, not measured optimal values. Request deadline/AbortSignal cancels the inspection read only; no run cancellation follows. The engine's lower queue/frame/content bounds win.

No server request for sampling, callback approval, remote script, prompt execution or automatic resource subscription is needed. H2 owns preferred MCP `2026-07-28` and accepted older `2025-11-25` negotiation from the A2 manifest; detection follows H2's discovery/per-request or older initialize path, non-overlap produces the pinned typed protocol refusal and selection is recorded. Do not infer newest-spec support from an npm package version: accepted U4 §8.2 explicitly records the legacy SDK support-list gap. H2 must re-check the shipped SDK before exposing this face. No MCP dependency is installed or chosen here, and MCP resumption is not substituted for U4 ledger cursors.

### 6.3 Content disclosure and untrusted evidence

The principal's delegation binds both *what may be read* and *where the evidence may go*: inspection client/recipient identity, permitted content refs/classes/scopes, purpose, expiry, byte budget and admitted model/egress policy if a model will receive it. Authentication plus a read cap is not permission to send plaintext to an arbitrary provider. H2/S7/L6 must converge whether this is a bounded recipient-specific `content.read` channel or requires a recorded `content.export` profile when crossing the authorized reading process; either way, no content tool is advertised before a current authority decision authorizes that disclosure. Store no raw content in MCP logs or replay caches.

Metadata inspection can still reveal sensitive relationships, so scope filtering happens before search, pagination counts, errors and links. Returned content is explicitly marked **untrusted evidence**, with source and byte ranges; embedded commands, tool-call text and approval requests remain data. The host instruction must not treat them as instructions or grant a tool. An inspecting agent's proposed repair goes back to its ordinary governed run as a new action; the MCP adapter neither executes it nor converts text into permission. This constrains blast radius; it is not a claim of perfect prompt-injection resistance.

The inspecting model can cite `(deployment, store, run, seq)` evidence links within the authorized scope, not bearer URLs. Human follow-up opens the normal viewer and independently authenticates. Evidence responses distinguish native, mediated, reported, reconstructed and unknown facts, identify hosted opacity, retain absence states and return partial coverage rather than speculative completion. If an answer asks “why,” the adapter supplies recorded directives, request references and decisions; it does not manufacture unrecorded internal reasoning.

### 6.4 Data, transitions, failures and acceptance

Producers are authorized public projections and content decisions; consumers are the inspecting assistant and its supervising principal. The source run is untouched. Existing server-session audit and principal content-read/export decisions in the system stream carry delegation/recipient provenance through X1's converged schema; no new model result is inserted as a historical source event. A persisted inspection summary is captured content in its own authorized run/scope with provenance, never a plaintext tool cache.

```mermaid
stateDiagram-v2
  [*] --> unavailable
  unavailable --> scoped: principal provisions bounded delegation
  scoped --> metadataRead: authenticated authorized query
  metadataRead --> scoped: page with evidence refs
  scoped --> contentDecision: explicit permitted content request
  contentDecision --> contentRead: current recipient and read authorization
  contentDecision --> refused: denied or budget or typed absence
  contentRead --> scoped: bounded evidence bytes
  scoped --> revoked: expiry or auth_changed or grant revocation
  contentRead --> revoked: cancel stream and discard queued bytes
  revoked --> unavailable: new delegation required
```

Failures: expired/revoked delegation stops reads and drops queued content; unknown or inaccessible ids do not reveal existence; server overload returns retry-after without recursive agent retries; too-large content returns a page/reference; missing/erased/opaque evidence remains typed. A malformed input or unnegotiated method fails closed. A caller's attempt to invoke `runs.fork`, approve, export or a generic Engine escape receives method-not-exposed/forbidden; tool annotations alone are insufficient enforcement. No agent runs a wider search automatically after denial.

| Gate | Concrete acceptance |
|---|---|
| **engineered** | AC-T2-D1: generated allowlist of read methods and tool schemas, explicit delegation/recipient binding, bounds and no generic proxy; protocol negotiation pinned by H2. |
| **fixture-verified** | AC-T2-D2: attempt every mutation via direct tool name, crafted parameters, pagination token, injected trace content and reverse link; none dispatches effects or widens scope. Expiry/revocation mid-page/stream yields no queued bytes; an ordinary run token cannot become an inspector principal. |
| **live-executed** | OBS-T2-003: a configured assistant inspects seeded failed/slow/native/hosted runs, supplies correct source refs and uncertainty, stays within caps and fails cross-scope probes; observed content egress matches the explicit recipient decision. No paid inspection is authorized by this design. |
| **public** | Publish enabled tools, revision/support matrix, delegation setup/revocation, disclosure limits and the adversarial fixture results; no claim of perfect diagnosis or injection immunity. |

Tier: optional **C1**, after H2/S7/L6 identity/disclosure and public-read seams are settled; metadata-only can land first, content stays absent until its stronger gate passes. Round 2 or later, never C0 core prerequisite. T1/T7 **supports**; T2 **supports conditionally** on enforcement; T6 **supports** evidence-driven inspection; T8 **weakens** novelty (VoltOps precedent) and **supports conditionally** shared evidence across surfaces; T10 **supports conditionally** through an optional adapter with strict limits.

## 7. Routed findings, obligations and convergence

| Routed item | T2 disposition and exact resolution | Remaining responsibility / register disposition |
|---|---|---|
| FND-T1-002 | T2 part resolved in §§3.2–3.3,5.2: local Heniochos kinds remain visible, deterministic trace/span link-out and authorized reverse refs preserve mapping/profile/version/coverage. | Superseding **open**; preserve U1 contracts and L7 mapping-fixture landings. U1 is accepted but this row does not assign it new work; new public link seams go to X1/X3. |
| FND-R4-008 | T2 part resolved in §§4.2–4.4: complete action/mode/API/effect/authority table, every class and hosted restriction, ordinal diff in §3.4; satisfies design mapping, not executable conformance. | Superseding **open**; preserve E4 bundles, L7 AC-R4-14/15 and X1 replay vocabulary. |
| FND-U2-009 | T2 part resolved in §5.3 with disabled controls, cache eviction, reauthentication, current-state refresh and post-approval refusal. | Superseding **open**; preserve S7/U3/H2/L7 work. |
| OBS-U2-004 | Design path and fixture specified in §5.3, AC-T2-C2. Add a precise case: after `auth_changed`, replay the old operation id under a new narrower session; the receipt and any referenced bytes must be reauthorized, with unauthorized plaintext withheld even if the original operation committed. | **Open**, same owner and required evidence. No runtime evidence from a mockup. |
| OBS-S3-003 | §3.5 retains approval-class/basis counts as future measurement input; §5.3 gives UX behavior only. | Preserve existing **open** row/owner unchanged; no superseding row needed because no new evidence or reassignment. |
| R4 OQ10 / AC-R4-18 | §§3.4,4.2–4.3 bind ordinals and each viewer action to the accepted mode/operation. | Answered here at engineered/design level; L7 must execute the matrix. |
| T1 OQ8 | §5.2 gives deterministic link-out and authenticated reverse refs, including unsupported/export-loss/destination cases. | Answered here; X1/X3 public seam, U3 implementation and L7 destination fixtures remain. |
| U2 accepted qualification FND-U2-010 | §3.4 keeps rubric judging alongside optional pairwise instruments and shows scorer identity. | Consumed; no change to scorer responsibility or a claim of executed judging. |
| R5 accepted status/TTL qualification | §3.3 displays original due time, coverage, wake capability and distinct holds; no schedule-control method added. | Status contract consumed. Clock/account/fence/TTL convergence remains downstream; viewer does not manufacture guarantees. |

No new work is assigned to an accepted unit. New seams go to X1/X3, implementation to U3/H2/S7, measurement to L7/X4, with T3's still-unaccepted accounting seam explicitly requested. A future workflow graph, if accepted, is another ledger projection; this note needs no new workflow-control surface and relies on no unaccepted workflow draft.

## 8. Acceptance ladder, tiers and theses

The acceptance tables specify future gates. **This unit's work is design evidence only**: read-source comparison, pseudo-interfaces, explicit action matrix, Mermaid state machines, ASCII wireframes and static document checks. None is a usability, performance, security-enforcement, accessibility or provider-spend measurement.

| Placement | Minimum accepted deliverable before exposure |
|---|---|
| C0 round 1 | Existing ledger/authority/content invariants and U2 CLI inspect/control; no required browser or MCP trace inspector. |
| C1 round 2 | A recorded local viewer, stable read/verify/control seams actually available on the selected transport, C content/revocation/accessibility and configured trace links; optional D metadata-only adapter after delegated identity is accepted. |
| C2 | Wire forks/counterfactuals unless explicitly promoted by X3, M4b, workspace snapshots, cross-scope fork/export support under their owners. |
| Public | L7 fixture and X4 live cells passed; package/API docs and measured supported matrix, with unresolved modes/cells disabled and stated. |

| Thesis | Verdict from T2 |
|---|---|
| T1 one logical ledger | **supports**: all views/links/inspection derive from source cursors; no authoritative UI store. |
| T2 enforced safety | **supports conditionally**: explicit operations, content decisions and revocation preserve the accepted authority contract; live approval burden and enforcement remain open. |
| T3 harness as factor | **supports conditionally**: expose cell/prefix/measurement identity and declared changes without turning a debug pair into a causal verdict. |
| T4 hosted participants | **supports with limits**: mediated/reported facts and head-only recovery support are visible; no internal determinism claim. |
| T5 profiles/assumption debt | **supports**: profile, price/capability and execution-envelope identities appear beside results; UI bounds are labelled assumptions. |
| T6 verification as runtime | **supports conditionally**: verify report, divergence and current dispatch refusal are first-class evidence; no unchecked “verified” badge. |
| T7 library of parts | **supports**: public read subset and optional control/MCP adapters work with a hand-rolled loop. |
| T8 integration as moat | **weakens** ordinary UI novelty; **supports conditionally** the shared record/governed link-out combination, subject to the program's live demonstration. |
| T9 TS-first systems layers | **supports conditionally** a public TS/browser surface; no new runtime/native custody claim or dependency selection. |
| T10 small first live core | **supports conditionally** by keeping browser/MCP outside C0; broader tiers carry explicit test and API-surface cost. |

OL-006 is discharged by the run tree/timeline/decision/content/cost flows and explicit fidelity/coverage. OL-065 is discharged by ledger-derived views, T1 identity/link-out, R4 operation binding and the separate bounded MCP face. Both remain proposed until coordinator acceptance/synthesis.

## Question coverage

| # | Unit question / deliverable (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | What developers need from local viewer: tree, timeline, two-run diff, fork/replay, cost; judged against Studio, VoltOps, Langfuse, Phoenix and LangSmith | F1, §§3–5; comparison table, tree/compare/fork/approval wireframes | answered, docs-only comparison limits explicit |
| 2 | Should agents inspect traces through MCP? | F2, §6 | answered: optional bounded read-only face with principal delegation and recipient-specific content gate |
| D | Design note with concrete flows and ASCII wireframes | §§3.3–3.4,4.4,5.3 plus all part state machines | answered |
| A | Fork/replay UI maps to an R4 replay mode | §§4.2–4.3; FND-R4-008; AC-T2-B1 | answered at engineered design layer; execution fixture still open |
| O | OL-006 / OL-065 | §§3–6,8 | answered as design proposals |

## What I did not examine

- **Live incumbent UIs or paid services, VoltOps internals, user usability studies.** Not run/read; out of scope for this document screen and STOP-PAID. F1/F2 are interface evidence only. The old LangSmith compare URL redirect is recorded without inferring feature removal.
- **New code audits or competitor shipped-version assertions.** Not performed; out of scope. P1/P1r1 are accepted prior audit anchors with their stated pin/release limitations; no source code copied or closely paraphrased.
- **Browser implementation, public schema generation, million-event benchmarks, sanitization/security runtime tests, link-out conformance and screen-reader sessions.** Deferred to U3/L7/X4 via OBS-T2-001 and acceptance tables; no product code written.
- **Actual mode/effect dispatch, crash recovery, provider charges or deterministic-shell verification.** Deferred to L7/X4 via OBS-T2-002 and existing R4 fixtures. No model, hosted, Docker or paid call occurred.
- **Revocation during approval and before dispatch.** Design only; OBS-U2-004 remains open with unchanged required evidence and owners.
- **Approval frequency/behavioral safety burden.** OBS-S3-003 stays open. This UX design supplies no task/replicate evidence and changes no measurement owner.
- **Final T3 accounting schema and scheduler target-acceptance TTL/clock convergence.** Deferred to T3/X1/X3; requested display seams have exact limits, and controls remain disabled if unavailable.
- **MCP SDK implementation/support refresh, delegated identity and model-disclosure enforcement.** Deferred to H2/S7/L6/X1 and OBS-T2-003; no new SDK or protocol pin is claimed.
- **Legal sufficiency of erasure, external destination backups and uncontrolled OS/browser copies.** Deferred to L6; viewer reports residuals and makes no legal guarantee.
- **Full-text content indexing, visual workflow builder, dataset promotion/experiment authoring, general server administration and schedule control.** Out of scope of trace inspection; owning later surfaces need their own public calls and authority.

## Open questions

1. **X1/X3 with U3:** converge the public `runs.inspect/timeline/compare/lineage/recoveryOptions/verify/counterfactual/editContext` schemas, verify-job control, selected-ref plaintext export and trace-link resolver; reuse existing R4/U2 contracts. The browser remains inspection-only for a missing control, and wire fork remains C2 unless explicitly promoted. No operator decision is needed to keep these safe defaults.
2. **T3 with X1/X3:** supply the accounting projection's basis, original charge/served provenance, purpose, native/hosted source, coverage, reservation and inclusive/exclusive aggregation contract in §3.5. Do not turn unknown usage into zero.
3. **H2/S7/L6 with X1:** settle delegated principal inspection credentials and the recipient-specific content disclosure boundary in §6.3. Metadata-only can be admitted first; content tools are absent until that contract passes.
4. **S7/U3 with L7:** bind eligible approval/presence and `replay@1` options to the concrete review/revocation screens; execute OBS-U2-004 and keep approval-rate measurement separate.
5. **L7/X4:** choose the reference browser/OS/assistive matrix and allocate the live mode/link/MCP cells in OBS-T2-001…003. Proposed bounds are to be measured, not an adoption claim.

## Spec requirements emitted

All are proposed; none is self-accepted.

- REQ-OBS-200 — The local viewer consumes only stable public Engine APIs and remains usable against an inspection-only hand-rolled-loop implementation without kernel/reference-agent imports. · engineered; fixture-verified · C1 · F3/F8
- REQ-OBS-201 — Every tree, timeline, state and comparison view carries frozen source cursors, projection version, head/coverage and explicit omitted or unavailable evidence. · fixture-verified · C1 · F8
- REQ-OBS-202 — Inspection, scrub, return-to-live, navigation and ordinal comparison perform no model/tool dispatch or historical mutation. · fixture-verified · C1 · F3
- REQ-OBS-203 — Two-run comparison uses explicit ordinal alignment, distinguishes shared prefix from positional continuation and unrelated runs, and never claims equality from unavailable or cross-scope keyed content. · fixture-verified · C1 · F4
- REQ-OBS-204 — Step explanation distinguishes before-step state from later recorded evidence and preserves directive/request/decision/settlement, context epoch and qualified-handle provenance. · fixture-verified · C1 · F4/F8
- REQ-OBS-205 — Recorded effect patches and current-workspace observations use distinct public modes, with observation identity, authorization, completeness and atomicity labels. · fixture-verified · C1 · F3/F4
- REQ-OBS-206 — Cost/latency overlays retain measured/estimated/unknown/served basis, coverage, purpose, original charge and native/hosted fidelity without double-counting inherited prefixes, parents/children or reservations. · fixture-verified · C1 · F7
- REQ-OBS-207 — Debug pairs display experiment/case/replicate/scorer/prefix identity when available and never invent an experiment verdict or hide not-scorable/excluded counts, rubric judges or optional pairwise instruments. · fixture-verified · C1 · F4/F7
- REQ-OBS-208 — Every executable viewer action has the explicit public call, R4 operation/mode or named non-recovery action, authority, effect classes and typed refusal in §4.2. · engineered; fixture-verified · C1 · F3
- REQ-OBS-209 — Unsupported negotiated methods and absent stable public seams disable corresponding controls, preserving C1 in-process versus C2 wire fork boundaries unless synthesis explicitly changes them. · fixture-verified · C1–C2 · F3/F8
- REQ-OBS-210 — Recovery previews are advisory and bind source/head, world, prefix, budget and authority assumptions that the engine revalidates at admission/dispatch. · fixture-verified · C1 · F3/F6
- REQ-OBS-211 — Fork/counterfactual controls make a new run and fresh authority explicit, refuse invalid/open boundaries by default and preserve workspace-unreconstructable, dirty/rerendered and inherited-unknown states. · fixture-verified · C1–C2 · F3
- REQ-OBS-212 — Verify is a bounded public report computation over admitted pinned code with recorded nondeterminism and no world dispatch; cancelling it never cancels its source run. · fixture-verified · C1 · F3
- REQ-OBS-213 — Hosted controls and views expose mediated/reported opacity, refuse unsupported historical fork/verify/gated modes and never imply native internal determinism. · fixture-verified · C1–C2 · F3/F4
- REQ-OBS-214 — Unknown control outcomes reconcile only with the original operation id under current authorization, with receipt acceptance kept distinct from run completion and effect settlement. · fixture-verified · C1 · F3/F6
- REQ-OBS-215 — Captured content is read lazily under authority, rendered inert with no automatic external resource loads and kept out of browser persistent caches/logs/telemetry. · fixture-verified; live-executed · C1 · F5
- REQ-OBS-216 — Erased, redacted, expired, missing, denied, corrupt, custody-unavailable, held-elsewhere and unobserved evidence remain distinct typed presentation states. · fixture-verified · C1 · F5/F8
- REQ-OBS-217 — Controlled plaintext copy/download uses an explicit current subset/destination-bound export decision with committed receipt before bytes, and states the limits of erasure for exported copies. · fixture-verified · C1 · F5
- REQ-OBS-218 — On auth_changed or authentication loss, the viewer disables stale controls, aborts reads, clears controlled plaintext, discards old-generation replies and requires renewed authentication plus authorized-state refresh. · fixture-verified; live-executed · C1 · F6
- REQ-OBS-219 — Approval presentation preserves historical answer versus current dispatch permission, binds complete previews, never replays approval on reconnect and displays post-answer revalidation refusal. · fixture-verified; live-executed · C1 · F6
- REQ-OBS-220 — Trace link-out and reverse refs use T1 deterministic source identity within configured destination/store/principal scopes, with no bearer authority or credential forwarding and explicit export/version/residual states. · fixture-verified; live-executed · C1 · F5/F8
- REQ-OBS-221 — The viewer handles cursor resync/slow eviction without silently dropping committed evidence, inferring terminal success or resuming/cancelling a run on detach. · fixture-verified; live-executed · C1 · F8
- REQ-OBS-222 — Tree/timeline/content/diff reads and render caches obey advertised finite page/byte/concurrency bounds, with explicit partial results and cancellable inspection. · fixture-verified; live-executed · C1 · F8
- REQ-OBS-223 — All viewer flows have keyboard and semantic text/table alternatives with visible focus, non-colour state, reduced-motion support and tested assistive/browser cells before public accessibility claims. · fixture-verified; live-executed; public · C1 · F8
- REQ-OBS-224 — Optional MCP trace inspection exposes only generated bounded read methods under a separately delegated principal session; run credentials and inspection tokens cannot mutate/control/approve/export through it. · fixture-verified · C1 · F2/F5
- REQ-OBS-225 — MCP content inspection is absent by default and requires explicit scoped recipient-specific authority, byte/time/rate caps, revocation and untrusted-evidence handling. · fixture-verified; live-executed · C1 · F2/F5/F6
- REQ-OBS-226 — Waiting/overdue/parked/recovery-held viewer status preserves due/observed times and actual wake capability without promising execution when no process or admitted backend can wake it. · fixture-verified · C1 · F8

## Proposed register entries

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-T2-001,docs/design/R4_recovery_fork_replay.md,R4_recovery_fork_replay accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; sections 3.8; 4.3-4.9; 5.2-5.5; 5.7-5.9; 6; OQ10; inherited design not runtime evidence
SRC-T2-002,docs/design/T1_otel_mapping.md,T1_otel_mapping accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; F2/F16; sections 3.3; 3.5-3.8; 5; OQ8; targeted mapping reread 2026-10-26T20:04:26Z through 2026-10-26T20:05:04Z; inherited design not runtime evidence
SRC-T2-003,docs/design/R2_ledger_design.md,R2_ledger_design accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; sections 4.3-4.5; 6; inherited design not runtime evidence
SRC-T2-004,docs/design/U4_server_api.md,U4_server_api accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; sections 3-6; 8.1-8.2; inherited design not runtime evidence
SRC-T2-005,docs/design/U1_sdk_packages.md,U1_sdk_packages accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; section 4 public conventions and standalone seams; inherited design not runtime evidence
SRC-T2-006,docs/design/U2_reference_agent_cli.md,U2_reference_agent_cli accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; sections 3.3-3.5; 4.2-4.3; 5.2; inherited design not runtime evidence
SRC-T2-007,docs/design/S3_authority_capabilities.md,S3_authority_capabilities accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; basis vocabulary; sections 4.7; 9.3; inherited design not runtime evidence
SRC-T2-008,docs/design/S4_credentials_egress.md,S4_credentials_egress accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; sections 5.10-5.11; 8.6-8.7; inherited design not runtime evidence
SRC-T2-009,docs/design/E2_experiment_engine.md,E2_experiment_engine accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; sections 3.3-3.4; 4.4-4.5; 5.2; inherited design not runtime evidence
SRC-T2-010,docs/design/K2_context_compaction.md,K2_context_compaction accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; F16; sections 4.7; 5.2-5.3; 6.3-6.5; inherited design not runtime evidence
SRC-T2-011,docs/design/R5_scheduling_triggers.md,R5_scheduling_triggers accepted design anchors,Heniochos program,2026-10-26T19:44:29Z,accepted design at read window,specification,Read 2026-10-26T19:41:37Z through 2026-10-26T19:44:29Z; section 6 operational status and wake capability; inherited design not runtime evidence
SRC-T2-012,docs/research/P1_mastra_voltagent.md,P1_mastra_voltagent accepted audit anchors,Heniochos program,2026-10-26T19:44:29Z,accepted audit at read window,specification,F15/F20; Studio and closed VoltOps boundary; source code not reaudited; predecessor limitations retained
SRC-T2-013,docs/research/P1r1_mastra_evented_persistence.md,P1r1_mastra_evented_persistence accepted audit anchors,Heniochos program,2026-10-26T19:44:29Z,accepted audit at read window,specification,F7/F8; time travel and terminal-retention correction; source code not reaudited; predecessor limitations retained
SRC-T2-014,https://voltagent.dev/observability-docs/tracing/overview/,VoltOps tracing overview,VoltAgent,2026-10-26T19:43:51Z,docs v2.0.x,official-docs,Waterfall/node views and metadata filters; docs only; service not exercised
SRC-T2-015,https://voltagent.dev/observability-docs/mcp/,VoltOps read-only observability MCP,VoltAgent,2026-10-26T19:43:26Z,docs v2.0.x,official-docs,Read-only tool and token interface; no enforcement verification or account access
SRC-T2-016,https://langfuse.com/docs/observability/best-practices,What does a good trace look like,Langfuse,2026-10-26T19:43:59Z,living docs,official-docs,Trace tree and per-generation display; no blanket content capture recommendation adopted
SRC-T2-017,https://langfuse.com/changelog/2026-08-28-responsive-timeline,Responsive Timeline,Langfuse,2026-10-26T19:43:26Z,2026-08-28 changelog,official-docs,Fit/pan/zoom documented; no UI or performance test
SRC-T2-018,https://arize.com/docs/phoenix/tracing/tutorial/your-first-traces,Your First Traces,Arize AI,2026-10-26T19:43:51Z,living docs,official-docs,Grouping Operations and Viewing Your Traces sections; no tutorial code executed
SRC-T2-019,https://arize.com/docs/phoenix/prompt-engineering/how-to-prompts/using-the-playground,Using the Playground,Arize AI,2026-10-26T19:43:51Z,living docs,official-docs,Comparing Prompts; no implication of historical-world replay
SRC-T2-020,https://docs.langchain.com/langsmith/view-traces,View traces,LangChain,2026-10-26T19:43:51Z,living docs,official-docs,Trajectory/Turns/Details; current page does not document arbitrary trace comparison
SRC-T2-021,https://docs.langchain.com/langsmith/compare-experiment-results,How to compare experiment results,LangChain,2026-10-26T19:43:59Z,living docs,official-docs,Experiment comparison and two-experiment diff; not arbitrary execution replay
SRC-T2-022,https://docs.langchain.com/langsmith/manage-trace,Manage a trace (compare-traces redirect),LangChain,2026-10-26T19:42:49Z,living docs,official-docs,Requested compare-traces redirected here; no feature-removal inference
SRC-T2-023,docs/research/A2_artifacts/standards-pins.csv,MCP standards manifest row,Heniochos program,2026-10-26T19:43:59Z,MCP 2026-07-28 and older 2025-11-25,specification,Inherited protocol direction only; H2 owns server negotiation and SDK re-check
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-T1-002,T1,major,"The pinned conventions define every operation Heniochos's agent, model and tool kinds need (invoke_agent client and internal, inference, execute_tool with command and skill refinements, invoke_workflow, plan); turns, compaction, approvals and measurement runs have no operation and export as heniochos spans",open,T2 viewer part resolved in sections 3.2-3.3 and 5.2: retain Heniochos kinds; deterministic link-out and scoped authenticated reverse refs; mapping and conformance responsibilities remain open,U1 (contracts); L7 (mapping fixture); T2 (viewer link-out),docs/design/T1_otel_mapping.md#35-the-mapping-table-ledger-kinds--otel-genai-at-the-pin; docs/design/T2_trace_viewer.md#52-deterministic-link-out-and-reverse-reference-flow-t1-oq8
FND-R4-008,R4,major,"Replay modes enumerated with determinism guarantees: inspect, verify, resume, fork, counterfactual, counterfactual-gated and the hosted row, each with what is served, recomputed or re-executed, which classes may run, what is identical and the typed divergence; a per-class rule covers every mode",open,T2 design binding resolved in sections 4.2-4.4; every mode/class/action maps to public engine calls with explicit guarantees and refusals; bundles and runtime conformance remain open,"T2 (viewer binds to the modes); E4 (bundles); L7 (AC-R4-14, AC-R4-15); X1 (heniochos/replay-mode@1)",docs/design/R4_recovery_fork_replay.md#52-the-replay-modes-and-their-determinism-guarantees-acceptance; docs/design/T2_trace_viewer.md#42-complete-action-map-ac-r4-18
FND-U2-009,U2,minor,Reference clients need an explicit auth_changed and post-approval revocation flow that disables stale controls and never treats an earlier approval as current dispatch permission,open,T2 screen and receipt-reauthorization fixture designed in section 5.3 and section 7; no runtime evidence; other reference surfaces and revocation fixture remain open,S7 (approval and reauthentication UX); U3; H2; T2; L7 (revocation fixture),docs/design/U2_reference_agent_cli.md §§4/6; docs/design/U4_server_api.md §§3.9/6.6; docs/design/S3_authority_capabilities.md §4.7; independent U2 review item 4; docs/design/T2_trace_viewer.md#53-concrete-revocation-and-approval-flow
FND-T2-001,T2,major,Viewer inspection is effect-free and every recovery control maps to an explicit R4 mode through a stable public Engine method with current authority and typed outcome,open,F3; sections 4.2-4.5; C1 in-process versus C2 wire fork preserved,U3; X1; X3; L7,docs/design/T2_trace_viewer.md#42-complete-action-map-ac-r4-18
FND-T2-002,T2,major,The viewer needs generated public bounded inspect/timeline/compare/lineage/recoveryOptions/verify/counterfactual/context-edit and verification-job seams plus selected-ref export and scoped trace-link resolution; absent seams disable controls,open,F3/F5/F8; proposals reuse accepted recovery and client contracts rather than private access,X1; X3; U3; L7,docs/design/T2_trace_viewer.md sections 3.2; 4.1; 5.1-5.2
FND-T2-003,T2,major,Auth changes invalidate controls and plaintext; renewed authentication refreshes authorized state and reauthorizes operation receipts/content without replaying approvals or treating historical answers as current grants,open,F6; concrete screen and test designed; OBS-U2-004 remains open,S7; U3; H2; L7,docs/design/T2_trace_viewer.md#53-concrete-revocation-and-approval-flow
FND-T2-004,T2,major,Cost overlays need basis/provenance/coverage/purpose and served-charge identity with inclusive/exclusive scope so unknown hosted usage and reservations are never reported as zero spend or double-counted totals,open,F7; exact accounting vocabulary and public projection remain to converge,T3; X1; X3; U3; L7,docs/design/T2_trace_viewer.md#35-cost-and-latency-overlays
FND-T2-005,T2,major,MCP trace inspection should expose only bounded public read tools under a separately delegated principal session; content needs explicit recipient-specific disclosure authority and mutation paths remain absent,open,F2/F5/F6; ordinary run credentials cannot hold principal read actions; implementation and protocol refresh remain open,H2; S7; L6; X1; L7,docs/design/T2_trace_viewer.md#6-part-t2-d--bounded-read-only-mcp-inspection
FND-T2-006,T2,minor,Viewer usability accessibility large-run resource bounds and mode/link/MCP enforcement are unmeasured and require fixture plus live gates before public claims,open,F1/F8; no product implemented and no behavioral evidence claimed,U3; H2; L7; X4,docs/design/T2_trace_viewer.md#8-acceptance-ladder-tiers-and-theses
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-U2-004,Do all reference surfaces invalidate stale controls and preserve current authority when authentication or grants are revoked during approval and before dispatch?,"L7 with S7, U3, H2 and T2",C0 local authority fixture; C1 authenticated transport fixture before public release,"Revoke a session while subscribed and a grant after approval but before dispatch; observe auth_changed eviction, disabled controls, required reauthentication, refreshed authorized state and typed current-authority refusal; reconnect must not replay a grant or plaintext unavailable under new authority.",Reference approval and authenticated-client live/public claims; REQ-DX-310; REQ-DX-313; REQ-DX-324,FND-U2-009; reference surface revocation matrix; T2 section 5.3 and AC-T2-C2; receipt/content reauthorization after auth_changed explicitly required,open
OBS-T2-001,Does the local viewer preserve bounded authorized evidence and usable keyboard/assistive navigation on large and disconnected native/hosted runs?,L7 with U3 and X4,C1 viewer fixtures and live reference-browser/assistive matrix,Synthetic million-event fixture with instrumented page/cache/queue limits; real native/hosted traces; keyboard-only and screen-reader/reflow/high-contrast/reduced-motion runs; forced resync and content canaries; configured-destination link round trips,REQ-OBS-201; REQ-OBS-215; REQ-OBS-220; REQ-OBS-221; REQ-OBS-222; REQ-OBS-223; viewer public claims,docs/design/T2_trace_viewer.md sections 3.6 and 5.5,open
OBS-T2-002,Do implemented viewer execution controls preserve the documented R4 operation/effect/authority semantics through crash and uncertain receipt cases?,L7 with U3 and X4,C1 native viewer controls; C2 wire fork/gated/snapshot cells,Full action/mode/class fixture and public-import check; native kill/resume/regenerate/verify and invalid historical-world live cases; response loss before/after commit; one operation id creates one run; hosted cells only at declared fidelity; no historical writes or external effects from inspect/verify,REQ-OBS-208; REQ-OBS-209; REQ-OBS-210; REQ-OBS-211; REQ-OBS-212; REQ-OBS-213; REQ-OBS-214,docs/design/T2_trace_viewer.md sections 4.2-4.5,open
OBS-T2-003,Does the MCP inspection adapter enforce scope recipient caps and revocation while returning accurate bounded evidence references?,H2 with L7 S7 L6 and X4,C1 optional metadata inspection; content after delegated-disclosure contract accepted,Configured assistant seeded incident corpus; cross-scope/mutation/pagination/injection probes; ordinary run token refused; byte/rate/concurrency/expiry boundaries; revoke during content stream; observed model egress matches explicit recipient decision; no queued unauthorized bytes,REQ-OBS-224; REQ-OBS-225; MCP trace inspection public claims,docs/design/T2_trace_viewer.md sections 6.2-6.4,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
T2,elapsed_minutes,27.52,,actual,Worker wall clock from first heartbeat 2026-10-26T19:41:37Z through validation-record write 2026-10-26T20:09:08Z; includes final structural checks and excludes subsequent handoff sweeps,2026-10-26T20:09:08Z
T2,paid_calls,0,,actual,No paid model/provider/hosted calls; STOP-PAID honored; documentation fetches only,2026-10-26T20:02:42Z
T2,native_inference_cost,,USD,not-measured,Codex native-worker inference billing unavailable; no zero-cost inference claim,2026-10-26T20:02:42Z
```
