// The normative package graph (`package-graph.csv`, spec §2.4) as a model, and U1's rules R0–R8 over
// the graph file itself (SD-045; ADR-047). The same rules run over the real workspace in gate.mjs; a
// graph-file finding is located at the row (or the §2.2 part-map row) that breaks the rule.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SCOPE, finding, parseCsvRecords } from "../lib/common.mjs";
import { GRAPH_FILE, curatedPackages } from "../scan/rules.mjs";

export const TIERS = ["C0", "C1", "C2", "C3"];
export const tierIndex = (t) => TIERS.indexOf(t);
/** The tier this build round builds: round 1 is C0 (hand-off §5.1). An edge introduced above it must not be realized yet. */
export const BUILD_TIER = "C0";
export const SPEC_FILE = "docs/2_canonical_spec.md";
/** Core rows not named after their part: Amendment 1 (OQ-05) places `deployment` under `platform`, outside the 40-part map (§2.2). */
export const NAMING_EXCEPTIONS = { deployment: "platform" };
/** The core packages allowed a third-party runtime dependency, and which: TypeBox in `contracts` (Q22-2 A; REQ-DX-106). */
export const CORE_THIRD_PARTY = { contracts: ["typebox"] };

/**
 * REQ-KRN-204 (K7 F2, U1 §3.5, X1 §11.2): the parts that only provide components take the
 * component model from `contracts/compose` and never depend on `compose` (C0: the first four).
 */
export const COMPONENT_ONLY_PARTS = [
  "context",
  "tools",
  "instructions",
  "verify",
  "profiles",
  "improve",
];
/**
 * REQ-ARCH-904, REQ-DX-154 (T25; X3:1650, U1:1402): `effects` and the drivers (the kernel, the durable
 * engine adapters and the hosting adapters) reach the run lease and writer fence only through the
 * `RunLease` and `RunWriter` seams in `contracts/run`, never through a ledger package.
 */
export const LEASE_CONSUMERS = ["effects", "kernel", "engine-adapters", "hosting"];
export const LEDGER_PACKAGES = ["ledger", "ledger-postgres"];
/**
 * REQ-ARCH-101 (T78a): the graph's Harness-plane rows keep no durable store (harness-store.mjs).
 */
export const isHarness = (r) => r?.layer === "Harness";

export const isComposition = (r) => r.adoption_class === "composition";
/** A core part package: a core row that is not a composition (spec §2.4 invariant 4). */
export const isCorePart = (r) => r.kind === "core" && !isComposition(r);
/** Compositions, tooling packages, satellites and extensions may carry curated third-party runtime dependencies (invariant 4). */
export const mayCarryThirdParty = (r) =>
  r.kind !== "core" || isComposition(r) || r.adoption_class === "tooling";
/** The unscoped package name of `@heniochos/<pkg>`, or null outside the scope. */
export const unscope = (name) =>
  typeof name === "string" && name.startsWith(`${SCOPE}/`) ? name.slice(SCOPE.length + 1) : null;

/** The graph from CSV records ([{ line, row }]): rows with their line, edges with their introduction tier, and lookups. */
export function graphFrom(records) {
  const rows = records.map(({ line, row }) => ({ ...row, line }));
  const exact = new Map(rows.map((r) => [r.package, r]));
  // Template rows (`engine-<name>`, `sandbox-<backend>`) stand for one package per engine or backend.
  const templates = rows
    .filter((r) => /<[a-z-]+>/.test(r.package))
    .map((r) => ({
      r,
      re: new RegExp(`^${r.package.replace(/<[a-z-]+>/, "[a-z0-9][a-z0-9-]*")}$`),
    }));
  const row = (pkg) => exact.get(pkg) ?? templates.find((t) => t.re.test(pkg))?.r;
  const edges = rows.flatMap((r) =>
    r.deps
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [to, at] = d.split("@");
        return { from: r.package, to, tier: at ?? r.tier, line: r.line };
      }),
  );
  const edge = (from, to) => {
    const f = row(from);
    const t = row(to);
    return f && t ? edges.find((e) => e.from === f.package && e.to === t.package) : undefined;
  };
  return { rows, exact, row, edges, edge };
}

export const loadGraph = (root) =>
  graphFrom(parseCsvRecords(readFileSync(join(root, GRAPH_FILE), "utf8")));

