#!/usr/bin/env node
// Heniochos planning tool — validates and projects the research program.
//   node docs/planning/tools/plan.mjs check            structural + status checks (exit 1 on violations)
//   node docs/planning/tools/plan.mjs render           regenerate docs/planning/WORK_UNITS.md
//   node docs/planning/tools/plan.mjs brief <ID>       print a bounded worker contract for one unit
//   node docs/planning/tools/plan.mjs ready            units dispatchable now (deps done, decisions recorded)
//   node docs/planning/tools/plan.mjs levels           topological levels (sub-waves) of the unit graph
// Sources of truth: units.json (contracts), ../research-ledger.md (status, §Q), ../OUTLINE_TRACE.md (OL ids),
// registers/dispatch.csv (assignments, REQ ranges). No dependencies; Node >= 20.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PLANNING = resolve(HERE, "..");
const DOCS = resolve(PLANNING, "..");
const ROOT = resolve(DOCS, "..");
const P = {
  units: join(PLANNING, "units.json"),
  ledger: join(DOCS, "research-ledger.md"),
  trace: join(DOCS, "OUTLINE_TRACE.md"),
  dispatch: join(PLANNING, "registers", "dispatch.csv"),
  workUnits: join(PLANNING, "WORK_UNITS.md"),
};
const STATUSES = ["open", "in-progress", "done", "blocked-on-operator", "dropped"];
const KINDS = ["research", "design", "spike", "convergence", "gate", "synthesis", "review"];
const OWNERS = ["R", "D", "A", "P", "S"];

