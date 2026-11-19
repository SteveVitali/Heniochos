// The candidate closure (SD-010; REQ-PLAT-206, REQ-DX-510, REQ-PLAT-208; ADR-080): every artifact
// the build adopts, from the frozen lock, the workspace configuration and the verified toolchain, by
// exact identity and digest, with its categories (runtime, build, dev, optional, peer, native,
// config) and the advertised targets that select it. Dependency-free and offline (ADR-079).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  FLOOR_MINUTES,
  SCOPE,
  finding,
  lineOf,
  parseCsv,
  readJson,
  sha256,
} from "../lib/common.mjs";
import { EXACT_VERSION, IDS, INTEGRITY_PATTERN } from "./schemas.mjs";
import { parseYaml } from "./yaml.mjs";

export const LOCKFILE = "pnpm-lock.yaml";
export const WORKSPACE_FILE = "pnpm-workspace.yaml";
export const TOOLCHAIN_FILE = "tooling/toolchain/manifest.json";
export const TARGETS_FILE = "tooling/pack/targets.json";
const GRAPH_FILE = "docs/2_canonical_spec_artifacts/package-graph.csv";
const DEP_KINDS = ["dependencies", "devDependencies", "optionalDependencies"];
const CPU = { aarch64: "arm64", arm64: "arm64", x86_64: "x64", x64: "x64" };
const OS = { darwin: "darwin", linux: "linux", win32: "win32", windows: "win32" };

export const npmId = (name, version) => `npm:${name}@${version}`;
/** An SRI (`sha512-<base64>`) or a hex sha256 as the records' hex form (ADR-080); null for a weaker or unknown digest. */
export function hexIntegrity(value) {
  const s = String(value ?? "");
  const sri = /^sha512-([A-Za-z0-9+/]{86}==)$/.exec(s);
  if (sri) {
    return `sha512:${Buffer.from(sri[1], "base64").toString("hex")}`;
  }
  return /^(sha256:[0-9a-f]{64}|sha512:[0-9a-f]{128})$/.test(s)
    ? s
    : /^[0-9a-f]{64}$/.test(s)
      ? `sha256:${s}`
      : null;
}
/** A snapshot key without its peer suffix, as `name@version`. */
const baseOf = (key) => (key.indexOf("(", 1) > 0 ? key.slice(0, key.indexOf("(", 1)) : key);
/** A config dependency's `version+integrity` pin; base64 may itself hold a `+`. */
const splitPin = (pin) => {
  const s = String(pin);
  const i = s.indexOf("+");
  return i < 0 ? [s, null] : [s.slice(0, i), s.slice(i + 1)];
};
const splitBase = (base) => ({
  name: base.slice(0, base.lastIndexOf("@")),
  version: base.slice(base.lastIndexOf("@") + 1),
});
/** The top-level parenthesised peer groups of a snapshot key, each itself a snapshot key. */
function peerKeys(key) {
  const out = [];
  let depth = 0;
  let start = -1;
  for (let i = baseOf(key).length; i < key.length; i++) {
    if (key[i] === "(" && depth++ === 0) {
      start = i + 1;
    } else if (key[i] === ")" && --depth === 0) {
      out.push(key.slice(start, i));
    }
  }
  return out;
}
const platformOf = (s) => {
  const parts = s.split("-");
  const pick = (map) => {
    const v = parts.map((p) => map[p]).find(Boolean);
    return v ? [v] : null;
  };
  return {
    os: pick(OS),
    cpu: pick(CPU),
    libc: parts.includes("musl") ? ["musl"] : parts.includes("gnu") ? ["glibc"] : null,
  };
};
const allows = (list, value) =>
  list == null ||
  list.includes(value) ||
  (list.every((x) => x.startsWith("!")) && value != null && !list.includes(`!${value}`));
