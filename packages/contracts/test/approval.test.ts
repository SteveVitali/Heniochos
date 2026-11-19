// AC3 (REQ-ARCH-205; SD-035; ADR-057; spec §0.1 item 1): the approval schemas equal the adopted
// `heniochos/approval-continuation@4` body and its overlays. The comparison reads the adopted body's
// TypeScript blocks with the checker and compares every type it declares with the generated type of
// the same name: per union branch (paired by its literal discriminants) the member names, their
// optionality and every literal value, recursing into the body's anonymous object members. The leaves
// the body names but does not declare are opaque, so only their presence is compared.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { beforeAll, describe, expect, expectTypeOf, it } from "vitest";
import type {
  ApprovalContinuation,
  AuthenticatedSubmission,
  DecisionPoint,
} from "../src/authority/index.js";
import {
  APPROVAL_EVENT_BODIES,
  APPROVAL_FEATURE,
  APPROVAL_REVISION,
} from "../src/authority/index.js";
import { check, kindTable } from "../src/index.js";
import { schemaSources } from "../src/schemas.js";
import { approvalSources } from "../src/sources/approval.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, recordRef, runRef, scope } from "./support/values.js";

const REPO = join(PACKAGE_DIR, "..", "..");
const read = (path: string) => readFileSync(join(REPO, path), "utf8");
const BODY = "docs/design/X1r4_artifacts/approval-contract.md";
const csv = (path: string) => {
  const [head, ...rows] = read(path)
    .trim()
    .split("\n")
    .map(
      (l) =>
        l
          .match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)
          ?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "")) ?? [],
    );
  return rows.map((r) => Object.fromEntries((head as string[]).map((h, i) => [h, r[i] ?? ""])));
};
const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
/** Composition fragments of the body, compared through the types that use them, and its two scalar aliases. */
const FRAGMENTS = new Set([
  "IssuedBase",
  "CallerDecisionBase",
  "DispatchBase",
  "NoGrantConsumption",
  "ActualGrantConsumption",
  "Revision",
  "ScopeKind",
]);
/** Generic declarations, compared at the instantiation the body uses. */
const INSTANTIATED: Record<string, string> = {
  CurrentDenial: "CurrentDenial<'issuance'>",
  ScopedLookup: "ScopedLookup<unknown>",
};
/** The body's identity wrappers: `Immutable<T>` embeds T read-only; the others are T. */
const IDENTITY = ["Immutable", "NonEmpty", "Known"];
/** S3's `Grant` (S3:596–602), which `QualifiedSourceGrant` spreads: its members, with the body's leaves opaque. */
const SOURCE_GRANT = `interface SourceGrant { id: unknown; kind: unknown; scope: unknown; mode: 'permit' | 'ask'; approvalClass?: 'routine' | 'principal' | 'human-interactive'; issuer: 'operator' | 'user' | 'authority'; origin: 'operator-policy' | 'user-policy' | 'preset' | 'definition-request' | 'approval' | 'parent' | 'self-narrowing'; parent?: unknown; uses?: number; expiresAt?: unknown; holder: unknown; provenance: unknown }`;

type Program = {
  checker: ts.TypeChecker;
  adopted: Map<string, ts.Type>;
  generated: Map<string, ts.Type>;
  declared: string[];
};
let program: Program;

