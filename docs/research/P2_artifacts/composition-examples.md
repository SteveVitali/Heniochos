# P2 artifact — composition examples (DeepSeek Harness on Cordis)

Pins: `deepseek-ai/deepseek-harness@687f282e8625` (DSH), `cordiverse/cordis@df4431eb4308` (Cordis). Every example points at the pinned rows or code it illustrates. Blocks marked *illustrative* are P2's own sketches, written to explain the mechanism. They are neither copied code nor proposed Heniochos code.

## E1 — A running `dsh` is a layered plugin tree

DSH composes a profile from ordered layers over an empty entry list: the profile's bundles in order, the profile's `cordis.patch.yml`, the home patch, then `--patch` overlays. A patch addresses a row by `id` and replaces its whole `config`, or inserts rows (`deepseek-ai/deepseek-harness@687f282e8625:docs/architecture.md#L15-L25`). The shared first layer is one `insert` of 96 rows (`packages/bundle/base/cordis.patch.yml#L15-L529` in the same repo; count by `grep -c '^    - id:'`, recovery re-count 2026-10-20). The bundle's own header states that row order carries no load semantics because activation is driven by service availability (`#L12-L13`), which is Cordis's reactive-dependency model at work.

*Illustrative:* a user who wants read-only sessions and no web tools would add a profile patch such as:

```yaml
# illustrative profile cordis.patch.yml (P2 sketch)
- id: sandbox-policy            # row defined in base, L243-L247
  config: { mode: read-only, workspaceRoot: /work/repo }
- id: tool-web                  # row defined in base, L486-L490
  disabled: true
```

Because a patch replaces the targeted row's whole `config` (base header, L6-L10), the first override must restate `workspaceRoot`. Mode-specific values therefore live in mode bundles, not in base.

## E2 — The agent spine is itself a swappable plugin

`dsh-agent` (the `Agent` interface and registry) and `dsh-agent-loop` (the default driver) are separate plugins. Extension plugins depend on Service Definitions, never on the concrete loop (`packages/README.md#L98`). The base bundle mounts the loop as an ordinary row with `agents: []` (`packages/bundle/base/cordis.patch.yml#L509-L514`). A replacement loop is a different `name:` on the same row id.

## E3 — Durability as a policy plugin, not a loop change

`dsh-session-checkpoint-policy` joins three waterfalls and flushes the session log before the model adapter or the tool body runs (`packages/session/session-checkpoint-policy/src/index.ts#L58-L83`):

| Waterfall | When it flushes | Failure mode |
|---|---|---|
| `llm/stream` | before the first chunk is requested | adapter not invoked |
| `tools/execute` (top-level calls only) | before the tool body | tool body not invoked; an aborted call returns a canonical error result |
| `agent/pre-step` | before each request, persisting the previous step's results | step does not start |

The loop does not await a flush at turn boundaries. The `turn/end` JSDoc assigns per-request durability to this plugin (`packages/core/session/src/types.ts#L290-L298`). Removing the row removes checkpoint-before-side-effect without touching the loop. This is both the strength (one-row opt-out) and the risk (durability is a composition property, not a kernel invariant) of the all-plugin model.

## E4 — Subagents behind one provider registry

