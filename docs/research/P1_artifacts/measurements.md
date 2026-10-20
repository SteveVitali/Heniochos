# P1 — local measurements and forge probes

Unit P1 (dispatch agent id 4fa53d46). Evidence class `local-measurement` unless marked otherwise. Every command ran read-only against the shared clones at the A2 pins:

- `~/heniochos-audits/mastra-ai__mastra` at mastra-ai/mastra@bb9afad45846a9c128af08aa01f712619f44359f
- `~/heniochos-audits/VoltAgent__voltagent` at VoltAgent/voltagent@72a46c76b4507e1f98b41d5050a92bd30587eb70

Host: macOS (darwin), git partial clones (`blob:none`). Nothing was built, installed or run. No paid calls.

## M1 — Mastra `ee/` directories at the pin (2026-10-20T21:51:14Z)

```sh
cd ~/heniochos-audits/mastra-ai__mastra
find . -type d -name ee -not -path '*/node_modules/*' | sort
find ee packages/_internals/auth/src/ee packages/core/src/agent-builder/ee packages/core/src/auth/ee \
  packages/editor/src/ee packages/playground-ui/src/ee packages/playground/src/ee -type f | wc -l
```

```
./ee
./packages/_internals/auth/src/ee
./packages/core/src/agent-builder/ee
./packages/core/src/auth/ee
./packages/editor/src/ee
./packages/playground-ui/src/ee
./packages/playground/src/ee
171
```

Seven `ee/` directories hold 171 files (including tests). The root `ee/` holds only `LICENSE`.

## M2 — Mastra package licence fields (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

```sh
grep -rh --include=package.json '"license"' . | sort | uniq -c | sort -rn | head
```

```
 214   "license": "Apache-2.0",
   6   "license": "ISC",
   1   "license": "UNLICENSED",
```

The 6 ISC manifests are templates, examples and e2e fixtures (`e2e-tests/*/template`, `examples/inngest`, `examples/durable-agents`, `templates/template-chat-with-youtube`). The UNLICENSED one is `observability/_examples/otel-bridge/agent-hub`. `packages/editor/package.json` (which ships `./ee`) has no `license` field. `packages/connect` declares Apache-2.0 but ships `LICENSE-ELv2.txt` and an ELv2 NOTICE for generated provider code (see the note, F1).

## M3 — Mastra package graph (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

```sh
for p in packages/core packages/memory packages/evals packages/server packages/deployer packages/cli \
  packages/playground-ui packages/editor packages/mcp packages/rag observability/mastra \
  observability/otel-exporter observability/otel-bridge workflows/inngest stores/libsql stores/pg \
  deployers/cloudflare server-adapters/hono; do
  n=$(grep -m1 '"name"' $p/package.json | sed 's/.*: "\(.*\)".*/\1/')
  deps=$(node -e "const p=require('./$p/package.json');console.log(Object.keys({...p.dependencies,...p.peerDependencies}).filter(x=>x.startsWith('@mastra/')).join(' '))")
  echo "$p | $n | $deps"; done
```

| Directory | Package | `@mastra/*` dependencies and peers |
|---|---|---|
| packages/core | @mastra/core | @mastra/schema-compat |
| packages/memory | @mastra/memory | @mastra/schema-compat @mastra/core |
| packages/evals | @mastra/evals | @mastra/core |
| packages/server | @mastra/server | @mastra/core |
| packages/deployer | @mastra/deployer | @mastra/server @mastra/core |
| packages/cli | mastra | @mastra/deployer @mastra/loggers @mastra/core |
| packages/playground-ui | @mastra/playground-ui | @mastra/ai-sdk @mastra/client-js @mastra/core @mastra/memory @mastra/react |
| packages/editor | @mastra/editor | @mastra/memory @mastra/schema-compat @mastra/core @mastra/mcp |
| packages/mcp | @mastra/mcp | @mastra/core |
| packages/rag | @mastra/rag | @mastra/core |
| observability/mastra | @mastra/observability | @mastra/core |
| observability/otel-exporter | @mastra/otel-exporter | @mastra/observability @mastra/core |
| observability/otel-bridge | @mastra/otel-bridge | @mastra/observability @mastra/otel-exporter @mastra/core |
| workflows/inngest | @mastra/inngest | @mastra/core |
| stores/libsql | @mastra/libsql | @mastra/core |
| stores/pg | @mastra/pg | @mastra/core |
| deployers/cloudflare | @mastra/deployer-cloudflare | @mastra/deployer @mastra/core |
| server-adapters/hono | @mastra/hono | @mastra/server @mastra/core |

