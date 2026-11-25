import "./no-network.js";
// T78a's `runs/resume` and `runs/unpark` (spec §9.6; REQ-POS-405, REQ-KRN-131): AC1's handlers over
// `createEngine`, and AC2's INJ-02i branches through the engine. A "process" is a kernel instance
// over one test ledger: one that crashes is abandoned mid-call with its holder marked dead, and the
// next resumes through T78's stand-in of T41's resumer. The kernel has no `effects` edge, so the
// real resumer meets these handlers on T94's composed run.
import type { EventEnvelope, Head, RunRef } from "@heniochos/contracts";
import type { EngineMutationResult, EngineResponse } from "@heniochos/contracts/engine";
import type { RunEnv } from "@heniochos/contracts/harness";
import type { ModelClient } from "@heniochos/contracts/model";
import { type OperationReceipt, RESUME_REFUSALS } from "@heniochos/contracts/run";
import { requestCommitter } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import {
  type Kernel,
  type KernelDeps,
  type KernelExit,
  type KernelRunHandle,
  type ResumeBinding,
  createEngine,
  createKernel,
  resumeHandlers,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  RUN,
  SCOPE,
  SPEC,
  type Rig,
  type ScriptedModel,
  type Turn,
  manualTimer,
  plane,
  rig,
  scriptedModel,
} from "./support.js";
import { standInResumer } from "./resume-support.js";
import {
  OWNER,
  type StandInJournal,
  rpc,
  standInAuthority,
  standInJournal,
} from "./engine-support.js";

/**
 * A model that answers like `inner`, except that its `at`-th request yields `start` and then waits
 * on `gate`.
 */
function hangs(inner: ScriptedModel, at: number, gate = new Promise<void>(() => undefined)) {
  return {
    ...inner,
    async *stream(request, options, call) {
      const n = inner.requests.length + 1;
      for await (const e of inner.stream(request, options, call)) {
        yield e;
        if (n === at && e.type === "start") {
          await gate;
        }
      }
    },
  } as ScriptedModel & ModelClient;
}
async function until(f: () => boolean) {
  for (let i = 0; i < 2_000 && !f(); i += 1) {
    await new Promise((x) => setImmediate(x));
  }
  expect(f()).toBe(true);
}
/** Starts the run on a kernel whose `at`-th model request never answers, then kills its process. */
async function crashed(turns: readonly Turn[], at: number, over: Partial<KernelDeps> = {}) {
  const r = await rig(turns, { timer: manualTimer().timer, ...over });
  const model = hangs(r.model, at);
  void createKernel(DEFINITION, r.deps).start(SPEC, { ...r.env, model });
  await until(() => r.model.requests.length === at);
  r.ledger.kill(RUN);
  return r;
}
/**
 * A kernel in a new process over the same ledger, resuming through the stand-in resumer; its model
 * answers `turns`.
 */
function processOver(
  r: Rig,
  turns: readonly Turn[],
  script: Parameters<typeof standInResumer>[1] = {},
  over: Partial<KernelDeps> & { readonly recovery?: ResumeBinding["recovery"] } = {},
) {
  const model = scriptedModel(turns, r.ledger);
  const resume: ResumeBinding = {
    resumer: standInResumer(r.ledger, script),
    recovery: over.recovery ?? (() => ({ placements: [], context: CONTEXT, actions: {} as never })),
    usage: () => Promise.resolve(undefined),
  };
  const kernel = createKernel(DEFINITION, { ...r.deps, resume, ...over });
  return { kernel, model, env: { ...r.env, model } as RunEnv };
}
/**
 * The wake-up stand-in (T62's pattern): a hint at the next turn, so the handler re-reads at every
 * point; never an answer.
 */
const nextTurn = () => new Promise<void>((x) => setImmediate(x));
/**
 * The engine over the two handlers, a stand-in authority logging to `trail`, and a journal that may
 * outlive it.
 */
