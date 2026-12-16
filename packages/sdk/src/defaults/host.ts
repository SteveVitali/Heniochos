/**
 * The composition's production host port (D-T85-3; ADR-299; L5 §5.1; K7:408). It is `sdk`'s one module
 * that reads the host:
 * - the platform, as `process.platform` spells it, and the user's home through `homedir()`, which are
 *   deployment's `HostPort` facts;
 * - the orchestrator's live environment object, which start-up takes the imported secrets from and
 *   the macOS backend is given;
 * - the macOS host facts (`macosFacts`) and the helper's state (`checkHelper`);
 * - each component-owning package's installed `dist/` files, for its implementation digest;
 * - an eval subject's frozen workspace, one declared artifact at a time, and an eval verifier's
 *   workspace, made fresh for each attempt (T94i; ADR-313);
 * - a run's instruction files, through `instructions`' `nodeFiles`, which never follows a link
 *   (T94k; ADR-319), and the installed extensions a run's trust step identifies, through the same
 *   reader (T94k.1; ADR-321).
 * It also makes the layout's `data/` and `trust/`, the backend's state root and the temp parent,
 * owner-only, when they are absent. It reads each only when called, never at import or construction,
 * and every reader can be injected, so a test passes a platform, a home under its own temporary root,
 * an environment object and an installed-release root. The policy files' paths are derived from the
 * layout and handed on unread: `readPolicyFiles` reads them for T94c's admission.
 *
 * The operator's files in `trust/` are read here too (FIX.11; ADR-403): the installation record, written
 * once and read back, and one owner-only JSON document by name. `trust/` and each file pass one
 * owner-only check (a directory or regular file, never a link, the process's uid, no group or other
 * bit), and no refusal names a path, an error's message or a file's content.
 */
import { createHash } from "node:crypto";
import {
  type Stats,
  closeSync,
  constants,
  existsSync,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  rmSync,
  statSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type Digest,
  type Issue,
  type Refusal,
  type Result,
  RefusedError,
  err,
  ok,
  randomIds,
  refusal,
  validateConfig,
} from "@heniochos/contracts";
import {
  CUSTODY_MODES,
  type DeploymentLayout,
  type HostFacts,
  type HostPort,
} from "@heniochos/deployment";
import {
  type ExtensionResolver,
  type InstructionFiles,
  nodeFiles,
  segments,
} from "@heniochos/instructions";
import {
  type HelperState,
  type LocalRoots,
  type MacosFacts,
  type OrchestratorEnvironment,
  checkHelper,
  macosFacts,
} from "@heniochos/sandbox/macos";
import type { PolicyFile } from "./policy-files.js";

