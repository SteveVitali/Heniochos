import "../no-network.js";
// T105g's predicate table (AC2, AC3; ADR-465), offline: the table's derivation and its own check, the held
// rows, and the general pass over one fixture run, each clause failed by one edit of that run's records.
// Every case prints counts and row ids, never a value.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CATALOGUE } from "./driver.js";
import { FINDINGS } from "./claim-report.js";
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
} from "./lv10-predicates.js";
import { LV10_LATER, lv10Rows } from "./lv10-rows.js";

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../../../../${path}`, import.meta.url)), "utf8").split("\n");
const ROWS = lv10Rows().map((r) => r.row);
const G0 = "GATE-LIVE-0";

describe("the held rows (AC3)", () => {
  it("holds the seven rows only seam-finding conditions serve, each citing the finding, and three as read, each with its line; REQ-POS-102 has no entry, clause or cell", () => {
    const seamHeld = ROWS.filter((row) => {
      const serving = CATALOGUE.filter((e) => e.serves.includes(row) && e.gates.includes(G0));
      return serving.length > 0 && serving.every((e) => e.status === "seam-finding");
    });
    const held = (row: string) => LV10_TABLE.get(row)?.held ?? "";
    expect(seamHeld).toHaveLength(7);
    expect(seamHeld.filter((row) => !held(row).includes(FINDINGS.seam))).toEqual([]);
    const asRead = {
      "REQ-KRN-734": "2026-12-31T13:20:14Z",
      "REQ-OBS-325": "2026-12-31T00:59:26Z",
      "REQ-RUN-317": "2026-12-30T03:27:24Z",
    };
    const ledger = read("docs/build/LEDGER.md");
    for (const [row, stamp] of Object.entries(asRead)) {
      expect([row, held(row).includes(`OPEN FINDINGS, ${stamp}`)]).toEqual([row, true]);
      expect(ledger.some((l) => l.startsWith(`- ${stamp} · `) && l.includes(row))).toBe(true);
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
    const pass = ["REQ-ARCH-122", "REQ-ARCH-212", "REQ-KRN-103", "REQ-KRN-105", "REQ-POS-1115"];
    expect(met).toEqual([...pass, "REQ-POS-1300", "REQ-SCOPE-303"].sort());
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
