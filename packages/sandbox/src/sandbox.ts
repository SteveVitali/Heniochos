/**
 * `createSandbox` (SD-090; ADR-176; REQ-SEC-500, REQ-POS-503, -605, -623, REQ-SEC-101, -112; S2 §4.6).
 * The core dispatches to the host's backend, admits a placement's profile and hands out lazy
 * `ExecHandle`s over it. It holds no approval authority: it never decides, asks or approves, every
 * command needs the caller's `Authorization`, and it enforces only the policy it is given.
 * - **Admission** refuses a weakening first, recording the refusal on the run before it answers and
 *   before any probe, so nothing runs; then binds the settings layers, dispatches by platform, checks
 *   the narrowed profile against the record (configuration time) and admits it on the probe's report
 *   (admission time). The admission record holds the settings, and is recorded before it is returned.
 * - **A handle** is created lazily, at its first call: the backend allocates the reference, the core
 *   records it on the run, and only then runs the fallible setup, so a failed setup still leaves the
 *   reference recorded for `attach` or the sweep. `attach` resumes a placement by reference. Exit codes
 *   are data; refusals are typed, each transient or permanent (`refusalClass`). `close` tears the
 *   placement down: the design row (REQ-SEC-500, S2 §4.9) governs run end, not REQ-POS-503's
 *   superseded "no teardown at run end".
 * - **A long-lived command** (T82's `InteractiveExec`, the handle's `interactive`; T82a, ADR-272) passes
 *   every check a command passes, by the same pre-checks, and reaches the backend's `interactive` on
 *   the placement's handle. It is an attached process bounded by its handle, not REQ-SEC-500's
 *   background start, which `start` still refuses as a later slice.
 */
import {
  type AmbientDeps,
  type CallOptions,
  type Digest,
  type EventStream,
  type Id,
  type RecordRef,
  type Refusal,
  RefusedError,
  type RunRef,
  ambient,
  digest,
  findCredentials,
  requireSeams,
  unwrap,
  validateConfig,
} from "@heniochos/contracts";
import {
  type AuthorizationGuard,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  type SandboxProfile,
  WEAKER_MODES,
} from "@heniochos/contracts/authority";
import type {
  Command,
  ComputeFence,
  ExecHandle,
  ExecRequest,
  HolderGeneration,
  InteractiveExec,
  SpawnGuard,
  WorkspaceMaterializedBody,
} from "@heniochos/contracts/compute";
import { arch, platform } from "node:os";
import { matchesCredentialList } from "./credentials.js";
import {
  type SandboxSettings,
  type SettingsLayer,
  narrowProfile,
  resolveSettings,
} from "./layers.js";
import {
  type BackendPolicy,
  type PlacementHandle,
  type ProbeReport,
  type SandboxCreateRequest,
  type SandboxProvider,
  type SandboxSessionRef,
  capabilitiesDigest,
  checkBackend,
  checkProbe,
  checkProfile,
} from "./provider.js";
import { SANDBOX_REASONS, deepFreeze, refuse } from "./refusals.js";
import { type PlatformFacts, dispatchPlatform } from "./support.js";

export interface SandboxConfig {
  /** The run every placement of this sandbox serves (one run, one sandbox). */
  readonly run: RunRef;
  readonly policy?: BackendPolicy;
}
/** What the sandbox records on the run, before it answers: an admission, a placement's reference, a refused weakening, a materialised workspace (the `sandbox.workspace.materialized` body). */
export type SandboxFact =
  | { readonly kind: "admission"; readonly admission: SandboxAdmission }
  | { readonly kind: "reference"; readonly reference: SandboxSessionRef }
  | {
      readonly kind: "weakening-refused";
      readonly mode: (typeof WEAKER_MODES)[number] | "invalid";
      readonly acknowledged: boolean;
      readonly refusal: Refusal;
    }
  | { readonly kind: "materialized"; readonly body: WorkspaceMaterializedBody };