function engineOver(
  r: Rig,
  kernel: Pick<Kernel, "resume" | "unpark">,
  env: RunEnv | (() => RunEnv),
  receipts: StandInJournal = standInJournal(),
  wake: (run: RunRef, after: number) => Promise<void> = nextTurn,
) {
  const trail: string[] = [];
  const held: KernelRunHandle[] = [];
  const authority = standInAuthority(trail);
  const handlers = resumeHandlers({
    kernel,
    reader: r.ledger.reader,
    runEnv: typeof env === "function" ? env : () => env,
    hold: (h) => void held.push(h),
    wake,
  });
  const engine = createEngine(
    { store: SCOPE },
    {
      authority,
      receipts,
      commit: requestCommitter(new Uint8Array(32).fill(0x77), 0),
      methods: Object.fromEntries(
        Object.entries(handlers).map(([m, h]) => [
          m,
          (c, o) => (trail.push(`ran:${m}:${c.principal?.subject.principal}`), h(c, o)),
        ]),
      ),
    },
  );
  const credential = authority.open(["run.control"]);
  const call = async (method: string, operationId: string, expectedHead: Head, more = {}) =>
    loose(
      await engine.call(credential, rpc(method, params(method, operationId, expectedHead, more))),
    ).result as Answer;
  return { engine, authority, trail, held, receipts, call };
}
/** A response, read loosely: its result or its protocol error. */
const loose = (res: EngineResponse) =>
  res as { readonly result?: unknown; readonly error?: { readonly data?: unknown } };
/** A mutation's result class, read loosely by the tests: its receipt or its refusal. */
type Answer = EngineMutationResult & { readonly receipt: OperationReceipt };
const params = (method: string, operationId: string, expectedHead: Head, more = {}) => ({
  operationId,
  run: RUN,
  expectedHead,
  ...(method === "runs/unpark" ? { reason: "the operator unparks it" } : {}),
  ...more,
});
const headOf = (r: Rig, run: RunRef = RUN) => r.ledger.reader.head(run);
async function recordsOf(r: Rig) {
  const out: EventEnvelope[] = [];
  for await (const e of r.ledger.reader.events(RUN)) {
    out.push(e);
  }
  return out;
}
const lastOf = async (r: Rig, kind: string) =>
  (await recordsOf(r)).filter((e) => e.kind === kind).at(-1) as EventEnvelope;
const ref = (e: EventEnvelope) => ({ stream: { kind: "run", ref: RUN }, seq: e.seq, hash: e.hash });
const isPending = async (p: Promise<unknown>) => {
  let settled = false;
  void p.then(() => (settled = true));
  await nextTurn();
  return !settled;
};
/**
 * Resumes the crashed run four times more, each process killed at its first model request: the next
 * resume parks.
 */
async function toTheParkingPoint(r: Rig) {
  for (let i = 1; i <= 4; i += 1) {
    const p = processOver(r, [], {}, { timer: manualTimer().timer });
    void p.kernel.resume(RUN, { ...p.env, model: hangs(p.model, 1) });
    await until(() => p.model.requests.length === 1);
    r.ledger.kill(RUN);
  }
}

