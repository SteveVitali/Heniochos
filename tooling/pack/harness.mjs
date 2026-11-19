#!/usr/bin/env node
// The pack-all and empty-cache install harness (SD-006; REQ-DX-533, C0 slice), reused by LV-09 and
// LV-13. It packs every workspace package, installs the set into a fresh, isolated cache, config and
// HOME on each target C0 advertises, and records what the installer actually did.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO_ROOT, finding, readJson, run, sha256 } from "../lib/common.mjs";
import { readTar } from "../lib/tar.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { readMatrix, resolveLine } from "../matrix/node-lines.mjs";
import { toolchainBin } from "../toolchain/install.mjs";

/** The verified pnpm (toolchain asset `pnpm`); the host's is never used. */
export const pnpmBin = () => toolchainBin("pnpm", "pnpm");

export const TARGETS_FILE = "tooling/pack/targets.json";

/** A packed artifact: file name, digest and entry list, with the packed manifest. */
export function describeArtifact(path) {
  const entries = readTar(path);
  const manifest = JSON.parse(
    entries.find((e) => e.name === "package/package.json")?.body.toString("utf8") ?? "{}",
  );
  return {
    file: basename(path),
    path,
    name: manifest.name,
    version: manifest.version,
    sha256: sha256(readFileSync(path)),
    entries: entries.map((e) => e.name),
    manifest,
  };
}

/** Packs every workspace package into `outDir` (pnpm rewrites workspace: ranges to versions). */
export function packAll(root, outDir) {
  mkdirSync(outDir, { recursive: true });
  return listMembers(root).map((m) => {
    const r = run(pnpmBin(), ["pack", "--pack-destination", outDir], { cwd: m.dir });
    const file = r.stdout
      .trim()
      .split("\n")
      .reverse()
      .find((l) => l.trim().endsWith(".tgz"))
      ?.trim();
    if (r.status !== 0 || !file) {
      throw new Error(`pnpm pack failed for ${m.rel}`);
    }
    return describeArtifact(file);
  });
}

export const readArtifacts = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".tgz"))
    .sort()
    .map((f) => describeArtifact(join(dir, f)));

/** The JavaScript and declaration targets of an export map, one pair per runtime subpath. */
function exportPairs(exports) {
  const subpaths =
    typeof exports === "string" || !exports || !Object.keys(exports).some((k) => k.startsWith("."))
      ? { ".": exports }
      : exports;
  return Object.values(subpaths)
    .filter((v) => v != null && !(typeof v === "string" && v.endsWith(".json")))
    .map((v) => {
      const js = typeof v === "string" ? v : (v.import ?? v.node ?? v.default);
      return {
        js,
        types:
          (typeof v === "object" && v.types) ||
          (typeof js === "string" ? js.replace(/\.(m|c)?js$/, ".d.$1ts") : null),
      };
    });
}

/** REQ-PLAT-103 over packed artifacts: compiled JavaScript with .d.ts and no TypeScript source. */
export function checkPackedShape(artifacts) {
  const out = [];
  for (const a of artifacts) {
    const has = (p) =>
      typeof p === "string" && a.entries.includes(`package/${p.replace(/^\.\//, "")}`);
    if (a.entries.some((e) => /\.(c|m)?tsx?$/.test(e) && !/\.d\.(c|m)?ts$/.test(e))) {
      out.push(finding("REQ-PLAT-103", "typescript-source-packed", a.file));
    }
    const pairs = exportPairs(a.manifest.exports ?? a.manifest.main);
    if (!pairs.length) {
      out.push(finding("REQ-PLAT-103", "no-export-map", a.file));
    }
    for (const { js, types } of pairs) {
      if (typeof js !== "string" || !/\.(m|c)?js$/.test(js) || !has(js)) {
        out.push(finding("REQ-PLAT-103", "export-not-compiled-js", a.file));
      } else if (!has(types)) {
        out.push(finding("REQ-PLAT-103", "declarations-missing", a.file));
      }
    }
  }
  return out;
}

export function hostDescription() {
  return {
    os: process.platform,
    arch: process.arch,
    osVersion:
      process.platform === "darwin" ? run("sw_vers", ["-productVersion"]).stdout.trim() : null,
  };
}

