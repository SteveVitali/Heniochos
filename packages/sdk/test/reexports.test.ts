import "./no-network.js";
// T94 AC1 (REQ-DX-110; SD-164; ADR-296). The re-export surface: `sdk`'s API report lists one namespace
// per C0 entry point of its package-graph row (52), each naming that entry point, which has its own
// committed report. At run time each namespace is that entry point's module itself, and every name
// it carries is one the owner's report lists. `sdk` defines no mechanism: every other export is
// definition data or assembly code by ADR-296's table. A program that assembles the conversation
// definition from the parts directly, and the same program through `sdk`, give equal plan digests,
// exits and run records on a replayed synthetic exchange.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as budget from "@heniochos/budget";
import * as compose from "@heniochos/compose";
import * as context from "@heniochos/context";
import * as kernel from "@heniochos/kernel";
import * as ledger from "@heniochos/ledger";
import * as model from "@heniochos/model";
import * as modelAisdk from "@heniochos/model-aisdk";
import * as sdk from "@heniochos/sdk";
import * as strategies from "@heniochos/strategies";
import * as tools from "@heniochos/tools";
import { describe, expect, it } from "vitest";
import { MODEL, direct, program, viaSdk } from "./program.js";

/**
 * The program's definition: the conversation definition less its compaction component. compose's
 * catalogue makes `context/compact@1` a chain slot, whose filler must be a stage function, while
 * context's binder reads `CompactionStrategy` objects there. So no plan with `compact` assembles
 * through compose yet (D-T94-4).
 */
const programDefinition = (
  model: sdk.CodingInputs["model"] = MODEL,
): sdk.ConversationDefinition => {
  const d = sdk.referenceConversationDefinition({ model });
  return {
    ...d,
    plan: { ...d.plan, components: d.plan.components.filter((c) => c.name !== "compact") },
  };
};

const root = (path: string) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));
const json = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(root(path), "utf8")) as Record<string, unknown>;
type Entry = {
  readonly kind: string;
  readonly signature: readonly string[];
  readonly from?: string;
};
const REPORT = json("packages/sdk/api/index.api.json").exports as Record<string, Entry>;
const SCOPE = "@heniochos/";
/** Row 52's C0 edges: the `@C1` edges and `sandbox-local` (T108) excluded. */
const EDGES = (() => {
  const row = readFileSync(root("docs/2_canonical_spec_artifacts/package-graph.csv"), "utf8")
    .split("\n")
    .find((l) => l.startsWith("sdk,"));
  const deps = (row ?? "").split(",")[6]?.split(";") ?? [];
  return deps.filter((d) => !d.includes("@") && d !== "sandbox-local").sort();
})();
/** Every entry point of `part`, as an import specifier, from its package.json. */
const entriesOf = (part: string): string[] => {
  const exports = json(`packages/${part}/package.json`).exports as Record<string, unknown>;
  return Object.keys(exports)
    .filter((k) => k !== "./package.json")
    .map((k) => `${SCOPE}${part}${k === "." ? "" : k.slice(1)}`);
};
/** The committed report of an entry point: `api/index.api.json` for the root, `api/<subpath>.api.json` otherwise. */
const reportOf = (spec: string): string => {
  const [part, sub] = spec.slice(SCOPE.length).split("/") as [string, string | undefined];
  return `packages/${part}/api/${sub ?? "index"}.api.json`;
};
/** Each namespace's owner, loaded by a literal import (the graph gate refuses a computed one). */
const OWNERS: Readonly<Record<string, readonly [string, () => Promise<unknown>]>> = {
  contracts: ["@heniochos/contracts", () => import("@heniochos/contracts")],
  contractsAuthority: [
    "@heniochos/contracts/authority",
    () => import("@heniochos/contracts/authority"),
  ],
  contractsCompose: ["@heniochos/contracts/compose", () => import("@heniochos/contracts/compose")],
  contractsCompute: ["@heniochos/contracts/compute", () => import("@heniochos/contracts/compute")],
  contractsCoordination: [
    "@heniochos/contracts/coordination",
    () => import("@heniochos/contracts/coordination"),
  ],
  contractsEngine: ["@heniochos/contracts/engine", () => import("@heniochos/contracts/engine")],
  contractsHarness: ["@heniochos/contracts/harness", () => import("@heniochos/contracts/harness")],
  contractsMeasurement: [
    "@heniochos/contracts/measurement",
    () => import("@heniochos/contracts/measurement"),
  ],
  contractsModel: ["@heniochos/contracts/model", () => import("@heniochos/contracts/model")],
  contractsRun: ["@heniochos/contracts/run", () => import("@heniochos/contracts/run")],
  authority: ["@heniochos/authority", () => import("@heniochos/authority")],
  budget: ["@heniochos/budget", () => import("@heniochos/budget")],
  compose: ["@heniochos/compose", () => import("@heniochos/compose")],
  context: ["@heniochos/context", () => import("@heniochos/context")],
  deployment: ["@heniochos/deployment", () => import("@heniochos/deployment")],
  documentsYaml: ["@heniochos/documents-yaml", () => import("@heniochos/documents-yaml")],
  effects: ["@heniochos/effects", () => import("@heniochos/effects")],
  effectsReplay: ["@heniochos/effects/replay", () => import("@heniochos/effects/replay")],
  egress: ["@heniochos/egress", () => import("@heniochos/egress")],
  evals: ["@heniochos/evals", () => import("@heniochos/evals")],
  instructions: ["@heniochos/instructions", () => import("@heniochos/instructions")],
  kernel: ["@heniochos/kernel", () => import("@heniochos/kernel")],
  keystore: ["@heniochos/keystore", () => import("@heniochos/keystore")],
  ledger: ["@heniochos/ledger", () => import("@heniochos/ledger")],
  ledgerSqlite: ["@heniochos/ledger/sqlite", () => import("@heniochos/ledger/sqlite")],
  model: ["@heniochos/model", () => import("@heniochos/model")],
  modelWire: ["@heniochos/model/wire", () => import("@heniochos/model/wire")],
  modelAisdk: ["@heniochos/model-aisdk", () => import("@heniochos/model-aisdk")],
  sandbox: ["@heniochos/sandbox", () => import("@heniochos/sandbox")],
  sandboxMacos: ["@heniochos/sandbox/macos", () => import("@heniochos/sandbox/macos")],
  strategies: ["@heniochos/strategies", () => import("@heniochos/strategies")],
  tools: ["@heniochos/tools", () => import("@heniochos/tools")],
  toolsMcp: ["@heniochos/tools-mcp", () => import("@heniochos/tools-mcp")],
  verify: ["@heniochos/verify", () => import("@heniochos/verify")],
};
/**
 * ADR-296's classes for every export that is not a namespace. Definition data is the published
 * definitions, values, overlays and debt records with their types, and the placement table (T94a).
 * Assembly code is what compiles, binds and fills them, with the sidecar's starter and the policy-file
 * reader (T94a; ADR-297, ADR-298), and the `LiveCoreComposition` assembly, its host port, its run
 * sandbox and its model route (T94b; ADR-299), and the eval field's request (T94i; ADR-313). The model
 * route's id is data. No other class exists.
 */
