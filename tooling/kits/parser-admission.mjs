// T29 (SD-105; ADR-130): the LV-11 leg of REQ-PLAT-228 and REQ-PLAT-229, the exec parser's production
// admission. The parser in `packages/authority` is admitted only while its recorded fixture sets pass:
// the differential set against the reference tokenizer, the adversarial set and the forbid-through-
// opacity set, with the fixtures recorded for the built parser's version (REQ-PLAT-229), and the cases
// that fail opaque and need every literal command and a naming grant for a wrapper or an interpreter
// (REQ-PLAT-228). They run as cases of the authority kit, through CI-11a's runner over the built
// packages. No shell runs: every reference result is recorded data.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { finding } from "../lib/common.mjs";
import { KIT, runKit } from "./standalone.mjs";

/** The kit cases each requirement's admission needs, by S3 scenario id. */
export const PARSER_ADMISSION = Object.freeze({
  "REQ-PLAT-229": [
    "parser-admission.differential",
    "parser-admission.adversarial",
    "parser-admission.forbid-through-opacity",
  ],
  "REQ-PLAT-228": [
    "decomposes-word-only-commands",
    "interpreters-and-wrappers-need-a-naming-grant",
  ],
});
const PACKAGE = "packages/authority";

export const parserAdmissionCheck = {
  async run({ root, workspace = root }) {
    const file = `${PACKAGE}/${KIT}`;
    if (!existsSync(join(root, file))) {
      return { notRun: "parser-not-landed" };
    }
    const dist = join(root, PACKAGE, "dist/index.js");
    if (!existsSync(dist)) {
      return {
        findings: [finding("REQ-PLAT-229", "parser-not-built", `${PACKAGE}/dist/index.js`)],
      };
    }
    const { EXEC_PARSER_VERSION: parser } = await import(pathToFileURL(dist).href);
    const result = await runKit({ root, part: "authority", file, workspace });
    if (result.status !== "ran") {
      return { findings: [finding("REQ-PLAT-229", result.reason, file)] };
    }
    const s3 = result.report.stages.S3.details;
    const cases = {};
    const findings = [];
    for (const [rule, ids] of Object.entries(PARSER_ADMISSION)) {
      for (const id of ids) {
        cases[id] = s3.find((d) => d.name === id)?.outcome ?? "missing";
        if (cases[id] !== "passed") {
          findings.push(
            finding(
              rule,
              cases[id] === "missing" ? "parser-case-missing" : "parser-case-failed",
              file,
            ),
          );
        }
      }
    }
    return { findings, details: { parser: typeof parser === "string" ? parser : null, cases } };
  },
};
