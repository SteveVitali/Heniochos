import "./no-network.js";
// The egress part's conformance kit (SD-048; ADR-379; T97; REQ-SEC-445, REQ-SEC-446), run by
// krn-221 in a fresh child from a transpiled copy of this directory. S2 checks the client's
// construction as a plain library and adopts the standalone broker on testkit's bare loop
// (standalone.ts, the docs page's snippet), with no kernel and no compose. S3 refuses a client with no
// `append` or `keyed` seam and runs the part's landed cases: T47's matcher, deny, preset, endpoint and
// enforceability cases, T59's broker cases and T60's secret cases, each with its own teardown. S4
// shows each start key takes effect. S6 is LV-05's (T104), so it is not run here.
// Node loads `cluster` lazily at a server's first listen, and that load reads
// `NODE_CLUSTER_SCHED_POLICY`. Loading it with the kit keeps Node's own read out of S2's plain-library
// check, which constructs the client over a broker served in this process.
import "node:cluster";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type JsonValue, unwrap } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type BrokerClientDeps,
  type BrokerStart,
  type EgressBrokerHandle,
  connectBroker,
  serveBroker,
} from "@heniochos/egress";
import type { KnobCase, Scenario, StandaloneKit } from "@heniochos/testkit";
import { BROKER_CASES } from "./broker-cases.js";
import { EGRESS_CASES } from "./cases.js";
import { SECRET_CASES } from "./secret-cases.js";
import { adoptEgress } from "./standalone.js";
import { channelPair, keyed, route, teardown } from "./support.js";

/** A landed case with the support's teardown after it, as its vitest file runs it in `afterEach`. */
const torndown = (s: Scenario<unknown>): Scenario => ({
  id: s.id,
  run: async (ctx) => {
    try {
      return await s.run(ctx);
    } finally {
      await teardown();
    }
  },
});

const fixtureDeps = (drafts: EventDraft[] = []): BrokerClientDeps => ({
  append: async (d) => void drafts.push(...d),
  keyed: async (t) => keyed(t),
});

/** Connects a client with `start` to a broker served in this process, runs `look`, and closes both. */
async function withStart<T>(
  start: BrokerStart,
  deps: BrokerClientDeps,
  look: (handle: EgressBrokerHandle) => Promise<T>,
): Promise<T> {
  const [child, parent] = channelPair();
  const server = serveBroker(child);
  try {
    const handle = unwrap(await connectBroker(parent, start, deps), "egress");
    try {
      return await look(handle);
    } finally {
      await handle.close();
    }
  } finally {
    server.close();
  }
}

/** The payloads of `kind` a broker started with `start` records for its start and one request with no route token. */
async function recorded(start: BrokerStart, kind: string): Promise<Record<string, JsonValue>[]> {
  const drafts: EventDraft[] = [];
  await withStart(start, fixtureDeps(drafts), async (h) => {
    const at = h.endpoint.kind === "loopback" ? h.endpoint.port : 0;
    await route(`http://127.0.0.1:${at}`, "/not-a-token/x");
    await h.flush();
  });
  return drafts
    .filter((d) => d.kind === kind)
    .map((d) => (d as unknown as { payload: Record<string, JsonValue> }).payload);
}

/** S4: each start key takes effect, observed on the endpoint or the records of a fresh broker. */
const KNOBS: readonly KnobCase[] = [
  {
    name: "listen",
    values: ["loopback", "unix"],
    async observe(_ctx, kind) {
      const dir = mkdtempSync(join(tmpdir(), "egress-kit-"));
      try {
        const listen =
          kind === "unix"
            ? { kind: "unix" as const, path: join(dir, "broker.sock") }
            : { kind: "loopback" as const };
        return await withStart({ listen }, fixtureDeps(), async (h) => h.endpoint.kind);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  },
  {
    name: "restarts",
    values: [0, 2],
    observe: async (_ctx, restarts) =>
      (await recorded({ restarts: restarts as number }, "egress.broker.lifecycle")).map((p) => [
        p.state ?? null,
        p.restarts ?? null,
      ]),
  },
  {
    name: "counter",
    values: [0, 7],
    observe: async (_ctx, counter) =>
      (await recorded({ counter: counter as number }, "egress.request.decided")).map(
        (p) => p.seq ?? null,
      ),
  },
];

export const kit: StandaloneKit<BrokerStart, BrokerClientDeps> = {
  part: "egress",
  tier: "C0",
  config: { listen: { kind: "loopback" }, restarts: 0, counter: 0 },
  deps: () => fixtureDeps(),
  // The orchestrator's client over a broker served in this process; a missing seam is refused before anything is sent.
  construct: (config, deps) => withStart(config, deps, async (h) => h.state()),
  required: { config: [], seams: ["append", "keyed"] },
  adopt: async () => {
    const a = await adoptEgress();
    return { attach: a.attach, dispose: () => a.dispose() };
  },
  scenarios: [...EGRESS_CASES, ...BROKER_CASES, ...SECRET_CASES].map(torndown),
  knobs: KNOBS,
};
