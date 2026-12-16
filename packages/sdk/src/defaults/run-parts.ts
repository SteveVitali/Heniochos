/**
 * The composed run's parts beside its start (ADR-301): its producers, its plan store, the handle on
 * its one placement, and its materialise hook.
 * - **Producers** (REQ-RUN-216's composed binding): one `{ part, instance, version }` for each
 *   non-silent instance of the compiled plan, its part the slot's owner. Attribution is by part, so
 *   a plan with two non-silent instances of one part is refused `producer_ambiguous` (for REC.2).
 * - **The plan store** keeps each run's plan text in process, by its digest, for the binder.
 * - **The placement handle** is the run's `env.exec`: it refuses `not_admitted` until admission has
 *   taken the run's authority, then admits the placement's compiled profile on the run's sandbox
 *   core once, with the operator binding the run's own record binds (ADR-401), and dispatches every
 *   call to the core's handle.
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
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { DecisionContext } from "@heniochos/contracts/authority";
import {
  POLICY_SCHEMA,
  PROTECTED_PATHS,
  type PlacementInput,
  type PolicyLayerInput,
} from "@heniochos/authority";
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
import { defaultLayout } from "@heniochos/deployment";
import { type RunLedger, bytesDigest } from "@heniochos/ledger";
import type { Materialize } from "@heniochos/kernel";
import {
  type CredentialRoots,
  type LoadedWorkspace,
  MATERIALIZE_TOOL,
  type MaterializeDeps,
  type MaterializeIntent,
  type MaterializeRequest,
  type OperatorBinding,
  type SandboxHandle,
  type SandboxRecorder,
  type SandboxSessionRef,
  WORKSPACE_MANIFEST_SCHEMA,
  loadWorkspaceManifest,
  materializeWorkspace,
  rematerialize,
} from "@heniochos/sandbox";
import type { OracleFiles } from "@heniochos/verify";
import type { CompiledPlan } from "./assembly.js";
import { type CompositionHost, compositionRoots } from "./host.js";
import { createMountTable } from "./mount-table.js";
import type { RunAdmissionSeam } from "./run-admission.js";
import { type RecoveryStep, argsOf, presentedOf } from "./run-takeover.js";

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

/**
 * The composition's in-process plan store: each plan's canonical text by its digest. `put` names the
 * text's structural artifact, which the run's `createRun` commits with its header (ADR-402).
 */
export function planStore(): PlanStore {
  const texts = new Map<string, string>();
  return {
    put: async (p) => {
      texts.set(p.planDigest, p.canonical);
      const bytes = utf8(p.canonical);
      return {
        digest: await bytesDigest(bytes),
        digestDomain: "structural@1",
        byteLength: bytes.byteLength,
      };
    },
    get: async (d) => texts.get(d),
  };
}

/**
 * The operator binding the run's own first committed `authority.grants.bound` records, read once (ADR-401;
 * ADR-362 reading 7): its `set.operator`'s digest and `workspaceInclude` when that include is not empty,
 * and none otherwise, so an empty layer admits exactly as before. Never the host's configuration, so a
 * resume admits under the layer its start bound, and a run with no such record yet gets none.
 */
