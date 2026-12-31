// T105h's cases on the job's half of the request gate (ADR-466, amending ADR-432's decision 4), offline:
// what `serveGate` answers over a fake channel, with the landed `Lv01Pacer` and, through `runLegJob` over
// LV-10's fixture journal, the landed `LegRun.request`. `tell` delivers its messages in one tick, as a job
// whose loop was busy receives them. No child, model or provider. Prints nothing.
import "../no-network.js";
import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { NAME } from "../composed-world.js";
import { tempRoot } from "../support.js";
import { admitLegJob, planLegJob, runLegJob } from "./jobs.js";
import { lv01Pacer } from "./lv01.js";
import { type GateChannel, type GateMessage, serveGate } from "./lv02-gate.js";
import { lv02Input, lv02Trials } from "./lv02.js";
import { lv10Journal } from "./lv10-fixture.js";
import { C10B } from "./lv10-c10b.js";

const LIMIT = "budget_exhausted limits.model-requests";
const ask = (id: string): GateMessage => ({ gate: "request", id, replicate: 1 });
const done = (id: string): GateMessage => ({ gate: "done", id });
/** Long enough for every close and answer: they take microtasks alone. */
const turn = () => new Promise((resolve) => setTimeout(resolve, 5));

/** A gate's fake channel over `pacer`: `tell` delivers in one tick, and `said` lists each answer. */
function channelOf(pacer: ReturnType<typeof lv01Pacer>, granted: { n: number }) {
  const said: string[] = [];
  const channel = Object.assign(new EventEmitter(), {
    connected: true,
    send(m: GateMessage) {
      const why =
        m.gate === "refused" ? ` ${m.refusal.code} ${m.refusal.path?.join(".") ?? ""}` : "";
      said.push(`${m.gate} ${m.id}${why}`);
    },
  });
  const gate = serveGate(channel as GateChannel, pacer, granted);
  const tell = (...ms: GateMessage[]) => ms.forEach((m) => channel.emit("message", m));
  const lose = () => ((channel.connected = false), channel.emit("disconnect"));
  return { said, tell, lose, end: gate.end };
}
/** One admitted job of one run, its step open; `ended` closes it and answers its outcome and its reason. */
async function opened() {
  const job = { ...C10B, runs: 1 };
  const admission = await lv10Journal(tempRoot("t105h-gate"));
  const plan = planLegJob(lv02Input(job, NAME, "LV-10"));
  const admitted = "code" in plan ? plan : admitLegJob(plan, admission);
  if ("code" in admitted) {
    throw new Error(admitted.code);
  }
  const real = lv01Pacer(lv02Trials(job));
  let asked = 0;
  const pacer = {
    ...real,
    counted: (...a: Parameters<typeof real.counted>) => (asked++, real.counted(...a)),
  };
  const cost = { currency: "USD", amount: { coefficient: "0", scale: 0 } } as const;
  const step = async (at: Parameters<typeof real.open>[0]) => (await real.open(at), { cost });
  const record = runLegJob(admitted, { ...admission, clock: () => 0, step });
  const granted = { n: 0 };
  const ended = async () => {
    real.done();
    const { outcome, reason } = await record;
    return [outcome, ...(reason ? [`${reason.code} ${reason.path?.join(".") ?? ""}`] : [])];
  };
  await turn();
  return { ...channelOf(pacer, granted), pacer, granted, ended, asked: () => asked };
}

describe("one model request at a time, across the channel (T105h)", () => {
  it("grants a request that comes in one tick with the last one's `done`, and the job goes on", async () => {
    const g = await opened();
    g.tell(ask("a"));
    // With nothing closing, a request reaches the pacer in the tick it comes.
    expect(g.asked()).toBe(1);
    await turn();
    g.tell(done("a"), ask("b"));
    await turn();
    expect([g.said, g.granted.n]).toEqual([["granted a", "granted b"], 2]);
    g.tell(done("b"));
    await turn();
    expect(await g.ended()).toEqual(["completed"]);
  });

  it("refuses a request while another is open and not done, and the job stops", async () => {
    const g = await opened();
    g.tell(ask("a"));
    await turn();
    g.tell(ask("b"));
    await turn();
    expect([g.said, g.granted.n]).toEqual([["granted a", `refused b ${LIMIT}`], 1]);
    g.tell(done("a"));
    await turn();
    expect(await g.ended()).toEqual(["stopped", LIMIT]);
  });

  it("grants one of two requests that come with a `done`, and refuses the other", async () => {
    const g = await opened();
    g.tell(ask("a"));
    await turn();
    g.tell(done("a"), ask("b"), ask("c"));
    await turn();
    expect([g.said, g.granted.n]).toEqual([["granted a", "granted b", `refused c ${LIMIT}`], 2]);
    g.tell(done("b"));
    await turn();
    expect(await g.ended()).toEqual(["stopped", LIMIT]);
  });

  it("opens nothing for a request that waits when the child's requests are ended, and serves a later one", async () => {
    const g = await opened();
    g.tell(ask("a"));
    await turn();
    g.tell(done("a"), ask("b"));
    g.end();
    await turn();
    expect([g.said, g.granted.n]).toEqual([["granted a", "refused b not_admitted gate"], 1]);
    g.tell(ask("c"));
    await turn();
    expect([g.said.at(-1), g.granted.n]).toEqual(["granted c", 2]);
    g.tell(done("c"));
    await turn();
    expect(await g.ended()).toEqual(["completed"]);
  });

  it("opens nothing for a request that waits when its channel is lost, and serves the next child's", async () => {
    const g = await opened();
    g.tell(ask("a"));
    await turn();
    g.tell(done("a"), ask("b"));
    g.lose();
    await turn();
    expect([g.said, g.granted.n]).toEqual([["granted a"], 1]);
    const next = channelOf(g.pacer, g.granted);
    next.tell(ask("c"));
    await turn();
    expect([next.said, g.granted.n]).toEqual([["granted c"], 2]);
    next.tell(done("c"));
    await turn();
    expect(await g.ended()).toEqual(["completed"]);
  });
});