## M4 — Size of `@mastra/core` source (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

```sh
cd packages/core/src
find . -name '*.ts' -not -name '*.test.ts' -not -name '*.test-d.ts' -not -path '*/__tests__/*' | xargs cat | wc -l
ls -d */ | wc -l
```

```
  332972
      61
```

About 333k non-test TypeScript lines in 61 top-level directories (agent, loop, workflows, evals, datasets, storage, workspace, processors, a2a, mcp, observability, …). VoltAgent's `packages/core/src`, measured the same way but excluding `*.spec.ts`, is 78,040 lines.

## M5 — Mastra claims re-checked at the latest release tag `@mastra/core@1.78.0` (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

The pin is a pre-release (`packages/core/package.json` version `1.79.0-alpha.10`), so §8.1 requires shipped-behaviour claims to be checked at the release tag.

```sh
T='@mastra/core@1.78.0'
git show "$T:<path>" | grep -cF -- '<pattern>'    # one call per row below
```

| Path | Pattern | Count at tag |
|---|---|---|
| packages/core/src/storage/run-fencing.ts | `RunFenceConflictError extends` | 1 |
| packages/core/src/evals/not-scorable.ts | `mastra.evals.notScorable` | 1 |
| packages/core/src/storage/types.ts | `export interface ExperimentGrouping` | 1 |
| packages/core/src/workspace/sandbox/local-sandbox.ts | `'none': No sandboxing` | 1 |
| packages/core/src/datasets/experiment/analytics/compare.ts | `const delta = statsB.avgScore - statsA.avgScore` | 1 |
| packages/core/src/evals/hooks.ts | `hashToUnitInterval(samplingKey)` | 1 |
| packages/core/src/loop/workflows/stream.ts | `deleteWorkflowRunById(runId)` | 1 |
| packages/core/src/tools/validation.ts | `Step 6: Retry with common prompt alias` | 1 |
| packages/core/src/agent/durable/run-recovery.md | `Tools in durable agents should be idempotent` | 1 |
| packages/core/src/loop/loop-builder.ts | `dowhile(this.buildIterationWorkflow()` | 1 |
| packages/core/src/storage/constants.ts | `batchId: { type: 'text'` | 1 |

Satellite packages, checked the same way:

| Tag | Path | Pattern | Result |
|---|---|---|---|
| `@mastra/mcp@2.4.1` | packages/mcp/src/client/types.ts | `MCP_CLIENT_PROTOCOL_VERSION = '2026-07-28'` | present (L26) |
| `@mastra/mcp@2.4.1` | packages/mcp/package.json | `"@modelcontextprotocol/client": "2.2.0"` | present (L42) |
| `@mastra/acp@0.4.2` | agent-sdks/acp/src/connection.ts | `const option = request.options[0];` | present (L64) |
| `@mastra/acp@0.4.2` | agent-sdks/acp/src/types.ts | `Defaults to auto-selecting the first permission option.` | present (L34) |

Latest satellite tags seen locally: `@mastra/mcp@2.4.1`, `@mastra/acp@0.4.2`, `@mastra/claude@0.3.2`, `mastracode@0.47.1`.

## M6 — VoltAgent pin equals its release (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

```sh
cd ~/heniochos-audits/VoltAgent__voltagent
git rev-list -n1 '@voltagent/core@2.11.0'; git rev-parse HEAD
```

Both print `72a46c76b4507e1f98b41d5050a92bd30587eb70`. The pin is the `ci(changesets): version packages (#1424)` commit, so every VoltAgent claim describes shipped `@voltagent/core@2.11.0`.

