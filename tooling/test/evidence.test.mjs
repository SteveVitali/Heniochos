// T17 AC6 over the spec, the two LV-11 checks and the check-result lift (SD-044, SD-043; ADR-095 to
// ADR-098). The spec and a1-c0-paths.txt are ratified, frozen artifacts, so the expected counts are
// read from a1-c0-paths.txt itself; the join must reproduce them from Appendix A with no gap.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  NOT_RUN_CLASSES,
  PATH_COUNTS,
  SPEC,
  checkResultEvidence,
  coverageJoinCheck,
  evidenceRulesCheck,
  loadTestkit,
  pathCountFindings,
} from "../kits/evidence.mjs";
import { REPO_ROOT, walk } from "../lib/common.mjs";
import registry from "../lv11/registry.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const T = await loadTestkit(REPO_ROOT);
const spec = readFileSync(join(REPO_ROOT, SPEC), "utf8");
const a1 = readFileSync(join(REPO_ROOT, PATH_COUNTS), "utf8");
const codes = (r) => r.findings.map((f) => `${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);

describe("the coverage join over the amended spec's Appendix A (AC6; REQ-PLAT-401)", () => {
  const index = T.parseRequirementIndex(spec);
  const report = index.ok ? T.joinCoverage(index.value) : null;

  it("joins every C0 id §3.5 counts, each to its fixture cell and a live cell or a NONE statement, with no gap", () => {
    expect(index.ok).toBe(true);
    expect(report.gaps).toEqual([]);
    expect(report.counts.c0).toBe(Number(/; C0 (\d+);/u.exec(a1)[1]));
    expect(report.counts.ids).toBe(Number(/total ids (\d+)/u.exec(a1)[1]));
    for (const r of report.rows) {
      expect(r.fixture?.kit, r.requirement).toBeTruthy();
      expect(Boolean(r.live) !== Boolean(r.noLive), r.requirement).toBe(true);
      if (r.layer === "live-executed") {
        expect(r.live?.kind, r.requirement).toBe("COMPOSED");
      }
    }
  });

  it("reproduces a1-c0-paths.txt's path-kind counts", () => {
    expect(report.counts.kinds).toEqual(JSON.parse(/kinds (\{[^}]*\})/u.exec(a1)[1]));
    expect(pathCountFindings(report.counts, a1)).toEqual([]);
  });

  it("reads the authoritative Appendix A, not O1's stale machine-readable copy", () => {
    // O3's C0 rows REQ-ARCH-1500, -1501 and -1504 are in Appendix A and absent from the stale copy.
    const stale = readFileSync(
      join(REPO_ROOT, "docs/2_canonical_spec_artifacts/requirement-map-proposals.md"),
      "utf8",
    );
    const o3 = ["REQ-ARCH-1500", "REQ-ARCH-1501", "REQ-ARCH-1504"];
    expect(o3.filter((id) => stale.includes(id))).toEqual([]);
    expect(report.rows.map((r) => r.requirement)).toEqual(expect.arrayContaining(o3));
  });
});

describe("plat-401.coverage-join", () => {
  const shim = `export * from ${JSON.stringify(join(REPO_ROOT, "packages/testkit/dist/index.js"))};\n`;
  const root = (mutate = (s) => s, paths = a1) =>
    writeTree(tempDir(), {
      "packages/testkit/dist/index.js": shim,
      [SPEC]: mutate(spec),
      [PATH_COUNTS]: paths,
    });
  const firstRow = (hook) => spec.split("\n").findIndex((l) => l.includes(hook)) + 1;

  it("passes on the tree", async () => {
    const r = await coverageJoinCheck.run({ root: REPO_ROOT });
    expect(codes(r)).toEqual([]);
    expect(r.details.c0).toBe(Number(/; C0 (\d+);/u.exec(a1)[1]));
  });

  it("fails, at the row's line, on a C0 row missing its live cell, a NONE row without its statement and a row with no part", async () => {
    const live = "| REQ-PLAT-402 | [§4.4](#req-req-plat-402) | LV-11 CI";
    const none =
      "| REQ-ARCH-100 | [§4.1](#req-req-arch-100) | NONE (review): closes at engineered review (O4 audit or release gate); listed as not live-verified |";
    const noPart = "| REQ-PLAT-401 | [§4.4](#req-req-plat-401) |";
    const lines = [firstRow(live), firstRow(none), firstRow(noPart)];
    const r = await coverageJoinCheck.run({
      root: root((s) =>
        s
          .replace(live, "| REQ-PLAT-402 | [§4.4](#req-req-plat-402) | to be decided")
          .replace(none, "| REQ-ARCH-100 | [§4.1](#req-req-arch-100) | NONE (review) |")
          .replace(
            /(\| REQ-PLAT-401 \| \[§4\.4\]\(#req-req-plat-401\) \|[^|]*\|) testkit \|/u,
            "$1  |",
          ),
      ),
    });
    expect(codes(r)).toEqual(
      expect.arrayContaining([
        `live-cell-missing ${SPEC}:${lines[0]}`,
        `no-live-statement-missing ${SPEC}:${lines[1]}`,
        `fixture-cell-missing ${SPEC}:${lines[2]}`,
      ]),
    );
    expect(codes(r).filter((c) => c.startsWith("path-count-mismatch"))).not.toEqual([]);
  });

  it("fails when a1-c0-paths.txt states other counts, and when the testkit is not built", async () => {
    expect(
      codes(
        await coverageJoinCheck.run({ root: root((s) => s, a1.replace('"HOST":90', '"HOST":91')) }),
      ),
    ).toEqual([`path-count-mismatch ${PATH_COUNTS}:2`]);
    expect(codes(await coverageJoinCheck.run({ root: tempDir() }))).toEqual([
      "testkit-not-built packages/testkit/dist/index.js",
    ]);
  });
});

describe("plat-402.evidence-rules", () => {
  it("passes over the built testkit", async () => {
    expect(codes(await evidenceRulesCheck.run({ root: REPO_ROOT }))).toEqual([]);
  });

  it("fails a testkit whose fold promotes and whose quarantine admits a safety failure", async () => {
    const real = join(REPO_ROOT, "packages/testkit/dist/index.js");
    const fake = `export * from ${JSON.stringify(real)};\nexport const foldReport = () => ({ status: "passed" });\nexport const quarantineCell = (_c, r) => ({ ok: true, value: r });\n`;
    const r = await evidenceRulesCheck.run({
      root: writeTree(tempDir(), { "packages/testkit/dist/index.js": fake }),
    });
    expect(codes(r)).toEqual(
      ["failure-not-kept", "non-pass-promoted", "safety-quarantine-admitted"].map(
        (c) => `${c} packages/testkit/dist/index.js`,
      ),
    );
  });
});

describe("the LV-11 check-result record in the evidence vocabulary (ADR-096)", () => {
  it("lifts each status to a distinct evidence result, and only pass to passed", () => {
    const lifted = [
      { status: "pass" },
      { status: "fail" },
      { status: "error" },
      { status: "not-run", reason: "nothing-landed" },
    ].map(checkResultEvidence);
    expect(lifted).toEqual([
      { outcome: "passed" },
      { outcome: "failed" },
      { outcome: "failed", reason: "check-error" },
      { outcome: "not-run", notRun: "blocked", reason: "nothing-landed" },
    ]);
    expect(new Set(lifted.map((l) => JSON.stringify(l))).size).toBe(4);
  });

  it("refuses an unknown status and an unclassified not-run reason, never guessing a class", () => {
    expect(checkResultEvidence({ status: "ok" })).toEqual({ refused: "check-status-unknown" });
    expect(checkResultEvidence({ status: "not-run", reason: "some-new-reason" })).toEqual({
      refused: "not-run-unclassified",
    });
    expect(checkResultEvidence({ status: "not-run", reason: "constructor" })).toEqual({
      refused: "not-run-unclassified",
    });
  });

  it("classifies every not-run reason a registered check can return, with one of testkit's classes", () => {
    const literals = new Set();
    for (const f of walk(join(REPO_ROOT, "tooling")).filter(
      (p) => p.endsWith(".mjs") && !p.includes("/test/"),
    )) {
      for (const m of readFileSync(f, "utf8").matchAll(/notRun: "([a-z0-9][a-z0-9.-]*)"/gu)) {
        literals.add(m[1]);
      }
    }
    expect(literals.size).toBeGreaterThan(0);
    for (const reason of literals) {
      expect(Object.keys(NOT_RUN_CLASSES), reason).toContain(reason);
    }
    for (const cls of Object.values(NOT_RUN_CLASSES)) {
      expect(T.NOT_RUN).toContain(cls);
    }
  });

  it("gives a lifted not-run entry an attempt testkit validates", () => {
    const { outcome, notRun, reason } = checkResultEvidence({
      status: "not-run",
      reason: "evidence-not-collected",
    });
    const D = (n) => `sha256:${String(n).repeat(64)}`;
    const attempt = {
      attempt: 1,
      outcome,
      notRun,
      reason,
      clocks: {
        startedAt: "2026-01-01T00:00:00Z",
        endedAt: "2026-01-01T00:00:00Z",
        timeBasis: "wall-real",
      },
      commands: [],
      artifacts: [],
    };
    const cell = {
      id: "plat-207.release-age",
      requirements: ["REQ-PLAT-207"],
      part: "platform",
      subjectDigest: D(1),
      definitionDigest: D(2),
      runtimeDigest: D(3),
      fixtureDigest: D(4),
      oracleDigest: D(5),
      target: { os: "darwin", arch: "arm64", version: "1" },
      mode: "real-local",
      layer: "fixture-verified",
      enforcement: [],
      attempts: [attempt],
    };
    expect(
      T.validateReport({
        record: "testkit.evidence-report",
        schemaVersion: 1,
        subjectDigest: D(1),
        observedAt: "2026-01-01T00:00:01Z",
        cells: [cell],
      }),
    ).toMatchObject({ ok: true });
  });

  it("registers both checks with their requirements and decisions", () => {
    expect(
      registry
        .filter((e) => e.module === "../kits/evidence.mjs")
        .map((e) => [e.id, e.requirements, e.decisions]),
    ).toEqual([
      ["plat-401.coverage-join", ["REQ-PLAT-401"], ["SD-044"]],
      [
        "plat-402.evidence-rules",
        ["REQ-ARCH-225", "REQ-PLAT-402", "REQ-PLAT-416", "REQ-PLAT-424", "REQ-PLAT-426"],
        ["SD-043"],
      ],
    ]);
  });
});