/** Makes a fact durable on the run and returns its committed record. */
export type SandboxRecorder = (fact: SandboxFact) => Promise<RecordRef>;
export interface SandboxDeps extends AmbientDeps {
  readonly record: SandboxRecorder;
  readonly macos?: SandboxProvider;
  readonly linux?: SandboxProvider;
  /** The host's facts; by default Node's platform and architecture, with the version unknown. */
  readonly platform?: () => PlatformFacts;
  /** The spawn-environment guard (T10's hook; the broker's, T60); without it the core refuses credential-shaped values itself. */
  readonly guard?: SpawnGuard;
  /**
   * The decision point's authorization guard (T55; REQ-SEC-202): with it wired, a command also needs an
   * authorization the decision point minted for this run, unchanged, and unused when single-use; an
   * absent, forged, reused or mismatched one is refused `unauthorized`, naming which.
   */
  readonly authorizations?: AuthorizationGuard;
}
/** The operator layer authority bound at admission (T31's `OperatorLayer`), as far as the sandbox reads it. */
export interface OperatorBinding {
  readonly digest: Digest;
  readonly workspaceInclude: readonly string[];
}
/** One placement's admission: what was admitted, on what evidence, under which settings. Frozen; its digest covers the rest. */
export interface SandboxAdmission {
  readonly run: RunRef;
  readonly placement: Id<"placement">;
  readonly backend: "macos" | "linux";
  readonly capabilities: Digest;
  readonly access: SandboxProvider["access"];
  readonly profile: SandboxProfile;
  readonly probe: ProbeReport;
  readonly enforcement: "full" | "partial";
  readonly platform: PlatformFacts;
  readonly settings: SandboxSettings;
  readonly operator?: OperatorBinding;
  readonly digest: Digest;
}
export interface AdmitOptions extends CallOptions {
  readonly layers?: readonly SettingsLayer[];
  readonly operator?: OperatorBinding;
}
export const SANDBOX_FEATURES = ["start", "snapshot", "pty", "ports", "resume"] as const;
export type FeatureAnswer =
  { readonly kind: "supported" } | { readonly kind: "n/a"; readonly reason: string };
/** T10's `ExecHandle`, lazily created over one admission, with what the C0 slice answers for the rest of REQ-SEC-500's operations. */
export interface SandboxHandle extends ExecHandle {
  readonly admission: SandboxAdmission;
  /** Long-lived commands (T82's seam), behind every check `exec` applies; a backend that serves none refuses `capability_unsupported`. */
  readonly interactive: InteractiveExec;
  /** The placement's reference once it is recorded, or null before the first call. */
  reference(): SandboxSessionRef | null;
  /** Opens the placement with no command, through the one opening its first call takes (create, record the reference, setup; or resume an attached one), and answers the recorded reference (ADR-301). */
  open(options?: CallOptions): Promise<SandboxSessionRef | Refusal>;
  features(): Readonly<Record<(typeof SANDBOX_FEATURES)[number], FeatureAnswer>>;
  start(command: Command): Promise<Refusal>;
  snapshot(kind: string): Promise<Refusal>;
  pty(): Promise<Refusal>;
  exposePort(port: number): Promise<Refusal>;
}
export interface Sandbox {
  /** Configuration time: the record-only refusal of a grant this host's backend cannot enforce, or null. */
  configure(profile: SandboxProfile): Refusal | null;
  admit(profile: SandboxProfile, options?: AdmitOptions): Promise<SandboxAdmission | Refusal>;
  handle(
    admission: SandboxAdmission,
    options: { readonly fence: HolderGeneration },
  ): SandboxHandle | Refusal;
  attach(reference: SandboxSessionRef, admission: SandboxAdmission): SandboxHandle | Refusal;
  /** The run's placements, as the backend lists them. */
  list(options?: CallOptions): EventStream<SandboxSessionRef>;
  /** The backend's `ComputeFence` (T9's seam; its process-group mechanism is the backend's). */
  readonly fence: ComputeFence;
  /** A weaker mode, `none` (a command outside the sandbox) included: refused at C0, acknowledged or not, and recorded first. */
  weaken(request: { readonly mode: string; readonly acknowledgement?: "unsafe" }): Promise<Refusal>;
  /** A settings change after admission: always refused; the next admission binds new settings. */
  changeSettings(change: { readonly scope: string; readonly setting: string }): Refusal;
  deleteSnapshot(snapshot: string): Promise<Refusal>;
}

