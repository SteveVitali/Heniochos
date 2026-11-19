// The evidence model's CI side (T17; ADR-095 to ADR-098), over the composed build's own `testkit`:
// - `plat-401.coverage-join` (REQ-PLAT-401, SD-044): the coverage join over the spec's Appendix A,
//   the authoritative index, with no gap, and its C0 path-kind counts equal to `a1-c0-paths.txt`'s;
// - `plat-402.evidence-rules` (REQ-ARCH-225, REQ-PLAT-402, -416, -424, -426; SD-043): the built
//   evidence functions keep failures, promote no non-pass, refuse a safety quarantine and a spent
//   rerun budget, stop at a retention cap, export only authorized-safe artifacts and keep an
//   obligation open on the wrong readout.
// It also lifts an LV-11 check-result entry (T1's record, unchanged) into the evidence vocabulary:
// `pass`, `fail` and `error` become `passed`, `failed` and `failed` with T1's `check-error` code, and
// a `not-run` entry keeps its reason code and gains its class from NOT_RUN_CLASSES (ADR-096).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { finding } from "../lib/common.mjs";

export const SPEC = "docs/2_canonical_spec.md";
export const PATH_COUNTS = "docs/2_canonical_spec_artifacts/a1-c0-paths.txt";
const DIST = "packages/testkit/dist/index.js";

/** The class of each LV-11 not-run reason code: a missing subject, evidence, review or authority is blocked; a missing resource is unavailable. */
export const NOT_RUN_CLASSES = Object.freeze({
  "closure-not-installed": "unavailable",
  "census-not-landed": "blocked",
  "composition-not-landed": "blocked",
  "evidence-not-collected": "blocked",
  "kit-not-run": "blocked",
  "example-not-run": "blocked",
  "licence-review-pending": "blocked",
  "no-audit-records": "blocked",
  "no-covered-package-landed": "blocked",
  "no-example-landed": "blocked",
  "no-generator-armed": "blocked",
  "no-product-package-landed": "blocked",
  "nothing-landed": "blocked",
  "parser-not-landed": "blocked",
  "standalone-part-not-landed": "blocked",
});

/** One check-result entry as an evidence outcome, or `{ refused }` when its status or not-run reason has no mapping (never guessed). */
export function checkResultEvidence(entry) {
  if (entry?.status === "pass") {
    return { outcome: "passed" };
  }
  if (entry?.status === "fail") {
    return { outcome: "failed" };
  }
  if (entry?.status === "error") {
    return { outcome: "failed", reason: "check-error" };
  }
  if (entry?.status !== "not-run") {
    return { refused: "check-status-unknown" };
  }
  const notRun = Object.hasOwn(NOT_RUN_CLASSES, entry.reason)
    ? NOT_RUN_CLASSES[entry.reason]
    : undefined;
  return notRun
    ? { outcome: "not-run", notRun, reason: entry.reason }
    : { refused: "not-run-unclassified" };
}

export async function loadTestkit(root) {
  const path = join(root, DIST);
  return existsSync(path) ? import(pathToFileURL(path).href) : null;
}

const kebab = (code) => code.replaceAll("_", "-");
const lineAt = (text, index) => text.slice(0, index).split("\n").length;

/** Findings where the join's counts differ from a1-c0-paths.txt's statements, each at the statement's line. */
export function pathCountFindings(counts, text) {
  const R = "REQ-PLAT-401";
  const read = (re) => {
    const m = re.exec(text);
    return m ? { values: m.slice(1), line: lineAt(text, m.index) } : null;
  };
  const kinds = read(/kinds (\{[^}]*\})/u);
  const groups = read(/NONE groups: review (\d+), property (\d+), later (\d+), release (\d+)/u);
  const pairs = [
    [read(/total ids (\d+)/u), () => [counts.ids]],
    [read(/; C0 (\d+);/u), () => [counts.c0]],
    [read(/LV-12 rows (\d+)/u), () => [counts.legs["LV-12"] ?? 0]],
    [read(/HOST\+CI (\d+);/u), () => [counts.kinds.HOST + counts.kinds.CI]],
    [
      read(/HOST\+CI bound to a composed run's build and stores (\d+)/u),
      () => [counts.bindings["composed-build"]],
    ],
    [
      groups,
      () => [
        counts.noneGroups.review,
        counts.noneGroups.property,
        counts.noneGroups.later,
        counts.noneGroups.release,
      ],
    ],
  ];
  if (!kinds || pairs.some(([s]) => !s)) {
    return [finding(R, "path-counts-unreadable", PATH_COUNTS)];
  }
  const out = [];
  let stated;
  try {
    stated = JSON.parse(kinds.values[0]);
  } catch {
    return [finding(R, "path-counts-unreadable", PATH_COUNTS, kinds.line)];
  }
  for (const k of ["COMPOSED", "HOST", "CI", "NONE"]) {
    if (stated[k] !== counts.kinds[k]) {
      out.push(finding(R, "path-count-mismatch", PATH_COUNTS, kinds.line));
    }
  }
  for (const [s, actual] of pairs) {
    if (s.values.map(Number).join() !== actual().join()) {
      out.push(finding(R, "path-count-mismatch", PATH_COUNTS, s.line));
    }
  }
  return out;
}

