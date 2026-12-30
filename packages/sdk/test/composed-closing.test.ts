import "./no-network.js";
// FIX.22 AC1, AC2, AC4 and AC5 (REQ-RUN-342, REQ-RUN-309; ADR-458): what a composed run leaves open at its
// end settles and is listed in its terminal's one group, through the run's own writer; a dispatch's
// credentials still minted then are revoked before it; and the terminal is attempted whatever fails on
// the way. Over the scope's SQLite store and the fixture backend: the command no stop ends is a promise
// that never settles, never a process. Fake credentials only.
import { requestCommitter } from "@heniochos/budget";
import { type EventEnvelope, ok } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import { STOP_GRACE_MS, type Timer, hostTimer } from "@heniochos/kernel";
import { AppendFailed } from "@heniochos/ledger";
import {
  ABLATE_VALIDATOR,
  type ComposedRunDeps,
  type PublishedDefinition,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { SHELL_TIMEOUT_MS } from "@heniochos/tools";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KINDS, startAsking } from "./approval-support.js";
import {
  type Block,
  CHECK,
  HANG,
  MODEL,
  PLACEMENT,
  composed,
  eventsOf,
  install,
  ofKind,
  requestOf,
  runScripted,
} from "./composed-support.js";
import { enveloped } from "./lease-support.js";
import { crashedAt, evictedAfter, resumedBy, settleOf, writersWith } from "./recovery-support.js";

const [SETTLED, RESOLVED] = ["effects.effect.settled", "effects.effect.resolved"];
const TURN_CLOSED = "ledger.turn.closed";
const shell = (id: string, program: string): Block => ({
  tool: "shell",
  id,
  input: { argv: [program] },
});
const never = <T>() => new Promise<T>(() => undefined);
/** The host's timer with its first `cut` stop graces cut to 20 ms: the kernel's two, and by default no later one. */
function quick(cut = 2): Timer {
  let graces = 0;
  return {
    sleep: (ms, signal) =>
      hostTimer.sleep(ms === STOP_GRACE_MS && (graces += 1) <= cut ? 20 : ms, signal),
  };
}
const effectOf = (e: EventEnvelope | undefined) => (e?.scope as { effect?: number })?.effect;
/** The last `shell` call's effect. */
const shellOf = (events: readonly EventEnvelope[]) =>
  effectOf(
    ofKind(events, "effects.effect.intended").findLast(
      (e) => (e.payload as { tool: { id: string } }).tool.id === "shell",
    ),
  );
/** The run's last commit group: each record's kind and effect. */
const lastGroup = (events: readonly EventEnvelope[]) =>
  events.filter((e) => e.commit === events.at(-1)?.commit).map((e) => [e.kind, effectOf(e)]);
const settlesOf = (events: readonly EventEnvelope[], n: number | undefined) =>
  ofKind(events, SETTLED)
    .filter((e) => effectOf(e) === n)
    .map((e) => (e.payload as { outcome: unknown }).outcome);
const RUN_CLOSED = { kind: "unknown", tool: "shell", reason: "run_closed" };
const listed = (n: number | undefined) => ({
  correlationId: `e${String(n)}`,
  resolution: "unresolved",
  by: "run_close",
});
/** The `exec` placement's revokes, in order: each one's cause and position. */
const revokesOf = (events: readonly EventEnvelope[]) =>
  ofKind(events, "secrets.placement.revoked")
    .filter((e) => (e.payload as { placement?: string }).placement === PLACEMENT)
    .map((e) => ({ cause: (e.payload as { cause: string }).cause, seq: e.seq }));

