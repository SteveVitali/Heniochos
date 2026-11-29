// AC2 (REQ-DX-167, REQ-DX-113, REQ-POS-325) and REQ-DX-129: committed API reports per entry point,
// their drift gate, their packed copies, and the public-signature property over them.
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import {
  checkApi,
  checkPacked,
  checkPublicSignatures,
  entryReport,
  generateApi,
  writeApi,
} from "../api/report.mjs";
import { describeArtifact } from "../pack/harness.mjs";
import { fixtureWorkspace, writeTree } from "./helpers.mjs";
import { childEnv } from "./repo.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const entry = (types) => ({ types, default: types.replace(/\.d\.ts$/, ".js") });
const workspace = fixtureWorkspace;
const CONTRACTS = {
  "packages/contracts/package.json": {
    name: "@heniochos/contracts",
    version: "0.1.0",
    type: "module",
    exports: {
      ".": entry("./dist/index.d.ts"),
      "./run": entry("./dist/run/index.d.ts"),
      "./package.json": "./package.json",
    },
    files: ["dist", "api"],
  },
  "packages/contracts/dist/index.d.ts":
    "/** A digest. */\nexport type Digest = string;\nexport declare function wait(ms: number): Promise<void>;\nexport declare const fold: (xs: readonly number[]) => number;\n",
  "packages/contracts/dist/run/index.d.ts":
    'import type { Digest } from "../index.js";\ninterface Hidden { readonly at: Digest }\nexport interface EventSink { append(e: Hidden): void }\nexport {};\n',
  "packages/contracts/api/policy.json": { asyncExports: ["wait"] },
};

