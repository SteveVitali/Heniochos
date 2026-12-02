import "./loopback.js";
// T94j.1 deliverable 4 (D-T59-5's reflection clause; REQ-SEC-406, REQ-SEC-447; ADR-318), through the
// real sidecar: a loopback stub reflects the injected fake key in each response's body. The broker
// revokes the run's binding at its third reflection, and the client records it through REQ-SEC-447's
// kinds, `secrets.reflection.scrubbed` with `bindingRevoked: true`; the binding then injects nothing, so
// the next request presenting its placeholder is refused and never reaches the stub. The count is the
// run's binding's, so three reflections over two dispatches revoke it too, across their `mint` and
// `revoke`. Fake credentials only; every root is temporary; the stubs are this file's own.
import type { EventEnvelope } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import { kindsOf, startAsking } from "./approval-support.js";
import {
  CALLER,
  TOOL_KEY,
  brokerWorld,
  credentialsOf,
  postVia,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import { eventsOf } from "./composed-support.js";

const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CALLER] } });
const scrubbed = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "secrets.reflection.scrubbed").map(
    (e) => e.payload as { reflection: number; bindingRevoked?: boolean },
  );

/** A run whose `CALLER` posts to the reflecting stub `posts[i]` times at its `i`th dispatch. */
async function reflecting(label: string, n: number, posts: readonly number[]) {
  const { k, time } = await brokerWorld(label);
  const s = await stub(1);
  const statuses: number[][] = [];
  const r = await startAsking(
    k,
    n,
    posts.map((_, i) => [shell(`toolu_${String(i + 1)}`)]),
    {
      time,
      host: { programs: [CALLER], grants: stubGrants(s.port) },
      backend: {
        brokerHop: true,
        programs: {
          [CALLER]: async (_o, request, echo) => {
            const credentials = credentialsOf(request);
            const mine: number[] = [];
            for (let i = 0; credentials && i < (posts[statuses.length] ?? 0); i += 1) {
              mine.push((await postVia(credentials)).status);
            }
            statuses.push(mine);
            // The broker's batch, with its reflection records, is appended before the command ends.
            await k.brokers.at(-1)?.flush();
            return echo?.("called");
          },
        },
      },
      edit: (request, deps) => [
        { ...request, placement: { ...request.placement, presets: [stubPreset(s.port)] } },
        deps,
      ],
    },
  );
  await r.exit();
  return { statuses, seen: s.seen, events: await eventsOf(k, r.run) };
}

describe("the reflection revocation (AC2)", () => {
  it("revokes the binding at its third reflection in one dispatch, recorded through secrets.reflection.scrubbed, and injects nothing after", async () => {
    const { statuses, seen, events } = await reflecting("reflect-one", 38, [4]);
    expect(statuses).toEqual([[200, 200, 200, 403]]);
    expect(seen).toEqual([TOOL_KEY, TOOL_KEY, TOOL_KEY]);
    expect(scrubbed(events).map((x) => [x.reflection, x.bindingRevoked ?? false])).toEqual([
      [1, false],
      [2, false],
      [3, true],
    ]);
    const refused = kindsOf(events, "egress.request.decided").at(-1)?.payload;
    expect(refused).toMatchObject({ basis: "placeholder_misplaced" });
  });

  it("counts the run's binding across two dispatches' mint and revoke", async () => {
    const { statuses, seen, events } = await reflecting("reflect-two", 39, [2, 2]);
    expect(statuses).toEqual([
      [200, 200],
      [200, 403],
    ]);
    expect(seen).toEqual([TOOL_KEY, TOOL_KEY, TOOL_KEY]);
    expect(scrubbed(events).map((x) => x.bindingRevoked ?? false)).toEqual([false, false, true]);
    expect(kindsOf(events, "secrets.placement.revoked").length).toBeGreaterThanOrEqual(2);
  });
});
