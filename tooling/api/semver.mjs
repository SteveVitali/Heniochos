#!/usr/bin/env node
// The breaking-change classifier and the version-bump gate (REQ-DX-160, REQ-DX-161, REQ-DX-167,
// REQ-DX-168, REQ-POS-325; SD-155; ADR-040), with the LV-11 checks of the versioning policy.
// `classify(before, after)` compares two sets of package reports (report.mjs) and sizes each change:
// - major (breaking): a removed or changed export, entry point or reachable declaration; an export
//   or entry point moved to another package; a removed closed-vocabulary value or event kind; a
//   schema id's major changed or removed; a payload version dropped without an upcaster; a removed
//   upcaster; a loosened or removed safety default; a removed satellite (a major of its core
//   package); a dropped Node line or runtime; a retired document `apiVersion` (U1 V2);
// - minor: an addition, a new deprecation, a tightened safety default, a new runtime's conformance
//   (REQ-DX-168), a schema body edited under the same id (V5: an incompatible edit takes a new major);
// - patch: documentation only.
// Three changes fail whatever the bump: dropping a Node line before its end of life, removing a
// deprecated export before its removal date (and, from 1.0, a stable export with no deprecation;
// V7), and retiring an `apiVersion` before its date. The gate fails when a package's
// recorded bump (its report's version, before to after) is smaller than its largest change; in 0.x
// the minor is the breaking position (V7), so `0.y` to `0.y+1` is a major-sized bump and a patch
// bump is minor-sized. `--base <git ref>` (default HEAD) is the "before"; the tree is the "after".
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { REPO_ROOT, finding, run } from "../lib/common.mjs";
import { POLICY as NODE_POLICY } from "../matrix/node-lines.mjs";
import { lintDeprecations } from "./deprecations.mjs";
import { PACKAGE_REPORT, generateApi, productMembers, reportFile } from "./report.mjs";
import { checkSchemaVersions, parseSchemaId } from "./versioning.mjs";

const SIZE = { none: 0, patch: 1, minor: 2, major: 3 };

/** [major, minor, patch] of a semver string, or null. */
const parseVersion = (v) => {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v));
  return m ? m.slice(1).map(Number) : null;
};

/** The size of the bump from `from` to `to` (V7: in 0.x a minor bump is major-sized, a patch bump minor-sized), or null for a decrease. */
export function bumpSize(from, to) {
  const a = parseVersion(from);
  const b = parseVersion(to);
  if (!a || !b) {
    return null;
  }
  const cmp = b[0] - a[0] || b[1] - a[1] || b[2] - a[2];
  if (cmp < 0) {
    return null;
  }
  if (cmp === 0) {
    return "none";
  }
  if (b[0] > a[0]) {
    return "major";
  }
  if (a[0] === 0) {
    return b[1] > a[1] ? "major" : "minor";
  }
  return b[1] > a[1] ? "minor" : "patch";
}

/** Whether a Node major `line` meets one major-level comparator of a range. */
const holds = (op, line, major) => {
  if (op === ">=" || op === ">") {
    return line >= major;
  }
  if (op === "<") {
    return line < major;
  }
  return op === "<=" ? line <= major : line === major;
};

/** The Node LTS majors an `engines.node` range admits, over the policy's lines and the majors the range names. */
export function nodeLines(range) {
  if (!range) {
    return new Set();
  }
  const clauses = String(range)
    .split("||")
    .map((c) =>
      [...c.matchAll(/(>=|<=|>|<|\^|~|=)?\s*v?(\d+)(?:\.[\dx*]+){0,2}/g)].map((m) => ({
        op: m[1] ?? "=",
        major: Number(m[2]),
      })),
    );
  const universe = new Set([
    ...NODE_POLICY.map((p) => p.major),
    ...clauses.flat().map((c) => c.major),
  ]);
  const out = new Set();
  for (const comps of clauses) {
    for (const line of universe) {
      if (comps.length && comps.every(({ op, major }) => holds(op, line, major))) {
        out.add(line);
      }
    }
  }
  return out;
}

