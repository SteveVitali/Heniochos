/**
 * The call map's dispatch (SD-166; REQ-DX-301, REQ-DX-302; U2 §3.4). A flow reaches the engine only
 * through its registered command's map entry, over the Session, the schema-defined client of one
 * credential, or the started composition's governance calls where C0 has no engine method.
 * - **Refused flows.** A flow that is not registered, or that names a capability C0 does not serve, is
 *   refused `engine/feature_unavailable` before any call. A served flow first reads `server/discover`,
 *   and a declared method the engine does not list is refused the same way; so is a read the engine
 *   answers `engine/feature_unavailable`, or a mutation it answers `unavailable`. Nothing falls back to
 *   another method, a part or a private path.
 * - **Resume and unpark** call `runs/resume` or `runs/unpark` at the caller's `expectedHead`, else at
 *   the head `runs/get` reads, under the caller's `operationId`. The engine keys a retry on the whole
 *   request, so a repeat is the same operation only if it resends the first attempt's head (ADR-371).
 *   Neither ever calls the other: a resume of a parked run answers the Resumer's `parked` refusal.
 * - **Export** takes one run's content at a time: a selection over several erasure scopes is refused
 *   `bounds_exceeded` before any call, as the engine's plaintext release refuses it.
 */
import { type LiveCoreComposition, contracts, type contractsEngine } from "@heniochos/sdk";
import { type FlowEntry, FLOWS, type GovernanceCall, flowUnavailable } from "./call-map.js";
import { type CommandNode, commandAt } from "./commands.js";
import { conversationView } from "./conversation-view.js";
import { diffView } from "./diff-view.js";
import { type InstallRequest, installSummary } from "./install-summary.js";

type Governance = Extract<ReturnType<LiveCoreComposition["governance"]>, { ok: true }>["value"];
type Erasure = Extract<ReturnType<LiveCoreComposition["erasure"]>, { ok: true }>["value"];
type Session = contractsEngine.EngineClient;
type Answer = contracts.Result<unknown, contracts.Refusal>;
const LATER = { inProcess: "C1", wire: "C1" } as const;

/**
 * The started engine's health (T95b): the composition's `status()` and the store's recovery hold.
 */
export type EngineHealth = ReturnType<LiveCoreComposition["status"]> & {
  readonly storeHeld: boolean;
};
/**
 * The started engine as a flow reaches it: its command tree, its governance calls and its health.
 */
export interface FlowHost {
  readonly commands: CommandNode;
  /** The started engine's health, which the views read (T95b); a host without one reads none. */
  health?(): EngineHealth;
  /** The started composition's governance module. */
  governance(): ReturnType<LiveCoreComposition["governance"]>;
  /** The started composition's erase coordinator. */
  erasure(): ReturnType<LiveCoreComposition["erasure"]>;
}
/** What each dispatched flow is asked. */
export interface FlowRequests {
  readonly resume: {
    readonly operationId: string;
    readonly run: contracts.RunRef;
    /** The head the call names: a retry resends its first attempt's. Absent, `runs/get` reads it. */
    readonly expectedHead?: contracts.Head;
  };
  readonly unpark: {
    readonly operationId: string;
    readonly run: contracts.RunRef;
    readonly reason: string;
    /** The head the call names: a retry resends its first attempt's. Absent, `runs/get` reads it. */
    readonly expectedHead?: contracts.Head;
  };
  readonly diff: Parameters<Session["runs"]["events"]>[0];
  readonly sessions: { readonly run: contracts.RunRef };
  readonly install: InstallRequest;
  readonly export: Parameters<Session["content"]["export"]>[0];
  readonly retention: Parameters<Governance["override"]>[0];
  readonly hold: Parameters<Governance["holdRestored"]>[0];
  readonly release: Parameters<Governance["releaseHold"]>[0];
  readonly erase: Parameters<Erasure["erase"]>[0];
}
type Runner = (
  session: Session,
  entry: FlowEntry,
  request: never,
  host: FlowHost,
) => Promise<Answer>;

/**
 * A reply as a flow's answer. `engine/feature_unavailable`, as a read's error or a mutation's
 * `unavailable` class, is the flow's refusal for `method`; any other error keeps its code.
 */
