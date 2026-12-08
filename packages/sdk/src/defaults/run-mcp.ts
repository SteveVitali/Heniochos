/**
 * The composed run's MCP servers (T94k.1 deliverable 5; D-T82-4 less its refresh clause, T94k.2's;
 * ADR-321). Each configured stdio server runs in its own `mcp-stdio` placement, which the run's admission
 * admits after the `exec` one. In the kernel's late admission (ADR-320), each server, in order:
 * 1. its start is one effect through the run's effect gate, decided by the run's decision point over the
 *    server's `exec` requirement, as the materialise hook's and the validator's effects are;
 * 2. after its marker the broker `load`s the placement's bound policy and `mint`s it, under the start's
 *    effect (ADR-318's order): its server's bound presets' credentialed routes, each kept only when the
 *    server's own grant binds it, so a server with no bound preset or no grant has no route (ADR-354);
 * 3. `mcpToolbox([server], deps)` connects it, its `deps` holding that placement alone: the sandbox core's
 *    `interactive` over the placement, the start stamped with the effect's latest authorization and any
 *    later start refused, so a reissue inside a call restarts nothing a gate decided;
 * 4. the effect settles `ok` naming the server's id only, or a typed tool error.
 * A required server's refusal refuses the run; an optional one is dropped. A refused or dropped server's
 * placement is revoked at once; `close` closes the connections and revokes every placement still
 * minted, at the point the composition names before the run's terminal.
 * Before each request (T94k.2; ADR-322), `refresh` re-lists each stale connection, hands a changed
 * listing's source to the plane, and drafts each new summary once, keyed by its connection and its
 * position in that connection's `summaries`, never by its text.
 */
import {
  type ContentRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Authorization,
  CapabilityRequirement,
  DecisionContext,
  EgressPreset,
} from "@heniochos/contracts/authority";
import type { HolderGeneration, InteractiveExec } from "@heniochos/contracts/compute";
import type { EffectGate, EffectOutcome, EventDraft } from "@heniochos/contracts/run";
import type { PlacementInput } from "@heniochos/authority";
import { messageDraft } from "@heniochos/context";
import {
  type McpClientDeps,
  type McpConnection,
  type McpServerConfig,
  type McpToolbox,
  mcpToolbox,
} from "@heniochos/tools-mcp";
import type { ToolSource } from "@heniochos/tools";
import type { RunBroker } from "./run-broker.js";
import type { PlacementHandle } from "./run-parts.js";

/** The purpose a changed tool summary is appended under: the server's untrusted text, never the system role (REQ-KRN-435). */
export const MCP_SUMMARY = "_mcp_summary";
/** The start effect's tool id and spec: a server started on the host in its placement, never re-run. */
export const MCP_START_TOOL = "mcp.server.start";
const MCP_START_SPEC = { class: "irreversible", idempotency: "none", boundary: "host" } as const;
const MEDIATION = {
  origin: "mediated",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
} as const;
const utf8 = (s: string) => new TextEncoder().encode(s);
const isRefusal = (v: unknown): v is Refusal =>
  typeof v === "object" && v !== null && (v as { kind?: unknown }).kind === "refused";
type Stdio = Extract<McpServerConfig["transport"], { kind: "stdio" }>;

/** A configured server's placement id. */
export const mcpPlacementId = (server: string): string => `mcp-${server}`;
/** The egress presets bound to each configured server's placement, keyed by the server's id (ADR-354). */
export type McpPresets = Readonly<Record<string, readonly EgressPreset[]>>;
/**
 * The run's MCP placements, each admitted after the `exec` one: its server's directory as its root, the
 * workspace's read forbids kept, and its server's bound presets (ADR-354).
 */
