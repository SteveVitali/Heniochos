// T100d's claim report (SD-184; ADR-398): the GATE-LIVE-0 status of every C0 row over T17's coverage
// join. Each row's leg, kind and gate come from Appendix A, which governs. Each row takes one status,
// with its cells from the GATE-LIVE-0 leg reports, by the first of these rules that applies:
// - **Hold:** §3.4.2's ten rows, decided at round-1 exit and never passed.
// - **Not claimed at this gate:** a row Appendix A puts at GATE-LIVE-1 only, a conditional row T100b's
//   latest accepted record leaves out of scope, and a row whose binding (`leg-amendments-r1.csv:109–119`)
//   names a GATE-LIVE-1 cell only.
// - **Hold:** a row that only `seam-finding` conditions serve, citing the injection-seam finding.
// - **By its cells,** a hold first, then a not-run, a pass, and an expected not-scorable cell.
//   - A cell over scripted content holds unless its run's record names the script.
//   - A wrapper's cell holds unless its use is named.
//   - An NFT cell takes T100b's latest measured verdict.
//   - A row with no cell is not run, never passed.
// The spine is derived from the part tables' hooks: 178 rows, at most 118 of them at GATE-LIVE-0.
// The record's unobserved arms are listed beside their rows. `claimReport` is a plain function of its
// inputs, so T100e's regeneration command wraps it unchanged.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import {
  type EvidenceCell,
  NOT_SCORABLE,
  joinCoverage,
  parseRequirementIndex,
} from "@heniochos/testkit";
import { CATALOGUE } from "./driver.js";
import type { LegReport } from "./evidence.js";
import { preregistrationRecords } from "./jobs.js";
import { type Measured, latestMeasured } from "./nft-read.js";
import type { Preregistration } from "./preregistration.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(`${ROOT}${path}`, "utf8");
const G0 = "GATE-LIVE-0";
export const CLAIM_STATUSES = [
  "pass",
  "hold",
  "expected-not-scorable",
  "not-run",
  "not-claimed-at-this-gate",
] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];
/** §3.4.2's ten rows, unscorable at C0. */
export const EXIT_ROWS: readonly string[] = [
  "REQ-ARCH-802",
  "REQ-ARCH-908",
  "REQ-SEC-714",
  "REQ-POS-102",
  "REQ-POS-412",
  "REQ-SEC-218",
  "REQ-ARCH-215",
  "REQ-KRN-553",
  "REQ-ARCH-810",
  "REQ-KRN-213",
];
export const EXIT_WHY =
  "unscorable at C0 (§3.4.2); decided at round-1 exit by a REQ-SCOPE-316 waiver or a hold (REQ-ARCH-1502 (5)); never passed";
export const FINDINGS = {
  seam: "docs/build/LEDGER.md § OPEN FINDINGS, 2026-12-14: the composed run's injection seams (F3, F5)",
  removal: "docs/build/LEDGER.md § OPEN FINDINGS, 2026-12-15: REQ-EVAL-304's removal arm",
};
const SPINE = { derived: 178, gate: 118 };
const CONDITIONAL = "GATE-LIVE-0 only if its case or step is among the three gate cases";
const PART_ROW = /^\| <a id="req-[^"]+"><\/a>(REQ-[A-Z]+-[0-9]+) \|/u;
const BINDING =
  /binding \(\+0 model runs; ([^)]*)\): (REQ-[A-Z]+-[0-9]+) is evidenced on (LV-[0-9]{2}) by (.*)/u;
const RANK: readonly ClaimStatus[] = ["hold", "not-run", "pass", "expected-not-scorable"];
const OUTCOME: Readonly<Record<string, ClaimStatus>> = { passed: "pass", failed: "hold" };

