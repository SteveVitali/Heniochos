// REQ-RUN-446 (SD-070; ADR-157; R4 §5.6): components inside the deterministic shell consume only
// recorded inputs. The check reads each listed component's source and fails on a wall-clock read,
// unseeded randomness, a file or environment read, or a network call; strategies' reduce order is
// the projection runner's (position order), held by the ledger's fixture. Later tickets append their
// shell components here (strategies, the guard, the assembler, tool intake, the decision point).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { finding } from "../lib/common.mjs";

const R = "REQ-RUN-446";
/** The shell's components so far: each a source file whose code runs inside the shell. */
export const SHELL_COMPONENTS = [
  {
    path: "packages/contracts/src/run/projection.ts",
    component: "projectEvent, the one way a projection applies an event",
  },
  { path: "packages/ledger/src/search.ts", component: "P-search's reducer" },
  { path: "packages/effects/src/fold.ts", component: "the effect-state fold" },
  { path: "packages/effects/src/plan.ts", component: "the recovery plan derived at intent" },
  { path: "packages/effects/src/replay.ts", component: "inspect and the replay-mode admission" },
];
const CLOCK = new Set(["Date.now", "performance.now", "process.hrtime", "process.uptime"]);
const RANDOM = new Set(["Math.random", "crypto.getRandomValues", "crypto.randomUUID"]);
const MODULES = {
  "unrecorded-file": /^(node:)?(fs|fs\/promises|os|child_process|worker_threads)$/u,
  network: /^(node:)?(net|http|https|http2|dgram|dns|tls)$|^undici$/u,
  randomness: /^(node:)?crypto$/u,
};
const NETWORK_GLOBALS = new Set(["fetch", "XMLHttpRequest", "WebSocket", "EventSource"]);

/** The findings for one source text: [{ code, line, column }]. */
export function shellReads(text, file = "shell.ts") {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const add = (code, node) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    out.push({ code, line: line + 1, column: character + 1 });
  };
  const visit = (node) => {
    if (ts.isPropertyAccessExpression(node)) {
      const name = node.getText(sf).replace(/^globalThis\./u, "");
      if (CLOCK.has(name)) {
        add("wall-clock", node);
      } else if (RANDOM.has(name)) {
        add("randomness", node);
      } else if (name === "process.env") {
        add("unrecorded-file", node);
      }
    } else if (
      (ts.isNewExpression(node) || ts.isCallExpression(node)) &&
      ts.isIdentifier(node.expression)
    ) {
      const callee = node.expression.text;
      if (callee === "Date" && (ts.isCallExpression(node) || (node.arguments ?? []).length === 0)) {
        add("wall-clock", node);
      } else if (NETWORK_GLOBALS.has(callee)) {
        add("network", node);
      }
    } else if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      for (const [code, re] of Object.entries(MODULES)) {
        if (re.test(node.moduleSpecifier.text)) {
          add(code, node);
        }
      }
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      add("dynamic-import", node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** Findings over the tree at `root`: a listed component that is missing, or that reads an unrecorded input. */
export function checkShell(root, components = SHELL_COMPONENTS) {
  const out = [];
  for (const c of components) {
    const file = join(root, c.path);
    if (!existsSync(file)) {
      out.push(finding(R, "shell-component-missing", c.path));
      continue;
    }
    for (const f of shellReads(readFileSync(file, "utf8"), file)) {
      out.push(finding(R, f.code, c.path, f.line, f.column));
    }
  }
  return out;
}

export const deterministicShellCheck = {
  async run({ root }) {
    return { findings: checkShell(root), details: { components: SHELL_COMPONENTS.length } };
  },
};
