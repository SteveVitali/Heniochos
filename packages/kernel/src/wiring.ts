/**
 * The kernel's authority and sandbox seams, C0 slice (T64a; ADR-221; spec §9.6; K1 §3.3, §6.3). The
 * kernel holds no authority and builds no sandbox profile: everything it uses from `authority`,
 * `sandbox`, `effects` and `ledger` arrives through these injected seams, typed in `contracts`, which the
 * composition binds (T94).
 * - **Admission** (D-T49-4; REQ-KRN-126): one call per run, before the header commits. The composition
 *   runs authority's admission over the run's sandbox backend, probing once, and answers with the probe
 *   reports and the `authority.grants.bound` body the header records; the kernel judges the probe and
 *   the body's bounds, then reports the committed record back. The same probe judgement decides whether
 *   an `any` strategy's run is admitted with enforcement, and so offered the handle (ADR-288).
 * - **Effects** (D-T55-6, D-T56-5; REQ-DX-151): the tools plane proposes each call's effect, the kernel
 *   decides it through the run's `DecisionPoint` with the injected decision context, and only a permit
 *   reaches the plane's executor, with its `Authorization` stamped on every command through `ExecHandle`.
 * - **The workspace** (D-T48-3): the materialise hook, awaited once before a placement's first command.
 * - **The mode** (A-11; REQ-POS-1306): read-only and plan runs keep only tools at or below `observe`
 *   through `effectClassToolset`, and the mode is recorded and handed to the admission seam.
 */
import {
  type CallOptions,
  type Decimal,
  type RecordRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  type SchemaRef,
  refusal,
} from "@heniochos/contracts";
import {
  type Authorization,
  type CapabilityRequirement,
  type DecisionContext,
  GRANTS_BOUND_LIMITS,
  type GrantsBoundBodyV4,
  type ProposedEffect,
} from "@heniochos/contracts/authority";
import type { Command, ExecHandle, ProbeReport } from "@heniochos/contracts/compute";
import type { Spawner } from "@heniochos/contracts/coordination";
import type {
  CallOutcome,
  Directive,
  RunSpec,
  StrategyBoundBody,
} from "@heniochos/contracts/harness";
import type { ModelEvent } from "@heniochos/contracts/model";
import {
  BUDGET_METERS,
  type BudgetDimension,
  type EffectGate,
  type EventSink,
} from "@heniochos/contracts/run";
import { type ToolRegistry, effectClassToolset, mangle } from "@heniochos/tools";

type Awaitable<T> = T | Promise<T>;
type ToolCall = Extract<ModelEvent, { type: "tool_call" }>;

/** The minimal C0 structural modes (REQ-POS-1306; A-11), recorded on `kernel.strategy.bound`. */
export type RunMode = NonNullable<StrategyBoundBody["mode"]>;
export const RUN_MODES: readonly RunMode[] = Object.freeze(["read-only", "plan"]);
/** The highest effect class a tool keeps in a read-only or plan run (A-11): no write-class tool reaches the model or the plane. */
export const MODE_CEILING = "observe";

/** One call of a dispatch or invoke directive, as the tools plane receives it. */
export interface PlaneCall {
  readonly directive: Extract<Directive, { kind: "dispatch" | "invoke" }>;
  /** The model's proposed call, for a dispatch; an invoke has none. */
  readonly proposed?: ToolCall;
  /** The tool as the call names it: a dispatch's surface name, an invoke's tool id. */
  readonly tool: string;
  readonly at: { readonly run: RunRef; readonly turn: number; readonly step: number };
}
/** The facts the run's decision point reads for one proposal (D-T55-6): the plane's, and an exec call's command as given. Structurally `authority`'s `DecideFacts`. */
export type ProposalFacts = {
  readonly command?: string | readonly string[];
  readonly [fact: string]: unknown;
};
/** One call as the plane proposes it: the effect the decision point decides, its tool and any command; or the typed outcome of a call that proposes none (an unknown tool, invalid arguments). */
export type Proposal =
  | {
      readonly effect: ProposedEffect;
      readonly tool: string;
      readonly command?: Command;
      readonly facts?: ProposalFacts;
    }
  | { readonly outcome: CallOutcome };
/**
 * A permitted call's means: its effect, its `Authorization`, the run's `ExecHandle` under it for an `exec`
 * strategy, or an `any` one whose run's placement is admitted with enforcement (ADR-288), the run's `Spawner`, whose children a cancellation reaches (T65), and the run's
 * effect gate (`RunEnv.effects`), the one path a side-effecting call runs through: its intent and class
 * commit before any dispatch (REQ-POS-208; T78). The kernel never runs a call above `pure` without it.
 */
