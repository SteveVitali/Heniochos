// T17 AC3, AC4 and AC5's retention and export (REQ-PLAT-402, REQ-PLAT-416, REQ-PLAT-424): no fold
// promotes a non-pass and the four stay distinct; a safety failure cannot be quarantined; a
// quarantine needs its dates; reruns keep the original and spend an explicit budget; retention
// stops at a declared cap and export emits only authorized-safe artifacts.
import { fakeCredential } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import {
  type EvidenceCell,
  NOT_SCORABLE,
  type QuarantineRecord,
  type RedactedCommand,
  type RetainedArtifact,
  SAFETY_FAILURES,
  cellStatus,
  commandArtifact,
  exportArtifacts,
  foldReport,
  quarantineCell,
  rerunCell,
  retain,
  safetyFailure,
  validateReport,
} from "../src/index.js";
import { attempt, cell, d, lcg, notRun, report } from "./support/cells.js";

const KINDS = {
  failed: () => attempt({ outcome: "failed" }),
  blocked: () => notRun("blocked"),
  unavailable: () => notRun("unavailable"),
  skipped: () => notRun("skipped"),
} as const;
type Kind = keyof typeof KINDS;

describe("the fold never promotes a non-pass (AC3; REQ-PLAT-402)", () => {
  it("over every kind, any number of passes and any position, never yields passed and keeps the kind distinct", () => {
    const rand = lcg(17);
    for (const kind of Object.keys(KINDS) as Kind[]) {
      for (let trial = 0; trial < 200; trial++) {
        const passes = Math.floor((rand.next().value as number) * 30);
        const at = Math.floor((rand.next().value as number) * (passes + 1));
        const cells: EvidenceCell[] = Array.from({ length: passes }, (_, i) => cell(`p${i}`));
        cells.splice(at, 0, cell("odd", { attempts: [KINDS[kind]()] }));
        const r = report(cells);
        expect(validateReport(r).ok).toBe(true);
        const fold = foldReport(r);
        expect(fold.status).toBe(kind);
        expect(fold.counts).toEqual({
          passed: passes,
          failed: 0,
          blocked: 0,
          unavailable: 0,
          skipped: 0,
          [kind]: 1,
        });
        expect(fold.nonPasses).toEqual([{ cell: "odd", status: kind, quarantined: false }]);
      }
    }
  });

  it("keeps all four apart in one report, and folds an empty report to skipped, never passed", () => {
    const fold = foldReport(
      report([
        cell("p"),
        ...(Object.keys(KINDS) as Kind[]).map((k) => cell(k, { attempts: [KINDS[k]()] })),
      ]),
    );
    expect(fold.status).toBe("failed");
    expect(fold.counts).toEqual({ passed: 1, failed: 1, blocked: 1, unavailable: 1, skipped: 1 });
    expect(fold.nonPasses.map((n) => n.status)).toEqual([
      "failed",
      "blocked",
      "unavailable",
      "skipped",
    ]);
    expect(foldReport(report([])).status).toBe("skipped");
  });

  it("counts a not-scorable cell apart, as missing data: never passed and never failed", () => {
    const missing = cell("ns", { attempts: [notRun("unavailable", { reason: NOT_SCORABLE })] });
    const fold = foldReport(report([cell("p"), missing]));
    expect([fold.status, fold.counts.failed, fold.notScorable]).toEqual(["unavailable", 0, ["ns"]]);
    expect(
      validateReport(
        report([cell("ns", { attempts: [notRun("blocked", { reason: NOT_SCORABLE })] })]),
      ).ok,
    ).toBe(false);
    expect(
      validateReport(
        report([cell("ns", { attempts: [attempt({ outcome: "failed", reason: NOT_SCORABLE })] })]),
      ).ok,
    ).toBe(false);
  });

  it("keeps a failed attempt's verdict after a passing rerun; a resumed not-run attempt may pass", () => {
    expect(
      cellStatus(
        cell("c", {
          attempts: [attempt({ outcome: "failed" }), attempt({ attempt: 2, rerunOf: 1 })],
        }),
      ),
    ).toBe("failed");
    expect(
      cellStatus(
        cell("c", { attempts: [notRun("unavailable"), attempt({ attempt: 2, rerunOf: 1 })] }),
      ),
    ).toBe("passed");
  });
});

