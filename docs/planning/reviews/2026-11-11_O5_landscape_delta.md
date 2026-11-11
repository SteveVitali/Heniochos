# O5 — dated landscape delta immediately before ratification (REQ-SCOPE-207; Q-72)

Recorded: 2026-11-11T13:20:18Z. Operator ruling Q-72 ("Re-run now") asks for this delta before Q-23 is presented.

**Run.**
- Command: `node docs/planning/tools/delta-check.mjs --standards`, run by the coordinator from 2026-11-11T13:14:44Z to 13:18:08Z. Exit 0, 106 rows.
- Network: public metadata only, through `gh api` GET and `npm view`. No paid calls and no content downloads.
- Comparison: O1's run of 2026-11-10T14:48:47Z–14:52:19Z (`docs/planning/work/O1/net/NR-001-delta-standards.out`). Commit-count growth (`AHEAD n`) is recorded as no impact, per Q-72.
- Raw output: SHA256 `6728b5f2932af01ae9ee0da9a241e9319131f93d16009003d4f02722c99da837`, reproduced below.

**Result.**
- **Renames, archivals and licence changes:** none new. 0 archived and 0 licence rows, as at O1. The one RENAMED row is unchanged from O1.
- **Release moves:** 20 rows moved their latest release since O1, and two standards probes moved.

**Dispositions.** Every row is *no impact on ratification*. Each is recorded for O6's event-driven re-checks at each round's release-fact reads (OBS-002) and adapter negotiation fixtures (OBS-003).

