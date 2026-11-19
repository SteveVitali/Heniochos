#!/usr/bin/env node
// The contract registry and glossary generator, and its drift gate (REQ-ARCH-121, REQ-ARCH-109;
// SD-029, SD-030, SD-177; ADR-036 to ADR-038). It reads only adopted sources and never edits them:
// - events: X1's event-registry.csv completed by X1r1's canonical census (whose row wins where both
//   have one), plus the five spellings of spec Appendix D.3, admitted by this generation;
// - kind migrations: vocabulary-migrations.csv (aliases, removed proposals, methods, payload paths);
// - closed value domains: reserved-values.csv plus Amendment 1's reserved-values-amendment-1.csv;
// - actions and methods: the `principal-action@X1` domain and the migrations' method rows; the
//   feature: spec D.2's approval vocabulary; part ids: package-graph.csv;
// - the glossary: spec D.1's terms and rule rows, A3 §7.2's banned and qualified forms and A3
//   §7.4's rejected forms.
// - stated kind fields: the build-side input `tooling/registry/kind-fields.json` (D-T5-4; ADR-105),
//   where a kind's owner states its versions, retention, content slots, tier and intent, and the
//   streams of a D.3 spelling the tables leave unstated; its `maxBodyBytes` is derived from the
//   committed body schema of each version, never stated.
// Every entry names its source row (`<path>:<line>`). It writes two contracts modules; the gate
// fails when either differs from a regeneration. `--write` regenerates; `--root <dir>`; `--json`.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { REPO_ROOT, finding, parseCsvRecords } from "../lib/common.mjs";
import { maxEncodedBytes } from "./bound.mjs";
import { checkStructuralPositions } from "./positions.mjs";

export const SOURCES = {
  events: "docs/design/X1_artifacts/event-registry.csv",
  canonical: "docs/design/X1r1_artifacts/canonical-event-registry.csv",
  values: "docs/design/X1_artifacts/reserved-values.csv",
  amendment: "docs/2_canonical_spec_artifacts/reserved-values-amendment-1.csv",
  migrations: "docs/design/X1_artifacts/vocabulary-migrations.csv",
  graph: "docs/2_canonical_spec_artifacts/package-graph.csv",
  spec: "docs/2_canonical_spec.md",
  seed: "docs/design/A3_ontology_seed.md",
};
/** The build-side input of stated kind fields (ADR-105): adopted CSVs stay untouched. */
export const KIND_FIELDS = "tooling/registry/kind-fields.json";
export const OUTPUTS = {
  registry: "packages/contracts/src/generated/registry.ts",
  glossary: "packages/contracts/src/generated/glossary.ts",
};

