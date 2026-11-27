// The tools-mcp kit's S2 adopter (T82c; ADR-274): a hand-rolled loop's tools part with its MCP
// client, on testkit's bare loop, with no kernel and no compose. The built-ins run over the loop's own
// ExecHandle, as T69's adopter runs them: the fixture model's `exec` is the built-in `shell`. During
// the run, on the first model request, the adopter connects the in-memory server, lists its one tool,
// compiles a surface holding it with the built-ins, and makes one call to it through intake and
// `dispatch`. Its own decision port decides that call (the loop's permits `exec` only), and the
// connection's `execute` runs it. The run ends `completed` even after a denied call, so `onEnd`
// fails the adoption unless the call's outcome is `ok` with the server's answer.
import type { JsonObject } from "@heniochos/contracts";
import type { DecisionContext, DecisionPoint } from "@heniochos/contracts/authority";
import {
  type KitAdoption,
  type LoopSeams,
  type LoopTool,
  createFakeDecisionPoint,
} from "@heniochos/testkit";
import {
  type CallRecord,
  type DispatchSeams,
  type PreparedCall,
  type SpillSeam,
  type ToolSource,
  codingTools,
  compileSurface,
  createToolRegistry,
  dispatch,
  intake,
  requirementsFor,
} from "@heniochos/tools";
import type { McpConnection, McpPlacement } from "@heniochos/tools-mcp";
import { CONFIG, construct, kitDeps } from "./construct.js";
import { CAPS, memoryServer } from "./memory.js";

/** The in-memory server's one tool, as it lists it. */
export const ECHO = {
  name: "echo",
  description: "echoes its arguments",
  inputSchema: { type: "object", properties: { q: { type: "string" } } },
};
const ARGS = { q: "hello" };
/** The decision context the adopter's own port is asked under: fictitious ids. */
const CONTEXT = {
  run: { scope: { deployment: "kit", tenant: "kit", store: "kit", storeEpoch: 0 }, run: "run-mcp" },
  principal: "principal-1",
  generation: { storeEpoch: 0, session: 1, placement: 1, principalPolicy: 1, grants: 1 },
  residency: "unattended",
  approverEligibility: "unattended-deny",
  evaluatedAt: "1970-01-01T00:00:00.000Z",
  taintFacts: [],
} as unknown as DecisionContext;
/** The built-ins' output is short, so nothing spills; a spill would be a fault. */
const NO_SPILL: SpillSeam = {
  store: () => Promise.reject(new Error("the adopter spills nothing")),
  bind: () => Promise.reject(new Error("the adopter spills nothing")),
  read: () => Promise.reject(new Error("the adopter spills nothing")),
};

/** The adopter's own decision port: `mcp.call` on its one tool only, every other effect denied. */
export function ownPort(server: string, tool: string): Pick<DecisionPoint, "decide"> {
  const permits = createFakeDecisionPoint({ permit: ["mcp.call"] });
  const denies = createFakeDecisionPoint({ permit: [] });
  return {
    decide: (effect, context, options) => {
      const isItsTool = effect.requirements.every((r) => {
        const scope = r.scope as { server?: unknown; tool?: unknown };
        return r.kind === "mcp.call" && scope.server === server && scope.tool === tool;
      });
      return (isItsTool ? permits : denies).decide(effect, context, options);
    },
  };
}

/** One proposed call to a connection's tool: the tool, its arguments and the surface's other sources. */
export interface CallPlan {
  readonly name: string;
  readonly args: JsonObject;
  /** Other registry sources on the same surface, such as the built-ins. */
  readonly sources?: readonly ToolSource[];
}
/** How `callThrough` decides and stores its call. */
export interface CallSeams {
  readonly decide: Pick<DecisionPoint, "decide">;
  readonly content: DispatchSeams["content"];
}

