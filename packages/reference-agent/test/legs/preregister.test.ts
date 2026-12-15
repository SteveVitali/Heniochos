// T100b's kept script (ADR-395): it derives the GATE-LIVE-0 pre-registration through
// `preregistration.ts` from Appendix A, T100's catalogue and T100a's seeded tables, and writes the
// record. The legs' modules load only under vitest, whose resolver maps their `.js` specifiers to
// TypeScript, so the script is a gated case run alone by `COMMAND`, in T99a's form: it writes only
// when `T100B_PREREG_OUT` names an absolute path, stamped by the `date -u` that `T100B_PREREG_STAMP`
// carries, and only a record `checkPreregistration` accepts. `T100B_PREREG_CASES` names another three
// (comma-separated), for a swap's new dated record beside this one. In every suite run the gated case
// is skipped, and the other holds the committed record equal to its derivation but the stamp.
import "../no-network.js";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { localIdentity } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import {
  GATE_CASES,
  type Preregistration,
  RECORD,
  checkPreregistration,
  preregistration,
} from "./preregistration.js";

const OUT = process.env.T100B_PREREG_OUT;
const STAMP = process.env.T100B_PREREG_STAMP ?? "";
const CASES = process.env.T100B_PREREG_CASES?.split(",") ?? GATE_CASES;
/** The one line that writes the committed record, from `packages/reference-agent`. */
export const COMMAND =
  'T100B_PREREG_STAMP="$(date -u +%FT%TZ)" T100B_PREREG_OUT="$PWD/../../docs/build/reports/T100b-g0-preregistration.json" ../../node_modules/.bin/vitest run test/legs/preregister.test.ts -t "writes the record"';
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;

describe("the kept pre-registration script (T100b; ADR-395)", () => {
  // Run alone, by `COMMAND`, at T100b's close: skipped, and named as skipped, in every suite run.
  it.runIf(OUT?.startsWith("/") === true)("writes the record", () => {
    const record = preregistration({ manifest, cases: CASES, stamp: STAMP });
    const checked = checkPreregistration(record, { manifest, identity: localIdentity() });
    expect(checked.ok ? undefined : checked.error).toBeUndefined();
    writeFileSync(OUT as string, `${JSON.stringify(record, null, 2)}\n`);
  });

  it("holds the committed record equal to its derivation, every field but the stamp", () => {
    const path = fileURLToPath(new URL(`../../../../${RECORD}`, import.meta.url));
    const committed = JSON.parse(readFileSync(path, "utf8")) as Preregistration;
    const derived = preregistration({ manifest, cases: GATE_CASES, stamp: committed.stamp });
    expect(committed).toEqual(derived);
    expect(checkPreregistration(committed, { manifest, identity: localIdentity() }).ok).toBe(true);
  });
});