/** A line is past its end of life only when the policy records the date and it has passed; an unknown line never is. */
const pastEndOfLife = (line, now) => {
  const until = NODE_POLICY.find((p) => p.major === line)?.until;
  return until != null && now.getTime() > Date.parse(until);
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Sized changes and unconditional violations between two report sets, each a Map of package name →
 * { dir, pkg, entries } (entries: entry → entry report). `now` dates the time-bound rules.
 */
export function classify(before, after, { now = new Date() } = {}) {
  const changes = [];
  const violations = [];
  const today = now.toISOString().slice(0, 10);
  const exportedIn = (set, name, except) =>
    [...set].some(
      ([p, s]) => p !== except && Object.values(s.entries).some((r) => name in r.exports),
    );
  for (const [name, b] of before) {
    const a = after.get(name);
    if (!a) {
      if (b.pkg.graph.kind === "satellite") {
        const core = [...after].find(
          ([, s]) => s.pkg.graph.part === b.pkg.graph.part && s.pkg.graph.kind === "core",
        );
        if (core) {
          changes.push({
            package: core[0],
            size: "major",
            code: "satellite-removed",
            path: `${core[1].dir}/${PACKAGE_REPORT}`,
          });
        }
      }
      continue;
    }
    const pkgPath = `${a.dir}/${PACKAGE_REPORT}`;
    const C = (size, code, path = pkgPath) => changes.push({ package: name, size, code, path });
    const V = (rule, code, path = pkgPath) => violations.push(finding(rule, code, path));
    // A deprecated export goes only on or after its removal date (REQ-DX-163); from 1.0 (V7) a
    // stable export is deprecated before it goes (REQ-POS-325's dated window for removed members).
    const removedExport = (exp, path) => {
      if (exp.deprecated) {
        if (!(today >= exp.deprecated.removal)) {
          V("REQ-DX-163", "removed-before-date", path);
        }
      } else if (parseVersion(b.pkg.version)?.[0] >= 1) {
        V("REQ-POS-325", "removed-without-deprecation", path);
      }
    };
    for (const [entry, rb] of Object.entries(b.entries)) {
      const ra = a.entries[entry];
      const path = `${a.dir}/${reportFile(entry)}`;
      if (!ra) {
        const moved = Object.keys(rb.exports).some(
          (n) => exportedIn(after, n, name) && !exportedIn(before, n, name),
        );
        C("major", moved ? "entry-point-moved" : "entry-point-removed", pkgPath);
        for (const exp of Object.values(rb.exports)) {
          removedExport(exp, pkgPath);
        }
        continue;
      }
      for (const [n, eb] of Object.entries(rb.exports)) {
        const ea = ra.exports[n];
        if (!ea) {
          C(
            "major",
            exportedIn(after, n, name) && !exportedIn(before, n, name)
              ? "entry-point-moved"
              : "export-removed",
            path,
          );
          removedExport(eb, path);
        } else if (
          eb.kind !== ea.kind ||
          !same(eb.signature, ea.signature) ||
          eb.async !== ea.async ||
          !same(eb.leaks, ea.leaks)
        ) {
          C("major", "signature-changed", path);
        } else if (!same(eb.deprecated, ea.deprecated)) {
          C("minor", "deprecation-changed", path);
        } else if (eb.doc !== ea.doc) {
          C("patch", "doc-changed", path);
        }
      }
      for (const n of Object.keys(ra.exports)) {
        if (!(n in rb.exports)) {
          C("minor", "export-added", path);
        }
      }
      for (const k of new Set([...Object.keys(rb.internal), ...Object.keys(ra.internal)])) {
        if (!same(rb.internal[k], ra.internal[k])) {
          C("major", "signature-changed", path);
        }
      }
    }
    for (const entry of Object.keys(a.entries)) {
      if (!(entry in b.entries)) {
        C("minor", "entry-point-added");
      }
    }
    const pb = b.pkg;
    const pa = a.pkg;
    for (const [key, values] of Object.entries(pb.vocabularies)) {
      const kept = new Set(pa.vocabularies[key] ?? []);
      if (values.some((v) => !kept.has(v))) {
        C("major", "vocabulary-value-removed");
      }
    }
    for (const [key, values] of Object.entries(pa.vocabularies)) {
      if (values.some((v) => !(pb.vocabularies[key] ?? []).includes(v))) {
        C("minor", "vocabulary-value-added");
      }
    }
    const upcasters = [...after.values()].flatMap((s) => s.pkg.upcasters);
    for (const [kind, vb] of Object.entries(pb.kinds)) {
      if (!(kind in pa.kinds)) {
        C("major", "event-kind-removed");
        continue;
      }
      const va = pa.kinds[kind];
      if (!Array.isArray(vb) || !Array.isArray(va)) {
        continue;
      }
      for (const v of vb.filter((x) => !va.includes(x))) {
        if (upcasters.some((u) => u.kind === kind && u.from === v && va.includes(u.to))) {
          C("minor", "payload-version-upcast");
        } else {
          C("major", "payload-version-without-upcaster");
        }
      }
      if (va.some((x) => !vb.includes(x))) {
        C("minor", "payload-version-added");
      }
    }
    for (const kind of Object.keys(pa.kinds)) {
      if (!(kind in pb.kinds)) {
        C("minor", "event-kind-added");
      }
    }
    for (const u of pb.upcasters) {
      if (!pa.upcasters.some((x) => same(x, u))) {
        C("major", "upcaster-removed");
      }
    }
    for (const u of pa.upcasters) {
      if (!pb.upcasters.some((x) => same(x, u))) {
        C("minor", "upcaster-added");
      }
    }
    for (const [id, digest] of Object.entries(pb.schemas)) {
      if (!(id in pa.schemas)) {
        const p = parseSchemaId(id);
        C(
          "major",
          Object.keys(pa.schemas).some((x) => parseSchemaId(x)?.name === p?.name)
            ? "schema-major-changed"
            : "schema-removed",
        );
      } else if (pa.schemas[id] !== digest) {
        C("minor", "schema-changed");
      }
    }
    for (const id of Object.keys(pa.schemas)) {
      if (!(id in pb.schemas)) {
        C("minor", "schema-added");
      }
    }
    for (const [key, d] of Object.entries(pb.safetyDefaults)) {
      const n = pa.safetyDefaults[key];
      const from = d.ladder.indexOf(d.value);
      const to = n ? d.ladder.indexOf(n.value) : -1;
      if (!n || to < 0 || to > from) {
        C("major", "safety-default-loosened");
      } else if (to < from) {
        C("minor", "safety-default-tightened");
      }
    }
    for (const key of Object.keys(pa.safetyDefaults)) {
      if (!(key in pb.safetyDefaults)) {
        C("minor", "safety-default-added");
      }
    }
    const lb = nodeLines(pb.engines);
    const la = nodeLines(pa.engines);
    for (const line of lb) {
      if (la.has(line)) {
        continue;
      }
      C("major", "node-line-dropped");
      if (!pastEndOfLife(line, now)) {
        V("REQ-DX-168", "node-line-dropped-before-eol");
      }
    }
    for (const line of la) {
      if (!lb.has(line)) {
        C("minor", "node-line-added");
      }
    }
    for (const r of pb.runtimes) {
      if (!pa.runtimes.includes(r)) {
        C("major", "runtime-dropped");
      }
    }
    for (const r of pa.runtimes) {
      if (!pb.runtimes.includes(r)) {
        C("minor", "runtime-added");
      }
    }
    for (const [v, rec] of Object.entries(pb.apiVersions)) {
      if (v in pa.apiVersions) {
        continue;
      }
      C("major", "api-version-retired");
      if (!rec.retires || today < rec.retires) {
        V("REQ-DX-164", "api-version-retired-early");
      }
    }
    for (const v of Object.keys(pa.apiVersions)) {
      if (!(v in pb.apiVersions)) {
        C("minor", "api-version-added");
      }
    }
  }
  return { changes, violations };
}

/** The gate: each package's recorded bump must be at least its largest change; violations always fail. */
export function checkBumps(before, after, opts = {}) {
  const { changes, violations } = classify(before, after, opts);
  const out = [...violations];
  const required = new Map();
  for (const c of changes) {
    if (SIZE[c.size] > SIZE[required.get(c.package)?.size ?? "none"]) {
      required.set(c.package, c);
    }
  }
  for (const [name, a] of after) {
    const b = before.get(name);
    if (!b) {
      continue;
    }
    const recorded = bumpSize(b.pkg.version, a.pkg.version);
    if (recorded === null) {
      out.push(finding("REQ-DX-160", "version-decreased", `${a.dir}/${PACKAGE_REPORT}`));
    } else if (required.has(name) && SIZE[recorded] < SIZE[required.get(name).size]) {
      out.push(
        finding("REQ-DX-167", `bump-too-small-${required.get(name).code}`, required.get(name).path),
      );
    }
  }
  const summary = Object.fromEntries(
    [...required].map(([n, c]) => [
      n,
      {
        required: c.size,
        recorded: before.has(n)
          ? bumpSize(before.get(n).pkg.version, after.get(n)?.pkg.version)
          : null,
      },
    ]),
  );
  return { findings: out, changes, summary };
}

/** Report sets keyed by package name from a reader of committed paths (`read(path)` → text or null) over `paths`. */
function surfacesFrom(paths, read) {
  const out = new Map();
  const dirs = new Set(
    paths.map((p) => /^(packages\/[^/]+)\/api\/[^/]+\.api\.json$/.exec(p)?.[1]).filter(Boolean),
  );
  for (const dir of dirs) {
    const text = read(`${dir}/${PACKAGE_REPORT}`);
    if (text == null) {
      continue;
    }
    const pkg = JSON.parse(text);
    const entries = {};
    for (const entry of pkg.entries) {
      const t = read(`${dir}/${reportFile(entry)}`);
      if (t != null) {
        entries[entry] = JSON.parse(t);
      }
    }
    out.set(pkg.package, { dir, pkg, entries });
  }
  return out;
}

/** The committed reports in the working tree. */
export const treeSurfaces = (root) =>
  surfacesFrom(
    productMembers(root).map((m) => `${m.rel}/${PACKAGE_REPORT}`),
    (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null),
  );

/** The reports committed at a git ref; a ref that does not resolve throws (never a pass). */
export function refSurfaces(root, ref) {
  const ls = run("git", ["-C", root, "ls-tree", "-r", "--name-only", ref, "--", "packages"]);
  if (ls.status !== 0) {
    throw new Error("the base ref does not resolve");
  }
  return surfacesFrom(ls.stdout.split("\n").filter(Boolean), (p) => {
    const r = run("git", ["-C", root, "show", `${ref}:${p}`]);
    return r.status === 0 ? r.stdout : null;
  });
}

const contractsDist = async (root) => {
  const entry = join(root, "packages", "contracts", "dist", "index.js");
  if (!existsSync(entry)) {
    throw new Error("contracts is not built");
  }
  return import(pathToFileURL(entry).href);
};

export const semverGateCheck = {
  async run({ root, now, apiBase = "HEAD" }) {
    const { findings, changes, summary } = checkBumps(
      refSurfaces(root, apiBase),
      treeSurfaces(root),
      { now },
    );
    return { findings, details: { base: apiBase, changes: changes.length, packages: summary } };
  },
};
export const schemaVersionsCheck = {
  run: ({ root }) => ({
    findings: checkSchemaVersions(
      [...treeSurfaces(root).values()].map((s) => ({
        path: `${s.dir}/${PACKAGE_REPORT}`,
        pkg: s.pkg,
      })),
    ),
  }),
};
export const deprecationsCheck = {
  async run({ root, now }) {
    const { identifierPatterns } = await contractsDist(root);
    const { surfaces } = await generateApi(root);
    const packages = [...surfaces.values()].map((s) => ({
      records: s.deprecations,
      releases: s.policy.releases ?? {},
    }));
    return {
      findings: lintDeprecations(packages, {
        now,
        codePattern: new RegExp(identifierPatterns.deprecationCode, "u"),
      }),
      details: { deprecations: packages.reduce((n, p) => n + p.records.length, 0) },
    };
  },
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: { root: { type: "string" }, base: { type: "string" } } });
  const root = values.root ? resolve(values.root) : REPO_ROOT;
  const { findings, changes, summary } = checkBumps(
    refSurfaces(root, values.base ?? "HEAD"),
    treeSurfaces(root),
  );
  for (const c of changes) {
    console.log(`  ${c.size.padEnd(5)} ${c.code} ${c.path}`);
  }
  for (const f of findings) {
    console.log(`  ${f.rule} ${f.code} ${f.path}`);
  }
  for (const [n, s] of Object.entries(summary)) {
    console.log(`  ${n}: required ${s.required}, recorded ${s.recorded}`);
  }
  console.log(
    `semver: ${findings.length ? `${findings.length} finding(s)` : "pass"} (${changes.length} change(s) against ${values.base ?? "HEAD"})`,
  );
  process.exit(findings.length ? 1 : 0);
}
