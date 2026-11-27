// The tools-mcp kit's construction (T82c; ADR-274, by T82c worker ruling 1's option (a), after T45's
// ADR-173 decision 6). `construct` builds T82's client for one configured server from the kit's flat
// seams: it checks the configuration with `checkConfig` and the session seam with the client's own
// rule, and assembles `McpPlacement` itself from that session and the kit's placement data. It never
// connects, so it never loads the client library: `connect()` calls `connectServer`, at adoption and
// in S3. A refusal throws as a `RefusedError` with the client's code and reason, at a path.
import { type ContentRef, type JsonValue, RefusedError, refusal } from "@heniochos/contracts";
import type { AdmissionReader } from "@heniochos/contracts/authority";
import type { InteractiveExec } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import type { LoopSeams } from "@heniochos/testkit";
import {
  type McpClientDeps,
  type McpConnection,
  type McpListCache,
  type McpPlacement,
  type McpRefused,
  type McpServerConfig,
  TOOLS_MCP_REFUSALS,
  checkConfig,
  connectServer,
  createListCache,
} from "@heniochos/tools-mcp";
import { type MemoryServer, memoryContent } from "./memory.js";

/** The client's seams, flat at the top of the kit's deps, so no seam is read through a nested record. */
export interface KitDeps {
  /** The placement's session seam; absent, the client refuses `seam_missing`. */
  readonly exec?: InteractiveExec;
  readonly cache: McpListCache;
  readonly content: (value: JsonValue) => Promise<ContentRef>;
  readonly record: (draft: EventDraft) => Promise<void>;
  readonly now: () => number;
  readonly admissions?: AdmissionReader;
}
/** T82's client for one server, constructed and not yet connected. */
export interface McpServerKit {
  readonly server: string;
  connect(): Promise<McpConnection | McpRefused>;
}

/** The kit's placement data: a fictitious fence, a hard stop, a lifetime and two protected roots. */
export const PLACEMENT: Omit<McpPlacement, "exec"> = {
  fence: { holder: "holder-mcp", generation: 1 } as McpPlacement["fence"],
  stop: "hard",
  lifetimeMs: 60_000,
  protectedRoots: ["/fake/keystore", "/fake/custody"],
};
const COMMAND = "/fake/bin/mcp-memory";
/** Every key of T82's client configuration, at the value the kit runs with. */
export const CONFIG: McpServerConfig = {
  id: "memory",
  transport: { kind: "stdio", command: COMMAND, args: [], env: { STUB_MODE: "kit" } },
  protocol: "auto",
  required: false,
  roots: [],
  listTtlMs: 60_000,
  credentialIdentity: "kit",
  timeouts: { connectMs: 30_000, callMs: 120_000 },
  mapping: { server: "memory", tools: [] },
};

/** Builds the client from `config` and the flat `deps`, or throws the client's typed refusal. */
export function construct(config: McpServerConfig, deps: KitDeps): McpServerKit {
  const checked = checkConfig(config);
  if (!checked.ok) {
    throw new RefusedError("tools-mcp", checked.error);
  }
  // The client's own rule for an absent session (connectServer), at requireSeams' path.
  const { exec } = deps;
  if (!exec) {
    throw new RefusedError(
      "tools-mcp",
      refusal("seam_missing", TOOLS_MCP_REFUSALS.seam_missing, ["deps", "exec"]),
    );
  }
  const client = clientDeps({ ...deps, exec });
  return { server: checked.value.id, connect: () => connectServer(checked.value, client) };
}

/** T82's `McpClientDeps` from the kit's flat seams, with `McpPlacement` assembled over the session. */
export function clientDeps(deps: KitDeps & { readonly exec: InteractiveExec }): McpClientDeps {
  const { exec, cache, content, record, now, admissions } = deps;
  const placement: McpPlacement = { exec, ...PLACEMENT };
  return { placement, cache, content, record, now, ...(admissions ? { admissions } : {}) };
}

/** The kit's deps over `server`, recording on the fixture's sink so S3 scans the `tools.mcp.*` events. */
export function kitDeps(seams: Pick<LoopSeams, "sink">, server: MemoryServer) {
  const drafts: EventDraft[] = [];
  let clock = 1_000;
  const content = memoryContent();
  const deps: KitDeps = {
    exec: server.exec,
    cache: createListCache(),
    content: content.put,
    record: async (draft) => {
      drafts.push(draft);
      await seams.sink.append([draft]);
    },
    now: () => clock,
  };
  return { deps, drafts, content, advance: (ms: number) => void (clock += ms) };
}