const targetsOf = (platform, targets) =>
  targets
    .filter(
      (t) =>
        !platform ||
        (allows(platform.os, t.os) &&
          allows(platform.cpu, t.cpu) &&
          allows(platform.libc, t.libc ?? null)),
    )
    .map((t) => t.id);

/** The closure's inputs, read from `root`: lock, workspace configuration, root manifest, toolchain, targets and importer manifests. */
export function readInputs(root) {
  const text = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null);
  const lockText = text(LOCKFILE) ?? "";
  const workspaceText = text(WORKSPACE_FILE) ?? "";
  const lock = parseYaml(lockText) ?? {};
  const importers = Object.keys(lock.importers ?? {});
  return {
    lockText,
    lock,
    workspaceText,
    workspace: parseYaml(workspaceText) ?? {},
    manifest: readJson(join(root, "package.json")),
    toolchain: existsSync(join(root, TOOLCHAIN_FILE))
      ? readJson(join(root, TOOLCHAIN_FILE)).assets
      : [],
    toolchainText: text(TOOLCHAIN_FILE) ?? "",
    targets: existsSync(join(root, TARGETS_FILE))
      ? readJson(join(root, TARGETS_FILE)).targets.map((t) => ({ id: t.id, os: t.os, cpu: t.arch }))
      : [],
    importerManifests: Object.fromEntries(
      importers.map((p) => [
        p,
        existsSync(join(root, p, "package.json")) ? readJson(join(root, p, "package.json")) : {},
      ]),
    ),
    products: new Set(parseCsv(text(GRAPH_FILE) ?? "").map((r) => `${SCOPE}/${r.package}`)),
  };
}

/** Every artifact identity the inputs name, independently of any traversal: id → its input location. */
export function expectedArtifacts(inputs) {
  const out = new Map();
  const keyLine = (key) => {
    const n = lineOf(inputs.lockText, `\n  ${key}:`) ?? lineOf(inputs.lockText, `\n  '${key}':`);
    return n == null ? null : n + 1;
  };
  for (const key of Object.keys(inputs.lock.packages ?? {})) {
    const { name, version } = splitBase(key);
    out.set(npmId(name, version), [LOCKFILE, keyLine(key)]);
  }
  for (const [name, pin] of Object.entries(inputs.workspace.configDependencies ?? {})) {
    out.set(npmId(name, splitPin(pin)[0]), [
      WORKSPACE_FILE,
      lineOf(inputs.workspaceText, `${name}:`),
    ]);
  }
  for (const a of inputs.toolchain) {
    out.set(toolchainArtifact(a).id, [
      TOOLCHAIN_FILE,
      lineOf(inputs.toolchainText, `"id": "${a.id}"`),
    ]);
  }
  return out;
}

const toolchainArtifact = (a) =>
  a.kind === "pnpm"
    ? {
        id: npmId("pnpm", a.version),
        ecosystem: "npm",
        name: "pnpm",
        version: a.version,
        integrity: hexIntegrity(a.checksum),
        categories: new Set(["build"]),
        platform: null,
      }
    : {
        id: `toolchain:${a.kind}@${a.version}`,
        ecosystem: "toolchain",
        name: a.kind,
        version: a.version,
        integrity: hexIntegrity(a.checksum),
        categories: new Set(["build", "native"]),
        platform: platformOf(a.platform ?? ""),
      };

