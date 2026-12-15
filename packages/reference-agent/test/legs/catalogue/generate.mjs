// T100's condition catalogue (SD-171; ADR-393), generated and never hand-written, from four sources:
// - `leg-amendments-r1.csv`: each condition's kind, gate, seam, expected outcome and served rows;
// - `leg-corrections.csv`: X4r1's cells, which state kind, expected outcome and rows, and no seam or gate;
// - §3.4.1 of the spec: INJ-04f's expectation, the id-less scripted malformed call, and each line naming
//   a condition (`amends`);
// - the rule table `rules.csv`: seam, gate and expected outcome only, for a condition whose source leaves
//   them out, each row citing the source line it completes, and a `basis` that settles its seam class.
//   A rule never restates a field its source states, and replaces only a stated seam, with its basis.
// `node generate.mjs` writes `catalogue.json`; `--stdout` prints it; `--check [file]` exits 1 when the
// file differs from the regeneration; `--rules <file>` reads another rule table. A refused source exits 2.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..", "..", "..");
const OUT = join(HERE, "catalogue.json");
const AMENDMENTS = "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv";
const CORRECTIONS = "docs/design/X4r1_artifacts/leg-corrections.csv";
const SPEC = "docs/2_canonical_spec.md";
/** The driver's seam kinds, read from an entry's seam text; an entry naming none enters `public`. */
const KINDS = [
  ["model-script", /SD-188(?! ModelClient wrapper)/u],
  ["model-wrapper", /SD-188 ModelClient wrapper/u],
  ["exec-fault", /SD-189/u],
  ["kill", /kill harness|job control|SIGTERM/u],
  ["headless", /SD-167/u],
];
const ID = /^([A-Z0-9]+-\d+[a-z]) \(/u;
const MENTION = /\b(?:INJ|HOST|CELL|CI|G0)-\d+[a-z]\b/gu;

/** RFC 4180 records of the file at `path`, each with the line it starts on. */
function records(path) {
  const text = readFileSync(path, "utf8");
  const out = [];
  let row = [];
  let field = "";
  let quoted = false;
  let line = 1;
  let start = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === '"' && text[i + 1] === '"') {
      field += c;
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(field);
      field = "";
    } else {
      field += c;
    }
    if (c === "\n") {
      line++;
    }
    if (c === "\n" && !quoted) {
      out.push({ line: start, row });
      row = [];
      start = line;
    }
  }
  return out;
}

/** The text inside the parenthesis opening at `at`, and the index after it closes. */
function group(text, at) {
  let depth = 0;
  for (let i = at; i < text.length; i++) {
    depth += { "(": 1, ")": -1 }[text[i]] ?? 0;
    if (depth === 0) {
      return { inner: text.slice(at + 1, i), end: i + 1 };
    }
  }
  throw new Error(`an unbalanced parenthesis at ${at}: ${text.slice(0, 40)}`);
}

/** `text` split at each `"; "` outside parentheses. */
function clauses(text) {
  const out = [""];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    depth += { "(": 1, ")": -1 }[text[i]] ?? 0;
    if (depth === 0 && text.startsWith("; ", i)) {
      out.push("");
      i++;
    } else {
      out[out.length - 1] += text[i];
    }
  }
  return out;
}

/** Every `(expected: …)` clause of `text`, joined. */
function expectations(text) {
  const found = [];
  for (let at = text.indexOf("(expected: "); at >= 0; at = text.indexOf("(expected: ", at)) {
    const g = group(text, at);
    found.push(g.inner.slice("expected: ".length));
    at = g.end;
  }
  return found.length > 0 ? found.join("; ") : null;
}

/** One source row's entry, or null for a row with no condition id. */
function condition(path, { line, row }) {
  const text = row[3] ?? "";
  const id = ID.exec(text)?.[1];
  if (id === undefined) {
    return null;
  }
  const [kind, , gate] = clauses(group(text, id.length + 1).inner);
  const withdrawn = kind.startsWith("withdrawn");
  // The seam clause runs to its row's observations.
  const from = text.indexOf("; seam: ");
  const to = text.indexOf("; observes", from);
  return {
    id,
    leg: row[0],
    kind: withdrawn ? null : kind,
    status: withdrawn ? "withdrawn" : "runnable",
    gate: gate ?? null,
    gates: [],
    seam: from < 0 ? null : text.slice(from + "; seam: ".length, to < 0 ? undefined : to),
    enters: [],
    expected: withdrawn ? null : expectations(text),
    serves:
      /serves ((?:REQ-[A-Z]+-\d+ ?)+)/u.exec(row[4] ?? "")?.[1].match(/REQ-[A-Z]+-\d+/gu) ?? [],
    source: `${path}:${line}`,
    amends: [],
    rule: null,
    basis: withdrawn ? kind : null,
  };
}

