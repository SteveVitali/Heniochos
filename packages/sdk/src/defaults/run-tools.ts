/**
 * The composed run's tools plane, its built-ins and its spill seam (D-T68-5's plane clauses, D-T69-5's
 * first-run clauses, D-T90b-5, D-T69-6's composed reading and D-T65-5's stop-signal clause; ADR-302).
 * `composedToolPlane` is the kernel's `ToolPlane` over `tools`' intake, `dispatch` and the built-ins'
 * executor, with an adapter from `dispatch`'s effects seam to the run's effect gate:
 * - `propose` runs `intake` over the run's surface and the proposing model's id; a valid call's
 *   arguments and preview (naming its repairs and its model id) are stored as content, and a rejected
 *   call appends `tools.call.rejected` with the raw call stored as content;
 * - `execute` runs `dispatch` with the kernel's permit: the adapter begins the effect with the
 *   decision context, passes `prepare`'s digest pair as the marker's precondition and the kernel's
 *   stop signal to the gate's `dispatch` (never into the command), and settles by the gate's ordinal.
 *   A call the kernel stopped settles with the kernel's applied stop: `hard`, unacknowledged, when the
 *   kernel's kill ended its command, else `cooperative`, which is unacknowledged too where the call did
 *   not answer within the stop grace or its executor says so (FIX.22; ADR-458); one stopped before its
 *   marker settles `abandoned`/`cancelled`, as only a never-dispatched effect may;
 * - `refused` answers the kernel's refusal as the call's typed tool result;
 * - `nested` takes a call a tool initiates (`intakeNested`) through the run's decision point, its
 *   intent naming its parent's gate ordinal.
 * - `begin` is the kernel's decide path (T94j; ADR-316, amending ADR-303 decision 3): a proposed call's
 *   effect begins on the run's gate, which decides it and commits its intent with that one decision, an
 *   ask's approval request or a deny's settle, so every decision the kernel answers a call with is on
 *   the record. The proposal then carries the gate's ordinal, which the approval request, stages B and
 *   C and `resumeApprovals` key on. `execute`'s adapter continues the begun effect, with the
 *   authorization's re-check for an approved call.
 * - each dispatch in the run's `exec` placement (T94j.1; ADR-318): a call whose definition declares
 *   `sandboxed-exec`, never a nested call, loads and mints the placement's credentials after its marker,
 *   under its gate ordinal, presents them as each command's credential environment, and revokes them
 *   after its settle; a failed `load` or `mint` runs no command and settles a typed tool error.
 * - T94k.1 (ADR-321): `extend` adds the connected MCP servers' sources after the header, before the
 *   first request, and recompiles the surface; an MCP definition's call runs through its server's
 *   connection. Every compiled surface is checked with `offersInstall`, and a tool it names is left off
 *   (REQ-SEC-313).
 * - T94k.2 (ADR-322): `extend` also joins a source after the first surface, the skill tool source's at
 *   its first activation, and replaces a refreshed MCP listing's source by its provider; a skill tool's
 *   call runs through its source's executor, and its load facts are held for its settle group.
 * - T94n (ADR-335; D-T69-5): `builtinRecovery` is recovery's adapter over the same `intake` and
 *   `dispatch` for a recorded `write` or `edit`.
 * - T94n.5a (ADR-353): a skill tool's executor also receives the call's dispatch permit, observed handle,
 *   plane proposal and decision context, which a `skill.script` call runs under. A script's dispatch
 *   loads, mints and revokes nothing, and its proposal gives the decider its full command.
 */
import {
  type ContentRef,
  type Digest,
  type JsonObject,
  type JsonValue,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  callSignal,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  Authorization,
  Decision,
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  HolderGeneration,
  PlacementCredentials,
} from "@heniochos/contracts/compute";
import { type Assembly, SLOT_KEYS } from "@heniochos/contracts/compose";
import type { CallOutcome } from "@heniochos/contracts/harness";
import type { ModelCapabilities } from "@heniochos/contracts/model";
import type {
  DispatchPermit,
  EffectGate,
  EffectIntendedBody,
  EffectProposal,
  EffectOutcome,
  EffectPreparation,
  EffectTicket,
  EventDraft,
  MarkerHook,
} from "@heniochos/contracts/run";
import type { HandleBinding } from "@heniochos/contracts/harness";
import { HANDLE_TABLE, type HandleTable, bindHandles, readHandle } from "@heniochos/context";
import { type EffectGateDeps, beginWithPreview, settleWithSpill } from "@heniochos/effects";
import {
  MODE_CEILING,
  type PlaneCall,
  type Proposal,
  type RunMode,
  STOP_GRACE_MS,
  type Timer,
  type ToolPlane,
  hostTimer,
} from "@heniochos/kernel";
import { SKILL_SCRIPT_TOOL, offersInstall } from "@heniochos/instructions";
import type { LedgerStreamReader, LedgerWriter } from "@heniochos/ledger";
import {
  type BuiltinRun,
  type CallRecord,
  type CodingTools,
  type DispatchSeams,
  type OutputBudget,
  type PreparedCall,
  type PreparedValid,
  type ProposedCall,
  type SpillSeam,
  type ToolDefinition,
  type ToolExecutor,
  type ToolOutputStrategy,
  type ToolRegistry,
  type ToolRun,
  type ToolSource,
  type ToolSurface,
  codingToolsWithOutput,
  compileSurface,
  createToolRegistry,
  dispatch,
  effectClassToolset,
  intake,
  intakeNested,
  rejectedDraft,
} from "@heniochos/tools";

