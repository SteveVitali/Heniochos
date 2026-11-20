import "./no-network.js";
// T69 AC6: the tools part's docs page names the built-ins' surface and shows the kit's adopter as it
// is, so its snippet is the code the kit's S2 runs against the bare loop's fixtures.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BUILTIN_TOOLS } from "@heniochos/tools";

const read = (p: string) =>
  readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");

describe("the tools docs page", () => {
  it("names the built-ins' surface and shows the adopter as it is", () => {
    const page = read("README.md");
    for (const name of [
      ...BUILTIN_TOOLS,
      "codingTools",
      "executor",
      "prepare",
      "sha256",
      "classifyShell",
      "READONLY_COMMAND_FORMS",
      "SEARCH_CAPS",
      "DEFAULT_OUTPUT_BUDGET",
      "SpillSeam",
      "CODING_KNOBS",
      "stopKindOf",
      "timeoutOutcome",
    ]) {
      expect(page, name).toContain(`\`${name}`);
    }
    expect(/```ts\n([\s\S]*?)```/u.exec(page)?.[1]).toBe(read("test/adopter.ts"));
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/iu);
  });
});
