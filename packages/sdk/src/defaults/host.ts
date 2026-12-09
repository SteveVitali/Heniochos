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
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type Digest,
  type Issue,
  type Refusal,
  type Result,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { DeploymentLayout, HostFacts, HostPort } from "@heniochos/deployment";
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
    ...readers,
  };
  return Object.freeze({
    facts: () => ({ platform: read.platform(), home: read.home() }),
    environment: () => read.environment(),
    macosFacts: () => read.macosFacts(),
    checkHelper: () => read.checkHelper(),
    prepare(layout: DeploymentLayout) {
      const roots = compositionRoots(layout, read.home());
      // The error may hold a private path, so only the code is reported.
      const unmade = () =>
        err(
          refusal("host_unavailable", "the installation's directories could not be made", [
            "host",
            "directories",
          ]),
        );
      try {
        for (const dir of [layout.dataRoot, layout.trust, roots.sandbox.state, roots.temp]) {
          if (!existsSync(dir)) {
            mkdirSync(dir, { recursive: true, mode: OWNER_ONLY });
          }
          if (!statSync(dir).isDirectory()) {
            return unmade();
          }
        }
      } catch {
        return unmade();
      }
      return ok(roots);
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