const PART = "sdk";
const MEDIATION = {
  origin: "mediated",
  missing: [],
  placement: "workload",
  coverage: [],
  completeness: "complete",
} as const;
const utf8 = (s: string) => new TextEncoder().encode(s);
const refused = (r: Refusal): never => {
  throw new RefusedError(PART, r);
};

/** The run's content writer and reader, late-bound to the writer the header hands over. */
export interface RunStore {
  readonly writer: () => LedgerWriter | undefined;
  readonly reader: Pick<LedgerStreamReader, "content" | "events">;
}
const writerOf = (s: RunStore): LedgerWriter =>
  s.writer() ?? refused(refusal("not_admitted", "no run is open"));
/** Stores `value` as JSON content in the run's erasure scope. */
const storeJson = async (s: RunStore, value: JsonValue): Promise<ContentRef> => {
  const r = await writerOf(s).content.capture({
    bytes: utf8(JSON.stringify(value)),
    mediaType: "application/json",
  });
  return r.ok ? (r.value.ref as ContentRef) : refused(r.error);
};

/**
 * The built-ins' spill seam over the run: the content writer stores, `context`'s `readHandle` reads,
 * and `bind` binds the run's next `out` handle, its ordinal folded from the ledger over `HANDLE_TABLE`.
 * The binding commits in its call's settle group, at `effects.effect.settled` revision 2 (ADR-304).
 */
export function runSpill(store: RunStore): SpillSeam {
  return {
    async store(bytes, mediaType) {
      // The content store takes a media type's essence; a spill's `; charset=utf-8` is its text's own.
      const essence = mediaType.split(";")[0]?.trim() ?? mediaType;
      const r = await writerOf(store).content.capture({ bytes, mediaType: essence });
      return r.ok ? (r.value.ref as ContentRef) : refused(r.error);
    },
    async bind(content) {
      const w = writerOf(store);
      let table: HandleTable | undefined;
      for await (const e of store.reader.events(w.run, {
        kinds: HANDLE_TABLE.declaration.sources as readonly string[],
      })) {
        table = HANDLE_TABLE.apply(e, table) ?? table;
      }
      // The handle is introduced at the run's head, the call's own committed dispatch (ADR-304).
      const head = w.head as unknown as { readonly seq: number; readonly hash: string };
      const r = bindHandles(table, [
        {
          kind: "out",
          lineage: w.run.run,
          origin: w.run,
          introduced: { event: { run: w.run, seq: head.seq, hash: head.hash }, item: 1 },
          at: { head: w.head },
          content,
        } as never,
      ]);
      return r.ok ? (r.value[0] as HandleBinding) : refused(r.error);
    },
    async read(handle, offset, limit) {
      const r = await readHandle(
        undefined,
        handle,
        { content: store.reader.content },
        {
          offset,
          limit,
        },
      );
      if (!r.ok) {
        return r;
      }
      return ok(
        r.value.kind === "available"
          ? { kind: "available", bytes: r.value.bytes, total: r.value.total }
          : { kind: "unavailable", state: r.value.state },
      );
    },
  };
}

/** The run's live built-in source: the coding tools' definitions, carrying their `run`, `prepare` and `executor`. */
type BuiltinSource = ToolSource & Omit<CodingTools, "source">;
/**
 * One run's built-ins over the placement's workspace root and fresh holder generation, the plan's
 * output knob and the final output's `submit` schema, each presenting its output through `present`:
 * the plan's `tools/output@1` filler, bound once the run's assembly is (ADR-323). Their `source`, which
 * fills `tools/provider@1`, is the live source the run's plane calls through (`assembledBuiltins`),
 * not data beside it (ADR-323, amending ADR-296 decision 4).
 */
export function runCodingTools(
  config: {
    readonly root: string;
    readonly fence: HolderGeneration;
    readonly output?: OutputBudget;
    readonly submit?: JsonObject;
  },
  store: RunStore,
  present: ToolOutputStrategy,
): CodingTools {
  const coding = codingToolsWithOutput(
    {
      root: config.root,
      fence: config.fence,
      ...(config.output ? { output: config.output } : {}),
      ...(config.submit ? { submit: config.submit } : {}),
    },
    { spill: runSpill(store) },
    present,
  );
  const source: BuiltinSource = {
    provider: coding.source.provider,
    tools: coding.source.tools,
    run: (call, r) => coding.run(call, r),
    prepare: (call, r) => coding.prepare(call, r),
    executor: (exec) => coding.executor(exec),
  };
  return Object.freeze({ ...coding, source: Object.freeze(source) });
}
/** The run's built-ins through `assembly`'s `tools/provider@1` filler that carries them, so each call is the plan's instance's (ADR-323); none without one. */
export function assembledBuiltins(assembly: Assembly): CodingTools | undefined {
  const sources = assembly.slot<ToolSource>(SLOT_KEYS.toolsProvider) as readonly ToolSource[];
  const filler = sources.find(
    (s): s is BuiltinSource => typeof (s as Partial<BuiltinSource>).executor === "function",
  );
  return (
    filler && {
      source: filler,
      run: (call, r) => filler.run(call, r),
      prepare: (call, r) => filler.prepare(call, r),
      executor: (exec) => filler.executor(exec),
    }
  );
}

