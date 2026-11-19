// REQ-POS-221 (T64a; ADR-221): declared component dependencies are composition metadata, not grants, and
// a capability is obtainable only from the authority broker. The check reads every committed API report
// (`packages/<part>/api/*.api.json`) and follows each function, const and class export's positive
// positions (return types, member types, a method's return, never a parameter) through the declarations
// its package's reports print. An export outside `authority` that yields a capability type fails.
// testkit's stand-ins mint stand-in authorizations for the enforcement points' suites; they pass only
// while every edge to testkit is a dev edge, so none reaches a composed build. Re-read on LV-11 (T106).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { finding, readJson } from "../lib/common.mjs";

const R = "REQ-POS-221";
/** What grants authority: a permit's token, a decision that carries one, and the seams that mint them. */
export const CAPABILITY_TYPES = ["Authorization", "Decision", "DecisionPoint", "Revalidator"];
export const BROKER = "@heniochos/authority";
export const STAND_INS = "@heniochos/testkit";

/** The names `node` yields in a positive position: a reference's name and arguments, a function's return, a member's type. */
function positive(node, out) {
  if (!node) {
    return out;
  }
  if (ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)) {
    const name = ts.isTypeReferenceNode(node) ? node.typeName : node.expression;
    out.add(ts.isQualifiedName(name) ? name.right.text : name.getText());
    for (const a of node.typeArguments ?? []) {
      positive(a, out);
    }
  } else if (ts.isTypeQueryNode(node)) {
    out.add(node.exprName.getText());
  } else if (
    ts.isFunctionTypeNode(node) ||
    ts.isConstructorTypeNode(node) ||
    ts.isFunctionDeclaration(node) ||
    ts.isMethodSignature(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isCallSignatureDeclaration(node) ||
    ts.isGetAccessor(node)
  ) {
    positive(node.type, out);
  } else if (
    ts.isPropertySignature(node) ||
    ts.isPropertyDeclaration(node) ||
    ts.isIndexSignatureDeclaration(node) ||
    ts.isTypeAliasDeclaration(node) ||
    ts.isVariableDeclaration(node)
  ) {
    positive(node.type, out);
  } else if (
    ts.isTypeLiteralNode(node) ||
    ts.isInterfaceDeclaration(node) ||
    ts.isClassDeclaration(node)
  ) {
    for (const h of node.heritageClauses ?? []) {
      for (const t of h.types) {
        positive(t, out);
      }
    }
    for (const m of node.members) {
      positive(m, out);
    }
  } else {
    ts.forEachChild(node, (c) => void positive(c, out));
  }
  return out;
}
/** The root declaration a report signature prints. */
function declaration(signature) {
  const sf = ts.createSourceFile(
    "report.d.ts",
    `declare ${signature.join("\n")}`,
    ts.ScriptTarget.Latest,
    true,
  );
  const s = sf.statements[0];
  return s && ts.isVariableStatement(s) ? s.declarationList.declarations[0] : s;
}

/** Each part's reports: its name, its manifest, and every declaration its reports print, by name. */
export function readParts(root) {
  const base = join(root, "packages");
  const parts = [];
  for (const dir of existsSync(base) ? readdirSync(base) : []) {
    const api = join(base, dir, "api");
    if (!existsSync(join(base, dir, "package.json")) || !existsSync(api)) {
      continue;
    }
    const decls = new Map();
    const exports = [];
    for (const file of readdirSync(api)
      .filter((f) => f.endsWith(".api.json"))
      .sort()) {
      const report = readJson(join(api, file));
      for (const [key, signature] of Object.entries(report.internal ?? {})) {
        decls.set(key.replace(/^.*:/u, ""), signature);
      }
      for (const [name, e] of Object.entries(report.exports ?? {})) {
        decls.set(name, e.signature);
        if (["function", "const", "class"].includes(e.kind)) {
          exports.push({ name, signature: e.signature, path: `packages/${dir}/api/${file}` });
        }
      }
    }
    parts.push({ dir, manifest: readJson(join(base, dir, "package.json")), decls, exports });
  }
  return parts;
}

/** The capability types an export yields, following its package's own declarations. */
export function yields(signature, decls) {
  const found = new Set();
  const seen = new Set();
  const walk = (sig) => {
    for (const name of positive(declaration(sig), new Set())) {
      if (CAPABILITY_TYPES.includes(name)) {
        found.add(name);
      } else if (decls.has(name) && !seen.has(name)) {
        (seen.add(name), walk(decls.get(name)));
      }
    }
  };
  walk(signature);
  return [...found].sort();
}

/** Findings over the tree at `root`: a capability yielded outside the broker, or a stand-in reachable at run time. */
export function checkCapabilities(root) {
  const parts = readParts(root);
  const out = [];
  for (const p of parts) {
    const name = p.manifest.name;
    for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
      if (Object.hasOwn(p.manifest[field] ?? {}, STAND_INS)) {
        out.push(finding(R, "stand-in-runtime-edge", `packages/${p.dir}/package.json`));
      }
    }
    if (name === BROKER || name === STAND_INS) {
      continue;
    }
    for (const e of p.exports) {
      if (yields(e.signature, p.decls).length > 0) {
        out.push(finding(R, "capability-outside-broker", `${e.path}#${e.name}`));
      }
    }
  }
  return {
    findings: out,
    parts: parts.length,
    exports: parts.reduce((n, p) => n + p.exports.length, 0),
  };
}

export const capabilityBrokerCheck = {
  async run({ root }) {
    const { findings, parts, exports } = checkCapabilities(root);
    return {
      findings,
      details: { parts, exports, broker: BROKER, capabilities: CAPABILITY_TYPES },
    };
  },
};