export function recordedOperator(
  reader: Pick<LedgerReader, "events">,
  run: RunRef,
): () => Promise<OperatorBinding | undefined> {
  let read: Promise<OperatorBinding | undefined> | undefined;
  const first = async () => {
    for await (const e of reader.events(run, { kinds: ["authority.grants.bound"] })) {
      const layer = (e.payload as { set?: { operator?: Partial<OperatorBinding> } }).set?.operator;
      const include = layer?.workspaceInclude ?? [];
      return include.length > 0 && layer?.digest
        ? { digest: layer.digest, workspaceInclude: include }
        : undefined;
    }
    return undefined;
  };
  return () => (read ??= first());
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
    /** The operator binding the run's record binds (`recordedOperator`), admitted with when it gives one. */
    readonly operator?: () => Promise<OperatorBinding | undefined>;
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
    const operator = await placement.operator?.();
    const admitted = await (operator
      ? made.sandbox.admit(compiled.profile, { operator })
      : made.sandbox.admit(compiled.profile));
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
  readonly reader: LedgerReader & Pick<RunLedger["reader"], "content">;
  readonly context: (run: RunRef) => DecisionContext;
  readonly capture: (bytes: Uint8Array, mediaType: string) => Promise<ContentRef>;
  /** The composition's credential-store roots, which the copy's store list is rooted at (REQ-SEC-518; ADR-402). */
  readonly roots?: CredentialRoots;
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
  scope: { readonly include: readonly string[]; readonly except: readonly string[] },
  mode: "modify" | "create",
  intent: Pick<MaterializeIntent, "tool" | "spec">,
  args: ContentRef,
): EffectProposal {
  return {
    origin: "kernel",
    tool: { id: intent.tool, version: "1" },
    args,
    preview: args,
    requirements: [{ kind: "fs.write", scope: { paths: scope, mode } }],
    timeoutMs: 60_000,
    mediation: HOST_MEDIATION,
    spec: intent.spec,
  } as never;
}

/** One copy's target: its manifest and root, the scope it is decided on and held to, its mode and its context. */
interface CopyTarget {
  readonly manifest: LoadedWorkspace;
  readonly root: string;
  readonly scope: { readonly include: readonly string[]; readonly except: readonly string[] };
  readonly mode: "modify" | "create";
  readonly context: DecisionContext;
}
/** The workspace's copy: its root less the floor's protected paths, in mode `modify`, in the run's own context. */
const workspaceCopy = (inputs: MaterializeInputs): CopyTarget | undefined =>
  inputs.workspace && {
    manifest: inputs.workspace.manifest,
    root: inputs.workspace.root,
    scope: writeScope(inputs.workspace.root),
    mode: "modify",
    context: inputs.context(inputs.run),
  };

/** The copy's request and deps over the placement's opened session; none for a run with no workspace. */
async function materialization(
  inputs: MaterializeInputs,
  target = workspaceCopy(inputs),
): Promise<
  { readonly request: MaterializeRequest; readonly deps: MaterializeDeps } | Refusal | null
> {
  const h = await inputs.handle();
  if (isRefusal(h)) {
    return h;
  }
  const session = await h.open();
  const [gate, record] = [inputs.gate(), inputs.record()];
  if (isRefusal(session) || !target) {
    return isRefusal(session) ? session : null;
  }
  if (!gate || !record) {
    return refusal("not_admitted", "the run's effect gate and recorder open with its header", [
      "effects",
    ]);
  }
  return {
    request: {
      workspace: target.manifest,
      session,
      root: target.root,
      mode: "copy",
      scope: target.scope,
    },
    deps: {
      gate,
      context: target.context,
      admission: h.admission,
      record,
      propose: async (intent) =>
        materializeProposal(
          target.scope,
          target.mode,
          intent,
          await inputs.capture(utf8(JSON.stringify(intent)), "application/json"),
        ) as never,
      result: async (body) => {
        const content = await inputs.capture(utf8(JSON.stringify(body)), "application/json");
        return { content, label: content } as never;
      },
      prior: async (key: Digest) => prior(inputs, key),
      ...(inputs.roots ? { roots: inputs.roots } : {}),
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
          materializeProposal(
            writeScope(root),
            "modify",
            { tool: MATERIALIZE_TOOL, spec: {} as never },
            intent.args,
          ),
        ),
        execute: (permit) => rematerializeWith(inputs, permit),
      };
}
/**
 * Whether a recorded `workspace.materialize` intent is the workspace's own copy, by its stored `root`
 * (T94n.5; ADR-352): only then does recovery rebuild it through `materializeStep`. A skill mount's has
 * no step, so the table refuses it, and a partial mount is never served.
 */
export const copiesWorkspace = (
  inputs: Pick<MaterializeInputs, "workspace">,
  args: unknown,
): boolean =>
  inputs.workspace !== undefined &&
  (args as { root?: unknown } | null)?.root === inputs.workspace.root;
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

