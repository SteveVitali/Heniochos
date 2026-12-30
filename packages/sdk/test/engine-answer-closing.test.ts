import "./no-network.js";
// FIX.23 (ADR-456): an answer or a cancel sent while a held run is closing, through the engine's methods
// over the composed run on the SQLite store. A run is host-stopped `evicted` at its ask, or before any
// step, and the engine resumes it. The span between the resume's last commit and its exit is held open at
// a seam of the run's own parts, each wrapped without changing a call or a result: the taken lease's
// `release` (before the kernel's exit) or the broker's `close` (after it). `count` holds the resume
// binding before it counts the pending approvals, and `connect` a build before its broker opens. A wait
// is a bounded number of reads of the run's record, never the clock's. Fake credentials only.
import type * as Authority from "@heniochos/authority";
import {
  type EventEnvelope,
  type Refusal,
  type RunRef,
  digest,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type * as Replay from "@heniochos/effects/replay";
import type * as Egress from "@heniochos/egress";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resumeRun } from "../src/defaults/composed-resume.js";
import { startRun } from "../src/defaults/composed-run.js";
import type * as Disclosure from "../src/defaults/run-disclosure.js";
import { ASKED, approvalWorld, asking, startAsking, suspended, until } from "./approval-support.js";
import {
  type Block,
  CHECK,
  ROUTE_PATH,
  backend,
  depsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import {
  type Answer,
  CODING,
  type EngineWorld,
  LATER,
  engineWorld,
  hold,
  recordsOf,
  runOf,
} from "./engine-support.js";

/** The seams a case holds: each armed one waits, once reached, until the case opens it. */
const seams = vi.hoisted(() => new Map<string, () => Promise<Refusal | undefined>>());
/** Each broker a build asked for. */
const connected = vi.hoisted(() => [] as unknown[]);
vi.mock("../dist/defaults/run-disclosure.js", async (original) => {
  const m = await original<typeof Disclosure>();
  const engineDisclosures: typeof m.engineDisclosures = (i) => {
    const r = m.engineDisclosures(i);
    return { ...r, revokeAll: async () => (await seams.get("drain")?.(), await r.revokeAll()) };
  };
  return { ...m, engineDisclosures };
});
vi.mock("@heniochos/egress", async (original) => {
  const m = await original<typeof Egress>();
  const connectBroker: typeof m.connectBroker = async (...a) => {
    connected.push(a);
    const failed = await seams.get("connect")?.();
    const r = failed ? err(failed) : await m.connectBroker(...a);
    const close = async () => (
      await seams.get("close")?.(),
      r.ok ? await r.value.close() : undefined
    );
    return r.ok ? ok({ ...r.value, close }) : r;
  };
  return { ...m, connectBroker };
});
vi.mock("@heniochos/effects/replay", async (original) => {
  const m = await original<typeof Replay>();
  const createResumer: typeof m.createResumer = (c, deps) => {
    const acquire: typeof deps.ledger.acquire = async (...a) => {
      const r = await deps.ledger.acquire(...a);
      if (!r.ok) {
        return r;
      }
      const { lease } = r.value;
      const release = async () => (await seams.get("release")?.(), await lease.release());
      return ok({
        ...r.value,
        lease: Object.assign(Object.create(lease), { release }) as typeof lease,
      });
    };
    return m.createResumer(c, { ...deps, ledger: { ...deps.ledger, acquire } });
  };
  return { ...m, createResumer };
});
vi.mock("@heniochos/authority", async (original) => {
  const m = await original<typeof Authority>();
  const resumeApprovals: typeof m.resumeApprovals = async (...a) => {
    await seams.get("count")?.();
    return m.resumeApprovals(...a);
  };
  return { ...m, resumeApprovals };
});
afterEach(() => seams.clear());

type Seam = "connect" | "count" | "release" | "close" | "drain";
/**
 * Arms `seam`: `at` settles once a call reaches it, and `open` lets that call and every later one through.
 * `fail` refuses the held call with a refusal (`connect`), or makes it throw.
 */
function arm(seam: Seam) {
  let reach = () => undefined as void;
  let settle = (_: { why?: Refusal | Error }) => undefined as void;
  const at = new Promise<void>((resolve) => (reach = resolve));
  const opened = new Promise<{ why?: Refusal | Error }>((resolve) => (settle = resolve));
  seams.set(seam, async () => {
    reach();
    const { why } = await opened;
    if (why instanceof Error) {
      throw why;
    }
    return why;
  });
  const fail = (why?: Refusal | Error) => (seams.delete(seam), settle(why ? { why } : {}));
  return { at, open: () => fail(), fail };
}
/** A granted command: its dispatch opens the placement, whose recorded probe the asks' views read. */
const GRANTED: Block = { tool: "shell", id: "toolu_1", input: { argv: [CHECK] } };
const EDIT: Block = {
  tool: "edit",
  id: "toolu_2",
  input: { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] },
};
const SHELL: Block = { tool: "shell", id: "toolu_2", input: { argv: [ASKED] } };
/** An engine whose run proposes a granted command, then `ask`, then finishes; it asks before `ASKED` and before a change to `src/a.txt`. `checked` is told as that command first runs. */
async function world(
  label: string,
  ask: Block,
  checked: () => unknown = () => undefined,
): Promise<EngineWorld> {
  const e = await engineWorld(label);
  const paths = { include: [`${e.k.w.root}/workspace/src/a.txt`], except: [] };
  const edits = { kind: "fs.write", mode: "ask", scope: { paths, mode: "modify" } };
  const passes = (n: number) => (n === 1 && checked(), true);
  e.backend = backend({ files: { "src/a.txt": "a\n" }, passes });
  e.host = asking(e.k, { grants: [edits] });
  const calls = [GRANTED, ask].map((t) => exchange(ROUTE_PATH, [t]));
  e.k.script([...calls, ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH))]);
  return e;
}
interface Case {
  readonly e: EngineWorld;
  readonly run: RunRef;
}
const RUN_OPTIONS = () => {
  const d = digest(CODING);
  return { ...(d.ok ? { definitionDigest: d.value } : {}), channel: () => true };
};
/** A run started beside the engine and stopped `evicted`: at its ask for `ask`, or in its first command, before the ask. */
async function evicted(label: string, ask: Block, at: "ask" | "command" = "ask"): Promise<Case> {
  let stop = () => undefined as void;
  const e = await world(label, ask, () => at === "command" && stop());
  const q = requestOf(e.k.w, 1, CODING);
  const deps = depsOf(e.k, seamsFor({ history: [] }), e.backend, e.host);
  const s = await startRun(q, deps, RUN_OPTIONS());
  if (!s.ok) {
    throw new Error(JSON.stringify(s.error));
  }
  const { handle } = s.value.run;
  stop = () => handle.stop("evicted");
  if (at === "ask") {
    await until({ k: e.k, run: q.run, exit: () => handle.exit as never }, suspended);
    stop();
  }
  expect(await handle.exit).toMatchObject({ kind: "suspended", stop: "evicted" });
  return { e, run: q.run };
}
const call = async ({ e, run }: Case, method: string, id: string, more: object = {}) => {
  const store = e.k.c.store();
  const expectedHead = store.ok ? await store.value.ledger.reader.head(run) : undefined;
  return e.call(method, { operationId: id, run, expectedHead, ...more });
};
const resume = (c: Case, id = "op-r") => call(c, "runs/resume", id);
interface View {
  readonly approval: string;
  readonly binding: string;
  readonly controls?: { readonly approve?: boolean };
}
/** The run's first listed approval, and an answer to it. */
const viewOf = async ({ e }: Case): Promise<View> => {
  const listed = (await e.call("approvals/list", {})).result as { approvals?: View[] } | undefined;
  return listed?.approvals?.[0] as View;
};
const answering = (v: View, choice: "approve" | "deny", id: string) => ({
  operationId: id,
  approval: v.approval,
  binding: v.binding,
  answer: choice,
});
const answer = ({ e }: Case, v: View, choice: "approve" | "deny", id = "op-a") =>
  e.call("approvals/answer", answering(v, choice, id));
