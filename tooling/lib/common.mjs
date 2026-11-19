// Shared helpers for the build tooling. Tooling lives outside the product package graph and the
// composition census (ADR-002): it is run by Node directly and is never packed.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");
/** The release-age floor: 7 days, in pnpm's minutes (REQ-PLAT-105) and in seconds (REQ-PLAT-207). */
export const FLOOR_MINUTES = 10080;
export const FLOOR_SECONDS = FLOOR_MINUTES * 60;
/** The working npm scope of every part (`<scope>/<part>`); the public name awaits OBS-L4-002. */
export const SCOPE = "@heniochos";

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");
export const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
export const rel = (root, path) => relative(root, path).split(sep).join("/");
export function isInside(dir, path) {
  const r = relative(dir, path);
  return r === "" || (r !== ".." && !r.startsWith(`..${sep}`) && !isAbsolute(r));
}

/** A finding is a rule, a stable code and a location. It never carries matched text (SD-173). */
export const finding = (rule, code, path, line = null, column = null) => ({
  rule,
  code,
  path,
  line,
  column,
});

/** An error by type and throw site only: its message may quote what a check read (SD-173). */
export const errorSite = (e) =>
  `${e?.name ?? "Error"} at ${
    e?.stack
      ?.split("\n")
      .find((l) => l.includes("file://"))
      ?.trim()
      .replace(/^at /, "") ?? "an unknown location"
  }`;

/** Runs a sweep command-line `main`, exiting with its code; a throw exits 2 (an error is never a pass) and prints only its site. */
export async function runCli(main) {
  try {
    process.exitCode = await main();
  } catch (e) {
    console.error(`error: ${errorSite(e)}`);
    process.exitCode = 2;
  }
}

/** `s` as a regular-expression source that matches it literally. */
export const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A finding as one line of text: rule, code and location. */
export const formatFinding = (f) =>
  `${f.rule} ${f.code} ${f.path ?? "-"}${f.line ? `:${f.line}` : ""}${f.column ? `:${f.column}` : ""}`;

/** A function from a UTF-16 index of `text` to its 1-based { line, column }. */
export function positionOf(text) {
  const starts = [0];
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) {
    starts.push(i + 1);
  }
  return (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return { line: lo + 1, column: index - starts[lo] + 1 };
  };
}

/** 1-based line of the first occurrence of `needle`, or null. */
export function lineOf(text, needle) {
  const i = text.indexOf(needle);
  return i < 0 ? null : text.slice(0, i).split("\n").length;
}

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
  return { status: r.error ? -1 : (r.status ?? 1), stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

/** Files under `dir` (recursive; none when it is absent), skipping dependency, output and VCS directories. */
export function walk(dir, skip = new Set(["node_modules", "dist", ".git", ".turbo"])) {
  const out = [];
  if (!existsSync(dir)) {
    return out;
  }
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) {
      continue;
    }
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      out.push(...walk(p, skip));
    } else {
      out.push(p);
    }
  }
  return out;
}

/** RFC 4180 CSV to [{ line, row }]: each record keyed by the header, with the 1-based line it starts on. */
export function parseCsvRecords(text) {
  const rows = [{ line: 1, fields: [] }];
  let field = "";
  let quoted = false;
  let line = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\n") {
      line++;
    }
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      rows.at(-1).fields.push(field);
      field = "";
    } else if (c === "\n") {
      rows.at(-1).fields.push(field.replace(/\r$/, ""));
      field = "";
      rows.push({ line, fields: [] });
    } else {
      field += c;
    }
  }
  if (field !== "" || rows.at(-1).fields.length) {
    rows.at(-1).fields.push(field);
  }
  const [header, ...body] = rows.filter((r) => r.fields.length > 1 || r.fields[0]);
  return body.map((r) => ({
    line: r.line,
    row: Object.fromEntries(header.fields.map((h, i) => [h, r.fields[i] ?? ""])),
  }));
}

/** RFC 4180 CSV to an array of row objects keyed by the header. */
export const parseCsv = (text) => parseCsvRecords(text).map((r) => r.row);
