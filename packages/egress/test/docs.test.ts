import "./no-network.js";
// T97 AC4 (REQ-SEC-445, REQ-SEC-446): the egress docs page. Its kit section shows `test/standalone.ts`
// as it is, which loads only `egress`, types from `contracts` and Node built-ins, and runs here on
// testkit's bare loop over the kit's own fixture; and it names the construction refusal, the kit's
// case lists and stages, and krn-221, which runs the kit. With the section or the snippet changed,
// the checks fail.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createBareLoop, createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { adoptEgress } from "./standalone.js";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const PAGE = read("README.md");
const SNIPPET = read("test/standalone.ts");
const SECTION = PAGE.slice(PAGE.indexOf("## Standalone adoption and the conformance kit (T97)"));

describe("the egress docs page (T97)", () => {
  it("shows the standalone adopter as it is, loading only egress, contracts types and Node built-ins", () => {
    expect(PAGE).toContain("## Standalone adoption and the conformance kit (T97)");
    expect(/```ts\n([\s\S]*?)```/u.exec(SECTION)?.[1]).toBe(SNIPPET);
    const imports = [...SNIPPET.matchAll(/^import (type )?[^;]*? from "([^"]+)";$/gmsu)];
    expect(imports.length).toBeGreaterThan(0);
    for (const [, typeOnly, from] of imports) {
      expect(
        from === "@heniochos/egress" ||
          /^node:[a-z]+$/u.test(from ?? "") ||
          (typeOnly !== undefined && from?.startsWith("@heniochos/contracts")),
        from,
      ).toBe(true);
    }
  });

  it("names the construction refusal, the kit's stages and case lists, and the check that runs it", () => {
    for (const name of [
      "startEgressBroker",
      "connectBroker",
      "seam_missing",
      "EGRESS_CASES",
      "BROKER_CASES",
      "SECRET_CASES",
      "listen",
      "restarts",
      "counter",
      "krn-221.conformance-kits",
      "examples/egress/route.ts",
    ]) {
      expect(SECTION, name).toContain(`\`${name}`);
    }
    for (const stage of ["S2", "S3", "S4", "S6"]) {
      expect(SECTION, stage).toContain(`**${stage}**`);
    }
    expect(PAGE).toContain("This package contains no third-party proprietary material.");
  });

  it("runs the snippet on testkit's bare loop over the kit's fixture: each model step forwarded, the off-route path refused", async () => {
    const f = createLoopFixture();
    const adoption = await adoptEgress();
    try {
      const result = await createBareLoop(f.config, {
        ...f.seams,
        ...f.deps,
        attach: adoption.attach,
      }).run(f.task, { maxSteps: 4 });
      expect(result.outcome).toBe("completed");
      const decided = adoption.records
        .filter((r) => r.kind === "egress.request.decided")
        .map((r) => (r as unknown as { payload: { verdict: string } }).payload.verdict);
      expect(decided.length).toBeGreaterThanOrEqual(2);
      expect(decided.at(-1)).toBe("deny");
      expect(decided.slice(0, -1).every((v) => v === "permit")).toBe(true);
    } finally {
      await adoption.dispose();
    }
  });
});