/** The 40-part map of spec §2.2 ([{ part, line }]), or null when the spec or its table is absent. */
export function readPartMap(root) {
  const path = join(root, SPEC_FILE);
  if (!existsSync(path)) {
    return null;
  }
  const lines = readFileSync(path, "utf8").split("\n");
  const start = lines.indexOf('<a id="s2-2"></a>');
  if (start < 0) {
    return null;
  }
  const parts = [];
  for (let i = start + 1; i < lines.length && !lines[i].startsWith("### "); i++) {
    const m = /^\| [^|]+ \| `([a-z][a-z0-9-]*)` \(/.exec(lines[i]);
    if (m) {
      parts.push({ part: m[1], line: i + 1 });
    }
  }
  return parts.length ? parts : null;
}

/** The nodes on a cycle of `edges` ([{ from, to }]) over `nodes`: Kahn's leftovers, less those that only depend on a cycle or are only depended on from one. */
export function cycleMembers(nodes, edges) {
  const set = new Set(nodes);
  const live = edges.filter((e) => set.has(e.from) && set.has(e.to));
  const indeg = new Map(nodes.map((n) => [n, 0]));
  for (const e of live) {
    indeg.set(e.from, indeg.get(e.from) + 1);
  }
  const queue = nodes.filter((n) => indeg.get(n) === 0);
  const done = new Set();
  while (queue.length) {
    const n = queue.shift();
    done.add(n);
    for (const e of live) {
      if (e.to === n && indeg.set(e.from, indeg.get(e.from) - 1).get(e.from) === 0) {
        queue.push(e.from);
      }
    }
  }
  // A leftover with no leftover dependency, or no leftover dependent, is not on a cycle.
  const stuck = new Set(nodes.filter((n) => !done.has(n)));
  for (let changed = true; changed;) {
    changed = false;
    for (const n of stuck) {
      if (
        !live.some((e) => e.to === n && stuck.has(e.from)) ||
        !live.some((e) => e.from === n && stuck.has(e.to))
      ) {
        stuck.delete(n);
        changed = true;
      }
    }
  }
  return stuck;
}

/** R0–R8 over the graph file. `parts` is the §2.2 part map (R8's coverage clause); null reports it missing. */
export function checkGraphFile(graph, parts) {
  const out = [];
  const F = (rule, code, line, path = GRAPH_FILE) => out.push(finding(rule, code, path, line));
  const { rows, exact, edges } = graph;
  for (const r of rows) {
    if (tierIndex(r.tier) < 0) {
      F("REQ-DX-103", "r0.unknown-tier", r.line);
    }
  }
  for (const e of edges) {
    const from = exact.get(e.from);
    const to = exact.get(e.to);
    if (!to) {
      F("REQ-DX-102", "r0.unknown-package", e.line);
      continue;
    }
    if (tierIndex(e.tier) < tierIndex(from.tier)) {
      F("REQ-DX-105", "r0.edge-predates-package", e.line);
    }
    if (from.package === "contracts") {
      F("REQ-DX-101", "r2.contracts-depends-on-heniochos", e.line);
    }
    if (isComposition(to) && !isComposition(from)) {
      F("REQ-ARCH-112", "r3.part-depends-on-composition", e.line);
    }
    if (tierIndex(to.tier) > tierIndex(e.tier)) {
      F("REQ-DX-105", "r5.edge-to-higher-tier", e.line);
    }
    if (isCorePart(from) && to.kind === "satellite") {
      F("REQ-ARCH-916", "satellite-imported-by-core", e.line);
    }
    if (COMPONENT_ONLY_PARTS.includes(from.part) && to.package === "compose") {
      F("REQ-KRN-204", "component-part-depends-on-compose", e.line);
    }
    if (LEASE_CONSUMERS.includes(from.part) && LEDGER_PACKAGES.includes(to.package)) {
      F("REQ-ARCH-904", "lease-outside-seam", e.line);
    }
    if (isHarness(from) && LEDGER_PACKAGES.includes(to.package)) {
      F("REQ-ARCH-101", "harness-store.edge", e.line);
    }
  }
  // R1 per tier: the packages of that tier or lower, with the edges introduced at or below it.
  const cyclic = new Set();
  for (const t of TIERS) {
    const nodes = rows.filter((r) => tierIndex(r.tier) <= tierIndex(t)).map((r) => r.package);
    for (const n of cycleMembers(
      nodes,
      edges.filter((e) => tierIndex(e.tier) <= tierIndex(t)),
    )) {
      cyclic.add(n);
    }
  }
  for (const n of cyclic) {
    F("REQ-DX-103", "r1.cycle", exact.get(n).line);
  }
  const byPart = Map.groupBy(rows, (r) => r.part);
  for (const r of rows) {
    const cores = byPart.get(r.part).filter((x) => x.kind === "core");
    if (r.kind === "satellite") {
      // R4: a satellite depends on its part's core package, where that core exists at the satellite's
      // tier and is a part, not a composition (documents-yaml is C0 under a C1 core; engine-client is server's).
      const core = cores[0];
      if (!core) {
        F("REQ-DX-100", "r4.satellite-without-core", r.line);
      } else if (
        !isComposition(core) &&
        tierIndex(core.tier) <= tierIndex(r.tier) &&
        !edges.some((e) => e.from === r.package && e.to === core.package)
      ) {
        F("REQ-DX-100", "r4.satellite-without-core", r.line);
      }
      if (!isComposition(r) && !r.third_party_runtime.trim()) {
        F("REQ-DX-100", "satellite-without-reason", r.line);
      }
    }
    if (r.kind === "core" && !mayCarryThirdParty(r) && r.third_party_runtime.trim()) {
      const allowed = CORE_THIRD_PARTY[r.package] ?? [];
      const named = [...curatedPackages(r)];
      if (!named.length || named.some((p) => !allowed.includes(p))) {
        F("REQ-DX-106", "r6.third-party-runtime-dependency", r.line);
      }
    }
    if (
      r.package !== "contracts" &&
      !isComposition(r) &&
      !edges.some((e) => e.from === r.package && e.to === "contracts")
    ) {
      F("REQ-DX-102", "r7.contracts-not-direct", r.line);
    }
    if (r.kind === "core" && cores.indexOf(r) > 0) {
      F("REQ-DX-100", "r8.second-core-package", r.line);
    }
    if (r.kind === "core" && r.package !== r.part && NAMING_EXCEPTIONS[r.package] !== r.part) {
      F("REQ-DX-100", "r8.core-not-named-after-part", r.line);
    }
  }
  if (!parts) {
    F("REQ-DX-100", "r8.part-map-missing", null, SPEC_FILE);
  } else {
    const mapped = new Set(parts.map((p) => p.part));
    for (const p of parts) {
      if (!byPart.has(p.part)) {
        F("REQ-DX-100", "r8.part-without-package", p.line, SPEC_FILE);
      }
    }
    for (const r of rows) {
      if (!mapped.has(r.part) && !Object.values(NAMING_EXCEPTIONS).includes(r.part)) {
        F("REQ-DX-100", "r8.part-not-in-map", r.line);
      }
    }
  }
  for (const r of sharedPackages(
    rows.filter((r) => !isComposition(r)).map((r) => ({ part: r.part, from: r.package })),
    edges,
    graph,
  )) {
    F("REQ-DX-101", "shared-package-not-contracts", r.line);
  }
  return out;
}

/**
 * REQ-DX-101: `contracts` is the only package every part shares. `uses` are [{ part, from }] (each
 * part's packages), `edges` [{ from, to }]; returns the graph rows of the packages other than
 * `contracts` that every part but their own and `contracts`' (at least two) depends on.
 */
export function sharedPackages(uses, edges, graph) {
  const out = [];
  const partsOf = Map.groupBy(uses, (u) => u.part);
  for (const target of new Set(edges.map((e) => e.to))) {
    const row = graph.row(target);
    if (!row || row.package === "contracts") {
      continue;
    }
    // contracts depends on no Heniochos package (R2), so the parts that must not all share one are the others.
    const others = [...partsOf.keys()].filter((p) => p !== row.part && p !== "contracts");
    const users = others.filter((p) =>
      partsOf.get(p).some((u) => edges.some((e) => e.from === u.from && e.to === target)),
    );
    if (others.length >= 2 && users.length === others.length) {
      out.push(row);
    }
  }
  return out;
}