const DATA = new Set([
  "ABLATE_COMPACTION",
  "ABLATE_VALIDATOR",
  "AUTHORITY_PLACEMENTS",
  "AuthorityPlacement",
  "CODING_COMPONENTS",
  "CODING_DEBT",
  "CODING_DEFINITION",
  "CODING_MODE",
  "CODING_OVERLAYS",
  "CODING_SETTINGS",
  "CODING_VALUES",
  "COMPACTION_KNOBS",
  "CONVERSATION_DEFINITION",
  "CalibrationObligation",
  "CodingDefinition",
  "CodingInputs",
  "CodingValues",
  "ConversationDefinition",
  "DECLARATION_VERSION",
  "DebtRecord",
  "DefinitionOverlay",
  "MODEL_ROUTE",
  "PublishedDefinition",
  "READONLY_COMMAND_RULES",
  "ShippedCell",
  "U2_COMPACTION_VALUES",
  "VERIFICATION_POLICIES",
  "referenceCodingDefinition",
  "referenceConversationDefinition",
]);
const ASSEMBLY = new Set([
  "CodingTaskFields",
  "ComposedRun",
  "ComposedRunCensus",
  "ComposedRunDeps",
  "ComposedRunRequest",
  "ComposedRunSeams",
  "ComposedRunView",
  "ComposedToolPlane",
  "CompiledDefinition",
  "CompiledPlan",
  "CompletionGateFactory",
  "CompletionInputs",
  "CompositionHost",
  "CompositionRoots",
  "CustodySidecar",
  "CustodySidecarOptions",
  "DefinitionCompileOptions",
  "DefinitionFillers",
  "DirectModelRoute",
  "EvalRequest",
  "ExportDestination",
  "HostPolicies",
  "HostPolicyLayer",
  "HostReaders",
  "ImplementationDigests",
  "LiveClient",
  "LiveCoreComposition",
  "LiveCoreConfig",
  "LiveCoreDeps",
  "LiveEngine",
  "LiveRunInputs",
  "LiveRunLaunch",
  "LiveRuns",
  "LiveStore",
  "ModelRoute",
  "ModelRouteRequest",
  "PolicyFile",
  "PolicyFileDeps",
  "PolicyFileOptions",
  "PublishedComponent",
  "RestoreSources",
  "RunSandbox",
  "RunSandboxRequest",
  "SidecarChannel",
  "bindCodingTask",
  "compileDefinition",
  "compileShipped",
  "composedSweeper",
  "compositionRoots",
  "createCompositionHost",
  "createLiveCoreComposition",
  "definitionComponents",
  "inspectComposedRun",
  "modelRoutePolicy",
  "pairCompletionGate",
  "readPolicyFiles",
  "resumeComposedRun",
  "startCensusRun",
  "startComposedRun",
  "startCustodySidecar",
  "valueAt",
  "valuePaths",
]);