The base bundle mounts two in-process providers, `spawn` (a fresh child) and `fork` (seeded from the parent's history), plus two `dsh-tool-subagent` rows that expose them as `subagent` and `subagent_fork` (`packages/bundle/base/cordis.patch.yml#L359-L395`). The Claude Code and Codex providers are installable bundles that register further providers on `ctx.subagents` and add global tools (`packages/subagent/README.md#L27-L35`; `packages/subagent/subagent-claude-code/README.md#L30-L36`).

*Illustrative:* the delegation call path for a Claude Code child.

```text
model -> tool subagent_claude_code (global tool from the bundle layer)
      -> ctx.subagents provider "claude-code"
      -> @anthropic-ai/claude-agent-sdk query({ cwd, env: scrubbed + explicit, permissionMode,
                                                persistSession: false, canUseTool: deny })
      -> pinned platform runtime child process (never the host `claude` on PATH)
      <- final answer text only (no reasoning, tool traffic, usage or diffs)
```

Sources: `packages/subagent/subagent-claude-code/src/run.ts#L316-L350` and `#L351-L374`; README `#L12`.

## E5 — Ralph is a workflow script, and workflows are PTC scripts

`tool-ralph` builds a JavaScript workflow script and runs it through the workflow engine. The loop is `for (round = 1..maxRounds)`, with one `agent(prompt, { schema })` call per round and only the validated report crossing rounds (`packages/experimental/tool-ralph/src/index.ts#L149-L174`). The workflow engine runs scripts in a fresh Node process under the calling session's file sandbox policy, with `agent()`, `parallel()`, `pipeline()`, `phase()` and `log()` hooks, and serves Ralph through the same provider. Runs have no overall elapsed deadline (`packages/workflow/workflow-ptc/README.md#L12`).

Composition chain (each arrow is a Cordis service dependency; `tool-ralph` injects `tools`, `workflowEngine`, `subagents` and `systemPrompt` per `packages/experimental/tool-ralph/src/index.ts#L18`, and `workflow-ptc` injects `subagents`, `ptcRuntime`, `sandboxPolicy` and `workingDirectory` per `packages/workflow/workflow-ptc/src/index.ts#L104`):

```text
tool-ralph -> ctx.workflowEngine (workflow-ptc) -> ctx.ptcRuntime (ptc-runtime-node, sandboxed per call)
                                                  -> ctx.subagents provider (config subagentProvider, default "spawn")
                                                     -> ctx.agents / dsh-agent-loop child session (logged like any session; persistence path not traced)
```

The scenario snapshot inserts Ralph over the headless composition with `subagentProvider: spawn` and `maxRounds: 64` (`snapshots/session/ralph-loop/cordis.yml#L1-L7`).

## E6 — Cordis provider and dependent teardown (upstream rc.11 semantics)

*Illustrative:* plugin A provides service `db`; plugin B declares `inject: ['db']`.

```text
load:   A ACTIVE -> notify('db') -> B target satisfied -> B LOADING -> B ACTIVE
unload: A disposed -> A leaves ACTIVE -> notify -> B UNLOADING (A's effects still in place)
        -> B's top-level disposers start in reverse order and run concurrently
        -> B releases A -> A's top-level disposers start in reverse order and run concurrently -> A INACTIVE
```

Upstream code: `cordiverse/cordis@df4431eb4308:packages/core/src/fiber.ts#L445-L470` (the drain is at L449-L451; `Promise.all` over `this._disposables.clear()` at L453-L463). `clear()` returns the list reversed (`packages/core/src/utils.ts#L27-L31`). Inverses *inside* one `ctx.effect` are sequential LIFO (`packages/core/src/fiber.ts#L279-L292`). The test `packages/core/tests/service-dispose.spec.ts#L214-L236` asserts concurrent sibling cleanup.

*Recovery correction (2026-10-20):* the first draft of this example said "B's effects run LIFO" and "A's effects run LIFO". That matches the paper's wording (p. 62) but not the code and tests at the pin. See the note's F23. DSH's vendored core (4.0.0-rc.7 plus local patches) has no dependent drain in `_unload` (`deepseek-ai/deepseek-harness@687f282e8625:vendor/cordis/src/fiber.ts#L675-L696`). DSH's own upgrade plan lists dependent-before-provider teardown as required evidence for its Core upgrade (`vendor/cordis-rc11-upgrade-plan.md#L42`). See the note's F21 and F23.

## E7 — Conditional composition by evaluated config

Base rows use `!!js` expressions for `disabled` and `config`, for example `disabled: !!js "!ctx.get('profileContext')"` (`packages/bundle/base/cordis.patch.yml#L20-L31`) and `mode: !!js process.env.DSH_PERMISSION_MODE ?? 'workspace-write'` (`#L243-L247`). The loader evaluates them with `new Function` + `with (ctx)` + `eval` (`vendor/loader/src/config/utils.ts#L3-L9`). Any layer that can write a patch file, including an installed bundle's patch, can therefore execute code at composition time. See the note's F14.
