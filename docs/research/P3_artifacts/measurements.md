# P3 — local measurements and forge probes

Unit P3 (P3 worker, wave 1). Evidence class `local-measurement` unless marked otherwise. Every command ran read-only against the shared clones at the A2 pins:

- `~/heniochos-audits/earendil-works__pi` at earendil-works/pi@22dc6c26f3c530e11b8cc40443ecdce2b3c84116 (baseline commit object earendil-works/pi@588915ec71714688cee8b7153339e8bdebb3e82e in the same clone)
- `~/heniochos-audits/openclaw__openclaw` at openclaw/openclaw@0f46faecf63c927841e84177f09527f27ced5f51

Host: macOS (darwin), git partial clones. Nothing was built, installed or run. No paid calls. Stamps come from the WIP heartbeats bracketing each command (read window 2026-10-20T23:21:11Z–2026-10-20T23:31:34Z).

## M1 — pi package graph at the pin (F1, §2.1)

```sh
cd ~/heniochos-audits/earendil-works__pi
for p in packages/*/; do node -p "require('./$p/package.json').name+'@'+require('./$p/package.json').version"; done
wc -l packages/agent/src/*.ts
git ls-tree --name-only 588915ec7171 packages/
```

Result: 11 packages at 1.3.0 (`chord`, `pi-agent-core`, `pi-ai`, `pi-codemode`, `pi-coding-agent`, `pi-durable`, `pi-env`, `pi-evals`, `pi-mcp`, `pi-telemetry`, `pi-tui`). `packages/agent/src/*.ts` totals 2,519 lines. The baseline `packages/` holds `agent ai client coding-agent evals protocol server storage tui`.

## M2 — pi release against the pin (Pins)

```sh
git describe --tags                                  # v1.3.0-59-g22dc6c26
git diff --stat v1.3.0 HEAD -- packages/agent/src packages/mcp/src \
  packages/coding-agent/src/core/session-manager.ts packages/coding-agent/src/core/agent-session.ts
git show v1.3.0:packages/durable/src/harness/agent.ts | grep -n -iE 'restart'   # no output
git log --oneline -3 v1.3.0..HEAD -- packages/durable/src/harness/agent.ts       # a30c2a81, 440a5fcd
```

Result: no diff in agent-core, mcp, session-manager or agent-session. The pi-durable crash-loop guard landed after v1.3.0.

## M3 — pi absence checks (F3, F8, F12, F14)

```sh
grep -n -E 'maxTurns|maxSteps|budget' packages/agent/src/agent-loop.ts                 # no match
grep -n fsync packages/coding-agent/src/core/session-manager.ts                        # no match
grep -rli telemetry packages/agent/src | wc -l                                         # 0
git grep -c -iE 'agentclientprotocol|agent client protocol' -- packages | wc -l        # 0
```

## M4 — OpenClaw dependency on pi (F17)

```sh
cd ~/heniochos-audits/openclaw__openclaw
grep -rho --include=package.json '"@earendil-works/[a-z-]*": *"[^"]*"' . | grep -v node_modules | sort | uniq -c
```

Result: `1 "@earendil-works/pi-tui": "1.1.0"` (root `package.json` L2341). No other pi package appears.

## M5 — OpenClaw release-note lines tracking pi (F18)

```sh
grep -h -iE 'pi-(agent-core|coding-agent|ai)\b|@mariozechner/pi|embedded pi|pi sdk|pi 0\.[0-9]+' CHANGELOG/*.md | wc -l   # 39
grep -l  -iE 'pi-(agent-core|coding-agent|ai)\b|@mariozechner/pi|embedded pi|pi sdk|pi 0\.[0-9]+' CHANGELOG/*.md | wc -l   # 22
ls CHANGELOG | wc -l                                                                                                       # 133
```

The files run from `2026.1.9.md` to `2026.5.22.md`. The pattern is a heuristic: it may include incidental matches and miss lines that name pi differently. Treat 39/22 as an order of magnitude.

## M6 — OpenClaw publish status and size (F33, §3.1)

```sh
for p in packages/*/; do [ -f "$p/package.json" ] && node -p "const j=require('./$p/package.json'); (j.private?'private':'PUBLIC')+'\t'+j.name+'@'+j.version"; done | sort
git ls-files 'src/*.ts' | grep -v test | wc -l      # 13385
ls extensions | wc -l                               # 185
```

Result: PUBLIC `@openclaw/ai@2026.10.5`, `@openclaw/gateway-client@2026.10.5`, `@openclaw/gateway-protocol@2026.10.5`; 21 others `0.0.0-private`, including `@openclaw/agent-core`, `plugin-sdk`, `sdk`, `acp-core` and `worker-runtime`.

## M7 — OpenClaw constants at the pin and at release v2026.10.5 (Pins, F22, F25–F28)

```sh
git merge-base --is-ancestor v2026.10.5 HEAD || echo not-ancestor        # not-ancestor
git show v2026.10.5:src/agents/sandbox/config.ts | grep -n -E '"off"|network \?\? "none"|workspaceAccess \?\?'
git show v2026.10.5:src/agents/timeout.ts | grep -n 'DEFAULT_AGENT_TIMEOUT_SECONDS ='
git show v2026.10.5:src/audit/audit-event-store.ts | grep -n -E 'RETENTION_MS =|MAX_ROWS ='
git show v2026.10.5:packages/gateway-protocol/src/version.ts | grep -n 'PROTOCOL_VERSION = '
git show v2026.10.5:src/config/agent-limits.ts | grep -n -E 'MAX_(CONCURRENT|SPAWN_DEPTH|CHILDREN_PER_AGENT) ='
```

Result: the same values as the pin (`mode … "off"`, `network … "none"`, `workspaceAccess … "none"`; 48 h; 30 days and 100,000 rows; protocol 4/4/3/3; subagents 8/5/5).

## M8 — OpenClaw cost-ceiling search (F28)

```sh
git grep -n -E 'maxCost(Usd)?|costLimit|budgetUsd|spendLimit|maxCostUsd|costCeiling' -- 'src/**/*.ts' | grep -v test
```

Result: 11 hits. Ten are byte-size `maxCost` in `src/gateway/server-methods/chat-history-response-page.ts`, and one is generated channel config metadata. None is a run token or monetary ceiling.

## M9 — Forge probes for discovery (§6; official-docs class; single-point stamps)

```sh
gh api repos/<repo> --jq '[.full_name,.license.spdx_id,.default_branch,.archived,.description]'   # 2026-10-20T23:30:19Z
gh api repos/<repo>/commits/HEAD --jq .sha                                                       # 2026-10-20T23:30:25Z
gh api "repos/can1357/oh-my-pi/contents/README.md?ref=d24971e3fc35fbe69f451c6a8a20cfe7f540a66f" --jq .content | base64 -d   # 2026-10-20T23:30:31Z
```

Results are in `discovered-projects.csv`.
