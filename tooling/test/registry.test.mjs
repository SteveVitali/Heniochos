// AC4 (REQ-ARCH-121, REQ-ARCH-109; SD-029, SD-030, SD-177; ADR-036 to ADR-038): the contract
// registry and glossary are generated from the adopted sources only, every entry traces to its
// source row, and the drift gate fails when a committed module differs from a regeneration.
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, parseCsv, parseCsvRecords, run } from "../lib/common.mjs";
import {
  KIND_FIELDS,
  OUTPUTS,
  SOURCES,
  buildGlossary,
  buildRegistry,
  checkRegistryDrift,
  noteId,
} from "../registry/generate.mjs";
import { copyFromRepo, tempDir } from "./helpers.mjs";

const GENERATOR = join(REPO_ROOT, "tooling/registry/generate.mjs");
const text = (path) => readFileSync(join(REPO_ROOT, path), "utf8");
const csv = (path) => parseCsv(text(path));
/** The text of the line a `<path>:<line>` locator names. */
const at = (locator) => {
  const i = locator.lastIndexOf(":");
  return text(locator.slice(0, i)).split("\n")[Number(locator.slice(i + 1)) - 1];
};
const r = buildRegistry();
const g = buildGlossary();

describe("the registry drift gate", () => {
  it("passes: the committed modules equal a regeneration from the adopted sources", () => {
    expect(checkRegistryDrift(REPO_ROOT)).toEqual([]);
  });

  it("fails on a hand edit, a missing module and an edited source row; --write restores them byte for byte", () => {
    const bodies = [
      ...new Set(
        r.kinds.flatMap((k) =>
          k.sources
            .filter((x) => x.startsWith("packages/"))
            .map((x) => x.slice(0, x.lastIndexOf(":"))),
        ),
      ),
    ];
    const root = copyFromRepo(
      tempDir(),
      ...Object.values(SOURCES),
      ...Object.values(OUTPUTS),
      KIND_FIELDS,
      ...bodies,
    );
    expect(checkRegistryDrift(root)).toEqual([]);
    writeFileSync(
      join(root, OUTPUTS.registry),
      readFileSync(join(root, OUTPUTS.registry), "utf8").replace(
        '"kind":"ledger.run.created"',
        '"kind":"ledger.run.made"',
      ),
    );
    rmSync(join(root, OUTPUTS.glossary));
    expect(checkRegistryDrift(root).map((f) => [f.code, f.path])).toEqual([
      ["generated-file-drift", OUTPUTS.registry],
      ["generated-file-missing", OUTPUTS.glossary],
    ]);
    expect(run(process.execPath, [GENERATOR, "--root", root, "--write"]).status).toBe(0);
    for (const p of Object.values(OUTPUTS)) {
      expect(readFileSync(join(root, p), "utf8")).toBe(text(p));
    }
    appendFileSync(
      join(root, SOURCES.values),
      "run.terminal@1,exploded,docs/design/K1_loop_control_envelope.md:947–1009,rule,anchor\n",
    );
    const after = run(process.execPath, [GENERATOR, "--root", root, "--json"]);
    expect(after.status).toBe(1);
    expect(JSON.parse(after.stdout).findings).toEqual([
      {
        rule: "SD-029",
        code: "generated-file-drift",
        path: OUTPUTS.registry,
        line: null,
        column: null,
      },
    ]);
  });
});

