// T92 AC1 and AC2 (SD-163; ADR-291): every check of the local-task runner's and the identity
// closure's kit-ready cases holds, each by name, so a failing check names itself here as well as in
// the kit's S3; and the closure's schema id starts at @1.
import { createLoopFixture } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { IDENTITY_CLOSURE_SCHEMA, IDENTITY_CLOSURE_SCHEMA_ID } from "../src/index.js";
import { IDENTITY_CASES } from "./identity-cases.js";
import { RUNNER_CASES } from "./runner-cases.js";

describe("the local-task runner's and the identity closure's cases (T92 AC1, AC2)", () => {
  for (const c of [...RUNNER_CASES, ...IDENTITY_CASES]) {
    it(`${c.id}: every check holds`, async () => {
      const checks = await c.run(createLoopFixture());
      expect(checks.length).toBeGreaterThan(0);
      expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
    }, 60_000);
  }

  it("names the closure's schema at @1, under the part's namespace", () => {
    expect(IDENTITY_CLOSURE_SCHEMA_ID).toBe("heniochos/evals/identity-closure@1");
    expect(IDENTITY_CLOSURE_SCHEMA.$id).toBe(IDENTITY_CLOSURE_SCHEMA_ID);
  });
});
