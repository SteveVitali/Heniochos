# @heniochos/tools

The tools part holds every tool a run can call and what one model sees of them at one step, and the built-in coding tools. It imports `@heniochos/contracts` only, so a hand-rolled loop can use the registry and the surface compiler with no kernel and no `compose`.

This is the C0 registry and surface compiler (T54; ADR-201 and ADR-202):

- **The registry.** `createToolRegistry` takes each provider's listed definitions and returns one snapshot. Built-in, package, MCP-imported, provider-executed and host-authored tools are each a `ToolDefinition`, with a model-facing core, an effect spec, capability requirements, execution, output, cost, observability and validation metadata, knobs, tier and provenance. A duplicate id is refused with both providers named, never last-writer-wins. The snapshot's digest covers every structural field and no function body.
- **Effect classes.** Each tool declares exactly one class of `heniochos/effect-class@1`, and `classifyCall` records each call's class with that vocabulary. A per-call classifier may only lower the class. A throwing classifier, an unknown answer or a higher one yields the declared class, with a warning. A first-party tool without an effect spec is refused. A foreign tool with no admitted mapping, MCP or provider-executed, and a package tool with no admission record, is `irreversible`, and an MCP tool needs an unadmitted `mcp.call` on itself. `consumerClass` reads an unknown recorded class as `irreversible`. `effectClassToolset` keeps the tools at or below a class; T64's minimal read-only and plan mode filters with it.
- **Capability requirements.** `requirementsFor` runs a tool's pure requirement function over its validated arguments. It returns a sorted list of `capability@2` requirements, empty only for a `pure` tool, or a typed refusal, and never throws. `fsRead`, `fsWrite`, `netFetch` and `mcpCall` state scopes in `authority`'s normal form, and testkit's `CAPABILITY_VECTORS` hold the two parts to one reading.
- **The surface.** `compileSurface` is pure. It takes the registry snapshot, the directive's toolset, the profile rules (none at C0), the model capability record, the exposure knob and the hydration state, and returns byte-stable declarations, a name map, the strict state per tool and a digest. Names are mangled to `[A-Za-z0-9_-]{1,64}`, and a collision is refused, never renamed. An MCP tool is named by its configured server id, never by the server's own name. Strict is requested where the record says strict schemas are supported and the schema is in the part's conservative strict subset; otherwise the tool is recorded `unrepresentable` and sent non-strict. `checkStrictEcho` compares the surface with the call's recorded strict mode and warns on a downgrade.
- **Records.** `recordSurface` gives `tools.surface.recorded` for the step's pre-dispatch group whenever the surface differs from the last recorded one, with the declarations stored as a structural artifact, so `lastSurface` and `readSurfaceArtifact` reproduce the declared set on replay. `callRejectedDraft`, `mcpConnectedDraft` and `mcpRefusedDraft` build the other three C0 kinds.
- **Knobs and the lint.** `TOOLS_KNOBS` declares `strict` and `exposure`, each with a reader and an effect test. `lintToolSchema` warns when a `oneOf` branch holds type constraints and recommends root-level `properties`.

The call pipeline (T68; ADR-235 to ADR-237) runs every proposed call, model-issued or tool-initiated, through the same stages:

- **Intake.** `intake` takes a step's calls in source order: the truncation check (a `max_tokens` step is `truncated_arguments`), name resolution, parse, validation against the canonical JSON Schema 2020-12, schema-guided repair only after a failure, and the strict re-validation, whatever the provider's strict mode did. A call that validates keeps its arguments unchanged. `REPAIR_RULES` are named and versioned (`heniochos/repair-rules@1`), and each is removable: a call runs a rule only when its run and its tool both enable it. A rule applies only where the schema admits one reading, and an ambiguous repair keeps the original value. Name repair resolves a case-folded name, a dropped MCP prefix or a declared alias only when exactly one tool matches; otherwise the call is `unknown_tool` with up to five nearest names. Model repair is opt-in: one `validation`-purpose model call through an injected seam. Every applied rule is recorded on the call with the model id, and `countRepairs` counts them per profile.
- **Rejections and outcomes.** A rejected call carries its typed code, at most five JSON-pointer errors with expected and received kinds, and the text answered on its own provider call id; `rejectedDraft` records it as `tools.call.rejected`. `dispatch` never hands a rejection to the decision point, the gate or the executor. Every other call is decided at execution, per call, and yields exactly one `CallOutcome` from the closed set, with model-visible text that names its class. A tool declares `execution.onTimeout` (`error_as_result`, the default, or `fail_run`).
- **The approval preview.** Requirements, the effect class and the preview come from the arguments as repaired, after the strict stage. The preview shows them in full, and no tool metadata adds authority. An `ask` is an escalation for that one call, recorded `allowed-once`, `rejected`, `cancelled` or `unavailable`. `intakeNested` runs a tool-initiated call through the same stages with its parent's call id, refused past `NESTING_LIMIT` (5).
- **Final outputs.** `createOutputCheck` is the kernel's `OutputCheck` shape. It types a native or `submit` final output through the same stages under the execution envelope's repair bound, and an output cut by `max_tokens` is `truncated`, never repaired or accepted.
- **Concurrency.** A tool's `execution.concurrency` classifier is never model-visible. With none, or one that throws, a call is `exclusive`. `planBatches` keeps conflicting keys apart and each batch within `maxParallelCalls`, and a wait hint only splits a batch. `runBatches` reports in source order, and `startsEarly` lets only a `shared` streamed call start before its stream ends.

