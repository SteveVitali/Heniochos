# P4r1 — Complete the P4 audit: Gemini CLI, Kilo CLI and Qwen Code hosting (Q-32, Q-33)

**Stream:** P · **Kind:** research
**Researched:** 2026-10-21
**Author:** P4r1 worker (completion unit for P4; fresh context)
**Ledger rows covered:** P4r1
**Allocated REQ range:** REQ-POS-700 … REQ-POS-799
**Pins:**
- `google-gemini/gemini-cli@b041de0171144b3dc7d31822196bc21761817ad0` (A2 PIN-010, `code-audit`; clone `~/heniochos-audits/google-gemini__gemini-cli`). Same pin as P4: `main`, nightly 0.66, not a release ancestor (P4 §5.1).
- `Kilo-Org/kilocode@5cc65d1212b00609f9bba7bd25780aa5e64f516d` (A2 PIN-008, `code-audit`; clone `~/heniochos-audits/Kilo-Org__kilocode`). The pin is tag `v7.8.15` (P4 §3.1).
- `QwenLM/qwen-code@82bd240ad0d31fd1d3a83dd803625118019ba35d` (A2 PIN-009, `code-audit`; clone `~/heniochos-audits/QwenLM__qwen-code`).
- `anomalyco/opencode@d898c048ae8513e333c5dc88fd3351f14be7d8fd` (A2 PIN-007, V2; clone `~/heniochos-audits/anomalyco__opencode`), read only for the Kilo comparison.
- `SteveVitali/coding-agent-harness-study@098da71c8dbdcaf43de2b9cf5724307573ec31d5` (A2 PIN-047, the 2026-08 study), cited for the Kilo V1 comparison only (§8.5). Its opencode dossier describes baseline `anomalyco/opencode@66fdd51f0d6db8e47e876721c855ea155043b74c` (A2 PIN-091).
- Packages fetched with `npm pack` into a scratch directory outside the repo (2026-10-21T01:45:43Z and 01:49:01Z), digests (`dist.shasum`, confirmed with `shasum`): `@modelcontextprotocol/sdk@1.23.0` 692fc54856bc8881c202c97bad103da44efe967f; `@modelcontextprotocol/sdk@1.31.0` 86ce85651376ae54e5df2db29b18da0eef7054d4; `@agentclientprotocol/sdk@0.16.1` 02ae13e18b6deb753c03d284d5c139fe1db6880f. Further package rows are in §3.1 and §4.1.
- Web pages: Antigravity CLI docs (Gemini CLI migration, headless mode, Zed extension) and Zed's External Agents page (stamps in F11).
- Standards rows used: MCP `2026-07-28`, ACP v1, A2A v1.0.1 (`docs/research/A2_artifacts/standards-pins.csv`), as in P4.

**Confidence overall:** medium-high. Every cited line was re-read at its pin. Nothing was built or run. Runtime claims (loop recovery, checkpoint coverage, Agent Manager isolation, daemon replay) are static readings.

## 0. Scope and method

- **Unit.** P4r1 completes the accepted P4 audit (`docs/research/P4_opencode_kilo_qwen_gemini.md`, frozen). It answers the four brief questions:
  - Gemini CLI: the slices P4 left partial or unread (loop and loop detection, edit and shell tools, persistence, hooks, ACP sessions), replacing P4's `n/a(timebox)` persistence row;
  - Kilo CLI: the inherited V1-line slices, compared with the opencode V2 pin and the 2026-08 V1 dossier, plus the Agent Manager multi-agent slice;
  - Qwen Code: the protocols and hosting surface (daemon event schema, `qwen-serve-protocol.md`, A2A handling, `managed-agent-server`);
  - Antigravity: the Gemini CLI migration documentation, for the incumbent-direction reading.
- **Gap record.** The Q-33 completeness check (`docs/planning/reviews/Q33_completeness_check.md`, P4 row) named three positioning gaps, all in scope here: Kilo multi-agent, Qwen protocols/hosting, and the Antigravity migration docs.
- **Out-of-scope slices.** P4 rows outside this brief are carried by reference with the Q-33 reading (`partial(timebox: …)` read as `partial(not read: …; deferred to <unit>)`). Each is labelled in the slice tables, with 0 minutes and 0 reads for P4r1.
- **Method.** Static reading at the A2 pins. One read-only search pass per project (the code-search helper, with the standing rules passed: read-only, confidentiality, nothing cited that was not read, compact locators only), followed by direct reads. Each project's section was written to disk before the next started (Q-32 addendum). Package artifacts were fetched only to read protocol constants. No build, test run, install or paid call.
- **Minutes and reads.** Per-slice minutes are wall-clock differences between `docs/planning/work/P4r1/progress.md` heartbeats; file-read counts are counted from the same log. Reads were fast because they were targeted; every slice stopped when its §8.3 minimum record was complete, far below the §8.4 caps.
- **Licence boundary.** Unchanged from P4: Gemini CLI and Qwen Code are Apache-2.0, Kilo is MIT. Antigravity CLI is closed source and `docs-only`.

## 1. Answers in brief

1. **Gemini CLI (§2).**
   - **Loop.** The caller drives it. `MAX_TURNS` 100 bounds only internal recursion, and top-level sessions are unbounded by default, with no token or cost budget (F1). Loop detection is a graded three-detector ladder (call-cycle hash, output repetition, an LLM judge after 30 turns): it steers once, then stops (F2).
   - **Tools.** Parallel batches of contiguous safe calls. A four-stage edit cascade, with an LLM fixer that is off by default. Shell output over 40 000 characters spills to a file. MCP SDK 1.23.0 offers revision 2025-06-18 (F3–F5).
   - **Persistence.** This replaces P4's `n/a` row. It is a JSONL transcript log with `$patch`, `$rewindTo` and `$set` records, no schema version, tool calls recorded only after completion, and a silent stop on a full disk. Checkpointing is opt-in shadow git, covering only edit calls that reach the approval prompt (F6, F7).
   - **Hooks.** 11 events. Project hooks are warned about once and then auto-trusted (F8). Extensions get diff-based consent and an HMAC over install metadata, but no publisher signing (F9).
   - **ACP.** Version 1, `loadSession` only. The client can rewrite the user's auth settings, and loop detection is reported as `max_turn_requests` (F10).
2. **Antigravity (F11).** The migration keeps the portable layer (`AGENTS.md`, `GEMINI.md`, skills, MCP) and turns extensions into plugins. The documented integration surfaces are headless stream-JSON, with no in-band approvals and soft-deny exiting 0, and an ACP agent installed from Zed's ACP Registry. This corrects P4's "no hosting route verified".
3. **Kilo CLI (§3).**
   - **V1 shape confirmed.** The inherited engine matches the 2026-08 V1 dossier: the `runLoop` with the doom-loop ask, 9 replacers with disproportionate-match refusal, LSP after edit, SQLite (now `kilo.db`), the V1 plugin API and ACP v1 with the full session set (F12–F16, §3.4).
   - **Against opencode V2.** Kilo keeps what V2 dropped (doom-loop guard, LSP, the large cascade) and lacks what V2 added: durable inbox, restart claim, retry-after cap and MCP 2026-07-28 negotiation.
   - **Kilo additions.** A malformed-call breaker, a compaction cap, `@latest` plugin resolution and import of Claude Code and Codex transcripts.
   - **Multi-agent.** The Agent Manager is model-callable worktree fan-out on one shared backend. Only the sandbox policy propagates, through a single-use in-memory token; there is no budget, and `.env` files are copied into each worktree (F17). Task subagents attenuate by deny rules, unlike V2 (F18).
4. **Qwen Code hosting surface (§4).**
   - **Contract.** A versioned daemon contract: a capabilities document, a typed event envelope, epoch-paired cursors and four resync reasons (F19).
   - **Hosting.** Qwen already **hosts Claude Code and Codex** through per-program adapters with approval relay, locally or on remote Agent Hosts (F20).
   - **A2A.** v1.0 inbound over JSON-RPC, with per-caller hashed grants and no streaming or push (F21).
   - **Control plane.** A Java multi-tenant control plane fronts a "hosted-harness" profile of `qwen serve`, and its README calls it partial (F22).
5. **Changes to P4 (§5).**
   - No P4 finding is contradicted, and no P4 requirement is withdrawn.
   - Nine rows or cells are corrected or extended (C1–C9). The OL-060 table changes in two places: Antigravity gains black-box hosting routes, and Qwen becomes a competitor in hosting as well as in harnesses.
   - 23 new requirements (REQ-POS-700 … REQ-POS-722) and 31 delta items (§6) follow.

## 2. Gemini CLI completion dossier

### 2.1 Dossier header (delta against P4 §5.1)

| Field | Value |
|---|---|
| Repo and pin | `google-gemini/gemini-cli@b041de017114`, unchanged; every claim is about unreleased `main` (P4 §5.1) |
| Entry points read | `packages/core/src/core/client.ts` (`GeminiClient.sendMessageStream`), `packages/cli/src/nonInteractiveCli.ts` (headless driver), `packages/cli/src/acp/` (ACP agent), `packages/core/src/scheduler/` (tool scheduler) |
| Built or run | No. Static reading only |
| Search pass | One code-search pass (01:43Z) returned 11 file locators; every claim below comes from direct reads |

### 2.2 Slice table

Minutes and reads come from the heartbeats in `docs/planning/work/P4r1/progress.md` (orientation and search pass 01:43:10Z–01:43:35Z, about 0.5 minutes).

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes / reads |
|---|---|---|---|---|---|---|
| loop | examined | The caller drives the tool round trip. `sendMessageStream` makes one model stream per call, and `MAX_TURNS` 100 bounds only its internal recursion (next-speaker "Please continue.", loop recovery, hook continuation). Session turns are unlimited by default, and the only token guard is a pre-send context-overflow check. Retry allows 10 attempts at 5–30 s, or 4 mid-stream. Three loop detectors; the first hit injects feedback, the second stops (F1, F2) | `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L644-L665`, `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L905-L937`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/nonInteractiveCli.ts#L313-L332`, `google-gemini/gemini-cli@b041de017114:packages/core/src/services/loopDetectionService.ts#L29-L66` | `maxSessionTurns` −1; loop detection on; 10 attempts | kernel, budget · steal typed exits and graded loop recovery; avoid recursion-only caps | 1 / 14 |
| context/compaction | partial(not read: `packages/core/src/context/chatCompressionService.ts` summary prompt, `packages/core/src/core/prompts.ts` assembly order; deferred to K2) | P4 row stands: trigger at 50% of the window, keep the newest 30% | P4 §5.2 | 0.5 / 0.3 | context · K2 | 0 / 0 |
| tools/ACI | examined | Schema validation at `build` with no repair stage. Contiguous parallel-safe calls run as one batch; edits are serial, and the model can set `wait_for_previous`. Edit cascade: exact → flexible → regex → fuzzy (≤10% weighted), then an LLM fixer that is off by default. Shell output over 40 000 characters spills to a file. MCP SDK 1.23.0 offers revision 2025-06-18 (F3–F5) | `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L321-L340`, `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L342-L348`, `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/tool-utils.ts#L29-L41`, `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/tool-executor.ts#L206-L213`, `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/tool-executor.ts#L219-L236`, `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/tool-executor.ts#L248-L259`, `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/tools.ts#L691-L714` | shell inactivity 300 s; truncation 40 000 chars; LLM correction off | tools · steal file spill with path handle and the edit-strategy telemetry; note the MCP revision lag | 1.5 / 13 |
| permissions/sandbox | examined (P4; not re-read) | P4 row stands (policy engine `ASK_USER`/`DENY`; opt-in whole-process sandbox) | P4 §5.2, F28 | — | authority · P4 | 0 / 0 |
| persistence/events | examined | Replaces P4's `n/a` row. Append-only JSONL per session under `~/.gemini/tmp/<project>/chats/`, with subagent files nested under the parent id. Records are messages, `$patch`, `$rewindTo` and `$set`, with no schema-version field. Tool calls are recorded after completion. Resume rebuilds model history from the file. Checkpointing is opt-in: a shadow-git snapshot plus a JSON checkpoint, taken when an edit call awaits approval (F6, F7) | `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingTypes.ts#L123-L154`, `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingService.ts#L942-L958`, `google-gemini/gemini-cli@b041de017114:packages/core/src/services/gitService.ts#L198-L234`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/ui/hooks/useGeminiStream.ts#L2351-L2374` | recording on; checkpointing off | ledger, effects · steal rewind/patch records and the shadow-repo snapshot; avoid after-the-fact tool records and silent ENOSPC disable | 1.5 / 16 |
| extension surface | examined | 11 hook events with `command` or `runtime` hooks. Command hooks run with a sanitised environment and a 60 s timeout. Project hooks run only in trusted folders, and an unseen hook is warned about once and then auto-trusted. Extension install has an optional source allowlist, a workspace-trust prompt and diff-based consent. Integrity is an HMAC over install metadata, with no publisher signing (F8, F9) | `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/types.ts#L43-L55`, `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/hookRegistry.ts#L139-L167`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extensions/consent.ts#L369-L399`, `google-gemini/gemini-cli@b041de017114:packages/core/src/config/extensions/integrity.ts#L253-L265`, `google-gemini/gemini-cli@b041de017114:packages/core/src/config/extensions/integrity.ts#L267-L282` | hooks on; folder trust on | compose, trust · steal consent-diff and the metadata HMAC; avoid warn-then-trust | 1.5 / 12 |
| observability/eval hooks | examined (P4; not re-read) | P4 row stands (OTel, Clearcut on by default, behavioural evals) | P4 §5.2, F28 | usage stats on | trace, evals · P4 | 0 / 0 |
| multi-agent | examined (P4; not re-read) | P4 row stands (isolated subagents, `complete_task`, omitted tools = all) | P4 §5.2, F25 | 30 turns, 10 min | subagents · P4 | 0 / 0 |
| protocols | examined (P4 + P4r1) | ACP agent on SDK 0.16.1 (`PROTOCOL_VERSION` 1, returned without comparison). Capabilities: `loadSession` only, with no list, fork, resume or close. `loadSession` reloads the same JSONL store and replays history to the client. `authenticate` writes the chosen auth type into user settings. A loop detection surfaces as `max_turn_requests` (F10). A2A as in P4 F26 | `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpRpcDispatcher.ts#L83-L103`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSessionManager.ts#L204-L219`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSessionManager.ts#L248-L255`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSession.ts#L498-L508` | — | hosting · integrate via ACP; record lossy stop-reason mapping | 0.5 / 6 |

The Antigravity reading (F11) took 01:49:11Z–01:50:20Z, about 1 minute, for 4 web fetches.

### 2.3 Findings

### F1 — Gemini CLI's loop is caller-driven: `MAX_TURNS` bounds internal recursion only, session turns are unlimited by default, and there is no token or cost budget

**Claim:**
- `GeminiClient.sendMessageStream` runs one model stream (`turn.run`) per call. It returns pending tool calls to its caller. The caller (the TUI hook, `nonInteractiveCli.ts` or the ACP session) executes them through the scheduler and calls `sendMessageStream` again with the function responses.
- `MAX_TURNS` (100) bounds the `turns` argument, which decrements only on internal recursion: the next-speaker check's `"Please continue."` resend, loop recovery, and the AfterAgent hook's blocking continuation.
- Each outer driver passes the default again, so the tool round trip is bounded only by `maxSessionTurns`. That defaults to −1 ("unlimited") in core and in the settings schema.
- The only token guard is a pre-send estimate. If the request exceeds the remaining window, the turn ends with the typed event `ContextWindowWillOverflow`. There is no cost or wall-clock budget in the loop.
- Typed exits are the `GeminiEventType` values `MaxSessionTurns`, `LoopDetected`, `ContextWindowWillOverflow`, `UserCancelled`, `AgentExecutionStopped`/`Blocked`, `InvalidStream` and `Error`. Cancellation is the caller's `AbortSignal`, surfaced as `UserCancelled`.
- Model retry: `retryWithBackoff` with 10 attempts (5 s initial, 30 s maximum delay), and a separate mid-stream retry of 4 attempts with exponential backoff from 1 s. Configured attempts are capped at the default 10.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L79` (`MAX_TURNS = 100`), `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L644-L665` (session-turn check, `boundedTurns`), `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L726-L745` (overflow guard), `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L905-L937` (next-speaker recursion), `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L940-L947`, `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L990-L1001` (`turns = MAX_TURNS`, `Math.min`), `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L1047-L1071` (hook continuation, `UserCancelled`).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/nonInteractiveCli.ts#L313-L332` (outer `while (true)`, default `turns`), `google-gemini/gemini-cli@b041de017114:packages/cli/src/nonInteractiveCli.ts#L482-L487` (scheduler executes, responses resubmitted).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1252` (`maxSessionTurns ?? -1`), `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/settingsSchema.ts#L1080-L1088` ("-1 means unlimited"), `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1388-L1391` (attempt cap).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/retry.ts#L42-L47` and `google-gemini/gemini-cli@b041de017114:packages/core/src/core/geminiChat.ts#L105-L109` (retry options).
**Retrieved:** 2026-10-21T01:43:35Z–2026-10-21T01:44:38Z
**Counter-evidence:** The interactive driver (`packages/cli/src/ui/hooks/useGeminiStream.ts`) was read only at its checkpoint effect (F7), not at its submit loop. Whether it enforces a limit of its own is unread; the non-interactive and ACP drivers both use `maxSessionTurns`.
**Implication for the spec:** This confirms the P4 cross-product reading that the field's loops lack a cost budget (P4 F2 for opencode). It adds a second failure shape: a named turn cap that does not bound what users think it bounds. K1 should define the budget on the round trip (model call plus tool execution), not on recursion depth. The budget should have default token, cost and wall-clock ceilings and one typed exit per ceiling.
**Outline delta:** EXTENDS P4 §5.2 loop row (which recorded only `MAX_TURNS` 100) and CORRECTS P4 §6 "Budgets" cell for Gemini CLI: top-level sessions are unbounded by default; the 30-turn and 10-minute defaults apply to subagents only.

