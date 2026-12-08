/**
 * `workspace.materialize` (SD-092; ADR-185; REQ-SEC-517, -518; S2 §5.4). Materialising a workspace
 * manifest is one `idempotent` effect through the injected `EffectGate`, keyed by the manifest's
 * digest and the sandbox session (its placement, never its holder generation, so a takeover keeps the
 * key). Its fact, `sandbox.workspace.materialized`, records each entry's digest and the tree digest.
 * - **Before any effect.** The floor refuses the operator layer's `workspace.include` in an
 *   unattended run (`forbidden`); a dry walk refuses an unreachable source, an escaping link or an
 *   excluded path named without the include; a bind needs every read forbid in the admitted profile.
 *   Nothing is proposed, so nothing is recorded.
 * - **Never twice.** The run's earlier effect under the key (`prior`, from its committed records) is
 *   never repeated: a settled `ok` is served from its fact; one still open refuses `recovery_required`
 *   until recovery settles it by its recorded plan; any other settlement refuses `workspace_partial`.
 * - **Never partial.** The effect builds the tree in a staging directory beside the root, records the
 *   fact, and only then moves the tree into place. A stop aborts the walk where it is. Recovery's
 *   re-execution (`rematerialize`, a `RecoveryActions.execute` body) starts again from an empty
 *   staging directory, and a partial tree is never served.
 */
import { lstat, mkdir, readdir, rename, rm } from "node:fs/promises";
import {
  type Digest,
  type Refusal,
  RefusedError,
  type Result,
  digest,
  err,
  ok,
  unwrap,
} from "@heniochos/contracts";
import type { DecisionContext, LabeledRef, SandboxProfile } from "@heniochos/contracts/authority";
import type { WorkspaceMaterializedBody } from "@heniochos/contracts/compute";
import type {
  DispatchPermit,
  EffectGate,
  EffectOutcome,
  EffectProposal,
  EffectSpec,
} from "@heniochos/contracts/run";
import { type CredentialRoots, compile, fold } from "./credentials.js";
import type { SandboxSessionRef } from "./provider.js";
import { refuse } from "./refusals.js";
import type { SandboxAdmission, SandboxRecorder } from "./sandbox.js";
import {
  type LoadedWorkspace,
  type ReadForbid,
  type ScanOptions,
  scanWorkspace,
} from "./workspace.js";

export const MATERIALIZE_TOOL = "workspace.materialize";
/** The effect's spec: re-running it under its key yields the same tree, so its recorded plan re-executes an attempt in doubt. */
export const MATERIALIZE_SPEC: EffectSpec = Object.freeze({
  class: "idempotent",
  idempotency: "natural",
  boundary: "workspace",
});
export interface MaterializeRequest {
  readonly workspace: LoadedWorkspace;
  readonly session: SandboxSessionRef;
  /** The placement's workspace directory on the host: empty or absent before the first materialisation. */
  readonly root: string;
  readonly mode: "copy" | "bind";
  /** The write scope the effect was decided on, as host path patterns: every staged path must lie in `include` and outside `except`, or nothing reaches the root. */
  readonly scope?: { readonly include: readonly string[]; readonly except: readonly string[] };
}
/** What the effect's intent names, for the composer to store as the proposal's arguments. */
export interface MaterializeIntent {
  readonly tool: typeof MATERIALIZE_TOOL;
  readonly spec: EffectSpec;
  readonly workspaceManifest: Digest;
  readonly key: Digest;
  readonly placement: SandboxSessionRef["placement"];
  readonly root: string;
  readonly mode: MaterializeRequest["mode"];
}
export interface MaterializeDeps {
  readonly gate: EffectGate;
  /** The decision context the gate decides under; its residency is the run's attended or unattended mode. */
  readonly context: DecisionContext;
  /** The placement's admission, with the operator layer bound at it. */
  readonly admission: SandboxAdmission;
  readonly roots?: CredentialRoots;
  readonly record: SandboxRecorder;
  /** The gate proposal for the intent, with the intent stored as its arguments. */
  propose(intent: MaterializeIntent): Promise<EffectProposal>;
  /** The settled outcome's result: the fact's body stored as content. */
  result(body: WorkspaceMaterializedBody): Promise<LabeledRef>;
  /** The run's earlier effect under the key and its latest committed fact, from the run's records. */
  prior(
    key: Digest,
  ): Promise<{ readonly effect: number; readonly body?: WorkspaceMaterializedBody } | undefined>;
}

