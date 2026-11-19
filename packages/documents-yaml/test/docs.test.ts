// T27 AC8 and AC9: documents-yaml depends only on contracts and the pinned parser the package graph
// names, and its docs page names its surface, uses the neutral confidentiality phrase and shows the
// adopter example as it is (R9 compiles and runs that example on the bare loop; S1 checks its imports).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const DIR = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(`${DIR}${p}`, "utf8");

describe("documents-yaml's manifest and docs page", () => {
  it("depends on contracts and the parser the graph pins, exactly", () => {
    const m = JSON.parse(read("package.json")) as Record<string, Record<string, string>>;
    expect(m.dependencies).toEqual({ yaml: "2.9.1" });
    expect(Object.keys(m.peerDependencies ?? {})).toEqual(["@heniochos/contracts"]);
    const row = read("../../docs/2_canonical_spec_artifacts/package-graph.csv")
      .split("\n")
      .find((l) => l.startsWith("documents-yaml,"));
    expect(row).toContain(',contracts,"yaml (2.9.1, L3)",');
  });

  it("names its surface, uses the neutral phrase and shows the example as it is", () => {
    const page = read("README.md");
    for (const name of [
      "createYamlParser",
      "BoundedYamlParser",
      "YamlParser",
      "YAML_REFUSAL_CODES",
      "YAML_DEFAULTS",
      "YAML_PARSER_KNOBS",
      "knobParity",
      "readKnobs",
      "work_deadline_exceeded",
      "schema_ref_not_local",
      "schema_registry_untrusted",
      "krn-221.conformance-kits",
      "arch-901.standalone-set",
    ]) {
      expect(page, name).toContain(`\`${name}`);
    }
    expect(page).toContain("This package contains no third-party proprietary material.");
    expect(page).not.toMatch(/prior project|predecessor|earlier codebase/i);
    expect(/```ts\n([\s\S]*?)```/.exec(page)?.[1]).toBe(
      read("../../examples/documents/frontmatter.ts"),
    );
  });
});