describe("every generated entry traces to its source row", () => {
  it("kinds: the CSV record that starts at each cited line, or the D.3 bullet spelling it", () => {
    const traces = (k, s) => {
      if (s.startsWith(SOURCES.spec)) {
        return at(s).includes(`\`${k.kind}\``);
      }
      if (s.startsWith(`${KIND_FIELDS}:`)) {
        return at(s).includes(`"kind": "${k.kind}"`);
      }
      // A body schema of the kind, or (T56a) the capability kinds its structural positions were checked against.
      if (s.startsWith("packages/")) {
        return ((id) =>
          id.startsWith(
            `${JSON.parse(text(KIND_FIELDS)).kinds.find((e) => e.kind === k.kind).body}@`,
          ) ||
          (k.structuralPositions !== undefined && id === "heniochos/capability-kind@1"))(
          JSON.parse(text(s.slice(0, s.lastIndexOf(":")))).$id,
        );
      }
      return at(s).startsWith(`${k.kind},`);
    };
    for (const k of r.kinds) {
      for (const s of k.sources) {
        expect(traces(k, s), s).toBe(true);
      }
    }
    for (const m of r.migrations) {
      expect(at(m.sources[0]).startsWith(`${m.spelling},${m.classification},`)).toBe(true);
    }
    for (const v of r.values) {
      expect(at(v.sources[0]).startsWith(`${v.domain},${v.value},`)).toBe(true);
    }
    for (const e of r.entries) {
      expect(
        at(e.sources[0]).startsWith(`${e.name},`) ||
          at(e.sources[0]).startsWith(`principal-action@X1,${e.name},`) ||
          at(e.sources[0]).includes(`\`${e.name}\``),
      ).toBe(true);
    }
    for (const t of g.terms) {
      expect(at(t.sources[0]).startsWith(`| **${t.term}** |`)).toBe(true);
    }
    for (const f of g.forms) {
      for (const s of f.sources) {
        expect(at(s).replace(/\*/g, "")).toContain(f.form);
      }
    }
  });

  it("kinds are exactly X1's registry, X1r1's census and the five D.3 spellings, the census row winning", () => {
    const legacy = csv(SOURCES.events);
    const canonical = csv(SOURCES.canonical);
    const names = new Set([...legacy, ...canonical].map((x) => x.name));
    const d3 = [
      "ledger.store.created",
      "ledger.store.restored",
      "ledger.maintenance.fence_taken",
      "ledger.maintenance.fence_released",
      "ledger.migration.step_applied",
    ];
    expect(r.kinds.map((k) => k.kind).sort()).toEqual([...names, ...d3].sort());
    for (const d of d3) {
      expect(names.has(d), d).toBe(false);
      expect(r.kinds.filter((k) => k.kind === d)).toHaveLength(1);
    }
    // The census row wins, but for an owner the build-side input states (ADR-105): only where the census's
    // owner names no part (as `accounting/guard`), and only as a part id (T36).
    const owners = new Map(
      JSON.parse(text("tooling/registry/kind-fields.json"))
        .kinds.filter((e) => e.owner)
        .map((e) => [e.kind, e.owner]),
    );
    for (const row of canonical) {
      const k = r.kinds.find((x) => x.kind === row.name);
      const stated = owners.get(row.name);
      if (stated) {
        expect(
          [r.partIds.includes(row.semantic_owner), r.partIds.includes(stated)],
          row.name,
        ).toEqual([false, true]);
      }
      expect([k.owner, k.category, k.status]).toEqual([
        stated ?? row.semantic_owner,
        row.category,
        row.status,
      ]);
    }
    const byKind = (n) => r.kinds.find((k) => k.kind === n);
    expect([byKind("model.call.delta").durability, byKind("model.call.delta").streams]).toEqual([
      "ephemeral",
      [],
    ]);
    expect([
      byKind("sandbox.exec.completed").durability,
      byKind("sandbox.exec.completed").streams,
    ]).toEqual(["unknown", []]);
    expect(byKind("evals.reproduction.planned").streams).toEqual(["run"]);
    expect(byKind("ledger.store.created").streams).toBe("unknown");
  });

  it("a kind's six owner-stated fields are all stated or all unknown, and stated exactly when the build-side input names it", () => {
    // Invariant over the living table (BM-TEST-01): which kinds are stated is derived from the input, never pinned.
    const input = "tooling/registry/kind-fields.json";
    const stated = new Set(
      existsSync(join(REPO_ROOT, input)) ? JSON.parse(text(input)).kinds.map((e) => e.kind) : [],
    );
    const fields = ["versions", "retention", "contentSlots", "maxBodyBytes", "tier", "intent"];
    for (const k of r.kinds) {
      expect(
        fields.map((f) => k[f] === "unknown"),
        k.kind,
      ).toEqual(fields.map(() => !stated.has(k.kind)));
    }
  });

  it("values: every reserved-values row and the amendment's 18 rows, each with its source qualification", () => {
    expect(r.values).toHaveLength(csv(SOURCES.values).length + csv(SOURCES.amendment).length);
    const amendment = parseCsvRecords(text(SOURCES.amendment));
    expect(amendment).toHaveLength(18);
    for (const { line, row } of amendment) {
      const v = r.values.find((x) => x.sources[0] === `${SOURCES.amendment}:${line}`);
      expect([v.domain, v.value, v.source, v.qualifier, v.role]).toEqual([
        "outcome.not-scorable-reason@1",
        row.value,
        row.source,
        noteId(row.source),
        "reason",
      ]);
    }
    expect(
      r.values
        .filter((v) => v.value === "verifier_timeout")
        .map((v) => v.qualifier)
        .sort(),
    ).toEqual(["E3", "K6"]);
  });

  it("glossary: D.1's 50 rows are its terms and four rule rows, beside A3 §7.2's forms and §7.4's rejected ones", () => {
    const fromSpec = g.forms.filter((f) => f.sources[0].startsWith(SOURCES.spec));
    expect(g.terms.length + fromSpec.length).toBe(50);
    expect(fromSpec.map((f) => f.form)).toEqual([
      "meta-harness",
      "orchestration / orchestrator",
      "thread",
      "arm",
    ]);
    expect(
      g.forms.filter((f) => f.sources.some((s) => /A3_ontology_seed\.md:6[0-2][0-9]$/.test(s))),
    ).toHaveLength(20);
    expect(g.forms.filter((f) => /^(Rejected|Not adopted)/.test(f.rule)).length).toBe(7);
    expect(new Set(g.terms.map((t) => t.term)).size).toBe(g.terms.length);
  });
});
