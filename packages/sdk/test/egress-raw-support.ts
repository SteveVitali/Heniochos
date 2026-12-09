// T94o deliverable 4a's world (D-T49-4's egress clause; ADR-365): `composed-egress.test.ts`' broker
// world (`brokerWorld`, `brokerHop: true`), its exec placement given one sealed preset whose one
// `permit` destination is raw TCP to the loopback literal `broker-support` grants (test-only
// policy), in `tunnel` mode, which the broker cannot hold, and one scripted `shell` call of
// `CALLER`. It loads no guard: it takes the guard of the test that imports it.
import { digest, unwrap } from "@heniochos/contracts";
import type { EgressPreset } from "@heniochos/contracts/authority";
import { CALLER, LOOPBACK, brokerWorld } from "./broker-support.js";
import { eventsOf, runOf, runScripted } from "./composed-support.js";

const ID = "heniochos/egress-preset/fixture-raw-tcp@1";
const body = {
  id: ID,
  version: 1,
  destinations: [
    {
      id: "raw",
      from: { preset: ID },
      match: { host: "127.0.0.1", port: 9, protocol: "tcp" },
      verdict: "permit",
      mode: "tunnel",
    },
  ],
  routes: [],
};
/**
 * The destination's rule id in the exec placement's compiled policy (`authority`'s `preset:`
 * prefix).
 */
export const RULE = "preset:raw";
const RAW = { ...body, digest: unwrap(digest(body), "sdk-test") } as unknown as EgressPreset;

/**
 * Run `n` with the raw-TCP preset: its start's answer, its records' kinds and the backend's calls.
 */
export async function rawRun(label: string, n: number) {
  const { k } = await brokerWorld(label);
  const call = { tool: "shell", id: "toolu_1", input: { argv: [CALLER] } };
  const r = await runScripted(k, n, [[call]], {
    host: { programs: [CALLER], grants: [LOOPBACK] },
    backend: { brokerHop: true },
    edit: (q, d) => [{ ...q, placement: { ...q.placement, presets: [RAW] } }, d],
  });
  return { r, kinds: (await eventsOf(k, runOf(n))).map((e) => e.kind), calls: r.b.calls };
}
