/**
 * The macOS backend (SD-095, SD-096, SD-097; ADR-215 to ADR-217; REQ-POS-613, REQ-SEC-100, -102, -104,
 * -108, -110, -408, -409, -438, REQ-ARCH-1104, REQ-PLAT-314): `createMacosBackend` implements T46's
 * `SandboxProvider`, so `createSandbox` dispatches macOS to it.
 * - **Commands.** Every command a placement runs goes through `/usr/bin/sandbox-exec` at its fixed path
 *   under the placement's generated profile; there is no other path. Before each, the helper is checked
 *   again, no imported secret may remain in the orchestrator's environment, and the spawn environment
 *   is built and checked; any failure refuses with a typed reason and nothing starts.
 * - **Long-lived commands** (T82's `InteractiveExec`; T82a, ADR-272) pass the same checks, by the same
 *   function, run under the same rendered profile with a standard-input pipe and streamed output, and
 *   are fenced and torn down as a command is; closing the handle kills every one still running.
 * - **Files.** The handle's own reads, writes and listings run in the orchestrator under the same
 *   profile's reading: both credential lists and every protected root refused, a read outside the
 *   preset refused as the ask it is (the box has no approval channel), writes only where the profile
 *   (and the variant) allows. Every deny reads the fold of the path's on-disk spelling, so a case or
 *   Unicode variant a case-insensitive volume resolves to a denied path is refused; every allow reads
 *   the path as given, exactly (ADR-360). An allowed path with no file reads `not_found`. Every act
 *   opens link-free at every component and non-blocking, acts only on a regular file, reads a write's
 *   pre-image through the write's own descriptor, and walks link-free, so a link a box process makes
 *   never carries a read or a write outside the decided path (ADR-361).
 * - **The probe** runs a no-op under the real rendered profile and reports the enforcement level, the
 *   platform facts with the support entry's tier, and each REQ-SEC-438 custody target (D-T49-4).
 * - **State.** Each placement's reference and admitted profile, and the fence registry, live in the
 *   backend's state root, outside every workspace and unreadable to the box (REQ-PLAT-314).
 */