/** The `heniochos/supply-chain/candidate-closure@1` record of the inputs. */
export function buildClosure(inputs) {
  const { lock, workspace, manifest } = inputs;
  const packages = lock.packages ?? {};
  const snapshots = lock.snapshots ?? {};
  const artifacts = new Map();
  const artifactOf = (base) => {
    const { name, version } = splitBase(base);
    const id = npmId(name, version);
    if (!artifacts.has(id)) {
      const p = packages[base] ?? {};
      const platform =
        p.os || p.cpu || p.libc
          ? { os: p.os ?? null, cpu: p.cpu ?? null, libc: p.libc ?? null }
          : null;
      artifacts.set(id, {
        id,
        ecosystem: "npm",
        name,
        version,
        integrity: hexIntegrity(p.resolution?.integrity),
        categories: new Set(platform ? ["native"] : []),
        platform,
      });
    }
    return artifacts.get(id);
  };
  for (const key of Object.keys(packages)) {
    artifactOf(key);
  }
  const edges = new Map();
  const direct = [];
  const edge = (from, to, kind) => edges.set(`${from}\n${to}\n${kind}`, { from, to, kind });
  const seen = new Map();
  const queue = [];
  const reach = (key, cats, from, kind) => {
    const a = artifactOf(baseOf(key));
    edge(from, a.id, kind);
    if (kind === "peer") {
      a.categories.add("peer");
    }
    if (snapshots[key]?.optional === true) {
      a.categories.add("optional");
    }
    const had = seen.get(key) ?? new Set();
    const fresh = cats.filter((c) => !had.has(c));
    for (const c of cats) {
      a.categories.add(c);
      had.add(c);
    }
    seen.set(key, had);
    if (fresh.length) {
      queue.push([key, [...had]]);
    }
  };
  for (const [path, importer] of Object.entries(lock.importers ?? {})) {
    // A product importer is a graph row; the root and the tooling members build the workspace.
    const product = inputs.products.has(inputs.importerManifests[path]?.name);
    const cats = {
      dependencies: product ? ["runtime"] : ["build"],
      devDependencies: product ? ["dev"] : ["dev", "build"],
      optionalDependencies: product ? ["runtime"] : ["build"],
    };
    for (const kind of DEP_KINDS) {
      for (const [name, dep] of Object.entries(importer?.[kind] ?? {})) {
        direct.push({
          importer: path,
          name,
          specifier: String(dep.specifier),
          version: String(dep.version),
          kind,
        });
        if (String(dep.version).startsWith("link:")) {
          continue;
        }
        const key = `${name}@${dep.version}`;
        reach(
          key,
          cats[kind],
          `importer:${path}`,
          kind === "devDependencies"
            ? "dev"
            : kind === "optionalDependencies"
              ? "optional"
              : "prod",
        );
        if (kind === "optionalDependencies") {
          artifactOf(baseOf(key)).categories.add("optional");
        }
      }
    }
  }
  while (queue.length) {
    const [key, cats] = queue.shift();
    const from = artifactOf(baseOf(key)).id;
    const s = snapshots[key] ?? {};
    for (const [name, v] of Object.entries(s.dependencies ?? {})) {
      reach(`${name}@${v}`, cats, from, "prod");
    }
    for (const [name, v] of Object.entries(s.optionalDependencies ?? {})) {
      reach(`${name}@${v}`, cats, from, "optional");
    }
    for (const peer of peerKeys(key)) {
      reach(peer, cats, from, "peer");
    }
  }
  for (const [name, pin] of Object.entries(workspace.configDependencies ?? {})) {
    const [version, integrity] = splitPin(pin);
    artifacts.set(npmId(name, version), {
      id: npmId(name, version),
      ecosystem: "npm",
      name,
      version,
      integrity: hexIntegrity(integrity),
      categories: new Set(["config"]),
      platform: null,
    });
    direct.push({
      importer: ".",
      name,
      specifier: String(pin),
      version,
      kind: "configDependencies",
    });
  }
  for (const a of inputs.toolchain) {
    const t = toolchainArtifact(a);
    artifacts.set(t.id, {
      ...t,
      categories: new Set([...(artifacts.get(t.id)?.categories ?? []), ...t.categories]),
    });
  }
  const pm = /^pnpm@(\d+\.\d+\.\d+)$/.exec(manifest.packageManager ?? "");
  const pnpmAsset = inputs.toolchain.find((a) => a.kind === "pnpm");
  const order = (key) => (x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0);
  return {
    schema: IDS.closure,
    lockDigest: `sha256:${sha256(inputs.lockText)}`,
    resolver: {
      name: "pnpm",
      version: pm?.[1] ?? String(manifest.packageManager ?? ""),
      integrity: pm && pnpmAsset?.version === pm[1] ? hexIntegrity(pnpmAsset.checksum) : null,
      floorMinutes: Number.isInteger(workspace.minimumReleaseAge)
        ? workspace.minimumReleaseAge
        : null,
    },
    targets: inputs.targets,
    artifacts: [...artifacts.values()]
      .map((a) => ({
        ...a,
        categories: [...a.categories].sort(),
        targets: targetsOf(a.platform, inputs.targets),
      }))
      .sort(order((a) => a.id)),
    edges: [...edges.values()].sort(order((e) => `${e.from} ${e.to} ${e.kind}`)),
    direct,
    selectedExtras: [],
  };
}

