// T77a AC1 (budget's side) and AC4 (REQ-KRN-134 to -136; REQ-KRN-135, Amendment 2 choices 8–9): the
// three new kinds name their committed bodies by id and digest, stated, budget-owned, audit, C0, on the
// run stream and bounded under the stores' record limit; and each loop-shape guard driven to its
// threshold records one `budget.guard.tripped` before the run's terminal record, with T43's stop
// unchanged, which a rebuilt guard returns again with no second record. A parallel-call wait records
// nothing.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check, digest, kindTable } from "@heniochos/contracts";
import type { CallOutcome } from "@heniochos/contracts/harness";
import type { EventDraft } from "@heniochos/contracts/run";
import { type Admission, type ExecutionGuard, GUARD_EVENT_SCHEMAS } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { LOOSE, RUN, TARIFF, estimate, rig, stream, withLimit } from "./fixtures/guard.fixture.js";

const committed = (name: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${name}.1.json`, import.meta.url)),
      "utf8",
    ),
  ) as { $id: string };
const NEW = {
  "budget.limit.warned": "budget-limit-warned",
  "budget.guard.tripped": "budget-guard-tripped",
  "budget.reservation.released": "budget-reservation-released",
} as const;

describe("the three kinds and their committed bodies (AC1)", () => {
  it("name each committed body by id and digest; each kind is stated, budget-owned, audit, C0, run-stream and bounded", () => {
    for (const [kind, file] of Object.entries(NEW)) {
      const s = GUARD_EVENT_SCHEMAS[kind as keyof typeof NEW];
      const body = committed(file);
      expect([body.$id, (digest(body) as { value: string }).value], kind).toEqual([s.id, s.digest]);
      const spec = kindTable.find((k) => k.kind === kind);
      expect(
        [spec?.owner, spec?.tier, spec?.streams, spec?.retention, spec?.contentSlots, spec?.intent],
        kind,
      ).toEqual(["budget", "C0", ["run"], "audit", [], false]);
      expect(spec?.maxBodyBytes as number, kind).toBeLessThan(65_536);
    }
  });
});

const outcome = (o: Record<string, unknown>) => o as unknown as CallOutcome;
const toolError = (tool: string, errorClass: string) =>
  outcome({ kind: "tool_error", tool, errorClass, message: {} });
const malformed = () =>
  outcome({ kind: "rejected", tool: "exec", rejection: "unparseable", errors: [] });
/** Each loop-shape guard: its threshold, how to reach it, and the counter its trip names. */
const GUARDS: readonly [
  string,
  number,
  (g: ExecutionGuard, clock: { advance(ms: number): void }) => Promise<Admission>,
  string,
  number,
][] = [
  [
    "maxConsecutiveMalformed",
    3,
    async (g) => {
      await g.onToolOutcome(malformed());
      await g.onToolOutcome(malformed());
      return g.onToolOutcome(malformed());
    },
    "malformed_output_limit",
    3,
  ],
  [
    "maxConsecutiveToolErrors",
    2,
    async (g) => {
      await g.onToolOutcome(toolError("a", "execution_failed"));
      return g.onToolOutcome(toolError("b", "output_invalid"));
    },
    "tool_error_limit",
    2,
  ],
  [
    "maxIdenticalToolErrors",
    2,
    async (g) => {
      await g.onToolOutcome(toolError("a", "execution_failed"));
      await g.onToolOutcome(outcome({ kind: "ok", tool: "a", result: {} }));
      return g.onToolOutcome(toolError("a", "execution_failed"));
    },
    "tool_error_limit",
    2,
  ],
  [
    "noProgressMs",
    3000,
    async (g, clock) => {
      clock.advance(3001);
      return g.tick();
    },
    "no_progress",
    3001,
  ],
];

describe("a loop-shape guard's trip (REQ-KRN-135)", () => {
  it.each(GUARDS)(
    "%s: one record before the terminal, T43's stop unchanged, and the same stop from a rebuilt guard with no second record",
    async (guard, threshold, drive, reason, counter) => {
      const r = await rig(withLimit(LOOSE, guard, threshold));
      const stop = await drive(r.guard, r.clock);
      expect(stop).toEqual({
        verdict: "stop",
        outcome: {
          kind: "failed",
          reason,
          cause: "subject",
          ...(guard === "noProgressMs" ? {} : { guard }),
        },
      });
      // The loop's own terminal record follows the stop.
      await r.ledger.sink(RUN).append([
        {
          kind: "ledger.run.failed",
          schema: {
            id: "heniochos/terminal-outcome@1",
            digest: GUARD_EVENT_SCHEMAS["budget.usage.consumed"].digest,
          },
          payload: (stop as { outcome: object }).outcome,
        } as unknown as EventDraft,
      ]);
      const all = await stream(r.ledger);
      const trips = all.filter((e) => e.kind === "budget.guard.tripped");
      expect(trips.map((e) => e.payload)).toMatchObject([
        { guard, counter, reason, admission: stop, policy: LOOSE.profile },
      ]);
      expect(check(committed("budget-guard-tripped"), trips[0]?.payload).ok).toBe(true);
      const terminal = all.find((e) => e.kind === "ledger.run.failed");
      expect((trips[0]?.seq ?? Infinity) < (terminal?.seq ?? 0)).toBe(true);
      const rebuilt = r.reopen();
      expect([
        await rebuilt.admit({ kind: "step" }),
        await rebuilt.tick(),
        await rebuilt.onToolOutcome(outcome({ kind: "ok", tool: "a", result: {} })),
      ]).toEqual([stop, stop, stop]);
      expect((await stream(r.ledger)).length).toBe(all.length);
    },
  );

  it("records nothing for a parallel-call wait", async () => {
    const r = await rig(withLimit(LOOSE, "maxParallelCalls", 1));
    const call = (attempt: string) =>
      r.guard.beforeModelCall({
        attempt,
        purpose: "main",
        request: estimate(10),
        output: 10,
        tariff: TARIFF,
      });
    expect([(await call("w-1")).verdict, (await call("w-2")).verdict]).toEqual(["admit", "wait"]);
    expect(await stream(r.ledger)).toEqual([]);
  });
});
