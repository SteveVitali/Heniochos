import "../no-network.js";
// T101c's AC1 to AC4, and AC6's binding (ADR-412): LV-01's HOST cells over one fixture job through
// `perJobCells`, on T44's recorded exchanges with egress denied and the fixture key. The job's scan and
// census are stubs here; T101b's real ones run over all three jobs in `test/lv01-scan.test.ts` (AC9).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { KEY } from "../composed-world.js";
import { type ByteScan, storeId } from "./evidence.js";
import { HAIKU_PRICE } from "./haiku.js";
import { type Lv01Job, eventsOf, runLv01Job } from "./lv01.js";
import { fixtureDeps } from "./lv01-fixture-support.js";
import {
  HOST_KEY,
  NO_C0_PATH,
  REFUSED,
  covered,
  host01t,
  hostKey,
  hostRows,
  perJobCells,
} from "./lv01-host-job.js";

const CLEAN: ByteScan = {
  read: { paths: 1, store: 1, records: 1, blobs: 1 },
  found: [],
  vacuous: [],
  missed: [],
};
const SCANS = { scan: () => CLEAN, census: () => ({ ...CLEAN, read: { census: 1 } }), hosts: [] };
const BUILD = {
  artifact: `sha256:${"a".repeat(64)}`,
  sourceSha: "0".repeat(40),
  helper: `sha256:${"b".repeat(64)}`,
};
/** Every file under `dir` holding `text`'s bytes, by path below `dir`. */
const holding = (dir: string, text: string) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => {
    try {
      return readFileSync(join(dir, f)).includes(Buffer.from(text));
    } catch {
      return false; // A directory or a socket holds no bytes of its own.
    }
  });

describe("LV-01's HOST cells that ride each job (T101c)", () => {
  it("runs HOST-01h, -01i, -01j and -01t over one job's store, bound to its build, and re-checks it", async () => {
    const job: Lv01Job = { case: "ts-07-large-output", runs: 1, kind: "full" };
    const f = fixtureDeps(job);
    const result = await runLv01Job(job, f.deps).result;
    const [sent, input] = [f.sent.length, { build: BUILD, scans: SCANS }];
    // Refused before any composition: STOP-PAID not restored, and a gate run of another store.
    const refusal = async (o: object) => {
      const r = await perJobCells(result, f.deps, { ...input, ...o });
      return r.ok ? "ran" : `${r.error.code} ${(r.error.path ?? []).join(".")}`;
    };
    expect(await refusal({})).toBe("forbidden STOP-PAID");
    writeFileSync(f.deps.admission.stopPaid, "restored\n");
    const gateRun = {
      leg: "LV-01",
      gate: "GATE-LIVE-0",
      artifact: BUILD.artifact,
      stores: ["d/t/other@0"],
    };
    expect(await refusal({ gateRun })).toBe("host_unbound gateRun");
    // AC4 on the fixture clock: a copy valid from the retrieval reads no_price_record, never priced.
    const e = result.engine as NonNullable<typeof result.engine>;
    const records = new Map(
      [...result.runs.values()].map((r) => [r, [] as contracts.EventEnvelope[]]),
    );
    for (const r of records.keys()) {
      records.set(r, await eventsOf(e, r));
    }
    const late = { validFrom: HAIKU_PRICE.validFrom, validUntil: "2026-12-22T18:07:11Z" };
    expect((await host01t(e, records, f.deps.model, late)).why).toEqual([
      "a call read unpriced/no_price_record",
    ]);

    const own = storeId(contracts.unwrap(e.composition.store(), "t101c").store);
    const made = contracts.unwrap(await perJobCells(result, f.deps, input), "t101c");
    const read = (c: {
      condition: string;
      attempt?: string;
      outcome: string;
      rows: readonly string[];
    }) => [c.condition, c.attempt ?? null, c.outcome, c.rows];
    expect(made.cells.map(read)).toEqual([
      ["HOST-01h", null, "observed", ["REQ-DX-141", "REQ-KRN-108", "REQ-KRN-206"]],
      ["HOST-01i", "children", "observed", ["REQ-KRN-111"]],
      ["HOST-01i", "envelope", "not-scorable", ["REQ-DX-140"]],
      ["HOST-01i", "store", "not-scorable", ["REQ-ARCH-902"]],
      ["HOST-01i", "capability", "not-scorable", ["REQ-KRN-328"]],
      ["HOST-01j", null, "observed", ["REQ-KRN-206", "REQ-KRN-402"]],
    ]);
    expect(made.cells.filter((c) => c.outcome !== "not-scorable").map((c) => c.why)).toEqual([
      [],
      [],
      [],
    ]);
    expect(made.cells.find((c) => c.attempt === "capability")?.why).toEqual([
      NO_C0_PATH.capability[1],
      "checkNeeds: capability_unsupported",
    ]);
    expect(made.scope.map(read)).toEqual([["HOST-01t", null, "observed", []]]);
    expect(made.cells.find((c) => c.condition === "HOST-01j")?.runs).toHaveLength(3);
    // No HOST request leaves: each reaches the in-process transport, none the job's; the HOST key alone.
    expect([made.sent > 0, f.sent.length - sent, made.imported]).toEqual([
      true,
      0,
      [HOST_KEY, HOST_KEY],
    ]);
    expect([hostKey() === KEY, holding(f.w.root, hostKey())]).toEqual([false, []]);
    // T101b's per-job checks again, over the same store read through the last HOST composition.
    const census = { ...CLEAN, read: { ...CLEAN.read, census: 1 } };
    expect(made.checks).toMatchObject({ violations: [], destinations: [], scan: census });
    const store = made.checks.store;
    expect([store && storeId(store), made.result.engine === e]).toEqual([own, false]);
  }, 120_000);

  it("varies each covered input, refuses each bad definition, and keeps HOST-only COMPOSED rows off", () => {
    expect(Object.keys(covered({}))).toEqual([
      "adapter",
      "config",
      "envelope",
      "policy",
      "sandbox",
      "workspace",
      "profile",
    ]);
    expect(Object.keys(REFUSED)).toEqual([
      "ordering_cycle",
      "requires_missing",
      "duplicate_instance",
    ]);
    // Ruling 3 for T101, point 2: these COMPOSED rows never pass on a HOST cell alone.
    const served = ["HOST-01h", "HOST-01i", "HOST-01j", "HOST-01t"];
    const kept = served.flatMap((c) => hostRows(c));
    expect(
      [
        "REQ-KRN-203",
        "REQ-DX-140",
        "REQ-ARCH-902",
        "REQ-KRN-328",
        "REQ-DX-151",
        "REQ-KRN-307",
      ].filter((r) => kept.includes(r)),
    ).toEqual([]);
    expect(Object.values(NO_C0_PATH).map(([row]) => row)).toEqual([
      "REQ-DX-140",
      "REQ-ARCH-902",
      "REQ-KRN-328",
    ]);
  });
});