/** The host's readers; each production one reads the real host only when it is called. */
export interface HostReaders {
  /** The platform, as `process.platform` spells it. */
  readonly platform: () => string;
  /** The user's home directory. */
  readonly home: () => string;
  /** The orchestrator's environment: the live object, never a copy, since the secrets' take deletes from it. */
  readonly environment: () => OrchestratorEnvironment;
  readonly macosFacts: () => MacosFacts;
  readonly checkHelper: () => HelperState;
  /** The installed package's directory, or undefined when it does not resolve. */
  readonly packageDir: (name: string) => string | undefined;
  /** One file of a workspace, by its path under `root`, or undefined when it is not a readable file (T94i). */
  readonly workspaceFile: (root: string, path: string) => Uint8Array | undefined;
  /** Empties `root` and makes it and `dirs` under it, owner-only (T94i's verifier workspace). */
  readonly freshWorkspace: (root: string, dirs: readonly string[]) => void;
  /** The reader a run's instruction set is compiled through: `instructions`' `nodeFiles` (T94k). */
  readonly instructionFiles: () => InstructionFiles;
  /** The process's user id, which must own `trust/` and every operator file read in it (FIX.11). */
  readonly uid: () => number;
}
/** Where a run's sandbox and its policy layers live under one installation. */
export interface CompositionRoots {
  readonly layout: DeploymentLayout;
  /** The macOS backend's roots: the home, the three Heniochos stores, the admission records and its state root. */
  readonly sandbox: LocalRoots;
  /** The parent of every placement's run temp. */
  readonly temp: string;
  /** The operator and user policy files, unread: T94c's admission reads them with `readPolicyFiles`. */
  readonly policyFiles: readonly PolicyFile[];
}
/** Each component kind's implementation digest, and the packages that could not be read (they get none). */
export interface ImplementationDigests {
  readonly digests: Readonly<Record<string, Digest>>;
  readonly unread: readonly string[];
  readonly issues: readonly Issue[];
}
/** The composition's host port: deployment's host facts, plus what the composition reads and makes. */
export interface CompositionHost extends HostPort {
  facts(): HostFacts;
  environment(): OrchestratorEnvironment;
  macosFacts(): MacosFacts;
  checkHelper(): HelperState;
  /** Makes the layout's `data/`, `trust/`, the state root and the temp parent owner-only when absent. */
  prepare(layout: DeploymentLayout): Result<CompositionRoots, Refusal>;
  /** The digest of each kind's owning package over its installed `dist/` (K7:408's packed local build). */
  implDigests(kinds: readonly string[]): ImplementationDigests;
  /** An eval subject's frozen workspace: one file under `root`, or undefined when absent (T94i). */
  workspaceFile(root: string, path: string): Uint8Array | undefined;
  /** An eval verifier's workspace: `root` emptied, then made with `dirs`, owner-only (T94i). */
  freshWorkspace(root: string, dirs: readonly string[]): Result<void, Refusal>;
  /** The reader a run's instruction set is compiled through, read only when called (T94k). */
  instructionFiles(): InstructionFiles;
  /** The installed-extension resolver over `root`, through the instruction files reader (T94k.1; ADR-321). */
  extensions(root: string): ExtensionResolver;
  /**
   * The installation record, `installation.json` in the layout's `trust/` (FIX.11; ADR-403): read back,
   * or written once when absent. It answers the record nonce's digest and the four ids minted with it,
   * never the nonce. Refused `config_invalid` at `["installation", …]` for a malformed record, at
   * `["installation", "mode"]` when the record or `trust/` is a link, of another kind or owner, or
   * reachable by its group or others, and at `["installation", "created"]` for a lost create race.
   */
  installation(layout: DeploymentLayout): Result<
    {
      readonly installation: Digest;
      readonly ids: {
        readonly deployment: string;
        readonly tenant: string;
        readonly principal: string;
        readonly device: string;
      };
    },
    Refusal
  >;
  /**
   * One owner-only JSON document `name` in the layout's `trust/`, at most `maxBytes`, parsed with no
   * reviver: its data, or `undefined` when there is none (FIX.11). Refused `config_invalid` at
   * `["config"]` for a malformed document and at `["config", "mode"]` under the record's checks.
   */
  operatorFile(layout: DeploymentLayout, name: string, maxBytes: number): Result<unknown, Refusal>;
}
/** The installation record's content (FIX.11; ADR-403). Internal: not exported from `src/index.ts`. */
export interface InstallationRecord {
  readonly version: 1;
  /** 32 bytes from the platform's CSPRNG, as lowercase hex. */
  readonly nonce: string;
  readonly ids: {
    readonly deployment: string;
    readonly tenant: string;
    readonly principal: string;
    readonly device: string;
  };
}

/** The roots under one installation; those L5 §5.1 does not list sit under its directory too (ADR-299). */
export function compositionRoots(layout: DeploymentLayout, home: string): CompositionRoots {
  return Object.freeze({
    layout,
    sandbox: Object.freeze({
      home,
      heniochos: Object.freeze({
        custody: layout.custodyRoot,
        keystore: layout.keys,
        secrets: `${layout.root}/secrets`,
      }),
      admission: layout.trust,
      state: `${layout.root}/state`,
    }),
    temp: `${layout.root}/temp`,
    policyFiles: Object.freeze([
      Object.freeze({ layer: "operator" as const, path: `${layout.trust}/policy.json` }),
      Object.freeze({ layer: "user" as const, path: `${layout.root}/policy.json` }),
    ]),
  });
}

const OWNER_ONLY = 0o700;
/** The package that owns a component kind, `@heniochos/<package>#<name>`, or undefined. */
const ownerOf = (kind: string): string | undefined => /^(@heniochos\/[a-z0-9-]+)#/u.exec(kind)?.[1];
/**
 * The lowercase hex SHA-256 of `bytes`, a string read as UTF-8. Internal: exported for the eval
 * path's oracle map (T94o; ADR-365), not from `src/index.ts`.
 */
export const sha256 = (bytes: Uint8Array | string) =>
  createHash("sha256").update(bytes).digest("hex");

/** Every file under `dir`, recursively, less `node_modules`, as `subjectOf` walks a member's `dist/`. */
function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "node_modules") {
      return [];
    }
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

