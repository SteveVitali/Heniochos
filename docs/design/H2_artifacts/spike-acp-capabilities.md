# H2 ACP no-model capability probe

Recorded final evidence: `capability-capture.json` retained at 2026-10-26T21:23:37Z. This is a throwaway mechanism probe, not Heniochos product code or a conformance suite. Deleting `spikes/H2-acp-probes/` does not remove the retained results, package inventory, hashes or limitations here.

## Host, admission and inputs

Host: macOS14.4 build23E214, arm64; existing Node25.2.1, npm11.21.0, Python3.14.8. No runtime/model installation. Fresh private package outside workspace membership; scripts disabled. Exact package closure and each registry publication time/age/SHA1 are in `package-admission.json` (125 unique installed name/version pairs; minimum age10.975877days at inventory read, all above7days). Registry metadata was fetched at the actual inventory run starting 2026-10-26T21:07:22Z; age values correspond to individual metadata reads, not an assertion of current latest versions. Full lock SHA256: `412d0304abbd7122453408555386383d98fa3f42fa1e21d56b885ef0ef7ecb38`.

| Direct artifact | Version | Publication | Registry SHA1 |
|---|---|---|---|
| `@agentclientprotocol/claude-agent-acp` | 0.91.0 | 2026-10-15T12:25:22.910Z | `067a988f5e0057c98f42f38b92b455e5b2c7b2e0` |
| `@agentclientprotocol/codex-acp` | 2.2.2 | 2026-10-10T03:31:09.867Z | `ae7e442c19c4d4784e177534d6407a4dc57188d6` |
| `@agentclientprotocol/sdk` | 1.8.0 | 2026-10-09T16:43:27.316Z | `d2100dce542ddb741610b5f5b64a0a66c42e7923` |
| `@anthropic-ai/claude-agent-sdk` direct | 0.3.301 | 2026-10-15T14:35:13.629Z | `10f6650c9d421d971f28dd681c0376bd63cb73bf` |
| `@openai/codex` direct | 0.163.0 | 2026-10-15T21:37:11.083Z | `31d62f44cde7c24ac700178c99d3a84530a141f6` |

Important resolved runtime dependencies: Claude wrapper's nested SDK is0.3.300; Codex wrapper's nested Codex is0.160.1. Direct dependency versions must not be reported as the wrapper's resolved runtime. Platform packages are enumerated in the closure. These are admitted earlier versions, not a then-current release survey.

## Exact procedure and containment

The initial manifest/lock copied the admitted prior hosting probe dependencies; the package root was renamed private `@spike/h2-acp-probes`. `npm ci --ignore-scripts --no-audit --no-fund` failed because that Linux-created lock lacked the required macOS optional package closure. The bounded repair command succeeded:

```sh
npm install --ignore-scripts --no-audit --no-fund --before=2026-10-19T00:00:00Z --cache docs/planning/work/H2/npm-cache --prefix spikes/H2-acp-probes
node spikes/H2-acp-probes/run.mjs
node spikes/H2-acp-probes/run.mjs codex-v1
node spikes/H2-acp-probes/run.mjs claude-on-v2
node spikes/H2-acp-probes/sandbox-check.mjs
python3 docs/planning/work/H2/retain-probes.py
```

The second and third commands shown after the all-condition probe were targeted corrections: create missing isolated CODEX_HOME directory, then include advertised v2 fork in the capability path. They are not additional successful statistical replicates. The initial `npm ci` used npm's default cache; the successful repair used the unit-owned cache. Install scripts never ran.

Each participant was started by existing `/usr/bin/sandbox-exec` with the exact profile retained in `capability-capture.json`: deny all network, allow writes only within that condition's scratch directory, deny reading user-home file data outside this spike tree. Parent-directory metadata reads remain allowed for Node path resolution. Environment is an explicit allowlist: PATH, HOME, TMPDIR, XDG_CONFIG_HOME, CODEX_HOME, CLAUDE_CONFIG_DIR, NO_COLOR and, only in the flagged condition, CLAUDE_AGENT_ACP_EXPERIMENTAL_V2. No inherited provider credentials, subscription state or real workspace; scratch HOME/workspace per condition. SDK packages live inside the spike tree. No `authenticate` or `session/prompt` was sent. Initialization and empty-session new/load/resume/fork were the only participant requests.

Caps: 12-second per-request timeout,45-second process-group watchdog,256KiB combined protocol/stderr output, final process-group kill. Child callbacks received a typed unavailable-method error rather than filesystem/terminal execution. These controls do not claim portable production sandbox conformance; they are local containment for these probes.

Actual exact-profile diagnostic at **2026-10-26T21:17:10Z**: harmless sentinel outside tree read=`EPERM`, outside-tree write=`EPERM`, permitted scratch write=`allowed`, TCP connect to1.1.1.1:443=`EPERM`. This proves a network denial, not merely absence of credentials. Earlier profile attempts failed before initialization: deny-default caused process abort; blanket read denial prevented required parent-directory metadata lookup. The final profile uses file-read-data denial and the targeted sentinel tests above. Setup failures are excluded from protocol success counts and timings; no throughput/latency claim is made.

## Retained result table

| Condition | Stamp | Requested→selected | Advertised lifecycle | Recorded calls |
|---|---|---|---|---|
| Claude default v1 | 2026-10-26T21:06:13Z | 1→1 | load, resume, fork, list, close, delete | empty new/load/resume success; fork -32603 session not found |
| Claude v2 offered, flag off | 2026-10-26T21:06:14Z | 2→1 | same v1 features | empty new/load/resume success; fork -32603 session not found |
| Claude v2 offered, flag on | 2026-10-26T21:16:53Z | 2→2 | v2 session fork/delete/additional directories | empty new/resume success; fork -32603 session not found; no current state_update in captured resume-before-response window |
| Codex default v1 | 2026-10-26T21:06:24Z | 1→1 | load, resume, fork, list, close, delete, subagents | new -32000 Authentication required; later lifecycle legs unavailable |

`capability-capture.json` retains complete initialize replies, call success/error and returned field names, event kind/state summaries during each call, raw-output hashes and input-script/lock hashes. Result detail paths use `[spike]`; only synthetic session identifiers remain. Large command-description lists and scratch stderr text are intentionally not promoted; stderr byte counts and raw hashes identify those local outputs. No secrets existed in the child environment.

Claude v1 load/resume emitted available-command metadata, not conversation content. No model prompt created a persisted conversation; an empty-session load cannot establish replay order or prove that resume suppresses history. V2 resume's missing current-state event in this one empty capture is an observed gap to test, not proof of all-version behavior. Codex advertised authentication methods including API key and ChatGPT, but authentication was not attempted. A subscription login would violate this unit's constraints. No most-used Registry ranking was inspected; no sample was invented.

## Repetition, costs and unresolved evidence

N=1 retained final mechanism capture per condition, with documented setup/retry attempts. Warmups=0. No timing or variance estimate; the program's N≥5 rule for local timing does not apply to a capability-only observation. Provider calls=0, prompts=0, authentication requests=0; provider spend=$0 actual because no provider calls were made and child network was denied. Native agent inference cost is **not measured**, never zero. There was no paid batch, new account, Docker use or publication.

OBS-R4-003 remains **open**: current artifact selection and an independently justified Registry sample; authenticated Codex admission; populated replay/no-replay cases; usable fork per advertising agent; v2 current state and cursor cases remain outstanding. X4 owns future authorized execution; X1/X3 own Engine/protocol conformance gates. These results add no positive security or live-model fidelity grade to a hosted participant.
