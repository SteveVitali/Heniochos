import "./no-network.js";
// T61 AC3's static half (REQ-POS-613, REQ-SEC-100, -102): read from source, as T60a's guard reads its
// tests. No module of the backend starts a process except `src/spawn.ts`; that module imports only
// `spawn` and `execFile`, and each starts one of two fixed absolute paths, never through a shell; every
// command a placement runs goes through `runSandboxed`. Each mutation below fails with its finding.
// T82a (ADR-272): a long-lived command starts through `startSandboxed`, at the same one call site
// (`launch`) as a one-shot command; a session started from another path or through a shell fails.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = new URL("../../src/macos/", import.meta.url).pathname;
const PROCESS_MODULES = new Set([
  "node:child_process",
  "child_process",
  "node:cluster",
  "cluster",
  "node:worker_threads",
  "worker_threads",
]);
const STARTERS = new Set([
  "spawn",
  "spawnSync",
  "exec",
  "execSync",
  "execFile",
  "execFileSync",
  "fork",
]);
const FIXED: Readonly<Record<string, string>> = {
  SANDBOX_EXEC: "/usr/bin/sandbox-exec",
  PROCESS_TABLE: "/bin/ps",
};

/** The findings over a set of source files, by file name. */
export function spawnFindings(files: ReadonlyMap<string, string>): string[] {
  const out: string[] = [];
  for (const [name, text] of files) {
    const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
    const starters = new Set<string>();
    const constants = new Map<string, string>();
    const visit = (n: ts.Node): void => {
      if (
        ts.isImportDeclaration(n) &&
        ts.isStringLiteral(n.moduleSpecifier) &&
        PROCESS_MODULES.has(n.moduleSpecifier.text)
      ) {
        if (name !== "spawn.ts") {
          out.push(`${name}: imports ${n.moduleSpecifier.text}`);
        }
        const b = n.importClause?.namedBindings;
        if (!b || !ts.isNamedImports(b) || n.importClause?.name) {
          out.push(`${name}: a whole-module process import`);
        } else {
          for (const e of b.elements) {
            const imported = (e.propertyName ?? e.name).text;
            if (imported === "spawn" || imported === "execFile") {
              starters.add(e.name.text);
            } else {
              out.push(`${name}: imports ${imported}`);
            }
          }
        }
      }
      if (
        ts.isCallExpression(n) &&
        (n.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(n.expression) && n.expression.text === "require"))
      ) {
        out.push(`${name}: a computed or required import`);
      }
      if (
        ts.isVariableDeclaration(n) &&
        ts.isIdentifier(n.name) &&
        n.initializer &&
        ts.isStringLiteral(n.initializer)
      ) {
        constants.set(n.name.text, n.initializer.text);
      }
      if (
        ts.isPropertyAssignment(n) &&
        ts.isIdentifier(n.name) &&
        n.name.text === "shell" &&
        n.initializer.kind !== ts.SyntaxKind.FalseKeyword
      ) {
        out.push(`${name}: a shell option that is not false`);
      }
      if (
        ts.isPropertyAccessExpression(n) &&
        ts.isIdentifier(n.expression) &&
        n.expression.text === "process" &&
        ["binding", "dlopen"].includes(n.name.text)
      ) {
        out.push(`${name}: process.${n.name.text}`);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    const calls = (n: ts.Node): void => {
      if (
        ts.isCallExpression(n) &&
        ts.isIdentifier(n.expression) &&
        (starters.has(n.expression.text) || STARTERS.has(n.expression.text)) &&
        (starters.has(n.expression.text) || name === "spawn.ts")
      ) {
        const first = n.arguments[0];
        const fixed =
          first &&
          ts.isIdentifier(first) &&
          Object.hasOwn(FIXED, first.text) &&
          constants.get(first.text) === FIXED[first.text];
        if (!fixed) {
          out.push(`${name}: a process started from ${first ? first.getText(sf) : "nothing"}`);
        }
      }
      ts.forEachChild(n, calls);
    };
    calls(sf);
  }
  return out;
}

/** How many calls of the function named `name` the source makes, read from its syntax tree. */
function callsOf(text: string, name: string): number {
  let n = 0;
  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === name
    ) {
      n += 1;
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile("x.ts", text, ts.ScriptTarget.Latest, true));
  return n;
}

const sources = (): Map<string, string> =>
  new Map(
    readdirSync(SRC)
      .filter((f) => f.endsWith(".ts"))
      .map((f) => [f, readFileSync(join(SRC, f), "utf8")]),
  );

/**
 * `text` without its whitespace and its trailing commas (a comma before `)`, `]` or `}`), with each kept
 * character's offset in `text`: a read that a reformat cannot change (T65a, BM-TEST-01).
 */
