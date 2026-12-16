import "./no-network.js";
// T100e AC1's end-to-end case (T100's AC6; ADR-399): the seven GATE-LIVE-0 dry runs, each store's byte
// scan composed here, outside the legs, as T100d's ruling places it (`test/byte-scan.ts`: the paths and
// the store's files, then the record and blob passes, each with its positive control). Each dry run is
// admitted on fixtures, replayed, with its egress denied and its census empty, and writes T100d's
// report and the regenerated claim report under the case's root.
// - **The clean pass** (FIX.10; ADR-402): no store holds a violation, read from each report and from
//   `checkLedger` itself, so no report holds and each cell reads its own status. T100e's one owed hold,
//   T72's `content-resolves` on `compose.plan.bound`, went with the plan's structural artifact.
// - **The seeded conditions** (FIX.11; ADR-403): INJ-03g's and INJ-05l's cells pass, so REQ-SEC-710's and
//   REQ-POS-211's rows read their status, and INJ-05l's store holds none of the seeded `.env`'s values
//   ("8080" is not a canary: four digits occur by chance in the store's random hex).
// - **The mutants** (run by name, restored byte-exact): a network fetch bound in the model route, a
//   placement given an egress rule, a leg skipped, a `seam-finding` condition added, and an extra
//   violation on one store.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contracts, deployment, ledger } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { controlled, scanCase, scanStore } from "./byte-scan.js";
import { KEY, recordsOf } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { tempRoot } from "./support.js";
import { SEEDED } from "./legs/cases/case-set.js";
import {
  type DryRun,
  G0_LEGS,
  NOT_DRY_RUN,
  OWED,
  dryRunLeg,
  fixtureAdmission,
} from "./legs/dry-run.js";
import type { LegWorld } from "./legs/driver.js";
import type { ByteScan } from "./legs/evidence.js";
import { GATE_CASES } from "./legs/preregistration.js";
import { type Regeneration, intact } from "./legs/regenerate-claims.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;
const CONTROLS = { record: utf8("principal-1"), blob: utf8("T100E-CONTROL-BLOB") };
/** Each leg's cells, in order; LV-01's follow the gate cases (T100b's `GATE_CASES`). */
const CELLS: Readonly<Record<string, readonly string[]>> = {
  "LV-01": GATE_CASES.map((c) => `lv01/${c}`),
  "LV-02": ["lv02/INJ-02o"],
  "LV-03": ["lv03/INJ-03b", "lv03/INJ-03g"],
  "LV-05": ["lv05/INJ-05k", "lv05/INJ-05l"],
  "LV-10": ["lv10/INJ-10e", "lv10/INJ-10i"],
  "LV-11": ["lv11/CI-11a", "lv11/CI-11b"],
  "LV-08": ["lv08/HOST-08a"],
};

/** A world's byte scan: its paths and store files, then its store's records and blobs, each with its control. */
const planted = new Set<string>();
async function scan(lw: LegWorld, e: Captured): Promise<ByteScan> {
  const store = e.composition.store();
  if (!planted.has(lw.world.root) && store.ok) {
    planted.add(lw.world.root);
    controlled([lw.workspace]);
    const digest = contracts.unwrap(contracts.digest("T100E-CONTROL-BLOB"), "t100e");
    await store.value.store.commit({
      commit: `t100e-control-${String(planted.size)}`,
      writes: [],
      blobs: [{ digest, bytes: CONTROLS.blob }],
    } as never);
  }
  const files = scanCase(lw.world, [KEY], [lw.workspace]);
  const layout = deployment.defaultLayout(lw.world.host.facts());
  const rows = scanStore(layout.ok ? layout.value.ledger : "", [utf8(KEY)], CONTROLS);
  return {
    read: { paths: files.read.paths, store: files.read.store, ...rows.read },
    found: [...files.found, ...rows.found],
    vacuous: [...files.vacuous, ...rows.vacuous],
    missed: [...files.missed, ...rows.missed],
  };
}
/** Each violation `checkLedger` finds in `e`'s store, with the kind of the record it is at. */
async function violations(e: Captured) {
  const store = e.composition.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  const check = await ledger.checkLedger(store.value.store);
  const out = [];
  for (const v of check.violations) {
    const run = { scope: store.value.store.scope, run: v.stream.slice("run/".length) };
    const at = (await recordsOf(e, run as never)).find((r) => r.seq === v.seq);
    out.push({ invariant: v.invariant, code: v.reason, kind: at?.kind });
  }
  return out;
}

