/**
 * The composed run's parts beside its start (ADR-301): its producers, its plan store, the handle on
 * its one placement, and its materialise hook.
 * - **Producers** (REQ-RUN-216's composed binding): one `{ part, instance, version }` for each
 *   non-silent instance of the compiled plan, its part the slot's owner. Attribution is by part, so
 *   a plan with two non-silent instances of one part is refused `producer_ambiguous` (for REC.2).
 * - **The plan store** keeps each run's plan text in process, by its digest, for the binder.
 * - **The placement handle** is the run's `env.exec`: it refuses `not_admitted` until admission has
 *   taken the run's authority, then admits the placement's compiled profile on the run's sandbox
 *   core once, and dispatches every call to the core's handle.
 * - **The hook** opens the placement (`SandboxHandle.open`), then materialises the workspace through
 *   the run's effect gate, keyed on the recorded reference, before the placement's first command.
 *   Recovery's re-execution of a materialisation in doubt runs `rematerialize` over the hook's own
 *   inputs, its session the re-attached one, and its proposal is the hook's (T94n; ADR-335).
 */
import {
  type ContentRef,
  type Digest,
  type ProducerRef,
  type Refusal,
  RefusedError,
  type Result,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import { PROTECTED_PATHS } from "@heniochos/authority";
import { componentProducer, type PlanStore } from "@heniochos/compose";
import type {
  ExecHandle,
  HolderGeneration,
  WorkspaceMaterializedBody,
} from "@heniochos/contracts/compute";
import type {
  DispatchPermit,
  EffectGate,
  EffectIntendedBody,
  EffectOutcome,
  EffectProposal,
  LedgerReader,
} from "@heniochos/contracts/run";
import type { Materialize } from "@heniochos/kernel";
import {
  type LoadedWorkspace,
  MATERIALIZE_TOOL,
  type MaterializeDeps,
  type MaterializeIntent,
  type MaterializeRequest,
  type SandboxHandle,
  type SandboxRecorder,
  type SandboxSessionRef,
  materializeWorkspace,
  rematerialize,
} from "@heniochos/sandbox";
import type { CompiledPlan } from "./assembly.js";
import type { RunAdmissionSeam } from "./run-admission.js";
import { type RecoveryStep, presentedOf } from "./run-takeover.js";

const isRefusal = (v: unknown): v is Refusal =>
  typeof v === "object" && v !== null && (v as { kind?: unknown }).kind === "refused";

/** Each non-silent instance's producer, or `producer_ambiguous` when two share a part. */
export function producersOf(
  compiled: Pick<CompiledPlan, "plan" | "source">,
): Result<readonly ProducerRef[], Refusal> {
  const declared = [
    ...compiled.source.components,
    ...(compiled.source.overlays ?? []).flatMap((o) => o.components ?? []),
  ].map((c) => c.declaration);
  const out: ProducerRef[] = [];
  for (const i of compiled.plan.instances) {
    const d = declared.find((x) => x.kind === i.identity.kind);
    if (d === undefined || d.silent !== undefined) {
      continue;
    }
    const part = i.slot.slice(0, i.slot.indexOf("/"));
    if (out.some((p) => p.part === part)) {
      return err(
        refusal(
          "producer_ambiguous",
          `the ledger attributes by part, so one run carries at most one non-silent ${part} instance`,
          ["plan", "instances", i.id],
        ),
      );
    }
    out.push(componentProducer(i, part));
  }
  return ok(out);
}

/** The composition's in-process plan store over `scope`: each plan's canonical text by its digest. */
export function planStore(scope: StoreScope): PlanStore {
  const texts = new Map<string, string>();
  return {
    put: async (p) => (
      texts.set(p.planDigest, p.canonical),
      {
        origin: scope,
        erasureScope: "plans",
        epoch: scope.storeEpoch,
        digest: `hmac-sha256:${p.planDigest.slice("sha256:".length)}`,
        digestDomain: "keyed-content@1",
        byteLength: p.canonical.length,
      } as ContentRef
    ),
    get: async (d) => texts.get(d),
  };
}

/** The run's `env.exec`: one placement, placed once admission has taken the run's authority. */
export interface PlacementHandle extends ExecHandle {
  /** The sandbox core's handle on the admitted placement, or why it is not placed. */
  placed(): Promise<SandboxHandle | Refusal>;
}
export function placementHandle(
  placement: {
    readonly id: string;
    /**
     * The run's holder generation, read from the ledger at the writer's hand-over (T94f; ADR-307): the
     * lease's on a fresh run, the taker's after a takeover. It is stamped on every command, as the
     * permit's authorization is, so a later takeover's fence reaches each one (REQ-POS-801).
     */
    readonly fence: () => Promise<HolderGeneration>;
    /** A resumed run's recorded placement, attached at the run's generation instead of placed anew. */
    readonly reference?: () => SandboxSessionRef | undefined;
  },
  admission: Pick<RunAdmissionSeam, "authority" | "sandbox">,
  /** The materialise hook's one answer, awaited before every command and file call (D-T48-3). */
  ready: () => Promise<Refusal | null> = async () => null,
): PlacementHandle {
  let placing: Promise<SandboxHandle | Refusal> | undefined;
  // The generation the placement was placed at: every command is stamped with it.
  let generation: HolderGeneration | undefined;
  const place = async (): Promise<SandboxHandle | Refusal> => {
    const authority = admission.authority();
    const made = admission.sandbox();
    if (!authority || !made) {
      return refusal("not_admitted", "no command runs before admission places the run", ["exec"]);
    }
    const compiled = authority.compile().placements.find((p) => p.placement === placement.id);
    if (!compiled) {
      return refusal("not_admitted", "the admission compiled no profile for this placement", [
        "exec",
      ]);
    }
    const admitted = await made.sandbox.admit(compiled.profile);
    if (isRefusal(admitted)) {
      return admitted;
    }
    const fence = await placement.fence();
    generation = fence;
    const recorded = placement.reference?.();
    // A recorded placement is served, at the taker's generation, so its workspace root is the same (D-T48-3).
    return recorded
      ? made.sandbox.attach({ ...recorded, fence }, admitted)
      : made.sandbox.handle(admitted, { fence });
  };
  const placed = () => {
    // A refusal before admission is not kept: the next call after admission places the run.
    if (!admission.authority()) {
      return place();
    }
    return (placing ??= place());
  };
  const via = async <T>(f: (h: SandboxHandle) => Promise<T>): Promise<T | Refusal> => {
    const held = await ready();
    if (held) {
      return held;
    }
    const h = await placed();
    return isRefusal(h) ? h : f(h);
  };
  return {
    placement: placement.id as ExecHandle["placement"],
    get capabilities() {
      return admission.sandbox()?.provider?.capabilities as ExecHandle["capabilities"];
    },
    placed,
    exec: (command, request, options) =>
      via((h) =>
        h.exec(command, generation ? { ...request, fence: generation } : request, options),
      ) as ReturnType<ExecHandle["exec"]>,
    readFile: (path, options) =>
      via((h) => h.readFile(path, options)) as ReturnType<ExecHandle["readFile"]>,
    writeFile: (path, bytes, options) =>
      via((h) => h.writeFile(path, bytes, options)) as ReturnType<ExecHandle["writeFile"]>,
    async *list(path, options) {
      const h = await placed();
      if (!isRefusal(h)) {
        yield* h.list(path, options);
      }
    },
    close: async () => {
      const h = await placing;
      if (h && !isRefusal(h)) {
        await h.close();
      }
    },
  };
}

/** What the materialise hook binds: the run's workspace, its handle, gate, writer, records and content. */
export interface MaterializeInputs {
  readonly run: RunRef;
  readonly workspace?: { readonly manifest: LoadedWorkspace; readonly root: string };
  readonly handle: () => Promise<SandboxHandle | Refusal>;
  readonly gate: () => EffectGate | undefined;
  /** The run's sandbox recorder, which admission built over the run's part sink. */
  readonly record: () => SandboxRecorder | undefined;
  readonly reader: LedgerReader;
  readonly context: (run: RunRef) => DecisionContext;
  readonly capture: (bytes: Uint8Array, mediaType: string) => Promise<ContentRef>;
}
const utf8 = (s: string) => new TextEncoder().encode(s);
/** A host-side copy's mediation, as sandbox's own materialisation proposes it. */
const HOST_MEDIATION = {
  origin: "mediated",
  placement: "host",
  coverage: [],
  completeness: "complete",
  missing: [],
} as const;

/**
 * The copy writes the placement's workspace root less the floor's protected paths (ADR-303): the effect
 * is decided on this scope, and the materialiser holds the staged tree to it.
 */
const writeScope = (root: string) => ({
  include: [`${root}/**`],
  except: Object.values(PROTECTED_PATHS)
    .flat()
    .map((p) => `${root}/${p}`),
});
/** The copy's proposal over its intent, its intent stored as `args`: the hook's, and recovery's rebuild of it. */
function materializeProposal(
  root: string,
  intent: Pick<MaterializeIntent, "tool" | "spec">,
  args: ContentRef,
): EffectProposal {
  const scope = writeScope(root);
  return {
    origin: "kernel",
    tool: { id: intent.tool, version: "1" },
    args,
    preview: args,
    requirements: [{ kind: "fs.write", scope: { paths: scope, mode: "modify" } }],
    timeoutMs: 60_000,
    mediation: HOST_MEDIATION,
    spec: intent.spec,
  } as never;
}

/** The hook's request and deps over the placement's opened session; none for a run with no workspace. */
async function materialization(
  inputs: MaterializeInputs,
): Promise<
  { readonly request: MaterializeRequest; readonly deps: MaterializeDeps } | Refusal | null
> {
  const h = await inputs.handle();
  if (isRefusal(h)) {
    return h;
  }
  const session = await h.open();
  const [gate, record] = [inputs.gate(), inputs.record()];
  if (isRefusal(session) || !inputs.workspace) {
    return isRefusal(session) ? session : null;
  }
  if (!gate || !record) {
    return refusal("not_admitted", "the run's effect gate and recorder open with its header", [
      "effects",
    ]);
  }
  const { root } = inputs.workspace;
  return {
    request: {
      workspace: inputs.workspace.manifest,
      session,
      root,
      mode: "copy",
      scope: writeScope(root),
    },
    deps: {
      gate,
      context: inputs.context(inputs.run),
      admission: h.admission,
      record,
      propose: async (intent) =>
        materializeProposal(
          root,
          intent,
          await inputs.capture(utf8(JSON.stringify(intent)), "application/json"),
        ) as never,
      result: async (body) => {
        const content = await inputs.capture(utf8(JSON.stringify(body)), "application/json");
        return { content, label: content } as never;
      },
      prior: async (key: Digest) => prior(inputs, key),
    },
  };
}

/** The kernel's materialise hook (D-T48-3): open the placement, then materialise once through the run's gate. */
export function materializeHook(inputs: MaterializeInputs): Materialize {
  return async () => {
    const m = await materialization(inputs);
    if (m === null || isRefusal(m)) {
      return m;
    }
    const done = await materializeWorkspace(m.request, m.deps);
    return done.ok ? null : done.error;
  };
}

/**
 * Recovery's step for the run's materialisation in doubt (D-T48-3; T94n, ADR-335): presented as the hook
 * proposed it, over the intent's stored arguments, and re-executed through `rematerialize` over the hook's
 * own inputs; none for a run that declares no workspace.
 */
export function materializeStep(
  inputs: MaterializeInputs,
  ordinal: number,
  intent: EffectIntendedBody,
): RecoveryStep | undefined {
  const root = inputs.workspace?.root;
  return root === undefined
    ? undefined
    : {
        presented: presentedOf(
          inputs.run,
          ordinal,
          intent,
          materializeProposal(root, { tool: MATERIALIZE_TOOL, spec: {} as never }, intent.args),
        ),
        execute: (permit) => rematerializeWith(inputs, permit),
      };
}
/** Recovery's re-execution of the run's materialisation in doubt (D-T48-3): `rematerialize` over the hook's inputs. */
async function rematerializeWith(
  inputs: MaterializeInputs,
  permit: DispatchPermit,
): Promise<EffectOutcome> {
  const m = await materialization(inputs);
  if (m === null || isRefusal(m)) {
    throw new RefusedError("sdk", m ?? refusal("not_admitted", "the run declares no workspace"));
  }
  return rematerialize(m.request, m.deps, permit);
}

/** The run's earlier materialisation effect and its latest fact under `key`, from the run's records. */
async function prior(
  inputs: Pick<MaterializeInputs, "reader" | "run">,
  key: Digest,
): Promise<{ readonly effect: number; readonly body?: WorkspaceMaterializedBody } | undefined> {
  let effect: number | undefined;
  let body: WorkspaceMaterializedBody | undefined;
  for await (const e of inputs.reader.events(inputs.run, {
    kinds: ["effects.effect.intended", "sandbox.workspace.materialized"],
  })) {
    const p = e.payload as { tool?: { id?: string }; key?: string };
    if (e.kind === "effects.effect.intended" && p.tool?.id === MATERIALIZE_TOOL) {
      effect = (e.scope as { effect?: number } | undefined)?.effect;
    } else if (e.kind === "sandbox.workspace.materialized" && p.key === key) {
      body = e.payload as WorkspaceMaterializedBody;
    }
  }
  return effect === undefined ? undefined : { effect, ...(body ? { body } : {}) };
}