export interface Permit {
  readonly effect: ProposedEffect;
  readonly authorization: Authorization;
  readonly exec?: ExecHandle;
  readonly spawn?: Spawner;
  readonly effects?: EffectGate;
}
/** The tools plane (the composition binds it to `tools`' intake and output and the effect gate; T94). */
export interface ToolPlane {
  propose(call: PlaneCall): Awaitable<Proposal>;
  /** Runs a permitted call; its only command path is `permit.exec`. One outcome per call; `options.signal` is the kernel's cooperative stop (K1 §5.8, §5.10). */
  execute(call: PlaneCall, permit: Permit, options?: CallOptions): Promise<CallOutcome>;
  /** The typed tool result of a call the kernel refuses to dispatch (K1 row 24): a weaker sandbox mode at C0. */
  refused(call: PlaneCall, why: Refusal): Awaitable<CallOutcome>;
  /**
   * A call the kernel rejects itself, never proposed, with the outcome the model is answered with (T94g;
   * ADR-309): a truncated call's `truncated_arguments` (no directive yet), an unknown or mode-filtered
   * tool's `unknown_tool`, a malformed call's `unparseable`. The plane records it; the kernel writes no
   * record. Without it, the kernel answers these calls as before.
   */
  rejected?(
    call: Omit<PlaneCall, "directive"> & Partial<Pick<PlaneCall, "directive">>,
    outcome: CallOutcome,
  ): Awaitable<void>;
}
/** Each decision's inputs (D-T56-5, D-T55-6): its context, current at the call, and the proposal's facts, which the decision point reads back for that effect. */
export interface DecisionInputs {
  context(run: RunRef, effect: ProposedEffect): Awaitable<DecisionContext>;
  facts?(effect: ProposedEffect, facts: ProposalFacts): void;
}

/** What the admission seam is given: the run, its spec, its mode for the sandbox binding's variant pick (D-T61-4), and the run's part sink. */
export interface AdmissionRequest {
  readonly run: RunRef;
  readonly spec: RunSpec;
  readonly mode?: RunMode;
  /** Appends the sandbox's own kinds on the run's stream, once the header is committed and until the terminal; `MacosBackendDeps.record` binds to it (D-T61-4, D-T46-7). */
  readonly sink: EventSink;
}
/** The admission seam's answer: no profile, only the probe reports and the grants to record; or authority's typed refusal by its K1 reason. */
export type AdmissionAnswer =
  | {
      readonly kind: "admitted";
      readonly probes: readonly ProbeReport[];
      readonly grantsBound?: { readonly schema: SchemaRef; readonly payload: GrantsBoundBodyV4 };
    }
  | {
      readonly kind: "refused";
      readonly cause:
        "denied" | "enforcement_unavailable" | "definition_invalid" | "unsupported_requirement";
      readonly refusal: Refusal;
    };
/**
 * The late admission's answer (ADR-320): admitted, or refused by one of the two causes whose inputs a
 * run has only after its header (a required MCP server's failure, REQ-KRN-434; the static prefix,
 * D-T67-3), with its refusal.
 */
export type LateAdmissionAnswer =
  | { readonly kind: "admitted" }
  | {
      readonly kind: "refused";
      readonly cause: "unsupported_requirement" | "budget_insufficient";
      readonly refusal: Refusal;
    };
export interface KernelAdmission {
  admit(request: AdmissionRequest): Promise<AdmissionAnswer>;
  /** After the header: the committed `authority.grants.bound`, or why it was not committed (authority's header seam settles with it). */
  recorded?(run: RunRef, outcome: Result<RecordRef, Refusal>): void;
  /**
   * The late admission (T94k.1; ADR-320): awaited once per fresh run, on its first turn after `openTurn`
   * and before the turn's first boundary and model step, so after the header, the writer's hand-over and
   * the mode's tool set. A refusal ends the run `refused/<cause>` through the admission facts; a throw or
   * an untyped answer ends it `refused/enforcement_unavailable`. A resumed run never calls it.
   */
  late?(run: RunRef): Promise<LateAdmissionAnswer>;
}
/** D-T48-3's hook: materialises the placement's workspace, resolving null once its body is committed, or the refusal that holds every command. */
export type Materialize = (placement: string) => Promise<Refusal | null>;

/** A budget extension, requested as `capability@2`'s `budget.extend` over the dimension's meter (REQ-DX-151; K1 §5.5 rule 9). */
export const budgetExtension = (dimension: BudgetDimension, by: Decimal): CapabilityRequirement =>
  ({
    kind: "budget.extend",
    scope: { dimension: BUDGET_METERS[dimension], by },
  }) as CapabilityRequirement;

