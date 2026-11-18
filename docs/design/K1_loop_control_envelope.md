# K1 — Agent loop, control strategies and the execution envelope

**Stream:** K · **Kind:** design
**Researched:** 2026-10-22
**Author:** K1 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** K1
**Allocated REQ range:** REQ-KRN-100 … REQ-KRN-199
**Pins:**
- Code read at an A2 pin: `SWE-agent/mini-swe-agent@04d809ceab9df28f9adaed044884180159172930` (A2 PIN-049; clone `~/heniochos-audits/SWE-agent__mini-swe-agent`), `src/minisweagent/agents/default.py` lines 90–152 only, read 2026-10-22T02:32:55Z. No other code was read; every other code-level claim is cited through the accepted note that read it.
- Web sources fetched by this unit (new `SRC-K1-nnn` rows): arXiv 2512.24601v3, "Recursive Language Models" (abstract page 2026-10-22T02:30:39Z; HTML v3 2026-10-22T02:30:45Z, 1,902,061 bytes, sha256 `135aebe31e6a639172cf1a4223667a9bcd6c292e3c63854a8d48b031df3a1672`; text conversion `docs/planning/work/K1/arxiv-2512.24601v3.txt`, sha256 `c34426e2f1ac39ac1748c55c018d9dbe6f74cbceacbb9af9f534ff269c75444a`, cited as `txt L<n>`); Anthropic, "Building effective agents" (page dated Dec 19, 2024, fetched 2026-10-22T02:31:26Z); arXiv 2305.18323v1, "ReWOO" (abstract, 2026-10-22T02:31:44Z); arXiv 2402.01030v4, "CodeAct: Executable Code Actions Elicit Better LLM Agents" (abstract, 2026-10-22T02:31:50Z).
- Accepted notes read at the anchors cited (no whole-note reads): A3, A4, P1, P2, P3, P5, P6, P7, P8, P9, P10, P11, P12, R1, S1, E1. Registers: `docs/planning/registers/findings.csv` (last row per id; errata FND-P3-015, FND-P6-014, FND-P11-023 applied).
- Program files: `docs/1_meta_plan.md` §4, §5, §8; `docs/research/CONVENTIONS.md`; `docs/research-ledger.md` §0; `docs/planning/DECISIONS.md` Q-16–Q-21, Q-41, Q-42; `docs/OUTLINE_TRACE.md` rows OL-005, OL-054, OL-055, OL-111, OL-118; `docs/0_landscape_and_scope.md` §3.1, §3.3, §3.4.

**Confidence overall:** medium. The contracts rest on verified loop, budget and exit mechanisms from sixteen accepted notes and one code read, so the shapes are well grounded. What is not grounded is value: no strategy comparison has been run, the default execution-envelope values are uncalibrated proposals, and the event-volume cost of the taxonomy is R2's to measure.

---

## 0. Scope, method and how to read this

