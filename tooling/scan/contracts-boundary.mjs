// REQ-ARCH-113 (ADR-022): `contracts` holds only types, schemas, seam interfaces and pure contract
// functions, with no I/O, and every cross-plane seam type is declared there. Three rules, with the
// subpath list and the seam homes taken from the built `contracts` (one source):
// - a seam type name is declared in no other workspace package, and in `contracts` only under its
//   home subpath (`src/<name>/`, or directly in `src/` for the root);
// - `contracts` product source imports only its own modules, TypeBox and `node:crypto`;
// - the `contracts` export map names only listed subpaths (and `./package.json`).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { SCOPE, finding, isInside, readJson, rel, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { CODE_FILE, scanSource } from "./imports.mjs";

const R = "REQ-ARCH-113";
const CONTRACTS = `${SCOPE}/contracts`;
/** The non-relative imports `contracts` product source may make: TypeBox and the pure built-in `node:crypto` (also read by its S0 stage). */
export const ALLOWED = /^(typebox(\/[a-z]+)?|node:crypto)$/;
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)__tests__\//;

/** Top-level declarations (interface, type, class, enum, function, variable, namespace) of one file: [{ name, line, column }]. */
export function declarations(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const out = [];
  const add = (id) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(id.getStart(sf));
    out.push({ name: id.text, line: line + 1, column: character + 1 });
  };
  for (const st of sf.statements) {
    if (
      (ts.isInterfaceDeclaration(st) ||
        ts.isTypeAliasDeclaration(st) ||
        ts.isClassDeclaration(st) ||
        ts.isEnumDeclaration(st) ||
        ts.isFunctionDeclaration(st)) &&
      st.name
    ) {
      add(st.name);
    } else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name)) {
          add(d.name);
        }
      }
    } else if (ts.isModuleDeclaration(st) && ts.isIdentifier(st.name)) {
      add(st.name);
    }
  }
  return out;
}

const productFiles = (dir) =>
  walk(join(dir, "src")).filter((f) => CODE_FILE.test(f) && !TEST_FILE.test(f));

/** The subpath a contracts source file sits in: `./<first segment>` for `src/<seg>/…`, else `.`. */
const subpathOf = (dir, file) => {
  const parts = relative(join(dir, "src"), file).split(sep);
  return parts.length > 1 ? `./${parts[0]}` : ".";
};

/** Findings for the tree at `root`, given the list (`subpaths`) and the seam homes (`homes`, name → subpath). */
export function checkContractsBoundary(root, { subpaths, homes }) {
  const out = [];
  const listed = new Set(subpaths);
  for (const m of listMembers(root)) {
    const isContracts = m.name === CONTRACTS;
    for (const file of productFiles(m.dir)) {
      const path = rel(root, file);
      const text = readFileSync(file, "utf8");
      for (const d of declarations(text, file)) {
        if (!Object.hasOwn(homes, d.name)) {
          continue;
        }
        if (!isContracts) {
          out.push(finding(R, "seam-type-outside-contracts", path, d.line, d.column));
        } else if (subpathOf(m.dir, file) !== homes[d.name]) {
          out.push(finding(R, "seam-type-outside-home-subpath", path, d.line, d.column));
        }
      }
      if (!isContracts) {
        continue;
      }
      for (const imp of scanSource(text, file).imports) {
        const s = imp.specifier;
        if (
          s != null && s.startsWith(".")
            ? isInside(m.dir, resolve(dirname(file), s))
            : s != null && ALLOWED.test(s)
        ) {
          continue;
        }
        out.push(finding(R, "contracts-io-import", path, imp.line, imp.column));
      }
    }
    if (!isContracts) {
      continue;
    }
    const manifest = join(m.dir, "package.json");
    const exportsMap = existsSync(manifest) ? (readJson(manifest).exports ?? {}) : {};
    // A string or a conditions-only map exports the root alone; otherwise its keys are the subpaths.
    const keys =
      typeof exportsMap === "string" || !Object.keys(exportsMap).some((k) => k.startsWith("."))
        ? ["."]
        : Object.keys(exportsMap);
    for (const k of keys) {
      if (k !== "./package.json" && !listed.has(k)) {
        out.push(finding(R, "unlisted-contracts-subpath", rel(root, manifest)));
      }
    }
  }
  return out;
}

export const contractsBoundaryCheck = {
  async run({ root }) {
    const entry = join(root, "packages", "contracts", "dist", "index.js");
    if (!existsSync(entry)) {
      throw new Error("contracts is not built");
    }
    const { contractsSubpaths, seamTypeHomes } = await import(pathToFileURL(entry).href);
    return {
      findings: checkContractsBoundary(root, { subpaths: contractsSubpaths, homes: seamTypeHomes }),
    };
  },
};