/** What the run's plane is built over. */
export interface ToolPlaneInputs extends RunStore {
  readonly run: RunRef;
  readonly mode?: RunMode;
  readonly registry: ToolRegistry;
  readonly coding: CodingTools;
  /** The run's bound capability record for its model: an input, never a committed real value (D-T35-3). */
  readonly capabilities: ModelCapabilities;
  /** The proposing model's id, recorded with every repair. */
  readonly model: string;
  readonly gate: () => EffectGate | undefined;
  readonly context: (
    run: RunRef,
    effect: ProposedEffect,
  ) => DecisionContext | Promise<DecisionContext>;
  /** The run's decision point, which decides a nested call. */
  readonly decide: Pick<DecisionPoint, "decide">;
  /** The run's placement handle, under which a nested call's command carries its own authorization. */
  readonly placement: ExecHandle;
  /**
   * An approved call's use (T94j; ADR-317): stage C's hook over the call's dispatch, which commits the use's
   * decision in the dispatch marker's group; none for a call that was not asked.
   */
  readonly use?: (
    effect: number,
    dispatch: (hook: MarkerHook) => Promise<Result<DispatchPermit, Refusal>>,
  ) => Promise<Result<DispatchPermit, UseRefusal>>;
  /**
   * An approved call's authorization as its effect's latest re-decision minted it (ADR-316): the point
   * mints at each re-decision, superseding the permit the kernel holds, so its re-check presents this.
   */
  readonly current?: (authorization: Authorization) => Authorization;
  /** The `exec` placement's credentials at each dispatch in it (T94j.1; ADR-318); none, no call loads or mints. */
  readonly credentials?: DispatchCredentials;
  /** An MCP server's executor, its connection's `execute`, by the server's configured id (T94k.1). */
  readonly mcp?: (server: string) => ToolExecutor | undefined;
  /** A skill tool source's executor, by its provider (T94k.2): the call's tool result and its load facts. */
  readonly skills?: (provider: string) => SkillExecutor | undefined;
  /** Holds `facts` for the group that settles gate ordinal `effect` (T94k.2; ADR-322). */
  readonly facts?: (effect: number, facts: readonly EventDraft[]) => void;
  /** The run's timer, which a stopped call's grace waits on as the kernel's does (the host's by default; ADR-458). */
  readonly timer?: Timer;
}
/** How a stopped call answered: whether the kill ended a command of it, and whether its grace passed first. */
interface StopReading {
  readonly killed: () => boolean;
  readonly late: () => boolean;
}
/**
 * `execute` under the kernel's stop (REQ-KRN-420; K3 §4.7 rule 3; ADR-458). `late` is told once the call
 * has not answered within the stop grace. The call is then left, unless a command of it is `running`, which
 * the kernel's kill reaches: it settles before the kernel goes on, and what its executor answers later is
 * not read.
 */
const graced =
  (
    execute: ToolExecutor,
    stop: AbortSignal,
    timer: Timer,
    running: () => boolean,
    late: () => void,
  ): ToolExecutor =>
  async (...args) => {
    const answered = new AbortController();
    const left = new Promise<undefined>((resolve) => {
      const wait = async () => {
        // The kernel's own grace starts in the turn that aborts `stop`, so this one, a turn later, ends after it.
        await Promise.resolve();
        await timer.sleep(STOP_GRACE_MS, answered.signal);
        if (answered.signal.aborted) {
          return;
        }
        late();
        if (!running()) {
          resolve(undefined);
        }
      };
      if (stop.aborted) {
        void wait();
      } else {
        stop.addEventListener("abort", () => void wait(), { once: true, signal: answered.signal });
      }
    });
    try {
      return (
        (await Promise.race([execute(...args), left])) ?? { kind: "timeout", acknowledged: false }
      );
    } finally {
      answered.abort();
    }
  };
/** Whether an executor's own outcome says that nobody acknowledged its stop, as an MCP request's timeout does. */
const unacknowledged = (o: CallOutcome): boolean =>
  o.kind === "unknown" || (o.kind === "timeout" && !o.acknowledged);
/** One skill tool call as the plane routes it (T94n.5a; ADR-353): the call and the seams a script runs under. */
export interface SkillCall {
  readonly call: PreparedValid;
  /** The dispatch permit the call's adapter received after its marker, never `ToolExecutor`'s decision; none if no dispatch began. */
  readonly permit: DispatchPermit | undefined;
  /** The call's observed handle, with no credentials for a script. */
  readonly exec: ExecHandle;
  readonly proposal: EffectProposal;
  readonly context: DecisionContext;
}
/** A skill tool's executor: the call's tool result, and the load facts its settle group carries. */
export type SkillExecutor = (
  input: SkillCall,
) => Promise<{ readonly run: ToolRun; readonly facts: readonly EventDraft[] }>;
/** One dispatch's credentials: opened after its marker under its gate ordinal, closed after its settle. */
export interface DispatchCredentials {
  open(effect: number, timeoutMs?: number): Promise<Result<PlacementCredentials, Refusal>>;
  close(effect: number): Promise<void>;
}
/**
 * The command a call's proposal gives the decider: `shell`'s own, or a skill script's requirement's one
 * command (ADR-353), so the floor and the forbids read every word of either.
 */
function commandOf(
  p: PreparedValid,
):
  | { readonly kind: "argv"; readonly argv: readonly string[] }
  | { readonly kind: "script"; readonly script: string }
  | undefined {
  if (p.tool.definition.id === SKILL_SCRIPT_TOOL) {
    const scope = p.requirements[0]?.scope as { commands?: readonly string[][][] } | undefined;
    return { kind: "argv", argv: (scope?.commands?.[0] ?? []).map((w) => w[0] ?? "") };
  }
  if (p.tool.definition.id !== "shell") {
    return undefined;
  }
  const args = p.args as { readonly argv?: readonly string[]; readonly command?: string };
  return args.argv
    ? { kind: "argv", argv: args.argv }
    : { kind: "script", script: args.command ?? "" };
}
/** Whether a call's command runs in the run's `exec` placement: its definition declares `sandboxed-exec` (ADR-318). */
export const runsInPlacement = (definition: Pick<ToolDefinition, "execution">): boolean =>
  definition.execution.placement === "sandboxed-exec";
