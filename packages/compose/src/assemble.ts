/**
 * Assembly (REQ-KRN-219, REQ-POS-219, REQ-KRN-232; ADR-121; K7 §3.6 and §3.8). `assemble` builds a
 * run's components from its bound plan, from the host's components read once at assembly:
 * - it refuses, before creating anything, a plan with an instance the host has no component for, at
 *   another version, or needing a seam that is not bound, and a dependency cycle among the
 *   registrations;
 * - it creates each component in dependency order (`requires`, plan order breaking ties), all or
 *   nothing: a `create` that throws is recorded and refuses the assembly, after every component
 *   already created is disposed;
 * - each `create` returns its filler and its disposer; `stop()` runs the disposers once,
 *   sequentially, in reverse creation order (LIFO), recording one that throws and running the rest.
 * Every call into a filler is guarded. A throw, or a rejected promise, is recorded as a typed
 * `compose.component.failed`: an observer is dropped and never blocks (its calls return at once); a
 * removable slot degrades (the filler is dropped, the call returns nothing, a chain passes its input
 * on); a non-removable slot ends the run with the typed outcome `failed/seam_fault` naming the slot.
 * A component never receives the run's own sink: one that needs `sink` gets the host's sink for its
 * instance, so every event it appends names its instance id as `producer`. compose appends its own
 * events through `sinks.compose`. The plan is fixed for the assembly's life: nothing is loaded after
 * it, and no plan is swapped into it (REQ-KRN-218, REQ-SEC-335).
 */
import {
  type CommonCallOptions,
  ContractViolation,
  HeniochosError,
  type JsonObject,
  type ProducerRef,
  type Refusal,
  type Result,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type Assembly,
  type Component,
  type ComponentFailed,
  type ComponentInstance,
  type CreatedComponent,
  PLAN_INSTANCE_LIMIT,
  type SlotContract,
  type SlotKey,
} from "@heniochos/contracts/compose";
import type { RunEnv } from "@heniochos/contracts/harness";
import type { EventDraft, EventSink, PlanBinding, TerminalOutcome } from "@heniochos/contracts/run";
import { type BoundPlan, composeDraft, planResolvedBody } from "./bind.js";
import { intercept, isThenable } from "./intercept.js";
import { creationEdges, stableTopoSort } from "./order.js";
import { CATALOGUE } from "./slots.js";

/** Where events go: compose's own sink, and the host's sink for each component instance, under a producer naming its instance id. */
export interface AssemblySinks {
  readonly compose: EventSink;
  component(instance: ComponentInstance): EventSink;
}
export interface AssembleDeps {
  /** The host's components: the plan's instances are created from these, read once at assembly. */
  readonly components: readonly Component<unknown>[];
  /** The bound run seams; a component receives only those its declaration `needs`. */
  readonly seams: Partial<RunEnv>;
  /** Without sinks, nothing is recorded and no component may need `sink`. */
  readonly sinks?: AssemblySinks;
}
/** A run's live assembly: `contracts`' `Assembly`, with its state, its recorded failures and each instance's call count. */
export interface RunAssembly extends Assembly {
  readonly run: RunRef;
  readonly binding: PlanBinding;
  readonly state: "active" | "failed" | "stopped";
  /** The typed outcome the run ends with once a non-removable slot fails. */
  readonly outcome: TerminalOutcome | undefined;
  readonly failures: readonly ComponentFailed[];
  /** Instance ids in creation order. */
  readonly creation: readonly string[];
  /** The calls made into `instance`'s filler so far. */
  calls(instance: string): number;
}

/** The producer of a component's events (REQ-RUN-216): its part, its instance id and its version. */
export const componentProducer = (instance: ComponentInstance, part: string): ProducerRef => ({
  part,
  instance: instance.id,
  version: instance.identity.version,
});

interface Live {
  readonly instance: ComponentInstance;
  readonly contract: SlotContract;
  readonly value: unknown;
  readonly dispose: () => void | Promise<void>;
  guarded: unknown;
  dropped: boolean;
  calls: number;
}
/** compose's events go in groups of at most this many, well inside every store's group limit. */
const GROUP = 32;
const TYPE_NAME = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/u;
const errorClass = (e: unknown): { readonly errorClass?: string } =>
  e instanceof Error && TYPE_NAME.test(e.name) ? { errorClass: e.name } : {};
const at = (instance: number): (string | number)[] => ["plan", "instances", instance];