const loadUnits = () => JSON.parse(readFileSync(P.units, "utf8")).units;
const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const strip = (s) => s.replace(/[*`]/g, "").trim();

// Parse every markdown table whose header has `id` + `status` (stream tables) and the §Q table.
function parseLedger() {
  const text = readFileSync(P.ledger, "utf8");
  const rows = new Map(); const q = new Map(); const state = {};
  let hdr = null;
  const block = text.match(/```[\s\S]*?projectStatus[\s\S]*?```/);
  if (block) for (const l of block[0].split("\n")) {
    const m = l.match(/^\s*([A-Za-z]+):\s*(.*?)\s*(#.*)?$/); if (m) state[m[1]] = m[2];
  }
  for (const line of text.split("\n")) {
    if (!line.startsWith("|")) { hdr = null; continue; }
    if (/^\|[-|: ]+\|\s*$/.test(line)) continue;
    const c = cells(line).map(strip);
    const lc = c.map((x) => x.toLowerCase());
    if (lc.includes("id") && (lc.includes("status") || lc.includes("decision"))) {
      hdr = { id: lc.indexOf("id"), status: lc.indexOf("status"), decision: lc.indexOf("decision"), item: lc.findIndex((x) => x === "item" || x.startsWith("question")) };
      continue;
    }
    if (!hdr) continue;
    const id = c[hdr.id];
    if (hdr.status >= 0) rows.set(id, { id, item: c[hdr.item] ?? "", status: (c[hdr.status] ?? "").split(/[\s(]/)[0], raw: c[hdr.status] ?? "" , evidence: c[c.length - 1] });
    else if (hdr.decision >= 0) q.set(id, { id, decision: c[hdr.decision] ?? "" });
  }
  return { rows, q, state };
}

function parseTrace() {
  const ids = new Map();
  if (!existsSync(P.trace)) return ids;
  for (const line of readFileSync(P.trace, "utf8").split("\n")) {
    if (!line.startsWith("| OL-")) continue;
    const c = cells(line).map(strip);
    ids.set(c[0], { id: c[0], text: c[1], status: (c[4] ?? "").toLowerCase() });
  }
  return ids;
}

function parseDispatch() {
  if (!existsSync(P.dispatch)) return [];
  const [head, ...lines] = readFileSync(P.dispatch, "utf8").trim().split("\n");
  const keys = head.split(",");
  return lines.filter(Boolean).map((l) => {
    const v = l.split(","); return Object.fromEntries(keys.map((k, i) => [k, v[i] ?? ""]));
  });
}

const decided = (qrow) => !!qrow && qrow.decision !== "" && !/^(pending|—|-|open)/i.test(qrow.decision);

function check() {
  const units = loadUnits(); const { rows, q, state } = parseLedger(); const trace = parseTrace();
  const V = []; const W = [];
  const byId = new Map();
  for (const u of units) {
    for (const k of ["id", "title", "stream", "wave", "kind", "owner", "depends_on", "outline_ids", "questions", "deliverables", "acceptance", "output", "required_decisions"])
      if (!(k in u)) V.push(`${u.id ?? "?"}: missing field ${k}`);
    if (byId.has(u.id)) V.push(`duplicate unit id ${u.id}`);
    byId.set(u.id, u);
    if (!KINDS.includes(u.kind)) V.push(`${u.id}: unknown kind ${u.kind}`);
    if (!OWNERS.includes(u.owner)) V.push(`${u.id}: unknown owner ${u.owner}`);
    if (!u.questions?.length || !u.deliverables?.length || !u.acceptance?.length) V.push(`${u.id}: empty questions/deliverables/acceptance`);
  }
  for (const u of units) {
    for (const d of u.depends_on) {
      if (!byId.has(d)) V.push(`${u.id}: depends on unknown ${d}`);
      else if (byId.get(d).wave > u.wave) V.push(`${u.id} (wave ${u.wave}) depends on later-wave ${d} (wave ${byId.get(d).wave})`);
    }
    for (const o of u.outline_ids) if (!trace.has(o)) V.push(`${u.id}: outline id ${o} not in OUTLINE_TRACE.md`);
    for (const qd of u.required_decisions) if (!q.has(qd)) V.push(`${u.id}: required decision ${qd} not in ledger §Q`);
  }
  // acyclic
  const seen = new Map();
  const visit = (id, stack) => {
    if (seen.get(id) === 2) return; if (seen.get(id) === 1) { V.push(`cycle: ${[...stack, id].join(" -> ")}`); return; }
    seen.set(id, 1); for (const d of byId.get(id)?.depends_on ?? []) visit(d, [...stack, id]); seen.set(id, 2);
  };
  for (const id of byId.keys()) visit(id, []);
  // ledger ↔ units
  for (const u of units) {
    const r = rows.get(u.id);
    if (!r) { V.push(`${u.id}: no ledger row`); continue; }
    if (!STATUSES.includes(r.status)) V.push(`${u.id}: invalid status '${r.raw}'`);
    if (r.item && r.item !== u.title) W.push(`${u.id}: ledger item differs from units.json title`);
    const depsDone = u.depends_on.every((d) => rows.get(d)?.status === "done");
    if ((r.status === "in-progress" || r.status === "done") && !depsDone) V.push(`${u.id}: ${r.status} but a prerequisite is not done (dropped never satisfies)`);
    if ((r.status === "in-progress" || r.status === "done") && !u.required_decisions.every((d) => decided(q.get(d)))) V.push(`${u.id}: ${r.status} without required decision(s) ${u.required_decisions.join(", ")}`);
    if (r.status === "done" && !existsSync(join(ROOT, u.output))) V.push(`${u.id}: done but output ${u.output} does not exist`);
  }
  for (const id of rows.keys()) if (!byId.has(id)) V.push(`ledger row ${id} has no units.json contract`);
  // trace coverage
  for (const [id, t] of trace) if (t.status !== "process" && t.status !== "discharged" && !units.some((u) => u.outline_ids.includes(id))) W.push(`${id}: no unit references it`);
  // CURRENT STATE
  const next = state.nextUnit;
  if (next && !["PLAN", "SYNTHESIZE", "REVIEW", "RATIFY"].includes(next)) {
    if (!byId.has(next)) V.push(`nextUnit ${next} is not a unit`);
    else if (rows.get(next)?.status === "done") V.push(`nextUnit ${next} is already done`);
  }
  // dispatch REQ ranges
  const disp = parseDispatch(); const fam = {};
  for (const d of disp) {
    if (!byId.has(d.unit_id)) V.push(`dispatch: unknown unit ${d.unit_id}`);
    if (d.req_family && d.req_first) {
      const a = +d.req_first, b = +d.req_last;
      for (const [x, y, who] of fam[d.req_family] ?? []) if (who !== d.unit_id && a <= y && x <= b) V.push(`dispatch: REQ-${d.req_family} range ${a}-${b} (${d.unit_id}) overlaps ${x}-${y} (${who})`);
      (fam[d.req_family] ??= []).push([a, b, d.unit_id]);
    }
  }
  const spend = units.reduce((s, u) => s + (u.spike?.budget_usd ?? 0), 0);
  if (spend > 150) V.push(`spike allocations ${spend} exceed the Q-17 cap of 150 USD`);
  for (const w of W) console.log(`warn: ${w}`);
  for (const v of V) console.log(`VIOLATION: ${v}`);
  console.log(`plan check: ${units.length} units, ${rows.size} ledger rows, ${q.size} Q rows, ${trace.size} OL ids, spike allocation ${spend} USD — ${V.length} violation(s), ${W.length} warning(s)`);
  process.exit(V.length ? 1 : 0);
}

function levels(units) {
  const byId = new Map(units.map((u) => [u.id, u])); const lvl = new Map();
  const L = (id) => { if (lvl.has(id)) return lvl.get(id); const u = byId.get(id); const v = u.depends_on.length ? 1 + Math.max(...u.depends_on.map(L)) : 0; lvl.set(id, v); return v; };
  units.forEach((u) => L(u.id)); return lvl;
}

function render() {
  const units = loadUnits(); const { rows } = parseLedger(); const lvl = levels(units);
  const out = ["# Heniochos work units (generated)", "",
    "> Generated by `node docs/planning/tools/plan.mjs render` from `units.json` and the ledger. **Do not edit by hand**; edit `units.json` and regenerate. Status comes from `docs/research-ledger.md`.", "",
    "| id | title | wave | level | kind | owner | depends on | decisions | spike $ | status |", "|---|---|---|---|---|---|---|---|---|---|"];
  for (const u of units) out.push(`| ${u.id} | ${u.title} | ${u.wave} | ${lvl.get(u.id)} | ${u.kind} | ${u.owner} | ${u.depends_on.length > 8 ? `${u.depends_on.length} units` : u.depends_on.join(", ") || "—"} | ${u.required_decisions.join(", ") || "—"} | ${u.spike?.budget_usd ?? "—"} | ${rows.get(u.id)?.status ?? "?"} |`);
  out.push("");
  for (const u of units) {
    out.push(`## ${u.id} — ${u.title}`, "", `- **Stream / wave / level / kind / owner:** ${u.stream} / ${u.wave} / ${lvl.get(u.id)} / ${u.kind} / ${u.owner}`,
      `- **Output:** \`${u.output}\`${u.req_family ? ` · **REQ family:** \`REQ-${u.req_family}-n\`` : ""}`,
      `- **Depends on:** ${u.depends_on.join(", ") || "—"}`, `- **Required decisions:** ${u.required_decisions.join(", ") || "—"}`,
      `- **Outline obligations:** ${u.outline_ids.join(", ")}`);
    if (u.spike) out.push(`- **Spike:** allowed · budget ${u.spike.budget_usd} USD · ${u.spike.notes}`);
    out.push("", "**Questions**", ...u.questions.map((x) => `- ${x}`), "", "**Deliverables**", ...u.deliverables.map((x) => `- ${x}`), "", "**Acceptance**", ...u.acceptance.map((x) => `- ${x}`));
    if (u.sources_hint?.length) out.push("", "**Starting sources**", ...u.sources_hint.map((x) => `- ${x}`));
    out.push("");
  }
  writeFileSync(P.workUnits, out.join("\n"));
  console.log(`wrote ${P.workUnits}`);
}

function brief(id) {
  const units = loadUnits(); const byId = new Map(units.map((u) => [u.id, u])); const u = byId.get(id);
  if (!u) { console.error(`unknown unit ${id}`); process.exit(2); }
  const { rows, q } = parseLedger(); const trace = parseTrace(); const disp = parseDispatch().filter((d) => d.unit_id === id).pop();
  const o = [`# Worker brief — ${u.id}: ${u.title}`, "",
    `Generated by \`plan.mjs brief ${u.id}\`. You are a fresh-context worker executing exactly this one unit under \`synthesize-spec mode=run\`.`, "",
    "## Contract", `- **Kind / owner / stream / wave:** ${u.kind} / ${u.owner} / ${u.stream} / ${u.wave}`, `- **Write exactly one primary note:** \`${u.output}\``,
    `- **Allocated requirement IDs:** ${disp?.req_family ? `REQ-${disp.req_family}-${disp.req_first} … REQ-${disp.req_family}-${disp.req_last}` : "(coordinator allocates in dispatch.csv before dispatch)"}`,
    `- **Work-in-progress path:** ${disp?.work_path || `docs/planning/work/${u.id}/ (gitignored)`}`];
  if (u.spike) o.push(`- **Spike:** allowed, budget ${u.spike.budget_usd} USD (${u.spike.notes}). Paid legs require Q-24 \`provided: yes\`. Log every paid call in your note's *Proposed register entries* (resource-log rows).`);
  o.push("", "## Questions you must answer", ...u.questions.map((x) => `- ${x}`), "", "## Deliverables", ...u.deliverables.map((x) => `- ${x}`), "", "## Acceptance (unit-specific)", ...u.acceptance.map((x) => `- ${x}`),
    "", "## Prerequisite notes (read the cited anchors, not whole histories)", ...(u.depends_on.length ? u.depends_on.map((d) => `- ${d} — ${byId.get(d).title} → \`${byId.get(d).output}\` (${rows.get(d)?.status ?? "?"})`) : ["- none"]),
    "", "## Decisions in force", ...(u.required_decisions.length ? u.required_decisions.map((d) => `- ${d}: ${q.get(d)?.decision || "(missing)"}`) : ["- none specific; all ⚑ directions in docs/planning/DECISIONS.md apply"]),
    "", "## Outline obligations this unit discharges", ...u.outline_ids.map((x) => `- ${x}: ${trace.get(x)?.text ?? "(missing)"}`));
  if (u.sources_hint?.length) o.push("", "## Starting sources (not exhaustive)", ...u.sources_hint.map((x) => `- ${x}`));
  o.push("", "## Standing rules", "- Follow `docs/research/CONVENTIONS.md`: finding format and evidence classes (§2), code-audit protocol and the A2 pin manifest (§8), spike protocol (§9) and standards pins (§10). Nothing cited that was not read.",
    "- Never cite, name or quote the proprietary prior project; generic lessons only. Read `local-only-docs/` for context only.",
    `- Write only your note, its \`_artifacts/\` sibling, your WIP path${u.spike ? ` and your own \`spikes/${u.id}-<slug>/\` tree` : ""}. Do **not** edit the ledger, registers, units.json, OUTLINE_TRACE or other notes; return proposed entries in your note's final section.`,
    "- Read-only subagent fan-out inside this unit is allowed as you see fit (Q-18 addendum). Pass these standing rules to every subagent and re-read any subagent citation you rely on. Do not start other units.",
    "- If an operator decision is required, stop and report it as a proposed §Q row; do not guess.",
    "- Before returning, run `bash docs/planning/tools/confidentiality-sweep.sh` (must print `clean`) and `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` (0 hits).",
    "- End the note with `## Question coverage`, `## What I did not examine`, `## Open questions`, `## Spec requirements emitted` (only your allocated IDs) and `## Proposed register entries` (sources, findings, observation obligations, resource-log), per CONVENTIONS §6.");
  console.log(o.join("\n"));
}

function ready() {
  const units = loadUnits(); const { rows, q } = parseLedger();
  const r = units.filter((u) => rows.get(u.id)?.status === "open" && u.depends_on.every((d) => rows.get(d)?.status === "done") && u.required_decisions.every((d) => decided(q.get(d))));
  console.log(r.length ? r.map((u) => `${u.id}\t${u.title}`).join("\n") : "(no unit is ready)");
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "check") check();
else if (cmd === "render") render();
else if (cmd === "brief") brief(arg);
else if (cmd === "ready") ready();
else if (cmd === "levels") { const units = loadUnits(); const l = levels(units); const by = {}; for (const u of units) (by[l.get(u.id)] ??= []).push(u.id); for (const k of Object.keys(by).sort((a, b) => a - b)) console.log(`level ${k}: ${by[k].join(" ")}`); }
else { console.log("usage: plan.mjs check | render | brief <ID> | ready | levels"); process.exit(2); }