const UNKNOWN = "unknown";
const CATEGORY_DURABILITY = { "durable-event": "durable", "ephemeral-delta": "ephemeral" };
// Stream cells that are not a `|` list of run, control and recovery: an ephemeral or projection-only
// kind has no stream (X1 §14: ephemeral rows have an empty allowedStreams list); a controller-run
// kind is written in a run stream.
const STREAM_CELLS = {
  "none: P-live only": [],
  "projection-only": [],
  "admitted-operation/controller-run": ["run"],
};
const STREAMS = new Set(["run", "control", "recovery"]);
const KIND = /^_?[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*(?:\.[a-z][a-z0-9]*(?:_[a-z0-9]+)*)+$/;

const read = (root, path) => readFileSync(join(root, path), "utf8");
const records = (root, path) =>
  parseCsvRecords(read(root, path)).map(({ line, row }) => ({ row, at: `${path}:${line}` }));
/** A source note's id from its path (`docs/design/K6_verification_fabric.md:257` → `K6`). */
export const noteId = (source) =>
  /(?:^|\/)([A-Z][A-Za-z0-9]*)_[^/]*$/.exec(source.split(/[:#]/)[0])?.[1] ?? source;
/** A value's role: a reason (a reason, error or basis domain), an action, or a plain value. */
export const roleOf = (domain) =>
  /reason|error|basis/.test(domain) ? "reason" : /action/.test(domain) ? "action" : "value";

function streamsOf(cell, at) {
  if (Object.hasOwn(STREAM_CELLS, cell)) {
    return STREAM_CELLS[cell];
  }
  const list = cell.split("|");
  if (!list.every((s) => STREAMS.has(s))) {
    throw new Error(`unrecognised allowed_streams cell at ${at}`);
  }
  return [...STREAMS].filter((s) => list.includes(s));
}

const kindSpec = (o) => ({
  kind: o.kind,
  prefix: o.kind.split(".")[0],
  owner: o.owner,
  category: o.category,
  durability: CATEGORY_DURABILITY[o.category] ?? UNKNOWN,
  streams: o.streams,
  status: o.status,
  versions: UNKNOWN,
  retention: UNKNOWN,
  contentSlots: UNKNOWN,
  maxBodyBytes: UNKNOWN,
  tier: UNKNOWN,
  intent: UNKNOWN,
  sources: o.sources,
});

/** The lines of a Markdown section: from the heading matching `start` up to the next heading of `level` (default: its own) or above. */
function section(text, path, start, level) {
  const lines = text.split("\n");
  const from = lines.findIndex((l) => start.test(l));
  if (from < 0) {
    throw new Error(`section not found in ${path}`);
  }
  level ??= /^#+/.exec(lines[from])[0].length;
  const out = [];
  for (
    let i = from + 1;
    i < lines.length && !(/^#+ /.test(lines[i]) && /^#+/.exec(lines[i])[0].length <= level);
    i++
  ) {
    out.push({ text: lines[i], at: `${path}:${i + 1}` });
  }
  return out;
}
/** The rows of the first Markdown table in `lines` whose header matches `header`: [{ cells, at }]. */
function table(lines, header) {
  const h = lines.findIndex((l) => header.test(l.text));
  if (h < 0) {
    throw new Error("table not found");
  }
  const out = [];
  const width = lines[h].text.split("|").length;
  for (let i = h + 2; i < lines.length && lines[i].text.startsWith("|"); i++) {
    const cells = lines[i].text.split("|");
    if (cells.length !== width) {
      throw new Error(`table row of another width at ${lines[i].at}`);
    }
    out.push({ cells: cells.slice(1, -1).map((c) => c.trim()), at: lines[i].at });
  }
  return out;
}
const plain = (cell) => cell.replace(/\*/g, "").trim();

const RETENTION = ["replay", "audit", "eval", "debug", "none"];
const TIERS = ["C0", "C1", "C2", "C3"];
const STATED = [
  "kind",
  "versions",
  "body",
  "retention",
  "contentSlots",
  "tier",
  "intent",
  "basis",
  "owner",
  "streams",
  "structuralPositions",
];
const FIELD = /^[a-z][a-zA-Z0-9]*$/;
const BODY = /^heniochos\/([a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*)*)$/;

/** The committed schema of `heniochos/<name>@<major>` in any workspace package: { path, schema } or null. */
function committedSchema(root, name, major) {
  const packages = join(root, "packages");
  for (const pkg of existsSync(packages) ? readdirSync(packages).sort() : []) {
    const path = `packages/${pkg}/schemas/${name}.${major}.json`;
    if (!existsSync(join(root, path))) {
      continue;
    }
    const schema = JSON.parse(read(root, path));
    if (schema.$id === `heniochos/${name}@${major}`) {
      return { path, schema };
    }
  }
  return null;
}

/** The `capability@2` kinds, from the committed `heniochos/capability-kind@1` schema's constants: { path, kinds }. */
function capabilityKinds(root) {
  const found = committedSchema(root, "capability-kind", 1);
  if (!found) {
    throw new Error("kind-fields capability-kinds-missing");
  }
  return { path: found.path, kinds: found.schema.anyOf.map((b) => b.const) };
}

/**
 * Merges the stated fields of `KIND_FIELDS` into `kinds` (in place). Each entry names a registered
 * kind once and states every field; `maxBodyBytes` is the largest bound of its versions' committed,
 * bounded body schemas. A malformed entry throws with its location, so regeneration fails loudly.
 * An entry's optional `structuralPositions` is checked against those schemas (T56a; ADR-207).
 */
export function applyKindFields(root, kinds, partIds) {
  if (!existsSync(join(root, KIND_FIELDS))) {
    return;
  }
  const text = read(root, KIND_FIELDS);
  const lines = text.split("\n");
  const byKind = new Map(kinds.map((k) => [k.kind, k]));
  const seen = new Set();
  for (const e of JSON.parse(text).kinds ?? []) {
    const at = `${KIND_FIELDS}:${lines.findIndex((l) => l.includes(`"kind": ${JSON.stringify(e?.kind)}`)) + 1}`;
    const fail = (code) => {
      throw new Error(`kind-fields ${code} at ${at}`);
    };
    if (Object.keys(e).some((k) => !STATED.includes(k))) {
      fail("field-unknown");
    }
    const spec = byKind.get(e.kind);
    if (!spec) {
      fail("kind-unregistered");
    }
    if (seen.has(e.kind)) {
      fail("kind-duplicate");
    }
    seen.add(e.kind);
    if (
      !Array.isArray(e.versions) ||
      !e.versions.length ||
      !e.versions.every(
        (v, i) => Number.isSafeInteger(v) && v >= 1 && (i === 0 || v > e.versions[i - 1]),
      )
    ) {
      fail("versions-invalid");
    }
    const body = BODY.exec(typeof e.body === "string" ? e.body : "");
    if (!body) {
      fail("body-invalid");
    }
    if (!RETENTION.includes(e.retention)) {
      fail("retention-invalid");
    }
    if (
      !Array.isArray(e.contentSlots) ||
      !e.contentSlots.every((f) => typeof f === "string" && FIELD.test(f)) ||
      new Set(e.contentSlots).size !== e.contentSlots.length
    ) {
      fail("content-slots-invalid");
    }
    if (!TIERS.includes(e.tier)) {
      fail("tier-invalid");
    }
    if (typeof e.intent !== "boolean") {
      fail("intent-invalid");
    }
    if (typeof e.basis !== "string" || !e.basis.trim()) {
      fail("basis-missing");
    }
    if (e.owner !== undefined && !partIds.includes(e.owner)) {
      fail("owner-not-a-part");
    }
    // A D.3 spelling has no allowed-streams cell, so its owner states the streams; a table row keeps its own (T25).
    if (
      e.streams !== undefined &&
      (spec.streams !== UNKNOWN ||
        !Array.isArray(e.streams) ||
        !e.streams.length ||
        !e.streams.every((x, i) => STREAMS.has(x) && e.streams.indexOf(x) === i))
    ) {
      fail("streams-invalid");
    }
    let maxBodyBytes = 0;
    const files = [];
    const schemas = [];
    for (const v of e.versions) {
      const found = committedSchema(root, body[1], v);
      if (!found) {
        fail(`body-schema-missing ${e.body}@${v}`);
      }
      const r = maxEncodedBytes(found.schema);
      if (r.bound === null) {
        fail(`body-unbounded ${e.body}@${v} ${r.at}`);
      }
      maxBodyBytes = Math.max(maxBodyBytes, r.bound);
      files.push(`${found.path}:1`);
      schemas.push({ id: `${e.body}@${v}`, schema: found.schema });
    }
    // Positions are checked against every version's body and the capability kinds, which the sources then name too (ADR-207).
    const capability = e.structuralPositions === undefined ? null : capabilityKinds(root);
    const positions = capability && checkStructuralPositions(e, schemas, capability.kinds);
    if (positions) {
      fail(positions);
    }
    if (capability) {
      files.push(`${capability.path}:1`);
    }
    Object.assign(spec, {
      ...(e.owner ? { owner: e.owner } : {}),
      ...(e.streams ? { streams: [...STREAMS].filter((x) => e.streams.includes(x)) } : {}),
      versions: e.versions,
      retention: e.retention,
      contentSlots: e.contentSlots,
      maxBodyBytes,
      tier: e.tier,
      intent: e.intent,
      sources: [...spec.sources, at, ...files],
      ...(e.structuralPositions ? { structuralPositions: e.structuralPositions } : {}),
    });
  }
}

export function buildRegistry(root = REPO_ROOT) {
  const events = new Map();
  for (const { row, at } of records(root, SOURCES.events)) {
    events.set(row.name, { row, sources: [at] });
  }
  for (const { row, at } of records(root, SOURCES.canonical)) {
    events.set(row.name, { row, sources: [...(events.get(row.name)?.sources ?? []), at] });
  }
  const kinds = [...events.values()].map(({ row, sources }) =>
    kindSpec({
      kind: row.name,
      owner: row.semantic_owner,
      category: row.category,
      streams: streamsOf(row.allowed_streams, sources.at(-1)),
      status: row.status,
      sources,
    }),
  );
  const spec = read(root, SOURCES.spec);
  for (const l of section(spec, SOURCES.spec, /^### D\.3 /)) {
    const m = /^- `(ledger\.[a-z_.]+)`/.exec(l.text);
    if (m) {
      kinds.push(
        kindSpec({
          kind: m[1],
          owner: "ledger",
          category: "durable-event",
          streams: UNKNOWN,
          status: "proposed-at-synthesis",
          sources: [l.at],
        }),
      );
    }
  }
  kinds.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  for (const k of kinds) {
    if (!KIND.test(k.kind)) {
      throw new Error(`kind outside the naming grammar at ${k.sources[0]}`);
    }
  }

  const migrations = records(root, SOURCES.migrations).map(({ row, at }) => ({
    spelling: row.spelling,
    classification: row.classification,
    mapping: row.canonical_mapping,
    sources: [at],
  }));
  const values = [SOURCES.values, SOURCES.amendment].flatMap((path) =>
    records(root, path).map(({ row, at }) => ({
      domain: row.domain,
      value: row.value,
      role: roleOf(row.domain),
      qualifier: noteId(row.source),
      source: row.source,
      sources: [at],
    })),
  );
  const entries = [
    ...values
      .filter((v) => v.domain === "principal-action@X1")
      .map((v) => ({ name: v.value, registry: "action", sources: v.sources })),
    ...migrations
      .filter((m) => m.classification === "principal-action")
      .map((m) => ({ name: m.spelling, registry: "action", sources: m.sources })),
    ...migrations
      .filter(
        (m) => m.classification === "principal-action" || m.classification === "public-method",
      )
      .map((m) => ({ name: m.spelling, registry: "method", sources: m.sources })),
  ];
  for (const l of section(spec, SOURCES.spec, /^### D\.2 /)) {
    if (!l.text.startsWith("- **Approval vocabulary:**")) {
      continue;
    }
    for (const m of l.text.matchAll(/feature `([^`]+)`/g)) {
      entries.push({ name: m[1], registry: "feature", sources: [l.at] });
    }
  }
  // A placeholder row (`engine-<name>`) names a family of parts, not one part id.
  const partIds = records(root, SOURCES.graph)
    .map(({ row }) => row.package)
    .filter((p) => /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(p))
    .sort();
  applyKindFields(root, kinds, partIds);
  const domainPrefixes = [...new Set(kinds.map((k) => k.prefix))].sort();
  return { partIds, domainPrefixes, kinds, migrations, values, entries };
}

export function buildGlossary(root = REPO_ROOT) {
  const seed = read(root, SOURCES.seed);
  const banned = table(
    section(seed, SOURCES.seed, /^### 7\.2 /),
    /^\| Term \| Rule \| Use instead \|/,
  );
  const rejected = table(
    section(seed, SOURCES.seed, /^### 7\.4 /, 2),
    /\| Heniochos decision \|/,
  ).filter((r) => /^\*\*(Rejected|Not adopted)\*\*/.test(r.cells[1]));
  const d1 = table(
    section(read(root, SOURCES.spec), SOURCES.spec, /^### D\.1 /),
    /^\| Term \| Definition/,
  );
  const forms = new Map();
  for (const r of banned) {
    forms.set(plain(r.cells[0]), {
      form: plain(r.cells[0]),
      rule: r.cells[1],
      useInstead: r.cells[2],
      sources: [r.at],
    });
  }
  for (const r of rejected) {
    forms.set(plain(r.cells[0]), {
      form: plain(r.cells[0]),
      rule: plain(r.cells[1]),
      useInstead: "",
      sources: [r.at],
    });
  }
  const terms = [];
  for (const r of d1) {
    const name = plain(r.cells[0]);
    // A D.1 row naming an A3 §7.2 form carries the spec's rule for it, which takes precedence.
    if (forms.has(name)) {
      forms.set(name, {
        form: name,
        rule: r.cells[1],
        useInstead: r.cells[2],
        sources: [r.at, ...forms.get(name).sources],
      });
    } else {
      terms.push({ term: name, definition: r.cells[1], owner: r.cells[2], sources: [r.at] });
    }
  }
  return { terms, forms: [...forms.values()] };
}

const HEADER = (what) =>
  [
    `// Generated by tooling/registry/generate.mjs from ${what} (ADR-036 to ADR-038). Do not edit it:`,
    "// run `pnpm registry` to regenerate. The drift gate (LV-11 `arch-121.registry-drift`) fails when this file differs from a regeneration.",
  ].join("\n");
const list = (name, type, items) =>
  `export const ${name}: readonly ${type}[] = [\n${items.map((i) => `  ${JSON.stringify(i)},`).join("\n")}\n];\n`;

/** The generated modules ({ path → content }). */
export function render(root = REPO_ROOT) {
  const r = buildRegistry(root);
  const g = buildGlossary(root);
  const registry = [
    HEADER(
      "the adopted registry CSVs, spec Appendix D.2–D.3, package-graph.csv and the stated kind fields of tooling/registry/kind-fields.json",
    ),
    'import type { KindMigration, KindSpec, RegistryEntry, ValueEntry } from "./types.js";',
    "",
    `/** The package-graph part ids: each a registered event-kind prefix. */\nexport const partIds: readonly string[] = ${JSON.stringify(r.partIds)};\n`,
    `/** The prefixes of the registered event kinds (REQ-ARCH-121's registered domain prefixes). */\nexport const domainPrefixes: readonly string[] = ${JSON.stringify(r.domainPrefixes)};\n`,
    "/** The kind table (SD-177): one entry per registered event kind, sorted by kind. */",
    list("kindTable", "KindSpec", r.kinds),
    "/** Spellings refused as event kinds, each with the event registry's classification and mapping. */",
    list("kindMigrations", "KindMigration", r.migrations),
    "/** Every value of every closed domain, source-qualified. */",
    list("valueEntries", "ValueEntry", r.values),
    "/** The action, method and feature registries. */",
    list("registryEntries", "RegistryEntry", r.entries),
  ].join("\n");
  const glossary = [
    HEADER("spec Appendix D.1 and A3 §7.2 and §7.4"),
    'import type { GlossaryForm, GlossaryTerm } from "./types.js";',
    "",
    "/** The canonical glossary's terms (spec D.1; A3 §7.1 as converged by X1). */",
    list("glossaryTerms", "GlossaryTerm", g.terms),
    "/** The banned, qualified and rejected forms (A3 §7.2 and §7.4; a D.1 rule row takes precedence). */",
    list("glossaryForms", "GlossaryForm", g.forms),
  ].join("\n");
  return new Map([
    [OUTPUTS.registry, registry],
    [OUTPUTS.glossary, glossary],
  ]);
}

/** The drift gate: location-only findings, empty when the committed modules equal a regeneration. */
export function checkRegistryDrift(root = REPO_ROOT) {
  const out = [];
  for (const [path, content] of render(root)) {
    if (!existsSync(join(root, path))) {
      out.push(finding("SD-029", "generated-file-missing", path));
    } else if (read(root, path) !== content) {
      out.push(finding("SD-029", "generated-file-drift", path));
    }
  }
  return out;
}

export const registryDriftCheck = { run: ({ root }) => ({ findings: checkRegistryDrift(root) }) };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: { root: { type: "string" }, write: { type: "boolean" }, json: { type: "boolean" } },
  });
  const root = values.root ? resolve(values.root) : REPO_ROOT;
  if (values.write) {
    for (const [path, content] of render(root)) {
      writeFileSync(join(root, path), content);
    }
  }
  const findings = values.write ? [] : checkRegistryDrift(root);
  if (values.json) {
    console.log(JSON.stringify({ findings }));
  } else {
    for (const f of findings) {
      console.log(`  ${f.rule} ${f.code} ${f.path}`);
    }
    console.log(
      values.write
        ? `registry: wrote ${render(root).size} generated file(s)`
        : `registry: ${findings.length ? `${findings.length} finding(s)` : "no drift"}`,
    );
  }
  process.exit(findings.length ? 1 : 0);
}
