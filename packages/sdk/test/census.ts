import "./no-network.js";
// The `sdk` composition's census (T94k.3, deliverable 1; REQ-DX-330; SD-046; ADR-323; T26's mechanism,
// ADR-123, and T90's form, ADR-287). `krn-224.composition-census` runs it in a fresh process over the
// built packages and passes compose in (`census.run(compose)`). It runs compose's `runCensus` once per
// shipped cell, in `compileShipped`'s order (the reference agent, A1, A3 and the conversation
// definition), through the start's own code: `startCensusRun` binds the world's forwarding fillers and
// seams to the run's own and takes compose's assembly and instrumented seams (`census-world.ts`). Each
// cell's run calls a built-in through the decide path, compacts where the cell holds `compact`, runs
// the test command where it holds `tests-pass`, and binds one `AGENTS.md`; one oracle per kind reads
// the run's committed records (L7 §5.3). The result merges the four cells' reports and mutants.
import { createHash } from "node:crypto";
import type * as Compose from "@heniochos/compose";
import type { CensusResult, CensusSubject } from "@heniochos/compose";
import type { Assembly } from "@heniochos/contracts/compose";
import type { RunEnv } from "@heniochos/contracts/harness";
import { SUMMARIZE_OLDEST } from "@heniochos/context";
import {
  CODING_OVERLAYS,
  type CompiledPlan,
  type DefinitionOverlay,
  type PublishedDefinition,
  compileShipped,
  definitionComponents,
  referenceCodingDefinition,
  referenceConversationDefinition,
  startCensusRun,
} from "@heniochos/sdk";
import { toolLoop, verifyRetry } from "@heniochos/strategies";
import { TEST_COMMAND_KIND } from "@heniochos/verify";
import {
  type Cell,
  type Committed,
  IMPL,
  SCOPE,
  TALK,
  type World,
  exchange,
  modelField,
  transport,
  world,
} from "./census-world.js";
import { MODEL } from "./support.js";

/** One shipped cell under census: its definition and overlay, its compiled plan and its run. */
export interface ShippedCensusCell extends Cell {
  readonly compiled: CompiledPlan;
}
const shell = (argv: readonly string[]) => ({ tool: "shell", input: { argv } });
/** A cell's scripted answers: a built-in through the decide path, two more where it compacts, then its end. */
const answersOf = (compacts: boolean) => [
  ...(compacts ? TALK : TALK.slice(0, 1)).map((p) => exchange([shell([p])])),
  exchange([{ text: "Done." }]),
  exchange([{ text: "Done." }]),
];
/** The four shipped cells, `compileShipped`'s, each compiled with the census host's digests, with each cell's definition and overlay. */
export function shippedCells(): readonly ShippedCensusCell[] {
  const coding = referenceCodingDefinition({ model: MODEL });
  const conversation = referenceConversationDefinition({ model: MODEL });
  const kinds = [coding, conversation, ...CODING_OVERLAYS].flatMap((d) =>
    (d.plan.components ?? []).map((c) => c.declaration.kind),
  );
  const compiled = compileShipped(
    { model: MODEL },
    { implDigests: Object.fromEntries(kinds.map((k) => [k, IMPL])) },
  );
  if (!compiled.ok) {
    throw new RangeError("the shipped cells compile");
  }
  const sources: readonly [PublishedDefinition, DefinitionOverlay?][] = [
    [coding],
    ...CODING_OVERLAYS.map((o): [PublishedDefinition, DefinitionOverlay] => [coding, o]),
    [conversation],
  ];
  return compiled.value.map((plan, i) => {
    const [definition, overlay] = sources[i] as [PublishedDefinition, DefinitionOverlay?];
    return {
      definition,
      ...(overlay ? { overlay } : {}),
      run: { scope: SCOPE, run: `0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4e0${String(i + 1)}` } as never,
      answers: answersOf(plan.components.some((c) => c.kind === SUMMARIZE_OLDEST)),
      compiled: plan,
    };
  });
}

type Oracle = (events: readonly Committed[]) => boolean;
const has =
  (...kinds: string[]): Oracle =>
  (events) =>
    kinds.every((k) => events.some((e) => e.kind === k));