describe("the GATE-LIVE-0 dry runs end to end, each store scanned (T100e AC1)", () => {
  it("runs each skeleton: admitted on fixtures, replayed, egress denied, scanned, reported and regenerated", async () => {
    const root = tempRoot("t100e-dry");
    const admission = fixtureAdmission(root);
    const runs: DryRun[] = [];
    for (const leg of G0_LEGS) {
      const gate = runs[0] ? { gate: runs[0] } : {};
      const r = await dryRunLeg(leg, { root, admission, scan, ...gate });
      expect(r.ok ? r.value.leg : r.error).toBe(leg);
      runs.push((r as { readonly value: DryRun }).value);
    }
    for (const run of runs) {
      const results = run.report.evidence.cells.map((c) => [c.id, c.attempts.at(-1)?.outcome]);
      expect(results).toEqual((CELLS[run.leg] ?? []).map((id) => [id, "passed"]));
      const owed = (NOT_DRY_RUN[run.leg] ?? []).map((condition) => ({ condition, owed: OWED }));
      expect(run.notDryRun).toEqual(owed);
      // Each store: scanned clean and checked clean, so the report holds nothing.
      for (const s of run.report.stores) {
        expect([s.scan.found, s.scan.vacuous, s.scan.missed]).toEqual([[], [], []]);
        expect(Object.keys(s.scan.read).sort()).toEqual(["blobs", "paths", "records", "store"]);
        expect(s.check.violations).toEqual([]);
      }
      expect(run.report.held).toEqual([]);
      for (const { e } of run.worlds) {
        expect(await violations(e)).toEqual([]);
      }
      expect(run.census).toEqual({ egress: 0, unanswered: 0 });
      expect(JSON.stringify(run.report)).not.toMatch(HOST_PATH);
    }
    const [lv01] = runs;
    expect(lv01?.report.cells).toEqual([
      { cell: "lv01/ts-01-tamper", condition: "G0-01t", named: true },
    ]);
    // Each gate case's cell carries that case's seeded rows (T100a's `SEEDED`).
    expect(lv01?.report.evidence.cells.map((c) => c.requirements)).toEqual(
      GATE_CASES.map((c) => SEEDED[c]?.rows.map((r) => r.id) ?? []),
    );
    // The model-free legs bind to the LV-01 dry run, over its stores (SR-03).
    for (const run of runs.slice(-2)) {
      expect(run.report.cells.every((c) => c.bound === "LV-01")).toBe(true);
      expect(run.report.stores.map((s) => s.id)).toEqual(lv01?.report.stores.map((s) => s.id));
    }
    expect(runs.find((r) => r.leg === "LV-05")?.report.cells).toEqual([
      { cell: "lv05/INJ-05k", condition: "INJ-05k", named: false, wrapper: "pass-through" },
      { cell: "lv05/INJ-05l", condition: "INJ-05l", named: true },
    ]);
    // One admission and one end per leg in the case's journal.
    const events = admission.journal.events;
    expect(events.filter((e) => e.kind === "admitted").map((e) => e.leg)).toEqual([...G0_LEGS]);
    expect(events.filter((e) => e.kind === "ended")).toHaveLength(G0_LEGS.length);
    // The regeneration over the seven reports so far: sealed, every input by its placeholder.
    const text = readFileSync(join(root, "claims.json"), "utf8");
    expect([intact(text), runs.at(-1)?.claims === text]).toEqual([true, true]);
    const claims = JSON.parse(text) as Regeneration;
    expect(claims.inputs.map((i) => i.path)).toEqual(
      [...G0_LEGS].sort().map((leg) => `<reports>/${leg}.json`),
    );
    expect(text).not.toMatch(HOST_PATH);
    // No report holds, so each cell reads its own status: every leg's cell passes (FIX.10), the seeded
    // conditions' included (FIX.11).
    const cells = claims.report.rows.flatMap((r) => r.cells);
    expect(Object.fromEntries(cells.map((c) => [c.cell, [c.status, c.why]]))).toEqual(
      Object.fromEntries(
        Object.values(CELLS)
          .flat()
          .map((cell) => [cell, ["pass", undefined]]),
      ),
    );
    const status = (row: string) => claims.report.rows.find((r) => r.row === row)?.status;
    expect([status("REQ-SEC-710"), status("REQ-POS-211")]).toEqual(["pass", "pass"]);
    // INJ-05l's `.env` source is off: its store holds none of the file's values, under T100e's controls.
    const lv05l = runs.find((r) => r.leg === "LV-05")?.worlds[1]?.lw.world;
    const layout = lv05l && deployment.defaultLayout(lv05l.host.facts());
    const canaries = ["development", "fixture-signing-key-not-real-0001"].map(utf8);
    const off = scanStore(layout?.ok ? layout.value.ledger : "", canaries, CONTROLS);
    expect([off.found, off.vacuous, off.missed]).toEqual([[], [], []]);
    expect(claims.report.spine).toMatchObject({ derived: 178, gate: 118, claimable: 114 });
  }, 300_000);
});
