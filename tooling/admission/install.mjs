// The install-execution policy (SD-013; REQ-PLAT-213, REQ-DX-513, REQ-SEC-308; ADR-087) and
// package-manager isolation (REQ-PLAT-214; ADR-088), under the trusted policy's `rules.install`.
// At C0 the install step is refusal-only (Amendment 1, A-03; OQ-15 item 2): lifecycle execution stays
// off on top of T1's `ignoreScripts` (SD-174), a package that needs a build or native step is refused
// with the reserved `trust/install_script`, and every install step, an admitted one included, is
// refused with a typed reason and never executed. Admitting and running a bounded `sandboxed-exec`
// step is the later slice and is not built here. Nothing in this module spawns a process.
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { finding, lineOf, readJson, rel, sha256 } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { hexIntegrity } from "./closure.mjs";
import { parseYaml } from "./yaml.mjs";

/** The reserved refusal code (S6:981, REQ-SEC-308), spelled exactly. */
export const INSTALL_SCRIPT = "trust/install_script";
const refusal = (reason, x = {}) => ({ kind: "refused", code: INSTALL_SCRIPT, reason, ...x });

/**
 * The install-time steps a package manifest declares: each of `hooks` it names, and an implicit native
 * build (`binding.gyp` or `gypfile`). A registry install runs `rules.installHooks`; a git or directory
 * install also runs `rules.sourceInstallHooks` (`prepare`), so Heniochos's own manifests are held to both.
 */
export function installSteps(manifest, files, hooks) {
  const steps = hooks
    .filter((h) => typeof manifest?.scripts?.[h] === "string")
    .map((hook) => ({ kind: "lifecycle-script", hook }));
  if (manifest?.gypfile === true || files.includes("binding.gyp")) {
    steps.push({ kind: "native-build", hook: "binding.gyp" });
  }
  return steps;
}

/** SD-013's C0 decision for any install step: refused with a typed reason, never executed, however it is presented. */
export function decideInstallStep(step) {
  const reason = step?.admitted
    ? "admitted-step-not-executable-at-c0"
    : step?.kind === "native-build"
      ? "native-build-step"
      : "lifecycle-script";
  return {
    ok: false,
    error: refusal(reason, { package: step?.package ?? null, hook: step?.hook ?? null }),
  };
}

/** REQ-PLAT-209: a Heniochos-managed extension install uses a conformant installer (pnpm) at an exact version. */
export function checkInstaller(installer, rules) {
  if (
    rules.installers.conformant.includes(installer?.name) &&
    /^\d+\.\d+\.\d+$/.test(installer?.version ?? "")
  ) {
    return null;
  }
  return {
    ok: false,
    error: {
      kind: "refused",
      code: "supply-chain/installer-not-conformant",
      reason:
        "Heniochos-managed extension installs use pnpm until another installer passes full-closure conformance",
    },
  };
}

/** REQ-SEC-308 over an extension's closure (`packages`: { id, manifest, files }): any package needing a build or native step refuses the install. */
export function admitExtensionInstall({ installer, packages }, rules) {
  const bad = checkInstaller(installer, rules);
  if (bad) {
    return bad;
  }
  const refusals = packages.flatMap((p) =>
    installSteps(p.manifest, p.files, rules.installHooks).map(
      (s) => decideInstallStep({ ...s, package: p.id }).error,
    ),
  );
  return refusals.length
    ? { ok: false, error: refusals[0], refusals }
    : {
        ok: true,
        value: {
          installer,
          packages: packages.map((p) => p.id),
          lifecycleScripts: rules.lifecycleScripts,
        },
      };
}

/** The packages pnpm installed under `root`: each virtual-store entry's own directory (never a symlinked dependency), with its manifest and top-level files. */
export function installedPackages(root) {
  const store = join(root, "node_modules", ".pnpm");
  if (!existsSync(store)) {
    return null;
  }
  const out = [];
  for (const entry of readdirSync(store).filter(
    (d) => d !== "node_modules" && lstatSync(join(store, d)).isDirectory(),
  )) {
    const nm = join(store, entry, "node_modules");
    const dirs = existsSync(nm)
      ? readdirSync(nm).flatMap((d) =>
          d.startsWith("@") ? readdirSync(join(nm, d)).map((s) => join(d, s)) : [d],
        )
      : [];
    for (const d of dirs.filter(
      (x) => lstatSync(join(nm, x)).isDirectory() && existsSync(join(nm, x, "package.json")),
    )) {
      const manifest = readJson(join(nm, d, "package.json"));
      out.push({
        id: `npm:${manifest.name}@${manifest.version}`,
        path: rel(root, join(nm, d, "package.json")),
        manifest,
        files: readdirSync(join(nm, d)),
      });
    }
  }
  return out.sort((x, y) => (x.id < y.id ? -1 : 1));
}