describe("the sdk re-export surface (REQ-DX-110; T94 AC1)", () => {
  it("reports one namespace per C0 entry point of row 52, each naming the entry point, which has its own report", () => {
    expect(EDGES).toHaveLength(21);
    const specs = EDGES.flatMap(entriesOf).sort();
    const namespaces = Object.values(REPORT).filter((e) => e.kind === "namespace");
    expect(namespaces.map((e) => e.from).sort()).toEqual(specs);
    for (const [name, e] of Object.entries(REPORT).filter(([, x]) => x.kind === "namespace")) {
      expect(e.signature).toEqual([`* as ${name} from "${e.from}";`]);
      expect(existsSync(root(reportOf(e.from as string))), e.from).toBe(true);
    }
  });

  it("is, at run time, each entry point's own module, carrying only names its owner's report lists", async () => {
    const namespaces = Object.entries(REPORT).filter(([, x]) => x.kind === "namespace");
    expect(namespaces.map(([n]) => n).sort()).toEqual(Object.keys(OWNERS).sort());
    for (const [name, e] of namespaces) {
      const [spec, load] = OWNERS[name] as readonly [string, () => Promise<unknown>];
      expect(spec, name).toBe(e.from);
      const owner = (await load()) as Record<string, unknown>;
      expect((sdk as Record<string, unknown>)[name], name).toBe(owner);
      const listed = Object.keys(json(reportOf(e.from as string)).exports as object);
      expect(
        Object.keys(owner).filter((k) => !listed.includes(k)),
        name,
      ).toEqual([]);
    }
  });

  it("defines no mechanism: every other export is definition data or assembly code (ADR-296)", () => {
    const others = Object.entries(REPORT).filter(([, e]) => e.kind !== "namespace");
    const unclassed = others.filter(([n]) => !DATA.has(n) && !ASSEMBLY.has(n)).map(([n]) => n);
    expect(unclassed).toEqual([]);
    expect([...DATA, ...ASSEMBLY].filter((n) => !(n in REPORT))).toEqual([]);
    // Every function is a published definition's constructor or assembly code; no class is exported.
    const functions = others.filter(([, e]) => e.kind === "function").map(([n]) => n);
    expect(functions.filter((n) => ASSEMBLY.has(n) || n.startsWith("reference"))).toEqual(
      functions,
    );
    expect(others.filter(([, e]) => e.kind === "class")).toEqual([]);
  });
});

describe("a program from the parts directly behaves as the same program through sdk (REQ-DX-110; T94 AC1)", () => {
  const parts = { budget, compose, context, kernel, ledger, model, modelAisdk, strategies, tools };
  const throughSdk = {
    budget: sdk.budget,
    compose: sdk.compose,
    context: sdk.context,
    kernel: sdk.kernel,
    ledger: sdk.ledger,
    model: sdk.model,
    modelAisdk: sdk.modelAisdk,
    strategies: sdk.strategies,
    tools: sdk.tools,
  };

  it("gives equal plan digests, exits and run records on a replayed exchange", async () => {
    const definition = programDefinition();
    const a = await program(parts, definition, direct);
    const b = await program(throughSdk, definition, viaSdk(sdk));
    expect(a.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const kinds = a.records.map((r) => (r as { kind: string }).kind);
    expect(kinds).toEqual(expect.arrayContaining(["compose.plan.bound", "model.call.completed"]));
    expect(kinds.at(-1)).toBe("ledger.run.completed");
    expect(b.planDigest).toBe(a.planDigest);
    expect(b.exit).toEqual(a.exit);
    expect(b.records).toEqual(a.records);
  });

  it("would differ if sdk's assembly did: a plan of another definition gives another digest and other records", async () => {
    const other = programDefinition({ ...MODEL, model: "test-model-beta" });
    const a = await program(parts, programDefinition(), direct);
    const c = await program(throughSdk, other, viaSdk(sdk));
    expect(c.planDigest).not.toBe(a.planDigest);
    expect(c.records).not.toEqual(a.records);
  });
});