describe("API reports (REQ-DX-167, REQ-DX-113)", () => {
  it("reports each entry point from its declarations: kind, text, doc digest, async, and reachable internals", () => {
    const root = workspace(CONTRACTS);
    const dir = join(root, "packages/contracts");
    const r = entryReport(join(dir, "dist/index.d.ts"), dir, {
      name: "@heniochos/contracts",
      entry: ".",
    });
    expect(r.exports.Digest).toEqual({
      kind: "type",
      signature: ["type Digest = string;"],
      doc: expect.stringMatching(/^[0-9a-f]{16}$/),
    });
    expect(r.exports.wait).toMatchObject({ kind: "function", async: true });
    expect(r.exports.fold).toMatchObject({
      kind: "const",
      signature: ["const fold: (xs: readonly number[]) => number;"],
    });
    expect(r.exports.fold.async).toBeUndefined();
    const sub = entryReport(join(dir, "dist/run/index.d.ts"), dir, {
      name: "@heniochos/contracts",
      entry: "./run",
    });
    expect(Object.keys(sub.internal)).toEqual(["Digest", "Hidden"]);
    writeFileSync(
      join(dir, "dist/index.d.ts"),
      readFileSync(join(dir, "dist/index.d.ts"), "utf8").replace("A digest.", "A content digest."),
    );
    const again = entryReport(join(dir, "dist/index.d.ts"), dir, {
      name: "@heniochos/contracts",
      entry: ".",
    });
    expect(again.exports.Digest.signature).toEqual(r.exports.Digest.signature);
    expect(again.exports.Digest.doc).not.toBe(r.exports.Digest.doc);
  });

  it("reports a namespace re-export as itself, naming the entry point it resolves to (T94)", () => {
    const root = workspace({
      ...CONTRACTS,
      "packages/contracts/dist/index.d.ts": `${CONTRACTS["packages/contracts/dist/index.d.ts"]}/** The run seams. */\nexport * as run from "./run/index.js";\n`,
    });
    const dir = join(root, "packages/contracts");
    const r = entryReport(join(dir, "dist/index.d.ts"), dir, {
      name: "@heniochos/contracts",
      entry: ".",
    });
    expect(r.exports.run).toEqual({
      kind: "namespace",
      signature: ['* as run from "./run/index.js";'],
      doc: expect.stringMatching(/^[0-9a-f]{16}$/),
      from: "./run/index.js",
    });
    // The re-exported entry's own declarations are its report's, never walked into this one.
    expect(r.internal).toEqual({});
    expect(r.exports.Digest.kind).toBe("type");
  });

  it("gives each contracts subpath its own report, and fails on a removed, drifted or orphaned one", async () => {
    const root = workspace({
      ...CONTRACTS,
      "packages/ledger/package.json": {
        name: "@heniochos/ledger",
        version: "0.1.0",
        type: "module",
        exports: { ".": entry("./dist/index.d.ts") },
      },
      "packages/ledger/dist/index.d.ts": "export declare const x: 1;\n",
    });
    const { written } = await writeApi(root);
    expect(written.sort()).toEqual([
      "packages/contracts/api/deprecations.json",
      "packages/contracts/api/index.api.json",
      "packages/contracts/api/package.api.json",
      "packages/contracts/api/run.api.json",
      "packages/ledger/api/deprecations.json",
      "packages/ledger/api/index.api.json",
      "packages/ledger/api/package.api.json",
    ]);
    expect(await checkApi(root)).toEqual([]);
    rmSync(join(root, "packages/contracts/api/run.api.json"));
    rmSync(join(root, "packages/ledger/api/index.api.json"));
    expect(await checkApi(root)).toEqual([
      {
        rule: "REQ-DX-113",
        code: "api-report-missing",
        path: "packages/contracts/api/run.api.json",
        line: null,
        column: null,
      },
      {
        rule: "REQ-DX-167",
        code: "api-report-missing",
        path: "packages/ledger/api/index.api.json",
        line: null,
        column: null,
      },
    ]);
    await writeApi(root);
    writeFileSync(
      join(root, "packages/contracts/api/index.api.json"),
      readFileSync(join(root, "packages/contracts/api/index.api.json"), "utf8").replace(
        '"function"',
        '"const"',
      ),
    );
    writeTree(root, {
      "packages/ledger/api/gone.api.json": {},
      "packages/ledger/api/policy.json": {
        unknownKey: 1,
        safetyDefaults: { sandbox: { value: "off", ladder: ["on"] } },
      },
    });
    expect((await checkApi(root)).map((f) => [f.code, f.path])).toEqual([
      ["policy-key-unknown", "packages/ledger/api/policy.json"],
      ["policy-value-invalid", "packages/ledger/api/policy.json"],
      ["api-report-drift", "packages/contracts/api/index.api.json"],
      ["api-report-orphaned", "packages/ledger/api/gone.api.json"],
    ]);
  });

  it("over the composed build, the packed reports and declarations equal the committed ones (REQ-POS-325)", async () => {
    const root = workspace(CONTRACTS);
    await writeApi(root);
    const dir = join(root, "packages/contracts");
    const pack = (name, parts = ["package.json", "dist", "api"]) => {
      const stage = join(root, "stage", name);
      for (const p of parts) {
        cpSync(join(dir, p), join(stage, "package", p), { recursive: true });
      }
      // The stand-in for `pnpm pack`, whose own tar writes no AppleDouble member: without
      // COPYFILE_DISABLE the system tar adds a `._*` member for each file carrying an extended
      // attribute, as every file written on the build host has since 2026-11-25 (T77a ruling 3).
      expect(
        run("tar", ["-czf", join(root, `${name}.tgz`), "-C", stage, "package"], {
          env: childEnv({ COPYFILE_DISABLE: "1" }),
        }).status,
      ).toBe(0);
      return describeArtifact(join(root, `${name}.tgz`));
    };
    expect(checkPacked(root, [pack("good")])).toEqual([]);
    expect(checkPacked(root, [pack("bare", ["package.json", "dist"])]).map((f) => f.code)).toEqual([
      "report-not-packed",
      "report-not-packed",
      "report-not-packed",
      "report-not-packed",
    ]);
    const declarations = readFileSync(join(dir, "dist/run/index.d.ts"));
    writeFileSync(join(dir, "api/run.api.json"), "{}\n");
    writeFileSync(join(dir, "dist/run/index.d.ts"), "export {};\n");
    const stale = pack("stale");
    writeFileSync(join(dir, "dist/run/index.d.ts"), declarations);
    await writeApi(root);
    expect(checkPacked(root, [stale]).map((f) => [f.code, f.path])).toEqual([
      ["packed-report-differs", "packages/contracts/api/run.api.json"],
      ["packed-declarations-differ", "packages/contracts/dist/run/index.d.ts"],
    ]);
  });

  it("finds a leak and an undeclared or stale promise-returning export in the reports (REQ-DX-129)", async () => {
    const root = workspace({
      ...CONTRACTS,
      "packages/contracts/dist/index.d.ts":
        'import type { Readable } from "node:stream";\nexport declare function body(): Readable;\nexport declare function parse(): import("zod").ZodType;\nexport declare function decide(n: number): Promise<number>;\n',
      "packages/contracts/api/policy.json": { asyncExports: ["wait"] },
    });
    const codes = checkPublicSignatures((await generateApi(root)).surfaces).map((f) => f.code);
    expect(codes.sort()).toEqual([
      "async-export-stale",
      "async-export-undeclared",
      "public-signature-leak",
      "public-signature-leak",
    ]);
  });

  it(
    "the real tree: every entry point is reported, packed, leak-free and synchronous outside the declared waits",
    async () => {
      expect(await checkApi(REPO_ROOT)).toEqual([]);
      expect(checkPublicSignatures((await generateApi(REPO_ROOT)).surfaces)).toEqual([]);
    },
    WHOLE_TREE_TIMEOUT_MS,
  );
});
