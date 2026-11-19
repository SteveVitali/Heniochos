// T10a (ADR-056, amending ADR-023; related to REQ-DX-122 and REQ-DX-113): the generated types name
// the registered sources they contain. AC1(a): a fixture registry prints to an expected text. AC1(b):
// re-expanding every name in the real `contracts` types reproduces the fully expanded derivation byte
// for byte, and no other subtree prints as a candidate. AC2: every alias is identical
// (`toEqualTypeOf`) to `DeepReadonly<Static<source>>`, and a dropped member or `readonly` fails.
// AC3: `UsageRecord` and `CostRecord` inline none of the shared references. AC4: the references do
// not depend on the registry order, and a regeneration is byte-identical. AC1(b), AC2 and AC4 share
// one derivation of the real tree, made once in `beforeAll`.
import { readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";
import { REPO_ROOT, run } from "../lib/common.mjs";
import { DEEP_READONLY, TYPES, derive } from "../schema/pipeline.mjs";
import { copyFromRepo, tempDir, writeTree } from "./helpers.mjs";
import { WHOLE_TREE_TIMEOUT_MS } from "./whole-tree.mjs";

const C = "packages/contracts";
const CONTRACTS = join(REPO_ROOT, C);
const PIPELINE = join(REPO_ROOT, "tooling", "schema", "pipeline.mjs");
const TSC = join(REPO_ROOT, "node_modules", "typescript", "bin", "tsc");
const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed, removeComments: true });
const parse = (text) => ts.createSourceFile("types.ts", text, ts.ScriptTarget.Latest, true);
const aliasesOf = (sf) =>
  new Map(sf.statements.filter(ts.isTypeAliasDeclaration).map((d) => [d.name.text, d]));
const triples = (refs) => refs.map((r) => `${r.alias} ${r.path} ${r.name}`).sort();

/**
 * The re-expansion of a generated module: each name of one of its aliases is replaced by that
 * alias's own re-expanded type. `print(node)` prints a node of the module re-expanded.
 */
function reexpansion(text) {
  const sf = parse(text);
  const aliases = aliasesOf(sf);
  const memo = new Map();
  const isName = (n) =>
    ts.isTypeReferenceNode(n) &&
    ts.isIdentifier(n.typeName) &&
    !n.typeArguments &&
    aliases.has(n.typeName.text);
  const visit = (n) =>
    isName(n) ? alias(n.typeName.text) : ts.visitEachChild(n, visit, ts.nullTransformationContext);
  const alias = (name) => {
    if (!memo.has(name)) {
      memo.set(
        name,
        ts.visitEachChild(aliases.get(name).type, visit, ts.nullTransformationContext),
      );
    }
    return memo.get(name);
  };
  const print = (node) =>
    printer.printNode(ts.EmitHint.Unspecified, visit(node), sf).replaceAll("    ", "  ");
  let file = text;
  for (const d of [...aliases.values()].reverse()) {
    file = file.slice(0, d.type.getStart(sf)) + print(d.type) + file.slice(d.type.end);
  }
  return { sf, aliases, isName, print, file };
}

/**
 * The module as an innermost-first naming would print one occurrence: the first name whose own
 * type holds a name is replaced by that type as named, so the outer type sits inline, partly named.
 */
function namedInnermostFirst(text) {
  const { sf, aliases, isName } = reexpansion(text);
  const holdsName = (n) => isName(n) || (ts.forEachChild(n, holdsName) ?? false);
  for (const [alias, d] of aliases) {
    let target;
    const find = (n) => {
      if (target) {
        return;
      }
      if (!isName(n)) {
        ts.forEachChild(n, find);
      } else if (holdsName(aliases.get(n.typeName.text).type)) {
        target = n;
      }
    };
    ts.forEachChild(d.type, find);
    if (!target) {
      continue;
    }
    const swap = (n) =>
      n === target
        ? aliases.get(target.typeName.text).type
        : ts.visitEachChild(n, swap, ts.nullTransformationContext);
    const printed = printer
      .printNode(ts.EmitHint.Unspecified, swap(d.type), sf)
      .replaceAll("    ", "  ");
    return {
      alias,
      name: target.typeName.text,
      text: text.slice(0, d.type.getStart(sf)) + printed + text.slice(d.type.end),
    };
  }
  return null;
}

