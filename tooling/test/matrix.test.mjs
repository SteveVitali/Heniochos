// AC5 (REQ-PLAT-100): the Node-line matrix definition and line resolution.
import { chmodSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { checkDefinition, readMatrix, requiredLines, resolveLine } from "../matrix/node-lines.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const { def } = readMatrix(REPO_ROOT);
const without = (major) => ({ lines: def.lines.filter((l) => l.major !== major) });

describe("Node-line matrix (REQ-PLAT-100)", () => {
  it("lists the v24 floor and the v26 reference, and the definition check passes", () => {
    expect(def.lines.map((l) => [l.major, l.role])).toEqual(
      expect.arrayContaining([
        [24, "floor"],
        [26, "reference"],
      ]),
    );
    expect(checkDefinition(def)).toEqual([]);
  });

  it("fails when either supported line is missing or loses its role", () => {
    expect(checkDefinition(without(24)).map((f) => f.code)).toEqual(["line-missing"]);
    expect(checkDefinition(without(26)).map((f) => f.code)).toEqual(["line-missing"]);
    const swapped = {
      lines: def.lines.map((l) => ({ ...l, role: l.major === 24 ? "reference" : "floor" })),
    };
    expect(checkDefinition(swapped).map((f) => f.code)).toEqual([
      "line-role-mismatch",
      "line-role-mismatch",
    ]);
  });

  it("keeps v24 required until its end-of-life date, and v26 after it", () => {
    expect(requiredLines(new Date("2028-04-30T12:00:00Z")).map((l) => l.major)).toEqual([24, 26]);
    expect(requiredLines(new Date("2028-05-01T00:00:00Z")).map((l) => l.major)).toEqual([26]);
  });

  it("resolves a line only to its toolchain binary, and only when it reports that major", () => {
    const root = writeTree(tempDir(), {
      ".toolchain/a/bin/node": "#!/bin/sh\necho v22.1.0\n",
      ".toolchain/b/bin/node": "#!/bin/sh\necho v26.1.0\n",
    });
    for (const d of ["a", "b"]) {
      chmodSync(join(root, ".toolchain", d, "bin", "node"), 0o755);
    }
    expect(resolveLine(root, { major: 26, binary: { toolchain: "b" } })).toEqual({
      node: join(root, ".toolchain/b/bin/node"),
      version: "v26.1.0",
    });
    expect(resolveLine(root, { major: 26, binary: { toolchain: "a" } })).toBeNull();
    expect(resolveLine(root, { major: 24, binary: { toolchain: "node-v24" } })).toBeNull();
    expect(resolveLine(root, { major: 26, binary: {} })).toBeNull();
  });

  it("runs this suite on the line the matrix selected", () => {
    // Under turbo (TURBO_HASH set) the wrapper must have selected this very binary.
    if (process.env.TURBO_HASH) {
      expect(process.env.HENIOCHOS_NODE_VERSION).toBe(process.version);
    }
  });
});