/** Installs the artifacts into a fresh cache, config and HOME, then imports each with type stripping off. */
export function emptyCacheInstall({ artifacts, node, installer, offline = true }) {
  const box = mkdtempSync(join(tmpdir(), "heniochos-install-"));
  const d = Object.fromEntries(
    ["home", "cache", "config", "data", "state", "store", "consumer"].map((k) => [k, join(box, k)]),
  );
  for (const p of Object.values(d)) {
    mkdirSync(p);
  }
  writeFileSync(join(d.home, ".npmrc"), "");
  writeFileSync(join(d.config, "npmrc"), "");
  writeFileSync(
    join(d.consumer, "package.json"),
    JSON.stringify({
      name: "empty-cache-consumer",
      private: true,
      type: "module",
      dependencies: Object.fromEntries(artifacts.map((a) => [a.name, `file:${a.path}`])),
    }),
  );
  const bin = installer === "npm" ? join(dirname(node), "npm") : pnpmBin();
  const env = {
    PATH: [dirname(node), dirname(bin), "/usr/bin", "/bin"].join(delimiter),
    HOME: d.home,
    TMPDIR: box,
    npm_config_cache: d.cache,
    npm_config_userconfig: join(d.home, ".npmrc"),
    npm_config_globalconfig: join(d.config, "npmrc"),
    npm_config_update_notifier: "false",
    XDG_CONFIG_HOME: d.config,
    XDG_CACHE_HOME: d.cache,
    XDG_DATA_HOME: d.data,
    XDG_STATE_HOME: d.state,
  };
  const args =
    installer === "npm"
      ? ["install", "--no-audit", "--no-fund"]
      : ["install", "--ignore-workspace", `--store-dir=${d.store}`];
  const install = run(bin, offline ? [...args, "--offline"] : args, { cwd: d.consumer, env });
  const imports =
    install.status !== 0
      ? []
      : artifacts.map((a) => ({
          name: a.name,
          ok:
            run(
              node,
              [
                "--no-experimental-strip-types",
                "--input-type=module",
                "-e",
                `await import(${JSON.stringify(a.name)}); if (process.features.typescript !== false) process.exit(3);`,
              ],
              { cwd: d.consumer, env },
            ).status === 0,
        }));
  const record = {
    installer,
    installerVersion: run(bin, ["--version"], { env }).stdout.trim() || null,
    node: run(node, ["--version"]).stdout.trim(),
    status: install.status === 0 && imports.every((i) => i.ok) ? "pass" : "fail",
    installExit: install.status,
    imports,
  };
  rmSync(box, { recursive: true, force: true });
  return record;
}

/** One cell per C0-advertised target and installer; a target this host cannot run is not-run. */
export function installMatrix(
  root,
  artifacts,
  { offline = true, host = hostDescription(), targetsFile = join(root, TARGETS_FILE) } = {},
) {
  const { installers, targets } = readJson(targetsFile);
  const { def } = readMatrix(root);
  const cells = [];
  for (const t of targets) {
    const line = def.lines.find((l) => l.major === t.nodeLine);
    const resolved = line ? resolveLine(root, line) : null;
    const runnable = host.os === t.os && host.arch === t.arch && host.osVersion === t.osVersion;
    for (const installer of installers) {
      if (!runnable || !resolved) {
        cells.push({
          target: t.id,
          installer,
          status: "not-run",
          reason: runnable ? "node-line-unavailable" : "host-mismatch",
        });
      } else {
        cells.push({
          target: t.id,
          ...emptyCacheInstall({ artifacts, node: resolved.node, installer, offline }),
        });
      }
    }
  }
  return {
    host,
    artifacts: artifacts.map(({ file, name, version, sha256: digest }) => ({
      file,
      name,
      version,
      sha256: digest,
    })),
    cells,
  };
}

export const packedArtifactsCheck = {
  run: ({ artifacts }) => ({ findings: checkPackedShape(artifacts) }),
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = join(REPO_ROOT, "out", "pack");
  rmSync(out, { recursive: true, force: true });
  const artifacts = packAll(REPO_ROOT, join(out, "artifacts"));
  const result = {
    record: "pack.install-matrix",
    schemaVersion: 1,
    recordedAt: new Date().toISOString(),
    ...installMatrix(REPO_ROOT, artifacts, { offline: !process.argv.includes("--online") }),
  };
  writeFileSync(join(out, "install-record.json"), `${JSON.stringify(result, null, 2)}\n`);
  for (const c of result.cells) {
    console.log(`${c.target} ${c.installer}: ${c.status}${c.reason ? ` (${c.reason})` : ""}`);
  }
  process.exit(
    result.cells.every((c) => c.status === "pass") && !checkPackedShape(artifacts).length ? 0 : 1,
  );
}