const PART = "sandbox";
const ISOLATION = ["microvm", "gvisor", "container", "os-sandbox", "isolate", "emulated", "none"];
const CONFIG = {
  type: "object",
  required: ["run"],
  additionalProperties: false,
  properties: {
    run: {
      type: "object",
      required: ["scope", "run"],
      properties: { scope: { type: "object" }, run: { type: "string", minLength: 1 } },
    },
    policy: {
      type: "object",
      additionalProperties: false,
      properties: { isolation: { type: "array", items: { enum: ISOLATION } } },
    },
  },
};
const NA = (reason: string): FeatureAnswer => ({ kind: "n/a", reason });
const FEATURES = deepFreeze({
  start: NA("background processes are a later slice"),
  snapshot: NA("C0 serves no snapshot"),
  pty: NA("C0 has no terminal"),
  ports: NA("port exposure needs capability@3, which is not placed"),
  resume: { kind: "supported" },
} as const);
const isRefusal = (x: unknown): x is Refusal =>
  typeof x === "object" && x !== null && (x as { kind?: unknown }).kind === "refused";
const isRecordRef = (r: unknown): boolean =>
  typeof r === "object" &&
  r !== null &&
  typeof (r as RecordRef).hash === "string" &&
  Number.isSafeInteger((r as RecordRef).seq);
const unsupported = (what: string, feature: keyof typeof FEATURES) =>
  refuse("capability_unsupported", `${what}: ${(FEATURES[feature] as { reason: string }).reason}`, [
    feature,
  ]);

