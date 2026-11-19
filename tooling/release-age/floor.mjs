// The workspace package-manager configuration check (LV-11): the release-age floor and its only
// exception route (REQ-PLAT-105), lifecycle scripts off (SD-174), and the lockfile resolved under
// the floor from recorded publish instants, offline.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { FLOOR_MINUTES, finding, lineOf, readJson, sha256 } from "../lib/common.mjs";
import { WORKSPACE_FILE, readWorkspace } from "../lib/workspace.mjs";
import { recordedException } from "./exceptions.mjs";

export const LOCK_TIMES_FILE = "tooling/release-age/lock-times.json";
const LOCKFILE = "pnpm-lock.yaml";
const EXACT = /^(@[a-z0-9][\w.~-]*\/)?[a-z0-9][\w.~-]*@\d+\.\d+\.\d+(-[\w.-]+)?(\+[\w.-]+)?$/i;
/** Settings that would override the workspace configuration: [.npmrc prefix, pnpm-field prefix, rule]. */
const OVERRIDES = [
  ["minimum-release-age", "minimumReleaseAge", "REQ-PLAT-105"],
  ["ignore-scripts", "ignoreScripts", "SD-174"],
  ["only-built-dependencies", "onlyBuiltDependencies", "SD-174"],
  ["dangerously-allow-all-builds", "dangerouslyAllowAllBuilds", "SD-174"],
];

export function checkPmConfig(root, now = new Date()) {
  const { text, config } = readWorkspace(root);
  const F = (rule, code, line = null, path = WORKSPACE_FILE) => finding(rule, code, path, line);
  if (config == null) {
    return [F("REQ-PLAT-105", "workspace-config-absent")];
  }
  const out = [];
  const at = (key) => lineOf(text, `${key}:`);
  if (!("minimumReleaseAge" in config)) {
    out.push(F("REQ-PLAT-105", "floor-absent"));
  } else if (
    !Number.isInteger(config.minimumReleaseAge) ||
    config.minimumReleaseAge < FLOOR_MINUTES
  ) {
    out.push(F("REQ-PLAT-105", "floor-weakened", at("minimumReleaseAge")));
  }
  const excludes = config.minimumReleaseAgeExclude ?? [];
  if (!Array.isArray(excludes)) {
    out.push(F("REQ-PLAT-105", "exclude-list-malformed", at("minimumReleaseAgeExclude")));
  } else {
    for (const e of excludes) {
      const line = lineOf(text, String(e));
      if (typeof e !== "string" || !EXACT.test(e)) {
        out.push(F("REQ-PLAT-105", "exception-unnamed", line));
      } else if (!recordedException(root, e)) {
        out.push(F("REQ-PLAT-105", "exception-unreviewed", line));
      }
    }
  }
  if (config.ignoreScripts !== true) {
    out.push(F("SD-174", "lifecycle-scripts-enabled", at("ignoreScripts")));
  }
  for (const key of ["dangerouslyAllowAllBuilds", "onlyBuiltDependencies"]) {
    if (key in config) {
      out.push(F("SD-174", "build-allowance-present", at(key)));
    }
  }
  // No route around the workspace configuration: these settings in the root .npmrc or in the root
  // manifest's pnpm field would override or widen it.
  const npmrc = join(root, ".npmrc");
  const rc = existsSync(npmrc) ? readFileSync(npmrc, "utf8") : "";
  const manifest = readJson(join(root, "package.json"));
  for (const [rcKey, key, rule] of OVERRIDES) {
    if (new RegExp(`^\\s*${rcKey}`, "m").test(rc)) {
      out.push(finding(rule, "setting-outside-workspace-config", ".npmrc", lineOf(rc, rcKey)));
    }
    if (Object.keys(manifest.pnpm ?? {}).some((k) => k.startsWith(key))) {
      out.push(finding(rule, "setting-outside-workspace-config", "package.json"));
    }
  }
  return [...out, ...checkLockUnderFloor(root, Array.isArray(excludes) ? excludes : [], now)];
}

/** Every locked version must have been at least FLOOR_MINUTES old when the lockfile was resolved. */
export function checkLockUnderFloor(root, excludes, now = new Date()) {
  const lockPath = join(root, LOCKFILE);
  if (!existsSync(lockPath)) {
    return [finding("REQ-PLAT-105", "lockfile-absent", LOCKFILE)];
  }
  const lockText = readFileSync(lockPath, "utf8");
  const timesPath = join(root, LOCK_TIMES_FILE);
  if (!existsSync(timesPath)) {
    return [finding("REQ-PLAT-105", "lock-times-absent", LOCK_TIMES_FILE)];
  }
  const times = readJson(timesPath);
  if (times.lockfileSha256 !== sha256(lockText)) {
    return [finding("REQ-PLAT-105", "lock-times-stale", LOCK_TIMES_FILE)];
  }
  const resolvedAt = Date.parse(times.resolvedAt);
  if (!(resolvedAt <= now.getTime())) {
    return [finding("REQ-PLAT-105", "resolved-at-invalid", LOCK_TIMES_FILE)];
  }
  const out = [];
  for (const [key, entry] of Object.entries(YAML.parse(lockText)?.packages ?? {})) {
    const line = lineOf(lockText, `\n  '${key}':`) ?? lineOf(lockText, `\n  ${key}:`);
    const integrity = entry?.resolution?.integrity ?? "";
    const published = Date.parse(times.published?.[key] ?? "");
    const loc = (code) => finding("REQ-PLAT-105", code, LOCKFILE, line == null ? null : line + 1);
    if (Number.isNaN(published)) {
      out.push(loc("publish-time-unknown"));
    } else if (published > resolvedAt) {
      out.push(loc("publish-time-contradictory"));
    } else if (
      (resolvedAt - published) / 60000 < FLOOR_MINUTES &&
      !(excludes.includes(key) && recordedException(root, key, integrity))
    ) {
      out.push(loc("resolved-inside-floor"));
    }
  }
  return out;
}

export const check = { run: ({ root, now }) => ({ findings: checkPmConfig(root, now) }) };
