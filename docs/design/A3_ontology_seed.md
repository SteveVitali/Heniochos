# A3 — Seed the ontology, plane model and part map

**Stream:** A · **Kind:** design
**Researched:** 2026-10-20
**Author:** A3 recovery worker (dispatch agent id b10eeb4c; resumes abandoned dispatch d175e195)
**Ledger rows covered:** A3
**Allocated REQ range:** REQ-ARCH-100 … REQ-ARCH-199
**Pins:**
- HarnessHarness (prior program, local, context only): clone `local-only-docs/HarnessHarness` @ `7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec`. Files read: `docs/2_Harness_Engineering_Genealogy_Anatomy_2026_Frontier_v2.md` (sha256 prefix `cec0bafee88c99a6`; §1, §4, §5.4–5.11, §7 cloud convergence, §8 minimum experimental design, §11) and `spec/sections/02-ontology-formal-model.md` (sha256 prefix `68337cf6eb97a7b2`; §2.0–2.5.2, §2.7.1–2.7.2, §2.11).
- arXiv 2609.00006v1 (submitted 2026-07-15): abstract page and HTML full text, §2.1–2.3, §13.2, §13.3, §14.2, §14.4, §16.7–16.9.
- Cloudflare Agents, "Harnesses" page, "Last updated Oct 12, 2026".
- OpenAI API docs, "Sandbox Agents" guide (Agents SDK), undated page, fetched 2026-10-20.
- ACP v2 "Overview" (agentclientprotocol.com/protocol/v2/overview), fetched 2026-10-20.
- Claude Agent SDK, "How the agent loop works", fetched 2026-10-20.
- Codex app-server docs ("Core primitives"), fetched 2026-10-20.
- Pydantic AI Harness docs landing page, fetched 2026-10-20.
- Harbor "Core concepts", fetched 2026-10-20.
- OTel GenAI semantic conventions, `open-telemetry/semantic-conventions-genai` `docs/gen-ai/gen-ai-spans.md` on `main` (Status: Development); last commit touching the file `0b9555d1c8665d5383a10d09a75625766564cea6` (2026-10-17), resolved through the GitHub commits API.
- Vercel AI SDK, "WorkflowAgent" (`@ai-sdk/workflow`, requires Workflow 5), fetched 2026-10-20.
- Heniochos repo @ `f6c436a`: `docs/1_meta_plan.md` §2–5 and §8; `docs/0_landscape_and_scope.md` §2–6; `docs/brief.md`; `docs/planning/DECISIONS.md` Q-18–Q-20; `docs/OUTLINE_TRACE.md` rows OL-004, OL-024, OL-036, OL-054; `docs/research-ledger.md` §0. Also read for consistency only: the unaccepted sibling note `docs/research/A4_prior_program_lessons.md` §2 (A4 finding F8, tables 2.1–2.2).

**Confidence overall:** medium. The vocabulary and seams rest on sources read in this session. The plane boundaries are design proposals that the wave-1 audits (P1–P11) have not yet tested, and X1 converges them.

---

## 0. Scope, recovery provenance and how to read this note

This note answers A3's four questions: plane reconciliation (§2–§3), core entities (§4), the library-of-parts boundary (§5) and reserved or banned terms (§7). It also delivers the pillar → plane → part mapping (§6). It is a **seed**: X1 owns vocabulary convergence, K7 and U1 own the component model and package graph, and R2 owns the event envelope. Nothing here is binding until synthesis dispositions the requirements in the closing sections.

**Recovery.** An earlier worker (dispatch d175e195) crashed after drafting three artifacts but before writing this note. This session re-read every cited source (local files and URLs) and stamped every `Retrieved:` with its own read time. It then rewrote the artifacts:
- [`A3_artifacts/crosswalk.md`](A3_artifacts/crosswalk.md): every element of the four source decompositions, assigned to a plane. Reused in structure. Every row was re-checked, two planes were renamed (§7.3), and the Model rows were re-justified.
- [`A3_artifacts/term-collisions.md`](A3_artifacts/term-collisions.md): verbatim meanings of contested terms. Reused in structure, re-stamped, four rows added (Cloudflare *turn*, study *orchestrator*, two *runtime* rows). The draft's OTel pin (`547934afa90a`) could not be re-verified. It is replaced by the file's last commit as resolved in this session.
- [`A3_artifacts/parts.csv`](A3_artifacts/parts.csv): 37 parts with plane, adoption class, dependencies, owner units, tier hypothesis, pillars and candidate package. Reused in structure. A `testkit` part and a `candidate_package` column were added, planes were renamed, and the hosting tier was corrected (C1, with governance at C2 per meta-plan §5 row 34).

