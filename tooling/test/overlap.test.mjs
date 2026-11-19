// T4 AC4 (REQ-SCOPE-104): the location-only overlap scan over a synthetic corpus: copied identifiers,
// constants and long word sequences reported at tracked locations only; the index stays in memory;
// nothing is sent anywhere.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { scanSource } from "../scan/imports.mjs";
import {
  distinctiveIdentifier,
  distinctiveNumber,
  distinctiveString,
  scanOverlap,
} from "../sweeps/overlap.mjs";
import { tempDir, writeTree } from "./helpers.mjs";
import { childEnv, repo, snapshot } from "./repo.mjs";

const SENTENCE =
  "the lease holder renews its claim before the quorum window closes so that no second writer ever observes a stale fence token";
const IDENT = "computeQuorumLeaseWindow";
const PUBLIC = "renderWidgetFrameBuffer";

function fixture() {
  const corpus = writeTree(tempDir(), {
    "src/engine.js": `export function ${IDENT}(a) {\n  const seed = 0x5bd1e995;\n  return "7f3a9c2e41b8d6x1zq" + 1597334677 + ${PUBLIC}(a);\n}\n// ${SENTENCE}\nconst day = 86400000, big = 1000000, mask = 4294967295;\nfetch("application/merge-patch+json");\n`,
    LICENSE: `${"permission is hereby granted free of charge to any person obtaining a copy of this software ".repeat(2)}\n`,
    "node_modules/dep/index.js": "export const skippedDependencyIdentifier = 7364918273;\n",
    "pnpm-lock.yaml": "packages:\n  zz-lockfile-only-package-1234567@1.0.0: {}\n",
  });
  const { root } = repo({
    "src/a.ts": `import x from "y";\n\nexport const v = ${IDENT}(1);\n`,
    "src/b.ts": "const h = 0x5BD1E995;\nconst s = '7f3a9c2e41b8d6x1zq';\nconst t = 1597334677;\n",
    "docs/c.md": `# Notes\n\nWe chose a design where ${SENTENCE.toUpperCase()}, which is the rule.\n`,
    "src/common.ts": `const day = 86400000; const big = 1000000; const mask = 4294967295;\nconst f = ${PUBLIC}();\nconst t = "application/merge-patch+json";\nconst skippedDependencyIdentifier = 7364918273;\n// the lease holder renews its claim before the quorum window closes\n`,
    LICENSE: `${"permission is hereby granted free of charge to any person obtaining a copy of this software ".repeat(2)}\n`,
  });
  writeTree(root, {
    "node_modules/lib/index.d.ts": `export declare function ${PUBLIC}(): void;\n`,
  });
  return { root, corpus };
}

const located = (findings) => findings.map((f) => `${f.code} ${f.path}:${f.line}`).sort();
const EXPECTED = [
  "copied-constant src/b.ts:1",
  "copied-constant src/b.ts:2",
  "copied-constant src/b.ts:3",
  "copied-identifier src/a.ts:3",
  "copied-word-sequence docs/c.md:3",
];