/**
 * The run's earlier materialisation effect under `key` and its latest fact, from the run's records: the
 * last intent whose stored `key` is this one (T94n.5: the workspace's copy and a skill mount's are apart),
 * or whose arguments cannot be read.
 */
async function prior(
  inputs: Pick<MaterializeInputs, "reader" | "run">,
  key: Digest,
): Promise<{ readonly effect: number; readonly body?: WorkspaceMaterializedBody } | undefined> {
  const intents: { readonly effect?: number; readonly intent: EffectIntendedBody }[] = [];
  let body: WorkspaceMaterializedBody | undefined;
  for await (const e of inputs.reader.events(inputs.run, {
    kinds: ["effects.effect.intended", "sandbox.workspace.materialized"],
  })) {
    const p = e.payload as { tool?: { id?: string }; key?: string };
    if (e.kind === "effects.effect.intended" && p.tool?.id === MATERIALIZE_TOOL) {
      const effect = (e.scope as { effect?: number } | undefined)?.effect;
      intents.push({ ...(effect === undefined ? {} : { effect }), intent: e.payload as never });
    } else if (e.kind === "sandbox.workspace.materialized" && p.key === key) {
      body = e.payload as WorkspaceMaterializedBody;
    }
  }
  for (const i of intents.reverse()) {
    const stored = (await argsOf(inputs.reader, i.intent)) as { key?: unknown } | undefined;
    if (stored?.key === undefined || stored.key === key) {
      return i.effect === undefined ? undefined : { effect: i.effect, ...(body ? { body } : {}) };
    }
  }
  return undefined;
}

/**
 * The run's skill mount root (T94n.5; ADR-352): `<temp>/skills/<run>` under the composition's temp
 * parent, `<run>` the first 32 hex digits of the run id's digest, so a resume derives the same root.
 */
export function mountRootFor(
  host: Pick<CompositionHost, "facts">,
  run: string,
): Result<string, Refusal> {
  const facts = host.facts();
  const layout = defaultLayout(facts);
  const id = digest(run);
  if (!layout.ok || !id.ok) {
    return layout.ok ? err(refusal("config_invalid", "the run id has no digest", ["run"])) : layout;
  }
  const { temp } = compositionRoots(layout.value, facts.home);
  return ok(`${temp}/skills/${id.value.slice("sha256:".length, "sha256:".length + 32)}`);
}
/** `placement` with the run's mount root read-only: its box reads the mount, and writes under no run's mount. */
export const withMount = (placement: PlacementInput, root: string): PlacementInput => ({
  ...placement,
  readOnly: [...(placement.readOnly ?? []), root],
});

/**
 * The suffix of a strong run's oracle placement id, `<exec id>.oracle` (T94n.8; ADR-359; ADR-365).
 */
export const ORACLE_SUFFIX = ".oracle";

/**
 * A strong test command's oracle (T94n.8; ADR-359), one derivation for a start and a resume: with
 * `oracleFiles` declared, its own `exec` placement, `<exec id>.oracle`, over `oracleFiles.root` with the
 * run's forbids and mount root read-only, and the repository layer forbidding writes to each entry, each
 * of its ancestor directories under the root, and the root. Each path is exact, so its `literal` deny
 * refuses the path's rename, removal or replacement and keeps a directory writable for new files.
 */
export function oracleOf(
  exec: Pick<PlacementInput, "id" | "forbids">,
  files: OracleFiles | undefined,
  mount: string,
): { readonly placement: PlacementInput; readonly layer: PolicyLayerInput } | undefined {
  if (!files) {
    return undefined;
  }
  const paths = new Set([files.root]);
  for (const e of files.entries) {
    const parts = e.path.split("/");
    parts.forEach((_, i) => paths.add(`${files.root}/${parts.slice(0, i + 1).join("/")}`));
  }
  const { id, forbids } = exec;
  const placement = { kind: "exec" as const, id: `${id}${ORACLE_SUFFIX}`, workspace: [files.root] };
  const forbid = {
    id: "verify-oracle-files",
    kind: "fs.write",
    scope: { paths: { include: [...paths], except: [] }, mode: "modify" },
  };
  return {
    placement: withMount({ ...placement, ...(forbids ? { forbids } : {}) }, mount),
    layer: {
      layer: "repository",
      document: { schema: POLICY_SCHEMA, grants: [], forbid: [forbid] },
    },
  };
}