export function mcpPlacements(
  servers: readonly McpServerConfig[],
  forbids: PlacementInput["forbids"],
  presets: McpPresets = {},
): PlacementInput[] {
  return servers.map((s) => {
    const cwd = (s.transport as Partial<Stdio>).cwd;
    const bound = Object.hasOwn(presets, s.id) ? presets[s.id] : undefined;
    return {
      id: mcpPlacementId(s.id),
      kind: "mcp-stdio",
      ...(cwd === undefined ? {} : { workspace: [cwd] }),
      ...(forbids ? { forbids } : {}),
      ...(bound ? { presets: bound } : {}),
    };
  });
}
/** A presets key naming no configured server refuses the run `config_invalid`, before any record (ADR-354). */
export function checkMcpPresets(
  servers: readonly McpServerConfig[],
  presets: McpPresets = {},
): Result<void, Refusal> {
  const ids = new Set(servers.map((s) => s.id));
  const key = Object.keys(presets).find((k) => !ids.has(k));
  return key === undefined
    ? ok(undefined)
    : err(
        refusal("config_invalid", "each MCP presets key names a configured server", [
          "mcp",
          "presets",
          key,
        ]),
      );
}

/** What the run's MCP servers start over. */
export interface RunMcpInputs {
  readonly run: RunRef;
  readonly servers: readonly McpServerConfig[];
  /** The workspace root: the directory a server with none of its own is decided in. */
  readonly root: string;
  readonly gate: () => EffectGate | undefined;
  readonly context: () => DecisionContext;
  /** The latest authorization the run's point minted for a start's effect (ADR-316). */
  readonly authorization: (effect: number) => Authorization | undefined;
  /** The sandbox core's handle on a placement, once admitted. */
  readonly handle: (placement: string) => Pick<PlacementHandle, "placed">;
  readonly broker: Pick<RunBroker, "openPlacement" | "closePlacement">;
  readonly fence: () => Promise<HolderGeneration>;
  /** The keystore, custody, secrets and admission roots. */
  readonly protectedRoots: readonly string[];
  /** Each server process's lifetime bound. */
  readonly lifetimeMs: number;
  /** The client's other deps: the reader, the run's list cache, its content and its record. */
  readonly client: Omit<McpClientDeps, "placement">;
  readonly capture: (bytes: Uint8Array, mediaType: string) => Promise<ContentRef>;
}
/** The run's servers. */
export interface RunMcp {
  /** Starts each server in order; a required server's refusal refuses the run. */
  connect(): Promise<Result<readonly McpConnection[], Refusal>>;
  /** The connection of the server configured as `server`. */
  connection(server: string): McpConnection | undefined;
  /** Closes the connections and revokes every placement still minted; once. */
  close(): Promise<void>;
  /**
   * Before a request (T94k.2): each stale connection re-listed, a changed listing's source handed to
   * `replace`, and the `context.message.appended` drafts of the summaries not yet appended. A refresh that
   * rejects keeps its server's last source, and the run proceeds.
   */
  refresh(replace: (source: ToolSource) => Result<void, Refusal>): Promise<readonly EventDraft[]>;
}

/** An `InteractiveExec` over `handle` that starts once, stamped with `authorization`: the start a gate decided. */
function startOnce(
  handle: Pick<PlacementHandle, "placed">,
  authorization: Authorization | undefined,
): InteractiveExec {
  let started = false;
  return {
    async start(command, request, options) {
      if (started) {
        return refusal(
          "unauthorized",
          "a server's start is decided once: no start's authorization covers a restart inside a call",
          ["start"],
        );
      }
      started = true;
      const h = await handle.placed();
      if (isRefusal(h)) {
        return h;
      }
      return h.interactive.start(
        command,
        authorization ? { ...request, authorization } : request,
        options,
      );
    },
  };
}