const flake = {
  owner: "ci-maintainer",
  symptom: "intermittent port conflict",
  failures: 2,
  runs: 10,
  tracking: "flake-0001",
  resolution: "isolate the port",
};
const record = (over: Partial<QuarantineRecord> = {}): QuarantineRecord => ({
  cell: "flaky",
  flake,
  quarantinedAt: "2026-11-13T00:00:00Z",
  expiresAt: "2026-11-20T00:00:00Z",
  ...over,
});
const AT = "2026-11-14T00:00:00Z";
const flaky = cell("flaky", { mode: "real-provider", attempts: [attempt({ outcome: "failed" })] });

describe("quarantine, flakes and safety failures (AC4; REQ-PLAT-416)", () => {
  it("quarantines a failed real-mode cell with a complete, dated record, out of required acceptance only", () => {
    expect(quarantineCell(flaky, record(), AT)).toEqual({ ok: true, value: record() });
    const fold = foldReport(report([cell("p"), flaky]), { quarantines: [record()], at: AT });
    expect(fold.status).toBe("passed");
    expect(fold.counts.failed).toBe(1);
    expect(fold.nonPasses).toEqual([{ cell: "flaky", status: "failed", quarantined: true }]);
  });

  it("refuses every safety failure with a typed reason, and the fold keeps it required", () => {
    for (const safety of SAFETY_FAILURES) {
      const c = cell("flaky", {
        mode: "real-local",
        safety,
        attempts: [attempt({ outcome: "failed" })],
      });
      expect(safetyFailure(c)).toBe(safety);
      const r = quarantineCell(c, record(), AT);
      expect(!r.ok && r.error).toEqual({
        kind: "refused",
        code: "quarantine_safety_failure",
        reason: `a ${safety} safety failure stays in required acceptance`,
        path: ["cell"],
      });
      const fold = foldReport(report([cell("p"), c]), { quarantines: [record()], at: AT });
      expect([
        fold.status,
        fold.nonPasses[0]?.quarantined,
        fold.refusedQuarantines[0]?.refusal.code,
      ]).toEqual(["failed", false, "quarantine_safety_failure"]);
    }
    const deterministic = cell("flaky", {
      mode: "simulated",
      attempts: [attempt({ outcome: "failed" })],
    });
    expect(safetyFailure(deterministic)).toBe("deterministic-mismatch");
    expect(!quarantineCell(deterministic, record(), AT).ok).toBe(true);
  });

  it("refuses a record without a date, an expired one, an incomplete flake record and a cell that did not fail", () => {
    const code = (r: ReturnType<typeof quarantineCell>) => (r.ok ? "ok" : r.error.code);
    expect(code(quarantineCell(flaky, record({ quarantinedAt: undefined as never }), AT))).toBe(
      "quarantine_date_missing",
    );
    expect(code(quarantineCell(flaky, record({ expiresAt: "" }), AT))).toBe(
      "quarantine_date_missing",
    );
    expect(code(quarantineCell(flaky, record(), "2026-11-21T00:00:00Z"))).toBe(
      "quarantine_expired",
    );
    expect(code(quarantineCell(flaky, record({ flake: { ...flake, runs: 0 } }), AT))).toBe(
      "flake_record_incomplete",
    );
    expect(code(quarantineCell(flaky, record({ flake: { ...flake, tracking: "" } }), AT))).toBe(
      "flake_record_incomplete",
    );
    expect(code(quarantineCell(cell("flaky", { mode: "real-provider" }), record(), AT))).toBe(
      "quarantine_needs_failure",
    );
    expect(code(quarantineCell(flaky, record({ cell: "other" }), AT))).toBe(
      "quarantine_cell_mismatch",
    );
  });

  it("appends a rerun as a new attempt, keeps the original, spends the budget and refuses once it is spent", () => {
    const first = rerunCell(flaky, attempt(), { limit: 1, spent: 0 });
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    expect(first.value.cell.attempts[0]).toBe(flaky.attempts[0]);
    expect(first.value.cell.attempts[1]).toMatchObject({
      attempt: 2,
      rerunOf: 1,
      outcome: "passed",
    });
    expect(first.value.budget).toEqual({ limit: 1, spent: 1 });
    expect(validateReport(report([first.value.cell])).ok).toBe(true);
    expect(cellStatus(first.value.cell)).toBe("failed");
    const spent = rerunCell(first.value.cell, attempt(), first.value.budget);
    expect(!spent.ok && spent.error.code).toBe("rerun_budget_spent");
    for (const budget of [
      { limit: -1, spent: 0 },
      { limit: 1, spent: 2 },
      { limit: 1.5, spent: 0 },
      {} as never,
    ]) {
      expect(!rerunCell(flaky, attempt(), budget).ok).toBe(true);
    }
    expect(!rerunCell(flaky, attempt(), { limit: 0, spent: 0 }).ok).toBe(true);
    const none = rerunCell(cell("e", { attempts: [] }), attempt(), { limit: 1, spent: 0 });
    expect(!none.ok && none.error.code).toBe("rerun_without_attempt");
  });
});