### F2 — Loop detection is a graded three-detector ladder: the first detection injects corrective feedback and continues; the second ends the turn

**Claim:**
- `LoopDetectionService` runs three detectors:
  - a tool-call cycle detector: the SHA-256 of name plus arguments, matching any repeating cycle of length 1–5 that has repeated 5 times;
  - a content-chanting detector: 50-character chunks, with a loop declared after 10 recurrences at a regular period;
  - an LLM judge: from turn 30 of a prompt, every 5–15 turns (adaptive), over the last 20 turns, with confidence ≥ 0.9 and a double-check model alias.
- On the first detection (`count === 1`), the client clears the flag and recurses with a `"System: Potential loop detected … Please take a step back …"` message. On a second detection (`count > 1`), it yields `LoopDetected` and stops. With one turn left, it reports `MaxSessionTurns` instead.
- A setting (`model.disableLoopDetection`, default false) or a per-session disable switches detection off.
- The headless driver treats `LoopDetected` as a warning in its output. The ACP session maps it to stop reason `max_turn_requests`, so an ACP host cannot tell a loop from a turn limit.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/services/loopDetectionService.ts#L29-L66` (thresholds), `google-gemini/gemini-cli@b041de017114:packages/core/src/services/loopDetectionService.ts#L203-L230` (per-event detection), `google-gemini/gemini-cli@b041de017114:packages/core/src/services/loopDetectionService.ts#L275-L288` (LLM check scheduling), `google-gemini/gemini-cli@b041de017114:packages/core/src/services/loopDetectionService.ts#L313-L334` (cycle search).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L774-L793`, `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L842-L857`, `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L874-L886` (graded handling) and `google-gemini/gemini-cli@b041de017114:packages/core/src/core/client.ts#L1300-L1328` (feedback text, recursion).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/nonInteractiveCli.ts#L370-L391` (warning) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSession.ts#L498-L508` (stop-reason mapping).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/settingsSchema.ts#L1122-L1128` (setting, default false).
**Retrieved:** 2026-10-21T01:43:35Z–2026-10-21T01:44:38Z
**Counter-evidence:** The LLM judge's prompt (L68 onward) and its false-positive rate were not examined. P4's refresh (R3) found that opencode V2 dropped its doom-loop guard, so the field is split.
**Implication for the spec:** K1 should own loop detection as a kernel policy with three properties:
- deterministic detectors first (call-cycle hashing, output repetition), with a model judge optional and costed;
- a graded response: steer once, then stop with a typed `loop-detected` exit that is distinct from turn and token limits;
- every detection and steering message recorded on the ledger.

When Heniochos hosts Gemini CLI over ACP, the adapter should treat `max_turn_requests` as ambiguous (H1).
**Outline delta:** EXTENDS P4 §5.2 loop row and P4 §7 R3 (opencode's guard is gone; Gemini's is richer).

### F3 — Tool calls run in contiguous parallel batches unless they edit files or the model asks to wait; arguments are schema-validated at build with no repair stage