/** The candidates of a fully expanded module by the rule (expanded print → name), derived independently of the pipeline. */
function candidatesOf(expanded) {
  const sf = parse(expanded);
  const named = (n) =>
    (ts.isTypeLiteralNode(n) && n.members.some((m) => !ts.isIndexSignatureDeclaration(m))) ||
    (ts.forEachChild(n, named) ?? false);
  const groups = new Map();
  for (const [name, d] of aliasesOf(sf)) {
    const text = printer.printNode(ts.EmitHint.Unspecified, d.type, sf).replaceAll("    ", "  ");
    if (named(d.type)) {
      groups.set(text, [...(groups.get(text) ?? []), name]);
    }
  }
  return new Map(
    [...groups].filter(([, names]) => names.length === 1).map(([text, [name]]) => [text, name]),
  );
}

/** Every finding of the naming rule over a generated module and its fully expanded form (AC1(b)). */
function namingFindings(text, expanded) {
  const findings = [];
  const r = reexpansion(text);
  if (r.file !== expanded) {
    findings.push("re-expansion differs from the expanded derivation");
  }
  const candidates = candidatesOf(expanded);
  const candidateNames = new Set(candidates.values());
  for (const [alias, d] of r.aliases) {
    if (r.isName(d.type)) {
      findings.push(`${alias}: its root is a name`);
    }
    const visit = (node) => {
      if (ts.isImportTypeNode(node) || ts.isQualifiedName(node)) {
        findings.push(`${alias}: a qualified name`);
      }
      if (r.isName(node)) {
        if (!candidateNames.has(node.typeName.text)) {
          findings.push(`${alias}: names ${node.typeName.text}, not a candidate`);
        }
        return;
      }
      const inlined = ts.isTypeNode(node) ? candidates.get(r.print(node)) : undefined;
      if (inlined) {
        findings.push(`${alias}: inlines ${inlined}`);
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(d.type, visit);
  }
  return findings;
}

/** The identity probe of the package at `dir`, built the way `deriveTypes` builds its probe: every diagnostic it raises. */
function identityDiagnostics(dir, names) {
  const config = ts.getParsedCommandLineOfConfigFile(
    join(dir, "tsconfig.json"),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
  );
  const probe = join(dir, "src", "__identity__.ts");
  const text = [
    'import type { Static } from "typebox";',
    'import { expectTypeOf } from "vitest";',
    'import type * as Generated from "./generated/types.js";',
    'import type { schemaSources } from "./schemas.js";',
    `export ${DEEP_READONLY}`,
    ...[...names.keys()].map(
      (n) =>
        `expectTypeOf<Generated.${n}>().toEqualTypeOf<DeepReadonly<Static<(typeof schemaSources)[${JSON.stringify(n)}]>>>();`,
    ),
  ].join("\n");
  const host = ts.createCompilerHost(config.options);
  const { getSourceFile, fileExists } = host;
  host.getSourceFile = (f, ...a) =>
    f === probe
      ? ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true)
      : getSourceFile.call(host, f, ...a);
  host.fileExists = (f) => f === probe || fileExists.call(host, f);
  const program = ts.createProgram([probe], { ...config.options, noEmit: true }, host);
  return ts
    .getPreEmitDiagnostics(program)
    .map((d) => `${d.file ? d.file.fileName.slice(dir.length + 1) : "(global)"} TS${d.code}`);
}

const FIXTURE_SOURCES = `import { type TSchema, Type } from "typebox";
const object = <P extends Record<string, TSchema>>(properties: P, $id?: string) => Type.Object(properties, { additionalProperties: false, ...($id ? { $id } : {}) });
const options = ($id?: string) => ($id ? { $id } : {});
const scope = ($id?: string) => object({ tenant: Type.String(), epoch: Type.Integer() }, $id);
const ref = ($id?: string) => object({ scope: scope(), id: Type.String() }, $id);
const shape = ($id?: string) => Type.Union([object({ kind: Type.Literal("circle"), radius: Type.Number() }), object({ kind: Type.Literal("square"), side: Type.Number() })], options($id));
const pair = ($id?: string) => Type.Union([object({ side: Type.Literal("left") }), object({ side: Type.Literal("right") })], options($id));
const label = ($id?: string) => Type.String({ minLength: 1, ...options($id) });
const tally = ($id?: string) => Type.Record(Type.String(), Type.Integer(), options($id));
const twin = ($id?: string) => object({ value: Type.Number() }, $id);
export const schemaSources = {
  Scope: scope("heniochos/fixture/scope@1"),
  Ref: ref("heniochos/fixture/ref@1"),
  Entry: object({ ref: ref(), scopes: Type.Array(scope()), note: label() }, "heniochos/fixture/entry@1"),
  Shape: shape("heniochos/fixture/shape@1"),
  Pair: pair("heniochos/fixture/pair@1"),
  Label: label("heniochos/fixture/label@1"),
  Tally: tally("heniochos/fixture/tally@1"),
  Left: twin("heniochos/fixture/left@1"),
  Right: twin("heniochos/fixture/right@1"),
  Holder: object(
    {
      shape: shape(),
      shapes: Type.Array(shape()),
      pair: pair(),
      either: Type.Union([pair(), Type.Literal("none")]),
      scope: Type.Optional(scope()),
      maybe: Type.Optional(shape()),
      tally: tally(),
      twins: Type.Array(twin()),
      name: label(),
      choice: Type.Union([ref(), Type.Null()]),
      byName: Type.Record(Type.String(), scope()),
      tagged: Type.Unsafe<string & { readonly tenant: string; readonly epoch: number }>(Type.String()),
    },
    "heniochos/fixture/holder@1",
  ),
} as const;
`;

const FIXTURE_TYPES = `// Generated by tooling/schema/pipeline.mjs from src/schemas.ts (REQ-DX-122; ADR-023). Do not edit it:
// run \`pnpm schemas\` to regenerate. The drift gate fails when this file differs from a regeneration.

/** Schema \`heniochos/fixture/scope@1\`. */
export type Scope = {
  readonly tenant: string;
  readonly epoch: number;
};

/** Schema \`heniochos/fixture/ref@1\`. */
export type Ref = {
  readonly scope: Scope;
  readonly id: string;
};

/** Schema \`heniochos/fixture/entry@1\`. */
export type Entry = {
  readonly ref: Ref;
  readonly scopes: readonly Scope[];
  readonly note: string;
};

/** Schema \`heniochos/fixture/shape@1\`. */
export type Shape = {
  readonly kind: "circle";
  readonly radius: number;
} | {
  readonly kind: "square";
  readonly side: number;
};

/** Schema \`heniochos/fixture/pair@1\`. */
export type Pair = {
  readonly side: "left";
} | {
  readonly side: "right";
};

/** Schema \`heniochos/fixture/label@1\`. */
export type Label = string;

/** Schema \`heniochos/fixture/tally@1\`. */
export type Tally = {
  readonly [x: string]: number;
};

/** Schema \`heniochos/fixture/left@1\`. */
export type Left = {
  readonly value: number;
};

/** Schema \`heniochos/fixture/right@1\`. */
export type Right = {
  readonly value: number;
};

/** Schema \`heniochos/fixture/holder@1\`. */
export type Holder = {
  readonly scope?: Scope;
  readonly maybe?: Shape;
  readonly shape: Shape;
  readonly shapes: readonly Shape[];
  readonly pair: Pair;
  readonly either: "none" | {
    readonly side: "left";
  } | {
    readonly side: "right";
  };
  readonly tally: {
    readonly [x: string]: number;
  };
  readonly twins: readonly {
    readonly value: number;
  }[];
  readonly name: string;
  readonly choice: null | Ref;
  readonly byName: {
    readonly [x: string]: Scope;
  };
  readonly tagged: string & Scope;
};
`;

describe("generated types name the registered sources they contain (ADR-056)", () => {
  describe("AC1(a): a fixture registry", () => {
    let root;
    beforeAll(() => {
      root = copyFromRepo(tempDir(), "tsconfig.base.json");
      writeTree(root, {
        "pnpm-workspace.yaml": "packages:\n  - packages/*\n",
        "packages/fixture/package.json": {
          name: "@heniochos/fixture",
          version: "0.0.0",
          private: true,
          type: "module",
        },
        "packages/fixture/tsconfig.json": {
          extends: "../../tsconfig.base.json",
          compilerOptions: { rootDir: "src", outDir: "dist" },
          include: ["src"],
        },
        "packages/fixture/src/schemas.ts": FIXTURE_SOURCES,
      });
      symlinkSync(join(REPO_ROOT, "node_modules"), join(root, "node_modules"));
      symlinkSync(
        join(CONTRACTS, "node_modules"),
        join(root, "packages", "fixture", "node_modules"),
      );
      expect(
        run(process.execPath, [TSC, "-p", join(root, "packages", "fixture", "tsconfig.json")])
          .status,
      ).toBe(0);
    }, WHOLE_TREE_TIMEOUT_MS);

    it("prints the expected text: outermost names, roots kept, non-candidates and flattened unions inline", async () => {
      const r = run(process.execPath, [PIPELINE, "--root", root, "--write", "--json"]);
      expect([r.status, JSON.parse(r.stdout).findings]).toEqual([0, []]);
      const text = readFileSync(join(root, "packages", "fixture", TYPES), "utf8");
      expect(text).toBe(FIXTURE_TYPES);
      const { schemaSources } = await import(
        pathToFileURL(join(root, "packages", "fixture", "dist", "schemas.js")).href
      );
      const d = derive(
        join(root, "packages", "fixture"),
        new Map(Object.entries(schemaSources).map(([n, s]) => [n, s.$id])),
      );
      expect(d.text).toBe(text);
      expect(triples(d.references)).toEqual(
        triples([
          { alias: "Ref", path: ".scope", name: "Scope" },
          { alias: "Entry", path: ".ref", name: "Ref" },
          { alias: "Entry", path: ".scopes[]", name: "Scope" },
          { alias: "Holder", path: ".scope?", name: "Scope" },
          { alias: "Holder", path: ".maybe?", name: "Shape" },
          { alias: "Holder", path: ".shape", name: "Shape" },
          { alias: "Holder", path: ".shapes[]", name: "Shape" },
          { alias: "Holder", path: ".pair", name: "Pair" },
          { alias: "Holder", path: ".choice|", name: "Ref" },
          { alias: "Holder", path: ".byName[key]", name: "Scope" },
          { alias: "Holder", path: ".tagged&", name: "Scope" },
        ]),
      );
      expect(d.flattened).toEqual([{ alias: "Holder", path: ".either", name: "Pair" }]);
      expect(namingFindings(d.text, d.expanded)).toEqual([]);
    }, 120_000);
  });

  describe("over the real contracts", () => {
    let names;
    let shared;
    beforeAll(async () => {
      const { schemaSources } = await import(
        pathToFileURL(join(CONTRACTS, "dist", "schemas.js")).href
      );
      names = new Map(Object.entries(schemaSources).map(([n, s]) => [n, s.$id]));
      shared = derive(CONTRACTS, names);
    }, WHOLE_TREE_TIMEOUT_MS);

    it(
      "AC1(b): re-expanding every name reproduces the expanded derivation byte for byte, and no other subtree prints as a candidate",
      () => {
        expect(shared.references.length).toBeGreaterThan(0);
        expect(namingFindings(shared.text, shared.expanded)).toEqual([]);
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "AC1(b): the check fails on a module with no names, and on one named innermost-first",
      () => {
        expect(
          namingFindings(shared.expanded, shared.expanded).some((f) => f.includes(": inlines ")),
        ).toBe(true);
        const innermost = namedInnermostFirst(shared.text);
        expect(namingFindings(innermost.text, shared.expanded)).toEqual([
          `${innermost.alias}: inlines ${innermost.name}`,
        ]);
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "AC2: every generated alias is identical to DeepReadonly<Static<source>>",
      () => {
        expect(identityDiagnostics(CONTRACTS, names)).toEqual([]);
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "AC3: UsageRecord and CostRecord name, and inline none of, the shared references",
      () => {
        const records = ["UsageRecord", "CostRecord"];
        const sharedRefs = [
          "RecordRef",
          "StreamRef",
          "EventRef",
          "RunRef",
          "StoreScope",
          "Quantity",
        ];
        expect([...candidatesOf(shared.expanded).values()]).toEqual(
          expect.arrayContaining(sharedRefs),
        );
        expect(
          namingFindings(shared.text, shared.expanded).filter((f) =>
            records.some((r) => f.startsWith(`${r}:`)),
          ),
        ).toEqual([]);
        const named = (alias) =>
          new Set(shared.references.filter((r) => r.alias === alias).map((r) => r.name));
        expect([
          named("UsageRecord").has("RecordRef"),
          named("CostRecord").has("RecordRef"),
          named("CostRecord").has("Quantity"),
        ]).toEqual([true, true, true]);
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "AC4: the references do not depend on the registry order, and a regeneration is byte-identical",
      () => {
        const entries = [...names];
        for (const order of [
          entries.toReversed(),
          [...entries.filter((_, i) => i % 2), ...entries.filter((_, i) => !(i % 2))],
        ]) {
          expect(triples(derive(CONTRACTS, new Map(order)).references)).toEqual(
            triples(shared.references),
          );
        }
        expect(derive(CONTRACTS, names).text).toBe(shared.text);
        expect(readFileSync(join(CONTRACTS, TYPES), "utf8")).toBe(shared.text);
      },
      WHOLE_TREE_TIMEOUT_MS,
    );
  });

  describe("AC2: on a copy of contracts, a mutant generated type", () => {
    let root;
    let names;
    let original;
    beforeAll(async () => {
      root = copyFromRepo(
        tempDir(),
        "tsconfig.base.json",
        `${C}/package.json`,
        `${C}/tsconfig.json`,
        `${C}/src`,
      );
      symlinkSync(join(REPO_ROOT, "node_modules"), join(root, "node_modules"));
      symlinkSync(join(CONTRACTS, "node_modules"), join(root, C, "node_modules"));
      const { schemaSources } = await import(
        pathToFileURL(join(CONTRACTS, "dist", "schemas.js")).href
      );
      names = new Map(Object.entries(schemaSources).map(([n, s]) => [n, s.$id]));
      original = readFileSync(join(root, C, TYPES), "utf8");
    }, WHOLE_TREE_TIMEOUT_MS);

    // The mutated member: the first one-line, top-level member of a generated alias.
    const member = () => /^ {2}readonly \w+\??: [^\n{(]+;\n/mu.exec(original)[0];
    const mutate = (to) => {
      writeFileSync(join(root, C, TYPES), original.replace(member(), to));
      return identityDiagnostics(join(root, C), names);
    };
    // The identity assertions themselves fail; code that uses the mutated type may fail as well.
    const failsInProbe = (diagnostics) =>
      expect(diagnostics.some((d) => d.startsWith("src/__identity__.ts "))).toBe(true);

    it(
      "starts clean, then fails the identity probe when it drops a member",
      () => {
        expect(identityDiagnostics(join(root, C), names)).toEqual([]);
        failsInProbe(mutate(""));
      },
      WHOLE_TREE_TIMEOUT_MS,
    );

    it(
      "fails the identity probe when it drops a readonly, which mutual assignability would admit",
      () => {
        failsInProbe(mutate(member().replace("readonly ", "")));
      },
      WHOLE_TREE_TIMEOUT_MS,
    );
  });
});