| Row | O1 (2026-11-10) | Now | Disposition |
|---|---|---|---|
| openclaw/openclaw | v2026.11.2 | v2026.11.3 | no impact (patch) |
| QwenLM/qwen-code | sdk-typescript-v0.1.31 | sdk-typescript-v0.1.32 | no impact (patch) |
| google-gemini/gemini-cli | v0.67.0 | v0.68.0 | no impact (minor; Gemini is fixture-only, G1-4 and Q-49) |
| pydantic/pydantic-ai | v2.66.0 | v2.67.0 | no impact (minor) |
| langchain-ai/deepagentsjs | @langchain/quickjs@0.6.6 | deepagents-acp@0.1.41 | no impact. The monorepo's latest-flagged package changed; deepagents-acp 0.1.41 was already read by P12r1 |
| openai/codex | rust-v0.167.0 | rust-v0.167.1 | no impact (patch) |
| vercel/ai | @ai-sdk/vue@2.0.287 | @ai-sdk/vue@3.0.330 | no impact. The monorepo's latest flag moved to a long-running 3.x line; this is not a new major |
| vercel/workflow | workflow@5.4.0 | workflow@5.5.0 | no impact (minor) |
| OpenHands/software-agent-sdk | v1.61.0 | v1.62.0 | no impact (minor) |
| aaif-goose/goose | v1.58.1 | v1.59.0 | no impact (minor) |
| strands-agents/harness-sdk | typescript/v1.24.0 | harness-cli/v0.3.0 | no impact (the monorepo's latest-flagged package changed) |
| mistralai/mistral-vibe | v3.1.1 | v3.1.2 | no impact (patch) |
| dbos-inc/dbos-transact-ts | v5.4 | v5.5 | no impact (minor) |
| UKGovernmentBEIS/inspect_ai | 0.3.288 | 0.3.289 | no impact (patch) |
| ag-ui-protocol/ag-ui | release/2026-11-09 | release/2026-11-10 | no impact (dated release) |
| a2ui-project/a2ui | python/a2ui-adk/v0.2.0 | cli-v0.3.0 | no impact (the monorepo's latest-flagged package changed) |
| truefoundry/trueforge | @truefoundry/trueforge@0.184.2 | @truefoundry/trueforge@0.183.2 | no impact. The latest flag moved to an older patch; screen-later lead |
| stablyai/orca | v1.4.255 | v1.4.256 | no impact (patch; screen-later lead) |
| can1357/oh-my-pi | v18.18.6 | v18.18.8 | no impact (patch) |
| agentclientprotocol/agent-client-protocol | schema-v1.30.0 | schema-v1.31.0 | no impact. ACP v1 minor schema; v2 is still pre-release, which keeps the spec's "ACP v2 is a draft" claims |
| ACP releases (newest 3), standards probe | v1.16.0, schema-v1.30.0, schema-v2.0.0-alpha.14 | v1.17.0, schema-v1.31.0, schema-v2.0.0-alpha.15 | no impact. The pinned-with-negotiation rule covers newer v1 minors (OBS-003) |
| npm @agentclientprotocol/sdk latest, standards probe | 2.5.0 | 2.6.0 | no impact (minor; adapters pin and negotiate) |

**Conclusion.** No delta contradicts a spec claim or a pinned standard. Ratification can proceed on the spec as reviewed. REQ-SCOPE-207's "immediately before ratification" delta is this record.

## Raw output (verbatim)

```text
# delta-check at 2026-11-11T13:14:44Z against docs/research/A2_artifacts/repo-pins.csv
repo	pin	status	deltas
mastra-ai/mastra	bb9afad45846	code-audit	RELEASE @mastra/core@1.78.0->@mastra/core@1.82.0; AHEAD 1377
VoltAgent/voltagent	72a46c76b450	code-audit	RELEASE @voltagent/core@2.11.0->@voltagent/core@2.11.1; AHEAD 11
deepseek-ai/deepseek-harness	687f282e8625	code-audit	AHEAD 4376
cordiverse/cordis	df4431eb4308	code-audit	RELEASE v4.0.0-rc.11->v4.0.0-rc.12; AHEAD 37
earendil-works/pi	22dc6c26f3c5	code-audit	RELEASE v1.3.0->v1.5.2; AHEAD 787
openclaw/openclaw	0f46faecf63c	code-audit	RELEASE v2026.10.5->v2026.11.3; AHEAD 12048
anomalyco/opencode	d898c048ae85	code-audit	RELEASE v1.19.3->v1.19.5; AHEAD 1906
Kilo-Org/kilocode	5cc65d1212b0	code-audit	RELEASE v7.8.15->v7.8.27; AHEAD 538
QwenLM/qwen-code	82bd240ad0d3	code-audit	RELEASE sdk-typescript-v0.1.21->sdk-typescript-v0.1.32; AHEAD 1133
google-gemini/gemini-cli	b041de017114	code-audit	RELEASE v0.64.0->v0.68.0; AHEAD 96
pydantic/pydantic-ai	1935d2890277	code-audit	RELEASE v2.58.0->v2.67.0; AHEAD 1020
langchain-ai/deepagentsjs	3f2460333e24	code-audit	RELEASE deepagents-acp@0.1.36->deepagents-acp@0.1.41; AHEAD 35
langchain-ai/deepagents	ac8d8e942a46	screen	RELEASE deepagents==0.7.29->deepagents==0.7.35; AHEAD 409
microsoft/agent-framework	08851e69d722	code-audit	RELEASE python-1.22.0->python-1.25.0; AHEAD 299
openai/openai-agents-js	9687b544c8c8	code-audit	RELEASE @openai/agents-extensions@0.20.0->@openai/agents-extensions@0.21.0; AHEAD 47
openai/codex	c465563aa962	code-audit	RELEASE rust-v0.163.0->rust-v0.167.1; AHEAD 990
anthropics/claude-agent-sdk-typescript	b8060fa5ac70	docs-only	RELEASE v0.3.304->v0.3.322; AHEAD 15
anthropics/claude-code	5a2676e1079c	docs-only	RELEASE none->v2.1.322; AHEAD 40
cloudflare/agents	fc7f59fb00e7	code-audit	RELEASE @cloudflare/think@0.21.0->agents@0.33.0; AHEAD 97
vercel/ai	bc1a2e9879ce	code-audit	RELEASE @ai-sdk/tool-bash@1.0.1->@ai-sdk/vue@3.0.330; AHEAD 462
vercel/workflow	d9bcbf62d39a	code-audit	RELEASE workflow@5.2.2->workflow@5.5.0; AHEAD 108
omnigent-ai/omnigent	efabd5cb2894	code-audit	RELEASE v0.19.0->v0.21.0; AHEAD 1157
helixml/helix	3757f381499f	code-audit	RELEASE 2.12.36->2.12.52; AHEAD 307
OpenHands/software-agent-sdk	0996c33916c2	code-audit	RELEASE v1.56.0->v1.62.0; AHEAD 298
OpenHands/OpenHands	975441627b2c	code-audit	RELEASE v1.28.1->v1.38.0; AHEAD 374
openai/symphony	be10a1b79df7	code-audit	none
NousResearch/hermes-agent	7f84237298f1	code-audit	RELEASE v0.22.2->v0.23.1; AHEAD 9834
letta-ai/letta-code	0c173edfa0ed	code-audit	RELEASE v0.34.18->v0.34.51; AHEAD 283
aaif-goose/goose	9920efa16d07	code-audit	RELEASE v1.55.0->v1.59.0; AHEAD 86
langchain-ai/langgraph	a24fc97778fc	code-audit	RELEASE cli==0.4.37->sdk==0.4.14; AHEAD 98
langchain-ai/langgraphjs	e0d15d6cab4a	code-audit	RELEASE @langchain/langgraph-sdk@1.8.11->@langchain/langgraph-cli@1.7.1; AHEAD 117
crewAIInc/crewAI	a8877f0cdfbc	screen	RELEASE 1.15.28->1.15.39; AHEAD 170
run-llama/llama_index	619d74664e84	screen	AHEAD 4
deepset-ai/haystack	68c782c5085b	screen	RELEASE v3.4.0->v3.5.0; AHEAD 200
google/adk-js	df491a96e70c	screen	RELEASE integrations-v2.3.0->integrations-v2.4.0; AHEAD 78
google/adk-python	81311b7abd54	screen	RELEASE v2.12.0->v2.14.0; AHEAD 354
strands-agents/harness-sdk	0a99337e2793	screen	RELEASE python/v1.61.1->harness-cli/v0.3.0; AHEAD 271
inkeep/agents	54b65a0acee9	screen	AHEAD 10
langgenius/dify	e7c2c6fad5ac	screen	RELEASE 1.17.1->1.19.0; AHEAD 740
botpress/adk	4b914e8eae1c	screen	RELEASE v2.0.7->v2.0.8
botpress/botpress	4dbedde32c59	screen	AHEAD 26
onyx-dot-app/onyx	79088479c700	screen	RELEASE v4.9.2->v5.1.1; AHEAD 614
typesense/typesense	a9d9b6905893	screen	AHEAD 73
SteveVitali/coding-agent-harness-study	098da71c8dbd	screen	none
cline/cline	0870796e9e0c	code-audit	RELEASE desktop-v0.0.48->v4.1.26; AHEAD 119
SWE-agent/mini-swe-agent	04d809ceab9d	code-audit	none
Aider-AI/aider	5dc9490bb35f	screen	none
mistralai/mistral-vibe	dd2c04ce717c	screen	RELEASE v3.0.1->v3.1.2; AHEAD 8
temporalio/temporal	4fa3ed47e7d0	code-audit	RELEASE v1.32.1->v1.32.2; AHEAD 156
temporalio/sdk-typescript	dd05c44628df	code-audit	RELEASE v1.24.0->v1.25.0; AHEAD 80
restatedev/restate	989a0ee25b1c	code-audit	RELEASE v1.8.0->v1.8.1; AHEAD 188
restatedev/sdk-typescript	b1080a11984b	code-audit	RELEASE v1.17.4->v1.18.3; AHEAD 21
dbos-inc/dbos-transact-ts	69e4805fd8c8	code-audit	RELEASE v5.3->v5.5; AHEAD 18
langfuse/langfuse	6343bd819089	code-audit	RELEASE v4.66.0->v4.78.0; AHEAD 582
anthropics/sandbox-runtime	c40cf14a65d0	code-audit	RELEASE v0.0.81->v0.0.82; AHEAD 9
containers/bubblewrap	1fb0aa26d3eb	code-audit	none
promptfoo/promptfoo	3d6cdf20755e	code-audit	RELEASE code-scan-action-0.2.2->0.125.1; AHEAD 279
UKGovernmentBEIS/inspect_ai	e3310b753cd2	code-audit	RELEASE 0.3.282->0.3.289; AHEAD 281
braintrustdata/autoevals	510ec11d4aed	code-audit	RELEASE py-0.4.0->py-0.4.1; AHEAD 4
harbor-framework/harbor	96ff9c6db90c	code-audit	RELEASE v0.24.0->v0.25.0; AHEAD 155
PrimeIntellect-ai/verifiers	c5fd0582ed76	code-audit	RELEASE v0.4.0->v0.4.1; AHEAD 130
huggingface/OpenEnv	c696fe24f754	code-audit	RENAMED->openenv/OpenEnv; RELEASE v0.9.0->v0.12.0; AHEAD 415
nodejs/node	678c5551b261	version-pin	RELEASE v26.12.0->v26.13.0; AHEAD 284
oven-sh/bun	4a5e6eb04adc	version-pin	RELEASE bun-v1.4.3->bun-v1.4.4; AHEAD 143
denoland/deno	5f2241642635	version-pin	RELEASE v2.9.7->v2.9.8; AHEAD 10
modelcontextprotocol/typescript-sdk	46d9c9921b65	screen	RELEASE v2.3.1->v2.4.0; AHEAD 17
ag-ui-protocol/ag-ui	195215c274fe	spec-pin	RELEASE release/2026-10-19->release/2026-11-10; AHEAD 476
open-telemetry/semantic-conventions-genai	547934afa90a	spec-pin	AHEAD 53
agentskills/agentskills	69ef37e9424c	spec-pin	AHEAD 2
agentsmd/agents.md	d001185d792e	spec-pin	none
a2ui-project/a2ui	e9c2552b6b58	spec-pin	RELEASE python/a2ui-adk/v0.1.0->cli-v0.3.0; AHEAD 359
truefoundry/trueforge	d233f4477daf	discovery-lead	RELEASE @truefoundry/trueforge@0.179.2->@truefoundry/trueforge@0.183.2; AHEAD 139
earendil-works/gondolin	0705083ebf71	discovery-lead	RELEASE v0.13.0->v0.14.0; AHEAD 33
BitMiracle-AI/Dormice	771dc1cddc1a	discovery-lead	none
superradcompany/microsandbox	59d14ba8eb92	discovery-lead	RELEASE v0.7.8->v0.7.14; AHEAD 67
stablyai/orca	177acb83f700	discovery-lead	RELEASE v1.4.233->v1.4.256; AHEAD 5350
can1357/oh-my-pi	d24971e3fc35	discovery-lead	RELEASE v18.12.4->v18.18.8; AHEAD 4827
zai-org/ZCode	3c5b22764937	discovery-lead	RELEASE v3.14.3->v3.17.2; AHEAD 3
onecli/onecli	9319d08be0b1	discovery-lead	RELEASE v2.14.0->v2.20.0; AHEAD 12
continuedev/continue	5522c6f44ca0	discovery-lead	none
FailproofAI/failproofai	f3849de77130	discovery-lead	RELEASE v1.0.11->v1.0.13; AHEAD 39
mksglu/context-mode	a1712dbb7af1	discovery-lead	RELEASE v1.0.169->v2.1.7; AHEAD 2236
modelcontextprotocol/modelcontextprotocol	5f5440bb26a6	spec-pin	AHEAD 467
agentclientprotocol/agent-client-protocol	e2d83349bc9e	spec-pin	RELEASE schema-v1.26.0->schema-v1.31.0; AHEAD 361
a2aproject/A2A	3303592588e3	spec-pin	AHEAD 95
open-telemetry/semantic-conventions	e10a930844c6	spec-pin	RELEASE v1.44.0->v1.45.0; AHEAD 181
oracle/agent-spec	592a94a46cf5	spec-pin	AHEAD 13

# standards probes
MCP releases (newest 3)	2026-07-28@2026-07-28, 2026-07-28-RC@2026-05-29(pre), 2025-11-25@2025-11-25
MCP schema/draft last commit	c9b51b3a02f3 2026-11-06T15:57:15Z
ACP releases (newest 3)	v1.17.0, schema-v1.31.0, schema-v2.0.0-alpha.15(pre)
ACP non-alpha v2 schema tags	none
AG-UI spec dirs	1.0, draft, generator, harness, tools
AG-UI spec/1.0 last commit	a1a30759aeaf 2026-11-03T23:32:55Z
OTel GenAI releases	none
OTel GenAI docs/gen-ai last commit	e6658f14c9d9 2026-11-06T03:31:30Z
Agent Skills docs/specification.mdx last commit	217be548739f 2026-08-04T22:52:17Z
AGENTS.md repo last commit	d001185d792e 2026-09-10T18:46:16Z
A2A releases (newest 3)	v1.0.1, v1.0.0, v0.3.0
A2A specification/ last commit	cfc9d34bc41e 2026-07-21T16:48:19Z
Open Agent Spec latest release	agent-spec-26.3.1
npm @modelcontextprotocol/sdk latest	1.32.2
npm @modelcontextprotocol/core latest	2.4.0
npm @agentclientprotocol/sdk latest	2.6.0
npm @ag-ui/core latest	1.0.4
npm @a2a-js/sdk latest	1.3.0
npm @opentelemetry/semantic-conventions latest	1.45.0
\`\`\`