- **Unit.** K1 designs three things the A3 part map assigns to it (`docs/design/A3_ontology_seed.md` §3.1, §7.1; `A3_artifacts/parts.csv` rows `kernel` and `budget`): (1) the **kernel loop** (the optional `kernel` composition, which is the native `Participant`); (2) the **control-strategy contract** and the initial strategy family; (3) the **execution envelope**: budgets (co-owned with T3, which owns the meter and accounting), stop, retry and timeouts, invariants, output validation, steering and interrupts. It also delivers the typed terminal-state taxonomy, the event-taxonomy draft for loop events, the state machines, the comparison with the eleven-system study's scaffold and 18 recommendations, and the strategy comparison and measurement plan for E2.
- **Not K1's.** Context assembly and compaction (K2), the tool registry, argument pipeline and code-mode isolate (K3), model adapters, profiles and usage records (K4), instruction loading (K5), validators and task contracts (K6), the component model and definition schema (K7), the event envelope and storage (R2), effect lifecycle and replay (R3, R4), subagent semantics (W1), cross-run workflows (W2), hosting adapters (H1), budget accounting internals (T3). Each is named where K1's contracts touch it.
- **Method.** Design synthesis over accepted research. Anchors were read, not whole notes; the read log and stamps are in `docs/planning/work/K1/progress.md`. One code read at an A2 pin (mini-swe-agent's loop) to check the typed-exit mechanism the scaffold comparison relies on. Four public sources were fetched for strategy families the accepted notes do not cover (RLM, ReWOO, CodeAct) and for the workflow/agent distinction. No subagent fan-out, no spike, no paid call.
- **Vocabulary.** A3's glossary is used throughout (`docs/design/A3_ontology_seed.md` §7). In particular: *run ⊃ turn ⊃ step*, where a step is one model-call cycle; *execution envelope* (never bare "envelope"); *participant*; *effect*; *decision point*. The brief's "workflow/FSM" strategy is named **`state-graph`** here, because A3 §7.2 reserves *workflow* for W2's cross-run graphs.
- **Reading order.** §1 answers in brief. §2 carries the evidence findings F1–F16. §3–§5 are the three owned parts, each with the CONVENTIONS §3 design body. §6 is the typed terminal and failure taxonomy with its exhaustiveness table. §7 is the event taxonomy and state machines. §8 compares the design with the scaffold and the 18 recommendations. §9 is the strategy comparison and measurement plan. Closing sections follow CONVENTIONS §6.
- **Confidentiality.** No proprietary prior-project material was used. Lessons the landscape states generically (§3.3–§3.4) are supported here by public sources or written derivations.

## 1. Summary

1. **Kernel loop (§3).** The `kernel` is an optional composition and the native `Participant`. It is a small deterministic driver.
   - Each step it admits the run, asks the bound strategy for one typed directive, puts the directive through the execution envelope's guard, executes it with injected parts (model, context, tools, validators, `DecisionPoint`, `ExecHandle`, `EffectGate`, `EventSink`), and folds the resulting facts back.
   - It ends every run with exactly one typed `TerminalOutcome`.
   - It holds no durable state, no authority and no provider.
   - Every mechanism it relies on is reachable without it: the guard in `budget`, the types in `contracts`, and strategies that depend only on `contracts`. That is how it stays optional under Q-20 and G1-1 (F1–F3).
2. **Control strategies (§4).** One contract, `ControlStrategy`: pure `init`, `decide` and `reduce` over ledger-projected state, emitting directives such as `model_step`, `dispatch`, `validate`, `finish` and `give_up`. Strategies never call a model or a tool, so they are swappable by data and comparable under one execution envelope (F4, F5).
   - **C0:** `tool-loop` and `verify-retry` (the deterministic execution envelope as a combinator).
   - **C1:** `plan-execute`, `state-graph` (the brief's "workflow/FSM") and `code-mode`, whose `recursion` knob gives RLM-style sub-calls.
3. **Execution envelope (§5).** What it holds:
   - a finite, recorded budget over thirteen dimensions, reserved before each call and checked before any wrapper, with children carved and charged on append and unpriced spend refused as typed;
   - three loop-shape guards plus a no-progress window;
   - one bounded, recorded retry policy;
   - timeouts that say whether a stop was hard or cooperative;
   - ten invariants;
   - output validation (a truncation guard, sticky `max_tokens`, bounded repair);
   - steering at step boundaries and bottom-up cancellation.

   No new part is proposed: types go in `contracts`, the guard in `budget` (T3 meter, K1 semantics) and driver mechanics in `kernel` (F6–F10).
4. **Typed termination (§6).** A3's five outcome kinds are kept, each with a closed reason and a cause class (`subject`, `infrastructure`, `instrument`, `policy`, `operator`, `unknown`) so that E1 and E2 can score from the record. Driver stops (fence lost, crash, eviction) are not outcomes. A 41-row handling table with a default row proves exhaustiveness (F11; OL-118).
5. **Events and state machines (§7).** Loop events fit R1's families. Directives ride in the payloads of the events that execute them. The deviation proposal for R2 is a five-kind `kernel` control family and three `budget` kinds (F12). The note gives Mermaid machines for the run, the turn, the step, one budget dimension and two combinators.
6. **Scaffold and recommendations (§8).** The paper's 82-line scaffold has the right shape, and each of its six defects maps to one execution-envelope or part rule. Of the 18 recommendations, thirteen carry a K1 design element and five are routed wholly to other owners (F13).
7. **Measurement (§9).** Strategies are compared as a factor under a runtime-enforced identical execution envelope at three budget levels. The record carries cause-typed exits, purpose-tagged usage, tail costs and replicates, and five hypotheses are handed to E2 (F14). Nothing was run.
8. **Outputs.** 16 findings (F1–F16; 18 proposed register rows), REQ-KRN-100 … REQ-KRN-133, seven observation obligations, four new sources. No operator ruling is needed. One cross-unit conflict is found (approval durability, P7 REQ-POS-805 against P5 REQ-POS-520) and routed to S7.

## 2. Evidence findings

Read window for every finding that cites an accepted note (Q-30): 2026-10-22T02:26:26Z–2026-10-22T02:30:26Z (WIP heartbeats). The single code read is stamped 2026-10-22T02:32:55Z. Web fetches carry their own single-point stamps. Code-level claims about other projects are cited through the note that read them, at that note's A2 pin.

### F1 — Every loop read is a deterministic driver around one stochastic call, and almost none bounds tokens or cost by default

**Claim:** In all thirteen loops audited by the accepted notes, host code drives a run one model call per step and ends it on a small set of typed conditions. At most they bound steps, turns, iterations or wall time. Only the Claude Agent SDK documents a cost ceiling, and none reserves budget before dispatch.
**Status:** VERIFIED (each loop was verified in the cited note; the synthesis is this note's)
**Evidence class:** inspected-code; official-docs; derivation
**Evidence:**
- mini-swe-agent, read at its pin: step, cost and wall-time limits are checked before each model call (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L130-L147`). The run ends only when an `exit` message is appended, and each limit is guarded by `0 <`, so a zero value disables it (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L96-L124`).
- pi: four end conditions and no step, token or cost ceiling (`docs/research/P3_pi_openclaw.md` F3). Under erratum FND-P3-015, `terminate` only clears pending tool calls, so it is a hint, not an exit.
- OpenClaw: a 48 h run timeout, an exec timeout and repetition guards, with no token or cost ceiling (P3 F28).
- OpenAI Agents JS: a typed four-way next step and `maxTurns` 10, with no token or cost ceiling (`docs/research/P6_vendor_harness_sdks.md` F1).
- Codex: no step, token or cost ceiling (P6 F18).
- Claude Agent SDK (docs-only): `maxTurns` and `maxBudgetUsd`, both unlimited by default and checked after each response (P6 F27). Under FND-P6-014, overshoot is one response plus whatever running subagents spend before they stop.
- DeepSeek Harness: typed turn outcomes and no ceiling (`docs/research/P2_deepseek_harness_cordis.md` F2).
- Pydantic AI: `request_limit` 50, checked before any wrapper, with token and cost limits off (`docs/research/P5_batteries_harness_libraries.md` F3).
- Deep Agents JS: a recursion limit only (P5 F14).
- MAF: 40 round trips, 3 consecutive errors, and optional call and duration limits checked after a batch (P5 F28).
- AI SDK v7: stop predicates, a default of 20 steps for `ToolLoopAgent`, and no token or cost condition (`docs/research/P7_ts_durable_runtimes.md` F15).
- LangGraph: a superstep count only (`docs/research/P10_orchestration_platform_screen.md` F2).
- Mastra: optional `maxSteps` plus timeouts, with no token or cost ceiling (`docs/research/P1_mastra_voltagent.md` F3).
- Hermes: unlimited iterations by default in code (`docs/research/P9_learning_loop_harnesses.md` F8).
**Retrieved:** notes 2026-10-22T02:26:26Z–02:30:26Z; code 2026-10-22T02:32:55Z
**Counter-evidence:** Cost ceilings do exist: the Claude Agent SDK's USD budget (P6 F27) and Pydantic's `SpendLimits` brake (P5 F3). MAF and OpenClaw add loop-shape guards. None of them reserves before dispatch or carves child budgets (P5 §5.1 "Budgets" row; `docs/research/P8_meta_harnesses.md` F26).
**Implication for the spec:** The kernel is a deterministic driver whose only stochastic operation is the model call. The execution envelope enforces a multi-dimensional, finite budget as an invariant outside every control strategy (REQ-KRN-102, REQ-KRN-112).
**Outline delta:** CONFIRMS OL-111 (the stochastic step is innermost and bounded); EXTENDS meta-plan §5 row 4 with thirteen budget profiles.

### F2 — The kernel stays optional only if every mechanism it relies on is reachable without it

**Claim:** Q-20 and G1-1 make standalone parts the primary way to adopt Heniochos. Production harnesses import libraries, not loop-owning frameworks, and `budget` is among the first parts a hand-rolled harness would adopt. So the kernel must be one `Participant` implementation among several, and every mechanism it uses (budget guards, typed terminal outcomes, the strategy contract) must be importable from a part or from `contracts` without the kernel.
**Status:** VERIFIED (as a derivation over operator statements and verified findings)
**Evidence class:** operator-statement; paper; derivation
**Evidence:**
- DECISIONS Q-20: "The opinionated kernel and the reference agent are optional compositions of those parts. A hand-rolled loop can still adopt the ledger, sandbox and evals."
- Q-21 G1-1: adopters take parts "with or without the kernel", and "Standalone adoption becomes the first acceptance test (U1, K7)". G1-3: product defaults live in the compositions, and "any hook the product needs becomes a typed public seam".
- A3 F4 (the harness slot has three fillers; the kernel is one `Participant`) and A3 F10 (parts are libraries with injected seams).
- `docs/research/P11_eleven_system_study.md` F3 (no framework imports across about 4M lines) and F22 (budget, authority, context, sandbox and hosting first, each with a kit run against a loop of about 100 lines).
- `docs/research/P12_positioning_and_g1_readout.md` F1 (the persona adopts parts, not a framework).
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** Builders may copy a dozen-line mechanism such as cheap caps instead of importing it (P11 F22 counter-evidence). Products built on pi's published loop forked it (P3 F35). Both argue that the standalone surface must be small and stable, not that it is unnecessary.
**Implication for the spec:** The enforcement core of the execution envelope is a loop-agnostic guard API in `budget`, and its types (terminal outcomes, directives, strategy contract) are in `contracts`. The kernel wires these and owns nothing a hand-rolled loop needs (REQ-KRN-100, REQ-KRN-124).
**Outline delta:** CONFIRMS OL-054 (the harness slot is a first-class seam) and Q-20; EXTENDS OL-036.

### F3 — The kernel's typed decision seams are its product; any policy inside it must be injectable or switchable off

**Claim:** pi's public seams (a never-throw stream function, projection, request preparation, a typed turn-finish decision, steering and follow-up queues, tool hooks) are the cleanest public kernel surface. OpenClaw's fork adds the seams that were missing: batch admission, turn-completion override, deferred-tool hydration, a post-outcome hook that also fires for calls that never ran, loop guards that survive retries, and a split between local and provider errors. A nested retry inside the embedded loop was a hazard the host had to switch off.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via P3, P5, P6); derivation (P3 F35)
**Evidence:** P3 F2 (pi seams, including "Must not throw … Failures must be encoded in the returned stream"); P3 F19 (fork additions); P3 F18 (nested retry hazard); P3 F35 (seam stability, policy neutrality, host-overridable decisions, protocol boundary); P5 F1 (declared ordering) and F14 (named stack, with replacement before exclusion); P6 F1 (typed error handlers for `maxTurns`, `modelRefusal` and `invalidFinalOutput`).
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** OpenClaw kept these hooks internal, not in its plugin SDK (P3 F19 counter-evidence). Every additional seam is surface that must stay stable (REQ-POS-325).
**Implication for the spec:** Decisions are exposed as typed seams with defaults, never hard-coded. The kernel wraps every seam so that a throw becomes a typed `seam_fault` failure, making pi's "must not throw" hold by construction. Retry is one injectable policy (REQ-KRN-117, REQ-KRN-123).
**Outline delta:** EXTENDS meta-plan §5 row 4 (the execution envelope's seam set); CONFIRMS FND-P3-004.

### F4 — Five control shapes are shipped or published; they differ only in who chooses the next action, so one decision contract covers them all

**Claim:** The shapes are:
- **tool-loop:** the model chooses each next action (every loop in F1);
- **plan-execute:** one planning call emits a plan that executes with fewer model calls (ReWOO);
- **state-graph:** host code advances through declared states around model calls (Mastra's loop as a `dowhile` workflow; goose's operation state machine; LangGraph and MAF supersteps);
- **deterministic envelope (verify-retry):** an outer loop re-runs the inner loop until a predicate or judge passes (MAF's outer loop; the evaluator-optimizer pattern);
- **code-mode / RLM:** the model writes code that an interpreter runs, possibly calling the model recursively (CodeAct; RLM; pi-codemode; Cloudflare codemode).

In every shape the model's output is a proposal, and deterministic code decides what runs next.
**Status:** VERIFIED (mechanisms); the unification is a derivation
**Evidence class:** official-docs; paper; inspected-code (via notes); derivation
**Evidence:**
- Anthropic, "Building effective agents" (fetched 2026-10-22T02:31:26Z): "Workflows are systems where LLMs and tools are orchestrated through predefined code paths", whereas agents "dynamically direct their own processes and tool usage". Agents "are typically just LLMs using tools based on environmental feedback in a loop", and "it's also common to include stopping conditions (such as a maximum number of iterations)". In the evaluator-optimizer pattern, "one LLM call generates a response while another provides evaluation and feedback in a loop".
- ReWOO abstract (arXiv 2305.18323v1, 2026-10-22T02:31:44Z): it "detaches the reasoning process from external observations, thus significantly reducing token consumption".
- CodeAct abstract (arXiv 2402.01030v4, 2026-10-22T02:31:50Z): it uses "executable Python code to consolidate LLM agents' actions into a unified action space".
- RLM (arXiv 2512.24601v3): a "persistent REPL programming environment with a variable containing the user prompt as a string and a function for invoking a sub-RLM" (txt L80). Only constant-size metadata about the output returns to the root model (txt L82). Iteration stops when the code sets `Final` (txt L84).
- State-graph precedents: P1 F2 (the Mastra loop is `dowhile(iteration, continuation predicate)`); P9 §4.2 goose loop row and §4.4 D7 (goose's turn is "an ordered, re-entrant state machine of operations"); P10 F1 and F11 (two independent superstep runtimes with typed exits).
- Verify-retry precedents: P5 F28 (MAF's optional outer loop, capped at 10 iterations); P11 §4 patterns 10 (Reflection Loop) and 19 (Outer Verification Loop).
- Code-mode precedents: P3 F11 (pi-codemode); P7 F4 and F5 (Cloudflare codemode replay log and isolate).
**Retrieved:** notes 2026-10-22T02:26:26Z–02:30:26Z; web as stamped above; RLM 2026-10-22T02:30:45Z
**Counter-evidence:** Anthropic's page now carries a banner saying the tooling landscape has changed since December 2024, and P11 treats vendor guidance as a hypothesis (P11 §3 Observation 10). ReWOO, CodeAct and RLM report benchmark gains that Heniochos has not reproduced, so none of their numbers is used here. Orchestrator-workers makes a model the controller (A4 F17 counter-evidence). That case still fits, because a model-chosen action becomes a directive that a deterministic admission check accepts or refuses.
**Implication for the spec:** `ControlStrategy` is a pure decision function over ledger-projected state that emits typed directives, and the kernel executes every directive through the execution envelope. Swapping strategies changes only the decision function (REQ-KRN-106, REQ-KRN-110).
**Outline delta:** EXTENDS meta-plan §5 row 4 (a strategy family); CONFIRMS OL-111.

### F5 — A strategy is an experimental factor only if it is identified by data, versioned, and every knob has an effect test

**Claim:** Thesis T3 needs strategy choice to be a recorded factor. Today it is a code path, profiles carry no provenance, and loop defaults differ silently by language. So a strategy needs a stable id, a version, a declared knob schema with an effect test per knob, and its resolved binding recorded at run start.
**Status:** VERIFIED (as a derivation over the cited findings)
**Evidence class:** derivation; inspected-code (via notes)
**Evidence:** A3 §7.1 ("component … The unit of ablation for thesis T3"); `docs/research/A4_prior_program_lessons.md` F20 (first-principles part: a knob with no runtime reader has zero true effect, so a measured effect is noise); OL-114; P5 F15 and §5.2 (harness profiles with no provenance or expiry); P10 F2 ("a cross-language default that differs by 400× is an avoidable portability trap"); P9 F8 (record the effective budget at run start so documentation drift cannot hide an unbounded run); P12 REQ-POS-1406 (definitions are content-addressed, and C0 records the hash of each loaded definition).
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** Effect tests cost fixture work per knob. A strategy with many knobs inflates the factor space, which is E2's multiple-comparison problem.
**Implication for the spec:** REQ-KRN-107 and REQ-KRN-108. Strategies ship few knobs, each with a registered reader and an effect test.
**Outline delta:** CONFIRMS OL-114 for strategy and execution-envelope knobs.

### F6 — Budgets must be multi-dimensional, reserved before dispatch, checked before any wrapper, finite by default, carved for children, and typed when unpriced

**Claim:** The verified mechanisms each cover only part of the requirement:
- Pydantic checks before wrappers but only brakes;
- MAF counts approval waits but checks after a batch;
- Claude reserves nothing and overshoots by one response plus running subagents;
- no host carves child budgets;
- OpenHands rolls child spend up only at child exit, and its delegate children are uncapped;
- Mastra's "cap, never expand" rule covers steps only;
- Hermes is unbounded by default;
- unpriced calls read as zero in several places.
**Status:** VERIFIED (each mechanism verified in the cited note, with errata applied)
**Evidence class:** inspected-code (via notes); official-docs (Claude, docs-only)
**Evidence:** P5 F3 (step check before wrappers; "a brake on a runaway loop, not an accounting ledger"); P5 F28 (wall clock includes approval waits; a 20-call batch can exceed a limit of 10); P6 F27 with FND-P6-014; P8 F26 with FND-P8-005; P11 F20 with FND-P11-023; P1 F3 ("the supervisor's model can reduce, but never expand, the developer-defined step budget"); P9 F8; P8 REQ-POS-1003 (usage provenance; unpriced spend under a budget is a typed refusal); P11 F16 (mini-swe-agent raises on unpriced models by default, but `ignore_errors` restores 0.0); P10 F2.
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** Reservation depends on a pre-call cost estimate, which can be wrong in either direction. Hosted participants allow only turn-granular enforcement (P8 §8 break point 2). Finite defaults can end legitimate long runs early, so the execution envelope needs a "yield to the principal" option alongside "end".
**Implication for the spec:** REQ-KRN-112 to REQ-KRN-115. Budget accounting internals are T3's. K1 fixes the semantics the loop relies on.
**Outline delta:** EXTENDS OL-033 (budget propagation) and meta-plan §5 row 4.

### F7 — Retry must be one interceptable, bounded and recorded policy, because nested retries compound side effects

**Claim:** Shipped loops either retry only when a listener says so (DeepSeek Harness), retry inside an embedded loop that the host must then disable (pi in OpenClaw), or attach retry policies to nodes (LangGraph). Interrupted streams are recovered either by "continue from partial" or by retry (Cloudflare).
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes)
**Evidence:** P2 F2 (retry only when an `agent/request-error` listener returns `retry`) and REQ-POS-202; P3 F18 (OpenClaw disabled pi's nested auto-retry) and REQ-POS-327; P7 F3 (`recoveryKind` `"retry" | "continue"`, bounded by `maxAttempts`, `noProgressTimeoutMs`, `maxRecoveryWork` and `maxInterruptedAttempts`) and REQ-POS-803 (fatal, retryable and transient classes with a durable attempt count); P10 F2 (`RetryPolicy`: 3 attempts, 0.5 s initial delay, ×2 backoff, 128 s cap, jitter); P5 F28 (3 consecutive errors per request).
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** A model adapter (K4) or provider SDK may retry transport errors internally. That is acceptable only if K4 exposes it as a switchable policy whose attempts are recorded (REQ-POS-327), which is a K4 obligation.
**Implication for the spec:** REQ-KRN-117 and REQ-KRN-118.
**Outline delta:** EXTENDS meta-plan §5 row 4 (stop/retry).

### F8 — Tool timeouts are cooperative, so hard stops belong to the sandbox or process layer, and wall time must include waits

**Claim:** A tool-level timeout cannot stop work that ignores cancellation. Only the process or sandbox layer can hard-stop a command. Wall-clock limits that leave out approval waits let unattended runs stall without bound.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes and the pinned read)
**Evidence:** P2 F3 ("cannot hard-stop downstream work"; "Hard termination belongs to the sandbox or process layer"); P5 F28 (duration includes approval waits "so unattended sessions stay bounded"); P3 F28 (1,800 s exec timeout); P6 F3 (`error_as_result` versus `raise_exception` timeout behaviours); P1 F3 (`step`, `total` and `firstChunk` timeouts); mini-swe-agent checks wall time before each call (`SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L130-L147`).
**Retrieved:** notes 2026-10-22T02:26:26Z–02:30:26Z; code 2026-10-22T02:32:55Z
**Counter-evidence:** Counting human waits against wall time can end a run because a reviewer was slow. That is why the approval deadline is a separate limit with a typed default (deny), as P8 REQ-POS-1001 requires.
**Implication for the spec:** REQ-KRN-119.
**Outline delta:** EXTENDS meta-plan §5 row 4 (timeouts).

### F9 — Steering, follow-up and interrupt are distinct inputs; approval waits are durable effect states, and resume must never re-run user code

**Claim:** Codex steers by appending input to the in-flight turn and interrupts by cancelling it. pi and Cloudflare's draft harness contract separate steering from follow-up. Durable approvals are effect states resolved from any surface. LangGraph's interrupt re-runs the whole node on resume, whereas MAF's typed request/response re-runs nothing.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); derivation (A3 F5)
**Evidence:** P6 F13 (`turn/steer` "appends input to the in-flight turn"; `turn/interrupt` cancels it); P3 F2 (steering and follow-up queue providers); P7 F11 (`whenBusy` `followUp` or `steer`; `abort`) and F33; P7 F4 (durable-pause approvals; pending recorded before execute) and REQ-POS-805; P10 F3 (on resume the node "re-execut[es] all logic") against P10 F13 (typed, id-keyed request/response; "nothing re-executes on resume"); P5 F29 (approval responses bound to recorded requests; unanswered requests rejected); A3 F5 and the §3.1 split rule ("Authority decides, Harness suspends the run, Surfaces present"); A4 F18 (cancellation re-read at every step or wave boundary, from public sources and first principles).
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** Steering mid-turn can invalidate a cached prompt prefix (P3 REQ-POS-324). Applying steering only at step boundaries delays it by up to one model call, which is the price of keeping the transcript well formed.
**Implication for the spec:** REQ-KRN-121 and REQ-KRN-122.
**Outline delta:** EXTENDS OL-054 (approvals are Run-plane state resolved by Authority, not a harness pause; P7 F4 outline delta).

### F10 — Output validation in the loop needs a truncation guard, a sticky `max_tokens` outcome and a consecutive-malformed guard

**Claim:** pi refuses to execute tool calls from a length-truncated response. DeepSeek Harness keeps `max-tokens` sticky within a turn. mini-swe-agent ends with `RepeatedFormatError` after a configured number of consecutive format errors, resetting the count on any clean step. OpenAI Agents JS types invalid final output as a recoverable error.
**Status:** VERIFIED
**Evidence class:** inspected-code (pinned read and via notes)
**Evidence:** P3 F3 and REQ-POS-302; P2 F2 ("`max-tokens` is 'sticky'"); `SWE-agent/mini-swe-agent@04d809ceab9d:src/minisweagent/agents/default.py#L96-L124` (`n_consecutive_format_errors`, the `RepeatedFormatError` exit, reset on a clean step); P6 F1 (`RunErrorKind` includes `invalidFinalOutput`) and F3 (strict schemas by default; avoid a generic error string); P3 F19 (repetition-guard state survives retries); P11 §5.1 R18 (ship the cheap caps).
**Retrieved:** notes 2026-10-22T02:26:26Z–02:30:26Z; code 2026-10-22T02:32:55Z
**Counter-evidence:** A model that keeps emitting malformed output may succeed after a repair prompt. The guard therefore counts *consecutive* failures, and the validate → repair → strict pipeline is K3's (OL-116).
**Implication for the spec:** REQ-KRN-116 and REQ-KRN-120.
**Outline delta:** EXTENDS OL-055 (ACI typing at the loop boundary).

### F11 — Terminal outcomes must be exhaustive and typed, and each must carry a cause class, or evals will mis-score runs

**Claim:** Every loop with typed exits uses a small closed set, but the sets differ in kind and granularity. The paper's own scaffold turns a budget stop into an untyped crash. Harbor shows that an eval needs to know *why* a trial ended (subject, instrument or infrastructure) to decide whether its reward is valid, and that losing this distinction zero-fills missing rewards.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); paper; derivation
**Evidence:** P11 F9 (the scaffold's `StopIteration` inside a coroutine surfaces as a `RuntimeError`, an untyped crash) and REQ-POS-1300 (completed, submitted, step limit, cost limit, wall-clock limit, consecutive malformed responses, aborted, failed with error class); P11 F16 (mini-swe-agent's exit statuses); P2 F2 (`completed | blocked | max-tokens | aborted | error`); P6 F1 (`RunErrorKind`) and F27 (`error_max_turns`, `error_max_budget_usd`, `error_during_execution`, `error_max_structured_output_retries`); P10 F1 (`done`, `out_of_steps`, `interrupt_before`/`interrupt_after`, `draining`); A3 §4.2 and §5.2 (five run outcomes); `docs/research/E1_eval_primitives.md` F14 (Harbor's `FailureCause` and `reward_valid`; job metrics count `None` as 0) and §6.1 ("subject failures such as refusal or budget exhaustion are *scored* outcomes, instrument and infrastructure failures are not"); E1 REQ-EVAL-102 and REQ-EVAL-103.
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** Every reason code is surface to keep stable, and A3 F13 warns about C0 size. Closed vocabularies also need an extension rule, which A3 §7.3 already gives (`_`-prefixed values for extensions; unknown unprefixed values reserved for future versions).
**Implication for the spec:** Keep A3's five outcome kinds. Give each a closed reason code and a cause class, distinguish run outcomes from driver stops, and prove exhaustiveness with a handling table (§6; REQ-KRN-103 to REQ-KRN-105, REQ-KRN-131, REQ-KRN-132).
**Outline delta:** CONFIRMS OL-118 (typed, never silent); EXTENDS A3's run outcomes with reasons and causes.

### F12 — Loop events fit R1's families with only a small kernel addition, and directives can ride on the events that execute them

**Claim:** R1's families already cover the run lifecycle, scope structure, inputs, model calls, budget, context, coordination and stream deltas. What a loop adds is the bound strategy and its knob hash, retry decisions, applied interrupts, seam faults and guard trips. If each directive is recorded in the payload of the event that executes it, replay can check determinism without one extra event per step.
**Status:** UNVERIFIED (a design derivation; not exercised)
**Evidence class:** derivation
**Evidence:** R1 §5.2 families 1–4, 7, 9, 12 and 16, and §5.3 event-envelope fields (`docs/research/R1_ledger_prior_art.md`); R1 F25 counter-evidence (sixteen families may be too many for C0) and F22 (volume and retention differ by use); R1 REQ-RUN-114 (replay intent matching) and REQ-RUN-115 (deviations recorded); F3 and F5 above (seam faults and strategy binding are facts evals need); P3 F28 (loop-shape guards as a `budget` dimension); P2 REQ-POS-202 (every attempt and retry decision is a ledger event).
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** Putting the directive inside other events' payloads couples K1's directive schema to several owners' payloads (ledger, effects, subagents). A separate `kernel.directive.issued` kind would be cleaner but costs one durable event per step. R2 decides with measured write cost.
**Implication for the spec:** REQ-KRN-130; the deviation proposal to R2 is in §7.1.
**Outline delta:** EXTENDS OL-030 and OL-046 (loop facts on the one record).

### F13 — The paper's scaffold has the right shape, and each of its six defects maps onto one execution-envelope or part rule

**Claim:** The 82-line scaffold (a linear loop with limit checks, threshold compaction, four tools and AGENTS.md discovery) is the shape a minimal Heniochos composition should keep. Each of its six defects corresponds to one K1 rule or one part contract.
**Status:** VERIFIED (as a derivation over P11 F9, which read the listing)
**Evidence class:** paper (via P11); derivation
**Evidence:** P11 F9, the six defects: untyped limit stop; compaction that orphans tool results; unpriced calls cost zero; no parameter schemas; a "middleware pipeline" of two hard-wired calls; bash on the host with `shell=True`. Also P11 §3 Observation 13 (the scaffold implements 10 of 18 recommendations, and matching mini-swe-agent's results is an unmeasured conjecture), P11 F22, and P11 §5.1 R1 and R18.
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** The authors call it "a scaffold to be copied and specialized", not a library (P11 F9 counter-evidence), so its defects do not discredit the paper.
**Implication for the spec:** The full mapping is in §8. The minimal composition is the C0 live acceptance artefact (REQ-KRN-129).
**Outline delta:** EXTENDS OL-036.

### F14 — A matched-budget strategy comparison needs the execution envelope to enforce the match and the exits to carry causes; no incumbent does either

**Claim:** No incumbent read runs matched-budget experiments, so the match has to be enforced by the runtime, not left to the experimenter. Strategy costs are heavy-tailed: RLM's median run is cheaper than the base model's while its mean is higher because of outliers. Comparisons therefore need tail cost and exit-cause distributions, not only means.
**Status:** VERIFIED (inputs); the plan in §9 is a derivation
**Evidence class:** inspected-code (via notes); paper; derivation
**Evidence:** P1 F13 (Mastra compares mean deltas against a threshold, with no matched budgets or statistics); P12 F1 item 2 (no incumbent has factorial experiments, matched budgets or inferential statistics); E1 §6.1 (a three-way outcome; judge spend is separate from subject spend, E1 F17); A4 F19 (replicates, concurrent arms, holdouts, INCONCLUSIVE); RLM txt L266 ("the median RLM run is cheaper than the median base model run, but more expensive on average due to outlier trajectories"); ReWOO abstract ("5x token efficiency" on HotpotQA, so token cost is a comparison axis); P9 REQ-POS-1113 (purpose-tagged usage).
**Retrieved:** notes 2026-10-22T02:26:26Z–02:30:26Z; RLM 2026-10-22T02:30:45Z; ReWOO 2026-10-22T02:31:44Z
**Counter-evidence:** Matched budgets can favour strategies tuned to the chosen budget level. §9 therefore measures at several levels and reports cost-quality curves instead of a single cell.
**Implication for the spec:** REQ-KRN-128 and REQ-KRN-133; the plan is §9.
**Outline delta:** EXTENDS OL-044 and OL-045 (comparability and sound self-improvement need runtime-enforced matching).

### F15 — Hosted participants get the execution envelope only at turn granularity, through adapters

**Claim:** For Codex, Heniochos can only count reported token usage and send an interrupt at the ceiling, after the fact. Foreign library loops accept a budget only through their turn-boundary seams. Budgets cannot be carved for work inside a black box.
**Status:** VERIFIED (by the cited findings)
**Evidence class:** inspected-code (via notes); derivation
**Evidence:** P6 F18 and REQ-POS-615; P6 F1 and REQ-POS-600; P3 F3 (a host can add a budget through `finishTurn` or `prepareRequest`) and REQ-POS-303; P8 §8 break points 2 and 5 and REQ-POS-1005.
**Retrieved:** 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** The Claude Agent SDK enforces its own USD budget across subagents (P6 F27). An adapter can set it alongside Heniochos's meter, which narrows but does not remove the gap.
**Implication for the spec:** REQ-KRN-124 (SDK adapters at C1) and REQ-KRN-125.
**Outline delta:** EXTENDS OL-033 (shared policy and budgets at useful fidelity).

### F16 — Code-mode and RLM-style strategies move control into model-written code, so their sub-calls need carved budgets and depth caps

**Claim:** In RLM and CodeAct, the model writes programs that run in an interpreter and, in RLM, call the model recursively over slices of the input, inside arbitrarily large loops. Sub-call cost is the authors' own named risk. In-repo code-mode isolates restrict capability to injected tools, but they are not OS sandboxes.
**Status:** VERIFIED (mechanisms; the authors' own statements)
**Evidence class:** paper; inspected-code (via notes)
**Evidence:**
- RLM: "we typically want to limit the iterations at any level of recursion irrespective" (txt L84). The experiments use max recursion depths 0–3, with depth 1 as the default (txt L132). Code inside the environment "must be able to invoke ℳ on programmatically constructed transformations of P (e.g., inside arbitrarily large loops)" (txt L113). The authors name "unintentional side-effects like exploding sub-call costs" and say guardrails "remain highly under-explored" (txt L309). Their LM calls were blocking and sequential (txt L267).
- CodeAct abstract.
- P3 F11 (pi-codemode's only capability is calling injected tools; nested calls carry `parentToolCallId` through pi's coding-agent session hooks) and REQ-POS-304 and REQ-POS-312.
- P7 F4 (codemode's durable log is "the replay spine"; approval-requiring calls abort and replay) and F5 (the isolate has no network by default; declared-but-unenforced grants exist).
**Retrieved:** RLM 2026-10-22T02:30:45Z; CodeAct 2026-10-22T02:31:50Z; notes 2026-10-22T02:26:26Z–02:30:26Z
**Counter-evidence:** RLM's results are on long-context tasks, not coding. Its implementation is a Python REPL. The isolate choice belongs to K3 (P12 §6 lists `pi-codemode`, isolated-vm and monty for evaluation).
**Implication for the spec:** Sub-calls are directives that re-enter the kernel, with carved budgets and a depth cap (REQ-KRN-115, REQ-KRN-127). Code-mode is C1.
**Outline delta:** EXTENDS meta-plan §5 row 5 (code-mode at C1) with loop-side obligations.

---

## 3. Part 1 — the kernel loop (`kernel`, the native `Participant`)

### 3.1 Responsibility and boundary

The `kernel` is an **optional composition** in the Harness plane (A3 §3.1, `parts.csv` row `kernel`). It implements A3's `Participant` seam with `participantClass: 'native'`. It owns one thing, the **loop driver**: it admits a run, asks the bound control strategy for the next directive, puts each directive through the execution envelope, executes it by calling injected parts, folds the results back into the strategy's state, and ends the run with exactly one typed terminal outcome.

It owns no durable state (REQ-ARCH-101): everything it knows is a projection of the run's ledger stream. It holds no authority (REQ-ARCH-103). It does not assemble prompts (K2), validate tool arguments (K3), render requests for a model (K4), score (E1) or relate runs (W1, W2). No part depends on it (A3 F10, REQ-ARCH-112).

**Minimal loop contract (the answer to brief question 1).**
- **Inputs:** a `RunSpec` (task, content-addressed agent-definition hash, strategy binding, execution-envelope policy, initial principal inputs) and a `RunEnv` of injected seams (A3 §5.2: `EventSink`, `DecisionPoint`, `BudgetMeter`, optional `ModelClient`, `ExecHandle`, `EffectGate`, `Spawner`).
- **Event stream:** ledger events in R1's families with producer `kernel` (§7.1), plus the ephemeral delta stream.
- **Termination:** the run ends when a directive, guard, interrupt or fault maps to a terminal outcome in the exhaustiveness table (§6.3). A turn that ends without a terminal outcome leaves the run `idle` (if kept open) or ends it `completed`.
- **Typed exits:** exactly one `TerminalOutcome` (§6.1) per run, recorded as the run's last lifecycle event and returned through `RunHandle.done`.

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| (A) A batteries kernel that owns tools, context and persistence behind a factory | Deep Agents' `createDeepAgent` stack; MAF's `create_harness_agent` (P5 F14, F27) | **Rejected.** Factory-owned ordering breaks hand-rolled adoption (P5 §6 avoid 1). It is the loop-owning framework shape production harnesses do not import (P11 F3). It is the shape that gets forked (P3 F35). |
| (B) A graph runtime as the kernel: the loop as a workflow or superstep graph | Mastra's loop is a `dowhile` workflow (P1 F2); LangGraph and MAF supersteps (P10 F1, F11) | **Rejected as the kernel; kept as one strategy.** A graph engine adds compile-time topology and per-superstep checkpoints that a single run does not need, and Heniochos keeps cross-run graphs in W2. The `state-graph` strategy (§4.4) keeps the idea inside one run. Step-boundary records are adopted (§7). |
| (C) A minimal hook-only loop with no execution envelope | pi-agent-core, about 2.5k lines with two dependencies (P3 F1–F3) | **Partly adopted.** The dependency bar and the seam set are kept (F3). Rejected: no budgets, a "must not throw" rule enforced only by convention, and `terminate` as an ambiguous hint (FND-P3-015). |
| (D) A vendor SDK loop as the kernel | OpenAI Agents JS `Runner`, AI SDK `ToolLoopAgent`, Claude Agent SDK (P6 F1, F27; P7 F15) | **Rejected as the kernel; hosted or integrated instead.** Budgets are turn-only (or USD-only for Claude), the coupling is to a competitor's release cadence (P12 F14 counter-evidence), and the Claude SDK is proprietary (P6 F35). These SDKs are H1 participants or K4 model sources. |
| (E) **Chosen:** a small deterministic driver, plus a pure strategy reducer, plus a loop-agnostic guard, with every part injected | F1–F4; A3 F4, F10; P12 F3 | **Adopted.** It is the only option in which every mechanism is reachable without the kernel (F2). |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// <scope>/kernel — composition. Implements the A3 Participant seam (participantClass 'native').
function createKernel(def: KernelDefinition, parts: KernelParts, seams?: Partial<HostSeams>): Participant

interface KernelDefinition {                 // compiled from the K7 agent definition
  definitionHash: Digest                     // content address, recorded on ledger.run.created (REQ-POS-1406)
  strategy: StrategyBinding                  // { id, version, knobs } (§4.3)
  envelope: ExecutionEnvelopePolicy | EnvelopeProfileRef   // §5.3; the kernel ships the profile 'default@1'
  task?: TaskContractRef                     // K6: required validators and their not-scorable policy
  turnPolicy: { keepOpenAfterTurn: boolean } // idle after a turn, or close the run
}

interface KernelParts {                      // all injected; the kernel links no provider, store or backend (P3 F2)
  model: ModelClient                         // K4 (A3 seam)
  context: ContextAssembler                  // K2: assemble(projection, need) → ModelRequest; compact(reason)
  tools: ToolRuntime                         // K3: declarations(); validate(call); dispatch(call, { decide, exec, effects })
  validators?: Validator[]                   // K6; outcome vocabulary shared with evals (REQ-EVAL-106)
  strategy: ControlStrategy<unknown>         // §4
  guard: ExecutionGuard                      // §5, from <scope>/budget
}

interface HostSeams {                        // typed decisions with defaults (REQ-POS-300, REQ-POS-326)
  prepareRequest(req: ModelRequest, at: StepView): 'use' | { replace: ModelRequest }
  finishTurn(at: TurnView): 'end' | 'continue'
  decideRetry(f: StepFailure, a: AttemptInfo): RetryDecision          // default: the execution envelope's RetryPolicy
  afterOutcome(o: CallOutcome): void         // fires for executed AND never-executed calls (P3 F19)
  admitToolBatch?(calls: ProposedCall[], at: StepView): BatchAdmission   // C1
  completeTurnOverride?(at: TurnView): 'default' | 'complete'          // C1
  hydrateDeferredTool?(name: ToolName): ToolDeclaration | 'unknown'    // C1, with K3
}
// The kernel calls every seam inside a guard: a throw or a malformed return becomes
// TerminalOutcome { kind: 'failed', reason: 'seam_fault', seam: <id>, cause: 'subject' }.

interface RunHandle {                        // A3's handle, refined
  send(input: PrincipalInput, o?: { whenBusy: 'steer' | 'follow_up'; operationId: OperationId }): Promise<Receipt>
  cancel(reason: string, by: 'principal' | 'parent' | 'operator'): Promise<void>
  events(fromSeq?: bigint): AsyncIterable<LedgerEvent>   // committed events, then live deltas (R1 P-live)
  done: Promise<TerminalOutcome>             // §6.1; never rejects for a run-level reason
}
```

**The loop, as a specification (not code).**

```text
start(spec, env):
  A. Admission (deterministic, before ledger.run.started):
     resolve the strategy and check its declared requirements against parts and env      → else refused/unsupported_requirement
     resolve the execution-envelope policy; every ceiling must be finite                → else refused/definition_invalid
     if a cost ceiling is set and the model is unpriced                                 → else refused/budget_unpriced
     if the strategy can emit exec directives: run the sandbox enforcement probe (REQ-SEC-110)
        → probe 'none' and no named weaker grant from authority                         → refused/enforcement_unavailable
     append ledger.run.created { definitionHash, specVersion, effectiveEnvelope } and kernel.strategy.bound
  B. For each turn: append ledger.turn.opened; then repeat:
     1. drain interrupts: cancel → terminal 'cancelled'; queued steer inputs → ledger.input.steered
     2. d := strategy.decide(state, observation)           -- pure and deterministic
     3. a := guard.admit(d, envelopeState)                 -- pure and deterministic; may yield a TerminalOutcome
     4. execute d through parts; every effect goes DecisionPoint → EffectGate → ExecHandle
     5. facts := events appended by step 4; state := strategy.reduce(state, facts); guard.observe(facts)
     until d is yield_turn | finish | give_up, or step 3 or step 4 produced a terminal outcome
     append ledger.turn.closed { turnOutcome }; keep the run open (idle) or close it
  C. Append exactly one terminal lifecycle event { TerminalOutcome }; resolve done.
```

### 3.4 Standalone-adoption story

The kernel is a composition, so "standalone" is about what is lost by *not* adopting it. The answer has to be: only the driver.

1. **Without the kernel.** A hand-rolled loop of about 100 lines (P11 F22) imports `contracts` (types for `TerminalOutcome`, `Directive` and event kinds) and `budget` (the `ExecutionGuard`, §5.4). It calls `guard.beforeModelCall()`, `guard.afterResponse()` and `guard.onToolOutcome()` at its own boundaries, and records the guard's events to any `EventSink`, including an in-memory one. It gets finite budgets, loop-shape guards and typed terminal outcomes with no kernel. It may also import any strategy (§4.5) and interpret the directives itself.
2. **With the kernel and foreign parts.** Each `KernelParts` member is a seam. A team can pass an AI-SDK-backed `ModelClient`, its own `ToolRuntime` or its own context assembler. The kernel never reaches past a seam.
3. **With the kernel and no sandbox.** Allowed only when the strategy and tool set emit no exec directive (for example a tools-over-HTTP assistant). The first exec directive is refused, and the run ends `refused/enforcement_unavailable` at admission if the strategy declares exec (Q-41: never a silent unsandboxed run).
4. **Hosted participants.** They satisfy the same `Participant`, `RunHandle` and `TerminalOutcome` contract through H1's adapters, so Coordination, Measurement and Surfaces cannot tell the two apart except by the declared class (A3 F4, F9).

### 3.5 Data model and ledger events

The kernel's state is a projection (`KernelState = { strategyState, envelopeState, turn, step, pendingInputs, openEffects }`) folded from the run's events. It is rebuilt on resume and never persisted on its own. Its events are listed in §7.1. The directive executed at each boundary travels in the payload of the event that executes it (F12).

### 3.6 State transitions

The run lifecycle and the turn machine are in §7.2. The step cycle inside one `model_step` directive:

```mermaid
stateDiagram-v2
  [*] --> admitted: guard.admit(model_step) = admit
  admitted --> assembling: ledger.step.opened (directive)
  assembling --> requesting: context.assemble + seams.prepareRequest
  requesting --> streaming: guard.reserve(estimate) ok; model.call.requested
  requesting --> stopped: reserve refused (budget_exhausted)
  streaming --> interpreting: model.call.completed (usage)
  streaming --> retrying: model.call.failed (retryable class)
  retrying --> requesting: kernel.retry.scheduled (attempt < cap; charged to budget)
  retrying --> stopped: kernel.retry.abandoned (failed/model_error)
  streaming --> stopped: cancel observed (cancelled)
  interpreting --> truncated: stop reason = length
  truncated --> closed: tool calls answered with truncated-arguments; max_tokens sticky
  interpreting --> malformed: output fails validation
  malformed --> closed: guard counts consecutive malformed (may stop)
  interpreting --> refusing: provider refusal stop reason
  refusing --> stopped: refused/model_refusal
  interpreting --> closed: proposals recorded (tool calls / final output)
  closed --> [*]: ledger.step.closed; strategy.reduce; guard.observe
  stopped --> [*]: terminal outcome assembled (§6)
```

### 3.7 Producers and consumers

| Direction | Part (A3 id) · owner | What crosses |
|---|---|---|
| Kernel consumes | `model` · K4 | `ModelClient.stream`, usage with provenance (P8 REQ-POS-1003), error classes for retry |
| | `context` · K2 | model request assembly, compaction trigger and overflow path (P11 REQ-POS-1301) |
| | `tools` · K3 | declarations, validate → repair → strict, dispatch, code-mode isolate (C1) |
| | `verify` · K6 | validator outcomes (`scored`, `not-scorable`, `errored`) and their declared policies |
| | `budget` · T3 (with K1) | `ExecutionGuard` and `BudgetMeter` |
| | `authority` · S3/S7 | `DecisionPoint` for every effect and for budget extensions |
| | `sandbox` · S1 | `ExecHandle` and the enforcement probe |
| | `effects` · R3 | `EffectGate` (intent before dispatch; unknown on resume) |
| | `ledger` · R2 | `EventSink` and `LedgerReader` projections |
| | `compose` · K7 | compiled agent definitions, strategy and execution-envelope bindings |
| Kernel's output is consumed by | `ledger` projections · R2 | replay, transcript, span, eval and search projections (R1 §5.1) |
| | `trace` · T1 | run, turn, step, model and tool spans |
| | `evals` · E1, `experiments` · E2 | the terminal outcome and cause class as trial-ending facts; the strategy binding as a factor |
| | `subagents` · W1, `workflows` · W2 | child runs whose participant is a kernel; terminal outcomes as join results |
| | `hosting` · H1 | the shared `Participant` / `RunHandle` / `TerminalOutcome` contract |
| | `reference-agent` · U2, `server` · U4, `web` · U3 | run control (send, steer, cancel) and status |
| | `expose` · H2 | maps `TerminalOutcome` to ACP stop reasons when a Heniochos participant is driven over ACP |

### 3.8 Failure and recovery

- **Process crash, eviction or lost writer fence:** this is a *driver stop*, not a run outcome (§6.2). The run stays `suspended`. On resume the kernel folds the ledger into `KernelState`, re-derives the strategy state with `reduce`, and asks R3's effect policy about effects that have an intent but no outcome. An `unknown` effect is surfaced to the policy, never silently re-run (REQ-RUN-102, REQ-POS-505).
- **Model step in flight at the crash:** a step with `model.call.completed` is served from the ledger and never re-called (REQ-POS-807, C1). A partial stream is recovered by the profile's declared kind, `retry_step` or `continue_from_partial` (P7 F3), and charged to the budget.
- **Seam throws:** converted to `failed/seam_fault` with the seam id (F3).
- **Ledger append fails:** nothing may be observed before it is durable (REQ-POS-309; OL-119), so the driver stops with `ledger_unavailable` and the run's last durable state stands.
- **Replay divergence:** a recomputed directive that differs from the recorded one stops the run as `failed/nondeterminism` (C1; REQ-RUN-114 analogue).

### 3.9 Authority and security obligations

- The kernel confers no authority. Every effect proposed through a directive passes the one `DecisionPoint` before dispatch (REQ-ARCH-103). Every command runs through `ExecHandle` under the default-on, fail-closed sandbox (Q-41; REQ-SEC-100, REQ-SEC-101). On Windows at C0, exec-requiring strategies are refused with a typed reason unless a helper or MXC is present (Q-42).
- No model output, tool output, steering input or strategy can widen the tool set, the capability set or the execution envelope. Raising a ceiling mid-run is an effect of kind `budget.extension`, decided by `DecisionPoint` (usually `ask`) and recorded.
- Strategies make control decisions only from typed observations (stop reasons, exit codes, validator outcomes, decision verdicts), never by parsing free model text for control keywords. Model text enters control only through schema-validated directives (plans, final outputs).
- Credentials never enter model context (meta-plan §5 row 20). Exec environments receive an allowlist (REQ-SEC-108), which is the sandbox's obligation.

### 3.10 Resource expectations

- **Dependencies:** `contracts` plus the parts in its `parts.csv` row. pi's loop needs one model-access and one schema dependency (P3 F1). The kernel's bar is stricter: it adds no third-party dependency beyond the parts it composes, because model access and schemas come through injected parts.
- **Per-step overhead:** a constant number of guard checks, plus about 4 durable kernel-side events per model step (`ledger.step.opened`, `model.call.requested`, `model.call.completed`, `ledger.step.closed`, with `budget.usage.consumed` folded in or separate per R2). About 5 more per tool call come from other parts (decision, effect intent, dispatch, exec, settle). Write cost is R2's to measure (R1 F22).
- **Memory:** `KernelState` is a projection bounded by the active turn plus strategy state. Large payloads are artifact references (REQ-RUN-108).
- **Latency:** the guard and strategy checks are pure functions, negligible next to a model call (not measured; hypothesis). The kernel makes no model calls of its own.

### 3.11 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K1-1 | `contracts` holds `TerminalOutcome`, `Directive`, `ControlStrategy`, `ExecutionEnvelopePolicy` and the event-kind schemas. The kernel depends on no composition. | engineered |
| AC-K1-2 | Every row of the exhaustiveness table (§6.3) has a record/replay fixture (L7) that drives it and asserts the recorded outcome, reason and cause. | fixture-verified |
| AC-K1-3 | A missing required seam gives `refused/unsupported_requirement`; a throwing seam gives `failed/seam_fault`; neither leaves a run without a terminal event. | fixture-verified |
| AC-K1-4 | One coding case runs through the kernel with a real model, the default-on sandbox, the real ledger and one eval; a second run with a deliberately tiny budget ends `budget_exhausted`, live (REQ-KRN-129). | live-executed |
| AC-K1-5 | The kernel's docs page and an adoption example are published with the part. | public |

### 3.12 Tier hypothesis, build round and theses

- **Tier:** **C0**: the driver, admission, the C0 seam subset (`prepareRequest`, `finishTurn`, `decideRetry`, `afterOutcome`), the `tool-loop` and `verify-retry` strategies, and the C0 execution envelope (§5.11). **C1**: batch admission, turn-completion override, deferred-tool hydration and replay-divergence checks. Build round 1 is the live C0 core (Q-19).
- **Theses:** T7 supports (the kernel is a leaf; F2), T10 supports conditionally (no new part; §10), T6 supports (verification gates completion; §6.1). Full table in §10.

---

## 4. Part 2 — the control-strategy contract and the initial family

### 4.1 Responsibility and boundary

A **control strategy** decides what a run does next. It is a pure function from typed observations to one typed **directive**. It never calls a model, a tool, a sandbox or a store. The kernel (or any loop that adopts the contract) executes the directive, and the execution envelope admits or refuses it first. This puts the stochastic step (the model call that answers a `model_step` directive) innermost, and keeps the controller deterministic, replayable and comparable (F1, F4; OL-111).

- **Contract location:** types in `contracts`.
- **Implementations:** components that fill the `control-strategy` slot of a K7 agent definition (A3 §7.1 *component*), depending only on `contracts`.
- **Boundaries:**
  - A strategy that needs its own budget, capability set or ledger stream for a sub-task is no longer a strategy matter: that sub-task is a child run (W1) or a W2 workflow node.
  - The code-mode isolate is K3's. Validators are K6's.
  - A strategy's "plan mode" is not an authority mode. Read-only planning is enforced by the directive's tool set and by `authority`, never by prompt text (P5 F30; REQ-POS-521; P11 REQ-POS-1306).

### 4.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Strategy as a subclass that overrides loop methods | Template Method in Aider and OpenHands (P11 §4 pattern 6) | **Rejected.** Inheritance conflicts with injected seams (A3 F10). Subclasses also hide the decision in control flow, which defeats replay checks. |
| Strategy as middleware hooks around a fixed loop | Middleware pipeline (P11 pattern 13, R1); Pydantic capabilities (P5 F1) | **Kept for turn policies, rejected as the strategy mechanism.** Hooks can veto or rewrite a step but cannot change the loop's shape (plan-execute, state graphs, code-mode). Turn policies stay seams (§3.3) and guards (§5). |
| Each strategy brings its own runner | AI SDK step loop versus LangGraph supersteps versus RLM's REPL loop (P7 F15; P10 F1; RLM txt L80–L84) | **Rejected.** Each runner re-implements budgets and exits differently (F1), so runs are not comparable under one execution envelope, which defeats T3. |
| **Chosen:** a pure `init` / `decide` / `reduce` reducer that emits directives, plus combinators | F4; pi's typed turn decisions (P3 F2); OpenAI Agents JS's typed next step (P6 F1) | **Adopted.** One execution envelope, one event vocabulary and one set of exits for every family. |

### 4.3 Interfaces

```ts
// contracts — types only
type StrategyFamily = 'tool-loop' | 'verify-retry' | 'plan-execute' | 'state-graph' | 'code-mode' | `_${string}`
interface StrategyBinding { id: StrategyId; version: SemVer; knobs: Record<KnobName, KnobValue> }  // hashed at run start

interface ControlStrategy<S> {
  readonly id: StrategyId; readonly version: SemVer; readonly family: StrategyFamily
  readonly knobs: KnobSchema                 // per knob: type, default, bounds, runtime reader, effectTestId (OL-114)
  readonly requires: StrategyRequirements    // declared and checked at admission (§3.3 step A)
  init(ctx: StrategyContext): S              // pure; ctx = task, tool-declaration summary, knob values, budget view
  decide(state: S, obs: Observation): Directive          // pure, deterministic and total: never throws
  reduce(state: S, fact: KernelFact): S                  // pure fold over typed ledger facts; resume = refold
}

interface StrategyRequirements {
  tools: 'none' | 'any' | 'exec'             // 'exec' triggers the sandbox enforcement probe at admission
  structuredOutputs?: SchemaRef[]            // e.g. a Plan schema; K4 must support it, or the run is refused
  validators?: ValidatorRef[]                // K6
  codeIsolate?: boolean                      // K3 code-mode (C1)
  subcalls?: { maxDepth: number }            // recursive model calls (C1)
  children?: boolean                         // Spawner (W1, C1)
}

type Directive =
  | { kind: 'model_step'; purpose: UsagePurpose; need: ContextNeed; toolset: 'all' | 'none' | ToolName[];
      output?: SchemaRef; modelRole?: ModelRole }          // the only directive that calls a model
  | { kind: 'dispatch'; calls: ProposedCallRef[] }         // admit, order or defer calls the last step proposed
  | { kind: 'invoke'; call: TemplatedCall }                // a host-authored call (e.g. run tests); still decided by authority
  | { kind: 'validate'; validator: ValidatorRef }
  | { kind: 'compact'; reason: CompactionReason }          // K2
  | { kind: 'exec_code'; script: ArtifactRef; isolate: IsolateRef }                          // C1
  | { kind: 'subcall'; prompt: ArtifactRef; depth: number; carve: Partial<BudgetVector> }    // C1
  | { kind: 'spawn'; child: ChildRunSpec; carve: BudgetVector }                              // C1, through Spawner
  | { kind: 'await_input'; reason: 'clarification' | 'plan_approval' }
  | { kind: 'yield_turn' }
  | { kind: 'finish'; reason: 'answered' | 'submitted' | 'plan_complete'; result?: ArtifactRef }
  | { kind: 'give_up'; reason: StrategyGiveUp }            // typed: 'no_viable_plan' | 'replan_limit' | 'graph_dead_end' | ...

interface Observation {                                    // typed facts only; no free-text control channel
  last?: StepResult                                        // stop reason, proposals, validity, truncation
  outcomes: CallOutcome[]; validations: ValidationOutcome[]
  budget: BudgetView                                       // remaining per dimension (§5.3)
  turn: TurnView; inputs: PrincipalInput[]
}

// Combinators (pure; their binding id is the composite of their parts' ids)
function withVerification<S>(inner: ControlStrategy<S>, o: { validator: ValidatorRef; maxRounds: number }): ControlStrategy<unknown>
function withPlan(o: { planSchema: SchemaRef; planToolset: 'none' | 'read-only'; maxReplans: number;
                       approve: boolean; executor: ControlStrategy<unknown> }): ControlStrategy<unknown>
function stateGraph(g: StateGraphSpec): ControlStrategy<unknown>        // StateGraphSpec is data, validated and hashed
```

### 4.4 The initial family (answer to brief question 2)

| Family | Who chooses the next action | Deterministic part | Requirements | Knobs (each effect-tested) | Typical typed endings | Precedent | Tier |
|---|---|---|---|---|---|---|---|
| **`tool-loop`** (default) | The model, each step | Dispatch of proposed calls; finish when a step proposes no calls; re-step after a truncation guard | `tools: any` | `onFinal: 'finish' \| 'yield'` | `completed/answered`; any budget dimension; `failed/malformed_output_limit` | Every loop in F1; Anthropic's "LLMs using tools … in a loop" | **C0** |
| **`verify-retry`** (deterministic execution envelope) | The inner strategy; the validator decides acceptance | The outer loop: on the inner `finish`, run the validator; on fail, feed verifier output back, up to `maxRounds`; no "done" after mutation without fresh verification | `validators: [≥1]` | `maxRounds` (proposed 3); `feedback: 'verifier_output' \| 'summary'` | `completed/submitted` with verification passed; `failed/verification_failed`; `failed/verification_unavailable` | MAF outer loop (P5 F28); P11 patterns 10 and 19; evaluator-optimizer | **C0** (with K6's C0 test-command validator) |
| **`plan-execute`** | The model plans once (schema-validated `Plan`); the executor runs items | Item sequencing, item-scoped budget slices inside the run, replanning cap, optional plan approval | `structuredOutputs: [Plan]` | `planToolset`; `maxReplans`; `approve` | `completed/plan_complete`; `give_up/replan_limit`; `awaiting_decision` for plan approval | ReWOO (planning detached from observations); Codex plan items (P6 F13) | C1 |
| **`state-graph`** (the brief's "workflow/FSM") | Host code: transitions keyed on typed observations | The whole graph; validated at definition time (every state reachable, every observation class handled, graph hash recorded) | as declared per state | the graph (data, hashed); `maxVisitsPerState` | `completed` from a terminal state; `give_up/graph_dead_end` | Mastra's `dowhile` loop (P1 F2); goose's operation state machine (P9 §4.2, §4.4 D7); MAF typed request handlers (P10 F13) | C1 |
| **`code-mode`** (with `recursion` for RLM-style) | The model writes code; the isolate runs it; injected functions are tools and, if `recursion.maxDepth ≥ 1`, model sub-calls | Isolate execution, re-entry of every nested call as a directive, depth and carve limits, constant-size output previews to the root | `codeIsolate`; optionally `subcalls` | `recursion.maxDepth` (0–2, proposed 1); `maxIterationsPerLevel`; `previewBytes`; `contextAsVariable` | `completed/answered` when code sets the final value; `budget_exhausted/recursion_depth`; any budget dimension | CodeAct; RLM (txt L80–L84, L114, L132); pi-codemode (P3 F11); Cloudflare codemode (P7 F4) | C1 |

Notes:
- **Swappable.** A strategy is selected by `StrategyBinding` in the agent definition, which is data. Two runs differing only in that binding share the execution envelope, parts, event kinds and outcome vocabulary (REQ-KRN-108).
- **Measurable.** The binding and a hash of resolved knob values are recorded at run start (`kernel.strategy.bound`). Every usage row carries a purpose tag (main step, plan, validation, sub-call, compaction, retry) so a strategy's overhead is a separate cost line (REQ-KRN-133; P9 REQ-POS-1113).
- **`state-graph` against W2.** The test is authority and budget, not shape. A node that needs its own capability set, budget or ledger stream becomes a W2 node starting a child run; everything else stays strategy state inside the run.
- **RLM-style recursion.** The isolate's model-query function does not call the model. It suspends the script and queues a `subcall` directive, which the kernel admits against the carved sub-budget and the depth cap, executes as a model step with `purpose: 'subcall'` and a parent id, and returns the result to the script. RLM's authors ran these calls blocking and sequentially (txt L267). Parallel sub-calls are a later optimisation that goes through the same admission.

### 4.5 Standalone-adoption story

Strategies depend only on `contracts`, so a hand-rolled loop can use one without the kernel.
- The loop calls `init` once, then `decide(state, obs)` at each boundary.
- It interprets the directive with its own model and tool calls: a `model_step` becomes its own model call, and `dispatch` its own tool execution.
- It then calls `reduce` with the facts it recorded.

The conformance kit ships recorded observation sequences with the expected directives for each family, plus an interpreter checklist (which directives a host must support to bind a strategy whose `requires` names them). A host that cannot execute a directive kind must refuse to bind the strategy, which is the same rule as kernel admission. Packaging (one package per strategy, or one `strategies` package) is U1's decision. K1 requires only that no strategy imports `kernel`.

### 4.6 Data model and ledger events

- `kernel.strategy.bound`: `{ id, version, family, knobsHash, knobs }` at run start and on any recorded rebinding. Rebinding mid-run is not allowed at C0.
- Each directive is carried in the payload of the event that executes it: `ledger.step.opened` (model_step, subcall), `effects.effect.intended` (dispatch, invoke), `verify` events (validate), `subagents.child.spawned` (spawn), `ledger.turn.closed` (yield_turn, await_input) and the terminal lifecycle event (finish, give_up).
- Strategy state is never stored. It is re-derived by `reduce` from the facts. Model outputs a strategy depends on (a plan, a script) are artifacts referenced from `model.call.completed`.
- `plan-execute` item boundaries need markers for trace and evals. They are proposed at C1 as `kernel.plan.item_opened` / `kernel.plan.item_closed` (§7.1).

### 4.7 State transitions (the two C0/C1 combinators)

```mermaid
stateDiagram-v2
  state "verify-retry (C0)" as VR {
    [*] --> inner
    inner --> validating: inner directive = finish
    validating --> done: outcome scored and passed
    validating --> inner: failed and round < maxRounds (verifier output becomes an observation)
    validating --> exhausted: failed and round = maxRounds
    validating --> policy: not-scorable
    policy --> inner: policy = retry (counts as a round)
    policy --> asking: policy = escalate (await_input)
    policy --> unavailable: policy = block
    done --> [*]: finish(submitted)
    exhausted --> [*]: give_up → failed/verification_failed
    unavailable --> [*]: failed/verification_unavailable
  }
  state "plan-execute (C1)" as PE {
    [*] --> planning: model_step(output = Plan, toolset = planToolset)
    planning --> approval: approve = true
    approval --> executing: plan_approval input recorded
    planning --> executing: approve = false
    executing --> executing: item i closed ok; next item (item-scoped budget slice)
    executing --> replanning: item failed and replans < maxReplans
    replanning --> executing
    executing --> gaveup: item failed and replans = maxReplans
    executing --> complete: last item closed ok
    complete --> [*]: finish(plan_complete)
    gaveup --> [*]: give_up(replan_limit)
  }
```

### 4.8 Producers and consumers

| Direction | Part · owner | Use |
|---|---|---|
| Consumed by | `kernel` · K1 | executes directives |
| | `compose` · K7 | the `control-strategy` slot in the agent-definition schema; ordering and identity rules |
| | `experiments` · E2 | the strategy binding as a factor; knob ranges as factor levels |
| | `profiles` · K4/I3 | a per-model default strategy binding as a conditioned rule with an assumption-debt record (C1) |
| | `trace` · T1 | strategy id and version as span attributes |
| | `reference-agent` · U2 | the default binding (`verify-retry` around `tool-loop` for coding) |
| | `improve` · I2 | proposes knob changes as candidates (C3), promoted only through E2 verdicts |
| Produced by | K1 | the initial family and combinators |
| | third parties | `_`-prefixed families, held to the same conformance kit |

### 4.9 Failure and recovery

- `decide` is total. A strategy that cannot proceed returns `give_up` with a typed reason.
- If strategy code throws anyway (a bug), the kernel ends the run `failed/strategy_fault` with cause `subject`. The strategy is part of the participant under test (T3), so a strategy defect is the subject's failure, not infrastructure.
- A directive that violates the strategy's declared requirements, references an unknown call, or is not admissible at all (for example `spawn` without a `Spawner`) ends the run `failed/strategy_invalid_directive`.
- On resume, the state is refolded from facts. Purity is tested by a property fixture: folding the recorded facts reproduces the live state, and recomputing each directive reproduces the recorded one (REQ-KRN-109).

### 4.10 Authority and security obligations

Strategies hold no authority.
- A templated `invoke` call (for example "run the test command") is decided by `DecisionPoint` like any model-proposed call.
- `exec_code` runs only in a capability-restricted isolate. It is never counted as the S1 sandbox (REQ-POS-312), and each nested call re-enters authority and the execution envelope with its parent id (REQ-POS-304).
- A plan approved by the principal is input, not a grant: approving a plan does not approve its effects.

### 4.11 Resource expectations

- Strategies are pure functions over small state, so their cost is negligible beside model calls.
- `verify-retry` adds up to `maxRounds` validator runs (sandbox time) and the same number of extra inner passes (model cost), all charged to the run's execution envelope.
- `plan-execute` adds one planning call per plan or replan.
- `code-mode` adds isolate start-up (K3) and, with recursion, a fan-out bounded only by the carve and the depth cap. RLM's authors name exploding sub-call costs as the open risk (txt L309), and their mean cost exceeds the median because of outliers (txt L266).

### 4.12 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K1-6 | Changing only the strategy binding in an agent definition yields runs whose event kinds, terminal vocabulary and execution envelope are identical except for `kernel.strategy.bound` and directive payloads. | fixture-verified |
| AC-K1-7 | For each family, refolding recorded facts reproduces the strategy state, and recomputing directives reproduces the recorded ones. | fixture-verified |
| AC-K1-8 | Every strategy knob has a reader and an effect test showing a recorded behavioural difference between two values. A knob without one fails the build (OL-114). | fixture-verified |
| AC-K1-9 | Binding a strategy whose requirements the parts cannot meet gives `refused/unsupported_requirement` before `ledger.run.started`, with no fallback strategy. | fixture-verified |
| AC-K1-10 | A third-party `_`-prefixed strategy passes the published conformance kit without importing `kernel`. | public (C1) |

### 4.13 Tier hypothesis, build round and theses

- **C0 (build round 1):** the contract, `tool-loop` and `verify-retry`.
- **C1 (round 2):** `plan-execute`, `state-graph` and `code-mode` with recursion. Code-mode depends on K3's C1 isolate.
- **Theses:** T3 supports (by design; value untested, §9), T6 supports (verify-retry), T7 supports. See §10.

---

## 5. Part 3 — the execution envelope

### 5.1 Responsibility and boundary (answer to brief question 3)

The execution envelope is the deterministic set of limits and rules that surrounds a run's loop (A3 §7.1). It holds:
1. **Budgets:** a finite vector over thirteen dimensions, with reservation, consumption, carving and exhaustion (§5.5).
2. **Loop-shape guards:** consecutive malformed responses, consecutive and identical tool errors, and a no-progress window (§5.5).
3. **Stop rules:** how every stop source maps to a typed outcome (§6.3).
4. **Retry policy:** bounded, injectable and recorded (§5.7).
5. **Timeouts:** first chunk, model call, tool call, step and approval deadline (§5.8).
6. **Invariants:** checked before each directive (§5.6).
7. **Output validation:** the truncation guard, final-output schema validation with bounded repair, and malformed counting (§5.9).
8. **Steering and interrupt policy:** steer versus follow-up, cancellation propagation, and approval waits as durable states (§5.10).

**Placement.** No new part is proposed, which keeps A3's C0 count unchanged (A3 F13; thesis T10).
- **Types** (`ExecutionEnvelopePolicy`, `BudgetVector`, `TerminalOutcome`) live in `contracts`.
- **The enforcement core,** a loop-agnostic `ExecutionGuard`, lives in `budget`. T3 owns the meter and accounting, and K1 owns the guard semantics (`parts.csv` lists `budget` under T3 and K1).
- **Driver-side mechanics** live in `kernel`: executing retries, the steering queue, cancellation propagation, and assembling the terminal outcome.

Whether the guard should instead be its own part is a K7/U1 question (open question 3).

### 5.2 Alternatives considered

| Option | Precedent | Verdict |
|---|---|---|
| Execution envelope inside the loop package | pi, OpenClaw and DeepSeek Harness keep their limits in the loop (P3 F3, F28; P2 F2) | **Rejected.** Not adoptable without the kernel (F2), and REQ-POS-303 already requires a foreign-loop adapter. |
| Budgets as optional stop predicates | AI SDK `stopWhen` (P7 F15); LangGraph's step count (P10 F2) | **Rejected as the mechanism; supported as an adapter target.** Predicates are optional, post-step and step-shaped. The ceiling must be an invariant outside them (P7 F15 implication). |
| Brake-only cost limits | Pydantic `SpendLimits` (P5 F3); Claude `maxBudgetUsd` after each response (P6 F27) | **Rejected alone.** Overshoot is unbounded under concurrency and grows with running subagents (FND-P6-014). Kept as the post-hoc half of reserve-then-consume. |
| A new standalone `envelope` part | — | **Not proposed.** It would add an eighteenth C0 part (A3 F13). Revisit only if K7/U1 find `budget` too broad. |
| **Chosen:** types in `contracts`, guard in `budget`, driver mechanics in `kernel` | F2, F6 | **Adopted.** |

### 5.3 Interfaces

```ts
// contracts — types only
type BudgetDimension =
  | 'steps' | 'model_calls' | 'input_tokens' | 'output_tokens' | 'total_tokens' | 'cost_usd'
  | 'turn_wall_ms' | 'run_wall_ms' | 'sandbox_ms' | 'tool_calls' | 'spawns' | 'recursion_depth'
  | 'ledger_events' | `_${string}`
type Ceiling = number | 'not-enforced'          // absence is never implicit: every dimension is a value or 'not-enforced'
type BudgetVector = { [D in BudgetDimension]?: number }

interface ExecutionEnvelopePolicy {
  profile: EnvelopeProfileRef                   // e.g. 'default@1'; resolved values recorded at run start (REQ-POS-1115)
  budget: { [D in BudgetDimension]: Ceiling }   // C0-required dimensions must be finite (§5.5)
  onExhausted: 'end' | 'yield_to_principal'     // yield: the turn ends awaiting a budget.extension decision (C1)
  guards: { maxConsecutiveMalformed: number; maxConsecutiveToolErrors: number; maxIdenticalToolErrors: number;
            noProgressMs: number; maxParallelCalls: number }
  timeouts: { modelFirstChunkMs: number; modelCallMs: number; toolCallMs: number; stepMs: number;
              approvalDeadlineMs: number }      // approval expiry → DecisionPoint's typed default (deny)
  retry: RetryPolicy
  validation: { finalOutput?: SchemaRef; maxRepairAttempts: number }
  steering: { maxQueued: number; followUpWhenIdle: boolean }   // steer is always applied at a step boundary
  streamRecovery: 'retry_step' | 'continue_from_partial'       // continue_from_partial is C1 (P7 F3)
}

interface RetryPolicy {
  retryable: ModelErrorClass[]                  // K4's closed classes, e.g. 'rate_limited' | 'overloaded' | 'transport' | 'timeout'
  maxAttempts: number                           // per step, counted durably (a killed attempt still counts; REQ-POS-803)
  backoff: { initialMs: number; factor: number; capMs: number; jitter: boolean; honorRetryAfter: boolean }
}                                               // every attempt is charged to model_calls and cost

// <scope>/budget — standalone part; T3 owns the meter, K1 the guard semantics
function createGuard(p: ExecutionEnvelopePolicy, meter: BudgetMeter, sink?: EventSink, clock?: MonotonicClock): ExecutionGuard
interface ExecutionGuard {
  admit(d: DirectiveSummary): Admission                       // counters and invariants, before any directive
  beforeModelCall(e: CallEstimate): Admission                 // reserve the estimate; refuse if it exceeds the remainder
  afterResponse(u: ResourceUsage, r: StepResult): Admission   // consume actuals; release or charge the difference; record overshoot
  onToolOutcome(o: CallOutcome): Admission                    // loop-shape counters
  onSpawn(req: Partial<BudgetVector>): { carve: BudgetVector } | Refusal   // carved from the remainder, never more
  onChildUsage(child: RunId, u: ResourceUsage): Admission     // charged to the parent on append, not at child exit
  tick(now: Instant): Admission                               // wall-clock, step and no-progress checks
  view(): BudgetView                                          // remaining, reserved, overshoot, unpriced flag
}
type Admission =
  | { verdict: 'admit' }
  | { verdict: 'stop'; outcome: TerminalOutcome }             // §6.1
  | { verdict: 'yield'; dimension: BudgetDimension }          // onExhausted = 'yield_to_principal'
```

### 5.4 Standalone-adoption story

A hand-rolled loop (no kernel, any model SDK) adopts the execution envelope in about ten lines:

```ts
const guard = createGuard(policy, meter, sink)                       // sink may be in-memory
for (;;) {
  const a = guard.beforeModelCall(estimate(messages));     if (a.verdict !== 'admit') return a
  const r = await myModel(messages)
  const b = guard.afterResponse(r.usage, r.stop);         if (b.verdict !== 'admit') return b
  for (const c of r.toolCalls) {
    const o = await myTool(c);                             // its own sandbox and approval, or Heniochos's
    const g = guard.onToolOutcome(o);                      if (g.verdict !== 'admit') return g
  }
  if (r.toolCalls.length === 0) return { kind: 'completed', reason: 'answered', cause: 'subject', verification: 'not-run' }
}
```

Adapters for specific SDKs are C1. Each maps the guard onto the SDK's own seam:
- AI SDK: `prepareStep` reservation plus a `stopWhen` predicate;
- pi: `prepareRequest` / `finishTurn`;
- OpenAI Agents JS: turn preparation plus a typed error handler;
- Claude Agent SDK: mirror `maxBudgetUsd` and gate in a hook.

Hosted participants get the guard through H1's turn-boundary meter and interrupt (F15). The conformance kit runs against a loop of about 100 lines (P11 REQ-POS-1305).

### 5.5 Budget and guard rules

1. **Finite by default, recorded.** The C0-required dimensions (`steps`, `model_calls`, `total_tokens`, `cost_usd` when priced, `turn_wall_ms`, `tool_calls`, `sandbox_ms`, `spawns`, `recursion_depth`) must be finite at admission. Every other dimension is a number or an explicit `not-enforced`. The resolved vector is recorded on `ledger.run.created` and at each spawn (P9 F8; REQ-POS-1115).
2. **Reserve, then consume.** Before each model call the guard reserves an estimate: input tokens plus the request's output cap, priced with K4's price record. It refuses the call if the estimate exceeds the remainder. After the response it consumes the actuals and releases or charges the difference. The declared maximum overshoot is the estimate error of one call plus in-flight children's spend until their own guards stop them (REQ-POS-618 corrected by FND-P6-014). Measured overshoot is recorded on `budget.limit.exhausted`.
3. **Checked before any wrapper.** A cached or replayed answer still consumes a step (P5 F3).
4. **Unpriced is typed.** With a cost ceiling set, a model without a price record, or usage with `unavailable` provenance, gives `refused/budget_unpriced` at admission, or mid-run if the price disappears (`failed/budget_unpriced`), unless an operator override is recorded. It is never counted as zero (P8 REQ-POS-1003; P11 F16).
5. **Children are carved.**
   - `spawn` and `subcall` receive a carve no larger than the parent's remainder, never more than requested.
   - Child spend is charged to the parent on every append.
   - A spawn the remainder cannot cover is refused with a typed reason (REQ-POS-608, REQ-POS-1009).
   - A child's ceilings may shrink but never grow, which generalises Mastra's step rule to every dimension (P1 F3).
6. **Wall time counts waits, not idleness.** `turn_wall_ms` runs from `ledger.turn.opened` to `ledger.turn.closed` and includes approval and tool waits (P5 F28). Idle time between turns is not counted. `run_wall_ms` is an optional lifetime cap.
7. **Purpose-tagged usage.** Every usage row carries `purpose ∈ {main, plan, validation, subcall, compaction, retry, judge}`. Judge spend never counts against the subject's budget (E1 §6.1; P9 REQ-POS-1113).
8. **Loop-shape guards count consecutively and survive resume.**
   - `maxConsecutiveMalformed` is reset by any well-formed step (mini-swe-agent, F10).
   - `maxIdenticalToolErrors` counts the same tool with the same normalised error class.
   - `noProgressMs` measures time with no settled effect, no new artifact and no validator verdict.
   - Counters are derived from ledger facts, so retries and resume cannot reset them (P3 F19).
9. **Extension is an effect.** Raising a ceiling mid-run requires a `budget.extension` effect decided by `DecisionPoint`, usually `ask`. With `onExhausted: 'yield_to_principal'` (C1), exhaustion ends the turn awaiting that decision instead of ending the run.
10. **Ledger size is a dimension.** `ledger_events` (C1) ends the run `budget_exhausted/ledger_events` when no rollover to a successor run is configured (REQ-RUN-107).

### 5.6 Invariants (checked by `admit` before every directive)

| Id | Invariant | Violation → |
|---|---|---|
| INV-1 | Exactly one terminal outcome per run. After it, only Measurement records are appended. | refused append (`ledger` refuses) |
| INV-2 | No effect is dispatched without a recorded `permit` decision and a durable intent (REQ-ARCH-103, REQ-RUN-102). | `failed/invariant_violated` |
| INV-3 | No model call without a successful reservation. | `failed/invariant_violated` |
| INV-4 | No tool call from a length-truncated response executes (REQ-POS-302). | the call is answered `truncated-arguments` |
| INV-5 | The model-visible tool set at each step equals the recorded set; changes are recorded before the next request (REQ-POS-301). | `failed/invariant_violated` |
| INV-6 | Every principal input is a ledger event before it reaches the model (REQ-POS-204). | `failed/invariant_violated` |
| INV-7 | A child's budget and capabilities are subsets of the parent's remainder (REQ-ARCH-115). | spawn refused |
| INV-8 | The effective execution envelope is recorded before the first model call. | `refused/definition_invalid` |
| INV-9 | No ceiling is raised except through a recorded `budget.extension` decision. | `failed/invariant_violated` |
| INV-10 | Every guard counter is derivable from ledger facts. | caught by fixture, not at run time |

`invariant_violated` records the invariant id and the violating part. The cause is `subject` when the violator is a harness component (strategy, seam, `context`, `tools`) and `infrastructure` when it is a Run, Compute, Authority or Model part (§6.1).

### 5.7 Retry

- **One policy.** Retry is one policy, injectable through the `decideRetry` seam and switchable off (REQ-POS-327). The default retries only K4's retryable error classes, up to `maxAttempts` per step with jittered exponential backoff, honouring the provider's retry-after.
- **Every attempt is recorded.** Each attempt is a `model.call.requested`/`.failed` pair plus a `kernel.retry.scheduled` decision, and the final give-up is `kernel.retry.abandoned`. Attempts are charged to `model_calls` and `cost_usd`.
- **No nested side-effect retries.** The kernel never retries a side effect. Tool effects are R3's (at-least-once with idempotency keys and `unknown` on doubt). A part that retries internally must expose the policy and record its attempts, or switch it off when embedded (P3 F18).
- **Interrupted streams** recover by `retry_step` (C0) or `continue_from_partial` (C1). Settled effects are never re-dispatched, and recovery attempts are charged to the budget (P7 F3; REQ-POS-807).
- **Retryable classes, exhausted:** `failed/model_error` with the last error class and cause `infrastructure`. **Non-retryable classes** (auth, invalid request, context overflow after K2's overflow path) give the same outcome after one attempt. Context overflow is `failed/context_overflow` once K2's reactive path has run (P11 REQ-POS-1301).

### 5.8 Timeouts

- `modelFirstChunkMs` and `modelCallMs` abort the stream through its abort signal. The result is a `timeout` model error, retryable by policy.
- `toolCallMs` is the default per call; tools may declare their own within bounds (K3; P6 F3). An expired call gets a typed `timeout` result. The kernel reports whether the stop was **hard** (the sandbox or process layer killed it) or **cooperative** (the tool acknowledged cancellation). A cooperative timeout is never reported as hard (P2 F3).
- `stepMs` bounds one directive's execution. Expiry ends the step `timeout` and counts toward the no-progress guard.
- `approvalDeadlineMs` expires an `ask`. `DecisionPoint` applies its typed default (deny), which is recorded, and the call is answered `denied`. The run continues (P8 REQ-POS-1001).

### 5.9 Output validation

- **Length truncation:** none of the step's tool calls executes. Each is answered with a typed `truncated-arguments` result, and the turn's `max_tokens` flag is sticky (P3 F3, P2 F2).
- **Final-output schema** (if declared): validated, with at most `maxRepairAttempts` repair steps (purpose `validation`). A failure counts as malformed.
- **Malformed output** (unparseable tool calls, unknown tool names, schema-invalid final output after repair) increments the consecutive-malformed guard. The model sees a typed, specific error, never a generic retry string (P6 F3). Argument-level validate → repair → strict is K3's (OL-116).
- **Provider refusal stop reason:** `refused/model_refusal`, cause `subject`.

### 5.10 Steering and interrupts

- **Input kinds.**
  - `follow_up`: queued, opens the next turn when the run is idle.
  - `steer`: applied at the next step boundary inside the active turn, recorded as `ledger.input.steered` before the next model request.
  - `cancel`: run-level.

  Steering is never injected mid-stream, which keeps the transcript well formed (F9; Codex `turn/steer`, P6 F13). Every input carries an operation id, and resubmission with the same id is idempotent (REQ-POS-306, P7 F11).
- **Steering cannot change** the execution envelope, the strategy, the tool set or authority (INV-5, INV-9).
- **Cancellation is checked at every directive boundary** and propagated in order (each step recorded as `kernel.interrupt.applied`):
  1. abort the in-flight model stream;
  2. signal in-flight tool calls cooperatively, then ask `sandbox` to kill them;
  3. cancel children bottom-up, each child's compensation before the parent's (REQ-POS-322).

  The run ends `cancelled` with `by`.
- **Approval waits** are the durable `awaiting_decision` state: an effect in `pending-approval` with its authoritative arguments (REQ-POS-805). They are resolved only through `DecisionPoint` with an answer bound to the recorded request (REQ-POS-520). Resume never re-executes earlier code to reach the wait (P10 F3 avoided).
- **A graceful host shutdown** is a driver stop: the run stays `suspended`, not `cancelled`.

### 5.11 Proposed default profile `default@1` (uncalibrated; U2 adopts it for the reference agent, E2 calibrates)

| Setting | Proposed value | Comparators read |
|---|---|---|
| `steps` | 100 | Agents JS 10 turns (P6 F1); AI SDK 20 (P7 F15); MAF 40 (P5 F28); Pydantic 50 (P5 F3); goose 1,000 (P9 §4.2) |
| `model_calls` (includes retries, repairs, validations, sub-calls) | 150 | derived: `steps` plus headroom for retries and validations |
| `total_tokens` / `cost_usd` | 3,000,000 / USD 2.00 | no comparator has a default (F1); values are placeholders for E2 |
| `turn_wall_ms` | 30 min | OpenClaw 48 h (P3 F28); MAF none by default (P5 F28) |
| `tool_calls` / `sandbox_ms` | 300 / 20 min | none (new) |
| `spawns` / `recursion_depth` | 0 / 0 at C0 (code-mode binding sets depth 1) | Zed's hard depth cap of 1 in code (FND-P8-005); RLM default depth 1 (txt L132) |
| guards: malformed / identical tool errors / consecutive tool errors / no progress | 3 / 3 / 5 / 10 min | MAF 3 consecutive errors (P5 F28); OpenClaw repetition guards (P3 F28) |
| `maxParallelCalls` | 4 | DeepSeek Harness 10 (P2 F3); Agents JS unbounded (P6 F1) |
| timeouts: first chunk / model call / tool call / step / approval | 60 s / 10 min / 120 s / 15 min / 15 min | the scaffold's 120 s bash timeout (P11 F9); OpenClaw exec 1,800 s (P3 F28) |
| retry | 3 attempts, 1 s, ×2, cap 60 s, jitter, honour retry-after | LangGraph 3 / 0.5 s / ×2 / 128 s (P10 F2) |
| `maxRepairAttempts` | 1 | — |

Each value is a knob with an effect test (OL-114). The profile is versioned, and its resolved values are recorded on every run (P10 F2 implication: one declared profile, never per-language defaults).

### 5.12 Data model and ledger events

- `ledger.run.created` carries `effectiveEnvelope` (every dimension as a value or `not-enforced`).
- R1 family 7: `budget.reservation.made`, `budget.usage.consumed` (with purpose and provenance) and `budget.limit.exhausted` (dimension, limit, observed, overshoot with provenance).
- K1 adds `budget.limit.warned` (crossing a declared fraction, proposed 0.8, which K2 may surface to the model as a notice; goose injects a turn-budget part at half, P9 §4.2), `budget.guard.tripped` (guard id, counter), and `budget.reservation.released` (also emitted on resume for a reservation whose call never completed).
- `kernel.retry.scheduled` / `.abandoned`, `kernel.interrupt.applied`, and `authority.decision.recorded` for `budget.extension`.
- The full list with durability and retention is §7.1.

### 5.13 State transitions (one budget dimension)

```mermaid
stateDiagram-v2
  [*] --> within: ceiling recorded on ledger.run.created
  within --> reserved: beforeModelCall / onSpawn (estimate ≤ remainder)
  within --> exhausted: estimate > remainder (pre-call refusal)
  reserved --> within: afterResponse (actual consumed; remainder > 0)
  reserved --> exhausted: afterResponse (remainder ≤ 0; overshoot recorded)
  within --> warned: remainder ≤ (1 − warnFraction) × ceiling
  warned --> reserved
  warned --> exhausted
  exhausted --> ended: onExhausted = end → budget_exhausted(dimension)
  exhausted --> yielded: onExhausted = yield_to_principal (C1)
  yielded --> within: budget.extension permitted (ceiling raised, recorded)
  yielded --> ended: extension denied or deadline → budget_exhausted(dimension)
  ended --> [*]
```

### 5.14 Producers and consumers

| Part · owner | Relation |
|---|---|
| `budget` · T3 | hosts the `ExecutionGuard` and `BudgetMeter`; owns accounting and price records with K4 |
| `kernel` · K1 | calls the guard at every boundary; executes retries, the steering queue and cancellation |
| `model` · K4 | usage with provenance, price records, error classes for retry |
| `sandbox` · S1 | `sandbox_ms`, hard kill on timeout and cancel |
| `authority` · S3/S7 | `budget.extension` decisions; the approval deadline default |
| `subagents` · W1, `workflows` · W2 | carve on spawn; W2 applies the same multi-dimensional budget at node boundaries (P10 F2) |
| `hosting` · H1 | turn-boundary metering and interrupt for hosted participants (REQ-POS-615, REQ-POS-1005) |
| `experiments` · E2 | identical `ExecutionEnvelopePolicy` per cell (matched budgets) |
| `reference-agent` · U2 | binds `default@1` |
| `trace` · T1, `evals` · E1 | budget facts as span attributes and as trial-ending causes |

### 5.15 Failure and recovery

- **Meter unavailable:** fail closed. The model call is refused and the run ends `failed/budget_meter_unavailable` with cause `infrastructure`.
- **Crash between reservation and response:** on resume, the reservation is reconciled. If `model.call.completed` exists, its usage stands. If not, the estimate is charged with provenance `estimated` and a `budget.reservation.released` event records the reconciliation. It is never assumed free.
- **Clock:** wall-clock dimensions use a monotonic clock within a process and recorded timestamps across a resume. Time spent `suspended` does not count toward `turn_wall_ms`.

### 5.16 Authority and security obligations

- Values come only from the agent definition, operator scope or a recorded extension. Repository-controlled files may tighten them, never widen them (mirroring REQ-SEC-107).
- The model cannot see or edit the policy beyond a remaining-budget notice that K2 may render.
- A missing required value is a refusal (deny-first), never an implicit unlimited.
- Cancellation always reaches the sandbox's hard kill (Q-41 posture).

### 5.17 Resource expectations

The guard is O(1) per call. It adds about two events per model step (reservation and consumption; R2 may merge them into `model.call.completed`) and one per tool outcome only when a guard trips. No model calls.

### 5.18 Acceptance criteria

| # | Criterion | Layer |
|---|---|---|
| AC-K1-11 | For each C0 budget dimension, a fixture drives exhaustion and asserts `budget_exhausted{dimension, limit, observed, overshoot}`. A pre-call refusal is asserted for `cost_usd` with a large estimate. | fixture-verified |
| AC-K1-12 | A cost ceiling over an unpriced model gives `refused/budget_unpriced`; the same run with a recorded override proceeds and records the override. | fixture-verified |
| AC-K1-13 | A parent with two concurrent children never exceeds its ceiling by more than the declared overshoot; child spend appears on the parent at each append. | fixture-verified (C1 for subagents; C0 for sub-calls when code-mode lands) |
| AC-K1-14 | The hand-rolled loop in §5.4 passes the `budget` conformance kit without importing `kernel`. | fixture-verified |
| AC-K1-15 | Retry: two retryable failures then success give three recorded attempts charged to the budget; a non-retryable class gives one attempt and `failed/model_error`. | fixture-verified |
| AC-K1-16 | Cancel during a sandboxed long command ends `cancelled`, the command is killed (hard), and the kill is recorded. | live-executed (C0, macOS and Linux) |
| AC-K1-17 | Steer during a tool call is applied before the next model request and recorded first; it cannot change the tool set. | fixture-verified |

### 5.19 Tier hypothesis, build round and theses

- **C0 (round 1):** all budget dimensions except `ledger_events`; the guards; `onExhausted: 'end'`; retry with `retry_step`; all timeouts; steer, follow-up and cancel; the generic guard API and its kit.
- **C1 (round 2):** `yield_to_principal` with extensions; `continue_from_partial`; `ledger_events`; the SDK adapters; the hosted turn-boundary meter (with H1).
- **Theses:** T2 supports (deny-first and fail-closed values), T7 supports (standalone guard), T4 supports structure and weakens equivalence (turn-granular hosted budgets). See §10.

---

## 6. Typed terminal and failure states (exhaustive)

### 6.1 The terminal outcome type

A3's five outcome kinds are kept (A3 §7.3). K1 adds a closed reason per kind and a **cause class** on every outcome, so that E1 and E2 can decide scorability from the record alone (F11; E1 §6.1). Reason and cause values follow A3's extension rule: `_`-prefixed values are extensions, and unknown unprefixed values are reserved for future versions.

```ts
// contracts
type Cause =
  | 'subject'         // the participant under test: model plus harness components (strategy, seams, context, tools)
  | 'infrastructure'  // provider, sandbox backend, ledger, meter or host failure outside the participant
  | 'instrument'      // a validator or scorer could not produce a verdict
  | 'policy'          // the run's configured conditions (definition, authority, budget configuration) prevented it
  | 'operator'        // a principal, parent run or operator chose to stop
  | 'unknown'         // typed unknown: recorded as such, never mapped to another class

type TerminalOutcome =
  | { kind: 'completed'; reason: 'answered' | 'submitted' | 'plan_complete' | 'closed_idle'; cause: 'subject';
      verification: { status: 'passed' | 'failed' | 'not-scorable' | 'not-run'; required: boolean }; result?: ArtifactRef }
      // rule: required ⇒ status = 'passed' (REQ-KRN-132)
  | { kind: 'budget_exhausted'; dimension: BudgetDimension; limit: number; observed: number;
      overshoot: { value: number; provenance: 'measured' | 'estimated' } | 'unknown'; cause: 'subject' }
  | { kind: 'failed'; reason: FailedReason; cause: Exclude<Cause, 'operator'>;
      errorClass?: string; guard?: GuardId; seam?: SeamId; invariant?: InvariantId; detail?: ArtifactRef }
  | { kind: 'cancelled'; by: 'principal' | 'parent' | 'operator'; reason: string; cause: 'operator' }
  | { kind: 'refused'; by: 'participant' | 'kernel' | 'authority' | 'sandbox'; reason: RefusalReason;
      cause: 'subject' | 'policy' | 'infrastructure' }

type FailedReason =
  | 'model_error'                // infrastructure: retries exhausted or non-retryable class (errorClass from K4)
  | 'context_overflow'           // subject: K2's reactive overflow path also failed
  | 'malformed_output_limit' | 'tool_error_limit' | 'no_progress'      // subject: loop-shape guards
  | 'verification_failed'        // subject: a required validator failed after the allowed rounds
  | 'verification_unavailable'   // instrument: validator not-scorable or errored under a 'block' policy
  | 'strategy_gave_up' | 'strategy_fault' | 'strategy_invalid_directive' | 'seam_fault'   // subject
  | 'invariant_violated'         // subject or infrastructure, by violating part (§5.6)
  | 'budget_unpriced'            // policy: a price disappeared mid-run under a cost ceiling
  | 'budget_meter_unavailable' | 'sandbox_unavailable' | 'unresolved_effects'          // infrastructure
  | 'nondeterminism'             // subject: replayed directive differs from the recorded one (C1)
  | 'internal'                   // unknown: the default branch of §6.3; errorClass and the fact class are required
  | `_${string}`

type RefusalReason =
  | 'model_refusal'                                            // by participant; cause subject
  | 'unsupported_requirement' | 'definition_invalid' | 'budget_unpriced' | 'budget_insufficient'
  | 'schema_version_unsupported' | 'resume_code_mismatch'      // by kernel; cause policy
  | 'denied'                                                   // by authority, at admission; cause policy
  | 'enforcement_unavailable'                                  // by sandbox probe; cause infrastructure (Q-41, Q-42)
  | `_${string}`
```

**Scorability guidance for E1 and E2 (E2 decides; K1 only records).** `subject` endings are scored, including `budget_exhausted`, `refused/model_refusal` and every subject `failed` reason, as E1 §6.1 reads Harbor's taxonomy. `infrastructure`, `instrument`, `policy` and `unknown` endings are not-scorable missing data, counted separately and never zero-filled (REQ-EVAL-103). `operator` endings are excluded from comparisons.

### 6.2 Run outcomes, driver stops and non-terminal states

- **Non-terminal run states:** `created`, `running`, `awaiting_decision` (an `ask` is pending), `idle` (between turns), `suspended` (no live driver).
- **Driver stops** end a *process's* driving of a run without ending the run: `superseded` (writer fence lost; REQ-RUN-101), `evicted`, `crashed`, `host_shutdown`, `ledger_unavailable`. The run is `suspended`. The stop is recorded as `ledger.run.suspended { driverStop }` when the ledger is reachable, otherwise reconstructed on resume with `mediation: 'reconstructed'`. A driver stop is never a terminal outcome (REQ-KRN-131).
- **Turn outcome:** each turn ends with exactly one `{ kind: 'idle' | 'awaiting_input' | 'awaiting_decision' | 'suspended' | 'run_ended' }` plus a sticky `maxTokensHit` flag (REQ-KRN-104; DeepSeek Harness's `max-tokens` rule, P2 F2).

### 6.3 Exhaustiveness table

Every fact the kernel can observe maps to a transition or a terminal outcome. A fact class not listed takes the default row (D), so no path ends a run silently or as success (OL-118). Each row gets a fixture (AC-K1-2).

| # | Source (part) | Fact | Handling | Resulting state or outcome · cause |
|---|---|---|---|---|
| 1 | model (K4) | stop: end of turn, no tool calls | `strategy.decide` | `completed/answered`, or turn → `idle` · subject |
| 2 | model | stop: tool use | `dispatch` | running |
| 3 | model | stop: length | INV-4: calls answered `truncated-arguments`; `maxTokensHit` set | running |
| 4 | model | stop: refusal or provider safety stop | — | `refused/model_refusal` (errorClass records which) · subject |
| 5 | model | stop reason not in K4's closed set | never read as end of turn | `failed/internal` (errorClass `unknown_stop_reason`) · unknown |
| 6 | model | retryable error (rate limit, overload, transport, timeout) | retry policy (§5.7) | running, or `failed/model_error` · infrastructure |
| 7 | model | non-retryable error (auth, invalid request) | one attempt | `failed/model_error` · infrastructure |
| 8 | model | context overflow | K2 reactive path, then one retry | running, or `failed/context_overflow` · subject |
| 9 | model / budget | usage unpriced under a cost ceiling | override recorded? | running, or `failed/budget_unpriced` · policy |
| 10 | strategy | `finish` | validators per task contract | `completed/*` (row 18) |
| 11 | strategy | `give_up` | — | `failed/strategy_gave_up` · subject |
| 12 | strategy | throws | — | `failed/strategy_fault` · subject |
| 13 | strategy | directive outside its declared requirements or not admissible | — | `failed/strategy_invalid_directive` · subject |
| 14 | strategy | `await_input` / `yield_turn` | turn closes | `idle` or `awaiting_input` (or `completed/answered` if the run is not kept open) |
| 15 | guard (budget) | dimension exhausted, pre-call or post-response | `onExhausted` | `budget_exhausted{dimension}` · subject, or yield (C1) |
| 16 | guard | loop-shape guard tripped | — | `failed/malformed_output_limit` \| `tool_error_limit` \| `no_progress` · subject |
| 17 | guard | invariant violated / meter unavailable | — | `failed/invariant_violated` · by violator / `failed/budget_meter_unavailable` · infrastructure |
| 18 | verify (K6) | scored pass / scored fail | verify-retry rounds | `completed/submitted` (passed) / next round or `failed/verification_failed` · subject |
| 19 | verify | not-scorable or errored | validator's declared policy | block: `failed/verification_unavailable` · instrument; retry: next round; escalate: `awaiting_input` |
| 20 | authority (S3/S7) | permit / deny | dispatch / typed `denied` result to the model | running |
| 21 | authority | ask | durable `pending-approval` effect | `awaiting_decision`; deadline → typed default deny → running |
| 22 | authority | task-level deny at admission | — | `refused/denied` · policy |
| 23 | sandbox (S1) | exec completed (any exit code) | exit code as data | running |
| 24 | sandbox | per-command typed refusal / hard timeout | typed tool result | running (counts toward tool-error guards) |
| 25 | sandbox | probe `none` at admission (and no named weaker grant) | — | `refused/enforcement_unavailable` · infrastructure |
| 26 | sandbox | backend lost mid-run | — | `failed/sandbox_unavailable` · infrastructure |
| 27 | effects (R3) | effect `unknown` at resume | R3 effect policy (replay only if both keys are `safe`) | typed `interrupted` / `abandoned` result to the model, or `failed/unresolved_effects` · infrastructure |
| 28 | tools (K3) | validation failure after repair / unknown tool / tool error | typed error result | running (guards count) |
| 29 | host seam | throws or returns a malformed value | — | `failed/seam_fault{seam}` · subject |
| 30 | ledger (R2) | append refused: superseded fence / store unavailable | stop driving | driver stop → `suspended` |
| 31 | ledger | newer schema version at resume / different code at resume | — | `refused/schema_version_unsupported` / `refused/resume_code_mismatch` · policy |
| 32 | ledger | replayed directive differs (C1) | — | `failed/nondeterminism` · subject |
| 33 | ledger | event-count ceiling reached (C1) | rollover if configured | `ledger.run.continued`, or `budget_exhausted/ledger_events` · subject |
| 34 | principal | follow-up while idle / steer while running / input while awaiting a decision | open turn / apply at boundary / queue (does not resolve the decision) | running / running / unchanged |
| 35 | principal / operator | cancel | §5.10 propagation | `cancelled{by}` · operator |
| 36 | principal | close while idle | — | `completed/closed_idle` · subject |
| 37 | coordination (W1) | child terminal outcome | becomes an observation to the parent strategy | running (the parent decides; nothing propagates automatically) |
| 38 | coordination | parent cancelled or failed | bottom-up cancel | child: `cancelled{by: parent}` · operator |
| 39 | coordination / budget | spawn or sub-call carve refused | typed `spawn_refused` observation | running (strategy decides) |
| 40 | admission | requirement unmet / definition invalid / unpriced cost cap / child minimum not coverable | — | `refused/unsupported_requirement` \| `definition_invalid` \| `budget_unpriced` \| `budget_insufficient` · policy |
| 41 | process | crash, eviction, host shutdown | resume from ledger | driver stop → `suspended` |
| D | any | a fact class not in rows 1–41 | — | `failed/internal` with errorClass and fact class · unknown |

**Cross-unit conflict found while building row 21.** P7 REQ-POS-805 keeps a pending approval durable across process loss, while P5 REQ-POS-520 turns requests "left unanswered when a run resumes" into explicit rejections. K1's handling: an approval survives suspension until `approvalDeadlineMs`, and expiry (whether observed live or at resume) becomes the decision point's typed default deny. Resume alone rejects nothing. S7 confirms (open question 4).

### 6.4 Mapping to the vocabularies read

| Source vocabulary | Value | Heniochos outcome |
|---|---|---|
| P11 REQ-POS-1300 | completed / submitted / step limit / cost limit / wall-clock limit / consecutive malformed / aborted / failed with error class | `completed/answered` / `completed/submitted` / `budget_exhausted{steps}` / `budget_exhausted{cost_usd}` / `budget_exhausted{turn_wall_ms}` / `failed/malformed_output_limit` / `cancelled` / `failed/*` with `errorClass` |
| mini-swe-agent (P11 F16; `LimitsExceeded`, `TimeExceeded` and `RepeatedFormatError` also read at the pin) | `Submitted`, `LimitsExceeded`, `TimeExceeded`, `RepeatedFormatError`, uncaught exception class | `completed/submitted`, `budget_exhausted{steps \| cost_usd}`, `budget_exhausted{turn_wall_ms}`, `failed/malformed_output_limit`, `failed/internal` (errorClass) |
| DeepSeek Harness turn outcomes (P2 F2) | completed / blocked / max-tokens / aborted / error | turn `idle` or `run_ended` / `awaiting_decision` / `maxTokensHit` flag / `cancelled` / `failed/*` |
| Claude Agent SDK result subtypes (P6 F27; docs-only) | `error_max_turns`, `error_max_budget_usd`, `error_during_execution`, `error_max_structured_output_retries` | `budget_exhausted{steps}`, `budget_exhausted{cost_usd}`, `failed/*` (reported), `failed/malformed_output_limit` |
| OpenAI Agents JS `RunErrorKind` (P6 F1) | `maxTurns`, `modelRefusal`, `invalidFinalOutput` | `budget_exhausted{steps}`, `refused/model_refusal`, `failed/malformed_output_limit` |
| LangGraph exits (P10 F1) | `done`, `out_of_steps`, `interrupt_*`, `draining` | `completed`, `budget_exhausted{steps}`, `awaiting_decision`, driver stop |
| Harbor `FailureCause` (E1 F14) | infrastructure (`sandbox_failed`, `model_provider_failed`, `harbor_failed`, `cancelled`), instrument (`verifier_failed`), subject (`agent_exhausted_budget`, `agent_refused_task`) | cause `infrastructure` / `operator` (cancelled), `instrument`, `subject` (`budget_exhausted`, `refused/model_refusal`) |

Hosted participants map their native vocabulary to `TerminalOutcome` in H1's adapters. Where a hosted participant reports only "error", the outcome is `failed/internal` with the reported class and `mediation: 'reported'`, never a guessed reason.

---

## 7. Event taxonomy draft and state machines

### 7.1 Loop events, aligned to R1's families

The owning part is the namespace; the producer is whoever appends (R1 §5 preamble). For native runs the producer of loop events is `kernel`. Hosted runs emit the same lifecycle and scope kinds through H1 adapters with `mediation: 'reported'`, and never `kernel.*`. Durability and retention classes follow REQ-RUN-106. **NEW** marks a deviation proposal for R2 (REQ-RUN-115).

| R1 family | Kind | Owner | When (kernel) | Key payload | Durability / retention |
|---|---|---|---|---|---|
| 1 Run lifecycle | `ledger.run.created` | ledger | admission passed | `specVersion`, `definitionHash`, `participantClass: 'native'`, `effectiveEnvelope` (every dimension as a value or `not-enforced`), `taskRef`, `parentRunId?` | dur / audit |
| 1 | `ledger.run.started`, `.idle`, `.resumed`, `.suspended` | ledger | lifecycle edges (§7.2) | `.suspended`: `driverStop` | dur / audit |
| 1 | `ledger.run.completed` \| `.failed` \| `.cancelled` \| `.budget_exhausted` \| `.refused` | ledger | exactly once, last | the full `TerminalOutcome` (§6.1) | dur / audit |
| 1 | `ledger.run.continued` (C1) | ledger | event-count rollover | successor run id | dur / audit |
| 2 Scope | `ledger.turn.opened` / `.closed` | ledger | turn edges | `turnId`, trigger; `.closed`: turn outcome, `maxTokensHit` | dur / eval |
| 2 | `ledger.step.opened` / `.closed` | ledger | every `model_step` or `subcall` | `.opened`: the **directive**; `.closed`: stop reason, proposal count, validity, truncation | dur / eval |
| 3 Input | `ledger.input.received`, `ledger.input.steered` | ledger | input accepted / steer applied at a boundary | `operationId`, `whenBusy` | dur / audit |
| 4 Model | `model.call.requested`, `.completed`, `.failed`; `model.call.delta` | model | each attempt | `purpose`, `attempt`, `estimate`; usage with provenance; `errorClass`, `retryable` | dur / eval (delta: eph) |
| 5 Effects | `effects.effect.intended` … `.settled` / `.unknown` | effects | `dispatch`, `invoke` | `.intended` carries the directive | dur / audit (R3) |
| 6 Authority | `authority.decision.recorded`, `authority.approval.requested` / `.resolved` | authority | each effect; `budget.extension` | verdict, deadline, default applied | dur / audit (S3/S7) |
| 7 Budget | `budget.reservation.made`, `budget.usage.consumed`, `budget.limit.exhausted` | budget | guard calls | dimension, amounts, purpose, provenance, overshoot | dur / audit |
| 7 | **NEW** `budget.limit.warned`, `budget.guard.tripped`, `budget.reservation.released` | budget | warn fraction crossed; loop-shape guard; reconciliation | dimension or guard id, counter, reason | dur / audit |
| 9 Context | `context.compaction.recorded` | context | `compact` directive or overflow path | K2's payload | dur / eval |
| 12 Coordination | `subagents.child.spawned` / `.joined` (C1) | subagents | `spawn` | the directive, `carve` | dur / audit |
| 16 Deltas | `model.call.delta`, `sandbox.exec.output_delta` | parent's owner | streaming | — | eph / none |
| **NEW 17 Control** | `kernel.strategy.bound` | kernel | after `ledger.run.created` | `id`, `version`, `family`, `knobsHash`, `knobs` | dur / eval |
| 17 | `kernel.retry.scheduled` / `.abandoned` | kernel | retry decisions | `attempt`, `delayMs`, `errorClass` | dur / audit |
| 17 | `kernel.interrupt.applied` | kernel | cancellation propagation steps | target (`stream` \| `tool` \| `child`), hard or cooperative | dur / audit |
| 17 | `kernel.seam.faulted` | kernel | a seam threw or returned a malformed value | `seam`, `errorClass` | dur / audit |
| 17 | `kernel.plan.item_opened` / `.closed` (C1) | kernel | `plan-execute` items | item id, slice, outcome | dur / eval |

**Why a seventeenth family, and why so small (F12).** The bound strategy (a factor for T3), retry decisions (REQ-POS-202), applied interrupts and seam faults have no home in R1's families. Directives do not get their own kind. They ride in the payload of the event that executes them, which gives replay a determinism check (REQ-KRN-109) at no extra event per step. The alternative, a `kernel.directive.issued` kind, is listed for R2 to choose with measured write cost.

**Ordering within a run (durable before visible, REQ-POS-309):**
1. `ledger.run.created` → `kernel.strategy.bound` → `ledger.run.started` → `ledger.turn.opened` (→ `ledger.input.received`).
2. Each step: `ledger.step.opened{directive}` → `budget.reservation.made` → `model.call.requested` → (`model.call.delta`*) → `model.call.completed` → `budget.usage.consumed` → `ledger.step.closed`.
3. Each call: `effects.effect.intended{directive}` → `authority.decision.recorded` → … → `effects.effect.settled`.
4. Close: `ledger.turn.closed` → terminal lifecycle event.

Nothing reaches `RunHandle.events` before it is committed.

**Projections fed** (R1 §5.1):
- P-replay: everything durable.
- P-transcript: input, model, context and scope events.
- P-span: lifecycle, scope, model, effect and coordination events; strategy id as an attribute.
- P-eval: the terminal outcome with cause, the strategy binding, usage by purpose.
- P-search: status, terminal kind and totals.

T1 maps them to OTel GenAI spans.

### 7.2 Run lifecycle (refines A3 §4.2)

```mermaid
stateDiagram-v2
  [*] --> created
  created --> refused: admission refusal (§6.3 rows 22, 25, 40)
  created --> running: ledger.run.started
  running --> awaiting_decision: ask pending (durable pending-approval effect)
  awaiting_decision --> running: decision recorded (permit, deny or deadline default)
  running --> idle: turn closed and run kept open
  idle --> running: follow-up input opens a turn
  idle --> completed: closed by principal or policy (closed_idle)
  running --> suspended: driver stop (crash, eviction, fence lost, ledger unavailable)
  awaiting_decision --> suspended: driver stop
  suspended --> running: resume (state refolded from the ledger)
  suspended --> awaiting_decision: resume with an approval still pending
  suspended --> refused: resume refused (schema or code version)
  running --> completed
  running --> failed
  running --> budget_exhausted
  running --> refused: model refusal
  running --> cancelled
  awaiting_decision --> cancelled
  idle --> cancelled
  completed --> [*]
  failed --> [*]
  budget_exhausted --> [*]
  refused --> [*]
  cancelled --> [*]
```

An `idle` run needs no live driver: it is a ledger state, so a process may exit while its runs are idle without suspending them.

### 7.3 Turn machine

```mermaid
stateDiagram-v2
  [*] --> opened: ledger.turn.opened
  opened --> deciding
  deciding --> stepping: model_step / subcall admitted
  deciding --> dispatching: dispatch / invoke admitted
  deciding --> validating: validate admitted
  deciding --> other: compact / spawn / exec_code admitted
  deciding --> closing: yield_turn / await_input / finish / give_up
  deciding --> closing: guard or interrupt produced a terminal outcome
  stepping --> deciding: step closed (strategy.reduce, guard.observe)
  dispatching --> deciding: outcomes settled (or typed denied, refused, timeout, unknown)
  dispatching --> waiting: an ask is pending
  waiting --> dispatching: decision recorded
  validating --> deciding: validation outcome recorded
  other --> deciding
  closing --> [*]: ledger.turn.closed (idle | awaiting_input | awaiting_decision | run_ended)
```

---

## 8. Comparison with the eleven-system study's scaffold and recommendations (answer to brief question 4)

### 8.1 The minimum-viable-harness scaffold, element by element

The paper calls its scaffold "∼90 lines". It has 82 (P11 F2 item 6). It is the right *shape*: a linear loop, inline limit checks, threshold compaction, a few tools and instruction-file discovery. Heniochos keeps that shape. It does not copy the code, because of the six defects P11 F9 found by reading it.

| Scaffold element (P11 F9) | Scaffold behaviour | Heniochos design | Where |
|---|---|---|---|
| Linear `while` loop | inline limit and compaction calls | deterministic driver + `tool-loop` strategy + `ExecutionGuard`; the loop shape is unchanged | §3.3, §4.4, §5.3 |
| Limit check (defect 1) | `async def _check_limits` raises `StopIteration`, which surfaces as `RuntimeError`: an untyped crash | every limit maps to a typed `TerminalOutcome`; limits are checked before every model call and after every response | §5.5, §6; REQ-KRN-103, REQ-KRN-113 |
| Compaction (defect 2) | keeps the last 30 % of messages by count, which can orphan tool results; no overflow path | K2's pair-preserving compaction with a reactive overflow path (P11 REQ-POS-1301); the kernel's `compact` directive and §6.3 row 8 | §4.3; K2 |
| Cost (defect 3) | `cost += resp.get("cost", 0.0)`: unpriced is free | unpriced under a cost ceiling is a typed refusal; usage carries provenance | §5.5 rule 4; REQ-KRN-114 |
| Tool schemas (defect 4) | name plus docstring, no parameters | K3's strict schemas and validate → repair → strict (REQ-POS-602, REQ-POS-507); the declared set recorded per step (INV-5) | K3; §5.6 |
| "Middleware pipeline" (defect 5) | two hard-wired calls | typed host seams + guard + strategy, with declared ordering from K7 (REQ-POS-500) | §3.3; REQ-KRN-123 |
| Bash (defect 6) | `subprocess.run(…, shell=True)` on the host | every command through `ExecHandle` in the default-on, fail-closed sandbox with an environment allowlist (Q-41; REQ-SEC-100, REQ-SEC-101, REQ-SEC-108) | §3.9; S1 |
| Serial tool execution | one call at a time | K3's per-call concurrency classifier (REQ-POS-203) under the guard's `maxParallelCalls` | §5.3 |
| AGENTS.md discovery | root-to-leaf | K5, with trust and provenance (P11 REQ-POS-1309) | K5 |
| Absent | ledger, authority, verification, evaluation | loop events on the one record (§7); `DecisionPoint` for every effect; `verify-retry`; the terminal outcome with cause feeding E1 and E2 | §6, §7, §9 |

**Size.** For calibration: the paper's scaffold is 82 lines, mini-swe-agent's agent class is 190 (P11 F15), and pi-agent-core is about 2.5k (P3 F1). K1 sets no line target for the kernel. It sets two adoption targets instead:
1. the hand-rolled loop of about 100 lines in §5.4 adopts the guard and typed outcomes without the kernel (REQ-KRN-124);
2. the same coding case run through that loop and through the kernel is the paired evidence for T7 (§9.4).

### 8.2 The 18 recommendations, as they bear on K1

The P11 dispositions are kept. The column "K1 element" says what this design does about each; the rest are routed to their owners.

| # | Recommendation (abridged, P11 §5.1) | P11 disposition | K1 element | Other owner |
|---|---|---|---|---|
| R1 | Start with a linear loop; move to a middleware pipeline at three or more orthogonal turn policies | adapt | The driver is the linear loop. Turn policies (budget, authority, compaction, validation) are guard, seams and strategy from day one, so it is never a branchy loop. | K7 (ordering) |
| R2 | Per-model metadata layer | adopt | A per-model default strategy binding as a profile rule with an assumption-debt record (C1) | K4, I3 |
| R3 | Bash first; typed file tools (Heniochos adaptation) | adapt | Every call goes through `DecisionPoint`; `invoke` for host-authored calls | K3 |
| R4 | Deferred tool loading above about 15 tools | adopt | `hydrateDeferredTool` seam (C1); tool-set changes recorded before the next request (INV-5) | K3, K5 |
| R5 | Edit contract per model tier | adopt | — | K3, K4 |
| R6 | Hierarchical context files | adapt | — | K5 |
| R7 | Threshold compaction with a verbatim tail; same routine on overflow | adopt | `compact` directive; overflow row 8 in §6.3 | K2 |
| R8 | No RAG over code | adopt | — | K2, K3 |
| R9 | Approval modes as presets | adapt | `plan-execute` plans with a restricted tool set and an authority profile, never prompt-only modes | S3, S7 |
| R10 | OS sandbox (Heniochos: by default) | adapt | Admission enforcement probe; `refused/enforcement_unavailable` | S1 |
| R11 | Safety floor frozen at import | adopt | Nothing in the loop (steering, strategy, model output) can lower it; budget extension only through `DecisionPoint` | S3 |
| R12 | Single-agent until needed | adapt | `default@1` sets `spawns: 0` at C0 | U2, W1 |
| R13 | ACP server; subagents in-process; A2A unproven | adopt | Child runs may execute in-process through `Spawner`, with carved budgets and charge-on-append | H2, W1 |
| R14 | Skills for templates, MCP for integrations | adopt | — | K5, K3, S6 |
| R15 | No LangChain-class framework for the runtime | adopt | The kernel is an optional leaf; strategies are pure; the guard is standalone. Heniochos must not become the loop-owning framework itself (F2). | U1, K7 |
| R16 | Prove retrieval against ripgrep first | adopt | The measurement plan's pattern (§9) applies to any such proposal | E2 |
| R17 | Do not wrap every SaaS API as a tool | adopt | — | K3, U2 |
| R18 | Ship the cheap caps, not elaborate stuck detection | adopt | Budgets in thirteen dimensions, three loop-shape guards and a no-progress window, all typed exits | T3 |

### 8.3 Observations and patterns that shaped K1 (P11 §3, §4)

- **Observation 1** (loop sophistication does not predict benchmark results): keep the kernel small, and measure strategies on cost, exit causes and verified completion, not pass rate alone (§9.2).
- **Observation 13** (the scaffold): §8.1.
- **Patterns.**
  - 9 (stuck detection) → the cheap caps.
  - 13 (middleware pipeline) → seams and guard.
  - 10 and 19 (reflection and outer verification loops) → `verify-retry`.
  - 3 (recursive composition with explicit depth and carved budgets) → the carve rules and the `recursion_depth` dimension.
  - 17 (turn-level checkpoint) → R3's effect intents; the kernel only requests them.
  - 6 (template method) → avoided (§4.2).

---

## 9. Control-strategy comparison and measurement plan (feeds E2)

### 9.1 Comparison of the initial family

Entries in *italics* are hypotheses to be measured (§9.3), not findings.

| Axis | `tool-loop` | `verify-retry` | `plan-execute` | `state-graph` | `code-mode` (+ recursion) |
|---|---|---|---|---|---|
| Who chooses the next action | the model, every step | the inner strategy; the validator accepts | the model once (the plan), then host sequencing | host code over typed observations | the model's program; the isolate runs it |
| Determinism of the controller | high (trivial rules) | high | high, apart from the plan contents | highest (the whole graph is data) | the controller is deterministic, but the program is model-written, so the control flow is stochastic |
| Replay | directive recompute | directive recompute plus recorded verdicts | the plan artifact is recorded | graph hash plus facts | script artifacts plus a nested-call log (cf. Cloudflare codemode replay log, P7 F4) |
| Expected cost profile | proportional to steps | inner cost × up to `maxRounds`, plus validator sandbox time | *fewer model calls per item* (ReWOO's claim on QA, not coding) | *lowest variance on known procedures* | *heavy tail with recursion* (RLM txt L266, L309) |
| Main failure modes | wandering, malformed loops, guard trips | validator flakiness (not-scorable), overfitting to the test command | wrong plan, replan churn | dead ends; rigidity on novel tasks | syntax errors that propagate into sub-calls (RLM txt L304); sub-call explosion |
| Verification fit | needs an external validator | built in | per item | per state | as `verify-retry` around it |
| Security surface | model-proposed calls through authority | plus templated validator calls | the plan cannot add tools or grants | templated calls through authority | an isolate (not the sandbox) plus nested calls through authority (REQ-POS-304, REQ-POS-312) |
| Evidence strength for Heniochos | strong as a shape (F1) | moderate (MAF loop; patterns 10 and 19) | weak (one paper; no coding evidence read) | moderate as runtimes (P10 F1, F11; P1 F2) | moderate as a mechanism (RLM, CodeAct, two isolates); weak for coding |
| Tier | C0 | C0 | C1 | C1 | C1 |

### 9.2 Measurement plan

**Question.** At matched budgets, does strategy *S* change verified completion, cost per verified completion, tail cost or the distribution of terminal outcomes, compared with the incumbent `tool-loop`?

**Factors and fixed conditions.**
- **Primary factor:** the strategy binding (id, version, resolved knobs).
- **Secondary factor:** budget level. Three levels are run as multiples of the `default@1` vector (proposed 0.5×, 1× and 2×), which gives a cost-quality curve instead of one cell tuned to one level (F14 counter-evidence).
- **Held fixed within a study:** the model (a second model is added at C1 to test whether the strategy effect shrinks with model strength, P11 §3 Observation 1), the agent-definition hash apart from the strategy, the tool set, the context and compaction strategy, the sandbox and authority policies, and the validator.

**Matching enforced by the runtime, not trusted.**
- Every trial in a comparison group records an identical `effectiveEnvelope` on `ledger.run.created`, apart from the budget-level factor. E2 refuses a comparison whose recorded vectors differ (REQ-KRN-128).
- Plan, validation, sub-call, compaction and retry spend are charged to the same vector. Judge spend (`purpose: 'judge'`) is excluded from the subject's budget and reported separately (E1 §6.1, F17).

**Per-trial record** (from P-eval; R1 §5.1):
- the terminal outcome (kind, reason, cause);
- verification status;
- usage by purpose (tokens, cost, model calls);
- `turn_wall_ms`, steps, sandbox time and overshoot;
- E1 scorer outcomes.

**Scorability.** As in §6.1: subject endings are scored (`budget_exhausted` and model refusal count as failures of the cell), while infrastructure, instrument, policy and unknown endings are not-scorable, counted per cell and never zero-filled (REQ-EVAL-102, REQ-EVAL-103).

**Metrics.**
1. Verified success rate (primary).
2. Cost per verified success.
3. Median, p90 and p95 of cost, tokens and wall time per trial (tails matter: F14, F16).
4. Distribution of terminal reasons and causes.
5. Success against budget level (the efficiency curve).
6. Overshoot distribution.
7. Reliability across replicates (pass^k, A4 F19).

**Design.**
- Trials are paired by case, with concurrent arms run in the same window against the same model version.
- K replicates per cell: at least 3 for paid cells (CONVENTIONS §9.2), with power planned by E2.
- Run order is randomised.
- Knobs are tuned only on a development split and compared on a held-out split.
- INCONCLUSIVE is a first-class verdict (A4 F19).
- Every knob that enters as a factor has passed its effect test first (OL-114).

**Arms and cases.**
- **Incumbent:** `tool-loop`.
- **External control arm:** mini-swe-agent hosted as a subprocess participant (P11 F21). Its usage is `reported`, so it is compared on verified success and on exit causes, not on budget efficiency.
- **Cases:**
  - C0 and early C1: coding cases (G1-5), drawn from Harbor/Terminal-Bench through E3 and SWE-style tasks, for `verify-retry` and `plan-execute` against `tool-loop`;
  - C1: long-context and research cases for `code-mode` with recursion.

**Cost and ownership.** K1 spends nothing. The first paid comparison belongs to E2 and E3, within E3's Q-17 bucket or a reserve draw the coordinator approves. It is an observation obligation (OBS-K1-001).

### 9.3 Hypotheses for E2 (none is a claim of this note)

| Id | Hypothesis | Motivating evidence | Falsified if |
|---|---|---|---|
| H-K1-a | `verify-retry` raises verified success over `tool-loop` at equal budget on cases with an executable check | P11 patterns 10 and 19; the evaluator-optimizer pattern; MAF's outer loop (P5 F28) | no improvement at any budget level, or improvement only at 2× (that is a budget effect, not a strategy effect) |
| H-K1-b | `plan-execute` lowers tokens per verified success at equal success | ReWOO's token-efficiency claim (QA tasks) | equal or higher tokens per success on coding cases |
| H-K1-c | `code-mode` with recursion helps long-context cases but has a heavier cost tail | RLM txt L260–L266, L309 | no quality gain, or a p95 cost no different from `tool-loop` |
| H-K1-d | `state-graph` lowers the variance of terminal outcomes on well-specified procedures | superstep runtimes' typed exits (P10 F1) | variance of reasons and causes not lower across replicates |
| H-K1-e | Strategy effects shrink as model strength grows | P11 §3 Observation 1 | the effect is equal or larger on the stronger model |

### 9.4 Paired adoption evidence for T7

One coding case is run twice: (a) through the hand-rolled loop of §5.4 with the `budget` guard and typed outcomes, and (b) through the kernel with `tool-loop`. Both record to one ledger and are scored by one eval.
- **Fixture-verified at C0:** the two runs share terminal vocabulary, budget events and P-eval rows.
- **Live-executed in build round 1:** the same pairing is run live.

The pairing tests "parts compose without the kernel" directly (F2; P12 F1 "what would change it").

### 9.5 What E2 needs from K1 (interface summary)

- The strategy binding on `kernel.strategy.bound`.
- `effectiveEnvelope` on `ledger.run.created`.
- `TerminalOutcome` with cause on the terminal lifecycle event.
- Usage by purpose with provenance.
- Verification status.
- Refusal of mismatched envelopes inside a comparison group.

All are specified in §5–§7.

---

## 10. Theses touched

| Thesis | Mark | Why |
|---|---|---|
| T1 one logical ledger | **supports (weak)** | Loop events fit R1's sixteen families with one five-kind control family and three budget kinds (F12). Every kernel fact is a ledger event and kernel state is a projection. Write volume is unmeasured (R2). |
| T2 enforced safety by default | **supports (structural)** | The kernel holds no authority. Exec-requiring runs are refused when enforcement is unavailable (Q-41). Missing execution-envelope values refuse rather than default to unlimited. Cancellation reaches the sandbox's hard kill. No UX evidence. |
| T3 harness as an experimental factor | **supports (design); value untested** | Strategies are data-identified, versioned, knob-tested factors under a runtime-enforced matched budget with cause-typed exits (F5, F14). Whether matched comparisons change decisions is E2's to show (§9). |
| T4 hosted participants | **supports structure; weakens equivalence** | Hosted runs share `Participant`, `RunHandle` and `TerminalOutcome`. Budgets reach them only at turn granularity with recorded overshoot, and budgets cannot be carved inside a black box (F15). |
| T5 profiles and assumption debt | **supports (weak)** | A per-model default strategy binding and the `default@1` values are conditioned rules that need assumption-debt records (§4.8, §5.11). Untested. |
| T6 verification as runtime | **supports** | A required validator gates `completed`. Not-scorable never passes, and its handling is a declared policy (REQ-KRN-132). `verify-retry` is C0. |
| T7 library of parts | **supports, conditionally** | Every K1 mechanism is reachable without the kernel: the guard in `budget`, types in `contracts`, pure strategies (F2). Counter-evidence carried: builders may copy the cheap caps rather than import them (P11 F22). §9.4 is the test. |
| T8 integration as moat | **not touched** | — |
| T9 TS-first viability | **not touched** | The kernel is pure TypeScript with no native need. Nothing here tests systems-layer feasibility. |
| T10 a small live core first | **supports, conditionally** | K1 adds no part. The C0 slice is the driver, two strategies and the C0 execution envelope. The risk is breadth: thirteen dimensions, three guards and forty-one handling rows each need a fixture. X4 may trim `sandbox_ms`, `spawns` and `recursion_depth` to fixed values at C0. |

---

## Question coverage

| # | Unit question, deliverable or obligation (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Minimal kernel loop contract (inputs, event stream, termination, typed exits), and how it stays optional under the library-of-parts decision | §3.1 (contract), §3.3 (signatures and loop spec), §3.4 (standalone story), §6, §7; F1–F3 | answered |
| Q2 | The initial strategy family (tool-loop, plan-execute, workflow/FSM, deterministic envelope, code-mode/RLM-style) and the interface that makes strategies swappable and measurable | §4.3 (`ControlStrategy`, directives, combinators), §4.4 (family; the brief's "workflow/FSM" is `state-graph`), §4.6, §9; F4, F5, F16 | answered (C0: two families; C1: three) |
| Q3 | What the execution envelope holds (budgets, stop/retry/timeouts, invariants, schema validation, steering and interrupts) | §5.1–§5.11; F6–F10 | answered |
| Q4 | Comparison with the ~90-line scaffold and the eleven-system recommendations | §8.1 (element by element), §8.2 (R1–R18), §8.3; F13 | answered |
| D1 | Design note with TypeScript-flavoured contracts, a state machine and an event-taxonomy draft | §3.3, §4.3, §5.3, §6.1 (signatures); §3.6, §4.7, §5.13, §7.2, §7.3 (Mermaid); §7.1 (taxonomy) | answered |
| D2 | Control-strategy comparison and a measurement plan | §4.4, §9.1 (comparison); §9.2–§9.5 (plan; OBS-K1-001) | answered (plan only; nothing run) |
| A1 | Every contract names its consumer parts and a standalone-adoption story | §3.4 + §3.7; §4.5 + §4.8; §5.4 + §5.14 | answered |
| A2 | Termination and failure states are exhaustive and typed | §6.1 (closed types), §6.2 (driver stops, non-terminal states), §6.3 (41 rows plus default row D), §6.4 | answered (fixtures pending: AC-K1-2) |
| OL-005 | Include a general-purpose agent harness | §3 (kernel as the native participant), §4 (family beyond coding), §5 | answered (design); coding is the C0 domain (G1-5) |
| OL-054 | The runtime/harness seam is first-class | §3.1 (harness holds no durable state; `Participant` seam), §3.8, §5.10 (approvals as Run-plane state), §6.2 (driver stops versus run outcomes) | answered |
| OL-055 | Prior-program lessons applied | Deterministic outer loops: F1, F4, REQ-KRN-102. Inert knobs: F5, AC-K1-8. Typed refusal: §6. Delivery semantics: §3.8 and §5.15 (deferred to R3/R4). Eval correctness: §6.1, §9.2. ACI typing: §5.9 (K3). Prompt inflation: K2/K5. Small first round: §10 T10. Live-first: REQ-KRN-129. | partial: K1 discharges its share; the rest is routed |
| OL-111 | Deterministic outer loops with the stochastic step innermost and typed exits (public or derivation support) | F1 (thirteen loops plus code at a pin), F4 (Anthropic page; derivation), A4 F17; REQ-KRN-102, REQ-KRN-106 | answered |
| OL-118 | Typed refusal over silent degradation | §6.1 (`unknown` is a typed cause; reasons closed), §6.3 row 5 and row D, §5.5 rules 1 and 4 (`not-enforced`, unpriced), §5.8 (cooperative versus hard timeouts); REQ-KRN-105, REQ-KRN-111, REQ-KRN-114 | answered |

## What I did not examine

- **Code of any audited project other than mini-swe-agent's `default.py` lines 90–152.** All other code-level claims are taken from accepted notes at their A2 pins, with errata FND-P3-015, FND-P6-014 and FND-P11-023 applied. Disposition: out of scope for a design unit; spot-checkers re-read the cited notes.
- **ReWOO and CodeAct beyond their abstracts.** They motivate the `plan-execute` and `code-mode` families only, and no number from them is relied on. Disposition: deferred to E2 if H-K1-b or H-K1-c is tested.
- **RLM appendices** (prompts, training details) were read only where grep hits fell (txt L652–L762). Disposition: deferred to K3 (isolate design) and E2 (OBS-K1-005).
- **ACP stop-reason vocabulary** (mapping `TerminalOutcome` to ACP when Heniochos is driven over ACP). Disposition: deferred to H2 (`expose`).
- **OTel GenAI span mapping** of the kernel's events. Disposition: deferred to T1.
- **Event write volume and the directive-in-payload choice.** Disposition: observation obligation OBS-K1-003 (R2).
- **Calibration of `default@1`.** Values are proposals. Disposition: observation obligation OBS-K1-004 (E2 with U2).
- **Budget accounting internals, price records and the reservation estimator.** Disposition: deferred to T3 and K4.
- **Live behaviour of anything designed here.** Nothing was run. Disposition: observation obligation OBS-K1-002 (X4, build round 1).
- **Hosted-participant budget overshoot.** Disposition: observation obligation OBS-K1-006 (H1 spike).
- **Windows enforcement.** Disposition: out of scope (Q-42: lower tier at C0; S1's OBS-S1-002).
- **LangChain `create_agent` middleware limits** (P10 F2 counter-evidence). Disposition: out of scope (not pinned; LangGraph is a W2/H1 concern).
- **Long-lived agent identity** (Cloudflare-style durable agents, A3 open question 2). K1 answers only the turn and budget side (open question 13). Disposition: deferred to R2 and R5.

## Open questions

No operator ruling is required. No §Q row is proposed. Every question below names its resolving unit.

1. **Event taxonomy deviation (R2).** Accept the proposed family 17 (`kernel.strategy.bound`, `kernel.retry.scheduled`/`.abandoned`, `kernel.interrupt.applied`, `kernel.seam.faulted`, and `kernel.plan.item_*` at C1) and three `budget.*` kinds (`limit.warned`, `guard.tripped`, `reservation.released`)? Carry directives in executing events' payloads, or add `kernel.directive.issued`? (§7.1; OBS-K1-003.)
2. **Guard semantics split (T3).** T3 owns the meter, accounting and price records (with K4); K1 owns `ExecutionGuard` semantics (§5.3, §5.5). T3 confirms, and specifies the reservation estimator and its declared error bound.
3. **Placement (K7, U1).** Keep the guard in `budget` (no new part), or make it a separate standalone part? Package strategies one per package or as one package? Add a `control-strategy` slot and knob registry to the agent-definition schema (§4.1, §5.1)?
4. **Approval durability against rejection on resume (S7).** P7 REQ-POS-805 keeps pending approvals durable across process loss, and P5 REQ-POS-520 rejects requests left unanswered when a run resumes. K1 proposes: durable until `approvalDeadlineMs`, and expiry (live or at resume) is the decision point's typed default deny (§6.3).
5. **Closed vocabularies (K4).** The model part's stop-reason and error-class sets (§6.3 rows 1–9) must be closed and versioned. Internal adapter retries must be exposed and switchable (F7). The price record must say "unpriced" explicitly.
6. **Context seam (K2).** The `compact` directive and its overflow signalling; a `ContextNeed` that includes `metadata_only` for RLM-style runs; rendering of a remaining-budget notice when `budget.limit.warned` fires.
7. **Code-mode isolate (K3).** Suspend-on-sub-call semantics (§4.4), per-tool timeouts with hard or cooperative reporting (§5.8), and the per-call concurrency classifier under `maxParallelCalls`.
8. **Validator policies (K6).** Each validator declares its pass rule and its not-scorable handling (`block`, `retry`, `escalate`; REQ-EVAL-106), and the C0 test-command validator emits the shared outcome record.
9. **Scorability by cause (E1, E2).** Adopt §6.1's guidance (subject endings scored, others not-scorable), refuse comparisons with mismatched `effectiveEnvelope` (§9.2), and set the budget levels.
10. **Children (W1).** Carve-on-spawn, charge-on-append, bottom-up cancel, and in-process placement of child runs (§5.5 rule 5, §5.10).
11. **Hosted vocabulary mapping (H1).** Map each first-class participant's native terminal states to `TerminalOutcome` with `mediation: 'reported'`, and run the turn-boundary meter (REQ-KRN-125; OBS-K1-006).
12. **Reference-agent defaults (U2).** Adopt `default@1` (including the placeholder USD 2.00 cost ceiling and `spawns: 0`) or replace its values, recording the rationale as an assumption-debt record (§5.11).
13. **Run granularity (R2, R5; A3 open question 2).** K1's working answer: with `keepOpenAfterTurn`, a chat follow-up is a new turn in an open run. Budgets span turns, with `turn_wall_ms` per turn and an optional `run_wall_ms`. Durable agent identities across runs are R5's.
14. **C0 trim (X4).** Whether `sandbox_ms`, `spawns` and `recursion_depth` are fixed constants at C0, and how many of §6.3's 42 rows (41 plus the default row) need live rather than fixture evidence.

## Spec requirements emitted

- REQ-KRN-100 — The `kernel` is an optional composition implementing `Participant` with class `native`. No part depends on it, and every mechanism it uses (guard, terminal outcomes, strategy contract, event kinds) is available from a standalone part or from `contracts`. · engineered · C0 · F2
- REQ-KRN-101 — A kernel run takes a `RunSpec` (task, agent-definition hash, strategy binding, execution-envelope policy, inputs) and injected `RunEnv` seams. It links no model provider, sandbox backend or store by default, and refuses to start with a typed `refused` outcome when a required seam is missing. · fixture-verified · C0 · F1, F2, F3
- REQ-KRN-102 — The only stochastic operation inside the kernel is the model call that answers a `model_step` or `subcall` directive. Strategy decisions, admission, retry, termination and acceptance are deterministic functions of the ledger projection and the recorded configuration. · fixture-verified · C0 · F1, F4
- REQ-KRN-103 — Every run ends with exactly one terminal outcome from the closed set (`completed`, `budget_exhausted`, `failed`, `cancelled`, `refused`), each with a closed reason and a cause class (`subject`, `infrastructure`, `instrument`, `policy`, `operator`, `unknown`), recorded as the run's terminal lifecycle event. · fixture-verified · C0 · F11
- REQ-KRN-104 — Every turn ends with exactly one typed turn outcome, and a `max_tokens` truncation within the turn is sticky (never downgraded by a later step). · fixture-verified · C0 · F10, F11
- REQ-KRN-105 — The kernel's handling table maps every fact class (model stop reasons and errors, directives, guards, validator outcomes, decisions, sandbox results, effect states, seam faults, ledger errors, principal and parent inputs, process loss) to a transition or terminal outcome. An unmapped fact ends the run `failed/internal` with the fact class recorded, never `completed`. · fixture-verified · C0 · F11
- REQ-KRN-106 — Control strategies implement one `ControlStrategy` contract: pure `init`, `decide` and `reduce` over a serialisable state rebuilt from ledger facts, emitting only typed directives. A strategy never calls a model, tool, sandbox or store directly. · fixture-verified · C0 · F4
- REQ-KRN-107 — Each strategy has a stable id, a semver version, a family, declared requirements and a knob schema. The bound strategy, its version and a hash of resolved knob values are recorded at run start, and every knob has a registered reader and an effect test. · fixture-verified · C0 · F5
- REQ-KRN-108 — Swapping the strategy is a data change in the agent definition. Two runs that differ only in strategy binding share the execution envelope, parts, event kinds and terminal vocabulary. · fixture-verified · C0 · F4, F5
- REQ-KRN-109 — On replay, the kernel recomputes each directive from the strategy and the ledger, and stops with `failed/nondeterminism` when it differs from the directive recorded in the executing event. · fixture-verified · C1 · F4, F12
- REQ-KRN-110 — The initial family is `tool-loop` and `verify-retry` at C0, and `plan-execute`, `state-graph` and `code-mode` (with optional recursive sub-calls) at C1, each with published conformance fixtures. · engineered · C0 (two families), C1 (three) · F4, F16
- REQ-KRN-111 — A strategy whose declared requirements (exec, structured outputs, validators, code isolate, sub-calls, children) the bound parts cannot meet is refused at admission with `refused/unsupported_requirement`. There is no fallback to another strategy. · fixture-verified · C0 · F4, F11
- REQ-KRN-112 — The execution envelope's budget is a vector over steps, model calls, input, output and total tokens, cost, turn and run wall time (including approval and tool waits), sandbox time, tool calls, spawns, recursion depth and ledger events. Every dimension is recorded at run start and at each spawn as a value or `not-enforced`, the C0-required dimensions are finite by default, and no composition can remove a ceiling. · fixture-verified · C0 (ledger events C1) · F1, F6
- REQ-KRN-113 — Budget checks run before every model call, before any cache or replay wrapper can answer, reserving a pre-call estimate, and again after each response. The declared maximum overshoot is one call's estimate error plus in-flight children's spend until they stop, and the measured overshoot is recorded. · fixture-verified · C0 · F6
- REQ-KRN-114 — A cost ceiling over an unpriced model, or usage with `unavailable` provenance, is a typed refusal (`refused/budget_unpriced` at admission, `failed/budget_unpriced` mid-run) unless an operator override is recorded. Unpriced spend is never counted as zero. · fixture-verified · C0 · F6
- REQ-KRN-115 — Children (sub-calls, subagents, recursive code-mode calls) receive budgets carved from the parent's remainder, never larger than requested and never growing. Child spend is charged to the parent on every append, recursion depth is capped, and a spawn the remainder cannot cover is refused with a typed reason. · fixture-verified · C0 (sub-call semantics), C1 (subagents, code-mode) · F6, F16
- REQ-KRN-116 — Consecutive malformed responses, consecutive tool errors, identical tool errors and a no-progress window are execution-envelope guards with finite defaults. Their counters are ledger-derived and survive retries and resume. Tripping one ends the run `failed` with the guard's reason and cause `subject`. · fixture-verified · C0 · F10
- REQ-KRN-117 — Model-call retry is one injectable, switch-off-able policy with a bounded default (retryable classes, attempts, jittered backoff, retry-after). Every attempt and retry decision is a ledger event charged to the budget, and the kernel never retries a side effect. · fixture-verified · C0 · F7
- REQ-KRN-118 — An interrupted model stream recovers by a declared `retry_step` or `continue_from_partial`, never by re-dispatching settled effects, and recovery attempts are charged to the execution envelope. · fixture-verified · C0 (`retry_step`), C1 (`continue_from_partial`) · F7
- REQ-KRN-119 — The execution envelope bounds first chunk, model call, tool call (with per-tool overrides), step and approval deadline. A timed-out tool call yields a typed `timeout` result that records whether the stop was hard (sandbox or process kill) or cooperative, and an approval deadline applies the decision point's typed default. · fixture-verified · C0 · F8
- REQ-KRN-120 — A length-truncated response executes none of its tool calls (typed `truncated-arguments` results). Declared final outputs are schema-validated with bounded repair. Malformed output reaches the model as a typed, specific error and counts toward the consecutive-malformed guard. · fixture-verified · C0 · F10
- REQ-KRN-121 — Principal input carries an operation id and a `whenBusy` of `steer` or `follow_up`. Steering is applied only at the next step boundary and recorded before the next model request, follow-ups open the next turn, and no input can change the execution envelope, strategy, tool set or authority. · fixture-verified · C0 · F9
- REQ-KRN-122 — Cancellation is checked at every directive boundary and propagated to the in-flight model stream, tool calls (cooperatively, then by a sandbox kill) and children (bottom-up), each step recorded. An approval wait is the durable `awaiting_decision` state, resolved only through `DecisionPoint` and never by re-executing earlier code. · fixture-verified · C0 (live kill: AC-K1-16) · F9
- REQ-KRN-123 — The kernel exposes typed host seams with defaults (`prepareRequest`, `finishTurn`, `decideRetry`, `afterOutcome` at C0; `admitToolBatch`, `completeTurnOverride`, `hydrateDeferredTool` at C1). A throw or malformed return from any seam becomes `failed/seam_fault` with the seam id. · fixture-verified · C0, C1 · F3
- REQ-KRN-124 — The `budget` part exposes a loop-agnostic `ExecutionGuard` (`admit`, `beforeModelCall`, `afterResponse`, `onToolOutcome`, `onSpawn`, `onChildUsage`, `tick`) returning typed admissions and terminal outcomes, with a conformance kit run against a hand-rolled loop of about 100 lines without the kernel. SDK-specific adapters (AI SDK, pi, OpenAI Agents JS, Claude Agent SDK) are C1. · fixture-verified · C0 (guard and kit), C1 (adapters) · F2, F15
- REQ-KRN-125 — For hosted participants, the execution envelope applies through the hosting adapter's turn-boundary meter and interrupt. Overshoot and the mediation of usage are recorded, and a policy needing pre-call budget enforcement is refused for a participant that cannot provide it. · fixture-verified · C1 · F15
- REQ-KRN-126 — The kernel holds no authority. Every effect proposed by a directive passes `DecisionPoint`, and every command runs through `ExecHandle` under the default-on sandbox. A run whose strategy requires command execution is refused at admission (`refused/enforcement_unavailable`) when the sandbox's enforcement probe reports none and no named weaker grant is recorded. · live-executed (macOS and Linux) · C0 · F1, F2 (Q-41, Q-42)
- REQ-KRN-127 — `code-mode` strategies run model-written code only in a capability-restricted isolate whose nested tool and model calls re-enter the directive pipeline with parent ids, authority, budget carving and the recursion-depth cap. The isolate is never counted as the sandbox. · fixture-verified · C1 · F16
- REQ-KRN-128 — Strategy comparisons hold an identical recorded execution envelope per comparison group (apart from a declared budget-level factor), record typed outcomes with cause, exclude non-subject endings as not-scorable, and report cost-quality across at least two budget levels with replicates. · engineered · C1 · F14
- REQ-KRN-129 — C0 live acceptance: one coding case runs through the kernel with a real model, the default-on sandbox, the real ledger and one eval, and a second run with a deliberately tiny budget ends `budget_exhausted`, both with typed outcomes recorded. · live-executed · C0 · F1, F11, F13
- REQ-KRN-130 — Loop events use R1 families 1–4, 7, 9, 12 and 16 with producer `kernel`. Each directive is carried in the payload of the event that executes it, and the only additions are the control family (`kernel.strategy.bound`, `kernel.retry.*`, `kernel.interrupt.applied`, `kernel.seam.faulted`, `kernel.plan.item_*` at C1) and three budget kinds, each with declared durability and retention. · engineered · C0 · F12
- REQ-KRN-131 — Losing the writer fence, eviction, host shutdown, an unavailable ledger or a process crash is a driver stop that leaves the run `suspended`, never a terminal outcome. Resume refolds state from the ledger and refuses to cross unresolved effects without R3's effect policy. · fixture-verified · C0 · F11, F12
- REQ-KRN-132 — A `completed` outcome carries a verification summary (`passed`, `failed`, `not-scorable`, `not-run`; required or not). A run whose task contract has a required validator cannot end `completed` unless it passed, and a not-scorable verdict follows the validator's declared policy (block, retry, escalate). · fixture-verified · C0 (test-command validator) · F11
- REQ-KRN-133 — Every usage record carries a purpose tag (`main`, `plan`, `validation`, `subcall`, `compaction`, `retry`, `judge`), and judge spend is never charged to the subject's budget. · fixture-verified · C0 · F6, F14

## Proposed register entries

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-K1-001,https://arxiv.org/html/2512.24601v3,Recursive Language Models,arXiv (Zhang; Kraska; Khattab),2026-10-22T02:30:45Z,arXiv 2512.24601v3 (11 May 2026; CC BY 4.0); abstract page fetched 2026-10-22T02:30:39Z; HTML sha256 135aebe31e6a639172cf1a4223667a9bcd6c292e3c63854a8d48b031df3a1672; text copy docs/planning/work/K1/arxiv-2512.24601v3.txt sha256 c34426e2f1ac39ac1748c55c018d9dbe6f74cbceacbb9af9f534ff269c75444a,paper,"Long-context tasks, not coding; main text read where cited (txt L60-L310) and appendices only at grep hits; numbers not relied on; mechanism and authors' stated risks used"
SRC-K1-002,https://www.anthropic.com/engineering/building-effective-agents,Building effective agents,Anthropic,2026-10-22T02:31:26Z,page dated 2024-12-19 with a banner saying the tooling landscape has changed,official-docs,"Vendor guidance; treated as hypothesis (P11 Observation 10); used for the workflow/agent distinction, stopping conditions and the evaluator-optimizer pattern; same page as SRC-A4-033, re-fetched"
SRC-K1-003,https://arxiv.org/abs/2305.18323,ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models,arXiv (Xu et al.),2026-10-22T02:31:44Z,arXiv 2305.18323v1 (23 May 2023),paper,Abstract only; QA benchmarks; motivates plan-execute and hypothesis H-K1-b; no number relied on
SRC-K1-004,https://arxiv.org/abs/2402.01030,Executable Code Actions Elicit Better LLM Agents (CodeAct),arXiv (Wang et al.),2026-10-22T02:31:50Z,arXiv 2402.01030v4 (7 Jun 2024; ICML 2024),paper,Abstract only; motivates code-mode; no number relied on
```

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-K1-001,K1,major,"Thirteen audited loops are deterministic drivers around one model call; almost none bounds tokens or cost by default and none reserves before dispatch; the kernel's execution envelope must enforce a finite multi-dimensional budget outside every strategy",open,F1 (code at mini-swe-agent pin plus 12 note-verified loops),"K1; T3 (REQ-KRN-102, REQ-KRN-112)",docs/design/K1_loop_control_envelope.md#f1
FND-K1-002,K1,major,"The kernel stays optional only if every mechanism it uses is reachable without it: guard in budget, types in contracts, strategies depending only on contracts",open,F2 derivation over Q-20 and Q-21 G1-1/G1-3 and P11 F3/F22,"K7; U1; T3 (REQ-KRN-100, REQ-KRN-124)",docs/design/K1_loop_control_envelope.md#f2
FND-K1-003,K1,major,"Kernel decisions are typed host seams with defaults; seam throws become typed seam_fault; retry is one injectable policy (pi seams plus OpenClaw fork additions)",open,F3,"K1; K7 (REQ-KRN-123, REQ-KRN-117)",docs/design/K1_loop_control_envelope.md#f3
FND-K1-004,K1,major,"Five control shapes (tool-loop, plan-execute, state-graph, verify-retry, code-mode/RLM) unify under one pure decide/reduce contract emitting typed directives that the kernel executes through the execution envelope",open,F4 (Anthropic page; ReWOO; CodeAct; RLM; P1 F2; P9; P10 F1/F11; P5 F28; P3 F11; P7 F4),"K1; K7; E2 (REQ-KRN-106, REQ-KRN-110)",docs/design/K1_loop_control_envelope.md#f4
FND-K1-005,K1,minor,"Strategies are factors only if data-identified, versioned and knob-effect-tested, with the binding recorded at run start",open,F5,"K7; E2 (REQ-KRN-107, REQ-KRN-108)",docs/design/K1_loop_control_envelope.md#f5
FND-K1-006,K1,major,"Budget semantics: reserve-then-consume before any wrapper, finite and recorded defaults, carve-and-charge-on-append for children, cap-never-expand on every dimension, unpriced as typed refusal; no audited host does all of these",open,F6 (P5 F3/F28; P6 F27 with FND-P6-014; P8 F26; P11 F20 with FND-P11-023; P1 F3; P9 F8),"T3; W1 (REQ-KRN-112 to REQ-KRN-115)",docs/design/K1_loop_control_envelope.md#f6
FND-K1-007,K1,minor,"Retry is one bounded, recorded, injectable policy; the kernel never retries a side effect; interrupted streams recover by retry_step or continue_from_partial",open,F7,"K1; K4; R3 (REQ-KRN-117, REQ-KRN-118)",docs/design/K1_loop_control_envelope.md#f7
FND-K1-008,K1,minor,"Tool timeouts are cooperative; hard stops belong to sandbox or process; timeouts record hard versus cooperative; wall time counts approval and tool waits but not idleness",open,F8,"K1; K3; S1 (REQ-KRN-119)",docs/design/K1_loop_control_envelope.md#f8
FND-K1-009,K1,minor,"Steer applies at step boundaries, follow-up opens turns, cancel propagates bottom-up to stream, tools (then sandbox kill) and children; approval waits are durable effect states never resolved by re-running code",open,F9,"K1; S7; W1 (REQ-KRN-121, REQ-KRN-122)",docs/design/K1_loop_control_envelope.md#f9
FND-K1-010,K1,minor,"Loop output validation: truncation guard, sticky max_tokens, bounded final-output repair, consecutive-malformed guard with typed specific errors",open,F10 (code at mini-swe-agent pin; P3 F3; P2 F2; P6 F1/F3),"K1; K3 (REQ-KRN-116, REQ-KRN-120)",docs/design/K1_loop_control_envelope.md#f10
FND-K1-011,K1,major,"Terminal outcomes keep A3's five kinds with closed reasons and a cause class (subject, infrastructure, instrument, policy, operator, unknown); driver stops are not outcomes; a 41-row handling table plus a default row proves exhaustiveness",open,F11 (P11 F9/F16/REQ-POS-1300; P2 F2; P6 F1/F27; P10 F1; E1 F14 and §6.1),"K1; R2; E1; E2; H1 (REQ-KRN-103 to REQ-KRN-105, REQ-KRN-131, REQ-KRN-132)",docs/design/K1_loop_control_envelope.md#f11
FND-K1-012,K1,minor,"Loop events fit R1's families plus a five-kind kernel control family and three budget kinds; directives ride in executing events' payloads (deviation proposal for R2)",open,F12 derivation (UNVERIFIED),"R2 (REQ-RUN-115 deviation record); K1 (REQ-KRN-130); OBS-K1-003",docs/design/K1_loop_control_envelope.md#f12
FND-K1-013,K1,minor,"The paper's scaffold has the right shape and each of its six defects maps to one execution-envelope or part rule; the minimal composition is the C0 live acceptance artefact",open,F13 over P11 F9,"K1; U2; X4 (REQ-KRN-129)",docs/design/K1_loop_control_envelope.md#f13
FND-K1-014,K1,major,"A matched-budget strategy comparison needs runtime-enforced matching (identical recorded execution envelope), cause-typed exits and tail-cost reporting; no incumbent provides these",open,F14 (P1 F13; P12 F1; E1 §6.1; A4 F19; RLM txt L266),"E2; E3 (REQ-KRN-128, REQ-KRN-133; OBS-K1-001)",docs/design/K1_loop_control_envelope.md#f14
FND-K1-015,K1,minor,"Hosted participants get the execution envelope only at turn granularity through adapters, with recorded overshoot; budgets cannot be carved inside a black box",open,F15 (P6 F1/F18; P3 F3; P8 §8),"H1 (REQ-KRN-125; OBS-K1-006)",docs/design/K1_loop_control_envelope.md#f15
FND-K1-016,K1,minor,"Code-mode and RLM-style strategies need nested calls to re-enter the directive pipeline with carved budgets and depth caps; their authors name exploding sub-call costs as open",open,F16 (RLM txt L84/L113/L132/L266/L309; CodeAct; P3 F11; P7 F4/F5),"K3; E2 (REQ-KRN-115, REQ-KRN-127; OBS-K1-005)",docs/design/K1_loop_control_envelope.md#f16
FND-K1-017,K1,minor,"Cross-unit conflict: P7 REQ-POS-805 keeps pending approvals durable across process loss while P5 REQ-POS-520 rejects requests unanswered at resume; K1 proposes durable until approvalDeadlineMs, then the typed default deny",open,§6.3 row 21 derivation,S7 (decides); K1,docs/design/K1_loop_control_envelope.md#63-exhaustiveness-table
FND-K1-018,K1,info,"Placement proposal: no new part; execution-envelope types in contracts, ExecutionGuard in budget (T3 meter, K1 guard semantics), driver mechanics in kernel; keeps the A3 C0 part count unchanged",open,§5.1 and §5.2; A3 F13,"K7; U1; T3; X4",docs/design/K1_loop_control_envelope.md#51-responsibility-and-boundary-answer-to-brief-question-3
```

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-K1-001,"At matched budgets, do verify-retry and plan-execute change verified success, cost per success, tail cost or terminal-cause distribution against tool-loop on coding cases?",E2 with E3,First E2/E3 experiment after the C0 eval path exists,"Paired cases, concurrent arms, >=3 replicates per paid cell, three budget levels (0.5x/1x/2x default@1), identical recorded effectiveEnvelope per group, P-eval rows with strategy binding, cause and usage by purpose; INCONCLUSIVE allowed",Thesis T3 verdict; H-K1-a and H-K1-b,E2,open
OBS-K1-002,"Does the C0 kernel run live end to end (real model, default-on sandbox, real ledger, one eval), end budget_exhausted under a tiny budget, and hard-kill a sandboxed command on cancel?",X4 (build round 1),Build round 1 live verification,"Live run records on macOS and Linux: terminal outcomes with reason and cause, budget.limit.exhausted with overshoot, kernel.interrupt.applied plus sandbox kill record (REQ-KRN-129, AC-K1-16)",Q-19 live-core readiness for K1's C0 requirements,X4,open
OBS-K1-003,"What is the durable write volume per model step and per tool call for the kernel and budget kinds, and does carrying directives in executing events' payloads suffice for replay checks?",R2,R2 envelope measurement,"Local measurement of events and bytes per step on recorded runs; comparison against a variant with kernel.directive.issued",Final form of REQ-KRN-130,R2,open
OBS-K1-004,"What default@1 values (steps, model calls, tokens, cost, wall time, guards, timeouts) keep coding runs from ending early while still bounding runaway loops?",E2 with U2,After OBS-K1-001's first batch,"Distribution of consumed budget per dimension on successful and failed coding trials; knob effect tests per value",Freezing default@1 for the reference agent,U2,open
OBS-K1-005,"Under carved budgets and a depth cap, how heavy is the cost tail of code-mode with recursion, and do sub-calls ever exceed the declared overshoot?",E2 with K3,C1 (after K3's isolate),"Measured runs on long-context cases with >=3 replicates; p50/p90/p95 cost and overshoot records",H-K1-c; REQ-KRN-115 and REQ-KRN-127 acceptance,E2,open
OBS-K1-006,"For the two first-class hosted participants, what overshoot does the turn-boundary meter and interrupt actually produce?",H1,H1 spike,"Measured spike (N>=3, API-key credentials per CONVENTIONS §9.4) recording reported usage, interrupt latency and overshoot",REQ-KRN-125 acceptance,H1,open
OBS-K1-007,"Do a hand-rolled ~100-line loop with the budget guard and the kernel produce the same terminal vocabulary, budget events and P-eval rows on one coding case?",K7 with U1,Build round 1,"Fixture-verified pairing at C0, then the same pairing live",Thesis T7 evidence (§9.4); REQ-KRN-124 acceptance,K7,open
```

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
K1,elapsed_minutes,30,,actual,"K1 worker wall clock from brief read 2026-10-22T02:26:26Z to final checks 2026-10-22T02:56:00Z per docs/planning/work/K1/progress.md: anchor reads 02:26-02:30Z, four web fetches 02:30-02:32Z, one pinned code read 02:32:55Z, then section-by-section writing with check-citations after each; no subagents, builds, runs or spikes",2026-10-22T02:56:00Z
K1,inference_usd,,USD,not-measured,K1 worker session; no paid API calls; four unmetered web fetches and one web search; host inference not metered; blank is unknown never zero,2026-10-22T02:56:00Z
```