/** The refusal of a plan the host's components cannot build, before anything is created. */
function refuseUnbuildable(
  plan: BoundPlan["plan"],
  registry: ReadonlyMap<string, Component<unknown>>,
  deps: AssembleDeps,
): Refusal | null {
  if (plan.instances.length > PLAN_INSTANCE_LIMIT) {
    return refusal("plan_too_large", "a plan has at most PLAN_INSTANCE_LIMIT instances", [
      "plan",
      "instances",
    ]);
  }
  const seams = deps.seams as Readonly<Record<string, unknown>>;
  for (const [i, inst] of plan.instances.entries()) {
    const c = registry.get(inst.identity.kind);
    if (c === undefined) {
      return refusal(
        "component_missing",
        "the host has a component for every instance of the plan",
        at(i),
      );
    }
    if (c.declaration.version !== inst.identity.version) {
      return refusal(
        "component_version_mismatch",
        "the host's component is the version the plan resolved",
        at(i),
      );
    }
    if (!CATALOGUE.has(inst.slot) || !c.declaration.fills.includes(inst.slot)) {
      return refusal(
        "component_slot_mismatch",
        "the host's component fills the catalogue slot the plan resolved",
        [...at(i), "slot"],
      );
    }
    for (const need of c.declaration.needs) {
      if (need === "sink" ? deps.sinks === undefined : seams[need] === undefined) {
        return refusal("seam_missing", "every seam a component needs is bound", [
          ...at(i),
          "needs",
        ]);
      }
    }
  }
  return null;
}