const body = (e: Committed) => (e.payload ?? {}) as Record<string, unknown>;
/** A settled built-in call whose outcome is the tool's own, read back by a later request. */
const settledShell: Oracle = (events) => {
  const at = events.findIndex(
    (e) =>
      e.kind === "effects.effect.settled" &&
      (body(e).outcome as { kind?: string; tool?: string } | undefined)?.tool === "shell",
  );
  return at >= 0 && events.slice(at).some((e) => e.kind === "model.call.requested");
};
/** One oracle per kind (L7 §5.3), each over the run's committed records (ADR-323). */
export const ORACLES: Readonly<Record<string, Oracle>> = {
  [verifyRetry.id]: has("kernel.strategy.bound", "ledger.run.completed"),
  [toolLoop.id]: has("kernel.strategy.bound", "ledger.run.completed"),
  "@heniochos/context#assemble": has("model.call.requested", "model.call.completed"),
  // `context.compaction.recorded` only: every context record carries `compact`'s instance (ADR-310 decision 8).
  [SUMMARIZE_OLDEST]: (events) =>
    events.some((e) => e.kind === "context.compaction.recorded" && body(e).outcome === "applied"),
  "@heniochos/tools#codingTools": settledShell,
  "@heniochos/tools#present": settledShell,
  "@heniochos/instructions#compileInstructions": (events) =>
    events.some(
      (e) =>
        e.kind === "instruction.discovered" &&
        (body(e).loaded as readonly { state?: string }[] | undefined)?.some(
          (l) => l.state === "bound",
        ) === true,
    ),
  [TEST_COMMAND_KIND]: (events) =>
    events.some(
      (e) =>
        e.kind === "verify.task.verdict" &&
        (body(e).decision as { kind?: string } | undefined)?.kind === "allow",
    ),
};

const entry = (name: string, module: string, cls: "part" | "tool" = "part") => ({
  entry: name,
  class: cls,
  module,
  export: name,
});
/** The registered entries (REQ-SCOPE-301), each with a production call site reachable from `src/index.ts` (ADR-323). */
export const REGISTERED = [
  // ADR-296 decision 10: each filler's construction in `definitionComponents`, and `compileDefinition`'s compile.
  entry("verifyRetry", "@heniochos/strategies"),
  entry("toolLoop", "@heniochos/strategies"),
  entry("assemble", "@heniochos/context"),
  entry("summarizeOldest", "@heniochos/context"),
  entry("present", "@heniochos/tools", "tool"),
  entry("toPlan", "@heniochos/compose"),
  // The parts the start binds on the run (ADR-301 to ADR-318).
  entry("createAuthority", "@heniochos/authority"),
  entry("createPlanBinder", "@heniochos/compose"),
  entry("createKernelFromAssembly", "@heniochos/kernel"),
  entry("createTestCommand", "@heniochos/verify"),
  entry("codingToolsWithOutput", "@heniochos/tools", "tool"),
  entry("createOutputCheck", "@heniochos/tools"),
  entry("createDecisionPoint", "@heniochos/authority"),
  entry("createExecutionGuard", "@heniochos/budget"),
  entry("renewLease", "@heniochos/budget"),
  entry("compileBindings", "@heniochos/egress"),
  entry("createResumer", "@heniochos/effects/replay"),
  entry("createApprovalMediator", "@heniochos/authority"),
  entry("createRevalidator", "@heniochos/authority"),
  entry("createSecretUseDecider", "@heniochos/egress"),
  entry("secretUseEffect", "@heniochos/egress"),
  // The flow facts and the decider's secret-use check (ADR-326).
  entry("createFlowFacts", "@heniochos/authority"),
  entry("checkSecretUse", "@heniochos/authority"),
  // The context plane (ADR-310) and the instruction set (ADR-319).
  entry("contextFromAssembly", "@heniochos/context"),
  entry("createStatePort", "@heniochos/context"),
  entry("compileInstructions", "@heniochos/instructions"),
  entry("resumeInstructions", "@heniochos/instructions"),
  entry("instructionsFromAssembly", "@heniochos/instructions"),
  // Trust and MCP (ADR-321).
  entry("scopeJournal", "@heniochos/ledger"),
  entry("admissionReader", "@heniochos/instructions"),
  entry("checkAdmissionStore", "@heniochos/instructions"),
  entry("offersInstall", "@heniochos/instructions", "tool"),
  entry("mcpToolbox", "@heniochos/tools-mcp", "tool"),
  // Skills, the static prefix and later surfaces (ADR-322).
  entry("createSkills", "@heniochos/instructions"),
  entry("catalogueChannel", "@heniochos/instructions"),
  entry("treeDigest", "@heniochos/instructions"),
  entry("checkStaticPrefix", "@heniochos/instructions"),
  entry("createYamlParser", "@heniochos/documents-yaml"),
  entry("admitContext", "@heniochos/context"),
  entry("toolSetChange", "@heniochos/context"),
  entry("messageDraft", "@heniochos/context"),
  entry("lastSurface", "@heniochos/tools"),
  // The plan's trust binding and the budget notice (ADR-365).
  entry("resolvePlan", "@heniochos/compose"),
  entry("budgetNotice", "@heniochos/context"),
] as const;

