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
 *   kernel's kill ended its command, else `cooperative`; one stopped before its marker settles
 *   `abandoned`/`cancelled`, as only a never-dispatched effect may;
 * - `refused` answers the kernel's refusal as the call's typed tool result;
 * - `nested` takes a call a tool initiates (`intakeNested`) through the run's decision point, its
 *   intent naming its parent's gate ordinal.
 */
import {
  type ContentRef,
  type Digest,
  type JsonObject,
  type JsonValue,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  ok,
  refusal,
} from "@heniochos/contracts";
import type {
  DecisionContext,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { ExecHandle, HolderGeneration } from "@heniochos/contracts/compute";
import type { CallOutcome } from "@heniochos/contracts/harness";
import type { ModelCapabilities } from "@heniochos/contracts/model";
import type { EffectGate, EffectTicket } from "@heniochos/contracts/run";
import type { HandleBinding } from "@heniochos/contracts/harness";
import { HANDLE_TABLE, type HandleTable, bindHandles, readHandle } from "@heniochos/context";
import { settleWithSpill } from "@heniochos/effects";
import {
  MODE_CEILING,
  type PlaneCall,
  type Proposal,
  type RunMode,
  type ToolPlane,
} from "@heniochos/kernel";
import type { LedgerStreamReader, LedgerWriter } from "@heniochos/ledger";
import {
  type CallRecord,
  type CodingTools,
  type OutputBudget,
  type PreparedCall,
  type PreparedValid,
  type ProposedCall,
  type SpillSeam,
  type ToolRegistry,
  type ToolSurface,
  codingTools,
  compileSurface,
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

/** One run's built-ins: `codingTools` over the placement's workspace root and fresh holder generation, the plan's output knob and the final output's `submit` schema. */
export function runCodingTools(
  config: {
    readonly root: string;
    readonly fence: HolderGeneration;
    readonly output?: OutputBudget;
    readonly submit?: JsonObject;
  },
  store: RunStore,
): CodingTools {
  return codingTools(
    {
      root: config.root,
      fence: config.fence,
      ...(config.output ? { output: config.output } : {}),
      ...(config.submit ? { submit: config.submit } : {}),
    },
    { spill: runSpill(store) },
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
}
/** The run's plane, its surface, and the path a tool-initiated call takes. */
export interface ComposedToolPlane extends ToolPlane {
  readonly surface: ToolSurface;
  nested(parent: string, call: ProposedCall): Promise<CallRecord | Refusal>;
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

/** The run's tools plane, or the surface's refusal. */
export function composedToolPlane(inputs: ToolPlaneInputs): Result<ComposedToolPlane, Refusal> {
  const { run, registry, coding } = inputs;
  const compiled = compileSurface({
    registry,
    toolset: inputs.mode ? effectClassToolset(registry, MODE_CEILING) : "all",
    profileRules: [],
    capabilities: inputs.capabilities,
    hydrated: [],
    config: {},
  });
  if (!compiled.ok) {
    return compiled;
  }
  const surface = compiled.value;
  const ctx = { registry, surface, model: inputs.model };
  const prepared = new Map<string, { p: PreparedValid; effect: ProposedEffect }>();
  const ordinals = new Map<string, number>();
  let ordinal = 0;
  const gate = () => inputs.gate() ?? refused(refusal("not_admitted", "no run is open"));
  const reject = async (p: Exclude<PreparedCall, PreparedValid>, call: ProposedCall) => {
    const raw = await storeJson(inputs, {
      call: call.call,
      name: call.name,
      arguments: call.argumentsJson,
    });
    await writerOf(inputs).append([rejectedDraft(p, surface, raw)]);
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
    killed: () => boolean,
  ) => {
    let ticket: EffectTicket | undefined;
    const tool = p.tool.definition.id;
    return {
      async begin(effect: ProposedEffect) {
        const parent = p.parent === undefined ? undefined : ordinals.get(p.parent);
        const t = await gate.begin(
          {
            tool: { id: tool, version: p.tool.definition.version },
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
          } as never,
          await inputs.context(run, effect),
        );
        if (!t.ok) {
          refused(t.error);
        }
        ticket = (t as Extract<typeof t, { ok: true }>).value;
        ordinals.set(p.call, ticket.effect.ordinal);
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
        const preparation = precondition
          ? { precondition: { pre: precondition.pre as Digest, post: precondition.post } }
          : undefined;
        const d = await gate
          .dispatch(ticket, preparation, signal ? { signal } : undefined)
          .catch((e: unknown) => {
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
        if (!d.ok) {
          refused(d.error);
        }
      },
      async settle(
        _effect: ProposedEffect,
        outcome: CallOutcome,
        facts?: { readonly spill?: readonly HandleBinding[] },
      ) {
        // The kernel's applied stop (ADR-225), never the placement's (SD-139; D-T69-6).
        const applied = signal?.aborted
          ? {
              kind: "timeout",
              tool,
              stop: killed() ? "hard" : "cooperative",
              acknowledged: !killed(),
            }
          : outcome;
        // A spilled call's bindings commit in its settle's group, whatever outcome it applies, on the
        // run's own gate: `settleWithSpill` keys on the gate effects built, not the kernel's proxy.
        // Every other settle goes through the permit's gate, as before (ADR-304).
        const ordinal = (ticket as EffectTicket).effect.ordinal;
        const spill = facts?.spill ?? [];
        const s =
          spill.length > 0
            ? await settleWithSpill(inputs.gate() ?? gate, ordinal, applied as never, spill)
            : await gate.settle(ordinal, applied as never);
        if (!s.ok) {
          refused(s.error);
        }
      },
    };
  };
  /** `exec`, observed: whether a command it ran was killed. */
  const observed = (exec: ExecHandle) => {
    let killed = false;
    const handle: ExecHandle = {
      placement: exec.placement,
      capabilities: exec.capabilities,
      async exec(command, request, options) {
        const r = await exec.exec(command, request, options);
        if (r.kind === "completed" && r.completion.exit.kind === "killed") {
          killed = true;
        }
        return r;
      },
      readFile: (path, options) => exec.readFile(path, options),
      writeFile: (path, bytes, options) => exec.writeFile(path, bytes, options),
      list: (path, options) => exec.list(path, options),
      close: () => exec.close(),
    };
    return { handle, killed: () => killed };
  };
  const seams = (p: PreparedValid, g: EffectGate, exec: ExecHandle, signal?: AbortSignal) => {
    const o = observed(exec);
    return {
      context: async () =>
        inputs.context(run, (prepared.get(p.call) as { effect: ProposedEffect }).effect),
      refs: async () => (prepared.get(p.call) as { effect: ProposedEffect }).effect,
      approve: async () => "cancelled" as const,
      reject: async () => undefined,
      effects: adapter(p, g, o.handle, signal, o.killed),
      execute: coding.executor(o.handle),
      content: (v: JsonValue) => storeJson(inputs, v),
    };
  };
  const plane: ComposedToolPlane = {
    surface,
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
      const args = p.args as { readonly argv?: readonly string[]; readonly command?: string };
      const command =
        p.tool.definition.id !== "shell"
          ? undefined
          : args.argv
            ? ({ kind: "argv", argv: args.argv } as const)
            : ({ kind: "script", script: args.command ?? "" } as const);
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
          ...seams(entry.p, permit.effects, permit.exec, signal),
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
      await writerOf(inputs).append([rejectedDraft(prepared, surface, raw)]);
    },
    refused: async (c, why) =>
      ({
        kind: "tool_error",
        tool: c.tool,
        errorClass: "sandbox_refused",
        message: await storeJson(inputs, why.reason),
      }) as CallOutcome,
    async nested(parent, call) {
      const from = prepared.get(parent);
      if (!from) {
        return refusal("unknown_parent", "a nested call names a call this run proposed");
      }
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
      return dispatch(q, { ...seams(q, gate(), inputs.placement), decide: inputs.decide } as never);
    },
  };
  return ok(plane);
}
