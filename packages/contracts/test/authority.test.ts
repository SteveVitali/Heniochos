// AC1, AC2, AC4, AC5 (REQ-ARCH-203, -206, -207, -208; SD-035, SD-037; ADR-057, ADR-059), and the
// hand-offs D-T5-5 (the envelope's `evidence`) and D-T10-4 (`ExecRequest.authorization`): the
// decision seam sits in `./authority` over sourced records; `capability@2` is exactly the registered
// vocabulary; mediation evidence keeps per-rule grades and no scalar score; the trust evaluator takes
// two arguments, `held` is operational state, and import evidence is never current local authority.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  AdmittedSubject,
  AnswerReceipt,
  Authorization,
  CandidateCapability,
  CapabilityRequirement,
  CurrentDispatchAuthorization,
  IdentityRecord,
  PrincipalAuthSession,
  PrincipalRef,
  ScopedLookup,
  ScopedPrincipalPort,
  TenantRef,
  DecisionPoint,
  EvidenceBundle,
  ExtensionTrustPolicy,
  ImportedAdmission,
  ProjectTrustPolicy,
  TrustEvaluator,
  TrustPolicy,
  TrustVerdict,
  TrustWrapper,
  VerificationEvidence,
} from "../src/authority/index.js";
import {
  CANDIDATE_CAPABILITIES,
  CAPABILITY_KINDS,
  DECISION_BASES,
  IDENTITY_KINDS,
  IDENTITY_STATUSES,
  PRESENCE_VERIFIER_NOT_ADMITTED,
  PRINCIPAL_ACTIONS,
  PRINCIPAL_METHODS,
  TRUST_REFUSAL_CODES,
  WEAKER_MODES,
} from "../src/authority/index.js";
import type { ExecRequest } from "../src/compute/index.js";
import { check, isIdentifier, seamTypeHomes, valueEntries } from "../src/index.js";
import { schemaSources } from "../src/schemas.js";
import {
  AdmissionSelectionSchema,
  AdmittedSubjectSchema,
  CandidateCapabilitySchema,
  CapabilityRequirementSchema,
  DecisionContextSchema,
  DecisionRecordedSchema,
  DecisionRecordedV2Schema,
  DecisionSchema,
  ExtensionTrustPolicySchema,
  IdentityRecordSchema,
  PrincipalAuthSessionSchema,
  ProjectTrustPolicySchema,
  ProposedEffectSchema,
  RequestAuthorizationSchema,
  TrustMaterializationSchema,
  TrustVerdictSchema,
  UnsandboxedExecutionSchema,
} from "../src/sources/authority.js";
import { ExecRequestSchema } from "../src/sources/compute.js";
import { EventEnvelopeSchema } from "../src/sources/envelope.js";
import { MediationEvidenceSchema, mediationEvidence } from "../src/sources/evidence.js";
import { PACKAGE_DIR } from "./support/node.js";
import { H, immutableRef, recordRef, runRef, scope } from "./support/values.js";

const valid = (schema: object, value: unknown) =>
  check(schema, JSON.parse(JSON.stringify(value))).ok;
const report = (entry: string) =>
  JSON.parse(readFileSync(`${PACKAGE_DIR}api/${entry}.api.json`, "utf8")) as {
    exports: Record<string, { kind: string }>;
  };
const registry = (domain: string) =>
  valueEntries.filter((v) => v.domain === domain).map((v) => v.value);