export async function assemble(
  bound: BoundPlan,
  deps: AssembleDeps,
): Promise<Result<RunAssembly, Refusal>> {
  const registry = new Map<string, Component<unknown>>();
  for (const c of deps.components) {
    if (registry.has(c.declaration.kind)) {
      return err(
        refusal("component_duplicate", "the host gives one component per kind", ["components"]),
      );
    }
    registry.set(c.declaration.kind, c);
  }
  const { plan } = bound;
  const unbuildable = refuseUnbuildable(plan, registry, deps);
  if (unbuildable) {
    return err(unbuildable);
  }
  const declarations = plan.instances.map(
    (i) => (registry.get(i.identity.kind) as Component<unknown>).declaration,
  );
  const order = stableTopoSort(declarations.length, creationEdges(declarations));
  if (order.cyclic.length > 0) {
    return err(
      refusal(
        "dependency_cycle",
        "the components' requires form a cycle",
        at(order.cyclic[0] as number),
      ),
    );
  }

  // compose's events, appended in order; a failed append is kept and reported by stop(), never left unhandled.
  const failures: ComponentFailed[] = [];
  let queue: Promise<void> = Promise.resolve();
  let unrecorded: unknown;
  const append = async (group: readonly EventDraft[]): Promise<void> =>
    void (await deps.sinks?.compose.append(group));
  const record = (
    l: Live,
    phase: ComponentFailed["phase"],
    reason: ComponentFailed["reason"],
    e: unknown,
    consequence: ComponentFailed["consequence"],
  ): void => {
    const f: ComponentFailed = {
      instance: l.instance.id,
      slot: l.instance.slot,
      phase,
      reason,
      ...errorClass(e),
      criticality: l.contract.removable ? "removable" : "non-removable",
      consequence,
    };
    failures.push(f);
    queue = queue
      .then(() => append([composeDraft("compose.component.failed", f)]))
      .catch((x: unknown) => void (unrecorded ??= x));
  };
  let state: RunAssembly["state"] = "active";
  let outcome: TerminalOutcome | undefined;

  /** One guarded call into `l`'s filler; `fallback` is what the call returns once the filler is dropped or degraded. */
  const invoke = (
    l: Live,
    fn: (...a: unknown[]) => unknown,
    self: unknown,
    args: unknown[],
    fallback: unknown,
  ): unknown => {
    if (state === "stopped") {
      throw new ContractViolation(
        "compose/assembly_stopped",
        "no-call-after-stop",
        "a filler is called only before its assembly's stop()",
      );
    }
    if (l.dropped) {
      return fallback;
    }
    l.calls += 1;
    const observer = l.contract.kind === "observer";
    const failed = (reason: ComponentFailed["reason"], e: unknown): unknown => {
      const consequence = observer ? "dropped" : l.contract.removable ? "degraded" : "run-ended";
      record(l, "call", reason, e, consequence);
      if (consequence !== "run-ended") {
        return ((l.dropped = true), fallback);
      }
      if (outcome === undefined) {
        [state, outcome] = [
          "failed",
          Object.freeze({
            kind: "failed",
            reason: "seam_fault",
            cause: "subject",
            seam: l.instance.slot,
          }),
        ];
      }
      throw new HeniochosError(
        "compose/component_failed",
        "a component of a non-removable slot failed during a call; the run ends with the assembly's outcome",
        { cause: e },
      );
    };
    let r: unknown;
    try {
      r = fn.apply(self, args);
    } catch (e) {
      return failed("threw", e);
    }
    if (!isThenable(r)) {
      return observer ? undefined : r;
    }
    const settled = Promise.resolve(r).then(
      (v) => v,
      (e: unknown) => failed("rejected", e),
    );
    // An observer is never awaited: its call returns at once, and a failure is only recorded.
    return observer ? void settled : settled;
  };

  const created: Live[] = [];
  /** Sequential LIFO undo: each disposer once, in reverse creation order; one that throws is recorded and the rest still run. */
  const teardown = async (): Promise<void> => {
    for (const l of created.splice(0).reverse()) {
      let r: unknown;
      try {
        r = l.dispose();
      } catch (e) {
        record(l, "stop", "threw", e, "continued");
        continue;
      }
      try {
        await r;
      } catch (e) {
        record(l, "stop", "rejected", e, "continued");
      }
    }
  };
  for (const index of order.order) {
    const instance = plan.instances[index] as ComponentInstance;
    const c = registry.get(instance.identity.kind) as Component<unknown>;
    const contract = CATALOGUE.get(instance.slot) as SlotContract;
    const seams = Object.fromEntries(
      c.declaration.needs.map((n) => [
        n,
        n === "sink"
          ? deps.sinks?.component(instance)
          : (deps.seams as Readonly<Record<string, unknown>>)[n],
      ]),
    ) as Partial<RunEnv>;
    let made: CreatedComponent<unknown> | undefined;
    try {
      made = c.create(instance.knobs as JsonObject, seams);
      if (typeof made?.dispose !== "function") {
        throw new TypeError("create returns its disposer");
      }
      // The catalogue names a chain's filler form: a stage function unless it names the strategy form (ADR-300).
      if (
        contract.kind === "chain" &&
        contract.chainFiller !== "strategy" &&
        typeof made.value !== "function"
      ) {
        throw new TypeError("a chain filler is a stage function");
      }
    } catch (e) {
      record(
        {
          instance,
          contract,
          value: undefined,
          dispose: () => undefined,
          guarded: undefined,
          dropped: true,
          calls: 0,
        },
        "create",
        "threw",
        e,
        "refused",
      );
      await teardown();
      await queue;
      return err(
        refusal(
          "create_failed",
          "a component's create threw; every component already created was disposed, in reverse order",
          at(index),
        ),
      );
    }
    const m = made;
    const l: Live = {
      instance,
      contract,
      value: m.value,
      dispose: () => m.dispose(),
      guarded: undefined,
      dropped: false,
      calls: 0,
    };
    l.guarded = intercept(m.value, (_method, fn, self, args) =>
      invoke(l, fn, self, args, undefined),
    );
    created.push(l);
  }
  const live = new Map(created.map((l) => [l.instance.id as string, l]));
  const creation = Object.freeze(created.map((l) => l.instance.id as string));
  const placed = created.map((l) =>
    composeDraft("compose.component.placed", {
      instance: l.instance.id,
      slot: l.instance.slot,
      placement: l.instance.placement,
    }),
  );
  const drafts = [composeDraft("compose.plan.resolved", planResolvedBody(bound)), ...placed];
  try {
    for (let i = 0; i < drafts.length; i += GROUP) {
      await append(drafts.slice(i, i + GROUP));
    }
  } catch {
    await teardown();
    await queue;
    return err(
      refusal(
        "events_unrecorded",
        "compose's lifecycle events are durable before the assembly is used",
        ["sinks", "compose"],
      ),
    );
  }

  /** A slot's live fillers in plan order (a chain's in its sorted order). */
  const inSlot = (key: SlotKey): Live[] =>
    plan.instances.flatMap((i) => (i.slot === key ? [live.get(i.id) as Live] : []));
  let stopping: Promise<void> | undefined;
  return ok({
    run: bound.run,
    binding: bound.binding,
    planDigest: bound.planDigest,
    creation,
    get state() {
      return state;
    },
    get outcome() {
      return outcome;
    },
    get failures() {
      return [...failures];
    },
    calls: (instance) => live.get(instance)?.calls ?? 0,
    slot<C>(key: SlotKey): C | readonly C[] {
      const fillers = inSlot(key).flatMap((l) => (l.dropped ? [] : [l.guarded as C]));
      return CATALOGUE.get(key)?.cardinality.max === 1 ? (fillers[0] as C) : fillers;
    },
    // A chain filler is a stage: it takes the input and returns the next one. A stage that degrades passes its input on.
    // A strategy-form slot is read through `slot(key)`; here each of its objects fails its call and degrades (ADR-300).
    chain<I, O>(key: SlotKey): (input: I, options?: CommonCallOptions) => Promise<O> {
      return async (input, options) => {
        let x: unknown = input;
        for (const l of inSlot(key)) {
          x = await invoke(l, l.value as (...a: unknown[]) => unknown, undefined, [x, options], x);
        }
        return x as O;
      };
    },
    stop() {
      stopping ??= (async () => {
        await teardown();
        state = "stopped";
        await queue;
        if (unrecorded !== undefined) {
          throw new HeniochosError(
            "compose/events_unrecorded",
            "a compose.component.failed event could not be appended",
            { cause: unrecorded },
          );
        }
      })();
      return stopping;
    },
  });
}