/** How one cell's census is run: its oracles, and a forwarder left unbound (the unbound-forwarder case). */
export interface CensusOptions {
  readonly oracles?: Readonly<Record<string, Oracle>>;
  readonly unbound?: string;
}
/** `cell`'s plan bound through compose's binder over an in-memory plan store, as the subject's bound plan. */
async function bindCell(compose: typeof Compose, cell: ShippedCensusCell) {
  const texts = new Map<string, string>();
  const plans = {
    // The plan's structural ref: plain `sha256:` over its canonical text (ADR-402).
    put: async (p: { planDigest: string; canonical: string }) => (
      texts.set(p.planDigest, p.canonical),
      {
        digest: `sha256:${createHash("sha256").update(p.canonical).digest("hex")}`,
        digestDomain: "structural@1",
        byteLength: Buffer.byteLength(p.canonical),
      }
    ),
    get: async (d: string) => texts.get(d),
  };
  const bound = await compose
    .createPlanBinder({}, { plans: plans as never })
    .bind(cell.run, cell.compiled.resolution);
  if (!bound.ok) {
    throw new RangeError("the census plan binds");
  }
  return bound.value;
}
/** Starts `w`'s run over `assembly` and `seams` through the start's own code, and awaits its exit. */
async function drive(w: World, assembly: Assembly, seams: Partial<RunEnv>) {
  const { request, deps } = w.open();
  const started = await startCensusRun(request, deps, { assembly, seams, ...w.bind });
  if (!started.ok) {
    throw new RangeError("the census run did not start");
  }
  return started.value.handle.exit;
}
/** A component that failed in a call fails every oracle: its calls were not meaningful (ADR-323). */
const unfailed = (oracles: Readonly<Record<string, Oracle>>) =>
  Object.fromEntries(
    Object.entries(oracles).map(([kind, oracle]) => [
      kind,
      (events: readonly Committed[]) =>
        !events.some((e) => e.kind === "compose.component.failed") && oracle(events),
    ]),
  );
/** Compose's census of one shipped cell over the start's own code. */
export async function cellCensus(
  compose: typeof Compose,
  cell: ShippedCensusCell,
  options: CensusOptions = {},
): Promise<CensusResult> {
  let current: World | undefined;
  const model = modelField(transport(() => current));
  const subject: CensusSubject = {
    composition: `sdk:${cell.compiled.cell}`,
    bound: await bindCell(compose, cell),
    // Read after each run's `fixture()`: the components fill each slot with that world's forwarders.
    get components() {
      return definitionComponents(cell.compiled, (current as World).fillers);
    },
    fixture() {
      const w = world(cell, model, options.unbound);
      current = w;
      return { seams: w.seams, sinks: w.sinks, events: () => w.events() };
    },
    run: async (assembly, seams) => void (await drive(current as World, assembly, seams)),
    oracles: unfailed({ ...ORACLES, ...options.oracles }) as CensusSubject["oracles"],
  };
  return compose.runCensus(subject);
}
/** One run of `cell` on the census path, uninstrumented: its exit, its records and each instance's calls. */
export async function cellRun(compose: typeof Compose, cell: ShippedCensusCell, unbound?: string) {
  const w: World = world(cell, modelField(transport(() => w)), unbound);
  const assembled = await compose.assemble(await bindCell(compose, cell), {
    components: definitionComponents(cell.compiled, w.fillers),
    seams: w.seams,
    sinks: w.sinks,
  });
  if (!assembled.ok) {
    throw new RangeError("the census plan assembles");
  }
  const exit = await drive(w, assembled.value, w.seams);
  return { exit, events: await w.events(), calls: (id: string) => assembled.value.calls(id) };
}

/** The merged census of every shipped cell: one cell after another, so their runs never overlap. */
export async function shippedCensus(compose: typeof Compose) {
  const cells: { readonly cell: string; readonly result: CensusResult }[] = [];
  for (const cell of shippedCells()) {
    cells.push({ cell: cell.compiled.cell, result: await cellCensus(compose, cell) });
  }
  const results = cells.map((c) => c.result);
  return {
    cells,
    passed: results.every((r) => r.passed),
    report: {
      passed: results.every((r) => r.report.passed),
      rows: results.flatMap((r) => r.report.rows),
      seams: results.flatMap((r) => r.report.seams),
      invariants: results.flatMap((r) => r.report.invariants),
    },
    mutants: results.flatMap((r) => r.mutants),
  };
}

export const census = {
  composition: "sdk",
  registered: REGISTERED,
  run: (compose: typeof Compose) => shippedCensus(compose),
};