The C0 built-in coding tools (T69; ADR-238 and ADR-239) are one first-party provider, `codingTools({ root, fence, environment?, output?, submit? }, { spill })`:

- **The set.** `read`, `write`, `edit`, `glob`, `grep`, `shell` and, when the task declares a final-output schema, `submit` (`BUILTIN_TOOLS`). Every file and command tool runs through the call's own `ExecHandle` under the default-on sandbox, so no built-in reads or writes the host filesystem, spawns a process or opens a connection from the harness process. `run(call, { exec, authorization, signal })` runs one permitted call, and `executor(exec)` is T68's executor over one handle.
- **Edits.** `edit` is exact and unique-match, with `replace_all`, and its edits are atomic: any failure writes nothing, and its message is specific (the closest region, or the match count). No edit takes a line number. Each mutation records its pre-image and post-image digests (`sha256`). `prepare` returns that pair before a call runs, for the gate's precondition. Under a recorded pair, a re-execution over the post-image is `alreadyApplied`, and a file that changed underneath is `precondition_failed`. `write` takes `expectPreimage`, a digest or `absent`.
- **`shell`.** One command per call. An `argv` runs with no shell, and a `command` runs under `/bin/sh -c` inside the sandbox. The child gets the configured environment allowlist and nothing else, so a workspace `.env` is never a credential source. The stop is hard at the clamped timeout (120 s by default, 30 minutes at most), and the exit code is data. `classifyShell` lowers a call to `observe` only for an `argv` form of `READONLY_COMMAND_FORMS`, the list `heniochos/preset/readonly-commands@1` also reads, with `find`'s `-exec` and `-delete` excluded. Every other call is `irreversible`. A `command` call states `/bin/sh` with opaque commands, which `coding@1` permits and `read-only@1` denies.
- **Search.** `glob` and `grep` run ripgrep inside the sandbox, respecting `.gitignore` unless `ignored` is set, and cap their listings at 200 files and 2,000 lines (`SEARCH_CAPS`). A sandbox without `rg` answers `provider_unavailable`.
- **The output budget.** Output over a tool's model-visible budget (`DEFAULT_OUTPUT_BUDGET`: 30,000 characters or 2,000 lines) is stored once through the `SpillSeam`. The model sees its head and tail around one line that names the handle and the full size. Binary and media output is always stored by reference. `out:<n>` ordinals come from the seam, one more than the lineage's maximum folded from the ledger, and each binding settles with its call. `read` with a `handle` pages the stored blob under the same budget, after a resume or a compaction alike. `CODING_KNOBS` declares the budget and the environment allowlist.
- **Timeouts and the stop kind.** A model-supplied timeout is clamped to the tool's maximum. The stop kind comes from the tool's `execution.placement` (`stopKindOf`): `sandboxed-exec` and `isolate` are hard, and every other placement is cooperative. A tool's own claim of a stop is ignored. An unacknowledged cooperative stop above `observe` settles the call `unknown`, and it is never dispatched again (`timeoutOutcome`).

The conformance kit is `test/kit.ts`. S2 runs the smallest adopter below over testkit's bare loop and its fake `ExecHandle`, with no kernel and no `compose`. S3 runs T54's, T68's and these cases, and S4 shows that the root, the fence, the environment allowlist and the output budget each take effect. The adopter, as the kit runs it:

```ts
// The tools part's smallest adopter: the C0 built-ins as a hand-rolled loop's tools, over the loop's own
// ExecHandle, with no kernel and no compose. The kit's S2 runs it on testkit's bare loop, and the docs
// page shows this file as it is.
import type { JsonObject } from "@heniochos/contracts";
import type { KitAdoption, LoopSeams, LoopTool } from "@heniochos/testkit";
import { BUILTIN_TOOLS, codingTools, createToolRegistry, requirementsFor } from "@heniochos/tools";
import { ENV, FENCE, ROOT, memorySpill } from "./coding-support.js";

export function adopt(seams: LoopSeams): KitAdoption {
  const coding = codingTools(
    { root: ROOT, fence: FENCE, environment: ENV },
    { spill: memorySpill().seam },
  );
  const registry = createToolRegistry([coding.source]);
  if (!registry.ok) {
    throw new Error(`the built-ins were refused: ${registry.error.reason}`);
  }
  const tool = (id: string): LoopTool => {
    const t = registry.value.tools.find((x) => x.definition.id === id);
    if (!t) {
      throw new Error(`${id} is not a built-in`);
    }
    return {
      description: t.definition.model.description,
      // The loop asks its decision point about one requirement per call.
      requires(args: JsonObject) {
        const r = requirementsFor(t, args);
        if (!r.ok || r.value[0] === undefined) {
          throw new Error(`${id}: ${r.ok ? "no requirement" : r.error.reason}`);
        }
        return r.value[0];
      },
      async run(args, authorization) {
        const out = await coding.run({ tool: id, args }, { exec: seams.exec, authorization });
        return out.kind === "result" ? out.content : `${id}: ${out.kind}`;
      },
    };
  };
  const tools = Object.fromEntries(
    BUILTIN_TOOLS.flatMap((id) => (id === "submit" ? [] : [[id, tool(id)]])),
  );
  // The loop's fixture model calls `exec` with an argv: here that is the built-in `shell`.
  return { tools: { ...tools, exec: tool("shell") } };
}
```

The MCP client is T82's.
