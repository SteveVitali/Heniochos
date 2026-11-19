// Workspace membership as pnpm-workspace.yaml declares it, expanded without running pnpm.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { readJson, rel } from "./common.mjs";

export const WORKSPACE_FILE = "pnpm-workspace.yaml";
const SKIP = /^(\.|node_modules$|dist$)/;

export function readWorkspace(root) {
  const path = join(root, WORKSPACE_FILE);
  const text = existsSync(path) ? readFileSync(path, "utf8") : null;
  return { path, text, config: text == null ? null : (YAML.parse(text) ?? {}) };
}

/** A workspace glob (`*`, `**`, `?`) as an anchored regular expression over slash-separated paths. */
export const globToRegExp = (glob) =>
  new RegExp(
    `^${glob
      .replace(/^\.\//, "")
      .replace(/\/$/, "")
      .split("/")
      .map((s) =>
        s === "**"
          ? ".*"
          : s
              .replace(/[.+^${}()|[\]\\]/g, "\\$&")
              .replace(/\*/g, "[^/]*")
              .replace(/\?/g, "[^/]"),
      )
      .join("/")}$`,
  );

function packageDirs(root, dir = root, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || SKIP.test(entry.name)) {
      continue;
    }
    const p = join(dir, entry.name);
    if (existsSync(join(p, "package.json"))) {
      out.push(p);
    }
    packageDirs(root, p, out);
  }
  return out;
}

/** Every workspace member: { dir, rel, name, version, private, manifest }. */
export function listMembers(root) {
  const patterns = readWorkspace(root).config?.packages ?? [];
  const include = patterns.filter((p) => !p.startsWith("!")).map(globToRegExp);
  const exclude = patterns.filter((p) => p.startsWith("!")).map((p) => globToRegExp(p.slice(1)));
  return packageDirs(root)
    .map((dir) => ({ dir, rel: rel(root, dir) }))
    .filter((m) => include.some((re) => re.test(m.rel)) && !exclude.some((re) => re.test(m.rel)))
    .map((m) => {
      const manifest = readJson(join(m.dir, "package.json"));
      return {
        ...m,
        name: manifest.name,
        version: manifest.version,
        private: manifest.private === true,
        manifest,
      };
    });
}
