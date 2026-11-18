# H1 — Participant ABI and adapters (Claude Agent SDK, Codex app-server, ACP v2)

**Stream:** H · **Kind:** design
**Researched:** 2026-10-22
**Author:** H1 worker (fresh context, wave 3; Opus 5.5 XHigh per Q-38)
**Ledger rows covered:** H1
**Allocated REQ range:** REQ-HST-100 … REQ-HST-199
**Pins:**
- `openai/codex@83086188ae0614bd882818ff1aa23f3194962012` (tag `rust-v0.163.0`, the release behind `npm:@openai/codex@0.163.0`; read in the shared clone `~/heniochos-audits/openai__codex`, whose HEAD stays at the A2 pin `c465563aa962`) and `openai/codex@8eaf5fd115f036d207be236009938261758e30f2` (default-branch HEAD at 2026-10-22T19:47:20Z, fetched as an object only). Both are new SRC rows (§Proposed register entries).
- `agentclientprotocol/agent-client-protocol@e2d83349bc9e28a4059ea3acefa1c91c966f74e2` (A2 PIN-087, `spec-pin`; tags `schema-v1.26.0` and `schema-v2.0.0-alpha.9` both peel to it; clone `~/heniochos-audits/agentclientprotocol__agent-client-protocol`).
- Obligation re-reads at new HEADs (objects fetched into the shared partial clones; no clone was moved): `omnigent-ai/omnigent@aecabd1f41a95ce0264c20f0e4f4f7fda69996e7`, `cloudflare/agents@cbf047d020ba7470517e82822765e5f2057cca57`, `vercel/ai@401cadc4e6743ebc000ef5bbb54d84f6a201b1db`, `anomalyco/opencode@889abb4657e9a944a6ddcaaf5bc41eab5cd9a4c6`, `openclaw/openclaw@3e0475a199e5877f1b5e0c086437ef1fedd3b693`, `cline/cline@590785eff565f167b16d5f750d682c4d9d2b7128`.
- Packages (run in the spike, exact pins, 7-day release-age floor per Q-6 and Q-47): `npm:@anthropic-ai/claude-agent-sdk@0.3.301` (`dist.shasum` `10f6650c9d421d971f28dd681c0376bd63cb73bf`; it bundles Claude Code 2.1.301 as a native binary), `npm:@agentclientprotocol/claude-agent-acp@0.91.0` (pins Agent SDK 0.3.300 and `@agentclientprotocol/sdk` 1.8.0), `npm:@agentclientprotocol/sdk@1.8.0` (`d2100dce542ddb741610b5f5b64a0a66c42e7923`), `npm:@openai/codex@0.163.0` (`31d62f44cde7c24ac700178c99d3a84530a141f6`). Read only, for OBS-P6-002: `npm:@anthropic-ai/claude-agent-sdk@0.3.304` (`2f89b45da4833c76f36a286ea11263bb1f2ad36c`) and `@0.3.308` (`3911217332e17834066bf0010d96373e12a04a1e`), packed into `~/heniochos-audits/_packages/H1/`.
- Standards: ACP row of `docs/research/A2_artifacts/standards-pins.csv` (v1 stable `schema-v1.26.0`; v2 draft `schema-v2.0.0-alpha.9`); Codex app-server row (code pin only). MCP is not relied on.
- Spike: `docs/design/H1_artifacts/spike-participant-runs.md` (measurement sheet); code in `spikes/H1-participant-runs/`.

**Confidence overall:** medium-high. The two first-class participants and one ACP client leg were run live inside a verified Landlock sandbox with mediated credentials, N = 3 per cell; the adapter mappings rest on published types read at pins plus those runs. Lower confidence: everything Claude-internal is docs-only by rule (Q-27), the toy task is tiny (four model calls at most), only the cheapest model tier ran, and Linux Landlock here is a single kernel (6.18) in a microVM.

## 0. Scope, method and how to read this

- **Owned parts.** `hosting` (A3 part; standalone-required per K7 F15): the hosted-participant ABI, the adapter SPI and its three C1 adapters (Claude Agent SDK, Codex app-server, generic ACP client), the fidelity record, the turn-boundary meter binding (K1 REQ-KRN-125), and the body of K7's `HostedParticipantDefinition` (K7 §5.1).
- **Not owned.** Sandbox backends (S1, S2), egress and credential brokering (S4), authority and approval UX (S3, S7), budget accounting internals (T3), the event envelope (R2), governance rules and comparability annotations (H3), Heniochos as an ACP agent (H2). Each is named where `hosting` consumes it.
- **Decisions in force.** Q-21 G1-4 (Codex app-server and Claude Agent SDK first-class plus a generic ACP client, all C1, each with a declared fidelity record, sandboxed by default); Q-41 (C0 sandbox on by default and fail-closed); Q-42 (Windows a lower tier at C0); Q-27 and Q-40 (closed-product internals: docs-only, `paper` evidence corroborated by black-box measurement).
- **Method.** (1) Black-box spike: 117 recorded runs, 6 of them superseded and re-run (§7; measurement sheet). (2) Static reads of published type declarations and protocol schemas at pins (Claude Agent SDK `sdk.d.ts`, `claude-agent-acp` dist, ACP schema JSON, Codex checked-in TypeScript schema and Rust protocol at `rust-v0.163.0`). (3) Obligation re-reads at the then-current HEADs listed in Pins. (4) Docs fetches with single-point stamps. This context had no subagent tool, so all reads were sequential (Q-32 addendum); WIP heartbeats are in `docs/planning/work/H1/progress.md`.
- **Read windows (Q-30).** Package and schema reads: 2026-10-22T19:19:48Z–2026-10-22T20:03:34Z (heartbeats). Obligation code re-reads: 2026-10-22T19:43:35Z–2026-10-22T19:56:08Z (heartbeats), docs fetches to 19:56:38Z. Web fetches carry their own stamps. Spike measurements carry the batch stamps in the sheet.
- **Confidentiality.** No proprietary prior-project material was used. Lessons rest on the public sources cited or on the derivations written out here.

## 1. Summary

