/**
 * The compute records (SD-034, SD-176; ADR-054, ADR-055; spec §4.1, §7.1; S2 §4.6, S4 §3.4–§3.5;
 * REQ-SEC-108, -408, -409), C0 slice: the one TypeBox source of each shape the `ExecHandle` seam and
 * the spawn-environment contract carry. A spawned command gets only an explicit allowlist with
 * recorded names plus its placement's credential environment; no record here holds a secret value,
 * only placeholders, route tokens and names. The sandbox, broker and keystore implement them. The
 * workspace manifest and its materialised record are the sandbox's (SD-092; ADR-184, ADR-185).
 * Off the export map (ADR-023).
 */
import { Type } from "typebox";
import { authorization } from "./authority.js";
import { PREREQUISITES } from "../compute/vocabulary.js";
import {
  contentRef,
  digest,
  id,
  instant,
  literals,
  object,
  ordinal,
  runRef,
  safeUInt,
} from "./identity.js";
import { HolderGenerationSchema } from "./run.js";

const MAX = Number.MAX_SAFE_INTEGER;
const label = () => Type.String({ minLength: 1, maxLength: 256 });
/** A relative POSIX path inside the workspace: no leading `/`, no empty, `.` or `..` segment, no NUL. */
const workspacePath = ($id?: string) =>
  Type.String({
    minLength: 1,
    maxLength: 4096,
    pattern: "^(?:\\.|(?!\\.\\.?(?:/|$))[^/\\u0000]+(?:/(?!\\.\\.?(?:/|$))[^/\\u0000]+)*)$",
    ...($id ? { $id } : {}),
  });
/** A portable environment variable name. */
const envName = () => Type.String({ pattern: "^[A-Za-z_][A-Za-z0-9_]{0,127}$" });
/** A run capability (route token or placeholder): useless without the broker, never a provider secret. Its format is the broker's (T60). */
const runCapability = () =>
  Type.Unsafe<string & { readonly runCapability: true }>(
    Type.String({ minLength: 16, maxLength: 512, pattern: "^[\\x21-\\x7e]+$" }),
  );
const exposures = () => Type.Array(object({ name: envName(), grant: id("grant") }));

export const WorkspacePathSchema = workspacePath("heniochos/workspace-path@1");
export const CommandSchema = Type.Union(
  [
    object({
      kind: Type.Literal("argv"),
      argv: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
    }),
    object({ kind: Type.Literal("shell"), script: Type.String({ minLength: 1 }) }),
  ],
  { $id: "heniochos/command@1" },
);

