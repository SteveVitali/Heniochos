import "./no-network.js";
// T95a AC1 (deliverable 1; SD-166; REQ-DX-301): the call map and its refusal.
// - **The map.** Every U2 §3.4 flow, and each flow T95's notes bind to the map, has an entry naming
//   its registry methods at the tier their `MethodSpec` gives, or the capability C0 lacks, with its tier
//   in process and on the wire and its owner. The shipped map registers with no issue.
// - **The refusal.** A flow C0 does not serve answers `engine/feature_unavailable` naming its flow,
//   mapping and tier, and a recording Session shows no call, the store no record and the world's root
//   no new file. A mapped method the fixture engine does not serve is refused the same way, however
//   the engine says so.
// - **Governance and export** are refused before any record with the codes the composition gives at
//   C0, and an export of two runs `bounds_exceeded` before any call.
// - **The mutants.** An entry naming a method the registry does not hold fails the registry check and
//   does not register; a refused fork answered by a `runs/start` fails the no-fallback check.
import { readdirSync } from "node:fs";
import { type contracts, contractsEngine } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  FLOWS,
  type FlowEntry,
  type FlowHost,
  commandTree,
  registerFlows,
  requestFlow,
} from "../src/index.js";
import {
  MUTATION_UNAVAILABLE,
  READ_UNAVAILABLE,
  captured,
  fixtureEngine,
  fixtureHost,
  recording,
  systemOf,
} from "./flow-support.js";
import { SCOPE, world } from "./support.js";

const U2_ROWS = [
  "Start coding/research",
  "Explain selected definition and defaults",
  "Follow-up / steer",
  "Sessions / attach",
  "Close / cancel / detach",
  "Resume / unpark",
  "Fork / continue completed run",
  "Approve / deny",
  "Diff / patch review",
  "Headless run / wait / inspect",
  "ACP agent",
  "Serve local/team",
  "Research evidence / child status",
  "Notifications",
];
const REGISTERED = [
  "resume",
  "unpark",
  "fork",
  "diff",
  "diff-workspace",
  "acp",
  "idle",
  "serve",
  "research",
  "notifications",
  "export",
  "retention",
  "hold",
  "release",
  "erase",
];
const RUN = { scope: SCOPE, run: "run-none" } as contracts.RunRef;
const ref = (erasureScope: string) => ({
  scope: SCOPE,
  digest: `sha256:${"a".repeat(64)}`,
  erasureScope,
});

/** Every path under `root`, sorted: a refused flow creates and removes none. */
const filesOf = (root: string) => readdirSync(root, { recursive: true, encoding: "utf8" }).sort();
/** Each method an entry of `table` names that the registry does not hold, or holds at another C0 tier. */
function registryFindings(table: readonly FlowEntry[]): string[] {
  return table.flatMap((entry) =>
    entry.methods.flatMap((name) => {
      const spec = contractsEngine.ENGINE_METHODS.find((m) => m.name === name);
      const isWrongTier = entry.tier.inProcess === "C0" && spec?.tier !== "C0";
      return spec === undefined || isWrongTier ? [`${entry.flow} ${name}`] : [];
    }),
  );
}
/** Whether a refused fork through `dispatch` is refused typed with no engine call. */
async function noFallback(dispatch: typeof requestFlow): Promise<boolean> {
  const { trace, session } = recording(fixtureEngine(["runs/start"]));
  const answer = await dispatch(fixtureHost(), session, "fork", { run: RUN });
  return !answer.ok && answer.error.code === "engine/feature_unavailable" && trace.length === 0;
}

