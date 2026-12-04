import "./no-network.js";
// T94n deliverables 2 and 4 (ADR-335; ruling 2 for T94n, points 1 and 4; ruling 4, point 2): a run whose
// host crashed after its test command was permitted, and before its marker, is taken over by a fresh
// composition over the same SQLite store and fixture backend. Recovery dispatches the command once, through
// the validator's placement, on the requirement `verify` proposes and with the authorization its own
// revalidation minted; the hand-over admits the run inside `recover`, before that dispatch, on a resume and
// on an unpark.
import { normalizeRequirements } from "@heniochos/authority";
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import type { TestCommandConfig } from "@heniochos/verify";
import { TEST_COMMAND_TOOL, testCommandAttempt } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { eventsOf, ofKind } from "./composed-support.js";
import { crashedAt, markerOf, resumedBy } from "./recovery-support.js";

interface Command {
  readonly command: { readonly argv?: readonly string[] };
  readonly request: {
    readonly authorization?: {
      readonly effect: { readonly ordinal: number };
      readonly args: string;
      readonly requirements: string;
    };
  };
}
const scoped = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;
const at = (events: readonly EventEnvelope[], kind: string, n?: number) =>
  events.findIndex((e) => e.kind.endsWith(kind) && scoped(e) === n);

/** Run `n` crashed at its test command's marker, then taken over (after `before` takeovers, unparked when given). */
async function reexecuted(label: string, n: number, before = 0) {
  const s = await crashedAt(label, n, [], markerOf(TEST_COMMAND_TOOL));
  const crashed = await eventsOf(s.k, s.request.run as RunRef);
  let after = s.k;
  for (let i = 0; i < before; i += 1) {
    after = (await resumedBy(s, [], { after, crash: () => true })).k;
  }
  const parked = before > 0 ? await resumedBy(s, [], { after }) : undefined;
  const from = s.seen.length;
  const resumed = await resumedBy(s, [], {
    ...(parked ? { after: parked.k } : {}),
    ...(parked ? { unpark: { by: { kind: "operator", id: "op-c" }, operation: "op-unpark" } } : {}),
  } as never);
  const effect = scoped(crashed.find((e) => e.kind === "effects.effect.intended") as EventEnvelope);
  const argv = (s.request.verification?.config as TestCommandConfig).argv.join(" ");
  const commands = (s.seen.slice(from) as Command[]).filter(
    (c) => c.command.argv?.join(" ") === argv,
  );
  return { s, crashed, parked, resumed, effect, commands };
}
type Reexecuted = Awaited<ReturnType<typeof reexecuted>>;
let first: Promise<Reexecuted> | undefined;
const once = () => (first ??= reexecuted("reexecute", 71));
/** Where the resume's admission falls: its mint, unscoped, after the takeover and before the command's dispatch. */
const admission = ({ resumed, effect }: Reexecuted) => {
  const taken = resumed.events.findLastIndex((e) => e.kind === "ledger.run.resumed");
  const minted = resumed.events.findIndex(
    (e, i) => i > taken && e.kind.endsWith(".placement.minted") && scoped(e) === undefined,
  );
  return { taken, minted, dispatched: at(resumed.events, "effects.effect.dispatched", effect) };
};

describe("the test command's re-execution (AC2) and the run's admission at the hand-over (AC4)", () => {
  it("dispatches a permitted, never-dispatched test command after the takeover: one command, through the validator's placement, and its dispatch settles", async () => {
    const r = await once();
    expect(at(r.crashed, "effects.effect.dispatched", r.effect)).toBe(-1);
    expect(at(r.crashed, "authority.decision.recorded", r.effect)).toBeGreaterThan(-1);
    expect(r.commands).toHaveLength(1);
    const settled = ofKind(r.resumed.events, "effects.effect.settled").filter(
      (e) => scoped(e) === r.effect,
    );
    expect(settled.map((e) => (e.payload as { outcome: { kind: string } }).outcome.kind)).toEqual([
      "ok",
    ]);
    // Its dispatch's credentials are revoked after the gate's settle, as on a fresh run (ADR-318).
    expect(at(r.resumed.events, ".placement.revoked", r.effect)).toBeGreaterThan(
      at(r.resumed.events, "effects.effect.settled", r.effect),
    );
  });

  it("admits the resumed run in the hand-over, before the re-dispatch: the restarted broker's admission precedes the dispatch", async () => {
    const r = await once();
    const { taken, minted, dispatched } = admission(r);
    expect(taken).toBeGreaterThan(-1);
    expect(minted).toBeGreaterThan(taken);
    expect(dispatched).toBeGreaterThan(minted);
    expect(r.commands).toHaveLength(1);
  });

  it("admits an unparked run in the hand-over, before the re-dispatch, and a parked run never", async () => {
    // Four takeovers crash before any progress fact: the crash-loop guard parks the run at the fifth.
    const r = await reexecuted("reexecute-unpark", 72, 4);
    expect(ofKind(r.parked?.events ?? [], "ledger.run.parked")).toHaveLength(1);
    expect(r.commands).toHaveLength(1);
    const { taken, minted, dispatched } = admission(r);
    expect(at(r.resumed.events, "ledger.run.unparked")).toBeGreaterThan(-1);
    expect(minted).toBeGreaterThan(taken);
    expect(dispatched).toBeGreaterThan(minted);
  });

  it("re-decides on the requirement verify proposes: the export's intent's, and the one the run's first proposal recorded", async () => {
    const r = await once();
    const config = r.s.request.verification?.config as TestCommandConfig;
    const stand = { exec: {} as never, fence: {} as never, capture: async () => ({}) as never };
    const proposed = testCommandAttempt(config, stand).intent("validation").requirement;
    const digest = (normalizeRequirements([proposed]) as { digest: string }).digest;
    const decision = r.crashed.find(
      (e) => e.kind === "authority.decision.recorded" && scoped(e) === r.effect,
    );
    expect((decision?.payload as { requirementDigest: string }).requirementDigest).toBe(digest);
    expect(r.commands.map((c) => c.request.authorization?.requirements)).toEqual([digest]);
  });

  it("stamps the re-executed command with the authorization recovery's revalidation minted for its effect", async () => {
    const r = await once();
    const intent = r.crashed.find((e) => e.kind === "effects.effect.intended");
    const { argsDigest } = (intent?.payload as { delivery: { argsDigest: string } }).delivery;
    expect(r.commands).toHaveLength(1);
    expect(r.commands[0]?.request.authorization).toMatchObject({
      effect: { ordinal: r.effect },
      args: argsDigest,
    });
    expect(admission(r).dispatched).toBeGreaterThan(admission(r).minted);
  });
});