**Claim:**
- The scheduler dequeues a call. If it is parallelizable, the scheduler also takes every contiguous parallelizable call behind it, validates them together (policy and confirmation) and executes the batch with `Promise.all` once all are ready.
- A call is not parallelizable if it is an edit tool or `update_topic`, or if the model set `wait_for_previous: true`.
- Declarative tools validate arguments against their JSON schema in `build` and throw on error. There is no repair step between validation failure and the error (contrast opencode V2's validate → repair → strict, P4 §2.2).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/scheduler.ts#L519-L529`, `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/scheduler.ts#L554-L566`, `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/tool-utils.ts#L29-L41`, `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/tools.ts#L691-L714`.
**Retrieved:** 2026-10-21T01:43:35Z–2026-10-21T01:45:57Z
**Counter-evidence:** Shell commands are parallelizable by default (they are not in the serial set), so two shell calls with side effects can run concurrently unless the model sets `wait_for_previous`.
**Implication for the spec:** A model-settable ordering argument is a cheap complement to a kind-based concurrency classifier (P4 REQ-POS-404). Heniochos should keep the classifier authoritative, so that unknown or side-effecting tools are serial, and may honour a model's request to wait. It should not rely on the model to serialise side effects.
**Outline delta:** EXTENDS P4 §6 "Parallel tools" cell for Gemini CLI (previously "—").

### F4 — The edit tool runs a four-stage match cascade before an optional LLM fixer; the setting's description overstates what disabling the fixer does

**Claim:**
- `calculateReplacement` tries four strategies in order and logs which one won:
  - exact match;
  - flexible (whitespace-insensitive line match);
  - regex (tokens joined by `\s*`);
  - fuzzy (weighted difference ≤ 10%, with whitespace at a tenth of the weight). Fuzzy matching is skipped for search strings under 10 characters or when a complexity bound (source lines × length² > 4×10⁸) is exceeded.
- If every stage fails, the LLM fixer `FixLLMEditWithInstruction` runs, re-reading the file to detect external modification, unless `disableLLMCorrection` is set or the file is JSON or a notebook. `disableLLMCorrection` defaults to **true**, so the fixer is off by default.
- The setting's description says that when enabled, "tools will fail immediately if exact string matches are not found". The code runs flexible, regex and fuzzy matching regardless of the setting.
**Status:** VERIFIED (cascade and defaults); CONTRADICTED (the setting description against the code)
**Evidence class:** inspected-code
**Evidence:** `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L68-L70` (fuzzy constants), `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L321-L340`, `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L342-L348` (cascade), `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L570-L596` (LLM fixer and on-disk re-read), `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L785-L808` (gate), `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/edit.ts#L1411-L1433` (fuzzy guards), `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/settingsSchema.ts#L1761-L1772` (default `true` and description).
**Retrieved:** 2026-10-21T01:44:38Z–2026-10-21T01:45:57Z
**Counter-evidence:** none found. Code outranks the schema description (CONVENTIONS §8.2).
**Implication for the spec:** The field has three edit-cascade sizes at the current pins: opencode V2 has 3 stages, Gemini CLI 4 plus an optional model fixer, and the 2026-08 opencode V1 baseline 9 replacers (P4 F9, R4). K3 should specify a short deterministic cascade with a fuzzy floor (minimum length and maximum weighted difference) and a complexity bound. It should log the winning strategy per edit, which Gemini does as telemetry, so evals can measure cascade value. A model-based fixer should be opt-in and recorded as a model call.
**Outline delta:** EXTENDS P4 §6 "Edit" cell for Gemini CLI (previously "—").

### F5 — Shell runs with a 5-minute inactivity timeout and optional backgrounding; large shell and MCP outputs spill to a file the model can reference; the MCP client offers revision 2025-06-18

**Claim:**
- The shell tool aborts after `shellToolInactivityTimeout` (default 300 s), and the timer resets on every output event. It is an inactivity timeout, not a wall-clock cap. `is_background` moves a command to the background and returns its PID and initial output.
- The tool executor spills large output to a file. For the shell tool, and for MCP tools returning a single text part, output longer than `truncateToolOutputThreshold` (default 40 000 characters) is saved to a file under the project temp directory. The model receives a truncated view that names the file, capped again at 64 KB.
- When context management is enabled, a distillation service replaces this truncation.
- The MCP client is `@modelcontextprotocol/sdk` 1.23.0. That package's `LATEST_PROTOCOL_VERSION` is `2025-06-18`, and it accepts `2025-03-26`, `2024-11-05` and `2024-10-07`. It cannot negotiate the A2 MCP pin `2026-07-28`. A wrapper transport repairs servers that omit `structuredContent` when a tool has an output schema.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/shell.ts#L554-L557`, `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/shell.ts#L645-L668` (inactivity timer reset on output).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L483` (40 000), `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1299-L1301`, `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1314-L1315` (300 s).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/tool-executor.ts#L206-L213`, `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/tool-executor.ts#L219-L236`, `google-gemini/gemini-cli@b041de017114:packages/core/src/scheduler/tool-executor.ts#L248-L259` (distillation branch, spill, 64 KB recap) and `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/constants.ts#L18`.
- `google-gemini/gemini-cli@b041de017114:packages/core/package.json#L34` (MCP SDK 1.23.0, exact) and `npm:@modelcontextprotocol/sdk@1.23.0:dist/esm/types.js#L2-L4` (revision constants; digest in Pins).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/tools/mcp-compliance-transport.ts#L14-L23`.
**Retrieved:** 2026-10-21T01:44:38Z–2026-10-21T01:45:57Z
**Counter-evidence:** The CLI's lockfile resolves the same 1.23.0, so no newer SDK enters through hoisting. Whether Gemini CLI overrides the offered revision at connect time was checked only by grep (`protocolVersion` has no hits in `mcp-client.ts`).
**Implication for the spec:** A file-spill with a path handle is the simplest off-context result handle. K3 should standardise it with a size threshold, a recorded artifact id in the ledger and a bounded recap. The MCP revision spread across P4 products at their pins is now explicit:
- Gemini CLI: 2025-06-18;
- Kilo: 2025-11-25 (§3.3 F14);
- opencode V2: pinned or probed 2026-07-28 (P4 F12).

This supports P4 REQ-POS-419: Heniochos must negotiate down to at least 2025-06-18 to host the Gemini lineage's MCP configurations.
**Outline delta:** EXTENDS P4 §6 "MCP client" cell for Gemini CLI (SDK 1.23.0 → revision 2025-06-18).

### F6 — Chat recording is an append-only JSONL log with patch, rewind and set records, no schema version, tool calls recorded after completion, and recording silently disabled on a full disk

**Claim:**
- **Path.** Each session writes `~/.gemini/tmp/<project-id>/chats/session-<time>-<id>.jsonl`. Under the Seatbelt sandbox the runtime root moves to `~/.cache/.gemini`. Subagent sessions write `<sessionId>.jsonl` inside a directory named for the parent session id.
- **Record kinds.** A metadata line comes first, then message records, appended one JSON line at a time:
  - messages are `user | info | error | warning | gemini`; `gemini` records carry `toolCalls`, `thoughts`, `tokens` and `model`;
  - `$patch` (content, tool-call results, `removeIds`, `orderIds`);
  - `$rewindTo: <messageId>`, which truncates the replay from that id on;
  - `$set` (metadata, with a deprecated full-history form).
- **Versioning.** There is no schema-version field. The resume converter detects legacy sessions by shape ("Modern session: content is the source of truth" versus "Legacy session: rebuild from components").
- **Tool-call timing.** Tool calls are recorded through `recordCompletedToolCalls`, which the code documents as "called … when tool calls complete, before sending responses". The log therefore has no record of a call that started and did not finish.
- **Full disk.** On `ENOSPC` the service sets `conversationFile = null` and logs a warning, so the rest of the session is not recorded. Other write errors throw.
- **Rewrite.** Rewrites (on resume) are atomic: a temp file plus rename, keeping an unreadable original as `.unreadable-<ts>`.
- **Resume.** `--resume` and the session browser load the file, rebuild the model history (deduplicating function responses by id) and call `resumeChat`. Nothing resumes an in-flight turn.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingService.ts#L781-L797`, `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingService.ts#L812-L823` (directory layout, file names), `google-gemini/gemini-cli@b041de017114:packages/core/src/config/storage.ts#L92-L108` (runtime root, Seatbelt case) and `google-gemini/gemini-cli@b041de017114:packages/core/src/config/storage.ts#L195-L197` (`tmp`).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingTypes.ts#L44-L49`, `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingTypes.ts#L72-L82`, `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingTypes.ts#L92-L104` (message and conversation shapes) and `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingTypes.ts#L123-L154` (rewind, patch, set).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingService.ts#L304-L338` (replay of `$rewindTo`), `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingService.ts#L942-L958` (append; `ENOSPC` disables), `google-gemini/gemini-cli@b041de017114:packages/core/src/services/chatRecordingService.ts#L985-L1009` (atomic rewrite).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/core/geminiChat.ts#L1807-L1840` (completed-call recording).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/sessionUtils.ts#L178-L186` (modern versus legacy rebuild) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/ui/hooks/useSessionResume.ts#L91-L92` (`resumeChat`).
**Retrieved:** 2026-10-21T01:45:57Z–2026-10-21T01:47:22Z
**Counter-evidence:** The writer-lease and concurrency behaviour (two processes appending to one session) were not read. Qwen's descendant adds a writer lease and record provenance (P4 §4.2), which suggests the upstream lacks them, but that is not verified here.
**Implication for the spec:** P4 called this "the lineage Qwen extended" without reading it. Read now, it is a transcript log, not a run ledger:
- no per-record sequence or schema version;
- no pre-execution record of side effects;
- a disk-full condition silently ends recording.

The `$rewindTo` and `$patch` record types are worth copying. They let a rewind or a redaction be expressed as an appended event rather than a destructive rewrite, which R1 needs for edits to history. R1 must keep the three properties this log lacks (P4 REQ-POS-403, REQ-POS-406) and must turn a failed append into a typed run error, never a silent stop.
**Outline delta:** CORRECTS P4 §5.2 persistence row (`n/a(timebox)` → examined) and fills P4 §6 "Persistence" cell for Gemini CLI.

### F7 — Checkpointing is opt-in and covers only edit-tool calls that reach the approval prompt: a shadow-git snapshot plus a JSON checkpoint of the model history

**Claim:**
- `general.checkpointing.enabled` defaults to false.
- When it is enabled, the interactive UI selects tool calls that are edit tools *and* in status `AwaitingApproval`. For each, `processRestorableToolCalls` writes two things:
  - a snapshot in a shadow git repository at `~/.gemini/history/<project-id>` (`GIT_DIR` there, `GIT_WORK_TREE` the project), made with `git add .` and a commit with `--no-verify`, serialised by a per-project path lock;
  - a checkpoint JSON in the project temp `checkpoints/` directory holding the client history, the tool call and the commit hash.
- Restore runs `git restore --source <hash> .` followed by `git clean -fd`.
- The experimental `a2a-server` task path calls the same function.
- Derivation from the selection filter: shell commands are never checkpointed, and an edit approved by policy, which never enters `AwaitingApproval`, is not checkpointed on the interactive path.
**Status:** VERIFIED (mechanism and defaults); PARTIALLY VERIFIED (the coverage gap is a static derivation, not run)
**Evidence class:** inspected-code, derivation
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/settingsSchema.ts#L299-L318` (default false).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/ui/hooks/useGeminiStream.ts#L2351-L2374` (filter: `EDIT_TOOL_NAMES` and `AwaitingApproval`).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/checkpointUtils.ts#L100-L112`, `google-gemini/gemini-cli@b041de017114:packages/core/src/utils/checkpointUtils.ts#L129-L142` (snapshot and checkpoint data).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/services/gitService.ts#L184-L191` (shadow repo environment) and `google-gemini/gemini-cli@b041de017114:packages/core/src/services/gitService.ts#L198-L234` (snapshot, lock, restore and clean).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/config/storage.ts#L326-L330` (history directory).
**Retrieved:** 2026-10-21T01:45:57Z–2026-10-21T01:47:22Z
**Counter-evidence:** `git clean -fd` on restore removes untracked files created after the snapshot, including files the user created by hand. That is by design ("Removes any untracked files that were introduced post snapshot"), but it makes restore destructive beyond the agent's own effects. Shadow-repo `.gitignore` handling (gitService L170–L181) was read by grep only.
**Implication for the spec:** A shadow repository that leaves the user's `.git` untouched is a good workspace-snapshot primitive for R3, and opencode V2 takes a snapshot in parallel with each tool call (P4 F3). Heniochos should improve on both:
- snapshot before *every* side-effecting call that the effect classifier marks as mutating, whether approved by a human or by policy;
- record the snapshot id on the ledger beside the call;
- scope restore to paths the run touched, so that unrelated user files survive.
**Outline delta:** EXTENDS P4 §6 "Persistence" and "Restart recovery" cells for Gemini CLI: an opt-in workspace snapshot, but no run recovery.

### F8 — Hooks: 11 events, command or in-process runtime hooks, a sanitised child environment, and project hooks that are warned about once and then trusted automatically

**Claim:**
- `HookEventName` has 11 values: `BeforeTool`, `AfterTool`, `BeforeAgent`, `AfterAgent`, `Notification`, `SessionStart`, `SessionEnd`, `PreCompress`, `BeforeModel`, `AfterModel`, `BeforeToolSelection`.
- Hooks are `command` (a shell command) or `runtime` (an in-process function, which skips trust checks). Sources rank `runtime > project > user > system > extensions`.
- Command hooks are spawned with `shell: false` through the platform shell executable. The environment is `sanitizeEnvironment(process.env)` plus `GEMINI_PROJECT_DIR`, `GEMINI_CWD`, `GEMINI_SESSION_ID`, `CLAUDE_PROJECT_DIR` ("For compatibility") and the hook's own `env`. The default timeout is 60 s.
- Hooks are enabled by default. Project hooks load only when the folder is trusted, and folder trust is enabled by default.
- On first sight, `checkProjectHooksTrust` warns that unseen project hooks "will be executed" and then records them as trusted "so we don't warn again". It does not wait for consent. The trust key is `name:command`.
- Extension hooks run whenever the extension is active.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/types.ts#L23-L29` (sources), `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/types.ts#L43-L55` (events), `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/types.ts#L81-L105` (hook types) and `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/types.ts#L121-L125` (key).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/hookRunner.ts#L33-L42` (timeout, exit codes) and `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/hookRunner.ts#L347-L367` (environment and spawn).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/trustedHooks.ts#L68-L94` (trust store) and `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/hookRegistry.ts#L139-L167`, `google-gemini/gemini-cli@b041de017114:packages/core/src/hooks/hookRegistry.ts#L172-L199` (warn-then-trust; trusted-folder gate; extension hooks).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/config/config.ts#L1309` (`enableHooks ?? true`) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/settingsSchema.ts#L1906-L1923` (folder trust default true).
**Retrieved:** 2026-10-21T01:47:22Z–2026-10-21T01:48:39Z
**Counter-evidence:** Folder trust itself requires the user to trust the folder, so the warn-then-trust step applies only in folders the user already trusted. A new hook added later by a repository change would still be warned about once and then run. `sanitizeEnvironment`'s rules were not read.
**Implication for the spec:** Gemini CLI's 11 events and Qwen's 24 (P4 §4.2) share a Claude-Code-style vocabulary, and both export a compatibility variable (`CLAUDE_PROJECT_DIR`). Heniochos should publish a hook-name compatibility map (K5) rather than invent new names. It should also treat a new or changed repository-supplied hook as an approval event: block until acknowledged, keyed by content hash, as Gemini CLI already does for agent definitions (P4 F26, P4 REQ-POS-425). Warning and then trusting is the pattern to avoid.
**Outline delta:** CORRECTS P4 §5.2 extension row (it listed agent-definition trust only) and EXTENDS P4 REQ-POS-425 to hooks.

### F9 — Extension install has a source allowlist, a workspace-trust prompt and diff-based consent; integrity is an HMAC over install metadata, not publisher signing

**Claim:**
- `installOrUpdateExtension` applies these gates in order:
  - an optional `security.allowedExtensions` regex allowlist on the source, or an optional `blockGitExtensions` that refuses remote sources;
  - in an untrusted workspace, a prompt to trust the workspace, without which installation fails;
  - for a GitHub source, a release download, falling back to `git clone` (with consent unless no release exists);
  - a consent prompt built from the manifest.
- The consent text enumerates:
  - MCP servers, with commands and a per-server "Config signature" hash;
  - the context file;
  - excluded core tools;
  - a single line saying the extension "contains Hooks which can automatically execute commands";
  - skills.
- On update, consent is asked again only if the newly rendered consent text differs from the previous one. Hook *presence* is in the text, but hook commands are not. Derivation: an update that changes only hook commands installs without a new prompt.
- `ExtensionIntegrityManager` stores a SHA-256 of the install *metadata* (source, type, ref) and an HMAC-SHA256 of it, keyed by a secret held in the OS keychain or a restricted local file. It detects local tampering of install records. It does not authenticate the extension's content or publisher.
**Status:** VERIFIED (gates, consent and integrity scope); PARTIALLY VERIFIED (the hook-change derivation)
**Evidence class:** inspected-code, derivation
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extension-manager.ts#L186-L213`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extension-manager.ts#L220-L236` (allowlist, git block, workspace trust) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extension-manager.ts#L324-L353` (hooks presence, skills, consent call).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extensions/consent.ts#L21-L23` (third-party warning), `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extensions/consent.ts#L320-L324` (hooks line) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/config/extensions/consent.ts#L369-L399` (diff-based consent).
- `google-gemini/gemini-cli@b041de017114:packages/core/src/config/extensions/integrity.ts#L253-L265`, `google-gemini/gemini-cli@b041de017114:packages/core/src/config/extensions/integrity.ts#L267-L282` (hash of metadata, HMAC check).
**Retrieved:** 2026-10-21T01:47:22Z–2026-10-21T01:48:39Z
**Counter-evidence:** No install-time script execution was found (no `npm` or `spawn` in `extension-manager.ts`, by grep), but `git clone` of an arbitrary repository is itself a fetch of untrusted content. Extension MCP servers start as subprocesses when loaded.
**Implication for the spec:** S6 can steal two patterns:
- **Consent by diff of a rendered capability summary.** The summary must include *every* executable surface (hook commands, MCP commands, tool exclusions), hashed, so that any change re-prompts.
- **An HMAC-protected local install record.**

Neither replaces publisher provenance. Heniochos still needs signed or provenance-attested packages for anything installable (P4 §8 item 12).
**Outline delta:** EXTENDS P4 §5.2 extension row (extension loader now read; Q-33 design-stage gap for K5/S6 closed early).

### F10 — The ACP agent returns protocol version 1 unconditionally, offers only `loadSession` beyond the core, replays history from the shared JSONL store, and lets the client change the user's persisted auth type

**Claim:**
- **Initialize.** `initialize` stores the client capabilities and returns `protocolVersion: acp.PROTOCOL_VERSION`, which is 1 in SDK 0.16.1, without inspecting the client's requested version. It advertises:
  - `agentCapabilities.loadSession: true`;
  - prompt capabilities `image`, `audio` and `embeddedContext`;
  - MCP transports `http` and `sse`;
  - four auth methods (Google login, Gemini API key, Vertex AI, gateway).
- **Methods.** Handled: `newSession`, `loadSession`, `prompt`, `cancel`, `setSessionMode` and `unstable_setSessionModel`. There is no list, fork, resume or close.
- **Authenticate.** `authenticate` accepts an API key and gateway `baseUrl` and headers through `_meta`. It writes the chosen method to the user's settings (`SettingScope.User`, `security.auth.selectedType`).
- **Session start.** Sessions authenticate *before* MCP servers start, documented as a security requirement. When the client advertises `fs`, file access is routed through the client.
- **Load.** `loadSession` validates the id format, resolves the session from the same `chats/` JSONL store the TUI writes (F6), rebuilds history, calls `resumeChat`, and streams the history back to the client as session updates.
- **Prompt.** The `prompt` loop is the third outer driver (F1). It honours `maxSessionTurns` and maps:
  - `MaxSessionTurns` and `LoopDetected` → `max_turn_requests`;
  - `ContextWindowWillOverflow` → `max_tokens`;
  - abort → `cancelled`.
- **Usage.** It emits `usage_update` from provider usage metadata.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpRpcDispatcher.ts#L83-L103` (initialize response), `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpRpcDispatcher.ts#L115-L126`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpRpcDispatcher.ts#L162-L166` (authenticate and persisted auth type) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpRpcDispatcher.ts#L177-L209`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpRpcDispatcher.ts#L211-L236` (method set).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSessionManager.ts#L204-L219`, `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSessionManager.ts#L248-L255` (load path), `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSessionManager.ts#L283-L286` (history replay) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSessionManager.ts#L316-L353` (auth before MCP).
- `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSession.ts#L411-L419` (turn cap) and `google-gemini/gemini-cli@b041de017114:packages/cli/src/acp/acpSession.ts#L472-L508` (usage, stop-reason mapping).
- `google-gemini/gemini-cli@b041de017114:packages/cli/package.json#L33` (SDK 0.16.1) and `npm:@agentclientprotocol/sdk@0.16.1:dist/schema/index.js#L28` (`PROTOCOL_VERSION = 1`; digest in Pins).
**Retrieved:** 2026-10-21T01:48:39Z–2026-10-21T01:49:11Z
**Counter-evidence:** none found for the method set (grep for `listSessions`, `forkSession`, `resumeSession` and `closeSession` has no hits in `acpRpcDispatcher.ts`). The permission-request path (`requestPermission` at acpSession L764 and L1114) was located but not read.
**Implication for the spec:** For H1, Gemini CLI is a basic ACP v1 agent. A host can create, load, prompt and cancel; cannot list or fork; and receives lossy stop reasons. Two hosting obligations follow:
- the adapter must not call `authenticate` in a user's real profile, because it rewrites user settings; it should run the child with an isolated home or settings directory (H1, H3);
- the adapter must record that `max_turn_requests` may mean a loop (F2).

ACP's `loadSession` over the TUI's own store means a hosted session and a terminal session are the same artifact. That is useful for hand-off, and it is a confidentiality concern when a hosted run should not appear in the user's terminal history.
**Outline delta:** EXTENDS P4 §5.2 protocols row and P4 §6 "ACP" cell (SDK 0.16.1, capabilities, session methods).

### F11 — Antigravity CLI keeps Gemini CLI's context files and imports its extensions as plugins; its documented integration surfaces are headless stream-JSON and a Zed install from the ACP Registry

**Claim:**
- **Migration.** The migration guide says that Antigravity CLI (`agy`) detects legacy Gemini CLI configurations on first launch and offers to convert them. It moves session tokens to the OS keyring and claims "partial parity".
  - `agy plugin import gemini` converts extensions to plugins: legacy commands become skills, and MCP servers move to `mcp_config.json`.
  - `GEMINI.md`, `AGENTS.md` and `~/.gemini/GEMINI.md` are honoured unchanged.
  - Workspace skills move from `.gemini/skills/` to `.agents/skills/`, and global skills to `~/.gemini/antigravity-cli/skills/`.
  - MCP servers move out of `settings.json` into `~/.gemini/config/mcp_config.json` and `.agents/mcp_config.json`, with `url`/`httpUrl` renamed to `serverUrl`.
- **Headless mode.** `agy -p` takes `--output-format text | json | stream-json`, where stream-json is NDJSON with `init`, `step_update` and `result` events. `--input-format stream-json` holds one process open for multi-turn use.
  - `control_request` and `control_response` input events are unsupported: they end the session with exit 2.
  - A tool that needs approval it cannot get is "soft-denied": the run continues and "exits 0", with a notice on stderr.
  - `--dangerously-skip-permissions` approves everything. `--print-timeout` defaults to 5 minutes, and `--sandbox` defaults to false.
- **Zed.** The Zed page installs Antigravity through "External Agents > Add > Install from Registry". Zed's own docs say External Agents "integrate with Zed through the Agent Client Protocol (ACP)" and that this registry is "the ACP Registry".
**Status:** VERIFIED (what the vendor documents); PARTIALLY VERIFIED (the ACP route is derived from two vendors' docs and was not observed)
**Evidence class:** official-docs (Antigravity docs and Zed docs, unversioned pages), vendor-claim (parity and behaviour statements), derivation (ACP route)
**Evidence:**
- https://antigravity.google/docs/gcli-migration, which redirected to https://antigravity.google/docs/cli/gcli-migration (fetched 2026-10-21T01:49:15Z; no version or date shown): onboarding, `agy plugin import gemini`, context files, the skills-path table, MCP paths and `serverUrl`.
- https://antigravity.google/docs/cli/headless/ (fetched 2026-10-21T01:49:34Z; no version shown): output and input formats, the "Unsupported messages" table (`control_request or control_response events | ERROR result, session ends | 2`), "Permissions in headless mode" (soft-deny, exit 0), and the flag reference (`--print-timeout 5m`, `--sandbox false`, `--dangerously-skip-permissions`).
- https://antigravity.google/docs/ide/extensions/zed/ (fetched 2026-10-21T01:49:34Z): "Navigate to External Agents > Add > Install from Registry. Search for Antigravity".
- https://zed.dev/docs/ai/external-agents (fetched 2026-10-21T01:49:58Z): "External Agents are agents that integrate with Zed through the Agent Client Protocol (ACP)"; "Install from the ACP Registry".
**Retrieved:** 2026-10-21T01:49:15Z–2026-10-21T01:49:58Z
**Counter-evidence:**
- No Antigravity page read here names ACP, a protocol version, or A2A.
- The CLI is closed source, so nothing beyond these documents can be checked (CONVENTIONS §8.6). The Zed install could in principle use a vendor-specific adapter registered in the ACP Registry rather than `agy` itself.
- The headless page's "exit 0 on soft-deny" contradicts the common host expectation that a refused action is a failure. It is documented intent, not observed behaviour.
**Implication for the spec (incumbent-direction reading):**
- The successor keeps the *portable* surface of Gemini CLI: `AGENTS.md`, `GEMINI.md`, skills, MCP and an ACP route. It drops the open code and the extension format, which becomes "plugins".
  - This supports P4's reading that vendors converge on one closed harness with many surfaces (F27).
  - It also shows that instruction files, skills and MCP are now the lock-in-free layer users carry between harnesses. Heniochos's K5 and I-stream should treat that layer as the compatibility contract, not the extension format.
- For hosting (H1), Antigravity CLI is a black-box participant with two documented routes: headless stream-JSON (`-p`, `--input-format stream-json`) and ACP via the registry entry.
  - The headless route has no in-band approval channel (`control_request` refused), so a host cannot mediate approvals. It can only pre-grant rules or skip permissions.
  - Soft-denies exit 0, so a host must parse stderr or the result event to detect them. A Heniochos adapter must treat soft-deny as a typed `denied` outcome (P4 REQ-POS-424 non-interactive default).
**Outline delta:** CORRECTS P4 F27 and §8 ("Antigravity CLI is a docs-only competitor with no hosting route verified"): two documented hosting routes exist, one partially verified as ACP. EXTENDS landscape L4 ("Gemini CLI / Antigravity CLI").

## 3. Kilo CLI completion dossier

### 3.1 Dossier header (delta against P4 §3.1)

| Field | Value |
|---|---|
| Repo and pin | `Kilo-Org/kilocode@5cc65d1212b0`, unchanged; the pin is tag `v7.8.15`, so pinned and shipped code coincide (P4 §3.1) |
| Comparison baselines | opencode V2 at `anomalyco/opencode@d898c048ae85` (P4 §2, read again only where cited); the 2026-08 V1 dossier at `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md`, which describes `anomalyco/opencode@66fdd51f0d6d` |
| Entry points read | `packages/opencode/src/session/prompt.ts` (`SessionPrompt.runLoop`), `session/processor.ts`, `tool/`, `mcp/index.ts`, `acp/service.ts`, `server/auth.ts`, `storage/db.ts`, `plugin/`, `kilocode/` overlays, `packages/core/src/session/` (V2-core snapshot), `packages/kilo-vscode/src/agent-manager/` |
| Packages | `@modelcontextprotocol/sdk@1.31.0` (lockfile, with a repository patch), `@agentclientprotocol/sdk@0.21.0` (lockfile). The 1.31.0 tarball digest is in the header Pins |
| Docs at pin used | `AGENTS.md` (root), `packages/opencode/AGENTS.md`, `packages/kilo-vscode/AGENTS.md`. These are instructions to contributors, read here as docs at pin |
| Built or run | No. Static reading only |
| Search pass | One code-search pass (01:54Z) returned 8 file locators; it found no Agent Manager locators, so those came from direct listing and grep |

### 3.2 Slice table

Minutes and reads come from the heartbeats in `docs/planning/work/P4r1/progress.md`. Orientation (the V1 dossier and the search pass) ran 01:54:28Z–01:54:54Z, about 0.5 minutes.

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes / reads |
|---|---|---|---|---|---|---|
| loop | examined | The V1 `runLoop` `while (true)` with Kilo guards: a doom-loop *permission ask* after 3 identical calls, a breaker after 3 consecutive malformed calls, at most 3 compactions per turn, and a `plan_exit` hard stop. The step cap is `agent.steps ?? Infinity`, with a max-steps user message. Retry allows 5 attempts at 2 s × 2ⁿ, with retry-after honoured up to the `setTimeout` maximum. No token or cost budget (F12) | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1616-L1637`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1707-L1708`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/processor.ts#L507-L533`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/retry.ts#L26-L31` | steps unbounded; 5 retries | kernel, budget · steal the malformed-call breaker and compaction cap; avoid uncapped retry-after | 0.5 / 7 |
| context/compaction | partial(not read: `kilo-memory`, `kilo-indexing`, `packages/core/src/session/context-epoch.ts`; deferred to K2) | P4 row stands. Read here only: compaction attempts are capped at 3 per turn (F12) | P4 §3.2 | — | context · K2 | 0 / 0 |
| tools/ACI | examined | Effect-Schema decode in `Tool.define`, with typed `InvalidArgumentsError`. Repair only lowercases tool names, and otherwise surfaces the error. The edit tool keeps V1's 9 replacers with a disproportionate-match refusal and LSP diagnostics after each edit. Truncation at 2 000 lines or 50 KB, spilling to a file with a hint to delegate reading to a subagent. MCP SDK 1.31.0 (patched) offers 2025-11-25, with client capabilities `roots` only (F13, F14) | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/edit.ts#L721-L748`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/edit.ts#L222-L227`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/tool.ts#L112-L131`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/mcp/index.ts#L55-L66` | 2 000 lines / 50 KB | tools · steal disproportionate-match refusal and LSP feedback; note V2 regressed both | 0.5 / 11 |
| permissions/sandbox | examined (P4; not re-read) | P4 row stands (F14–F16 there) | P4 §3.2 | sandbox off | sandbox, egress, authority · P4 | 0 / 0 |
| persistence/events | examined | SQLite `kilo.db` (channel-suffixed outside release channels; `KILO_DB` override) with Drizzle migrations. The in-tree package guide still says "Filesystem-based JSON, not a database". The V2-core snapshot has no durable inbox and no restart claim. Kilo adds import of Claude Code and Codex JSONL transcripts and cloud-session import and fork (F15) | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/storage/db.ts#L33-L49`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/AGENTS.md#L62`, `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/execution.ts#L9-L18`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/session-resume/index.ts#L120-L142` | — | ledger, hosting · steal cross-harness transcript import; avoid stale storage docs | 1 / 10 |
| extension surface | examined | V1 plugin API: 21 server hooks (`chat.*`, `permission.ask`, `tool.execute.*`, `shell.env`, `experimental.*`, `tool.definition`), loaded in process. npm plugins install through Arborist with `ignoreScripts: true`; unversioned specs resolve to `@latest`. Kilo adds `git:` plugin specs and a marketplace for MCP, agents and plugins. No signing (F16) | `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/npm.ts#L86-L93`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/plugin/shared.ts#L208-L224`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/plugin/index.ts#L124-L135` | install scripts off | compose, trust · steal `ignoreScripts`; avoid `@latest` resolution | 0.5 / 8 |
| observability/eval hooks | examined (P4; not re-read) | P4 row stands (PostHog on by default, F17 there) | P4 §3.2 | on | trace · P4 | 0 / 0 |
| multi-agent | examined | Two spawn paths. **Task subagents**: depth 1 by default; they inherit the parent session's deny rules and the caller's edit, bash and MCP restrictions, and the sandbox by intersection. **Agent Manager**: started from the UI or by the model's `agent_manager` tool, after a permission ask. It holds up to 20 tasks per call and up to 4 versions, with one git worktree each under `.kilo/worktrees/`, on **one shared `kilo serve`** backend. A single-use-per-task, 24-hour, in-memory token carries sandbox inheritance. No token, cost or step budget propagates (F17, F18) | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/tool/agent-manager.ts#L489-L515`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/inheritance.ts#L20-L40`, `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/AGENTS.md#L179-L181`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/agent/subagent-permissions.ts#L14-L27` | depth 1; ≤4 versions; ≤20 tasks | subagents, sandbox, authority · steal capability-token inheritance and deny-rule attenuation; avoid shared-backend "isolation" and `.env` copying | 1.5 / 17 |
| protocols | examined | ACP agent `protocolVersion: 1` on SDK 0.21.0, with `sessionCapabilities` close, fork, list and resume. It is implemented as a client of Kilo's own HTTP server. `kilo serve` uses optional Basic auth (`KILO_SERVER_PASSWORD`, user `kilo`), and the VS Code host generates a random password. MCP as in tools/ACI (F14) | `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/acp/service.ts#L114-L131`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/server/auth.ts#L17-L26`, `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/AGENTS.md#L107` | no auth unless password set | hosting, server · integrate via ACP (richest session set of the four) | 0.5 / 5 (window shared with tools/ACI) |

### 3.3 Findings

### F12 — Kilo's loop is V1's `runLoop` with four Kilo guards; it keeps the doom-loop ask that V2 dropped, has no token or cost budget, and honours provider retry-after without a practical cap

**Claim:**
- `SessionPrompt.runLoop` is a `while (true)` that reloads compacted history each iteration. It exits when the last assistant message finished with a reason other than `tool-calls` and has no live tool parts, so the V1 exit rule holds. A `resume` id short-circuits the first step.
- Kilo adds four guards:
  - `plan_exit` is a hard stop before another model call;
  - automatic compaction is capped at `MAX_COMPACTION_ATTEMPTS` (3) per turn, ending with an error;
  - a malformed-call breaker stops the turn after `REPEATED_TOOL_FAILURE_LIMIT` (3) consecutive invalid-argument failures;
  - the upstream doom-loop guard stays: 3 identical consecutive calls raise a `doom_loop` *permission ask*.
- The step cap is `agent.steps ?? Infinity`. On the last step, Kilo appends the max-steps prompt as a *user* message ("avoid provider-incompatible assistant prefill").
- Retry allows 5 attempts with 2 s × 2ⁿ and 25% jitter, capped at 30 s without headers. With `retry-after-ms` or `retry-after` headers, it waits the stated time, capped only at 2³¹−1 ms (about 24.8 days).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1549-L1572` (loop head, resume short-circuit), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1599-L1613` (`plan_exit` stop), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1616-L1637` (exit rule), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1668-L1697` (compaction guard), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1707-L1708` (step cap), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/prompt.ts#L1860` (max-steps prompt as user message).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/session/prompt.ts#L591` (`MAX_COMPACTION_ATTEMPTS = 3`), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/session/processor.ts#L380` (`REPEATED_TOOL_FAILURE_LIMIT = 3`) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/session/processor.ts#L399-L428` (breaker).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/processor.ts#L41` (`DOOM_LOOP_THRESHOLD = 3`) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/processor.ts#L507-L533` (ask).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/retry.ts#L26-L31`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/retry.ts#L47-L78`.
**Retrieved:** 2026-10-21T01:54:54Z–2026-10-21T01:55:31Z
**Counter-evidence:** The V1 dossier lists the loop at `prompt.ts:1081-1341` of the baseline (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L27`), so Kilo's copy has grown by Kilo overlays but keeps the shape. Whether `kilo run --auto` answers the `doom_loop` ask was not traced. It approves every ask except sandbox escalation and skill shell (P4 F16), so in auto mode the doom-loop guard is probably inert (derivation).
**Implication for the spec:** Against opencode V2 (P4 F2), Kilo is weaker on retry (5 attempts, no retry-after cap where V2 caps at 15 minutes) and has no durable step accounting. It is stronger on stuck-turn guards (doom-loop, malformed-call and compaction caps). K1 should take the guards as *typed exits*, not permission prompts: a doom-loop that only asks becomes inert under auto-approval. K1 should also cap retry-after (P4 REQ-POS-402).
**Outline delta:** CORRECTS P4 §3.2 loop row (`partial(timebox)` → examined; "as V1" now cited) and P4 §6 "Retry" and "Budgets" cells for Kilo.

### F13 — Kilo keeps V1's tool layer, which V2 dropped: a nine-replacer edit cascade with disproportionate-match refusal, LSP diagnostics after edits, and spill-to-file truncation

**Claim:**
- `replace` tries nine replacers in order: `Simple`, `LineTrimmed`, `BlockAnchor`, `WhitespaceNormalized`, `IndentationFlexible`, `EscapeNormalized`, `TrimmedBoundary`, `ContextAware`, `MultiOccurrence`.
  - It refuses a match whose span is disproportionate: at least max(old+3, 2×old) lines, or for multi-line strings more than max(old+500, 4×old) characters.
  - It refuses an ambiguous match unless `replaceAll` is set.
- After an edit, the tool touches the file in LSP and appends "LSP errors detected in this file, please fix:" with the diagnostics. Kilo also appends a config-validation check.
- Arguments are decoded with Effect Schema inside `Tool.define` (`errors: "all"`) into a typed `InvalidArgumentsError`.
- The AI SDK `experimental_repairToolCall` only lowercases a mis-cased tool name. Otherwise Kilo returns `null`, so the original error surfaces. Upstream V1 routed to a hidden `invalid` tool.
- Output over 2 000 lines or 50 KB (configurable through `tool_output`) is written to a truncation directory. The model gets a preview and the path, with a hint to delegate reading to a Task subagent when one is available.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/edit.ts#L721-L748` (replacer order and uniqueness), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/edit.ts#L758-L764` (disproportionate match) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/edit.ts#L222-L228` (LSP diagnostics, config validation).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/tool.ts#L112-L131` (decode, `InvalidArgumentsError`) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/llm.ts#L421-L432` (repair).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/truncate.ts#L14-L15` (limits) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/truncate.ts#L129-L133` (spill and hint).
- V1 baseline as the dossier states it: "9-stage fuzzy cascade + disproportionate-match refusal", "edit/write report diagnostics", "Malformed tool calls … routes to an `invalid` tool" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L67`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L64`, `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L32`; the dossier's numbering differs from its file lines, so these locators are the file lines read).
**Retrieved:** 2026-10-21T01:54:28Z–2026-10-21T01:56:09Z
**Counter-evidence:** none found for the cascade or LSP. The repair change is a `kilocode_change`, so it is Kilo's, not upstream V1's at the current V1 line, which was not read.
**Implication for the spec:** At the A2 pins, the opencode family has two tool layers. Kilo, on the V1 line, keeps the larger cascade and LSP feedback that V2 removed or left as a TODO (P4 F9). For K3 this is evidence that LSP-after-edit survives in a shipping fork with a large user base, so it is not an abandoned idea. Heniochos should specify it as an optional post-edit diagnostics hook with a typed result (K3, K6). The disproportionate-match refusal is a cheap safety rule for any fuzzy cascade, and Gemini CLI lacks it (F4).
**Outline delta:** CONFIRMS the 2026-08 V1 dossier for the cascade and LSP at Kilo's pin. CORRECTS it for tool-call repair (Kilo no longer routes to `invalid`). EXTENDS P4 §6 "Edit" and "LSP feedback" cells for Kilo ("as V1" → cited).

### F14 — Kilo's protocol stack: an ACP v1 agent with the full session set over its own HTTP server, a patched MCP SDK 1.31.0 that offers 2025-11-25 with `roots` only, and an HTTP server with optional Basic auth

**Claim:**
- **ACP.** `initialize` returns `protocolVersion: 1` with:
  - `loadSession`;
  - MCP `http` and `sse`;
  - prompt `embeddedContext` and `image`;
  - `sessionCapabilities` `close`, `fork`, `list` and `resume`.
- The ACP agent calls Kilo's own server through the generated SDK (`input.sdk.session.get`, `messages`, `fork`). `resumeSession` reloads the last 20 messages.
- **MCP.** The lockfile resolves `@modelcontextprotocol/sdk@1.31.0` with a repository patch. That SDK's `LATEST_PROTOCOL_VERSION` is `2025-11-25`, and it accepts `2025-06-18`, `2025-03-26`, `2024-11-05` and `2024-10-07`.
  - The patch moves `initialize` into a re-callable `_initialize` and re-initialises when a Streamable HTTP session expires. It still sends `LATEST_PROTOCOL_VERSION`.
  - Client capabilities are `roots` only. `sampling`, `elicitation` and `tasks` are commented out with upstream issue references.
- **HTTP server.** `kilo serve` requires Basic auth only when `KILO_SERVER_PASSWORD` is set; the username defaults to `kilo`. The VS Code extension spawns `kilo serve --port 0` with a random password.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin, for the VS Code password)
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/acp/service.ts#L114-L131`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/acp/service.ts#L213-L225`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/acp/service.ts#L294-L307`.
- `Kilo-Org/kilocode@5cc65d1212b0:bun.lock#L1023` (patch), `Kilo-Org/kilocode@5cc65d1212b0:bun.lock#L1796` (1.31.0), `Kilo-Org/kilocode@5cc65d1212b0:bun.lock#L1140` (ACP SDK 0.21.0), `npm:@modelcontextprotocol/sdk@1.31.0:dist/esm/types.js#L2-L4`.
- `Kilo-Org/kilocode@5cc65d1212b0:patches/@modelcontextprotocol%2Fsdk@1.31.0.patch#L99-L104` (session-expiry re-initialise) and `Kilo-Org/kilocode@5cc65d1212b0:patches/@modelcontextprotocol%2Fsdk@1.31.0.patch#L148-L161` (`_initialize` with `LATEST_PROTOCOL_VERSION`).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/mcp/index.ts#L55-L66` (capabilities).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/server/auth.ts#L17-L26`, `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/server/auth.ts#L36-L42` and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/AGENTS.md#L107` (docs at pin: random password).
**Retrieved:** 2026-10-21T01:55:31Z–2026-10-21T01:57:57Z
**Counter-evidence:** The CLI's own `kilo serve` default (without the VS Code host) has no credential, which matches the V1 baseline ("Optional HTTP Basic auth via `OPENCODE_SERVER_PASSWORD`", `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L16`). Whether `kilo serve` binds loopback only by default was not read.
**Implication for the spec:** H1 gets three distinct ACP agents from P4's four products:
- Kilo: SDK 0.21.0 with the full session set;
- opencode V2: SDK 1.6.0, with fork, list, resume and close (P4 F12);
- Gemini CLI: SDK 0.16.1, with `loadSession` only (F10).

All three answer `protocolVersion: 1`, so the H1 adapter must branch on advertised `sessionCapabilities`, not on the version. For MCP, the spread at the pins is 2025-06-18 (Gemini CLI), 2025-11-25 (Kilo) and 2026-07-28 opt-in (opencode V2). Re-initialising after session expiry is a resilience rule K3 should adopt for Streamable HTTP. For U4, Kilo's standalone server repeats V1's weakness: no credential by default. That reinforces P4 REQ-POS-421.
**Outline delta:** CORRECTS P4 §3.2 protocols row (`partial(timebox)` → examined) and the 2026-08 dossier's MCP SDK (1.29.0 → 1.31.0, with the revision string now read). CONFIRMS the dossier's ACP capability set and SDK 0.21.0 at Kilo's pin.

### F15 — Persistence is V1's SQLite store under a Kilo name; the in-tree guide contradicts it, the V2-core snapshot lacks V2's durable admission and restart claim, and Kilo imports other harnesses' transcripts

**Claim:**
- **Store.** Sessions, messages and parts live in SQLite (`SessionTable`, `MessageTable`, `PartTable` and a `session_context_epoch` table in the V2-core schema), with Drizzle migrations.
  - The file is `kilo.db` under the XDG data directory for `kilo` on release channels (`latest`, `beta`, `prod`). Other channels use `kilo-<channel>.db`, falling back to an existing `opencode-<channel>.db`.
  - `KILO_DB` overrides the path and accepts `:memory:`.
- **Docs contradict.** `packages/opencode/AGENTS.md` says "Filesystem-based JSON, not a database. Data lives in `~/.local/share/kilo/storage/`". Code outranks the doc.
- **No V2 recovery.** Kilo's July-2026 snapshot of upstream's V2 `packages/core` has the `SessionExecution` interface (`active`, `resume`, `wake`, `interrupt`) and a process-local implementation. It has no `execution/restart.ts` and no `inbox.ts`, so the write-ahead execution claim and boot sweep (P4 F5) and the durable prompt inbox (P4 F1) are absent.
  - Kilo's clients drive the V1 `SessionPrompt` loop (P4 F13). The server also wires the snapshot's local execution layer, whose use by Kilo clients was not traced.
- **Transcript import.** `SessionResume` imports **Claude Code** transcripts (format `claude`, supported major 2) and **Codex** transcripts (format `codex`, major 0) by detecting JSONL record shapes: `type: user | assistant` with `message.{role,content}`, versus `session_meta | response_item`.
- **Cloud sessions.** Separate cloud-session code imports a cloud session to local storage, and `--cloud-fork` forks one.
**Status:** VERIFIED (store, snapshot contents, import formats); CONTRADICTED (the in-tree storage doc against the code)
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/storage/db.ts#L33-L49` (paths, `KILO_DB`), `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/global.ts#L12` and `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/global.ts#L22` (`kilo` under XDG data), and `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/sql.ts#L24`, `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/sql.ts#L73`, `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/sql.ts#L92`, `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/sql.ts#L184` (tables).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/AGENTS.md#L62` (docs at pin, contradicted).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/execution.ts#L9-L18` and `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/session/execution/local.ts#L10-L36` (process-local coordinator only). By directory listing, `packages/core/src/session/` at the Kilo pin has no `inbox.ts` and `execution/` holds only `local.ts`, while the opencode V2 pin has `packages/core/src/session/inbox.ts` and `execution/restart.ts` (P4 F5 cites `anomalyco/opencode@d898c048ae85:packages/core/src/session/execution/restart.ts#L33-L62`).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/session-resume/index.ts#L7-L11` (formats and majors) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/session-resume/index.ts#L120-L142` (detection).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/cloud-session.ts#L7-L35` (cloud fork and import).
**Retrieved:** 2026-10-21T01:56:09Z–2026-10-21T01:57:04Z
**Counter-evidence:** `git log` gives 2026-07-29 for Kilo's `packages/core/src/session/execution`, consistent with P4 F13's "July-2026 snapshot". The transcript-import mapping (`import.ts`, 632 lines) was not read, so fidelity (tool results, reasoning, errors) is UNVERIFIED.
**Implication for the spec:**
- The V1 dossier's persistence claims (SQLite, per-step git snapshots) still describe Kilo. The V2 recovery semantics that P4 credited to "opencode" do not transfer to Kilo, so H1 must treat the two as different recovery classes.
- Importing another harness's transcript is a hosting and interop feature P4 did not see in any product. It implies that Claude Code and Codex session files are de facto interchange formats. Heniochos's ledger should define an import adapter interface (R1, H1) with typed `unsupported` parts, as Kilo's parser has. Such an import is a migration or continuation aid, not replay: imported history carries no effect records.
**Outline delta:** CORRECTS P4 §3.2 persistence row (`partial(timebox)` → examined) and P4 §6 "Persistence" and "Restart recovery" cells for Kilo. EXTENDS OL-001 (Kilo resumes Claude Code and Codex sessions).

### F16 — Kilo's extension surface is V1's in-process plugin API with install scripts disabled, unpinned `@latest` resolution, Kilo-added `git:` specs and a marketplace, and no signing

**Claim:**
- `Hooks` offers these server hooks: `event`, `config`, `tool`, `auth`, `provider`, `chat.message`, `chat.params`, `chat.headers`, `permission.ask`, `command.execute.before`, `tool.execute.before`, `shell.env`, `tool.execute.after`, `experimental.chat.messages.transform`, `experimental.chat.system.transform`, `experimental.provider.small_model`, `experimental.session.compacting`, `experimental.compaction.autocontinue`, `experimental.text.complete`, `tool.definition`: 21 hooks, plus `dispose`.
- **Loading.** Plugins are loaded in process. Built-in plugins (Kilo gateway auth, provider plugins) are imported directly. External plugins are resolved by spec:
  - a path;
  - a `git:` spec, which Kilo resolves from a cached clone;
  - an npm spec. A bare name becomes `<name>@latest` and is installed by `@npmcli/arborist` into a cache directory with `ignoreScripts: true`.
- **Marketplace.** The Kilo marketplace installs three item types, `mcp`, `agent` and `plugin`, with path-escape checks on archives. No hash or signature verification was found by grep.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/plugin/src/index.ts#L225-L228`, `Kilo-Org/kilocode@5cc65d1212b0:packages/plugin/src/index.ts#L231-L232`, `Kilo-Org/kilocode@5cc65d1212b0:packages/plugin/src/index.ts#L263-L264`, `Kilo-Org/kilocode@5cc65d1212b0:packages/plugin/src/index.ts#L299` and `Kilo-Org/kilocode@5cc65d1212b0:packages/plugin/src/index.ts#L336` (hook declarations; the other names are declared at L236, L249, L259, L268, L272, L276, L284, L293, L307, L318 and L329 of the same file).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/plugin/index.ts#L124-L135` (applying a loaded plugin).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/plugin/shared.ts#L208-L224` (path, `git:` and `@latest`).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/core/src/npm.ts#L80-L93` (Arborist, `ignoreScripts: true`).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/marketplace/installer.ts#L395-L399` (item types).
- V1 baseline: "plugins (npm/local JS modules with ~20 hook points + custom tools …)" (`SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md#L18`).
**Retrieved:** 2026-10-21T01:57:04Z–2026-10-21T01:57:46Z
**Counter-evidence:** The hook list was read through grep of the declaration lines, not each signature. Kilo's skills loader (`kilocode/skills/`) was not read; P4 F16 already covers the skill-shell approval class.
**Implication for the spec:** The same install policy as opencode V2 (`ignoreScripts`, no signing: P4 §2.2), but with `@latest` resolution, so a plugin's code can change between launches without any change in config. S6 should require pinned versions (or a lockfile entry) plus a recorded integrity digest for every installed extension, and a re-consent when the digest changes (compare Gemini CLI's consent diff, F9).
**Outline delta:** CORRECTS P4 §3.2 extension row (`partial(timebox)` → examined). CONFIRMS the V1 dossier's hook count at Kilo's pin.

### F17 — The Agent Manager runs parallel sessions in git worktrees on one shared backend; a model can start them through a tool; the only thing propagated to children is the sandbox policy, through a single-use capability token

**Claim:**
- **Spawn paths.**
  - The user starts sessions from the Agent Manager panel.
  - The model can call the `agent_manager` tool (`action: start`, `mode: worktree | local`, 1–20 `tasks`, optional `versions` for same-prompt comparison). The tool:
    - resolves each task's model;
    - raises an `agent_manager` *permission ask* (patterns and "always" keyed by mode);
    - issues a sandbox-inheritance token for the calling session;
    - publishes an `AgentManagerEvent.Start` for the VS Code host.
  - The host creates each session with `session.create({ directory, platform, metadata, agent?, sandboxInheritanceToken? })`.
- **Isolation.**
  - In worktree mode, each session gets a branch and a worktree under `{projectRoot}/.kilo/worktrees/` (`git worktree add -b <branch> <path> <startRef>`).
  - `.env` and `.env.*` files from the repository root are copied into each worktree before the setup script runs.
  - All Agent Manager sessions share **one** `kilo serve` process per VS Code host. Only directory-keyed `InstanceState` is isolated, while state held in service closures (for example Snapshot `trackState`) is shared across worktrees.
  - Multi-version runs are capped at 4 worktrees.
- **Budget and authority propagation.**
  - The token is held in process memory, expires in 24 hours, and is consumable once per task (`remaining = max(1, count)`).
  - On `session.create`, the server consumes it. The child is recorded with `sourceID` and `sourceDirectory`, and `SandboxPolicy.inherit` intersects the source's sandbox snapshot into the child: writable paths intersected, `deny` dominates, and allowlisted hosts intersected. An invalid token is a hard failure.
  - Nothing else is propagated: no token, cost or step budget, and no permission ruleset. The create body carries only directory, platform, metadata and agent.
**Status:** VERIFIED (mechanism); PARTIALLY VERIFIED (that permissions are not inherited is a derivation from the create body, not a runtime check)
**Evidence class:** inspected-code, official-docs (docs at pin), derivation
**Evidence:**
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/tool/agent-manager.ts#L61-L80` (start parameters, 1–20 tasks) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/tool/agent-manager.ts#L489-L515` (ask, token, event).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/src/agent-manager/session-create.ts#L10-L23` (create body), `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/src/agent-manager/WorktreeManager.ts#L1-L7` (worktree root), `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/src/agent-manager/WorktreeManager.ts#L483-L484` (`worktree add -b`), `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/src/agent-manager/env-copy.ts#L1-L11` (`.env` copy) and `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/src/agent-manager/multi-version.ts#L22-L54` (version cap).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/inheritance.ts#L11-L40` (token TTL, single use per task).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/session.ts#L816-L837` (consume, invalid-token failure, `sourceID`) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/session/session.ts#L658-L661` (inherit at create).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L470-L489` (intersection) and `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/kilocode/sandbox/policy.ts#L520-L543` (inherit from source directory).
- `Kilo-Org/kilocode@5cc65d1212b0:packages/kilo-vscode/AGENTS.md#L165-L181` (docs at pin: 4 versions, `.kilo/agent-manager.json`, shared backend) and `Kilo-Org/kilocode@5cc65d1212b0:AGENTS.md#L54` (docs at pin: shared service-closure state).
**Retrieved:** 2026-10-21T01:57:57Z–2026-10-21T01:59:33Z
**Counter-evidence:**
- `intersect` sets `enabled: parent.enabled || child.enabled`, so a child can only gain confinement, which is correct.
- The token lives in a process-local `Map`, so after a backend restart any pending token is lost and creation fails closed ("Invalid sandbox inheritance token").
- The `agent_manager` ask is an ordinary permission. Under `kilo run --auto` it would be auto-approved (P4 F16), though the tool is meaningful only with a VS Code host listening.
- The webview side (`webview-ui/agent-manager/`) and `orchestration-*.ts` were not read.
**Implication for the spec:** This is the Q-33 positioning gap, now closed. Kilo's Agent Manager is *workspace* fan-out (worktrees plus one backend), not process or sandbox isolation. Its one strong idea is a **capability token that binds a spawned run to its parent's authority**:
- single use per child;
- expiring;
- intersected, never widened.

W1 and S3 should generalise the token to the whole authority grant (tools, permissions, sandbox, egress) and add what Kilo lacks:
- budget propagation, as a child slice of the parent's token, cost and wall-clock budget;
- a durable token, recorded on the ledger, so that a spawn survives restart;
- isolation choices beyond a shared backend.

Copying `.env` files into every worktree is the pattern to avoid: it multiplies secrets on disk and widens what any one sandboxed session can read (S1, P4 F14 counter-evidence).
**Outline delta:** CORRECTS P4 §3.2 multi-agent row (`partial(timebox: Agent Manager not read)` → examined). EXTENDS landscape §2.1 row "Kilo CLI" (Agent Manager: model-callable, worktree fan-out, sandbox-token inheritance, no budget).

### F18 — Kilo's Task subagents attenuate authority from the parent, unlike opencode V2's, but still receive no budget

**Claim:**
- The `task` tool enforces `subagent_depth`, with a default of 1. It refuses to resume a `task_id` that is not a child of the caller, and it accepts only subagent-mode agents.
- The child's permission ruleset merges three things:
  - the parent *session's* `deny` rules and `external_directory` rules (`deriveSubagentSessionPermission`), plus `todowrite` and `task` denies unless the subagent declares them;
  - denies for configured primary-only tools;
  - "edit/bash/MCP restrictions from calling agent" (`KiloTask.inherited`).
- The sandbox is inherited by intersection.
- The model defaults from the parent message.
- Background subagents need `KILO_EXPERIMENTAL_BACKGROUND_SUBAGENTS=true`.
- No step, token or cost budget is passed. A grep of `task.ts` for `steps` and `budget` finds none.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/task.ts#L116-L118` (background flag), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/task.ts#L123-L137` (depth), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/task.ts#L165-L172` (no cross-session resume), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/tool/task.ts#L195-L215` (permission merge, sandbox inherit), `Kilo-Org/kilocode@5cc65d1212b0:packages/opencode/src/agent/subagent-permissions.ts#L14-L27`.
**Retrieved:** 2026-10-21T01:57:57Z–2026-10-21T01:59:33Z
**Counter-evidence:** `KiloTask.inherited` and `KiloTask.merge` bodies were not read, so the exact restriction set is taken from the comment and call shape.
**Implication for the spec:** Within one product family, the fork attenuates and the rewrite does not (P4 §2.2: V2 "no attenuation from the parent"). This is direct evidence for P2 REQ-POS-216 (attenuation) as an implementable default, not a research idea. W1 should define child authority as `parent deny rules ∪ child declared grants ∩ parent grants`, plus budget slicing, which neither variant has.
**Outline delta:** CORRECTS P4 §6 "Subagents" cell for Kilo ("as V1; sandbox policy intersected") → deny-rule attenuation plus sandbox intersection.

### 3.4 Kilo against the opencode V2 pin and the 2026-08 V1 dossier

"V1 dossier" means `SteveVitali/coding-agent-harness-study@098da71c8dbd:research/03-opencode.md` (baseline `anomalyco/opencode@66fdd51f0d6d`). The V2 column restates P4 findings at `anomalyco/opencode@d898c048ae85`. The tag column grades the V1 dossier claim at Kilo's pin (§8.5).

| # | Dimension | V1 dossier claim | Kilo at `5cc65d1212b0` | opencode V2 at `d898c048ae85` (P4) | Tag (V1 claim at Kilo) |
|---|---|---|---|---|---|
| K1 | Loop | `runLoop` `while (true)`; exit on non-`tool-calls` finish (L27) | Same shape plus `plan_exit`, compaction cap, malformed-call breaker (F12) | Durable drain, one step per model call (P4 F1) | CONFIRMS |
| K2 | Doom-loop guard | 3 identical calls force an ask (L33) | Present, threshold 3, `doom_loop` ask (F12) | Absent (P4 §7 R3) | CONFIRMS |
| K3 | Retry | Provider-aware retry with status events (L38) | 5 attempts; retry-after effectively uncapped (F12) | 10 attempts; retry-after ≤ 15 min; timeout cap 3 (P4 F2) | CONFIRMS (adds limits) |
| K4 | Tool-call repair | Lowercase, else hidden `invalid` tool (L32) | Lowercase, else surface the error (F13) | Schema-guided repair (P4 §2.2) | CORRECTS |
| K5 | Edit | 9-stage cascade plus disproportionate refusal (L67) | Same 9 replacers and refusal (F13) | 3 stages (P4 F9) | CONFIRMS |
| K6 | LSP after edit | Diagnostics in tool output (L64) | Present (F13) | TODO (P4 F9) | CONFIRMS |
| K7 | Truncation | Limits plus spill files (L71) | 2 000 lines / 50 KB, spill plus delegate hint (F13) | 2 000 lines / 50 KiB, spill (P4 §2.2) | CONFIRMS |
| K8 | MCP | SDK 1.29.0 (patched); revision implicit; `roots` only (L62) | SDK 1.31.0 (patched) → 2025-11-25; `roots` only (F14) | SDK 2.0.0; legacy, auto or 2026-07-28 (P4 F12) | CORRECTS (SDK, revision); CONFIRMS (`roots`) |
| K9 | ACP | v1, SDK 0.21.0; load, fork, list, resume, close (L63) | Same (F14) | v1, SDK 1.6.0; same set (P4 F12) | CONFIRMS |
| K10 | Server auth | Optional Basic via `OPENCODE_SERVER_PASSWORD` (L16) | Optional Basic via `KILO_SERVER_PASSWORD`; VS Code sets a random one (F14) | Managed loopback service with generated credential (P4 F10) | CONFIRMS (renamed) |
| K11 | Store | SQLite `opencode.db` via Drizzle (L17) | SQLite `kilo.db` (channel-suffixed); in-tree guide says JSON (F15) | SQLite event log plus projections (P4 F6) | CONFIRMS (renamed) |
| K12 | Restart recovery | not stated | None: no claim, no inbox (F15) | Write-ahead claim, 10-attempt resume budget (P4 F5) | n/a (new dimension) |
| K13 | Plugins | npm or local modules, about 20 hooks (L18) | Same API; `ignoreScripts`, `@latest`, `git:` specs, marketplace (F16) | Effect and Promise plugin APIs with transform hooks (P4 §2.2) | CONFIRMS |
| K14 | Subagents | Isolated child sessions, `task_id` resume, background (L80) | Depth 1; deny-rule attenuation; background behind a flag (F18) | Depth 1; no attenuation (P4 §2.2) | CONFIRMS (adds attenuation) |
| K15 | Multi-session orchestration | not in the dossier | Agent Manager: worktree fan-out on a shared backend, sandbox token (F17) | not examined in P4 | n/a (Kilo-only) |
| K16 | Cross-harness import | "Drive another complete agent: partial" (L59) | Imports Claude Code and Codex transcripts (F15) | not seen | n/a (Kilo-only) |

The "Lxx" locators in the V1 column are file lines of the dossier at the study pin, read between 2026-10-21T01:54:28Z and 01:54:54Z.

## 4. Qwen Code protocols and hosting surface

### 4.1 Scope and slice row

This section closes the Q-33 positioning gap in Qwen's protocols slice. P4 marked that slice examined, but it had read only the head of `qwen-serve-protocol.md`, none of `daemon/09-event-schema.md`, only the header of `routes/a2a.ts`, and nothing of `managed-agent-server` (P4 F18 and F23 counter-evidence; P4 "What I did not examine"). Qwen's other slices are unchanged from P4 §4.2. Its two partial slices (loop, extension) are design-stage gaps for K1 and S6 (Q-33 record).

The search pass at 02:03Z returned 5 locators. Direct listing then found the session-agent adapters and Agent Host routes, which P4 had not seen. Package: `@a2a-js/sdk` `^1.1.0` (manifest range; not resolved against the lockfile here).

| slice | status | verdict (one line) | key citations | defaults | Heniochos part · steal / avoid / integrate | minutes / reads |
|---|---|---|---|---|---|---|
| protocols (hosting surface) | examined (P4 + P4r1) | Versioned daemon contract: `GET /capabilities` with `protocolVersions` and feature tags. A typed SSE envelope `{id, v, type, data}` with a closed vocabulary, forward-compatible unknowns, epoch-paired cursors, four resync reasons and id-less control frames. A2A inbound v1.0 as JSON-RPC only, with per-caller hashed grants and no streaming or push. The daemon also **hosts Claude Code and Codex** as session-agent programs, locally or on enrolled remote Agent Hosts. A Java multi-tenant control plane (`managed-agent-server`) fronts `qwen serve --profile hosted-harness` (F19–F22) | `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L5-L7`, `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L1325-L1349`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/types.ts#L90-L101`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L654-L676` | loopback `127.0.0.1:4170`; A2A off until a workspace enables collaboration | hosting, expose, interop, ledger · steal the event contract and resync vocabulary; integrate (host Qwen); compete (Qwen hosts other harnesses) | 2.5 / 27 |

### 4.2 Findings

### F19 — The daemon's wire contract is explicitly versioned and forward-compatible: a capabilities document, a typed event envelope with a closed vocabulary, epoch-paired cursors and four named resync reasons

**Claim:**
- **Capabilities.** `GET /capabilities` returns:
  - `v: 1`;
  - `protocolVersions: { current: "v1", supported: ["v1"] }`;
  - a `mode` and a `features` list of about a hundred tags;
  - `limits` (for example `maxSessionsPerWorkspace` 32, `maxTotalSessions` 800, `maxPendingPromptsPerSession` 5);
  - the registered workspaces with `trusted` flags.
  Clients "**must** gate UI off `features`, not off `mode`".
- **Envelope.** Every SSE frame on `GET /session/:id/events` has the envelope `{ id, v, type, data, originatorClientId?, _meta? }`, with `v: 1` = `EVENT_SCHEMA_VERSION`. `type` comes from a closed, version-pinned set in the TypeScript SDK. Unknown types are counted (`unrecognizedKnownEventCount`) rather than rejected. `_meta.serverTimestamp` is stamped once at publish for cross-client ordering.
- **Vocabulary.** The vocabulary covers six groups:
  - session lifecycle: `session_died` and `session_closed` (both terminal), `session_snapshot`, and `session_recording_degraded` when the transcript writer stops after a write failure;
  - permission mediation: `permission_request`, `permission_resolved`, `permission_already_resolved`, `permission_partial_vote`, `permission_forbidden`;
  - MCP guardrails (budget warnings, refused batches, restarts);
  - mutation notices (memory, agents, approval mode, tools, settings, trust);
  - prompt-queue and turn events (`pending_prompt_*`, `turn_complete`, `turn_error`, `prompt_cancelled`, `session_rewound`);
  - shell commands.
- **Control frames.** Id-less synthetic frames carry stream control: `client_evicted`, `slow_client_warning` at 75% of the frame or byte budget, `stream_error`, `history_truncated`, `replay_complete` and `state_resync_required`.
- **Resync.** Resync has four reasons, each with a defined position in the frame order and defined cursor fields: `epoch_reset`, `seeded_replay_not_in_ring`, `ring_evicted`, `replay_budget_exceeded`.
  - Clients send `Last-Event-ID` together with `X-Qwen-Event-Epoch`, so a cursor from a previous daemon instance is never mistaken for a caught-up one.
  - The SSE handshake returns `X-Qwen-SSE-Stream-Id` for lineage. Heartbeats come every 15 s.
- **Provenance.** Tool-call payloads carry `_meta.provenance` (`builtin | mcp | subagent`) and, for MCP, the server id.
- **Trust scope.** The protocol states that "Workspace trust is not an ACL: a client holding the daemon token can read every registered workspace surface allowed by this policy".
**Status:** VERIFIED (as documented contract); the route and bus implementations behind it were read only where P4 cited them (P4 F18)
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L202-L215` (feature-tag rule and list head), `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L1325-L1349` (`/capabilities` shape) and `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L334` (trust is not an ACL).
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L4163-L4170` (cursor, epoch and client-id headers) and `QwenLM/qwen-code@82bd240ad0d3:docs/developers/qwen-serve-protocol.md#L4180-L4193` (stream id, envelope, heartbeat).
- `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L5-L7` (envelope, closed set, forward compatibility), `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L26-L31` (session events), `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L37-L42` (synthetic frames), `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L48-L71` (resync reasons and ordering), `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L88-L92` (permission events), `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L268-L287` (server timestamp) and `QwenLM/qwen-code@82bd240ad0d3:docs/developers/daemon/09-event-schema.md#L295-L304` (tool provenance).
**Retrieved:** 2026-10-21T02:03:19Z–2026-10-21T02:05:08Z
**Counter-evidence:**
- `protocolVersions.supported` lists only `v1`, so there is no second version yet to show the negotiation rule working.
- The event schema is "v1" while the capability list keeps growing, so additive change is carried by feature tags, not by the version.
- The bus implementation of the four resync reasons was not re-read here.
**Implication for the spec:** This is the most complete harness-to-client event contract read in P4 or P4r1. U4 and R2 can adopt its shape almost directly:
- versioned envelope with closed vocabulary;
- feature tags for additive capability, with UI gated on tags;
- monotonic ids with an *epoch* paired to the cursor;
- typed, non-terminal resync reasons with defined frame order;
- id-less control frames for backpressure;
- server timestamps;
- per-tool provenance.

It extends P4 REQ-POS-422 (replay window and resync) with the epoch and reason vocabulary. The `session_recording_degraded` event is the opposite of Gemini CLI's silent stop on a full disk (F6): Heniochos should surface a ledger write failure as a typed, replayable event. "Trust is not an ACL" is a warning for U4: a daemon token is whole-daemon authority unless routes are scoped per principal.
**Outline delta:** EXTENDS P4 F18 (the event schema now read) and landscape §3.1 (engine/UI split: a published client event contract).

### F20 — Qwen's daemon already hosts third-party harnesses: Claude Code and Codex run as session-agent programs through per-program adapters, locally or on remote Agent Hosts, with approvals relayed to a person

**Claim:**
- **Programs.** A workspace agent's execution names a program: `'qwen' | 'codex' | 'claude'`, labelled "Qwen Code ACP", "Codex CLI" and "Claude Code ACP". It runs in `mode: 'local'` or `mode: 'managed-host'` with a list of host ids.
- **Probe.** `program-probe.ts` treats `qwen` as always available. It looks up `claude` and `codex` on `PATH` (or `QWEN_AGENT_CLAUDE_PATH` / `QWEN_AGENT_CODEX_PATH`), runs `--version` with a 10 s bound, and compares against minimum versions. Results are cached for 60 s.
- **Adapters.** A program → adapter registry implements one `AgentAdapter` contract:
  - **`qwen`**: a hidden ACP session per (chat session, agent) on the daemon's own bridge.
  - **`claude`**: one Claude Code process per turn: `claude -p --output-format stream-json --input-format stream-json --verbose --permission-mode default --permission-prompt-tool stdio --disallowedTools AskUserQuestion`, with `--resume <session_id>`. Each `can_use_tool` control request is relayed to the person through `awaitPermission`.
  - **`codex`**: one `codex app-server --listen stdio://` process per turn, speaking JSON-RPC 2.0 (`initialize`, `thread/resume` falling back to `thread/start`, `turn/start`). It sets `approvalPolicy: 'on-request'` and `sandbox: 'read-only'` explicitly, and holds each approval request's JSON-RPC id open until the person answers.
- **Process plumbing.** Shared plumbing spawns each program in its own process group, caps NDJSON lines, and scrubs inherited Claude Code session markers (`CLAUDECODE`, `CLAUDE_CODE_SESSION_ID`, …) and per-run tokens from the child environment. The rest of the environment is passed through.
- **Remote hosts.** Agent Host protocol v2 lets a remote `qwen serve` enrol with a workspace's coordinator and then:
  - heartbeat (presence, program probe, lease renewal, cancellation, permission decisions);
  - long-poll for a session turn;
  - long-poll for decisions while a turn waits on a person;
  - stream ordered event batches;
  - post the result.
- **Provenance and self-assessment.** The adapters state that they follow another open-source project's backends ("Multica"), with "one deliberate difference": Multica bypasses or auto-accepts permissions, and Qwen relays them. The Claude adapter marks its approval relay as `TODO(multi-agent): verify against real claude CLI`.
**Status:** VERIFIED (static: adapter argv, approval settings, probe, host protocol shape); the relay's runtime behaviour is UNVERIFIED (Qwen's own TODO)
**Evidence class:** inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/types.ts#L90-L101` (programs, labels) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/types.ts#L150-L161` (local or managed-host execution).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/program-probe.ts#L7-L16`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/program-probe.ts#L28-L36` (probe).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/index.ts#L8-L13` (registry) and `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/qwen-acp.ts#L8-L17` (`qwen` adapter).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/claude-cli.ts#L8-L17` (approval relay, Multica difference) and `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/claude-cli.ts#L93-L115` (argv, TODO).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/codex-app-server.ts#L8-L24` (JSON-RPC, approval contract), `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/codex-app-server.ts#L123-L131` (argv) and `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/codex-app-server.ts#L889-L890` (`on-request`, `read-only`).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/agent-process.ts#L8-L10` and `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/session-agents/adapters/agent-process.ts#L282-L303` (environment scrub).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/agent-hosts.ts#L7-L17` (Agent Host protocol v2).
**Retrieved:** 2026-10-21T02:03:35Z–2026-10-21T02:05:08Z
**Counter-evidence:**
- The environment scrub is a denylist of Claude markers, not an allowlist, so provider keys in the daemon's environment reach the hosted Claude or Codex process (derivation, as for Kilo in P4 F14).
- The Claude approval relay is self-declared unverified.
- Orchestrator, run-queue, host enrolment storage and `transcript-replay.ts` were not read.
- The Multica attribution was not followed into Multica's code; see §7 for the discovery row.
**Implication for the spec:** This changes P12's competitive reading.
- **Competitor overlap.** A shipping open-source harness already implements Heniochos's "host third-party harnesses" pillar (A3 hosting; brief §hosting) for two of the brief's named products, Claude Code and Codex. It drives each through that product's own machine interface (stream-json `-p` mode and the `app-server` JSON-RPC), with remote execution hosts and approval relay.
- **Steal.** Five design points:
  - a per-program adapter contract;
  - a version probe with minimum versions;
  - one process per turn with native resume ids;
  - explicit approval settings that a user's own config cannot weaken (`approvalPolicy` set to `on-request` because `never` would bypass the approver);
  - holding the approval's JSON-RPC id open until a principal answers.
