import "./no-network.js";
// T95a AC2 (deliverable 2; REQ-DX-302): the operation declarations and their registration check.
// - **The declarations.** Resume, unpark and diff's `recorded-effects` view each carry the four parts,
//   agreeing with the registry: the method's own tier in process and C1 on the wire, its action as the
//   authority, a mutation keyed by its `operationId` at the run's expected head with a receipt for one
//   engine's life, and its recovery by mutation class, the Resumer's refusals and the reconciliation of
//   an unknown outcome. Fork, idle activation and `workspace-current` are declared refused, each with
//   its later tier or its missing method.
// - **The mutants.** A part dropped, `run.observe` declared for `runs/unpark`, the `operationId` or the
//   `expectedHead` precondition dropped, and a tier the registry does not give are each refused with a
//   typed issue; the flow is neither registered nor in the command tree, and a request of it is
//   refused `engine/feature_unavailable` with no call.
import { type contracts, contractsEngine, contractsRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  FLOWS,
  type FlowEntry,
  type OperationDeclaration,
  commandTree,
  flowIssues,
  registerFlows,
  requestFlow,
} from "../src/index.js";
import { fixtureEngine, fixtureHost, recording } from "./flow-support.js";
import { SCOPE } from "./support.js";

const RUN = { scope: SCOPE, run: "run-none" } as contracts.RunRef;
const entry = (flow: string) => FLOWS.find((e) => e.flow === flow) as FlowEntry;
/** The map with `unpark`'s `runs/unpark` declaration changed by `change`. */
function mutated(change: (d: OperationDeclaration) => object): FlowEntry[] {
  return FLOWS.map((e) =>
    e.flow === "unpark"
      ? { ...e, operations: e.operations?.map((d) => (d.method === "runs/unpark" ? change(d) : d)) }
      : e,
  ) as FlowEntry[];
}
const without = (part: keyof OperationDeclaration) => (d: OperationDeclaration) =>
  Object.fromEntries(Object.entries(d).filter(([k]) => k !== part));

describe("the operation declarations (AC2)", () => {
  it("declares resume, unpark and the recorded-effects diff completely, agreeing with the registry", () => {
    for (const flow of ["resume", "unpark", "diff"]) {
      expect(flowIssues(entry(flow))).toEqual([]);
      for (const d of entry(flow).operations ?? []) {
        expect(d.authority).toBe(contractsEngine.methodSpec(d.method)?.action);
        expect(d.tier).toEqual({
          inProcess: contractsEngine.methodSpec(d.method)?.tier,
          wire: "C1",
        });
      }
    }
    for (const method of ["runs/resume", "runs/unpark"]) {
      const flow = method === "runs/resume" ? "resume" : "unpark";
      const declared = entry(flow).operations?.find((d) => d.method === method);
      expect(declared).toMatchObject({
        authority: "run.control",
        idempotency: { key: "operationId", precondition: "expectedHead", receipt: "engine-life" },
        recovery: {
          classes: [...contractsEngine.MUTATION_CLASSES],
          unknown: "records-then-same-operation",
        },
      });
      const refusals = declared?.recovery.refusals ?? [];
      expect(contractsRun.RESUME_REFUSALS.filter((r) => !refusals.includes(r))).toEqual([]);
    }
    expect(
      entry("diff").operations?.map((d) => [d.method, d.authority, d.idempotency.key]),
    ).toEqual([
      ["runs/events", "run.observe", "none"],
      ["content/read", "content.read", "none"],
    ]);
    const refused = ["fork", "idle", "diff-workspace"].map((f) => [
      entry(f).capability,
      entry(f).tier,
      entry(f).operations,
    ]);
    expect(refused).toEqual([
      ["runs.fork", { inProcess: "C1", wire: "C2" }, undefined],
      ["activation: await_input", { inProcess: "C1", wire: "C1" }, undefined],
      ["runs/diff (workspace-current)", { inProcess: "C0", wire: "C1" }, undefined],
    ]);
  });

  it.each([
    ["the tier dropped", without("tier"), "required", []],
    ["the authority dropped", without("authority"), "required", []],
    ["the idempotency dropped", without("idempotency"), "required", []],
    ["the recovery dropped", without("recovery"), "required", []],
    [
      "run.observe for runs/unpark",
      (d) => ({ ...d, authority: "run.observe" }),
      "const",
      ["authority"],
    ],
    [
      "the operationId dropped",
      (d) => ({ ...d, idempotency: { ...d.idempotency, key: "none" } }),
      "const",
      ["idempotency", "key"],
    ],
    [
      "the expectedHead precondition dropped",
      (d) => ({ ...d, idempotency: { ...d.idempotency, precondition: "none" } }),
      "const",
      ["idempotency", "precondition"],
    ],
    [
      "a tier the registry does not give",
      (d) => ({ ...d, tier: { inProcess: "C1", wire: "C1" } }),
      "const",
      ["tier", "inProcess"],
    ],
  ] as [string, (d: OperationDeclaration) => object, string, string[]][])(
    "refuses %s with a typed issue, and the flow is neither registered, nor in the tree, nor served",
    async (_, change, code, path) => {
      const registered = registerFlows(mutated(change));
      expect(registered.issues).toContainEqual(
        expect.objectContaining({ code, path: ["unpark", "operations", 1, ...path] }),
      );
      expect(registered.flows.map((e) => e.flow)).not.toContain("unpark");
      const tree = commandTree([], registered.flows);
      expect(tree.children.map((c) => c.name)).not.toContain("unpark");
      expect(tree.children.map((c) => c.name)).toContain("resume");
      const all = contractsEngine.ENGINE_METHODS.map((m) => m.name);
      const { trace, session } = recording(fixtureEngine(all));
      const request = { operationId: "op-u", run: RUN, reason: "operator_reconciled" };
      const answer = await requestFlow(fixtureHost(registered.flows), session, "unpark", request);
      expect([answer.ok ? "served" : answer.error.code, trace]).toEqual([
        "engine/feature_unavailable",
        [],
      ]);
    },
  );
});
