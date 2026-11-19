// T4 AC3 (REQ-SCOPE-103): the sweep is registered in LV-11 and in no hosted-CI workflow, and a check
// fails if a hosted workflow invokes it.
import { describe, expect, it } from "vitest";
import registry from "../lv11/registry.mjs";
import { checkHostedCi, notHostedCheck, sweepScripts } from "../sweeps/hosted-ci.mjs";
import { repo } from "./repo.mjs";

const workflow = (step) =>
  `name: ci\non: [workflow_dispatch]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n${step}\n`;
const PACKAGE = {
  name: "x",
  private: true,
  scripts: {
    test: "vitest run",
    lv11: "node tooling/lv11/run.mjs",
    "sweep:confidentiality": "node tooling/sweeps/confidentiality.mjs",
    precheck: "pnpm sweep:confidentiality && pnpm test",
    "sweep:secrets": "node tooling/sweeps/secrets.mjs",
  },
};

describe("the confidentiality sweep is never a hosted-CI job (AC3)", () => {
  it("fails on a hosted workflow that invokes the sweep, an alias of it, its variables or LV-11", () => {
    const { root } = repo({
      "package.json": PACKAGE,
      ".github/workflows/direct.yml": workflow(
        "      - run: node tooling/sweeps/confidentiality.mjs --staged",
      ),
      ".github/workflows/alias.yaml": workflow("      - run: pnpm run sweep:confidentiality"),
      ".github/workflows/transitive.yml": workflow("      - run: pnpm precheck"),
      ".github/workflows/terms.yml": workflow(
        "      - env:\n          CONF_TERMS: ${{ secrets.TERMS }}\n        run: pnpm test",
      ),
      ".github/workflows/lv11.yml": workflow("      - run: pnpm lv11"),
      ".gitlab-ci.yml":
        "sweep:\n  script:\n    - bash docs/planning/tools/confidentiality-sweep.sh\n",
      ".github/workflows/fine.yml": workflow(
        "      - run: pnpm test\n      - run: pnpm sweep:secrets",
      ),
      "docs/notes.md": "Run `pnpm lv11` and `pnpm sweep:confidentiality` locally.\n",
    });
    expect(sweepScripts(root).sort()).toEqual(["lv11", "precheck", "sweep:confidentiality"]);
    expect(
      checkHostedCi(root)
        .map((f) => `${f.rule} ${f.code} ${f.path}:${f.line}`)
        .sort(),
    ).toEqual([
      "REQ-SCOPE-103 hosted-ci-invokes-sweep .github/workflows/alias.yaml:8",
      "REQ-SCOPE-103 hosted-ci-invokes-sweep .github/workflows/direct.yml:8",
      "REQ-SCOPE-103 hosted-ci-invokes-sweep .github/workflows/lv11.yml:8",
      "REQ-SCOPE-103 hosted-ci-invokes-sweep .github/workflows/terms.yml:9",
      "REQ-SCOPE-103 hosted-ci-invokes-sweep .github/workflows/transitive.yml:8",
      "REQ-SCOPE-103 hosted-ci-invokes-sweep .gitlab-ci.yml:3",
    ]);
  });

  it("passes a repository whose hosted workflows run no sweep", () => {
    const { root } = repo({
      "package.json": PACKAGE,
      ".github/workflows/fine.yml": workflow("      - run: pnpm test"),
    });
    expect(notHostedCheck.run({ root })).toEqual({ findings: [] });
  });

  it("registers the sweep and the T4 checks in the LV-11 entry point, each with a loadable check", async () => {
    const t4 = [
      "scope-103.confidentiality-sweep",
      "scope-103.not-hosted",
      "arch-1504.term-list-digest",
      "scope-104.overlap-scan",
      "scope-107.secret-scan",
    ];
    expect(registry.filter((e) => t4.includes(e.id)).map((e) => [e.id, e.requirements])).toEqual([
      ["scope-103.confidentiality-sweep", ["REQ-SCOPE-103", "REQ-SCOPE-102"]],
      ["scope-103.not-hosted", ["REQ-SCOPE-103"]],
      ["arch-1504.term-list-digest", ["REQ-ARCH-1504"]],
      ["scope-104.overlap-scan", ["REQ-SCOPE-104"]],
      ["scope-107.secret-scan", ["REQ-SCOPE-107"]],
    ]);
    for (const e of registry.filter((x) => t4.includes(x.id))) {
      const mod = await import(
        new URL(e.module, new URL("../lv11/registry.mjs", import.meta.url)).href
      );
      expect(typeof mod[e.export].run).toBe("function");
    }
  });
});