describe("runs/resume and runs/unpark in process, through the router (AC1; REQ-POS-405, REQ-KRN-131)", () => {
  it("asks authority for run.control with the principal as subject before each handler runs; denied, nothing runs or appends", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const p = processOver(r, [{ text: "done" }]);
    const e = engineOver(r, p.kernel, p.env);
    const head = await headOf(r);
    const observer = e.authority.open(["run.observe"]);
    for (const method of ["runs/resume", "runs/unpark"]) {
      const denied: EngineResponse = await e.engine.call(
        observer,
        rpc(method, params(method, `op-${method.slice(5)}`, head)),
      );
      expect(loose(denied).error?.data).toMatchObject({
        code: "engine/forbidden",
        class: "refused-before-mutation",
        accepted: false,
      });
    }
    expect(e.trail).toEqual(["ask:runs/resume:run.control", "ask:runs/unpark:run.control"]);
    expect(await headOf(r)).toEqual(head);
    expect(await e.call("runs/resume", "op-1", head)).toMatchObject({ class: "success" });
    expect(e.trail.slice(2)).toEqual([
      "ask:runs/resume:run.control",
      `ran:runs/resume:${OWNER.principal}`,
    ]);
  });

  it("answers a resume of a suspended run with success before the run's exit, the receipt naming the takeover", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const p = processOver(r, [{ text: "held" }], {}, { timer: manualTimer().timer });
    const e = engineOver(r, p.kernel, { ...p.env, model: hangs(p.model, 1) });
    const answer = await e.call("runs/resume", "op-1", await headOf(r));
    const takeover = await lastOf(r, "ledger.run.resumed");
    expect(answer).toMatchObject({ class: "success", receipt: { accepted: ref(takeover) } });
    expect(answer.receipt.operation).toMatchObject({ id: "op-1", principal: OWNER.principal });
    // The stand-in model's next response is held: the run drives on its host's handle, its exit
    // unsettled.
    expect(await isPending(e.held[0]?.exit as Promise<KernelExit>)).toBe(true);
    expect(p.model.requests).toHaveLength(1);
  });

  it("refuses a resume of a closed run before mutation with the code closed, appending nothing", async () => {
    const r = await rig([{ text: "done" }]);
    await createKernel(DEFINITION, r.deps).start(SPEC, r.env).exit;
    const p = processOver(r, []);
    const head = await headOf(r);
    const answer = await engineOver(r, p.kernel, p.env).call("runs/resume", "op-1", head);
    expect(answer).toMatchObject({
      class: "refused-before-mutation",
      accepted: false,
      refusal: { code: "closed" },
    });
    expect(await headOf(r)).toEqual(head);
  });

  it("answers a resume across an unknown its policy cannot answer with the takeover, never refused before mutation", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const p = processOver(r, [{ text: "never" }], {
      report: { unknown: [{ effect: 1, policy: "ask", refused: "ask_unsupported" }] } as never,
    });
    const e = engineOver(r, p.kernel, p.env);
    const answer = await e.call("runs/resume", "op-1", await headOf(r));
    expect(answer).toMatchObject({
      class: "success",
      receipt: { accepted: ref(await lastOf(r, "ledger.run.resumed")) },
    });
    expect(await e.held[0]?.exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "unresolved_effects" },
    });
  });

  it("answers a resume its crash-loop guard parks with ledger.run.parked, past a fence record after the takeover", async () => {
    const r = await crashed([{ text: "x" }], 1);
    await toTheParkingPoint(r);
    // T41's real procedure: the gate records its fence on the run between the takeover and the
    // guard's park.
    const acquire = r.ledger.acquire.bind(r.ledger);
    r.ledger.acquire = async (run, producers, request) => {
      const taken = await acquire(run, producers, request);
      if (taken.ok) {
        await r.ledger.reader.sink(run).append([
          {
            kind: "sandbox.fence.applied",
            schema: { id: "heniochos/sandbox-fence-applied@1", digest: `sha256:${"0".repeat(64)}` },
            payload: {},
          } as never,
        ]);
      }
      return taken;
    };
    const p = processOver(r, []);
    const answer = await engineOver(r, p.kernel, p.env).call(
      "runs/resume",
      "op-5",
      await headOf(r),
    );
    const records = await recordsOf(r);
    const takeover = records.findLastIndex((x) => x.kind === "ledger.run.resumed");
    expect(records.slice(takeover + 1).map((x) => x.kind)).toEqual([
      "sandbox.fence.applied",
      "ledger.run.parked",
    ]);
    expect(answer).toMatchObject({
      class: "success",
      receipt: { accepted: ref(records.at(-1) as EventEnvelope) },
    });
  });

  it("refuses a resume held while the holder appends, before mutation with the code held, appending nothing", async () => {
    const r = await crashed([{ text: "x" }], 1);
    let release = () => undefined as void;
    const gate = new Promise<void>((x) => (release = x));
    let recoveries = 0;
    const turns = [{ text: "one", stop: "max_tokens" }, { text: "two" }] as const;
    const p = processOver(
      r,
      turns,
      {},
      {
        timer: manualTimer().timer,
        // The second call's resume reaches the resumer only after the live holder has appended past
        // the checked head.
        recovery: async () => {
          recoveries += 1;
          if (recoveries === 2) {
            release();
            await until(() => p.model.requests.length === 2);
          }
          return { placements: [], context: CONTEXT, actions: {} as never };
        },
      },
    );
    const e = engineOver(r, p.kernel, { ...p.env, model: hangs(hangs(p.model, 1, gate), 2) });
    expect(await e.call("runs/resume", "op-1", await headOf(r))).toMatchObject({
      class: "success",
    });
    const checked = await headOf(r);
    const answer = await e.call("runs/resume", "op-2", checked);
    expect(answer).toMatchObject({
      class: "refused-before-mutation",
      accepted: false,
      refusal: { code: "held" },
    });
    const after = (await recordsOf(r)).filter((x) => x.seq > checked.seq).map((x) => x.kind);
    expect(after).toContain("model.call.completed");
    expect(after).not.toContain("ledger.run.resumed");
  });

  it("refuses an unpark of a run that is not parked not_parked, appending nothing", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const p = processOver(r, []);
    const head = await headOf(r);
    expect(await engineOver(r, p.kernel, p.env).call("runs/unpark", "op-u", head)).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "not_parked" },
    });
    expect(await headOf(r)).toEqual(head);
  });

  it.each(["runs/resume", "runs/unpark"])(
    "refuses %s with a stale expectedHead conflict and an unknown run not_found, the declared codes, appending nothing",
    async (method) => {
      const r = await crashed([{ text: "x" }], 1);
      const p = processOver(r, []);
      const e = engineOver(r, p.kernel, p.env);
      const head = await headOf(r);
      const stale = { kind: "committed", seq: 1, hash: head.hash } as Head;
      expect(await e.call(method, "op-stale", stale)).toMatchObject({
        class: "refused-before-mutation",
        refusal: { code: "conflict" },
      });
      const unknown = { ...RUN, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a99" };
      expect(await e.call(method, "op-unknown", head, { run: unknown })).toMatchObject({
        class: "refused-before-mutation",
        refusal: { code: "not_found" },
      });
      expect(await headOf(r)).toEqual(head);
      expect(e.held).toEqual([]);
    },
  );

  it("maps each RESUME_REFUSALS value to the code of the same name, and the kernel's other exits before a takeover by one rule", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const exiting = (exit: KernelExit) => {
      const handle = { run: RUN, exit: Promise.resolve(exit) } as unknown as KernelRunHandle;
      return { resume: () => handle, unpark: () => handle };
    };
    const head = await headOf(r);
    // The hint fails here, so each answer falls back to the exit.
    const answer = (exit: KernelExit) =>
      engineOver(r, exiting(exit), r.env, standInJournal(), () =>
        Promise.reject(new Error("no hint")),
      ).call("runs/resume", "op-1", head);
    for (const code of RESUME_REFUSALS) {
      expect(await answer({ kind: "resume_refused", refusal: { code } as never })).toMatchObject({
        class: "refused-before-mutation",
        refusal: { code },
      });
    }
    const refused = (code: string) =>
      ({ kind: "resume_refused", refusal: { kind: "refused", code, reason: code } }) as KernelExit;
    const cases: [KernelExit, string, string][] = [
      [refused("run_unknown"), "refused-before-mutation", "not_found"],
      [refused("replay_diverged"), "refused-before-mutation", "replay_diverged"],
      [refused("chain_broken"), "refused-before-mutation", "chain_broken"],
      [refused("seam_missing"), "unavailable", "seam_missing"],
      [{ kind: "suspended", stop: "ledger_unavailable" }, "unavailable", "ledger_unavailable"],
      // A driven exit with no takeover of this call's cannot be told: the engine answers
      // outcome-unknown.
      [
        { kind: "ended", outcome: { kind: "completed" } } as KernelExit,
        "outcome-unknown",
        "handler_fault",
      ],
    ];
    for (const [exit, kind, code] of cases) {
      expect(await answer(exit)).toMatchObject({ class: kind, refusal: { code } });
    }
    // The resumer's own repeat of a recorded unpark the engine holds no receipt for appends nothing
    // now.
    const at = { seq: 2, hash: `sha256:${"2".repeat(64)}` };
    expect(await answer({ kind: "unparked", at, repeated: true } as KernelExit)).toMatchObject({
      class: "success",
      receipt: { accepted: { seq: 2, hash: at.hash }, result: { repeated: true } },
    });
    expect(await headOf(r)).toEqual(head);
    // Another holder takes the run over after the head check, outside this handler set: this call
    // is refused held.
    const foreign = {
      resume: () => {
        const exit = r.ledger.reader
          .sink(RUN)
          .append([
            {
              kind: "ledger.run.resumed",
              schema: { id: "heniochos/ledger/run-resumed@1", digest: `sha256:${"0".repeat(64)}` },
              payload: {},
            } as never,
          ])
          .then((): KernelExit => ({ kind: "resume_refused", refusal: { code: "held" } as never }));
        return { run: RUN, exit } as unknown as KernelRunHandle;
      },
      unpark: () => undefined as never,
    };
    expect(await engineOver(r, foreign, r.env).call("runs/resume", "op-2", head)).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "held" },
    });
    const failing = engineOver(r, exiting(refused("never")), () => {
      throw new Error("no seams");
    });
    expect(await failing.call("runs/resume", "op-1", head)).toMatchObject({
      class: "unavailable",
      refusal: { code: "ledger_unavailable" },
    });
    expect(failing.held).toEqual([]);
  });

  it("keeps one handler set's calls on one run apart: of two resumes at one expected head, the second is refused conflict", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const p = processOver(r, [{ text: "held" }], {}, { timer: manualTimer().timer });
    const e = engineOver(r, p.kernel, { ...p.env, model: hangs(p.model, 1) });
    const head = await headOf(r);
    const [first, second] = await Promise.all([
      e.call("runs/resume", "op-a", head),
      e.call("runs/resume", "op-b", head),
    ]);
    expect(first).toMatchObject({ class: "success" });
    expect(second).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "conflict" },
    });
    expect(e.held).toHaveLength(1);
  });

  it("answers unavailable with feature_unavailable when either handler is unbound", async () => {
    const r = await crashed([{ text: "x" }], 1);
    const head = await headOf(r);
    const authority = standInAuthority([]);
    const engine = createEngine(
      { store: SCOPE },
      {
        authority,
        receipts: standInJournal(),
        commit: requestCommitter(new Uint8Array(32).fill(0x77), 0),
        methods: {},
      },
    );
    for (const method of ["runs/resume", "runs/unpark"]) {
      const res = await engine.call(
        authority.open(["run.control"]),
        rpc(method, params(method, `op-${method.slice(5)}`, head)),
      );
      expect(loose(res).result).toMatchObject({
        class: "unavailable",
        refusal: { code: "feature_unavailable" },
      });
    }
  });
});