- **Avoid.** The denylist environment.
- **H1 adapters.** Every H1 adapter needs an "approval-weakening config" check of this kind, and a conformance test that the hosted product actually emits approval requests in the mode chosen.
- **Differentiation.** Heniochos is not first to host other harnesses. Its differentiation must rest on the ledger (one run record across hosted programs), the authority model and the library shape (T4, T10), not on "can host Claude Code and Codex".
**Outline delta:** EXTENDS OL-001 and OL-060: Qwen Code is also a *hosting platform* for Claude Code and Codex, not only a harness to host. CONTRADICTS any landscape reading that third-party-harness hosting is unoccupied among open TS harnesses (landscape §3.1; input to P12).

### F21 — A2A inbound is v1.0 over JSON-RPC only, authenticated per caller with hashed grant secrets, and implements send, get, list and cancel; streaming, push notifications and resubscribe are refused

**Claim:**
- **Routes.** The daemon serves the public Agent Card at `/.well-known/agent-card.json`. It mounts `POST /a2a/v1` with content type `application/a2a+json`, binding `JSONRPC`, and sets an `A2A-Version: 1.0` response header.
- **Authentication.** It needs four headers: `Authorization: Bearer <≥32 chars>`, `x-qwen-caller-id`, `x-qwen-agent-id` and `x-qwen-workspace-id`. The handler:
  - checks workspace trust *before* reading the workspace's settings;
  - checks that collaboration is enabled for that workspace;
  - verifies the grant against a store of SHA-256-hashed secrets compared in constant time;
  - rate-limits per caller.
  A request that fails any check falls through as unauthenticated.