type Edit = (d: ComposedRunDeps) => ComposedRunDeps;
interface HungOptions {
  readonly definition?: PublishedDefinition;
  readonly deps?: Edit;
  /** What happens as the held command starts (default: the run is cancelled). */
  readonly onHang?: () => void;
}
/** Run `n`: a `shell` call that ends, then one no stop ends. Its input port is bound, so it takes a cancel. */
async function hung(label: string, n: number, o: HungOptions = {}) {
  const k = await composed(label);
  install(k.w, KINDS);
  let started: (cancel: () => void) => void = () => undefined;
  const cancel = new Promise<() => void>((resolve) => (started = resolve));
  const { deps = (d) => d, onHang = () => void cancel.then((stop) => stop()) } = o;
  const r = await startAsking(k, n, [[shell("toolu_1", CHECK)], [shell("toolu_2", HANG)]], {
    ...(o.definition ? { definition: o.definition } : {}),
    build: { commit: requestCommitter(new Uint8Array(32).fill(0x2f), 1) },
    edit: (q, d) => [q, deps({ ...d, timer: quick() })],
    backend: { programs: { [HANG]: () => (onHang(), never()) } },
  });
  started(() => void r.started.run.handle.cancel("stop it", "principal"));
  const exit = await r.exit();
  return { exit, events: await eventsOf(k, r.run) };
}
const WALLED = enveloped({ budget: { run_wall_ms: 60_000 } });
/** The held command's own deadline passes as it starts, and the host's Date moves past `WALLED`'s ceiling with it. */
function pastWall() {
  let start: () => void = () => undefined;
  const started = new Promise<void>((resolve) => (start = resolve));
  const graces = quick();
  const timer: Timer = {
    sleep: (ms, signal) => (ms === SHELL_TIMEOUT_MS.default ? started : graces.sleep(ms, signal)),
  };
  return {
    onHang: () => (vi.setSystemTime(Date.now() + 61_000), start()),
    deps: (d: ComposedRunDeps) => ({ ...d, timer }),
  };
}
/** The run's last group settles and lists its held `shell`, once, before its ceiling's terminal. */
function walled(events: readonly EventEnvelope[]) {
  const n = shellOf(events);
  expect(lastGroup(events)).toEqual([
    [SETTLED, n],
    [RESOLVED, n],
    [TURN_CLOSED, undefined],
    ["ledger.run.budget_exhausted", undefined],
  ]);
  expect(settlesOf(events, n)).toEqual([RUN_CLOSED]);
}
/** `deps` with each group that lists something at the close given to `at` before its append. */
const atClose = (deps: ComposedRunDeps, at: (group: readonly EventDraft[]) => void) =>
  writersWith(deps, (group) => {
    if (group.some((d) => (d.payload as { by?: string }).by === "run_close")) {
      at(group);
    }
    return "append";
  });

afterEach(() => {
  vi.useRealTimers();
});

describe("a composed run's end closes what it leaves open (AC1, AC2, AC5)", () => {
  it("cancelled over a command no stop ends: its credentials are revoked run-closed, then it settles and is listed in the terminal's group", async () => {
    const { exit, events } = await hung("closing-cancel", 62);
    const n = shellOf(events);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "cancelled" } });
    expect(lastGroup(events)).toEqual([
      [SETTLED, n],
      [RESOLVED, n],
      [TURN_CLOSED, undefined],
      ["ledger.run.cancelled", undefined],
    ]);
    expect(settlesOf(events, n)).toEqual([RUN_CLOSED]);
    expect(ofKind(events, RESOLVED).map((e) => e.payload)).toEqual([listed(n)]);
    // The first dispatch was revoked at its settle, once; the held one at the close, before its group.
    const revokes = revokesOf(events);
    expect(revokes.map((r) => r.cause)).toEqual(["settled", "run-closed"]);
    expect(revokes[1]?.seq).toBe((events.at(-1)?.seq ?? 0) - 4);
  });

  it("ended at the wall-clock ceiling over a dispatched shell: the same records, and budget_exhausted{run_wall_ms}", async () => {
    const { exit, events } = await hung("closing-wall", 63, { definition: WALLED, ...pastWall() });
    expect(exit).toMatchObject({ outcome: { kind: "budget_exhausted", dimension: "run_wall_ms" } });
    walled(events);
    expect(revokesOf(events).map((r) => r.cause)).toEqual(["settled", "run-closed"]);
  });

  it("ended at that ceiling on a resume: the same records, its held dispatch revoked run-closed", async () => {
    const { onHang, deps } = pastWall();
    const s = await evictedAfter("closing-resumed-wall", 69, [[shell("toolu_1", CHECK)]], {
      edit: (q, d) => [{ ...q, definition: WALLED }, d],
      backend: { programs: { [HANG]: () => (onHang(), never()) } },
    });
    const { exit, events } = await resumedBy(s, [[shell("toolu_2", HANG)]], { deps });
    expect(exit).toMatchObject({ outcome: { kind: "budget_exhausted", dimension: "run_wall_ms" } });
    walled(events);
    expect(revokesOf(events).map((r) => r.cause)).toEqual(["settled", "run-closed"]);
  });

  it("completed on a resume over a call recovery left unknown: the terminal's group lists it unresolved", async () => {
    const s = await crashedAt("closing-resume", 64, [[shell("toolu_1", CHECK)]], settleOf("shell"));
    const { exit, events } = await resumedBy(s, []);
    const n = shellOf(events);
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(ofKind(events, RESOLVED).map((e) => e.payload)).toEqual([listed(n)]);
    expect([lastGroup(events)[0], lastGroup(events).at(-1)]).toEqual([
      [RESOLVED, n],
      ["ledger.run.completed", undefined],
    ]);
  });
});