function build(): Program {
  const blocks = [...read(BODY).matchAll(/```ts\n([\s\S]*?)```/g)]
    .map((m) => m[1] as string)
    .join("\n");
  const sf = ts.createSourceFile("body.ts", blocks, ts.ScriptTarget.Latest, true);
  const declared = sf.statements
    .filter(
      (s): s is ts.TypeAliasDeclaration | ts.InterfaceDeclaration =>
        ts.isTypeAliasDeclaration(s) || ts.isInterfaceDeclaration(s),
    )
    .map((s) => s.name.text);
  const used = new Map<string, boolean>();
  const visit = (n: ts.Node): void => {
    if (ts.isTypeReferenceNode(n) && ts.isIdentifier(n.typeName)) {
      used.set(n.typeName.text, (used.get(n.typeName.text) ?? false) || !!n.typeArguments);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  const builtin = new Set(["Omit", "Promise", "SourceGrant", ...IDENTITY, ...declared]);
  const leaves = [...used]
    .filter(([n]) => !builtin.has(n))
    .map(
      ([n, generic]) => `type ${n}${generic ? "<T = unknown>" : ""} = { readonly __leaf: "${n}" };`,
    );
  const adoptedText = [
    blocks,
    SOURCE_GRANT,
    ...IDENTITY.map((n) => `type ${n}<T> = T;`),
    ...leaves,
    ...declared.map((n) => `export type Adopted_${n} = ${INSTANTIATED[n] ?? n};`),
  ].join("\n");
  const names = declared.filter((n) => !FRAGMENTS.has(n));
  const probeText = [
    `import type * as G from "../src/authority/index.js";`,
    ...names.map(
      (n) =>
        `export type Generated_${n} = G.${INSTANTIATED[n] ? INSTANTIATED[n].replace(/<.*>/, n === "ScopedLookup" ? "<unknown>" : "") : n};`,
    ),
  ].join("\n");
  const config = ts.getParsedCommandLineOfConfigFile(
    join(PACKAGE_DIR, "tsconfig.json"),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic() {
        // The config's diagnostics are read from the parse's result.
      },
    },
  );
  const adoptedPath = join(PACKAGE_DIR, "test", "__adopted__.ts");
  const probePath = join(PACKAGE_DIR, "test", "__generated__.ts");
  const virtual = new Map([
    [adoptedPath, adoptedText],
    [probePath, probeText],
  ]);
  const host = ts.createCompilerHost(config!.options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  host.getSourceFile = (f, ...a) =>
    virtual.has(f)
      ? ts.createSourceFile(f, virtual.get(f) as string, ts.ScriptTarget.Latest, true)
      : getSourceFile(f, ...a);
  host.fileExists = (f) => virtual.has(f) || fileExists(f);
  const p = ts.createProgram([adoptedPath, probePath], { ...config!.options, noEmit: true }, host);
  const checker = p.getTypeChecker();
  const aliases = (path: string, prefix: string) =>
    new Map(
      p
        .getSourceFile(path)!
        .statements.filter(ts.isTypeAliasDeclaration)
        .filter((s) => s.name.text.startsWith(prefix))
        .map((s) => [s.name.text.slice(prefix.length), checker.getTypeAtLocation(s.name)]),
    );
  const errors = ts.getPreEmitDiagnostics(p, p.getSourceFile(probePath));
  if (errors.length > 0) {
    throw new Error(ts.flattenDiagnosticMessageText(errors[0]!.messageText, " "));
  }
  return {
    checker,
    adopted: aliases(adoptedPath, "Adopted_"),
    generated: aliases(probePath, "Generated_"),
    declared,
  };
}

const isLiteral = (t: ts.Type) =>
  (t.flags &
    (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral | ts.TypeFlags.BooleanLiteral)) !==
  0;
const members = (t: ts.Type) => (t.isUnion() ? t.types : [t]);
const literalText = (c: ts.TypeChecker, t: ts.Type) => c.typeToString(t);
/** Whether the body declares this member's type in place (an anonymous object), so the comparison recurses into it. */
const anonymous = (t: ts.Type) =>
  members(t).some(
    (m) =>
      (m.flags & ts.TypeFlags.Object) !== 0 &&
      !m.aliasSymbol &&
      !(m.symbol && m.symbol.flags & ts.SymbolFlags.Interface) &&
      (m.symbol?.name === "__type" || m.symbol?.name === "__object"),
  );

/** Differences between an adopted type and a generated one, by path. */
function compare(c: ts.TypeChecker, a: ts.Type, g: ts.Type, path: string, out: string[]): void {
  const literals = (t: ts.Type) =>
    members(t)
      .filter(isLiteral)
      .map((m) => literalText(c, m))
      .sort();
  const al = literals(a);
  const gl = literals(g);
  if (al.length > 0 && JSON.stringify(al) !== JSON.stringify(gl)) {
    out.push(`${path}: literals ${al.join("|")} != ${gl.join("|")}`);
  }
  const objects = (t: ts.Type) =>
    members(t).filter((m) => (m.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0);
  const ao = objects(a);
  const go = objects(g);
  if (ao.length === 0) {
    return;
  }
  if (ao.length !== go.length) {
    return void out.push(`${path}: ${ao.length} branches != ${go.length}`);
  }
  const key = (t: ts.Type) =>
    c
      .getPropertiesOfType(t)
      .map((p) => [p.name, c.getTypeOfSymbol(p)] as const)
      .filter(([, pt]) => isLiteral(pt))
      .map(([n, pt]) => `${n}=${literalText(c, pt)}`)
      .sort()
      .join(",");
  const byKey = new Map(go.map((t) => [key(t), t]));
  for (const branch of ao) {
    const k = key(branch);
    const match = byKey.get(k) ?? (ao.length === 1 ? go[0] : undefined);
    if (!match) {
      out.push(`${path}: no generated branch {${k}}`);
      continue;
    }
    if (branch.aliasSymbol && path !== "") {
      continue;
    } // a named type of the body: compared on its own
    const shape = (t: ts.Type) =>
      c
        .getPropertiesOfType(t)
        .map((p) => `${p.name}${p.flags & ts.SymbolFlags.Optional ? "?" : ""}`)
        .sort();
    if (JSON.stringify(shape(branch)) !== JSON.stringify(shape(match))) {
      out.push(`${path}{${k}}: members ${shape(branch).join(",")} != ${shape(match).join(",")}`);
    }
    for (const p of c.getPropertiesOfType(branch)) {
      const gp = match.getProperty(p.name);
      if (!gp) {
        continue;
      }
      const at = c.getTypeOfSymbol(p);
      const gt = c.getTypeOfSymbol(gp);
      if (literals(at).length > 0 || anonymous(at)) {
        compare(c, at, gt, `${path}.${p.name}`, out);
      }
    }
  }
}

describe("the approval schemas equal the adopted body and overlays (AC3; REQ-ARCH-205)", () => {
  beforeAll(() => {
    program = build();
  }, 120_000);

  it("the comparison reads the effective body: its digest and its overlays' are the ones precedence.json records", () => {
    const precedence = JSON.parse(read("docs/design/X1r5_artifacts/precedence.json")) as {
      canonical_family: string;
      feature: string;
      effective_artifacts: { path: string; sha256: string }[];
    };
    expect(precedence.canonical_family).toBe(APPROVAL_REVISION);
    expect(precedence.feature).toBe(APPROVAL_FEATURE);
    for (const path of [
      BODY,
      "docs/design/X1r4_artifacts/approval-event-overlays.csv",
      "docs/design/X1r4_artifacts/qualified-value-overlays.csv",
    ]) {
      const recorded = precedence.effective_artifacts.find((a) => a.path === path)?.sha256;
      expect(createHash("sha256").update(read(path)).digest("hex"), path).toBe(recorded);
    }
  });

  it("every type the body declares has a generated type with the same members, optionality and literal values", () => {
    const { checker, adopted, generated, declared } = program;
    expect(declared.length).toBeGreaterThan(45);
    const out: string[] = [];
    for (const name of declared.filter((n) => !FRAGMENTS.has(n))) {
      const g = generated.get(name);
      if (!g) {
        out.push(`${name}: not generated`);
      } else {
        compare(checker, adopted.get(name) as ts.Type, g, name, out);
      }
    }
    expect(out).toEqual([]);
  }, 120_000);

  it("the comparison fails on a changed member, optionality or literal (the check is not vacuous)", () => {
    const { checker, adopted, generated } = program;
    const diff = (a: string, g: string) => {
      const out: string[] = [];
      compare(checker, adopted.get(a) as ts.Type, generated.get(g) as ts.Type, a, out);
      return out;
    };
    expect(diff("UseKey", "IssuanceKey").length).toBeGreaterThan(0);
    expect(diff("OnceAuthorization", "CurrentDispatchAuthorization").length).toBeGreaterThan(0);
    expect(diff("ResolutionBody", "PendingIssuance").length).toBeGreaterThan(0);
    expect(diff("V4UseRefusal", "AnswerReceipt").length).toBeGreaterThan(0);
    expect(diff("Issued", "ApprovalUse").length).toBeGreaterThan(0);
    expect(diff("EnforcedDecisionBody", "CallerDecisionBody").length).toBeGreaterThan(0);
  });

  it("each event overlay names its exact body under the family revision and feature; no new event identity", () => {
    const rows = csv("docs/design/X1r4_artifacts/approval-event-overlays.csv");
    const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    expect(rows).toHaveLength(10);
    expect(Object.keys(APPROVAL_EVENT_BODIES).sort()).toEqual(rows.map((r) => r.name).sort());
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    for (const r of rows) {
      expect(r.schema).toBe(APPROVAL_REVISION);
      expect(r.required_feature).toBe(APPROVAL_FEATURE);
      expect(
        kindTable.some((k) => k.kind === r.name),
        r.name,
      ).toBe(true);
      const id = APPROVAL_EVENT_BODIES[r.name as keyof typeof APPROVAL_EVENT_BODIES];
      expect(id).toBe(`heniochos/approval-continuation/${kebab(r.body_type as string)}@1`);
      expect(sources[r.body_type as string]?.$id, r.name).toBe(id);
    }
  });

  it("the use-refusal reasons carry exactly the two qualified-value overlays beside the inherited reasons", () => {
    const values = csv("docs/design/X1r4_artifacts/qualified-value-overlays.csv").map(
      (r) => r.value,
    );
    const { checker, generated } = program;
    const literals = members(generated.get("V4UseRefusal") as ts.Type)
      .filter(isLiteral)
      .map((t) => literalText(checker, t).replaceAll('"', ""));
    expect(literals.sort()).toEqual(values.sort());
  });

  it("every typed event reference names a registered event kind", () => {
    const kinds = new Set<string>();
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) {
        node.forEach(walk);
      } else if (node !== null && typeof node === "object") {
        const p = (node as { properties?: { kind?: { const?: unknown }; record?: unknown } })
          .properties;
        if (p?.record && typeof p.kind?.const === "string") {
          kinds.add(p.kind.const);
        }
        Object.values(node).forEach(walk);
      }
    };
    walk(JSON.parse(JSON.stringify(approvalSources)));
    expect(kinds.size).toBeGreaterThan(10);
    for (const k of kinds) {
      expect(
        kindTable.some((e) => e.kind === k),
        k,
      ).toBe(true);
    }
  });
});

describe("the REQ-ARCH-205 clauses (AC3)", () => {
  const report = JSON.parse(readFileSync(`${PACKAGE_DIR}api/authority.api.json`, "utf8")) as {
    exports: Record<string, unknown>;
  };
  const submission = {
    approval: { scope, id: "approval-1" },
    binding: H("1"),
    request: {
      domain: "scoped-request@1",
      scope,
      epoch: 0,
      digest: `hmac-sha256:${"b".repeat(64)}`,
    },
    choice: { approve: true, scope: "once" },
  };

  it("the answer port stays private: no report exports it, and the public answer takes a typed submission", () => {
    for (const entry of ["index", "run", "compute", "model", "authority"]) {
      const text = readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8");
      expect(text, entry).not.toMatch(/AnswerPort|answerPort|ApprovalAnswer/);
    }
    expectTypeOf<
      Parameters<ApprovalContinuation["answer"]>[1]
    >().toEqualTypeOf<AuthenticatedSubmission>();
    expect(Object.keys(report.exports)).toContain("AuthenticatedSubmission");
  });

  it("a submission is typed: closed members, no principal of its own, a closed scope choice", () => {
    expect(valid(schemaSources.AuthenticatedSubmission, submission)).toBe(true);
    expect(
      valid(schemaSources.AuthenticatedSubmission, { ...submission, principal: "principal-2" }),
    ).toBe(false);
    expect(
      valid(schemaSources.AuthenticatedSubmission, {
        ...submission,
        choice: { approve: "yes", scope: "once" },
      }),
    ).toBe(false);
    expect(
      valid(schemaSources.AuthenticatedSubmission, {
        ...submission,
        choice: { approve: true, scope: "forever" },
      }),
    ).toBe(false);
    expect(
      valid(schemaSources.AuthenticatedSubmission, { ...submission, grant: { kind: "exec" } }),
    ).toBe(false);
  });

  it("revalidation after an answer: an accepted answer is never dispatch authority, and dispatch is re-decided", () => {
    expectTypeOf<Parameters<DecisionPoint["revalidate"]>[2]>().toEqualTypeOf<
      "dispatch" | "resume" | "redispatch" | "compensation"
    >();
    const dispatchAuthorizations = (
      schemaSources.CurrentDispatchAuthorization as unknown as {
        $defs: Record<string, { properties?: { purpose?: { const?: string } } }>;
      }
    ).$defs.CurrentDispatchAuthorization;
    expect(dispatchAuthorizations?.properties?.purpose?.const).toBe("dispatch");
    const grant = (
      schemaSources.GrantAuthorization as unknown as {
        $defs: Record<string, { properties?: { purpose?: { const?: string } } }>;
      }
    ).$defs.GrantAuthorization;
    expect(grant?.properties?.purpose?.const).toBe("issuance-result");
  });

  it("the once retry carries the exact origin entitlement, or fails validation", () => {
    const ref = (kind: string) => ({ kind, record: recordRef });
    const content = {
      origin: scope,
      erasureScope: "es-1",
      epoch: 0,
      digest: `hmac-sha256:${"a".repeat(64)}`,
      digestDomain: "keyed-content@1",
      byteLength: 4,
    };
    const target = {
      effect: { run: runRef, ordinal: 3 },
      intent: ref("effects.effect.intended"),
      attempt: 1,
      args: content.digest,
      requirements: H("2"),
      requirementsRef: content,
      effectClass: "irreversible",
      dispatchScope: { kind: "initial", round: 0 },
    };
    const key = {
      approval: { scope, id: "approval-1" },
      winningAnswer: { scope, id: "answer-1" },
      ordinal: 1,
    };
    const binding = {
      refusedConnection: { scope, id: "egress-1" },
      refusal: ref("egress.connection.refused"),
      originEffect: { run: runRef, ordinal: 2 },
      retryIdentity: { scope, id: "retry-1" },
      target,
      destination: content,
      request: submission.request,
      originalDeadline: "2026-11-12T23:00:00Z",
    };
    const generations = {
      storeEpoch: 0,
      session: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
      placement: 1,
    };
    const once = {
      kind: "once",
      id: { scope, id: "authz-1" },
      issuance: key,
      result: ref("authority.issuance.issued"),
      target,
      scope: content,
      singleUse: true,
      entitlement: { kind: "egress-retry", binding },
      extensions: [],
      generations,
      expiresAt: "2026-11-12T23:00:00Z",
    };
    const schema = schemaSources.OnceAuthorization;
    expect(valid(schema, once)).toBe(true);
    expect(valid(schema, { ...once, entitlement: { kind: "effect-dispatch" } })).toBe(true);
    for (const missing of [
      "refusedConnection",
      "refusal",
      "originEffect",
      "retryIdentity",
      "request",
    ]) {
      const partial = Object.fromEntries(Object.entries(binding).filter(([k]) => k !== missing));
      expect(
        valid(schema, { ...once, entitlement: { kind: "egress-retry", binding: partial } }),
        missing,
      ).toBe(false);
    }
    expect(valid(schema, { ...once, entitlement: { kind: "egress-retry" } })).toBe(false);
    expect(valid(schema, { ...once, singleUse: false })).toBe(false);
    expect(
      valid(schema, {
        ...once,
        entitlement: { kind: "egress-retry", binding: { ...binding, consumed: false } },
      }),
    ).toBe(false);
  });
});