- **Methods.**
  - `sendMessage` creates or continues a daemon chat session, with `contextId` = session.
  - `getTask`.
  - `listTasks`: filtered by context and state, page size 1–100, offset tokens.
  - `cancelTask`: reports `runsStillLive` in a Qwen extension.
  - The extended Agent Card is per caller and refused if the caller has no skills.
  - `sendMessageStream`, every push-notification method and `resubscribe` throw "unsupported", and the card advertises streaming false.
- **State mapping.** Run states map exhaustively, and an unmapped status fails to compile:
  - `queued → SUBMITTED`, `running → WORKING`;
  - `awaiting_approval → INPUT_REQUIRED` (answered only by the workspace owner);
  - `completed → COMPLETED`;
  - `failed | offline → FAILED`, `cancelled → CANCELED`.
- **No version check.** No check of a request-side `A2A-Version` header was found: the grep for `A2A-Version` hits only the two response-header writes.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L8-L16` (scope), `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L167-L177` (headers) and `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L181-L210` (trust first, opt-in, grant check).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L568-L579`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L595-L628`, `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L630-L652` and `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L654-L676` (methods; unsupported set).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/src/serve/routes/a2a.ts#L686-L708` (card route, headers).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-contract.ts#L37`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-contract.ts#L48`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-contract.ts#L51`, `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-contract.ts#L54` (version, binding, card path, content type) and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-contract.ts#L101-L135` (state mapping).
- `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-grants.ts#L31-L32` and `QwenLM/qwen-code@82bd240ad0d3:packages/core/src/agents/workspace-agents/a2a-grants.ts#L40` (hashed secret, constant-time compare).
- `QwenLM/qwen-code@82bd240ad0d3:packages/cli/package.json#L44` (`@a2a-js/sdk` ^1.1.0).
**Retrieved:** 2026-10-21T02:05:08Z–2026-10-21T02:05:51Z
**Counter-evidence:** Conformance to the pinned A2A v1.0.1 schema (A2 standards pin) was not tested. "1.0" is the declared version, and the SDK range `^1.1.0` refers to the JS SDK's own versioning. The session port (`a2aSendMessage` and the rest, in core `a2a-server.ts`) was not read.
**Implication for the spec:** For H2 (expose A2A) and L2, this is a working v1.0 server profile to test against. It also sets a scope precedent: a v1.0 A2A server can legitimately ship *without* streaming or push, as long as the card says so and the methods refuse explicitly. Per-caller grants (caller id, hashed secret, target agent, opt-in per workspace) are a concrete A2A authority model for S3. The `awaiting_approval → INPUT_REQUIRED` mapping confirms P4 REQ-POS-420. Heniochos should add a request-side version check, because Qwen accepts any client version silently.
**Outline delta:** EXTENDS P4 F23 (A2A message handling now read). The P4 observation obligation OBS-P4-004 is discharged for its A2A and event-schema parts; the bwrap/Landlock argv part stays open.