/**
 * The run's policy layers with a strong run's oracle layer joined (ADR-365, refining ADR-359).
 * Authority takes each layer once, so a request `repository` layer is replaced, in its place, by a
 * copy whose `forbid` is its own forbids and then the oracle's; with none, the oracle's layer is
 * appended; with no oracle, `layers` as given. A request `repository` layer that already names the
 * oracle's forbid, or whose `forbid` is no list, is never joined: it goes as given, beside the
 * oracle's layer, and authority refuses the pair (`layer_duplicate`). Nothing given is mutated.
 */
export function withOracleLayer(
  layers: readonly PolicyLayerInput[],
  oracle: PolicyLayerInput | undefined,
): readonly PolicyLayerInput[] {
  if (!oracle) {
    return layers;
  }
  type Rule = { readonly id?: unknown } | null | undefined;
  const at = layers.findIndex((l) => l.layer === "repository");
  const own = layers[at]?.document as { readonly forbid?: unknown } | null | undefined;
  const { forbid: added = [] } = oracle.document as { readonly forbid?: readonly Rule[] };
  const listed: unknown = typeof own === "object" && own !== null ? (own.forbid ?? []) : undefined;
  const forbid = Array.isArray(listed) ? (listed as readonly Rule[]) : undefined;
  if (!forbid || forbid.some((f) => added.some((a) => a?.id === f?.id))) {
    return [...layers, oracle];
  }
  const document = { ...own, forbid: [...forbid, ...added] };
  return layers.map((l, i) => (i === at ? { ...l, document } : l));
}

/**
 * The run's skill mounts (T94n.5; ADR-352). At the first activation of a skill whose tree holds a script,
 * its admitted tree is copied to `<root>/<tree hex>` by its own decided `workspace.materialize` effect,
 * read-only, over the `exec` placement's session. It is decided with no approver, so only a host
 * `fs.write` grant over the mount in mode `create` permits it, and it never asks. Each outcome is kept
 * in the run's mount table; once any copy began, `close` empties the root after the run's terminal.
 */
export function skillMounts(
  inputs: MaterializeInputs,
  root: string,
  host: Pick<CompositionHost, "freshWorkspace">,
) {
  const table = createMountTable();
  let began = false;
  async function copy(mount: string, src: string): Promise<Result<unknown, Refusal>> {
    const manifest = loadWorkspaceManifest({
      schema: WORKSPACE_MANIFEST_SCHEMA,
      root: mount,
      entries: { ".": { kind: "local", src, select: "all", readOnly: true } },
    });
    if (!manifest.ok) {
      return manifest;
    }
    const m = await materialization(inputs, {
      manifest: manifest.value,
      root: mount,
      scope: { include: [`${mount}/**`], except: [] },
      mode: "create",
      context: { ...inputs.context(inputs.run), approverEligibility: "unattended-deny" },
    });
    if (m === null || isRefusal(m)) {
      return err(m ?? refusal("not_admitted", "the run has no placement session"));
    }
    began = true;
    return materializeWorkspace(m.request, m.deps);
  }
  return {
    table,
    async mount(skill: { readonly tree: Digest; readonly root: string }): Promise<void> {
      const mount = `${root}/${skill.tree.slice("sha256:".length)}`;
      const done = await copy(mount, skill.root);
      table.record({
        mount,
        tree: skill.tree,
        outcome: done.ok ? { state: "materialized" } : { state: "refused", code: done.error.code },
      });
    },
    close: () => void (began && host.freshWorkspace(root, [])),
  };
}
