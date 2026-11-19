// AC10 (SD-002, SD-173): the one LV-11 entry point, its registry and the check-result record.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run, sha256 } from "../lib/common.mjs";
import registry from "../lv11/registry.mjs";
import { locationOnly } from "../lv11/run.mjs";
import { tempDir, writeTree } from "./helpers.mjs";

const ENTRY = join(REPO_ROOT, "tooling/lv11/run.mjs");

/** A registry of synthetic checks, and a composed-build directory with one packed artifact. */
function synthetic(checks) {
  const dir = writeTree(tempDir(), {
    "pass.mjs": "export const check = { run: () => ({ findings: [], details: { seen: 1 } }) };\n",
    "fail.mjs":
      'export const check = { run: () => ({ findings: [{ rule: "SD-002", code: "synthetic-failure", path: "a/b.ts", line: 3, column: 7, match: "MATCHED-TEXT", excerpt: "MATCHED-TEXT" }] }) };\n',
    "throws.mjs": 'export const check = { run: () => { throw new Error("MATCHED-TEXT"); } };\n',
    "notrun.mjs":
      'export const check = { run: () => ({ notRun: "nothing-landed", details: { covered: 0 } }) };\n',
    "badnotrun.mjs":
      'export const check = { run: () => ({ notRun: "Free Text", findings: [] }) };\n',
    "registry.mjs": `export default ${JSON.stringify(checks.map((id) => ({ id: `synthetic.${id}`, requirements: [], module: `./${id}.mjs` })))};\n`,
    "build/package/package.json": { name: "@heniochos/x", version: "0.0.0" },
  });
  expect(
    run("tar", ["-czf", join(dir, "build", "x-0.0.0.tgz"), "-C", join(dir, "build"), "package"])
      .status,
  ).toBe(0);
  const out = join(dir, "record.json");
  const r = run(process.execPath, [
    ENTRY,
    "--registry",
    join(dir, "registry.mjs"),
    "--artifacts",
    join(dir, "build"),
    "--store-id",
    "store-a",
    "--store-id",
    "store-b",
    "--out",
    out,
  ]);
  return {
    status: r.status,
    text: existsSync(out) ? readFileSync(out, "utf8") : "",
    output: r.stdout + r.stderr,
    tarball: join(dir, "build", "x-0.0.0.tgz"),
  };
}

describe("LV-11 entry point", () => {
  it("runs every registered check and exits 0 only when all pass", () => {
    const { status, text } = synthetic(["pass"]);
    expect(status).toBe(0);
    expect(JSON.parse(text).checks).toEqual([
      {
        id: "synthetic.pass",
        requirements: [],
        status: "pass",
        findings: [],
        details: { seen: 1 },
      },
    ]);
  });

  it("exits non-zero on a failing check and writes a record bound to the composed build, findings by location only", () => {
    const { status, text, output, tarball } = synthetic(["pass", "fail", "throws"]);
    expect(status).toBe(1);
    const record = JSON.parse(text);
    expect(record.build).toEqual({
      artifactsFrom: "supplied",
      artifacts: [
        {
          file: "x-0.0.0.tgz",
          name: "@heniochos/x",
          version: "0.0.0",
          sha256: sha256(readFileSync(tarball)),
        },
      ],
      artifactSetSha256: sha256(`${sha256(readFileSync(tarball))}  x-0.0.0.tgz\n`),
      storeIds: ["store-a", "store-b"],
      sourceSha: null,
    });
    expect(record.checks.map((c) => [c.id, c.status])).toEqual([
      ["synthetic.pass", "pass"],
      ["synthetic.fail", "fail"],
      ["synthetic.throws", "error"],
    ]);
    expect(record.checks[1].findings).toEqual([
      { rule: "SD-002", code: "synthetic-failure", path: "a/b.ts", line: 3, column: 7 },
    ]);
    expect(record.summary).toEqual({ total: 3, pass: 1, fail: 1, error: 1, notRun: 0 });
    expect(text).not.toContain("MATCHED-TEXT");
    expect(output).toContain("synthetic.throws: Error at");
    expect(output).not.toContain("MATCHED-TEXT");
  });

  it("records a check with nothing landed as not-run with its reason, never as a pass (REQ-PLAT-411)", () => {
    const { status, text, output } = synthetic(["pass", "notrun"]);
    expect(status).toBe(0);
    const record = JSON.parse(text);
    expect(record.checks[1]).toEqual({
      id: "synthetic.notrun",
      requirements: [],
      status: "not-run",
      reason: "nothing-landed",
      findings: [],
      details: { covered: 0 },
    });
    expect(record.summary).toEqual({ total: 2, pass: 1, fail: 0, error: 0, notRun: 1 });
    expect(output).toContain("NOT-RUN synthetic.notrun (nothing-landed)");
    expect(output).toContain("lv11: 1/2 pass, 1 not-run");
    expect(JSON.parse(synthetic(["badnotrun"]).text).checks[0].status).toBe("error");
  });

  it("reduces any finding to its location fields", () => {
    expect(
      locationOnly({ rule: "REQ-PLAT-101", code: "x", path: "p", line: 0, column: 2.5, text: "t" }),
    ).toEqual({ rule: "REQ-PLAT-101", code: "x", path: "p", line: null, column: null });
    expect(locationOnly({ rule: "free text", code: "x" }).code).toBe("malformed-finding");
    expect(locationOnly({ rule: "SD-002", code: "Has Spaces" }).code).toBe("malformed-finding");
  });

  it("registers a check for each LV-11 row of the platform workspace, with unique ids that load", async () => {
    expect(new Set(registry.map((e) => e.id)).size).toBe(registry.length);
    expect(registry.flatMap((e) => e.requirements)).toEqual(
      expect.arrayContaining([
        "REQ-PLAT-100",
        "REQ-PLAT-101",
        "REQ-PLAT-105",
        "REQ-PLAT-112",
        "REQ-PLAT-232",
        "REQ-SCOPE-106",
        "REQ-DX-108",
        "REQ-DX-132",
        "REQ-ARCH-113",
        "REQ-ARCH-218",
        "REQ-DX-122",
        "REQ-DX-158",
        "REQ-PLAT-226",
        "REQ-SCOPE-312",
        "REQ-SCOPE-102",
        "REQ-SCOPE-103",
        "REQ-SCOPE-104",
        "REQ-SCOPE-107",
        "REQ-ARCH-1504",
        "REQ-ARCH-109",
        "REQ-POS-521",
        "REQ-DX-113",
        "REQ-DX-123",
        "REQ-DX-129",
        "REQ-DX-160",
        "REQ-DX-161",
        "REQ-DX-163",
        "REQ-DX-164",
        "REQ-DX-167",
        "REQ-DX-168",
        "REQ-PLAT-411",
        "REQ-POS-325",
        "REQ-ARCH-913",
        "REQ-PLAT-410",
        "REQ-ARCH-112",
        "REQ-ARCH-916",
        "REQ-DX-100",
        "REQ-DX-101",
        "REQ-DX-102",
        "REQ-DX-103",
        "REQ-DX-104",
        "REQ-DX-105",
        "REQ-DX-106",
        "REQ-DX-109",
        "REQ-DX-120",
        "REQ-DX-121",
        "REQ-DX-150",
        "REQ-DX-162",
        "REQ-SCOPE-302",
      ]),
    );
    for (const e of registry) {
      const mod = await import(
        new URL(e.module, new URL("../lv11/registry.mjs", import.meta.url)).href
      );
      expect(typeof mod[e.export ?? "check"]?.run).toBe("function");
    }
  });
});