## M7 — VoltAgent licence fields (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

```sh
ls packages/*/package.json | wc -l                                  # 30
grep -l '"license": *"MIT"' packages/*/package.json | wc -l         # 29
for f in packages/*/package.json; do grep -q '"license": *"MIT"' $f || echo "$f"; done   # packages/e2e/package.json
```

29 of 30 package manifests declare MIT. `packages/e2e` is `"private": true` with no licence field. The root `LICENCE` file is MIT.

## M8 — Statistical-method search in Mastra experiments and evals (run inside the session window 2026-10-20T21:36:39Z–21:51:14Z; per-command stamp not captured)

```sh
cd ~/heniochos-audits/mastra-ai__mastra/packages
grep -rniE "p-?value|bootstrap|permutation|confidence interval|wilcoxon|t-test|stddev|variance|holm|bonferroni" \
  --include=*.ts core/src/datasets core/src/evals evals/src | grep -v "\.test\."
```

The only hits are two unrelated `perStepValue` matches in `core/src/datasets/experiment/executor.ts` (the `p-?value` alternative matching "perStepValue") and a tone scorer's sentiment variance in `evals/src/scorers/code/tone/index.ts`. There are no inferential statistics in the experiment comparison path.

## M9 — Discovery forge probes (OL-013; 2026-10-20T21:47:40Z; evidence class official-docs, self-descriptions vendor-claim)

```sh
for r in vercel/resumable-stream NangoHQ/integration-templates Arize-ai/openinference laverdet/isolated-vm apple/container inngest/inngest-js; do
  sha=$(git ls-remote https://github.com/$r HEAD | cut -f1)
  lic=$(gh api repos/$r --jq '[.license.spdx_id, .archived, .description] | @tsv'); echo "$r | $sha | $lic"; done
npm view inngest license version; npm view resumable-stream license version     # 2026-10-20T21:47:49Z
```

| Repo | HEAD at probe | Forge licence | Archived | Self-description (vendor-claim) |
|---|---|---|---|---|
| vercel/resumable-stream | 770cdeb4b6e4b3838b294b0565591f3d75930897 | MIT | false | Stream resumption for web streams |
| NangoHQ/integration-templates | 40b2e8c6531c4f034da02cc2fb24905b9c751f7d | NOASSERTION | false | Integration templates to jump start your integrations |
| Arize-ai/openinference | ca3ed46053701c1af48d857864523915ce6bf637 | Apache-2.0 | false | OpenTelemetry Instrumentation for AI Observability |
| laverdet/isolated-vm | 6f9fa6cf22dbe55f56d1a788b4e82065542ac50f | ISC | false | Secure & isolated JS environments for nodejs |
| apple/container | ca4884f8f3a13b62c90ea2fb3834f214d61fb91c | Apache-2.0 | false | A tool for creating and running Linux containers using lightweight virtual machines on a Mac |
| inngest/inngest-js | 967d6564036604ce879da92a294467a62a45d963 | GPL-3.0 | false | The developer platform for easily building reliable workflows … |

npm registry: `inngest` 4.25.0 declares `Apache-2.0` (the forge reports GPL-3.0 for the repo); `resumable-stream` 2.2.13 declares `ISC` (the forge reports MIT). Both mismatches go to L3.

## M10 — Mastra manifests without a `license` field (recovery worker, 2026-10-20T22:08:02Z; corrects the licence map §4 wording)

```sh
cd ~/heniochos-audits/mastra-ai__mastra
git ls-files '*package.json' | while read f; do node -e "const p=require('./$f'); console.log((p.private?'private':'public')+'\t'+(p.license||'NONE'))"; done | sort | uniq -c
git ls-files '*package.json' | grep -E '^(packages|stores|observability|workflows|deployers|server-adapters|voice|auth|pubsub|client-sdks|agent-sdks|integrations|browser|channels|code-mode|embedders|signals|workspaces|mastracode)/[^/]+/package.json$' \
  | while read f; do node -e "const p=require('./$f'); if(!p.private && !p.license) console.log('$f')"; done
```