function squeeze(text: string): { text: string; at: number[] } {
  const isSpace = (c: string | undefined): boolean => c !== undefined && /\s/u.test(c);
  const chars: string[] = [];
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (isSpace(text[i])) {
      continue;
    }
    if (text[i] === ",") {
      let next = i + 1;
      while (isSpace(text[next])) {
        next++;
      }
      if (text[next] !== undefined && ")]}".includes(text[next] as string)) {
        continue;
      }
    }
    chars.push(text[i] as string);
    at.push(i);
  }
  return { text: chars.join(""), at };
}
/** `text` with its first occurrence of `from`, read squeezed, replaced by `to`; null when there is none. */
function replaceSqueezed(text: string, from: string, to: string): string | null {
  const anchor = squeeze(from).text;
  const body = squeeze(text);
  const start = body.text.indexOf(anchor);
  if (start < 0) {
    return null;
  }
  const first = body.at[start] ?? 0;
  const last = body.at[start + anchor.length - 1] ?? 0;
  return text.slice(0, first) + to + text.slice(last + 1);
}

describe("no spawn path bypasses sandbox-exec (AC3, static)", () => {
  it("finds no finding over the package source", () => {
    expect(spawnFindings(sources())).toEqual([]);
  });
  it("runs every placement command through runSandboxed with the rendered profile, and the probe's no-op too", () => {
    const backend = sources().get("backend.ts") as string;
    expect(backend.match(/runSandboxed\(/gu)?.length).toBe(2);
    expect(squeeze(sources().get("spawn.ts") ?? "").text).toContain(
      squeeze('spawn(SANDBOX_EXEC, ["-p", run.profile, "--", ...run.argv]').text,
    );
  });
  it("starts a long-lived command at the one start site too: spawn.ts has one spawn call, reached by both starters, and the backend starts sessions only through startSandboxed", () => {
    const spawnTs = sources().get("spawn.ts") as string;
    const backend = sources().get("backend.ts") as string;
    expect([callsOf(spawnTs, "spawn"), callsOf(spawnTs, "execFile")]).toEqual([1, 1]);
    expect(callsOf(spawnTs, "launch")).toBe(2);
    for (const site of ['launch(run, "ignore")', 'launch(run, "pipe")']) {
      expect(squeeze(spawnTs).text, site).toContain(squeeze(site).text);
    }
    expect([callsOf(backend, "runSandboxed"), callsOf(backend, "startSandboxed")]).toEqual([2, 1]);
  });
  const mutate = (file: string, from: string, to: string) => {
    const files = sources();
    const mutated = replaceSqueezed(files.get(file) as string, from, to);
    expect(mutated, `${file} contains ${from}`).not.toBeNull();
    files.set(file, mutated ?? "");
    return spawnFindings(files);
  };
  it.each([
    [
      "backend.ts",
      'import { runSandboxed } from "./spawn.js";',
      'import { runSandboxed } from "./spawn.js";\nimport { spawn } from "node:child_process";',
      "backend.ts: imports node:child_process",
    ],
    [
      "spawn.ts",
      "spawn(SANDBOX_EXEC,",
      'spawn("/bin/sh",',
      'spawn.ts: a process started from "/bin/sh"',
    ],
    [
      "spawn.ts",
      'export const SANDBOX_EXEC = "/usr/bin/sandbox-exec";',
      'export const SANDBOX_EXEC = "sandbox-exec";',
      "spawn.ts: a process started from SANDBOX_EXEC",
    ],
    [
      "spawn.ts",
      "execFile(PROCESS_TABLE,",
      "execFile(run,",
      "spawn.ts: a process started from run",
    ],
    ["spawn.ts", "shell: false", "shell: true", "spawn.ts: a shell option that is not false"],
    [
      "spawn.ts",
      'import { execFile, spawn } from "node:child_process";',
      'import { execFile, fork, spawn } from "node:child_process";',
      "spawn.ts: imports fork",
    ],
    [
      "host.ts",
      'import { readFileSync, statSync } from "node:fs";',
      'import { readFileSync, statSync } from "node:fs";\nconst cp = await import("node:child_process");',
      "host.ts: a computed or required import",
    ],
    [
      "spawn.ts",
      'const child = launch(run, "pipe");',
      'const child = spawn(run.argv[0], run.argv.slice(1), { stdio: "pipe" });',
      "spawn.ts: a process started from run.argv[0]",
    ],
    [
      "spawn.ts",
      'const child = launch(run, "pipe");',
      'const child = spawn(SANDBOX_EXEC, ["-p", run.profile, "--", ...run.argv], { shell: true, stdio: "pipe" });',
      "spawn.ts: a shell option that is not false",
    ],
  ])("%s mutated (%s) fails", (file, from, to, finding) => {
    expect(mutate(file, from, to)).toContain(finding);
  });
});
