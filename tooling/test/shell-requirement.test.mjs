// T69, D-T56-6 (ADR-206, ADR-239; K3:1249, AC-K3-15): the `shell` built-in's exec requirement, as the
// tools part states it, read by authority's shipped presets. `tools` and `authority` import neither
// the other (package-graph.csv rows 26 and 15), so the agreement is checked here, over the built
// packages: a `command` call is `/bin/sh` with opaque commands, which `coding@1`'s grant permits and
// `read-only@1`'s forbid denies; each argv form of READONLY_COMMAND_FORMS that a prefix can hold is
// permitted by `readonly-commands@1`, and `find` (whose exclusions no prefix can state) is not. A
// forbid beats a permit, as decideEffect's steps order them; with neither, the default is deny.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";

const tools = await import(join(REPO_ROOT, "packages/tools/dist/index.js"));
const authority = await import(join(REPO_ROOT, "packages/authority/dist/index.js"));
const { READONLY_COMMAND_FORMS } = await import(
  join(REPO_ROOT, "packages/contracts/dist/authority/index.js")
);

const ROOT = "/work";
const SPILL = { store: async () => ({}), bind: async () => ({}), read: async () => ({}) };
const coding = tools.codingTools(
  { root: ROOT, fence: { holder: "holder-1", generation: 1 } },
  { spill: SPILL },
);
const shell = coding.source.tools.find((d) => d.id === "shell");
const requirement = (args) => shell.authority.requires(args)[0];
const verdict = (preset, req) => {
  const x = authority.expandPresets([preset], [ROOT]);
  expect(x.ok, preset).toBe(true);
  if (x.value.forbids.some((f) => authority.contains(f.capability, req))) {
    return "deny";
  }
  const permit = x.value.grants.some(
    (g) => g.mode === "permit" && authority.contains(g.capability, req),
  );
  return permit ? "permit" : "default-deny";
};

describe("the shell requirement under the shipped presets (D-T56-6)", () => {
  it("a command call is /bin/sh opaque: permitted under coding@1, denied under read-only@1", () => {
    const req = requirement({ command: "ls -la" });
    expect(req.scope).toMatchObject({ program: "/bin/sh", commands: "opaque" });
    expect(verdict("heniochos/preset/coding@1", req)).toBe("permit");
    expect(verdict("heniochos/preset/read-only@1", req)).toBe("deny");
    expect(verdict("heniochos/preset/readonly-commands@1", req)).toBe("default-deny");
  });

  it("readonly-commands@1 permits each read-only argv form the classifier lowers, and no find", () => {
    for (const f of READONLY_COMMAND_FORMS) {
      const args = { argv: [...f.argv, "x"] };
      expect(tools.classifyShell(args), f.argv.join(" ")).toBe("observe");
      expect(
        verdict("heniochos/preset/readonly-commands@1", requirement(args)),
        f.argv.join(" "),
      ).toBe(f.without ? "default-deny" : "permit");
    }
    expect(tools.classifyShell({ argv: ["find", ".", "-delete"] })).toBe("irreversible");
  });
});
