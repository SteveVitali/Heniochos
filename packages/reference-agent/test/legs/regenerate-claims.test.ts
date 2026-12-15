// T100e AC4 (T100d's deliverable 5, moved by worker ruling 1 for T100d; ADR-399): the regeneration
// command. Run twice over the same evidence it writes the same bytes, from any directory, with each
// input named by its placeholder and no host path; a hand-edited report is refused `hand_edited` and left
// as it is. Its one command runs through the workspace's own vitest, never `npx` or `pnpm exec`; in a
// suite run the gated case is skipped.
// - **The mutant** (run by name, restored byte-exact): the edit check dropped fails the hand-edit case.
import "../no-network.js";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { COMMAND, type Regeneration, intact, regenerateClaims } from "./regenerate-claims.js";

const REPORTS = process.env.T100E_CLAIMS_REPORTS;
const OUT = process.env.T100E_CLAIMS_OUT;
const HOST_PATH = /\/(?:Users|home|private|var|tmp|Volumes)\//u;

/** A leg report at GATE-LIVE-0 with one passed cell of `row`, in `claim-report.test.ts`'s form. */
const report = (leg: string, row: string, cell: string) => ({
  record: "reference-agent.leg-report",
  schemaVersion: 1,
  leg,
  gate: "GATE-LIVE-0",
  held: [],
  cells: [],
  notScorable: { expected: [], unexpected: [] },
  evidence: { cells: [{ id: cell, requirements: [row], attempts: [{ outcome: "passed" }] }] },
});
/** A directory of two leg reports and a file that is no leg report, and the output path beside it. */
function evidence() {
  const root = tempRoot("t100e-claims");
  const reports = join(root, "reports");
  mkdirSync(reports);
  writeFileSync(join(reports, "LV-10.json"), JSON.stringify(report("LV-10", "REQ-KRN-302", "c2")));
  writeFileSync(join(reports, "LV-01.json"), JSON.stringify(report("LV-01", "REQ-KRN-421", "c1")));
  writeFileSync(join(reports, "notes.json"), JSON.stringify({ record: "other" }));
  return { reports, out: join(root, "claims.json") };
}

describe("the regeneration command (T100e AC4)", () => {
  // Run alone, by `COMMAND`: skipped, and named as skipped, in every suite run.
  it.runIf(REPORTS?.startsWith("/") === true && OUT?.startsWith("/") === true)(
    "regenerates the claim report",
    () => {
      const r = regenerateClaims({ reports: REPORTS as string, out: OUT as string });
      expect(r.ok ? "written" : r.error).toBe("written");
    },
  );

  it("writes the same bytes from the same evidence, sealed, each input by its placeholder", () => {
    const e = evidence();
    const first = regenerateClaims(e);
    const bytes = readFileSync(e.out, "utf8");
    const second = regenerateClaims(e);
    expect([first.ok, second.ok, readFileSync(e.out, "utf8") === bytes]).toEqual([
      true,
      true,
      true,
    ]);
    expect([intact(bytes), first.ok && first.value === bytes]).toEqual([true, true]);
    const other = evidence();
    expect(regenerateClaims(other)).toEqual({ ok: true, value: bytes });
    const parsed = JSON.parse(bytes) as Regeneration;
    expect(parsed.inputs.map((i) => i.path)).toEqual([
      "<reports>/LV-01.json",
      "<reports>/LV-10.json",
    ]);
    expect(parsed.report.record).toBe("reference-agent.claim-report");
    expect(bytes).not.toMatch(HOST_PATH);
  });

  it("detects a hand-edited report: refused hand_edited, and nothing written", () => {
    const e = evidence();
    expect(regenerateClaims(e).ok).toBe(true);
    const sealed = readFileSync(e.out, "utf8");
    const edited = sealed.replace('"status": "not-run"', '"status": "pass"');
    expect(edited).not.toBe(sealed);
    writeFileSync(e.out, edited);
    expect(regenerateClaims(e)).toMatchObject({
      ok: false,
      error: { code: "hand_edited", path: ["out"] },
    });
    expect([readFileSync(e.out, "utf8") === edited, intact(edited)]).toEqual([true, false]);
  });

  it("names its one command, which runs through the workspace's vitest", () => {
    expect(COMMAND).toMatch(
      /^T100E_CLAIMS_REPORTS="[^"]+" T100E_CLAIMS_OUT="[^"]+" \.\.\/\.\.\/node_modules\/\.bin\/vitest run test\/legs\/regenerate-claims\.test\.ts -t "regenerates the claim report"$/u,
    );
    expect(COMMAND).not.toMatch(/\bnpx\b|\bpnpm\b/u);
  });
});
