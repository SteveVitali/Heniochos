# R4 — Recovery, fork, replay and determinism boundaries

**Stream:** R · **Kind:** design
**Researched:** 2026-10-26
**Author:** R4 worker (wave 3, `synthesize-spec mode=run`, fresh context)
**Ledger rows covered:** R4
**Allocated REQ range:** REQ-RUN-400 … REQ-RUN-499
**Pins:**
- Code and specification read at A2 pins (shared partial clones, HEAD checked against the manifest before citing; files read in the checked-out working tree):
  - `agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2` (A2 PIN-087, `spec-pin`; tags `schema-v1.26.0` and `schema-v2.0.0-alpha.9` both point here; standards-pins row ACP; clone `~/heniochos-audits/agentclientprotocol__agent-client-protocol`): `docs/protocol/v1/session-setup.mdx`, `docs/protocol/v2/session-setup.mdx`, `docs/rfds/session-fork.mdx`, `docs/rfds/v2/session-resume-replay.mdx`, `schema/v1/meta.json`, `schema/v1/meta.unstable.json`, `schema/v1/schema.unstable.json` (the fork capability and `ForkSessionRequest`), `schema/v2/meta.json`.
  - `cloudflare/agents@fc7f59fb00e7ae0045086b094b94a22abc760206` (A2 PIN-020; clone `~/heniochos-audits/cloudflare__agents`): `packages/agents/src/sessions/core.ts` (session trees).
  - `earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116` (A2 PIN-005; clone `~/heniochos-audits/earendil-works__pi`): `packages/coding-agent/src/core/session-manager.ts` (session trees and branching).
