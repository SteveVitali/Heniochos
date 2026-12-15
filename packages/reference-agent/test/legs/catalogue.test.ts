// T100 AC3's catalogue cases (SD-171; ADR-393). The kept generator, run as its own Node process, reads
// its four sources: its regeneration equals the committed catalogue byte for byte, and a hand edit fails
// the check. Every entry's fields and source line hold. The rule table refuses a row that restates a
// field its source states, completes another line, or names no condition.
import "../no-network.js";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { CATALOGUE } from "./driver.js";

const GENERATOR = fileURLToPath(new URL("catalogue/generate.mjs", import.meta.url));
const COMMITTED = fileURLToPath(new URL("catalogue/catalogue.json", import.meta.url));
const RULES = fileURLToPath(new URL("catalogue/rules.csv", import.meta.url));
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const KINDS = ["model-script", "model-wrapper", "exec-fault", "kill", "headless", "public"];
const SOURCES = [
  "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv",
  "docs/design/X4r1_artifacts/leg-corrections.csv",
];

/** The generator run with `args`: its exit code and its error stream. */
function generate(...args: string[]) {
  const run = spawnSync(process.execPath, [GENERATOR, ...args], { encoding: "utf8" });
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
}
/** Line `at` (`path:line`) of a file under the repository root. */
function lineAt(at: string): string {
  const [path = "", line = "0"] = at.split(":");
  return readFileSync(join(ROOT, path), "utf8").split("\n")[Number(line) - 1] ?? "";
}
const entries = CATALOGUE;

describe("the condition catalogue (T100 AC3; SD-171)", () => {
  it("regenerates from its four sources byte for byte, and a hand edit fails the check", () => {
    const again = generate("--stdout");
    expect(again.status).toBe(0);
    expect(again.stdout).toBe(readFileSync(COMMITTED, "utf8"));
    expect(generate("--check").status).toBe(0);
    // The mutant: one entry's expected outcome edited by hand.
    const edited = join(tempRoot("t100-catalogue"), "catalogue.json");
    const text = readFileSync(COMMITTED, "utf8");
    writeFileSync(edited, text.replace('"expected":"', '"expected":"(hand edit) '));
    const check = generate("--check", edited);
    expect(check.status).toBe(1);
    expect(check.stderr).toContain(`${edited} differs from its regeneration at line 2`);
  });

  it("holds every entry's fields and source line, and carries INJ-05e as withdrawn", () => {
    const ids = SOURCES.flatMap((p) =>
      readFileSync(join(ROOT, p), "utf8")
        .split("\n")
        .flatMap(
          (l) => /^[^,]+,[^,]+,(?:"[^"]*"|[^,]*),"?([A-Z0-9]+-\d+[a-z]) \(/u.exec(l)?.[1] ?? [],
        ),
    );
    expect(entries.map((e) => e.id)).toEqual([...ids, "S3.4.1-malformed-argument"]);
    for (const e of entries) {
      const runs = e.status === "runnable";
      expect(lineAt(e.source), e.id).toContain(e.id.replace("S3.4.1-", "The "));
      expect(
        e.amends.every((at) => lineAt(at).includes(e.id.replace("S3.4.1-", "The "))),
        e.id,
      ).toBe(true);
      expect(
        e.serves.every((r) => lineAt(e.source).includes(r)),
        e.id,
      ).toBe(true);
      expect(e.rule === null || lineAt(e.rule).startsWith(`"${e.id}","${e.source}"`), e.id).toBe(
        true,
      );
      expect(e.enters.every((k) => KINDS.includes(k)) && e.enters.length > 0, e.id).toBe(runs);
      if (e.status !== "withdrawn") {
        expect(
          [e.kind, e.seam, e.expected].every((f) => f && f.length > 0),
          e.id,
        ).toBe(true);
        expect(e.gates.length > 0 && e.gates.every((g) => /^GATE-LIVE-[01]$/u.test(g)), e.id).toBe(
          true,
        );
      }
      expect(e.status !== "seam-finding" || (e.basis ?? "").length > 0, e.id).toBe(true);
    }
    expect(entries.filter((e) => e.status === "withdrawn").map((e) => e.id)).toEqual(["INJ-05e"]);
  });

  it("refuses a rule that restates its source, completes another line or names no condition", () => {
    const rules = readFileSync(RULES, "utf8");
    const root = tempRoot("t100-rules");
    let n = 0;
    const refused = (row: string, reason: string) => {
      const path = join(root, `rules-${String((n += 1))}.csv`);
      writeFileSync(path, `${rules}${row}\n`);
      const run = generate("--stdout", "--rules", path);
      expect(run.status, row).toBe(2);
      expect(run.stderr, row).toContain(reason);
    };
    const amended = "docs/2_canonical_spec_artifacts/leg-amendments-r1.csv";
    refused(
      `"INJ-01m","${amended}:7","","GATE-LIVE-1","",""`,
      "INJ-01m's gate is stated by its source",
    );
    refused(
      `"INJ-01m","${amended}:7","SD-188 scripted tool calls","","","ADR-392"`,
      "seam is stated",
    );
    refused(`"INJ-01m","${amended}:8","","","",""`, `INJ-01m's source is ${amended}:7, not`);
    refused(`"INJ-99z","${amended}:7","","","",""`, "INJ-99z is no condition a rule may complete");
    refused(`"INJ-02i","${amended}:19","seam-finding","","",""`, "a seam-finding with no basis");
  });
});