### F22 — `managed-agent-server` is a Java multi-tenant control plane for a "Hosted Harness" profile of `qwen serve`, with durable operations, idempotency keys, versioned events and a replay floor; its own README calls it incomplete

**Claim:**
- **Shape.** `packages/managed-agent-server` is a "standalone Spring Boot control plane for the Qwen Code Hosted Harness": Java 21, Maven, MySQL 8.
  - It talks to a separately launched `qwen serve --profile hosted-harness`, configured by `QWEN_MANAGED_AGENT_HARNESS_BASE_URL` (default example `http://127.0.0.1:4170`) and a harness token.
  - A Runtime Broker owns execution bindings.
- **Tenancy.** On loopback it trusts an upstream-asserted `X-Qwen-Tenant-Id` header. Leaving loopback requires either HMAC-signed requests or an authenticated gateway; the default `auto` mode refuses to start on a non-loopback address.
- **API.** The public API (`/v1/agents/sessions`, `/v1/agents/{id}` for immutable agent-definition revisions, turns, operations) comes from one OpenAPI file checked by contract tests.
  - Requests carry `Idempotency-Key`.
  - Close, archive, delete, input submission and cancel are durable operation rows read back through `/operations/{operationId}`.
  - Events keep "the schema and projection versions they were accepted with". A cursor below the durable replay floor gets `409 cursor_expired` or a `resync_required` frame. A `stream.reconciled` event announces output retracted after harness recovery.
- **Status.** "This is not complete Workspace lifecycle, in-flight recovery or distributed provisioning support."
**Status:** VERIFIED (as documented at pin)
**Evidence class:** official-docs (docs at pin)
**Evidence:**
- `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L5-L14` (purpose, tenancy, auth modes) and `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L34-L43` (integration status).
- `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L45-L75` (API contract, event versions, replay floor, reconciliation).
- `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L216-L225`, `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L233-L245` and `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L247-L259` (prerequisites, harness launch, idempotent create) and `QwenLM/qwen-code@82bd240ad0d3:packages/managed-agent-server/README.md#L261-L277` (durable operations).
**Retrieved:** 2026-10-21T02:05:08Z–2026-10-21T02:05:51Z
**Counter-evidence:** No Java code was read. The tenancy, idempotency and recovery claims are README statements, and the README itself scopes them as partial. It mentions Aliyun OSS as the default object store for tool publication (README L117 by grep), which ties a deployment to one cloud by default.
**Implication for the spec:** Qwen's direction mirrors the vendor convergence P4 F27 described for Google, with one difference: the hosted harness stays open source and the control plane is a separate service. For Heniochos this is a competitor to the hosted layer (W-stream, U4), and its contract choices are worth matching or beating:
- idempotency keys on every command;
- durable operation records;
- events stamped with schema *and* projection versions;
- a durable replay floor that projection rebuilds never reset;
- an explicit "output retracted" reconciliation event after recovery.

