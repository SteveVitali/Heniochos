// T27 AC9: compose's docs page has its knob, data-only and kit sections, naming the T27 surface, with
// the neutral confidentiality phrase, and shows its example (examples/compose/plan.ts) as it is; R9
// compiles and runs that example on the bare loop, and the kit's S1 checks its imports.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const PAGE = readFileSync(fileURLToPath(new URL("../README.md", import.meta.url)), "utf8");

describe("compose's docs page (T27 sections)", () => {
  it("names the knob, data-only and credential rules and the kit, in order, with the neutral phrase", () => {
    const at = ["## Knobs", "## Plans are data", "## Conformance kit"].map((h) => PAGE.indexOf(h));
    expect(at.every((i) => i > 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    for (const name of [
      "KnobSpec",
      "knob_undeclared",
      "knob_value_invalid",
      "knob_spec_invalid",
      "configDigest",
      "dormant",
      "researchOnly",
      "research_only_refused",
      "COMPOSE_KNOBS",
      "KnobRegistration",
      "readKnobs",
      "knobParity",
      "plan_not_data",
      "exec_not_argv",
      "SandboxedExecRequest",
      "credential_value",
      "credentialChecks",
      "credentialIssues",
      "plan_artifact_mismatch",
      "krn-221.conformance-kits",
    ]) {
      expect(PAGE, name).toContain(`\`${name}`);
    }
    expect(PAGE).toContain("This package contains no third-party proprietary material.");
    expect(PAGE).not.toMatch(/prior project|predecessor|earlier codebase/i);
  });

  it("shows the adopter example as it is", () => {
    expect(/## Example[\s\S]*?```ts\n([\s\S]*?)```/.exec(PAGE)?.[1]).toBe(
      readFileSync(
        fileURLToPath(new URL("../../../examples/compose/plan.ts", import.meta.url)),
        "utf8",
      ),
    );
  });
});