/**
 * `subjectOf`'s digest over one package (tooling/kits/standalone.mjs; ADR-101:44): its sorted `dist/`
 * files, each as `<name>/<path from the package directory>`, NUL, the file's SHA-256 and a newline.
 */
function packageDigest(name: string, dir: string): Digest | undefined {
  const dist = join(dir, "dist");
  if (!existsSync(dist) || !statSync(dist).isDirectory()) {
    return undefined;
  }
  const h = createHash("sha256");
  for (const file of filesUnder(dist).sort()) {
    h.update(
      `${name}/${relative(dir, file).split(sep).join("/")}\0${sha256(readFileSync(file))}\n`,
    );
  }
  return `sha256:${h.digest("hex")}`;
}

/** The production reader of one workspace file: a regular file under `root`, never a link out of it. */
function readWorkspaceFile(root: string, path: string): Uint8Array | undefined {
  const file = join(root, path);
  try {
    return relative(root, file).startsWith("..") || !statSync(file).isFile()
      ? undefined
      : readFileSync(file);
  } catch {
    return undefined;
  }
}
/** The production maker of a fresh workspace: `root` removed with what it held, then made with `dirs`. */
function makeFreshWorkspace(root: string, dirs: readonly string[]): void {
  rmSync(root, { recursive: true, force: true });
  for (const dir of ["", ...dirs]) {
    mkdirSync(join(root, dir), { recursive: true, mode: OWNER_ONLY });
  }
}

/** The production reader of an installed package's directory, from its exported `package.json`. */
function installedDir(name: string): string | undefined {
  try {
    return dirname(fileURLToPath(import.meta.resolve(`${name}/package.json`)));
  } catch {
    return undefined;
  }
}

/**
 * The installed-extension resolver over `root` (ADR-321): at C0 only a `path` input resolves, to the
 * directory its plain segments name under `root`, and a stdio server's executable is its tree's
 * `bin/<last segment>`. Every other form needs a registry the C0 host has none of (REC.2).
 */
function installedExtensions(root: string, files: InstructionFiles): ExtensionResolver {
  return {
    async resolve(ref) {
      const parts = segments(ref.source.value);
      if (ref.source.form !== "path" || !parts.ok || parts.value.length === 0) {
        return err(
          refusal("feature_unavailable", "C0 resolves an installed extension by its path only", [
            "source",
          ]),
        );
      }
      const dir = await files.root(`${root}/${parts.value.join("/")}`);
      if (!dir.ok) {
        return dir;
      }
      const name = parts.value.at(-1) as string;
      return ok(
        ref.kind === "mcp-stdio"
          ? { root: dir.value, binary: { dir: `${dir.value}/bin`, name } }
          : { root: dir.value },
      );
    },
  };
}

/** Makes the layout's `data/`, `trust/`, the state root and the temp parent owner-only when absent. */
function madeDirectories(layout: DeploymentLayout, roots: CompositionRoots): boolean {
  try {
    for (const dir of [layout.dataRoot, layout.trust, roots.sandbox.state, roots.temp]) {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true, mode: OWNER_ONLY });
      }
      if (!statSync(dir).isDirectory()) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}
// The error may hold a private path, so only the code is reported.
const unmade = () =>
  err(
    refusal("host_unavailable", "the installation's directories could not be made", [
      "host",
      "directories",
    ]),
  );

const RECORD = "installation.json";
/** The record's cap; one byte more is read, so a record that grows is still refused. */
const RECORD_MAX_BYTES = 4096;
/** The cap an operator document may be read under. */
const OPERATOR_FILE_MAX_BYTES = 1_048_576;
const PLAIN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,254}$/u;
const ID = { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$" } as const;
/** The record's closed schema, with no schema id: a version, the nonce and the four first ids. */
const RECORD_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["version", "nonce", "ids"],
  properties: {
    version: { const: 1 },
    nonce: { type: "string", pattern: "^[0-9a-f]{64}$" },
    ids: {
      type: "object",
      additionalProperties: false,
      required: ["deployment", "tenant", "principal", "device"],
      properties: { deployment: ID, tenant: ID, principal: ID, device: ID },
    },
  },
} as const;
type Rooted = "installation" | "config";
const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const malformed = (root: Rooted, reason: string, path: readonly (string | number)[] = []) =>
  err(refusal("config_invalid", reason, [root, ...path]));
const loose = (root: Rooted) =>
  malformed(
    root,
    "trust/ and each file in it are owner-only and never a link, as the process's own",
    ["mode"],
  );