const content = {
  origin: scope,
  erasureScope: "es-1",
  epoch: 0,
  digest: `hmac-sha256:${"a".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 12,
};
const reason = { code: "unverified", schema: { id: "heniochos/reason@1", digest: H("e") } };
const effect = { run: runRef, ordinal: 2 };
const paths = { include: ["/work/**"], except: ["/work/.env"] };
const SCOPES: Record<string, object> = {
  "fs.read": { paths },
  "fs.write": { paths, mode: "modify" },
  exec: {
    program: "git",
    commands: [[["git"], ["status", "diff"]]],
    cwd: paths,
    network: "none",
    pty: false,
  },
  "sandbox.weaken": { mode: "network-direct", placement: "exec" },
  "net.fetch": { hosts: ["api.example.com:443"], methods: ["GET"] },
  "net.connect": { host: "api.example.com", port: 443, protocol: "https", origin: effect },
  "net.search": { provider: "search-1" },
  browser: { origins: ["*.example.com:443"], actions: ["navigate"] },
  "mcp.call": { server: "mcp-1", tool: "read_issue", admitted: true },
  "model.call": { purpose: "turn" },
  "secret.use": { name: "API_TOKEN", destination: ["api.example.com:443"], exposure: "header" },
  "principal.ask": { channel: "terminal" },
  spawn: {
    definition: { kind: "digest", digest: H("1") },
    requestDigest: H("2"),
    carve: immutableRef,
    isolation: "same-sandbox",
  },
  "code.exec": {
    isolate: "quickjs",
    limits: immutableRef,
    bindings: [{ tool: "read", versions: "^1" }],
  },
  "state.write": { store: "memory", owner: "principal-1" },
  "budget.extend": { dimension: "model_calls", by: { coefficient: "10", scale: 0 } },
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
const authorization = {
  scope,
  decision: recordRef,
  effect,
  args: content.digest,
  requirements: H("3"),
  generation: generations,
  expiresAt: "2026-11-12T23:00:00Z",
  singleUse: true,
};
const evidence = (origin: string, detectedBy: string, placement: string) => ({
  origin,
  detectedBy,
  placement,
  coverage: [
    {
      rule: "net.connect:api.example.com",
      grade: "host",
      via: "broker",
      placement: "host",
      layer: "fixture-verified",
      evidence: [recordRef],
      caveats: [reason],
    },
  ],
  completeness: "partial",
  missing: [reason],
});

describe("the decision seam (AC1; SD-035)", () => {
  it("DecisionPoint, DecisionContext and the decision bodies sit in ./authority over records with one source and a committed schema each", () => {
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    const exported = Object.keys(report("authority").exports);
    for (const name of [
      "DecisionContext",
      "Decision",
      "ProposedEffect",
      "Authorization",
      "GenerationTuple",
      "DecisionBody",
      "EnforcedDecisionBody",
      "CallerDecisionBody",
      "DecisionFacts",
    ]) {
      const id = sources[name]?.$id;
      expect(id, name).toMatch(/^heniochos\/[a-z0-9/-]+@1$/);
      expect(
        existsSync(`${PACKAGE_DIR}schemas/${(id as string).slice("heniochos/".length, -2)}.1.json`),
        name,
      ).toBe(true);
      expect(exported, name).toContain(name);
      expect(Object.keys(report("index").exports), name).not.toContain(name);
    }
    expect(exported).toEqual(
      expect.arrayContaining([
        "DecisionPoint",
        "Keystore",
        "ApprovalContinuation",
        "TrustEvaluator",
        "TrustWrapper",
      ]),
    );
    expect(seamTypeHomes.DecisionPoint).toBe("./authority");
    expect(seamTypeHomes.Keystore).toBe("./authority");
  });

  it("types: decide and revalidate are async with call options; verify is pure; an answer receipt is no authorization", () => {
    expectTypeOf<Parameters<DecisionPoint["revalidate"]>[2]>().toEqualTypeOf<
      "dispatch" | "resume" | "redispatch" | "compensation"
    >();
    expectTypeOf<ReturnType<DecisionPoint["verify"]>>().toEqualTypeOf<boolean>();
    expectTypeOf<AnswerReceipt>().not.toMatchTypeOf<Authorization>();
    expectTypeOf<AnswerReceipt>().not.toMatchTypeOf<CurrentDispatchAuthorization>();
    const permit = { verdict: "permit", authorization };
    expect(valid(DecisionSchema, permit)).toBe(true);
    expect(valid(DecisionSchema, { verdict: "permit" })).toBe(false);
    expect(
      valid(DecisionSchema, {
        verdict: "permit",
        authorization: { schema: "heniochos/approval-continuation@4", result: "approved" },
      }),
    ).toBe(false);
  });

  it("residency and approver eligibility are separate members, each closed", () => {
    const context = {
      run: runRef,
      principal: "principal-1",
      residency: "attached",
      approverEligibility: "human",
      generation: generations,
      evaluatedAt: "2026-11-12T22:40:00Z",
      policy: immutableRef,
      budgetAccount: { scope, id: "acct-1" },
      taintFacts: [],
    };
    for (const residency of ["attached", "unattended"]) {
      for (const approverEligibility of ["unattended-deny", "human", "routine-reviewer"]) {
        expect(valid(DecisionContextSchema, { ...context, residency, approverEligibility })).toBe(
          true,
        );
      }
    }
    expect(valid(DecisionContextSchema, { ...context, residency: "unattended-deny" })).toBe(false);
    expect(valid(DecisionContextSchema, { ...context, approverEligibility: "unattended" })).toBe(
      false,
    );
  });
});

describe("capability@2 (AC2; REQ-ARCH-206)", () => {
  it("accepts exactly the registered vocabulary, each kind with its scope; an unknown kind is denied", () => {
    expect([...CAPABILITY_KINDS]).toEqual(registry("capability@2"));
    expect([...WEAKER_MODES]).toEqual(registry("sandbox.weaker-mode@1"));
    expect([...DECISION_BASES]).toEqual(registry("authority.basis@1"));
    expect([...CANDIDATE_CAPABILITIES]).toEqual(registry("X1-candidate-capability"));
    const kinds = (
      CapabilityRequirementSchema.anyOf as unknown as { properties: { kind: { const: string } } }[]
    ).map((b) => b.properties.kind.const);
    expect(kinds).toEqual(registry("capability@2"));
    for (const kind of CAPABILITY_KINDS) {
      expect(valid(CapabilityRequirementSchema, { kind, scope: SCOPES[kind] }), kind).toBe(true);
    }
    for (const kind of [
      "exec.unsandboxed",
      "net.listen",
      "secret.use:selector-fill",
      "fs.delete",
      "_acme.call",
    ]) {
      expect(valid(CapabilityRequirementSchema, { kind, scope: SCOPES.exec }), kind).toBe(false);
    }
    expect(valid(CapabilityRequirementSchema, { kind: "fs.read", scope: SCOPES["fs.write"] })).toBe(
      false,
    );
  });

  it("unsandboxed execution needs both exec and sandbox.weaken{none, exec}: exec alone grants no unsandboxed run", () => {
    const exec = { kind: "exec", scope: SCOPES.exec };
    const weaken = { kind: "sandbox.weaken", scope: { mode: "none", placement: "exec" } };
    expect(valid(UnsandboxedExecutionSchema, { exec, weaken })).toBe(true);
    expect(valid(UnsandboxedExecutionSchema, { exec })).toBe(false);
    expect(
      valid(UnsandboxedExecutionSchema, {
        exec,
        weaken: { ...weaken, scope: { mode: "network-direct", placement: "exec" } },
      }),
    ).toBe(false);
    expect(
      valid(UnsandboxedExecutionSchema, {
        exec,
        weaken: { ...weaken, scope: { mode: "none", placement: "browser" } },
      }),
    ).toBe(false);
    expect(
      valid(CapabilityRequirementSchema, {
        kind: "exec",
        scope: { ...SCOPES.exec, sandbox: "none" },
      }),
    ).toBe(false);
    expect(
      valid(CapabilityRequirementSchema, {
        kind: "exec",
        scope: { ...SCOPES.exec, unsandboxed: true },
      }),
    ).toBe(false);
  });

  it("port exposure and selector-fill are candidates under their own revision and never validate as an outbound or header grant", () => {
    const listen = {
      kind: "net.listen",
      revision: "heniochos/capability-candidate@1",
      scope: {
        placement: "placement-1",
        generation: 1,
        protocol: "http",
        port: 8080,
        audience: ["principal-1"],
        authentication: "required",
        expiresAt: "2026-11-12T23:00:00Z",
      },
    };
    const fill = {
      kind: "secret.use:selector-fill",
      revision: "heniochos/capability-candidate@1",
      scope: {
        name: "LOGIN",
        origins: ["app.example.com:443"],
        selector: content,
        expiresAt: "2026-11-12T23:00:00Z",
      },
    };
    expect(valid(CandidateCapabilitySchema, listen)).toBe(true);
    expect(valid(CandidateCapabilitySchema, fill)).toBe(true);
    expect(valid(CapabilityRequirementSchema, listen)).toBe(false);
    expect(valid(CapabilityRequirementSchema, fill)).toBe(false);
    expect(
      valid(CapabilityRequirementSchema, {
        kind: "net.connect",
        scope: { ...SCOPES["net.connect"], listen: true },
      }),
    ).toBe(false);
    expect(
      valid(CapabilityRequirementSchema, {
        kind: "secret.use",
        scope: { ...SCOPES["secret.use"], selector: content },
      }),
    ).toBe(false);
    expect(
      valid(CandidateCapabilitySchema, {
        kind: "net.listen",
        revision: "heniochos/capability-candidate@1",
        scope: SCOPES["net.connect"],
      }),
    ).toBe(false);
    expect(
      valid(CandidateCapabilitySchema, { ...listen, revision: "heniochos/capability@2" }),
    ).toBe(false);
    expectTypeOf<CandidateCapability>().not.toMatchTypeOf<CapabilityRequirement>();
  });
});

describe("mediation evidence (AC4; REQ-ARCH-203; D-T5-5)", () => {
  it("covers the three origins with mechanism, placement, per-rule grade, layer and caveats; nothing else is an origin", () => {
    for (const e of [
      evidence("mediated", "protocol", "host"),
      evidence("reported", "participant-report", "workload"),
      evidence("reconstructed", "heuristic", "offline"),
    ]) {
      expect(valid(MediationEvidenceSchema, e), e.origin).toBe(true);
    }
    expect(valid(MediationEvidenceSchema, evidence("inferred", "heuristic", "offline"))).toBe(
      false,
    );
    const e = evidence("mediated", "hook", "host");
    expect(
      valid(MediationEvidenceSchema, { ...e, coverage: [{ ...e.coverage[0], grade: "high" }] }),
    ).toBe(false);
    expect(
      valid(MediationEvidenceSchema, { ...e, coverage: [{ ...e.coverage[0], layer: "assumed" }] }),
    ).toBe(false);
    expect(valid(MediationEvidenceSchema, { ...e, safetyScore: 0.9 })).toBe(false);
    expect(
      valid(MediationEvidenceSchema, { ...e, coverage: [{ ...e.coverage[0], score: 3 }] }),
    ).toBe(false);
  });

  it("no type in the authority subpath carries a scalar safety score (API report)", () => {
    const text = readFileSync(`${PACKAGE_DIR}api/authority.api.json`, "utf8");
    expect(text).not.toMatch(/safety|score|rating|trustLevel/i);
    const members = MediationEvidenceSchema.properties as unknown as Record<
      string,
      { type?: string; items?: { properties: Record<string, { type?: string }> } }
    >;
    for (const m of [
      ...Object.values(members),
      ...Object.values(members.coverage?.items?.properties ?? {}),
    ]) {
      expect(["number", "integer"]).not.toContain(m.type);
    }
  });

  it("the envelope carries it as `evidence` under the same schema id, and a proposed effect carries the same record", () => {
    expect((EventEnvelopeSchema as unknown as { $id: string }).$id).toBe(
      "heniochos/event-envelope@1",
    );
    expect((EventEnvelopeSchema.required as string[]).includes("evidence")).toBe(true);
    expect(JSON.stringify(EventEnvelopeSchema.properties.evidence)).toBe(
      JSON.stringify(mediationEvidence()),
    );
    const proposed = {
      effect,
      args: content,
      argsDigest: content.digest,
      requirements: [{ kind: "fs.read", scope: SCOPES["fs.read"] }],
      origin: "model",
      effectClass: "observe",
      preview: content,
      mediation: evidence("mediated", "native", "host"),
    };
    expect(valid(ProposedEffectSchema, proposed)).toBe(true);
    expect(valid(ProposedEffectSchema, { ...proposed, mediation: "mediated" })).toBe(false);
  });
});

describe("the trust evaluator and admission subjects (AC5; REQ-ARCH-207, -208; property evidence, not live-verified)", () => {
  it("types: the evaluator takes exactly two arguments; the wrapper carries the instant; project and extension policies are distinct", () => {
    expectTypeOf<Parameters<TrustEvaluator["evaluate"]>>().toEqualTypeOf<
      [readonly VerificationEvidence[], TrustPolicy]
    >();
    expectTypeOf<ReturnType<TrustEvaluator["evaluate"]>>().toEqualTypeOf<TrustVerdict>();
    expectTypeOf<Parameters<TrustWrapper["materialize"]>[0]>().toEqualTypeOf<EvidenceBundle>();
    expectTypeOf<EvidenceBundle["evaluatedAt"]>().toBeString();
    expectTypeOf<VerificationEvidence["collectedAt"]>().toBeString();
    expectTypeOf<ProjectTrustPolicy>().not.toMatchTypeOf<ExtensionTrustPolicy>();
    expectTypeOf<ExtensionTrustPolicy>().not.toMatchTypeOf<ProjectTrustPolicy>();
    expectTypeOf<ImportedAdmission>().not.toMatchTypeOf<AdmittedSubject>();
    const policy = { identity: immutableRef, scope: "project-distribution", rules: {} };
    expect(valid(ProjectTrustPolicySchema, policy)).toBe(true);
    expect(valid(ExtensionTrustPolicySchema, policy)).toBe(false);
    expect(valid(ExtensionTrustPolicySchema, { ...policy, scope: "operator-extension" })).toBe(
      true,
    );
  });

  it("held is operational state: hold is the wrapper's, never a verdict", () => {
    expect(valid(TrustVerdictSchema, { verdict: "consent", reasons: [] })).toBe(true);
    for (const verdict of ["hold", "held", "permit"]) {
      expect(valid(TrustVerdictSchema, { verdict, reasons: [] }), verdict).toBe(false);
    }
    expect(valid(TrustMaterializationSchema, { kind: "hold", reasons: [reason] })).toBe(true);
    expect(valid(TrustMaterializationSchema, { kind: "hold", reasons: [] })).toBe(false);
  });

  it("executable and service subjects are discriminated; superseded serves only a pinned resume; revocation is its own state", () => {
    const executable = {
      kind: "executable",
      closure: immutableRef,
      installedTree: H("4"),
      transport: H("5"),
    };
    const service = {
      kind: "remote-service",
      endpoint: immutableRef,
      protocol: { id: "heniochos/mcp@1", digest: H("6") },
      credentialAudience: H("7"),
    };
    const subject = (state: string, s: object = executable) => ({
      scope,
      admission: "adm-1",
      subject: s,
      evidence: immutableRef,
      policy: immutableRef,
      state,
    });
    expect(valid(AdmittedSubjectSchema, subject("admitted"))).toBe(true);
    expect(valid(AdmittedSubjectSchema, subject("admitted", service))).toBe(true);
    expect(
      valid(AdmittedSubjectSchema, subject("admitted", { ...service, kind: "executable" })),
    ).toBe(false);
    expect(
      valid(AdmittedSubjectSchema, subject("admitted", { ...executable, endpoint: immutableRef })),
    ).toBe(false);
    const select = (kind: string, state: string) =>
      valid(
        AdmissionSelectionSchema,
        kind === "pinned-resume"
          ? { kind, plan: immutableRef, subject: subject(state) }
          : { kind, subject: subject(state) },
      );
    expect(select("new-selection", "admitted")).toBe(true);
    expect(select("pinned-resume", "admitted")).toBe(true);
    expect(select("pinned-resume", "superseded")).toBe(true);
    expect(select("new-selection", "superseded")).toBe(false);
    for (const state of ["revoked", "held", "proposed", "quarantined"]) {
      expect(select("new-selection", state), state).toBe(false);
      expect(select("pinned-resume", state), state).toBe(false);
    }
  });

  it("an in-process admission carries S6's tcb statement, and the four placement refusals are spelled as REQ-SEC-301 reserves them (T22; ADR-108)", () => {
    const executable = {
      kind: "executable",
      closure: immutableRef,
      installedTree: H("4"),
      transport: H("5"),
    };
    const admitted = {
      scope,
      admission: "adm-1",
      subject: executable,
      evidence: immutableRef,
      policy: immutableRef,
      state: "admitted",
    };
    expect(
      valid(AdmittedSubjectSchema, {
        ...admitted,
        tcb: { inProcess: true, keys: "in-memory-reachable" },
      }),
    ).toBe(true);
    for (const tcb of [
      { inProcess: false, keys: "in-memory-reachable" },
      { inProcess: true },
      { inProcess: true, keys: "none" },
    ]) {
      expect(valid(AdmittedSubjectSchema, { ...admitted, tcb }), JSON.stringify(tcb)).toBe(false);
    }
    expect(
      valid(AdmissionSelectionSchema, {
        kind: "new-selection",
        subject: { ...admitted, tcb: { inProcess: true, keys: "in-memory-reachable" } },
      }),
    ).toBe(true);
    expect([...TRUST_REFUSAL_CODES]).toEqual([
      "trust/not_admitted",
      "trust/digest_mismatch",
      "trust/revoked",
      "trust/scope",
    ]);
    for (const code of TRUST_REFUSAL_CODES) {
      expect(isIdentifier("errorCode", code), code).toBe(true);
    }
  });

  it("import evidence is never current local authority", () => {
    const imported = {
      kind: "import-evidence",
      origin: { originStore: "store-9", run: "run-9", seq: 4, hash: H("8") },
      subject: {
        kind: "executable",
        closure: immutableRef,
        installedTree: H("4"),
        transport: H("5"),
      },
      evidence: immutableRef,
      policy: immutableRef,
      originState: "admitted",
    };
    expect(valid(schemaSources.ImportedAdmission, imported)).toBe(true);
    expect(valid(AdmittedSubjectSchema, imported)).toBe(false);
    expect(valid(AdmissionSelectionSchema, { kind: "new-selection", subject: imported })).toBe(
      false,
    );
  });
});

describe("ExecRequest.authorization (D-T10-4)", () => {
  it("the request carries the decision point's Authorization under its existing schema id", () => {
    expect((ExecRequestSchema as unknown as { $id: string }).$id).toBe("heniochos/exec-request@1");
    expectTypeOf<NonNullable<ExecRequest["authorization"]>>().toEqualTypeOf<Authorization>();
    const request = {
      environment: { allowlist: {}, exposures: [] },
      timeoutMs: 1000,
      stop: "hard",
      fence: { holder: "holder-1", generation: 1 },
      writeSet: "none",
    };
    expect(valid(ExecRequestSchema, request)).toBe(true);
    expect(valid(ExecRequestSchema, { ...request, authorization })).toBe(true);
    expect(
      valid(ExecRequestSchema, {
        ...request,
        authorization: { ...authorization, singleUse: "yes" },
      }),
    ).toBe(false);
    expect(valid(ExecRequestSchema, { ...request, authorization: { verdict: "permit" } })).toBe(
      false,
    );
  });
});

/**
 * The T11 generation guard's findings over a generated types file: any `elided` text (the checker's
 * `/*elided*\/ any`), and every `any` type node, read with the TypeScript parser. The string literal
 * `"any"` is a value, never a type, so it is admitted (T90a; ADR-288, superseding ADR-071's spelling).
 */
function generationHoles(path: string): string[] {
  const text = readFileSync(path, "utf8");
  const out = text.includes("elided") ? ["elided"] : [];
  const visit = (n: ts.Node): void => {
    if (n.kind === ts.SyntaxKind.AnyKeyword) {
      out.push(`any at ${n.getStart()}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true));
  return out;
}

describe("the generated types are complete", () => {
  it("no generated type holds an elided placeholder or an any type; a string literal `any` is admitted, and each seeded copy fails", () => {
    const types = `${PACKAGE_DIR}src/generated/types.ts`;
    expect(generationHoles(types)).toEqual([]);
    const copies = mkdtempSync(join(tmpdir(), "heniochos-contracts-guard-"));
    try {
      const copy = (name: string, line: string) => {
        const path = join(copies, `${name}.ts`);
        writeFileSync(path, `${readFileSync(types, "utf8")}\n${line}\n`);
        return generationHoles(path);
      };
      expect(copy("literal", 'export type Seeded = { readonly x: "any" | "exec" };')).toEqual([]);
      for (const [name, line] of [
        ["elided", "export type Seeded = { readonly x: /*elided*/ any };"],
        ["member", "export type Seeded = { readonly x: any };"],
        ["array", "export type Seeded = { readonly x: any[] };"],
      ] as const) {
        expect(copy(name, line), name).not.toEqual([]);
      }
    } finally {
      rmSync(copies, { recursive: true, force: true });
    }
  });
});

describe("the local identity model and the principal boundary (T31; SD-110, SD-111; REQ-PLAT-500, -505, REQ-SEC-209)", () => {
  it("spells the principal actions exactly as the registry reserves them, and the C0 method registry draws only on them", () => {
    expect([...PRINCIPAL_ACTIONS]).toEqual(registry("principal-action@X1"));
    expect(
      Object.isFrozen(PRINCIPAL_METHODS) &&
        Object.values(PRINCIPAL_METHODS).every((a) => Object.isFrozen(a)),
    ).toBe(true);
    expect(() => (PRINCIPAL_METHODS.runs as unknown as string[]).push("server.admin")).toThrow();
    for (const [ns, actions] of Object.entries(PRINCIPAL_METHODS)) {
      for (const a of actions) {
        expect((PRINCIPAL_ACTIONS as readonly string[]).includes(a), `${ns} ${a}`).toBe(true);
      }
    }
    expect(
      Object.values(PRINCIPAL_METHODS)
        .flat()
        .filter((a) => (CAPABILITY_KINDS as readonly string[]).includes(a)),
    ).toEqual([]);
    expect(
      PRINCIPAL_ACTIONS.filter((a) => (CAPABILITY_KINDS as readonly string[]).includes(a)),
    ).toEqual([]);
    expect(PRESENCE_VERIFIER_NOT_ADMITTED).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
    expect(TRUST_REFUSAL_CODES).toContain("trust/not_admitted");
  });

  it("sources TenantRef, PrincipalRef, the principal auth session and the identity record, each with a committed schema in ./authority", () => {
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    for (const name of ["TenantRef", "PrincipalRef", "PrincipalAuthSession", "IdentityRecord"]) {
      const id = sources[name]?.$id as string;
      expect(id, name).toMatch(/^heniochos\/identity\/[a-z-]+@1$/u);
      expect(
        existsSync(`${PACKAGE_DIR}schemas/${id.slice("heniochos/".length, -2)}.1.json`),
        name,
      ).toBe(true);
      expect(Object.keys(report("authority").exports), name).toContain(name);
    }
    expect(Object.keys(report("authority").exports)).toContain("ScopedPrincipalPort");
    expectTypeOf<PrincipalAuthSession["subject"]>().toEqualTypeOf<PrincipalRef>();
    expectTypeOf<ReturnType<ScopedPrincipalPort["run"]>>().toEqualTypeOf<
      Promise<ScopedLookup<unknown>>
    >();
    expectTypeOf<PrincipalRef["principal"]>().not.toEqualTypeOf<TenantRef["tenant"]>();
  });

  it("keeps the six identity kinds distinct with explicit membership and a closed status set", () => {
    const tenant = { deployment: "dep-1", tenant: "ten-1" };
    const principal = { ...tenant, principal: "p-1" };
    const records: IdentityRecord[] = [
      { kind: "deployment", id: "dep-1", status: "active" },
      { kind: "tenant", id: "ten-1", deployment: "dep-1", status: "active" },
      { kind: "principal", id: "p-1", tenant, generation: 1, status: "active" },
      { kind: "device", id: "dev-1", principal, binding: H("9"), status: "active" },
      {
        kind: "session",
        id: "as-1",
        principal,
        device: "dev-1",
        generation: 1,
        status: "disabled",
      },
      {
        kind: "delegation",
        id: "dl-1",
        principal,
        delegate: { ...tenant, principal: "p-2" },
        status: "tombstoned",
      },
    ] as unknown as IdentityRecord[];
    expect(records.map((r) => r.kind)).toEqual([...IDENTITY_KINDS]);
    for (const r of records) {
      expect(valid(IdentityRecordSchema, r), r.kind).toBe(true);
    }
    expect([...IDENTITY_STATUSES]).toEqual([
      "active",
      "disabled",
      "recovery-hold",
      "erasure-pending",
      "tombstoned",
    ]);
    expect(valid(IdentityRecordSchema, { ...records[2], status: "pending" })).toBe(false);
    expect(
      valid(IdentityRecordSchema, {
        kind: "device",
        id: "dev-1",
        binding: H("9"),
        status: "active",
      }),
    ).toBe(false);
    expect(valid(IdentityRecordSchema, { kind: "group", id: "g-1", status: "active" })).toBe(false);
    const session = {
      subject: principal,
      session: "as-1",
      kind: "human",
      generation: 1,
      ceiling: ["run.start", "approval.answer"],
    };
    expect(valid(PrincipalAuthSessionSchema, session)).toBe(true);
    expect(valid(PrincipalAuthSessionSchema, { ...session, ceiling: ["exec"] })).toBe(false);
    expect(valid(PrincipalAuthSessionSchema, { ...session, kind: "run" })).toBe(false);
  });
});

// T94n.4b (ADR-349; the operator's addendum 25, (a2)): the model request's authorization and the decision
// record's revision 2, each with its committed schema in ./authority. Revision 2 carries revision 1's two
// members unchanged, and its `model-request` member names the stored body by its keyed digest, never asks
// and holds no `consumed`.
describe("the request-bound forms (T94n.4b; SD-035 extended additively)", () => {
  const generation = {
    ...{ storeEpoch: 0, session: 1, principalPolicy: 1, grants: 1 },
    ...{ writer: 1, scopeFreeze: 0, placement: 0 },
  };
  const monitorVersion = {
    vocabulary: "v",
    containment: "c",
    parser: "p",
    decide: "d",
    digest: H("e"),
  };
  const request = {
    ...{
      subject: "model-request",
      request: { call: 2, attempt: 1, digest: `hmac-sha256:${"a".repeat(64)}` },
    },
    ...{ binding: "b-model", verdict: "permit", basis: "grant", kinds: ["secret.use"] },
    ...{
      requirementDigest: H("1"),
      grantSetVersion: 1,
      grantSetDigest: H("2"),
      floorDigest: H("3"),
    },
    ...{
      grantIds: ["model-key"],
      ruleIds: [],
      monitorVersion,
      evaluatedAt: "2026-12-07T00:00:00.000Z",
    },
    inputDigest: H("4"),
  };
  const weakening = {
    subject: "weakening",
    request: "invalid",
    verdict: "deny",
    basis: "unknown-kind",
  };
  const authorization = {
    ...{ scope, decision: recordRef, request: { call: 2, attempt: 1, digest: H("5") } },
    ...{
      binding: "b-model",
      requirements: H("1"),
      generation,
      expiresAt: "2026-12-07T00:01:00.000Z",
    },
    singleUse: true,
  };

  it("sources both with a committed schema each, revision 2 carrying revision 1's members unchanged", () => {
    const sources = schemaSources as unknown as Record<string, { $id: string }>;
    expect([sources.RequestAuthorization?.$id, sources.DecisionRecordedV2?.$id]).toEqual([
      "heniochos/authority/request-authorization@1",
      "heniochos/authority/decision-recorded@2",
    ]);
    for (const file of ["request-authorization.1.json", "decision-recorded.2.json"]) {
      expect(existsSync(`${PACKAGE_DIR}schemas/authority/${file}`), file).toBe(true);
    }
    expect(Object.keys(report("authority").exports)).toEqual(
      expect.arrayContaining(["RequestAuthorization", "DecisionRecordedV2"]),
    );
    expect(DecisionRecordedV2Schema.anyOf.slice(0, 2)).toEqual(DecisionRecordedSchema.anyOf);
  });

  it("revision 2 takes a model request's decision by its keyed digest, never an ask or a consumed grant; revision 1 refuses it", () => {
    const weak = { ...weakening, code: "invalid_request", monitorVersion };
    expect([
      valid(DecisionRecordedV2Schema, request),
      valid(DecisionRecordedV2Schema, weak),
    ]).toEqual([true, true]);
    expect([valid(DecisionRecordedSchema, request), valid(DecisionRecordedSchema, weak)]).toEqual([
      false,
      true,
    ]);
    for (const bad of [
      { request: { ...request.request, digest: H("a") } },
      { verdict: "ask" },
      { consumed: [] },
      { effect: 1 },
      { binding: "a b" },
    ]) {
      expect(valid(DecisionRecordedV2Schema, { ...request, ...bad }), JSON.stringify(bad)).toBe(
        false,
      );
    }
    expect(valid(RequestAuthorizationSchema, authorization)).toBe(true);
    for (const bad of [
      { request: { ...authorization.request, digest: `hmac-sha256:${"5".repeat(64)}` } },
      { effect: { run: runRef, ordinal: 1 } },
      { binding: undefined },
    ]) {
      expect(
        valid(RequestAuthorizationSchema, { ...authorization, ...bad }),
        JSON.stringify(bad),
      ).toBe(false);
    }
  });
});
