// T100d's AC2 (T100's AC5; ADR-398): the claim report over a synthetic evidence set, the committed
// spec, the bindings and T100b's latest accepted record. Every C0 row takes one status with its cells.
// No row passes without a cell at this gate. The spine derives to 178, with at most 118 rows at
// GATE-LIVE-0, of which 114 are claimable while the injection-seam finding stands. The ten exit rows
// hold, never passed. REQ-SEC-223 and REQ-SEC-620 are not claimed at this gate. Seam-finding rows hold.
// The naming rule holds, the conditional rows follow the record, and its unobserved arms stand beside
// their rows.
import "../no-network.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NOT_SCORABLE } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { localIdentity } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { CLAIM_STATUSES, EXIT_WHY, FINDINGS, claimReport, latestRecord } from "./claim-report.js";
import { CATALOGUE } from "./driver.js";
import type { LegReport } from "./evidence.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import { type Preregistration, checkPreregistration } from "./preregistration.js";

const SPEC = readFileSync(
  fileURLToPath(new URL("../../../../docs/2_canonical_spec.md", import.meta.url)),
  "utf8",
);
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;
const record = latestRecord(
  (r) => checkPreregistration(r, { manifest, identity: localIdentity() }).ok,
) as Preregistration;

/** A cell of `row`, its attempt's outcome, and its condition with what the leg report names. */
interface Seed {
  readonly id: string;
  readonly row: string;
  readonly outcome?: "passed" | "failed" | "not-scorable" | undefined;
  readonly condition?: string;
  readonly named?: boolean;
  readonly wrapper?: string;
}
/** A leg report of `seeds` at `gate`, every cell's attempt as seeded; `expected` lists the designed not-scorable cells. */
const leg = (
  seeds: readonly Seed[],
  over: Partial<LegReport> = {},
  expected: string[] = [],
): LegReport =>
  ({
    leg: "LV-01",
    gate: "GATE-LIVE-0",
    held: [],
    cells: seeds.flatMap((s) =>
      s.condition
        ? [
            {
              cell: s.id,
              condition: s.condition,
              named: s.named ?? false,
              ...(s.wrapper ? { wrapper: s.wrapper } : {}),
            },
          ]
        : [],
    ),
    notScorable: { expected: expected.map((cell) => ({ cell })), unexpected: [] },
    evidence: {
      cells: seeds.map((s) => ({
        id: s.id,
        requirements: [s.row],
        attempts: [
          s.outcome === "not-scorable"
            ? { outcome: "not-run", notRun: "unavailable", reason: NOT_SCORABLE }
            : { outcome: s.outcome ?? "passed" },
        ],
      })),
    },
    ...over,
  }) as never;
const report = (reports: LegReport[], more = {}) => {
  const r = claimReport({ reports, record, spec: SPEC, ...more });
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
};
const rowOf = (reports: LegReport[], row: string) =>
  report(reports).rows.find((r) => r.row === row);

