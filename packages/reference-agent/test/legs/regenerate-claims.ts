// T100e's regeneration command (T100d's deliverable 5, moved here by worker ruling 1 for T100d; ADR-399):
// the GATE-LIVE-0 claim report over the leg reports so far, by T100d's `claimReport` unchanged, over the
// latest accepted pre-registration record (`latestRecord`). Each of T101 to T107 runs it over the
// evidence so far, and the run after T107 is GATE-G1's readout input. The legs' modules load only under
// vitest, so the command is a gated case run alone by `COMMAND`, in T100b's form (ADR-395).
// - **Its inputs:** every leg report (`reference-agent.leg-report`) among the JSON files of one
//   directory, read in name order. Any other file there is not read.
// - **Its output** is sealed: the claim report, each input by its repository path (or `<reports>/` and
//   its name, outside the tree) and its digest, and `seal`, the digest of those. A file at the output
//   path whose bytes no longer match its seal was edited by hand: it is refused `hand_edited`, and
//   nothing is written.
// - **Deterministic:** the output is a function of the reports' bytes, the committed record and the
//   spec, so two runs over the same evidence write the same bytes.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { contracts } from "@heniochos/sdk";
import { localIdentity } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { type ClaimReport, claimReport, latestRecord } from "./claim-report.js";
import type { LegReport } from "./evidence.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import { checkPreregistration } from "./preregistration.js";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** The one command, from `packages/reference-agent`: the reports' directory and the output path. */
export const COMMAND =
  'T100E_CLAIMS_REPORTS="<reports directory>" T100E_CLAIMS_OUT="<claim report path>" ../../node_modules/.bin/vitest run test/legs/regenerate-claims.test.ts -t "regenerates the claim report"';

export interface Regeneration {
  readonly record: "reference-agent.claim-regeneration";
  readonly schemaVersion: 1;
  readonly inputs: readonly { readonly path: string; readonly digest: string }[];
  readonly report: ClaimReport;
  readonly seal: string;
}
const sha256 = (text: string) => `sha256:${createHash("sha256").update(text).digest("hex")}`;
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;

/** The text written for `body`: it and its seal, the digest of its own text. */
export function sealed(body: Omit<Regeneration, "seal">): string {
  const seal = sha256(JSON.stringify(body, null, 2));
  return `${JSON.stringify({ ...body, seal }, null, 2)}\n`;
}
/** Whether `text` is a regeneration whose bytes still match its seal. */
export function intact(text: string): boolean {
  try {
    const { seal: _seal, ...body } = JSON.parse(text) as Regeneration;
    return sealed(body) === text;
  } catch {
    return false;
  }
}

/** Regenerates the claim report over the leg reports in `o.reports` into `o.out`, and returns its text. */
export function regenerateClaims(o: {
  readonly reports: string;
  readonly out: string;
}): contracts.Result<string, contracts.Refusal> {
  if (existsSync(o.out) && !intact(readFileSync(o.out, "utf8"))) {
    const why = "the claim report at the output path no longer matches its seal";
    return contracts.err(contracts.refusal("hand_edited", why, ["out"]));
  }
  const inputs = readdirSync(o.reports)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .flatMap((f) => {
      const text = readFileSync(join(o.reports, f), "utf8");
      const report = JSON.parse(text) as LegReport;
      return report.record === "reference-agent.leg-report" ? [{ f, text, report }] : [];
    });
  const record = latestRecord(
    (r) => checkPreregistration(r, { manifest, identity: localIdentity() }).ok,
  );
  if (record === undefined) {
    const why = "no committed pre-registration record is accepted";
    return contracts.err(contracts.refusal("not_admitted", why, ["record"]));
  }
  const claims = claimReport({ reports: inputs.map((i) => i.report), record });
  if (!claims.ok) {
    return claims;
  }
  const at = (path: string) => {
    const rel = relative(ROOT, path);
    return rel.startsWith("..") || rel.startsWith("/") ? `<reports>/${basename(path)}` : rel;
  };
  const text = sealed({
    record: "reference-agent.claim-regeneration",
    schemaVersion: 1,
    inputs: inputs.map((i) => ({ path: at(join(o.reports, i.f)), digest: sha256(i.text) })),
    report: claims.value,
  });
  writeFileSync(o.out, text);
  return contracts.ok(text);
}