/** What the broker mints for one placement: its route token, routes with placeholder headers, and an environment of proxy URLs and placeholders only (S4 §3.5). */
const placementCredentials = ($id?: string) =>
  object(
    {
      placement: id("placement"),
      run: runRef(),
      origin: Type.Optional(ordinal()),
      routeToken: runCapability(),
      routes: Type.Record(
        Type.String({ pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$" }),
        object({
          baseUrl: Type.String({ minLength: 1, maxLength: 2048 }),
          placeholderHeaders: Type.Record(
            Type.String({ pattern: "^[a-z0-9-]{1,64}$" }),
            runCapability(),
            { additionalProperties: false },
          ),
        }),
        { additionalProperties: false },
      ),
      env: Type.Record(envName(), Type.String({ maxLength: 4096 }), {
        additionalProperties: false,
      }),
      expiresAt: instant(),
    },
    $id,
  );
export const PlacementCredentialsSchema = placementCredentials("heniochos/placement-credentials@1");

/**
 * The spawn-environment contract (SD-176): the explicit allowlist, by name, and the one merge point,
 * the placement's credential environment. The spawner merges `credentials.env` after the allowlist;
 * a name in both refuses (`env_name_conflict`), and nothing else, never the parent's environment,
 * reaches the command. `exposures` lists the names a `process-env` exposure grant admits (REQ-SEC-409).
 */
const spawnEnvironment = ($id?: string) =>
  object(
    {
      allowlist: Type.Record(envName(), Type.String({ maxLength: 32768 }), {
        additionalProperties: false,
      }),
      credentials: Type.Optional(placementCredentials()),
      exposures: exposures(),
    },
    $id,
  );
export const SpawnEnvironmentSchema = spawnEnvironment("heniochos/spawn-environment@1");
/** What a spawn records of its environment: names only, never values. */
const spawnRecord = ($id?: string) =>
  object(
    {
      placement: id("placement"),
      names: Type.Array(envName(), { uniqueItems: true }),
      credentialNames: Type.Array(envName(), { uniqueItems: true }),
      exposures: exposures(),
    },
    $id,
  );
export const SpawnEnvironmentRecordSchema = spawnRecord("heniochos/spawn-environment-record@1");
/** The guard hook's verdict over the merged environment: admitted with the names recorded, or refused naming the offending variables, never their values. */
export const SpawnGuardVerdictSchema = Type.Union(
  [
    object({ kind: Type.Literal("admitted"), record: spawnRecord() }),
    object({
      kind: Type.Literal("refused"),
      code: literals([
        "secret_in_environment",
        "credential_pattern_in_environment",
        "env_name_conflict",
      ] as const),
      names: Type.Array(envName(), { minItems: 1, uniqueItems: true }),
      reason: label(),
    }),
  ],
  { $id: "heniochos/spawn-guard-verdict@1" },
);

/**
 * One command's request data: its spawn environment, working directory, bounds, the holder generation
 * it runs under, and the decision point's `Authorization` for it (U1 §5.7; D-T10-4; ADR-057). A handle
 * built with a decision point refuses `unauthorized` when it is absent, unverified, used or bound to
 * other arguments.
 */
export const ExecRequestSchema = object(
  {
    environment: spawnEnvironment(),
    cwd: Type.Optional(workspacePath()),
    timeoutMs: Type.Integer({ minimum: 1, maximum: MAX }),
    stop: literals(["hard", "cooperative"] as const),
    fence: object({ holder: id("holder"), generation: safeUInt() }),
    writeSet: literals(["watch", "diff", "none"] as const),
    authorization: Type.Optional(authorization()),
  },
  "heniochos/exec-request@1",
);
const writeSet = ($id?: string) =>
  object(
    {
      method: literals(["live-watch", "digest-diff", "typed"] as const),
      created: Type.Array(workspacePath()),
      modified: Type.Array(workspacePath()),
      deleted: Type.Array(workspacePath()),
      modeChanged: Type.Array(workspacePath()),
    },
    $id,
  );
export const WriteSetSchema = writeSet("heniochos/write-set@1");
/** How a command ended, as recorded: its exit, duration, write set and the names of the environment it ran with. */
export const ExecCompletionSchema = object(
  {
    exit: Type.Union([
      object({ kind: Type.Literal("code"), code: Type.Integer({ minimum: 0, maximum: 255 }) }),
      object({
        kind: Type.Literal("signal"),
        signal: Type.String({ pattern: "^SIG[A-Z0-9]{1,16}$" }),
      }),
      object({ kind: Type.Literal("killed"), by: literals(["timeout", "stop", "fence"] as const) }),
    ]),
    ms: safeUInt(),
    writeSet: Type.Optional(writeSet()),
    environment: spawnRecord(),
  },
  "heniochos/exec-completion@1",
);
export const FileEntrySchema = object(
  {
    path: workspacePath(),
    kind: literals(["file", "directory", "symlink", "other"] as const),
    size: Type.Optional(safeUInt()),
    mode: Type.Optional(Type.Integer({ minimum: 0, maximum: 0o7777 })),
    digest: Type.Optional(digest()),
  },
  "heniochos/file-entry@1",
);
/**
 * The capability record of an `ExecHandle`'s backend (S2's `heniochos/sandbox-capabilities@1`), C0
 * fields: what the backend claims to enforce and its lifecycle features. Claims are re-checked by the
 * probe at admission; a claim is never authority.
 */
export const SandboxCapabilitiesSchema = object(
  {
    backend: object({
      id: id("backend"),
      version: label(),
      location: literals(["local", "remote"] as const),
    }),
    isolation: literals([
      "microvm",
      "gvisor",
      "container",
      "os-sandbox",
      "isolate",
      "emulated",
      "none",
    ] as const),
    enforcement: object({
      fsRead: object({ roots: Type.Boolean(), denyBelowRoot: Type.Boolean() }),
      fsWrite: object({ roots: Type.Boolean(), protectedPaths: Type.Boolean() }),
      net: object({
        denyAll: Type.Boolean(),
        brokerHop: literals(["loopback", "unix", "relay", "provider-tunnel", "none"] as const),
      }),
      proc: object({
        killTree: Type.Boolean(),
        noNewPrivs: Type.Union([Type.Boolean(), Type.Literal("n/a-vm")]),
      }),
      env: object({ allowlistOnly: Type.Boolean() }),
    }),
    features: object({
      snapshot: Type.Array(literals(["fs", "full", "dir", "archive"] as const), {
        uniqueItems: true,
      }),
      writeSet: literals(["live-watch", "digest-diff"] as const),
      fence: literals([
        "kill-sandbox",
        "filesystem-pause",
        "stop",
        "destroy",
        "process-group",
      ] as const),
      pty: Type.Boolean(),
    }),
  },
  "heniochos/sandbox-capabilities@1",
);

/** An absolute, resolved host path: no empty, `.` or `..` segment, no NUL. */
const hostPath = () =>
  Type.String({ minLength: 2, maxLength: 4096, pattern: "^(?:/(?!\\.\\.?(?:/|$))[^/\\u0000]+)+$" });
const commit = () => Type.String({ pattern: "^[0-9a-f]{40}(?:[0-9a-f]{24})?$" });
const globs = () =>
  Type.Array(Type.String({ minLength: 1, maxLength: 1024, pattern: "^[^/\\u0000][^\\u0000]*$" }), {
    maxItems: 256,
    uniqueItems: true,
  });
const fileMode = () => Type.Optional(Type.Integer({ minimum: 0, maximum: 0o7777 }));
/** The most entries one workspace manifest holds, so its materialised record (one digest per entry) stays far inside a store's record limit. */
const MAX_ENTRIES = 256;
/**
 * `heniochos/workspace-manifest@1` (SD-092; S2 §5.3; REQ-SEC-516): the desired starting workspace of
 * a placement, data only and content-addressed. Entries are keyed by workspace path; C0 serves
 * `dir`, `file` and `local`, and the later kinds are spelled here so that C0 refuses them by kind.
 * `exclude` adds to the default credential exclusions and never removes one; `environment` holds
 * non-secret literals only; no member holds a credential, so a typed mount's credential is an unknown key.
 * A blob and an archive are stored content, referenced by `ContentRef` (ADR-184).
 */
export const WorkspaceManifestSchema = object(
  {
    schema: Type.Literal("heniochos/workspace-manifest@1"),
    root: Type.Optional(hostPath()),
    base: Type.Optional(
      Type.Union([
        object({ image: label() }),
        object({ snapshot: label() }),
        object({ template: label() }),
      ]),
    ),
    entries: Type.Record(
      workspacePath(),
      Type.Union([
        object({ kind: Type.Literal("dir"), mode: fileMode() }),
        object({
          kind: Type.Literal("file"),
          content: Type.Union([
            object({ text: Type.String({ maxLength: 1_048_576 }) }),
            object({ blob: contentRef() }),
          ]),
          mode: fileMode(),
        }),
        object({
          kind: Type.Literal("local"),
          src: hostPath(),
          select: literals(["git-tracked", "all"] as const),
          readOnly: Type.Optional(Type.Boolean()),
        }),
        object({
          kind: Type.Literal("git"),
          repo: Type.String({ minLength: 1, maxLength: 2048 }),
          ref: commit(),
          subpath: Type.Optional(workspacePath()),
          route: Type.Optional(id("route")),
        }),
        object({
          kind: Type.Literal("worktree"),
          repo: hostPath(),
          base: commit(),
          branch: label(),
        }),
        object({ kind: Type.Literal("archive"), ref: contentRef() }),
        object({
          kind: Type.Literal("mount"),
          ref: Type.Union([
            object({ kind: Type.Literal("provider-volume"), name: label() }),
            object({
              kind: Type.Literal("bucket-gateway"),
              route: id("route"),
              prefix: Type.String({ maxLength: 1024 }),
            }),
          ]),
          readOnly: Type.Boolean(),
        }),
      ]),
      { additionalProperties: false, maxProperties: MAX_ENTRIES },
    ),
    exclude: Type.Optional(globs()),
    environment: Type.Optional(
      Type.Record(
        envName(),
        object({
          value: Type.String({ maxLength: 4096 }),
          description: Type.Optional(Type.String({ maxLength: 1024 })),
        }),
        { additionalProperties: false, maxProperties: 128 },
      ),
    ),
    restoreScope: Type.Optional(object({ exclude: globs() })),
  },
  "heniochos/workspace-manifest@1",
);
/**
 * The `sandbox.workspace.materialized` body (S2 §4.8, §5.4; REQ-SEC-517): the workspace manifest's
 * digest, the materialisation key over that digest and the sandbox session, the placement and mode,
 * each entry's digest in walk order (S2 §5.4: `dir`, `file`, then `local`; by path within a kind), the
 * tree digest, and how many paths were excluded and how many the operator layer's `workspace.include`
 * let in. Digests and counts only, never file contents.
 */
export const WorkspaceMaterializedBodySchema = object(
  {
    workspaceManifest: digest(),
    key: digest(),
    placement: id("placement"),
    mode: literals(["copy", "bind"] as const),
    entries: Type.Array(digest(), { maxItems: MAX_ENTRIES }),
    tree: digest(),
    excluded: safeUInt(),
    included: safeUInt(),
  },
  "heniochos/workspace-materialized@1",
);

export const computeSources = {
  WorkspacePath: WorkspacePathSchema,
  Command: CommandSchema,
  PlacementCredentials: PlacementCredentialsSchema,
  SpawnEnvironment: SpawnEnvironmentSchema,
  SpawnEnvironmentRecord: SpawnEnvironmentRecordSchema,
  SpawnGuardVerdict: SpawnGuardVerdictSchema,
  ExecRequest: ExecRequestSchema,
  WriteSet: WriteSetSchema,
  ExecCompletion: ExecCompletionSchema,
  FileEntry: FileEntrySchema,
  SandboxCapabilities: SandboxCapabilitiesSchema,
} as const;
/** The workspace records, registered after every other source so that their member names leave the printed member order of earlier types as it was. */
export const workspaceSources = {
  WorkspaceManifest: WorkspaceManifestSchema,
  WorkspaceMaterializedBody: WorkspaceMaterializedBodySchema,
} as const;

// ---- The probe report (SD-090, SD-113; ADR-176, ADR-188; REQ-SEC-501, REQ-SEC-101, REQ-SEC-438) ----

const reach = () => Type.Optional(literals(["unreachable", "reachable"] as const));
/** One dimension as the probe found it: enforced, or not, naming the REQ-SEC-101 prerequisite that failed. */
export const DimensionProbeSchema = Type.Union(
  [
    object({ state: Type.Literal("enforced") }),
    object({
      state: literals(["partial", "none"] as const),
      prerequisite: literals(PREREQUISITES),
    }),
  ],
  { $id: "heniochos/dimension-probe@1" },
);
/**
 * What a backend's probe found under one profile (S2's `ProbeReport`, refined by REQ-SEC-101 to name a
 * failed prerequisite; T46's shape, moved here by T49): the record and the profile it ran for, by
 * digest, the enforcement level, each dimension and platform facts. `custody` states, per REQ-SEC-438
 * target, whether the probe found it unreachable; a target it does not state was not shown denied.
 */
export const ProbeReportSchema = object(
  {
    backend: Type.String({ minLength: 1, maxLength: 128 }),
    capabilities: digest(),
    profile: digest(),
    at: instant(),
    level: literals(["full", "partial", "none"] as const),
    dimensions: object({
      fsRead: DimensionProbeSchema,
      fsWrite: DimensionProbeSchema,
      net: DimensionProbeSchema,
      proc: DimensionProbeSchema,
      env: DimensionProbeSchema,
    }),
    facts: Type.Record(
      Type.String({ minLength: 1, maxLength: 128 }),
      Type.String({ maxLength: 1024 }),
    ),
    custody: Type.Optional(
      object({
        custodyDirectory: reach(),
        keystore: reach(),
        keychainServices: reach(),
        sessionBus: reach(),
        unixSockets: reach(),
        processMemory: reach(),
        processEnvironment: reach(),
      }),
    ),
  },
  "heniochos/probe-report@1",
);
/** The probe records, registered after every other source so that the printed member order of earlier types stays as it was. */
export const probeSources = {
  DimensionProbe: DimensionProbeSchema,
  ProbeReport: ProbeReportSchema,
} as const;

// ---- The local fence's record (SD-097; T61; S2 §4.8; REQ-DX-154) ----

/** The most placements one fence record names: a plan's instance limit (`PLAN_INSTANCE_LIMIT`, T26), so one stop is one record. */
const MAX_FENCED = 256;
/**
 * The `sandbox.fence.applied` body (S2:547; X1r1 canonical-event-registry.csv:4179, owner `sandbox`, run
 * and recovery streams): one stop of a previous holder generation on a run's placements by the local
 * process-group fence. It names the previous fence, the method, how many process groups it stopped,
 * how many executions it could not account for, whether the stop is confirmed and how long it took.
 * Ids and counts only, never a path, command or process id. A confirmed stop's `StopEvidence` cites
 * this record as its proof.
 */
export const SandboxFenceAppliedBodySchema = object(
  {
    previous: HolderGenerationSchema,
    placements: Type.Array(id("placement"), { minItems: 1, maxItems: MAX_FENCED }),
    method: Type.Literal("process-group"),
    stopped: safeUInt(),
    unaccounted: safeUInt(),
    confirmed: Type.Boolean(),
    ms: safeUInt(),
  },
  "heniochos/sandbox-fence-applied@1",
);
/** The fence record, registered after every other source so that the printed member order of earlier types stays as it was. */
export const fenceSources = {
  SandboxFenceAppliedBody: SandboxFenceAppliedBodySchema,
} as const;

// ---- The sandbox core's admission and reference records (D-T46-7; S2 §4.8; T94c; ADR-301) ----

const backendId = () => Type.String({ minLength: 1, maxLength: 128 });
/**
 * The `sandbox.probe.recorded` body (S2 §4.8, "per-dimension result, facts"): one placement's
 * admission, recorded before the core answers it. It names the placement, the backend and its record,
 * the admitted profile and the admission by digest, the enforcement the core admitted, and the probe's
 * level, dimensions, platform facts and custody targets. At most 16 facts, each a short value.
 * Digests and enforcement facts only, never a path, profile body or environment value.
 */
export const SandboxProbeRecordedBodySchema = object(
  {
    placement: id("placement"),
    backend: backendId(),
    capabilities: digest(),
    profile: digest(),
    admission: digest(),
    at: instant(),
    level: literals(["full", "partial", "none"] as const),
    enforcement: literals(["full", "partial"] as const),
    dimensions: object({
      fsRead: DimensionProbeSchema,
      fsWrite: DimensionProbeSchema,
      net: DimensionProbeSchema,
      proc: DimensionProbeSchema,
      env: DimensionProbeSchema,
    }),
    facts: Type.Record(
      Type.String({ pattern: "^[a-z][a-zA-Z0-9]{0,63}$" }),
      Type.String({ maxLength: 256 }),
      { additionalProperties: false, maxProperties: 16 },
    ),
    custody: Type.Optional(
      object({
        custodyDirectory: reach(),
        keystore: reach(),
        keychainServices: reach(),
        sessionBus: reach(),
        unixSockets: reach(),
        processMemory: reach(),
        processEnvironment: reach(),
      }),
    ),
  },
  "heniochos/sandbox-probe-recorded@1",
);
/**
 * The `sandbox.session.created` body (S2 §4.8, "backend, providerId, placement, fence, isolation,
 * capabilities digest"): a placement's reference, recorded before its setup. Ids, digests and the
 * admitted enforcement only.
 */
export const SandboxSessionCreatedBodySchema = object(
  {
    backend: backendId(),
    provider: backendId(),
    placement: id("placement"),
    fence: HolderGenerationSchema,
    capabilities: digest(),
    enforcement: literals(["full", "partial"] as const),
  },
  "heniochos/sandbox-session-created@1",
);
/** The two records, registered after every other source so that the printed member order of earlier types stays as it was. */
export const sandboxRecordSources = {
  SandboxProbeRecordedBody: SandboxProbeRecordedBodySchema,
  SandboxSessionCreatedBody: SandboxSessionCreatedBodySchema,
} as const;