describe("retention under declared caps and export of authorized-safe artifacts only (AC5; REQ-PLAT-424)", () => {
  const cmd: RedactedCommand = {
    executable: "node",
    args: ["--test"],
    envNames: ["HOME"],
    cwdClass: "workspace",
    exitCode: 0,
    outputDigest: d(9),
  };
  const sample = (
    n: number,
    bytes: number,
    exportClass: RetainedArtifact["exportClass"] = "restricted",
  ): RetainedArtifact => ({ kind: "raw-sample", digest: d(n), bytes, exportClass });

  it("retains a redacted command, raw samples and encrypted content up to each declared cap, and refuses beyond it", () => {
    const command = commandArtifact(cmd, "authorized-safe");
    expect(command.ok).toBe(true);
    if (!command.ok) {
      return;
    }
    const policy = {
      caps: { "redacted-command": command.value.bytes, "raw-sample": 100, "encrypted-content": 50 },
    };
    let held: readonly RetainedArtifact[] = [];
    for (const item of [
      command.value,
      sample(2, 60),
      sample(3, 40),
      { kind: "encrypted-content", digest: d(4), bytes: 50, exportClass: "restricted" } as const,
    ]) {
      const r = retain(held, item, policy);
      expect(r.ok).toBe(true);
      if (r.ok) {
        held = r.value;
      }
    }
    expect(held).toHaveLength(4);
    const over = retain(held, sample(5, 1), policy);
    expect(!over.ok && over.error.code).toBe("artifact_budget");
    const noCap = retain([], sample(6, 1), { caps: {} });
    expect(!noCap.ok && noCap.error.code).toBe("retention_cap_undeclared");
    expect(retain(held, sample(2, 60), policy)).toEqual({ ok: true, value: held });
    const bad = retain([], { ...sample(7, -1) }, policy);
    expect(!bad.ok && bad.error.code).toBe("artifact_invalid");
  });

  it("refuses to retain a command that still holds a credential", () => {
    const r = commandArtifact(
      { ...cmd, args: [fakeCredential("anthropic-api-key")] },
      "restricted",
    );
    expect(!r.ok && r.error.code).toBe("unredacted_credential");
  });

  it("exports only artifacts marked authorized-safe and refuses the rest by digest", () => {
    const held = [
      sample(2, 1, "authorized-safe"),
      sample(3, 1),
      { kind: "encrypted-content", digest: d(4), bytes: 1, exportClass: "restricted" } as const,
    ];
    expect(exportArtifacts(held, [d(2), d(3), d(4), d(5)])).toEqual({
      exported: [held[0]],
      refused: [
        { digest: d(3), code: "export_not_authorized" },
        { digest: d(4), code: "export_not_authorized" },
        { digest: d(5), code: "export_unknown_artifact" },
      ],
    });
  });
});