/** The owner-only check: the process's uid owns it, and its group and others have no bit (keystore's mask). */
const ownerOnly = (st: Stats, uid: number) => st.uid === uid && (st.mode & 0o077) === 0;

/**
 * The JSON in `trust/<name>`, `undefined` when absent, read on one handle: `trust/` passes the owner-only
 * check on its `lstat`, the file is opened with no link followed and no FIFO waited on, and checked on
 * the handle's own `fstat`; then at most `maxBytes`, fatal UTF-8 and `JSON.parse` with no reviver.
 */
function readOperatorFile(
  trust: string,
  name: string,
  maxBytes: number,
  uid: number,
  root: Rooted,
): Result<unknown, Refusal> {
  try {
    const dir = lstatSync(trust);
    if (!dir.isDirectory() || !ownerOnly(dir, uid)) {
      return loose(root);
    }
  } catch {
    return loose(root);
  }
  let fd: number;
  try {
    fd = openSync(
      join(trust, name),
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
  } catch (e) {
    return (e as { code?: unknown }).code === "ENOENT" ? ok(undefined) : loose(root);
  }
  const bytes = new Uint8Array(maxBytes + 1);
  let n = 0;
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || !ownerOnly(st, uid)) {
      return loose(root);
    }
    for (let got = -1; got !== 0 && n < bytes.byteLength; n += got) {
      got = readSync(fd, bytes, n, bytes.byteLength - n, null);
    }
  } catch {
    return malformed(root, "the file could not be read");
  } finally {
    closeSync(fd);
  }
  if (n > maxBytes) {
    return malformed(root, "the file exceeds its size cap");
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, n));
  } catch {
    return malformed(root, "the file is not UTF-8 text");
  }
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return malformed(root, "the file is not JSON");
  }
}
/** `data` checked against the record's closed schema, its refusal path re-rooted at `installation`. */
function checkedRecord(data: unknown): Result<InstallationRecord, Refusal> {
  try {
    return ok(validateConfig<InstallationRecord>("sdk", RECORD_SCHEMA, data));
  } catch (e) {
    if (!(e instanceof RefusedError)) {
      throw e;
    }
    // The path names the member; the reason stays fixed, so no part of the record is repeated.
    return malformed(
      "installation",
      "the installation record is malformed",
      (e.refusal.path ?? []).slice(1),
    );
  }
}
/** Syncs the directory `dir`, where the platform can: the file's own sync stands where it cannot. */
function syncDirectory(dir: string): void {
  try {
    const d = openSync(dir, "r");
    try {
      fsyncSync(d);
    } finally {
      closeSync(d);
    }
  } catch {
    // a platform that cannot sync a directory keeps the file's own sync
  }
}
/**
 * The record's write step (FIX.11; ADR-403), in keystore's `writeKek` form: the whole record goes to a
 * sibling named from 16 more CSPRNG bytes, opened create-exclusive with no link followed at 0600 and
 * synced, which is linked to `installation.json`. `link` never follows or replaces a name, so the
 * record appears whole or not at all, and a name already taken is a lost create race. The sibling is
 * unlinked either way, then `trust/` is synced. Internal: exported, not from `src/index.ts`, as the
 * race's deterministic seam.
 */