**Confidentiality.** HarnessHarness (the program's own prior program, named in the brief and landscape §3.4) is cited as `prior-program` evidence. Every load-bearing claim drawn from it also carries a public source or a first-principles derivation. The proprietary prior project the brief mentions is not used.

## 1. Answers in brief

1. **Plane model.** Doc 2's seven planes and the study's seven subsystems partition responsibilities *inside one harness*. Cloudflare's runtime/harness split and OpenAI's harness/compute split partition *trust and lifetime boundaries around* a harness (F1). They reconcile into **seven Heniochos planes**: Model, Harness, Run, Compute, Authority, Coordination and Measurement. Two non-plane layers sit beside them: **Foundation** (contracts, component model, test kit) below, and **Surfaces** (compositions) above. Doc 2's and the study's harness-internal responsibilities nest inside the Harness plane, except where a responsibility must survive an opaque (hosted) harness. Those move out: approvals to Authority, recording and recovery to Run, and multi-run orchestration to Coordination (F2–F6).
2. **Entities.** Conversation ⊃ run ⊃ turn ⊃ step. Steps propose effects. Authority decides each effect against capabilities, policy and budget. Every fact is a ledger event. Measurement adds experiment ⊃ cell ⊃ trial, where each trial owns exactly one run, and dataset ⊃ case, with scorers producing scores (§4, F7).
3. **Library-of-parts boundary.** 37 candidate parts, each a candidate package. Q-20's six standalone subsystems are kept, and this note proposes that `budget`, `authority` and `hosting` also be standalone (F11). `kernel`, `reference-agent`, `sdk`, `server`, `web` and `expose` are compositions that nothing else depends on (§5, F10, F12).
4. **Terms.** Bare *agent*, *session*, *runtime*, *capability* (outside the authority sense), *workflow* (outside W2), *step* (in the durable sense), *turn* (meaning a model call), *task* (meaning an eval item), *envelope* and *manifest* are banned or must be qualified in normative text. Six HarnessHarness concepts are adopted deliberately, each with a stated reason. The rest of its jargon is rejected (§7, F15, F16).

---

## 2. The four source decompositions do not partition the same thing

### F1 — Doc 2 and the study partition a harness; Cloudflare and OpenAI partition the boundary around it

**Claim:** Doc 2's planes and the study's subsystems classify responsibilities *within* a harness, while the Cloudflare and OpenAI splits separate the harness from durable infrastructure (Cloudflare) or from untrusted compute (OpenAI), so a Heniochos plane model must operate at the platform level and nest the harness-internal classification inside one plane.
**Status:** VERIFIED
**Evidence class:** paper; official-docs; prior-program
**Evidence:**
- arXiv 2609.00006v1 §2.3, Table 1 (HTML): "Every system in our corpus … must take a position on the same seven subsystems". The rows are agent loop, LLM integration, tools & actions, memory & context, safety & permissions, orchestration and extensibility. "Two cross-cutting surfaces sit alongside the seven: the *interface layer* … and the *session substrate* (transcripts, persistence, resume/fork)". The unit of analysis is one coding harness.
- Cloudflare Harnesses page: "The runtime gives the agent durable infrastructure: the `Agent` class, state, sessions, routing, WebSockets, scheduling, fibers, and observability. The harness gives the agent behavior: model calls, prompt construction, tool selection, stream handling, memory strategy, and lifecycle hooks." Also: "The runtime answers 'where does this agent live and how does it stay durable?' The harness answers 'what does this agent do on each turn?'"
- OpenAI Sandbox Agents guide: "The key split is the boundary between the harness and compute. The harness is the control plane around the model … Compute is the sandbox execution plane where model-directed work reads and writes files, runs commands, installs dependencies, uses mounted storage, exposes ports, and snapshots state."
- Doc 2 §4 (prior-program, `docs/2_…v2.md#L204-L216`): seven planes, each with a "core question" about one harness, such as "What does the model see now?" and "What survives a turn/process/window?".
**Retrieved:** study 2026-10-20T20:31:46Z; Cloudflare 2026-10-20T20:32:16Z; OpenAI 2026-10-20T20:32:24Z; doc 2 2026-10-20T20:31:33Z
**Counter-evidence:** The study's two cross-cutting surfaces (interface layer, session substrate) already reach outside the harness core, so the study partly anticipates a platform view. Doc 2 §7 (`#L473`) calls Cloudflare's split "analytically useful even if other systems partition responsibilities differently". Neither changes the conclusion that the two kinds of decomposition answer different questions.
**Implication for the spec:** Heniochos planes are defined by seam, lifetime and trust domain, not by harness responsibility. Harness-internal responsibilities (context, tools, control, in-loop verification) are named *within* the Harness plane, and the spec must not reuse doc 2's plane names as Heniochos planes.
**Outline delta:** EXTENDS landscape §3.1 ("Runtime ≠ harness") — the runtime/harness and harness/compute seams are two *different* seams, and both are first-class.

### F2 — Cloudflare and OpenAI draw the harness line in different places; Heniochos picks per responsibility

**Claim:** The two vendor splits disagree on where tracing, recovery, run state and message persistence live: OpenAI assigns all four to the harness, while Cloudflare assigns observability, state, sessions and durable execution to the runtime and keeps message persistence and post-disconnect recovery in the harness.
**Status:** VERIFIED
**Evidence class:** official-docs
**Evidence:**
- OpenAI: the harness "owns the agent loop, model calls, tool routing, handoffs, approvals, tracing, recovery, and run state". The same page says "the harness can keep auth, billing, audit logs, human review, and recovery state outside any one container", and names three separate state surfaces: `RunState` ("Harness-side state such as model items, tool state, approvals, and active agent position"), serialized sandbox session state, and `snapshot`.
- Cloudflare: the runtime list contains state, sessions, fibers (durable execution) and observability. The harness list contains "Message persistence — how user, assistant, and tool messages are saved and replayed" and "Streaming and recovery — how responses stream to clients and resume after disconnects or Durable Object eviction".
**Retrieved:** OpenAI 2026-10-20T20:32:24Z; Cloudflare 2026-10-20T20:32:16Z
**Counter-evidence:** none found. Both pages agree that the loop, model calls, prompt construction and tool selection are harness responsibilities.
**Implication for the spec:** Heniochos assigns per responsibility:
- *recording, run state and crash recovery* → **Run plane** (ledger, effects), because thesis T1 needs one record and a hosted harness cannot be trusted to keep it;
- *what to record and how to replay it into context* → **Harness plane** (context);
- *tracing* → recorded in Run and exported by Measurement;
- *stream resumption to a client* → Harness, with transport in Surfaces.

The Harness plane holds no durable state of its own (REQ-ARCH-101).
**Outline delta:** CORRECTS landscape §3.1, which says Cloudflare and OpenAI "draw the same line". They draw similar but different lines, and OL-054's seam must be specified per responsibility.

### F3 — Measurement is absent from the study's anatomy and must be its own plane

**Claim:** The study's seven subsystems contain no measurement or evaluation subsystem, whereas doc 2 makes "Measurement & evolution" a plane, so Heniochos's eval/experiment pillar has no home in the study's anatomy and needs a dedicated plane that reads the run record.
**Status:** VERIFIED
**Evidence class:** paper; prior-program
**Evidence:** arXiv 2609.00006v1 Table 1 lists exactly seven rows, none of which concerns traces, evals or experiments. §2.2 separates the agent harness from the evaluation harness ("Same word, opposite direction of wrapping"). Doc 2 §4 (`#L216`): plane 7, "How does the harness improve?", covers "Traces, evals, A/B tests, attribution, candidate edits, canaries, rollback".
**Retrieved:** study 2026-10-20T20:31:46Z; doc 2 2026-10-20T20:31:33Z
**Counter-evidence:** the study's subject is coding harnesses as shipped products, which may simply leave measurement out of scope rather than show it is separable. Either way, the Heniochos placement stands.
**Implication for the spec:** A Measurement plane (`trace`, `evals`, `experiments`, `improve`, `interop`) consumes the ledger read-only and appends only its own records (REQ-ARCH-116).
**Outline delta:** CONFIRMS brief §1 items 2–3 and landscape gap 7 (OL-046, one record of a run) as a structural requirement.

---

## 3. The Heniochos plane model

### 3.1 Planes, seams and split rules

| Plane | Core question | Owns (parts) | Seam it exposes (in `contracts`) | Lifetime / trust |
|---|---|---|---|---|
| **Model** | How is a model called, and how is a request rendered for that model? | `model`, `profiles` | `ModelClient` | per call; stateless; external provider failures |
| **Harness** | What does this participant do next, within one run? | `context`, `tools`, `instructions`, `verify`, `kernel` (composition), `hosting` | `Participant` | in-memory per run; rebuildable from the ledger |
| **Run** | What happened, what survives, and what may resume? | `ledger`, `effects`, `budget`, `scheduler`, `engine-adapters` | `EventSink`, `LedgerReader`, `EffectGate`, `BudgetMeter` | durable across processes; trusted |
| **Compute** | Where do effects physically happen, inside what boundary? | `sandbox`, `egress` | `ExecHandle` | per sandbox instance; **untrusted** |
| **Authority** | Is this effect allowed, and on whose authority? | `authority`, `trust`, `ifc`, `identity` | `DecisionPoint` | trusted; outside any model-editable surface |
| **Coordination** | How do several runs relate? | `subagents`, `workflows`, `fleet`, `shared-state` | `Spawner` | spans runs; durable through the ledger |
| **Measurement** | How good was it, and is a change better? | `trace`, `evals`, `experiments`, `improve`, `interop` | `Scorer`, plus read-only `LedgerReader` | offline or online; read-only on run events |
| *Foundation* (not a plane) | — | `contracts`, `compose`, `testkit` | all seam types | — |
| *Surfaces* (not a plane) | — | `reference-agent`, `server`, `web`, `expose`, `distribution`, `sdk` | none of its own | compositions of public part APIs |

The count of seven is not chosen to echo doc 2. It falls out of the seams. A plane is a set of parts behind one seam with one lifetime and trust profile. A plane is not a package (each part is a candidate package, §5) and not a dependency layer. The only dependency rules are: everything may depend on Foundation; Surfaces may depend on anything; no part depends on a composition (REQ-ARCH-112).

**Split rules where the sources disagree or overlap** (every source row is in [crosswalk.md](A3_artifacts/crosswalk.md)):

| Responsibility | Heniochos rule | Basis |
|---|---|---|
| Control within a run vs orchestration across runs | Stop, retry and the execution envelope are Harness (`kernel`). Creating or relating runs is Coordination, even when the child run executes in the same process. | F1; study Rec. 13 (F10) |
| In-loop verification vs offline scoring | A validator whose verdict feeds the next step is Harness (`verify`). A scorer whose verdict feeds a dataset or experiment is Measurement (`evals`). One outcome vocabulary for both (REQ-ARCH-117). | F3 |
| Approvals | Authority decides, Harness suspends the run, Surfaces present. | F5 |
| Message persistence, recovery, run state | Run records and recovers. Harness decides what to record and how to replay it into context. | F2 |
| Tracing | Every participant event goes to the ledger. Measurement (`trace`) exports OTel. | F2; Q-9 |
| Prompt content vs rendering | Harness (`context`) decides content. Model (`profiles`, `model`) renders and transports it. | F1; study Table 1 "LLM integration" |
| Tool definition vs effect | Harness (`tools`) defines, validates and dispatches. Compute (`sandbox`) executes. | F1 |
| Driving a foreign harness vs being driven | Driving: Harness (`hosting`), because a hosted participant fills the harness slot. Being driven (ACP agent role, MCP server): Surfaces (`expose`). | F4 |

### F4 — The harness slot has three fillers; native and hosted participants share one contract

**Claim:** Cloudflare documents three interchangeable ways to fill the harness position on the same runtime (a hand-built loop, an opinionated harness, an external harness), and the study documents production systems that delegate their inner step to rival harnesses over ACP, so Heniochos should define one `Participant` contract that the optional kernel (native) and the hosting adapters (hosted) both implement.
**Status:** VERIFIED
**Evidence class:** official-docs; paper
**Evidence:**
- Cloudflare: "You can build this loop yourself on top of the Agents SDK runtime, use an opinionated harness like Project Think, or run an external harness such as Pi or OpenCode in a Durable Object." `PiHarness` "runs it inside an `Agent` or a plain Durable Object and wakes it after eviction".
- Study §13.3, the "Agent-as-backend (inward host)" role: "OpenHands's ACPAgent delegates its step() to an external ACP server … *rival harnesses become interchangeable brains inside an OpenHands conversation* … The protocol built for editors turned out to be the interface for hosting."
- Study §2.2: an orchestrator or meta-harness "implements no editing loop of its own".
**Retrieved:** Cloudflare 2026-10-20T20:32:16Z; study 2026-10-20T20:31:46Z
**Counter-evidence:** Study §14.4 reports that the meta-harness's "common" API leaks per-harness records "by design". A single contract therefore cannot make hosted participants equivalent to native ones. F9 handles this with declared classes and a mediation value instead of claimed equivalence.
**Implication for the spec:** `Participant` is the seam of the Harness plane. Run, Compute, Authority, Coordination and Measurement interact with a run only through it plus the Run-plane sinks. The `kernel` is one implementation and is optional (REQ-ARCH-104).
**Outline delta:** CONFIRMS OL-054 and EXTENDS Q-20: the kernel is optional *because* the harness slot is a contract.

### F5 — Approval decisions must live outside the harness for hosted participants to be governable

**Claim:** In ACP the agent asks the client for permission, the meta-harness in the study enforces policy on foreign harnesses through their hook and permission mechanisms, and Claude's Agent SDK exposes hooks that can block tool calls before they run, so the approval decision can be held by the host rather than by the harness, and Heniochos should place it in a separate Authority plane instead of in the harness (where OpenAI and Cloudflare place it).
**Status:** VERIFIED
**Evidence class:** specification; paper; official-docs
**Evidence:**
- ACP v2 overview: the Client's baseline methods include `session/request_permission`, "Request user authorization for operations such as tool calls and commands". The prompt lifecycle lists "Agent → Client: Permission requests as needed".
- Study §14.4: "one three-level policy plane … enforced on foreign harnesses *through each vendor's own extension mechanism*—Claude Code hooks, Cursor hooks, Hermes hooks, ACP permission requests—with fail-closed semantics".
- Claude Agent SDK, agent loop page, step 3: "You can use hooks to intercept, modify, or block tool calls before they run."
- For contrast, OpenAI lists "approvals" among harness responsibilities, and Cloudflare lists "approval flows" inside harness tool orchestration.
**Retrieved:** ACP 2026-10-20T20:32:39Z; study 2026-10-20T20:31:46Z; Claude 2026-10-20T20:32:39Z; OpenAI 2026-10-20T20:32:24Z; Cloudflare 2026-10-20T20:32:16Z
**Counter-evidence:** Codex app-server's thread and turn API (read for its primitives only) was not checked for an approval hook in this unit, and coverage across harnesses is uneven (study §14.4: "best-effort declarations for the rest"). Some hosted participants will therefore expose no enforceable decision hook. Those are recorded as `reported` (F9), and Compute's sandbox remains the backstop.
**Implication for the spec:** One `DecisionPoint` per run decides every proposed effect, native or hosted. The kernel calls it directly. Hosting adapters route foreign permission requests and hooks into it. No harness, model output or compute instance can grant authority (REQ-ARCH-103, REQ-ARCH-119).
**Outline delta:** EXTENDS OL-054 with a third seam (harness/authority), and EXTENDS OL-031 (landscape H2) and OL-033 (landscape H4) by tying enforced safety to hosting.

### F6 — The crosswalk needs no eighth plane

**Claim:** Every element of the four decompositions (doc 2: 7 planes + 3 cross-cutting properties; study: 7 subsystems + 2 surfaces; Cloudflare: 8 runtime + 6 harness items + external harnesses; OpenAI: 8 harness responsibilities + compute + 7 pieces + 2 guidance rules) maps to one or more of the seven planes, Foundation, Surfaces, or a cross-cutting event attribute.
**Status:** VERIFIED (by construction in this unit; X1 re-runs it after the wave-1 audits)
**Evidence class:** official-docs; paper; prior-program
**Evidence:** [`A3_artifacts/crosswalk.md`](A3_artifacts/crosswalk.md) §1–§5. Every row was re-checked against the sources re-read in this session (stamps as in F1–F5).
**Retrieved:** 2026-10-20T20:39:46Z (crosswalk revision)
**Counter-evidence:** the crosswalk covers four decompositions. Cloudflare's sandbox products, OpenAI's hosted Agents API and the wave-1 systems (P1–P10) were not crosswalked here. A system with, say, a first-class "memory service" might argue for a plane, but the landscape's stance already integrates memory services behind tool and memory contracts (landscape L14).
**Implication for the spec:** The plane list is closed for the seed. Adding a plane requires X1 to reclassify every affected part (REQ-ARCH-100).
**Outline delta:** CONFIRMS OL-054.

### 3.2 Why Model and Compute are planes and not "boundaries"

HarnessHarness modelled the model and the environment as *boundaries* of a harness rather than planes (`spec/sections/02-ontology-formal-model.md` §2.3, prior-program). Heniochos makes them planes for a public, first-principles reason: Q-20 lists the "model adapter" and the "sandbox" among the subsystems of which "Each … works standalone" (DECISIONS Q-20). A thing adopted standalone needs its own seam, its own package and its own conformance test, which is what a plane provides here. Landscape §5.4 also treats model access ("Model access (L1)": "Adapt") and the sandbox ("Own the policy/capability model, adapt backends") as separate build/adopt decisions.

### 3.3 Plane/part map (Mermaid; package boundaries are candidates, not decisions)

Each box is one part and one candidate package (§5.3). Arrows are seam dependencies between planes, labelled with the seam type that lives in `contracts`. Every part also depends on `contracts`, and those arrows are omitted.

```mermaid
flowchart TB
  subgraph SURF["Surfaces (compositions, not a plane)"]
    refagent["reference-agent"]
    server["server"]
    web["web"]
    expose["expose (ACP agent / MCP server)"]
    distribution["distribution"]
    sdk["sdk (umbrella, no semantics)"]
  end
  subgraph COO["Coordination plane"]
    subagents["subagents"]
    workflows["workflows"]
    fleet["fleet"]
    sharedstate["shared-state"]
  end
  subgraph MEA["Measurement plane"]
    trace["trace"]
    evals["evals"]
    experiments["experiments"]
    improve["improve"]
    interop["interop"]
  end
  subgraph HAR["Harness plane"]
    kernel(["kernel (composition, optional)"])
    hosting["hosting (hosted participants)"]
    context["context"]
    tools["tools"]
    instructions["instructions"]
    verify["verify"]
  end
  subgraph MOD["Model plane"]
    model["model"]
    profiles["profiles"]
  end
  subgraph AUT["Authority plane"]
    authority["authority"]
    trust["trust"]
    ifc["ifc"]
    identity["identity"]
  end
  subgraph CMP["Compute plane (untrusted)"]
    sandbox["sandbox (+ backend packages)"]
    egress["egress"]
  end
  subgraph RUN["Run plane"]
    ledger["ledger"]
    effects["effects"]
    budget["budget"]
    scheduler["scheduler"]
    engines["engine-adapters"]
  end
  subgraph FND["Foundation (not a plane)"]
    contracts["contracts (types and seams only)"]
    compose["compose (component model)"]
    testkit["testkit (conformance + fixtures)"]
  end

  SURF -->|"public part APIs"| COO
  SURF -->|"public part APIs"| MEA
  SURF -->|"Participant"| HAR
  COO -->|"Spawner starts runs of any Participant"| HAR
  COO -->|"EventSink / LedgerReader"| RUN
  HAR -->|"ModelClient"| MOD
  HAR -->|"ExecHandle"| CMP
  HAR -->|"DecisionPoint"| AUT
  HAR -->|"EventSink / EffectGate / BudgetMeter"| RUN
  MEA -->|"LedgerReader (read-only)"| RUN
  AUT -->|"decision events"| RUN
  CMP -->|"artifacts / snapshots"| RUN
  MOD -->|"usage events"| RUN
  RUN --> FND
```

---

## 4. Core entities and how they relate

### 4.1 Entity relation map

```mermaid
erDiagram
  PRINCIPAL ||--o{ CONVERSATION : "acts through"
  CONVERSATION ||--o{ RUN : contains
  RUN ||--|{ TURN : "has 1..n"
  TURN ||--o{ STEP : "has 0..n"
  STEP ||--o{ EFFECT : proposes
  EFFECT ||--|| DECISION : "decided by"
  POLICY ||--o{ DECISION : "evaluated into"
  EFFECT }o--o{ ARTIFACT : "reads or produces"
  RUN }o--|| PARTICIPANT : "executed by"
  PARTICIPANT ||--o{ COMPONENT : "native only: composed of"
  PROFILE }o--o{ COMPONENT : conditions
  RUN ||--|| BUDGET : "bounded by"
  RUN ||--|| CAPABILITY_SET : granted
  RUN |o--o{ RUN : "parent of"
  RUN ||--|{ LEDGER_EVENT : "recorded as"
  EXPERIMENT ||--|{ CELL : "factor points"
  CELL ||--|{ TRIAL : "replicated as"
  DATASET ||--|{ CASE : contains
  CASE ||--o{ TRIAL : "attempted in"
  TRIAL ||--|| RUN : "owns exactly one"
  SCORER ||--o{ SCORE : produces
  TRIAL ||--o{ SCORE : "scored by"
```

Definitions are in the glossary (§7.1). The relations that matter most:
- **Every fact is a ledger event in some run's stream.** Effects, decisions, budget changes, artifacts produced and scores appended by Measurement all enter the ledger as events. Measurement writes only its own record kinds.
- **A trial owns exactly one run.** This is Harbor's trial ("one agent's attempt at completing one task") made concrete. It lets a production run and an eval trial share one record shape (thesis T1, T8).
- **Child runs** (subagents, workflow nodes) are runs with a parent link and attenuated budget and capabilities, not a separate entity kind (REQ-ARCH-115).

### F7 — The majority hierarchy is conversation ⊃ run ⊃ model step, and "turn" sits at different levels

**Claim:** The read sources consistently nest a long-lived conversation container (ACP session, Codex thread, OTel conversation, OpenAI/Claude session) over a unit that processes one input until idle (ACP prompt lifecycle, Codex turn, Claude query result, Vercel workflow run, Harbor trial), over a model-call cycle (Claude "turn", OpenAI "turn", Vercel "model-call step"). The word *turn* names the middle level in Codex, ACP and Cloudflare and the bottom level in Claude and OpenAI.
**Status:** PARTIALLY VERIFIED (the mappings are verified; how the hierarchy fits long-lived agents is open, see open question 2)
**Evidence class:** official-docs; specification
**Evidence:** [`A3_artifacts/term-collisions.md`](A3_artifacts/term-collisions.md) rows *turn*, *session*, *thread*, *workflow/step/run* and *trial*. The decisive quotes:
- Codex: "Turn: A single user request and the agent work that follows". `turn/steer` adds input "without creating a new turn".
- OpenAI: "A turn is still a model step".
- Claude: "A turn is one round trip inside the loop"; `maxTurns` "counts tool-use turns only".
- OTel: `gen_ai.conversation.id`, "The unique identifier for a conversation (session, thread)".
- Cloudflare hooks fire "before and after turns, steps, tool calls" (two distinct levels).
**Retrieved:** Codex 2026-10-20T20:32:48Z; OpenAI 2026-10-20T20:32:24Z; Claude 2026-10-20T20:32:39Z; OTel 2026-10-20T20:33:13Z; Cloudflare 2026-10-20T20:32:16Z; ACP 2026-10-20T20:32:39Z; Harbor 2026-10-20T20:33:00Z; Vercel 2026-10-20T20:33:33Z
**Counter-evidence:** Cloudflare's `Agent` is a durable identity that lives across many conversations' worth of turns. That could argue for a single long-lived "run" per agent instance rather than one run per input. Heniochos covers this with a run that stays open (`idle`) across several turns (§4.2).
**Implication for the spec:**
- Heniochos uses **conversation ⊃ run ⊃ turn ⊃ step**.
- *Turn* keeps the Codex/ACP meaning: principal input until the participant is idle. A run usually has one turn, and long-lived runs can have several.
- *Step* is one model-call cycle.
- Vendor "turn" counters map to Heniochos steps, for example Claude's `maxTurns` → a step limit.
- `conversation.id` exports as `gen_ai.conversation.id` (REQ-ARCH-108, REQ-ARCH-120).
**Outline delta:** EXTENDS landscape §3.1 (common loop core) with a fixed unit hierarchy. No outline row contradicted.

### 4.2 Run lifecycle (seed for R2/K1; not normative)

```mermaid
stateDiagram-v2
  [*] --> created
  created --> running: start (Participant.start)
  running --> awaiting_decision: effect needs a decision (ask)
  awaiting_decision --> running: decision event recorded
  running --> idle: turn ends, run kept open
  idle --> running: principal input opens a new turn
  running --> suspended: crash, eviction or timer wait
  suspended --> running: resume from ledger projection
  running --> completed
  idle --> completed: closed by principal or policy
  running --> failed
  running --> cancelled
  awaiting_decision --> cancelled
  running --> budget_exhausted
  running --> refused: participant or Authority refuses the task
  completed --> [*]
  failed --> [*]
  cancelled --> [*]
  budget_exhausted --> [*]
  refused --> [*]
```

The terminal states are typed outcomes, never a generic error (landscape §3.3: "typed exits"). Recovery is from the ledger. A hosted participant resumes through its own handle (Claude session id, Codex `thread/resume`, ACP `session/resume`), which the adapter records as a ledger fact.

### F8 — Resource, provenance and profile reference are attributes of events, not planes

**Claim:** Resource usage, provenance and model conditioning cut across every plane, so they belong as optional, explicitly-unknown-when-absent attributes on every ledger event rather than as planes or parts of their own.
**Status:** PARTIALLY VERIFIED (public sources show per-result usage and cost and per-span model identity; "every event" is a first-principles extension)
**Evidence class:** official-docs; specification; prior-program
**Evidence:**
- Claude Agent SDK: `ResultMessage` "Contains the final text result, token usage, cost, and session ID". The SDK caps loops with `maxBudgetUsd`.
- OTel GenAI spans carry `gen_ai.request.model` and `gen_ai.provider.name` per operation.
- OpenAI keeps "billing" with the harness, outside the sandbox.
- Doc 2 §4 (prior-program, `#L225-L231`): "resource economics is cross-cutting … provenance is cross-cutting … model conditioning is cross-cutting".
- First principles: budgets in the Run plane are enforced over usage produced in Model, Compute and Coordination, and Authority decisions depend on provenance produced wherever content enters. Attribution therefore has to travel with the event that produced the usage or content.
**Retrieved:** Claude 2026-10-20T20:32:39Z; OTel 2026-10-20T20:33:13Z; OpenAI 2026-10-20T20:32:24Z; doc 2 2026-10-20T20:31:33Z
**Counter-evidence:** Landscape §3.2 gap 7 counter-evidence: wide per-event attributes raise write volume, and purpose-built trace stores optimize differently. R2 must measure the cost, and the attributes may be sparse or by reference.
**Implication for the spec:** The event envelope reserves `resource`, `provenance` and `profile` attributes. Absence means *unknown*, never zero (REQ-ARCH-107).
**Outline delta:** EXTENDS OL-030 (landscape H1, one ledger) and OL-046 with a mandatory attribution shape.

### F9 — Facts reported by a black box differ from facts Heniochos gated

**Claim:** For hosted participants, some events are produced or gated by Heniochos (a tool call blocked or permitted via a hook, a sandbox command executed by Compute), while others are only reported by the foreign harness, so every event needs a mediation value and reported facts must not count as gated effects.
**Status:** PARTIALLY VERIFIED (mechanisms verified for Claude hooks and ACP permission requests; the per-harness coverage is H1/H3 work)
**Evidence class:** official-docs; specification; paper
**Evidence:**
- Claude Agent SDK: hooks "intercept, modify, or block tool calls before they run". These facts can be mediated.
- ACP: the agent sends `session/update` notifications for "tool calls, updates, and content chunks". These facts are reported.
- Codex app-server streams `item/started` and `item/completed` notifications. These facts are reported unless a policy hook gates them.
- Study §14.4: the meta-harness pairs "declared capabilities" with a "conformance bench", "with live verification landed for the four flagship SDK adapters and best-effort declarations for the rest".
**Retrieved:** Claude 2026-10-20T20:32:39Z; ACP 2026-10-20T20:32:39Z; Codex 2026-10-20T20:32:48Z; study 2026-10-20T20:31:46Z
**Counter-evidence:** a hosted participant running wholly inside a Heniochos sandbox has every filesystem and network effect mediated by Compute even when its tool events are only reported. Mediation is therefore per event, not per participant, which the requirement already states.
**Implication for the spec:** The event envelope carries `mediation ∈ {mediated, reported, reconstructed}`. Evals, audits and budget enforcement state which values they accept (REQ-ARCH-106). Participant class is declared, not inferred (REQ-ARCH-105).
**Outline delta:** EXTENDS landscape H4 (hosted participants "at useful fidelity") with a measurable fidelity attribute.

---

## 5. The library-of-parts boundary

### 5.1 Adoption classes

[`A3_artifacts/parts.csv`](A3_artifacts/parts.csv) lists 37 parts: Foundation 3, Run 5, Model 2, Compute 2, Authority 4, Harness 6, Coordination 4, Measurement 5, Surfaces 6.

| Adoption class | Parts | Meaning |
|---|---|---|
| **standalone-required (Q-20, ⚑)** | `ledger`, `effects`, `model`, `sandbox`, `trace`, `evals`, `experiments` | Q-20's six subsystems ("ledger, sandbox, model adapter, eval/experiment plane, tracing, durable effects"). The eval/experiment plane is two parts. |
| **standalone-proposed, A3 says required** | `budget`, `authority`, `hosting` | F11 |
| **standalone-proposed** | `scheduler`, `profiles`, `egress`, `trust`, `ifc`, `identity`, `context`, `tools`, `instructions`, `verify`, `subagents`, `workflows`, `fleet`, `shared-state`, `improve`, `interop` | Standalone by default, and owner units may downgrade with a reason. |
| **foundation / tooling** | `contracts`, `compose`, `testkit`, `distribution` | Shared types, the component model, conformance kits, distribution tooling. |
| **extension** | `engine-adapters` | One package per external durable engine (Q-8 hypothesis). |
| **composition** | `kernel`, `reference-agent`, `server`, `web`, `expose`, `sdk` | Wire other parts. No part may depend on them (Q-20: "The opinionated kernel and the reference agent are optional compositions"). |

### F10 — Production harnesses reject frameworks but import libraries, which favours library-shaped parts with injected seams

**Claim:** The study's strongest counter-evidence to thesis T7 is aimed at general-purpose agent *frameworks* that own the loop, while the same study shows production code importing provider-abstraction libraries and harness SDKs, so Heniochos parts must be libraries with injected seams and no inversion of control, and only the optional kernel owns a loop.
**Status:** VERIFIED
**Evidence class:** paper
**Evidence:** arXiv 2609.00006v1:
- §13.2: across roughly 4M lines, "no production agent code path imports any of them" (LangChain, LangGraph, LlamaIndex, AutoGen, CrewAI, Pydantic AI and others). In the same section, OpenCode "delegates its inner LLM/tool plumbing to Vercel's AI SDK—a provider-abstraction layer, not an agent-orchestration framework".
- §14.2: "harnesses did not adopt the frameworks; they replaced them, became importable themselves". The meta-harness's "baseline installation imports claude-agent-sdk and openai-agents as production dependencies".
- §16.7, Rec. 13: "Keep your own sub-agents in-process."
- §16.9, Rec. 15: "Do not use LangChain, LangGraph, … for the agent runtime."
**Retrieved:** 2026-10-20T20:31:46Z
**Counter-evidence:** The same evidence weakens any Heniochos *kernel* adoption story: builders who hand-roll loops will not adopt the kernel, and Rec. 15 would list Heniochos among frameworks if parts required the kernel. Heniochos's Coordination plane puts subagents in their own plane, which reads against Rec. 13. The rule that a child run may execute in-process (placement is not plane) reconciles the two.
**Implication for the spec:** Every part takes its collaborators as injected seam objects and never calls back into a loop it does not own. The kernel is one consumer among many, and each standalone part has a conformance test that runs without it (REQ-ARCH-110, REQ-ARCH-112).
**Outline delta:** CONFIRMS OL-024 and OL-036. EXTENDS landscape §5.6 "Framework aversion" with the library-not-framework rule.

### F11 — Q-20's standalone list should also cover budget, authority and hosting

**Claim:** A hand-rolled harness that adopts the sandbox and ledger standalone still needs a decision point and a budget meter to stay safe and bounded, and a team that wants to run a foreign harness under Heniochos sandboxes and ledger without the kernel needs the hosting adapters, so `budget`, `authority` and `hosting` should be standalone-required alongside Q-20's six.
**Status:** UNVERIFIED (a design proposal derived from Q-20's text and first principles; K7 and U1 test it, and no adoption evidence exists yet)
**Evidence class:** operator-statement; official-docs
**Evidence:**
- DECISIONS Q-20: "A hand-rolled loop can still adopt the ledger, sandbox and evals."
- First principles: a sandbox without an authority decision point gives a hand-rolled loop isolation but no approvals or capability attenuation (thesis T2), and a loop without a budget meter cannot enforce cost caps (Claude's SDK exposes `maxBudgetUsd` for exactly this reason).
- Cloudflare's external-harness option shows hosting used without an opinionated harness.
**Retrieved:** DECISIONS 2026-10-20T20:31:33Z; Claude 2026-10-20T20:32:39Z; Cloudflare 2026-10-20T20:32:16Z
**Counter-evidence:** every extra standalone part adds a conformance suite and a docs page (O4 checklist item 4), which raises cost under the T10 constraint (F13).
**Implication for the spec:** K7 and U1 decide. Until then these three parts are designed with standalone contracts (REQ-ARCH-111). Extending Q-20's list works *within* the ⚑ direction and does not relitigate it.
**Outline delta:** EXTENDS OL-024.

### 5.2 Seam pseudo-signatures and standalone-adoption stories

TypeScript-flavoured sketches, not code. Names are proposals for K7, U1 and R2.

```ts
// contracts (Foundation) — types only, no I/O
type Mediation = 'mediated' | 'reported' | 'reconstructed'
interface LedgerEvent<K extends string = string, P = unknown> {
  id: EventId; runId: RunId; seq: bigint; at: Instant
  kind: K                       // '<part>.<noun>.<verb>'; '_'-prefixed kinds reserved for extensions
  part: PartId; mediation: Mediation; causes?: EventId[]
  resource?: ResourceUsage | 'unknown'; provenance?: Provenance; profile?: ProfileRef
  payload: P | ArtifactRef      // large content by reference, never inline
}
type RunOutcome = { kind: 'completed' } | { kind: 'failed'; reason: string } | { kind: 'cancelled' }
  | { kind: 'budget_exhausted'; dimension: BudgetDimension } | { kind: 'refused'; reason: string }

interface EventSink   { append(events: NewEvent[]): Promise<{ lastSeq: bigint }> }             // Run
interface LedgerReader{ read(runId: RunId, fromSeq?: bigint): AsyncIterable<LedgerEvent>
                        project<T>(runId: RunId, p: Projection<T>): Promise<T> }               // Run
interface EffectGate  { begin(intent: EffectIntent): Promise<EffectTicket>                       // idempotency key, lease
                        settle(t: EffectTicket, o: EffectOutcome): Promise<void> }              // Run
interface BudgetMeter { reserve(d: Partial<BudgetVector>): Promise<'ok' | Exhausted>
                        consume(u: ResourceUsage): Promise<void> }                               // Run
interface ModelClient { stream(req: ModelRequest, o?: CallOptions): AsyncIterable<ModelEvent> } // Model; ends with a usage event
interface ExecHandle  { exec(cmd: Command, o?: ExecOptions): Promise<ExecResult>
                        readFile(p: WorkspacePath): Promise<Bytes>; writeFile(p: WorkspacePath, b: Bytes): Promise<void>
                        snapshot(): Promise<ArtifactRef>; close(): Promise<void> }               // Compute
interface DecisionPoint { decide(e: ProposedEffect, ctx: DecisionContext): Promise<Decision> }  // Authority
type Decision = { verdict: 'permit' } | { verdict: 'deny'; reason: string } | { verdict: 'ask'; approvalId: ApprovalId }
interface Participant {                                                                         // Harness
  readonly participantClass: 'native' | 'hosted'                                                // declared, never inferred
  start(spec: RunSpec, env: RunEnv): RunHandle
  resume(runId: RunId, env: RunEnv): RunHandle
}
interface RunEnv { sink: EventSink; decide: DecisionPoint; budget: BudgetMeter
                   model?: ModelClient; exec?: ExecHandle; spawn?: Spawner; effects?: EffectGate }
interface RunHandle { send(input: PrincipalInput): Promise<void>; cancel(reason: string): Promise<void>
                      done: Promise<RunOutcome> }
interface Spawner { spawn(child: RunSpec, attenuate: { capabilities: CapabilitySet; budget: BudgetVector }): Promise<RunHandle> } // Coordination
interface Scorer  { score(trial: TrialRecord, c: Case): Promise<Score | { notScorable: string }> }                               // Measurement
```

| Seam | Standalone-adoption story (no kernel) |
|---|---|
| `EventSink`/`LedgerReader` | A hand-rolled loop appends its own events, such as `app.model.called` and `app.tool.ran`, and gets transcript and run-state projections plus OTel export via `trace`. |
| `EffectGate` | A hand-rolled loop wraps each tool call in `begin`/`settle` and gains idempotent retry and crash resume. |
| `ModelClient` | Any app uses normalized streaming and usage records with no ledger at all. |
| `ExecHandle` | A script runs untrusted commands in the default local sandbox, with optional snapshots. |
| `DecisionPoint` | Any loop asks before each shell command. Policies and approvals work without the kernel or a ledger (an in-memory sink is enough). |
| `Participant` (hosting) | A team runs a Claude Agent SDK or Codex app-server participant in a Heniochos sandbox, under a `DecisionPoint`, recording to the ledger, without the kernel. |
| `Scorer` + `evals` | A team scores runs produced by any harness, given ledger records or imported trajectories. |

Precedent for injected seams: Pydantic AI Harness capabilities require an explicitly attached workspace ("Harness capabilities never pick one for you. Attach one, or the run fails at its start and tells you what to attach"), and its complete agents "are themselves capabilities combined: they come apart the way they went together" (Pydantic AI Harness docs, retrieved 2026-10-20T20:32:55Z).

### 5.3 Candidate package boundaries (non-binding)

- **One repository, one package per part** under a single npm scope. The scope is written `<scope>/<part>` until L4 completes the Q-15 name and npm check. Backends and engines are separate packages (`<scope>/sandbox-<backend>`, `<scope>/hosting-<harness>`, `<scope>/engine-<name>`), so the core parts never pull in vendor SDKs.
- **Dependency rule:** a part depends only on `contracts` and on the parts listed in its `depends_on` cell. The graph is acyclic. Compositions are leaves that nothing imports.
- **`contracts` stays small:** types, schemas and seam interfaces only. A large `contracts` package would become the god-package that F10 warns against (open question 8).
- **`sdk` re-exports and adds nothing.** A program that imports `sdk` behaves identically to one that imports the parts directly.

### F12 — Single-repository, package-per-part, compositions-as-leaves is the boundary candidate

**Claim:** The one-stop-shop obligation (OL-004) and Q-20 are jointly satisfied by one repository with one package per part, an acyclic graph rooted in a types-only `contracts` package, and compositions that are leaves.
**Status:** PARTIALLY VERIFIED (consistent with the operator statements and one public precedent; the package graph is U1's to settle)
**Evidence class:** operator-statement; official-docs
**Evidence:**
- Brief §1: "a **one-stop-shop open-source repository**".
- DECISIONS Q-20: "Each subsystem … works standalone. The opinionated kernel and the reference agent are optional compositions of those parts."
- Pydantic AI Harness: "Everything here is one primitive … complete agents like Coder and Researcher are themselves capabilities combined".
- Study §14.2: harness SDKs "became importable themselves".
**Retrieved:** brief and DECISIONS 2026-10-20T20:31:33Z; Pydantic 2026-10-20T20:32:55Z; study 2026-10-20T20:31:46Z
**Counter-evidence:** 37 packages carry a release and versioning cost for a small team (landscape §5.6, "Maintainer bandwidth"). U1 may merge parts into fewer packages while keeping the seams, provided the conformance tests still run per part.
**Implication for the spec:** REQ-ARCH-112, REQ-ARCH-113 and REQ-ARCH-114. U1 decides the final package count.
**Outline delta:** CONFIRMS OL-004 and OL-024.

### F13 — The meta-plan's tier hypotheses imply 17 C0 parts, which is a risk for thesis T10

**Claim:** Applying meta-plan §5's tier hypotheses to the part list puts 17 of 37 parts at C0 (`contracts`, `compose`, `testkit`, `ledger`, `effects`, `budget`, `model`, `sandbox`, `authority`, `context`, `tools`, `instructions`, `verify`, `kernel`, `evals`, `reference-agent`, `sdk`).
**Status:** VERIFIED (count over `parts.csv`, whose tier column transcribes meta-plan §5 rows 1–15a)
**Evidence class:** operator-statement
**Evidence:** `A3_artifacts/parts.csv` tier column, compared with meta-plan §5. The landscape §3.4 lesson that C0 was too large in the prior program is a committed, generic statement.
**Retrieved:** 2026-10-20T20:42:08Z
**Counter-evidence:** several C0 parts are minimal at C0, for example `authority` (capability checks plus approvals), `verify` (a test-command validator) and `evals` (one eval path). A part count is not the same as scope.
**Implication for the spec:** X4 should size C0 per part (minimal contract plus one implementation) and may move `testkit` scope, `instructions` or `verify` partly to C1. Thesis T10 is weakened unless the per-part C0 slices are kept small.
**Outline delta:** EXTENDS Q-19 (live-verified core) with a part-count check for X4.

---

## 6. Pillar → plane → part mapping

### F14 — Every landscape pillar maps to at least one part

**Claim:** Each of the seven pillars (harness, orchestration, durability, sandbox, tracing, eval/experiments, hosting) maps to at least one plane and at least one part, and the overlap-matrix extras (coding-agent product, harness optimization) also have homes.
**Status:** VERIFIED (by construction; the `pillars` column of `parts.csv` was checked mechanically)
**Evidence class:** operator-statement
**Evidence:** landscape §2.1 pillar notation ("**H** harness, **O** orchestration, **D** durability, **S** sandbox, **T** tracing, **E** eval/experiments, **M** meta-harness hosting"), the §4 overlap-matrix columns, and the table below. A mechanical check over `parts.csv` found 11, 5, 5, 5, 5, 9 and 5 parts respectively.
**Retrieved:** landscape 2026-10-20T20:31:33Z; check 2026-10-20T20:42:08Z
**Counter-evidence:** none. The acceptance bar is ≥ 1 part per pillar.
**Implication for the spec:** The spec keeps this table as a traceability view (REQ-ARCH-118).
**Outline delta:** CONFIRMS brief §1 items 1–6 and OL-004.

| Pillar (landscape notation) | Plane(s) | Primary part(s) | Supporting part(s) |
|---|---|---|---|
| **Harness** (H) | Harness; Model | `kernel` (composition), `context`, `tools`, `instructions`, `verify` | `model`, `profiles`, `compose`, `trust` (extension provenance), `distribution` |
| **Orchestration** (O) | Coordination | `subagents`, `workflows` | `fleet`, `shared-state`, `scheduler` (Run) |
| **Durability** (D) | Run | `ledger`, `effects` | `scheduler`, `budget`, `engine-adapters` |
| **Sandbox** (S) | Compute; Authority | `sandbox`, `egress` | `authority` (decides), `trust`, `ifc` |
| **Tracing** (T) | Run; Measurement | `ledger` (records), `trace` (OTel export, query API) | `budget` (cost and usage), `web` (viewer), `server` |
| **Eval / experiments** (E) | Measurement | `evals`, `experiments` | `improve`, `interop`, `profiles`, `verify` (shared outcome vocabulary), `ledger` |
| **Hosting** (M: host foreign harnesses) | Harness; Surfaces | `hosting` (drive foreign harnesses) | `expose` (be hosted), `authority`, `identity`, `server` |
| *Matrix extra:* coding-agent product | Surfaces | `reference-agent` | `kernel`, `sdk` |
| *Matrix extra:* harness optimization | Measurement | `improve` | `experiments`, `profiles` |

Landscape layers L1–L14 (§2), for completeness:
- L1 model access → `model`
- L2–L3 agent SDK and batteries → Harness parts plus `compose`
- L4 harness products → `reference-agent`
- L5 meta-harness → `hosting`, `expose`
- L6 orchestration graphs → `workflows`
- L7 low-code builders → no part. Q-13 defers the visual builder, and `compose` keeps agent definitions declarative.
- L8 knowledge and retrieval → no part. It integrates behind `tools`, and no code-RAG part is planned (study §13.2).
- L9 durable execution → `effects`, `engine-adapters`
- L10 sandboxing → `sandbox`
- L11 observability → `trace`
- L12 evals and benchmarks → `evals`, `experiments`, `interop`
- L13 protocols → `tools` (MCP client), `instructions` (AGENTS.md, SKILL.md), `hosting` (ACP client, Codex app-server), `expose` (ACP agent, MCP server)
- L14 tool substrates → integrated behind `tools`

---

## 7. Seed glossary

### 7.1 Definitions

Plane and owner columns are proposals. X1 converges the final glossary.

| Term | Definition | Plane · owner | Maps to (as read) |
|---|---|---|---|
| **plane** | A set of parts behind one seam, sharing one lifetime and trust profile. Exactly seven exist (§3.1). Not a package, not a dependency layer. | — · A3/X1 | doc 2 "plane" (a different partition) |
| **part** | An independently versioned, separately adoptable unit of the SDK with a standalone contract, docs page and conformance test. One candidate package. | Foundation · K7/U1 | — |
| **composition** | A part that wires other parts and adds no contract that others must import (`kernel`, `reference-agent`, `sdk`, `server`, `web`, `expose`). | Surfaces/Harness · K7/U1 | Q-20 "optional compositions" |
| **component** | A versioned unit of harness behaviour that fills a declared slot (context strategy, compaction strategy, tool, instruction loader, validator, hook). The unit of ablation for thesis T3. | Harness (`compose`) · K7 | Pydantic "capability"; OpenAI sandbox "Capabilities" |
| **harness** | The machinery that runs one participant's loop around a model within a run: context, tools, control, in-loop verification. Always an *agent* harness. | Harness · K1 | study §2.1; Cloudflare "the loop"; OpenAI "control plane" |
| **kernel** | Heniochos's optional, opinionated native harness composition (loop plus execution envelope). | Harness · K1 | — |
| **execution envelope** | The deterministic limits around a run's loop: budgets, stop and retry rules, typed exits. | Harness (`kernel`) · K1 | meta-plan §5 row 4 |
| **participant** | Whatever fills the harness slot of a run. Implements `Participant`. | Harness · H1/K1 | Cloudflare "external harness"; study "harness hosting" |
| **native participant** | A participant built from Heniochos components. Component-level factors are visible. | Harness · K1 | — |
| **hosted participant** | A foreign harness driven through a `hosting` adapter. Opaque. Its class is declared, never inferred. | Harness (`hosting`) · H1/H3 | OpenHands ACPAgent (study §13.3) |
| **agent definition** | A declarative description of a native participant: instructions, components, model reference, profile, default policy, sandbox defaults. | Foundation (`compose`) · K7 | OpenAI `SandboxAgent` "agent definition plus sandbox defaults" |
| **principal** | The human or service on whose behalf runs act. The root of authority. | Authority (`identity`) · L6 | — |
| **conversation** | An ordered sequence of runs that share a history projection. | Run · R2 | ACP session; Codex thread; OTel `gen_ai.conversation.id` |
| **run** | One execution of one participant (or one workflow) toward one task, with its own id, budget, capability set and ledger stream. The unit of durability, tracing and evaluation. Child runs carry a parent link. | Run · R2 | OpenAI `RunState`; Vercel `runId`; Harbor trial's execution |
| **turn** | Within a run, the interval from one principal input until the participant is idle. Steering input joins the current turn. | Run/Harness · R2/K1 | Codex turn; ACP prompt lifecycle |
| **step** | One model-call cycle within a turn: assemble context, call the model, interpret, propose effects, record results. | Harness · K1 | Claude "turn"; OpenAI "turn"/"model step"; Vercel "model-call step" |
| **task** | The goal specification given to a run: instruction(s) plus an optional acceptance contract. | Harness (`verify`) · K6 | doc 2 "task contracts" |
| **effect** | An attempted action whose outcome is not determined by the ledger alone, such as a tool execution, sandbox command or external call. It has a lifecycle (intended → decided → dispatched → settled or unknown) and an idempotency key. Whether model calls are effects is open question 5. | Run (`effects`) · R3 | Vercel "durable step"; doc 2 §5.5 intent / prepared / commit / observed |
| **artifact** | An immutable, content-addressed blob produced or consumed by a run (file, diff, snapshot, report, large tool output), referenced from events by hash. Never inlined. | Run (`ledger`) · R2 | doc 2 §11 "content-addressed artifact references"; OpenAI artifacts and snapshots |
| **ledger event** | One immutable, ordered record in a run's stream: envelope plus payload or artifact reference, with the cross-cutting attributes and a mediation value. | Run · R2 | — |
| **run ledger** | The append-only logical record of all runs, with physical projections (transcript, run state, span tree, eval rows). | Run · R1/R2 | landscape gap 7 |
| **projection** | A rebuildable view computed from ledger events (transcript, run state, conversation history, trace). Never a source of truth. | Run · R2 | OpenAI `RunState`; Cloudflare state |
| **mediation** | Per event: `mediated` (Heniochos produced or gated the fact), `reported` (a participant said so), `reconstructed` (derived after the fact). | Run/Harness · R2/H1 | F9 |
| **capability** | An unforgeable, attenuable grant of authority to perform a class of effects on a class of resources. Held outside model context. | Authority · S3 | doc 2 §5.6 security sense |
| **capability set** | The capabilities granted to one run. A child receives a subset. | Authority · S3/W1 | — |
| **policy** | Declarative rules that `DecisionPoint` evaluates into a decision for a proposed effect. | Authority · S3/S7 | — |
| **decision** | Authority's recorded verdict on one proposed effect: `permit`, `deny` or `ask`. | Authority · S3 | ACP `session/request_permission` result |
| **approval** | An `ask` decision routed to a principal and resolved by a recorded answer. | Authority · S7 | Cloudflare "approval flows"; OpenAI "approvals" |
| **decision point** | The single place where `DecisionPoint.decide` runs for a run's effects. Deterministic code, no model in the decision path. | Authority · S3 | — |
| **budget** | A vector of limits over resource dimensions (tokens, model calls, cost, wall time, sandbox time, tool calls, spawns) with reservation, consumption and exhaustion events. | Run (`budget`) · T3 | Claude `maxBudgetUsd` |
| **sandbox** | An isolated execution environment instance on some backend, reached only through `ExecHandle`. | Compute · S1/S2 | Harbor "sandbox"; OpenAI "sandbox session" |
| **workspace** | The file tree a run's effects operate on, inside a sandbox. | Compute · S2 | Pydantic workspace; OpenAI workspace |
| **workspace manifest** | The declarative starting contents of a fresh workspace. | Compute · S2 | OpenAI `Manifest` |
| **harness profile** | A versioned set of model-conditioned rules (prompt layout, tool-schema dialect, compaction thresholds, cache breakpoints), each carrying an assumption-debt record. Bare *profile* means this. | Model (`profiles`) · K4/I3 | landscape "per-model harness profiles" |
| **assumption-debt record** | The record attached to a conditioned rule: hypothesis, evidence, owner, expiry, removal test. | Model · I3 | thesis T5 |
| **dataset** | A versioned collection of cases. | Measurement · E1 | Harbor dataset |
| **case** | One dataset entry: a task, an environment spec, and verifier or scorer references (and optionally a reference answer). | Measurement · E1/E3 | Harbor task |
| **scorer** | A function from a trial's record and its case to a score, or `not-scorable` with a reason (missing data, not failure). | Measurement · E1 | Harbor verifier ("produces the task's reward") |
| **validator** | An in-loop check whose verdict feeds the next step. Shares the outcome vocabulary with scorers. | Harness (`verify`) · K6 | doc 2 §11 "verification fabric" |
| **experiment** | A designed comparison: factor space, cells, replicates, matched budgets, dataset and split, scorers, analysis plan, verdict. | Measurement · E2 | doc 2 §8 minimum experimental design |
| **cell** | One point in an experiment's factor space (participant or agent definition × model × profile × other factor levels). | Measurement · E2 | — |
| **trial** | One run of one cell on one case with one replicate seed. Owns exactly one run. | Measurement · E1/E2 | Harbor trial |
| **replicate** | A repeated trial of the same cell and case, differing only in seed. | Measurement · E2 | — |
| **trace** | The span-tree projection of ledger events exported to OTel. Not a separate store. | Measurement (`trace`) · T1 | OTel GenAI spans |
| **workflow** | A deterministic node graph recorded on the ledger whose nodes may start runs. W2's sense only. | Coordination · W2 | LangGraph-style graphs (landscape L6) |
| **subagent** | A child run started through `Spawner` with attenuated capabilities and budget. One word, no hyphen. | Coordination · W1 | study "sub-agent" |

### 7.2 Banned or must-be-qualified terms in normative text

Normative text means requirement sentences, contract definitions and spec section bodies. Prose may quote vendor terms when it names the vendor.

| Term | Rule | Use instead | Reason |
|---|---|---|---|
| **agent** (bare) | banned | participant; agent definition; reference agent; coding agent (as a product category) | Four meanings read: model + harness (study), a code-modifying program (ACP), a task-completing program (Harbor), a definition object (OpenAI). F15. |
| **session** (bare) | banned | conversation (Heniochos). Qualify vendor senses: ACP session, sandbox session, Claude session. | At least five meanings read, and OpenAI itself warns that sandbox session ≠ conversation. F15. |
| **turn** meaning a model call | banned | step | Claude and OpenAI call a model step a "turn"; Codex and ACP do not. F7. |
| **step** meaning a durable unit | banned | effect | Vercel's durable "step" is a tool execution. F15. |
| **runtime** (bare) | banned | Run plane; JS runtime (Node, Bun, Deno); "Cloudflare's runtime" when citing | Cloudflare's runtime is durable infrastructure, but the study calls the harness "the runtime". In a TypeScript project the word also means the JS engine. F15. |
| **control plane / execution plane** (bare) | banned | Harness plane; Compute plane | OpenAI's and doc 2's planes are not Heniochos planes. Also, *plane* is reserved. |
| **capability** in a non-authority sense | banned | component (behaviour unit); feature declaration (what a hosted participant advertises); "ACP capability" or "MCP capability" (protocol negotiation) | Three non-authority senses read (Pydantic, OpenAI, ACP) against the security sense that Authority needs. F15. |
| **workflow** outside W2's sense | banned | durable function (an external engine's), run | Vercel's workflow is a durable function, not a graph. F15. |
| **harness** meaning an eval harness | banned | trial runner; benchmark runner | Study §2.2: "Same word, opposite direction of wrapping". |
| **meta-harness** | landscape category only | hosting (the part); hosted participant | Study §2.2: an orchestrator "implements no editing loop". Heniochos also has native participants, so it is not only a meta-harness. |
| **orchestration / orchestrator** | Coordination plane only | control (within one run) | Doc 2 merges control and orchestration in one plane. F1 splits them. |
| **envelope** (bare) | banned | execution envelope (K1); event envelope (R2) | Two Heniochos concepts. |
| **manifest** (bare) | banned | workspace manifest; package manifest | OpenAI `Manifest` vs npm manifests. |
| **task** meaning an eval item, tracker item or MCP Task | banned | case (eval item); work item (W3 tracker); "MCP Tasks extension" | *Task* stays for a run's goal specification. Harbor's "task" maps to *case*. |
| **profile** for non-harness profiles | qualify | "sandbox profile", "Seatbelt profile" | Bare *profile* is the harness profile. |
| **thread** | citing only | conversation | Codex term. |
| **arm** | banned | cell | One experimental-unit word. |
| **trace store** for Heniochos's own design | banned | ledger plus `trace` projection | Thesis T1 and Q-9. External backends may be called trace stores. |
| **ledger** for the planning ledger | qualify | "research ledger" for the program file | Meta-plan §3 already distinguishes the research ledger from the run ledger. |
| **T1–T10, H1–H8** without a noun | qualify | "thesis T1", "unit T1", "landscape H1", "unit H1" | Unit ids T1–T3 and H1–H3 collide with theses T1–T10 and landscape hypotheses H1–H8 (proposed finding A3-RF-1). |

### 7.3 Reserved strings and spellings

- **Plane names:** Model, Harness, Run, Compute, Authority, Coordination, Measurement. **Layer names:** Foundation, Surfaces. *Plane* is used for nothing else.
- **Why "Run" and "Compute"** (renamed from the crashed draft's "Runtime" and "Execution"): *runtime* collides three ways (above). An "Execution plane" for sandboxes would collide with "durable execution", which lives in the Run plane. *Compute* follows OpenAI's harness/compute split, a starting source of this unit.
- **Part ids** (lower-case, hyphenated) are those in `parts.csv`. They double as the event-kind namespace prefix: `<part>.<noun>.<verb>`, for example `effects.effect.settled` (proposal for R2).
- **Extension prefix:** event kinds, enum values and method names beginning with `_` are reserved for third-party extensions. Unknown values without the prefix are reserved for future Heniochos versions. This follows ACP's convention: "`_`-prefixed values are reserved for implementation-specific extensions, while unknown non-underscore values are reserved for future ACP variants" (ACP v2 overview, retrieved 2026-10-20T20:32:39Z).
- **Mediation values:** `mediated`, `reported`, `reconstructed`. **Participant classes:** `native`, `hosted`. **Decision verdicts:** `permit`, `deny`, `ask`. **Run outcomes:** `completed`, `failed`, `cancelled`, `budget_exhausted`, `refused`. **Absence markers:** `unknown` and `not-applicable` are distinct values, never `0` or an empty string. All of these are proposals for R2, S3 and H1.
- **Spellings:** *artifact* (never *artefact*), *subagent*, *sandbox*, *harness profile*, *OTel GenAI*, *AGENTS.md*, *SKILL.md*.

### F15 — Core platform terms are overloaded across the sources Heniochos must interoperate with

**Claim:** In the sources read, *session* has at least five meanings, *turn* three, *capability* three non-authority meanings besides the security sense, *agent* four, *harness* two opposite ones, and *runtime*, *step* and *workflow* each conflict with a Heniochos concept, so normative text needs reserved terms and a ban list.
**Status:** VERIFIED
**Evidence class:** official-docs; specification; paper
**Evidence:** [`A3_artifacts/term-collisions.md`](A3_artifacts/term-collisions.md), every row with its verbatim quote and this session's retrieval stamp. For example, OpenAI: "The sandbox session ID identifies the live workspace; it's not the memory conversation ID". Study §2.2: "A harness is not an evaluation harness".
**Retrieved:** 2026-10-20T20:31:46Z – 2026-10-20T20:33:33Z (per row)
**Counter-evidence:** banning common words raises friction for contributors who know vendor vocabulary. The ban applies only to normative text, and every banned term has a mapping row.
**Implication for the spec:** The glossary is normative, and O4 runs a mechanical lint for the banned forms (REQ-ARCH-109).
**Outline delta:** EXTENDS OL-004 (one ecosystem needs one vocabulary).

### 7.4 HarnessHarness jargon: adopted only deliberately

### F16 — Six HarnessHarness concepts are adopted, each re-derived publicly; the rest of its jargon is rejected

**Claim:** Six concepts from the prior program earn adoption because each has a public or first-principles basis and solves a named Heniochos problem, while its notation, IR, level system and plane formalism are rejected as jargon that Heniochos does not need.
**Status:** VERIFIED (as a decision with stated reasons)
**Evidence class:** prior-program; official-docs; paper; operator-statement
**Evidence:**
- HarnessHarness spec §2.0 vocabulary rules, §2.4, §2.7.1–2.7.2 and §2.11 glossary (prior-program, local), read for context only.
- Landscape §3.4: "What carried over well: … the two participant classes (white-box native / black-box hosted), the seven-plane anatomy, typed refusal over silent degradation, durable-before-visible".
- Public re-derivations as listed in the table below.
- The sibling note A4 (unaccepted) independently recommends "Ontology seed as a glossary (A3/X1); enforce spelling mechanically; no formal model in C0" (A4 §2.2, O-02). This is consistent with, not relied upon for, this finding.
**Retrieved:** HarnessHarness spec 2026-10-20T20:39:12Z; landscape 2026-10-20T20:31:33Z; A4 note 2026-10-20T20:39:12Z
**Counter-evidence:** the prior program's formal model was built to make factorial comparisons rigorous, and dropping it risks comparisons that are not like for like. Heniochos keeps the comparability mechanisms (declared participant class, matched budgets, mediation, `not-applicable`) but not the notation.
**Implication for the spec:** Only the adopted terms below appear in Heniochos normative text, and the rejected ones are added to the lint list.
**Outline delta:** CONFIRMS Q-7 (selective concept port, no code port).

| HarnessHarness concept | Heniochos decision | Reason (public or first-principles basis) |
|---|---|---|
| native participant / hosted participant | **Adopted** as is | Component-level factors exist only for white-box participants, so comparisons need the class (thesis T3 vs T4). Public: Cloudflare's external-harness option and study §13.3's inward-host role (F4). |
| class declared, never inferred | **Adopted** as a rule | Inferring a class from observed events would let a native-shaped export pass as transparent. First principles. Public: study §14.4's declared-vs-probed capability records. |
| per-event mediation stamp | **Adopted, renamed values** (`mediated` / `reported` / `reconstructed`) | Eval integrity and audit (F9). The renamed values say who asserted the fact. |
| cross-cutting properties (resource, provenance, model conditioning) | **Adopted as event attributes**, with "model conditioning" renamed to **profile reference** | F8. "Profile reference" names the concrete thing recorded. |
| assumption-debt record | **Adopted** as is | Thesis T5 and meta-plan §5 row 32 already use the term. Landscape §3.1: "the honest designs *declare* it". |
| typed refusal; `n/a` never 0 | **Adopted** as `not-applicable` / `unknown` values and typed run outcomes | Landscape §3.3: "'not scorable' is missing data, not a failure". The registers README applies the same rule to program data ("A blank cell means unknown or not applicable, never zero or passed"). |
| model boundary / environment boundary | **Not adopted**; Model and Compute are planes | Q-20 requires the model adapter and sandbox to be standalone (§3.2). |
| home-plane rule with a total classification function | **Simplified**: each event kind has one owning part (its namespace prefix) | Keeps the useful invariant (one owner per kind) without a formal classifier. A4 O-02 warns against C0 formalism. |
| θ, β, Δ, κ, Ψ notation; policy stack; harness step operators | **Rejected** | Notation that collaborators must learn before reading a requirement. The concepts that matter (factors, matched budgets) have plain names (cell, budget). |
| Harness IR (HIR), compiler, lowering/lifting | **Rejected** for the seed | A large up-front abstraction (A4 O-01). Declarative agent definitions in `compose` cover Q-13. |
| object level / instrument level; "Lab"; comparison plane | **Rejected** | The Harness/Measurement plane split already separates running from comparing. *Plane* is reserved for the seven. |
| configuration (κ) / arm | **Rejected** | *cell* and *replicate* are plain, and *arm* is banned. |
| control "decision point" set {plan, act, …} | **Rejected**; *decision point* means the Authority evaluation point | One meaning per term. |
| *artefact* spelling in identifiers | **Rejected** | One spelling: *artifact*. |

---

## 8. Design-note body for the seed (CONVENTIONS §3)

A3 owns no product part. It owns the vocabulary and the plane/part map, and the §3 items are given for those.

- **Responsibility and boundary:** A3 seeds terms, planes, seams and the part list. X1 converges vocabulary; K7 and U1 own the component model and package graph; R2 owns the event envelope; the owner units in `parts.csv` own each part.
- **Alternatives considered:**
  - (A) Use doc 2's seven planes as Heniochos planes. Rejected: they partition one harness, carry no dependency direction (prior-program spec §2.2.2, read for context), and have no home for hosting or standalone Model and Compute parts (F1, §3.2).
  - (B) Cloudflare's two-way runtime/harness split only. Rejected: no home for authority or measurement (F5, F3).
  - (C) OpenAI's harness/compute split only. Rejected: it puts tracing, recovery, run state and approvals in the harness, which breaks hosted participants and thesis T1 (F2, F5).
  - (D) One plane per landscape pillar. Rejected: pillars are market categories that span seams. Tracing spans Run and Measurement, and hosting spans Harness and Surfaces (§6).
  - (E) **Chosen:** seams-based planes plus Foundation and Surfaces.
- **Interfaces:** §5.2, with standalone-adoption stories.
- **Data model and ledger events:** §4.1 and the envelope sketch in §5.2. Event kinds are namespaced by owning part (§7.3).
- **State transitions:** the run lifecycle seed in §4.2. The effect lifecycle is R3's job (the glossary lists its states).
- **Producers and consumers:** Harness, Coordination, Compute, Authority and Model produce run events through `EventSink`. Measurement and Surfaces consume them through `LedgerReader`. Measurement produces only its own records (scores, experiment results).
- **Failure and recovery (of the vocabulary):**
  - Drift: a note or spec section using a banned form is caught by the O4 lint (REQ-ARCH-109).
  - Boundary disputes: a part claimed by two planes goes to X1, which reclassifies and re-runs the crosswalk.
- **Authority and security obligations:**
  - *capability* is reserved for authority, and only Authority confers it (REQ-ARCH-103).
  - Secrets never enter the ledger or model context (meta-plan §5 row 20, the C0 rule).
  - Mediation keeps reported facts from posing as enforced ones.
- **Resource expectations:** none for A3, which made no paid calls. The ontology commits R2 to measuring the write cost of per-event attributes (F8).
- **Acceptance criteria:**
  - AC-1: every part belongs to exactly one plane or layer. Layer: *engineered* (met in `parts.csv`).
  - AC-2: every pillar maps to ≥ 1 part. Layer: *engineered* (met, F14).
  - AC-3: the spec passes the glossary lint. Layer: *engineered* → *fixture-verified* at O4.
  - AC-4: every standalone part's conformance test runs without the kernel. Layer: *fixture-verified* in build round 1 for C0 parts.
- **Tier hypothesis and build round:** the glossary and seams are C0 and spec-time. Seam interfaces land in `contracts` in build round 1.
- **Theses touched:**

| Thesis | Mark | Why |
|---|---|---|
| T1 one logical ledger | **supports (weak, structural)** | All four decompositions place records, recovery or observability in one durable layer once harness-internal concerns are separated (F2), and the plane model needs no second store. This says nothing about physical feasibility (R2, X3). |
| T2 enforced safety by default | **supports (weak, structural)** | The Compute/Authority split matches OpenAI's trust split, and ACP's client-side permission method lets the host decide (F5). No UX evidence. |
| T3 harness as experimental factor | **supports (weak)** | *Component* is the unit of ablation. Pydantic's composites "come apart the way they went together" (§5.2). |
| T4 hosted participants | **supports structure; weakens "useful fidelity" unless mediation is recorded** | Cloudflare and the study show hosting on a shared substrate (F4). Study §14.4 shows per-harness leaks and uneven verification (F9). |
| T5 profiles and assumption debt | **supports (weak)** | The harness profile and its assumption-debt record get a home in the Model plane. Untested. |
| T6 verification as runtime | **neutral** | `verify` is placed in Harness, and the shared validator/scorer contract is open (open question 3). |
| T7 library of parts | **supports shape; counter-evidence carried** | Production code imports libraries and harness SDKs but not frameworks (F10). Kernel adoption is weakened by the same evidence. |
| T8 integration as moat | **supports (weak)** | One entity model runs from run to trial to experiment (§4.1). Untested against incumbents. |
| T9 TS-first viability | **not touched** | — |
| T10 small live core first | **weakens (mild)** | The tier hypotheses imply 17 C0 parts (F13). |

---

## Open questions

1. **Plane names.** "Run" and "Compute" replace the crashed draft's "Runtime" and "Execution" (§7.3). Resolver: **X1** (no operator ruling needed).
2. **Run granularity for long-lived agents.** Is a chat follow-up a new run in the same conversation (seed default) or a new turn in an open run? How does a Cloudflare-style durable agent identity map? Resolvers: **R2, K1, R5**.
3. **Validator/scorer contract.** Do in-loop validators and offline scorers share one contract or only one outcome vocabulary? Resolvers: **K6, E1**.
4. **Durable memory store.** Where does cross-run memory live: the ledger, the artifact store, or a memory component behind `tools`/`context`? Resolvers: **K5, R2**.
5. **Model calls as effects.** Should model calls be recorded as effects, so that replay never re-calls a model unless forced, or as a separate record kind? Resolvers: **R3, R4**.
6. **Handoffs.** Is an OpenAI-style handoff ("the sandbox agent becomes the active agent for the next turn") a participant switch inside one run or a child run? Resolver: **W1**.
7. **Mediation details.** Final mediation values, and whether `reported` usage counts toward budget enforcement for hosted participants. Resolvers: **H1, H3, T3**.
8. **`contracts` size.** How small can `contracts` stay before it becomes a god-package, and does any seam belong in its owning part instead? Resolvers: **U1, K7**.
9. **C0 size.** Can the 17 C0 parts be cut into minimal per-part slices that fit one decompose-spec round? Resolver: **X4**.
10. **Eval-item naming.** Keep *case* for the eval item, or align with Harbor's *task* for interop at the cost of a fourth sense of "task"? Resolvers: **E1, E3**.
11. **Standalone set.** Accept `budget`, `authority` and `hosting` as standalone-required (F11)? This works within ⚑ Q-20. Resolvers: **K7, U1, X3**.
12. **Package scope.** The npm scope and package names depend on the Q-15 name check. Resolver: **L4**.

No operator ruling is required. No new §Q row is proposed.

## Spec requirements emitted

- REQ-ARCH-100 — The spec defines exactly seven planes (Model, Harness, Run, Compute, Authority, Coordination, Measurement) plus the Foundation and Surfaces layers, and assigns every part to exactly one of them. · engineered · C0 · F1, F6
- REQ-ARCH-101 — Harness-plane parts keep no durable state of their own. Anything that must survive a process restart is recorded through Run-plane contracts, and harness state is rebuildable as a ledger projection. · fixture-verified · C0 · F2
- REQ-ARCH-102 — A run's model-directed filesystem, shell and network effects execute only through a Compute-plane `ExecHandle`, never directly from Harness-plane code. · fixture-verified · C0 · F1, F2
- REQ-ARCH-103 — Every proposed effect of a run, native or hosted, is decided by one Authority-plane decision point before dispatch. No harness, compute instance or model output can grant authority. · fixture-verified · C0 · F5
- REQ-ARCH-104 — A run's harness slot is filled by a `Participant`. The kernel (native) and hosting adapters (hosted) both implement it, and the other planes interact with a run only through it and the Run-plane sinks. · fixture-verified · C0 (contract; hosted adapters C1) · F4
- REQ-ARCH-105 — Each run records its participant's class (`native` or `hosted`) as declared at start. The class is never inferred from observed behaviour. · engineered · C1 · F9, F16
- REQ-ARCH-106 — Every ledger event carries a mediation value (`mediated`, `reported`, `reconstructed`). Evals, audits and budget enforcement declare which values they accept, and `reported` facts never count as gated effects. · fixture-verified · C1 · F9
- REQ-ARCH-107 — The ledger-event envelope reserves `resource`, `provenance` and `profile` attributes. Absence is recorded as `unknown`, never as zero. · engineered · C0 · F8
- REQ-ARCH-108 — Entities follow conversation ⊃ run ⊃ turn ⊃ step with stable ids. A trial owns exactly one run, and a child run carries its parent run id. · engineered · C0 · F7
- REQ-ARCH-109 — The A3/X1 glossary is normative. The spec uses its reserved terms and spellings, and an O4 lint fails on the banned forms listed in §7.2 and §7.4. · engineered · C0 · F15, F16
- REQ-ARCH-110 — Every part marked standalone ships a standalone contract, docs page, adoption example and conformance test that runs without the kernel, the reference agent, or any part outside its declared dependencies. · fixture-verified · C0 for C0 parts, otherwise the part's tier · F10, F12
- REQ-ARCH-111 — `budget`, `authority` and `hosting` are designed as standalone parts in addition to Q-20's six subsystems, pending K7/U1 confirmation. · fixture-verified · part's tier · F11
- REQ-ARCH-112 — The package graph is acyclic. No part depends on `kernel`, `reference-agent`, `server`, `web`, `expose` or `sdk`, and `sdk` adds no semantics beyond re-exports. · engineered · C0 · F10, F12
- REQ-ARCH-113 — `contracts` contains only types, schemas and seam interfaces, with no I/O, and every cross-plane seam type is defined there. · engineered · C0 · F12
- REQ-ARCH-114 — All parts live in one repository and share one event model and one docs site, with backends and engine adapters as separate packages so that core parts carry no vendor SDK dependency. · engineered · C0 · F12
- REQ-ARCH-115 — Anything that creates or relates several runs belongs to the Coordination plane and links runs through ledger parent/child references. A child run may execute in the parent's process. · fixture-verified · C1 · F1, F10
- REQ-ARCH-116 — Measurement-plane parts read run events without modifying them and append only their own record kinds. · fixture-verified · C0 (evals) · F3
- REQ-ARCH-117 — In-loop validators and offline scorers use one outcome vocabulary that distinguishes `not-scorable` (missing data) from failure. · engineered · C0 · F3, F16
- REQ-ARCH-118 — The spec keeps a pillar → plane → part traceability table in which every landscape pillar maps to at least one part. · engineered · C0 · F14
- REQ-ARCH-119 — When a run needs approval, Authority records the `ask` decision, the participant's run enters `awaiting_decision`, and Surfaces present it. Hosting adapters route foreign permission requests (for example ACP `session/request_permission`, SDK hooks) into the same decision point. · fixture-verified · C0 (native), C1 (hosted) · F5
- REQ-ARCH-120 — Participants emit events only to the run ledger. OTel export is a Measurement projection, and `conversation.id` maps to `gen_ai.conversation.id`. · fixture-verified · C1 · F2, F7
- REQ-ARCH-121 — Event kinds are namespaced `<part>.<noun>.<verb>` by their single owning part, and `_`-prefixed kinds and enum values are reserved for third-party extensions. · engineered · C0 · F15, F16
- REQ-ARCH-122 — Run outcomes are typed (`completed`, `failed`, `cancelled`, `budget_exhausted`, `refused`), never a generic error. · engineered · C0 · F7, F16

## Proposed register entries

**sources.csv**
```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-A3-001,local-only-docs/HarnessHarness/docs/2_Harness_Engineering_Genealogy_Anatomy_2026_Frontier_v2.md,"Harness Engineering: Genealogy, Anatomy, and the 2026 Frontier (doc 2, canonical v2)",HarnessHarness prior program (local),2026-10-20T20:31:33Z,HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec; sha256 cec0bafee88c99a6…,prior-program,Local only (collaborators cannot see it); sections §1 §4 §5.4-5.11 §7 §8 §11 read; load-bearing uses re-derived publicly
SRC-A3-002,local-only-docs/HarnessHarness/spec/sections/02-ontology-formal-model.md,HarnessHarness canonical spec §2 Ontology and formal model,HarnessHarness prior program (local),2026-10-20T20:39:12Z,HarnessHarness@7dbf63c030af73e44922b0e5d8c8fe95f0ca0cec; sha256 68337cf6eb97a7b2…,prior-program,Local only; read for context and jargon decisions; §2.0-2.5.2 §2.7.1-2.7.2 §2.11
SRC-A3-003,https://arxiv.org/abs/2609.00006,"Harness Engineering: Anatomy, Architecture, and Evolution of Coding Agents -- A Source-Code Study of Eleven Systems (abstract page)",arXiv (Barbaste et al.),2026-10-20T20:31:38Z,v1 submitted 2026-07-15,paper,Abstract page only
SRC-A3-004,https://arxiv.org/html/2609.00006v1,"Harness Engineering: Anatomy, Architecture, and Evolution of Coding Agents -- A Source-Code Study of Eleven Systems (HTML full text)",arXiv (Barbaste et al.),2026-10-20T20:31:46Z,v1,paper,Read §2.1-2.3 §13.2 §13.3 §14.2 §14.4 §16.7-16.9 only; preprint; full read is P11's
SRC-A3-005,https://developers.cloudflare.com/agents/harnesses/,Harnesses (Cloudflare Agents docs),Cloudflare,2026-10-20T20:32:16Z,page last updated 2026-10-12,official-docs,Docs-level; Cloudflare sandbox products not on this page
SRC-A3-006,https://developers.openai.com/api/docs/guides/agents/sandboxes,Sandbox Agents (Agents SDK guide),OpenAI,2026-10-20T20:32:24Z,undated page,official-docs,Docs-level; OpenAI-managed Agents API harness not read
SRC-A3-007,https://agentclientprotocol.com/protocol/v2/overview,ACP v2 Overview,Agent Client Protocol project,2026-10-20T20:32:39Z,protocol v2 (page undated),specification,Overview page only; linked sub-pages not read
SRC-A3-008,https://code.claude.com/docs/en/agent-sdk/agent-loop,How the agent loop works (Claude Agent SDK),Anthropic,2026-10-20T20:32:39Z,undated page,official-docs,Top sections read (loop; turns; message types)
SRC-A3-009,https://developers.openai.com/codex/app-server,"Codex app-server (core primitives, lifecycle, thread and turn APIs)",OpenAI,2026-10-20T20:32:48Z,undated page,official-docs,Primitives and lifecycle sections read; approval hooks not checked
SRC-A3-010,https://pydantic.dev/docs/ai/harness,Pydantic AI Harness,Pydantic,2026-10-20T20:32:55Z,undated page,official-docs,Landing page only
SRC-A3-011,https://harborframework.com/docs/core-concepts,Harbor Core concepts,Harbor framework,2026-10-20T20:33:00Z,undated page,official-docs,Concepts page only
SRC-A3-012,https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-spans.md,Semantic conventions for generative client AI spans,OpenTelemetry,2026-10-20T20:33:13Z,main; last commit touching file 0b9555d1c8665d5383a10d09a75625766564cea6 (2026-10-17),specification,Status Development; only conversation.id and a few attributes checked
SRC-A3-013,https://ai-sdk.dev/docs/agents/workflow-agent,WorkflowAgent (@ai-sdk/workflow),Vercel,2026-10-20T20:33:33Z,requires Workflow 5,official-docs,Top sections read
SRC-A3-014,docs/1_meta_plan.md,Heniochos research & design meta-plan,Coordinator,2026-10-20T20:31:33Z,repo@f6c436a,operator-statement,§2-5 and §8 read
SRC-A3-015,docs/planning/DECISIONS.md,Operator decisions,Coordinator (operator rulings),2026-10-20T20:31:33Z,repo@f6c436a,operator-statement,Q-18 to Q-20 read
SRC-A3-016,docs/research/A4_prior_program_lessons.md,A4 prior-program lessons (unaccepted at read time),A4 worker,2026-10-20T20:39:12Z,working tree at repo@f6c436a (untracked),prior-program,Unaccepted sibling note; consistency check only; §2 read
```

**findings.csv**
```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
A3-RF-1,A3,minor,"Identifier collision: unit ids T1-T3 and H1-H3 reuse the labels of theses T1-T10 and landscape hypotheses H1-H8",open,"Ambiguous references in notes and the spec (e.g. 'T3' = thesis or unit)",CONVENTIONS amendment or X1 glossary: always write 'thesis T1' / 'unit T1' / 'landscape H1',docs/design/A3_ontology_seed.md §7.2
A3-RF-2,A3,minor,"Landscape §3.1 says Cloudflare and OpenAI 'draw the same line'; they assign tracing, recovery, run state and message persistence differently",open,Spec text derived from §3.1 would misstate the runtime/harness seam (OL-054),X1 then O1 (spec architecture section),docs/design/A3_ontology_seed.md F2
A3-RF-3,A3,note,"Q-20's standalone list omits budget, authority and hosting, without which a hand-rolled loop adopting sandbox+ledger has no decision point or cost cap",open,Within ⚑ Q-20; extends rather than relitigates,K7 and U1 (then X3),docs/design/A3_ontology_seed.md F11
A3-RF-4,A3,note,Meta-plan tier hypotheses imply 17 of 37 parts at C0,open,Risk to thesis T10 (small live core),X4,docs/design/A3_ontology_seed.md F13
```

**observation-obligations.csv**
```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-A3-01,Do the wave-1 audits (P1-P11) surface any responsibility that fits none of the seven planes or the Foundation/Surfaces layers?,X1,After wave 1 notes are accepted,Crosswalk re-run over the P-unit slice tables with any reclassification recorded,Final plane list in the spec,docs/research/X1_* (X1 note),open
OBS-A3-02,Have the vendor vocabularies cited in the glossary changed (Cloudflare harness page; ACP v2; OTel GenAI conversation.id; Codex app-server primitives)?,X5,Immediately before O1,Dated re-fetch of SRC-A3-005/007/009/012 with deltas,Glossary mapping columns,docs/research/X5_* (landscape delta),open
OBS-A3-03,Does the spec pass the glossary lint for the banned forms of A3 §7.2/§7.4?,O4,At O4,Lint output over the spec draft,Readiness (REQ-ARCH-109),O4 readiness audit,open
```

**resource-log.csv**
```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
A3,inference_usd,,USD,not-measured,"A3 recovery worker b10eeb4c session; no metered usage visible to the worker; blank is unknown, never zero; no paid API calls made",2026-10-20T20:49:37Z
A3,elapsed_minutes,20,,estimate,"A3 recovery session wall clock from 2026-10-20T20:30:08Z to note completion; excludes the abandoned dispatch d175e195",2026-10-20T20:49:37Z
```