/** The run's MCP servers over its gate, broker and placements. */
export function runMcp(inputs: RunMcpInputs): RunMcp {
  const connections = new Map<string, McpConnection>();
  // Each placement minted and not yet revoked, with its start's effect.
  const held = new Map<string, number>();
  let closing: Promise<void> | undefined;
  const json = (v: object) => inputs.capture(utf8(JSON.stringify(v)), "application/json");
  const failed = async (server: string, errorClass: string, why: Refusal): Promise<EffectOutcome> =>
    ({
      kind: "tool_error",
      tool: MCP_START_TOOL,
      errorClass,
      message: await json({ server, code: why.code }),
    }) as unknown as EffectOutcome;
  const revoke = async (id: string, cause: "settled" | "run-closed") => {
    const effect = held.get(id);
    if (effect !== undefined) {
      held.delete(id);
      await inputs.broker.closePlacement(id, cause, effect);
    }
  };

  /** One server's start effect: the connection, or why the server is not connected. */
  async function start(s: McpServerConfig): Promise<Result<McpConnection, Refusal>> {
    const gate = inputs.gate();
    if (!gate) {
      return err(refusal("not_admitted", "a server starts on a run whose gate is open", [s.id]));
    }
    const t = s.transport as Stdio;
    const argv = [t.command, ...(t.args ?? [])];
    const requirement = {
      kind: "exec",
      scope: {
        program: t.command,
        commands: [argv.map((w) => [w])],
        cwd: { include: [t.cwd ?? inputs.root], except: [] },
        network: "none",
        pty: false,
      },
    } as unknown as CapabilityRequirement;
    const args = await json({ server: s.id, argv });
    const id = mcpPlacementId(s.id);
    let box: McpToolbox | undefined;
    let why: Refusal | undefined;
    const ran = await gate.run(
      {
        origin: "kernel",
        tool: { id: MCP_START_TOOL, version: "1.0.0" },
        spec: MCP_START_SPEC,
        args,
        preview: args,
        requirements: [requirement],
        mediation: MEDIATION,
        timeoutMs: s.timeouts?.connectMs ?? 60_000,
      } as never,
      inputs.context(),
      async (permit) => {
        const minted = await inputs.broker.openPlacement(id, permit.effect);
        if (!minted.ok) {
          why = minted.error;
          return failed(s.id, "sandbox_refused", minted.error);
        }
        held.set(id, permit.effect);
        box = await mcpToolbox([s], {
          ...inputs.client,
          placement: {
            exec: startOnce(inputs.handle(id), inputs.authorization(permit.effect)),
            fence: await inputs.fence(),
            stop: "hard",
            lifetimeMs: inputs.lifetimeMs,
            credentials: minted.value,
            protectedRoots: inputs.protectedRoots,
          },
        });
        const up = box.kind === "ready" ? box.connections[0] : undefined;
        if (up) {
          return {
            kind: "ok",
            tool: MCP_START_TOOL,
            result: {
              content: await json({ server: s.id }),
              label: await json({ integrity: "untrusted", source: "sdk.mcp-start" }),
            },
          } as unknown as EffectOutcome;
        }
        why = box.kind === "refused" ? box.cause : box.dropped[0]?.refusal;
        return failed(s.id, "provider_unavailable", why ?? refusal("not_connected", s.id));
      },
    );
    const up = box?.kind === "ready" ? box.connections[0] : undefined;
    if (up) {
      return ok(up);
    }
    await revoke(id, "settled");
    return err(
      why ??
        (ran.ok
          ? refusal("not_permitted", "the server's start was not permitted", [s.id])
          : ran.error),
    );
  }

  // How many of each connection's summaries the run has appended.
  const told = new Map<string, number>();
  return {
    async refresh(replace) {
      const drafts: EventDraft[] = [];
      for (const [server, c] of connections) {
        // A refresh that rejects keeps the last listing: the run proceeds on its last surface (ADR-322).
        const changed = c.stale() ? await c.refresh().catch(() => false) : false;
        // A listing the plane cannot compile keeps its server's last source, as a rejected refresh does.
        if (changed) {
          replace(c.source());
        }
        for (const s of c.summaries.slice(told.get(server) ?? 0)) {
          const ref = await json({ server, tool: s.tool, summary: s.summary });
          drafts.push(
            messageDraft({ purpose: MCP_SUMMARY, role: "user", ref, source: {} } as never),
          );
        }
        told.set(server, c.summaries.length);
      }
      return drafts;
    },
    async connect() {
      for (const [i, s] of inputs.servers.entries()) {
        const r = await start(s);
        if (r.ok) {
          connections.set(s.id, r.value);
        } else if (s.required === true) {
          return err({ ...r.error, path: ["mcp", "servers", i, ...(r.error.path ?? [])] });
        }
      }
      return ok([...connections.values()]);
    },
    connection: (server) => connections.get(server),
    close: () =>
      (closing ??= (async () => {
        await Promise.allSettled([...connections.values()].map((c) => c.close()));
        for (const id of [...held.keys()]) {
          await revoke(id, "run-closed");
        }
      })()),
  };
}