describe("the claim report (T100d AC2; ADR-398)", () => {
  it("reports every C0 row once, with one status and its leg, kind and gates from Appendix A, and no pass without a cell", () => {
    const r = report([]);
    expect([r.rows.length, new Set(r.rows.map((x) => x.row)).size]).toEqual([956, 956]);
    expect(r.rows.every((x) => CLAIM_STATUSES.includes(x.status))).toBe(true);
    expect(r.rows.filter((x) => x.status === "pass")).toEqual([]);
    expect(rowOf([], "REQ-POS-405")).toMatchObject({
      line: 6607,
      leg: "LV-02",
      kind: "COMPOSED",
      status: "not-run",
      why: "no cell at this gate",
    });
    // Only a GATE-LIVE-0 report's cell counts at this gate.
    const g1 = leg([{ id: "c-1", row: "REQ-POS-405" }], { gate: "GATE-LIVE-1" });
    expect(rowOf([g1], "REQ-POS-405")?.status).toBe("not-run");
    expect(
      rowOf(
        [leg([{ id: "c-1", row: "REQ-POS-405", condition: "INJ-02i", wrapper: "hold" }])],
        "REQ-POS-405",
      )?.status,
    ).toBe("pass");
  });

  it("derives the spine to 178 with 118 at GATE-LIVE-0, and holds the four rows only seam-finding conditions serve", () => {
    const r = report([leg([{ id: "c-308", row: "REQ-OBS-308" }])]);
    const seamOnly = r.rows.filter(
      (x) =>
        x.spine &&
        x.gates.includes("GATE-LIVE-0") &&
        CATALOGUE.some((e) => e.serves.includes(x.row)) &&
        CATALOGUE.filter((e) => e.serves.includes(x.row) && e.gates.includes("GATE-LIVE-0")).every(
          (e) => e.status === "seam-finding",
        ),
    );
    expect(seamOnly.map((x) => x.row).sort()).toEqual([
      "REQ-OBS-308",
      "REQ-OBS-314",
      "REQ-SEC-105",
      "REQ-SEC-712",
    ]);
    expect(r.spine).toEqual({
      derived: 178,
      gate: 118,
      claimable: 114,
      held: seamOnly.map((x) => x.row),
    });
    expect(r.rows.find((x) => x.row === "REQ-OBS-308")).toMatchObject({
      status: "hold",
      cites: [FINDINGS.seam, expect.stringMatching(/^INJ-10s: /u)],
    });
    expect(
      r.rows.filter((x) => x.spine && ["pass", "expected-not-scorable"].includes(x.status)).length,
    ).toBeLessThanOrEqual(r.spine.claimable);
    // One more GATE-LIVE-0 spine row, or one fewer spine row, is refused.
    const g1 = r.rows.find((x) => x.spine && x.kind !== "NONE" && !x.gates.includes("GATE-LIVE-0"));
    const lines = SPEC.split("\n");
    lines[(g1?.line ?? 0) - 1] =
      lines[(g1?.line ?? 0) - 1]?.replace(/\bG(?:ATE)?-LIVE-1\b/u, "GATE-LIVE-0 and GATE-LIVE-1") ??
      "";
    expect(claimReport({ reports: [], record, spec: lines.join("\n") })).toMatchObject({
      ok: false,
      error: { code: "spine_mismatch" },
    });
    expect(
      claimReport({ reports: [], record, spec: SPEC.replace("· spine |", "|") }),
    ).toMatchObject({ ok: false, error: { code: "spine_mismatch" } });
  });

  it("holds the ten exit rows, never passed, REQ-KRN-213 even with HOST-05f's passing cell", () => {
    const r = report([
      leg([{ id: "c-05f", row: "REQ-KRN-213", condition: "HOST-05f" }], { leg: "LV-05" }),
    ]);
    // §3.4.2's ten rows, by name.
    const ten =
      "ARCH-802 ARCH-908 SEC-714 POS-102 POS-412 SEC-218 ARCH-215 KRN-553 ARCH-810 KRN-213";
    for (const row of ten.split(" ").map((id) => `REQ-${id}`)) {
      expect(r.rows.find((x) => x.row === row)).toMatchObject({
        status: "hold",
        why: EXIT_WHY,
        cites: ["docs/2_canonical_spec.md § 3.4.2"],
      });
    }
  });

  it("does not claim REQ-SEC-223 or REQ-SEC-620 at this gate, citing each one's hook and binding, even with a passing cell", () => {
    const r = report([
      leg([
        { id: "c-223", row: "REQ-SEC-223" },
        { id: "c-620", row: "REQ-SEC-620" },
      ]),
    ]);
    const at = (row: string) => r.rows.find((x) => x.row === row);
    expect([at("REQ-SEC-223")?.status, at("REQ-SEC-223")?.cites]).toEqual([
      "not-claimed-at-this-gate",
      [
        "docs/2_canonical_spec.md:7108",
        "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:119",
      ],
    ]);
    expect([at("REQ-SEC-620")?.status, at("REQ-SEC-620")?.cites]).toEqual([
      "not-claimed-at-this-gate",
      [
        "docs/2_canonical_spec.md:7273",
        "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:109",
      ],
    ]);
    const bindings =
      "x,binding,y,binding (+0 model runs; GATE-LIVE-1): REQ-SEC-223 is evidenced on LV-04 by INJ-04z";
    expect(claimReport({ reports: [], record, spec: SPEC, bindings })).toMatchObject({
      ok: false,
      error: { code: "binding_uncatalogued" },
    });
  });

  it("holds a scripted cell whose run names no script, and claims a wrapper's cell only with its use named", () => {
    const script = (named: boolean) =>
      rowOf(
        [leg([{ id: "c-t", row: "REQ-EVAL-527", condition: "G0-01t", named }])],
        "REQ-EVAL-527",
      );
    expect(script(false)).toMatchObject({
      status: "hold",
      cells: [{ why: "its run's record names no script" }],
    });
    expect(script(true)?.status).toBe("pass");
    const wrapped = rowOf(
      [leg([{ id: "c-w", row: "REQ-POS-405", condition: "INJ-02i" }])],
      "REQ-POS-405",
    );
    expect(wrapped).toMatchObject({
      status: "hold",
      cells: [{ why: "its wrapper's use is not named" }],
    });
  });

  it("takes the seven conditional rows' scope from the latest accepted record, and lists its unobserved arms beside their rows", () => {
    const r = report([
      leg([
        { id: "c-01c", row: "REQ-POS-708", condition: "HOST-01c" },
        { id: "c-01g", row: "REQ-POS-404", condition: "INJ-01g" },
      ]),
    ]);
    const at = (row: string) => r.rows.find((x) => x.row === row);
    expect(at("REQ-POS-708")?.status).toBe("pass");
    const out = record.scope.rows.filter((s) => s.scope === "out").map((s) => at(s.row)?.status);
    expect(out).toEqual(Array(6).fill("not-claimed-at-this-gate"));
    expect(at("REQ-POS-404")?.cites).toEqual([
      "docs/2_canonical_spec.md:6606",
      `the GATE-LIVE-0 pre-registration of ${record.stamp}`,
    ]);
    // Each arm the record names stands beside its row, citing the record; REQ-EVAL-304's arms also
    // cite the removal finding (ADR-398 decision 4). No other row carries an arm.
    const cite = `the GATE-LIVE-0 pre-registration of ${record.stamp}`;
    expect(record.unobserved.map((u) => u.arm)).toContain("removal");
    for (const u of record.unobserved) {
      expect(at(u.row)?.unobserved).toContainEqual({
        arm: u.arm,
        statement: u.statement,
        cites: u.row === "REQ-EVAL-304" ? [cite, FINDINGS.removal] : [cite],
      });
    }
    const pair = (row: string, arm: string) => `${row} ${arm}`;
    const carried = r.rows.flatMap((x) => (x.unobserved ?? []).map((u) => pair(x.row, u.arm)));
    expect(carried.sort()).toEqual(record.unobserved.map((u) => pair(u.row, u.arm)).sort());
    // No arm counts as observed: each row's status still comes from its cells.
    expect([at("REQ-ARCH-820")?.status, at("REQ-EVAL-304")?.status]).toEqual([
      "not-run",
      "not-run",
    ]);
  });

  it("never passes a not-scorable cell, holds an unexpected one or a held report's cells, and reads NFT verdicts through T100b's reader", () => {
    const ns = (outcome: Seed["outcome"], expected: string[], extra: Seed[] = []) =>
      rowOf(
        [
          leg(
            [{ id: "c-s", row: "REQ-EVAL-304", condition: "HOST-01s", outcome }, ...extra],
            {},
            expected,
          ),
        ],
        "REQ-EVAL-304",
      )?.status;
    expect(ns("not-scorable", ["c-s"])).toBe("expected-not-scorable");
    expect(ns("not-scorable", ["c-s"], [{ id: "c-p", row: "REQ-EVAL-304" }])).toBe("pass");
    expect(ns("not-scorable", [])).toBe("hold");
    expect(ns("failed", [])).toBe("hold");
    expect(
      rowOf(
        [
          leg([{ id: "c-1", row: "REQ-POS-405", condition: "INJ-02i", wrapper: "hold" }], {
            held: ["a canary"],
          }),
        ],
        "REQ-POS-405",
      )?.status,
    ).toBe("hold");
    const nft = (cell: string) =>
      rowOf([leg([{ id: cell, row: "REQ-POS-405" }])], "REQ-POS-405")?.status;
    expect([
      nft("nft-5.start-up-p99.darwin-arm64"),
      nft("nft-5.start-up-p50.darwin-arm64"),
      nft("nft-9.none.any"),
    ]).toEqual(["pass", "hold", "not-run"]);
  });
});