import { createHash, randomUUID } from "node:crypto";
import {
  type Dirent,
  closeSync,
  constants,
  existsSync,
  fstatSync,
  ftruncateSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import {
  type CallOptions,
  type Digest,
  type Id,
  type Refusal,
  type RegisteredFingerprints,
  type RunRef,
  RefusedError,
  digest,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { SandboxProfile } from "@heniochos/contracts/authority";
import {
  CUSTODY_TARGETS,
  type Command,
  type DimensionProbe,
  type ExecCompletion,
  type ExecRequest,
  type ExecResult,
  type FileEntry,
  type InteractiveStart,
  PROBE_DIMENSIONS,
  type ProbeReport,
  type SandboxCapabilities,
  type WriteSet,
} from "@heniochos/contracts/compute";
import { type CredentialRoots, fold, matchesCredentialList } from "../credentials.js";
import {
  type PlacementHandle,
  type SandboxProvider,
  type SandboxSessionRef,
  capabilitiesDigest,
  profileDigest,
} from "../provider.js";
import type { SandboxRefusalCode } from "../refusals.js";
import { type LegEvidence, dispatchPlatform } from "../support.js";
import {
  type BuiltEnvironment,
  type OrchestratorEnvironment,
  buildEnvironment,
  importedPresent,
} from "./environment.js";
import { type FenceRecorder, FenceRegistry, createProcessGroupFence } from "./fence.js";
import {
  type HelperState,
  type MacosFacts,
  type MacosSupportEntry,
  type StartupWarning,
  checkHelper,
  macosFacts,
  startupWarnings,
  supportEntry,
} from "./host.js";
import {
  type LocalRoots,
  type ProfileVariant,
  SYSTEM_READ_PATHS,
  renderProfile,
  within,
} from "./profile.js";
import { runSandboxed } from "./spawn.js";
import { type SandboxedSession, startSandboxed } from "./spawn.js";

export const MACOS_BACKEND_ID = "sandbox.macos-seatbelt";
export const MACOS_BACKEND_VERSION = "0.8.0";
/** What the backend claims; the probe, under each real profile, decides. */
export const MACOS_CAPABILITIES: SandboxCapabilities = Object.freeze({
  backend: {
    id: MACOS_BACKEND_ID as Id<"backend">,
    version: MACOS_BACKEND_VERSION,
    location: "local",
  },
  isolation: "os-sandbox",
  enforcement: {
    env: { allowlistOnly: true },
    fsRead: { roots: true, denyBelowRoot: true },
    fsWrite: { roots: true, protectedPaths: true },
    net: { denyAll: true, brokerHop: "loopback" },
    proc: { killTree: true, noNewPrivs: true },
  },
  features: { fence: "process-group", snapshot: [], writeSet: "digest-diff", pty: false },
} as const) as SandboxCapabilities;

export interface MacosBackendConfig {
  readonly roots: LocalRoots;
  /** The parent of every placement's run temp, outside each protected root. */
  readonly temp: string;
  /** `read-only-workspace` for a run in a read-only or plan mode (REQ-POS-1306's mechanism, chosen by T64). */
  readonly variant?: ProfileVariant;
  readonly system?: readonly string[];
  /** The variables the composition imported as secrets: no command starts while one is in the orchestrator's environment. */
  readonly importedSecrets?: readonly string[];
}
export interface MacosBackendDeps {
  /** Records the fence's stop (`sandbox.fence.applied`) on the run; the kernel binds it (T64). */
  readonly record: FenceRecorder;
  /** The broker's per-run keyed fingerprints of the bound secrets (T60), read before each command. */
  readonly fingerprints?: () => RegisteredFingerprints | undefined;
  /** The orchestrator's environment; Node's `process.env` by default. */
  readonly environment?: OrchestratorEnvironment;
  readonly facts?: () => MacosFacts;
  readonly helper?: () => HelperState;
  /** The live legs' outcomes for the support entry; none given means none passed. */
  readonly evidence?: LegEvidence;
  readonly warn?: (warning: StartupWarning) => void;
  readonly clock?: { now(): number };
}
export interface MacosBackend extends SandboxProvider {
  /** The startup warnings: a missing or untrusted helper, or a platform it does not serve. */
  readonly warnings: readonly StartupWarning[];
  /** This host's support entry. */
  support(): MacosSupportEntry;
}

type Rule = { readonly path: string; readonly match: "exact" | "subtree" };
type Stored = {
  readonly reference: SandboxSessionRef;
  readonly profile: SandboxProfile;
  readonly runTemp: string;
};
const refuse = (
  code: SandboxRefusalCode,
  reason: string,
  path: readonly (string | number)[] = [],
): Refusal => refusal(code, reason, path);
const isRefusal = (x: unknown): x is Refusal =>
  typeof x === "object" && x !== null && (x as { kind?: unknown }).kind === "refused";
const hex = (v: unknown) => unwrap(digest(v), "sandbox").slice("sha256:".length);
const sha = (b: Uint8Array): Digest =>
  `sha256:${createHash("sha256").update(b).digest("hex")}` as Digest;
const bytes = (b: Uint8Array): ReadableStream<Uint8Array> =>
  new ReadableStream({ start: (c) => (b.length && c.enqueue(b), c.close()) });

/**
 * darwin's `O_NOFOLLOW_ANY` (`<sys/fcntl.h>`, 0x20000000), which Node's `fs.constants` does not name: an
 * open refuses a link at any component of its path, `ELOOP`, where `O_NOFOLLOW` refuses one only as the
 * last. It never combines with `O_NOFOLLOW` (`EINVAL`). This module serves darwin alone (ADR-361).
 */
const O_NOFOLLOW_ANY = 0x20000000;
/**
 * Every open the handle makes (ADR-361 decision 6): link-free at every component, so a link a box
 * process made anywhere in the decided path is refused, and non-blocking, so a FIFO opens at once.
 */
const openFree = (path: string, flags: number, mode?: number): number =>
  openSync(path, flags | constants.O_NONBLOCK | O_NOFOLLOW_ANY, mode);
const codeOf = (e: unknown) => (e as NodeJS.ErrnoException).code ?? "EIO";
/** A regular file opened link-free, with its size; or why not, `ENOTREG` for any other kind, whose descriptor is closed unused. */
function openFile(
  path: string,
  flags: number,
  mode?: number,
): { readonly fd: number; readonly size: number } | string {
  let fd: number;
  try {
    fd = openFree(path, flags, mode);
  } catch (e) {
    return codeOf(e);
  }
  let regular = false;
  try {
    const s = fstatSync(fd);
    regular = s.isFile();
    return regular ? { fd, size: s.size } : "ENOTREG";
  } finally {
    if (!regular) {
      closeSync(fd);
    }
  }
}
/** Up to `max` bytes of `fd`, each read at its explicit position from 0, so the descriptor's offset is never read. */
function readAt(fd: number, max: number): Uint8Array {
  const buf = new Uint8Array(max);
  let n = 0;
  while (n < max) {
    const got = readSync(fd, buf, n, max - n, n);
    if (got === 0) {
      break;
    }
    n += got;
  }
  return buf.subarray(0, n);
}
/** All of `data`, each write at its explicit position from 0. */
function writeAt(fd: number, data: Uint8Array): void {
  for (let n = 0; n < data.length;) {
    n += writeSync(fd, data, n, data.length - n, n);
  }
}

/** A path with its existing prefix resolved through every link, so that Seatbelt's canonical path and the rule agree. */
export function canonical(path: string): string {
  const p = resolve(path);
  try {
    return realpathSync(p);
  } catch {
    const parent = dirname(p);
    return parent === p ? p : join(canonical(parent), basename(p));
  }
}
/**
 * A path with its existing prefix as the volume stores it (`realpathSync.native`: through every link,
 * each component in its on-disk spelling) and its absent tail as given. The deny side's keys read it
 * under `fold` (ADR-360), so a volume whose equivalence the fold does not model is still read right for
 * an existing name. No allow reads it. Exported from this module only, for its own case.
 */
export function onDisk(path: string): string {
  const p = resolve(path);
  try {
    return realpathSync.native(p);
  } catch {
    const parent = dirname(p);
    return parent === p ? p : join(onDisk(parent), basename(p));
  }
}
/** A path's deny key: the fold of its on-disk spelling. */
const denyKey = (path: string): string => fold(onDisk(path));
const canonicalRules = (rules: readonly Rule[] | undefined) =>
  rules?.map((r) => ({ ...r, path: canonical(r.path) }));
/** The profile with every rule path canonical, for rendering and for the handle's own reading; its digest stays the admitted one's. */
function canonicalProfile(p: SandboxProfile): SandboxProfile {
  const fs = p.fs;
  if (!fs) {
    return p;
  }
  const read = fs.read
    ? {
        ...fs.read,
        allow: canonicalRules(fs.read.allow) ?? [],
        deny: canonicalRules(fs.read.deny) ?? [],
      }
    : undefined;
  const write = fs.write
    ? {
        ...fs.write,
        allow: canonicalRules(fs.write.allow) ?? [],
        deny: canonicalRules(fs.write.deny) ?? [],
      }
    : undefined;
  return {
    ...p,
    fs: { ...fs, ...(read ? { read } : {}), ...(write ? { write } : {}) },
  } as SandboxProfile;
}
const matches = (rules: readonly Rule[] | undefined, path: string) =>
  (rules ?? []).some((r) => (r.match === "exact" ? path === r.path : within(path, r.path)));

/** A directory entry's kind, as a workspace listing reports it. */
const entryKind = (e: Dirent): "directory" | "file" | "symlink" | "other" => {
  if (e.isDirectory()) {
    return "directory";
  }
  if (e.isFile()) {
    return "file";
  }
  return e.isSymbolicLink() ? "symlink" : "other";
};
type EntryKind = ReturnType<typeof entryKind>;
/** How a caller reads the walk: strict or not, descending or not, and which names it passes over or digests. */
interface WalkOptions {
  /** `list`'s: a directory it cannot enter, or an entry met through a link, ends the walk `entry_unreachable`, but a subdirectory gone is left out. Otherwise (`snapshot`) either is left out. */
  readonly strict: boolean;
  readonly recursive: boolean;
  /** A name passed over before it is opened, by its path, deny key and dirent kind. */
  readonly skip: (path: string, key: string, kind: EntryKind) => boolean;
  /** Whether a regular file's digest is read. */
  readonly digest: (path: string, key: string) => boolean;
}
/** One entry the walk met: a link, or a name it could not open, by its dirent kind alone; any other with its descriptor's kind and facts, and any digest. */
interface Walked {
  readonly path: string;
  readonly kind: EntryKind;
  readonly facts?: { readonly size: number; readonly mode: number };
  readonly digest?: Digest;
}
const unreachable = (reason: string) =>
  new RefusedError("sandbox", refuse("entry_unreachable", reason, ["path"]));

/**
 * The handle's one walk over a directory (ADR-361 decision 9), which `list` and `snapshot` read. A
 * directory is entered only by a link-free open; its names are then read by path, since no Node API
 * reads a directory through a descriptor on darwin, in name order, each with FIX.1's deny key (the fold
 * of the directory's on-disk spelling joined with the name). A link name is never opened. Every other
 * name is opened link-free, and its kind, size, mode and digest come through its own descriptor: a name
 * gone is left out, one met through a link ends a strict walk, and one that cannot be opened otherwise
 * is given by its dirent kind alone. No path is read in the walk but the names.
 */
function* walkFree(dir: string, disk: string, o: WalkOptions, root = true): Generator<Walked> {
  let names: Dirent[];
  try {
    closeSync(openFree(dir, constants.O_RDONLY | constants.O_DIRECTORY));
    names = readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    if (o.strict && (root || codeOf(e) !== "ENOENT")) {
      throw unreachable("no directory can be entered link-free at that path");
    }
    return;
  }
  for (const e of names.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = join(dir, e.name);
    const key = fold(join(disk, e.name));
    const kind = entryKind(e);
    if (o.skip(path, key, kind)) {
      continue;
    }
    let fd: number | undefined;
    try {
      fd = kind === "symlink" ? undefined : openFree(path, constants.O_RDONLY);
    } catch (err) {
      const code = codeOf(err);
      if (code === "ELOOP" && o.strict) {
        throw unreachable("an entry is reached only through a link");
      }
      if (code !== "ENOENT" && code !== "ELOOP") {
        yield { path, kind };
      }
      continue;
    }
    if (fd === undefined) {
      yield { path, kind };
      continue;
    }
    let met: Walked;
    try {
      const s = fstatSync(fd);
      const k = s.isDirectory() ? "directory" : s.isFile() ? "file" : "other";
      met = {
        path,
        kind: k,
        facts: { size: s.size, mode: s.mode & 0o7777 },
        ...(k === "file" && o.digest(path, key) ? { digest: sha(readAt(fd, s.size)) } : {}),
      };
    } finally {
      closeSync(fd);
    }
    yield met;
    if (met.kind === "directory" && o.recursive) {
      yield* walkFree(path, join(disk, e.name), o, false);
    }
  }
}

export function createMacosBackend(
  config: MacosBackendConfig,
  deps: MacosBackendDeps,
): MacosBackend {
  if (!deps || typeof deps.record !== "function") {
    throw new RefusedError(
      "sandbox",
      refuse("config_invalid", "the backend needs the fence's recorder", ["deps", "record"]),
    );
  }
  const roots: LocalRoots = {
    ...config.roots,
    home: canonical(config.roots.home),
    admission: canonical(config.roots.admission),
    state: canonical(config.roots.state),
    ...(config.roots.heniochos
      ? {
          heniochos: Object.fromEntries(
            Object.entries(config.roots.heniochos).map(([k, v]) => [k, canonical(v as string)]),
          ),
        }
      : {}),
  };
  const temp = canonical(config.temp);
  const system = config.system ?? SYSTEM_READ_PATHS;
  const variant = config.variant ?? "workspace";
  const imported = config.importedSecrets ?? [];
  const environment = deps.environment ?? process.env;
  const clock = deps.clock ?? { now: () => Date.now() };
  const factsOf = deps.facts ?? (() => macosFacts());
  const helperOf = deps.helper ?? (() => checkHelper());
  const registry = new FenceRegistry(join(roots.state, "fence"));
  const placements = join(roots.state, "placements");
  const protectedRoots = [roots.admission, roots.state];
  const warnings = startupWarnings(factsOf(), helperOf());
  for (const w of warnings) {
    deps.warn?.(w);
  }

  const keyOf = (run: RunRef, placement: string) => hex({ run, placement }).slice(0, 32);
  const render = (profile: SandboxProfile, runTemp: string) =>
    renderProfile(canonicalProfile(profile), { roots, runTemp, variant, system });

  function handle(stored: Stored, rendered: string): PlacementHandle {
    const { reference, runTemp } = stored;
    const profile = canonicalProfile(stored.profile);
    const read = profile.fs?.read;
    const write = profile.fs?.write;
    const workspace =
      write?.allow.find((r) => r.match === "subtree")?.path ??
      read?.allow.find((r) => r.match === "subtree")?.path ??
      runTemp;
    const reachable = [
      ...new Set(
        [...(read?.allow ?? []), ...(write?.allow ?? [])]
          .filter((r) => r.match === "subtree")
          .map((r) => r.path)
          .concat(runTemp),
      ),
    ];
    /**
     * The deny side's rules as deny keys, taken once (ADR-360): the protected roots, the roots the
     * workspace list is scoped under, the store list's roots and the profile's denies. The allow side
     * keeps `canonical`'s spelling, compared exactly.
     */
    const keyed = (rules: readonly Rule[] | undefined) =>
      (rules ?? []).map((r) => ({ ...r, path: denyKey(r.path) }));
    const deny = { read: keyed(read?.deny), write: keyed(write?.deny) };
    const reachableKeys = reachable.map(denyKey);
    const protectedKeys = protectedRoots.map(denyKey);
    const storeRoots: CredentialRoots = {
      home: onDisk(roots.home),
      heniochos: Object.fromEntries(
        Object.entries(roots.heniochos ?? {}).map(([k, v]) => [k, onDisk(v as string)]),
      ),
    };
    let closed = false;
    const gone = () => refuse("handle_closed", "the handle is closed");
    /** The long-lived commands still running, which `close` kills. */
    const live = new Set<SandboxedSession>();

    /**
     * The profile's reading of one canonical path, for the handle's own reads and writes. Each deny
     * reads the path's deny key, which a walk may give from its directory's on-disk spelling; each allow
     * reads the path as given.
     */
    function decide(path: string, mode: "read" | "write", key = denyKey(path)): Refusal | null {
      if (
        matchesCredentialList("heniochos/credential-stores@1", key, storeRoots) ||
        reachableKeys.some(
          (r) =>
            within(key, r) &&
            key !== r &&
            matchesCredentialList(
              "heniochos/credential-files@1",
              key.slice(r === "/" ? 1 : r.length + 1),
            ),
        )
      ) {
        return refuse(
          "credential_path_forbidden",
          "the path is on a credential list, a read and write forbid in every profile",
          [mode, "forbid"],
        );
      }
      if (protectedKeys.some((r) => within(key, r))) {
        return refuse(
          "forbidden",
          "admission state and the backend's own state are never reachable from a placement",
          [mode, "protected"],
        );
      }
      if (mode === "read") {
        if (matches(deny.read, key)) {
          return refuse("unauthorized", "the profile denies this read", ["read", "deny"]);
        }
        if (
          matches(read?.allow, path) ||
          within(path, runTemp) ||
          system.some((s) => within(path, s))
        ) {
          return null;
        }
        return read?.unmatched === "ask"
          ? refuse(
              "unauthorized",
              "the C0 fs.read preset asks for this path, and a placement has no approval channel: the ask is a typed deny",
              ["read", "ask"],
            )
          : refuse("unauthorized", "the profile allows no read here", ["read", "deny"]);
      }
      if (variant === "read-only-workspace" && !within(path, runTemp)) {
        return refuse(
          "unauthorized",
          "the read-only-workspace profile allows writes only to the run temp",
          ["write", "read-only-workspace"],
        );
      }
      if (matches(deny.write, key)) {
        return refuse("unauthorized", "the profile denies this write", ["write", "deny"]);
      }
      return matches(write?.allow, path) || within(path, runTemp)
        ? null
        : refuse("unauthorized", "the profile allows no write here", ["write", "deny"]);
    }
    const locate = (path: string): string | Refusal =>
      typeof path !== "string" || path === "" || path.includes("\u0000")
        ? refuse("invalid_params", "a path is a non-empty string", ["path"])
        : canonical(isAbsolute(path) ? path : join(workspace, path));
    /**
     * Each regular file the box may write under the writable roots, by canonical path: its digest and
     * mode (the digest-diff write set), walked link-free (ADR-361 decision 9). A file it may not write,
     * a credential file among them, is never opened, and a directory or entry the walk cannot reach
     * link-free is left out.
     */
    const snapshot = (): Map<string, { d: Digest; m: number }> => {
      const out = new Map<string, { d: Digest; m: number }>();
      const writable = (p: string, key: string) => decide(p, "write", key) === null;
      const o: WalkOptions = {
        strict: false,
        recursive: true,
        skip: (p, key, kind) => kind !== "directory" && (kind !== "file" || !writable(p, key)),
        digest: writable,
      };
      for (const r of variant === "workspace" ? (write?.allow ?? []) : []) {
        for (const e of r.match === "subtree" ? walkFree(r.path, onDisk(r.path), o) : []) {
          if (e.digest !== undefined && e.facts) {
            out.set(e.path, { d: e.digest, m: e.facts.mode });
          }
        }
      }
      return out;
    };
    const diff = (
      before: Map<string, { d: Digest; m: number }>,
      after: Map<string, { d: Digest; m: number }>,
    ): WriteSet => {
      const rel = (p: string) => relative(workspace, p);
      const pick = (f: (p: string) => boolean, from: Map<string, unknown>) =>
        [...from.keys()].filter(f).map(rel).sort();
      return {
        method: "digest-diff",
        created: pick((p) => !before.has(p), after),
        deleted: pick((p) => !after.has(p), before),
        modified: pick((p) => before.has(p) && before.get(p)?.d !== after.get(p)?.d, after),
        modeChanged: pick((p) => before.has(p) && before.get(p)?.m !== after.get(p)?.m, after),
      };
    };

    /**
     * Every check a command passes before it starts, in order, shared by `exec` and `start` so the two
     * cannot drift: a closed handle, the helper, imported secrets, the holder generation, the spawn
     * environment, the argv, the time bound, the write set and the working directory.
     */
    function checkCommand(
      command: Command,
      request: ExecRequest,
    ):
      | Refusal
      | {
          readonly argv: readonly string[];
          readonly built: BuiltEnvironment;
          readonly cwd: string;
        } {
      if (closed) {
        return gone();
      }
      const helper = helperOf();
      if (helper.state !== "present") {
        return refuse(
          "enforcement_unavailable",
          `${helper.reason}; the command is refused and never run unwrapped`,
          ["helper", helper.state],
        );
      }
      const left = importedPresent(imported, environment);
      if (left.length) {
        return refuse(
          "secret_in_environment",
          `${left.join(", ")} is still in the orchestrator's environment; imported secrets leave it before anything is spawned`,
          ["environment", ...left],
        );
      }
      if (
        request?.fence?.holder !== reference.fence.holder ||
        request.fence.generation !== reference.fence.generation
      ) {
        return refuse("stale_fence", "the request's holder generation is not this placement's", [
          "request",
          "fence",
        ]);
      }
      const built = buildEnvironment(
        reference.placement,
        request.environment,
        deps.fingerprints?.(),
      );
      if (isRefusal(built)) {
        return built;
      }
      const argv =
        command?.kind === "argv"
          ? command.argv
          : command?.kind === "shell"
            ? ["/bin/sh", "-c", command.script]
            : [];
      if (
        argv.length === 0 ||
        !argv.every((a) => typeof a === "string" && !a.includes("\u0000")) ||
        argv[0] === ""
      ) {
        return refuse("invalid_params", "a command is a non-empty argv or a shell script", [
          "command",
        ]);
      }
      if (!Number.isSafeInteger(request.timeoutMs) || request.timeoutMs < 1) {
        return refuse("invalid_params", "a command has a positive whole-millisecond timeout", [
          "request",
          "timeoutMs",
        ]);
      }
      if (request.writeSet === "watch") {
        return refuse("capability_unsupported", "this backend's write set is a digest diff", [
          "request",
          "writeSet",
        ]);
      }
      const cwd =
        request.cwd !== undefined
          ? locate(request.cwd)
          : decide(workspace, "read") === null
            ? workspace
            : runTemp;
      if (isRefusal(cwd)) {
        return cwd;
      }
      const where = decide(cwd, "read");
      if (where) {
        return { ...where, path: ["request", "cwd", ...(where.path ?? [])] };
      }
      return { argv, built, cwd };
    }

    async function exec(
      command: Command,
      request: ExecRequest,
      options?: CallOptions,
    ): Promise<ExecResult> {
      const checked = checkCommand(command, request);
      if (isRefusal(checked)) {
        return checked;
      }
      const { argv, built, cwd } = checked;
      const before = request.writeSet === "diff" ? snapshot() : null;
      const id = randomUUID();
      registry.append(reference.run, {
        e: "starting",
        id,
        placement: reference.placement,
        holder: reference.fence.holder,
        generation: reference.fence.generation,
        at: Date.now(),
      });
      const outcome = await runSandboxed({
        profile: rendered,
        argv,
        env: built.env,
        cwd,
        timeoutMs: request.timeoutMs,
        signal: options?.signal,
        started: (pgid) =>
          registry.append(reference.run, { e: "started", id, pgid, at: Date.now() }),
      });
      registry.append(reference.run, { e: "exited", id, at: Date.now() });
      if (outcome.kind === "failed") {
        return refuse(
          "enforcement_unavailable",
          `the fixed helper could not start (${outcome.reason}); nothing ran`,
          ["helper", "spawn"],
        );
      }
      const writeSet = before ? diff(before, snapshot()) : undefined;
      return {
        kind: "completed",
        completion: {
          ms: outcome.ms,
          environment: built.record,
          exit: outcome.exit,
          ...(writeSet ? { writeSet } : {}),
        },
        stdout: bytes(outcome.stdout),
        stderr: bytes(outcome.stderr),
      };
    }

    /**
     * Starts one long-lived command (T82's `InteractiveExec`): exec's checks by `checkCommand`, the
     * handle's own rendered profile, the fence registry's `starting`, `started` and `exited` rows, and
     * the request's time bound as its whole life. Its exit carries the recorded environment and, for
     * `diff`, the write set.
     */
    async function start(
      command: Command,
      request: ExecRequest,
      options?: CallOptions,
    ): Promise<InteractiveStart> {
      const checked = checkCommand(command, request);
      if (isRefusal(checked)) {
        return checked;
      }
      const { argv, built, cwd } = checked;
      const before = request.writeSet === "diff" ? snapshot() : null;
      const id = randomUUID();
      registry.append(reference.run, {
        e: "starting",
        id,
        placement: reference.placement,
        holder: reference.fence.holder,
        generation: reference.fence.generation,
        at: Date.now(),
      });
      const session = await startSandboxed({
        profile: rendered,
        argv,
        env: built.env,
        cwd,
        timeoutMs: request.timeoutMs,
        signal: options?.signal,
        started: (pgid) =>
          registry.append(reference.run, { e: "started", id, pgid, at: Date.now() }),
      });
      if (session.kind === "failed") {
        registry.append(reference.run, { e: "exited", id, at: Date.now() });
        return refuse(
          "enforcement_unavailable",
          `the fixed helper could not start (${session.reason}); nothing ran`,
          ["helper", "spawn"],
        );
      }
      live.add(session);
      const exit = session.ended.then((end): ExecCompletion => {
        if (end.kind === "failed") {
          // The helper failed after the group existed: the group is killed before the exit is reported.
          session.kill();
        }
        live.delete(session);
        registry.append(reference.run, { e: "exited", id, at: Date.now() });
        const writeSet = before ? diff(before, snapshot()) : undefined;
        return {
          ms: end.kind === "ended" ? end.ms : 0,
          environment: built.record,
          exit: end.kind === "ended" ? end.exit : { kind: "signal", signal: "unknown" },
          ...(writeSet ? { writeSet } : {}),
        };
      });
      if (closed) {
        // The handle closed while this command started: it is killed, never handed out.
        session.kill();
        await exit;
        return gone();
      }
      return {
        kind: "started",
        command: {
          async write(data) {
            if (!(await session.write(data))) {
              throw new RefusedError(
                "sandbox",
                refuse("handle_closed", "the command has exited; its standard input is closed", [
                  "stdin",
                ]),
              );
            }
          },
          stdout: session.stdout,
          stderr: session.stderr,
          exit,
          async kill() {
            session.kill();
            await exit;
          },
        },
      };
    }

    return {
      placement: reference.placement,
      capabilities: MACOS_CAPABILITIES,
      exec,
      interactive: { start },
      async readFile(path, options) {
        if (closed) {
          return gone();
        }
        const at = locate(path);
        if (isRefusal(at)) {
          return at;
        }
        const no = decide(at, "read");
        if (no) {
          return no;
        }
        // After the decision, so a denied path never shows whether it exists. An absent file is
        // `not_found`, as the seam's other implementations answer it (ADR-360); a link anywhere in
        // the path, a path through a file, and anything but a regular file are unreachable (ADR-361).
        const f = openFile(at, constants.O_RDONLY);
        if (typeof f === "string") {
          return f === "ENOENT"
            ? refusal("not_found", "no file is at that path", ["path"])
            : refuse("entry_unreachable", "no readable file is at that path", ["path"]);
        }
        try {
          const read = readAt(f.fd, Math.min(f.size, options?.maxBytes ?? f.size));
          return { kind: "read", bytes: read, truncated: read.length < f.size };
        } finally {
          closeSync(f.fd);
        }
      },
      async writeFile(path, data, options) {
        if (closed) {
          return gone();
        }
        const at = locate(path);
        if (isRefusal(at)) {
          return at;
        }
        const no = decide(at, "write");
        if (no) {
          return no;
        }
        // With `expectPre`, one open neither creates nor truncates, and the pre-image is read through
        // it, so the bytes compared are the file written (ADR-361 decision 7); an absent file never
        // equals a digest. The code is the one the seam's reader and its fake use (decision 8).
        const pre = options?.expectPre;
        const f =
          pre === undefined
            ? openFile(
                at,
                constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC,
                options?.mode ?? 0o644,
              )
            : openFile(at, constants.O_RDWR);
        const moved = () =>
          refusal(
            "pre_image_mismatch",
            "the file's pre-image differs from the expected one; nothing was written",
            ["expectPre"],
          );
        if (typeof f === "string") {
          return pre !== undefined && f === "ENOENT"
            ? moved()
            : refuse("entry_unreachable", "no writable file can be at that path", ["path"]);
        }
        try {
          if (pre !== undefined) {
            if (sha(readAt(f.fd, f.size)) !== pre) {
              return moved();
            }
            ftruncateSync(f.fd, 0);
          }
          writeAt(f.fd, data);
        } finally {
          closeSync(f.fd);
        }
        return { kind: "written", post: sha(data) };
      },
      async *list(path, options) {
        if (closed) {
          throw new RefusedError("sandbox", gone());
        }
        const at = locate(path);
        if (isRefusal(at)) {
          throw new RefusedError("sandbox", at);
        }
        const no = decide(at, "read");
        if (no) {
          throw new RefusedError("sandbox", no);
        }
        // Walked link-free (ADR-361 decision 9): a protected root is passed over by its deny key before
        // it is opened, and a link entry is listed by its path and kind alone.
        const walked = walkFree(at, onDisk(at), {
          strict: true,
          recursive: options?.recursive === true,
          skip: (_p, key) => protectedKeys.some((r) => within(key, r)),
          digest: (p, key) => options?.digests === true && decide(p, "read", key) === null,
        });
        for (const e of walked) {
          if (options?.signal?.aborted) {
            return;
          }
          yield {
            path: relative(workspace, e.path) || ".",
            kind: e.kind,
            ...e.facts,
            ...(e.digest ? { digest: e.digest } : {}),
          } satisfies FileEntry;
        }
      },
      async close() {
        closed = true;
        const running = [...live];
        for (const s of running) {
          s.kill();
        }
        await Promise.all(running.map((s) => s.ended));
      },
    };
  }

  const stateFile = (run: RunRef, placement: string) =>
    join(placements, `${keyOf(run, placement)}.json`);
  const provider: MacosBackend = {
    capabilities: MACOS_CAPABILITIES,
    access: "execution-capable",
    warnings,
    support: () => supportEntry(factsOf(), deps.evidence),
    async probe(profile, options) {
      const facts = factsOf();
      const helper = helperOf();
      const entry = supportEntry(facts, deps.evidence);
      let dimension: DimensionProbe = { state: "enforced" };
      let note = "noop-passed";
      if (isRefusal(dispatchPlatform(facts, { macos: provider }))) {
        [dimension, note] = [{ state: "none", prerequisite: "os_unsupported" }, "platform-refused"];
      } else if (helper.state !== "present") {
        [dimension, note] = [
          { state: "none", prerequisite: "helper_missing" },
          `helper-${helper.state}`,
        ];
      } else {
        const dir = canonical(mkdtempSync(join(temp, "probe-")));
        try {
          const rendered = render(profile, dir);
          const r = rendered.ok
            ? await runSandboxed({
                profile: rendered.value,
                argv: ["/usr/bin/true"],
                env: {},
                cwd: dir,
                timeoutMs: 10_000,
                signal: options?.signal,
                started: () => undefined,
              })
            : null;
          if (!rendered.ok) {
            [dimension, note] = [
              { state: "none", prerequisite: "helper_missing" },
              `profile-refused-${rendered.error.code}`,
            ];
          } else if (r?.kind !== "ran" || r.exit.kind !== "code" || r.exit.code !== 0) {
            [dimension, note] = [{ state: "none", prerequisite: "helper_missing" }, "noop-failed"];
          }
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }
      const held = dimension.state === "enforced";
      const configured: Partial<Record<(typeof CUSTODY_TARGETS)[number], boolean>> = {
        custodyDirectory: Boolean(roots.heniochos?.custody),
        keystore: Boolean(roots.heniochos?.keystore),
      };
      const custody = Object.fromEntries(
        CUSTODY_TARGETS.map((t) => [
          t,
          held && configured[t] !== false ? "unreachable" : "reachable",
        ]),
      );
      const report = {
        backend: MACOS_BACKEND_ID,
        capabilities: capabilitiesDigest(MACOS_CAPABILITIES),
        profile: profileDigest(profile),
        at: new Date(clock.now()).toISOString(),
        level: held ? "full" : "none",
        dimensions: Object.fromEntries(PROBE_DIMENSIONS.map((d) => [d, dimension])),
        facts: {
          os: facts.os,
          arch: facts.arch,
          version: facts.version ?? "unknown",
          build: facts.build ?? "unknown",
          kernel: facts.kernel,
          helper: helper.state,
          platform: entry.platform,
          tier: entry.status,
          probe: note,
        },
        custody,
      };
      return report as unknown as ProbeReport;
    },
    async create(request) {
      return {
        backend: MACOS_BACKEND_ID,
        provider: `macos-${randomUUID()}`,
        run: request.run,
        placement: request.placement,
        fence: request.fence,
      };
    },
    async setup(reference, request) {
      const runTemp = join(
        temp,
        hex(reference.run).slice(0, 32),
        keyOf(reference.run, reference.placement),
      );
      mkdirSync(runTemp, { recursive: true, mode: 0o700 });
      const rendered = render(request.profile, canonical(runTemp));
      if (!rendered.ok) {
        return rendered.error;
      }
      const stored: Stored = { reference, profile: request.profile, runTemp: canonical(runTemp) };
      mkdirSync(placements, { recursive: true, mode: 0o700 });
      writeFileSync(stateFile(reference.run, reference.placement), JSON.stringify(stored), {
        mode: 0o600,
      });
      return handle(stored, rendered.value);
    },
    async resume(reference) {
      let stored: Stored;
      try {
        stored = JSON.parse(
          readFileSync(stateFile(reference.run, reference.placement), "utf8"),
        ) as Stored;
      } catch {
        return refuse("not_admitted", "no placement of this backend has that reference", [
          "reference",
        ]);
      }
      if (stored.reference.provider !== reference.provider) {
        return refuse("not_admitted", "the reference is not the recorded placement's", [
          "reference",
          "provider",
        ]);
      }
      // A taker's later holder generation re-stores the placement at it (T94f; ADR-307; REQ-POS-801),
      // so every later command runs, and is registered for the fence, under the taker's generation.
      const [was, now] = [stored.reference.fence, reference.fence];
      if (now?.generation !== was.generation || now.holder !== was.holder) {
        if (!(Number.isSafeInteger(now?.generation) && now.generation > was.generation)) {
          return refuse(
            "stale_fence",
            "the reference's holder generation is not after the stored one",
            ["reference", "fence"],
          );
        }
        stored = { ...stored, reference: { ...stored.reference, fence: now } };
        writeFileSync(stateFile(reference.run, reference.placement), JSON.stringify(stored), {
          mode: 0o600,
        });
      }
      const rendered = render(stored.profile, stored.runTemp);
      return rendered.ok ? handle(stored, rendered.value) : rendered.error;
    },
    async *list(by) {
      const run = hex(by.run);
      const files = existsSync(placements)
        ? readdirSync(placements)
            .filter((f) => f.endsWith(".json"))
            .sort()
        : [];
      for (const f of files) {
        const stored = JSON.parse(readFileSync(join(placements, f), "utf8")) as Stored;
        if (hex(stored.reference.run) === run) {
          yield stored.reference;
        }
      }
    },
    fence: createProcessGroupFence({ registry, record: deps.record, clock }),
    deleteSnapshot: async () =>
      refuse("capability_unsupported", "this backend keeps no snapshot", ["snapshot"]),
  };
  return provider;
}