export interface ClaimCell {
  readonly cell: string;
  readonly leg: string;
  readonly status: ClaimStatus;
  readonly why?: string;
}
export interface ClaimRow {
  readonly row: string;
  /** The row's Appendix A line, and the leg, kind and gates its hook names. */
  readonly line: number;
  readonly leg: string | null;
  readonly kind: string;
  readonly gates: readonly string[];
  readonly spine: boolean;
  readonly status: ClaimStatus;
  readonly cells: readonly ClaimCell[];
  readonly why?: string;
  readonly cites?: readonly string[];
  readonly unobserved?: readonly {
    readonly arm: string;
    readonly statement: string;
    readonly cites: readonly string[];
  }[];
}
export interface ClaimReport {
  readonly record: "reference-agent.claim-report";
  readonly schemaVersion: 1;
  readonly gate: typeof G0;
  /** The pre-registration's stamp. */
  readonly preregistration: string;
  /** The spine: derived, at GATE-LIVE-0, claimable there, and held by the injection-seam finding. */
  readonly spine: {
    readonly derived: number;
    readonly gate: number;
    readonly claimable: number;
    readonly held: readonly string[];
  };
  readonly rows: readonly ClaimRow[];
}
export interface ClaimInput {
  readonly reports: readonly LegReport[];
  readonly record: Preregistration;
  /** The spec's and the bindings' text: the committed files by default. */
  readonly spec?: string;
  readonly bindings?: string;
  /** An NFT line's latest measured verdict: T100b's reader by default. */
  readonly nft?: (cell: string) => Measured | undefined;
}

/** The accepted record with the latest stamp among `files` (T100c's rule, ADR-396), or undefined. */
export function latestRecord(
  accepts: (record: Preregistration) => boolean,
  files: readonly string[] = preregistrationRecords(),
): Preregistration | undefined {
  const parsed = (f: string): Preregistration[] => {
    try {
      return [JSON.parse(readFileSync(f, "utf8")) as Preregistration];
    } catch {
      return []; // An unreadable file is skipped, as T100c's rule skips it.
    }
  };
  return files
    .flatMap(parsed)
    .sort((a, b) => String(b.stamp).localeCompare(String(a.stamp)))
    .find(accepts);
}

/** One cell's status in `report`. */
function cellOf(report: LegReport, cell: EvidenceCell, nft: ClaimInput["nft"]): ClaimCell {
  const run = report.cells.find((c) => c.cell === cell.id);
  const enters = CATALOGUE.find((e) => e.id === run?.condition)?.enters ?? [];
  const last = cell.attempts.at(-1);
  const at = (status: ClaimStatus, why?: string) => ({
    cell: cell.id,
    leg: report.leg,
    status,
    ...(why ? { why } : {}),
  });
  if (report.held.length > 0) {
    return at("hold", `the ${report.leg} report holds`);
  }
  if (enters.includes("model-script") && run?.named !== true) {
    return at("hold", "its run's record names no script");
  }
  if (enters.includes("model-wrapper") && !run?.wrapper) {
    return at("hold", "its wrapper's use is not named");
  }
  if (cell.id.startsWith("nft-")) {
    const verdict = nft?.(cell.id)?.line.verdict;
    return verdict === undefined ? at("not-run") : at(verdict === "met" ? "pass" : "hold");
  }
  if (last?.reason === NOT_SCORABLE) {
    const expected = report.notScorable.expected.some((e) => e.cell === cell.id);
    return expected ? at("expected-not-scorable") : at("hold", "an unexpected not-scorable cell");
  }
  return at(OUTCOME[last?.outcome ?? ""] ?? "not-run");
}