describe("the REQ-SCOPE-104 overlap scan (AC4)", () => {
  it("reports a copied identifier, constant and long word sequence by location only, and nothing common", () => {
    const { root, corpus } = fixture();
    const r = scanOverlap({ root, env: { CONF_CORPUS: corpus } });
    expect(r.status).toBe("findings");
    expect(located(r.findings)).toEqual(EXPECTED);
    expect(
      r.findings.every(
        (f) => f.rule === "REQ-SCOPE-104" && Object.keys(f).join() === "rule,code,path,line,column",
      ),
    ).toBe(true);
  });

  it("prints no corpus path or content and writes no file anywhere: the index lives in memory only", () => {
    const { root, corpus } = fixture();
    const tmp = tempDir();
    const before = [snapshot(root, (p) => p.includes("/.git/")), snapshot(corpus), snapshot(tmp)];
    const gitBefore = run("git", ["status", "--porcelain", "--ignored"], {
      cwd: root,
      env: childEnv(),
    }).stdout;
    const inRepo = run(process.execPath, [join(REPO_ROOT, "tooling/sweeps/overlap.mjs")], {
      cwd: root,
      env: childEnv({ CONF_CORPUS: corpus, TMPDIR: tmp }),
    });
    expect(inRepo.status).toBe(1);
    const output = inRepo.stdout + inRepo.stderr;
    expect(
      output
        .split("\n")
        .filter((l) => l.startsWith("REQ-"))
        .map((l) => l.replace(/^REQ-SCOPE-104 (\S+) (\S+?):(\d+):\d+$/, "$1 $2:$3"))
        .sort(),
    ).toEqual(EXPECTED);
    for (const leak of [corpus, IDENT, "5bd1e995", "1597334677", "7f3a9c2e41b8d6x1zq", "quorum"]) {
      expect(output.toLowerCase()).not.toContain(leak.toLowerCase());
    }
    expect([snapshot(root, (p) => p.includes("/.git/")), snapshot(corpus), snapshot(tmp)]).toEqual(
      before,
    );
    expect(
      run("git", ["status", "--porcelain", "--ignored"], { cwd: root, env: childEnv() }).stdout,
    ).toBe(gitBefore);
  });

  it("makes no network call: under a trap on every network route it completes with zero attempts", () => {
    const { root, corpus } = fixture();
    const trap = pathToFileURL(join(REPO_ROOT, "tooling/test/fixtures/deny-network.mjs")).href;
    const probe = `
      const { scanOverlap } = await import(${JSON.stringify(pathToFileURL(join(REPO_ROOT, "tooling/sweeps/overlap.mjs")).href)});
      const r = scanOverlap({ root: process.argv[1], env: { CONF_CORPUS: process.argv[2] } });
      const during = [...globalThis.__network];
      try { await fetch("http://127.0.0.1:9/"); } catch { /* denied */ }
      try { (await import("node:net")).connect(9, "127.0.0.1"); } catch { /* denied */ }
      console.log(JSON.stringify({ findings: r.findings.length, during, after: globalThis.__network }));`;
    const r = run(
      process.execPath,
      ["--import", trap, "--input-type=module", "-e", probe, root, corpus],
      { env: childEnv() },
    );
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({
      findings: EXPECTED.length,
      during: [],
      after: ["fetch", "net.connect"],
    });
  });

  it("imports no network module, directly or through the modules it loads", () => {
    const seen = new Set();
    const visit = (file) => {
      if (seen.has(file)) {
        return;
      }
      seen.add(file);
      for (const { specifier } of scanSource(readFileSync(file, "utf8"), file).imports) {
        expect(specifier, file).toBeTypeOf("string");
        expect(specifier, file).not.toMatch(
          /^(node:)?(net|tls|http|https|http2|dns|dgram|undici|worker_threads|inspector)(\/|$)/,
        );
        expect(
          specifier.startsWith(".") || specifier.startsWith("node:"),
          `${file}: ${specifier}`,
        ).toBe(true);
        if (specifier.startsWith(".")) {
          visit(resolve(dirname(file), specifier));
        }
      }
    };
    visit(join(REPO_ROOT, "tooling/sweeps/overlap.mjs"));
    expect(seen.size).toBeGreaterThan(1);
  });

  it("fails closed without the operator's corpus", () => {
    const { root } = fixture();
    expect(scanOverlap({ root, env: {} })).toEqual({
      status: "setup",
      findings: [
        {
          rule: "REQ-SCOPE-104",
          code: "corpus-not-supplied",
          path: null,
          line: null,
          column: null,
        },
      ],
    });
    for (const p of ["relative/corpus", join(tempDir(), "absent")]) {
      expect(scanOverlap({ root, env: { CONF_CORPUS: p } }).findings[0].code).toBe(
        "corpus-unreadable",
      );
    }
    const empty = writeTree(tempDir(), {
      "image.bin": Buffer.from([0, 1, 2]).toString("latin1"),
      "node_modules/x.js": "const a = 1;\n",
    });
    expect(scanOverlap({ root, env: { CONF_CORPUS: empty } })).toMatchObject({
      status: "setup",
      findings: [{ code: "corpus-empty" }],
    });
  });

  it("keeps to distinctive identifiers, constants and strings", () => {
    expect(
      [IDENT, "max_retry_backoff_ms", "parseHttp2Frame", "getElementById"].map(
        distinctiveIdentifier,
      ),
    ).toEqual([true, true, true, true]);
    expect(["toString", "x", "MAX_VALUE", "createServer"].map(distinctiveIdentifier)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(["1597334677", "0x5bd1e995", "123457"].map(distinctiveNumber)).toEqual([
      true,
      true,
      true,
    ]);
    expect(
      ["1000000", "4294967295", "65536", "86400000", "3600000", "99999", "120000"].map(
        distinctiveNumber,
      ),
    ).toEqual([false, false, false, false, false, false, false]);
    expect(
      ["7f3a9c2e41b8d6x1zq", "heniochos/credential-patterns@1"].map(distinctiveString),
    ).toEqual([true, true]);
    expect(
      [
        "application/json-patch",
        "https://example.com/v2/abc123",
        "2026-11-12T08:29:48Z",
        "aaaaaaaaaaaaaaaaaaaa",
      ].map(distinctiveString),
    ).toEqual([false, false, false, false]);
  });
});
