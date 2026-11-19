// T29 AC5 (SD-105; ADR-130): `plat-229.parser-admission`, the exec parser's production admission on LV-11.
// Over the real tree it runs the authority kit and requires every admission case to pass for the built
// parser's version; over a fixture part whose admission case fails it fails, naming the requirement; and
// it is not-run, never a pass, before the part lands. No shell runs: the fixtures are recorded data.
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { KIT } from "../kits/standalone.mjs";
import { PARSER_ADMISSION, parserAdmissionCheck } from "../kits/parser-admission.mjs";
import { workspace } from "./graph-fixtures.mjs";

const HEAVY = 120_000;
const ids = Object.values(PARSER_ADMISSION).flat();

describe("plat-229.parser-admission", () => {
  it(
    "passes over the real tree: every admission case passed, for the built parser's version",
    async () => {
      const r = await parserAdmissionCheck.run({ root: REPO_ROOT });
      expect(r.findings).toEqual([]);
      expect(r.details.parser).toMatch(/^heniochos\/exec-parser@[0-9]+$/u);
      expect(Object.keys(r.details.cases).sort()).toEqual([...ids].sort());
      expect(Object.values(r.details.cases).every((o) => o === "passed")).toBe(true);
    },
    HEAVY,
  );

  it(
    "fails a part whose admission case fails or is missing, and is not-run before the part lands",
    async () => {
      const scenarios = ids
        .filter((id) => id !== "parser-admission.forbid-through-opacity")
        .map(
          (id) =>
            `{ id: ${JSON.stringify(id)}, run: async () => [{ name: "x", holds: ${id !== "parser-admission.adversarial"} }] }`,
        );
      const kit = `import { attach } from "@heniochos/authority";\nexport const kit = { part: "authority", tier: "C0" as const, adopt: () => attach(), scenarios: [${scenarios.join(", ")}] };\n`;
      const files = {
        "dist/index.js":
          'export const EXEC_PARSER_VERSION = "heniochos/exec-parser@1";\nexport async function attach() { return {}; }\n',
        "dist/index.d.ts":
          "export declare const EXEC_PARSER_VERSION: string;\nexport declare function attach(): Promise<object>;\n",
        "api/index.api.json": { exports: { attach: {}, EXEC_PARSER_VERSION: {} } },
        [KIT]: kit,
      };
      const root = workspace({ contracts: {}, authority: { files } });
      const r = await parserAdmissionCheck.run({ root, workspace: REPO_ROOT });
      expect(r.findings.map((f) => `${f.rule} ${f.code}`).sort()).toEqual([
        "REQ-PLAT-229 parser-case-failed",
        "REQ-PLAT-229 parser-case-missing",
      ]);
      expect(r.details.cases).toMatchObject({
        "parser-admission.adversarial": "failed",
        "parser-admission.forbid-through-opacity": "missing",
        "parser-admission.differential": "passed",
      });
      expect(await parserAdmissionCheck.run({ root: workspace({ contracts: {} }) })).toEqual({
        notRun: "parser-not-landed",
      });
    },
    HEAVY,
  );
});