const OPEN = [
  "intended",
  "pending_approval",
  "permitted",
  "dispatched",
  "in_doubt",
  "accepted",
  "awaiting_input",
];
const isRecordRef = (r: unknown) =>
  typeof r === "object" && r !== null && typeof (r as { hash?: unknown }).hash === "string";
const overlaps = (a: string, b: string) =>
  a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
const occupied = async (root: string) =>
  (await lstat(root).catch(() => null)) !== null &&
  (await readdir(root).catch(() => ["(not a directory)"])).length > 0;
const denied = (profile: SandboxProfile, f: ReadForbid) =>
  profile.fs?.read?.deny.some((d) => d.path === f.path && d.match === f.match) === true;

/** The effect's key: the workspace manifest's digest and the sandbox session's identity (backend, provider, run and placement). */
export function materializationKey(workspaceManifest: Digest, session: SandboxSessionRef): Digest {
  const { backend, provider, run, placement } = session;
  return unwrap(
    digest({ workspaceManifest, session: { backend, provider, run, placement } }),
    "sandbox",
  );
}

const scanOptions = (request: MaterializeRequest, deps: MaterializeDeps): ScanOptions => ({
  ...(deps.roots ? { roots: deps.roots } : {}),
  include: deps.admission.operator?.workspaceInclude ?? [],
  bind: request.mode === "bind",
});

function precheck(request: MaterializeRequest, deps: MaterializeDeps): Refusal | null {
  const root = request?.root;
  if (
    typeof request?.workspace?.doc !== "object" ||
    typeof root !== "string" ||
    !root.startsWith("/") ||
    root.length < 2 ||
    root
      .split("/")
      .slice(1)
      .some((s) => s === "" || s === "." || s === "..") ||
    (request.mode !== "copy" && request.mode !== "bind")
  ) {
    return refuse(
      "invalid_params",
      "a request names a loaded workspace manifest, its sandbox session, an absolute resolved root and copy or bind",
      ["request"],
    );
  }
  if (request.session?.placement !== deps.admission?.placement) {
    return refuse("not_admitted", "the sandbox session is not a placement of this admission", [
      "request",
      "session",
    ]);
  }
  if ((request.workspace.doc.root ?? root) !== root) {
    return refuse(
      "config_invalid",
      "the workspace manifest's root is not this placement's workspace directory",
      ["request", "workspace", "root"],
    );
  }
  for (const [p, e] of Object.entries(request.workspace.doc.entries)) {
    if (e.kind === "local" && overlaps(e.src, root)) {
      return refuse("path_escape", "a local entry's source and the workspace root overlap", [
        "request",
        "workspace",
        "entries",
        p,
        "src",
      ]);
    }
  }
  if (
    (deps.admission.operator?.workspaceInclude.length ?? 0) > 0 &&
    deps.context?.residency !== "attached"
  ) {
    return refuse(
      "forbidden",
      "the floor forbids the operator layer's workspace.include in an unattended run (REQ-SEC-518), and a run not stated attached is read as unattended; the excluded paths stay excluded",
      ["admission", "operator", "workspaceInclude"],
    );
  }
  return null;
}

/** One attempt: the tree built in staging, the fact recorded, then the tree moved into place; a refusal or a stop throws, so the gate never settles it `ok`. */
async function attempt(
  request: MaterializeRequest,
  deps: MaterializeDeps,
  permit: DispatchPermit,
): Promise<{ readonly outcome: EffectOutcome; readonly body: WorkspaceMaterializedBody }> {
  const staging = `${request.root}.materializing`;
  await rm(staging, { recursive: true, force: true });
  await mkdir(staging, { recursive: true });
  const scan = await scanWorkspace(request.workspace, {
    ...scanOptions(request, deps),
    into: staging,
    signal: AbortSignal.any([permit.signal, permit.kill]),
  });
  if (!scan.ok) {
    throw new RefusedError("sandbox", scan.error);
  }
  // The staged tree is held to the decided write scope before anything is recorded or reaches the root.
  // Its `except` reads under the fold (ADR-360), so a variant the volume resolves to an excepted path
  // stays out; `include` reads the staged path as built under the root.
  if (request.scope) {
    const inside = request.scope.include.map(compile);
    const outside = request.scope.except.map((p) => compile(fold(p)));
    const stray = (await readdir(staging, { recursive: true })).find((rel) => {
      const path = `${request.root}/${rel}`;
      return !inside.some((x) => x.test(path)) || outside.some((x) => x.test(fold(path)));
    });
    if (stray !== undefined) {
      await rm(staging, { recursive: true, force: true });
      throw new RefusedError(
        "sandbox",
        refuse(
          "forbidden",
          "a staged path lies outside the write scope the effect was decided on",
          ["scope"],
        ),
      );
    }
  }
  const { entries, tree, excluded, included } = scan.value;
  const body: WorkspaceMaterializedBody = {
    workspaceManifest: request.workspace.digest,
    key: materializationKey(request.workspace.digest, request.session),
    placement: request.session.placement,
    mode: request.mode,
    entries: [...entries],
    tree,
    excluded,
    included,
  };
  if (!isRecordRef(await deps.record({ kind: "materialized", body }))) {
    throw new RefusedError(
      "sandbox",
      refuse("not_recorded", "the materialised workspace could not be recorded on the run", [
        "record",
      ]),
    );
  }
  await rm(request.root, { recursive: true, force: true });
  await rename(staging, request.root);
  return {
    outcome: {
      kind: "ok",
      tool: MATERIALIZE_TOOL as EffectOutcome["tool"],
      result: await deps.result(body),
    },
    body,
  };
}