/** The GATE-LIVE-0 claim report over `input.reports`, or a refusal when the spine does not derive. */
export function claimReport(input: ClaimInput): contracts.Result<ClaimReport, contracts.Refusal> {
  const spec = input.spec ?? read("docs/2_canonical_spec.md");
  const index = parseRequirementIndex(spec);
  if (!index.ok) {
    return contracts.err(
      contracts.refusal("spec_invalid", "the spec has no Appendix A table", ["spec"]),
    );
  }
  const spine = new Set(
    spec.split("\n").flatMap((l) => {
      const id = PART_ROW.exec(l)?.[1];
      return id !== undefined &&
        l
          .trim()
          .slice(1, -1)
          .split(/(?<!\\)\|/u)
          .at(-2)
          ?.includes("· spine")
        ? [id]
        : [];
    }),
  );
  const bound = new Map<string, { line: number; g0: boolean }>();
  for (const [i, l] of (
    input.bindings ?? read("docs/2_canonical_spec_artifacts/leg-amendments-r1.csv")
  )
    .split("\n")
    .entries()) {
    const m = BINDING.exec(l);
    const missing = [...(m?.[4] ?? "").matchAll(/\b(?:INJ|HOST|CELL|CI)-[0-9]{2}[a-z]\b/gu)].find(
      (c) => !CATALOGUE.some((e) => e.id === c[0]),
    );
    if (missing !== undefined) {
      return contracts.err(
        contracts.refusal("binding_uncatalogued", `${missing[0]} is not catalogued`, [
          "bindings",
          String(i + 1),
        ]),
      );
    }
    if (m) {
      bound.set(m[2] as string, { line: i + 1, g0: (m[1] as string).includes(G0) });
    }
  }
  const hooks = new Map(index.value.map((r) => [r.id, r]));
  const reports = input.reports.filter((r) => r.gate === G0);
  const nft = input.nft ?? ((cell: string) => latestMeasured(cell));
  const { record } = input;
  const seamHeld: string[] = [];
  const rows = joinCoverage(index.value).rows.map((r): ClaimRow => {
    const { line, hook } = hooks.get(r.requirement) ?? { line: 0, hook: "" };
    const row = r.requirement;
    const hookAt = `docs/2_canonical_spec.md:${String(line)}`;
    const base = {
      row,
      line,
      leg: r.live?.leg ?? null,
      kind: r.live?.kind ?? "NONE",
      gates: r.live?.gates ?? [],
      spine: spine.has(row),
    };
    const unobserved = record.unobserved
      .filter((u) => u.row === row)
      .map((u) => ({
        arm: u.arm,
        statement: u.statement,
        cites: [
          `the GATE-LIVE-0 pre-registration of ${record.stamp}`,
          ...(row === "REQ-EVAL-304" ? [FINDINGS.removal] : []),
        ],
      }));
    const say = (
      status: ClaimStatus,
      why: string | undefined,
      cites: string[],
      cells: ClaimCell[] = [],
    ) => ({
      ...base,
      status,
      cells,
      ...(why === undefined ? {} : { why, cites }),
      ...(unobserved.length ? { unobserved } : {}),
    });
    const scope = record.scope.rows.find((s) => s.row === row);
    const binding = bound.get(row);
    const serving = CATALOGUE.filter(
      (e) => e.serves.includes(row) && e.gates.includes(G0) && e.status !== "withdrawn",
    );
    if (EXIT_ROWS.includes(row)) {
      return say("hold", EXIT_WHY, ["docs/2_canonical_spec.md § 3.4.2"]);
    }
    if (!r.live?.gates.includes(G0)) {
      return say("not-claimed-at-this-gate", "Appendix A names no GATE-LIVE-0 cell", [hookAt]);
    }
    if (hook.includes(CONDITIONAL) && scope?.scope !== "in") {
      return say(
        "not-claimed-at-this-gate",
        `out of GATE-LIVE-0 scope: ${scope?.why ?? "unrecorded"}`,
        [hookAt, `the GATE-LIVE-0 pre-registration of ${record.stamp}`],
      );
    }
    if (binding !== undefined && !binding.g0) {
      return say(
        "not-claimed-at-this-gate",
        "Appendix A names GATE-LIVE-0, its binding a GATE-LIVE-1 cell only",
        [hookAt, `docs/2_canonical_spec_artifacts/leg-amendments-r1.csv:${String(binding.line)}`],
      );
    }
    if (serving.length > 0 && serving.every((e) => e.status === "seam-finding")) {
      seamHeld.push(row);
      const bases = serving.map((e) => `${e.id}: ${e.basis ?? ""}`);
      return say("hold", "only seam-finding conditions serve it, and nothing stands in for them", [
        FINDINGS.seam,
        ...bases,
      ]);
    }
    const cells = reports.flatMap((rep) =>
      rep.evidence.cells
        .filter((c) => c.requirements.includes(row))
        .map((c) => cellOf(rep, c, nft)),
    );
    const status = RANK.find((s) => cells.some((c) => c.status === s)) ?? "not-run";
    return say(
      status,
      cells.length ? undefined : "no cell at this gate",
      cells.length ? [] : [hookAt],
      cells,
    );
  });
  const atGate = rows.filter((r) => r.spine && r.gates.includes(G0));
  if (spine.size !== SPINE.derived || atGate.length > SPINE.gate) {
    const why = `the spine derives to ${String(spine.size)}, ${String(atGate.length)} at GATE-LIVE-0 (178, at most 118)`;
    return contracts.err(contracts.refusal("spine_mismatch", why, ["spec"]));
  }
  const held = seamHeld.filter((r) => spine.has(r));
  return contracts.ok({
    record: "reference-agent.claim-report",
    schemaVersion: 1,
    gate: G0,
    preregistration: record.stamp,
    spine: {
      derived: spine.size,
      gate: atGate.length,
      claimable: atGate.length - held.length,
      held,
    },
    rows,
  });
}