/** The call as intake prepares it, over the registry and a compiled surface that holds the tool. */
export async function prepareCall(
  connection: McpConnection,
  plan: CallPlan,
): Promise<PreparedCall> {
  const { name, args } = plan;
  const registry = createToolRegistry([...(plan.sources ?? []), connection.source()]);
  if (!registry.ok) {
    throw new Error(`the registry refused the server's tools: ${registry.error.code}`);
  }
  const request = { registry: registry.value, toolset: "all" as const, profileRules: [] };
  const surface = compileSurface({ ...request, capabilities: CAPS, hydrated: [], config: {} });
  const declared = surface.ok
    ? surface.value.tools.find((t) => t.tool === `mcp:${connection.server}:${name}`)
    : undefined;
  if (!surface.ok || !declared) {
    throw new Error(`the surface does not hold ${name}`);
  }
  const proposed = {
    type: "tool_call" as const,
    call: `mcp-${name}`,
    name: declared.surfaceName,
    argumentsJson: JSON.stringify(args),
    parsed: args,
  };
  const context = { registry: registry.value, surface: surface.value, model: "fake-model" };
  const [prepared] = await intake([proposed], context);
  if (!prepared) {
    throw new Error("intake prepared no call");
  }
  return prepared;
}

/** One call to the connection's tool through the registry, the surface compiler, intake and `dispatch`. */
export async function callThrough(
  connection: McpConnection,
  plan: CallPlan & CallSeams,
): Promise<CallRecord> {
  const { args, decide, content } = plan;
  const prepared = await prepareCall(connection, plan);
  let ordinal = 0;
  return dispatch(prepared, {
    decide,
    context: async () => CONTEXT,
    refs: async () => {
      const ref = await content(args);
      ordinal += 1;
      return {
        effect: { run: CONTEXT.run, ordinal },
        args: ref,
        argsDigest: ref.digest,
        preview: ref,
        mediation: { origin: "native" },
      } as never;
    },
    approve: async () => "cancelled",
    reject: async () => undefined,
    effects: { begin: async () => undefined, settle: async () => undefined },
    execute: connection.execute,
    content,
  });
}

/** What the adopter changes, for the kit test's mutations: the MCP call's decision port, or no call. */
export interface AdopterOptions {
  readonly decide?: (seams: LoopSeams) => Pick<DecisionPoint, "decide">;
  readonly call?: boolean;
}

/** The S2 adoption: the built-ins as the loop's tools, and one MCP call made during the run. */
export function adopt(seams: LoopSeams, options: AdopterOptions = {}): KitAdoption {
  const server = memoryServer({ initialize: "2025-11-25", tools: [ECHO] });
  const { deps, content } = kitDeps(seams, server);
  // The loop fixture's own fence, which its ExecHandle checks.
  const fence = { holder: "holder-1", generation: 1 } as McpPlacement["fence"];
  const environment = { PATH: "/usr/bin:/bin" };
  const coding = codingTools({ root: "/work", fence, environment }, { spill: NO_SPILL });
  const shell = coding.source.tools.find((d) => d.id === "shell");
  const registry = createToolRegistry([coding.source]);
  const builtin = registry.ok
    ? registry.value.tools.find((t) => t.definition.id === "shell")
    : null;
  if (!shell || !builtin) {
    throw new Error("the built-in shell is missing");
  }
  // The loop asks its own decision point about one requirement per call: `exec`, for the shell.
  const exec: LoopTool = {
    description: shell.model.description,
    requires: (args) => {
      const r = requirementsFor(builtin, args);
      if (!r.ok || r.value[0] === undefined) {
        throw new Error("the shell states no requirement");
      }
      return r.value[0];
    },
    run: async (args, authorization) => {
      const out = await coding.run({ tool: "shell", args }, { exec: seams.exec, authorization });
      return out.kind === "result" ? out.content : `shell: ${out.kind}`;
    },
  };
  let connection: McpConnection | undefined;
  let record: CallRecord | undefined;
  return {
    tools: { exec },
    attach: {
      beforeModel: async (request) => {
        if (options.call !== false && connection === undefined) {
          const connected = await construct(CONFIG, deps).connect();
          if (connected.kind !== "connected") {
            throw new Error(`the server was refused: ${connected.refusal.code}`);
          }
          connection = connected;
          const decide = options.decide?.(seams) ?? ownPort(connected.server, ECHO.name);
          const plan = { name: ECHO.name, args: ARGS, decide, content: content.put };
          record = await callThrough(connected, { ...plan, sources: [coding.source] });
        }
        return request;
      },
      onEnd: async () => {
        const outcome = record?.outcome;
        const answer = outcome?.kind === "ok" ? content.get(outcome.result.content) : undefined;
        if (JSON.stringify(answer) !== JSON.stringify([{ type: "text", text: '{"q":"hello"}' }])) {
          throw new Error(`the MCP call did not complete: ${outcome?.kind ?? "not made"}`);
        }
      },
    },
    dispose: () => connection?.close(),
  };
}