The last is a ledger requirement (R1, R2) that no other P4 product states.
**Outline delta:** EXTENDS landscape §2.1 row "Qwen Code" (a managed multi-tenant control plane exists in-tree) and P4 "What I did not examine" (`managed-agent-server` now read at README level).

## 5. Changes to P4 conclusions (proposed; P4 stays frozen)

Each row is a proposed finding for the coordinator (findings.csv below). "Supersedes by reference" means the P4 row should be read through this note.

| # | P4 location | P4 said | P4r1 reading | Basis | Proposed finding |
|---|---|---|---|---|---|
| C1 | §5.2 persistence row (Gemini CLI) | `n/a(timebox)` | Examined: a JSONL transcript log with no schema version and no pre-execution records; recording stops silently on ENOSPC; checkpointing is opt-in and covers only edit calls that reach the approval prompt | F6, F7 | FND-P4r1-001 |
| C2 | §5.2 loop, tools, extension rows (Gemini CLI); §6 cells "Budgets", "Retry", "Parallel tools", "Edit", "Persistence", "MCP client" | partial or "—"; "Subagents: 30 turns and 10 minutes" in the Budgets cell | Top-level sessions are unbounded by default (`maxSessionTurns` −1); `MAX_TURNS` bounds recursion only. Retry is 10 attempts at 5–30 s. Contiguous parallel batches. 4-stage edit cascade with the LLM fixer off. MCP revision 2025-06-18 | F1–F5 | FND-P4r1-002 |
| C3 | §3.2 loop, tools, persistence, extension, multi-agent, protocols rows (Kilo); §6 "as V1" cells | partial(timebox) or "as V1" | Examined and cited. V1 shape confirmed: doom-loop ask kept, 9 replacers, LSP, SQLite (`kilo.db`), V1 plugin hooks (21). Retry-after is uncapped, there is no restart recovery, Task subagents attenuate, and MCP is SDK 1.31.0 (revision 2025-11-25) | F12–F18, §3.4 | FND-P4r1-003 |
| C4 | F13 ("non-sandbox slices track upstream V1") | Counter-evidence: "V2 core packages are partly wired in, so the V1-line label is approximate" | The label holds for recovery: the V2-core snapshot lacks `inbox.ts` and `execution/restart.ts`, so V2's durable admission and restart claim do not transfer to Kilo | F15 | FND-P4r1-003 |
| C5 | §3.2 multi-agent row (Kilo); §6 "Subagents" cell | "Agent Manager not read"; "as V1; sandbox policy intersected" | Agent Manager: model-callable worktree fan-out on one shared backend, a single-use sandbox-inheritance token, no budget, `.env` copied into each worktree. Task subagents attenuate by deny rules | F17, F18 | FND-P4r1-004 |
| C6 | F27 and §8 ("Antigravity CLI is a docs-only competitor with no hosting route verified"); FND-P4-008 | No hosting route | Two documented routes: headless stream-JSON (no in-band approvals; soft-deny exits 0) and an ACP agent installed from Zed's ACP Registry (partially verified by composing two vendors' docs) | F11 | FND-P4r1-005 |
| C7 | §8 OL-060 verdict for Qwen Code ("compete + host … integrate as dependency: no") | compete and host | Unchanged, plus a new fact for P12: Qwen is itself a **hosting platform** for Claude Code and Codex (session-agent adapters, remote Agent Hosts) and has a Java multi-tenant control plane in-tree | F20, F22 | FND-P4r1-006 |
| C8 | F18 and F23 counter-evidence; OBS-P4-004 | Event schema, most of the protocol reference and A2A handling unread | Read: versioned capabilities, typed envelope, epoch-paired cursors, four resync reasons; A2A v1.0 JSON-RPC with per-caller hashed grants and no streaming or push. OBS-P4-004 is discharged for its event-schema and A2A parts; the bwrap/Landlock part stays open | F19, F21 | FND-P4r1-007 |
| C9 | §6 "ACP" cells | Gemini "Agent (SDK 0.16.1)"; Kilo "Agent v1, SDK 0.21.0" | All three opencode-family and Gemini agents answer `protocolVersion: 1` but differ in session capabilities: Gemini `loadSession` only, Kilo and V2 the full set. Gemini returns the version without comparison and maps loop detection to `max_turn_requests` | F10, F14 | FND-P4r1-008 |
| C10 | P4 REQ-POS-419, REQ-POS-422, REQ-POS-424, REQ-POS-425 | as emitted | Not withdrawn. Each is extended by a P4r1 requirement: MCP floor 2025-06-18 (REQ-POS-722); epoch and resync vocabulary (REQ-POS-718); approval-weakening config and soft-deny handling (REQ-POS-714, REQ-POS-715); hooks under hash acknowledgement (REQ-POS-709) | F5, F19, F20, F11, F8 | — |

No P4 finding is contradicted. P4 F25 (Gemini subagents), F26 (Gemini A2A client) and F28 (Gemini telemetry and policy defaults) were not re-read and stand. No P4 requirement is withdrawn.

**OL-060 verdicts after P4r1.**