export const coverageJoinCheck = {
  async run({ root }) {
    const T = await loadTestkit(root);
    if (!T) {
      return { findings: [finding("REQ-PLAT-401", "testkit-not-built", DIST)] };
    }
    const spec = readFileSync(join(root, SPEC), "utf8");
    const index = T.parseRequirementIndex(spec);
    if (!index.ok) {
      return {
        findings: index.error.map((i) =>
          finding(
            "REQ-PLAT-401",
            kebab(i.code),
            SPEC,
            typeof i.path[0] === "number" ? i.path[0] : null,
          ),
        ),
      };
    }
    const report = T.joinCoverage(index.value);
    const findings = [
      ...report.gaps.map((g) => finding("REQ-PLAT-401", kebab(g.code), SPEC, g.line)),
      ...pathCountFindings(report.counts, readFileSync(join(root, PATH_COUNTS), "utf8")),
    ];
    return {
      findings,
      details: { ids: report.counts.ids, c0: report.counts.c0, kinds: report.counts.kinds },
    };
  },
};

const D = (n) => `sha256:${String(n).repeat(64)}`;
const TIME = {
  startedAt: "2026-01-01T00:00:00Z",
  endedAt: "2026-01-01T00:00:01Z",
  timeBasis: "fake",
};
const attempt = (over = {}) => ({
  attempt: 1,
  outcome: "passed",
  clocks: TIME,
  commands: [],
  artifacts: [D(9)],
  ...over,
});
const cell = (id, over = {}) => ({
  id,
  requirements: ["REQ-PLAT-402"],
  part: "testkit",
  subjectDigest: D(1),
  definitionDigest: D(2),
  runtimeDigest: D(3),
  fixtureDigest: D(4),
  oracleDigest: D(5),
  target: { os: "darwin", arch: "arm64", version: "1" },
  mode: "real-local",
  layer: "fixture-verified",
  enforcement: [],
  attempts: [attempt()],
  ...over,
});
const report = (cells) => ({
  record: "testkit.evidence-report",
  schemaVersion: 1,
  subjectDigest: D(1),
  observedAt: "2026-01-01T00:00:02Z",
  cells,
});

/** The probes, each a [rule, code, holds(T)] the built testkit must satisfy. */
const PROBES = [
  [
    "REQ-ARCH-225",
    "failure-not-kept",
    (T) =>
      T.foldReport(report([cell("a"), cell("b", { attempts: [attempt({ outcome: "failed" })] })]))
        .status === "failed",
  ],
  [
    "REQ-ARCH-225",
    "completeness-flag-accepted",
    (T) => !T.validateReport({ ...report([cell("a")]), complete: true }).ok,
  ],
  [
    "REQ-PLAT-402",
    "non-pass-promoted",
    (T) =>
      ["blocked", "unavailable", "skipped"].every(
        (k) =>
          T.foldReport(
            report([
              cell("a"),
              cell("b", {
                attempts: [
                  attempt({ outcome: "not-run", notRun: k, reason: "probe", artifacts: [] }),
                ],
              }),
            ]),
          ).status === k,
      ),
  ],
  [
    "REQ-PLAT-416",
    "safety-quarantine-admitted",
    (T) =>
      !T.quarantineCell(
        cell("s", { safety: "sandbox-escape", attempts: [attempt({ outcome: "failed" })] }),
        {
          cell: "s",
          flake: {
            owner: "ci",
            symptom: "x",
            failures: 1,
            runs: 2,
            tracking: "t",
            resolution: "r",
          },
          quarantinedAt: "2026-01-01T00:00:00Z",
          expiresAt: "2026-01-08T00:00:00Z",
        },
        "2026-01-02T00:00:00Z",
      ).ok,
  ],
  [
    "REQ-PLAT-416",
    "rerun-erased-original",
    (T) => {
      const r = T.rerunCell(cell("r", { attempts: [attempt({ outcome: "failed" })] }), attempt(), {
        limit: 1,
        spent: 0,
      });
      return (
        r.ok &&
        r.value.cell.attempts[0].outcome === "failed" &&
        T.cellStatus(r.value.cell) === "failed" &&
        !T.rerunCell(r.value.cell, attempt(), r.value.budget).ok
      );
    },
  ],
  [
    "REQ-PLAT-424",
    "retention-cap-exceeded",
    (T) =>
      !T.retain(
        [],
        { kind: "raw-sample", digest: D(6), bytes: 2, exportClass: "restricted" },
        { caps: { "raw-sample": 1 } },
      ).ok,
  ],
  [
    "REQ-PLAT-424",
    "restricted-artifact-exported",
    (T) =>
      T.exportArtifacts(
        [{ kind: "raw-sample", digest: D(6), bytes: 1, exportClass: "restricted" }],
        [D(6)],
      ).exported.length === 0,
  ],
  [
    "REQ-PLAT-426",
    "obligation-closed-by-other-evidence",
    (T) => {
      const required = { leg: "LV-11", kind: "CI", gate: "GATE-LIVE-0", layer: "fixture-verified" };
      const ob = T.attachReadout(T.openObligation("probe", ["REQ-PLAT-426"], required), {
        ...required,
        leg: "LV-01",
        report: D(7),
        at: "2026-01-01T00:00:00Z",
        outcome: "passed",
      });
      return T.obligationStatus(ob).status === "open" && ob.required.leg === "LV-11";
    },
  ],
];

export const evidenceRulesCheck = {
  async run({ root }) {
    const T = await loadTestkit(root);
    if (!T) {
      return { findings: [finding("REQ-PLAT-402", "testkit-not-built", DIST)] };
    }
    return {
      findings: PROBES.filter(([, , holds]) => !holds(T)).map(([rule, code]) =>
        finding(rule, code, DIST),
      ),
      details: { probes: PROBES.length },
    };
  },
};
