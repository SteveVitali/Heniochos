// Every user surface is a client of the one Engine interface (REQ-DX-200, REQ-SCOPE-110, -313,
// REQ-ARCH-230; SD-141; T77; ADR-256). Two rules over the workspace:
// - a member whose `package-graph.csv` row is in the Surfaces layer, the sdk composition excepted (it
//   builds the engine), imports Heniochos packages in its product sources only as
//   `@heniochos/contracts/engine`, `@heniochos/contracts` (the shared value types) or `@heniochos/sdk`.
//   Any other part is `surface-reaches-part`; `@heniochos/kernel` and the participant seams of
//   `@heniochos/contracts/harness` carry kernel semantics, `surface-kernel-semantics`;
// - `createEngine` is exported by `kernel` alone: another package's API report naming it is
//   `create-engine-outside-kernel`.
// The surface rule covers the surfaces that have landed (none at T77); its details say which.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SCOPE, finding, rel, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { loadGraph, unscope } from "../graph/graph.mjs";
import { CODE_FILE, packageOf, scanSource } from "../scan/imports.mjs";

const R = "REQ-DX-200";
const ALLOWED = new Set([`${SCOPE}/contracts/engine`, `${SCOPE}/contracts`, `${SCOPE}/sdk`]);
const KERNEL_SEMANTICS = new Set([`${SCOPE}/kernel`, `${SCOPE}/contracts/harness`]);
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;

/** The surface members: the Surfaces layer of the graph, less the sdk composition. */
export function surfaceMembers(root) {
  const graph = loadGraph(root);
  return listMembers(root).filter((m) => {
    const row = graph.row(unscope(m.name));
    return row?.layer === "Surfaces" && row.package !== "sdk";
  });
}

/** Findings for the tree at `root`, and the surfaces it checked. */
export function checkSurfaces(root) {
  const findings = [];
  const surfaces = surfaceMembers(root);
  for (const m of surfaces) {
    const files = walk(join(m.dir, "src")).filter((f) => CODE_FILE.test(f) && !TEST_FILE.test(f));
    for (const file of files) {
      for (const i of scanSource(readFileSync(file, "utf8"), file).imports) {
        const pkg = i.specifier ? packageOf(i.specifier) : null;
        if (!pkg?.startsWith(`${SCOPE}/`) || ALLOWED.has(i.specifier)) {
          continue;
        }
        const code = KERNEL_SEMANTICS.has(i.specifier)
          ? "surface-kernel-semantics"
          : "surface-reaches-part";
        findings.push(finding(R, code, rel(root, file), i.line, i.column));
      }
    }
  }
  for (const m of listMembers(root).filter((x) => x.name !== `${SCOPE}/kernel`)) {
    const api = join(m.dir, "api");
    for (const f of existsSync(api)
      ? readdirSync(api).filter((n) => n.endsWith(".api.json"))
      : []) {
      const exports = JSON.parse(readFileSync(join(api, f), "utf8")).exports ?? {};
      if (Object.hasOwn(exports, "createEngine")) {
        findings.push(finding(R, "create-engine-outside-kernel", rel(root, join(api, f))));
      }
    }
  }
  return { findings, details: { surfaces: surfaces.map((m) => m.name) } };
}

export const surfaceClientsCheck = { run: ({ root }) => checkSurfaces(root) };