/** The first `GRANTS_BOUND_LIMITS` bound the body passes, refused before the header commits (T56a; with the code authority's `admit` gives it). */
export function grantsBoundIssue(payload: GrantsBoundBodyV4): Refusal | undefined {
  for (const [member, max] of Object.entries(GRANTS_BOUND_LIMITS)) {
    const v = (payload as unknown as Record<string, unknown>)[member];
    if (!Array.isArray(v) || v.length > max) {
      return refusal("bounds_exceeded", `authority.grants.bound holds at most ${max} ${member}`, [
        "grantsBound",
        member,
      ]);
    }
  }
  return undefined;
}
/** Why an `exec` run is refused at admission (REQ-KRN-126), and an `any` run is not admitted with enforcement (ADR-288): no probe report, or one reporting no enforcement; C0 records no weaker grant. */
export function probeIssue(probes: readonly ProbeReport[] | undefined): Refusal | undefined {
  const at = probes?.findIndex((p) => p?.level === "none") ?? -1;
  if (!probes?.length) {
    return refusal(
      "enforcement_unavailable",
      "a command-requiring run needs an enforcement probe, and the admission seam reported none",
      ["admission", "probes"],
    );
  }
  return at >= 0
    ? refusal(
        "enforcement_unavailable",
        "the sandbox's enforcement probe reports none, and C0 records no weaker grant",
        ["admission", "probes", at],
      )
    : undefined;
}
/** The capability kinds whose C0 built-ins run through `ExecHandle` (`tools`' coding.ts; ADR-221 decision 6): a command, a file read and a file write. */
const COMMAND_PATH_KINDS: readonly string[] = Object.freeze(["exec", "fs.read", "fs.write"]);
/** Whether a proposed call is on the command path (ADR-288): it names a command, or its effect requires a kind the `ExecHandle` serves. */
export const onCommandPath = (p: Extract<Proposal, { effect: unknown }>): boolean =>
  p.command !== undefined || p.effect.requirements.some((r) => COMMAND_PATH_KINDS.includes(r.kind));
/** The tools a read-only or plan run keeps: those at or below `observe` by declared class, by id and by surface name; none without a registry. */
export function modeTools(registry: ToolRegistry | undefined): {
  readonly ids: ReadonlySet<string>;
  readonly names: ReadonlySet<string>;
} {
  const ids = new Set(registry ? effectClassToolset(registry, MODE_CEILING) : []);
  return {
    ids,
    names: new Set(
      (registry?.tools ?? [])
        .filter((t) => ids.has(t.definition.id))
        .map((t) => mangle(t.definition.model.name)),
    ),
  };
}

/** What one permit's handle measured: the commands' sandbox time, whether the backend was lost, and whether the sandbox killed a command. */
export interface ExecMeter {
  ms: number;
  lost: boolean;
  killed?: boolean;
}
/**
 * The run's `ExecHandle` under one permit: every command carries the permit's `Authorization`, none runs
 * before `ready` (the materialise hook) resolves, each completion's `ms` is charged, and a handle that
 * throws marks the backend lost. `kill` is the kernel's hard stop: it reaches every command's signal, so
 * the sandbox kills it (K1 §5.10). The plane never closes the run's handle.
 */
export function permitExec(
  inner: ExecHandle,
  authorization: Authorization,
  ready: () => Promise<Refusal | null>,
  meter: ExecMeter,
  kill?: AbortSignal,
): ExecHandle {
  const watched = async <T>(f: () => Promise<T>): Promise<T> => {
    try {
      return await f();
    } catch (e) {
      meter.lost = true;
      throw e;
    }
  };
  return {
    placement: inner.placement,
    capabilities: inner.capabilities,
    async exec(command, request, options) {
      const held = await ready();
      if (held) {
        return held;
      }
      const signal = kill
        ? options?.signal
          ? AbortSignal.any([options.signal, kill])
          : kill
        : options?.signal;
      const r = await watched(() =>
        inner.exec(
          command,
          { ...request, authorization },
          { ...options, ...(signal ? { signal } : {}) },
        ),
      );
      // A completion with no measured time hides spend: the backend is treated as lost, never as zero.
      if (r.kind === "completed") {
        if (Number.isSafeInteger(r.completion.ms) && r.completion.ms >= 0) {
          meter.ms += r.completion.ms;
        } else {
          meter.lost = true;
        }
      }
      if (r.kind === "completed" && r.completion.exit.kind === "killed") {
        meter.killed = true;
      }
      return r;
    },
    readFile: async (path, options) =>
      (await ready()) ?? watched(() => inner.readFile(path, options)),
    writeFile: async (path, bytes, options) =>
      (await ready()) ?? watched(() => inner.writeFile(path, bytes, options)),
    async *list(path, options) {
      const held = await ready();
      if (held) {
        throw new RefusedError("kernel", held);
      }
      yield* inner.list(path, options);
    },
    close: async () => undefined,
  };
}