/** An approved call's refused use: its refusal, and the record that denies it. */
export interface UseRefusal extends Refusal {
  readonly record?: RecordRef;
}
/** The run's plane, its surface, and the path a tool-initiated call takes. */
export interface ComposedToolPlane extends ToolPlane {
  /** The run's current surface: the first one, or the one `extend` recompiled. */
  readonly surface: ToolSurface;
  /**
   * Adds `sources` to the run's registry and recompiles the surface (T94k.1): the MCP servers' tools.
   * With `replace`, a source whose provider the registry holds replaces that provider's (T94k.2).
   */
  extend(sources: readonly ToolSource[], replace?: boolean): Result<void, Refusal>;
  nested(parent: string, call: ProposedCall): Promise<CallRecord | Refusal>;
  /**
   * The kernel's decide path (T94j; ADR-316): begins `effect`'s gate effect, which the gate decides; the
   * proposal then carries the gate's ordinal. Undefined for an effect this plane did not propose.
   */
  begin(
    effect: ProposedEffect,
    context: DecisionContext,
  ): Promise<Result<EffectTicket, Refusal> | undefined>;
  /** The call begun at gate ordinal `effect`, as its proposing step presents it now. */
  proposed(effect: number): ProposedEffect | undefined;
}

/** A stop before the marker: the effect is settled already, and the call answers the kernel's stop. */
class StoppedBeforeMarker extends RefusedError {}
/** A call whose own prepare check failed: settled never dispatched, and answered with the tool's typed error. */
class NotDispatched extends RefusedError {
  constructor(
    reason: Refusal,
    readonly outcome: CallOutcome,
  ) {
    super(PART, reason);
  }
}
/** `exec` whose commands present the dispatch's credentials, once minted, as their credential environment. */
const credentialed = (
  exec: ExecHandle,
  held: { creds?: PlacementCredentials | undefined },
): ExecHandle => ({
  placement: exec.placement,
  capabilities: exec.capabilities,
  exec: (command, r, options) =>
    exec.exec(
      command,
      held.creds ? { ...r, environment: { ...r.environment, credentials: held.creds } } : r,
      options,
    ),
  readFile: (path, options) => exec.readFile(path, options),
  writeFile: (path, bytes, options) => exec.writeFile(path, bytes, options),
  list: (path, options) => exec.list(path, options),
  close: () => exec.close(),
});
/** `exec` for a check that must change nothing: its reads pass, and a command or a write is refused. */
const readOnly = (exec: ExecHandle): ExecHandle => {
  const no = () => refusal("not_dispatched", "a check before dispatch changes nothing");
  return {
    placement: exec.placement,
    capabilities: exec.capabilities,
    exec: () => Promise.resolve(no()),
    readFile: (path, options) => exec.readFile(path, options),
    writeFile: () => Promise.resolve(no()),
    list: (path, options) => exec.list(path, options),
    close: () => Promise.resolve(),
  };
};

/** A registry's sources, each provider's kept definitions in the registry's order. */
function sourcesOf(registry: ToolRegistry, keep = (_: ToolDefinition) => true): ToolSource[] {
  const by = new Map<string, ToolDefinition[]>();
  for (const t of registry.tools.filter((x) => keep(x.definition))) {
    by.set(t.provider, [...(by.get(t.provider) ?? []), t.definition]);
  }
  return [...by].map(([provider, tools]) => ({ provider, tools }));
}
/** The surface over `registry`, checked with `offersInstall`: a tool it names is left off (REQ-SEC-313; ADR-321). */
function surfaceOf(
  registry: ToolRegistry,
  inputs: Pick<ToolPlaneInputs, "mode" | "capabilities">,
): Result<{ readonly registry: ToolRegistry; readonly surface: ToolSurface }, Refusal> {
  const compile = (r: ToolRegistry) =>
    compileSurface({
      registry: r,
      toolset: inputs.mode ? effectClassToolset(r, MODE_CEILING) : "all",
      profileRules: [],
      capabilities: inputs.capabilities,
      hydrated: [],
      config: {},
    });
  const first = compile(registry);
  if (!first.ok) {
    return first;
  }
  const { nameMap } = first.value;
  const installing = new Set(offersInstall(Object.keys(nameMap)).map((n) => nameMap[n]));
  if (installing.size === 0) {
    return ok({ registry, surface: first.value });
  }
  const kept = createToolRegistry(sourcesOf(registry, (d) => !installing.has(d.id)));
  if (!kept.ok) {
    return kept;
  }
  const second = compile(kept.value);
  return second.ok ? ok({ registry: kept.value, surface: second.value }) : second;
}

