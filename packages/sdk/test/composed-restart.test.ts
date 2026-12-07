import "./loopback.js";
// T94j.1 deliverable 5 (ADR-307 decisions 5, 13 and 14; ADR-318): the broker's decider is bound in
// `buildRun`, over the writer the hand-over binds, so a resumed run's restarted broker carries it. A run
// evicted before any placement is resumed in T94f's form; while it holds the taken-over writer, a
// placement loaded with an origin through its broker's handle sends a tunnel miss to the listener, and
// the miss's decision commits through that writer before the 403. A resumed run's dispatch, which would
// load, mint and revoke for a tool call, is T94n's (D-T94j-1): before the re-attach no resumed run runs
// a tool call's command. Its test command does, and its dispatch loads, mints and revokes as a start's.
import type { RunRef } from "@heniochos/contracts";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import { referenceCodingDefinition, resumeComposedRun, startComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { kindsOf } from "./approval-support.js";
import { connectVia } from "./broker-support.js";
import {
  MODEL,
  PLACEMENT,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  eventsOf,
  exchange,
  install,
  requestOf,
  seamsFor,
} from "./composed-support.js";

const H = (c: string) => `sha256:${c.repeat(64)}`;
/** A placement with no rule and the loopback literal, so a tunnel to loopback is a miss its decider decides. */
const empty = {
  schema: "heniochos/egress-policy@1",
  placement: "probe-1",
  grantSet: H("0"),
  version: 1,
  default: "deny",
  destinations: [],
  routes: [],
  addresses: { literals: ["127.0.0.1"] },
  presets: [],
} as unknown as EgressPolicy;

describe("the decider at a resumed run's restart (AC3)", () => {
  it("decides a miss on the resumed run's broker through the taken-over writer, before the 403", async () => {
    const k = await composed("restart-decider");
    install(
      k.w,
      referenceCodingDefinition({ model: MODEL }).plan.components.map((c) => c.declaration.kind),
    );
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const request = requestOf(k.w, 37, referenceCodingDefinition({ model: MODEL }));
    const deps = depsOf(k, seamsFor({ history: [] }), backend(), { unmatched: "deny" });
    const started = await startComposedRun(request, deps);
    if (!started.ok) {
      throw new Error(JSON.stringify(started.error));
    }
    started.value.handle.stop("evicted");
    expect(await started.value.handle.exit).toMatchObject({ kind: "suspended", stop: "evicted" });
    const run = request.run as RunRef;
    const before = (await eventsOf(k, run)).length;
    const seen: { answer?: unknown; decided: number }[] = [];
    // At the resumed run's first model request, it holds the taken-over writer.
    k.before = async () => {
      if (seen.length > 0) {
        return;
      }
      const broker = k.brokers.at(-1);
      const loaded = await broker?.load({ id: "probe-1", origin: 1 }, empty);
      const port = (broker?.endpoint as { port: number }).port;
      const answer = loaded?.ok
        ? await connectVia(port, loaded.value.token, "127.0.0.1:9")
        : loaded;
      // The effect decisions: the request's own model-request permit commits in the hook (T94n.4c).
      const decided = kindsOf(
        (await eventsOf(k, run)).slice(before),
        "authority.decision.recorded",
      ).filter((e) => (e.payload as { subject?: string }).subject === "effect");
      seen.push({ answer, decided: decided.length });
    };
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const resumed = await resumeComposedRun(request, deps);
    expect(resumed.ok ? "resumed" : JSON.stringify(resumed.error)).toBe("resumed");
    await (resumed.ok ? resumed.value.handle.exit : undefined);
    const [call] = seen;
    expect(call?.answer).toEqual({ status: 403, refusal: "default_deny" });
    expect(call?.decided).toBe(1);
    const events = (await eventsOf(k, run)).slice(before);
    const resumedAt = events.find((e) => e.kind === "ledger.run.resumed")?.seq ?? Infinity;
    const decision = kindsOf(events, "authority.decision.recorded").find(
      (e) => (e.payload as { origin?: string }).origin === "egress",
    );
    expect(decision?.payload).toMatchObject({ verdict: "deny", effect: 1, kinds: ["net.connect"] });
    expect((decision?.seq ?? 0) > resumedAt).toBe(true);
    expect(k.brokers).toHaveLength(2);
    // The takeover carries the per-dispatch wrapper too: the resumed run's test command loads, mints and
    // revokes on the restarted broker under its gate ordinal (a tool call's resumed dispatch is T94n's).
    const intent = kindsOf(events, "effects.effect.intended").at(-1);
    const minted = kindsOf(events, "secrets.placement.minted").filter(
      (e) => (e.payload as { placement: string }).placement === PLACEMENT,
    );
    expect(minted.map((e) => (e.payload as { origin?: number }).origin)).toEqual([
      (intent?.scope as { effect: number }).effect,
    ]);
    expect(kindsOf(events, "secrets.placement.revoked")).toHaveLength(1);
  });
});