describe("the terminal is always attempted (AC4)", () => {
  it("ends completed where the gate cannot read the record at the close", async () => {
    let refused = 0;
    /** The gate's first read alone asks for the effects' records and the terminals' together. */
    const unread: Edit = (d) => ({
      ...d,
      composition: {
        ...d.composition,
        store: () => {
          const s = d.composition.store();
          if (!s.ok) {
            return s;
          }
          const { ledger } = s.value;
          const events: typeof ledger.reader.events = (run, o) => {
            if (o?.kinds?.includes(SETTLED) && o.kinds.includes("ledger.run.completed")) {
              refused += 1;
              throw new Error("the record is not read");
            }
            return ledger.reader.events(run, o);
          };
          const reader = { ...ledger.reader, events };
          return ok({ ...s.value, ledger: { ...ledger, reader } });
        },
      },
    });
    const k = await composed("closing-unread");
    install(k.w, KINDS);
    // With no verification, nothing begins an effect: the gate's first read is the close's own.
    const request = requestOf(
      k.w,
      65,
      referenceCodingDefinition({ model: MODEL }),
      ABLATE_VALIDATOR,
    );
    const r = await runScripted(k, 65, [], { edit: (_q, d) => [request, unread(d)] });
    expect([refused, r.exit]).toMatchObject([1, { kind: "ended", outcome: { kind: "completed" } }]);
    expect(r.events?.at(-1)?.kind).toBe("ledger.run.completed");
  });

  it("ends cancelled, listing nothing, where the store refuses the grown group as over its limit", async () => {
    const sizes: number[] = [];
    // The store's own refusal: the group is grown past its 64 events before its append.
    const { exit, events } = await hung("closing-limit", 66, {
      deps: (d) =>
        atClose(d, (group) => {
          sizes.push(group.length);
          (group as EventDraft[]).push(...Array.from({ length: 64 }, () => group[0] as EventDraft));
        }),
    });
    expect([sizes, exit]).toMatchObject([[4], { kind: "ended", outcome: { kind: "cancelled" } }]);
    expect(lastGroup(events)).toEqual([
      [TURN_CLOSED, undefined],
      ["ledger.run.cancelled", undefined],
    ]);
    expect(settlesOf(events, shellOf(events))).toEqual([]);
  });

  it("suspends superseded, as landed, where the store refuses the group for a lost lease", async () => {
    const lost = { code: "superseded", fence: 1, current: 2 } as const;
    const { exit, events } = await hung("closing-superseded", 67, {
      deps: (d) =>
        atClose(d, () => {
          throw new AppendFailed(lost);
        }),
    });
    expect(exit).toEqual({ kind: "suspended", stop: "superseded", error: lost });
    expect(ofKind(events, "ledger.run.cancelled")).toEqual([]);
  });

  it("ends cancelled, its effect listed, where the broker never answers the held dispatch's revoke", async () => {
    let asked = 0;
    const silent: Edit = (d) => ({
      ...d,
      timer: quick(Infinity),
      composition: {
        ...d.composition,
        egress: async (start, over) => {
          const h = await d.composition.egress(start, over);
          if (!h.ok) {
            return h;
          }
          const revoke: typeof h.value.revoke = (placement, cause, effect) =>
            cause === "run-closed" && placement === PLACEMENT
              ? ((asked += 1), never())
              : h.value.revoke(placement, cause, effect);
          return ok({ ...h.value, revoke });
        },
      },
    });
    const bound = hostTimer.sleep(20_000, new AbortController().signal);
    const ended = await Promise.race([
      hung("closing-silent", 68, { deps: silent }),
      bound.then(() => undefined),
    ]);
    expect(ended?.exit).toMatchObject({ kind: "ended", outcome: { kind: "cancelled" } });
    expect([asked, lastGroup(ended?.events ?? []).map(([kind]) => kind)]).toEqual([
      1,
      [SETTLED, RESOLVED, TURN_CLOSED, "ledger.run.cancelled"],
    ]);
  });
});