/** Recovery's re-execution of an attempt in doubt, as `RecoveryActions.execute` runs it: a new attempt from an empty staging directory. */
export const rematerialize = async (
  request: MaterializeRequest,
  deps: MaterializeDeps,
  permit: DispatchPermit,
): Promise<EffectOutcome> => (await attempt(request, deps, permit)).outcome;

/** Materialises the workspace once per key through the gate; returns the fact's body, or a typed refusal with nothing used. */
export async function materializeWorkspace(
  request: MaterializeRequest,
  deps: MaterializeDeps,
): Promise<Result<WorkspaceMaterializedBody, Refusal>> {
  const pre = precheck(request, deps);
  if (pre) {
    return err(pre);
  }
  const key = materializationKey(request.workspace.digest, request.session);
  const prior = await deps.prior(key);
  if (prior) {
    const v = await deps.gate.view(prior.effect);
    if (!v.ok) {
      return v;
    }
    if (v.value.state === "settled" && v.value.outcome.kind === "ok" && prior.body?.key === key) {
      return ok(prior.body);
    }
    return err(
      OPEN.includes(v.value.state)
        ? refuse(
            "recovery_required",
            "the materialisation under this key is not settled; recovery settles it by its recorded plan, and its partial tree is never used",
            ["effect"],
          )
        : refuse(
            "workspace_partial",
            "the materialisation under this key did not settle ok, so its tree is never used",
            ["effect"],
          ),
    );
  }
  if (await occupied(request.root)) {
    return err(
      refuse(
        "config_invalid",
        "the workspace root already holds files; materialisation starts from an empty root",
        ["request", "root"],
      ),
    );
  }
  const dry = await scanWorkspace(request.workspace, scanOptions(request, deps));
  if (!dry.ok) {
    return dry;
  }
  const unbound =
    request.mode === "bind"
      ? dry.value.forbids.find((f) => !denied(deps.admission.profile, f))
      : undefined;
  if (unbound) {
    return err(
      refuse(
        "exclusion_conflict",
        "a bound source holds an excluded path the admitted profile does not forbid reading",
        ["admission", "profile", "fs", "read", "deny"],
      ),
    );
  }
  const proposal = await deps.propose({
    tool: MATERIALIZE_TOOL,
    spec: MATERIALIZE_SPEC,
    workspaceManifest: request.workspace.digest,
    key,
    placement: request.session.placement,
    root: request.root,
    mode: request.mode,
  });
  const spec = proposal?.spec;
  if (
    proposal?.tool?.id !== MATERIALIZE_TOOL ||
    spec?.class !== "idempotent" ||
    spec.idempotency !== MATERIALIZE_SPEC.idempotency ||
    spec.boundary !== "workspace"
  ) {
    return err(
      refuse(
        "config_invalid",
        "the proposal is the workspace.materialize effect with its idempotent spec",
        ["propose"],
      ),
    );
  }
  let body: WorkspaceMaterializedBody | undefined;
  const view = await deps.gate.run(proposal, deps.context, async (permit) => {
    const done = await attempt(request, deps, permit);
    body = done.body;
    return done.outcome;
  });
  if (!view.ok) {
    return view;
  }
  return view.value.state === "settled" && view.value.outcome.kind === "ok" && body
    ? ok(body)
    : err(
        refuse(
          "workspace_partial",
          "the materialisation did not settle ok, so its tree is never used",
          ["effect"],
        ),
      );
}