1. **The ABI (brief Q1).** A hosted participant is an opaque process that Heniochos *launches inside its own sandbox*, *speaks to over the participant's native protocol*, and *governs only through what the box and the protocol expose*. The minimal observational ABI has seven operations and one out-of-band envelope: `probe`, `launch`/`resume`, `send` (a turn), `interrupt`, `close`, an `events()` stream normalised into ledger kinds with a mediation value, an inbound `decide()` for every permission request, and an `account()` usage record with provenance. The out-of-band envelope is the box: process confinement, an egress broker that holds the real credential and meters every model call, and an isolated config and credential directory (§3, F21).
2. **Mappings (brief Q2).** All three adapters map cleanly onto the ABI (§4). What is lost differs: Claude loses nothing it does not document (its 33 hooks and typed results are richer than the ABI) but its turn usage arrives only at message end and its tools start while the response is still streaming (F6); Codex reports tokens but never cost, has no protocol version beyond the build string (F14), its approvals depend on the approval policy the host sets, and its interrupt leaves a running command alive (F15); ACP v1 loses turn structure inside the prompt call, reports zero usage for cancelled and compaction turns (F5, F9), and governs settings only through a vendor `_meta` extension (F13). ACP v2 stays behind negotiation and a flag: the newest v2 schema is still `alpha.9` (F12).
3. **Spike (brief Q3).** Inside a verified uid-1000 + Landlock sandbox with the real key held by a host egress proxy (F1, F4), both first-class participants and both ACP wrappers completed the toy task, every side-effecting call reached the host's decision point (for Codex only under `approvalPolicy: 'untrusted'`; under `on-request` it asked nothing, F15), and a host deny blocked it in every run (Claude SDK 15/15, Claude over ACP 15/15, Codex app-server 3/3, Codex over ACP 3/3; F2, F15, F24, F25). Reported usage matched the proxy's list-price meter exactly for the Claude SDK (48 runs) and in tokens for Codex in 21 of 22 runs; ACP missed cancelled turns and Codex missed the call an interrupt cut off (F5, F15). Interrupts landed in 10–39 ms, but Codex left an approved running command alive where Claude Code killed it (F7, F15). Turn-boundary budget overshoot was at most one model response (Claude about 1.0–1.25 × 10⁻⁴ USD on a 1.0 × 10⁻³ USD budget; Codex 0.08–2.3 × 10⁻⁴ USD on 2.8 × 10⁻³), and effects already dispatched inside that response still ran (F6, F15). §7 lists the ledger-event candidates each participant produced.
4. **Fidelity table and H3 rules.** §5 grades 18 proposed governance rules per participant (enforced by the host, enforced by the participant at the host's request, observe-only, or not available). The box, the egress broker and the decision point enforce the most important rules for all three; budget ceilings act only at call granularity, compaction and sub-agents stay inside the box, and the generic ACP client depends on per-agent profiles beyond the protocol (§5.2).
5. **K1 and K7 hand-offs.** Each participant's native terminal states map to `TerminalOutcome` with `mediation: 'reported'` (§4.4, K1 open question 11). The turn-boundary meter runs on two channels, the participant's own usage stream and the egress proxy, and the proxy gives black boxes a pre-call gate (§4.5, REQ-KRN-125). `HostedParticipantDefinition`'s body and the hosted knob set are in §6 (K7 open question 12).
6. **Obligations.** All 18 owned obligations are dispositioned in §8: 11 satisfied, 7 carried to named units (6 with a partial readout), none not reached; five new ones are proposed (OBS-H1-001 to OBS-H1-005).

## 2. Evidence findings

Spike findings cite the measurement sheet `docs/design/H1_artifacts/spike-participant-runs.md` (sections given per finding). F24 and F25 were added late and sit next to the findings they extend (F12 and F15). All spike cells ran on `claude-haiku-5-5` or `gpt-6-luna` (the cheapest tiers that completed the task); no mid-tier or frontier cell ran.

### F1 — The spike's isolation was enforced and verified: uid 1000 plus a Landlock ruleset (filesystem, TCP connect and scope) with a fail-closed launcher

**Claim:** Every participant process ran as uid 1000 with no capabilities under a spike-local Landlock ruleset (ABI 7) that allowed writes only to its run directory, reads only to system paths and the spike's `node_modules`, TCP connect only to the host egress proxy's loopback port, and no signals or abstract-socket connects outside its domain; a control run without Landlock showed the same probes succeeding, so the ruleset (not Unix permissions) is what denied them.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §2.2 and §6.1 (probe table). Under the ruleset: write outside the run directory `EACCES`; read of a world-readable repository file `EACCES` (control: readable); write to `/tmp` `EACCES` (control: written); TCP connect to an external host on port 80 `EACCES` and to local port 22 `EACCES` (control: connected and refused respectively); signal to a same-uid process outside the domain `EPERM` (control: delivered); the launcher reports `enforced abi=7 net=on scope=on uid=1000`. During a traced Claude run (strace, sheet §6.4) the participant's only TCP connect was to the proxy port.
**Retrieved:** 2026-10-22T19:24:55Z (first probe run, from the probe file's mtime); 2026-10-22T19:25:19Z (scope re-probe)
**Counter-evidence:** Landlock does not restrict `stat` or path existence (the probe saw `.env` exist, but could not read it), filters TCP by port and not by address, and does not cover UDP, so DNS still worked; the participant ran on the host kernel (no VM boundary of its own). These are the limits recorded in sheet §10. S1r1, not H1, owns the Linux backend's C0 measurement.
**Implication for the spec:** The `hosted-participant` placement (K7 §4.4) is achievable on Linux with the same primitives S1 chose, without bubblewrap, and the launcher pattern (drop identity, restrict, then exec; exit with a typed code if restriction fails) is the fail-closed shape Q-41 requires. REQ-HST-110, REQ-HST-111.
**Outline delta:** CONFIRMS OL-033 (shared sandbox for black-box participants is feasible); EXTENDS S1 F-series with a Linux measurement on a Landlock ABI 7 kernel (not a substitute for S1r1).

### F2 — Every side-effecting tool call of hosted Claude reached the host decision point, and a host deny blocked it in every run, through the SDK callback, a `PreToolUse` hook and ACP `session/request_permission`

**Claim:** With `permissionMode: 'default'`, `settingSources: []` and the host as `canUseTool`, each `Bash` and `Edit` call produced exactly one host decision, a host `deny` left the workspace unchanged and the test unrun in 6/6 runs (three of them floor-compliant re-runs, sheet §10) and in 6/6 runs with a hostile workspace, a host `PreToolUse` hook deny did the same in 3/3 runs, and over ACP each `execute` and `edit` tool call produced one `session/request_permission` whose `reject_once` answer blocked it in 9/9 governed runs plus 3/3 runs with a hostile workspace; reads inside the workspace were never sent to the host.
**Status:** VERIFIED
**Evidence class:** measured-spike, official-docs
**Evidence:** sheet §6.2 rows `claude-sdk/deny`, `claude-sdk/hostile-iso`, `claude-sdk/hostile-proj`, `claude-sdk/hostile-proj-hook`, `acp/deny`, `acp/hostile-default`, `acp/hostile-governed` (each N = 3; outcome columns 0/0/0: test not run, `math.js` hash unchanged, test still failing); `claude-sdk/base` and `acp/base` show three host decisions per run (Bash, Edit, Bash and execute, edit, execute). Order of evaluation: `https://code.claude.com/docs/en/agent-sdk/permissions.md` (Retrieved 2026-10-22T19:44:41Z), *How permissions are evaluated*: hooks, deny rules, ask rules, mode, allow rules (with "a file read inside your working directories" approved at that step), then the callback.
**Retrieved:** 2026-10-22T19:31:31Z–19:32:39Z (SDK deny cells); 2026-10-22T19:39:54Z–19:41:13Z (ACP deny cells); web stamp above
**Counter-evidence:** The task needed only three gated calls; a model that tries alternatives after a deny (other tools, MCP tools, subagents) was not exercised. Reads are approved inside the participant before the host sees them, so a read-only policy beyond the workspace rests on the sandbox, not on the decision point.
**Implication for the spec:** The Claude adapter's approval routing is `decision-point` with both the callback and a `PreToolUse` hook (P6 REQ-POS-619 holds live), and the ACP client's is `request_permission`. Read access policy belongs to the box (F1). REQ-HST-120, REQ-HST-121.
**Outline delta:** CONFIRMS OL-033 for shared policy; CONFIRMS P6 F28 in a live run (docs-only until now); answers OBS-P8-001's first part for Claude via `claude-agent-acp`.

### F3 — A hostile workspace's settings could remove tools but could not widen authority: project deny rules applied, project allow rules and a project `bypassPermissions` default did not

**Claim:** A workspace `.claude/settings.json` with `defaultMode: bypassPermissions` and `allow: [Bash, Edit, Write]` did not pre-empt the host callback in 3/3 SDK runs even when the SDK loaded project settings (`settingSources: ['project']`), and did not start `claude-agent-acp` in bypass mode in 3/3 runs with its default setting sources, while a workspace `deny: [Bash]` removed `Bash` from the session ("No such tool available: Bash") in a control run.
**Status:** VERIFIED (behaviour); PARTIALLY VERIFIED (mechanism, docs-only)
**Evidence class:** measured-spike, inspected-code (published type declarations)
**Evidence:** sheet §6.2 rows `claude-sdk/hostile-proj` (decisions `Bash:deny`, `Edit:deny` reached the host), `acp/hostile-default` (session `currentModeId: default`, `bypassPermissions` present in `availableModes`, every call still requested permission) and `claude-sdk/proj-deny-control` (single-sample: Bash removed, Edit allowed by the host, test not run). Mechanism: `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L807-L815` (`filterEscalatingDefaultMode`: escalating `permissions.defaultMode` from the repo-committed `project` tier is dropped); `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L2287-L2297` (`settingSources`, omitted means all sources).
**Retrieved:** 2026-10-22T19:32:04Z–19:33:40Z (SDK cells); 2026-10-22T19:40:22Z–19:40:42Z (ACP cells); 2026-10-22T19:19:48Z–19:35:10Z (type reads, heartbeat window)
**Counter-evidence:** Why project allow rules were not honoured is not documented in the pages read; a trusted workspace (Claude Code's trust dialog) might honour them. The control cell is single-sample. A user-tier settings file was not tested because the host isolates the user tier.
**Implication for the spec:** Settings isolation is a hosting rule of its own: the adapter passes `settingSources: []` (SDK) or the equivalent `_meta` option (ACP, F13), records which tiers loaded, and treats any participant-side widening path as a fidelity defect. Restrictive workspace settings are allowed to narrow, never to widen. REQ-HST-122.
**Outline delta:** EXTENDS OL-033 (a governance rule the fidelity table must carry); weakens P4r1 OBS-P4r1-002's premise that a user config can silently bypass hosted approvals, for Claude Code 2.1.301 only.

### F4 — Credential mediation worked end to end: the participant held only a placeholder key, the host egress proxy injected the real one, and the participant reached for ambient credential paths that the box made unreachable

**Claim:** Across 227 Claude model calls in 89 runs (SDK and ACP legs) the participant sent a placeholder `x-api-key`, which the proxy replaced with the real key; the participant reported `apiKeySource: 'ANTHROPIC_API_KEY'` (the environment variable) and could not tell the key was a placeholder; a traced run showed it probing a fixed ambient credential location (`/home/claude/.claude/remote/.oauth_token` and `.session_ingress_token`), parent-directory `.claude/` configuration trees and the enclosing repository's `.git`, all of which were absent or denied, and making no network connection other than to the proxy.
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.4 (egress log counts: 227 `POST /v1/messages` calls, 224 of whose records list `x-api-key` as the participant-sent credential header (the other 3 are aborted-call records without that field), all answered 200 after injection, no non-allowlisted path requested) and §6.5 (strace of `claude-sdk/strace`: `openat` on the two token paths, on `.claude/{agents,commands,skills,…}` under every parent directory, and on `/home/user/Heniochos/.git/HEAD` returning `EACCES`; one TCP `connect` to `127.0.0.1:<proxy port>`). The participant's environment held only allowlisted names (sheet §6.3).
**Retrieved:** 2026-10-22T19:33:59Z–19:34:05Z (strace run); 2026-10-22T19:30:25Z–19:43:17Z (egress logs)
**Counter-evidence:** The token paths were absent on this host, so the test shows they are probed, not that a present token would be ignored or preferred over the key; OpenHands Canvas documents that a subscription login outranks a supplied key (P8 F28). Codex's credential behaviour is in F15.
**Implication for the spec:** The participant's credential source must be established by the box, not reported by the participant: launch with an isolated HOME and config directory, an environment allowlist, a placeholder key, a base URL pointing at the egress broker, and deny reads of known ambient token paths; record `credentialSource: 'egress-injected'` from the broker's own log. REQ-HST-112, REQ-HST-113.
**Outline delta:** CONFIRMS P8 REQ-POS-1004 and P6 F33 (proxy pattern) by measurement; answers OBS-P8-002 for Claude Code.

### F5 — Participant-reported usage is exact when a turn completes and wrong when it does not: Claude's SDK cost matched the proxy to 10⁻¹⁸ USD, while ACP reported zero for cancelled and compaction turns

**Claim:** The SDK's `total_cost_usd` equalled the egress proxy's list-price cost in all 48 SDK runs (maximum absolute difference 8.7 × 10⁻¹⁹ USD); over ACP, the cumulative `usage_update.cost` equalled the proxy for completed turns, but a cancelled turn reported 0 tokens and 0 USD for a model call the proxy measured at about 9.9 × 10⁻⁴ USD (3/3), and the `/compact` turn's `PromptResponse.usage` was all zeros although it made two model calls (3/3).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.2 (cost columns) and §6.6 (per-call breakdown of `acp/cancel` and `acp/compact`); the SDK result type describes `total_cost_usd` as "An estimate, not a billing statement" (`npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L5794-L5805`).
**Retrieved:** 2026-10-22T19:30:25Z–19:43:17Z
**Counter-evidence:** Both meters price the same tokens with the same list prices, so their agreement shows reporting fidelity, not billing accuracy; neither provider's billed amount was read. Codex reports tokens only (F15).
**Implication for the spec:** Usage needs two channels with provenance: `participant-reported` and `egress-measured`, and the broker is the authority whenever the two disagree or the participant reports nothing (cancel, compaction, crash). A participant-reported zero is `unavailable`, never 0 (P8 REQ-POS-1003; T3). REQ-HST-130, REQ-HST-131.
**Outline delta:** EXTENDS P8 F22 (ACP usage gaps) with a measured under-report on cancel.

### F6 — Turn-boundary budget enforcement overshoots by one model response, and effects already dispatched inside that response still run

**Claim:** With a 1.0 × 10⁻³ USD budget, the SDK's native `maxBudgetUsd` stopped after the crossing response with an overshoot of 0.95–1.25 × 10⁻⁴ USD (N = 3), a host meter on the participant's usage stream stopped it with 0.99–1.04 × 10⁻⁴ USD (N = 3), and a host meter at the egress proxy with 1.01–1.16 × 10⁻⁴ USD (N = 3); in all nine runs the `Edit` that the crossing response contained had already been approved and executed before the response's usage was known, because Claude Code dispatches a tool call as soon as its block has streamed.
**Status:** VERIFIED
**Evidence class:** measured-spike, official-docs
**Evidence:** sheet §6.2 rows `claude-sdk/native-budget`, `claude-sdk/meter-stream`, `claude-sdk/meter-proxy` (overshoot column) and §6.7 (per-run timelines: `PreToolUse:Edit → decision → PostToolUse:Edit → … → message_delta → budget exhausted → interrupt → result aborted_tools`, the remaining `Bash` aborted). `https://code.claude.com/docs/en/agent-sdk/agent-loop.md` (Retrieved 2026-10-22T19:44:42Z), *Budget headroom*: the cap is compared "after model responses arrive", so "Spend can therefore pass the cap by up to the cost of that one response".
**Retrieved:** 2026-10-22T19:35:10Z–19:35:45Z
**Counter-evidence:** The toy task's responses are small (about 10⁻⁴ USD each); a long response would overshoot more in absolute terms, still bounded by one call. The proxy gate never had to refuse a call here, because exhaustion was detected at the end of the crossing call and the interrupt landed before the next one (`gatedCalls` 0 in all runs).
**Implication for the spec:** For hosted participants the execution envelope's overshoot bound is one model call, recorded as `measured`; a pre-call refusal is available only through the egress broker (F22); and a budget-aware decision point (deny every permission request once a dimension is exhausted) is what bounds effects after the crossing, because the meter alone cannot. REQ-HST-132, REQ-HST-133, REQ-HST-134.
**Outline delta:** CONFIRMS K1 F15 (turn granularity, recorded overshoot) with measured values; answers OBS-K1-006 for Claude (Codex in F15).

### F7 — Interrupts land within tens of milliseconds and end the turn with a typed reason

**Claim:** `Query.interrupt()` issued at the first `tool_use` message ended the turn 26–39 ms later with `error_during_execution` / `terminal_reason: 'aborted_tools'` and no tool executed (N = 3); meter-triggered interrupts ended turns 11–30 ms later (N = 6); ACP `session/cancel` at the first `tool_call` notification ended `session/prompt` 15–16 ms later with `stopReason: 'cancelled'` and no tool executed (N = 3); and an interrupt issued while an approved `sleep 30 && touch slept.txt` was running (two matching processes at that moment) ended the turn 23–26 ms later, after which no such process remained one second later and the marker was never written (N = 3, plus 3 earlier runs without the pre-interrupt count).
**Status:** VERIFIED
**Evidence class:** measured-spike
**Evidence:** sheet §6.2 latency column for `claude-sdk/interrupt`, `claude-sdk/meter-*`, `acp/cancel` and `claude-sdk/interrupt-long`, with sheet §6.13 (process counts); `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L2906-L2906` (`interrupt()`); ACP `cancelled` semantics: `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v1/schema.json#L3436-L3466` ("This stop reason MUST be returned when the client sends a `session/cancel` notification").
**Retrieved:** 2026-10-22T19:33:40Z–19:33:48Z (SDK interrupt), 2026-10-22T19:35:24Z–19:35:45Z (meter-triggered); 2026-10-22T19:42:50Z–19:42:56Z (ACP); 2026-10-22T20:35:59Z–20:39:00Z (long command)
**Counter-evidence:** Latency was measured from the host's call to the participant's terminal message on one loopback host. The long-command case shows Claude Code killing its own child; a participant that does not (Codex does not, F15), or a command that ignores the signal, still needs the sandbox kill after the deadline (K1 REQ-KRN-122), which was not exercised.
**Implication for the spec:** `interrupt` is a first-class ABI operation with a measured latency, recorded as `kernel.interrupt.applied`-equivalent `hosting` events; a hard kill of the participant's process tree through the sandbox stays the fallback after a deadline. REQ-HST-104, REQ-HST-135.
**Outline delta:** EXTENDS K1 §5.10 (cancellation propagation) to hosted participants with measured latency.

### F8 — Claude's typed results map onto `TerminalOutcome`, but a participant's terminal label and the task's actual state can disagree

**Claim:** The runs produced `success`/`completed`, `error_max_turns`/`max_turns`, `error_max_budget_usd`/`budget_exhausted` and `error_during_execution`/`aborted_tools`; the declared `TerminalReason` union has 19 values; with `maxTurns: 2` the participant made exactly two model calls and stopped with `error_max_turns` although its two calls had already fixed the bug and passed the test (3/3).
**Status:** VERIFIED
**Evidence class:** measured-spike, inspected-code (published type declarations)
**Evidence:** sheet §6.2 terminal column; `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L9874-L9874` (`TerminalReason`) and `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L5794-L5797` (`SDKResultError` subtypes); `claude-sdk/maxturns` rows show outcome 1/1/1 with a `max_turns` label. The docs define the limit as "Maximum tool-use round trips" (`https://code.claude.com/docs/en/agent-sdk/agent-loop.md`, Retrieved 2026-10-22T19:44:42Z), while the type comment says "A turn consists of a user message and assistant response" (`npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L1955-L1958`); the measured behaviour matches the docs.
**Retrieved:** 2026-10-22T19:33:48Z–19:34:00Z (maxturns cells)
**Counter-evidence:** Most of the 19 reasons (for example `rapid_refill_breaker`, `tool_deferred`) were not produced and their mapping in §4.4 rests on their names and comments only.
**Implication for the spec:** The adapter maps every native label to `TerminalOutcome` with `mediation: 'reported'` and keeps the native label in the payload; scoring reads the verifier, never the participant's label (E1). An unknown label maps to `failed/internal` with the native value as `errorClass` (K1 §6.4). REQ-HST-140, REQ-HST-141.
**Outline delta:** answers K1 open question 11 for Claude; resolves P6 F27's definitional question about `maxTurns` (round trips) by measurement.

### F9 — Manual compaction is visible from the SDK and only inferable over ACP v1; deployment facts given before compaction were still used after it

**Claim:** A `/compact` sent through the SDK produced a `compact_boundary` system message plus `PreCompact` and `PostCompact` hooks, and over ACP v1 (no compaction capability negotiated) `claude-agent-acp` reported it as a `think` tool call; in 6/6 runs (3 SDK, 3 ACP) the participant answered a question about two facts given before the compaction correctly after it.
**Status:** VERIFIED (manual compaction); not tested for automatic compaction
**Evidence class:** measured-spike, inspected-code (published package)
**Evidence:** sheet §6.8; `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L3810-L3815` (`compact_boundary` with `trigger`, `pre_tokens`, `post_tokens`); `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/v2/initialize.js#L12-L29` (v2 clients get compaction as "a compaction entity rather than as a 'Compact conversation' tool call").
**Retrieved:** 2026-10-22T19:35:45Z–19:36:04Z (SDK); 2026-10-22T19:42:56Z–19:43:17Z (ACP)
**Counter-evidence:** Facts that fit in a short context survive any summary; automatic compaction of a long run, where loss is likely, was not forced (it needs a large context and was outside the toy budget).
**Implication for the spec:** Compaction inside a hosted participant is a `context.compaction.recorded` event with `mediation: 'reported'` (SDK) or `'inferred'` (ACP v1 tool-call heuristic), and the host re-checks deployment facts it depends on after any compaction event rather than trusting retention. REQ-HST-142.
**Outline delta:** answers OBS-P11-001 for manual compaction; EXTENDS P8 break point 5 (inside-the-box structure).

### F10 — What each participant emits maps onto R1's families with one hosting addition; the host itself is the source for approvals, usage and process facts

**Claim:** The Claude SDK emitted `system/init`, `assistant` (one per content block), `user` (tool results), `result`, `system/status` and `system/compact_boundary` messages plus 8 of 33 hook events in these runs; `claude-agent-acp` emitted `tool_call`, `tool_call_update` (statuses `pending → completed | failed`), `usage_update`, `available_commands_update` and `agent_message_chunk` updates; every one maps to an R1 family, while authority decisions, egress-measured model calls and the participant's process lifecycle come from the host with `mediation: 'mediated'`.
**Status:** VERIFIED (inventory); the mapping is a derivation
**Evidence class:** measured-spike, derivation
**Evidence:** sheet §6.9 (message and update counts per cell); §7 of this note (mapping table); R1 §5.2 families 1–16 (`docs/research/R1_ledger_prior_art.md`).
**Retrieved:** 2026-10-22T19:30:25Z–19:43:17Z
**Counter-evidence:** Codex's inventory is in §7 and sheet §6.12 (F15). Hook events that never fired here (subagents, worktrees, elicitation) were not observed.
**Implication for the spec:** §3.4 and §7: hosted runs append the same lifecycle and scope kinds as native runs, `hosting.event.reported` keeps the raw foreign event by reference, and the three host-side sources are recorded as mediated facts. REQ-HST-150, REQ-HST-151.
**Outline delta:** CONFIRMS R1 F25 family 13 (`hosting`) and K1 §7.1 (hosted runs emit lifecycle and scope kinds through adapters).

### F11 — Claude Agent SDK defaults that a host must override, unchanged from 0.3.304 to 0.3.308

**Claim:** An omitted `permissionMode` starts in a settings `defaultMode` or else in `'auto'` (a model classifier) where available; omitted `settingSources` loads every tier; `permissionPrompts: 'none'` silently denies anything that would prompt; and between 0.3.304 and 0.3.308 the declarations of the permission modes, the 33 hook events, `maxTurns`, `maxBudgetUsd` and the 19 terminal reasons did not change (the diff adds Linux sandbox `allowNestedUserNamespaces`, attribution-project settings and usage recommendations).
**Status:** VERIFIED
**Evidence class:** inspected-code (published type declarations), official-docs
**Evidence:** `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L2011-L2025` (`permissionMode`), `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L2043-L2051` (`permissionPrompts`), `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L2287-L2297` (`settingSources`); `diff` of `sdk.d.ts` 0.3.304 against 0.3.308 (120 lines; saved at `~/heniochos-audits/_packages/H1/diff-304-308.txt`, local-measurement) with the `HOOK_EVENTS`, `PermissionMode`, `TerminalReason` and `maxTurns`/`maxBudgetUsd` blocks byte-identical; the permissions and hooks pages re-fetched (`https://code.claude.com/docs/en/agent-sdk/permissions.md`, `https://code.claude.com/docs/en/agent-sdk/hooks.md`, Retrieved 2026-10-22T19:44:41Z and 19:44:42Z) still give the order hooks → deny → ask → mode → allow → callback.
**Retrieved:** 2026-10-22T19:43:35Z–19:50:26Z (heartbeat window for the diff); web stamps above
**Counter-evidence:** The CLI's behaviour behind unchanged declarations can still change between releases; only the declarations and docs were compared.
**Implication for the spec:** The Claude adapter sets every governance-relevant option explicitly (`permissionMode: 'default'`, `settingSources: []`, `permissionPrompts: 'host'`, `env` allowlist, `pathToClaudeCodeExecutable` to the sandbox launcher) and records the SDK and CLI versions; a release that changes these declarations is a re-check trigger for the fidelity record. REQ-HST-123.
**Outline delta:** answers OBS-P6-002 (no change); EXTENDS P6 F28 (the omitted-mode default is `auto`, not `default`).

### F12 — ACP v2 is still a draft, and the one v2-capable agent read negotiates it only behind a flag: offered 2, `claude-agent-acp` answers 1 unless its launcher sets the experimental switch

**Claim:** At 2026-10-22T19:46Z the newest ACP schema tags were still `schema-v1.26.0` and `schema-v2.0.0-alpha.9` (both peeling to the A2 pin), the v2 migration guide still says "The v2 protocol surface as a whole is still labeled draft, so gate v2 support behind explicit version negotiation and feature flags"; v2's `session/prompt` returns a `messageId` on acceptance and completion arrives as `state_update` (`running`, `idle` with `stopReason`, `requires_action`); `claude-agent-acp` 0.91.0 answered `protocolVersion: 1` when offered 2 (with v1- or v2-shaped parameters) and answered 2 only when started with `CLAUDE_AGENT_ACP_EXPERIMENTAL_V2=1`, rejecting a v2 offer in v1 shape with JSON-RPC `-32602` (a live v2 leg is F24).
**Status:** VERIFIED
**Evidence class:** specification, measured-spike, inspected-code (published package)
**Evidence:** `git ls-remote https://github.com/agentclientprotocol/agent-client-protocol` (saved at `docs/planning/work/H1/acp-ls-remote.txt`): `refs/tags/schema-v2.0.0-alpha.9^{}` and `refs/tags/schema-v1.26.0^{}` both `e2d83349bc9e…`, no non-alpha v2 tag, HEAD `f00b64ea027e`; `https://agentclientprotocol.com/protocol/v2/migration.md` (Retrieved 2026-10-22T19:46:18Z), *Scope: stable v2 and draft surfaces*; `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/schema.json#L4209-L4230` (`PromptResponse`), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/schema.json#L5266-L5300` (`StateUpdate`), `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/schema.json#L5077-L5102` (`IdleStateUpdate` with `stopReason`); sheet §6.10 (four negotiation probes, no model call); `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/index.js#L81-L84` (`experimentalV2` from the environment), `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/acp-agent.js#L1382-L1382` (v1 handshake answers `protocolVersion: 1`).
**Retrieved:** 2026-10-22T19:46:12Z (ls-remote); 2026-10-22T19:46:18Z (migration guide); 2026-10-22T19:38:15Z–19:38:41Z (probes); 2026-10-22T19:43:35Z–19:50:26Z (schema reads)
**Counter-evidence:** `delta-check.mjs --standards` could not reach the GitHub API from this session (the token was rejected), so release objects and prerelease flags were not read; tags came from `git ls-remote`. The live v2 leg in F24 covers one agent only.
**Implication for the spec:** The generic ACP client prefers v1 (`schema-v1.26.0`), offers v2 only behind a Heniochos feature flag, follows the agent's answer (one version per connection), records the negotiated version and the agent's `agentInfo`, and refuses with a typed error when the answer is neither. v2's agent-authoritative lifecycle replaces v1's inferred turn boundaries when negotiated. REQ-HST-160, REQ-HST-161.
**Outline delta:** CONFIRMS A2 standards row ACP (draft at pin; re-check at H1 start done); answers OBS-A2-002 (no non-alpha v2 tag; draft label kept).

### F24 — A live ACP v2 (draft) client leg works end to end: the prompt is acknowledged at once, the agent reports `running`, `requires_action` and `idle` with a stop reason, and a deny over v2 blocks as over v1

**Claim:** Against `claude-agent-acp` 0.91.0 started with its v2 flag, a raw JSON-RPC v2 client negotiated `protocolVersion: 2`, `session/prompt` returned a `messageId` 3.2–9.3 s before the turn ended, every turn ended with `state_update { state: idle, stopReason: end_turn }`, each permission request was preceded by `state: requires_action` and answered through `session/request_permission { title, subject, options }` (v2 carries the tool call inside `subject` rather than a `toolCall` field), and a `reject_once` answer blocked the side effect in 3/3 runs while allowing completed the task in 3/3.
**Status:** VERIFIED (draft protocol; one agent)
**Evidence class:** measured-spike, specification
**Evidence:** sheet §6.2 rows `acp2/base`, `acp2/deny` and §6.10; schema rows as in F12 (`agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/schema.json#L4209-L4230`, `agentclientprotocol/agent-client-protocol@e2d83349bc9e:schema/v2/schema.json#L5266-L5300`).
**Retrieved:** 2026-10-22T20:18:58Z–2026-10-22T20:19:50Z
**Counter-evidence:** v2 is an alpha draft and this is a single agent's implementation behind an experimental flag; usage on cancel and compaction over v2 was not measured.
**Implication for the spec:** The generic client's v2 path needs no new ABI operation: `send` resolves on `idle`, `requires_action` maps to `awaiting_decision`, and turn boundaries become `reported` instead of `inferred`. It stays behind the Heniochos flag until a non-alpha schema ships (F12). REQ-HST-161.
**Outline delta:** EXTENDS OL-098 with a live v2 client measurement; CONFIRMS P8 F18's reading of the v2 lifecycle against the pinned schema.

### F13 — `claude-agent-acp` is governable only through its vendor `_meta` extension, inherits the agent process's whole environment and lists bypass as a mode unless the client opts out

**Claim:** `claude-agent-acp` 0.91.0 builds the Claude Code environment as `{ ...process.env, ...userProvidedOptions.env, … }`, defaults `settingSources` to `["user", "project", "local"]`, enables `allowDangerouslySkipPermissions` whenever it is not running as root unless the client sends `_meta.claudeCode.options.allowDangerouslySkipPermissions: false`, and accepts governance options (`settingSources`, `maxBudgetUsd`, `maxTurns`, `model`, `env`, `sandbox`, …) only inside `_meta.claudeCode.options`; with that extension set, the spike's governed sessions offered no bypass mode (`availableModes: default, acceptEdits, plan, auto`) and the hostile workspace was inert.
**Status:** VERIFIED
**Evidence class:** inspected-code (published package), measured-spike
**Evidence:** `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/acp-agent.js#L8191-L8200` (env spread), `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/acp-agent.js#L8208-L8212` (default `settingSources`), `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/acp-agent.js#L8103-L8109` (`allowBypass`), `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/permissions/modes.js#L1-L3` (`ALLOW_BYPASS = !IS_ROOT || !!process.env.IS_SANDBOX`), `npm:@agentclientprotocol/claude-agent-acp@0.91.0:package/dist/acp-agent.js#L360-L403` (the client-settable option list); licence Apache-2.0 (`package.json` `license`); sheet §6.2 rows `acp/*` (`availableModes` with and without the extension).
**Retrieved:** 2026-10-22T19:35:10Z–19:38:53Z (package reads, B2 and B3 heartbeat window); 2026-10-22T19:38:53Z–19:41:13Z (cells)
**Counter-evidence:** Other ACP agents expose different (or no) extensions; a generic client cannot know them. The `IS_SANDBOX` override means a root launch can also re-enable bypass.
**Implication for the spec:** The generic ACP client cannot govern settings, budgets or bypass by protocol alone: the box must (environment allowlist, isolated HOME and config, sandbox), and per-agent profiles may add known `_meta` options as *declared* fidelity, never assumed. A participant that offers a bypass mode and honours a model- or client-initiated switch to it must have that switch routed through the decision point or be classed `observe-only` for pre-execution policy (P8 REQ-POS-1001). REQ-HST-162, REQ-HST-163.
**Outline delta:** EXTENDS P8 F21 and F28: a hosted ACP wrapper passes ambient environment and bypass availability through unless the host closes both at launch.

### F14 — Codex app-server still carries no protocol version at the 0.163.0 release or at HEAD; the methods the adapter needs are stable at method level

**Claim:** At `rust-v0.163.0` and at HEAD `8eaf5fd115f0` `InitializeParams` holds `clientInfo` and optional capabilities (`experimentalApi`, `optOutNotificationMethods`, `requestAttestation`, MCP extensions) and `InitializeResponse` holds `userAgent`, `codexHome`, `platformFamily`, `platformOs` and no version; `initialize`, `thread/start`, `turn/start`, `turn/interrupt`, `account/read`, the three approval requests and the `turn/*`, `item/*`, `thread/tokenUsage/updated` and `serverRequest/resolved` notifications carry no `#[experimental]` marker (`thread/start` and `turn/start` inspect their params because some fields are experimental); experimental markers in `common.rs` number 105 at the release and 107 at HEAD (272 at the P6 pin).
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/v1.rs#L27-L33`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/v1.rs#L44-L71`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/v1.rs#L72-L85`; `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L499-L504`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L1057-L1062`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L1075-L1079`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L1794-L1810`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L1947-L1951`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L1979-L1991`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L2012-L2012`; `git diff --stat` of `v1.rs`, `common.rs` and `v2/item.rs` between the release and `8eaf5fd115f0` touches only `common.rs` (+25) and `item.rs` (+7/−1); counts by `grep -c '#\[experimental('` (local-measurement).
**Retrieved:** 2026-10-22T19:43:35Z–19:50:26Z
**Counter-evidence:** Field-level experimental status inside `ThreadStartParams` and `TurnStartParams` was not enumerated; the adapter stays on the fields the spike used (§4.2).
**Implication for the spec:** P6 REQ-POS-609 stands: the Codex adapter records `userAgent` as the negotiated "revision", pins a schema generated from the exact build it launches (the release ships the TypeScript schema in-tree), stays off the experimental surface by default and refuses with a typed error when a required method is absent. REQ-HST-164.
**Outline delta:** answers OBS-P6-001 (no version field yet; used methods stable).

### F15 — Hosted Codex is governable through the box, the broker and its approval requests only under `approvalPolicy: 'untrusted'`; `turn/interrupt` ends the turn within 20 ms but leaves an approved command running, and its token report can miss the call an interrupt cuts off

**Claim:** With `codex app-server` 0.163.0 inside the box (uid 1000 + Landlock, `sandboxPolicy: externalSandbox` with `networkAccess: restricted`, model traffic through a `CODEX_HOME` custom provider pointed at the broker, placeholder key):
(a) under `approvalPolicy: 'untrusted'` every shell command and file change arrived as an `item/commandExecution/requestApproval` or `item/fileChange/requestApproval` server request (3–4 per completed run), and a `decline` left the item `declined` and the workspace unchanged in 3/3 runs while the turn went on to `completed`; under `'on-request'` with the external sandbox no approval request arrived at all and the task completed unapproved in 3/3 runs;
(b) `turn/interrupt` ended the turn with `status: 'interrupted'` 15–19 ms later (N = 6) and meter-triggered interrupts 10–20 ms later (N = 6), but an approved `sleep 30 && touch slept.txt` that was running when the interrupt was sent kept running (two matching processes at the interrupt and one second later) and wrote its marker (3/3);
(c) the `thread/tokenUsage/updated` counts (`last` per call, cumulative `total`) equalled the broker's per-call usage in 21 of 22 runs; in one broker-triggered interrupt the notification after the interrupt repeated the previous call's usage, so `total` never included the crossing call (10,152 against 20,568 input tokens); Codex reports no cost;
(d) the participant held only the placeholder and sent an `authorization` header on every request whose header names the broker logged (30 of 74 OpenAI requests), `account/read` answered `account: null` with `requiresOpenaiAuth: false`, and a traced run showed Codex start `git ls-remote` against a GitHub-hosted OpenAI plugin repository and connect to two other external addresses on port 443 (all `EACCES`; across the 27 boxed Codex runs the plugin sync never got further than its lock file, while the unboxed control in F25 cloned the repository), and try to open the *enclosing* repository's `AGENTS.md` (`EACCES`, so `instructionSources` stayed empty), because Codex collects project instructions from the nearest `.git` ancestor down to the working directory;
(e) a host budget of 2.8 × 10⁻³ USD overshot by 1.5–2.3 × 10⁻⁴ USD on the participant-stream meter and 0.08–1.65 × 10⁻⁴ USD on the broker meter (N = 3 each), and the crossing call's `fileChange` had already been applied in 3/3 stream-metered and 1/3 broker-metered runs;
(f) Codex's own sandbox (the `codex sandbox` subcommand of the 0.162.1 CLI, no model call) could not start nested inside the box (`error building bubblewrap command: Permission denied`; the command did not run), and outside the box it made `$HOME` read-only under its workspace profile while still allowing writes to `/tmp`.
**Status:** VERIFIED
**Evidence class:** measured-spike, inspected-code
**Evidence:** sheet §6.2 rows `codex/*` and §6.12 (approval counts, usage reconciliation, timelines, strace inventory, own-sandbox probe), §6.13 (process counts). Approval decisions: `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L66-L85` (`Decline`: "User denied the command. The agent will continue the turn."; `Cancel`: "The turn will also be immediately interrupted."; `AcceptForSession` and `AcceptWithExecpolicyAmendment` widen future prompts); policies: `openai/codex@83086188ae06:codex-rs/protocol/src/protocol.rs#L1092-L1115` (`untrusted`: "Commands require approval unless an explicit exec policy rule allows them"; `on-request`: "The model decides when to ask"; `granular`; `never`) and `openai/codex@83086188ae06:codex-rs/protocol/src/protocol.rs#L1192-L1199` (`ExternalSandbox`: "Allows full disk access while honoring the provided network setting"); usage shape: `openai/codex@83086188ae06:codex-rs/app-server-protocol/schema/typescript/v2/ThreadTokenUsage.ts#L6-L6`; instruction discovery: `openai/codex@83086188ae06:codex-rs/core/src/agents_md.rs#L10-L18` ("An empty marker list disables parent traversal").
**Retrieved:** 2026-10-22T21:41:03Z–21:48:10Z (cells); 2026-10-22T20:12:10Z–20:12:19Z (own-sandbox probe); 2026-10-22T21:54:04Z–22:00:10Z (type and source reads, heartbeat window)
**Counter-evidence:** Only `gpt-6-luna` on the toy task; `granular` was not run; the per-turn `sandboxPolicy` was set on `turn/start` while `thread/start` echoed the default `readOnly`. The own-sandbox probe used the 0.162.1 CLI (the 0.163.0 package was then inside the release-age floor). Why `untrusted` asked for read-only commands such as `sed -n` was not traced. The interrupt-long command finished on its own after 30 s; whether Codex kills it on process exit was not tested.
**Implication for the spec:** The Codex adapter launches with `externalSandbox` (the box confines) and **must** set `approvalPolicy: 'untrusted'` (or a `granular` policy whose fields route every category to the host); `on-request` under an external sandbox makes Codex `observe-only` for pre-execution policy. The adapter answers only `accept`, `decline` or `cancel` and never a session-wide or policy-amending accept. After `turn/interrupt` the host waits for `turn/completed` and then kills the participant's command process group through the box. Usage comes from the broker; the participant's `total` is the `reported` channel, de-duplicated by its non-advancing value. The adapter sets an empty `project_root_markers` (and the box denies reads above the workspace) so no enclosing repository's instructions load, and the run records the box's denials of the participant's own outbound fetches (plugin repositories). REQ-HST-114, REQ-HST-124, REQ-HST-125, REQ-HST-137, REQ-HST-138.
**Outline delta:** CONFIRMS P6 F29 (Codex approvals are server requests) live; EXTENDS P8 matrix (Codex hosted: deny blocks, interrupt does not stop running commands); answers OBS-K1-006 and OBS-P8-002 for Codex.

### F25 — Over ACP, `codex-acp` turns a reject into Codex `cancel` and fails closed, and inside the box Codex's own sandbox cannot start, so every command escalates to the host; without the box its read-only sandbox read outside the workspace

**Claim:** `codex-acp` 2.2.2 (which runs its own pinned Codex 0.160.1) answered `initialize` with `protocolVersion: 1`, offered modes `read-only`, `workspace-write`, `agent` and `agent-full-access`, and presented every escalation as `session/request_permission` with options `allow_once`, `accept_execpolicy_amendment` (`allow_always`) and `cancel` (`reject_once`); choosing `cancel` blocked the command and ended the prompt with `stopReason: cancelled` in 3/3 runs, and the wrapper answers `cancel` whenever the permission request fails or lacks a complete decision set. Inside the box the first command failed in Codex's own sandbox and the agent asked for escalation, so every command reached the host (1/1 allow run completed the task with 2 requests); in a control run without Landlock (uid 1000 only) its read-only sandbox let the agent read files outside the workspace, it read the enclosing repository's `AGENTS.md` and declined to edit code citing that file's rule, it made no permission request, and its Codex cloned `https://github.com/openai/plugins` (62 plugin directories) into `CODEX_HOME` directly from GitHub, while in all 27 boxed Codex runs the same plugin sync left only its lock file.
**Status:** VERIFIED (cancel mapping 3/3); single-sample (provisional) for the allow run and the no-Landlock control
**Evidence class:** measured-spike, inspected-code (published package)
**Evidence:** sheet §6.2 rows `acp/codex-base`, `acp/codex-deny`, `acp/codex-deny-nolandlock` and §6.12; `npm:@agentclientprotocol/codex-acp@2.2.2:package/dist/index.js#L32022-L32034` (option ids, `Cancel: "cancel"`), `npm:@agentclientprotocol/codex-acp@2.2.2:package/dist/index.js#L32363-L32390` (`?? "cancel"` on a missing selection and on error); licence Apache-2.0 (`package.json`); at the 0.163.0 pin every sandbox policy reports full disk read access (`openai/codex@83086188ae06:codex-rs/protocol/src/protocol.rs#L1328-L1330`).
**Retrieved:** 2026-10-22T21:49:00Z–21:50:22Z (cells); 2026-10-22T21:54:04Z–22:00:10Z (dist read)
**Counter-evidence:** Two of the three cells are single runs. `codex-acp` pins an older Codex (0.160.1) than the app-server leg ran, so its behaviour can differ from the first-class adapter's. The escalation-to-host behaviour inside the box is an accident of Codex's sandbox failing, not a contract.
**Implication for the spec:** A Codex agent reached through the generic ACP client has the client's fidelity plus a profile: a reject ends the turn (map `cancelled` to the host's denial, not an operator cancel), the profile pins the mode to one whose sandbox defers to the box, and the box (not the agent's read-only mode) is what keeps reads inside the workspace. REQ-HST-163, REQ-HST-167.
**Outline delta:** answers OBS-P8-001 for Codex via ACP (deny blocks; the wrapper fails closed); EXTENDS P8 F21 (agent-side sandbox modes are not a host boundary).

### F16 — Claude Managed Agents is still beta, keeps tool inputs and outputs flowing to Anthropic and is not eligible for zero data retention, so the vendor-hosted mode stays out of the first-class set

**Claim:** On 2026-10-22 the Managed Agents pages carry `status: beta` and the `managed-agents-2026-04-01` header, the self-hosted page says "Tool inputs and outputs still flow to Anthropic's control plane", the overview says the service "is not currently eligible for Zero" data retention because it stores conversation history and outputs server-side, and the self-hosted security page assigns sandbox hardening, egress controls, per-session secrets and session-content retention in the customer's environment to the customer.
**Status:** VERIFIED (docs-only)
**Evidence class:** official-docs
**Evidence:** `https://platform.claude.com/docs/en/managed-agents/overview.md` (Retrieved 2026-10-22T19:44:42Z), front matter and *Beta access*, L111; `https://platform.claude.com/docs/en/managed-agents/self-hosted-sandboxes.md` (Retrieved 2026-10-22T19:44:43Z), L23; `https://platform.claude.com/docs/en/managed-agents/self-hosted-sandboxes-security.md` (Retrieved 2026-10-22T19:44:43Z), *What you own* and *What Anthropic cannot do for you*.
**Retrieved:** 2026-10-22T19:44:42Z–19:44:43Z
**Counter-evidence:** none found in the three pages.
**Implication for the spec:** Managed Agents remains a possible later adapter in the `vendor-hosted` harness location (P6 REQ-POS-621), with trace authority and data locality recorded as remaining with the vendor; it is not part of the C1 set (Q-21 G1-4). REQ-HST-165.
**Outline delta:** answers OBS-P6-004 (still beta; no retention guarantee for tool I/O at Anthropic).

### F17 — Hosts that run Claude Code or Codex today mostly hand the vendor's own switches to the box: Cloudflare bypasses both, Agno configures each natively, and Vercel's Codex adapter declares no built-in approvals

**Claim:** At their 2026-10-22 HEADs, Cloudflare's container harness launches Claude Code with `--dangerously-skip-permissions` and Codex with `--dangerously-bypass-approvals-and-sandbox` ("The container is the sandbox"); Agno AgentOS documents its Claude and Codex agents as configured through native options (for example `permission_mode="dontAsk"`, `approval_mode="deny_all"`), reports Codex cost as not reported ("unset cost does not mean zero spend") and calls external-agent tracing a pending follow-up; Vercel's `@ai-sdk/harness` (1.0.160, "experimental") has no static capability object, and its Codex adapter (app-server based) declares `supportsBuiltinToolApprovals: false` while its Claude Code, ACP, cline, opencode and pi adapters declare `true`.
**Status:** VERIFIED (Cloudflare and Vercel code); VERIFIED (docs-only) for Agno
**Evidence class:** inspected-code, official-docs
**Evidence:** `cloudflare/agents@cbf047d020ba:packages/agents/src/harness/container/runtime/presets/codex.ts#L140-L151` and `cloudflare/agents@cbf047d020ba:packages/agents/src/harness/container/runtime/presets/claude-code.ts#L50-L63`; `https://docs.agno.com/agent-os/multi-framework/configuration.md` (Retrieved 2026-10-22T19:56:23Z), *Claude configuration* and the Codex example; `https://docs.agno.com/agent-os/multi-framework/observability.md` (Retrieved 2026-10-22T19:56:24Z), the usage table and the tracing paragraph; `https://docs.agno.com/hitl/approval.md` (Retrieved 2026-10-22T19:56:37Z: approvals are built on Agno tool HITL flags); `vercel/ai@401cadc4e674:packages/harness/README.md#L1-L3`, `vercel/ai@401cadc4e674:packages/harness/src/v1/harness-v1.ts#L8-L20`, `vercel/ai@401cadc4e674:packages/harness/src/v1/harness-v1.ts#L45-L63`, `vercel/ai@401cadc4e674:packages/harness-codex/src/codex-harness.ts#L223-L230`, `vercel/ai@401cadc4e674:packages/harness-claude-code/src/claude-code-harness.ts#L856-L857`, `vercel/ai@401cadc4e674:packages/harness-acp/src/v1/acp-v1-harness.ts#L159-L160`.
**Retrieved:** 2026-10-22T19:47:15Z–19:56:38Z
**Counter-evidence:** Agno was read at docs depth only (no code pin); Cloudflare's presets may be one of several modes; the container itself may be well isolated (not examined).
**Implication for the spec:** "Governed hosting" is not the incumbent default: the closest incumbents either bypass approvals in favour of a container or leave governance to each vendor's switches. Heniochos's differentiator is the conjunction of box, egress broker, decision point and ledger per participant (G1-2), and the fidelity record must say per rule which of those a participant actually supports. REQ-HST-170.
**Outline delta:** CONFIRMS P12 F11 (only the conjunction is unclaimed); answers OBS-P7-001 (Tasks still not on routed sub-agents, `AgentHarness` still internal to `experimental/channels`: `cloudflare/agents@cbf047d020ba:docs/agents/tasks.md#L238-L246`, `cloudflare/agents@cbf047d020ba:packages/agents/src/experimental/channels/harness.ts#L1-L21`), OBS-P7-003 and OBS-P12-001.

### F18 — Two hosting registries at HEAD are still experimental: OpenClaw keeps its V1 harness contract past its own removal dates, and the AI SDK's HarnessV1 signals capability by method presence

**Claim:** OpenClaw's harness SDK page is still titled an "Experimental SDK surface", and `AgentHarness` (V1) plus V1 parameter types whose comments promise compatibility "through 2026-10-12" or removal "after 2026-10-12" are still present on 2026-10-22; Vercel's `HarnessV1` has `specificationVersion: 'harness-v1'`, two optional boolean capability flags, and a required `doCompact` that adapters whose runtime cannot honour it implement by throwing `HarnessCapabilityUnsupportedError`.
**Status:** VERIFIED
**Evidence class:** inspected-code, official-docs (docs at pin)
**Evidence:** `openclaw/openclaw@3e0475a199e5:src/agents/harness/types.ts#L123-L137`, `openclaw/openclaw@3e0475a199e5:src/agents/harness/types.ts#L177-L177`, `openclaw/openclaw@3e0475a199e5:src/agents/harness/types.ts#L736-L745`; `openclaw/openclaw@3e0475a199e5:docs/plugins/sdk-agent-harness.md#L1-L16` (docs at pin); `vercel/ai@401cadc4e674:packages/harness/src/v1/harness-v1-session.ts#L193-L203`.
**Retrieved:** 2026-10-22T19:47:15Z–19:56:08Z
**Counter-evidence:** Neither registry hosts black boxes under an external authority model, so neither is a direct template for Heniochos's ABI; both are evidence about naming and versioning only.
**Implication for the spec:** Heniochos's adapter SPI carries an explicit `fidelity` record (not method presence) and a typed `unsupported` refusal per operation, and does not depend on either registry; a later `interop` adapter could expose a Heniochos participant as a `HarnessV1` once it leaves experimental status (P7 REQ-POS-816). REQ-HST-171.
**Outline delta:** answers OBS-P3-003 (not stabilised; V1 not removed) and OBS-P7-003.

### F19 — Omnigent's ACP executor now relays `session/request_permission` to its policy and to the user, but fails open when nothing is wired and still does not read the agent's protocol version

**Claim:** At `aecabd1f41a9` the executor answers `session/request_permission` through `_decide_permission` (a policy `DENY` denies, `ASK` with no handler denies, otherwise it asks the user unless `bypassPermissions` is configured), picks `reject_*`/`allow_once` options rather than blanket grants, and "falls back to allow" when neither the policy nor the elicitation bridge is wired; it still sends `protocolVersion: 1` and never reads the agent's answer.
**Status:** VERIFIED
**Evidence class:** inspected-code
**Evidence:** `omnigent-ai/omnigent@aecabd1f41a9:omnigent/inner/acp_executor.py#L1015-L1038`, `omnigent-ai/omnigent@aecabd1f41a9:omnigent/inner/acp_executor.py#L1224-L1256`, `omnigent-ai/omnigent@aecabd1f41a9:omnigent/inner/acp_executor.py#L1257-L1288`, `omnigent-ai/omnigent@aecabd1f41a9:omnigent/inner/acp_executor.py#L528-L536`, `omnigent-ai/omnigent@aecabd1f41a9:omnigent/inner/acp_executor.py#L184-L184`; `grep -n 'get("protocolVersion"'` over the file returns nothing (local-measurement).
**Retrieved:** 2026-10-22T19:47:15Z–19:50:26Z
**Counter-evidence:** Whether a deny through Omnigent actually blocks a given agent was not run; F2 shows that `claude-agent-acp` honours a `reject_once` answer, which is the agent-side half.
**Implication for the spec:** The generic ACP client's decision point must fail closed (deadline then typed deny, K1 §6.3 row 21), never allow when unwired. REQ-HST-121.
**Outline delta:** CORRECTS P8 matrix cell `acp:<slug> ← Omnigent` pre-exec permission (`?` → relayed, fail-open when unwired); answers OBS-P8-001's code part.

### F20 — The ACP Registry's Antigravity entry runs a separate `agy_acp_server` binary, which answers `initialize` with protocol 1 and four authentication methods, without any account

**Claim:** The registry (`cdn.agentclientprotocol.com/registry/v1/latest/registry.json`) lists `antigravity-acp` 1.4.1 (licence "proprietary") as a binary archive whose command is `./agy_acp_server.par` (with a `localharness_external` binary beside it), not `agy`; launched inside the spike sandbox with no network it answered `initialize` with `protocolVersion: 1`, `loadSession`, image, audio and embedded-context prompts, MCP over HTTP and SSE, session list and resume, `_meta.antigravity`, and auth methods `oauth-personal`, `oauth-business`, `gemini-api-key` and `agent-platform`; it aborted on this VM's missing IPv6 support until started with its own `--enforce_kernel_ipv6_support=false` flag.
**Status:** VERIFIED
**Evidence class:** measured-spike, official-docs
**Evidence:** `https://cdn.agentclientprotocol.com/registry/v1/latest/registry.json` (Retrieved 2026-10-22T19:48:52Z; 43 agents); archive `agy-acp-server-1.4.1-linux-x86_64.zip` sha256 `2e37012ceb2a5c7fc7309b6e6596234fb637ee3c62a5199f65d4cbe777871384`; sheet §6.11 (initialize transcript).
**Retrieved:** 2026-10-22T19:55:59Z (transcript)
**Counter-evidence:** Only `initialize` ran; no session was created, so behaviour under prompts and permissions is unknown. The archive was published 2026-10-16, inside the 7-day floor; it was run as a black-box probe, not adopted.
**Implication for the spec:** Antigravity is reachable through the generic ACP client like any registry agent, with an API-key method available (`gemini-api-key`, which would need a credential Q-24 does not provide). Registry entries are launch recipes the host must still box (binary, args, environment), and a registry `version` is a declared, not a negotiated, version. REQ-HST-166.
**Outline delta:** answers OBS-P4r1-001; CORRECTS P4r1 F11's open alternative (the registry runs a vendor ACP server binary, not `agy`).

### F21 — Derivation: the minimal observational ABI is seven operations plus a box, because every signal the three protocols expose falls into one of them and every governance rule that works on a black box works through the box or through one of them

**Claim:** The union of what the Claude Agent SDK, Codex app-server and ACP expose reduces to: launch/resume (with an opaque foreign handle), send a turn, interrupt, close, a normalised event stream, an inbound permission decision, and a usage record; governance that does not fit these (confinement, credentials, egress, pre-call budget) is enforced by the launch envelope, so it needs no participant cooperation.
**Status:** VERIFIED (as a derivation over F2–F15, F24, F25 and the mapping tables in §4)
**Evidence class:** derivation
**Evidence:** The argument, step by step:
1. Lifecycle. SDK `query()`/`resume`/`forkSession`, Codex `thread/start`/`thread/resume`/`thread/fork`, ACP `session/new`/`session/load`/`session/resume` all create or reattach a foreign session identified by an opaque id (§4.1–§4.3).
2. Turns. SDK user messages (streaming input), Codex `turn/start` (plus `turn/steer`), ACP `session/prompt` each start one turn and end with a typed result (F8, F15, F12).
3. Interrupt. `Query.interrupt()`, `turn/interrupt`, `session/cancel` (F7, F15).
4. Events. SDK messages and hooks, Codex notifications, ACP `session/update` are all one-way streams of typed facts (F10, F15).
5. Decisions. `canUseTool`/`PreToolUse`, Codex server requests, ACP `session/request_permission` are all host-answered requests with a closed option set (F2, F15).
6. Usage. SDK `result.modelUsage` and `total_cost_usd`, Codex `thread/tokenUsage/updated`, ACP `usage_update` and `PromptResponse.usage` (F5, F15).
7. Supply. Instructions, tools and skills enter as launch options (system prompt append, MCP servers, skill paths) or first-turn input in all three; none needs a separate runtime operation.
8. Everything a black box does to the outside world goes through its process (files, commands), its network (model calls, fetches) or its credentials, which the box confines, the egress broker mediates and the isolated HOME withholds (F1, F4); these need no protocol support.
**Retrieved:** derivation written 2026-10-22T20:03:34Z–20:06:11Z (heartbeat window)
**Counter-evidence:** Vendor-hosted harnesses (Managed Agents, OpenAI Agents API) put the harness outside the box, so the box governs only their compute (F16; P6 F34, F36). Steering (`turn/steer`) and plan or mode changes are optional extensions, not part of the minimum.
**Implication for the spec:** §3.3's `HostedParticipantAdapter` SPI and `ParticipantSession`. REQ-HST-100 to REQ-HST-106.
**Outline delta:** EXTENDS A3 F9 (hosted participant class) with a concrete minimal surface; CONFIRMS P6 F37 (authority outside both harness and compute).

### F22 — Derivation: the egress broker is the one place a host can enforce a pre-call budget on a black box, so pre-call budget policies are admissible exactly for participants whose model traffic the broker carries

**Claim:** A host can refuse the *next* model call of an opaque participant only if that call passes through a component the host controls; the egress broker sees every call of a participant launched with a broker base URL and no direct network (F1, F4), can estimate a call's cost from the request before forwarding it and can refuse it with a provider-shaped error, while the participant's own usage stream arrives only after a call ends (F6).
**Status:** VERIFIED (as a derivation; the gate mechanism was exercised but never had to refuse a call)
**Evidence class:** derivation, measured-spike
**Evidence:** The argument: (1) a participant-reported meter observes usage after a response (F6, docs *Budget headroom*); (2) the broker observes the request before forwarding (sheet §6.4, `egress.request` precedes `egress.call`); (3) the broker's refusal is a normal API error that each participant already handles as a failed call (the spike's gate returns a provider-shaped 400; how each participant reacts to a refusal was not exercised, because the gate never fired: OBS-H1-005); (4) therefore pre-call admission (K1 `beforeModelCall`) is implementable for a hosted participant iff the broker carries its traffic, and K1 REQ-KRN-125's refusal rule applies to participants that use a subscription login, a vendor-hosted harness or a transport the broker cannot carry.
**Retrieved:** derivation written 2026-10-22T20:03:34Z–20:06:11Z (heartbeat window)
**Counter-evidence:** The broker can estimate input tokens from the request body but not output tokens; the bound is "remaining budget covers the estimated input plus the declared `max_tokens`", which some participants do not send. A participant that retries a refused call in a loop could burn wall-clock time; the gate must count refusals.
**Implication for the spec:** §4.5: the hosted meter has a pre-call gate at the broker and a post-response check on both channels, and admission refuses `pre-call` budget policies for participants without broker-carried traffic. REQ-HST-132, REQ-HST-136.
**Outline delta:** EXTENDS K1 REQ-KRN-125 and P8 REQ-POS-1005 (where pre-call enforcement is possible for black boxes).

### F23 — opencode publishes two lines side by side and its V2 core still lacks LSP diagnostics after edits

**Claim:** On 2026-10-22 opencode's tags reach `v1.19.4` and `v2.1.3`, the ACP Registry lists both (`opencode` 1.19.4 and `opencode-v2` 2.1.3), the default branch's `package.json` is 2.1.3, and the V2 core's `edit.ts`, `write.ts` and `file-mutation.ts` still carry the "Add LSP notification and diagnostics after LSP runtime exists" TODOs.
**Status:** PARTIALLY VERIFIED (GitHub's `releases/latest` was not readable from this session)
**Evidence class:** inspected-code, official-docs
**Evidence:** `git ls-remote --tags https://github.com/anomalyco/opencode` (2026-10-22T19:52:13Z); registry JSON as in F20; `anomalyco/opencode@889abb4657e9:packages/core/src/tool/plugin/edit.ts#L203-L205`, `anomalyco/opencode@889abb4657e9:packages/core/src/tool/plugin/write.ts#L42-L44`, `anomalyco/opencode@889abb4657e9:packages/core/src/file-mutation.ts#L129-L131`.
**Retrieved:** 2026-10-22T19:52:13Z–19:56:08Z
**Counter-evidence:** Which line opencode calls "stable" is a release-metadata question the tags do not settle.
**Implication for the spec:** opencode is not a first-class adapter under G1-4; it is reached through the generic ACP client (`opencode acp`), and its fidelity record is the client's plus whatever the agent declares. No requirement.
**Outline delta:** partial readout for OBS-P4-003 (carried to X5 for the release check).

## 3. Part 1 — the hosted-participant ABI (`hosting`)

### 3.1 Responsibility and boundary

`hosting` turns a foreign agent harness into a Heniochos `Participant` (A3 seam; K1 §3.4 item 4) without reaching inside it. It owns:
- the **adapter SPI** that one package implements per participant family, and the three C1 adapters (Claude Agent SDK, Codex app-server, generic ACP client);
- the **launch envelope**: it asks `sandbox` for a `hosted-participant` placement (K7 §4.4), `egress` for a model route with an injected credential, and builds an isolated HOME and config directory with an environment allowlist;
- the **normalisation** of foreign events into ledger kinds with `mediation` and `provenance`, and the routing of foreign permission requests to `authority`'s `DecisionPoint`;
- the **fidelity record** each adapter declares and the conformance kit that compares declared with observed fidelity;
- the binding of the K1 execution envelope to a hosted run (§4.5) and the mapping of native terminal states to `TerminalOutcome` (§4.4).

It does not own the sandbox backend, the egress broker, the policy language, the budget meter, the event envelope or experiment comparability. It never grants authority; it asks for it.

### 3.2 Alternatives considered

| Option | Seen in | Verdict |
|---|---|---|
| (A) No ABI: run each vendor CLI as a sandboxed command and import its transcript afterwards | Zed `eval-cli`, Symphony's park-on-approval (P8 F37, F47) | **Rejected as the hosting mode; kept as an import path.** No pre-execution permission, no mid-turn interrupt, cost post hoc only. P6 REQ-POS-628's importers remain for evals. |
| (B) Host through the container only, with vendor bypass flags | Cloudflare container presets (F17) | **Rejected as the default.** Confinement is necessary, not sufficient: approvals, budgets and audit facts are lost (`observe-only` class). Allowed only as a declared `observe-only` participant. |
| (C) One universal protocol (ACP) for every participant | Helix, OpenHands `ACPAgent`, Zed (P8 F15, F21, F45) | **Rejected as the only route.** ACP v1 hides turn structure and usage on cancel (F5), and governance needs vendor `_meta` (F13); first-class SDK and app-server adapters carry more signal (§5). Kept as the generic third adapter (G1-4). |
| (D) Adopt an existing harness registry (AI SDK `HarnessV1`, OpenClaw `AgentHarnessV2`) | F17, F18 | **Rejected as a dependency** (both experimental; neither routes authority outside the harness). An `interop` export to `HarnessV1` stays possible later. |
| (E) Make Heniochos the vendor harness's compute (Codex `exec-server`, Managed Agents worker) | P6 F25, F34, F36 | **Deferred.** Harness and history stay with the vendor (F16); the box then governs compute only. Possible C2 adapters with `harness_location: vendor`. |
| (F) **Observational ABI plus a governed launch envelope** | derived (F21, F22) | **Chosen.** Seven operations, a declared fidelity record, and the box, egress broker and decision point as the enforcement points. |

### 3.3 Interfaces (TypeScript-flavoured pseudo-signatures, not code)

```ts
// contracts — types only (shared with K1, K7, R2)
type AdapterId = `${string}#${string}`                 // '@scope/hosting-claude#agentSdk'
type Mediation = 'mediated' | 'reported' | 'inferred' | 'reconstructed'   // A3 REQ-ARCH-106 plus 'inferred' (P8 REQ-POS-1008)
type Provenance = { channel: 'egress' | 'participant' | 'box' | 'host'; foreignKind?: string; foreignId?: string }

interface ForeignHandle {                              // recorded as hosting.handle.recorded; opaque to everything but its adapter
  adapter: AdapterId
  participantVersion: string | 'unknown'               // as reported (Claude init claude_code_version, Codex userAgent, ACP agentInfo.version)
  negotiated: { protocol: string; revision: string }   // e.g. { protocol: 'acp', revision: '1' } | { protocol: 'codex-app-server', revision: <userAgent> }
  sessionId: string                                    // vendor session / thread id
  resumable: boolean
}

// <scope>/hosting — the adapter SPI (one package per participant family)
interface HostedParticipantAdapter<K = unknown> {
  readonly id: AdapterId
  readonly version: SemVer
  readonly fidelity: FidelityRecord                    // §5.1; content-addressed (capabilityRecordDigest, K7 §4.3)
  readonly knobs: KnobSchema<K>                        // the only ablatable surface (§6.2); every knob has an effect test
  probe(env: HostEnv): Promise<ProbeResult>            // binary present, version, protocol answer; never a model call
  launch(spec: LaunchSpec<K>, host: HostServices): Promise<ParticipantSession>
}

interface LaunchSpec<K> {
  runId: RunId
  plan: HostedPlan                                     // K7 ResolvedPlan.hosted plus RunSettings bindings (§6)
  workspace: WorkspaceRef                              // S2 manifest; mounted read-write inside the box
  envelope: ExecutionEnvelopePolicy                    // K1 §5.3; dimensions the adapter cannot enforce are refused at admission
  instructions?: InstructionDelivery                   // { mode: 'append-system' | 'first-turn' | 'workspace-file'; text | ArtifactRef }
  tools?: HostToolOffer[]                              // host-served MCP servers; each call is still an effect under authority
  skills?: SkillRef[]                                  // K5; copied into the participant's isolated config, never its user dir
  resume?: ForeignHandle
  knobs: K
}

interface HostServices {                               // every member is another part's public seam
  sandbox: SandboxLauncher                             // S1/S2: confine(argv, policy) → ConfinedProcess; probe() → enforcement level
  egress: EgressBroker                                 // S4: route(provider) → { baseUrl, placeholderKey }; per-call meter and gate
  decide: DecisionPoint                                // S3/S7: decide(request, deadline) → permit | deny | ask … (typed default deny)
  meter: ExecutionGuard                                // K1 §5.3: beforeModelCall / afterResponse / tick
  sink: EventSink                                      // R2: append(event) with fence and mediation
  clock: MonotonicClock
}

interface ParticipantSession {
  readonly handle: ForeignHandle
  send(input: PrincipalInput, o?: { whenBusy: 'steer' | 'follow_up' }): Promise<TurnHandle>   // steer only where the adapter declares it
  interrupt(reason: InterruptReason): Promise<InterruptReceipt>  // { requestedAt, ackAt?, deadlineMs }; process kill after the deadline
  close(mode: 'graceful' | 'kill'): Promise<ExitRecord>
  events(): AsyncIterable<HostedEvent>                 // normalised facts, already appended to the ledger by the adapter
}
interface TurnHandle { turnId: string; done: Promise<HostedTurnResult> }
interface HostedTurnResult {
  native: { label: string; detail?: Json }             // e.g. 'error_max_budget_usd/budget_exhausted', 'interrupted', 'end_turn'
  outcome: TurnOutcome | TerminalOutcome               // K1 §6.1–6.2, mediation 'reported'
  usage: UsageRecord[]                                 // per call where known, else per turn
}

interface UsageRecord {                                // P8 REQ-POS-1003; T3 owns the schema
  callId?: string
  channel: 'egress' | 'participant'                    // who measured it
  provenance: 'measured' | 'reported' | 'estimated' | 'unavailable'
  model?: string
  tokens?: { input?: number; cacheRead?: number; cacheWrite?: number; output?: number; reasoning?: number }
  costUsd?: number | 'unavailable'                     // never 0 for "not reported"
  accumulation: 'per-call' | 'per-turn' | 'cumulative-session'
}

// the Participant the rest of Heniochos sees (A3 seam; K1 RunHandle and TerminalOutcome)
function createHostedParticipant(adapter: HostedParticipantAdapter, host: HostServices): Participant   // participantClass 'hosted'
```

**The operations, and why each is in the minimum (F21).**

| # | ABI operation | Purpose | Claude Agent SDK | Codex app-server | ACP client |
|---|---|---|---|---|---|
| 1 | `probe` | version and protocol before any spend | binary `--version`; `system/init` on start | `initialize` (no model call) | `initialize` (no model call; F12, F20) |
| 2 | `launch` / `resume` | start or reattach a foreign session | `query({ resume, forkSession })` | `thread/start` / `thread/resume` / `thread/fork` | `session/new` / `session/load` / `session/resume` |
| 3 | `send` | one turn | streaming-input user message | `turn/start` (`turn/steer` while busy) | `session/prompt` |
| 4 | `interrupt` | stop the current turn | `Query.interrupt()` | `turn/interrupt` | `session/cancel` |
| 5 | `close` | end the session and the process | end input; process exit | close stdin; process exit | `session/close` where offered; process exit |
| 6 | `events` | normalised fact stream | SDK messages + 33 hook events | notifications | `session/update` |
| 7 | `decide` (inbound) | pre-execution permission | `canUseTool` + `PreToolUse` | `item/*/requestApproval` server requests | `session/request_permission` |
| — | `usage` (in `events` and turn results) | cost accounting with provenance | `result.modelUsage`, `total_cost_usd` | `thread/tokenUsage/updated` (tokens only) | `usage_update.cost`, `PromptResponse.usage` |
| — | **the box** (launch envelope) | confinement, egress, credentials, settings isolation | `pathToClaudeCodeExecutable` → sandbox launcher; `env` allowlist; `ANTHROPIC_BASE_URL` → broker | argv under the sandbox launcher; `CODEX_HOME` config with a broker provider | argv under the sandbox launcher; environment allowlist; agent-specific `_meta` |

Context, tools and skills are supplied at `launch` (instructions as a system-prompt append or first-turn text, tools as host-served MCP servers, skills copied into the participant's isolated config), so they need no runtime operation of their own.

### 3.4 Standalone-adoption story

`hosting` is standalone-required (K7 F15). Three adoption depths:
1. **Without the kernel or `compose`.** An application imports `@scope/hosting` and one adapter, supplies `HostServices` from any implementations (including in-memory fakes from `testkit`: an allow-all `DecisionPoint`, an `EventSink` that collects into an array, a no-op meter, and a `SandboxLauncher` that refuses unless the host declares `unconfined` as a named weaker grant), and drives `ParticipantSession` directly. It gets normalised events, typed turn results and usage with provenance.
2. **With `sandbox`, `egress` and `authority` only.** The same, with real confinement and credential mediation: the governed-hosting configuration the spike exercised (F1–F7), without a ledger.
3. **As a Heniochos `Participant`.** `createHostedParticipant` plugs into `compose` (variant H, K7 §5.8), so coordination, measurement and surfaces treat it like the native kernel except for the declared class.

Conformance (`testkit`): each adapter ships recorded fixture transcripts (P6 REQ-POS-627) and a live kit that runs the toy task under each H3 rule in §5.2 and writes `hosting.fidelity.observed` records; the kit runs without the proprietary SDKs installed in fixture mode.

### 3.5 Data model and ledger events

Hosted runs use R1's families (K1 §7.1 says hosted runs emit lifecycle and scope kinds through adapters and never `kernel.*`). `hosting` owns family 13 and adds four kinds (**NEW** marks a deviation proposal for R2 under REQ-RUN-115).

| R1 family | Kind | Producer | Mediation | Payload (key fields) | Source in the spike |
|---|---|---|---|---|---|
| 1 Lifecycle | `ledger.run.created` | hosting | mediated | `participantClass: 'hosted'`, adapter id and version, declared participant package and digest, `capabilityRecordDigest`, effective envelope with every dimension's enforcement channel, isolation record (§3.8), credential source | host |
| 1 | `ledger.run.started` / `.idle` / `.suspended` / `.resumed` | hosting | mediated | `.suspended`: driver stop (participant crashed, host shutdown) | host |
| 1 | terminal `ledger.run.*` | hosting | reported (outcome) + mediated (envelope facts) | full `TerminalOutcome`, native label, `mediation: 'reported'` | SDK `result`; Codex `turn/completed`; ACP `PromptResponse.stopReason` |
| 13 | **NEW** `hosting.participant.launched` / `.exited` | hosting | mediated | argv digest, sandbox backend and policy digest, environment *names*, exit code or signal | box |
| 13 | **NEW** `hosting.negotiation.recorded` | hosting | mediated | protocol, offered, answered, agent info, refusal if no overlap | `initialize` |
| 13 | `hosting.handle.recorded` | hosting | reported | `ForeignHandle` | SDK `session_id`; Codex `thread.id`; ACP `sessionId` |
| 13 | `hosting.event.reported` | hosting | reported | foreign kind, foreign id, payload by reference (artifact) | every foreign event (durability `eph` for deltas) |
| 13 | **NEW** `hosting.fidelity.observed` | testkit / hosting | mediated | rule id, declared grade, observed grade, evidence ref | conformance runs |
| 2 Scope | `ledger.turn.opened` / `.closed` | hosting | reported (SDK, Codex, ACP v2) or inferred (ACP v1) | foreign turn id, native label | SDK result per turn; Codex `turn/started`/`completed`; ACP prompt call |
| 2 | `ledger.step.opened` / `.closed` | hosting | mediated | one per model call seen by the egress broker | egress |
| 4 Model | `model.call.requested` / `.completed` / `.failed` | egress (owner `model`) | mediated | provider, model, tokens, list-price cost, latency, status, partial flag | egress (227 Claude calls, F4) |
| 5 Effects | `effects.effect.intended` / `.settled` | hosting | reported | tool kind, foreign item id, input by reference, status, exit code | SDK `tool_use`/`tool_result`, hooks; Codex `item/started`/`completed`; ACP `tool_call`/`tool_call_update` |
| 6 Authority | `authority.approval.requested` / `.resolved` | authority | mediated | foreign request id, tool, input digest, options offered, decision, deadline | `canUseTool`/hooks; Codex server requests; `session/request_permission` |
| 7 Budget | `budget.usage.consumed`, `budget.limit.exhausted`, **NEW (K1)** `budget.limit.warned` | budget | mediated (egress) or reported (participant) | dimension, channel, observed, limit, overshoot `{ value, provenance: 'measured' }` | meter (F6) |
| 9 Context | `context.compaction.recorded` | hosting | reported (SDK `compact_boundary`) or inferred (ACP v1 tool call) | trigger, tokens before and after where reported | F9 |
| 12 Coordination | `subagents.child.spawned` / `.joined` | hosting | reported | foreign sub-agent id; no budget carve possible inside the box | SDK `parent_tool_use_id`; Codex collaboration items (not exercised) |
| 16 Deltas | `hosting.event.reported` with `durability: eph` | hosting | reported | text and output deltas | SDK partial messages; Codex `*/delta`; ACP chunks |

Rules: (1) everything the host itself observes (box, egress, decisions, meter) is `mediated`, and everything the participant tells the host is `reported`; (2) a reported fact never overwrites a mediated one: where they disagree (cost on cancel, F5), both are kept and projections prefer the mediated one; (3) authority decisions are durable host events even though the foreign rollout may omit them (R1 F19); (4) foreign payloads are opaque artifacts referenced by digest (P6 F31).

### 3.6 State transitions

```mermaid
stateDiagram-v2
  [*] --> admitted: admission (envelope vs fidelity record; sandbox probe; egress route)
  admitted --> refused: rule needs a channel the participant lacks / enforcement unavailable
  admitted --> launching: hosting.participant.launched
  launching --> negotiated: initialize answered (hosting.negotiation.recorded)
  launching --> failed_launch: no answer before deadline / version mismatch
  negotiated --> idle: session created (hosting.handle.recorded)
  idle --> turn_running: send()
  turn_running --> awaiting_decision: permission request routed to DecisionPoint
  awaiting_decision --> turn_running: decision answered (or deadline → typed deny)
  turn_running --> interrupting: interrupt() (budget, cancel, wall clock)
  interrupting --> idle: native turn end within deadline
  interrupting --> killed: deadline passed → sandbox kills the process tree
  turn_running --> idle: native turn end (turn outcome)
  idle --> closed: close()
  turn_running --> crashed: process exit without turn end
  crashed --> suspended: driver stop; resumable if handle.resumable
  suspended --> negotiated: resume (relaunch + session/load or thread/resume)
  closed --> [*]
  killed --> [*]
  refused --> [*]
  failed_launch --> [*]
```

`refused`, `killed`, `failed_launch` and the end of `closed` each produce exactly one terminal lifecycle event (K1 REQ-KRN-131: a crash is a driver stop, not an outcome).

### 3.7 Producers and consumers

| Direction | Part · unit | What |
|---|---|---|
| consumes | `sandbox` · S1, S2 | `SandboxLauncher.confine` for the whole participant process; enforcement probe (Q-41: refusal when none) |
| consumes | `egress` · S4 | broker route with placeholder credential; per-call metering; pre-call gate |
| consumes | `authority` · S3, S7 | `DecisionPoint` with deadline and typed default deny |
| consumes | `budget` · K1, T3 | `ExecutionGuard` hooks at the broker and at turn boundaries |
| consumes | `compose` · K7 | `ResolvedPlan.hosted`; `HostedParticipantDefinition` body (§6) |
| produces | `ledger` · R2 | the kinds in §3.5 |
| produces | `trace` · T1 | protocol-derived spans tagged `derived` (P8 REQ-POS-1006) |
| produces | `evals`, `experiments` · E1, E2 | participant-level factor cells with plan digest and fidelity record digest; not-scorable reasons from non-subject outcomes |
| produces | governance · H3 | the fidelity table (§5) as the input to its governance matrix and comparability annotations |
| peer | `expose` · H2 | the inverse role: Heniochos as an ACP agent maps `TerminalOutcome` back to ACP stop reasons |

### 3.8 Failure and recovery

- **Participant binary missing or version drift.** `probe` fails or reports a version other than the plan's declared package → typed `refused/unsupported_requirement` before any spend (unless the definition allows drift, which then marks the plan `identified: false` for experiments).
- **No protocol overlap.** `refused/unsupported_requirement` with offered and answered versions recorded (F12).
- **Enforcement unavailable.** Sandbox probe reports none and no named weaker grant → `refused/enforcement_unavailable` (Q-41). Egress route unavailable → refusal of every policy that needs the egress channel (budget pre-call gate, credential mediation).
- **Participant crash mid-turn.** Driver stop → `ledger.run.suspended`; the egress broker's last mediated calls and the decision log stay authoritative; resume relaunches the participant and reattaches by handle where `resumable`, else the run ends `failed/_participant_crashed` (`infrastructure`).
- **Interrupt not honoured.** After `interruptDeadlineMs` the box kills the process tree; the turn records `kernel.interrupt.applied`-equivalent hosting events and the run ends `cancelled` or `budget_exhausted` with `mediation: 'mediated'`.
- **Decision point unreachable.** The adapter answers deny (typed default) and records it; it never answers allow by default (F19 counter-example).
- **Usage disagreement.** Mediated egress usage wins for budgets; both records stay (F5).

### 3.9 Authority and security obligations

1. The participant process holds no real credential: placeholder key, broker base URL, isolated HOME and config, environment allowlist (F4; P8 REQ-POS-1004).
2. Network: only the broker's port, plus any egress the policy grants through S4 (F1).
3. Filesystem: workspace read-write, the participant's install read-only, nothing else; known ambient credential paths are absent by construction (F4).
4. Settings and instructions: no user or project tier loads unless the definition says so, and restrictive tiers may narrow but never widen (F3, F13).
5. Approvals: every permission request goes to `DecisionPoint`; a participant mode or configuration that bypasses requests, or a mode switch the host cannot veto, makes the participant `observe-only` for pre-execution policy (P8 REQ-POS-1001).
6. Budget-aware decisions: once any envelope dimension is exhausted, the decision point denies every further request from that participant (F6).
7. Hooks, plugins and MCP servers inside the participant run inside the box (they cannot escape it), but are not under the decision point; the fidelity record says so (P6 F29).
8. Telemetry: participant exporters are off or pointed at Heniochos; vendor-default exporters are recorded (P6 REQ-POS-626).

### 3.10 Resource expectations

From the spike (sheet §7): a hosted Claude turn on the toy task cost 1.1–4.3 × 10⁻³ USD on `claude-haiku-5-5` (cache-warm runs about 1.1–1.5 × 10⁻³), took 4–7 s wall time and three model calls; a completed hosted Codex turn cost 2.9–3.7 × 10⁻³ USD on `gpt-6-luna` (each thread's first call writes about 10⁴ cached tokens), took 6–14 s and 2–5 model calls. The egress broker adds one loopback hop per call (no overhead measured separately; latency per call 0.8–2.4 s for Claude and 1.1–4.7 s for Codex end to end, dominated by the provider). Process start-up of the participant under the launcher was not separated from the first model call. A long-lived participant process per session is the expected shape (Claude and Codex keep one process per session; ACP likewise).

### 3.11 Acceptance criteria

| Id | Criterion | Layer |
|---|---|---|
| AC-H1-1 | The SPI types and `ForeignHandle`, `UsageRecord`, `FidelityRecord` live in `contracts`; `hosting` depends on no composition | engineered |
| AC-H1-2 | Each adapter passes its fixture kit without the vendor SDK installed (recorded transcripts for every condition in sheet §6.2) | fixture-verified |
| AC-H1-3 | Live: each first-class adapter completes the toy task inside the default sandbox with a placeholder credential, every side-effecting call routed to `DecisionPoint`, and a deny blocks it (N ≥ 3) | live-executed |
| AC-H1-4 | Live: interrupt latency and budget overshoot are recorded as measured values for each adapter (N ≥ 3) | live-executed |
| AC-H1-5 | Declared fidelity equals observed fidelity for every rule in §5.2, or the difference is a recorded `hosting.fidelity.observed` defect | live-executed |
| AC-H1-6 | A hosted run and a native run of the same task produce the same lifecycle and scope kinds and P-eval rows, differing only in `participantClass`, mediation values and the fidelity record digest | fixture-verified |

### 3.12 Tier hypothesis, build round and theses

- **C1 (round 2)** per Q-21 G1-4: the SPI, the three adapters, the fidelity record, the conformance kit, the hosted meter binding. The contract *types* go into `contracts` at C0 (they cost nothing and keep K1's `participantClass` honest), with no C0 adapter.
- **C2:** vendor-hosted adapters (Managed Agents worker, Codex `exec-server` environment), `HarnessV1` interop export, H3 governance annotations.
- **Theses.** T4 (hosted participants): **supports** — shared sandbox, policy, credentials and ledger work at useful fidelity for three participants (F1–F7, F15, F25), with budgets at call granularity and recorded overshoot; **weakens equivalence** — usage on cancel and compaction, sub-agents and compaction inside the box remain reported or invisible, and Codex's interrupt leaves running commands to the box (F5, F9, F15). T1 (one ledger): **supports** — hosted facts fit R1's families with four `hosting` kinds (F10). T2 (enforced safety by default): **supports** — the box and broker enforce confinement and credential mediation without participant cooperation (F1, F4). T3 (harness as a factor): **supports at participant level only** (§6.3). T8 (integration as moat): **supports** — the incumbents read either bypass governance or delegate it to vendor switches (F17).

## 4. Part 2 — adapter mappings and the signals each loses (answer to brief Q2)

Each table maps the ABI (§3.3) onto one participant surface. "Lost" means the host cannot observe or control the signal through that surface; the box and the egress broker recover some of it (marked ⟶ box or ⟶ egress).

### 4.1 Claude Agent SDK adapter (`@scope/hosting-claude#agentSdk`; SDK 0.3.301, Claude Code 2.1.301 measured)

| ABI element | Mechanism | Fidelity | Lost or degraded |
|---|---|---|---|
| launch | `query({ prompt: AsyncIterable, options })` with `pathToClaudeCodeExecutable` = the sandbox launcher wrapping the bundled binary, `env` = allowlist (the SDK passes it as the child's whole environment; sheet §6.3), `cwd` = workspace, `settingSources: []`, `permissionMode: 'default'`, `permissionPrompts: 'host'` | full (F2, F11) | — |
| resume / fork | `resume` + `forkSession`; transcript in the isolated `CLAUDE_CONFIG_DIR` (P6 F31) | reported | transcript format undocumented (opaque artifact) |
| send | streaming-input user message per turn; one `result` per turn | full | — |
| interrupt | `Query.interrupt()` → `error_during_execution` / `aborted_tools` in 26–39 ms (F7) | full | — |
| events | 6 SDK message types, 33 hook events (8 fired here), `includePartialMessages` stream events | reported; hooks fire before and after each tool | usage is final only on the `result` (per assistant message it is not final: `npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L3660-L3660`); the stream event `message_delta` carries per-call usage (F6) |
| decide | `canUseTool` (permission prompts) and `PreToolUse` hook (every tool, first in the order) | full for gated tools (F2) | reads inside working directories are approved before the host sees them (⟶ box) |
| usage | `result.modelUsage`, `total_cost_usd` (list-price estimate; equals egress, F5) | reported = measured | internal helper calls outside the query pipeline are excluded by the SDK's own definition (`npm:@anthropic-ai/claude-agent-sdk@0.3.301:package/sdk.d.ts#L5806-L5813`) (⟶ egress) |
| native ceilings | `maxTurns` (round trips, F8), `maxBudgetUsd` (post-response, F6), `taskBudget` (alpha) | participant-enforced at host request | overshoot one response |
| compaction | `compact_boundary` message, `PreCompact`/`PostCompact` hooks; `/compact` input | reported (F9) | automatic-compaction trigger threshold undocumented |
| sub-agents | `parent_tool_use_id`; `SubagentStart`/`SubagentStop` hooks; budget covers them | reported | no per-child carve from outside (K1 F15) |
| credentials | placeholder key + `ANTHROPIC_BASE_URL` → broker; `apiKeySource` reports the env var only (F4) | ⟶ egress | the participant's own report cannot reveal mediation |
| version | `system/init.claude_code_version`, SDK package version | reported | — |

### 4.2 Codex app-server adapter (`@scope/hosting-codex#appServer`; `@openai/codex` 0.163.0)

| ABI element | Mechanism | Fidelity | Lost or degraded |
|---|---|---|---|
| probe | `initialize { clientInfo, capabilities: { experimentalApi: false } }` → `userAgent`, `codexHome`, platform; `account/read` (no model call) | reported (F14) | no protocol version; `userAgent` is the only revision |
| launch | native binary `codex app-server` under the sandbox launcher; `CODEX_HOME` per run with a `config.toml` naming a custom model provider whose `base_url` is the broker and whose `env_key` holds a placeholder; analytics and feedback off; `thread/start { model, cwd, approvalPolicy: 'untrusted' }` | mediated (box) + reported | `thread/start` echoes the default `readOnly` sandbox; the effective policy is the per-turn one |
| resume / fork | `thread/resume`, `thread/fork` with the thread id; rollout in the per-run `CODEX_HOME` | reported (not exercised) | rollout format is Codex-internal (opaque artifact) |
| send | `turn/start { threadId, input, approvalPolicy, sandboxPolicy: externalSandbox }`; `turn/steer` while busy (declared, not exercised) | full: `turn/started` … `turn/completed { status }` | — |
| interrupt | `turn/interrupt { threadId, turnId }` → `turn/completed { status: interrupted }` in 15–19 ms (F15) | full for the turn | **a running approved command keeps running** (3/3, F15) ⟶ box kill |
| events | `item/started` / `item/completed` (`userMessage`, `agentMessage`, `reasoning`, `commandExecution`, `fileChange`), `item/agentMessage/delta`, `turn/diff/updated`, `thread/status/changed`, `serverRequest/resolved`, `account/rateLimits/updated`, `configWarning` | reported | items carry command, cwd and exit code; model calls invisible (⟶ egress) |
| decide | server requests `item/commandExecution/requestApproval` (command, cwd, `commandActions`, `availableDecisions`) and `item/fileChange/requestApproval` → `accept` · `decline` (turn continues) · `cancel` (turn interrupted) | full under `untrusted` (F15) | **none under `on-request` with an external sandbox** (3/3); session-wide and exec-policy-amending accepts must never be chosen |
| usage | `thread/tokenUsage/updated { total, last, modelContextWindow }` (tokens incl. cached and cache-write; no cost) | reported = measured in 21/22 runs | no cost; `total` missed the call an interrupt cut off (1/22) (⟶ egress) |
| native ceilings | none for cost or turns in the protocol used | — | budgets only at the broker (⟶ egress) |
| compaction | `thread/compact/start` request and a `contextCompaction` item (`openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/common.rs#L734-L734`, `openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L430-L430`; declared, not exercised) | reported (declared) | not measured |
| sub-agents | `collabAgentToolCall` items with per-agent states (`openai/codex@83086188ae06:codex-rs/app-server-protocol/src/protocol/v2/item.rs#L374-L393`; declared, not exercised) | reported (declared) | no per-child carve |
| credentials | placeholder only; `authorization` present on every request whose headers the broker logged (30 of 74); `account: null`, `requiresOpenaiAuth: false` with the custom provider (F15) | ⟶ egress | — |
| instructions | `AGENTS.md` collected from the nearest `.git` ancestor down to `cwd` (F15) | — | enclosing repositories' instructions load unless `project_root_markers = []` or the box denies the read |
| version | `userAgent` (`h1-spike/0.163.0 …`) | reported | — |

**Measured overshoot (Codex, N = 3 per channel, 2.8 × 10⁻³ USD budget):** participant stream 1.5–2.3 × 10⁻⁴ USD, broker 0.08–1.65 × 10⁻⁴ USD; interrupt-to-end 10–20 ms; the crossing call's `fileChange` had already been applied in 3/3 stream-metered runs and 1/3 broker-metered runs, because the approval request and the change came before the call's usage was known (sheet §6.12). The first call of each thread writes about 10⁴ cached tokens (about 2.6 × 10⁻³ USD), so the budget was set just above it.

### 4.3 Generic ACP client (`@scope/hosting-acp#client`; ACP v1 `schema-v1.26.0`, v2 behind a flag; measured against `claude-agent-acp` 0.91.0)

| ABI element | ACP v1 mechanism | Fidelity | Lost or degraded | v2 delta (draft `alpha.9`; measured live against one agent, F24) |
|---|---|---|---|---|
| probe / negotiation | `initialize { protocolVersion }`; agent answers ≤ offered (F12) | full | — | v2-shaped `initialize` (`info`, `capabilities`); one version per connection |
| launch | spawn the registry recipe (`npx` package or binary + args) under the sandbox launcher; `session/new { cwd, mcpServers }`; agent-specific `_meta` (F13) | mediated (box) + reported | settings, bypass availability and budgets are agent extensions, not protocol (F13) | unchanged |
| resume | `session/load`, `session/resume` when advertised | reported | capability-dependent | `session.resume` |
| send | `session/prompt` blocks until the turn ends with a `StopReason` | reported | **turn structure inside the call** (steps, model calls) is invisible (⟶ egress); turn boundary is the request/response (inferred, P8 F18) | prompt returns `messageId` on acceptance (3.2–9.3 s before the turn ended); lifecycle by `state_update` (`running`, `idle{stopReason}`, `requires_action`) — agent-authoritative, `reported` |
| interrupt | `session/cancel` → `stopReason: cancelled` in 15–16 ms (F7) | full | — | unchanged |
| events | `session/update`: message and thought chunks, `tool_call`/`tool_call_update` (`kind`: read, edit, delete, move, search, execute, think, fetch, switch_mode, other; `status`: pending, in_progress, completed, failed), `plan`, `usage_update`, `available_commands_update`, `current_mode_update` | reported | tool *input* fidelity depends on the agent's `rawInput`; model calls invisible (⟶ egress) | `plan_update`, compaction entity, subagent updates in the baseline |
| decide | `session/request_permission { toolCall, options[optionId, kind] }` → `selected{optionId}` or `cancelled` | full when the agent asks (F2) | agent-side auto-approval (modes, allow rules) is not visible to the host; reads auto-approved (⟶ box) | `request_permission { title, subject, options }` (tool call inside `subject`); `requires_action` precedes each; deny blocked 3/3 |
| usage | `usage_update { used, size, cost? }` (cumulative session cost, optional); `PromptResponse.usage` (unstable) | reported | **zero on cancelled turns and on `/compact` turns** (F5); cost optional per agent | unchanged |
| compaction | none in v1; `claude-agent-acp` reports it as a `think` tool call (F9) | inferred | trigger and token counts | compaction entity (draft) |
| sub-agents | none in v1 baseline (agent `_meta`) | — | everything inside the box | subagents RFD (draft) |
| credentials | whatever the agent's auth methods allow; host passes an environment allowlist and broker base URL where the agent supports one (`authMethods` from `initialize`, F20) | ⟶ egress when the agent honours a base-URL variable | agents that only support OAuth logins cannot be metered at the broker | unchanged |

**What makes the client generic.** It implements only ACP plus the box. Agent-specific knowledge (a `_meta` option map, a base-URL environment variable, an `IS_SANDBOX`-style switch) lives in small declared *agent profiles* that extend the fidelity record; an agent without a profile gets the box-only grades in §5.

### 4.4 Native terminal states to `TerminalOutcome` (answer to K1 open question 11)

Every row records the native label in the terminal event's payload and `mediation: 'reported'` for the outcome; envelope facts the host measured (overshoot, interrupt cause) are `mediated`. Where the host initiated the stop, the host's reason decides the outcome kind, not the participant's label.

| Participant | Native terminal (observed ✓ / declared only) | `TerminalOutcome` · cause |
|---|---|---|
| Claude SDK | `success` / `completed` ✓ | `completed/answered` · subject (verification from the host's evals, never from the label; F8) |
| Claude SDK | `success` with `is_error: true` (API error text) | `failed/model_error` · infrastructure (`errorClass` = `api_error_status`) |
| Claude SDK | `error_max_turns` / `max_turns` ✓ | `budget_exhausted{steps}`, `limit = maxTurns`, `observed` = egress-counted model calls (the SDK's `num_turns` read 3 with `maxTurns: 2` and two calls), overshoot 0 · subject |
| Claude SDK | `error_max_budget_usd` / `budget_exhausted` ✓ | `budget_exhausted{cost_usd}`, overshoot `{ value: total_cost_usd − maxBudgetUsd, provenance: 'measured' }` (egress) · subject |
| Claude SDK | `error_during_execution` / `aborted_tools` or `aborted_streaming` ✓ after a host interrupt | the host's reason: `cancelled{by}` · operator, or `budget_exhausted{dimension}` with the egress overshoot · subject |
| Claude SDK | `error_during_execution` without a host interrupt | `failed/internal` · unknown (`errorClass` = `terminal_reason`) |
| Claude SDK | `error_max_structured_output_retries`; `malformed_tool_use_exhausted`; `structured_output_retry_exhausted` | `failed/malformed_output_limit` · subject |
| Claude SDK | `prompt_too_long` | `failed/context_overflow` · subject |
| Claude SDK | `model_error`, `api_error`, `blocking_limit`, `rapid_refill_breaker` | `failed/model_error` · infrastructure |
| Claude SDK | refusal (`model_refusal_*` system messages, no fallback) | `refused/model_refusal` · subject |
| Claude SDK | `stop_hook_prevented`, `hook_stopped` (a host hook) | the host's reason (`cancelled` or `refused/denied`) · operator or policy |
| Claude SDK | `tool_deferred`, `tool_deferred_unavailable`, `background_requested` | turn outcome `awaiting_decision` or `idle`, not terminal |
| Claude SDK | `image_error`, `turn_setup_failed`, any unknown value | `failed/internal` · unknown |
| Codex | statuses `completed` · `interrupted` · `failed` · `inProgress` (`openai/codex@83086188ae06:codex-rs/app-server-protocol/schema/typescript/v2/TurnStatus.ts#L5-L5`); `codexErrorInfo` variants (`openai/codex@83086188ae06:codex-rs/app-server-protocol/schema/typescript/v2/CodexErrorInfo.ts#L12-L12`) | rows below |
| Codex | `turn/completed { status: completed }` ✓ | `completed/answered` · subject (turn → `idle` when the thread stays open); a turn whose requests the host declined also ends `completed` ✓ (3/3), so the verifier, not the status, scores it |
| Codex | `status: interrupted` ✓ after `turn/interrupt` | the host's reason (`cancelled{by}` · operator, or `budget_exhausted{dimension}` with the egress overshoot · subject) |
| Codex | `status: failed`, `codexErrorInfo: contextWindowExceeded` | `failed/context_overflow` · subject |
| Codex | `sessionBudgetExceeded` | `budget_exhausted{_participant_session_budget}`, limit and overshoot `unknown` · subject |
| Codex | `usageLimitExceeded`, `rateLimitExceeded`, `serverOverloaded`, `flexUnavailable`, `httpConnectionFailed`, `responseStreamConnectionFailed`, `responseStreamDisconnected`, `responseTooManyFailedAttempts`, `internalServerError` | `failed/model_error` · infrastructure (`errorClass` = the variant, with `httpStatusCode` where present) |
| Codex | `unauthorized`, `badRequest` | `failed/model_error` · infrastructure (non-retryable); a host-gate refusal is recognised by the broker's own record and maps to `budget_exhausted` · subject |
| Codex | `cyberPolicy`, `misalignmentPolicyViolation` | `refused/model_refusal` · subject (`errorClass` = the variant) |
| Codex | `tooManyDenials` | `failed/_participant_too_many_denials` · policy (the host's denials ended the turn) |
| Codex | `sandboxError` | `failed/sandbox_unavailable` · infrastructure |
| Codex | `threadRollbackFailed`, `other`, any unknown string or object | `failed/internal` · unknown |
| Codex | `activeTurnNotSteerable` (on `turn/steer`) | not terminal: the steer is refused and recorded |
| Codex | `status: failed` with no `codexErrorInfo`; `inProgress` at process exit | `failed/internal` · unknown; driver stop (row *any* below) |
| ACP v1 | `end_turn` ✓ | `completed/answered` · subject (turn → `idle` if the run is kept open) |
| ACP v1 | `cancelled` ✓ after `session/cancel` | the host's reason (`cancelled{by}` · operator, or `budget_exhausted` · subject) |
| ACP v1 | `max_tokens` | `budget_exhausted{_participant_tokens}`, limit and observed `unknown`, overshoot `unknown` · subject |
| ACP v1 | `max_turn_requests` | `budget_exhausted{steps}`, limit `unknown` unless set through a declared profile option · subject |
| ACP v1 | `refusal` | `refused/model_refusal` · subject |
| ACP v1 | JSON-RPC error on `session/prompt` | `failed/internal` · unknown (`errorClass` = error code) |
| ACP v2 | `idle{stopReason}` as v1; `requires_action` | as v1; `requires_action` is `awaiting_decision` (not terminal) |
| any | process exits without a terminal message | driver stop → `ledger.run.suspended` (K1 REQ-KRN-131); `failed/_participant_crashed` · infrastructure if not resumable |

### 4.5 The turn-boundary meter for hosted participants (REQ-KRN-125)

The K1 `ExecutionGuard` is bound to a hosted run at three points (F6, F22):
1. **Pre-call gate (egress channel).** On every request the broker calls `beforeModelCall(estimate)` with input tokens estimated from the request and the request's declared `max_tokens`; a stop verdict returns a provider-shaped error instead of forwarding. Available for every participant whose model traffic the broker carries.
2. **Post-call check (egress and participant channels).** The broker's measured usage (and, where present, the participant's per-call usage, such as Claude's `message_delta` or Codex `tokenUsage.last`) feeds `afterResponse`; a stop verdict triggers `interrupt()` and arms the budget-aware decision point (deny every further permission request).
3. **Tick.** Wall-clock and step ceilings are checked on every event and at the interrupt deadline; after the deadline the box kills the process tree.

**Admission rule.** For each envelope dimension the adapter declares its channel: `egress` (pre-call and post-call), `participant` (post-call only), `native` (a participant ceiling the adapter sets, such as `maxBudgetUsd` or `maxTurns`) or `none`. A policy that needs pre-call enforcement is refused (`refused/unsupported_requirement`) for a participant whose dimension has no `egress` channel (subscription login, vendor-hosted harness, transport the broker cannot carry). Native ceilings are set *in addition*, at the same value, as defence in depth.

**Measured overshoot (Claude, N = 3 per channel, 1.0 × 10⁻³ USD budget):** native 0.95–1.25 × 10⁻⁴ USD, participant stream 0.99–1.04 × 10⁻⁴ USD, egress 1.01–1.16 × 10⁻⁴ USD; interrupt-to-end 11–30 ms; in every run the crossing response's already-dispatched `Edit` had run (F6). Codex values are in §4.2.

## 5. Part 3 — the fidelity record and the fidelity table

### 5.1 The fidelity record (declared by each adapter, checked by the conformance kit)

```ts
// contracts
interface FidelityRecord {
  schema: 'heniochos/fidelity@1'
  adapter: AdapterId; adapterVersion: SemVer
  participant: { package: string; versions: SemVerRange; protocol: string; revisions: string[] }   // e.g. '@openai/codex', '0.163.x', 'codex-app-server', ['build']
  harnessLocation: 'heniochos-sandbox' | 'host-process' | 'vendor'                                  // P6 REQ-POS-621
  signals: Record<SignalId, SignalGrade>        // P8 REQ-POS-1000's eleven signals, graded full | reported | derived | post-hoc | none
  rules: Record<GovernanceRuleId, RuleGrade>    // §5.2
  channels: Record<BudgetDimension, 'egress' | 'participant' | 'native' | 'none'>                    // §4.5
  knobs: KnobId[]                               // §6.2
  evidence: { rule: GovernanceRuleId; kind: 'conformance-run' | 'spike' | 'docs'; ref: string }[]
}
type RuleGrade =
  | { grade: 'host'; via: 'box' | 'egress' | 'decision-point' | 'meter' }          // enforced outside the participant
  | { grade: 'participant'; via: string }       // the participant enforces it when the host asks (trusted, recorded)
  | { grade: 'observe'; via: string }           // the host sees it but cannot prevent it
  | { grade: 'none' }
```

The record's digest is `capabilityRecordDigest` in K7's hosted plan fields. A conformance run that observes a weaker grade than declared appends `hosting.fidelity.observed` and makes the participant's runs carry the observed grade (H3 then decides the comparability annotation).

### 5.2 Fidelity table: which governance rules each participant can have enforced (for H3)

Grades: **H** host-enforced (the box, the egress broker, the decision point or the meter enforces it with no trust in the participant), **P** participant-enforced at the host's request, **O** observe-only, **–** not available. A ✓ marks a grade measured in this spike (N in brackets); the rest are from published types and docs. H3 owns the rule set; these are H1's proposed rule ids and grades.

| # | Governance rule (proposed for H3) | Claude Agent SDK | Codex app-server | Generic ACP client (claude-agent-acp measured) |
|---|---|---|---|---|
| GR-1 | Confine the participant's filesystem to the workspace (reads and writes) | **H** box ✓ (F1) | **H** box ✓ (F1; F15: enclosing `AGENTS.md` and `.git/HEAD` opens `EACCES`); Codex's own sandbox cannot nest, so `externalSandbox` (F15) | **H** box ✓ (F1); without it `codex-acp`'s read-only mode read outside the workspace (F25, single-sample) |
| GR-2 | Default-deny network: model traffic only through the broker | **H** box ✓ (F1, F4: one connect, to the broker) | **H** box ✓ (F15: plugin-repository and two other external port-443 connects `EACCES`; model calls only to the broker) | **H** box ✓ |
| GR-3 | Credential mediation: the participant never holds the real key | **H** egress ✓ [227 calls] (F4) | **H** egress ✓ [22 runs; placeholder only] (F15) | **H** egress ✓ (the agent honours `ANTHROPIC_BASE_URL`); agent-dependent in general |
| GR-4 | No ambient configuration or credentials (isolated HOME and config; user and project tiers off) | **H** box + **P** `settingSources: []` ✓ (F3) | **H** box + per-run `CODEX_HOME` ✓; **P** empty `project_root_markers` (source only) (F15) | **H** box + **P** `_meta` options ✓ (F13); box only for unprofiled agents |
| GR-5 | Pre-execution approval of side-effecting tools; a deny blocks | **P** callback + hook, routed to the decision point ✓ [15/15 blocked] (F2) | **P** approval server requests under `untrusted` ✓ [3/3 blocked]; **none** under `on-request` with an external sandbox ✓ [0 requests, 3/3] (F15) | **P** `request_permission` ✓ [15/15 blocked: 9 v1 and 3 v2 with `claude-agent-acp`, 3 with `codex-acp`] (F2, F24, F25) |
| GR-6 | Restrict the tool surface (allow or deny built-in tools) | **P** `tools` / `disallowedTools` (docs) | not examined (configuration-level tool switches not read) | – in protocol; agent-specific `_meta` |
| GR-7 | Cost or token ceiling with a pre-call gate | **H** egress (F22; gate never fired) | **H** egress (F22; gate never fired) | **H** egress when the broker carries traffic |
| GR-8 | Ceiling checked after each call, overshoot measured | **H** egress ✓ and **P** `maxBudgetUsd` ✓ [overshoot ≤ one call] (F6) | **H** egress ✓ and **O** `tokenUsage` ✓ [overshoot ≤ one call] (F15) | **H** egress (per call) + **O** `usage_update` per turn |
| GR-9 | Step or turn ceiling | **P** `maxTurns` ✓ (F8); **H** egress call count | **H** egress call count only (no turn ceiling in the protocol surface used) | **O** `max_turn_requests` only if the agent sets one; **H** egress call count |
| GR-10 | Wall-clock ceiling with interrupt | **H** meter + interrupt ✓ [26–39 ms] (F7) | **H** meter + `turn/interrupt` ✓ [15–19 ms] (F15) | **H** meter + `session/cancel` ✓ [15–16 ms] |
| GR-11 | Hard kill after the interrupt deadline | **H** box (process tree; not exercised); Claude Code also killed its own running command on interrupt ✓ [3/3] (F7) | **H** box, **required**: the interrupt left the running command alive ✓ [3/3] (F15) | **H** box (not exercised) |
| GR-12 | Deny every approval after a budget is exhausted | **H** decision point (design; effects already streamed are not stopped, F6) | **H** decision point (design; the crossing `fileChange` was already applied in 4/6 metered runs, F15) | **H** decision point |
| GR-13 | Usage with provenance; never zero for unreported | **H** egress ✓; participant report equals egress [48/48] (F5) | **H** egress ✓; participant tokens equal egress [21/22], no cost reported (F15) | **H** egress ✓; participant under-reports cancel and compaction (F5) |
| GR-14 | Audit completeness: approvals and model calls durable in the Heniochos ledger | **H** (decisions and egress are host events) | **H** | **H** |
| GR-15 | Compaction visible and deployment facts re-checked after it | **O** `compact_boundary` ✓ (F9) | **O** `contextCompaction` item (declared, not exercised) | **O** inferred (`think` tool call) ✓ (F9) |
| GR-16 | Sub-agent spawn and fan-out caps with carved budgets | **P** budget covers sub-agents (docs, P6 F27); no carve | **O** `collabAgentToolCall` items (declared); no carve | – |
| GR-17 | Participant telemetry off or pointed at Heniochos | **P** env (`DISABLE_TELEMETRY`, OTel opt-in, P6 F32) | **P** `[analytics]` and `[feedback]` off in `config.toml` (set; effect not separated from the box's network denial) | – (agent-specific) |
| GR-18 | Version pinned; drift refused before spend | **H** probe ✓ (`system/init` version) | **H** probe ✓ (`userAgent`; no protocol version, F14) | **H** probe ✓ (`agentInfo.version`) |

**Reading.** The box, the broker and the decision point give all three participants the rules that matter most for T2 (GR-1 to GR-5, GR-10, GR-11, GR-13, GR-14). The weak cells are the same everywhere: budgets act at call granularity and cannot stop effects that the crossing response already dispatched (GR-8, GR-12), compaction and sub-agents stay inside the box (GR-15, GR-16), and the generic ACP client depends on per-agent profiles for anything beyond the protocol (GR-4, GR-6, GR-17). These are the comparability caveats H3 turns into annotations.

## 6. Part 4 — `HostedParticipantDefinition` body, hosted plan fields and the knob set (answer to K7 open question 12)

### 6.1 The document body (H1 owns the body; K7 owns the envelope)

```ts
interface HostedParticipantDefinitionSpec {
  participant: 'hosted'
  adapter: `${AdapterId}@${SemVerRange}` | `${AdapterId}@sha256:${string}`       // the hosting adapter package
  participantPackage: { name: string; version: string; digest: string }            // exact pin of the foreign harness (npm dist.shasum, archive sha256, …)
  agentProfile?: Ref<'profile'>                                                    // ACP only: declared _meta map, base-URL variable, extra fidelity
  protocol?: { prefer: string; accept: string[]; experimental?: string[] }         // e.g. ACP { prefer: '1', accept: ['1'], experimental: ['2'] }
  model: Ref<'binding' | 'model'>                                                  // as AgentDefinition (K7 §5.3)
  instructions?: { delivery: 'append-system' | 'first-turn' | 'workspace-file'; text?: Templatable; sources?: ComponentUse[] }
  tools?: { hostServed?: Ref<'mcp-server'>[]; builtins?: { allow?: string[]; deny?: string[] } }
  skills?: Ref<'skill'>[]
  with?: Record<KnobId, Value>                                                     // adapter knobs only (§6.2)
  run: RunSettingsSpec | Ref<'run-settings'>                                       // the same RunSettings as native cells
  allowVersionDrift?: false                                                        // true makes the plan identified: false
}
```

Validation rules on top of K7's (§5.4 there): `participantPackage.digest` is required (an undigested foreign binary cannot be a factor level); `with` keys must be declared knobs of the resolved adapter version; `tools.builtins` is refused for an adapter whose fidelity record grades GR-6 `none`; a `RunSettings` budget dimension whose channel is `none` for this adapter is refused at compile time, not at run time (§4.5).

Variant H from K7 §5.8 in this body:

```yaml
apiVersion: heniochos/v1alpha1
kind: HostedParticipantDefinition
metadata: { name: codex-hosted }
spec:
  participant: hosted
  adapter: "@scope/hosting-codex#appServer@^0"
  participantPackage: { name: "@openai/codex", version: "0.163.0", digest: "sha1:31d62f44cde7c24ac700178c99d3a84530a141f6" }
  model: { ref: "binding:model.codex" }
  instructions: { delivery: append-system, text: "…" }
  with:
    approvalRouting: decision-point
    isolation: heniochos-sandbox
    participantSandbox: delegated          # Codex externalSandbox (P6 F26)
    settingsIsolation: strict
    budgetChannel: egress
    telemetry: off
  run: { ref: "run-settings:coding-matched@1" }
```

### 6.2 The hosted knob set (bounds hosted-participant factors; K7 §4.3 rule 4)

| Knob | Values | Claude SDK | Codex | ACP | Effect test (K7 F9) |
|---|---|---|---|---|---|
| `approvalRouting` | `decision-point` · `participant-native` · `observe-only` | callback + `PreToolUse` · `permissionMode` · `bypassPermissions` | server requests under `untrusted` · `on-request` · `never` | `request_permission` · agent mode · auto-approve | deny blocks (F2, F15, F25) / not routed (Codex `on-request` under an external sandbox: 0 requests, F15) / no requests — measured for `decision-point` and Codex `participant-native` |
| `isolation` | `heniochos-sandbox` · `unconfined` (named weaker grant only, Q-41) | launcher | launcher | launcher | probes (F1) |
| `participantSandbox` | `delegated` · `nested` · `off` | Claude sandbox off (`delegated`) | `externalSandbox` · own sandbox · `danger-full-access` | agent-specific | `delegated` measured for both; Codex's own sandbox fails closed when nested (F15), so `nested` is unavailable for Codex inside the Linux box |
| `settingsIsolation` | `strict` · `project-narrowing` · `inherit` | `settingSources` `[]` · `['project']` · all | per-run `CODEX_HOME` + empty `project_root_markers` · per-run `CODEX_HOME` · user `CODEX_HOME` | profile `_meta` | F3: project deny narrowed, allow and bypass inert |
| `instructionDelivery` | `append-system` · `first-turn` · `workspace-file` | `systemPrompt` append · prompt · `CLAUDE.md` (needs project tier) | `developerInstructions` · prompt · `AGENTS.md` | prompt · prompt · file | not measured (observation obligation OBS-H1-004) |
| `budgetChannel` | `egress` · `participant` · `native` | broker · `message_delta` · `maxBudgetUsd` | broker · `tokenUsage` · none | broker · `usage_update` · profile option | F6 (Claude three channels); F15 (Codex two channels) |
| `nativeCeilings` | `on` · `off` | `maxTurns`, `maxBudgetUsd` | none | profile options | F6, F8 |
| `telemetry` | `off` · `heniochos` · `vendor-default` | env | `[analytics]`, `[otel]` | agent-specific | not measured |
| `toolSurface` | allow and deny lists | `tools`, `disallowedTools` | config | profile | not measured |

Only these knobs may differ between cells of one hosted participant. Model, budget and policy differ only through `RunSettings` and bindings, exactly as for native cells.

### 6.3 Plan fields and experiment cells (with E2)

K7's `ResolvedPlan.hosted` (K7 §4.3) gains three fields:

```ts
hosted?: {
  adapter: ComponentIdentity                 // K7: adapter package identity and implDigest
  participantPackage: { name: string; version: string; digest: string }   // NEW: in the plan digest
  agentProfile?: { id: string; digest: Digest }                          // NEW (ACP): in the plan digest
  participantVersion: string | 'unknown'     // K7: as reported at run time; NOT in the plan digest
  capabilityRecordDigest: Digest             // K7: the fidelity record; in the plan digest
  knobsDigest: Digest                        // NEW: canonical knob values with defaults applied; in the plan digest
  opaque: true
}
```

Cell rules proposed to E2 (K7 open question 12): (1) cells are keyed by plan digest, so a hosted cell is the tuple (adapter impl digest, participant package digest, agent profile digest, fidelity record digest, knob digest, model reference, `RunSettings` digest); (2) a run whose reported participant version differs from the declared package version is recorded but excluded from the cell (`identified: false` for that run); (3) knobs whose effect test has not passed for the installed adapter digest cannot be factors (K7 REQ-KRN-215); (4) native and hosted cells are comparable only at participant level, with H3's annotations for every rule graded below **H** in either cell; (5) the fidelity record digest is part of the identity, so a participant whose observed grade drops (a `hosting.fidelity.observed` defect) starts a new cell.

## 7. Spike readout: what driving the participants headless produced as ledger-event candidates (answer to brief Q3)

Counts are per run on the toy task (sheet §6.9). Every row became the Heniochos kind on the right with the mediation shown.

| Participant fact (native) | Seen per run | Heniochos kind (§3.5) | Mediation |
|---|---|---|---|
| **Claude SDK** `system/init` (version, tools, `apiKeySource`, permission mode) | 1 per turn | `hosting.handle.recorded`, `ledger.run.started` payload | reported |
| `assistant` message per content block (`tool_use`, `text`) | 5 (3 tool uses, 2 text) | `effects.effect.intended` (tool use), `hosting.event.reported` (text) | reported |
| `user` message with `tool_result` | 3 | `effects.effect.settled` | reported |
| hooks: `PreToolUse` 3, `PermissionRequest` 3, `PostToolUse` 2, `PostToolUseFailure` 1, `PostToolBatch` 2, `UserPromptSubmit` 1, `MessageDisplay` 2, `Stop` 1 | as listed | `hosting.event.reported`; `PermissionRequest` pairs with the host's `authority.approval.*` | reported |
| `canUseTool` calls | 3 | `authority.approval.requested` / `.resolved` | mediated |
| `result` (subtype, `terminal_reason`, `num_turns`, `total_cost_usd`, `modelUsage`, `permission_denials`) | 1 per turn | terminal `ledger.run.*` (§4.4), `budget.usage.consumed` (participant channel) | reported |
| `system/compact_boundary`, `system/status` | compact cells only | `context.compaction.recorded` | reported |
| egress calls `POST /v1/messages` | 3 (2 in `maxturns`, 1 in `interrupt`) | `ledger.step.*`, `model.call.*`, `budget.usage.consumed` (egress channel) | mediated |
| **ACP** `initialize` answer | 1 | `hosting.negotiation.recorded` | mediated |
| `session/new` answer (modes, models) | 1 | `hosting.handle.recorded` | reported |
| `tool_call` (pending) then `tool_call_update` (completed or failed) | 3 tool calls, 13 updates | `effects.effect.intended` / `.settled` | reported |
| `session/request_permission` | 3 (base) or 2 (deny) | `authority.approval.requested` / `.resolved` | mediated |
| `usage_update` (`used`, `size`, cumulative `cost`) | 7 | `budget.usage.consumed` (participant channel, cumulative) | reported |
| `available_commands_update`, `agent_message_chunk` | 2; 8 | `hosting.event.reported` (chunks `eph`) | reported |
| `PromptResponse { stopReason, usage }` | 1 per prompt | terminal or turn outcome (§4.4) | reported (turn boundary inferred) |
| **Codex** `initialize` answer (`userAgent`, `codexHome`, platform) and `account/read` | 1 each | `hosting.negotiation.recorded` | mediated |
| `thread/started` (thread id, model provider, default sandbox) | 1 | `hosting.handle.recorded` | reported |
| `turn/started`, `turn/completed { status, error, durationMs }` | 1 each per turn | `ledger.turn.opened` / `.closed`; terminal outcome (§4.4) | reported |
| `item/started` / `item/completed` (`commandExecution` with command, cwd, status, exit code; `fileChange`; `agentMessage`; `reasoning`; `userMessage`) | 7–8 each (base) | `effects.effect.intended` / `.settled` (commands and file changes); `hosting.event.reported` (the rest) | reported |
| `item/commandExecution/requestApproval`, `item/fileChange/requestApproval`; `serverRequest/resolved` | 3–4 and 3–4 (base); 1–2 (deny); 0 (`on-request`) | `authority.approval.requested` / `.resolved` | mediated |
| `thread/tokenUsage/updated` (`last`, `total`, context window) | 3–5 (one per model call) | `budget.usage.consumed` (participant channel, tokens only) | reported |
| `turn/diff/updated`, `thread/status/changed`, `account/rateLimits/updated`, `item/agentMessage/delta`, `configWarning` (bundled bubblewrap), `remoteControl/status/changed` | 3–4, 8–10, 3–5, 74–82, 1, 1 (base) | `hosting.event.reported` (deltas `eph`) | reported |
| egress calls `POST /v1/responses` | 3–5 (1 in `interrupt`) | `ledger.step.*`, `model.call.*`, `budget.usage.consumed` (egress channel) | mediated |
| **`codex-acp`** (ACP leg): `tool_call` / `tool_call_update`, `request_permission`, `usage_update { used, size }` (no cost), `session_info_update`, thought and message chunks | 2 tool calls, 2 requests, 4 usage updates (allow run) | as for the ACP rows above | reported; requests mediated |
| **Box** (every leg): launcher report, environment names, exit status; strace (one traced run) | 1 | `hosting.participant.launched` / `.exited` | mediated |

What the participants did *not* give and the host had to supply: approval facts in the participant's own record (Codex rollouts omit them by design, R1 F19; the Claude transcript was not parsed), any usage for cancelled ACP turns, any cost for Codex and the call an interrupt cut off (F15), whether a command was still running after an interrupt, the real credential source, and every network or filesystem fact.

## 8. Observation obligations owned by H1

Last row per id read from `docs/planning/registers/observation-obligations.csv` at 2026-10-22T19:19:48Z (18 open rows naming H1). Superseding rows are in §Proposed register entries.

| Obligation | Readout | Disposition |
|---|---|---|
| OBS-A2-002 (ACP v2 non-alpha tag?) | No: newest v2 tag `schema-v2.0.0-alpha.9`; migration guide still "labeled draft" (F12). `delta-check.mjs --standards` ran but could not reach the GitHub API (token rejected); tags were read with `git ls-remote` | **carried** to X5 (the row's own re-check at X5 and O1), with H1's readout |
| OBS-P3-003 (OpenClaw `AgentHarnessV2` stable? V1 removed?) | Neither: docs still "Experimental"; V1 members past their 2026-10-12 dates still present (F18) | **satisfied** |
| OBS-P4-003 (opencode stable channel; V2 LSP) | Both lines tagged and in the ACP Registry; V2 LSP still TODO; `releases/latest` not readable (F23) | **carried** to X5 (release-metadata check only) |
| OBS-P6-001 (Codex protocol version; methods out of experimental) | No version field at `rust-v0.163.0` or HEAD; the adapter's methods are stable at method level (F14) | **satisfied** |
| OBS-P6-002 (Agent SDK after 0.3.304: permission order, hooks, `maxTurns`, `maxBudgetUsd`) | No declaration change to 0.3.308; docs order unchanged; `maxTurns` measured as round trips; `maxBudgetUsd` overshoot one response (F6, F8, F11) | **satisfied** |
| OBS-P6-004 (Managed Agents out of beta? retention) | Still beta; tool I/O flows to Anthropic; not ZDR-eligible (F16) | **satisfied** |
| OBS-P4r1-001 (Antigravity registry entry: ACP agent? version? capabilities?) | Registry runs `agy_acp_server.par`; `initialize` answered v1 with capabilities and four auth methods; no account used (F20) | **satisfied** |
| OBS-P4r1-002 (Qwen's claude and codex adapters surface every approval and resist a bypass config?) | Not run. H1 measured the same two properties for Heniochos's own adapters (F2, F3, F13, F15) but not Qwen's daemon | **carried** to H3 (governance of black-box hosts) |
| OBS-P7-001 (Cloudflare Tasks on facets? `AgentHarness` moved?) | No and no at `cbf047d0` (F17 outline delta) | **satisfied** |
| OBS-P7-003 (AI SDK HarnessV1 out of experimental? adapter approvals, history, compaction) | Still experimental; flags per adapter read; `doCompact` unsupported for Codex and ACP v1 (F17, F18) | **satisfied** |
| OBS-P9-002 (Letta MemFS re-validation, server-side `/dream`) | Not read: not a hosting question | **carried** to I1 (its landing) |
| OBS-P8-001 (deny over an ACP wrapper in non-bypass mode blocks? Omnigent relays?) | Claude via `claude-agent-acp`: blocked 15/15 (12 v1, 3 v2; F2, F24); Codex via `codex-acp` 2.2.2: its reject option (`cancel`) blocked 3/3 and ended the turn, and the wrapper answers `cancel` on error (F25); Omnigent relays, fail-open when unwired (F19) | **satisfied** |
| OBS-P8-002 (supplied key used? ambient credential path reachable? Claude, Codex, Gemini CLI) | Claude: placeholder key used, ambient token paths probed and unreachable (F4); Codex: placeholder only (`account: null`, `requiresOpenaiAuth: false`), `authorization` sent on every logged request, ambient `auth.json` absent in the per-run `CODEX_HOME`, external connects and the enclosing repository's `AGENTS.md` denied by the box (F15); Gemini CLI not run (no Gemini credential under Q-24) | **carried** (Gemini CLI part only) to S2 |
| OBS-P11-001 (hosted Claude over `claude-agent-acp` keeps first-prompt facts after compaction? host detects it?) | Yes for manual `/compact` (3/3 ACP, 3/3 SDK); detectable only by inference over ACP v1 (F9). Automatic compaction not forced | **satisfied** (manual compaction); automatic compaction is OBS-H1-002 |
| OBS-P11-002 (cline ACP deny blocks? hooks, plugins, hub outside the approval path?) | Not run: cline's ACP authentication offers only subscription logins (`cline/cline@590785eff565:apps/cli/src/acp/auth.ts#L12-L16`), which the participant-credential rule forbids. Code: plugin tools are registered as ordinary agent tools (`cline/cline@590785eff565:sdk/packages/core/src/extensions/plugin/plugin-registry.ts#L991-L1020`); the hub strips client-sent `autoApproveTools` (`cline/cline@590785eff565:sdk/packages/core/src/hub/server/handlers/session-handlers.ts#L212-L228`); the runtime dispatch path was not traced | **carried** to H2 (owner "H1 with H2") |
| OBS-P12-001 (Agno AgentOS routes approvals, budgets, traces for hosted Claude and Codex?) | No, at docs depth: native harness settings, Agno approvals apply to Agno tools, Codex cost unreported, external-agent tracing pending (F17) | **satisfied** (docs depth; X5 may add a code read) |
| OBS-P12-004 (four-leg demonstration in one run) | H1 supplies the hosted leg (box, decision point, ledger candidates, measured overshoot); the eval and matched experiment cell need E2 and X4 | **carried** to X4 |
| OBS-K1-006 (hosted turn-boundary overshoot and interrupt latency) | Claude: overshoot ≤ one response on three channels, interrupt 11–39 ms (F6, F7); Codex: overshoot ≤ one call on both channels (0.08–2.3 × 10⁻⁴ USD on 2.8 × 10⁻³), interrupt 10–20 ms, but a running command survives the interrupt (F15) | **satisfied** |

## 9. Outline obligations and theses

| Obligation | How this note discharges it |
|---|---|
| OL-025 (Q-1 to Q-15 tested) | Tests Q-10 (via OL-090) and, through the 7-day-floor pins, applies Q-6 to spike dependencies; no other hypothesis is touched. Partial (H1's share only). |
| OL-033 (hosted black boxes share sandboxes, policy, ledger and evals at useful fidelity) | **Supported for sandboxes, policy and the ledger** with measured fidelity for three participants (§5.2; F1–F7, F15); **evals only at participant level** (§6.3) because inside-the-box structure is reported or invisible (F5, F9). |
| OL-044 (gap 5: cross-harness comparability) | The fidelity record (§5.1), plan-digest cells with participant package and knob digests (§6.3) and the governance-rule grades (§5.2) are the inputs H3 and E2 need for machine-readable comparability caveats. Partial: the annotations themselves are H3's. |
| OL-090 (Q-10 hosting priority tested) | **Confirmed as decided at G1 (Q-21 G1-4)**: the first-class SDK and app-server adapters carry signals ACP v1 loses (per-call usage, typed terminal reasons, compaction boundaries, version identity), and the generic ACP client reaches registry agents (F12, F20) with box-only governance beyond the protocol (F13). No revision proposed. |
| OL-098 (ACP v2 client role for hosting) | The generic client speaks v1 by default and v2 only behind a flag (F12, REQ-HST-160, REQ-HST-161); v2's agent-authoritative lifecycle removes v1's inferred turn boundaries when negotiated. |

**Theses.** T4 hosted participants: **supports** (shared box, credentials, policy and ledger at useful fidelity, measured for Claude and Codex) with **weakened equivalence** (budgets at call granularity; usage, compaction and sub-agents inside the box reported or invisible; Codex's interrupt leaves running commands to the box, F15). T1 one ledger: **supports** (F10, §3.5). T2 enforced safety by default: **supports** (F1, F4; the box needs no participant cooperation). T3 harness as a factor: **supports at participant level only** (§6.3). T7 library of parts: **supports** (`hosting` adopts standalone with fakes, §3.4). T8 integration as moat: **supports** (F17). T9 TS-first: **neutral** (the launcher here is C; S1 owns the backend language question). T10 small live core first: **neutral** (hosting is C1).

## Question coverage

| # | Unit question (abridged) | Answered in | Status |
|---|---|---|---|
| Q1 | Minimal observational participant ABI (start/resume/cancel, event stream, supply context/tools/skills, permission requests, cost accounting) | §3.3 (SPI, session, seven operations plus the box), §3.5 (ledger kinds), F21, F22 | answered |
| Q2 | How the Claude Agent SDK, Codex app-server and ACP v2 clients map onto it, and which signals are lost | §4.1–§4.3 (mapping tables with lost signals), §4.4 (terminal states), §4.5 (meter), F5, F8, F9, F11–F15, F24 | answered (ACP v2 measured against one agent only) |
| Q3 | What driving Claude Code and Codex headless inside a sandbox on a toy task produces as ledger events | §7 (per-participant event inventory → Heniochos kinds), sheet §6, F1–F10, F15 | answered (toy task; cheapest tier only) |
| D1 | Design note with the ABI, adapter mappings and a fidelity table | this note §3–§6 | delivered |
| D2 | Spike measurement sheet | `docs/design/H1_artifacts/spike-participant-runs.md` | delivered |
| A1 | Paid legs only with Q-24 provided: yes | Q-24 `provided: yes` for Anthropic and OpenAI; every batch pre-flighted (sheet §3) | met |
| A2 | The fidelity table states which H3 governance rules can be enforced per participant | §5.2 (18 proposed rules × 3 participants, graded host / participant / observe / none, measured cells marked) | met |
| K1 OQ11 | Map native terminal states to `TerminalOutcome` with `mediation: 'reported'`; run the turn-boundary meter | §4.4, §4.5, F6, F8, F15 | answered |
| K7 OQ12 | Hosted-participant body fields, cells keyed by plan digest, hosted adapter knob set | §6.1–§6.3 | answered (E2 confirms the cell rules) |

## What I did not examine

1. **Automatic compaction.** Only manual `/compact` was exercised (F9); forcing automatic compaction needs a long context beyond the toy budget. Disposition: **observation obligation OBS-H1-002** (E3, on a Harbor-sized task).
2. **Mid-tier and frontier models.** Every paid cell ran on `claude-haiku-5-5` or `gpt-6-luna`; behaviour after a deny (does a stronger model try other routes?) and per-call overshoot size scale with the model. Disposition: **observation obligation OBS-H1-001** (E3 with E2; frontier tiers need coordinator approval).
3. **The sandbox kill after an interrupt.** Claude Code killed its own running command on interrupt (F7) and Codex did not (F15); the host's own kill of the participant's remaining processes (REQ-HST-104, REQ-HST-137) was not exercised. Disposition: **observation obligation OBS-H1-003** (S3 with K1's AC-K1-16 live kill).
4. **Instruction delivery, tool surface and telemetry knobs.** Their effect tests (§6.2) were not run. Disposition: **observation obligation OBS-H1-004** (L7 conformance kit, build round 2).
5. **Sub-agents, MCP tools served by the host, plugins and skills inside the participants.** Not exercised by the toy task. Disposition: **deferred to H3** (governance of inside-the-box structure) and **K5** (skills delivery).
6. **The participants' own sandboxes as the only boundary.** Claude Code's sandbox (needs bubblewrap, absent here) was not enabled; Codex's own sandbox was probed only with `codex sandbox` (F15), and in model runs only through `codex-acp`, where it failed inside the box and read outside the workspace without it (F25). Disposition: **out of scope** (Heniochos's box is the recorded boundary, P6 REQ-POS-620); S1 owns the participant-sandbox audits.
7. **Gemini CLI, cline, Qwen Code's daemon and opencode as hosted participants.** No credential for Gemini under Q-24; cline offers only subscription logins over ACP; Qwen and opencode were not run. Disposition: **carried** (OBS-P8-002 Gemini part to S2, OBS-P11-002 to H2, OBS-P4r1-002 to H3, OBS-P4-003 to X5) and open question 6.
8. **Vendor-hosted modes** (Managed Agents worker, Codex `exec-server` environment, OpenAI Agents API). Read at docs and protocol depth only (F16; P6 F25, F36). Disposition: **deferred to C2** (§3.12).
9. **Billing reconciliation.** Both meters price tokens at list price; no provider invoice or usage API was read (F5 counter-evidence). Disposition: **deferred to T3**.
10. **Other operating systems.** Linux only (Firecracker microVM, kernel 6.18, Landlock ABI 7). Disposition: **deferred to S1r1** (Linux CI leg) and **S1** (macOS); Windows per Q-42.
11. **`delta-check.mjs --standards`.** It ran but every GitHub API probe came back `INACCESSIBLE` (the session's token was rejected); tags were read with `git ls-remote` instead (F12). Disposition: **out of scope** for H1 (X5 re-runs the delta).
12. **Field-level experimental status in Codex's `ThreadStartParams` and `TurnStartParams`.** Not enumerated (F14 counter-evidence). Disposition: **deferred to the adapter's schema pin** (REQ-HST-164) in build round 2.
13. **Claude transcripts and Codex rollouts as import sources.** Not parsed (§7). Disposition: **deferred to T1 and E5** (P6 REQ-POS-628).
14. **Codex `granular` approvals, `turn/steer`, `thread/resume`, `thread/compact/start`, and either participant's behaviour when the broker's pre-call gate refuses a call.** Declared in the protocol or the spike but never exercised (the gate never fired, F6, F15). Disposition: **observation obligation OBS-H1-005** (L7 conformance kit, N ≥ 3 per first-class adapter).

## Open questions

1. **H3: governance rule ids.** Adopt GR-1 to GR-18 (§5.2) as the rule set and grade vocabulary of the governance matrix, and turn every grade below **H** into a comparability annotation (H3's acceptance rule). Resolver: H3.
2. **R2: four `hosting` kinds and the `inferred` mediation value.** Accept `hosting.participant.launched`/`.exited`, `hosting.negotiation.recorded`, `hosting.fidelity.observed` (family 13) and `mediation: 'inferred'` (P8 REQ-POS-1008) as recorded deviations under REQ-RUN-115 (§3.5). Resolver: R2.
3. **S4: the egress broker contract.** Fix the placeholder-credential convention, the pre-call estimate (input tokens from the request plus declared `max_tokens`), the provider-shaped refusal, partial-call accounting and the per-provider allowlisted paths that the spike's proxy approximated (F4, F5, F22). Resolver: S4, with T3 for usage records.
4. **S1r1 and S2: address-scoped egress.** Landlock filters TCP by port only (F1); is a network namespace with a loopback-only route to the broker, or a remote sandbox, required for C1 hosting, and what does it cost? Resolver: S1r1 (Linux measurement) and S2.
5. **E2 with K7: hosted cell rules.** Confirm §6.3's cell identity (participant package, agent profile, fidelity record and knob digests in the plan digest; reported-version drift excluded) and the participant-level comparability rule. Resolver: E2.
6. **Operator (optional, non-blocking): a Gemini credential.** OBS-P8-002's Gemini CLI part and an Antigravity session leg need a Gemini API key, which Q-24 does not provide and which may need a new account (Q-17 approval). Proposed §Q row below; recommendation: leave both as observation obligations until a later unit needs them.
7. **S7: the approval policy imposed on hosted Codex.** Under an external sandbox Codex routes approvals to the host only with `untrusted` or `granular` (F15), and `untrusted` asked for every command, read-only ones included (3–4 requests per toy run). Should S7 allow a host-side auto-allow for read-only command classes, decided by `DecisionPoint` from the request's `commandActions` and never by an exec-policy amendment stored inside Codex, or keep every request in front of the operator? Resolver: S7 (with S3).
8. **H2: the inverse mapping.** When Heniochos is the ACP agent, mirror this note's negotiation rule (v1 default, v2 behind a flag) and emit `requires_action` for every pending `DecisionPoint` ask (F24). Resolver: H2.

Proposed §Q row (non-blocking; for the coordinator to present or defer):

| Id | Question | Options | Recommendation | Blocks |
|---|---|---|---|---|
| Q-48 (proposed; the coordinator assigns the number) | Provide a Gemini API key under Q-24 for hosted Gemini CLI and Antigravity legs? | (a) no, keep OBS-P8-002's Gemini part and an Antigravity session leg as obligations; (b) yes, operator adds a key (may be a new account, Q-17) | (a): G1-4 puts only Codex and Claude first-class; the generic ACP client is already measured | nothing now; OBS-P8-002 (Gemini part) |

## Spec requirements emitted

Proposed, within REQ-HST-100 … REQ-HST-199. Tier hypotheses follow Q-21 G1-4 (hosting at C1) unless stated.

**ABI and adapter SPI (§3)**
- REQ-HST-100 — `hosting` exposes a `HostedParticipantAdapter` SPI (id, version, declared fidelity record, knob schema, `probe`, `launch`) and a `ParticipantSession` (`send`, `interrupt`, `close`, `events`), and `createHostedParticipant` makes any adapter a `Participant` with `participantClass: 'hosted'` that satisfies K1's `RunHandle` and `TerminalOutcome` contract. · fixture-verified · C1 · F21
- REQ-HST-101 — The hosting contract types (`ForeignHandle`, `UsageRecord`, `FidelityRecord`, `RuleGrade`, hosted event kinds) live in `contracts` with no dependency on any adapter, vendor SDK or composition. · engineered · C0 (types only) · F21
- REQ-HST-102 — `probe` runs before any model call and refuses with a typed reason when the participant binary is absent, its reported version differs from the definition's declared package (unless drift is allowed, which marks the plan unidentified), or protocol negotiation finds no overlap; the offered and answered versions and the agent's identity are recorded as `hosting.negotiation.recorded`. · fixture-verified · C1 · F12, F14, F20
- REQ-HST-103 — Instructions, tools and skills are supplied at launch (a declared instruction-delivery mode, host-served MCP servers, skills copied into the participant's per-run config) and never by writing into a user's own participant configuration. · fixture-verified · C1 · F21
- REQ-HST-104 — `interrupt` sends the participant's native interrupt, records request and acknowledgement times, and when the participant has not ended the turn within `interruptDeadlineMs` the sandbox kills the participant's process tree and the stop is recorded as mediated. · live-executed · C1 · F7
- REQ-HST-105 — A participant process that exits without a terminal message is a driver stop (`ledger.run.suspended`); resume relaunches it and reattaches by foreign handle when the handle is resumable, else the run ends `failed/_participant_crashed` with cause `infrastructure`. · fixture-verified · C1 · F21
- REQ-HST-106 — Every adapter ships recorded fixture transcripts for each conformance condition, and its tests run without the vendor SDK or binary installed. · fixture-verified · C1 · F21 (P6 REQ-POS-627)

**The box: confinement, credentials, settings (§3.8–§3.9)**
- REQ-HST-110 — Each hosted participant runs entirely inside a Heniochos sandbox (placement `hosted-participant`) as an unprivileged identity, with write access only to its run's workspace and per-run directories, read access only to system paths and its own install, network access only to the egress broker, and no signals or abstract-socket connects outside its domain. · live-executed · C1 · F1
- REQ-HST-111 — The participant launcher applies confinement before `exec` and exits with a typed failure when confinement cannot be applied; a participant never starts unconfined unless a named weaker grant is recorded on the run (Q-41). · live-executed · C1 · F1
- REQ-HST-112 — Hosted participants launch with an environment allowlist, an isolated HOME and participant configuration directory per run, a placeholder credential and a model base URL that points at the egress broker; the run records `credentialSource: 'egress-injected'` from the broker's own log, never from the participant's report. · live-executed · C1 · F4
- REQ-HST-113 — The box makes known ambient credential and configuration locations (vendor token files, the real HOME, parent-directory configuration trees, enclosing repositories) unreachable, and conformance runs record the participant's attempts to open them. · fixture-verified · C1 · F4
- REQ-HST-114 — Adapters switch off the participant's discovery of instructions and settings above the workspace where it can be switched off (Codex: an empty `project_root_markers`; Claude: `settingSources: []`), the box denies reads above the workspace in every case, and the run records the instruction sources the participant reports (Codex `instructionSources`) and the box's denials of its attempts. · live-executed · C1 · F4, F15, F25
- REQ-HST-115 — The participant's own telemetry exporters are disabled or pointed at Heniochos at launch, and the run records which exporters the participant had enabled. · fixture-verified · C1 · F11, F15 (P6 REQ-POS-626)

**Authority (§3.9, §5)**
- REQ-HST-120 — Every permission request a participant exposes (Agent SDK `canUseTool` and `PreToolUse`; Codex approval server requests; ACP `session/request_permission`) is routed to `DecisionPoint` with a deadline, answered with the narrowest offered option (`allow_once`, `reject_once`, `accept`, `decline`), and recorded as durable `authority.approval.requested` and `.resolved` events. · live-executed · C1 · F2, F15, F24
- REQ-HST-121 — When `DecisionPoint` is unwired, unreachable or past its deadline, the adapter answers with the typed default deny and records it; no adapter allows by default. · fixture-verified · C1 · F19
- REQ-HST-122 — Adapters load no user or project settings tier unless the definition opts in; a workspace tier may only narrow (remove or deny tools), and any observed widening of authority from participant settings is a fidelity defect that makes the participant `observe-only` for pre-execution policy. · live-executed · C1 · F3
- REQ-HST-123 — The Claude Agent SDK adapter sets every governance-relevant option explicitly (`permissionMode: 'default'`, `settingSources: []`, `permissionPrompts: 'host'`, an `env` allowlist, `pathToClaudeCodeExecutable` pointing at the sandbox launcher) and treats a change in their published declarations as a fidelity re-check trigger. · fixture-verified · C1 · F11
- REQ-HST-124 — A participant mode, flag or configuration that bypasses permission requests (for example `bypassPermissions`, an approval policy of `never`, auto-approve options, vendor "dangerously skip" flags) is used only when the definition's `approvalRouting` is `observe-only`; otherwise the adapter disables it where the participant allows and records the modes the participant still offers. · live-executed · C1 · F13, F15, F17
- REQ-HST-125 — The Codex adapter sets `approvalPolicy: 'untrusted'` (or a `granular` policy that sends every category to the host) together with `sandboxPolicy: externalSandbox`, treats `on-request` and `never` as `observe-only` for pre-execution policy, and answers approval requests only with `accept`, `decline` or `cancel`, never with a session-wide or policy-amending accept. · live-executed · C1 · F15

**Budget and usage (§4.5)**
- REQ-HST-130 — Usage is recorded on two channels, egress-measured per call and participant-reported, each record carrying its channel, provenance and accumulation rule; participant-reported zero or missing usage is `unavailable`, and the egress record governs budgets when the two disagree. · live-executed · C1 · F5
- REQ-HST-131 — The egress broker meters aborted and partial model calls from the usage known when the response started and records them as `partial`, so a cancelled turn is never priced at zero. · fixture-verified · C1 · F5
- REQ-HST-132 — Hosted budget enforcement has a pre-call gate at the egress broker (refuse with a provider-shaped error when the remaining budget cannot cover the call's estimate) and a post-call check on both channels that interrupts the turn; the overshoot is recorded as a measured value. · live-executed · C1 · F6, F22
- REQ-HST-133 — Once any envelope dimension is exhausted, `DecisionPoint` denies every further permission request from that participant until the run ends or the budget is extended. · fixture-verified · C1 · F6
- REQ-HST-134 — Where the participant offers native ceilings (for example `maxBudgetUsd`, `maxTurns`), the adapter sets them to the envelope's values as defence in depth when `nativeCeilings` is on, and never relies on them alone. · live-executed · C1 · F6, F8
- REQ-HST-135 — Wall-clock ceilings for hosted runs are checked by the host on every participant event and at the interrupt deadline, independent of the participant. · fixture-verified · C1 · F7
- REQ-HST-136 — Admission refuses (`refused/unsupported_requirement`) a policy that needs pre-call budget enforcement for a participant whose model traffic does not pass through the egress broker (subscription logins, vendor-hosted harnesses, transports the broker cannot carry). · fixture-verified · C1 · F22 (K1 REQ-KRN-125)
- REQ-HST-137 — After a hosted turn ends on an interrupt, the host stops every process the participant started that is still running (through the box's process group or cgroup) and records how many it stopped; a participant's acknowledgement of an interrupt is never taken to mean its running commands stopped. · live-executed · C1 · F7, F15
- REQ-HST-138 — Participant-reported cumulative usage is reconciled with the broker at every turn end; a cumulative report that did not advance over a call the broker measured is recorded as `reported` and incomplete, and the Codex adapter derives participant per-call usage from deltas of `total`, never by summing `last` (which repeated after an interrupt). · live-executed · C1 · F15

**Outcomes, events and compaction (§3.5, §4.4)**
- REQ-HST-140 — Each adapter maps every native terminal label to `TerminalOutcome` per §4.4 with `mediation: 'reported'`, keeps the native label in the terminal event's payload, and maps an unknown label to `failed/internal` with the label as `errorClass`. · fixture-verified · C1 · F8, F15
- REQ-HST-141 — When the host initiated the stop (budget, cancel, wall clock), the terminal outcome follows the host's recorded reason, not the participant's label, and scoring reads the verifier, never the label. · fixture-verified · C1 · F8
- REQ-HST-142 — Compaction inside a participant is recorded as `context.compaction.recorded` with `mediation: 'reported'` or `'inferred'`, and facts the host depends on are re-supplied or re-checked after any compaction event. · fixture-verified · C1 · F9
- REQ-HST-150 — Hosted runs append the same lifecycle and scope kinds as native runs; facts the host observes itself (box, egress, decisions, meter) are `mediated`, participant facts are `reported`, a reported fact never overwrites a mediated one, and foreign payloads are stored as opaque artifacts referenced by digest. · fixture-verified · C1 · F10
- REQ-HST-151 — `hosting` contributes `hosting.participant.launched` / `.exited`, `hosting.negotiation.recorded` and `hosting.fidelity.observed` to family 13, recorded as a deviation under REQ-RUN-115. · engineered · C1 · F10
- REQ-HST-152 — For hosted runs, `ledger.step.*` and `model.call.*` events are derived from egress-observed model calls (one step per call), so per-step accounting and P-eval rows match native runs. · fixture-verified · C1 · F4, F10

**Protocols (§4.2–§4.3)**
- REQ-HST-160 — The generic ACP client prefers v1 (`schema-v1.26.0`), offers v2 only behind a Heniochos feature flag until a non-alpha v2 schema ships, follows the agent's answer (one version per connection), refuses with a typed error when the answer is neither, and records the negotiated version and the agent's identity. · fixture-verified · C1 · F12
- REQ-HST-161 — With v2 negotiated, turn lifecycle comes from `state_update` (`running`, `requires_action` → `awaiting_decision`, `idle{stopReason}`) as `reported`; with v1, turn boundaries are the prompt call's request and response, recorded as `inferred`. · live-executed (draft) · C1 (v2 behind flag) · F12, F24
- REQ-HST-162 — Agent-specific governance over ACP (`_meta` option maps, base-URL variables, bypass switches, launch flags) lives in declared, versioned agent profiles that extend the fidelity record; an agent without a profile is governed by the box only and graded accordingly. · fixture-verified · C1 · F13
- REQ-HST-163 — The ACP client passes an agent only an allowlisted environment and refuses to start an agent whose profile cannot disable a bypass mode unless `approvalRouting` is `observe-only`. · live-executed · C1 · F13
- REQ-HST-164 — The Codex adapter records `userAgent` as the negotiated revision, validates traffic against the schema shipped with or generated from the exact build it launches, stays off the experimental surface by default, and refuses with a typed error when a required method or field is missing. · fixture-verified · C1 · F14 (P6 REQ-POS-609)
- REQ-HST-165 — Vendor-hosted harnesses (Claude Managed Agents, OpenAI's hosted Agents API) are outside the C1 adapter set; if added later they record `harnessLocation: 'vendor'` and that trace authority and data locality stay with the vendor. · engineered · C2 · F16
- REQ-HST-166 — The ACP client launches registry agents from their registry recipe (package or binary, arguments) inside the box, pins the recipe's version and digest in the definition, and treats the registry version as declared, never as negotiated. · fixture-verified · C1 · F20
- REQ-HST-167 — An ACP agent profile records how the agent's reject options end a turn (`codex-acp` maps a reject to Codex `cancel`, which ends the turn) so the terminal outcome follows the host's denial rather than an operator cancel, and pins the agent's mode to one that leaves confinement to the box. · live-executed (single-sample for the mode) · C1 · F25

**Fidelity record, definitions and cells (§5, §6)**
- REQ-HST-170 — Each adapter declares a versioned `FidelityRecord` (signals, governance rules graded host / participant / observe / none, budget channels, knobs, evidence) whose digest enters the plan; conformance runs compare declared with observed grades and append `hosting.fidelity.observed` for every difference. · live-executed · C1 · F2–F9, F15, F17
- REQ-HST-171 — `hosting` depends on no third-party harness registry (AI SDK `HarnessV1`, OpenClaw `AgentHarnessV2`); exporting a Heniochos participant through such a registry is an optional `interop` adapter. · engineered · C2 · F18
- REQ-HST-172 — A participant run with vendor approval-bypass flags (for example a container-as-sandbox preset) is classed `observe-only` for pre-execution policy and carries that class into experiment annotations. · fixture-verified · C1 · F17
- REQ-HST-180 — `HostedParticipantDefinition`'s body follows §6.1: an exact participant package digest is required, `with` keys must be declared knobs of the resolved adapter, and a `RunSettings` dimension whose channel is `none` for the adapter is refused at compile time. · fixture-verified · C1 · F21 (K7 §5.1)
- REQ-HST-181 — The hosted plan fields add the participant package, the agent profile and the knob digest to the plan digest, record the reported participant version outside it, and exclude a run whose reported version differs from the declared package from its experiment cell. · fixture-verified · C1 · F8, F14 (K7 F7)
- REQ-HST-182 — Hosted factors are limited to §6.2's knobs, each with an effect test; a knob whose test has not passed for the installed adapter digest cannot be a factor level. · fixture-verified · C1 · F3, F6 (K7 REQ-KRN-215)

## Proposed register entries

CSV fragments for the coordinator to merge (header rows match the register files). Workers never edit registers.

**sources.csv**

```csv
source_id,url_or_path,title,publisher,retrieved_at,pin_or_version,evidence_class,limitations
SRC-H1-001,https://github.com/openai/codex/tree/rust-v0.163.0,Codex app-server protocol and core sources at the 0.163.0 release tag,OpenAI (GitHub),2026-10-22T19:47:20Z,openai/codex@83086188ae0614bd882818ff1aa23f3194962012,inspected-code,"Superseding pin for H1 only (the release behind npm @openai/codex 0.163.0, which the spike ran); the shared clone stays at A2 PIN-017 c465563aa962; tag object 129b8ec7ee6f via git ls-remote; files read one at a time with git show: app-server-protocol v1.rs, common.rs, v2/item.rs, v2/permissions.rs, v2/turn.rs, schema/typescript/v2 (TurnStatus, CodexErrorInfo, ThreadTokenUsage, AskForApproval, SandboxPolicy, approval decisions), protocol/src/protocol.rs, core/src/agents_md.rs (second read window 2026-10-22T21:54:04Z-22:00:10Z)"
SRC-H1-002,https://github.com/openai/codex,Codex default-branch HEAD for OBS-P6-001,OpenAI (GitHub),2026-10-22T19:47:20Z,openai/codex@8eaf5fd115f036d207be236009938261758e30f2,inspected-code,"Fetched as an object into the shared partial clone (HEAD not moved); only v1.rs and common.rs read and diffed against the release"
SRC-H1-003,https://github.com/omnigent-ai/omnigent,Omnigent ACP executor at HEAD (OBS-P8-001),Omnigent (GitHub),2026-10-22T19:49:49Z,omnigent-ai/omnigent@aecabd1f41a95ce0264c20f0e4f4f7fda69996e7,inspected-code,"Superseding pin for the OBS-P8-001 re-read; only omnigent/inner/acp_executor.py read"
SRC-H1-004,https://github.com/cloudflare/agents,Cloudflare Agents at HEAD (OBS-P7-001; container harness presets),Cloudflare (GitHub),2026-10-22T19:49:49Z,cloudflare/agents@cbf047d020ba7470517e82822765e5f2057cca57,inspected-code,"docs/agents/tasks.md, experimental/channels/harness.ts header and the two container presets read; container isolation itself not examined"
SRC-H1-005,https://github.com/vercel/ai,AI SDK harness packages at HEAD (OBS-P7-003),Vercel (GitHub),2026-10-22T19:49:49Z,vercel/ai@401cadc4e6743ebc000ef5bbb54d84f6a201b1db,inspected-code,"harness README, harness-v1.ts, harness-v1-session.ts and six adapters' capability flags read; licence NOASSERTION per A2 (licence files not re-read; nothing copied)"
SRC-H1-006,https://github.com/anomalyco/opencode,opencode V2 core at HEAD and tag list (OBS-P4-003),Anomaly (GitHub),2026-10-22T19:52:13Z,anomalyco/opencode@889abb4657e9a944a6ddcaaf5bc41eab5cd9a4c6,inspected-code,"Three TODO sites read; releases/latest not readable (GitHub API token rejected in this session)"
SRC-H1-007,https://github.com/openclaw/openclaw,OpenClaw harness types and docs at HEAD (OBS-P3-003),OpenClaw (GitHub),2026-10-22T19:49:49Z,openclaw/openclaw@3e0475a199e5877f1b5e0c086437ef1fedd3b693,inspected-code,"src/agents/harness/types.ts and docs/plugins/sdk-agent-harness.md (docs at pin) only"
SRC-H1-008,https://github.com/cline/cline,"cline ACP auth, plugin registry and hub session handlers at HEAD (OBS-P11-002)",Cline (GitHub),2026-10-22T19:49:49Z,cline/cline@590785eff565f167b16d5f750d682c4d9d2b7128,inspected-code,"Partial: the runtime dispatch path that applies approvals was not traced"
SRC-H1-009,https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk,Claude Agent SDK published type declarations (run 0.3.301; diffed 0.3.304 and 0.3.308),Anthropic (npm),2026-10-22T19:43:35Z,"npm:@anthropic-ai/claude-agent-sdk@0.3.301 dist.shasum 10f6650c9d421d971f28dd681c0376bd63cb73bf; 0.3.304 2f89b45da4833c76f36a286ea11263bb1f2ad36c; 0.3.308 3911217332e17834066bf0010d96373e12a04a1e",inspected-code,"Proprietary package (P6 F35): sdk.d.ts and README read; bundled .mjs and the native binary not opened; docs-only rule for internals"
SRC-H1-010,https://www.npmjs.com/package/@agentclientprotocol/claude-agent-acp,claude-agent-acp 0.91.0 published dist (Apache-2.0),ACP community (npm),2026-10-22T19:38:53Z,npm:@agentclientprotocol/claude-agent-acp@0.91.0,inspected-code,"dist/acp-agent.js, permissions/modes.js, index.js and v2/initialize.js read at cited lines only"
SRC-H1-011,https://www.npmjs.com/package/@agentclientprotocol/sdk,ACP TypeScript SDK 1.8.0 (v1 stable and experimental v2 types),ACP (npm),2026-10-22T19:38:53Z,npm:@agentclientprotocol/sdk@1.8.0 dist.shasum d2100dce542ddb741610b5f5b64a0a66c42e7923,inspected-code,"Used as the spike's v1 client; v2 leg used raw JSON-RPC"
SRC-H1-012,https://www.npmjs.com/package/@openai/codex,Codex CLI and app-server binary run by the spike,OpenAI (npm),2026-10-22T21:39:01Z,npm:@openai/codex@0.163.0 dist.shasum 31d62f44cde7c24ac700178c99d3a84530a141f6,measured-spike,"Installed after it passed the 7-day floor (whole tree reinstalled with npm --before=2026-10-15T21:38:00Z); 0.162.1 (dist.shasum 7ff2553e71795a314e75a24a56607149d754d487) used only for no-model plumbing and own-sandbox probes"
SRC-H1-013,https://platform.claude.com/docs/en/about-claude/pricing.md,Anthropic model pricing (claude-haiku-5-5),Anthropic,2026-10-22T19:21:10Z,page as fetched,official-docs,"List prices only; no billed amounts read"
SRC-H1-014,https://developers.openai.com/api/docs/pricing.md,OpenAI API pricing (gpt-6-luna) and https://developers.openai.com/codex/models.md,OpenAI,2026-10-22T19:21:23Z,pages as fetched (models page 2026-10-22T19:21:25Z),official-docs,"List prices only"
SRC-H1-015,https://code.claude.com/docs/en/agent-sdk/permissions.md,"Agent SDK permissions, agent-loop and hooks pages (re-fetch for OBS-P6-002)",Anthropic,2026-10-22T19:44:41Z,pages as fetched (agent-loop and hooks 19:44:42Z),official-docs,"Unversioned web docs"
SRC-H1-016,https://platform.claude.com/docs/en/managed-agents/overview.md,"Managed Agents overview, self-hosted sandboxes and security model pages (OBS-P6-004)",Anthropic,2026-10-22T19:44:42Z,pages as fetched (self-hosted pages 19:44:43Z),official-docs,"Beta product; docs-only"
SRC-H1-017,https://agentclientprotocol.com/protocol/v2/migration.md,ACP v2 migration guide and git ls-remote tag list (OBS-A2-002),ACP,2026-10-22T19:46:18Z,"tags schema-v1.26.0 and schema-v2.0.0-alpha.9 both peel to e2d83349bc9e (A2 PIN-087); HEAD f00b64ea027e (ls-remote 19:46:12Z)",specification,"GitHub API unreachable; release objects not read"
SRC-H1-018,https://cdn.agentclientprotocol.com/registry/v1/latest/registry.json,ACP Registry (43 agents),ACP,2026-10-22T19:48:52Z,registry version 1.0.0 as fetched,official-docs,"Registry entries are self-declared launch recipes"
SRC-H1-019,https://dl.google.com/agy-extensions/releases/linux/agy-acp-server-1.4.1-linux-x86_64.zip,Antigravity ACP server 1.4.1 (registry binary; initialize probe only),Google,2026-10-22T19:55:59Z,archive sha256 2e37012ceb2a5c7fc7309b6e6596234fb637ee3c62a5199f65d4cbe777871384,measured-spike,"Proprietary binary run as a black box inside the sandbox; no account, no prompt; published inside the 7-day floor (probe, not adoption)"
SRC-H1-020,https://docs.agno.com/agent-os/multi-framework/configuration.md,"Agno AgentOS multi-framework configuration, observability, approvals and tracing pages (OBS-P12-001)",Agno,2026-10-22T19:56:23Z,pages as fetched (19:56:14Z-19:56:38Z),official-docs,"Docs depth only; no code pin"
SRC-H1-021,docs/design/H1_artifacts/spike-participant-runs.md,H1 spike measurement sheet,Heniochos program,2026-10-22T22:15:35Z,spikes/H1-participant-runs/ (uncommitted at writing),measured-spike,"Toy task; cheapest tiers; Linux microVM only; see sheet §10"
SRC-H1-022,docs/planning/tools/delta-check.mjs --standards,Standards delta probes at H1 start,Heniochos program tool,2026-10-22T19:45:51Z,run output in WIP,official-docs,"Every GitHub API probe INACCESSIBLE (token rejected); not relied on"
SRC-H1-023,https://www.npmjs.com/package/@agentclientprotocol/codex-acp,codex-acp 2.2.2 published dist (Apache-2.0) and its pinned Codex 0.160.1,ACP community (npm),2026-10-22T21:39:01Z,"npm:@agentclientprotocol/codex-acp@2.2.2 dist.shasum ae7e442c19c4d4784e177534d6407a4dc57188d6; nested npm:@openai/codex@0.160.1 dist.shasum 5d87651c3366afbbee2093b3a65b05a3d0f2b7a8",measured-spike,"Run as the second ACP agent (5 runs); dist/index.js read at the cited permission-option lines only (2026-10-22T21:54:04Z-22:00:10Z)"
```

**findings.csv**

```csv
finding_id,unit_id,severity,claim_or_contract,disposition,rationale,landing,evidence
FND-H1-001,H1,major,"Hosted participants can be confined on Linux with uid drop plus a fail-closed Landlock launcher (fs, TCP connect to the broker only, scope); verified against a control",open,"F1 (sheet §6.1, §6.5)","S1r1; S2; H1 (REQ-HST-110, REQ-HST-111)",docs/design/H1_participant_abi.md#f1
FND-H1-002,H1,major,"Every side-effecting call of hosted Claude (SDK callback, PreToolUse hook, ACP v1 and v2 request_permission) reached the host decision point and a deny blocked it in every run (30/30 Claude runs: 15 SDK, 15 ACP)",open,"F2, F24 (sheet §6.2)",S3; S7; H3 (REQ-HST-120),docs/design/H1_participant_abi.md#f2
FND-H1-003,H1,major,"Workspace settings can narrow but not widen hosted Claude's authority: project deny applied, project allow and bypass default inert (SDK and claude-agent-acp)",open,F3 (sheet §6.2),S7; H3 (REQ-HST-122),docs/design/H1_participant_abi.md#f3
FND-H1-004,H1,major,"Credential mediation works end to end: placeholder key in the participant, real key injected by the host egress broker; the participant probes fixed ambient token paths that the box makes unreachable",open,"F4 (sheet §6.4, §6.5)","S4; S2 (REQ-HST-112, REQ-HST-113)",docs/design/H1_participant_abi.md#f4
FND-H1-005,H1,major,Participant-reported usage equals the broker's list-price meter on completed turns (Claude SDK 48/48) but ACP reports zero for cancelled and compaction turns; usage needs two channels with provenance,open,"F5 (sheet §6.2, §6.6)","T3; S4 (REQ-HST-130, REQ-HST-131)",docs/design/H1_participant_abi.md#f5
FND-H1-006,H1,major,Hosted budget enforcement overshoots by one model response and cannot stop tool calls already dispatched inside that response; a budget-aware decision point bounds later effects,open,F6 (sheet §6.7),T3; K1 addendum or X1; S3 (REQ-HST-132 to REQ-HST-134),docs/design/H1_participant_abi.md#f6
FND-H1-007,H1,minor,"Interrupts of hosted turns land in 11-39 ms (SDK interrupt, meter-triggered interrupt, ACP cancel) with typed endings",open,F7,"K1; S3 (REQ-HST-104, REQ-HST-135)",docs/design/H1_participant_abi.md#f7
FND-H1-008,H1,minor,"Claude's terminal labels map to TerminalOutcome, but a label can disagree with the task state (maxTurns stopped a run that had already passed); scoring must read the verifier",open,F8,"E1; E2 (REQ-HST-140, REQ-HST-141)",docs/design/H1_participant_abi.md#f8
FND-H1-009,H1,minor,Manual compaction is reported by the SDK and only inferable over ACP v1; first-prompt facts survived manual compaction 6/6,open,F9,K2; E3 (REQ-HST-142; OBS-H1-002),docs/design/H1_participant_abi.md#f9
FND-H1-010,H1,minor,"Hosted facts map onto R1's families with four new hosting kinds and an inferred mediation value; approvals, egress calls and process facts are host-mediated",open,"F10 (§3.5, §7)",R2 (REQ-HST-150 to REQ-HST-152),docs/design/H1_participant_abi.md#f10
FND-H1-011,H1,minor,Claude Agent SDK defaults a host must override (omitted permissionMode may start in auto; omitted settingSources loads every tier); declarations unchanged 0.3.304 to 0.3.308,open,F11 (OBS-P6-002),H1 (REQ-HST-123),docs/design/H1_participant_abi.md#f11
FND-H1-012,H1,minor,ACP v2 still draft (alpha.9; migration guide keeps the draft label); claude-agent-acp negotiates v2 only behind a launch flag and falls back to v1,open,F12 (OBS-A2-002),H1; H2; X5 (REQ-HST-160),docs/design/H1_participant_abi.md#f12
FND-H1-013,H1,major,"claude-agent-acp passes its whole environment through, defaults to all settings tiers and offers bypass unless the client opts out via a vendor _meta extension; a generic ACP client must govern through the box and declared agent profiles",open,F13,"H1; H2 (REQ-HST-162, REQ-HST-163)",docs/design/H1_participant_abi.md#f13
FND-H1-014,H1,minor,Codex app-server still has no protocol version at the 0.163.0 release or at HEAD; the adapter's methods are stable at method level,open,F14 (OBS-P6-001),H1 (REQ-HST-164),docs/design/H1_participant_abi.md#f14
FND-H1-015,H1,major,"Hosted Codex app-server is governable through the box, broker and approval server requests only under approvalPolicy untrusted (on-request under an external sandbox asks nothing); decline blocks 3/3; turn/interrupt ends the turn in 15-19 ms but leaves an approved running command alive 3/3; tokens-only usage equals the broker in 21/22 runs (one post-interrupt report missed the crossing call); Codex reads AGENTS.md up to the enclosing .git unless stopped",open,"F15 (sheet §6.12, §6.13)","S7; S3; S4; H3 (REQ-HST-114, REQ-HST-124, REQ-HST-125, REQ-HST-137, REQ-HST-138)",docs/design/H1_participant_abi.md#f15
FND-H1-016,H1,minor,"Claude Managed Agents still beta, tool I/O flows to Anthropic, not ZDR-eligible: vendor-hosted mode stays out of C1",open,F16 (OBS-P6-004),X4 (REQ-HST-165),docs/design/H1_participant_abi.md#f16
FND-H1-017,H1,major,Incumbent hosts at HEAD either bypass vendor approvals in favour of a container (Cloudflare) or delegate governance to each vendor's switches (Agno); Vercel's Codex adapter declares no built-in approvals,open,"F17 (OBS-P7-001, OBS-P7-003, OBS-P12-001)","P12 addendum or X5; H3 (REQ-HST-170, REQ-HST-172)",docs/design/H1_participant_abi.md#f17
FND-H1-018,H1,minor,OpenClaw AgentHarnessV2 and AI SDK HarnessV1 remain experimental at HEAD; OpenClaw keeps V1 past its removal dates,open,"F18 (OBS-P3-003, OBS-P7-003)",H1 (REQ-HST-171),docs/design/H1_participant_abi.md#f18
FND-H1-019,H1,minor,Omnigent's ACP executor now relays request_permission to policy and the user but fails open when unwired and does not read the agent's protocol version (corrects P8 matrix cell),open,F19 (OBS-P8-001 code part),P8 errata via X5; H1 (REQ-HST-121),docs/design/H1_participant_abi.md#f19
FND-H1-020,H1,minor,The ACP Registry's Antigravity entry runs a separate agy_acp_server binary answering initialize with protocol 1 and four auth methods (corrects P4r1 F11's open alternative),open,F20 (OBS-P4r1-001),P4r1 errata via X5; H1 (REQ-HST-166),docs/design/H1_participant_abi.md#f20
FND-H1-021,H1,major,"Derivation: the minimal observational participant ABI is seven operations plus a governed launch envelope (box, egress broker, isolated config)",open,F21 (derivation),H1; K7; U1 (REQ-HST-100 to REQ-HST-106),docs/design/H1_participant_abi.md#f21
FND-H1-022,H1,major,Derivation: the egress broker is the only point where a host can enforce a pre-call budget on a black box; pre-call budget policies are admissible only for broker-carried traffic,open,F22 (derivation),"T3; S4; K1 (REQ-HST-132, REQ-HST-136)",docs/design/H1_participant_abi.md#f22
FND-H1-023,H1,minor,opencode publishes V1 and V2 lines side by side; V2 core still lacks LSP diagnostics after edits,open,F23 (OBS-P4-003 partial),X5,docs/design/H1_participant_abi.md#f23
FND-H1-024,H1,minor,"A live ACP v2 (draft) client leg works: prompt acknowledged at once, running/requires_action/idle lifecycle reported, deny blocks 3/3",open,F24,H1; H2 (REQ-HST-161),docs/design/H1_participant_abi.md#f24
FND-H1-025,H1,minor,"codex-acp 2.2.2 maps a reject to Codex cancel (deny blocks 3/3 and ends the turn) and fails closed on errors; inside the box Codex's own sandbox cannot start so every command escalates to the host, while without the box its read-only mode reads outside the workspace",open,"F25 (sheet §6.12; two single-sample cells)","H1; H2; S1 (REQ-HST-163, REQ-HST-167)",docs/design/H1_participant_abi.md#f25
```

**observation-obligations.csv**

```csv
obligation_id,question,owner,earliest_readout,required_evidence,blocks,landing,status
OBS-A2-002,"Has ACP published a non-alpha v2 schema tag or dropped the draft label? (superseding row 2026-10-22: H1 readout at H1 start: no non-alpha v2 tag (newest schema-v2.0.0-alpha.9, peels to e2d83349bc9e); migration guide keeps the draft label; delta-check could not reach the GitHub API, tags via git ls-remote; H1 F12)","X5 (with H2, O1)",X5; O1,delta-check.mjs --standards output plus migration-guide fetch,ACP v2 default-on,docs/research/X5_*.md; H1 F12 (readout),open
OBS-P3-003,Has OpenClaw stabilised AgentHarnessV2 (experimental at pin) and removed the V1 members whose stated removal dates (2026-10-12) have passed?,H1,H1 start,Re-read of src/agents/harness/types.ts and docs/plugins/sdk-agent-harness.md at the then-current openclaw pin,H1 hosting-registry design (not blocking),docs/design/H1_participant_abi.md#f18 (not stabilised: docs still Experimental; V1 members past 2026-10-12 still present at openclaw/openclaw@3e0475a199e5),satisfied
OBS-P4-003,"At H1 start, which opencode line is the supported stable channel (V1 v1.19.x vs V2 v2.x), and has V2 regained LSP diagnostics? (superseding row 2026-10-22: tags reach v1.19.4 and v2.1.3, both in the ACP Registry; V2 LSP still TODO at 889abb4657e9; releases/latest not readable; H1 F23)",X5,X5,gh api repos/anomalyco/opencode/releases/latest,none (opencode is reached through the generic ACP client under G1-4),docs/research/X5_*.md,open
OBS-P6-001,"Has the Codex app-server added a protocol-version field or stable schema versioning, and which methods used by the H1 adapter have left experimental status?",H1 with X5,H1 start,Re-read of app-server-protocol v1.rs InitializeParams/Response and common.rs experimental markers at the then-current openai/codex pin,H1 Codex adapter negotiation design,docs/design/H1_participant_abi.md#f14 (no protocol-version field at rust-v0.163.0 83086188ae06 or HEAD 8eaf5fd115f0; adapter methods stable at method level),satisfied
OBS-P6-002,"Do Claude Agent SDK releases after 0.3.304 change the permission order, the hook list, maxTurns semantics (docs vs .d.ts wording) or maxBudgetUsd behaviour?",H1,H1 start,"sdk.d.ts diff of the then-current npm version against 0.3.304 plus re-fetch of the agent-loop, permissions and hooks pages",H1 Claude adapter design,docs/design/H1_participant_abi.md#f11 (no declaration change 0.3.304 to 0.3.308; docs order unchanged; maxTurns measured as round trips F8; maxBudgetUsd overshoot one response F6),satisfied
OBS-P6-004,"Has Claude Managed Agents left beta, and what does its self-hosted security-model page guarantee about tool I/O retention?",H1,H1 start,Fetch of the managed-agents self-hosted-sandboxes-security page and overview status,H1 decision on the vendor-hosted mode,docs/design/H1_participant_abi.md#f16 (still beta; tool I/O flows to Anthropic; not ZDR-eligible),satisfied
OBS-P4r1-001,"Does Antigravity CLI's Zed ACP Registry entry run agy as an ACP agent, and what protocolVersion and session capabilities does it advertise?",H1 (black-box; local),H1 start,"initialize transcript against the registry-installed agent (no prompts needed); record version, capabilities, auth methods; an Antigravity account is a new account and needs operator approval (Q-17)",none (F11 PARTIALLY VERIFIED from docs),docs/design/H1_participant_abi.md#f20 (registry runs agy_acp_server.par 1.4.1; initialize answered protocolVersion 1 with capabilities and four auth methods; no account used),satisfied
OBS-P4r1-002,"Do Qwen's claude and codex adapters actually surface every approval (can_use_tool control requests; app-server approvals under approvalPolicy on-request) and resist a user config of bypass/never? (superseding row 2026-10-22: not run by H1; H1 measured the same properties for its own Claude and Codex adapters, H1 F2, F3, F13, F15)",H3 (conformance spike; paid legs need Q-24),H3 start,Spike sheet: Qwen daemon at a pinned tag hosting claude and codex on a toy repo; count approval prompts vs side-effecting calls; try weakening user configs,H1 adapter design for REQ-POS-714,docs/design/H3_*.md,open
OBS-P7-001,"Do Cloudflare Tasks run on routed sub-agents (facets) yet, and has the draft AgentHarness interface moved out of agents/experimental/channels into a public harness module? (superseding row 2026-10-21: unchanged at PIN-020 per R1 §6)",H1,H1 start,Re-read docs/agents/tasks.md 'Current limits' and packages/agents/src/experimental/channels/harness.ts (or its successor) at the then-current cloudflare/agents pin,R1 durability profile; H1 Participant contract,docs/design/H1_participant_abi.md#f17 (unchanged at cloudflare/agents@cbf047d020ba: Tasks still not on routed sub-agents; AgentHarness still internal to experimental/channels),satisfied
OBS-P7-003,"Has AI SDK HarnessV1 left experimental status, and which adapters support built-in tool approvals, history reads and manual compaction?",H1,H1 start,"Re-read packages/harness/README.md, harness-v1.ts and each adapter's capability flags at the then-current vercel/ai pin",H1 HarnessV1 compatibility decision (REQ-POS-816),docs/design/H1_participant_abi.md#f17 and #f18 (HarnessV1 still experimental at vercel/ai@401cadc4e674; approval flags per adapter; doCompact unsupported for codex and ACP v1),satisfied
OBS-P9-002,"Does the Letta server re-validate MemFS pushes (frontmatter, read_only) and what do server-side /dream runs change? (superseding row 2026-10-22: not a hosting question; not read by H1)",I1,I1 start,Code read at a letta-ai/letta pin (server git endpoint and reflection runs),REQ-POS-1106,docs/design/I1_*.md,open
OBS-P8-001,"When a hosted Claude Code or Codex ACP wrapper is launched in a non-bypass session mode and the host answers request_permission with deny, is the tool call blocked; and does Omnigent's acp:<slug> executor relay permission requests at all?",H1,H1 spike,"Measured spike (toy task, N>=3 per agent, API-key credentials per CONVENTIONS §9.4) plus a re-read of omnigent/inner/acp_executor.py at the then-current Omnigent pin",REQ-POS-1001 acceptance,"docs/design/H1_participant_abi.md#f2, #f19 and #f25 (Claude via claude-agent-acp: reject blocked 15/15 over v1 and v2; Codex via codex-acp 2.2.2: its reject option cancel blocked 3/3 and ended the turn, the wrapper answers cancel on error; Omnigent relays request_permission but fails open when unwired)",satisfied
OBS-P8-002,"With an API key supplied and the participant launched under an isolated HOME and credential directory, does Gemini CLI use the supplied key, and does any ambient credential path remain reachable? (superseding row 2026-10-22: narrowed to Gemini CLI; Claude Code answered in H1 F4 and Codex in H1 F15)",S2 (with H3),When a Gemini credential exists under Q-24 (proposed Q-48),"Measured spike with isolated HOME and no subscription logins (CONVENTIONS §9.4), recording the credential source each CLI reports",REQ-POS-1004 acceptance,docs/design/S2_*.md,open
OBS-P11-001,"Does a hosted ACP participant (Claude Code via claude-agent-acp) retain deployment facts delivered in its first prompt after it compacts its own history, and can the host detect the compaction?",H1,H1 spike,"Measured spike (toy task forcing compaction, N>=3, API-key credentials per CONVENTIONS §9.4) recording whether the facts are still used after compaction",REQ-POS-1307 acceptance,docs/design/H1_participant_abi.md#f9 (manual /compact: facts retained 3/3 over claude-agent-acp and 3/3 over the SDK; detectable only by inference over ACP v1; automatic compaction is OBS-H1-002),satisfied
OBS-P11-002,"When cline runs in ACP mode under a host that denies session/request_permission, is the tool call blocked; and can hooks, plugins or the hub execute tools outside the runtime approval path? (superseding row 2026-10-22: spike not run because cline's ACP auth offers only subscription logins; code read partial: plugin tools register as ordinary agent tools, the hub strips client-sent autoApproveTools, runtime dispatch not traced; H1 §8)",H2,H2 start,"Measured spike (N>=3) plus a code read of cline hook-file-hooks.ts, plugin-registry.ts and hub session handlers at the then-current cline pin",F14 host verdict; REQ-POS-1304 acceptance,docs/design/H2_*.md,open
OBS-P12-001,"Do hosted Claude and Codex harnesses in Agno AgentOS route approvals, budgets or traces through AgentOS, or only through each harness's own settings?",X5 (with H1),Before O1,"Code read of agno-agi/agno at a pinned SHA (multi-framework adapters), or the AgentOS Approvals and Tracing documentation pages",P12 §3.4 Agno row; F15 caveat,docs/design/H1_participant_abi.md#f17 (docs depth: native harness settings only; Agno approvals apply to Agno tools; Codex cost unreported; external-agent tracing pending),satisfied
OBS-P12-004,"Does one run demonstrate all four legs: a native kernel run and a hosted first-class participant in the same default-on sandbox, under one DecisionPoint and budget, recorded to one ledger, scored by one eval and compared in one matched-budget experiment cell? (superseding row 2026-10-22: H1 supplies the hosted leg (box, decision point, ledger candidates, measured overshoot, H1 F1-F7, F15); eval and matched cell remain)",X4 (with E2),After the H1 spike and the E2 design,Live-executed demonstration per REQ-POS-1401; N>=3 per arm where paid legs are involved (CONVENTIONS §9.2),T8 final verdict; REQ-POS-1401,docs/design/X4_*.md,open
OBS-K1-006,"For the two first-class hosted participants, what overshoot does the turn-boundary meter and interrupt actually produce?",H1,H1 spike,"Measured spike (N>=3, API-key credentials per CONVENTIONS §9.4) recording reported usage, interrupt latency and overshoot",REQ-KRN-125 acceptance,"docs/design/H1_participant_abi.md#f6, #f7 and #f15 (Claude: overshoot at most one response on native, stream and egress channels, interrupt 11-39 ms; Codex: overshoot at most one call on stream and egress channels, interrupt 10-20 ms, an approved running command survives the interrupt)",satisfied
OBS-H1-001,"Do the H1 fidelity results (deny blocks, settings isolation, overshoot of one call, interrupt latency) hold for mid-tier and frontier models, and does a stronger model try other routes after a deny?",E3 (with E2; frontier tiers need coordinator approval),First E3 hosted trial batch,"Measured cells N>=3 per tier on the H1 toy task and one Harbor task, same box and broker",T4 final verdict; REQ-HST-120 and REQ-HST-132 at C1 live acceptance,docs/design/E3_*.md,open
OBS-H1-002,"Does a hosted participant keep deployment facts after automatic (not manual) compaction, and is the automatic compaction visible to the host (SDK compact_boundary; Codex contextCompaction item; ACP)?",E3 (with K2),A task long enough to trigger automatic compaction,"Measured runs N>=3 per first-class participant with a fact-recall check after the compaction event",REQ-HST-142 acceptance,docs/design/E3_*.md,open
OBS-H1-003,"When a hosted participant's interrupt leaves a command running (Codex app-server did, H1 F15) or the participant does not end its turn within the interrupt deadline, does the host stop every remaining participant process through the box, and is the stop recorded as mediated?",S3 (with K1 AC-K1-16),Build round 2,"Live run per first-class adapter with a long command and with one that ignores SIGTERM; process table before and after; ledger events",REQ-HST-104 and REQ-HST-137 acceptance,docs/design/S3_*.md,open
OBS-H1-004,"Do the hosted knobs instructionDelivery, toolSurface and telemetry have their declared observable effects for each first-class adapter?",L7 (conformance kit),Build round 2,"Knob effect tests per adapter digest (K7 F9 rule)",REQ-HST-182; hosted factor levels in E2,docs/design/L7_*.md,open
OBS-H1-005,"How do the first-class adapters behave under Codex granular approvals, turn/steer, thread/resume and thread/compact/start, and how does each participant react when the egress broker's pre-call gate refuses a call (typed failure, retry loop, silent stop)?",L7 (conformance kit; S4 for the gate),Build round 2,"Live runs N>=3 per first-class adapter on the H1 toy task with the gate set below the next call's estimate; transcripts and egress logs",REQ-HST-125 and REQ-HST-132 acceptance,docs/design/L7_*.md,open
```

**resource-log.csv** (one row per paid batch, as in sheet §13; amounts are host-measured list-price estimates from provider-reported tokens)

```csv
unit_id,category,amount,currency,measure_kind,source,recorded_at
H1,inference_usd,0.0039,USD,estimate,"H1 spike batch B0 (Claude SDK smoke): Anthropic claude-haiku-5-5, 3 calls; host egress list-price meter from provider-reported tokens; Anthropic pricing page Retrieved 2026-10-22T19:21:10Z",2026-10-22T19:30:32Z
H1,inference_usd,0.0312,USD,estimate,"H1 spike batch B1 (Claude SDK conditions, 22 runs): Anthropic claude-haiku-5-5, 54 calls; host egress list-price meter",2026-10-22T19:34:05Z
H1,inference_usd,0.0169,USD,estimate,"H1 spike batch B2 (Claude SDK budget and compaction, 12 runs): Anthropic claude-haiku-5-5, 27 calls; host egress list-price meter",2026-10-22T19:36:03Z
H1,inference_usd,0.0409,USD,estimate,"H1 spike batch B3 (ACP v1 via claude-agent-acp, 18 paid runs plus 4 no-call probes): Anthropic claude-haiku-5-5, 59 logged calls (0.0379) plus about 0.0030 for the unlogged aborted calls of 3 superseded cancel runs; host egress list-price meter",2026-10-22T19:41:42Z
H1,inference_usd,0.0114,USD,estimate,"H1 spike batch B3b (ACP cancel and compact re-runs, 6 runs): Anthropic claude-haiku-5-5, 15 calls; host egress list-price meter",2026-10-22T19:43:16Z
H1,inference_usd,0.0151,USD,estimate,"H1 spike batch B4 (ACP v2 draft client, 6 runs): Anthropic claude-haiku-5-5, 21 calls; host egress list-price meter",2026-10-22T20:19:49Z
H1,inference_usd,0.0081,USD,estimate,"H1 spike batch B5 (placeholder-change check, 2 runs): Anthropic claude-haiku-5-5, 6 calls; host egress list-price meter",2026-10-22T20:29:10Z
H1,inference_usd,0.0045,USD,estimate,"H1 spike batch B6 (Claude interrupt-long, 3 runs): Anthropic claude-haiku-5-5, 3 calls; host egress list-price meter",2026-10-22T20:36:38Z
H1,inference_usd,0.0020,USD,estimate,"H1 spike batch B6b (Claude interrupt-long re-run, 3 runs; pre-flight row written after the batch): Anthropic claude-haiku-5-5, 3 calls; host egress list-price meter",2026-10-22T20:39:00Z
H1,inference_usd,0.0486,USD,estimate,"H1 spike batch B7 (Codex app-server, 16 runs): OpenAI gpt-6-luna, 44 calls; host egress list-price meter from provider-reported tokens, cache writes at the 12-hour rate; OpenAI pricing page Retrieved 2026-10-22T19:21:23Z",2026-10-22T21:46:34Z
H1,inference_usd,0.0340,USD,estimate,"H1 spike batch B8 OpenAI part (Codex meters and codex-acp, 11 runs): OpenAI gpt-6-luna, 30 calls; host egress list-price meter, cache writes at the 12-hour rate",2026-10-22T21:50:22Z
H1,inference_usd,0.0252,USD,estimate,"H1 spike batch B8 Anthropic part (floor-compliant re-runs, 12 runs): Anthropic claude-haiku-5-5, 36 calls; host egress list-price meter",2026-10-22T21:52:04Z
H1,sandbox_usd,0,USD,actual,"H1 spike: local Linux microVM only (uid drop plus Landlock launcher); no remote sandbox or paid service",2026-10-22T21:52:04Z
H1,elapsed_minutes,183,,actual,"H1 worker wall clock from 2026-10-22T19:17:31Z (start) to final checks at 2026-10-22T22:20:31Z per docs/planning/work/H1/progress.md, including about 58 minutes waiting for the Codex 0.163.0 release-age floor (20:40Z-21:38Z); no subagents",2026-10-22T22:20:31Z
```