/** The run's tools plane, or the surface's refusal. */
export function composedToolPlane(inputs: ToolPlaneInputs): Result<ComposedToolPlane, Refusal> {
  const { run, coding } = inputs;
  const compiled = surfaceOf(inputs.registry, inputs);
  if (!compiled.ok) {
    return compiled;
  }
  let ctx = { ...compiled.value, model: inputs.model };
  const prepared = new Map<string, { p: PreparedValid; effect: ProposedEffect }>();
  // The ids nested calls took, each kept for the run from its check on (T94n.7a, ADR-358).
  const claimed = new Set<string>();
  const ordinals = new Map<string, number>();
  let ordinal = 0;
  // The decide path's begun effects (ADR-316): each proposal's call, each call's ticket, and each
  // begun call by its gate ordinal, as its proposing step presents it.
  const calls = new WeakMap<ProposedEffect, string>();
  const tickets = new Map<string, EffectTicket>();
  const presented = new Map<number, ProposedEffect>();
  const gate = () => inputs.gate() ?? refused(refusal("not_admitted", "no run is open"));
  /** The gate's proposal of one prepared call, its intent naming its parent's gate ordinal. */
  const proposalOf = (p: PreparedValid, effect: ProposedEffect) => {
    const parent = p.parent === undefined ? undefined : ordinals.get(p.parent);
    return {
      tool: { id: p.tool.definition.id, version: p.tool.definition.version },
      spec: {
        class: p.effect.class,
        idempotency: p.tool.effect.idempotency,
        boundary: p.tool.effect.boundary,
      },
      args: effect.args,
      requirements: effect.requirements,
      origin: effect.origin,
      preview: effect.preview,
      mediation: effect.mediation,
      timeoutMs: p.timeoutMs,
      ...(parent === undefined ? {} : { parent }),
    } as never;
  };
  const reject = async (p: Exclude<PreparedCall, PreparedValid>, call: ProposedCall) => {
    // A tool-initiated call's raw call names its parent, so a resume never reads it as a batch call's answer.
    const raw = await storeJson(inputs, {
      call: call.call,
      name: call.name,
      arguments: call.argumentsJson,
      ...(p.parent === undefined ? {} : { parent: p.parent }),
    });
    await writerOf(inputs).append([rejectedDraft(p, ctx.surface, raw)]);
  };
  const refsOf = async (p: PreparedValid): Promise<ProposedEffect> => {
    const args = await storeJson(inputs, p.args);
    return {
      origin: "model",
      effect: { run, ordinal: (ordinal += 1) },
      args,
      argsDigest: args.digest,
      requirements: p.requirements,
      effectClass: p.effect.class,
      preview: await storeJson(inputs, { ...p.preview, model: p.model } as unknown as JsonValue),
      mediation: MEDIATION,
    } as unknown as ProposedEffect;
  };
  /** The adapter from `dispatch`'s effects seam to `gate`, the permit's (the run's) effect gate, for one call. */
  const adapter = (
    p: PreparedValid,
    gate: EffectGate,
    exec: ExecHandle,
    signal: AbortSignal | undefined,
    stopped: StopReading,
    authorization: Authorization | undefined,
    held?: { creds?: PlacementCredentials | undefined },
    read?: { facts?: readonly EventDraft[]; permit?: DispatchPermit },
  ) => {
    let ticket: EffectTicket | undefined = tickets.get(p.call);
    const tool = p.tool.definition.id;
    return {
      async begin(effect: ProposedEffect) {
        // A call the decide path began continues its effect; a nested call begins its own here.
        if (!ticket) {
          const t = await gate.begin(proposalOf(p, effect), await inputs.context(run, effect));
          if (!t.ok) {
            refused(t.error);
          }
          ticket = (t as Extract<typeof t, { ok: true }>).value;
          ordinals.set(p.call, ticket.effect.ordinal);
        }
        const call = { tool, args: p.args, timeoutMs: p.timeoutMs };
        const precondition = await coding.prepare(call, { exec, ...(signal ? { signal } : {}) });
        if (!precondition && p.tool.effect.idempotency === "precondition" && !signal?.aborted) {
          // Its own check already fails (a stale pre-image, an old text not found): never dispatched,
          // and the model is answered with the tool's typed error from that same check (ADR-302).
          const failed = await coding.run(call, { exec: readOnly(exec) });
          const s = await gate.settle(ticket.effect.ordinal, {
            kind: "abandoned",
            tool,
            reason: "cancelled",
          } as never);
          if (!s.ok) {
            refused(s.error);
          }
          const error =
            failed.kind === "error"
              ? failed
              : { errorClass: "precondition_failed", message: "the call's own check failed" };
          throw new NotDispatched(refusal("not_dispatched", "its own check failed"), {
            kind: "tool_error",
            tool,
            errorClass: error.errorClass,
            message: await storeJson(inputs, error.message ?? ""),
          } as CallOutcome);
        }
        // prepare's digest pair; a create's pre-image is `absent`, which the marker's revision 2
        // records (ADR-302 decision 4). The run seam's type still reads a digest: widening it sizes
        // `contracts` major (REC.2).
        const begun = ticket;
        // An asked call, approved since, is re-checked at dispatch with the authorization it was
        // approved under (REQ-POS-806), and its use's stage C commits in the marker's group (ADR-317).
        const asked = begun.verdict === "ask";
        const preparation: EffectPreparation | undefined =
          precondition || asked
            ? {
                ...(precondition
                  ? { precondition: { pre: precondition.pre as Digest, post: precondition.post } }
                  : {}),
                ...(asked && authorization
                  ? {
                      recheck: {
                        authorization: inputs.current?.(authorization) ?? authorization,
                        input: {
                          value: p.args,
                          digest: effect.argsDigest as never,
                          schema: p.tool.definition.model.input.schema,
                        },
                      },
                    }
                  : {}),
              }
            : undefined;
        const send = (hook?: MarkerHook) =>
          gate.dispatch(
            begun,
            hook ? { ...preparation, hook } : preparation,
            signal ? { signal } : undefined,
          );
        const d = await (
          asked && inputs.use ? inputs.use(begun.effect.ordinal, send) : send()
        ).catch((e: unknown) => {
          if (!signal?.aborted) {
            throw e;
          }
          return undefined;
        });
        if (d === undefined || (!d.ok && signal?.aborted)) {
          // Stopped before its marker: never dispatched, so the effect is abandoned.
          const s = await gate.settle(ticket.effect.ordinal, {
            kind: "abandoned",
            tool,
            reason: "cancelled",
          } as never);
          throw new StoppedBeforeMarker(
            PART,
            s.ok ? refusal("cancelled", "stopped before its marker") : s.error,
          );
        }
        if (!d.ok && asked) {
          // An approved call whose re-check or use is refused is never dispatched: it is answered as
          // denied, and its effect settles once (the gate settles a re-check's deny itself).
          // A re-check's deny is settled already (`effect_settled` then); a refused use is not.
          await gate.settle(begun.effect.ordinal, {
            kind: "abandoned",
            tool,
            reason: "recheck_denied",
          } as never);
          const record = (d.error as UseRefusal).record;
          throw new NotDispatched(
            d.error,
            (record
              ? { kind: "denied", tool, decision: record }
              : {
                  kind: "tool_error",
                  tool,
                  errorClass: "recheck_denied",
                  message: await storeJson(inputs, d.error.reason),
                }) as CallOutcome,
          );
        }
        if (!d.ok) {
          refused(d.error);
        }
        // The call's own dispatch permit, which a skill script runs its one attempt under (ADR-353).
        if (read) {
          read.permit = (d as Extract<typeof d, { ok: true }>).value;
        }
        // After the marker, the placement's credentials under the call's gate ordinal (ADR-318).
        const creds = held && inputs.credentials;
        if (creds) {
          const ordinal = begun.effect.ordinal;
          const minted = await creds.open(ordinal, p.timeoutMs);
          if (!minted.ok) {
            await creds.close(ordinal);
            const outcome = {
              kind: "tool_error",
              tool,
              errorClass: "sandbox_refused",
              message: await storeJson(inputs, minted.error.reason),
            } as CallOutcome;
            const s = await gate.settle(ordinal, outcome as never);
            if (!s.ok) {
              refused(s.error);
            }
            throw new NotDispatched(minted.error, outcome);
          }
          held.creds = minted.value;
        }
      },
      async settle(
        _effect: ProposedEffect,
        outcome: CallOutcome,
        facts?: { readonly spill?: readonly HandleBinding[] },
      ) {
        // The kernel's applied stop (ADR-225), never the placement's (SD-139; D-T69-6). One that nobody
        // acknowledged says so, and above `observe` the gate settles it `unknown` (K3 §4.7 rule 3; ADR-458).
        const killed = stopped.killed();
        const applied = signal?.aborted
          ? {
              kind: "timeout",
              tool,
              stop: killed ? "hard" : "cooperative",
              acknowledged: !killed && !stopped.late() && !unacknowledged(outcome),
            }
          : outcome;
        // A spilled call's bindings commit in its settle's group, whatever outcome it applies, on the
        // run's own gate: `settleWithSpill` keys on the gate effects built, not the kernel's proxy.
        // Every other settle goes through the permit's gate, as before (ADR-304).
        const ordinal = (ticket as EffectTicket).effect.ordinal;
        const spill = facts?.spill ?? [];
        if (read?.facts?.length) {
          inputs.facts?.(ordinal, read.facts);
        }
        try {
          const s =
            spill.length > 0
              ? await settleWithSpill(inputs.gate() ?? gate, ordinal, applied as never, spill)
              : await gate.settle(ordinal, applied as never);
          if (!s.ok) {
            refused(s.error);
          }
        } finally {
          // After the settle, the dispatch's credentials are revoked (ADR-318).
          if (held?.creds) {
            held.creds = undefined;
            await inputs.credentials?.close(ordinal);
          }
        }
      },
    };
  };
  /** `exec`, observed: whether a command it ran was killed, and whether one is running. */
  const observed = (exec: ExecHandle) => {
    let killed = false;
    let commands = 0;
    const handle: ExecHandle = {
      placement: exec.placement,
      capabilities: exec.capabilities,
      async exec(command, request, options) {
        commands += 1;
        try {
          const r = await exec.exec(command, request, options);
          if (r.kind === "completed" && r.completion.exit.kind === "killed") {
            killed = true;
          }
          return r;
        } finally {
          commands -= 1;
        }
      },
      readFile: (path, options) => exec.readFile(path, options),
      writeFile: (path, bytes, options) => exec.writeFile(path, bytes, options),
      list: (path, options) => exec.list(path, options),
      close: () => exec.close(),
    };
    return { handle, killed: () => killed, running: () => commands > 0 };
  };
  const seams = (
    p: PreparedValid,
    g: EffectGate,
    exec: ExecHandle,
    signal?: AbortSignal,
    authorization?: Authorization,
    nested = false,
  ) => {
    // A nested call runs under its parent's credentials and origin: one placement holds one origin. A
    // skill script mints nothing: its command is admitted third-party code (ADR-353).
    const held: { creds?: PlacementCredentials | undefined } | undefined =
      !nested &&
      inputs.credentials &&
      runsInPlacement(p.tool.definition) &&
      p.tool.definition.id !== SKILL_SCRIPT_TOOL
        ? {}
        : undefined;
    const o = observed(held ? credentialed(exec, held) : exec);
    const prov = p.tool.definition.provenance as {
      readonly kind: string;
      readonly server?: string;
    };
    const mcp =
      prov.kind === "mcp" && prov.server !== undefined ? inputs.mcp?.(prov.server) : undefined;
    const skill = inputs.skills?.(p.tool.provider);
    const read: { facts?: readonly EventDraft[]; permit?: DispatchPermit } = {};
    const effect = () => (prepared.get(p.call) as { effect: ProposedEffect }).effect;
    const skilled: ToolExecutor | undefined =
      skill &&
      (async (call) => {
        // `dispatch` begins the effect, so its adapter holds the permit, before it executes.
        const r = await skill({
          call,
          permit: read.permit,
          exec: o.handle,
          proposal: proposalOf(p, effect()) as EffectProposal,
          context: await inputs.context(run, effect()),
        });
        read.facts = r.facts;
        return r.run;
      });
    const execute = mcp ?? skilled ?? coding.executor(o.handle);
    let late = false;
    const stopped: StopReading = { killed: o.killed, late: () => late };
    return {
      context: async () => inputs.context(run, effect()),
      refs: async () => effect(),
      approve: async () => "cancelled" as const,
      reject: async () => undefined,
      effects: adapter(p, g, o.handle, signal, stopped, authorization, held, read),
      execute: signal
        ? graced(execute, signal, inputs.timer ?? hostTimer, o.running, () => void (late = true))
        : execute,
      content: (v: JsonValue) => storeJson(inputs, v),
    };
  };
  const plane: ComposedToolPlane = {
    get surface() {
      return ctx.surface;
    },
    extend(sources, replace = false) {
      const replaced = new Set(replace ? sources.map((s) => s.provider) : []);
      const kept = sourcesOf(ctx.registry).filter((s) => !replaced.has(s.provider));
      const registry = createToolRegistry([...kept, ...sources]);
      const next = registry.ok ? surfaceOf(registry.value, inputs) : registry;
      if (!next.ok) {
        return next;
      }
      ctx = { ...ctx, ...next.value };
      return ok(undefined);
    },
    async propose(c: PlaneCall): Promise<Proposal> {
      if (!c.proposed) {
        return { outcome: { kind: "rejected", rejection: "unknown_tool", errors: [] } as never };
      }
      const [p] = await intake([c.proposed], ctx);
      if (!p?.valid) {
        await reject(p as Exclude<PreparedCall, PreparedValid>, c.proposed);
        return { outcome: (p as Exclude<PreparedCall, PreparedValid>).outcome as CallOutcome };
      }
      const effect = await refsOf(p);
      prepared.set(p.call, { p, effect });
      calls.set(effect, p.call);
      const command = commandOf(p);
      return { effect, tool: p.tool.definition.id, ...(command ? { command } : {}) } as Proposal;
    },
    async execute(c, permit, options) {
      const entry = c.proposed ? prepared.get(c.proposed.call) : undefined;
      if (!entry || !permit.exec || !permit.effects) {
        return refused(
          refusal("seam_missing", "a permitted call runs under its permit's handle and gate"),
        );
      }
      const signal = options?.signal;
      try {
        const record = await dispatch(entry.p, {
          ...seams(entry.p, permit.effects, permit.exec, signal, permit.authorization),
          decide: {
            decide: async () => ({ verdict: "permit", authorization: permit.authorization }),
          },
        } as never);
        return record.outcome;
      } catch (e) {
        if (e instanceof NotDispatched) {
          return e.outcome;
        }
        if (e instanceof StoppedBeforeMarker) {
          return {
            kind: "timeout",
            tool: entry.p.tool.definition.id,
            stop: "cooperative",
            acknowledged: true,
          } as CallOutcome;
        }
        throw e;
      }
    },
    // The calls the kernel rejects itself (ADR-309 decision 11), recorded as an intake rejection is, the
    // raw call stored as content, so the P-transcript answers each (ADR-310). An invoke has no proposal.
    async rejected(c, outcome) {
      if (outcome.kind !== "rejected") {
        return;
      }
      const prepared = {
        valid: false,
        call: c.proposed?.call ?? "",
        surfaceName: c.proposed?.name ?? c.tool,
        model: inputs.model,
        origin: "model",
        depth: 0,
        outcome,
        repairsTried: [],
        nearest: [],
        text: "",
      } as unknown as Exclude<PreparedCall, PreparedValid>;
      if (c.proposed) {
        await reject(prepared, c.proposed);
        return;
      }
      const raw = await storeJson(inputs, { name: c.tool });
      await writerOf(inputs).append([rejectedDraft(prepared, ctx.surface, raw)]);
    },
    async refused(c, why) {
      // A call the kernel refuses after its decision was begun is never dispatched: abandoned (ADR-316).
      const begun = c.proposed ? tickets.get(c.proposed.call) : undefined;
      if (begun) {
        await gate().settle(begun.effect.ordinal, {
          kind: "abandoned",
          tool: c.tool,
          reason: "cancelled",
        } as never);
      }
      return {
        kind: "tool_error",
        tool: c.tool,
        errorClass: "sandbox_refused",
        message: await storeJson(inputs, why.reason),
      } as CallOutcome;
    },
    async begin(effect, context) {
      const call = calls.get(effect);
      const entry = call === undefined ? undefined : prepared.get(call);
      if (!entry) {
        return undefined;
      }
      // A model-proposed call's intent at revision 2: its stored preview and its tool-call id (D-T68-5; ADR-358).
      const t = await beginWithPreview(gate(), proposalOf(entry.p, effect), context, entry.p.call);
      if (!t.ok) {
        return t;
      }
      tickets.set(entry.p.call, t.value);
      ordinals.set(entry.p.call, t.value.effect.ordinal);
      // The proposal carries the gate's ordinal from its decision on (F1): one number for the call's
      // intent, its approval request, stages B and C and its resume.
      (effect as { effect: ProposedEffect["effect"] }).effect = t.value.effect;
      presented.set(t.value.effect.ordinal, effect);
      return t;
    },
    proposed: (n) => presented.get(n),
    async nested(parent, call) {
      const from = prepared.get(parent);
      if (!from) {
        return refusal("unknown_parent", "a nested call names a call this run proposed");
      }
      // An id this run prepared or a nested call claimed is refused before intake, recording nothing, so
      // no nested call reads another call's ticket or overwrites its entry; the claim is taken before any
      // await, so of two concurrent calls with one id only the first passes (T94n.7a, ADR-358).
      if (prepared.has(call.call) || claimed.has(call.call)) {
        return refusal("duplicate_call", "a nested call's id names a call this run already holds");
      }
      claimed.add(call.call);
      const q = await intakeNested(from.p, call, ctx);
      if ("refused" in q) {
        return refusal(q.refused, `a call ${String(q.depth)} tools deep is past the nesting bound`);
      }
      if (!q.valid) {
        await reject(q, call);
        return {
          call: q.call,
          outcome: q.outcome,
          depth: q.depth,
          repairs: q.repairsTried,
          model: q.model,
        } as CallRecord;
      }
      const effect = await refsOf(q);
      prepared.set(q.call, { p: q, effect });
      return dispatch(q, {
        ...seams(q, gate(), inputs.placement, undefined, undefined, true),
        decide: inputs.decide,
      } as never);
    },
  };
  return ok(plane);
}