const cancel = ({ e, run }: Case) =>
  e.call("runs/cancel", { operationId: "op-c", run, reason: "not needed" });
/** What the client read: the answer's class, and its refusal's code. */
const read = (a: Answer) => {
  const code = (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code;
  return [a.result?.class ?? a.error?.code, ...(code ? [code] : [])];
};
const WAITS = "waits";
const SUSPENDED = "ledger.run.suspended";
/** What `p` settles to, or `WAITS` after `turns` reads of the run's record. */
async function within<T>(c: Case, p: Promise<T>, turns = 6_000): Promise<T | typeof WAITS> {
  let settled: { readonly value: T } | undefined;
  void p.then((value) => (settled = { value }));
  for (let turn = 0; turn < turns && !settled; turn += 1) {
    await recordsOf(c.e.k, c.run);
    await new Promise((resolve) => setImmediate(resolve));
  }
  return settled ? settled.value : WAITS;
}
const reads = async (c: Case, p: Promise<Answer>, turns?: number) => {
  const a = await within(c, p, turns);
  return a === WAITS ? a : read(a);
};
/** A call that must still wait: long enough for a refusal to have come back, and never a success. */
const waits = async (c: Case, p: Promise<Answer>) =>
  expect(await reads(c, p, 60), "the call waits for the exit").toBe(WAITS);
const count = (es: readonly EventEnvelope[], kind: string) =>
  es.filter((x) => x.kind === kind).length;
const ENDS = ["completed", "failed", "cancelled"].map((k) => `ledger.run.${k}`);
/** The run's takeovers, its approval's resolutions and its last record, once it has ended or stands still. */
async function facts(c: Case, turns = 6_000) {
  let es: EventEnvelope[] = [];
  for (let turn = 0; turn < turns; turn += 1) {
    es = await recordsOf(c.e.k, c.run);
    if (ENDS.includes(es.at(-1)?.kind ?? "")) {
      break;
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  const last = es.at(-1);
  return {
    takeovers: count(es, "ledger.run.resumed"),
    resolved: count(es, "authority.approval.resolved"),
    end: last?.kind,
  };
}
/** Settles once the run waits at its ask. */
const asks = ({ e, run }: Case) =>
  until(
    { k: e.k, run, exit: () => new Promise<never>(() => undefined) },
    (es) => count(es, "authority.approval.requested") > 0 && es.at(-1)?.kind === SUSPENDED,
  );
const TAKEN = { takeovers: 2, resolved: 1, end: "ledger.run.completed" };

describe("an answer in the span between a resume's last commit and its exit (FIX.23 AC1, AC2)", () => {
  it.each([
    ["approve", "close"],
    ["deny", "close"],
    ["approve", "release"],
    ["approve", "count"],
  ] as const)(
    "commits the %s once, after the exit, through one takeover (held at the %s)",
    async (choice, seam) => {
      const c = await evicted(`closing-${choice}-${seam}`, EDIT);
      const held = arm(seam);
      try {
        const resumed = resume(c);
        await held.at;
        const view = await viewOf(c);
        expect(view.controls?.approve).toBe(true);
        const answered = answer(c, view, choice);
        await waits(c, answered);
        expect(count(await recordsOf(c.e.k, c.run), "authority.approval.resolved")).toBe(0);
        held.open();
        expect([await reads(c, resumed), await reads(c, answered)]).toEqual([
          ["success"],
          ["success"],
        ]);
        expect(await facts(c)).toEqual(TAKEN);
      } finally {
        held.open();
      }
    },
  );

  it("answers a shell call's approve `recovery_unsupported` after the exit, appending nothing, and takes its deny", async () => {
    const c = await evicted("closing-shell", SHELL);
    const held = arm("close");
    try {
      const resumed = resume(c);
      await held.at;
      const view = await viewOf(c);
      const before = (await recordsOf(c.e.k, c.run)).length;
      const approved = answer(c, view, "approve");
      const denied = answer(c, view, "deny", "op-d");
      await waits(c, approved);
      held.open();
      await resumed;
      expect(await reads(c, approved)).toEqual(["refused-before-mutation", "recovery_unsupported"]);
      expect((await recordsOf(c.e.k, c.run)).length).toBe(before);
      expect(await reads(c, denied)).toEqual(["success"]);
      expect(await facts(c)).toEqual(TAKEN);
    } finally {
      held.open();
    }
  });
});

describe("a driven run's answer, and the hold a refused resume leaves (FIX.23 AC3)", () => {
  it("answers a resumed run's later ask in place, with nothing pending at its resume", async () => {
    const c = await evicted("closing-later-ask", EDIT, "command");
    expect(read(await resume(c))).toEqual(["success"]);
    await within(c, asks(c));
    expect(await reads(c, answer(c, await viewOf(c), "approve"))).toEqual(["success"]);
    expect(await facts(c)).toEqual({ ...TAKEN, takeovers: 1 });
  });

  it("keeps a driven run held when a resume of it is refused: its next ask is offered and answered in place", async () => {
    const e = await world("closing-refused-driven", SHELL);
    const first = hold(e.k);
    const run = runOf(
      await e.call("runs/start", { operationId: "op-s", definition: { tag: "coding" } }),
    );
    const c = { e, run };
    await first.reached;
    expect(read(await resume(c))).toEqual(["refused-before-mutation", "run_limit_reached"]);
    first.release();
    await within(c, asks(c));
    const view = await viewOf(c);
    expect(view?.controls?.approve).toBe(true);
    expect(await reads(c, answer(c, view, "approve"))).toEqual(["success"]);
    expect(await facts(c)).toEqual({ ...TAKEN, takeovers: 0 });
  });

  it("takes an answer in the span as if a resume refused there had not been sent", async () => {
    const c = await evicted("closing-refused-span", EDIT);
    // Four takeovers that meet the pending ask, then the crash-loop park; the unpark is answered at its
    // own record, so the next resume reaches the engine while the unparked run is still closing.
    const q = { ...requestOf(c.e.k.w, 1, CODING), run: c.run };
    const exits: string[] = [];
    while (exits.at(-1) !== "parked" && exits.length < 6) {
      const deps = depsOf(c.e.k, seamsFor({ history: [] }), c.e.backend, c.e.host);
      const taken = await resumeRun(q, deps, RUN_OPTIONS());
      exits.push(taken.ok ? (await taken.value.run.handle.exit).kind : "refused");
    }
    expect(exits.at(-1)).toBe("parked");
    const { takeovers } = await facts(c, 1);
    const held = arm("close");
    try {
      expect(read(await call(c, "runs/unpark", "op-u", { reason: "looked at" }))).toEqual([
        "success",
      ]);
      await held.at;
      const refused = await call(c, "runs/resume", "op-r");
      expect(read(refused)).toEqual(["refused-before-mutation", "run_limit_reached"]);
      const view = await viewOf(c);
      expect(view.controls?.approve).toBe(true);
      const answered = answer(c, view, "approve");
      await waits(c, answered);
      held.open();
      expect(await reads(c, answered)).toEqual(["success"]);
      expect(await facts(c)).toEqual({ ...TAKEN, takeovers: takeovers + 2 });
    } finally {
      held.open();
    }
  });

  it("shuts a started run's signal at the kernel's own exit, before its broker closes", async () => {
    const r = await startAsking(await approvalWorld("closing-signal"), 1, [[SHELL]]);
    await until(r, suspended);
    const { drive } = r.started;
    expect(drive.open()).toBe(true);
    const [held, changed] = [arm("close"), drive.changed()];
    try {
      r.started.run.handle.stop("evicted");
      await held.at;
      expect(drive.open()).toBe(false);
      await changed;
    } finally {
      held.open();
    }
    expect(await r.exit()).toMatchObject({ kind: "suspended", stop: "evicted" });
  });
});

/** A run at its ask that no drive of the engine holds any longer: its resume's exit has settled. */
async function resumed(label: string): Promise<Case & { readonly view: View }> {
  const c = await evicted(label, EDIT);
  expect(read(await resume(c))).toEqual(["success"]);
  return { ...c, view: await viewOf(c) };
}
const HOST_STOP = ["unavailable", "host_shutdown"];
const CANCELLED = { takeovers: 2, resolved: 0, end: "ledger.run.cancelled" };

describe("calls that wait together, and an answer whose resume fails (FIX.23 AC4)", () => {
  it("gives two answers in the span one resolution, one takeover and one `already_resolved`", async () => {
    const c = await evicted("closing-two-answers", EDIT);
    const held = arm("close");
    try {
      void resume(c);
      await held.at;
      const view = await viewOf(c);
      const both = [answer(c, view, "approve"), answer(c, view, "approve", "op-b")] as const;
      await waits(c, both[0]);
      held.open();
      expect([await reads(c, both[0]), await reads(c, both[1])]).toEqual([
        ["success"],
        ["refused-before-mutation", "already_resolved"],
      ]);
      expect(await facts(c)).toEqual(TAKEN);
    } finally {
      held.open();
    }
  });

  it("takes an answer and a cancel that wait together in the order they came", async () => {
    const c = await evicted("closing-answer-cancel", EDIT);
    const held = arm("close");
    try {
      void resume(c);
      await held.at;
      const answered = answer(c, await viewOf(c), "approve");
      await waits(c, answered);
      const cancelled = cancel(c);
      await waits(c, cancelled);
      // The run driven on by the answer's takeover is held at its next model call, where the cancel meets it.
      hold(c.e.k);
      held.open();
      expect([await reads(c, answered), await reads(c, cancelled)]).toEqual([
        ["success"],
        ["success"],
      ]);
      expect(await facts(c)).toEqual({ ...CANCELLED, resolved: 1 });
    } finally {
      held.open();
    }
  });

  it("refuses an answer behind a cancel `closed`", async () => {
    const c = await evicted("closing-cancel-answer", EDIT);
    const held = arm("close");
    try {
      void resume(c);
      await held.at;
      const view = await viewOf(c);
      const cancelled = cancel(c);
      await waits(c, cancelled);
      const answered = answer(c, view, "approve");
      await waits(c, answered);
      held.open();
      expect([await reads(c, cancelled), await reads(c, answered)]).toEqual([
        ["success"],
        ["refused-before-mutation", "closed"],
      ]);
      expect(await facts(c)).toEqual(CANCELLED);
    } finally {
      held.open();
    }
  });

  it.each([
    ["refused before its takeover", "connect", refusal("egress_unavailable", "a test's refusal")],
    ["crashed after its takeover", "count", new RangeError("a test's crash")],
  ] as const)("answers a call that waits on a resume that ends %s", async (_, seam, why) => {
    const c = await resumed(`closing-failed-${seam}`);
    const held = arm(seam);
    try {
      const failed = resume(c, "op-f");
      await held.at;
      const answered = answer(c, c.view, "approve");
      await waits(c, answered);
      held.fail(why);
      expect(await reads(c, failed)).not.toBe(WAITS);
      expect(await reads(c, answered)).toEqual(["success"]);
      expect(await facts(c)).toEqual({ ...TAKEN, takeovers: seam === "count" ? 3 : 2 });
    } finally {
      held.open();
    }
  });

  it("ends a waiting call the caller aborts, `ledger_unavailable`, with no takeover after it", async () => {
    const c = await evicted("closing-abort", EDIT);
    const held = arm("close");
    try {
      const first = resume(c);
      await held.at;
      const quit = new AbortController();
      const params = answering(await viewOf(c), "approve", "op-a");
      const request = { jsonrpc: "2.0", id: 1, method: "approvals/answer", params };
      const answered = c.e.owner.call(request as never, { signal: quit.signal }) as Promise<Answer>;
      await waits(c, answered);
      quit.abort();
      expect(await reads(c, answered)).toEqual(["unavailable", "ledger_unavailable"]);
      held.open();
      await first;
      expect(await facts(c, 60)).toMatchObject({ takeovers: 1, resolved: 0 });
    } finally {
      held.open();
    }
  });
});

describe("a cancel in the span (FIX.23 AC5)", () => {
  it.each(["release", "close"] as const)(
    "ends the run `cancelled` once, after the exit (held at the %s)",
    async (seam) => {
      const c = await evicted(`closing-cancel-${seam}`, EDIT);
      const held = arm(seam);
      try {
        void resume(c);
        await held.at;
        const cancelled = cancel(c);
        await waits(c, cancelled);
        held.open();
        expect(await reads(c, cancelled)).toEqual(["success"]);
        expect(await facts(c)).toEqual(CANCELLED);
        // The principal's reason, captured content of the run's own scope, read back through the store.
        const { reason } = (await recordsOf(c.e.k, c.run)).at(-1)?.payload as { reason: never };
        const store = c.e.k.c.store();
        const kept = store.ok ? await store.value.ledger.reader.content(reason) : undefined;
        expect(kept?.state === "ok" && new TextDecoder().decode(kept.bytes)).toBe("not needed");
      } finally {
        held.open();
      }
    },
  );

  it("is taken in place when the resume it waits on counts no approval pending", async () => {
    const c = await evicted("closing-cancel-count", EDIT, "command");
    const held = arm("count");
    try {
      void resume(c);
      await held.at;
      const cancelled = cancel(c);
      await waits(c, cancelled);
      hold(c.e.k);
      held.open();
      expect(await reads(c, cancelled)).toEqual(["success"]);
      expect(await facts(c)).toEqual({ ...CANCELLED, takeovers: 1 });
    } finally {
      held.open();
    }
  });
});

describe("the engine's drain (FIX.23 AC6)", () => {
  it("answers a waiting answer and a waiting cancel `host_shutdown`, and neither takes the run over", async () => {
    const c = await evicted("closing-drain", EDIT);
    const [held, drain] = [arm("close"), arm("drain")];
    try {
      void resume(c);
      await held.at;
      const calls = [answer(c, await viewOf(c), "approve"), cancel(c)] as const;
      await waits(c, calls[0]);
      const drained = c.e.k.c.drain(LATER);
      const read = [await reads(c, calls[0], 200), await reads(c, calls[1], 200)];
      held.open();
      // The drain is held open, so a takeover after the exit would still find the store and commit.
      const { takeovers, resolved } = await facts(c, 400);
      expect({ read, takeovers, resolved }).toEqual({
        read: [HOST_STOP, HOST_STOP],
        takeovers: 1,
        resolved: 0,
      });
      drain.open();
      expect(await drained).toMatchObject({ kind: "drained", completed: true });
    } finally {
      held.open();
      drain.open();
    }
  });

  it.each([
    ["answer", "connect"],
    ["cancel", "connect"],
    ["answer", "close"],
    ["cancel", "close"],
  ] as const)(
    "ends the %s's takeover that waits at the %s when the drain begins",
    async (method, seam) => {
      const c = await resumed(`closing-drain-${method}-${seam}`);
      const [held, drain] = [arm(seam), arm("drain")];
      try {
        if (seam === "close") {
          // Another run that has ended and is closing: the takeover's claim waits for its exit.
          await c.e.call("runs/start", { operationId: "op-s", definition: { tag: "coding" } });
          await held.at;
        }
        const builds = connected.length;
        const called = method === "answer" ? answer(c, c.view, "approve") : cancel(c);
        await (seam === "close" ? waits(c, called) : held.at);
        const drained = c.e.k.c.drain(LATER);
        held.open();
        expect(await reads(c, called)).toEqual(HOST_STOP);
        expect(connected.length - builds).toBe(seam === "close" ? 0 : 1);
        expect(await facts(c, 400)).toMatchObject({ takeovers: 1, resolved: 0 });
        drain.open();
        expect(await drained).toMatchObject({ completed: true });
      } finally {
        held.open();
        drain.open();
      }
    },
  );

  it("stops a run whose start is still building when the drain begins", async () => {
    const e = await world("closing-drain-start", EDIT);
    const [held, drain] = [arm("connect"), arm("drain")];
    try {
      const started = e.call("runs/start", { operationId: "op-s", definition: { tag: "coding" } });
      await held.at;
      const drained = e.k.c.drain(LATER);
      held.open();
      const c = { e, run: runOf(await started) };
      const stops = async () => {
        const last = (await recordsOf(e.k, c.run)).at(-1);
        return [last?.kind, (last?.payload as { driverStop?: string } | undefined)?.driverStop];
      };
      await facts(c, 400);
      expect(await stops()).toEqual([SUSPENDED, "host_shutdown"]);
      drain.open();
      expect(await drained).toMatchObject({ completed: true });
    } finally {
      held.open();
      drain.open();
    }
  });
});