export const resolveClosure = (root) => buildClosure(readInputs(root));

/** 1-based line of the first `needle` after `anchor` in `text` (after the start when `anchor` is absent), or null. */
const lineAfter = (text, anchor, needle) => {
  const i = text.indexOf(needle, Math.max(0, text.indexOf(anchor)));
  return i < 0 ? null : text.slice(0, i).split("\n").length;
};

/** Completeness, exact pins, digests and the pinned resolver of `closure` against the inputs (location-only findings). */
export function checkClosure(inputs, closure) {
  const out = [];
  const expected = expectedArtifacts(inputs);
  const ids = new Set(closure.artifacts.map((a) => a.id));
  for (const [id, [path, line]] of expected) {
    if (!ids.has(id)) {
      out.push(finding("REQ-PLAT-206", "closure-artifact-missing", path, line));
    }
  }
  for (const e of closure.edges) {
    if (!ids.has(e.to) || !(e.from.startsWith("importer:") || ids.has(e.from))) {
      out.push(finding("REQ-PLAT-206", "closure-edge-dangling", LOCKFILE));
    }
  }
  for (const a of closure.artifacts) {
    const [path, line] = expected.get(a.id) ?? [LOCKFILE, null];
    if (!new RegExp(INTEGRITY_PATTERN).test(a.integrity ?? "")) {
      out.push(finding("REQ-PLAT-206", "artifact-digest-missing", path, line));
    }
    if (!a.categories.length) {
      out.push(finding("REQ-PLAT-206", "artifact-category-unknown", path, line));
    }
  }
  for (const d of closure.direct) {
    const config = d.kind === "configDependencies";
    const pinned = splitPin(d.specifier)[0];
    const exact = d.version.startsWith("link:")
      ? d.specifier.startsWith("workspace:")
      : EXACT_VERSION.test(pinned) && pinned === d.version.split("(")[0];
    if (!exact) {
      out.push(
        config
          ? finding(
              "REQ-PLAT-206",
              "direct-pin-not-exact",
              WORKSPACE_FILE,
              lineAfter(inputs.workspaceText, "configDependencies:", d.name),
            )
          : finding(
              "REQ-PLAT-206",
              "direct-pin-not-exact",
              LOCKFILE,
              lineAfter(inputs.lockText, `\n  ${d.importer}:`, d.name),
            ),
      );
    }
  }
  const r = closure.resolver;
  if (!/^pnpm@\d+\.\d+\.\d+$/.test(inputs.manifest.packageManager ?? "")) {
    out.push(finding("REQ-PLAT-208", "package-manager-unpinned", "package.json", null));
  } else if (r.integrity == null) {
    out.push(finding("REQ-PLAT-208", "package-manager-unverified", TOOLCHAIN_FILE, null));
  }
  if (!Number.isInteger(r.floorMinutes) || r.floorMinutes < FLOOR_MINUTES) {
    out.push(
      finding(
        "REQ-PLAT-208",
        "resolver-floor-not-explicit",
        WORKSPACE_FILE,
        lineOf(inputs.workspaceText, "minimumReleaseAge:"),
      ),
    );
  }
  return out;
}