function answered(entry: FlowEntry, method: string, reply: contractsEngine.EngineReply<unknown>) {
  if (reply.kind === "error") {
    const { code } = reply.error.data;
    return code === "engine/feature_unavailable"
      ? contracts.err(flowUnavailable(entry, method))
      : contracts.err(contracts.refusal(code, reply.error.message));
  }
  const value = reply.value as { readonly class?: string };
  return value.class === "unavailable"
    ? contracts.err(flowUnavailable(entry, method))
    : contracts.ok(reply.value);
}
/** Refuses `entry` for its first declared method `server/discover` does not list. */
async function discovered(session: Session, entry: FlowEntry): Promise<Answer> {
  const reply = await session.server.discover({});
  const listed = reply.kind === "result" ? reply.value.methods : [];
  const methods = (entry.operations ?? []).map((o) => o.method);
  const missing = methods.find((m) => !listed.includes(m));
  return missing === undefined
    ? contracts.ok(undefined)
    : contracts.err(flowUnavailable(entry, missing));
}
/** Resumes or unparks the run at the caller's head, else the one `runs/get` reads, under its operation. */
function resumeOf(method: "runs/resume" | "runs/unpark"): Runner {
  return async (session, entry, request: FlowRequests["unpark"] | FlowRequests["resume"]) => {
    let head = request.expectedHead;
    if (head === undefined) {
      const got = answered(entry, "runs/get", await session.runs.get({ run: request.run }));
      if (!got.ok) {
        return got;
      }
      ({ head } = got.value as { readonly head: contracts.Head });
    }
    const at = { operationId: request.operationId, run: request.run, expectedHead: head };
    const reply =
      method === "runs/unpark"
        ? await session.runs.unpark({ ...at, reason: (request as FlowRequests["unpark"]).reason })
        : await session.runs.resume(at);
    return answered(entry, method, reply);
  };
}
const RUNNERS: ReadonlyMap<string, Runner> = new Map<string, Runner>([
  ["resume", resumeOf("runs/resume")],
  ["unpark", resumeOf("runs/unpark")],
  [
    "diff",
    async (session, _entry, request: FlowRequests["diff"]) => diffView(session, request.run),
  ],
  [
    "sessions",
    async (session, _entry, request: FlowRequests["sessions"], host) =>
      conversationView(session, request.run, host.health?.().storeHeld),
  ],
  [
    "install",
    async (session, _entry, request: FlowRequests["install"], host) =>
      installSummary(session, request, host.health?.()),
  ],
  [
    "export",
    async (session, entry, request: FlowRequests["export"]) =>
      answered(entry, "content/export", await session.content.export(request)),
  ],
]);

/** Makes `call` on the started composition's governance module or erase coordinator. */
async function governed(host: FlowHost, call: GovernanceCall, request: never): Promise<Answer> {
  if (call === "erasure.erase") {
    const erasure = host.erasure();
    return erasure.ok ? erasure.value.erase(request) : erasure;
  }
  const governance = host.governance();
  if (!governance.ok) {
    return governance;
  }
  switch (call) {
    case "governance.override":
      return governance.value.override(request);
    case "governance.holdRestored":
      return governance.value.holdRestored(request);
    case "governance.releaseHold":
      return governance.value.releaseHold(request);
  }
}
/** A selection over more than one erasure scope, which an export refuses before any call. */
function overBounds(request: FlowRequests["export"]): contracts.Refusal | undefined {
  const scopes = new Set(request.selection.map((ref) => ref.erasureScope));
  return scopes.size > 1
    ? contracts.refusal("bounds_exceeded", "an export takes one run's content at a time", [
        "selection",
      ])
    : undefined;
}

/**
 * Requests `flow` through `host`'s registered command for it, over `session`. An unregistered or
 * refused flow answers `engine/feature_unavailable` and calls nothing; a served flow answers the
 * engine's or the governance call's own result, or its refusal.
 */
export async function requestFlow<F extends string>(
  host: FlowHost,
  session: Session,
  flow: F,
  request: F extends keyof FlowRequests ? FlowRequests[F] : unknown,
): Promise<Answer> {
  const entry = commandAt(host.commands, [flow])?.flow;
  const runner = RUNNERS.get(flow);
  if (entry === undefined) {
    // A flow the map does not list is no C0 flow: its refusal names no mapping.
    const listed = FLOWS.find((e) => e.flow === flow) ?? {
      flow,
      row: "",
      methods: [],
      tier: LATER,
    };
    return contracts.err(flowUnavailable(listed));
  }
  if (entry.capability !== undefined) {
    return contracts.err(flowUnavailable(entry));
  }
  if (entry.governance !== undefined) {
    return governed(host, entry.governance, request as never);
  }
  const bound = flow === "export" ? overBounds(request as FlowRequests["export"]) : undefined;
  if (bound !== undefined) {
    return contracts.err(bound);
  }
  if (runner === undefined) {
    return contracts.err(flowUnavailable(entry, entry.methods[0]));
  }
  const served = await discovered(session, entry);
  return served.ok ? runner(session, entry, request as never, host) : served;
}