| Visibility | Licence field | Count |
|---|---|---|
| not private | Apache-2.0 | 174 |
| not private | ISC | 4 |
| not private | none | 28 |
| private | Apache-2.0 | 40 |
| private | none | 51 |
| private | ISC | 2 |
| private | UNLICENSED | 1 |

Not-private first-level package directories with no `license` field (12): `packages/editor`, `pubsub/google-cloud-pubsub`, `pubsub/redis-streams`, `pubsub/valkey-streams`, `stores/cloudflare-d1`, `stores/couchbase`, `stores/dynamodb`, `stores/elasticsearch`, `stores/lance`, `stores/mongodb`, `stores/opensearch`, `workflows/inngest`. The other "none" rows are examples, templates and fixtures. These packages fall under the root `LICENSE.md` rule (Apache-2.0 outside `ee/`), but their manifests do not say so. M2's `grep` counted lines, not manifests, so it could not show this gap.

## M11 — Discovery re-probe by the recovery worker (2026-10-20T22:21:37Z; evidence class official-docs)

```sh
for r in vercel/resumable-stream laverdet/isolated-vm apple/container inngest/inngest-js; do git ls-remote https://github.com/$r HEAD | cut -f1; done
gh api repos/inngest/inngest-js --jq '[.license.spdx_id, .archived] | @tsv'
```

| Repo | HEAD at re-probe | Same as M9? |
|---|---|---|
| vercel/resumable-stream | 770cdeb4b6e4b3838b294b0565591f3d75930897 | yes |
| laverdet/isolated-vm | 6f9fa6cf22dbe55f56d1a788b4e82065542ac50f | yes |
| apple/container | ca4884f8f3a13b62c90ea2fb3834f214d61fb91c | yes |
| inngest/inngest-js | 0039df55fd8753044bed5cc4429e63ed4e3a694f | no: HEAD moved after M9 (967d6564…). Forge licence still GPL-3.0, not archived |

Where each lead was found at the Mastra pin (`git grep -l`): `code-mode/isolated-vm/package.json` (isolated-vm), `docs/src/content/en/integrations/sandboxes/apple-container.mdx` and the `workspaces/apple-container` directory (apple/container), and `observability/arize/package.json` (`@arizeai/openinference*`). Mastra's `workspaces/` directory also lists these sandbox and filesystem providers, which were not probed: agentcore, agentfs, archil, azure, blaxel, cloudflare-sandbox, daytona, docker, e2b, e2b-desktop, files-sdk, gcs, google-drive, mesa, modal, platform-workspace, railway, s3, sprites, vercel.

## M12 — M5 re-run by the recovery worker, plus additional release-tag checks (2026-10-20T22:26:09Z)

All 11 M5 rows at `@mastra/core@1.78.0`, and the two `@mastra/mcp@2.4.1` / `@mastra/acp@0.4.2` rows tested (`MCP_CLIENT_PROTOCOL_VERSION = '2026-07-28'`, `const option = request.options[0];`), returned a count of 1. The M5 result is confirmed.

Additional checks (same method, `git show <tag>:<path> | grep -cF -- '<pattern>'`):

| Tag | Path | Pattern | Count |
|---|---|---|---|
| `@mastra/core@1.78.0` | packages/core/src/workspace/sandbox/native-sandbox/types.ts | `allowNetwork` | 1 |
| `@mastra/core@1.78.0` | packages/core/src/a2a/compat/v1.ts | `'A2A-Version': '1.0'` | 1 |
| `@mastra/core@1.78.0` | packages/core/src/storage/types.ts | `experimentSetId` | 7 |
| `@mastra/server@1.78.0` | packages/server/src/server/handlers/a2a.ts | `export type A2AProtocolVersion = '0.3' \| '1.0'` | 1 |
| `@mastra/server@1.78.0` | packages/server/src/server/handlers/a2a.ts | `if (!version \|\| version === '0.3')` | 1 |

Note: `git tag -l | sort -V` lists `@mastra/server@2.0.4` as the "highest" server tag, but it dates from 2025-05-13 (an old version line). The newest server tag by creation date is `@mastra/server@1.78.0`.