| Product | Compete | Host | Integrate as dependency | Change from P4 |
|---|---|---|---|---|
| opencode | yes | yes (ACP v1 or HTTP) | no | none (not re-read) |
| Kilo CLI | yes | yes (ACP v1, full session set; or `kilo serve` HTTP with an explicit password) | no | host route detailed (F14) |
| Qwen Code | yes, **including in hosting** (it hosts Claude Code and Codex) | yes (`qwen --acp`, or the daemon's versioned HTTP/SSE contract, or A2A v1.0) | no | the competitor role widens (F20) |
| Gemini CLI | yes | yes (ACP v1, `loadSession` only; isolate the child's settings) | no | host constraints added (F10) |
| Antigravity CLI | yes (docs-only) | black-box: headless stream-JSON, or ACP via the registry entry (partially verified) | no | hosting route now documented (F11) |

## 6. Steal / avoid / integrate delta (A3 parts)

These items add to P4 §8 (items 1–40). Numbering continues from P4.

| # | Item | Verdict | A3 part | Finding | Next owner |
|---|---|---|---|---|---|
| 41 | A turn cap that bounds only internal recursion, with unbounded sessions by default | avoid | kernel, budget | F1 | K1 |
| 42 | Graded loop detection: deterministic call-cycle and output-repetition detectors, an optional costed model judge, steer once and then a typed stop | steal | kernel | F2 | K1 |
| 43 | Stuck-turn guards as permission prompts (Kilo's `doom_loop` ask is inert under auto-approval) | avoid (make them typed exits) | kernel, authority | F12 | K1, S3 |
| 44 | Malformed-call breaker and per-turn compaction cap | steal | kernel, context | F12 | K1, K2 |
| 45 | Provider retry-after honoured without a cap | avoid | model | F12 | K4 |
| 46 | Model-settable `wait_for_previous` as a complement to a kind classifier | steal (classifier stays authoritative) | tools | F3 | K3 |
| 47 | Short deterministic edit cascade with a fuzzy floor, complexity bound and disproportionate-match refusal; winning strategy logged | steal | tools, evals | F4, F13 | K3, E1 |
| 48 | LSP diagnostics after edit (kept by Kilo, dropped by V2) | steal (optional hook) | tools | F13 | K3, K6 |
| 49 | Output spill to a file with a path handle and a bounded recap | steal (as a ledger artifact) | tools, ledger | F5, F13 | K3, R1 |
| 50 | Append-only `$rewindTo` and `$patch` records for history edits | steal | ledger | F6 | R1 |
| 51 | A transcript log with no schema version, no pre-execution records, and a silent stop on disk full | avoid | ledger | F6 | R1 |
| 52 | Shadow-git workspace snapshots that leave the user's `.git` untouched | steal (snapshot every mutating call; scope restore) | effects | F7 | R3 |
| 53 | Repository hooks warned about once and then auto-trusted | avoid | trust | F8 | S6 |
| 54 | Claude-Code-style hook names and a `CLAUDE_PROJECT_DIR` compatibility variable | integrate (publish a compatibility map) | compose | F8 | K5 |
| 55 | Consent by diff of a rendered capability summary; HMAC-protected install records | steal (summary must cover every executable surface) | trust | F9 | S6 |
| 56 | `@latest` plugin resolution | avoid | trust, distribution | F16 | S6 |
| 57 | ACP capability differences behind one `protocolVersion: 1` | integrate (adapter branches on capabilities) | hosting | F10, F14 | H1 |
| 58 | ACP `authenticate` that writes the user's real settings; a hosted session that lands in the user's terminal history | avoid (isolate the hosted child's home) | hosting | F10 | H1, H3 |
| 59 | Headless stream-JSON with no approval channel and soft-deny exiting 0 | integrate with care (typed `denied`) | hosting | F11 | H1 |
| 60 | Spawn capability token: single use per child, expiring, intersected | steal (make it durable; add budget slices) | subagents, authority | F17 | W1, S3 |
| 61 | Worktree fan-out on a shared backend presented as isolation; `.env` copied into worktrees | avoid | subagents, sandbox | F17 | W1, S1 |
| 62 | Deny-rule attenuation for subagents | steal | subagents, authority | F18 | W1 |
| 63 | Daemon event contract: versioned envelope, closed vocabulary, feature tags, epoch cursors, typed resync reasons, id-less control frames, server timestamps, tool provenance | steal | server, ledger, expose | F19 | U4, R2 |
| 64 | `session_recording_degraded` as a replayable event | steal | ledger | F19 | R1 |
| 65 | Per-program adapters hosting Claude Code (stream-json `-p`) and Codex (`app-server` JSON-RPC), with approval relay and explicit non-weakenable approval settings | steal (pattern); treat Qwen as a hosting competitor | hosting | F20 | H1, P12 |
| 66 | Remote execution hosts that enrol, heartbeat, lease and long-poll | steal (pattern) | scheduler, hosting | F20 | W-stream, H1 |
| 67 | Denylist environment for hosted programs | avoid | hosting, sandbox | F20 | H1, S1 |
| 68 | A2A v1.0 server without streaming or push, refusing explicitly; per-caller hashed grants; trust checked before config reads | steal | expose, interop, authority | F21 | H2, L2, S3 |
| 69 | Control plane with idempotency keys, durable operations, schema plus projection versions on events, a durable replay floor and a reconciliation event | steal | ledger, server | F22 | R1, R2, U4 |
| 70 | Import of foreign transcripts (Claude Code, Codex) | steal (as typed import adapters) | ledger, hosting | F15 | R1, H1 |
| 71 | Portable layer carried across a vendor migration (`AGENTS.md`, `GEMINI.md`, skills, MCP) | integrate (treat it as the compatibility contract) | compose, profiles | F11 | K5, I-stream |

## 7. Discovered projects (OL-013)

Discovery was limited to projects met while reading (well under the 30-minute box). Self-descriptions are `vendor-claim`.

| repo@sha | reported licence | role (source) | suggested owner |
|---|---|---|---|
| `multica-ai/multica@5b21b63fa89d` | NOASSERTION (forge; licence files not read) | Go, self-hostable "humans and AI agents work as one team" platform (forge description). Qwen's Claude and Codex adapters say they follow its backends (`server/pkg/agent/claude.go`, `codex.go`), which by those comments bypass or auto-accept permissions (F20). The forge listing of `server/pkg/agent` shows `acp_*` files | P12 (hosting competitor screen), H1 (adapter reference; licence boundary first) |
| Zed ACP Registry (https://zed.dev/docs/ai/external-agents, fetched 2026-10-21T01:49:58Z; no repo resolved) | n/a | Registry from which Zed installs External Agents over ACP; Antigravity is listed there (F11) | H1 (registry as a source of ACP participants), P12 |

Forge metadata: `gh api repos/multica-ai/multica` and `commits/HEAD` at 2026-10-21T02:05:57Z (default branch `main`, language Go, not archived, last push 2026-10-21T01:58:36Z).

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| 1 | Audit Gemini CLI across the slices P4 left partial or unread (loop and loop detection, edit and shell, persistence, hooks, ACP sessions); replace the `n/a` persistence row | §2.2, F1–F10 | answered. The five in-scope slices are examined. Context/compaction is `partial(not read; deferred to K2)` as routed by Q-33; the other three rows carry P4 by reference |
| 2 | Re-read Kilo's inherited V1-line slices (loop, tools/ACI, persistence, extension, ACP and MCP) and state differences from the opencode V2 pin and the 2026-08 V1 dossier | §3.2, F12–F16, §3.4 | answered. Six slices examined, each with V1-dossier tags and V2 contrasts (K1–K16) |
| 3 | Close the Q-33 positioning gaps: Kilo multi-agent (Agent Manager); Qwen protocols and hosting (event schema, `qwen-serve-protocol.md`, A2A, `managed-agent-server`); Antigravity migration docs | F17, F18; §4, F19–F22; F11 | answered. `managed-agent-server` was read at README level only (no Java code); see "What I did not examine" |
| 4 | Do any P4 findings, proposed requirements or OL-060 verdicts change? | §5 (C1–C10, OL-060 table) | answered. No P4 finding is contradicted or requirement withdrawn. Nine P4 rows or cells are corrected or extended, the Antigravity hosting reading changes, Qwen's competitor role widens, and four P4 requirements gain extensions |

Acceptance checks:
- Pinned at the A2 SHAs used by P4. `check-citations` reports no FAIL.
- Every applicable in-scope slice reaches the §8.3 minimum record. Out-of-scope slices are labelled `partial(not read: …; deferred to <unit>)` or carried from P4, with 0 minutes and 0 reads. No `partial(timebox)` label is used, because no box was spent.
- Changes to P4 are proposed findings (§5).
- The steal / avoid / integrate delta is mapped to A3 parts (§6).

## What I did not examine

- **Gemini CLI.**
  - Not read:
    - the interactive submit loop in `packages/cli/src/ui/hooks/useGeminiStream.ts` (beyond the checkpoint effect);
    - the loop-detection LLM prompt and its accuracy;
    - `sanitizeEnvironment` rules;
    - shadow-repo `.gitignore` handling;
    - the ACP `requestPermission` path (`acpSession.ts` L764 and L1114);
    - `chatCompressionService.ts` summary prompt and `prompts.ts` assembly order;
    - the `a2a-server` persistence.
  - Disposition: K1 (interactive loop, judge prompt); S3 and H1 (ACP permission path); K2 (compaction, as routed by Q-33); R3 (snapshot ignore rules). The checkpoint coverage gap for policy-approved edits is observation obligation OBS-P4r1-003.
- **Kilo CLI.**
  - Not read:
    - `kilo-memory`, `kilo-indexing`, `packages/core/src/session/context-epoch.ts`;
    - `KiloTask.inherited` and `KiloTask.merge` bodies;
    - the transcript-import mapping (`kilocode/session-resume/import.ts`);
    - the Agent Manager webview and `orchestration-*.ts`;
    - the skills loader;
    - `kilo serve` default bind address;
    - the use of the V2 `SessionExecution` local layer by Kilo clients.
  - Disposition: K2 (memory, indexing, epochs); W1 (inheritance bodies, orchestration); R1 and H1 (import fidelity); U4 (bind address). Whether `--auto` answers the `doom_loop` ask is OBS-P4r1-004.
- **Qwen Code.**
  - Not read:
    - Java code in `managed-agent-server` (README only);
    - the session-agent orchestrator, run queue and host-enrolment store;
    - `transcript-replay.ts`;
    - core `a2a-server.ts` (the A2A session port);
    - the EventBus implementation of the resync reasons;
    - lockfile resolution of `@a2a-js/sdk`;
    - bwrap and Landlock argv (from OBS-P4-004).
  - Disposition: W-stream and U4 (control plane); H1 (orchestrator, run queue; adapter conformance is OBS-P4r1-002); H2 and L2 (A2A port and conformance to v1.0.1); R2 (resync implementation); S1 (sandbox argv, OBS-P4-004 stays open for that part).
- **Antigravity CLI.**
  - Not read: any page naming ACP or a protocol version for Antigravity; the Remote Control, SDK, hooks and sandbox pages.
  - Closed source, so nothing beyond docs.
  - Disposition: P12 for the competitor screen. The ACP route is OBS-P4r1-001 (H1 black-box check).
- **Multica.**
  - Not read: code and licence files.
  - Disposition: P12 (screen) and H1, with a licence-boundary check first (CONVENTIONS §8.6).
- **Runtime behaviour.**
  - Nothing was built or run.
  - Disposition: OBS-P4r1-001 to OBS-P4r1-004.
- **Shipped-tag checks.**
  - Gemini CLI claims are about unreleased `main` (as in P4). Kilo's pin is its release tag.
  - Qwen claims were not re-checked at `v0.25.3`; the session-agent adapters and Agent Host routes may be `unreleased at pin`.
  - Disposition: H1 re-pins at its start.

## Open questions

1. Does Antigravity CLI's Zed registry entry run `agy` as an ACP agent, and which protocol version and session capabilities does it advertise? Resolver: H1, by black-box `initialize` against the registry install (OBS-P4r1-001; local, needs an Antigravity account, so the coordinator checks Q-24/Q-17 before any sign-up).
2. Does Qwen's Claude adapter actually receive `can_use_tool` control requests in `--permission-mode default` with `--permission-prompt-tool stdio`, and does Codex `app-server` honour `approvalPolicy: on-request` against a user config of `never`? Resolver: H1 conformance spike (OBS-P4r1-002; paid legs need Q-24).
3. What licence and role does `multica-ai/multica` have, and is it a hosting competitor that P12 must screen under OL-060? Resolver: P12 (coordinator adds a discovery row).
4. Should the OL-060 coverage record carry a "hosting competitor" mark for Qwen Code alongside compete/host/integrate? Resolver: coordinator, with P12 (a registry edit, not an operator decision).
5. Is Kilo's `doom_loop` ask answered by `kilo run --auto`, which would make the guard inert in unattended runs? Resolver: K1 (OBS-P4r1-004, local, $0).

No operator decision is required. No §Q row is proposed.

## Spec requirements emitted

All are proposed until synthesis dispositions them.

- REQ-POS-700 — The kernel enforces default token, cost and wall-clock ceilings on the whole run (model calls plus tool execution), each ending in its own typed exit. A recursion or continuation cap never substitutes for them · fixture-verified · C0 · F1, F12
- REQ-POS-701 — Loop detection is a kernel policy with three parts:
  - deterministic detectors (call-cycle hash, output repetition) on by default, with an optional model judge whose calls are costed and recorded;
  - a graded response: one recorded steering message, then a typed `loop-detected` exit distinct from turn and token limits;
  - no permission prompt as the guard's only effect.

  Acceptance: fixture-verified · C1 · F2, F12
- REQ-POS-702 — A step ends with a typed `malformed-tool-calls` exit after a configurable number of consecutive invalid-argument failures. Automatic compaction attempts per turn are capped, ending in a typed error · fixture-verified · C0 · F12
- REQ-POS-703 — The edit tool's match cascade satisfies five rules:
  - it is deterministic and bounded;
  - fuzzy matching has a minimum search length, a maximum weighted difference and a complexity bound;
  - it refuses disproportionate and ambiguous matches;
  - it records the winning strategy per edit;
  - a model-based fixer is opt-in and recorded as a model call.

  Acceptance: fixture-verified · C1 · F4, F13
- REQ-POS-704 — An optional post-edit diagnostics hook (for example LSP) returns a typed result that the tool may append to its output · fixture-verified · C2 · F13
- REQ-POS-705 — Tool output above a configurable threshold is stored as a ledger artifact with an id. The model receives a bounded recap that names the artifact · fixture-verified · C0 · F5, F13
- REQ-POS-706 — A failed ledger append is a typed, replayable `recording-degraded` run event and moves the run to a declared degraded or failed state. Recording never stops silently · fixture-verified · C0 · F6, F19
- REQ-POS-707 — The effect layer takes a workspace snapshot before every call that the effect classifier marks as mutating, whether a human or a policy approved it. It records the snapshot id beside the call, and restore is scoped to paths the run touched · live-executed · C1 · F7
- REQ-POS-708 — History edits (rewind, redaction, reorder) are appended ledger events, never destructive rewrites. Every record type carries a schema version · fixture-verified · C0 · F6
- REQ-POS-709 — Repository-supplied hooks follow the rule for agent definitions (P4 REQ-POS-425): a new or changed hook, keyed by content hash, does not run until a principal acknowledges it. Warn-then-trust is forbidden · fixture-verified · C1 · F8
- REQ-POS-710 — Extension installation meets four conditions:
  - it pins versions with an integrity digest and never resolves `@latest`;
  - it disables install scripts;
  - it renders consent from a summary of every executable surface (hook commands, MCP commands, tools, skills), hashed;
  - it re-prompts when that hash changes.

  Acceptance: fixture-verified · C1 · F9, F16
- REQ-POS-711 — Heniochos publishes a hook-name compatibility map to Claude-Code-style hook names (as used by Gemini CLI and Qwen Code) and documents any compatibility environment variables · engineered · C2 · F8
- REQ-POS-712 — ACP hosting adapters select behaviour from the peer's advertised session capabilities, not from `protocolVersion`, and record them on the ledger. Stop reasons that conflate causes (`max_turn_requests`) are recorded as ambiguous · fixture-verified · C1 · F10, F14, F2
- REQ-POS-713 — Hosting adapters run each hosted child with an isolated home and settings directory. Protocol calls (for example ACP `authenticate`) cannot modify the user's real harness profile, and hosted sessions do not appear in the user's own harness history unless requested · live-executed · C1 · F10
- REQ-POS-714 — Hosting adapters handle approvals in four ways:
  - they set the hosted product's approval mode explicitly so user configuration cannot weaken it (for example Codex `approvalPolicy: on-request`) and refuse bypass modes;
  - they relay each approval to Heniochos authority, holding the request open until decided;
  - they record the decider;
  - they pass a conformance test showing that the product emits approval requests in the chosen mode.

  Acceptance: live-executed · C1 · F20
- REQ-POS-715 — For hosted participants without an in-band approval channel (headless stream-JSON), the adapter records pre-granted rules on the ledger and maps a soft-denied action to a typed `denied` outcome, whatever the process exit code · live-executed · C2 · F11
- REQ-POS-716 — A spawned run receives a capability token bound to its parent's grant. The token:
  - is single-use per child and expiring;
  - is recorded on the ledger, so it survives restart;
  - carries authority equal to the intersection of the parent's grant and the child's declared needs (including sandbox and egress) and a budget slice from the parent.

  Acceptance: fixture-verified · C1 · F17, F18
- REQ-POS-717 — Multi-run fan-out declares its isolation class (shared process, separate process, sandbox) per child. It never copies secret files (for example `.env`) into child workspaces by default · fixture-verified · C1 · F17
- REQ-POS-718 — The server event stream has five properties:
  - a versioned envelope with a closed type vocabulary and feature tags for additive capability;
  - cursors paired with an epoch;
  - typed, non-terminal resync reasons (epoch reset, evicted, seeded, budget exceeded) with defined frame order;
  - id-less backpressure frames;
  - server timestamps and per-tool provenance.

  Acceptance: fixture-verified · C1 · F19
- REQ-POS-719 — The A2A server satisfies four conditions:
  - it authenticates each caller with a per-caller grant (caller id, hashed secret, target agent, per-workspace opt-in);
  - it checks workspace trust before reading workspace configuration;
  - it refuses every method its Agent Card does not advertise;
  - it validates the request-side protocol version.

  Acceptance: fixture-verified · C1 · F21
- REQ-POS-720 — Hosted control-plane commands carry idempotency keys and durable operation records. Events carry schema and projection versions. A durable replay floor survives projection rebuilds, and recovery that retracts output emits a typed reconciliation event · fixture-verified · C2 · F22
- REQ-POS-721 — The ledger offers import adapters for foreign transcripts (initially Claude Code and Codex JSONL) that emit typed `unsupported` parts and mark imported history as having no effect records · fixture-verified · C2 · F15
- REQ-POS-722 — The MCP client accepts revisions down to at least 2025-06-18 (extending P4 REQ-POS-419) and re-initialises a Streamable HTTP session on expiry, recording each negotiated revision · fixture-verified · C1 · F5, F14

## Proposed register entries

sources.csv:
```csv
SRC-P4r1-001,https://antigravity.google/docs/cli/gcli-migration,Antigravity CLI docs: Migrating from Gemini CLI,Google,2026-10-21T01:49:15Z,unversioned web page (redirect from /docs/gcli-migration),official-docs,"Read in full; parity and behaviour statements are vendor-claim; closed-source product"
SRC-P4r1-002,https://antigravity.google/docs/cli/headless/,Antigravity CLI docs: Headless mode,Google,2026-10-21T01:49:34Z,unversioned web page,official-docs,"Read output/input formats, unsupported messages, permissions in headless mode, flag reference; not observed"
SRC-P4r1-003,https://antigravity.google/docs/ide/extensions/zed/,Antigravity docs: Zed IDE extension,Google,2026-10-21T01:49:34Z,unversioned web page,official-docs,"Install via Zed External Agents registry; page does not name ACP"
SRC-P4r1-004,https://zed.dev/docs/ai/external-agents,Zed docs: External Agents,Zed Industries,2026-10-21T01:49:58Z,unversioned web page,official-docs,"States External Agents integrate through ACP and the registry is the ACP Registry; used only to derive Antigravity's route"
SRC-P4r1-005,npm:@modelcontextprotocol/sdk@1.23.0,MCP TypeScript SDK 1.23.0 tarball,Model Context Protocol,2026-10-21T01:45:43Z,@modelcontextprotocol/sdk@1.23.0 (dist.shasum 692fc54856bc8881c202c97bad103da44efe967f),inspected-code,"Read dist/esm/types.js L2-L4 only (revision constants); Gemini CLI dependency"
SRC-P4r1-006,npm:@modelcontextprotocol/sdk@1.31.0,MCP TypeScript SDK 1.31.0 tarball,Model Context Protocol,2026-10-21T01:45:43Z,@modelcontextprotocol/sdk@1.31.0 (dist.shasum 86ce85651376ae54e5df2db29b18da0eef7054d4),inspected-code,"Read dist/esm/types.js L2-L4 only; Kilo applies a repository patch on top"
SRC-P4r1-007,npm:@agentclientprotocol/sdk@0.16.1,ACP TypeScript SDK 0.16.1 tarball,Agent Client Protocol,2026-10-21T01:49:01Z,@agentclientprotocol/sdk@0.16.1 (dist.shasum 02ae13e18b6deb753c03d284d5c139fe1db6880f),inspected-code,"Read dist/schema/index.js L28 only (PROTOCOL_VERSION = 1); Gemini CLI dependency"
SRC-P4r1-008,https://github.com/multica-ai/multica/tree/5b21b63fa89d2f2ea41ac0ca8db584b899b65a9d,multica-ai/multica forge metadata,Multica,2026-10-21T02:05:57Z,multica-ai/multica@5b21b63fa89d2f2ea41ac0ca8db584b899b65a9d,official-docs,"Discovery lead; metadata and one directory listing only; licence NOASSERTION, licence files not read"
```

findings.csv:
```csv
FND-P4r1-001,P4r1,major,"Gemini CLI persistence (P4 n/a row) is a JSONL transcript log without schema version or pre-execution records; ENOSPC silently stops recording; checkpointing is opt-in and covers only edit calls reaching approval",open,"F6, F7; supersedes P4 §5.2 persistence row",R1; R3 (REQ-POS-706; REQ-POS-707; REQ-POS-708),docs/research/P4r1_gemini_kilo_completion.md#F6
FND-P4r1-002,P4r1,major,"Gemini CLI top-level sessions are unbounded by default (maxSessionTurns -1); MAX_TURNS bounds recursion only; no token/cost/wall-clock budget; corrects P4 §6 Budgets cell",open,"F1-F5",K1 (REQ-POS-700; REQ-POS-701),docs/research/P4r1_gemini_kilo_completion.md#F1_turns-bounds-internal-recursion-only-session-turns-are-unlimited-by-default-and-there-is-no-token-or-cost-budget
FND-P4r1-003,P4r1,major,"Kilo's inherited slices confirm the 2026-08 V1 dossier (doom-loop ask, 9 replacers, LSP, SQLite, V1 plugin hooks) but Kilo lacks V2's durable inbox and restart claim; retry-after uncapped; MCP 1.31.0 = 2025-11-25",open,"F12-F16, §3.4",H1; K1; K3; R1 (REQ-POS-702; REQ-POS-703; REQ-POS-722),docs/research/P4r1_gemini_kilo_completion.md#34-kilo-against-the-opencode-v2-pin-and-the-2026-08-v1-dossier
FND-P4r1-004,P4r1,major,"Kilo Agent Manager is model-callable worktree fan-out on one shared backend; only sandbox policy propagates (single-use in-memory token); no budget; .env copied into worktrees; Task subagents attenuate by deny rules",open,"F17, F18 (Q-33 positioning gap closed)",W1; S3; S1; P12 (REQ-POS-716; REQ-POS-717),docs/research/P4r1_gemini_kilo_completion.md#F17
FND-P4r1-005,P4r1,minor,"Antigravity CLI documents two hosting routes (headless stream-JSON without in-band approvals, soft-deny exit 0; ACP via Zed's ACP Registry, partially verified); corrects P4 F27/§8 'no hosting route verified' and amends FND-P4-008",open,"F11 (Q-33 positioning gap closed)",H1; P12; A1 named-project-coverage (REQ-POS-715),docs/research/P4r1_gemini_kilo_completion.md#F11
FND-P4r1-006,P4r1,major,"Qwen Code hosts Claude Code and Codex as session-agent programs (per-program adapters, approval relay, remote Agent Hosts) and ships a Java multi-tenant control plane; third-party-harness hosting is not unoccupied; amends FND-P4-011 OL-060 verdicts",open,"F20, F22 (Q-33 positioning gap closed)",P12; H1; A1 named-project-coverage (REQ-POS-714; REQ-POS-720),docs/research/P4r1_gemini_kilo_completion.md#F20
FND-P4r1-007,P4r1,minor,"Qwen daemon event contract (versioned capabilities, typed envelope, epoch cursors, four resync reasons) and A2A v1.0 inbound (per-caller hashed grants; no streaming/push) read; OBS-P4-004 discharged except bwrap/Landlock argv",open,"F19, F21",U4; R2; H2; L2 (REQ-POS-718; REQ-POS-719),docs/research/P4r1_gemini_kilo_completion.md#F19
FND-P4r1-008,P4r1,minor,"ACP agents across P4 products all answer protocolVersion 1 but differ in session capabilities (Gemini loadSession only; Kilo and opencode V2 full set); Gemini maps loop detection to max_turn_requests and persists auth type into user settings",open,"F10, F14",H1; H3 (REQ-POS-712; REQ-POS-713),docs/research/P4r1_gemini_kilo_completion.md#F10
FND-P4r1-009,P4r1,minor,"Repository hooks in Gemini CLI are warned once then auto-trusted; extension updates that change only hook commands skip re-consent; Kilo resolves unpinned plugins to @latest",open,"F8, F9, F16",S6; K5 (REQ-POS-709; REQ-POS-710; REQ-POS-711),docs/research/P4r1_gemini_kilo_completion.md#F8
FND-P4r1-010,P4r1,info,"In-repo docs contradicted by code: Gemini disableLLMCorrection description; Kilo packages/opencode/AGENTS.md storage ('Filesystem-based JSON, not a database')",open,"F4, F15 (CONTRADICTED)",K3; R1 (docs-vs-code conformance tests),docs/research/P4r1_gemini_kilo_completion.md#F15
```

observation-obligations.csv:
```csv
OBS-P4r1-001,"Does Antigravity CLI's Zed ACP Registry entry run agy as an ACP agent, and what protocolVersion and session capabilities does it advertise?",H1 (black-box; local),H1 start,"initialize transcript against the registry-installed agent (no prompts needed); record version, capabilities, auth methods",none (F11 PARTIALLY VERIFIED from docs),H1 note,open
OBS-P4r1-002,"Do Qwen's claude and codex adapters actually surface every approval (can_use_tool control requests; app-server approvals under approvalPolicy on-request) and resist a user config of bypass/never?",H1 conformance spike (paid legs need Q-24),After Q-24 credentials,"Spike sheet: Qwen daemon at a pinned tag hosting claude and codex on a toy repo; count approval prompts vs side-effecting calls; try weakening user configs",H1 adapter design for REQ-POS-714,H1 note,open
OBS-P4r1-003,"Does Gemini CLI checkpointing miss edits approved by policy (never AwaitingApproval) and all shell commands, and does restore's git clean -fd delete user-created files?",R3 (local spike; $0),R3 start,"Spike sheet: gemini-cli at a release tag with checkpointing on; auto-edit policy; edit + shell + user-created file; /restore",none (F7 static derivation),R3 note,open
OBS-P4r1-004,"Does kilo run --auto answer the doom_loop permission ask (making the guard inert unattended)?",K1 (local; $0),K1 start,"Run kilo v7.8.15 with a scripted model or fixture that repeats one tool call 3 times under --auto; record whether the ask is approved",none,K1 note,open
```

resource-log.csv:
```csv
P4r1,elapsed_minutes,30,,actual,"Single P4r1 worker from 2026-10-21T01:42:15Z (first stamp) to 2026-10-21T02:11:52Z (checks passed) per progress.md and date -u; static reading of three repos plus the opencode V2 pin and the 2026-08 study at their A2 pins; 3 npm tarballs; 4 web pages (6 fetch calls); 4 forge API calls; one code-search pass per project; no builds",2026-10-21T02:11:52Z
P4r1,inference_usd,,USD,not-measured,"Agent session for P4r1; no metered usage available; no paid API calls made; blank is unknown never zero",2026-10-21T02:11:52Z
```
