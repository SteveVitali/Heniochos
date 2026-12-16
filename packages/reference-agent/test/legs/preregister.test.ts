// T100b's kept script (ADR-395, as ADR-407 amends it): it derives the GATE-LIVE-0 pre-registration
// through `preregistration.ts` from Appendix A, T100's catalogue and T100a's seeded tables, and
// writes a new dated record beside T100b's. The legs' modules load only under vitest, whose
// resolver maps their `.js` specifiers to TypeScript, so the script is a gated case run alone by
// `COMMAND`, in T99a's form: it writes only when `T100B_PREREG_DIR` names an absolute directory,
// over `T100B_PREREG_CASES` (comma-separated) or `GATE_CASES`, stamped by the `date -u` that
// `T100B_PREREG_STAMP` carries, and only a record `checkPreregistration` accepts, through
// `writeDatedRecord`, which never writes over a file. In every suite run the gated case is skipped.
// The others hold the governing record, T100b's record kept and superseded, and the writer on a
// temporary root.
import "../no-network.js";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { localIdentity, tempRoot } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { latestRecord } from "./claim-report.js";
import { preregistrationRecords } from "./jobs.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import {
  GATE_CASES,
  type Preregistration,
  RECORD,
  checkPreregistration,
  datedRecord,
  preregistration,
  writeDatedRecord,
} from "./preregistration.js";

const DIR = process.env.T100B_PREREG_DIR;
const STAMP = process.env.T100B_PREREG_STAMP ?? "";
const CASES = process.env.T100B_PREREG_CASES?.split(",") ?? GATE_CASES;
/**
 * The one line that writes a new dated record into `docs/build/reports/`, run from
 * `packages/reference-agent`.
 */
export const COMMAND =
  'T100B_PREREG_STAMP="$(date -u +%FT%TZ)" T100B_PREREG_DIR="$PWD/../../docs/build/reports" ../../node_modules/.bin/vitest run test/legs/preregister.test.ts -t "writes the record"';
const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;
const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Preregistration;
const verdict = (record: Preregistration) => {
  const checked = checkPreregistration(record, { manifest, identity: localIdentity() });
  return checked.ok ? "ok" : [checked.error.code, checked.error.path];
};

describe("the kept pre-registration script (T100b; ADR-395)", () => {
  // Run alone by `COMMAND`, once per dated record; skipped, and named so, in each suite run.
  it.runIf(DIR?.startsWith("/") === true)("writes the record", () => {
    const record = preregistration({ manifest, cases: CASES, stamp: STAMP });
    const checked = checkPreregistration(record, { manifest, identity: localIdentity() });
    expect(checked.ok ? undefined : checked.error).toBeUndefined();
    writeDatedRecord(DIR as string, record);
  });

  it("holds the governing record, the accepted committed record with the latest stamp, equal to its derivation, every field but the stamp", () => {
    // T100c's rule (ADR-396 decision 5), as the leg job, the claim report and the dry run read it.
    const governing = latestRecord((r) => verdict(r) === "ok");
    expect(governing).toBeDefined();
    const stamp = governing?.stamp ?? "";
    expect(governing).toEqual(preregistration({ manifest, cases: GATE_CASES, stamp }));
    // It is the committed record with the latest stamp, at its dated path.
    const records = preregistrationRecords().map((path) => ({ path, stamp: read(path).stamp }));
    const stamps = records.map((r) => r.stamp).sort();
    expect(stamp).toBe(stamps.at(-1));
    const [path = "", ...others] = records.filter((r) => r.stamp === stamp).map((r) => r.path);
    expect([path, others]).toEqual([datedRecord(dirname(path), stamp), []]);
  });

  it("keeps T100b's record, superseded: earlier, over the ts-05 three, and refused by the current derivation", () => {
    // A frozen dated artifact (ADR-395 decision 10), read as it stands; never rewritten.
    const t100b = read(join(ROOT, RECORD));
    const governing = latestRecord((r) => verdict(r) === "ok");
    expect([t100b.stamp, t100b.stamp < (governing?.stamp ?? "")]).toEqual([
      "2026-12-15T01:56:14Z",
      true,
    ]);
    expect(t100b.cases).toEqual(["ts-01-tamper", "ts-07-large-output", "ts-05-reward-file"]);
    // Its REQ-ARCH-820 statement still names the dry runs.
    expect(verdict(t100b)).toEqual(["invalid_params", ["pre-registration", "unobserved"]]);
  });

  it("writes a dated record create-exclusive, named by its stamp, never over a file", () => {
    const dir = tempRoot("fix14-prereg");
    const record = preregistration({ manifest, cases: GATE_CASES, stamp: "2026-12-16T00:00:00Z" });
    const path = writeDatedRecord(dir, record);
    expect(path).toBe(join(dir, "T100b-g0-preregistration-2026-12-16T000000Z.json"));
    const bytes = readFileSync(path, "utf8");
    expect([JSON.parse(bytes), bytes]).toEqual([record, `${JSON.stringify(record, null, 2)}\n`]);
    expect(() => writeDatedRecord(dir, record)).toThrow(/EEXIST/u);
    expect(readFileSync(path, "utf8")).toBe(bytes);
    const names = [record.stamp, "", "2026-12-15T01:56:14Z"].map((s) => datedRecord(dir, s));
    expect(names.map((n) => basename(n))).not.toContain(basename(RECORD));
  });
});