/** The built-ins recovery re-executes: each idempotent under the precondition its first marker recorded. */
const REEXECUTED: readonly string[] = ["write", "edit"];
const isObject = (v: JsonValue): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);
/**
 * A first attempt's precondition read for the built-ins (T94n.2b; ADR-342): a recorded `write` or `edit`
 * with no marker, rebuilt from its intent's arguments, read by `coding.prepare` on `exec`, the fresh path's
 * read. Its answer is the fresh path's own test: a precondition; the call's own check failed, when
 * `prepare` gives none with the signal not aborted; else no read possible, as for any other tool,
 * arguments the store cannot read, or a throw.
 */
export function builtinPrecondition(
  inputs: Pick<ToolPlaneInputs, "reader" | "coding">,
  exec: ExecHandle,
): NonNullable<EffectGateDeps["firstPrecondition"]> {
  return async ({ intent }, options) => {
    const tool = intent.tool.id as string;
    const signal = callSignal(options);
    try {
      const read = REEXECUTED.includes(tool)
        ? await inputs.reader.content(intent.args as never)
        : undefined;
      const args =
        read?.state === "ok"
          ? (JSON.parse(new TextDecoder().decode(read.bytes)) as JsonValue)
          : undefined;
      if (args === undefined || !isObject(args)) {
        return { kind: "unreadable" };
      }
      const call = { tool, args, timeoutMs: intent.timeoutMs };
      const precondition = await inputs.coding.prepare(call, {
        exec,
        ...(signal ? { signal } : {}),
      });
      if (precondition) {
        return { kind: "read", precondition: precondition as never };
      }
      return signal?.aborted ? { kind: "unreadable" } : { kind: "check_failed" };
    } catch {
      return { kind: "unreadable" };
    }
  };
}
/**
 * Recovery's adapter for the built-ins (T94n; ADR-335; D-T69-5): a recorded `write` or `edit` is rebuilt
 * from its intent's arguments through `tools`' `intake` over the run's surface, so its requirements are
 * the ones its first proposal derived, and re-run through `dispatch` under recovery's permit. Its call
 * runs on `exec` with the authorization recovery re-decided and the precondition the first marker
 * recorded, so a file already at its post-image reports `alreadyApplied`. Recovery's gate writes the
 * attempt's marker and settle, so the adapter begins and settles nothing. Any other tool is not rebuilt.
 */