export function writeInstallation(
  trust: string,
  record: InstallationRecord,
): Result<void, Refusal> {
  const sibling = join(trust, `.installation-${hex(randomBytes(16))}`);
  const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW;
  // The error may hold a private path, so only the code is reported.
  const unwritten = () =>
    err(
      refusal("host_unavailable", "the installation record could not be written", [
        "host",
        "installation",
      ]),
    );
  let fd: number;
  try {
    fd = openSync(sibling, flags, CUSTODY_MODES.kekFile);
  } catch {
    return unwritten();
  }
  try {
    try {
      const bytes = new TextEncoder().encode(`${JSON.stringify(record)}\n`);
      for (let n = 0; n < bytes.byteLength;) {
        n += writeSync(fd, bytes, n);
      }
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    linkSync(sibling, join(trust, RECORD));
    return ok(undefined);
  } catch (e) {
    return (e as { code?: unknown }).code === "EEXIST"
      ? malformed("installation", "another start wrote the installation record first", ["created"])
      : unwritten();
  } finally {
    try {
      unlinkSync(sibling);
    } catch {
      // the sibling is already gone
    }
    syncDirectory(trust);
  }
}
/** The binding `record` gives: the nonce's SHA-256 and its four ids; the nonce stays here. */
const bindingOf = (record: InstallationRecord) =>
  Object.freeze({
    installation: `sha256:${sha256(Buffer.from(record.nonce, "hex"))}` as const,
    ids: Object.freeze({ ...record.ids }),
  });

/** The host port over `readers`; each one not given is the production reader. Construction reads nothing. */
export function createCompositionHost(readers: Partial<HostReaders> = {}): CompositionHost {
  const read: HostReaders = {
    platform: () => process.platform,
    home: () => homedir(),
    environment: () => process.env,
    macosFacts: () => macosFacts(),
    checkHelper: () => checkHelper(),
    packageDir: installedDir,
    workspaceFile: readWorkspaceFile,
    freshWorkspace: makeFreshWorkspace,
    instructionFiles: () => nodeFiles(),
    // No uid where the platform has none, so no owner check can pass.
    uid: () => process.getuid?.() ?? -1,
    ...readers,
  };
  const made = (layout: DeploymentLayout) =>
    madeDirectories(layout, compositionRoots(layout, read.home()));
  return Object.freeze({
    facts: () => ({ platform: read.platform(), home: read.home() }),
    environment: () => read.environment(),
    macosFacts: () => read.macosFacts(),
    checkHelper: () => read.checkHelper(),
    prepare(layout: DeploymentLayout) {
      const roots = compositionRoots(layout, read.home());
      return madeDirectories(layout, roots) ? ok(roots) : unmade();
    },
    installation(layout: DeploymentLayout) {
      // The directories are made first, as `prepare` makes them: this runs before the composition starts.
      if (!made(layout)) {
        return unmade();
      }
      const found = readOperatorFile(
        layout.trust,
        RECORD,
        RECORD_MAX_BYTES,
        read.uid(),
        "installation",
      );
      if (!found.ok) {
        return found;
      }
      if (found.value !== undefined) {
        const record = checkedRecord(found.value);
        return record.ok ? ok(bindingOf(record.value)) : record;
      }
      // The first configured start: a CSPRNG nonce and four fresh ids, written once.
      const record: InstallationRecord = {
        version: 1,
        nonce: hex(randomBytes(32)),
        ids: {
          deployment: randomIds.next(),
          tenant: randomIds.next(),
          principal: randomIds.next(),
          device: randomIds.next(),
        },
      };
      const written = writeInstallation(layout.trust, record);
      return written.ok ? ok(bindingOf(record)) : written;
    },
    operatorFile(layout: DeploymentLayout, name: string, maxBytes: number) {
      const capped = Number.isSafeInteger(maxBytes) && maxBytes > 0;
      if (
        !PLAIN_NAME.test(name) ||
        name === RECORD ||
        !capped ||
        maxBytes > OPERATOR_FILE_MAX_BYTES
      ) {
        return malformed(
          "config",
          "an operator file is one plain name in trust/, never the installation record, under a positive cap of at most 1 MiB",
        );
      }
      return made(layout)
        ? readOperatorFile(layout.trust, name, maxBytes, read.uid(), "config")
        : unmade();
    },
    implDigests(kinds: readonly string[]) {
      const digests: Record<string, Digest> = {};
      const unread: string[] = [];
      const byPackage = new Map<string, Digest | undefined>();
      for (const kind of kinds) {
        const name = ownerOf(kind);
        if (name === undefined) {
          continue;
        }
        if (!byPackage.has(name)) {
          const dir = read.packageDir(name);
          byPackage.set(name, dir === undefined ? undefined : packageDigest(name, dir));
        }
        const d = byPackage.get(name);
        if (d === undefined) {
          continue;
        }
        digests[kind] = d;
      }
      for (const [name, d] of byPackage) {
        if (d === undefined) {
          unread.push(name);
        }
      }
      const issues = unread.map((name) => ({
        code: "release_unreadable",
        path: ["implDigests", name],
        message:
          "the installed package or its dist/ could not be read, so its components have no digest",
      }));
      return Object.freeze({ digests, unread, issues });
    },
    workspaceFile: (root: string, path: string) => read.workspaceFile(root, path),
    instructionFiles: () => read.instructionFiles(),
    extensions: (root: string) => installedExtensions(root, read.instructionFiles()),
    freshWorkspace(root: string, dirs: readonly string[]) {
      try {
        read.freshWorkspace(root, dirs);
        return ok(undefined);
      } catch {
        // The error may hold a private path, so only the code is reported.
        return err(
          refusal("host_unavailable", "the verifier's workspace could not be made", ["cwd"]),
        );
      }
    },
  });
}
