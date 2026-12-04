import "./loopback.js";
// T94n.1a deliverable 2 (T94m.2's deliverable 3; ADR-331 decision 3; D-T59-5; REQ-SEC-413 bound for
// its count and its interrupt; ADR-337), over the real SQLite store and the real sidecar child:
// each dispatch in the run's `exec` placement pushes the run's current turn, and awaits it before
// its `mint`.
// - A shell call of `composed-support`'s refusing command has its egress refused three times for
//   one reason; the third refusal interrupts the turn pushed at its dispatch, which closes
//   `awaiting_input`.
// - Given input, the next turn's dispatch counts afresh under that turn, and its third refusal cuts
//   it.
// - With the push held, the validator's dispatch mints nothing until the push is answered.
// No case stops or kills its run. Hand-run mutants fail each case (the run ledger). Fake
// credentials only; every root is temporary.
import { type EventEnvelope, ok } from "@heniochos/contracts";
import { requestCommitter } from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { type ApprovalRun, approvalWorld, startAsking } from "./approval-support.js";
import { PLACEMENT, REFUSED, eventsOf, ofKind, refusing } from "./composed-support.js";

const shell = (id: string) => ({ tool: "shell", id, input: { argv: [REFUSED] } });
const HOST = { programs: [REFUSED] };
const payloads = (events: readonly EventEnvelope[], kind: string) =>
  ofKind(events, kind).map((e) => e.payload as Record<string, unknown>);
/**
 * Each refusal the exec placement's broker recorded: its count in its turn, and whether it
 * interrupted.
 */
const counted = (events: readonly EventEnvelope[]) =>
  payloads(events, "egress.request.decided")
    .filter((p) => p.placement === PLACEMENT)
    .map((p) => [p.refusals, p.turnInterrupted]);
const closes = (events: readonly EventEnvelope[]) =>
  payloads(events, "ledger.turn.closed").map((p) => [p.turn, (p.outcome as { kind: string }).kind]);
const THIRD = [
  [1, undefined],
  [2, undefined],
  [3, true],
];

describe("the exec placement's turn push (deliverable 2; AC2)", () => {
  it("interrupts the turn pushed at a dispatch at its third same-reason refusal, and that turn closes awaiting_input", async () => {
    const k = await approvalWorld("exec-turn");
    const refused: (string | undefined)[] = [];
    const r = await startAsking(k, 74, [[shell("toolu_1")]], {
      host: HOST,
      backend: { brokerHop: true, programs: refusing(() => k.brokers.at(-1), refused) },
    });
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    expect(refused).toEqual(Array(3).fill("host_not_allowed"));
    const events = await eventsOf(k, r.run);
    expect(counted(events)).toEqual(THIRD);
    expect(payloads(events, "kernel.interrupt.applied")).toMatchObject([{ target: "tool" }]);
    expect(closes(events)).toEqual([
      [1, "awaiting_input"],
      [2, "run_ended"],
    ]);
  });

  it("counts the next turn's dispatch afresh under that turn: given input, its third refusal interrupts it", async () => {
    const k = await approvalWorld("exec-next-turn");
    const box: { r?: ApprovalRun } = {};
    const program = refusing(() => k.brokers.at(-1))[REFUSED];
    let sent = false;
    box.r = await startAsking(k, 75, [[shell("toolu_1")], [shell("toolu_2")]], {
      host: HOST,
      // The run's input port, so its first dispatch sends the follow-up the cut turn's reopening
      // opens for.
      build: { commit: requestCommitter(new Uint8Array(32).fill(0x2e), 1) },
      backend: {
        brokerHop: true,
        programs: {
          [REFUSED]: async (o, q, echo) => {
            const r = box.r as ApprovalRun;
            if (!sent) {
              sent = true;
              const op = { scope: r.run.scope, principal: "principal-1", id: "op-follow" } as never;
              const input = { parts: [{ kind: "text", text: "and again" }] } as never;
              await r.started.run.handle.send(input, op, { whenBusy: "follow_up" });
            }
            return program(o, q, echo);
          },
        },
      },
    });
    const r = box.r;
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    const events = await eventsOf(k, r.run);
    expect(counted(events)).toEqual([...THIRD, ...THIRD]);
    expect(payloads(events, "ledger.turn.opened").map((p) => [p.turn, p.trigger])).toEqual([
      [1, "task"],
      [2, "input"],
      [3, "continue"],
    ]);
    expect(closes(events)).toEqual([
      [1, "awaiting_input"],
      [2, "awaiting_input"],
      [3, "run_ended"],
    ]);
  });

  it("mints no exec credential before the dispatch's push is answered", async () => {
    const k = await approvalWorld("exec-held");
    const calls: string[] = [];
    let reached = () => undefined as void;
    const at = new Promise<void>((resolve) => (reached = resolve));
    let answer = () => undefined as void;
    const held = new Promise<void>((resolve) => (answer = resolve));
    // The validator's dispatch, at the completion gate: its push is held until the case answers it.
    const r = await startAsking(k, 76, [], {
      edit: (request, deps) => [
        request,
        {
          ...deps,
          composition: {
            ...deps.composition,
            egress: async (start, c) => {
              const h = await deps.composition.egress(start, c);
              return h.ok
                ? ok({
                    ...h.value,
                    turn: async (p: string, t: string) => {
                      calls.push(`turn ${p}:${t}`);
                      if (p === PLACEMENT) {
                        reached();
                        await held;
                      }
                      return h.value.turn(p, t);
                    },
                    mint: (p: Parameters<typeof h.value.mint>[0]) => (
                      calls.push(`mint ${p.id}`),
                      h.value.mint(p)
                    ),
                  })
                : h;
            },
          },
        },
      ],
    });
    const exec = () => calls.filter((c) => c.includes(PLACEMENT));
    await at;
    expect(exec()).toEqual([`turn ${PLACEMENT}:1`]);
    answer();
    expect((await r.exit()).outcome).toMatchObject({ kind: "completed" });
    expect(exec()).toEqual([`turn ${PLACEMENT}:1`, `mint ${PLACEMENT}`]);
  });
});