describe("INJ-02i's engine branches at fixture layer (AC2, AC5; REQ-POS-405)", () => {
  it("parked by T78's resume path: resume refused parked, unpark and its repeat, the run continued and closed, then resume refused closed", async () => {
    const first = plane();
    const r = await crashed([{ calls: ["read"] }, { text: "cut" }], 2, {
      tools: first,
      decisions: { context: () => CONTEXT },
    });
    const later = plane();
    await toTheParkingPoint(r);
    const fifth = processOver(r, [], {}, { tools: later });
    expect(await fifth.kernel.resume(RUN, fifth.env).exit).toMatchObject({
      kind: "parked",
      resumesWithoutProgress: 5,
    });
    const journal = standInJournal();
    let release = () => undefined as void;
    const gate = new Promise<void>((x) => (release = x));
    const p = processOver(r, [{ text: "done" }], {}, { tools: later });
    const e = engineOver(r, p.kernel, { ...p.env, model: hangs(p.model, 1, gate) }, journal);
    const parked = await headOf(r);
    expect(await e.call("runs/resume", "op-resume", parked)).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "parked" },
    });
    expect(await headOf(r)).toEqual(parked);

    const unparked = await e.call("runs/unpark", "op-unpark-1", parked);
    const record = await lastOf(r, "ledger.run.unparked");
    expect(record.payload).toEqual({
      by: { kind: "principal", id: OWNER.principal },
      operation: "op-unpark-1",
    });
    expect(unparked).toMatchObject({ class: "success", receipt: { accepted: ref(record) } });
    // Answered before the run's exit; released, the run continues on its host's handle to a
    // progress fact and closes by the kernel's own close.
    expect(await isPending(e.held.at(-1)?.exit as Promise<KernelExit>)).toBe(true);
    release();
    expect(await e.held.at(-1)?.exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed" },
    });
    const tail = (await recordsOf(r)).filter((x) => x.seq > record.seq).map((x) => x.kind);
    expect(tail.indexOf("ledger.step.closed")).toBeGreaterThan(-1);
    expect(tail.at(-1)).toBe("ledger.run.completed");
    expect([first.executed.length, later.executed.length]).toEqual([1, 0]);

    // The repeat, on an engine built again over the same journal: the original receipt, no second
    // unpark.
    const again = engineOver(r, p.kernel, p.env, journal);
    expect(await again.call("runs/unpark", "op-unpark-1", parked)).toEqual({
      class: "success",
      receipt: { ...unparked.receipt, replayed: true },
    });
    expect(
      await again.call("runs/unpark", "op-unpark-1", parked, { reason: "another reason" }),
    ).toMatchObject({ class: "refused-before-mutation", refusal: { code: "operation_conflict" } });
    expect((await recordsOf(r)).filter((x) => x.kind === "ledger.run.unparked")).toHaveLength(1);

    const closed = await headOf(r);
    expect(await again.call("runs/resume", "op-resume-closed", closed)).toMatchObject({
      class: "refused-before-mutation",
      refusal: { code: "closed" },
    });
    expect(await headOf(r)).toEqual(closed);
  });
});