export function builtinRecovery(inputs: ToolPlaneInputs, exec: ExecHandle) {
  const compiled = surfaceOf(inputs.registry, inputs);
  return async (ordinal: number, intent: EffectIntendedBody, args: JsonValue) => {
    const tool = intent.tool.id;
    const surface = compiled.ok ? compiled.value : undefined;
    const name = Object.entries(surface?.surface.nameMap ?? {}).find(([, id]) => id === tool)?.[0];
    if (!surface || name === undefined || !REEXECUTED.includes(tool) || !isObject(args)) {
      return undefined;
    }
    const call = `recovery-${String(ordinal)}`;
    const [p] = await intake(
      [{ type: "tool_call", call, name, argumentsJson: JSON.stringify(args), parsed: args }],
      { ...surface, model: inputs.model },
    );
    if (!p?.valid) {
      return undefined;
    }
    const presented = {
      effect: { run: inputs.run, ordinal },
      args: intent.args,
      argsDigest: intent.delivery.argsDigest,
      requirements: p.requirements,
      origin: "model",
      effectClass: intent.delivery.class,
      preview: intent.args,
      mediation: MEDIATION,
    } as unknown as ProposedEffect;
    return {
      presented,
      async execute(permit: DispatchPermit, authorization: Authorization | undefined) {
        let outcome: CallOutcome | undefined;
        const run: BuiltinRun = {
          exec,
          ...(authorization ? { authorization } : {}),
          ...(permit.precondition ? { precondition: permit.precondition as never } : {}),
          signal: permit.signal,
        };
        const seams: DispatchSeams = {
          // Recovery's revalidation already permitted the effect: `dispatch` runs the call it permits.
          decide: { decide: async () => ({ verdict: "permit", authorization }) as Decision },
          context: async () => inputs.context(inputs.run, presented),
          refs: async () => presented,
          approve: async () => "cancelled",
          reject: async () => undefined,
          // Recovery's gate writes the attempt's marker and its settle: the adapter takes the outcome.
          effects: {
            begin: async () => undefined,
            settle: async (_effect, o) => void (outcome = o),
          },
          execute: (c) => inputs.coding.run({ tool, args: c.args, timeoutMs: c.timeoutMs }, run),
          content: (v) => storeJson(inputs, v),
        };
        await dispatch(p, seams);
        return outcome as unknown as EffectOutcome;
      },
    };
  };
}
