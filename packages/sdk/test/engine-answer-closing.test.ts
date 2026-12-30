import "./no-network.js";
// FIX.23 (ADR-456): an answer or a cancel sent while a held run is closing, through the engine's methods
// over the composed run on the SQLite store. A run is host-stopped `evicted` at its ask, or before any
// step, and the engine resumes it. The span between the resume's last commit and its exit is held open at
// a seam of the run's own parts, each wrapped without changing a call or a result: the taken lease's
// `release` (before the kernel's exit) or the broker's `close` (after it). `count` holds the resume
// binding before it counts the pending approvals, and `connect` a build before its broker opens. A wait
// is a bounded number of reads of the run's record, never the clock's. Fake credentials only.
import type * as Authority from "@heniochos/authority";
import { type EventEnvelope, type RunRef, digest, ok } from "@heniochos/contracts";
import type * as Replay from "@heniochos/effects/replay";
import type * as Egress from "@heniochos/egress";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resumeRun } from "../src/defaults/composed-resume.js";
import { startRun } from "../src/defaults/composed-run.js";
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
  engineWorld,
  hold,
  recordsOf,
  runOf,
} from "./engine-support.js";

/** The seams a case holds: each armed one waits, once reached, until the case opens it. */
const seams = vi.hoisted(() => new Map<string, () => Promise<void>>());
vi.mock("@heniochos/egress", async (original) => {
  const m = await original<typeof Egress>();
  const connectBroker: typeof m.connectBroker = async (...a) => {
    await seams.get("connect")?.();
    const r = await m.connectBroker(...a);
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

type Seam = "connect" | "count" | "release" | "close";
/** Arms `seam`: `at` settles once a call reaches it, and `open` lets that call and every later one through. */
function arm(seam: Seam) {
  let [reach, open] = [() => undefined as void, () => undefined as void];
  const at = new Promise<void>((resolve) => (reach = resolve));
  const opened = new Promise<void>((resolve) => (open = resolve));
  seams.set(seam, () => (reach(), opened));
  return { at, open: () => (seams.delete(seam), open()) };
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
const resume = (c: Case) => call(c, "runs/resume", "op-r");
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
const answer = ({ e }: Case, v: View, choice: "approve" | "deny", id = "op-a") =>
  e.call("approvals/answer", {
    operationId: id,
    approval: v.approval,
    binding: v.binding,
    answer: choice,
  });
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