export function createSandbox(config: SandboxConfig, deps: SandboxDeps): Sandbox {
  const c = validateConfig<SandboxConfig>(PART, CONFIG, config);
  requireSeams(PART, deps, ["record"]);
  for (const name of ["macos", "linux"] as const) {
    const p: unknown = deps[name];
    if (p === undefined) {
      continue;
    }
    if (
      typeof p !== "object" ||
      p === null ||
      typeof (p as SandboxProvider).capabilities !== "object"
    ) {
      throw new RefusedError(
        PART,
        refuse("config_invalid", "a backend is a SandboxProvider with its capability record", [
          "deps",
          name,
        ]),
      );
    }
    const bad = checkBackend((p as SandboxProvider).capabilities, c.policy);
    if (bad) {
      throw new RefusedError(PART, { ...bad, path: ["deps", name, ...(bad.path ?? [])] });
    }
  }
  const { clock } = ambient(deps);
  const host = (): PlatformFacts => (deps.platform ?? (() => ({ os: platform(), arch: arch() })))();
  const target = () => dispatchPlatform(host(), deps);
  const admitted = new WeakSet<SandboxAdmission>();
  const recorded = async (fact: SandboxFact): Promise<boolean> => {
    try {
      return isRecordRef(await deps.record(fact));
    } catch {
      return false;
    }
  };
  const refuseWeakening = async (
    mode: string | undefined,
    acknowledged: boolean,
    path: readonly (string | number)[],
  ): Promise<Refusal> => {
    const known = (WEAKER_MODES as readonly unknown[]).includes(mode)
      ? (mode as (typeof WEAKER_MODES)[number])
      : null;
    const r = !known
      ? refuse("invalid_params", "not a sandbox.weaker-mode@1 value; refused all the same", path)
      : refuse(
          PRESENCE_VERIFIER_NOT_ADMITTED,
          known === "none"
            ? "running a command outside the sandbox needs an admitted presence verifier, and C0 admits none"
            : `the weaker sandbox mode ${known} needs an admitted presence verifier, and C0 admits none`,
          path,
        );
    await recorded({
      kind: "weakening-refused",
      mode: known ?? "invalid",
      acknowledged,
      refusal: r,
    });
    return r;
  };

  const malformed = (profile: SandboxProfile): Refusal | null =>
    typeof profile !== "object" ||
    profile === null ||
    typeof profile.placement !== "string" ||
    typeof profile.grantSet !== "string"
      ? refuse(
          "invalid_params",
          "a profile is a heniochos/sandbox-profile@1 with its placement and grant-set digest",
          ["profile"],
        )
      : null;
  function configure(profile: SandboxProfile): Refusal | null {
    const m = malformed(profile);
    if (m) {
      return m;
    }
    const t = target();
    return isRefusal(t) ? t : checkProfile(t.provider.capabilities, profile);
  }

  async function admit(
    profile: SandboxProfile,
    options: AdmitOptions = {},
  ): Promise<SandboxAdmission | Refusal> {
    const extensions: NonNullable<SandboxProfile["extensions"]> = Array.isArray(profile?.extensions)
      ? profile.extensions
      : [];
    const weak = extensions[0];
    if (weak) {
      return refuseWeakening(weak.mode, false, ["profile", "extensions", 0]);
    }
    const settings = resolveSettings(options.layers ?? []);
    if (!settings.ok) {
      return settings.error.code === PRESENCE_VERIFIER_NOT_ADMITTED
        ? refuseWeakening(
            options.layers?.flatMap((l) => l.settings?.weaken ?? [])[0],
            false,
            settings.error.path ?? [],
          )
        : settings.error;
    }
    const m = malformed(profile);
    if (m) {
      return m;
    }
    const t = target();
    if (isRefusal(t)) {
      return t;
    }
    const record = t.provider.capabilities;
    const narrowed = narrowProfile(profile, settings.value);
    const unenforceable = checkProfile(record, narrowed);
    if (unenforceable) {
      return unenforceable;
    }
    let report: ProbeReport;
    try {
      report = await t.provider.probe(narrowed, options.signal ? { signal: options.signal } : {});
    } catch {
      return refuse("backend_unreachable", "the backend's probe did not answer", ["probe"]);
    }
    const disagreed = checkProbe(record, narrowed, report);
    if (disagreed) {
      return disagreed;
    }
    const body = {
      run: structuredClone(c.run),
      placement: profile.placement,
      backend: t.backend,
      capabilities: capabilitiesDigest(record),
      access: t.provider.access,
      profile: structuredClone(narrowed),
      probe: structuredClone(report),
      enforcement: report.level === "full" ? "full" : "partial",
      platform: { ...host() },
      settings: settings.value,
      ...(options.operator
        ? {
            operator: {
              digest: options.operator.digest,
              workspaceInclude: [...options.operator.workspaceInclude],
            },
          }
        : {}),
    } as const;
    const admission: SandboxAdmission = deepFreeze({ ...body, digest: unwrap(digest(body), PART) });
    if (!(await recorded({ kind: "admission", admission }))) {
      return refuse("not_recorded", "the admission could not be recorded on the run", [
        "admission",
      ]);
    }
    admitted.add(admission);
    return admission;
  }

  function lazyHandle(
    admission: SandboxAdmission,
    provider: SandboxProvider,
    fence: HolderGeneration,
    attached: SandboxSessionRef | null,
  ): SandboxHandle {
    let closed = false;
    let reference = attached;
    let opening: Promise<PlacementHandle | Refusal> | null = null;
    const gone = () => refuse("handle_closed", "the handle is closed");
    const request: SandboxCreateRequest = {
      run: admission.run,
      placement: admission.placement,
      fence,
      profile: admission.profile,
    };
    const unreachable = () =>
      refuse("backend_unreachable", "the backend did not answer", ["backend"]);
    const open = (options?: CallOptions): Promise<PlacementHandle | Refusal> =>
      closed
        ? Promise.resolve(gone())
        : (opening ??= (async () => {
            let ready: PlacementHandle | Refusal;
            if (reference) {
              ready = await provider.resume(reference, options).catch(unreachable);
            } else {
              const made = await provider.create(request, options).catch(unreachable);
              if (isRefusal(made)) {
                return made;
              }
              reference = made;
              if (!(await recorded({ kind: "reference", reference: made }))) {
                return refuse(
                  "not_recorded",
                  "the placement's reference could not be recorded on the run, so no setup step runs",
                  ["reference"],
                );
              }
              ready = await provider.setup(made, request, options).catch(unreachable);
            }
            if (!isRefusal(ready) && closed) {
              await ready.close();
              return gone();
            }
            return ready;
          })());
    const forbidden = (path: string) =>
      matchesCredentialList("heniochos/credential-files@1", path)
        ? refuse(
            "credential_path_forbidden",
            "the path matches heniochos/credential-files@1, a read and write forbid in every profile",
            ["path"],
          )
        : null;
    const authorized = (r: ExecRequest): Refusal | null => {
      const a = r?.authorization;
      if (!a || typeof a.expiresAt !== "string" || typeof a.decision !== "object") {
        return refuse(
          "unauthorized",
          "a command runs only with the decision point's authorization for it",
          ["request", "authorization"],
        );
      }
      return Date.parse(a.expiresAt) > clock.now()
        ? null
        : refuse("unauthorized", "the authorization has expired", [
            "request",
            "authorization",
            "expiresAt",
          ]);
    };
    /** The decision point's guard, last of the pre-checks, so a single-use authorization is consumed only by a command that runs. */
    const guarded = (r: ExecRequest): Refusal | null => {
      const why = deps.authorizations?.use(r.authorization, { run: admission.run }) ?? null;
      return why
        ? refuse(
            "unauthorized",
            `the decision point's guard refuses this authorization as ${why}`,
            ["request", "authorization", why],
          )
        : null;
    };
    const secretFree = (command: Command, r: ExecRequest): Refusal | null => {
      const words = command.kind === "argv" ? command.argv : [command.script];
      const i = words.findIndex((w) => findCredentials(w).length > 0);
      if (i >= 0) {
        return refuse("credential_in_argv", "a credential never travels on a command line", [
          "command",
          i,
        ]);
      }
      const env = { ...r.environment.allowlist };
      for (const [name, value] of Object.entries(r.environment.credentials?.env ?? {})) {
        if (Object.hasOwn(env, name)) {
          return refuse(
            "env_name_conflict",
            `the allowlist and the placement's credential environment both name ${name}`,
            ["request", "environment", name],
          );
        }
        env[name] = value;
      }
      if (deps.guard) {
        const verdict = deps.guard(env, {
          run: admission.run,
          placement: admission.placement,
          exposures: r.environment.exposures,
        });
        return verdict.kind === "refused"
          ? refuse(verdict.code, verdict.reason, ["request", "environment", ...verdict.names])
          : null;
      }
      const exposed = new Set(r.environment.exposures.map((x) => x.name));
      const leaked = Object.keys(r.environment.allowlist).find(
        (name) =>
          !exposed.has(name) && findCredentials(r.environment.allowlist[name] ?? "").length > 0,
      );
      return leaked
        ? refuse(
            "credential_pattern_in_environment",
            `the environment variable ${leaked} holds a credential-shaped value`,
            ["request", "environment", leaked],
          )
        : null;
    };
    /** Every check a command passes here, in order, shared by `exec` and `interactive.start`; the guard is last, so a single-use authorization is consumed only by a command that passed the rest. */
    const preChecks = (command: Command, r: ExecRequest): Refusal | null =>
      closed
        ? gone()
        : admission.access === "file-only"
          ? refuse("exec_not_capable", "this placement is file-only; it runs no command")
          : (authorized(r) ?? secretFree(command, r) ?? guarded(r));
    return {
      placement: admission.placement,
      capabilities: provider.capabilities,
      admission,
      reference: () => reference,
      async open(options) {
        const h = await open(options);
        return isRefusal(h) ? h : (reference as SandboxSessionRef);
      },
      features: () => FEATURES,
      async exec(command, r, options) {
        const pre = preChecks(command, r);
        if (pre) {
          return pre;
        }
        const h = await open(options);
        return isRefusal(h) ? h : h.exec(command, r, options);
      },
      interactive: {
        async start(command, r, options) {
          const pre = preChecks(command, r);
          if (pre) {
            return pre;
          }
          const h = await open(options);
          if (isRefusal(h)) {
            return h;
          }
          return h.interactive
            ? h.interactive.start(command, r, options)
            : refuse("capability_unsupported", "this backend starts no long-lived command", [
                "interactive",
              ]);
        },
      },
      async readFile(path, options) {
        const h = closed ? gone() : (forbidden(path) ?? (await open(options)));
        return isRefusal(h) ? h : h.readFile(path, options);
      },
      async writeFile(path, bytes, options) {
        const h = closed ? gone() : (forbidden(path) ?? (await open(options)));
        return isRefusal(h) ? h : h.writeFile(path, bytes, options);
      },
      async *list(path, options) {
        const h = await open(options);
        if (isRefusal(h)) {
          throw new RefusedError(PART, h);
        }
        for await (const e of h.list(path, options)) {
          yield e.digest !== undefined && forbidden(e.path)
            ? {
                path: e.path,
                kind: e.kind,
                ...(e.size !== undefined ? { size: e.size } : {}),
                ...(e.mode !== undefined ? { mode: e.mode } : {}),
              }
            : e;
        }
      },
      async close() {
        if (closed) {
          return;
        }
        closed = true;
        const h = opening ? await opening : null;
        if (h && !isRefusal(h)) {
          await h.close();
        }
      },
      start: async () => unsupported("background start", "start"),
      snapshot: async () => unsupported("snapshot", "snapshot"),
      pty: async () => unsupported("terminal", "pty"),
      exposePort: async () => unsupported("port exposure", "ports"),
    };
  }

  const backendFor = (admission: SandboxAdmission): SandboxProvider | Refusal => {
    if (!admitted.has(admission)) {
      return refuse("not_admitted", "the admission is not one this sandbox recorded", [
        "admission",
      ]);
    }
    const t = target();
    return isRefusal(t)
      ? t
      : t.backend === admission.backend
        ? t.provider
        : refuse("not_admitted", "the admission is for another backend", ["admission", "backend"]);
  };
  return {
    configure,
    admit,
    handle(admission, options) {
      const p = backendFor(admission);
      return isRefusal(p) ? p : lazyHandle(admission, p, options.fence, null);
    },
    attach(reference, admission) {
      const p = backendFor(admission);
      if (isRefusal(p)) {
        return p;
      }
      const same = (a: unknown, b: unknown) =>
        ((x, y) => x.ok && y.ok && x.value === y.value)(digest(a ?? null), digest(b ?? null));
      if (
        reference?.placement !== admission.placement ||
        !same(reference.run, admission.run) ||
        reference.backend !== p.capabilities.backend.id
      ) {
        return refuse("not_admitted", "the reference is not a placement of this admission", [
          "reference",
        ]);
      }
      return lazyHandle(admission, p, reference.fence, reference);
    },
    async *list(options) {
      const t = target();
      if (isRefusal(t)) {
        throw new RefusedError(PART, t);
      }
      yield* t.provider.list({ run: c.run }, options);
    },
    fence: {
      stop: async (previous, fenceTarget, options) => {
        const t = target();
        return isRefusal(t)
          ? { kind: "unsupported", reason: { schema: SANDBOX_REASONS, code: t.code } }
          : t.provider.fence.stop(previous, fenceTarget, options);
      },
    },
    weaken: async (request) =>
      refuseWeakening(request?.mode, request?.acknowledgement !== undefined, ["request", "mode"]),
    changeSettings: (change) =>
      change?.scope === "operator"
        ? refuse(
            "operator_setting_mid_run",
            "operator-layer settings are taken only at admission; the run's settings stay as bound and recorded",
            ["change", String(change.setting)],
          )
        : refuse(
            "settings_mid_run",
            "sandbox settings are bound at admission; the next admission binds new ones",
            ["change", String(change?.setting)],
          ),
    deleteSnapshot: async () =>
      refuse("capability_unsupported", "C0 serves no snapshot, so there is none to delete", [
        "snapshot",
      ]),
  };
}