const hookLine = (text, hook) => lineOf(text, `"${hook}":`);
/** REQ-PLAT-213: no Heniochos package manifest (each workspace member and the root) and no packed artifact declares an install hook. */
export function checkInstallHooks(root, artifacts, rules) {
  const out = [];
  const own = [...rules.installHooks, ...rules.sourceInstallHooks];
  for (const path of [
    join(root, "package.json"),
    ...listMembers(root).map((m) => join(m.dir, "package.json")),
  ]) {
    const text = readFileSync(path, "utf8");
    const dir = join(path, "..");
    for (const s of installSteps(JSON.parse(text), readdirSync(dir), own)) {
      out.push(
        finding(
          "REQ-PLAT-213",
          "install-hook-declared",
          rel(root, s.kind === "native-build" ? join(dir, "binding.gyp") : path),
          s.kind === "native-build" ? null : hookLine(text, s.hook),
        ),
      );
    }
  }
  for (const a of artifacts) {
    if (
      installSteps(
        a.manifest,
        a.entries.map((e) => e.replace(/^package\//, "")),
        own,
      ).length
    ) {
      out.push(finding("REQ-PLAT-213", "packed-install-hook", a.file));
    }
  }
  return out;
}

/** REQ-PLAT-214: hooks ignored and none unreviewed, every configuration dependency reviewed, no side-effects or remote build cache; read from the workspace's files only. */
export function checkPmIsolation(root, rules) {
  const iso = rules.isolation;
  const text = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : "");
  const wsText = text("pnpm-workspace.yaml");
  const ws = parseYaml(wsText) ?? {};
  const rc = text(".npmrc");
  const pkg = JSON.parse(text("package.json") || "{}");
  const turbo = JSON.parse(text("turbo.json") || "{}");
  const F = (code, path = "pnpm-workspace.yaml", line = null) =>
    finding("REQ-PLAT-214", code, path, line);
  const out = [];
  const codes = { ignorePnpmfile: "pm-hooks-not-ignored", sideEffectsCache: "build-cache-enabled" };
  for (const [k, v] of Object.entries(iso.workspaceSettings)) {
    if (ws[k] !== v) {
      out.push(
        F(codes[k] ?? "pm-setting-not-isolated", "pnpm-workspace.yaml", lineOf(wsText, `${k}:`)),
      );
    }
  }
  if (ws.sideEffectsCacheReadonly === true) {
    out.push(
      F("build-cache-enabled", "pnpm-workspace.yaml", lineOf(wsText, "sideEffectsCacheReadonly:")),
    );
  }
  if (turbo.remoteCache?.enabled !== false) {
    out.push(F("build-cache-enabled", "turbo.json", lineOf(text("turbo.json"), '"remoteCache"')));
  }
  const reviewed = (path) =>
    iso.reviewedHooks.some((h) => h.path === path && h.sha256 === sha256(text(path)));
  for (const f of iso.hookFiles) {
    if (existsSync(join(root, f)) && !reviewed(f)) {
      out.push(F("pm-hook-unreviewed", f));
    }
  }
  for (const s of iso.hookSettings) {
    if (s in ws) {
      out.push(F("pm-hook-unreviewed", "pnpm-workspace.yaml", lineOf(wsText, `${s}:`)));
    }
    const key = s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    if (new RegExp(`^\\s*${key}\\s*=`, "m").test(rc)) {
      out.push(F("pm-hook-unreviewed", ".npmrc", lineOf(rc, key)));
    }
    if (s in (pkg.pnpm ?? {})) {
      out.push(F("pm-hook-unreviewed", "package.json"));
    }
  }
  for (const [name, pin] of Object.entries(ws.configDependencies ?? {})) {
    const i = String(pin).indexOf("+");
    const version = String(pin).slice(0, i < 0 ? undefined : i);
    const integrity = i < 0 ? null : hexIntegrity(String(pin).slice(i + 1));
    if (
      !iso.reviewedConfigDependencies.some(
        (r) => r.name === name && r.version === version && r.integrity === integrity,
      )
    ) {
      out.push(
        F("config-dependency-unreviewed", "pnpm-workspace.yaml", lineOf(wsText, `${name}:`)),
      );
    }
  }
  return out;
}