describe("the call map (AC1)", () => {
  it("maps every U2 flow and each flow T95's notes bind, at the registry's tiers or by the capability C0 lacks", () => {
    expect(U2_ROWS.filter((row) => !FLOWS.some((e) => e.row === row))).toEqual([]);
    expect(FLOWS.filter((e) => !U2_ROWS.includes(e.row)).map((e) => e.flow)).toEqual([
      "export",
      "retention",
      "hold",
      "release",
      "erase",
      "resume-approvals",
      "resume-mcp",
    ]);
    expect(registryFindings(FLOWS)).toEqual([]);
    const later = FLOWS.filter((e) => e.tier.inProcess !== "C0");
    expect(later.every((e) => e.capability !== undefined)).toBe(true);
    expect(FLOWS.every((e) => e.tier.wire !== "C0")).toBe(true);
    expect(FLOWS.find((e) => e.flow === "fork")?.tier).toEqual({ inProcess: "C1", wire: "C2" });
    const owners = Object.fromEntries(FLOWS.flatMap((e) => (e.owner ? [[e.flow, e.owner]] : [])));
    expect(owners).toEqual({
      start: "T110",
      explain: "T110",
      "follow-up": "T110",
      sessions: "T95b",
      close: "T110",
      approve: "T110",
      diff: "T95b",
      "diff-workspace": "T95b",
      headless: "T96",
    });
    const registered = registerFlows(FLOWS);
    expect(registered.issues).toEqual([]);
    expect(registered.flows.map((e) => e.flow)).toEqual(REGISTERED);
    expect(Object.isFrozen(FLOWS[5]?.operations?.[1]?.recovery.refusals)).toBe(true);
  });

  it("fails the registry check on the unlisted-method mutant, whose flow does not register", () => {
    const mutant = FLOWS.map((e) =>
      e.flow === "resume" ? { ...e, methods: [...e.methods, "runs/fork"] } : e,
    );
    expect(registryFindings(mutant)).toEqual(["resume runs/fork"]);
    const registered = registerFlows(mutant);
    expect(registered.issues).toMatchObject([{ code: "enum", path: ["resume", "methods", 2] }]);
    expect(registered.flows.map((e) => e.flow)).not.toContain("resume");
    expect(commandTree([], registered.flows).children.map((c) => c.name)).not.toContain("resume");
  });

  it("refuses each flow C0 does not serve, naming its mapping and tier, with no call and no record", async () => {
    const w = world("refused");
    const e = await captured(w);
    const credential = e.session();
    const { trace, session } = recording(e.engine.bind(credential));
    const before = await systemOf(e.composition);
    const files = filesOf(w.root);
    const refused = [];
    for (const flow of ["fork", "idle", "serve", "diff-workspace", "unlisted"]) {
      const answer = await requestFlow(e.engine, session, flow, { run: RUN });
      refused.push(answer.ok ? "served" : answer.error);
    }
    expect(refused).toMatchObject([
      {
        code: "engine/feature_unavailable",
        flow: "fork",
        mapping: { methods: ["runs/subscribe"], capability: "runs.fork" },
        tier: { inProcess: "C1", wire: "C2" },
        missing: "runs.fork",
      },
      { flow: "idle", missing: "activation: await_input", tier: { inProcess: "C1" } },
      { flow: "serve", mapping: { methods: [], capability: "server" }, tier: { wire: "C1" } },
      {
        flow: "diff-workspace",
        missing: "runs/diff (workspace-current)",
        tier: { inProcess: "C0" },
      },
      { code: "engine/feature_unavailable", flow: "unlisted", mapping: { methods: [] } },
    ]);
    expect(trace).toEqual([]);
    expect(await systemOf(e.composition)).toEqual(before);
    expect(filesOf(w.root)).toEqual(files);
    const runs = await recording(e.engine.bind(credential)).session.runs.list({});
    expect(runs).toEqual({ kind: "result", value: { runs: [] } });
  });

  it("passes the no-fallback check, which the fallback mutant fails", async () => {
    const fallback: typeof requestFlow = async (host, session, flow, request) => {
      const answer = await requestFlow(host, session, flow, request);
      if (!answer.ok && flow === "fork") {
        const copy = { tag: "coding" };
        await session.runs.start({ operationId: "op-copy", definition: copy, input: {} } as never);
      }
      return answer;
    };
    expect(await noFallback(requestFlow)).toBe(true);
    expect(await noFallback(fallback)).toBe(false);
  });

  it("refuses a mapped method the fixture engine does not serve the same way, however the engine says so", async () => {
    const head = { kind: "at", seq: 3, hash: `sha256:${"b".repeat(64)}` };
    const all = contractsEngine.ENGINE_METHODS.map((m) => m.name);
    const cases: [string[], Record<string, object>, string[]][] = [
      [all.filter((m) => m !== "runs/unpark"), {}, ["server/discover"]],
      [all, { "runs/get": READ_UNAVAILABLE }, ["server/discover", "runs/get"]],
      [
        all,
        { "runs/get": { result: { run: RUN, head } }, "runs/unpark": MUTATION_UNAVAILABLE },
        ["server/discover", "runs/get", "runs/unpark"],
      ],
    ];
    const answers = [];
    for (const [methods, script, calls] of cases) {
      const { trace, session } = recording(fixtureEngine(methods, script));
      const request = { operationId: "op-u", run: RUN, reason: "operator_reconciled" };
      const answer = await requestFlow(fixtureHost(), session, "unpark", request);
      expect(trace).toEqual(calls);
      answers.push(
        answer.ok ? "served" : [answer.error.code, (answer.error as { missing?: string }).missing],
      );
    }
    expect(answers).toEqual([
      ["engine/feature_unavailable", "runs/unpark"],
      ["engine/feature_unavailable", "runs/get"],
      ["engine/feature_unavailable", "runs/unpark"],
    ]);
  });

  it("refuses each governance flow with its C0 code before any record, and an export of two runs before any call", async () => {
    const e = await captured(world("governance"));
    const governance = e.engine.governance();
    if (!governance.ok) {
      throw new Error(governance.error.code);
    }
    const base = (await governance.value.policy()).version;
    const before = await systemOf(e.composition);
    const scope = { scope: SCOPE, erasureScope: "conversation:c-1" } as never;
    const roots = { observed: true, evidence: [] } as never;
    const host: FlowHost = e.engine;
    const { trace, session } = recording(e.engine.bind(e.session()));
    const answers = [
      await requestFlow(host, session, "retention", {
        ...{ class: "content", days: 60, purpose: "incident_review", base },
        session: e.session(),
      }),
      await requestFlow(host, session, "hold", { session: e.session() }),
      await requestFlow(host, session, "release", {
        session: e.session(),
        reason: "operator_reconciled",
      }),
      await requestFlow(host, session, "erase", {
        ...{ operation: "op-erase", scope, reason: "user_request", rootExclusion: roots },
        session: e.session(),
      }),
      await requestFlow(host, session, "export", {
        operationId: "op-x",
        selection: [ref("conversation:c-1"), ref("conversation:c-2")],
        destination: "client-stream",
      } as never),
    ];
    expect(answers.map((a) => (a.ok ? "recorded" : [a.error.code, a.error.path ?? []]))).toEqual([
      ["method_not_found", expect.anything()],
      ["seam_missing", expect.anything()],
      ["hold_missing", expect.anything()],
      ["forbidden", expect.anything()],
      ["bounds_exceeded", ["selection"]],
    ]);
    expect(trace).toEqual([]);
    expect(await systemOf(e.composition)).toEqual(before);
  });
});