/** §3.4.1's amendments: each line naming a condition, INJ-04f's expectation, the id-less scripted call. */
function amend(entries) {
  const lines = readFileSync(join(ROOT, SPEC), "utf8").split("\n");
  for (let i = lines.indexOf('<a id="s3-4-1"></a>') + 1; !lines[i].startsWith("#"); i++) {
    const at = `${SPEC}:${i + 1}`;
    const named = [...new Set(lines[i].match(MENTION) ?? [])];
    for (const id of named) {
      entries.get(id)?.amends.push(at);
    }
    const lead = /^- \*\*([A-Z0-9]+-\d+[a-z]) \([^)]*\)\.\*\* ([^.]*\.)/u.exec(lines[i]);
    if (lead) {
      entries.get(lead[1]).expected = lead[2];
    }
    const scripted = /The ([a-z-]+) case gets a scripted [^.]* the same way\./u.exec(lines[i]);
    if (scripted) {
      // "The same way" as the bullet's condition: its leg, kind and gate (worker ruling 1 for T100).
      const like = entries.get(named[0]);
      const id = `S3.4.1-${scripted[1]}`;
      const own = { seam: null, expected: null, serves: [], source: at, amends: [at], like };
      entries.set(id, { ...like, id, ...own });
    }
  }
}

/** The rule table at `path` applied to `entries`; a refused row throws. */
function apply(entries, path) {
  const name = relative(ROOT, path);
  for (const { line, row } of records(path).slice(1)) {
    const [id, completes, seam, gate, expected, basis] = row;
    const at = `${name}:${line}`;
    const e = entries.get(id);
    if (e === undefined || e.status === "withdrawn" || e.rule !== null) {
      throw new Error(`${at}: ${id} is no condition a rule may complete`);
    }
    if (completes !== e.source) {
      throw new Error(`${at}: ${id}'s source is ${e.source}, not ${completes}`);
    }
    for (const [field, value] of [
      ["gate", gate],
      ["expected", expected],
      ["seam", seam],
    ]) {
      const finding = field === "seam" && value.startsWith("seam-finding");
      if (value === "" || (finding && value === "seam-finding")) {
        continue;
      }
      const text = finding ? value.slice("seam-finding: ".length) : value;
      if (e[field] !== null && (field !== "seam" || !basis || e[field] === text)) {
        throw new Error(`${at}: ${id}'s ${field} is stated by its source, ${e.source}`);
      }
      e[field] = text;
    }
    e.status = seam.startsWith("seam-finding") ? "seam-finding" : e.status;
    e.rule = at;
    e.basis = basis || null;
  }
}

/** The catalogue's text: one entry per line, in source order. */
function catalogue(rules) {
  const entries = new Map();
  for (const path of [AMENDMENTS, CORRECTIONS]) {
    for (const r of records(join(ROOT, path)).slice(1)) {
      const e = condition(path, r);
      if (e && entries.has(e.id)) {
        throw new Error(`${e.source}: ${e.id} is stated twice`);
      }
      if (e) {
        entries.set(e.id, e);
      }
    }
  }
  amend(entries);
  apply(entries, rules);
  const out = [...entries.values()].map(({ like, ...e }) => {
    const done = like ? { ...e, leg: like.leg, kind: like.kind, gate: like.gate } : e;
    const runs = done.status === "runnable";
    const kinds = KINDS.filter(([, seam]) => seam.test(done.seam ?? "")).map(([kind]) => kind);
    const gates = [...(done.gate ?? "").matchAll(/G(?:ATE)?-LIVE-([01])/gu)].map(
      (m) => `GATE-LIVE-${m[1]}`,
    );
    const lacks = ["kind", "gate", "seam", "expected"].filter((f) => !done[f]);
    if (done.status !== "withdrawn" && lacks.length > 0) {
      throw new Error(`${done.source}: ${done.id} lacks its ${lacks.join(", ")}`);
    }
    if (done.status === "seam-finding" && !done.basis) {
      throw new Error(`${done.rule}: ${done.id} is a seam-finding with no basis`);
    }
    const enters = kinds.length > 0 ? kinds : ["public"];
    return { ...done, gates: [...new Set(gates)].sort(), enters: runs ? enters : [] };
  });
  return `[\n${out.map((e) => JSON.stringify(e)).join(",\n")}\n]\n`;
}

const args = process.argv.slice(2);
const option = (name) => {
  const value = args[args.indexOf(name) + 1];
  return args.includes(name) && value && !value.startsWith("--") ? value : undefined;
};
try {
  const text = catalogue(option("--rules") ?? join(HERE, "rules.csv"));
  const check = option("--check") ?? OUT;
  if (args.includes("--check") && readFileSync(check, "utf8") !== text) {
    const was = readFileSync(check, "utf8").split("\n");
    const line = text.split("\n").findIndex((l, i) => l !== was[i]) + 1;
    process.stderr.write(`catalogue: ${check} differs from its regeneration at line ${line}\n`);
    process.exitCode = 1;
  } else if (args.includes("--stdout")) {
    process.stdout.write(text);
  } else if (!args.includes("--check")) {
    writeFileSync(OUT, text);
  }
} catch (e) {
  process.stderr.write(`catalogue: refused: ${e instanceof Error ? e.message : String(e)}\n`);
  process.exitCode = 2;
}