- No commit beyond a pin was read, no clone was moved or fetched, and no new source pin is proposed.
- Runtime for the spike: Node `v26.12.0` (L1's verified install under `~/heniochos-audits/_tools/L1/node-v26.12.0-darwin-arm64/`), bundling SQLite `3.54.0`; no npm package.
- Measurement: `docs/design/R4_artifacts/spike-snapshot-cadence.md` (spike tree `spikes/R4-snapshot-cadence/`; local, model-free, $0).
- Accepted notes read at the anchors cited (no whole-note reads): R1 (F1–F27, §3, §5, closing sections), R2 (header, §1, F10–F16, §3–§8, open questions, REQ list), R3 (header, F1–F16, §3–§10, open questions, REQ list), K2 (header, F8–F10, F17, §3.6–§3.9, §6, §7, open questions, REQ list), W1 (§3, F12, §5.1, §6.3, §7.1–§7.3, open questions, REQ-ORC-100 … -103), K1 (§3, §4.9, §5.1–§5.10, §6, §7.1–§7.2, open questions, REQ-KRN-109, -117, -118, -121, -131), K4 (F11, §3.3–§3.4, §3.11–§3.14, §8), K3 (§3.4, §3.7, §4.3, §4.8 rule 6, §6.5, §8.4), S3 (F14, F18, §4.4–§4.5, §4.7, §4.10–§4.12), H1 (§3.3, §3.5, §3.6, §3.8, §4.1–§4.4, §5.1), E2 (F13, §3.3–§3.5, §4.5–§4.8, §6, open questions), U4 (§5.2–§5.8), T1 (F16), A3 (open question 5; `parts.csv` rows), P3 (F8, F9), P6 (F7, F31), P7 (F2–F4, F24–F29). Registers: `findings.csv` (latest rows of FND-R1-004, -009, FND-R2-015, FND-K2-010, FND-K3-008, FND-R3-002, -011, -015, FND-W1-001, -004), `observation-obligations.csv` (OBS-R1-004); `docs/research/A2_artifacts/standards-pins.csv` (ACP row) and `repo-pins.csv`.
- Program files: `docs/1_meta_plan.md` §8; `docs/research/CONVENTIONS.md` (whole); `docs/planning/DECISIONS.md` (Q-1 … Q-15 table, Q-17, Q-20, Q-21, Q-41, Q-46, Q-48); `docs/OUTLINE_TRACE.md` rows OL-009, OL-030, OL-112, OL-115; `docs/planning/units.json` (R4 and T2 rows); the briefs' read log is `docs/planning/work/R4/progress.md`.

**Confidence overall:** medium-high for the recovery procedure, the fork boundary and inherited-effect rules and the replay-mode table, which compose rules the accepted notes already measured or specified (R2's fence and header, R3's crash matrix, K2's lineage handles, K1's pure strategies, S3's evaluable decisions) and converged prior art read in code (pi, Cloudflare, Codex, Temporal, Restate, DBOS, Vercel Workflow); medium for the snapshot cadence, which rests on a local, model-free fixture on one laptop with a compact fold (`docs/design/R4_artifacts/spike-snapshot-cadence.md`); low-to-medium for the counterfactual-gated mode, the workspace-reconstruction binding and the ACP agent role, which are designed here and exercised by nothing. No paid call was made and no model was run.

---

## 0. Scope, method and how to read this

- **Unit.** R4 owns the replay half of the A3 part `effects` (`docs/design/A3_artifacts/parts.csv` row `effects`: contract owners R3 and R4, "C0 (fork/replay C1)"), plus what R2 left to "R4 recovery, fork and snapshot policy" (R2 §3.1). It answers three brief questions: crash recovery and resume from the ledger (§3); fork at an event, session trees, and how replay treats nondeterminism (§4, §5); time travel and counterfactual replay for debugging and experiments (§6). The deliverable's ACP mapping is §7. The acceptance item, *replay modes enumerated with their determinism guarantees*, is the table in §5.2, with the per-class rule in §5.3.
- **Parts of this note.** R4-A recovery and resume (§3); R4-B fork, lineage and session trees (§4); R4-C replay modes and the determinism boundary (§5); R4-D time travel and counterfactual replay (§6). Each part carries the CONVENTIONS §3 body. §8 answers the six open questions accepted notes addressed to R4, §9 dispositions the nine routed findings, §10 reads out OBS-R1-004, §11 marks the theses.
- **Not R4's.** The lease, takeover, compute fencing and per-effect recovery (R3, accepted; R4 orders them); the store, fence and header (R2); K2's context refold (K2 §6.5; R4 supplies the seed); durable timers that wake idle runs (R5); durable-engine adapters (R6); the viewer's UX (T2; R4 supplies the modes T2 maps to); bundle format (E4); the ACP agent implementation (H2; R4 supplies the semantics); workspace snapshot mechanics (S2); approval presets and UX (S7).
- **Method.** Design synthesis over seventeen accepted notes at the anchors listed in the header, targeted primary reads (ACP at PIN-087; pi and Cloudflare session trees at their A2 pins), and one local spike for OBS-R1-004. No subagent fan-out was used; every read is this worker's own. Code-level claims about Temporal, Restate, DBOS, Vercel Workflow, LangGraph, Codex and OpenHands are cited through the accepted notes that read them at their pins (R1, P6, P7); none was re-read here.
- **Vocabulary.** A3's glossary plus R3's (*in doubt*, *dispatch marker*, *compute fencing*). New R4 terms: a **boundary** is a fork-eligible position (§4.3); a **seed** is the P-replay snapshot a fork starts from; a **lineage** is K2's (the source's events strictly before `forkOf`, then the run's own); the **determinism boundary** separates the deterministic shell of a participant (strategy, guard, assembler, intake, decision point) from the inputs it consumes (§5.6); **served** means taken from the record, **re-executed** means run again against the world, **recomputed** means re-derived by deterministic code; **divergence** is a recomputation that disagrees with the record; the **replay jail** is the authority and world binding a time-travel or counterfactual run gets by default (§4.6).
- **Confidentiality.** No proprietary prior-project material was read or used. `local-only-docs/` was used only by the sweeps.

## 1. Summary

1. **Recovery and resume (brief question 1; §3).**
   - Resume is one ordered procedure that reads only the ledger: fold (from a valid snapshot or from position 1), admit with typed refusals, take over the fence, fence compute, guard against crash loops, recover effects by their recorded plans (R3), give a cut-off model call a reconstructed terminal record, re-validate approvals (S3), refold the context view (K2), resume children, then continue (§3.3).
   - **Code check.** A run resumes only on the plan digest and strategy binding it was recorded with, as every engine read pins its runs (F1). An opt-in `replay-checked` resume admits new code when the verify mode finds no divergence; otherwise the migration is a re-plan fork (§3.4).
   - **Crash loops.** Five resumes without progress park the run until a recorded `unpark` (F12). A tree resumes root first (F16); a hosted run resumes through its participant's handle (F14).
   - **Snapshots (OBS-R1-004, satisfied).** On a fixture with R2's event mix, full replay took 32.5 / 116 / 217 ms at 500 / 2,000 / 4,000 steps. With K = 50 the worst case stayed at 5.3–6.6 ms (max 7.0) up to R2's 50,000-event budget, against about 61 ms for K = 1000 and 2.3–2.6 ms for K = 10. Bounded snapshots kept as the latest two cost 40–133 KB per run; keeping every snapshot was superlinear (436 MB for full-state snapshots at K = 10 and 4,000 steps). Default: bounded snapshots every 50 steps and at idle and suspension, keep two, C1; C0 needs none (F6, F7).
   - **Pruning.** Only closed runs' prefixes are pruned, through a pinned base snapshot and a system-stream anchor; live long runs roll over (§3.5).
2. **Fork and session trees (brief question 2, first half; §4).**
   - A fork is a new run with `forkOf` at a **boundary** (`turn.opened`, `step.opened`, `run.idle` or the terminal event) whose prefix is quiescent; it starts from a pinned **seed** snapshot and references, never copies, its source (F2). Inherited effects are served, never re-executed; open items are refused or detached as `inherited_unknown` (§4.3, §4.4).
   - A fork forks the record, not the world: it declares a **world binding**, historical forks need a reconstructable workspace, and time-travel and counterfactual forks run under a `replay@1` jail (F9, §4.5, §4.6).
   - pi's leaf pointer, Cloudflare's parent ids, Codex's exclusive ordinal and Claude's `forkSession` all map onto forks plus a lineage projection; no ledger fact records an "active leaf" (§4.8).
3. **Replay and nondeterminism (brief question 2, second half; §5; the acceptance item).**
   - Six modes plus a hosted row: `inspect` (exact replay from the record), `verify` (the deterministic shell recomputed with recorded nondeterminism served), `resume`, `fork` (fork and continue live), `counterfactual` (changed factors, then live) and `counterfactual-gated` (serve the source until it diverges). §5.2 gives each mode's served inputs, recomputed or re-executed parts, permitted effect classes, identity guarantee and typed divergence or refusal; §5.3 gives the rule per effect class.
   - Nothing is re-executed against the world inside a recorded run except R3's in-doubt recovery (F4); verify is sound because every input crossing the shell is recorded before it is consumed (F5).
   - **Model calls** stay outside the effect family and recover as `observe` (R3); replay serves them by position, checks request digests, and only a fork calls the model again (F11).
4. **Time travel and counterfactual replay (brief question 3; §6).** A viewer action map for T2 (scrub, diff, replay check, regenerate, edit and continue, what-if, rewind), `CounterfactualSpec` with prefix-identity rules, and counterfactual trials as fork runs whose verdicts carry a narrower estimand (F15).
5. **ACP (§7).** At PIN-087, v1 `session/load` replays and `session/resume` does not, `session/fork` is unstable and head-only, and v2 folds load into `session/resume { replayFrom }` (F3). As a client Heniochos prefers `session/resume` and forks hosted agents only at their head; as an agent (H2) `session/load` is an inspect stream of the lineage transcript.
6. **Erasure (Q-48; §5.7).** After crypto-erasure, metadata-only inspect remains; verify, resume, fork and counterfactual refuse `content_erased` with the erasure event and the first needed item (F10).
7. **Outputs.** Findings F1–F16; 60 requirements in REQ-RUN-400 … REQ-RUN-490; nine routed findings dispositioned (three closed, four deferred onward, two left open for coordinator actions); OBS-R1-004 satisfied and three new obligations; two cross-note conflicts routed to X1 (K3's per-run handle ordinals against K2's per-lineage rule; K2's handle labels carrying command lines as metadata). No operator ruling is needed and no §Q row is proposed.

## 2. Evidence findings

Findings that rest on accepted notes cite the finding or section that read the code. Findings that rest on this unit's own reads cite the pinned lines. Pinned reads carry heartbeat windows (Q-30).

### F1 — Every durable engine read pins a run to the code it started on and turns a mismatch into a typed refusal or divergence error; none resumes silently on different code

**Claim:** Temporal checks replayed workflow code against history (`DeterminismViolationError`) and versions code through `patched()` markers; Restate pins a deployment per invocation; DBOS recovers only workflows of the running `application_version` and raises `DBOSUnexpectedStepError` when a recorded step name differs; Vercel Workflow stamps a spec version per run, pins runs to a deployment, raises `ReplayDivergenceError` on a step-name mismatch and refuses runs written by a newer World; Cloudflare Tasks raises `TaskReplayDivergedError`; OpenAI Agents JS accepts an explicit list of checkpoint versions and refuses others with a typed error.
**Status:** VERIFIED (each through the accepted note that read the code at its pin)
**Evidence class:** inspected-code (via accepted notes); derivation
**Evidence:** R1 F1 (Temporal `runReplayHistory`, `patched(patchId)`), R1 F4 (Restate: "deployments are pinned per invocation"), R1 F6 (DBOS `application_version` gate, `DBOSUnexpectedStepError`), R1 F13 and P7 F26, F29 (Vercel Workflow `specVersion`, `deploymentId` pinning, `ReplayDivergenceError`, `requiresNewerWorld()`), P7 F2 (Cloudflare `TaskReplayDivergedError`), P6 F7 (Agents JS `$schemaVersion` accept-list 1.0–1.22, typed `UserError`). Heniochos already records the identities a check needs before the first model call: `specVersion` on `ledger.run.created`, `planDigest` and `definitionDigest` on `compose.plan.bound` (R2 REQ-RUN-202), the strategy `id`, `version` and `knobsHash` on `kernel.strategy.bound` (K1 §7.1), and K1 already reserves `refused/resume_code_mismatch` (K1 §6.3 row 31) and `failed/nondeterminism` (row 32, REQ-KRN-109).
**Retrieved:** notes 2026-10-26T03:47:11Z–03:51:56Z
**Counter-evidence:** Temporal's `patched()` lets one deployment carry old and new code paths, so a pinned-by-digest rule is stricter than Temporal's practice: an upgrade that fixes a bug strands every suspended run unless an explicit path exists. DBOS's version gate is per application, not per run.
**Implication for the spec:** Resume is pinned to the recorded plan digest and strategy binding by default, with an opt-in "replay-checked" policy that admits new code only when the verify mode recomputes every recorded directive identically, and a re-plan fork as the migration path (§3.4). REQ-RUN-404, REQ-RUN-405.
**Outline delta:** EXTENDS OL-009 (durable execution) with a resume-time code check.

### F2 — Fork prior art takes three forms: copy the prefix, reference the prefix, or branch inside one session

**Claim:** pi keeps one append-only JSONL tree per session whose leaf pointer `branch(id)` moves to an earlier entry so the next append starts a branch, and `createBranchedSession(leaf)` writes a new file with only the root-to-leaf path; Cloudflare Agents Sessions append each message with an explicit parent id and treat the newest row as the active leaf, listing branches as a row's children; Codex records `forked_from_id` with an exclusive ordinal; Temporal forks a history branch at a node id with ancestor ranges; Restate's restart-as-new and DBOS's `forkWorkflow` copy a journal prefix or the step outputs below a start step into a new execution; LangGraph forks from any checkpoint with source `fork`; the Claude Agent SDK's `forkSession` copies history into a new session (docs-only).
**Status:** VERIFIED (pi and Cloudflare read here; the others through accepted notes)
**Evidence class:** inspected-code; official-docs (Claude Agent SDK, via P6)
**Evidence:**
- pi: `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L976-L986` (sessions are "append-only trees"; "Branching moves the leaf to an earlier entry, allowing new branches without modifying history"); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1573-L1584` (`branch(branchFromId)` moves the leaf pointer; existing entries are not modified); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1600-L1625` (`branchWithSummary` appends a `branch_summary` of the abandoned path); `earendil-works/pi@22dc6c26f3c5:packages/coding-agent/src/core/session-manager.ts#L1627-L1636` (`createBranchedSession(leafId)`: "a new session file containing only the path from root to the specified leaf").
- Cloudflare: `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L447-L465` (the max-`seq` row "is the active leaf"); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L548-L564` (`getBranches`: a row's children in `seq` order); `cloudflare/agents@fc7f59fb00e7:packages/agents/src/sessions/core.ts#L1049-L1078` (`append(sessionId, message, parentId, …)`: `undefined` attaches to the tail; an explicit parent starts a branch).
- R1 F18 (Codex `forked_from_id`, `forked_from_ordinal_exclusive`), R1 F1 (Temporal `ForkHistoryBranch`), R1 F4 (Restate restart-as-new copies entries `0..=copy_prefix_up_to_index_included`), R1 F6 (DBOS `forkWorkflow` copies `operation_outputs` with `function_id < startStep`), R1 F8 (LangGraph checkpoint source `fork`), P6 F31 (Claude Agent SDK `forkSession: true` with `resume` copies history; docs-only).
**Retrieved:** pi and Cloudflare 2026-10-26T03:52:54Z–03:58:03Z; notes 2026-10-26T03:47:11Z–03:51:56Z
**Counter-evidence:** In-session trees (pi, Cloudflare) make forking a pointer move, which is cheaper than a new run's header group (R2 F15 counter-evidence names this cost). LangGraph's `DeltaChannel` shows the cost of referencing ancestors: deleting a run or copying only the head checkpoint "will break reconstruction" (R1 F9).
**Implication for the spec:** A fork is a new run that references its source prefix (R2 REQ-RUN-201) and starts from a pinned seed snapshot, so it neither copies events nor breaks when the source's prefix is pruned (§4.2, §4.5). Session trees are a projection over fork and rollover links, not a ledger structure (§4.8). REQ-RUN-420 … REQ-RUN-424.
**Outline delta:** EXTENDS OL-009 (fork form chosen against all three precedents).

### F3 — ACP at the pin: `session/load` must replay the whole conversation and `session/resume` must not; `session/fork` is unstable in both v1 and v2 and has no fork position; v2 drops `session/load` for `session/resume { replayFrom }`

**Claim:** In ACP v1 (`schema-v1.26.0`), an agent advertising `loadSession` must replay the entire conversation as `session/update` notifications before answering `session/load`, an agent advertising `sessionCapabilities.resume` must not replay on `session/resume`, and `session/fork` exists only in the unstable schema (`session.fork` capability), takes `sessionId` and `cwd` but no position, and creates a session "based on the context of an existing one"; the fork RFD leaves "an optional message ID" to the future. In the v2 draft (`schema-v2.0.0-alpha.9`), the stable method list has no `session/load` and no `session/fork`; `session/resume` takes an optional `replayFrom` cursor whose only defined value is `{ "type": "start" }`, an unsupported cursor must be rejected with `-32602` rather than substituted, and every successful resume must end with a current `state_update` snapshot.
**Status:** VERIFIED
**Evidence class:** specification
**Evidence:**
- v1 load and resume: `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v1/session-setup.mdx#L83-L104` (`loadSession` capability check), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v1/session-setup.mdx#L106-L134` ("The Agent **MUST** replay the entire conversation"), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v1/session-setup.mdx#L187-L199` (respond after all entries; then continue "as if the session was never interrupted"), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v1/session-setup.mdx#L201-L224` (`sessionCapabilities.resume`) and `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v1/session-setup.mdx#L226-L254` ("the Agent **MUST NOT** replay the conversation history").
- v1 fork is unstable: `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/meta.json#L1-L17` (stable agent methods: no `session/fork`), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/meta.unstable.json#L1-L22` (`session_fork` in the unstable list), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.unstable.json#L2691-L2700` ("**UNSTABLE** … Whether the agent supports `session/fork`"), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.unstable.json#L6848-L6870` and `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.unstable.json#L6871-L6898` (`ForkSessionRequest`, "**UNSTABLE**": required `sessionId`, `cwd`; optional `additionalDirectories`, `mcpServers`, `systemPrompt`; no position field), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/rfds/session-fork.mdx#L37-L47` (a message id "in the future"; capability object reserved for "forking from a specific message, a tool call, or similar"), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/rfds/session-fork.mdx#L64-L70` (same options as `session/load`; the agent may refuse a fork with different options).
- v2: `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/meta.json#L1-L15` (no `session/load`, no `session/fork`), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/meta.unstable.json#L16-L16` (`session_fork` only in the unstable list), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/rfds/v2/session-resume-replay.mdx#L11-L14` and `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/rfds/v2/session-resume-replay.mdx#L35-L57` (unify into `session/resume` with `replayFrom`; reject unknown cursors with `-32602`), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v2/session-setup.mdx#L160-L197` (no replay by default; `{ "type": "start" }`; "**MUST NOT** silently substitute another cursor"), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v2/session-setup.mdx#L257-L269` (replayed message ids not reliable for deduplication), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:docs/protocol/v2/session-setup.mdx#L313-L329` (current-state snapshot after replay; historical states not replayed as current; re-establish or safely resolve pending permission requests).
- Standards pin: `docs/research/A2_artifacts/standards-pins.csv` row ACP (v1 stable plus v2 draft; "keep v1, add v2 behind explicit negotiation and a feature flag").
**Retrieved:** 2026-10-26T03:51:56Z–04:12:56Z (the main reads before 03:52:54Z; the v2 replay RFD re-read before 04:12:56Z)
**Counter-evidence:** The v1 `session/load` page is the stable contract, but H1 measured only `claude-agent-acp` 0.91.0 and did not exercise load or resume (H1 §4.3 row "resume": "reported, capability-dependent"). Whether shipped agents implement the unstable fork was not checked.
**Implication for the spec:** Heniochos maps its resume, inspect and fork modes onto these three methods in both roles, prefers `session/resume` over `session/load` when it hosts an ACP agent (its own ledger already holds the history), puts `session/fork` and every v2 method behind flags, and can fork a hosted ACP participant only at its head (§7). REQ-RUN-480 … REQ-RUN-484.
**Outline delta:** EXTENDS OL-009 (protocol mapping for resume and fork).

### F4 — Agent replay cannot obtain nondeterministic inputs by re-execution: engines serve recorded results, model turns recover by retry or continue, continuation data must be replayed byte for byte, and re-execution reproduces outcomes only statistically

**Claim:** Restate's SDK takes `ctx.run` results "from the Restate journal" on replay and Cloudflare Tasks returns stored `step.do` results; Cloudflare chat turns are not replayed but recover by "persist partial and continue" under recovery budgets; reasoning continuation data differs per provider, is opaque, and must be sent back unchanged; and the experiment engine already concluded that model sampling and provider-side updates make bit-identical re-execution impossible, so bundles promise analysis reproduced exactly and execution statistically.
**Status:** VERIFIED (inputs); the consequence is a derivation
**Evidence class:** inspected-code (via accepted notes); measured-spike (via K4); derivation
**Evidence:** R1 F4 (`restatedev/sdk-typescript` `ctx.run` doc comment as read by R1); P7 F2 (Tasks journal: `completed` → stored result); P7 F3 (`recoveryKind` `"retry" | "continue"`; budgets); K4 F11 (Anthropic `signature`, OpenAI `encrypted_content`, OpenRouter `reasoning_details` must be replayed unchanged; one adapter path dropped it); E2 §6.3 ("Model sampling and provider-side updates make bit-identical re-execution impossible").
**Retrieved:** notes 2026-10-26T03:47:11Z–03:51:56Z
**Counter-evidence:** Providers that honour a sampling seed and a pinned model snapshot can make some re-executions repeat; K4's `ModelRef.snapshot` and a seed knob exist for that, but no guarantee was measured and providers retire snapshots.
**Implication for the spec:** Every replay mode serves model outputs, tool results, inputs, approvals and clock readings from the record; only deterministic code is recomputed; re-execution against the world happens only in a new run (a fork), never inside the recorded one (§5.2). REQ-RUN-440, REQ-RUN-441.
**Outline delta:** CONFIRMS OL-030 (the ledger is the replay source) and CORRECTS any reading of "replay" as re-execution.

### F5 — Derivation: the deterministic shell of a native run is a pure function of recorded facts exactly when every input crossing its boundary is a ledger fact before it is consumed, which the accepted notes already require; hosted participants are the exception

**Claim:** A recomputation (the verify mode) can reproduce every recorded directive, request digest, effect intent and decision of a native run if the strategy, guard, assembler, tool intake and decision point read only folded ledger facts, and the accepted notes make each nondeterministic input a recorded fact before anything consumes it: model outputs and tool results (durable before visible), principal inputs at the boundary where they apply, approvals, clock readings, ids, prices and environment facts. A hosted participant's internals are opaque, so only its reported facts can be inspected.
**Status:** VERIFIED (as a derivation over accepted notes; not exercised end to end)
**Evidence class:** derivation
**Evidence:** The inventory and the rule that records each input is in §5.6; its sources: K1 §3.3 (`decide` and `admit` "pure and deterministic"), §4.9 ("recomputing each directive reproduces the recorded one", REQ-KRN-109), §5.5 rule 8 and INV-10 (guard counters derived from ledger facts), §5.10 (steer applied at the next step boundary and recorded before the next request); S3 §4.4 ("`decide` reads no clock other than `ctx.clock`, which is recorded … P-audit can recompute every recorded decision"); K3 §8.4 rules 1 and 7 (code-mode bindings only; re-run with the same source, seed and recorded clock; match by nested ordinal); K2 REQ-KRN-502 (no wall-clock time in any tier unless recorded) and F9 (the summary is a recorded model call, never regenerated); R2 §3.5 (ordinals from the fold; provider ids never keys); R3 §4.2 (the recovery plan is recorded on the intent); W1 F12 (child run ids minted at intent time and recorded); R3 F16 and R2 REQ-RUN-204 (durable before visible). Hosted: H1 §3.5 rule 1 (everything the participant reports is `reported`) and R3 §7.
**Retrieved:** derivation written 2026-10-26T04:12:56Z–04:15:38Z over notes read 2026-10-26T03:47:11Z–03:51:56Z
**Counter-evidence:** Two inputs need care. Parallel tool settles commit in completion order, which varies; the derivation holds only because strategies reduce facts in `seq` order and K3 resolves nested results "in ordinal order" (K3 §8.4 rule 3), so a strategy that read wall-clock arrival would break it. And components outside the kernel (a hand-rolled loop's own code) are pure only if their authors make them so; verify can check but not enforce that.
**Implication for the spec:** The verify mode is defined over this boundary (§5.4), the conformance kit checks purity by recomputation (REQ-RUN-445), and hosted runs support only inspect, resume through the participant's handle and fork at the head (§5.2 row H). REQ-RUN-444 … REQ-RUN-446.
**Outline delta:** EXTENDS OL-009 and OL-030 (replay correctness stated as a boundary, not as a property of the store).

### F6 — Measured: full replay meets a 50 ms resume target only to about 900 steps; snapshots every 50 steps keep the worst case at 5–7 ms up to the per-run event budget, and a bounded state shape kept as the latest two snapshots keeps their storage linear

**Claim:** On a fixture whose event mix follows R2 F11 (about 12 durable events per step), full replay took a median 32.5 ms at 500 steps (5,979 events), 116 ms at 2,000 and 217 ms at 4,000 (47,835 events, just under R2's 50,000-event budget), about 4.5 µs per event. With a snapshot every K steps and the crash at the worst position (K − 1 steps after a snapshot), the median resume was 2.3–2.6 ms for K = 10, 5.3–6.6 ms for K = 50 and about 61 ms for K = 1000 at 2,000 and 4,000 steps (none at 500 steps, where K = 1000 is inert). A bounded snapshot (only what resume needs) stayed at 19–77 KB, and keeping the latest two cost 40–133 KB per run (0.6–1.9 % of event bytes); keeping every snapshot grew superlinearly, to 15.4 MB (bounded) or 436 MB (full state, 22 times the event bytes) at K = 10 and 4,000 steps.
**Status:** VERIFIED (provisional: one host, one fixture family; N = 7 per cell after 2 discarded warm-ups)
**Evidence class:** measured-spike
**Evidence:** `docs/design/R4_artifacts/spike-snapshot-cadence.md` §6.1 (resume times), §6.3 (storage), §6.4 (write cost: a bounded snapshot costs 0.08–0.32 ms to serialise and insert, 0.008 ms per step amortised at K = 50), §7 (variance); raw file `out/raw-2026-10-26T04:05:55Z.jsonl`, sha256 `ec94b1467c111b2fbeeb802a9b98245e5c4ab72f61237795aeaf3f065fc61337`.
**Retrieved:** measurement 2026-10-26T04:05:55Z–04:06:43Z
**Counter-evidence:** The fold is a compact stand-in for the kernel's; a heavier fold scales every row, and K = 50 leaves the target only if the real fold is about seven times slower per event. LangGraph's `DeltaChannel` defaults to a snapshot every 1,000 updates while deepagents uses 50 (R1 F9), so 1000 is a shipped default that this fixture finds too sparse for a 50 ms target. The runs were one-turn coding runs on a warm cache on macOS.
**Implication for the spec:** C1 default: bounded snapshots every 50 steps and at every idle or suspension point, keep the latest two plus pinned fork seeds and pruning bases; snapshots are disposable projections; C0 runs (100-step default budget, K1 §5.11) need none (§3.5). REQ-RUN-410 … REQ-RUN-413.
**Outline delta:** Satisfies OBS-R1-004; EXTENDS R1 REQ-RUN-113 with a measured cadence default.

### F7 — Measured: snapshot validation by format, fold-implementation digest, anchor hash and state digest rejects bad snapshots and falls back without changing the resumed state

**Claim:** In 414 resumes in fresh processes, every resumed state equalled the state folded from position 1 and every chain link from the snapshot's anchor verified; a snapshot whose anchor hash disagreed with the event row at its position was rejected and the previous snapshot used (7 of 7 per position), and snapshots recorded by another fold implementation were all rejected and the resume fell back to full replay (7 of 7 per position).
**Status:** VERIFIED (mechanism, fixture level)
**Evidence class:** measured-spike
**Evidence:** Sheet §6.2 (`check-anchor`: 1 rejected, snapshot at seq 5,737 used, 234 and 240 suffix events, digest equal 7/7; `check-impl`: 49 rejected, full replay, digest equal 7/7) and §6 header (414 of 414 `chainOk` and `digestOk`).
**Retrieved:** 2026-10-26T04:05:55Z–04:06:43Z
**Counter-evidence:** The checks catch a stale or foreign snapshot, not a fold implementation whose digest is unchanged but whose behaviour depends on configuration; the fold's configuration must therefore be inside its digest.
**Implication for the spec:** §3.5 rules SN3–SN5. REQ-RUN-411.
**Outline delta:** none (mechanism for R1 REQ-RUN-113's "never the source of truth").

### F8 — Checkpoint format versions drift from their documentation and multiply quickly, so a snapshot format must be declared once in code, recorded on every snapshot and published from that declaration

**Claim:** LangGraph's Python checkpoint docstring says the format version is "Currently `1`" while its code writes `LATEST_VERSION = 4`, and OpenAI Agents JS shipped 22 minor `RunState` versions in about a year behind an explicit accept-list; a replay part whose snapshot format is stated in prose would drift the same way.
**Status:** VERIFIED (the two observations, via accepted notes); the rule is a derivation
**Evidence class:** inspected-code (via accepted notes); derivation
**Evidence:** R1 F8 (`langchain-ai/langgraph` base docstring "Currently `1`" against `LATEST_VERSION = 4`, recorded as CONTRADICTED, code wins); P6 F7 (Agents JS `$schemaVersion` 1.22 and its accept-list 1.0–1.22). Derivation: a version constant that exists twice (code and docs) can disagree; a constant that exists once and is rendered into the docs and into every snapshot cannot, and a reader that compares the recorded value with its own constant detects every stale snapshot (F7).
**Retrieved:** notes 2026-10-26T03:47:11Z–03:51:56Z; derivation written 2026-10-26T04:12:56Z–04:15:38Z
**Counter-evidence:** Generated docs can still be wrong about semantics; the rule removes only version-number drift.
**Implication for the spec:** The snapshot format id and the fold implementation digest are code constants recorded on every snapshot; the docs page is generated from them, and the conformance kit fails when the page and the constant disagree (REQ-RUN-413). This lands FND-R1-009.
**Outline delta:** none.

### F9 — Derivation: a ledger fork forks the record, not the world; the workspace and every external target are shared with the source unless the fork binds its own copy

**Claim:** A fork's prefix is served from the record, but its tools act on a real workspace and real external targets. If the fork uses the source's live workspace at a historical fork point, its transcript and its files disagree; if it repeats an external effect of its prefix, the effect gets a new key (R3 F5) and applies twice. A fork therefore needs a declared world binding, and a time-travel or counterfactual fork needs an authority preset that keeps it off external targets by default.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:** R3 §4.4 ("A fork is a new run, so its new effects get new keys, while effects inherited from the parent's prefix are served and never re-executed"); R3 §4.7 and F12 (workspace snapshots are C1 and S2's; Gemini CLI's whole-project restore deleted a user's file and reverted the user's edit, 5 of 5); K2 §6.6 E3 ("A rewind that also restores the workspace is a fork from a sandbox snapshot (R4, S2), not an edit"); W1 §5.1 FK4 (a fork child keeps declared tools and narrows grants at execution); S3 §4.5 (an `irreversible` authorisation is single-use).
**Retrieved:** derivation written 2026-10-26T04:12:56Z–04:15:38Z over notes read 2026-10-26T03:48:37Z–03:50:48Z
**Counter-evidence:** A fork at the source's head with no later workspace effect sees a consistent workspace without any copy, which is why ACP's "summarise without polluting history" fork and W1's fork children work today on the shared workspace.
**Implication for the spec:** `WorldBinding` with five values and a typed refusal when the requested consistency cannot be established (§4.5), and the `replay@1` jail for time-travel and counterfactual forks (§4.6). REQ-RUN-426 … REQ-RUN-428.
**Outline delta:** EXTENDS OL-112 (delivery semantics under forks).

### F10 — Derivation: after crypto-erasure a run can still be inspected as metadata, but every mode that needs content refuses with a typed reason, because keyed digests cannot be recomputed without the destroyed key

**Claim:** R2 measured that after destroying a conversation key every content reference reads `erased`, the run's chain still verifies and its metadata fold still yields its status and step count. Envelopes and snapshots carry only keyed digests and references, so inspect, timelines, usage, costs, decisions, effect classes and outcomes, and chain verification survive. Verify needs content to re-render requests and compare digests, and the digest keys are destroyed with the data key, so it cannot even compare; fork and counterfactual need the prefix's content to assemble the first request.
**Status:** VERIFIED (inputs measured by R2); the mode consequences are a derivation
**Evidence class:** derivation; measured-spike (via R2)
**Evidence:** R2 F13 and §7.4 (94 of 94 references `erased`, chain verified, metadata fold intact); R2 §4.3 (`ContentResult` states `erased`, `redacted`, `expired`, `missing`); R2 §4.4 (one data key and one MAC key per scope, destroyed together); R2 F13 derivation step 3 (keyed digests prevent confirmation by guessing after erasure); K2 H8 and REQ-KRN-554 (typed placeholders, never empty bytes); Q-48 (content encrypted from its first write; erasure by key destruction).
**Retrieved:** notes 2026-10-26T03:49:21Z; derivation written 2026-10-26T04:12:56Z–04:15:38Z
**Counter-evidence:** A redaction (R2 §7.1 rule 2) removes one item and keeps the scope's keys, so a run with a redacted item can still be verified up to that item and forked with a placeholder; erasure and redaction need different refusals.
**Implication for the spec:** §5.7: the typed `ReplayRefusal` and the metadata-only inspect mode that remains. REQ-RUN-485 … REQ-RUN-487.
**Outline delta:** EXTENDS OL-125 (erasure) to replay.

### F11 — Derivation: model calls stay outside the effect family and recover as `observe`; replay serves them by position and checks their request digest, and only a new run can call the model again for a recorded step

**Claim:** R3's answer (model calls are not `effects.effect.*`, recover as `observe`, and a request enabling provider-executed tools above `observe` records an effect ceiling) is sufficient for recovery. For replay it needs four refinements: a recorded `model.call.completed` is served in every mode inside its own lineage; the verify mode compares the recomputed request digest with the recorded one; resume reconstructs a terminal record for a call cut off by the crash before the kernel's retry decides; and fork and counterfactual runs re-call only through a new call in the new run, with action-class provider tools denied by the jail.
**Status:** VERIFIED (as a derivation over accepted notes)
**Evidence class:** derivation
**Evidence:** R3 F15 and §8.3; K1 §3.8 ("a step with `model.call.completed` is served from the ledger and never re-called") and REQ-KRN-118; K4 §3.4 (`provider_tool` events), §3.14 ("Process crash mid-call: no terminal event; R3 and K1 treat the call as an interrupted step") and §8 (P-replay row: "R3 and R4 decide whether replay re-calls the model"); R2 REQ-RUN-218 (the request digest is the manifest digest); K2 F8 (Codex's request-level oracle asserts prefix identity across resume and fork) and §6.5 (a fork's first request equals the parent's at the fork point); K3 §6.5 (provider-executed tools are recorded as reported effects that already ran).
**Retrieved:** derivation written 2026-10-26T04:12:56Z–04:15:38Z over notes read 2026-10-26T03:48:37Z–03:50:37Z
**Counter-evidence:** Treating model calls as effects would let one recovery table cover both (A3 open question 5's motivation). It would also duplicate R2's two model-call records and give a read-only call an intent and a marker it does not need (R3 §8.3).
**Implication for the spec:** Rules RM1–RM6 (§5.5). REQ-RUN-447 … REQ-RUN-449. Answers A3 open question 5 and R1 open question 2 (R4's half).
**Outline delta:** EXTENDS A3 open question 5 (closed for R3 and R4, with X3's ceiling ruling outstanding).

### F12 — Crash loops are bounded per task in pi-durable (five restarts, then parked), per chat turn in Cloudflare (recovery budgets) and per workflow in DBOS (100 attempts, then dead letter); Heniochos bounds them per effect but not yet per run

**Claim:** pi-durable counts every cut-off `running` task and parks it at `DEFAULT_RESTART_LIMIT = 5`, which shipped in `v1.4.0`; Cloudflare bounds chat-turn recovery with `maxAttempts`, `noProgressTimeoutMs`, `maxRecoveryWork` and `maxInterruptedAttempts`; DBOS moves a workflow to dead-letter after 100 recovery attempts; R3 caps each effect's cut-off attempts at three, so a run whose resume itself crashes (for example a fold that throws on one event) has no bound.
**Status:** VERIFIED (via accepted notes)
**Evidence class:** inspected-code (via accepted notes)
**Evidence:** R3 F11 (pi `scheduler.ts` counting and parking at `v1.4.0`; `DEFAULT_RESTART_LIMIT = 5`) and P3 F9 (crash-loop parking with an explicit retry); P7 F3 (Cloudflare recovery budgets); R1 F7 (DBOS `DEFAULT_MAX_RECOVERY_ATTEMPTS = 100`, `MAX_RECOVERY_ATTEMPTS_EXCEEDED`); R3 REQ-RUN-341 (per-effect cap 3) and §6.2 step 6 ("Parking a whole task … belongs to R4").
**Retrieved:** notes 2026-10-26T03:48:37Z–03:51:47Z
**Counter-evidence:** A parked run needs a person or an operator to unpark it; an unattended deployment with many parked runs needs alerting, which is L5's and S7's, not this note's.
**Implication for the spec:** Run-level parking derived from ledger facts (§3.3 step 4). REQ-RUN-406. Lands FND-R3-011's R4 part.
**Outline delta:** EXTENDS OL-112.

### F13 — Derivation: recorded approvals are served in every replay of their own run, re-validated on resume, and never carried into a fork as authority for new effects

**Claim:** S3 binds every approval answer to the recorded call's digest and re-validates before dispatch, makes `decide` recomputable from the record, keeps pending approvals until their deadline across driver stops, and mints `run`-scoped grants from answers. Replay inside the run therefore serves recorded answers (verify recomputes the decision and compares), resume re-validates, and a fork is a new run whose new effects must be decided by its own authority, so answers and run-scoped grants of the source never authorise anything in it.
**Status:** VERIFIED (as a derivation over S3)
**Evidence class:** derivation
**Evidence:** S3 §4.4 (determinism and replay of `decide`), §4.7 rules 2 (binding digest), 4 (minting `run` and `standing` grants), 6 (durability and resume; `resume-invalidated`), §4.10 (re-dispatch group `basis: 'revalidated'`); K1 §5.10 (approval waits are durable states; resume never re-executes code to reach them); U4 §5.5 (multiple clients; first eligible answer); E2 F17 (unattended trials must declare how approvals are answered).
**Retrieved:** derivation written 2026-10-26T04:12:56Z–04:15:38Z over notes read 2026-10-26T03:50:48Z–03:51:20Z
**Counter-evidence:** A user who approved an action in the source and forks to "try again" may expect the approval to carry over. Standing grants (S3 §4.7 rule 4) do carry over through policy, which covers the common case; one-off answers deliberately do not.
**Implication for the spec:** §5.3 rows "approvals and decisions" and §4.6. REQ-RUN-429.
**Outline delta:** none.

### F14 — Hosted participants resume and fork only through their own handles, at the fidelity they report; their internals cannot be recomputed

**Claim:** The participant ABI reattaches a foreign session by an opaque handle (`query({ resume, forkSession })`, `thread/resume` and `thread/fork`, `session/load` and `session/resume`), records those operations as `reported`, and treats foreign transcripts as opaque artifacts; Codex resume and fork were not exercised; a participant that exits without a terminal message is a driver stop, resumed by relaunch and reattach when the handle is resumable, else `failed/_participant_crashed`.
**Status:** VERIFIED (via H1, which read the protocols and ran two participants)
**Evidence class:** inspected-code (via accepted note); measured-spike (via H1)
**Evidence:** H1 §3.3 (`ForeignHandle`, ABI operation 2 `launch` / `resume` across the three surfaces), §4.1 row "resume / fork" (Claude: `resume` + `forkSession`; transcript format undocumented), §4.2 row "resume / fork" (Codex: "reported (not exercised)"), §4.3 row "resume" (ACP: "capability-dependent"), §3.8 (participant crash mid-turn) and REQ-HST-105; R1 F19 (Codex treats approvals and command begins as transient, so its rollout is not an audit record); P6 F31 (Claude transcripts are opaque `reported` payloads).
**Retrieved:** notes 2026-10-26T03:50:57Z–03:51:56Z
**Counter-evidence:** A participant that supports forking at a message (none read does over a stable protocol) would allow historical hosted forks.
**Implication for the spec:** §5.2 row H and §7: hosted runs support inspect over their recorded facts, resume through the handle, and fork only at the head through the participant's own fork; verify and counterfactual-gated are refused `participant_opaque`. REQ-RUN-450.
**Outline delta:** EXTENDS OL-033 (hosted black boxes: replay fidelity).

### F15 — Derivation: counterfactual trials that fork one recorded prefix remove the prefix's variance from a comparison but narrow the estimand to "the continuation, given that prefix"; the prefix must be sampled like a case

**Claim:** If every arm forks the same recorded source at the same boundary, the arms share the prefix byte for byte (and its provider cache), so a paired difference measures only the factor's effect on the continuation. The result then generalises only to runs that reach that state; to generalise, the source runs and boundaries must be drawn from the case population and treated as cases, with replicates of the continuation within each.
**Status:** VERIFIED (as a derivation over E2 and W1)
**Evidence class:** derivation; measured-spike (via W1)
**Evidence:** E2 F2 (the case is the unit of inference; pair by case; replicates reduce within-case variance), F3 (pairing removes case difficulty), §3.4 (trial identity; a trial owns one run), §6.3 (execution reproduced statistically); W1 F6 (forks read the parent's whole prefix from the provider cache on both providers); K2 F17 (fork prefix identity checkable before a paid call).
**Retrieved:** derivation written 2026-10-26T04:12:56Z–04:15:38Z over notes read 2026-10-26T03:49:41Z, 03:51:11Z
**Counter-evidence:** Conditioning on a prefix that the incumbent produced favours the incumbent if the challenger would have taken a different path earlier; a counterfactual comparison is therefore a test of the factor's effect from a given state, not of the whole run, and must be labelled so.
**Implication for the spec:** §6.2: the counterfactual factor, its prefix-identity key and its labelling, routed to E4 and X1 (E2 is accepted). REQ-RUN-465 … REQ-RUN-467.
**Outline delta:** EXTENDS OL-032 (harness configuration as a factor) to mid-run factors.

### F16 — Derivation: a run tree resumes parent first, because children recover independently under their own fences while the parent's join and cancellation decide what the children are for

**Claim:** Every child is an ordinary run with its own fence and header (W1 §3.4); `process`, `sandbox` and `remote` children keep running when the parent's process dies, while `shared-process` children stop with it and are killed again by compute fencing on the parent's takeover. A child's recovery therefore needs nothing from its parent, but the parent's recovery decides whether each child is still wanted (a parked or cancelled parent cancels its children bottom-up), and the parent's awaited spawn effects hold the child ids as durable handles. Resuming top-down, re-attaching live children and resuming only suspended ones, never deadlocks and never resumes work that the parent is about to cancel.
**Status:** VERIFIED (as a derivation over W1 and R3)
**Evidence class:** derivation
**Evidence:** W1 §3.4 (child header group), §3.8 (re-attach through `LineageReader.children(P, { live: true })`; awaited spawns are `accepted` with the child id as handle; orphan sweep), §6.3 items 4–5 (background children never outlive the parent; `shared-process` children suspend with the parent), §7.3 (bottom-up cancellation; a parent's terminal outcome cancels live children), F12 (spawn as a probed, handled effect: at most one child per spawn under any crash); R3 §5.5 (compute fencing kills the previous holder's process tree).
**Retrieved:** derivation written 2026-10-26T04:12:56Z–04:15:38Z over notes read 2026-10-26T03:48:37Z, 03:49:41Z
**Counter-evidence:** A deep tree of `shared-process` children resumes serially, one level at a time; resuming children in parallel after their parent would be faster and is allowed, because siblings share nothing but the parent.
**Implication for the spec:** §3.6. REQ-RUN-407, REQ-RUN-408. Answers W1 open question 3 (first item) and lands FND-W1-001's R4 part.
**Outline delta:** EXTENDS OL-009 (multi-run recovery).

## 3. Part R4-A — crash recovery and resume from the ledger

### 3.1 Responsibility and boundary

- **Owns.** The resume procedure as one ordered whole (§3.3), the code-compatibility check at resume (§3.4), the P-replay snapshot policy and snapshot format (§3.5), prefix pruning and its chain anchors (§3.5), run-level crash-loop parking (§3.3 step 4), the resume order for a run tree (§3.6), the mapping of hosted resume onto participant handles (§3.7, with H1), and the `Resumer` seam (§3.8).
- **Does not own.** The lease, takeover, compute fencing and per-effect recovery actions (R3 §5, §6.2: R4 calls them in order); the fence, the header and the store (R2); K2's refold of the transcript view, handle table, epoch and manifest (K2 §6.5: R4 hands it the snapshot); K1's refold of `KernelState` and its retry policy (K1 §3.8, §5.7); S3's re-validation of approvals and permits (S3 §4.7 rule 6); W1's spawn probe and lineage reader (W1 F12, §3.8); waking runs nobody is driving (R5).
- **Boundary rule.** Resume reads the ledger and nothing else to rebuild state: no in-memory state survives a driver stop (K1 §3.5, K2 REQ-KRN-550). A snapshot is only a shortcut to the same fold and is discarded whenever it cannot be proven equal to it (F7). Nothing a resumed run does before its first new commit group is visible to anyone (durable before visible, R2 REQ-RUN-204).

### 3.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| A snapshot (checkpoint) as the record itself | LangGraph checkpoints (R1 F8, F9); Mastra's evented engine (R2 §3.2) | **Rejected.** Full snapshots grow quadratically (R1 F9; reproduced in F6: 436 MB for one 4,000-step run at K = 10), and a snapshot cannot say whether an interrupted call happened (R1 F8). |
| Full replay on every resume, no snapshots | R2 F10 (15–20 ms for a 200-step run) | **Kept for short runs, rejected as the only path.** It meets a 50 ms target only to about 900 steps (F6). |
| Snapshot every step | — | **Rejected.** Every step pays serialisation, and a full-state snapshot per step is the quadratic case (F6 §6.3). |
| Snapshot every 1,000 updates | LangGraph `DeltaChannel` default (R1 F9) | **Rejected as the default.** Worst-case resume about 61 ms at the median (88 ms max) on long runs (F6). |
| **Chosen:** bounded-state snapshots every 50 steps and at every idle or suspension point; keep the latest two plus pinned seeds and pruning bases; validate by format, fold-implementation digest, anchor hash and state digest; disposable | deepagents' cadence of 50 (R1 F9); Vercel Workflow's "snapshots are an optimization, not a source of truth" (R1 F13); F6, F7 | **Adopted** (C1). |
| Resume on whatever code is installed | — | **Rejected.** Every engine read refuses or reports a code mismatch (F1). |
| Resume only on the identical plan digest, with no escape | Restate's pinned deployment; Vercel Workflow's deployment pinning (F1) | **Kept as the default; rejected as the only path.** An upgrade that fixes a bug would strand every suspended run. The escape is a replay-checked resume or a re-plan fork (§3.4). |
| Retry a crash-looping run forever | — | **Rejected.** pi-durable, Cloudflare and DBOS all bound it (F12). |

### 3.3 The resume procedure

A resume is attempted by whoever finds a `suspended` run: the engine when it opens a store (U4 §3.9: "a restarted engine resumes them under R4's policy"), R5's wake-up, a principal's `runs/resume` (U4), an operator, or a parent's tree resume (§3.6). Steps 0–1 read only; step 2 takes the fence; nothing is appended before step 2.

0. **Read.** Load the newest valid snapshot of the run at or before its head (§3.5 SN3–SN5) and fold the suffix, verifying chain links from the snapshot's anchor (R2 REQ-RUN-230). Without a valid snapshot, fold from position 1.
1. **Admit** (no fence yet). Refuse with a typed `ResumeRefusal` (§3.8), appending nothing, when:
   - the run is terminal (`closed`), parked (step 4) or held by a live lease (`held`, R3 §5.3);
   - its `specVersion` or an event's schema version is newer than the reader supports (`schema_version_unsupported`, K1 §6.3 row 31; R2 §3.8);
   - the code check fails (§3.4: `resume_code_mismatch`);
   - its prefix is pruned and no base snapshot is readable (`history_unavailable`, §3.5).
   The caller chooses `onRefusal`: `'leave'` (default) leaves the run `suspended`; `'close'` takes the fence and ends the run with the refusal as its terminal outcome (`refused/resume_code_mismatch` or `refused/schema_version_unsupported`, K1 §6.3 row 31 and §7.2 `suspended → refused`).
2. **Acquire.** R3's takeover (fence + 1) records `ledger.run.resumed { fence, previousFence, reason }` (R3 §5.3). R4 adds to its body: `snapshot?: { seq, digest }`, `code: { check: 'pinned' | 'replay-checked', planDigest, strategy }` and `resumesWithoutProgress`. Events the previous holder committed between step 0 and the takeover are folded now (the compare-and-set guarantees none after it).
3. **Fence compute.** R3 §5.5: stop the previous holder's process tree or the run's sandbox process group, or wait for the deadlines recorded on in-flight at-most-once markers where that is impossible.
4. **Crash-loop guard.** `resumesWithoutProgress` is the number of `ledger.run.resumed` events since the last **progress fact**: a `ledger.step.closed`, an `effects.effect.settled` with a definite outcome, a `ledger.turn.closed` or a `ledger.input.received`. If it reaches `maxResumesWithoutProgress` (default 5, pi-durable's limit, F12), the resumer appends `ledger.run.parked { resumesWithoutProgress, lastProgress: EventRef, lastError? }`, releases the lease and stops. A parked run is `suspended` with sub-state `parked`; automatic resumers skip it, and only `unpark` (a principal or operator action, recorded as `ledger.run.unparked { by }` in the next resume's first group) or `cancel` moves it on. The counter is a fold over ledger facts, so no restart resets it (K1 INV-10's rule applied to runs).
5. **Effects.** R3 §6.2 steps 3–5: fold the effect table and act per state. Nested code-mode effects are recovered before their cell is replayed; the cell itself replays only when the strategy next resumes it, against its journal by nested ordinal (K3 §8.4 rule 7). This orders R3 open question 5's fourth item.
6. **Model call in flight.** A `model.call.requested` without `.completed` or `.failed` gets a reconstructed `model.call.failed { error: { class: 'aborted' }, reason: 'driver_stop', mediation: 'reconstructed' }`, so no requested call is left without a terminal record (R3 §6.1's rule for effects, applied to calls). The kernel's retry policy then decides (`retry_step` counts the attempt durably and charges the budget, K1 §5.7, REQ-KRN-118). If the request recorded an effect ceiling above `observe` (R3 F15; X3 rules on the field), the reconstructed failure carries `providerEffects: 'may_have_run'` and the call is not re-sent automatically; the strategy sees a typed observation (RM3, §5.5).
7. **Approvals and permits.** S3 §4.7 rule 6: each pending approval and each permit without a marker is re-validated; an unanswered approval stays pending while its deadline holds and the run has an approval channel, otherwise it becomes `resume-invalidated`.
8. **Context.** K2 §6.5: the transcript view, handle table, epoch and manifest come from the same fold; the next request reuses the last recorded request's chunks by reference (K2 REQ-KRN-507).
9. **Children.** §3.6.
10. **Report.** The kernel refolds `KernelState` (K1 §3.8) and continues; reconstructed outcomes reach the model in its next request, never earlier (R3 §6.2 step 5).

A crash at any step repeats the procedure; every step is idempotent (step 2 raises the fence again, step 4 counts the extra `resumed`, steps 5–8 are R3's and S3's idempotent recovery, R3 B6).

### 3.4 Resume on different code: pinned, replay-checked or re-planned

- **Pinned (default).** The resuming participant's resolved plan digest must equal `compose.plan.bound.planDigest`, and its strategy binding must equal `kernel.strategy.bound { id, version, knobsHash }`. K7's plan digest covers code, knobs, slots and bindings (E2 F13), so a package upgrade changes it. A hand-rolled loop without a plan declares a `codeIdentity` digest of its own, recorded on its first resume.
- **Replay-checked (opt-in, C1).** The resumer first runs the verify mode (§5.4) over the whole run with the new code, without taking the fence. If no divergence is found, it resumes and records `code: { check: 'replay-checked', report: Digest }` on `ledger.run.resumed`. The first divergence is returned in the refusal (`resume_code_mismatch { firstDivergence }`). This is Temporal's offline replay test (`runReplayHistory`, R1 F1) made into a resume gate.
- **Re-plan fork (migration).** When the new code diverges, the documented path is a fork of the run at its last boundary into a new run under the new plan (`purpose: 'replan'`, §4), which keeps the old run intact and readable.
- **Hosted participants.** The check is the participant package version against the plan's declared package (H1 §3.8 "version drift"); drift refuses unless the definition allows it, which marks the plan `identified: false` for experiments (H1 §6.3, E2 §3.5 rule 3).

### 3.5 Snapshots, pruning and chain anchors

**Snapshot rules (the P-replay snapshot is a projection, R1 REQ-RUN-113, R2 §6.3).**
- **SN1 (shape).** A snapshot holds the *bounded* fold only: run status and identities, the turn, step and effect ordinals, budget and guard counters, the last progress position, open and unresolved effects with their attempt counts and recovery plans, the pending model call, pending approvals, the handle table and high-water marks, the epoch, the current epoch's transcript items and the last request's chunk list, and the live children. Settled effects and earlier epochs stay in the ledger, where resume never needs them (F6: the full shape is 20–30 times larger and its parse time grows with the run).
- **SN2 (no content).** A snapshot contains references and keyed digests only, never captured content, under the same rule as event bodies (R2 D7, REQ-RUN-210). It therefore survives erasure like an envelope, and needs no per-scope encryption.
- **SN3 (identity).** Each snapshot records `{ run, seq, anchorHash, format, foldImpl, stateDigest, bytes }`: `anchorHash` is the chain hash of the event at `seq`; `format` is the code constant `heniochos/replay-fold@1`; `foldImpl` is the content digest of the fold implementation and its configuration (K7's `implDigest` of the component).
- **SN4 (validation).** A resume uses a snapshot only if its format is readable, its `foldImpl` equals the running fold's, its `anchorHash` equals the stored event hash at `seq` (one point read) and its state hashes to `stateDigest`; otherwise it tries the next older one, then position 1 (F7).
- **SN5 (cadence).** Write a snapshot after the step whose ordinal is a multiple of `everySteps` (default 50) and at every `ledger.run.idle` and `ledger.run.suspended`, asynchronously by the P-replay projector, outside the append transaction and without `fsync` (a lost snapshot costs one longer fold).
- **SN6 (retention).** Keep the latest two per run (F6: 40–133 KB per run), plus pinned snapshots: every fork's seed (§4.4) and every pruning base. Collection is a projection rebuild, recorded only when it unpins a base.
- **SN7 (format declared once).** The format id and the fold's `implDigest` exist once, in code; the part's docs page is generated from them, and the conformance kit fails if the page and the constant disagree (F8). This lands FND-R1-009.

**Tier.** C0's default run budget is 100 steps (K1 §5.11) and full replay of a 500-step run took 33 ms (F6), so C0 ships no snapshots; full replay is the C0 resume. Snapshots are C1, with the server tier and the long runs that need them.

**Pruning and anchors (R2 §7.3; answers R2 open question 4, second item).**
- **PR1.** Only a **closed** run's prefix may be pruned. A live run that grows too long rolls over to a successor (`ledger.run.continued`, R1 REQ-RUN-107), and its predecessor is pruned once closed. A live run's base snapshot would otherwise become load-bearing: if the fold implementation changed, SN4 would reject the base and there would be no prefix to refold.
- **PR2.** Pruning `[1, s]` needs a validated snapshot at `s`, pinned as the run's **base**, and a system-stream record `ledger.retention.applied { run, kind: 'prefix', throughSeq: s, anchorHash, base: Digest, dependents: RunId[] }` appended before any row is deleted (R1 REQ-RUN-113, R2 REQ-RUN-228). `verify(run, { from: { seq: s, hash: anchorHash } })` restarts there (R2 §3.3).
- **PR3.** Pruning is refused (`retention_blocked_by_dependent`) while a dependent run lacks a pinned seed covering its fork point: every fork whose `forkOf.seq ≤ s + 1`. With seeds, forks are independent of their source's prefix (§4.4).
- **PR4.** Inspect and fork of a pruned run work from the base onward; positions at or before `s` return `history_unavailable { earliestAvailable: s + 1 }`, the same refusal U4 sends to a client cursor (U4 §5.3).
- **PR5.** Content retention is separate (R2 §7.3). A live lineage whose inherited content expired reads `expired`, typed (K2 H8); it never reads empty.

### 3.6 Resuming a run tree (answers W1 open question 3, first item)

1. **Root first.** Resume the root run (§3.3). Its compute fencing (step 3) kills the previous holder's process tree, which ends every `shared-process` child that ran inside it (F16).
2. **Recover spawn effects.** R3 recovery of the root's spawn effects uses W1's probe and handle (W1 F12): a child that exists is re-attached, one that does not is created once with the pre-minted id.
3. **Walk live children.** For each child from `LineageReader.children(root, { live: true })` (W1 §3.3): a child whose lease is live (its own process or sandbox) is **re-attached** (subscribe from the parent's last `budget.child.charged.throughSeq`); a suspended child is **resumed** with this same procedure, under its own fence; a parked child stays parked and is reported. Siblings may resume in parallel; each child before its own children.
4. **A parent that does not continue** (parked, refused, or cancelled during recovery) does not resume its suspended children. A parked parent leaves live `process` children running (their results wait in their ledgers); a cancelled or refused parent cancels them bottom-up (W1 §7.3).
5. **A child whose starter failed after its header committed** (W1 §4.8) is resumed through the starter recorded in `subagents.child.bound.placement`; if the starter is unavailable, the parent's resumer cancels it with `failed/_child_start_failed`.
6. **Orphans** follow W1 §3.8's sweep at store open.

### 3.7 Resuming a hosted participant (with H1)

- Relaunch the participant inside its box (H1 §3.8), probe its version (§3.4), then reattach by `ForeignHandle` when `resumable`: Claude Agent SDK `resume`; Codex `thread/resume`; ACP `session/resume` when advertised, else `session/load` (§7.2). Otherwise end the run `failed/_participant_crashed` (H1 REQ-HST-105).
- Reported intents without a settle become `unknown` with `reason: 'participant_crashed'` (R3 §7, REQ-RUN-350). The participant's own resume may re-run a tool; that is recorded as a new reported effect.
- Heniochos's ledger stays authoritative for budgets, decisions and usage; the participant's restored state is whatever it reports (F14).

### 3.8 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts (types) — implementation in <scope>/effects (replay subpath), per A3 parts.csv row `effects` (R3; R4)
type ResumePolicy = 'pinned' | 'replay-checked'
interface ResumeOptions {
  holder: LeaseHolder; leaseMs: number                      // R3 §5.8
  policy?: ResumePolicy                                     // default 'pinned' (§3.4)
  onRefusal?: 'leave' | 'close'                             // default 'leave'
  maxResumesWithoutProgress?: number                        // default 5 (§3.3 step 4)
  tree?: boolean                                            // §3.6; default true when the run has live children
  participant?: ReplayableParticipant                       // needed for 'replay-checked' (§5.4)
  fold?: ReplayFold<unknown>                                // a hand-rolled loop's own fold; the kernel's by default
}
type ResumeRefusal =
  | { code: 'closed'; terminal: EventRef } | { code: 'held'; holder: LeaseHolder; expiresAt: Instant }
  | { code: 'parked'; at: EventRef; resumesWithoutProgress: number }
  | { code: 'schema_version_unsupported'; recorded: string; supported: string[] }
  | { code: 'resume_code_mismatch'; recorded: CodeIdentity; running: CodeIdentity; firstDivergence?: ReplayDivergence }
  | { code: 'history_unavailable'; earliestAvailable: Seq }
interface CodeIdentity { planDigest?: Digest; strategy?: { id: string; version: SemVer; knobsHash: Digest }; codeIdentity?: Digest; participant?: { package: string; version: string } }
interface ResumeReport {
  runId: RunId; fence: Fence; snapshot?: { seq: Seq; digest: Digest }; foldedEvents: number
  effects: RecoveryReport                                   // R3 §3.4
  modelCall?: { callId: string; reconstructed: 'aborted'; providerEffects?: 'may_have_run' }
  approvals: { revalidated: number; invalidated: number; pending: number }
  children: { runId: RunId; action: 'reattached' | 'resumed' | 'left_parked' | 'cancelled' | 'created' }[]
  parked?: { at: EventRef }
}
interface Resumer {
  resume(runId: RunId, o: ResumeOptions): Promise<{ resumed: ResumeReport; writer: RunWriter; lease: RunLease; state: unknown } | { refused: ResumeRefusal }>
  unpark(runId: RunId, by: PrincipalRef | OperatorRef): Promise<void>       // recorded on the next resume's first group
  suspended(q?: { parked?: boolean }): AsyncIterable<RunSummary>           // P-search
}
interface ReplayFold<S> extends Projection<S> {                             // R2 §6.2 Projection, plus:
  format: string; implDigest: Digest                                        // SN3, SN7
  bounded(s: S): S                                                          // the snapshot shape (SN1)
}
interface SnapshotPolicy { everySteps: number; atIdle: boolean; atSuspend: boolean; keep: number }   // C1 defaults 50, true, true, 2
```

### 3.9 Standalone-adoption story (a hand-rolled loop that adopts `ledger` and `effects` only)

```ts
const ledger = await openLedger({ store: sqliteStore({ path }) })
const resumer = createResumer({ ledger, effects: createEffectGateFactory(), snapshots: { everySteps: 50, keep: 2 } })
for await (const r of resumer.suspended({ parked: false })) {
  const out = await resumer.resume(r.runId, { holder, leaseMs: 30_000, fold: myLoopFold })   // myLoopFold: a pure ReplayFold over _acme.* and standard kinds
  if ('refused' in out) { log(out.refused); continue }                                     // typed: held, parked, closed, code mismatch …
  myLoop.continue(out.state, out.writer)                                                    // the loop's own state, rebuilt by its own fold
}
```

- **What the loop gets** with no kernel: crash-safe resume from the ledger, R3's effect recovery and lease, snapshots for long runs, crash-loop parking, and the code check against its declared `codeIdentity`.
- **What it supplies:** a pure `ReplayFold` over its events (R2 §6.2's projection contract). A loop whose fold is not pure gets correct effect recovery but no snapshot guarantee; the kit's purity check (REQ-RUN-445) reports it.

### 3.10 Data model and ledger events

| Kind | Owner | When | Key payload | Durability / retention | Tier |
|---|---|---|---|---|---|
| `ledger.run.resumed` (R3) | ledger | takeover | R3's fields plus `snapshot?`, `code`, `resumesWithoutProgress` | dur / audit | C0 |
| `ledger.run.parked` (**new**) | ledger | the crash-loop guard trips | `resumesWithoutProgress`, `lastProgress`, `lastError?` | dur / audit | C0 |
| `ledger.run.unparked` (**new**) | ledger | first group of the resume after an unpark | `by` | dur / audit | C0 |
| `model.call.failed` (K4) | model | a call cut off by the crash | `error.class: 'aborted'`, `reason: 'driver_stop'`, `providerEffects?`, `mediation: 'reconstructed'` | as K4 §8 | C0 |
| `ledger.retention.applied` (R2, system stream) | ledger | prefix pruning | `kind: 'prefix'`, `throughSeq`, `anchorHash`, `base`, `dependents` | dur / audit | C1 |
| P-replay snapshot row (projection) | effects (R4) | SN5 | SN3 fields and the bounded state | projection; pinned rows kept (SN6) | C1 |

The two new kinds and the added payload fields are proposals to R2's registry through X1 (R2 is accepted).

### 3.11 State transitions

```mermaid
stateDiagram-v2
  [*] --> suspended: driver stop (K1 §6.2)
  suspended --> reading: resume attempt (fold from snapshot or position 1; no fence)
  reading --> suspended: refusal with onRefusal 'leave' (held, code mismatch, unsupported version, history unavailable)
  reading --> refused: refusal with onRefusal 'close' (terminal, K1 row 31)
  reading --> acquired: takeover, ledger.run.resumed (fence + 1)
  acquired --> parked: resumesWithoutProgress reaches the limit (ledger.run.parked)
  parked --> reading: unpark (principal or operator)
  parked --> cancelled: cancel
  acquired --> recovering: compute fenced
  recovering --> running: effects, model call, approvals, context and children recovered; kernel refolded
  recovering --> suspended: crash during recovery (counted on the next attempt)
  running --> [*]
  refused --> [*]
  cancelled --> [*]
```

### 3.12 Producers and consumers

| Part · unit | Relation |
|---|---|
| `ledger` · R2 | the fold, takeover, chain verification from an anchor, the system stream |
| `effects` · R3 | lease, compute fencing, per-effect recovery called in step 5 |
| `kernel` · K1 | `KernelState` refold, retry policy for the cut-off call, typed refusals and outcomes |
| `context` · K2 | transcript, handles, epoch and manifest from the fold; chunk reuse |
| `authority` · S3, S7 | re-validation of approvals and permits; unpark as a principal action |
| `subagents` · W1 | lineage reader, spawn probe, orphan sweep |
| `hosting` · H1 | relaunch and reattach by handle |
| `scheduler` · R5 | wakes suspended runs and calls `resume` |
| `server` · U4 | `runs/resume`; engine restart resumes suspended runs |
| `trace` · T1, `web` · U3, T2 | `ledger.run.resumed` and `.parked` as timeline facts |

### 3.13 Failure and recovery

| Failure | Behaviour |
|---|---|
| Snapshot stale, foreign or corrupt | rejected by SN4; older snapshot or position 1 (F7) |
| Store unreachable during resume | driver stop; the run stays `suspended` (K1 §6.2) |
| Two resumers at once | R3's compare-and-set serialises them; the loser gets `held` (R3 §5.3, AC-R3-12) |
| Fold throws on an event (a decoder or reducer bug) | the attempt crashes; it is counted, and after five the run is parked (step 4) |
| Code changed | `resume_code_mismatch` (pinned) or a replay check (§3.4) |
| Resume crashes mid-procedure | repeated from step 0; each step idempotent |
| Pruned prefix and an unreadable base | `history_unavailable`; PR1 makes this reachable only for closed runs |

### 3.14 Authority and security obligations

- Resuming is a control action: automatic resume acts for the run's principal under the run's own grants and never widens them; `runs/resume`, `unpark` and `onRefusal: 'close'` are principal or operator actions (U4 §6.5 scopes).
- Every re-dispatch during recovery passes `DecisionPoint` re-validation (S3 §4.10 row "re-dispatch or resume").
- Snapshots carry no content and no credentials (SN2); they live with the projections, outside every sandbox profile (R2 §3.9).

### 3.15 Resource expectations

Measured on the fixture (F6): resume at the worst position took 5.3–6.6 ms at the median and at most 7.0 ms with K = 50 up to 47,835 events; full replay 33 ms at 500 steps. A bounded snapshot costs 0.08–0.32 ms to write (0.008 ms per step amortised at K = 50) and 19–77 KB to store; two per run cost 40–133 KB. Each resume appends one group (`ledger.run.resumed`, plus reconstructed records where needed).

### 3.16 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R4-1 | For each executable cell of R3's crash matrix, a resume through the full §3.3 procedure (not R3's recovery alone) reaches R3's specified outcome, and a call cut off mid-stream has a reconstructed `model.call.failed` before the next request. | fixture-verified | C0 |
| AC-R4-2 | A run whose resume crashes five times without progress is parked, is skipped by automatic resume, and resumes after `unpark`. | fixture-verified | C0 |
| AC-R4-3 | Resume refuses `resume_code_mismatch` when the plan digest differs (pinned), and resumes under `replay-checked` exactly when the verify mode finds no divergence. | fixture-verified | C1 |
| AC-R4-4 | The snapshot spike's checks hold for the real P-replay fold: resumed state equals the full fold at random positions; a wrong anchor and a foreign `foldImpl` are rejected (F7). | fixture-verified | C1 |
| AC-R4-5 | On a 4,000-step recorded run, resume at the worst position takes ≤ 50 ms at the median on the reference host with K = 50 (F6 figure 6.6 ms). | fixture-verified | C1 |
| AC-R4-6 | Pruning a closed run's prefix records the anchor and base; `verify` from the anchor passes; pruning is refused while a dependent fork has no seed. | fixture-verified | C1 |
| AC-R4-7 | A parent killed with one `process` child and one `shared-process` child resumes, re-attaches the first, resumes the second under its own fence, and creates no extra child (with W1 AC-W1-4). | fixture-verified | C1 |
| AC-R4-8 | The live C0 leg: a reference-agent run killed with SIGKILL mid-step resumes from the ledger and finishes with one terminal outcome (with R3 REQ-RUN-344). | live-executed | C0 |

### 3.17 Tier hypothesis, build round and theses

- **C0 (round 1):** the §3.3 procedure for one native run with full replay, the pinned code check, the reconstructed model-call failure and crash-loop parking.
- **C1 (round 2):** snapshots (SN1–SN7), replay-checked resume, prefix pruning, tree resume and hosted resume.
- **Theses:** T1 supports (resume reads only the ledger); T7 supports (§3.9); T10 supports (C0 needs no snapshot). Full table in §11.

## 4. Part R4-B — fork at an event, lineage trees and session trees

### 4.1 Responsibility and boundary

- **Owns.** The fork contract: which positions may be forked (§4.3), the fork's header fields and purposes, the seed snapshot and how a fork folds (§4.4), what a fork does with its inherited effects (§4.4), its world binding (§4.5) and authority (§4.6), the fork side of the lineage projection and the mapping of session trees onto it (§4.8), and fork interplay with pruning (§3.5) and erasure scopes (§4.5 rule WB6).
- **Does not own.** W1's spawn path (a fork child is a fork with purpose `child`, created through `Spawner`, W1 §5.1); K2's assembly of the fork's first request from recorded chunks (K2 §6.5, REQ-KRN-551); S2's workspace snapshot and copy mechanics; S7's presets; E2's design of experiments that use forks.
- **Boundary rule.** A fork never writes to its source. The source is never modified (R1 REQ-RUN-112) and may be closed; everything the fork knows about its source it reads from the source's prefix or from its own seed.

### 4.2 Alternatives considered

| Option | Precedent (source) | Verdict |
|---|---|---|
| Branches inside one run (a leaf pointer or parent ids) | pi `branch()`; Cloudflare Sessions `parentId`; OpenHands (F2; R1 F10) | **Rejected.** R2 D2: a run is a line, so its fold, budget, fence and terminal outcome have no branch selector (R2 F15). Sessions trees become a projection (§4.8). |
| Copy the prefix into the new run | Restate restart-as-new; DBOS `forkWorkflow`; Claude Agent SDK `forkSession`; pi `createBranchedSession` (F2) | **Rejected.** Copied events were not written by the fork's writer under its fence, so they would need `reconstructed` mediation and a re-computed chain; storage doubles; nothing gained over a reference plus a seed. |
| Reference the prefix and always fold through the source | Temporal branch ancestors; Codex `forked_from_id`; LangGraph parent checkpoints (F2) | **Rejected alone.** Fork-of-fork chains deepen every fold, and pruning the source breaks the fork, LangGraph's `DeltaChannel` warning (R1 F9). |
| **Chosen:** a new run with `forkOf` (exclusive) that references its source's prefix, plus a pinned seed snapshot of the source's fold at the fork point | Codex's exclusive ordinal (R1 F18); R2 REQ-RUN-201; F6 (seeds are bounded snapshots) | **Adopted.** Semantics by reference (K2's lineage); physics from the seed. |

### 4.3 Fork boundaries (answers R2 open question 4, third item, and K2 open question 1, fourth item)

- **FB1.** `forkOf: EventRef` names an existing event of the source run. The fork's lineage is the source's lineage strictly before `forkOf.seq`, then the fork's own events (exclusive, as R2 and Codex define it).
- **FB2.** The named event is a **boundary**: `ledger.turn.opened` (the fork starts before the turn's input: edit the user's message), `ledger.step.opened` (before a model step: regenerate the response; W1 FK2's spawning-step rule), `ledger.run.idle`, or the source's terminal lifecycle event (the fork continues a finished run; the lineage is the whole run without its terminal event). Any other position is refused `fork_point_not_boundary`.
- **FB3.** Except for the terminal event, the named event is the first event of its commit group, so no fork splits a group (R2 §3.5) or a call from its result (K2 §6.5).
- **FB4 (quiescence).** The prefix has no effect that is dispatched without a settle, no model call requested without a terminal record, and no pending approval. Otherwise the fork is refused `fork_point_open { effects, approvals }`, unless the request says `openItems: 'detach'`:
  - a detached dispatched-but-unsettled effect becomes **`inherited_unknown`** in the fork's fold: rendered to the model as "dispatched in the source run; its outcome is not part of this fork", never re-executed and never settled by the fork, resolvable only by the fork's own declared probe (an `observe` effect of the fork) or by a principal's attestation recorded in the fork;
  - a detached pending approval becomes `abandoned { reason: 'source_owned' }` in the fork's view: the call was never dispatched, so the world is untouched by it.

  This answers R3 open question 5's last item ("a fork placed after an in-doubt effect"). R3's accepted-unknown rule continues to hold in the source, which may still resolve the effect itself.
- **FB5.** A position at or before a pruned prefix's anchor is refused `history_unavailable` (PR4).

### 4.4 Seeds, folding and inherited effects (answers K2 open question 1 first item, W1 open question 3 second and third items)

**Seeds.**
- **SD1.** At fork creation the forking writer folds the source to `forkOf.seq − 1` (from the source's newest valid snapshot at or before it, §3.5) and writes a **seed**: a bounded snapshot of the source's state at that position, stored under the fork's run key, anchored to the source (`{ runId: source, seq: forkOf.seq − 1, hash }`) and pinned for the fork's life (SN6).
- **SD2.** The seed carries what K2 requires (K2 §6.5, open question 1): the handle table and its high-water marks, the epoch, the state manifest digest and the last request's chunk list, plus R4's bounded fold (SN1). The fork's handle ordinals continue from the seed's high-water marks (K2 H4, H6).
- **SD3.** The fork's fold is defined by reference (K2's lineage). Physically it starts from the seed and folds only the fork's own events, so a fork of a fork folds one level, and pruning the source's prefix never breaks the fork (PR3). A missing or invalid seed is rebuilt from the source's prefix while that prefix exists, under the same SN4 checks.

**Inherited effects.**
- **IE1.** Every effect in the prefix is an inherited fact: served, never re-executed and never settled by the fork. Inherited effects keep the source's idempotency keys; the fork's own new effects derive keys from the fork's run id (R3 F5, REQ-RUN-321: confirmed).
- **IE2.** An `unknown` or unresolved effect in the prefix stays unresolved in the fork. A proposal in the fork with the same tool and argument digest carries `repeatOf` with a cross-run `EventRef` to the source effect, so `DecisionPoint` sees the repeat (R3 §4.3 rule 4).
- **IE3.** Effects the source settled after the fork point are not in the fork's lineage, but the shared world may reflect them. The fork records `sourceHeadAtFork { seq, hash }` so a reader can list them; the world binding (§4.5) decides whether the fork may proceed.
- **IE4.** The first request of a fork that continues from a step boundary reuses the source's recorded chunks by reference and must equal the source's request at the fork point; a mismatch is recorded (`prefixReuse.renderMismatch`) and does not stop the fork (K2 REQ-KRN-507, W1 FK3).

### 4.5 World binding

```ts
type WorldBinding = {
  workspace:
    | { mode: 'none' }                                       // no workspace tools: analysis, summary and review forks
    | { mode: 'shared' }                                     // the source's live workspace: W1 fork children; forks at the source's head
    | { mode: 'copy-at-head' }                               // a copy (copy-on-write or worktree) of the source's workspace made at fork time
    | { mode: 'snapshot'; snapshot: SnapshotRef; reapply: 'recorded-idempotent' }   // C2, with S2
    | { mode: 'as-is'; acknowledged: true }                  // the live workspace whatever its state: a "dirty" fork
  external: 'jailed' | 'derived'                             // jailed = replay@1 (§4.6); derived = W1/S3 derivation for fork children
}
```

- **WB1.** `shared` and `copy-at-head` are valid only when no workspace-touching effect (boundary `workspace`, or an `fs.write` requirement) settled in the source after `forkOf`; otherwise refused `workspace_unreconstructable { laterEffects }`. At the source's head this always holds.
- **WB2.** `snapshot` (C2) restores an S2 workspace snapshot taken at or before the fork point and re-applies the recorded `idempotent` workspace effects between the snapshot and the fork point, checking each recorded precondition and post-digest (R3 §4.4 binding, K3 §6.2). Any other recorded workspace effect in that interval (a `shell` without a write log) makes it refuse `workspace_unreconstructable`.
- **WB3.** `as-is` is allowed only with `acknowledged: true`; the fork is marked `prefixIdentity: 'dirty'`, and E2 must not use it as a counterfactual cell (§6.2).
- **WB4.** Preparing the workspace (a copy, a restore) is the fork's first effect, `idempotent`, decided and recorded like any other (R3 §4.7 rule 3), before the fork's first model call.
- **WB5.** External targets are never forked. An inherited external effect has happened in the world; a new one in the fork gets a new key and applies again. Hence the jail (§4.6).
- **WB6 (erasure scope; answers K2 open question 1, second item).** A fork stays in its source's conversation, which is R2's erasure scope (R2 §4.4), so inherited handles decrypt with the same keys and one erasure covers source and forks (Q-48). A fork into another scope (an E5 dataset or experiment scope) must copy and re-encrypt every inherited blob it references (seed transcript items, handles, request chunks) under its own scope at fork time and record provenance, so the source's erasure fans out to the copy (R2 §7.4). That form is C2, with E5; until then a cross-scope fork is refused `cross_scope_unsupported`.

### 4.6 Authority of forks

- **FA1.** A fork is a new run admitted by its own authority. Answers to approvals in the source and `run`-scoped grants minted from them never authorise anything in the fork; `standing` grants apply through policy as for any run (F13; S3 §4.7 rule 4).
- **FA2.** Fork children (`purpose: 'child'`) get W1's derivation (W1 §5.3).
- **FA3.** Time-travel and counterfactual forks get the **`replay@1`** preset by default: model egress to the bound endpoints only; no effect of class above `observe` with boundary `external`; workspace writes only inside the fork's own copy; reads of granted read hosts only; `secret.use` only for the model credential; approvals per the experiment's `ApprovalMode` or, outside experiments, routed to the principal. S7 owns the preset's final form (open question 2).
- **FA4.** A model request in a jailed fork that would enable provider-executed tools above `observe` is denied before dispatch (RM5, §5.5).

### 4.7 Fork purposes

`purpose ∈ { 'continue', 'child', 'counterfactual', 'acp', 'rewind', 'replan' }`: a principal's "continue from here" (time travel), a W1 fork child, a counterfactual trial (§6.2), an ACP `session/fork` (§7.3), K2's rewind that also restores the workspace (K2 §6.6 E3), and a resume on new code (§3.4). The purpose decides defaults only (world binding, preset); the mechanism is the same.

### 4.8 Lineage and session trees (pi, Cloudflare, Codex, Claude Agent SDK, ACP)

- **The tree is a projection.** P-lineage (W1 §3.3) gains fork edges: `forks(run)`, `ancestors(run)` across `forkOf` and `parent`, and `conversationTree(conversationId)`, which lists every run of a conversation with its `forkOf`, `parent` and `continues` links. No new store and no new event: the links are in each run's `ledger.run.created`.
- **No active-leaf fact.** pi's leaf pointer and Cloudflare's newest-row leaf (F2) become a surface concern: a surface sends the run id it continues, and P-search orders a conversation's runs by last activity. A ledger fact for "the current branch" would be a mutable pointer in an append-only record.

| Session-tree operation | pi | Cloudflare Sessions | Codex / Claude Agent SDK | Heniochos |
|---|---|---|---|---|
| Continue the current line | append to the leaf | append with no parent (tail) | resume the thread / session | a new turn in the idle run, or `continues` rollover |
| Branch from an earlier message | `branch(id)`, then append | append with an explicit parent | Codex fork with an exclusive ordinal; SDK `forkSession` copies | fork at a `ledger.turn.opened` or `ledger.step.opened` boundary (FB2) |
| Branch with a summary of the abandoned path | `branchWithSummary` | — | — | fork, plus a `context.message.appended { purpose: 'branch_summary' }` in the fork (C1) |
| List branches at a message | tree children | `getBranches(messageId)` | — | `forks(run)` filtered by `forkOf.seq` |
| Extract one path as its own session | `createBranchedSession(leaf)` | — | — | export of a lineage (R2 REQ-RUN-247 JSONL with head hashes) |
| Navigate without writing | move the leaf | read a path from a leaf | — | inspect at any position (§5) |

### 4.9 Interfaces

```ts
interface ForkSpec {
  source: EventRef                                          // FB1–FB3
  purpose: 'continue' | 'child' | 'counterfactual' | 'acp' | 'rewind' | 'replan'
  plan?: PlanBinding                                        // default: the source's plan; 'replan' and plan-changing counterfactuals set it
  changes?: ForkChange[]                                    // §6.2; empty for plain forks
  world: WorldBinding                                       // §4.5; defaults per purpose
  openItems?: 'refuse' | 'detach'                           // FB4; default 'refuse'
  scope?: 'inherited'                                       // WB6: only 'inherited' before C2
  correlate?: { experiment?: string; cell?: string; trial?: string; case?: string }   // E2 trial keys
  principal: PrincipalRef
}
interface ForkBinding {                                     // carried in the fork's ledger.run.created, beside R2's forkOf
  purpose: ForkSpec['purpose']; changes: ForkChange[]; changeDigest: Digest
  world: WorldBinding; seed: { digest: Digest; anchor: { runId: RunId; seq: Seq; hash: Digest } }
  sourceHeadAtFork: { seq: Seq; hash: Digest }; detached?: EffectOrdinal[]
  prefixIdentity: 'exact' | 'redacted' | 'rerendered' | 'dirty'
}
type ForkRefusal =
  | { code: 'fork_point_not_boundary' | 'fork_point_open' | 'history_unavailable' | 'workspace_unreconstructable'
          | 'cross_scope_unsupported' | 'content_erased' | 'content_redacted' | 'factor_alters_prefix'
          | 'participant_fork_unsupported' | 'participant_fork_at_head_only'; detail: JsonObject }
interface Forker { fork(spec: ForkSpec): Promise<{ run: RunHandle; binding: ForkBinding } | { refused: ForkRefusal }> }
```

- **Standalone adoption.** A hand-rolled loop with only `ledger` calls `fork({ source, purpose: 'continue', world: { workspace: { mode: 'none' }, external: 'jailed' }, principal })` with its own `ReplayFold`, receives a `RunWriter` and the seed state, and continues its loop from that state. Nothing in the kernel is involved.
- **Data model.** R2's `RunHeader` gains `fork?: ForkBinding` next to `forkOf` (a type addition for U1, through X1). No new event kind: the binding rides on `ledger.run.created` inside the atomic header group, so W1's child header order is unchanged. The seed is a pinned P-replay snapshot row.

### 4.10 State transitions (one fork)

```mermaid
stateDiagram-v2
  [*] --> requested: ForkSpec
  requested --> refused: not a boundary / open items / pruned / erased / cross-scope / factor alters prefix
  requested --> seeded: source folded to forkOf − 1; seed computed (SD1)
  seeded --> refused: workspace unreconstructable (WB1, WB2)
  seeded --> created: header group committed (ledger.run.created with forkOf and fork; plan.bound; …; run.started)
  created --> preparing: workspace preparation effect (WB4), if any
  preparing --> running: first request assembled from the seed's chunks (IE4)
  created --> running: no workspace preparation
  running --> [*]: the fork's own terminal outcome
  refused --> [*]
```

### 4.11 Producers and consumers, failure, authority, resources

- **Producers and consumers.** Forks are requested by principals through surfaces (U2, U3, T2), by `Spawner` (W1), by the experiment engine (E2, E4) and by an ACP client of Heniochos (H2). They are read by K2 (lineage fold), T1 (a fork is a new trace root linked by `causes`, T1 F16), E2 (trial records) and P-search.
- **Failure.** A crash before the header group commits leaves no fork. A crash after it and before the seed is written is repaired by SD3 (the seed is rebuilt from the source's prefix). A crash during workspace preparation is R3 recovery of an `idempotent` effect.
- **Authority.** §4.6. Creating a fork is a principal action on the source (it reads the source's content to seed the fork; S3 F18).
- **Resources.** A fork costs one header group, one seed write (0.08–0.32 ms measured for bounded snapshots, F6) and the source fold to the fork point (≤ 7 ms at K = 50). Its first model call reads the source's prefix from the provider cache when it is still warm (W1 F6).

### 4.12 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R4-9 | Forks at each boundary kind (turn opened, step opened, idle, terminal) produce a lineage equal to the source's prefix; a fork at any other position is refused `fork_point_not_boundary`; the first request of a step-boundary fork equals the source's request at that point. | fixture-verified | C1 |
| AC-R4-10 | A fork at a non-quiescent point is refused; with `detach`, the open effect is `inherited_unknown`, is never re-dispatched, and a repeat carries a cross-run `repeatOf`. | fixture-verified | C1 |
| AC-R4-11 | After the source's prefix is pruned, a fork with a seed resumes and folds identically; pruning is refused for a fork without one. | fixture-verified | C1 |
| AC-R4-12 | A `copy-at-head` fork is refused when the source settled a workspace effect after the fork point; a `replay@1` fork's proposal of an external `irreversible` effect is denied. | fixture-verified | C1 |
| AC-R4-13 | Source erasure leaves every inherited handle of a same-scope fork `erased`, and a cross-scope fork is refused before C2. | fixture-verified | C1 |

### 4.13 Tier hypothesis, build round and theses

- **C1 (round 2):** forks at boundaries, seeds, inherited-effect rules, `none`, `shared` and `copy-at-head` bindings, the `replay@1` preset, fork edges in P-lineage, with W1's fork children.
- **C2:** `snapshot` world bindings (S2), cross-scope forks (E5).
- **Theses:** T1 supports (a fork is one more run on the record); T3 supports conditionally (forks enable mid-run factors, §6.2); T2 supports (the jail keeps forks safe by default).

## 5. Part R4-C — replay modes and the determinism boundary

### 5.1 Responsibility and boundary

- **Owns.** The replay-mode vocabulary `heniochos/replay-mode@1` and each mode's guarantees (§5.2, the unit's acceptance item), the per-class replay rule (§5.3, R4's half of FND-R3-002), the verify mode and its divergence types (§5.4), the replay rule for model calls (§5.5), the inventory of nondeterministic inputs and how each is recorded (§5.6), and replay under erasure (§5.7, Q-48).
- **Does not own.** The projections themselves (R2, K2, T1), the strategies' purity (K1 makes them pure; R4 checks it), the trace viewer (T2), the bundle format (E4), the client stream protocol (U4).
- **Definition.** A **replay** derives facts from a recorded run. It may serve a recorded input, recompute a deterministic function, or re-execute against the world. R4's rule: inside the recorded run, nothing is re-executed against the world except R3's in-doubt recovery; every re-execution beyond that happens in a new run (F4).

### 5.2 The replay modes and their determinism guarantees (acceptance)

| Mode | Purpose | New run? | Served from the record | Recomputed or re-executed | Effect classes that may run against the world | Guaranteed identical | Typed divergence or refusal | With erased content | Tier |
|---|---|---|---|---|---|---|---|---|---|
| **M0 `inspect`** (exact replay from the record) | read state, transcript, timeline and decisions at any position; audits; re-scoring inputs; U4 cursor replay to clients | no | every event and every content reference (decrypted lazily, under the reader's authority) | projections only (P-replay, P-transcript, P-span, P-audit folds) | none | the projected state at any position is the same on every read with the same fold implementation (R2 AC-R2-12); the chain verifies from position 1 or an anchor | refusals: `chain_broken { firstBad }`, `version_unsupported`, `history_unavailable { earliestAvailable }`; per item: typed `erased`, `redacted`, `expired` placeholders | metadata-only inspect remains (§5.7) | C0 fold; C1 viewer (T2) |
| **M1 `verify`** (re-execution of the deterministic shell, with recorded nondeterminism served) | determinism check; upgrade gate for `replay-checked` resume (§3.4); regression corpus; bisecting a behaviour change | no (a `ReplayReport` artifact) | model outputs, tool results of every class, principal inputs at the boundary where they applied, approval answers, clock readings, ids, prices, environment chunks (§5.6) | strategy directives, guard admissions, assembled requests (manifest digests), tool intake and derivation (resolution, repairs, class, requirements), `DecisionPoint` verdicts, code-mode cells and their nested calls, compaction plans; `pure` results recomputed and compared | none: nothing is dispatched | every recomputed directive, request digest, intent and decision equals the recorded one up to the first divergence, which is reported with its position | `ReplayDivergence` (§5.4); refusals `participant_opaque` (hosted), `content_erased`, `content_redacted { at }` | refused `content_erased` | C1 |
| **M2 `resume`** (crash recovery) | continue the same run after a driver stop (§3) | no: the same run under a new fence | the whole prefix; settled effects and completed model calls | in-doubt effects by R3's recorded plan (recompute `pure`, re-execute `observe` and `idempotent` as attempt n + 1 with the same key or precondition, probe or compensate at-most-once classes, else `unknown`); a cut-off model call re-sent by the retry policy (RM3) | R3's recovery actions, then live effects under the run's own grants | no settled effect is re-dispatched; the refolded state equals the last committed state; the fence lineage is continuous; the next request reuses the recorded chunks | `failed/nondeterminism` when the refold check is enabled (K1 REQ-KRN-109, C1); refusals of §3.8; `parked` | refused `content_erased` (the next request needs content); the erasure job should cancel the run (open question 8) | C0 |
| **M3 `fork`** (fork and continue live) | continue from an earlier boundary: time travel, W1 fork children, ACP `session/fork`, re-plan | yes (`forkOf`, `fork.purpose`) | the prefix, as inherited facts (IE1) | everything after the fork point is live: new model calls, new effects with new keys | any class the fork's own authority permits: `replay@1` by default for time travel, W1 derivation for children (§4.6) | the lineage equals the source's prefix; the fork's first request equals the source's request at the fork point (IE4); nothing after it | non-fatal `prefixReuse.renderMismatch`; `ForkRefusal` (§4.9) | refused `content_erased` | C1 |
| **M4a `counterfactual`** (one or more declared factors changed, then live) | "what if": debugging and experiment trials (§6) | yes (`purpose: 'counterfactual'`, `changes`) | the prefix | everything from the fork point, with the declared change applied | `replay@1` by default: no `external` effect above `observe`; workspace writes only in the fork's copy | the prefix; the first request equals the source's except where the declared change touches it; a change that alters the stable or context tier is refused unless `prefix: 'rerender'`, which is recorded as `prefixIdentity: 'rerendered'` | `factor_alters_prefix`; `ForkRefusal` | refused `content_erased` | C1 |
| **M4b `counterfactual-gated`** (as M4a, serving the source's continuation until it diverges) | isolate a late-acting factor (a compaction threshold, a retry policy) while sharing the unaffected steps | yes | the prefix, then each later source call or effect whose recomputed request or intent matches the source's at the same ordinal | workspace-bounded effects re-executed in the fork's copy and compared (so the copy stays consistent); everything after the first divergence live | before divergence: workspace-bounded effects inside the copy only; after: as M4a | identical to the source up to the first divergence, whose position and cause are recorded | `effects.replay.diverged { at, cause }` (expected, not an error); refusals as M4a | refused `content_erased` | C2 |
| **H** (hosted participants, any mode) | the same modes for a boxed participant | as the mode | the mediated facts (box, egress, decisions, meter) and the reported ones | M0 projections; M2 through the participant's own resume by handle; M3 only through the participant's own fork at its head | whatever the participant does; Heniochos gates only the requests it routes (R3 §7) | nothing beyond the recorded facts; a participant's own history replay (ACP `session/load`) is a reported claim | M1 and M4b refused `participant_opaque`; historical forks refused `participant_fork_at_head_only` (F14, §7) | as the mode | C1 |

Client-side replay is not a further mode: U4's `runs/subscribe { from: cursor }` is M0 delivered over a transport, with U4's resync reasons (U4 §5.3, F15). Re-scoring a finished trial offline (E1 REQ-EVAL-120) is M0 plus a scorer.

### 5.3 The per-class replay rule (R4's half of FND-R3-002)

Columns are the positions a fact can occupy in a replay. "Shown" means read and rendered, nothing else. "Copy" is the fork's own workspace (§4.5).

| Fact | M0 inspect | M1 verify | M2 resume (in doubt) | M3, M4 prefix (inherited) | M3, M4a after the fork point | M4b before divergence |
|---|---|---|---|---|---|---|
| `pure` effect | shown | recomputed; result compared with the record | recompute (R3) | served | live | recomputed and compared; a mismatch is a divergence |
| `observe` effect | shown | result served; intent recomputed and compared | re-execute as attempt n + 1 (R3) | served | live; under `replay@1` only workspace reads and granted hosts | workspace reads re-executed in the copy and compared; external reads served |
| `idempotent` effect | shown | served | re-execute with the same key or recorded precondition (R3) | served; keeps the source's key | live with a new key; under `replay@1` only inside the copy | workspace effects re-executed in the copy, precondition and post-digest checked; external keyed effects served |
| `compensable` effect | shown | served | probe, then compensate, else `unknown` (R3) | served | live under the fork's authority; under `replay@1` only inside the copy | workspace-bounded: re-executed in the copy and compared; external: served |
| `irreversible` effect | shown | served | probe if declared, else `unknown` (R3) | served; an `unknown` stays `unknown` (IE2) | live; `replay@1` denies boundary `external` | workspace-bounded `shell` without network: re-executed in the sandboxed copy and compared; external: served |
| spawn (`irreversible`, W1) | shown | served; the child's terminal result served | W1 probe and handle (W1 F12) | served; the source's children are not re-run (their results are readable by `QualifiedHandle`, K2 REQ-KRN-551) | new children under a carve | the source's child results served while matching |
| model call (not an effect) | shown | response served; request digest recomputed and compared (RM2) | the cut-off attempt gets a reconstructed failure; re-sent by `retry_step` (RM3) | served (RM1) | new calls in the new run | served while the request digest matches (RM6), else live |
| model call enabling provider tools above `observe` | shown | served, with its reported provider effects | not re-sent automatically; `providerEffects: 'may_have_run'` (RM3) | served | denied under `replay@1`; under a derived authority as policy allows (RM5) | served while matching; at divergence, denied under `replay@1` |
| `authority.decision.recorded`, approvals | shown | verdicts recomputed and compared (S3 §4.4); answers served | re-validated (S3 §4.7 rule 6) | served as history, never as authority (FA1) | decided anew by the fork's authority | served while matching; afterwards per the experiment's `ApprovalMode` (E2 F17) |
| principal input (`ledger.input.received`, `.steered`) | shown | served at the boundary where it applied | pending inputs re-queued from the ledger (K1 §5.10) | served | only the fork's principal's new inputs | follow-ups re-delivered at the same turn boundary; steers dropped after divergence |
| clock readings, ids, prices, environment chunks | shown | served (§5.6) | recorded deadlines compared with the clock (R3 REQ-RUN-336) | served | live readings | served while matching |
| code-mode cell (`pure` `exec` with nested effects) | shown | re-run with the recorded source, seed and clock; nested calls matched by `(nestedOrdinal, binding, argsDigest)` (K3 §8.4 rule 7) | nested effects recovered first, then the cell replays (§3.3 step 5) | served | live | as the nested effects it contains |
| hosted reported effect | shown | n/a (`participant_opaque`) | settled `unknown`, `participant_crashed` (R3 §7) | served | the participant's own | n/a |

### 5.4 The verify mode

- **The participant contract.** `ReplayableParticipant` exposes the deterministic shell: the strategy's `decide` and `reduce` (K1 §4.3), the guard's `admit` (K1 §5.3), the assembler (K2), tool intake and derivation (K3 §4.3 stages 0–6), and the decision point's `decide` (S3 §4.4). Verify drives them over the recorded facts in `seq` order, feeding each recorded input exactly where the run consumed it, and never dispatches anything.
- **Comparison points.** Every executing event's directive (K1 REQ-KRN-109, R2 REQ-RUN-212); every `model.call.requested.request.digest` (the manifest digest, R2 REQ-RUN-218; the first differing chunk is reported); every `effects.effect.intended` tuple (tool id and version, argument digest, class, requirement digest); every `authority.decision.recorded` verdict; every code-mode nested call; every compaction's plan (K2 strategies are pure planners, REQ-KRN-515; the summary itself is a served model call).
- **The divergence types.**

```ts
type ReplayDivergence =
  | { kind: 'directive_mismatch'; at: EventRef; ordinal: number; recorded: Digest; recomputed: Digest }
  | { kind: 'request_mismatch'; at: EventRef; step: number; purpose: string; firstChunk: number }
  | { kind: 'intent_mismatch'; at: EventRef; effect: EffectOrdinal; field: 'tool' | 'args' | 'class' | 'requires' }
  | { kind: 'decision_mismatch'; at: EventRef; effect: EffectOrdinal; recorded: Verdict; recomputed: Verdict }
  | { kind: 'nested_call_mismatch'; at: EventRef; cell: EffectOrdinal; nestedOrdinal: number }
  | { kind: 'record_exhausted'; at: EventRef; wants: 'model_call' | 'tool_result' | 'input' | 'decision' }   // the code asks for an input the record does not hold
  | { kind: 'unconsumed_record'; at: EventRef }                                                             // the record holds a fact the code never asks for
  | { kind: 'effect_result_mismatch'; at: EventRef; effect: EffectOrdinal }                                 // M4b re-execution in the copy
interface ReplayReport {
  schema: 'heniochos/replay-report@1'; mode: 'verify'; run: RunId; until: Seq; code: CodeIdentity
  checked: { directives: number; requests: number; intents: number; decisions: number; nested: number }
  divergence?: ReplayDivergence; refusal?: ReplayRefusal; durationMs: number
}
```

- **In a live run** (M2 with the refold check on), the first divergence ends the run `failed/nondeterminism` with the divergence as `detail` (K1 §6.3 row 32). In verify it is a report, never a run outcome.
- **Uses.** The `replay-checked` resume gate (§3.4); L7's record/replay fixtures and a regression corpus of recorded runs, re-verified on every upgrade of a part that sits inside the shell (REQ-RUN-445); T2's "replay check" action (§6.1); bisecting which commit changed a behaviour.

### 5.5 Model calls on replay (answers A3 open question 5 and R1 open question 2, R4's half)

R3's answer stands: model calls are not `effects.effect.*` events, and they recover as `observe` except when their request enables provider-executed tools above `observe` (R3 F15, §8.3). Replay adds six rules (F11):
- **RM1.** Inside its own lineage, a recorded `model.call.completed` is served in every mode and never re-sent. The only way to call a model again for a recorded step is a fork, which makes a new call in a new run. This gives A3 open question 5 what it asked for ("replay never re-calls a model unless forced") without making calls effects.
- **RM2.** Verify recomputes each request and compares its manifest digest with the recorded `request.digest`; a mismatch is `request_mismatch` with the first differing chunk.
- **RM3.** On resume, a cut-off attempt receives a reconstructed `model.call.failed { class: 'aborted', reason: 'driver_stop' }` and the retry policy re-sends it as attempt n + 1, counted and charged (K1 REQ-KRN-118). With an effect ceiling above `observe`, the failure carries `providerEffects: 'may_have_run'` and nothing is re-sent automatically (R3 F15; the ceiling field awaits X3's ruling).
- **RM4.** A fork's first request reuses the recorded chunks, including reasoning continuation data, byte for byte (K4 REQ-KRN-310). A chunk whose content reads `erased`, `redacted` or `expired` makes the fork refuse with that state, unless the spec says `prefix: 'rerender'`: the typed placeholder is then rendered (K2 REQ-KRN-554), the fork records `prefixIdentity: 'redacted'`, and reasoning blocks that a provider would reject once modified are dropped with a recorded context edit (K4 F11: OpenRouter requires the unmodified sequence).
- **RM5.** Provider-executed tools in served positions are served with their reported effects (K3 §6.5). A live request in a `replay@1` fork that would enable provider tools above `observe` is denied before dispatch.
- **RM6.** In M4b, a source call is served only while the recomputed request digest equals the source's at the same `(step ordinal, purpose, attempt)`; the first mismatch switches the fork to live. Request digests are keyed under the conversation's MAC key, which forks share (WB6), so the comparison is defined.

### 5.6 The determinism boundary: every nondeterministic input and where it is recorded

| Input | Recorded as (accepted rule) | Replay obtains it from |
|---|---|---|
| Model output, usage, stop reason, continuation data | `model.call.completed` with content by reference (K4 §8; R2 D7) | the record (RM1) |
| Tool result, exit code, spill | `effects.effect.settled`, `sandbox.exec.completed` (R3 §3.6; K3 §3.7) | the record |
| Principal input and the boundary where it applied | `ledger.input.received` / `.steered`, appended before the next request at a step boundary (K1 §5.10, INV-6) | the record, at the same boundary |
| Approval answers and deadlines | `authority.approval.*`, `authority.decision.recorded` with `ctx.clock` (S3 §4.4, §4.7) | the record |
| Clock readings inside the shell | the decision's `ctx.clock`, the step's recorded time in volatile notices (K2 REQ-KRN-502), deadlines as instants (R3 REQ-RUN-336); `at` is display-only (R2 §3.5) | the record |
| Ids | run and conversation UUIDv7s in headers (R2 F15); child run ids minted at intent and recorded on the marker (W1 F12); ordinals from the fold | the record and the fold |
| Randomness | none in strategies (pure, K1 §4.9); code-mode cells use a recorded seed (K3 §8.4 rule 7) | the record |
| Budget and guard state | counters derived from ledger facts (K1 INV-10) | the fold |
| Prices and capabilities | digests in `compose.plan.bound.bindings` and per-call price records (R2 §8.4) | the bound artifacts |
| Environment and instruction text | context-tier chunks recorded once per run (K2 REQ-KRN-501) | the recorded chunks |
| Parallel settle order | settles commit in completion order; strategies reduce in `seq` order and nested results resolve in ordinal order (K3 §8.4 rule 3) | the record's `seq` order |
| Code identity | plan digest, strategy binding, fold `implDigest` (§3.4, SN3) | the header and the snapshot |
| A hosted participant's internals | not recorded; only reported facts (H1 §3.5) | unavailable: M1 refused |

Any component inside the shell that reads something not in this table (wall-clock time, `Math.random`, a file outside the recorded workspace, a network call) breaks M1. The kit detects it by recomputing recorded runs (REQ-RUN-445); it cannot prevent it.

### 5.7 Replay under erasure (Q-48)

- **Erased scope.** After `erase(scope)` (R2 §7.4) every content reference of the scope reads `erased`, and the scope's MAC key is gone with its data key. M1, M2, M3 and M4 refuse with:

```ts
type ReplayRefusal =
  | { code: 'content_erased'; scope: ErasureScope; by: EventRef; firstNeeded: EventRef; available: ['inspect-metadata'] }
  | { code: 'content_redacted' | 'content_expired'; at: EventRef; by: EventRef }
  | { code: 'participant_opaque'; participant: AdapterId }
  | { code: 'history_unavailable'; earliestAvailable: Seq }
  | { code: 'chain_broken'; firstBad: Seq }
  | { code: 'version_unsupported'; recorded: string; supported: string[] }
```

- **What metadata-only inspect still gives.** Lifecycle, terminal outcome and cause; the timeline (positions, kinds, `at`); turn, step and effect structure; models, adapters, endpoints, usage and cost; effect tools, classes, outcomes, attempts and recovery actions; decision verdicts, approval classes and deadlines; budget counters; handle existence and sizes; score records; and chain verification (R2 F13 measured the metadata fold after erasure). It does not give transcripts, arguments, results, request bodies, summaries, approval previews or anything that needs a keyed digest recomputed.
- **Redaction and expiry** remove single items and keep the scope's keys. Verify runs up to the first event whose needed content reads `redacted` or `expired` and reports `content_redacted { at }`. A fork past such an item needs `prefix: 'rerender'` (RM4).
- **No mode keeps plaintext.** Content is decrypted only in the reading process (R2 §4.5); no replay caches plaintext outside the content store, and snapshots and seeds hold no content (SN2), so erasure is final for every replay and every fork in the scope (WB6).

### 5.8 Interfaces

```ts
type ReplayMode = 'inspect' | 'verify' | 'resume' | 'fork' | 'counterfactual' | 'counterfactual-gated'   // heniochos/replay-mode@1
interface RunView {                                          // M0 at one position
  at: EventRef; state: unknown                               // the P-replay fold (bounded or full, on request)
  transcript?: TranscriptItem[]; handles?: HandleBinding[]; effects?: EffectSummary[]; budget?: BudgetView
  contentState: 'complete' | 'partial' | 'metadata-only'
}
interface ReplayableParticipant {                            // the deterministic shell (§5.4)
  strategy: ControlStrategy<unknown>; guard: ExecutionGuardFactory; assemble: ContextAssembler
  intake: ToolIntake; decide: DecisionPoint['decide']; codeIdentity: CodeIdentity
}
interface ReplayService {                                    // <scope>/effects replay subpath
  at(ref: EventRef, o?: { full?: boolean; include?: ('transcript' | 'handles' | 'effects' | 'budget')[] }): Promise<RunView | { refused: ReplayRefusal }>
  timeline(run: RunId, o?: { kinds?: EventKind[]; after?: Seq }): AsyncIterable<TimelineEntry>
  verify(run: RunId, p: ReplayableParticipant, o?: { until?: Seq }): Promise<ReplayReport>
  fork(spec: ForkSpec): Promise<{ run: RunHandle; binding: ForkBinding } | { refused: ForkRefusal }>       // §4.9
  counterfactual(spec: CounterfactualSpec): Promise<{ run: RunHandle; binding: ForkBinding } | { refused: ForkRefusal }>   // §6.2
  diff(a: EventRef, b: EventRef, o?: { align: 'step' | 'effect' | 'turn' }): Promise<ViewDiff>             // §6.1
}
```

- **Standalone adoption.** `at`, `timeline` and `diff` need only `ledger` and a `ReplayFold`: a hand-rolled loop's own fold makes its runs inspectable and diffable. `verify` needs the loop to expose its decision function as a `ReplayableParticipant`; a loop whose decisions live in imperative code can still use M0 and M2.

### 5.9 Data model and ledger events

| Kind | Owner | When | Payload | Durability / retention | Tier |
|---|---|---|---|---|---|
| `effects.replay.diverged` (**new**) | effects (R4) | M4b switches from served to live | `at` (the source event), `cause` (`ReplayDivergence.kind`), `servedThrough` | dur / eval | C2 |
| served items in an M4b fork | their usual owners | before divergence | the usual payload plus `servedFrom: EventRef`; `mediation: 'reconstructed'` | as the kind | C2 |
| `ReplayReport` | — (artifact) | M1 | §5.4 | structural artifact; referenced from `ledger.run.resumed.code.report` when it gates a resume | C1 |

M0 and M1 append nothing to the run they read.

### 5.10 State transitions (one verify)

```mermaid
stateDiagram-v2
  [*] --> loading: verify(run, participant)
  loading --> refused: participant_opaque / content_erased / version_unsupported / chain_broken
  loading --> stepping: header read; code identity recorded in the report
  stepping --> stepping: next recorded input served; shell recomputes; comparison passes
  stepping --> diverged: first comparison fails (ReplayDivergence)
  stepping --> partial: content_redacted or content_expired at a needed item
  stepping --> done: record consumed; nothing unconsumed
  diverged --> [*]
  partial --> [*]
  done --> [*]
  refused --> [*]
```

### 5.11 Producers and consumers

| Consumer | Uses |
|---|---|
| T2 (viewer) | every UI action maps to a mode (§6.1) |
| E2, E4 (experiments, bundles) | M4a and M4b trials; M0 re-analysis; M1 as the bundle's deterministic-shell check |
| L7 (tests) | M1 over record/replay fixtures and a corpus; the AC-R4 fixtures |
| U4 (server) | M0 as cursor replay; `runs/resume` (M2); `runs/fork` at C2 (U4 §3.13) |
| H1, H2 (ACP) | §7 |
| K1 (kernel) | M2 refold; REQ-KRN-109 |
| E1 (evals) | M0 plus a scorer for offline re-scoring |

### 5.12 Failure and recovery, authority, resources

- **Failure.** A verify that crashes is re-run; it appends nothing. A fork or counterfactual that crashes is an ordinary run and resumes by M2.
- **Authority.** Reading a run's content (M0 with content, M1, seeding a fork) is a principal's action, decided under the reader's authority, never a run's (S3 F18); metadata-only inspect is not content. Forks and counterfactuals run under their own authority (§4.6).
- **Resources.** M0 at a position costs one resume-sized fold (F6: ≤ 7 ms at K = 50); M1 costs a full fold plus the shell's recomputation, linear in events, with no model or tool spend; M3 and M4 cost a fork (§4.11) plus live spend; M4b saves the source's matching calls.

### 5.13 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R4-14 | For each mode in §5.2 a fixture exercises its "served", "recomputed or re-executed" and "guaranteed identical" columns and each listed divergence or refusal. | fixture-verified | C0 (M0, M2), C1 (M1, M3, M4a, H), C2 (M4b) |
| AC-R4-15 | For each row and column of §5.3 a fixture asserts the action taken; in particular no `irreversible` external effect runs in any replay mode, and inherited effects are never re-dispatched. | fixture-verified | C1 |
| AC-R4-16 | Verify over a recorded kernel run passes; injecting a wall-clock read into the strategy, a changed tool repair rule, a changed policy and a changed prompt template each yields the matching `ReplayDivergence` at the right position. | fixture-verified | C1 |
| AC-R4-17 | After `erase(scope)`, M0 returns metadata with typed placeholders, and M1, M2, M3 and M4 return `content_erased`; a redacted item stops verify at its position. | fixture-verified | C1 |

### 5.14 Tier hypothesis, build round and theses

- **C0:** M0 (the fold and `at`) and M2. **C1:** M1, M3, M4a and the hosted row. **C2:** M4b.
- **Theses:** T1 supports (every mode reads one record); T3 supports (M1 and M4 make strategies testable and comparable); T4 weakens for replay (hosted runs get M0, handle resume and head forks only). §11.

## 6. Part R4-D — time travel and counterfactual replay (with T2 and E2)

### 6.1 Time travel for debugging: what each viewer action is (the vocabulary T2 binds to)

T2's acceptance item is "Fork/replay from the UI maps to an R4 replay mode" (`docs/planning/units.json` row T2). This table is that map.

| Viewer action (T2 names it) | R4 operation | Mode | Writes | Cost (F6) |
|---|---|---|---|---|
| Scrub to a position: state, transcript, handles, budget, open effects | `at(ref)` | M0 | nothing | one fold from the nearest snapshot: ≤ 7 ms at K = 50 |
| Timeline, filtered by kind | `timeline(run)` | M0 | nothing | a cursor read |
| Diff two positions, or a source and its fork, aligned by step, effect or turn ordinal | `diff(a, b, { align })` | M0 | nothing | two folds |
| "Why did it do that?": the directive, the request, the decision and the inputs at a step | `at(step.opened)` with the request manifest and the decision record | M0 | nothing | one fold plus content reads |
| Replay check: does the current code reproduce this run? | `verify(run, participant)` | M1 | a report artifact | a full fold plus recomputation; no model spend |
| Regenerate this response | `fork({ source: step.opened, purpose: 'continue' })` | M3 | a new run | a fork plus live calls |
| Edit my earlier message and continue | `counterfactual({ source: turn.opened, changes: [input_edit] })` | M4a | a new run | a fork plus live calls |
| What if the model, a knob or a tool result had been different from here | `counterfactual({ source, changes })` | M4a (or M4b) | a new run | a fork plus live calls |
| Rewind the conversation (context only) | K2 `context.edit.recorded { op: 'rewind' }` in the same run; its receipt lists effects still applied (K2 §6.6 E3) | none (an edit) | one event | — |
| Rewind with the files restored | `fork({ purpose: 'rewind', world: { workspace: { mode: 'snapshot' } } })` | M3 | a new run | C2 (WB2) |
| Continue a finished run | `fork({ source: terminal event, purpose: 'continue' })` | M3 | a new run | a fork |
| Show the session tree | `conversationTree(conversationId)` | M0 | nothing | a projection read |

**Diff alignment.** Positions in two runs are aligned by run-local ordinals (turn, step, effect), which a fork continues from its seed, so a source and its fork align without heuristics up to the fork point and by ordinal afterwards. Two unrelated runs align by step ordinal only, and the diff says so.

### 6.2 Counterfactual replay for experiments (with E2)

```ts
type ForkChange =
  | { kind: 'model'; model: ModelRef; endpoint?: EndpointPin }          // acts from the next request
  | { kind: 'overlay'; overlay: { ref: OverlayRef; digest: Digest } }    // a K7 overlay on the plan: knobs, components, profile rules
  | { kind: 'input_edit'; at: EventRef; replacement: ContentInput }      // the principal input at a turn boundary
  | { kind: 'tool_result'; effect: EffectOrdinal; replacement: ContentInput }   // "what if the test had passed": a K2 replace edit in the fork
  | { kind: 'context_edit'; edit: ContextEdit }                          // K2 §6.6
interface CounterfactualSpec extends Omit<ForkSpec, 'purpose' | 'changes'> {
  changes: ForkChange[]                                                  // at least one
  mode: 'live' | 'gated'                                                 // M4a, M4b (C2)
  prefix?: 'exact' | 'rerender'                                          // default 'exact'
  replicates?: number                                                    // E2's K for the continuation
}
```

- **CF1 (where a change may act).** A change acts at or after the fork point. A change that would alter bytes before it (the stable or context tier, the tool declarations) is refused `factor_alters_prefix`, because the source and the fork would then share no prefix; with `prefix: 'rerender'` it is allowed and recorded as `prefixIdentity: 'rerendered'`, and the trial is no longer a same-prefix comparison. Such a factor is an ordinary E2 trial from the start.
- **CF2 (tool-result substitution).** A substituted tool result is a `context.edit.recorded { op: 'replace', reason: '_counterfactual' }` in the fork's first group (K2 §6.6), so the record shows what was changed; the world is not changed.
- **CF3 (trials).** A counterfactual trial is a top-level fork run (not a child; E2 §6.2) whose header carries `correlate { experiment, cell, trial, case }` and `forkOf`. Its prefix identity is `{ source, forkOf, sourceHeadHash, changeDigest }`. E2's `CellKeyInputs` (E2 §3.3) does not carry it; the extension and a `counterfactual` factor kind are routed to X1 and E4, because E2 is accepted (open question 4).
- **CF4 (estimand).** Same-prefix arms measure the factor's effect on the continuation given that prefix (F15). The source runs and boundaries are the cases: they are drawn from the case population (for example, "the first step after the first failing test" in each of n source runs), and replicates of each continuation are E2's K. A verdict from counterfactual trials is labelled `estimand: 'continuation-given-prefix'`, and I1 must not treat it as a whole-run verdict.
- **CF5 (approvals and budget).** After the fork point, approvals follow the experiment's `ApprovalMode` (E2 F17); in M4b, served calls are counted as steps (K1 §5.5 rule 3: "A cached or replayed answer still consumes a step") with cost basis `served` and zero spend; that cost basis is T3's vocabulary (open question 5).
- **CF6 (what counterfactual trials buy).** Each arm reads the source prefix from the provider cache while it is warm (W1 F6 measured this for forks), so a same-prefix arm costs only its continuation; M4b additionally skips the source's matching calls. Neither is measured for cost here (OBS-R4-001).

### 6.3 Reproducibility promises

| Promise | Mode | Strength |
|---|---|---|
| The record reads the same every time | M0 | exact, given the fold implementation |
| The current code makes the same decisions on the same inputs | M1 | exact, up to the first reported divergence |
| A resumed run continues from exactly its committed state | M2 | exact for state; effects per R3's delivery semantics |
| A fork starts from exactly the source's state and request | M3, M4 | exact for the prefix and the first request; the continuation is a new sample |
| A re-executed trial reproduces the source's outcome | M3, M4 | statistical only (E2 §6.3) |

### 6.4 Debugging walkthroughs

1. **"Why did the agent delete `src/old.ts` at step 37?"** Scrub to step 37 (M0): the directive, the rendered request (by its manifest), the model's response, the `edit` intent with its class and requirements, and `authority.decision.recorded` with its basis. Nothing runs.
2. **"Would the new strategy have done this?"** Verify the run against the new strategy (M1). The report names the first divergence, say `directive_mismatch` at step 21; from there, a counterfactual with `changes: [overlay: new strategy]` at step 21's `step.opened` (M4a) shows what it does instead, in a copy of the workspace under `replay@1`.
3. **"Regenerate step 12's answer three times."** Three forks at step 12's `step.opened` (M3). Their first requests equal the source's (IE4), so they read the provider cache; each continues live.
4. **"I mistyped the requirement in turn 2."** A counterfactual with an `input_edit` at turn 2's `turn.opened` (M4a). Effects the source made after turn 2 are not in the fork's lineage; with `copy-at-head` refused (WB1, the source edited files later), the fork uses `snapshot` (C2) or `none`.
5. **"The run crashed in a loop overnight."** It is `parked` (§3.3 step 4); `at(lastProgress)` shows the last good state, the five `ledger.run.resumed` events show the attempts, and `lastError` names the failing fold or seam; after a fix, `unpark`.

### 6.5 Acceptance criteria

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R4-18 | Every T2 viewer action in §6.1 calls the listed operation and mode; T2's acceptance item is checked against this table. | engineered | C1 |
| AC-R4-19 | A counterfactual whose change alters the stable tier is refused `factor_alters_prefix`, and accepted with `prefix: 'rerender'` and recorded as such. | fixture-verified | C1 |
| AC-R4-20 | A tool-result substitution appears as a `context.edit.recorded` in the fork and changes no workspace file. | fixture-verified | C1 |
| AC-R4-21 | An M4b fork serves the source's calls while digests match and records `effects.replay.diverged` at the first mismatch, after which every call is live. | fixture-verified | C2 |
| AC-R4-22 | A live counterfactual experiment of N same-prefix trials on a real model completes with every arm's first request equal to the source's (C1 live round). | live-executed | C1 |

### 6.6 Tier hypothesis, build round and theses

- **C1 (round 2):** the §6.1 read actions, regenerate, edit-and-continue and what-if as M3 and M4a; counterfactual trials as fork runs with prefix identity.
- **C2:** M4b, workspace-restoring rewinds.
- **Theses:** T3 supports conditionally (mid-run factors become testable; the estimand is narrower, F15); T8 neutral (time travel exists in LangGraph and pi, F2; the combination with a fenced effect record and a jail is what is new here).

## 7. ACP mapping (session/load, session/resume, session/fork)

### 7.1 Revisions and negotiation (CONVENTIONS §10)

| Rule element | Value |
|---|---|
| Preferred revision | ACP v1 (`schema-v1.26.0`, stable at PIN-087) |
| Older revisions accepted | none below v1 |
| Draft revision | v2 (`schema-v2.0.0-alpha.9`) behind the flag `acp.v2` and explicit negotiation, per the standards pin |
| Unstable methods | `session/fork` (v1 and v2) behind a second flag, `acp.unstable.sessionFork`, used only when the peer advertises `session.fork` (F3) |
| Detecting the peer | `initialize { protocolVersion }` and the answered capabilities: `loadSession`, `sessionCapabilities.resume`, `session.fork` |
| Typed refusal | no overlap: `refused/unsupported_requirement` with offered and answered versions (H1 §3.8); a method the peer does not advertise: the operation's typed refusal (`participant_fork_unsupported`, `participant_resume_unsupported`), never a silent fallback |
| Recorded | the negotiated revision and capabilities on `hosting.negotiation.recorded` (H1 §3.5) in the client role; on the agent role's equivalent record (H2) |

### 7.2 Heniochos as an ACP client (a hosted ACP participant; H1's `@scope/hosting-acp#client`)

| Heniochos operation | ACP v1 | ACP v2 (flagged) | Rule |
|---|---|---|---|
| M2 resume after a driver stop | `session/resume` if `sessionCapabilities.resume`; else `session/load` if `loadSession`; else none | `session/resume` without `replayFrom` | **Prefer `resume`.** The ledger already holds the reported history, so replaying it would only duplicate facts. With `session/load`, the replayed `session/update` notifications are consumed but not re-recorded as new reported events: the adapter records one `hosting.event.reported { foreignKind: 'session/load.replay', count }` and drops the rest (replayed message ids are not reliable for deduplication, F3). Neither: `failed/_participant_crashed` (H1 REQ-HST-105). |
| Current state after resume | — | the required `state_update` snapshot (`idle`, `running`, `requires_action`) | recorded as a reported state fact; a `requires_action` re-routes the participant's permission request to `DecisionPoint` (S3 §4.7) |
| M3 fork at the participant's head | `session/fork` (unstable) when `session.fork` is advertised and the flag is on | the same, unstable | the fork's `cwd` is the fork's workspace binding (`copy-at-head` gives a new root; `shared` the same root); different `mcpServers` change the tool surface, which the fork records as K2 `refresh_prefix`. A historical fork is refused `participant_fork_at_head_only` (no position parameter, F3). |
| M0 inspect | the ledger's own record of the run | the same | never calls the participant |
| M1 verify, M4b | — | — | refused `participant_opaque` (F14) |

### 7.3 Heniochos as an ACP agent (H2's role; semantics owned here)

| ACP method | Heniochos operation | Rule |
|---|---|---|
| `session/new` | create a run with `keepOpenAfterTurn` (K1 §3.3) | the ACP session is the run; follow-up prompts are new turns of the same run (K1 open question 13's answer, R2 §8.3) |
| `session/prompt` | a turn | — |
| `session/load` (v1) | M0: stream the run's lineage P-transcript as `session/update` notifications (user, agent and thought chunks, tool calls with their final status), then respond; then attach, resuming by M2 if the run is `suspended` | compactions replay with ACP's compaction semantics only when the client advertises them; erased or redacted items are rendered as K2's typed placeholders (REQ-KRN-554) with `_meta.heniochos.contentState`; live-only notices are not replayed (F3) |
| `session/resume` (v1) | attach without replay; M2 if `suspended` | the response may carry the session's configuration state |
| `session/resume { replayFrom: { type: 'start' } }` (v2) | as v1 `session/load` | an unknown cursor type is rejected `-32602`, never substituted (F3); the required `state_update` comes from the fold (`running`, `idle` with its last stop reason, `requires_action` while an approval is pending) |
| `session/fork` (unstable, flagged) | M3 at the run's latest boundary (`ledger.run.idle`, or the terminal event): a new run, hence a new `sessionId` | `cwd` selects the world binding (the source's root gives `shared`, another root `copy-at-head`); added `mcpServers` become a recorded `refresh_prefix` in the fork (K2 §6.6); `purpose: 'acp'`; the summary use the RFD names maps to `workspace: { mode: 'none' }` |
| `session/cancel` | `cancel` (K1 §5.10) | — |
| `session/close` | close the run (`completed/closed_idle` when idle) | — |

**Session ids.** The ACP `sessionId` is the run id of the session's first run. A rollover (`ledger.run.continued`, REQ-RUN-107) keeps the session id, mapped in P-search; a fork gets its own. Provider and participant ids stay surface fields (R2 §3.5).

### 7.4 Acceptance and tier

| Id | Criterion | Layer | Tier |
|---|---|---|---|
| AC-R4-23 | Against a recorded ACP v1 agent fixture, a hosted run resumes by `session/resume` when advertised and by `session/load` otherwise, with no duplicated reported events; without either it ends `failed/_participant_crashed`. | fixture-verified | C1 |
| AC-R4-24 | A historical fork of a hosted ACP participant is refused `participant_fork_at_head_only`; a head fork uses `session/fork` only with the flag on and the capability advertised. | fixture-verified | C1 |
| AC-R4-25 | Heniochos as an ACP agent answers `session/load` with the lineage transcript, then a prompt continues the same run; an unknown v2 `replayFrom` type is rejected `-32602`. | fixture-verified | C1 (H2) |

The client mapping is C1 with H1's ACP client (G1-4); the agent mapping is H2's and follows its tier.

## 8. Answers to open questions addressed to R4

### 8.1 R1 open question 2 and A3 open question 5 (model calls as effects)

Confirmed as R3 answered it, refined for replay: model calls stay in the `model` family (no `effects.effect.*` record), recover as `observe`, and, with an effect ceiling above `observe`, are not re-sent after a crash. Replay serves them by position and checks their request digest; only a fork re-calls the model, as a new call in a new run (§5.5, RM1–RM6; F11). X3 still rules on the ceiling field (R3 open question 9).

### 8.2 R3 open question 5 (replay and fork), item by item

1. **A fork's new effects get new keys and inherited effects are served:** confirmed (IE1), with inherited `unknown` effects left unresolved and repeats flagged across runs (IE2).
2. **The per-class replay rule:** §5.3, every class in every mode.
3. **Task-level crash-loop parking (P3 REQ-POS-307):** run-level parking after five resumes without progress (§3.3 step 4; F12).
4. **Recovery before a code-mode cell's replay:** nested effects are recovered first (R3 §6.2 step 3), and the cell replays against its journal only when the strategy next resumes it (§3.3 step 5).
5. **A fork placed after an in-doubt effect:** refused by default (FB4); with `openItems: 'detach'`, the effect is `inherited_unknown` in the fork, never re-executed or settled there, resolvable only by the fork's own probe or a principal's attestation.

### 8.3 K2 open question 1 (fork and snapshot semantics for the context view)

1. **By reference or from a snapshot:** by reference semantically (K2's lineage), physically from a pinned seed that carries the handle table, the epoch, the manifest digest and the last request's chunk list (SD1–SD3).
2. **A fork into another conversation:** forks stay in the source's conversation by default; a cross-scope fork copies and re-encrypts inherited blobs with provenance so erasure fans out, and is C2 with E5 (WB6). Until then it is refused.
3. **Pruning under a fork:** pruning is refused while a dependent fork lacks a seed (PR3); with a seed, the fork is unaffected; inherited content follows content retention and reads `expired` when gone (PR5).
4. **Fork positions on step boundaries:** yes, and only on boundaries (FB2, FB3).

### 8.4 R2 open question 4 (snapshots and chain anchors)

1. **Snapshot cadence (OBS-R1-004):** bounded snapshots every 50 steps and at idle and suspension, keep the latest two plus pinned seeds and bases; none at C0 (§3.5; F6).
2. **How a pruned prefix records its anchor:** `ledger.retention.applied { kind: 'prefix', throughSeq, anchorHash, base }` in the system stream before deletion; `verify` restarts from the anchor; only closed runs are pruned (PR1–PR4).
3. **Replay semantics of the fork header's exclusive position:** the lineage is the source's events strictly before `forkOf.seq`, and `forkOf` must name a boundary event that opens its commit group or the terminal event (FB1–FB3).

### 8.5 W1 open question 3 (child trees and fork children)

1. **Resume order for a child tree:** parent first; re-attach live children, resume suspended ones under their own fences, leave parked ones, cancel the children of a parent that does not continue (§3.6; F16). W1's recommendation is confirmed.
2. **Fork child folding:** from a seed, by reference (SD1–SD3).
3. **Pruning a parent's prefix under a live fork child:** refused while the child has no seed; with one, no effect (PR3).
4. **`forkOf` equals the spawning step's `ledger.step.opened`:** confirmed; it is a boundary (FB2) that opens its commit group (FB3).

### 8.6 Other inputs that named R4

- **K2 §6.5 "Left to R4"** (fold strategy, pruning, fork position): §8.3.
- **K1 §6.3 row 31** (`refused/resume_code_mismatch`): kept as the terminal outcome when the caller asks `onRefusal: 'close'`; the default leaves the run `suspended` (§3.3 step 1). This refines K1 §7.2's `suspended → refused` edge without removing it (open question 1).
- **E2 §4.8** (a suspended trial run continues under R4's resume): yes; the trial stays `Dispatched`, and its resume is M2 like any run.
- **U4 §3.9 and §4.4** (a restarted engine resumes runs "under R4's policy"): on store open the engine resumes every `suspended`, non-parked run whose lease has expired or whose holder is dead, roots before children (§3.6), under `pinned`.
- **U4 §3.13** (run fork over the wire at C2, with R4): `ForkSpec` (§4.9) is the payload; the method binding is a C2 server question (open question 6).
- **W1 §4.8** (a child whose starter failed after its header): §3.6 item 5.
- **R1 "What I did not examine"** deferred two reads to R4: LangGraph's `get_delta_channel_history` savers and Restate's SDK-side journal-mismatch detection. Neither is needed for the design: R1 F9 already gives the snapshot defaults the spike compared against, and R1 F4 gives Restate's replay rule; both stay unread (§ What I did not examine).

## 9. Routed findings: dispositions

| Finding | Disposition | Where | Proposed superseding row |
|---|---|---|---|
| FND-R1-004 (dense position, fence, intent before dispatch, version marker read by replay; R2, R3, R4) | **resolved here; closed** (R2 and R3 are accepted and land their parts at R2 §3.3, §3.5 and R3 §3.3) | §3.4, §5.4 | `accept`, R4 part landed |
| FND-R1-009 (LangGraph docs contradict code; R4 docs-versus-code conformance) | **resolved here; closed** | §3.5 SN7; F8 | `accept` |
| FND-R2-015 (identity, no in-run branches; R4 forks, K2 rewinds, coordinator annotation) | **resolved here for R4's part**; K2's part is landed at K2 §6.6; the coordinator's REQ-RUN-112 annotation remains | §4.2–§4.4 | `open`, R4 and K2 parts landed |
| FND-K2-010 (lineage-monotonic handles; K3, R4) | **resolved here for R4's part**; **routed onward** for K3's: K3 §4.8 rule 6 makes `out:<n>` monotonic per run, not per lineage, and K3 is accepted, so X1 reconciles (FND-R4-015) | §4.4 SD2 | `defer` to X1 for K3's part |
| FND-R3-002 (effect classes; X1 vocabulary, R4 replay rule per class) | **resolved here for R4's part**; X1 remains | §5.3 | `defer` to X1 |
| FND-R3-011 (pi-durable readout; P3 annotation, R4 task-level parking) | **resolved here for R4's part**; the P3 annotation remains the coordinator's | §3.3 step 4; F12 | `open`, R4 part landed |
| FND-R3-015 (model calls recover as observe; X3 ruling, R4 replay) | **resolved here for R4's part**; X3 remains | §5.5 | `defer` to X3 |
| FND-W1-001 (children are durable runs linked both ways; X1 kinds, R4 re-attach) | **resolved here for R4's part**; X1 remains | §3.6 | `defer` to X1 |
| FND-W1-004 (fork point and chunk reuse; R4 fork fold and pruning) | **resolved here; closed** (W1 lands its part at W1 §5.1) | §4.3, §4.4, §3.5 PR3 | `accept` |

Counts: nine resolved here for R4's part; three closed (`accept`); four deferred onward (X1 three times, X3 once); two kept `open` for coordinator actions; none out of scope. The rows are in the closing section's `findings.csv` block.

## 10. Observation obligation OBS-R1-004: the snapshot-cadence spike

| Obligation | Required evidence (register) | What R4 obtained | Disposition |
|---|---|---|---|
| OBS-R1-004 — which snapshot cadence keeps resume time under a stated target while keeping projection storage linear in run length? | measured-spike sheet comparing full replay against snapshot cadences K ∈ {10, 50, 1000} on a fixture run of at least 500 steps | `docs/design/R4_artifacts/spike-snapshot-cadence.md`: full replay and K ∈ {10, 50, 1000}, two state shapes, two crash positions, on runs of 500, 2,000 and 4,000 steps (5,979–47,835 events), N = 7 per cell after 2 discarded warm-ups, 414 resumes all state-equal to the full fold. Target stated: 50 ms median, 100 ms max. Full replay 32.5 / 116 / 217 ms; K = 10 2.3–2.6 ms; K = 50 5.3–6.6 ms (max 7.0); K = 1000 about 61 ms (max 88) at the worst position on long runs. Bounded snapshots kept as the latest two cost 40–133 KB per run (0.6–1.9 % of event bytes); keeping all is superlinear (F6, F7) | **Satisfied** (superseding row). REQ-RUN-113's cadence default becomes REQ-RUN-412 (K = 50, bounded, keep 2, C1). Re-measurement on the real fold, Linux and Postgres is a new obligation for L7 (OBS-R4-002). |

## 11. Theses touched

| Thesis | Verdict from R4 | Why |
|---|---|---|
| T1 one logical ledger | **supports** | Resume, inspect, verify, fork and counterfactual all read one fenced record; snapshots and seeds are disposable projections validated against it (F6, F7); forks reference their source instead of copying it (F2) |
| T2 enforced safety by default | **supports** | Recovery re-dispatches pass the decision point; forks get their own authority and a jail by default; no replay mode runs an external effect; inherited effects are never re-executed (§4.6, §5.3) |
| T3 harness as an experimental factor | **supports, conditionally** | Verify makes strategy changes testable on recorded runs without spend; counterfactual forks make mid-run factors testable, with a narrower estimand that must be labelled (F15) |
| T4 hosted participants | **weakens (replay)** | A boxed participant supports inspect, resume by handle and head forks only; verify and gated counterfactuals are impossible (F14); ACP fork is unstable and head-only (F3) |
| T7 library of parts | **supports** | A hand-rolled loop adopts resume, inspect, diff and forks with `ledger` (and `effects`) and its own fold (§3.9, §4.9, §5.8) |
| T8 integration as moat | **neutral** | Each mechanism has precedent (F1, F2); the combination of a fenced effect record, class-aware replay, jailed forks and erasure-aware refusals is new but not shown to be valued here |
| T9 TS-first for systems layers | **supports for this layer** | The spike ran on `node:sqlite` and `node:` built-ins with no dependency, resuming a 47,835-event run in 6.6 ms with K = 50 (F6) |
| T10 small live core first | **supports** | C0 needs only M0 and M2 with full replay and parking; snapshots, forks, verify and counterfactuals are C1 or C2 (§3.17, §5.14) |
| T5, T6 | not touched | — |

## Question coverage

| # | Unit question, deliverable, acceptance item or routed input (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | How do crash recovery and resume work from the ledger? | §3 (procedure, code check, snapshots, pruning, tree and hosted resume); F1, F6, F7, F12, F16 | answered (fixture level for snapshots; the procedure composes accepted, measured rules) |
| 2 | How do fork-at-event and session trees work (pi, Cloudflare, ACP `session/fork`), and how do replays treat nondeterminism? | §4 (boundaries, seeds, inherited effects, world binding, authority, session-tree map), §5.3, §5.5, §5.6, §7; F2, F3, F4, F5, F9, F11 | answered |
| 3 | What time-travel and counterfactual-replay facilities serve debugging and experiments (with T2, E2)? | §6 (viewer action map, `CounterfactualSpec`, trials, estimand, walkthroughs); F15 | answered (designed; M4b and workspace reconstruction are C2 and unexercised) |
| D | Design note with recovery, fork and replay semantics and an ACP mapping | §3–§7 | delivered |
| A | Replay modes are enumerated with their determinism guarantees | §5.2 (seven rows × served, recomputed or re-executed, allowed effects, guaranteed identical, divergence or refusal, erasure, tier), §5.3 (per class), §5.4 (divergence types) | answered |
| OL-009 | Include durable execution | §3, §5 | answered for R4's share (R5, R6 continue) |
| OL-030 | One logical ledger serving durability, tracing, audit, replay and evals | §5.2 (every mode reads the one record), §3.5 (snapshots as projections), §6 | answered for replay |
| OL-112 | Delivery semantics (lease fencing, heartbeats, keys, checkpoint before side effect, cancellation per wave) | §3.3 (recovery order, crash loops), §4.4 IE1–IE2 (keys and inherited effects in forks), §5.3 | answered for R4's share (R3 carries the rest) |
| OL-115 | Off-context artefacts use explicit, durable, resume-safe handles | §3.5 SN1, §4.4 SD2 (handle tables survive resume and fork); FND-R4-015 (K3 conflict routed) | answered for R4's share; one cross-note conflict routed to X1 |
| R1 OQ2 / A3 OQ5 | Model calls as effects | §8.1, §5.5; F11 | answered (X3's ceiling ruling outstanding) |
| R3 OQ5 | Keys in forks, per-class replay, task-level parking, code-mode order, forks after in-doubt effects | §8.2 | answered |
| K2 OQ1 | Fork folding, cross-scope forks, pruning, fork positions | §8.3 | answered |
| R2 OQ4 | Snapshot cadence, pruned-prefix anchors, fork header position | §8.4 | answered |
| W1 OQ3 | Tree resume order, fork-child folding, pruning, `forkOf` | §8.5 | answered |
| Q-48 | Erasure and replay | §5.7; F10 | answered |
| OBS-R1-004 | Snapshot cadence spike | §10; F6, F7; sheet | satisfied |
| Routed findings | Nine rows | §9 | dispositioned |

## What I did not examine

- **Temporal's and Restate's replay and versioning documentation** at their manifest pins, and Restate's SDK-side journal-mismatch detection (R1 deferred the latter to R4). Not read: the claims here rest on R1 F1 and F4, which read the code. Disposition: deferred to R6 (engine adapters map onto §5's modes).
- **LangGraph's `get_delta_channel_history` saver implementations** (R1 deferred them to R4). Not read: R1 F9 already gives the snapshot defaults compared in the spike. Disposition: out of scope (the cadence question is answered by measurement).
- **The real kernel fold, Linux, Postgres, cold caches, multi-turn and idle runs** in the snapshot spike. Disposition: observation obligation **OBS-R4-002** (L7).
- **Shipped ACP agents' support for `session/load`, `session/resume` and the unstable `session/fork`.** Disposition: observation obligation **OBS-R4-003** (H2).
- **Codex `thread/resume` and `thread/fork`, and the Claude Agent SDK's `forkSession`, exercised.** Disposition: deferred to H3 through the existing obligation OBS-H1-005 (which already covers Codex `thread/resume`).
- **A verify-mode implementation, the gated counterfactual mode and workspace reconstruction (WB2).** Designed, not built. Disposition: deferred to L7 (verify fixtures and corpus) and S2 (snapshots and write logs); M4b is C2.
- **The cost saving of same-prefix counterfactual arms and served calls.** Not measured (it needs paid calls). Disposition: observation obligation **OBS-R4-001** (E4).
- **The concurrently accepted credentials and egress note (S4).** Not read; nothing here depends on it beyond what S3 and R2 already state about key custody. Disposition: out of scope.
- **Legal sufficiency of erasure for forks and replays.** Disposition: deferred to L6 (R2 open question 2 already holds it).

## Open questions

No operator ruling is required, so no §Q row is proposed. Every question names a unit that has not been accepted; follow-ups on accepted notes go to their downstream owners.

1. **X3: reconciliations with accepted notes.** (a) K1 §7.2's `suspended → refused` edge: R4 keeps it for `onRefusal: 'close'` and defaults to leaving a refused resume `suspended` (§3.3 step 1; FND-R4-018). (b) Placement of K1 REQ-KRN-109's refold check (C1) as the live form of the verify mode (§5.4). (c) The model-call effect ceiling field (R3 open question 9), which RM3 and RM5 consume.
2. **S7: the `replay@1` preset and the unpark action.** The preset's exact grants (§4.6 FA3), the approval route for time-travel forks outside experiments, and the UX and audit of `unpark` and of parked-run alerts.
3. **X1 (types in `contracts`): vocabulary and registry.** Register `ledger.run.parked`, `ledger.run.unparked` and `effects.replay.diverged`; the added fields on `ledger.run.resumed` and `model.call.failed` (`reason: 'driver_stop'`, `providerEffects`); `RunHeader.fork` (`ForkBinding`, §4.9); `heniochos/replay-mode@1` and `heniochos/replay-report@1`; `servedFrom` on served items. Reconcile K3 §4.8 rule 6 (`out:<n>` monotonic per run) with K2 H4 (monotonic per lineage) (FND-R4-015), and K2's `HandleBinding.label` example (`"shell pnpm test"`) with R2 REQ-RUN-210 and REQ-RUN-223, which class command lines as captured content (FND-R4-016).
4. **X1 and E4: counterfactual trials in E2's design.** A `counterfactual` factor kind and the prefix identity `{ source, forkOf, sourceHeadHash, changeDigest }` in `CellKeyInputs` (E2 §3.3; CF3), with the estimand label (CF4).
5. **T3: served calls.** The cost basis `served` (zero spend, `provenance` kept) for M4b's served model calls, and their counting as steps (K1 §5.5 rule 3) (CF5).
6. **X3: run fork over the wire and offline forks.** The C2 server method for `ForkSpec` (U4 §3.13, accepted) and whether a laptop run synced to a team server (S-h) may be forked on the server while the laptop holds its fence (forks never write the source, so R4 sees no conflict).
7. **H2: Heniochos as an ACP agent.** Adopt §7.3 (load as an inspect stream, resume as attach, fork at the latest boundary, session ids), and run OBS-R4-003.
8. **L6: erasure with live runs.** `erase(scope)` should cancel the scope's live and suspended runs before destroying keys, because no mode can resume them afterwards (§5.2 row M2); confirm, and confirm legal sufficiency for forks and replays.
9. **L7: conformance.** Build AC-R4-1 … AC-R4-25 into the `effects` replay kit, the verify corpus (REQ-RUN-445), the snapshot checks on the real fold (OBS-R4-002), and the mode-table fixtures (AC-R4-14, AC-R4-15).
10. **T2: the viewer.** Bind every viewer action to §6.1's operation and mode (AC-R4-18), and design the diff view on ordinal alignment.
11. **E4: bundles.** Carry the `ReplayReport` as the bundle's deterministic-shell check, the prefix identity of counterfactual trials, and run OBS-R4-001.
12. **S2: workspace bindings.** `copy-at-head` (copy-on-write or worktree) and `snapshot` with re-application of recorded idempotent effects (WB2), and the per-run write log that would let `shell` effects be re-applied.
13. **H3: hosted fidelity for replay.** Grade resume and head-fork support per participant in the fidelity record (F14), with OBS-H1-005's Codex `thread/resume` leg.
14. **R5: wake-ups.** Wake suspended runs into `resume` (§3.3), skip parked runs, and keep roots before children (§3.6).
15. **X2: scenarios.** Walk S-a (crash with an irreversible effect) through §3.3, S-b (fork and replay with nondeterministic tools) through §4 and §5.2–§5.3, and S-g (schema migration with live runs) through §3.4.
16. **X4: tiers and live legs.** Confirm the C0 trim (M0 and M2 with full replay, the pinned check, parking; no snapshots), place AC-R4-8 in round 1's live plan and AC-R4-22 in C1's.
17. **I1: counterfactual verdicts.** Treat `estimand: 'continuation-given-prefix'` verdicts as non-promotable for whole-run claims (CF4).
18. **E5: cross-scope forks.** Copy and re-encrypt with provenance for forks into dataset or experiment scopes (WB6), at C2.
19. **L5: operations.** Listing and alerting for parked and suspended runs, and the engine-start resume sweep (§8.6) in deployed topologies.

## Spec requirements emitted

Proposed, within REQ-RUN-400 … REQ-RUN-499. The ids used are 400–415, 420–432, 440–452, 460–468, 480–487 and 490, 60 in all; the gaps are deliberate (recovery 400–415, fork 420–432, replay 440–452, time travel and counterfactual 460–468, ACP 480–484, erasure 485–487, docs 490), and 416–419, 433–439, 453–459, 469–479, 488–489 and 491–499 are unused.

**Recovery and resume (§3)**
- REQ-RUN-400 — Resume rebuilds a run's state only from the ledger, in one ordered procedure: fold from a valid snapshot or position 1 (verifying chain links from its anchor), admit, take over the fence, fence compute, apply the crash-loop guard, recover effects by their recorded plans, reconstruct cut-off model calls, re-validate approvals and permits, refold the context view, resume children, then hand the state to the participant; nothing becomes visible before the resumed run's first new commit. · fixture-verified · C0 · F5, F16
- REQ-RUN-401 — A refused resume returns a typed `ResumeRefusal` (`closed`, `held`, `parked`, `schema_version_unsupported`, `resume_code_mismatch`, `history_unavailable`) and appends nothing; only with `onRefusal: 'close'` does it take the fence and end the run with the refusal as its terminal outcome. · fixture-verified · C0 · F1
- REQ-RUN-402 — `ledger.run.resumed` records the snapshot used, the code check and its result, and the number of resumes since the last progress fact. · fixture-verified · C0 · F1, F12
- REQ-RUN-403 — A model call requested without a terminal record at resume receives a reconstructed `model.call.failed { class: 'aborted', reason: 'driver_stop' }` before any further request; it is re-sent only by the retry policy and only when its effect ceiling is at most `observe`, and otherwise carries `providerEffects: 'may_have_run'` and reaches the strategy as a typed observation. · fixture-verified · C0 · F11
- REQ-RUN-404 — By default a run resumes only on the code it was recorded with: the resolved plan digest and strategy binding (or a hand-rolled loop's declared code identity, or a hosted participant's declared package version) must equal the recorded ones. · fixture-verified · C0 · F1
- REQ-RUN-405 — An opt-in `replay-checked` resume admits different code only when the verify mode over the whole run reports no divergence, and records the report's digest on `ledger.run.resumed`; otherwise the migration path is a re-plan fork, which leaves the source run intact. · fixture-verified · C1 · F1
- REQ-RUN-406 — A run that has been resumed `maxResumesWithoutProgress` times (default 5) since its last progress fact (a closed step, a definite settle, a closed turn or a new input) is parked with `ledger.run.parked`; automatic resumers skip it, and only a recorded `unpark` by a principal or operator, or a cancel, moves it on. · fixture-verified · C0 · F12
- REQ-RUN-407 — A run tree resumes root first: live children are re-attached, suspended children are resumed under their own fences (each before its own children; siblings may run in parallel), parked children stay parked, and a parent that does not continue leaves its suspended children unresumed and, if cancelled or refused, cancels them bottom-up. · fixture-verified · C1 · F16
- REQ-RUN-408 — A child whose starter failed after its header committed is resumed through the starter its child binding records, or cancelled with `failed/_child_start_failed` when that starter is unavailable. · fixture-verified · C1 · F16
- REQ-RUN-409 — A hosted run resumes by relaunching the participant in its box, checking its version, and reattaching by foreign handle, preferring a resume that does not replay history; reported intents without a settle become `unknown` with `participant_crashed`; a participant that cannot be reattached ends `failed/_participant_crashed`. · fixture-verified · C1 · F14
- REQ-RUN-410 — A P-replay snapshot holds only the bounded fold (status, identities, ordinals, counters, open and unresolved effects, the pending call, pending approvals, the handle table, the epoch, the current epoch's transcript items, the last request's chunk list, live children) and never captured content. · fixture-verified · C1 · F6, F10
- REQ-RUN-411 — Each snapshot records its run, position, anchor hash, format, fold implementation digest, state digest and size, and is used only if all four checks (format readable, implementation equal, anchor equal to the stored event hash, state digest) pass; otherwise an older snapshot or position 1 is used. · fixture-verified · C1 · F7
- REQ-RUN-412 — The P-replay projector writes a snapshot after every 50th step and at every idle and suspension point, asynchronously and without `fsync`, and keeps the latest two per run plus pinned fork seeds and pruning bases; C0 ships no snapshots and resumes by full replay. · fixture-verified · C1 · F6
- REQ-RUN-413 — The snapshot format id and the fold implementation digest are declared once in code and recorded on every snapshot; the part's docs page is generated from them, and the conformance kit fails when the page and the constants disagree. · engineered · C1 · F8
- REQ-RUN-414 — Only a closed run's prefix may be pruned, and only through a pinned base snapshot and a system-stream `ledger.retention.applied` record carrying the anchor, written before any row is deleted; pruning is refused while a dependent fork lacks a seed; positions at or before the anchor answer `history_unavailable`; a live long run rolls over to a successor instead. · fixture-verified · C1 · F6, F7
- REQ-RUN-415 — C0 live acceptance for recovery: a reference-agent run killed with SIGKILL mid-step resumes from the ledger and ends with exactly one terminal outcome (with REQ-RUN-344). · live-executed · C0 · F5

**Fork, lineage and session trees (§4)**
- REQ-RUN-420 — A fork is a new run whose `ledger.run.created` carries `forkOf` (exclusive) and a fork binding (purpose, changes and their digest, world binding, seed, source head at fork time, detached effects, prefix identity); the source run is never written. · fixture-verified · C1 · F2
- REQ-RUN-421 — `forkOf` names a boundary event (`ledger.turn.opened`, `ledger.step.opened`, `ledger.run.idle` or the terminal lifecycle event) that, except for the terminal event, opens its commit group; any other position is refused `fork_point_not_boundary`. · fixture-verified · C1 · F2, F11
- REQ-RUN-422 — A fork point whose prefix holds a dispatched-but-unsettled effect, an unterminated model call or a pending approval is refused `fork_point_open`, unless the request detaches them: a detached effect is `inherited_unknown` and a detached approval `abandoned { source_owned }` in the fork, never re-executed or settled there. · fixture-verified · C1 · F9
- REQ-RUN-423 — A fork starts from a pinned seed snapshot of its source's fold at the fork point, anchored to the source and carrying the handle table and high-water marks, the epoch, the manifest digest and the last request's chunk list; it folds only its own events after the seed, and rebuilds a missing seed from the source's prefix. · fixture-verified · C1 · F2, F6
- REQ-RUN-424 — Effects inherited from the prefix are served, never re-executed or settled by the fork, and keep their keys; the fork's new effects take keys from its own run id; inherited `unknown` effects stay unresolved, and a repeat in the fork carries a cross-run `repeatOf`. · fixture-verified · C1 · F9
- REQ-RUN-425 — The first request of a fork from a step boundary reuses the source's recorded chunks by reference and equals the source's request at that point; a mismatch is recorded and does not stop the fork. · fixture-verified · C1 · F11
- REQ-RUN-426 — Every fork declares a world binding; `shared` and `copy-at-head` are refused `workspace_unreconstructable` when the source settled a workspace effect after the fork point; `as-is` requires acknowledgement and marks the fork dirty; preparing the workspace is the fork's first decided, idempotent effect. · fixture-verified · C1 · F9
- REQ-RUN-427 — Time-travel, counterfactual and rewind forks run under the `replay@1` preset by default: no effect above `observe` with an external boundary, workspace writes only in the fork's own copy, model egress only to the bound endpoints, and no request enabling provider-executed tools above `observe`. · fixture-verified · C1 · F9, F11
- REQ-RUN-428 — A `snapshot` world binding restores a workspace snapshot taken at or before the fork point and re-applies the recorded idempotent workspace effects in between, checking their preconditions and post-digests, and is refused when any other workspace effect lies in that interval. · fixture-verified · C2 · F9
- REQ-RUN-429 — A fork's effects are decided by the fork's own authority: approval answers and run-scoped grants of the source never authorise them, standing grants apply through policy, and fork children receive W1's derivation. · fixture-verified · C1 · F13
- REQ-RUN-430 — The lineage projection exposes fork edges (`forks`, `ancestors`, `conversationTree`); session-tree operations map onto forks, rollovers and inspect, and no ledger fact records an "active leaf". · fixture-verified · C1 · F2
- REQ-RUN-431 — A fork stays in its source's conversation scope; a fork into another scope must copy and re-encrypt every inherited blob it references with provenance so erasure fans out, and is refused `cross_scope_unsupported` until that is built. · fixture-verified · C1 (refusal), C2 (copy) · F10
- REQ-RUN-432 — Fork purposes are the closed set `continue`, `child`, `counterfactual`, `acp`, `rewind`, `replan`; a purpose sets defaults only, never a different mechanism. · engineered · C1 · F2

**Replay modes and the determinism boundary (§5)**
- REQ-RUN-440 — The replay part publishes `heniochos/replay-mode@1` (`inspect`, `verify`, `resume`, `fork`, `counterfactual`, `counterfactual-gated`) with, for each mode, what is served, what is recomputed or re-executed, which effect classes may run, what is guaranteed identical and its typed divergence or refusal, as in §5.2, including the hosted row. · fixture-verified · C0 (inspect, resume), C1, C2 (gated) · F4, F5
- REQ-RUN-441 — Inside a recorded run no replay re-executes anything against the world except R3's in-doubt recovery during resume; every other re-execution happens in a new run. · fixture-verified · C0 · F4
- REQ-RUN-442 — `inspect` returns the projected state, transcript, handles, effects and budget at any position, reads the same on every call with the same fold implementation, verifies the chain, appends nothing, and renders unavailable content as typed placeholders. · fixture-verified · C0 (state at a position), C1 (timeline, diff) · F6
- REQ-RUN-443 — `verify` drives a participant's deterministic shell over the recorded inputs, compares every directive, request digest, effect intent, decision and nested code-mode call with the record, dispatches nothing, appends nothing, and returns a `ReplayReport`. · fixture-verified · C1 · F5
- REQ-RUN-444 — A divergence is one of the typed `ReplayDivergence` kinds with its position; in a live run the first divergence ends it `failed/nondeterminism` with the divergence as detail. · fixture-verified · C1 · F1, F5
- REQ-RUN-445 — The replay conformance kit runs `verify` over record/replay fixtures and over a corpus of recorded runs on every upgrade of a part inside the deterministic shell, and reports components that read unrecorded inputs. · fixture-verified · C1 · F5
- REQ-RUN-446 — Components inside the deterministic shell consume only the recorded inputs of §5.6 (no wall-clock reads, unseeded randomness, unrecorded files or network calls), and strategies reduce facts in position order. · engineered · C0 · F5
- REQ-RUN-447 — Inside its own lineage a recorded model response is served in every mode and never re-sent; the model is called again for a recorded step only in a fork, as a new call in the new run. · fixture-verified · C0 · F11
- REQ-RUN-448 — `verify` compares each recomputed request's manifest digest with the recorded one and reports the first differing chunk; a fork's first request reuses reasoning continuation data byte for byte, and refuses when a needed chunk is erased, redacted or expired unless re-rendering is requested and recorded. · fixture-verified · C1 · F11
- REQ-RUN-449 — Served model calls are served with their reported provider-executed effects; in gated counterfactual replay a source call is served only while the recomputed request digest matches the source's at the same step, purpose and attempt. · fixture-verified · C1 (served provider effects), C2 (gated) · F11
- REQ-RUN-450 — Hosted runs support inspect over their recorded facts, resume by foreign handle and forks only at the participant's head through its own fork operation; `verify` and gated counterfactuals are refused `participant_opaque` and historical forks `participant_fork_at_head_only`. · fixture-verified · C1 · F14
- REQ-RUN-451 — The per-class replay rule of §5.3 is normative for every mode; in particular no replay mode runs an `irreversible` effect with an external boundary. · fixture-verified · C1 · F9, F13
- REQ-RUN-452 — In gated counterfactual replay, served items carry `servedFrom` and `mediation: 'reconstructed'`, and the switch to live is recorded as `effects.replay.diverged` with its cause. · fixture-verified · C2 · F11

**Time travel and counterfactual replay (§6)**
- REQ-RUN-460 — Every viewer action of §6.1 calls the listed operation in the listed mode, so that every fork or replay started from the viewer is one of the published modes. · engineered · C1 · F2, F6
- REQ-RUN-461 — `diff` aligns two positions by run-local turn, step or effect ordinals, which a fork continues from its seed; unrelated runs align by step ordinal and the result says so. · fixture-verified · C1 · F2
- REQ-RUN-462 — A counterfactual declares its changes (model, overlay, input edit, tool-result substitution, context edit); a change that would alter bytes before the fork point is refused `factor_alters_prefix` unless re-rendering is requested and recorded as `prefixIdentity: 'rerendered'`. · fixture-verified · C1 · F15
- REQ-RUN-463 — A tool-result substitution is recorded as a `context.edit.recorded { op: 'replace', reason: '_counterfactual' }` in the fork's first group and changes nothing in the world. · fixture-verified · C1 · F15
- REQ-RUN-464 — Gated counterfactual replay serves the source's continuation while recomputed requests and intents match at the same ordinals, re-executes workspace-bounded effects in the fork's copy and compares them, and switches to live at the first mismatch. · fixture-verified · C2 · F11, F15
- REQ-RUN-465 — A counterfactual trial is a top-level fork run with the trial's correlate keys and `forkOf`, and records its prefix identity (source, fork position, source head hash, change digest) for the experiment's cell key. · fixture-verified · C1 · F15
- REQ-RUN-466 — Verdicts from same-prefix counterfactual trials carry `estimand: 'continuation-given-prefix'`; their source runs and boundaries are sampled as cases and their continuations replicated. · engineered · C1 · F15
- REQ-RUN-467 — After the fork point, approvals in counterfactual trials follow the experiment's approval mode; served model calls count as steps at zero spend with a recorded `served` cost basis. · fixture-verified · C1 (approvals), C2 (served calls) · F13, F15
- REQ-RUN-468 — C1 live acceptance for counterfactual replay: N same-prefix trials on a real model complete with every arm's first request equal to the source's. · live-executed · C1 · F15

**ACP mapping (§7)**
- REQ-RUN-480 — ACP adapters prefer v1, accept no older revision, negotiate v2 only behind `acp.v2` and `session/fork` only behind `acp.unstable.sessionFork` with the peer's capability, refuse with a typed reason when there is no overlap or the method is not advertised, and record the negotiated revision and capabilities. · fixture-verified · C1 · F3
- REQ-RUN-481 — Hosting an ACP agent, Heniochos resumes by `session/resume` when advertised, else `session/load`, else ends `failed/_participant_crashed`; history replayed by `session/load` is not recorded again as new reported events; v2's resume state snapshot is recorded as a reported state. · fixture-verified · C1 · F3, F14
- REQ-RUN-482 — Hosting an ACP agent, Heniochos forks it only at its head with `session/fork`, mapping `cwd` to the fork's world binding and changed MCP servers to a recorded prefix refresh, and refuses historical forks `participant_fork_at_head_only`. · fixture-verified · C1 · F3
- REQ-RUN-483 — As an ACP agent, Heniochos answers `session/load` (and v2 `session/resume { replayFrom: { type: 'start' } }`) by streaming the run's lineage transcript, with typed placeholders for unavailable content, then attaches; answers `session/resume` by attaching without replay; rejects an unknown cursor type with `-32602`; and derives the current state from the fold. · fixture-verified · C1 · F3, F10
- REQ-RUN-484 — As an ACP agent, Heniochos answers `session/fork` with a fork at the run's latest boundary and a new session id; a session's id is its first run's id and survives rollovers. · fixture-verified · C1 · F3

**Erasure (§5.7)**
- REQ-RUN-485 — After its scope is erased a run refuses `verify`, `resume`, `fork` and `counterfactual` with `content_erased` (scope, erasure event, first needed event, available modes), while metadata-only `inspect` still returns lifecycle, structure, usage, cost, effect outcomes, decisions, budgets and chain verification. · fixture-verified · C1 · F10
- REQ-RUN-486 — A redacted or expired item stops `verify` with a typed refusal at its position, and a fork past it is allowed only with re-rendering, recorded as `prefixIdentity: 'redacted'`. · fixture-verified · C1 · F10, F11
- REQ-RUN-487 — No replay mode stores plaintext outside the content store, snapshots and seeds hold no content, and forks share their source's erasure scope, so one erasure covers a run and its forks. · fixture-verified · C0 · F10

**Documentation**
- REQ-RUN-490 — The replay part publishes its docs page with the replay-mode table, the per-class table and the adoption examples, generated from the code constants. · public · C1 · F8

## Proposed register entries

CSV fragments for the coordinator to merge. Header rows match the register files.

### sources.csv

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-R4-001,docs/design/R4_artifacts/spike-snapshot-cadence.md,R4 spike snapshot-cadence measurement sheet,Heniochos R4,2026-10-26T04:06:43Z,spikes/R4-snapshot-cadence (uncommitted WIP); raw output sha256 ec94b1467c111b2fbeeb802a9b98245e5c4ab72f61237795aeaf3f065fc61337,measured-spike,"One macOS host (Apple M3 Pro, macOS 14.4), Node v26.12.0 with SQLite 3.54.0, warm page cache; synthetic one-turn coding runs of 500, 2,000 and 4,000 steps; compact fold; N=7 per cell after 2 warm-ups"
```

### findings.csv

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-R4-001,R4,major,"Resume is one ordered procedure over the ledger: fold from a valid snapshot or position 1, admit (typed refusals), take over, fence compute, crash-loop guard, effect recovery by recorded plans, reconstructed failure for a cut-off model call, approval re-validation, context refold, children, then the kernel",open,"F1, F5, F12, F16 (derivation over R3 §5-§6, K1 §3.8, S3 §4.7, K2 §6.5, W1 §3.8)","L7 (resume kit AC-R4-1, AC-R4-2, AC-R4-8); X1 (resumed payload fields); X2 (scenario S-a)",docs/design/R4_recovery_fork_replay.md#33-the-resume-procedure
FND-R4-002,R4,major,"Resume is pinned to the recorded plan digest and strategy binding by default; a replay-checked resume admits new code only when verify finds no divergence; the migration path is a re-plan fork",open,"F1 (Temporal, Restate, DBOS, Vercel Workflow, Cloudflare, Agents JS via R1, P6, P7)","X3 (K1 §7.2 refinement); L7 (AC-R4-3); X2 (scenario S-g)",docs/design/R4_recovery_fork_replay.md#34-resume-on-different-code-pinned-replay-checked-or-re-planned
FND-R4-003,R4,major,"Snapshot cadence default: bounded P-replay snapshots every 50 steps and at idle and suspension, keep the latest two plus pinned seeds and bases; C0 ships none. Measured: full replay 32.5/116/217 ms at 500/2,000/4,000 steps; K=50 worst case 5.3-6.6 ms; K=1000 about 61 ms; keep-all storage superlinear",open,"F6 (measured-spike, N=7 per cell, 414 resumes state-equal to the full fold)","L7 (OBS-R4-002 on the real fold, Linux, Postgres); X4 (C1 placement)",docs/design/R4_artifacts/spike-snapshot-cadence.md
FND-R4-004,R4,minor,"Snapshots are validated by format, fold implementation digest, anchor hash and state digest, and the format id is declared once in code with generated docs; a stale or foreign snapshot is rejected and the resumed state is unchanged",open,"F7 (measured-spike mechanism checks); F8 (LangGraph docs-vs-code via R1 F8; Agents JS accept-list via P6 F7)",L7 (AC-R4-4; docs-vs-constant check),docs/design/R4_recovery_fork_replay.md#f7
FND-R4-005,R4,major,"Run-level crash-loop parking: five resumes without a progress fact park the run; automatic resumers skip it; only a recorded unpark or a cancel moves it on",open,"F12 (pi-durable v1.4.0 via R3 F11; Cloudflare via P7 F3; DBOS via R1 F7)","X1 (ledger.run.parked and unparked kinds); S7 (unpark UX); L5 (alerting)",docs/design/R4_recovery_fork_replay.md#f12
FND-R4-006,R4,major,"Fork contract: a new run with forkOf at a boundary (turn opened, step opened, idle, terminal) that opens its commit group, a quiescent prefix unless open items are detached as inherited_unknown, a pinned seed snapshot, and inherited effects served and never re-executed",open,"F2 (pi and Cloudflare code at pins; Codex, Temporal, Restate, DBOS, LangGraph via R1; Claude SDK via P6); F9","X1 (RunHeader.fork type); L7 (AC-R4-9 to AC-R4-11)",docs/design/R4_recovery_fork_replay.md#43-fork-boundaries-answers-r2-open-question-4-third-item-and-k2-open-question-1-fourth-item
FND-R4-007,R4,major,"A ledger fork forks the record, not the world: every fork declares a world binding, historical forks are refused when the workspace cannot be reconstructed, and time-travel and counterfactual forks run under a replay@1 jail that denies external effects above observe",open,"F9 (derivation over R3 §4.4, §4.7, F12; K2 §6.6 E3; W1 FK4; S3 §4.5)","S7 (replay@1 preset); S2 (copy-at-head and snapshot bindings); L7 (AC-R4-12)",docs/design/R4_recovery_fork_replay.md#45-world-binding
FND-R4-008,R4,major,"Replay modes enumerated with determinism guarantees: inspect, verify, resume, fork, counterfactual, counterfactual-gated and the hosted row, each with what is served, recomputed or re-executed, which classes may run, what is identical and the typed divergence; a per-class rule covers every mode",open,"F4, F5, F11, F13, F14 (derivation over accepted notes)","T2 (viewer binds to the modes); E4 (bundles); L7 (AC-R4-14, AC-R4-15); X1 (heniochos/replay-mode@1)",docs/design/R4_recovery_fork_replay.md#52-the-replay-modes-and-their-determinism-guarantees-acceptance
FND-R4-009,R4,major,"Verify recomputes a native participant's deterministic shell over recorded inputs and reports the first divergence as a typed ReplayDivergence; it is sound only because every input crossing the shell is a recorded fact before consumption, which hosted participants cannot offer",open,"F5 (derivation over K1 §3.3, §4.9, REQ-KRN-109; S3 §4.4; K3 §8.4; K2 REQ-KRN-502; R2 §3.5; W1 F12)","L7 (verify corpus, AC-R4-16); X3 (REQ-KRN-109 placement)",docs/design/R4_recovery_fork_replay.md#54-the-verify-mode
FND-R4-010,R4,minor,"Model calls stay outside the effect family; replay serves them by position and checks their request digest, resume reconstructs a terminal record for a cut-off call and re-sends only below the effect ceiling, and only a fork calls the model again for a recorded step",open,"F11 (derivation over R3 F15, K1 §3.8, K4 §3.14 and §8, R2 REQ-RUN-218, K2 F8)","X3 (effect ceiling ruling); X1 (model.call.failed reason and providerEffects fields)",docs/design/R4_recovery_fork_replay.md#55-model-calls-on-replay-answers-a3-open-question-5-and-r1-open-question-2-r4s-half
FND-R4-011,R4,major,"After crypto-erasure only metadata-only inspect remains; verify, resume, fork and counterfactual refuse content_erased with the scope, the erasure event and the first needed event, and redaction stops verify at the item",open,"F10 (derivation over R2 F13 measured metadata fold after erasure, R2 §4.3-§4.5, K2 H8, Q-48)","L6 (erasure cancels live runs first); L7 (AC-R4-17)",docs/design/R4_recovery_fork_replay.md#57-replay-under-erasure-q-48
FND-R4-012,R4,minor,"Hosted participants support inspect, resume by foreign handle and forks only at their head; verify and gated counterfactuals are impossible (participant_opaque)",open,"F14 (H1 §3.3, §4.1-§4.3, REQ-HST-105; P6 F31; R1 F19)",H3 (fidelity grades for resume and fork); H2,docs/design/R4_recovery_fork_replay.md#f14
FND-R4-013,R4,minor,"ACP at PIN-087: v1 session/load must replay the conversation and session/resume must not; session/fork is unstable in v1 and v2 and has no position; v2 drops session/load for session/resume with replayFrom and rejects unknown cursors with -32602",open,"F3 (specification at agentclientprotocol/agent-client-protocol@e2d83349bc9e)","H2 (agent role, §7.3; OBS-R4-003); X5 (re-check on the first non-alpha v2 tag or a stable fork)",docs/design/R4_recovery_fork_replay.md#f3
FND-R4-014,R4,minor,"Same-prefix counterfactual trials remove prefix variance but narrow the estimand to the continuation given the prefix; sources and boundaries must be sampled as cases and the verdict labelled",open,"F15 (derivation over E2 F2, F3, §3.4, §6.3; W1 F6)","E4 (prefix identity in bundles; OBS-R4-001); X1 (counterfactual factor and CellKey field); I1 (estimand label)",docs/design/R4_recovery_fork_replay.md#62-counterfactual-replay-for-experiments-with-e2
FND-R4-015,R4,minor,"Cross-note conflict: K3 §4.8 rule 6 defines out:<n> handles as monotonic per run, while K2 H4 and REQ-KRN-547 require ordinals monotonic over the lineage, which forks depend on (a fork's first new spill would collide with an inherited out:<n>)",open,"K3 §4.8 rule 6 read against K2 F10, H4, REQ-KRN-547 and R4 §4.4 SD2",X1 (vocabulary convergence; the tool-system handle rule),docs/design/R4_recovery_fork_replay.md#44-seeds-folding-and-inherited-effects-answers-k2-open-question-1-first-item-w1-open-question-3-second-and-third-items
FND-R4-016,R4,minor,"Cross-note conflict: K2's HandleBinding.label example (shell pnpm test) is metadata in an event body but contains a command line, which R2 REQ-RUN-210 and REQ-RUN-223 class as captured content; such labels would survive erasure and leak into metadata-only replay",open,"K2 §6.3 HandleBinding read against R2 REQ-RUN-210, REQ-RUN-223 and R4 §5.7",X1 (handle labels as content references or tool names only),docs/design/R4_recovery_fork_replay.md#57-replay-under-erasure-q-48
FND-R4-017,R4,minor,"Prefix pruning is allowed only for closed runs, through a pinned base snapshot and a system-stream anchor record; live long runs roll over instead, because a live run's base snapshot would become load-bearing across fold-implementation changes",open,"F6, F7 (derivation over R2 §7.3, REQ-RUN-228, R1 REQ-RUN-113)",L7 (AC-R4-6); X3 (confirms with the ledger note's retention requirement),docs/design/R4_recovery_fork_replay.md#35-snapshots-pruning-and-chain-anchors
FND-R4-018,R4,minor,"A refused resume (code mismatch, unsupported version) leaves the run suspended by default and ends it with K1's refused outcome only when the caller asks onRefusal close; this refines K1 §7.2's suspended-to-refused edge",open,"F1; K1 §6.3 row 31 and §7.2",X3 (reconciliation with the loop note's run lifecycle),docs/design/R4_recovery_fork_replay.md#33-the-resume-procedure
FND-R1-004,R1,major,"Durable-execution prior art converges on a per-run dense position, a writer fence checked at append, intent-before-dispatch plus outcome-after records with idempotency or correlation keys, and a version marker read by replay",accept,"Resolved by R4 §3.4 and §5.4: resume and verify read the recorded version markers (specVersion, plan digest, strategy binding, fold implementation digest) and refuse or report a mismatch; R2 §3.3 and §3.5 land the dense position and the fence and R3 §3.3 the intent-before-dispatch records, both accepted","R2 (dense position and fence; landed at R2 §3.3, §3.5); R3 (intent before dispatch; landed at R3 §3.3); R4 part landed at R4 §3.4, §5.4",docs/design/R4_recovery_fork_replay.md#34-resume-on-different-code-pinned-replay-checked-or-re-planned
FND-R1-009,R1,info,LangGraph in-repo docs contradict code: the Python Checkpoint docstring says format v 'Currently 1' while the code writes LATEST_VERSION = 4,accept,"Resolved by R4 §3.5 SN7 and F8: the snapshot format id and fold implementation digest are code constants recorded on every snapshot, the docs page is generated from them and the conformance kit fails on disagreement (REQ-RUN-413)",R4 (docs-vs-code conformance); R4 part landed at R4 §3.5 (SN7),docs/design/R4_recovery_fork_replay.md#f8
FND-R2-015,R2,minor,"Identity: (runId, seq) with UUIDv7 run and conversation ids and run-local turn, step and effect ordinals; no in-run branches (replaces the second sentence of R1 REQ-RUN-112); provider ids never join keys",open,"R4 part resolved by R4 §4.2-§4.4: every branch is a fork into a new run with forkOf at an exclusive boundary and a pinned seed, and session trees are a projection; K2 part landed at K2 §6.6 (rewinds as context.edit.recorded); only the coordinator's REQ-RUN-112 annotation remains","R4 (forks; R4 part landed at R4 §4.3, §4.4, §4.8); K2 (rewinds as context edits; landed at K2 §6.6); coordinator (annotate REQ-RUN-112)",docs/design/R4_recovery_fork_replay.md#43-fork-boundaries-answers-r2-open-question-4-third-item-and-k2-open-question-1-fourth-item
FND-K2-010,K2,major,"Handles must be printed, durable and monotonic over the run's lineage, because forks are new runs that replay the parent's history; per-run or per-process counters collide",defer,"R4 part resolved by R4 §4.4 SD1-SD3: a fork's seed carries the handle table and high-water marks and the fork continues ordinals from them; K3's part is not covered, because K3 §4.8 rule 6 defines out:<n> as monotonic per run, so its reconciliation goes to X1 (FND-R4-015)","K2 §6; REQ-KRN-545 ... REQ-KRN-552; OL-115; K3 (via X1: K3 §4.8 rule 6 says monotonic per run); R4 part landed at R4 §4.4",docs/design/R4_recovery_fork_replay.md#44-seeds-folding-and-inherited-effects-answers-k2-open-question-1-first-item-w1-open-question-3-second-and-third-items
FND-R3-002,R3,major,"heniochos/effect-class@1 accepted unchanged (five classes); observe stays distinct from pure (record before dispatch; served on replay); idempotent requires a mode",defer,"R4 part resolved by R4 §5.3: the replay rule per class in every mode (inspect, verify, resume, fork prefix, after the fork point, gated); X1's vocabulary registration remains",X1 (vocabulary); R4 part landed at R4 §5.3,docs/design/R4_recovery_fork_replay.md#53-the-per-class-replay-rule-r4s-half-of-fnd-r3-002
FND-R3-011,R3,note,"OBS-P3-002: pi-durable still Experimental; commits atomic per store (SQLite one transaction, JSONL marker after sidecars with opt-in fsync, IndexedDB one transaction, memory synchronous); requestId dedupe holds only under its single-owner rule (no cross-process fence); crash-loop guard shipped in v1.4.0",open,"R4 part resolved by R4 §3.3 step 4: run-level crash-loop parking after five resumes without progress, derived from ledger facts, with an explicit unpark; Heniochos input deduplication needs no single-owner rule because operation ids are checked by the fence holder under fenced appends (K1 REQ-KRN-121; U4 REQ-DX-204); the P3 annotation remains the coordinator's","P3 annotation (coordinator); R4 (task-level parking; landed at R4 §3.3 step 4)",docs/design/R4_recovery_fork_replay.md#f12
FND-R3-015,R3,minor,"Model calls are not effects.effect.* records and recover as observe, except a request enabling provider-executed tools above observe, which records an effect ceiling and is not re-called after a crash mid-stream",defer,"R4 part resolved by R4 §5.5 (RM1-RM6): replay serves recorded calls by position and checks request digests, resume reconstructs a terminal record for a cut-off call and re-sends only below the ceiling, and forks re-call only as new calls in a new run; X3's ruling on the ceiling field remains",X3 (ruling on K1/K4); R4 part landed at R4 §5.5,docs/design/R4_recovery_fork_replay.md#55-model-calls-on-replay-answers-a3-open-question-5-and-r1-open-question-2-r4s-half
FND-W1-001,W1,major,Every child is a durable ledger run linked both ways (child header parent plus causes; parent spawn effect and subagents.child.*); no exemption for in-process or turn-scoped children (DeepSeek Harness exempts caller-delivered children from persistence),defer,"R4 part resolved by R4 §3.6: a run tree resumes root first, re-attaches live children, resumes suspended children under their own fences and cancels the children of a parent that does not continue; X1's event-kind registration remains",W1 §3 (REQ-ORC-100 to REQ-ORC-106); X1 (event kinds); R4 (re-attach; landed at R4 §3.6),docs/design/R4_recovery_fork_replay.md#36-resuming-a-run-tree-answers-w1-open-question-3-first-item
FND-W1-004,W1,major,"Fork point is the parent step.opened of the spawning step (exclusive); the fork reuses the parent last request chunks by reference, keeps declared tools identical and narrows grants at execution",accept,"Resolved by R4 §4.3 (FB2 and FB3 confirm forkOf = the spawning step's ledger.step.opened, exclusive, as a boundary), §4.4 (fork children fold by reference from a pinned seed) and §3.5 PR3 (pruning refused while a dependent fork lacks a seed); W1 §5.1 lands the fork rules",W1 §5.1 (REQ-ORC-110 to REQ-ORC-112); R4 (fork fold and pruning; landed at R4 §4.4 and §3.5),docs/design/R4_recovery_fork_replay.md#44-seeds-folding-and-inherited-effects-answers-k2-open-question-1-first-item-w1-open-question-3-second-and-third-items
```

### observation-obligations.csv

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-R1-004,"For long runs, which snapshot cadence keeps resume time under a stated target while keeping projection storage linear in run length on the Heniochos ledger?",R4,R4 spike,"measured-spike sheet comparing full replay against snapshot cadences K in {10, 50, 1000} on a fixture run of at least 500 steps",REQ-RUN-113 cadence default,"R4 note §10; docs/design/R4_artifacts/spike-snapshot-cadence.md (K=50 bounded keep-2 default, REQ-RUN-412)",satisfied
OBS-R4-001,"What do same-prefix counterfactual arms and gated served calls save in cost and cache reads against fresh trials, on the cheap-tier models E2 uses?",E4,C1 live round (after the counterfactual fork path exists),"measured-spike: N >= 3 trials per arm on one cheap model per provider; cache-read ratio and cost per arm with list prices and provenance; same-prefix versus fresh arms","REQ-RUN-465 cost claim (CF6); no requirement's existence",E4 note,open
OBS-R4-002,"Does the K=50 bounded snapshot cadence keep resume under 50 ms at the median on the real P-replay fold (kernel state, K2 manifest, R3 effect table) on Linux and macOS, SQLite and Postgres, with a cold page cache and multi-turn runs?",L7,When the C1 P-replay fold exists,"measured-spike sheet: N >= 5 per condition after warm-ups; runs of 500 to 4,000 steps; full replay and K in {10, 50, 1000}; cold and warm cache","REQ-RUN-412 default confirmation",L7 note,open
OBS-R4-003,"Which ACP agents advertise loadSession, sessionCapabilities.resume and the unstable session.fork at their then-current versions, and do load, resume and fork behave as ACP v1 specifies (replay on load, none on resume, a usable forked session)?",H2,H2 start,"initialize capability probe with no model call for claude-agent-acp, codex-acp and the registry's most used agents, plus one recorded load, resume and fork per agent that advertises them","REQ-RUN-481 and REQ-RUN-482 fidelity grades",H2 note,open
```

### resource-log.csv

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
R4,elapsed_minutes,48,,actual,"R4 worker wall clock from brief read 2026-10-26T03:47:11Z to closing checks 2026-10-26T04:34:57Z per docs/planning/work/R4/progress.md; spike build and measured run 48 s (2026-10-26T04:05:55Z-04:06:43Z); static reading of 17 accepted notes and three pinned repos; no web fetches; no subagents",2026-10-26T04:34:57Z
R4,inference_usd,,USD,not-measured,"R4 worker session; no paid API calls; the spike is local and model-free; host inference not metered; blank is unknown never zero",2026-10-26T04:34:57Z
```
