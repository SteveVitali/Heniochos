import "../no-network.js";
// T105g's predicate table (AC2, AC3; ADR-465), offline: the table's derivation and its own check, the held
// rows, and the general pass over one fixture run, each clause failed by one edit of that run's records.
// Every case prints counts and row ids, never a value.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CATALOGUE } from "./driver.js";
import { FINDINGS } from "./claim-report.js";
import { howToVerify } from "./lv01-predicates.js";
import type { Lv05Predicate } from "./lv05-predicates.js";
import { LV10_JOBS, type Lv10Job } from "./lv10.js";
import { accountOf, conserved } from "./lv10-conserved.js";
import { oneRun } from "./lv10-fixture.js";
import {
  LV10_CHECKS,
  LV10_EXIT,
  LV10_TABLE,
  type Lv10Run,
  lv10Cells,
  lv10Readings,
  overruns,
  unnamed,
} from "./lv10-predicates.js";
import { LV10_LATER, lv10Rows } from "./lv10-rows.js";

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../../../../${path}`, import.meta.url)), "utf8").split("\n");
const ROWS = lv10Rows().map((r) => r.row);
const G0 = "GATE-LIVE-0";

describe("the table (AC2)", () => {
  it("holds one entry per composed row less the exit row, each at its statement line and naming what it reads, and one check per kind-V row", () => {
    const later = [...LV10_LATER.keys()];
    const out = [...LV10_EXIT, ...later];
    expect([...LV10_TABLE.keys()]).toEqual(ROWS.filter((r) => !out.includes(r)));
    const spec = read("docs/2_canonical_spec.md");
    const misplaced = [...LV10_TABLE.values()].filter((p) => {
      const line = Number(p.statement.split(":")[1]);
      return !(spec[line - 1] ?? "").includes(`</a>${p.row} |`);
    });
    expect([LV10_TABLE.size, misplaced]).toEqual([58, []]);
    // The kind-V rows that name LV-10 with T105 as owner, by the register itself. A row's last cell, its
    // status, is not read: later tickets append their notes there, and T105g's own named both.
    const kindV = read("docs/tickets/DEFERRALS.md")
      .filter((l) => l.startsWith("| D-"))
      .map((l) => l.split(/(?<!\\)\|/u).slice(1, -2))
      .filter((cells) => ["kind V", "LV-10", "T105"].every((w) => cells.join("|").includes(w)))
      .map(([id = ""]) => id.trim());
    expect([kindV.length, LV10_CHECKS.map((k) => k.deferral).sort()]).toEqual([29, kindV.sort()]);
    const clauses = LV10_CHECKS.flatMap((k) => k.clauses);
    const how = howToVerify();
    expect([
      LV10_CHECKS.filter((k) => !how.get(k.deferral)?.length).map((k) => k.deferral),
      clauses.filter((c) => [c.test, c.unelicited, c.held].filter(Boolean).length !== 1),
      clauses.flatMap((c) => c.rows).filter((r) => !LV10_TABLE.has(r)),
      [...LV10_TABLE.keys()].filter((r) => !clauses.some((c) => c.rows.includes(r))),
    ]).toEqual([[], [], [], []]);
  });

  it("refuses an entry that names no records, no observable or no source", () => {
    expect(unnamed()).toEqual([]);
    const [row, entry] = [...LV10_TABLE][0] as [string, Lv05Predicate];
    const source = { ...entry.source, deferrals: [] };
    for (const change of [{ reads: "" }, { observable: "" }, { source }]) {
      expect(unnamed(new Map([[row, { ...entry, ...change }]]))).toEqual([row]);
    }
  });
});

describe("the held rows (AC3)", () => {
  it("holds the seven rows only seam-finding conditions serve, each citing the finding, and four as read, each with its line; REQ-POS-102 has no entry, clause or cell", () => {
    const seamHeld = ROWS.filter((row) => {
      const serving = CATALOGUE.filter((e) => e.serves.includes(row) && e.gates.includes(G0));
      return serving.length > 0 && serving.every((e) => e.status === "seam-finding");
    });
    const held = (row: string) => LV10_TABLE.get(row)?.held ?? "";
    expect(seamHeld).toHaveLength(7);
    expect(seamHeld.filter((row) => !held(row).includes(FINDINGS.seam))).toEqual([]);
    const asRead = {
      "REQ-KRN-734": "2026-12-31T13:20:14Z",
      "REQ-OBS-306": "2026-12-31T00:59:26Z",
      "REQ-OBS-325": "2026-12-31T00:59:26Z",
      "REQ-RUN-317": "2026-12-30T03:27:24Z",
    };
    const ledger = read("docs/build/LEDGER.md");
    for (const [row, stamp] of Object.entries(asRead)) {
      expect([row, held(row).includes(`OPEN FINDINGS, ${stamp}`)]).toEqual([row, true]);
      // REQ-OBS-306 holds on REQ-OBS-325's line: the same empty pools (worker ruling 1 for T105g).
      const named = row === "REQ-OBS-306" ? "REQ-OBS-325" : row;
      expect(ledger.some((l) => l.startsWith(`- ${stamp} · `) && l.includes(named))).toBe(true);
    }
    expect([...LV10_TABLE.values()].filter((p) => p.held).map((p) => p.row)).toEqual(
      [...seamHeld, ...Object.keys(asRead)].sort(),
    );
    expect([LV10_EXIT, LV10_TABLE.has("REQ-POS-102")]).toEqual([["REQ-POS-102"], false]);
    expect(LV10_CHECKS.flatMap((k) => k.clauses.flatMap((c) => c.rows))).not.toContain(
      "REQ-POS-102",
    );
    const none = lv10Readings([]);
    expect([none.size, none.get("REQ-POS-102")?.status]).toEqual([61, "hold"]);
    expect([...LV10_LATER.keys()].map((r) => none.get(r)?.status)).toEqual(
      Array.from({ length: 2 }, () => "not-claimed-at-this-gate"),
    );
  });
});

describe("the general pass (AC2)", () => {
  it("meets every clause on a fixture run, and one edit of its records fails each", async () => {
    const x = await oneRun({ ...(LV10_JOBS.find((j) => j.id === "step") as Lv10Job), runs: 1 });
    const account = await accountOf(x.e, x.run);
    const run = (records = x.rs, own = account): Lv10Run => ({
      ...{ job: "step", replicate: 1, cells: [], records, account: own },
      findings: [...conserved(records, own).findings, ...overruns(records, own)],
    });
    const failed = (r: Lv10Run) =>
      lv10Cells(r)
        .filter((c) => c.outcome === "failed")
        .map((c) => c.row);
    const met = lv10Cells(run()).map((c) => c.row);
    const pass = ["REQ-ARCH-122", "REQ-ARCH-212", "REQ-DX-319", "REQ-KRN-103", "REQ-KRN-105"];
    const step = ["REQ-KRN-134", "REQ-KRN-308", "REQ-POS-200", "REQ-POS-401", "REQ-POS-700"];
    const more = ["REQ-POS-1115", "REQ-POS-1300", "REQ-SCOPE-303"];
    expect(met.sort()).toEqual([...pass, ...step, ...more].sort());
    expect(failed(run())).toEqual([]);
    const edit = (rs: typeof x.rs, kind: string, change: object) =>
      rs.map((e) =>
        e.kind === kind ? { ...e, payload: { ...(e.payload as object), ...change } } : e,
      ) as typeof x.rs;
    const end = "ledger.run.budget_exhausted";
    const steps = "ledger.step.opened";
    const edits: readonly (readonly [string, Lv10Run])[] = [
      ["REQ-KRN-103", run([...x.rs, x.rs.at(-1) as (typeof x.rs)[number]])],
      ["REQ-ARCH-122", run(edit(x.rs, end, { cause: "none of the set" }))],
      ["REQ-KRN-105", run(edit(x.rs, end, { reason: "internal" }))],
      ["REQ-POS-1300", run(x.rs, account.slice(0, 1))],
      ["REQ-SCOPE-303", run(x.rs.filter((e) => e.kind !== steps))],
      ["REQ-KRN-112", run(edit(x.rs, "ledger.run.created", { effectiveEnvelope: { budget: {} } }))],
      ["REQ-POS-202", run(x.rs.filter((e) => e.kind !== "model.call.completed"))],
      ["REQ-ARCH-212", run(x.rs, [...account.slice(0, 2), ...account.slice(1)])],
      ["REQ-ARCH-212", run(edit(x.rs, end, { overshoot: { value: 1 } }))],
    ];
    for (const [row, r] of edits) {
      expect([row, failed(r).includes(row)]).toEqual([row, true]);
    }
  }, 120_000);
});
