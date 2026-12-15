// T100c AC4 (A3; ADR-396): the job's broker bound to T94a's sidecar through its public surface. The
// sidecar is its in-process stand-in over a channel pair: keystore's `holdImportedSecrets` holds the
// imported credential and egress's `serveBroker` serves the broker on it, on a Unix socket under the
// case's own root, so no process is spawned and no TCP port opened (FIX.5 mints no `HTTPS_PROXY`
// there). The credential is fake and the host fictitious; no request is sent.
import "../no-network.js";
import { createHmac } from "node:crypto";
import { EventEmitter } from "node:events";
import { join } from "node:path";
import { contracts, type contractsAuthority, egress, keystore } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { tempRoot } from "../support.js";
import { type LegSidecar, legBroker, openLegChildren } from "./broker.js";
import { type LegPlan, planLegJob } from "./jobs.js";

const NAME = "PROVIDER_API_KEY";
const SECRET = contracts.fakeCredential("anthropic-api-key", 101);
const MINTED = ["HENIOCHOS_ROUTE_SVC_BASE_URL", "HENIOCHOS_ROUTE_SVC_KEY"];
const POLICY = {
  schema: "heniochos/egress-policy@1",
  placement: "pl-1",
  grantSet: `sha256:${"0".repeat(64)}`,
  version: 1,
  default: "deny",
  destinations: [],
  routes: [
    {
      id: "svc",
      from: { grant: "grant-svc" },
      upstream: { origin: "https://api.example.com", tls: "verify" },
      verdict: "permit",
      http: [{ methods: ["POST"], paths: { prefix: ["/v1"] } }],
      credential: { slot: "x-api-key" },
    },
  ],
  addresses: { literals: [] },
  presets: [],
} as unknown as contractsAuthority.EgressPolicy;
const GRANT: egress.SecretUseGrant = {
  id: "grant-1",
  secret: { name: NAME, class: "provider-key" },
  destination: ["api.example.com:443"],
  exposure: "header",
};
const keyed = (t: string) =>
  `hmac-sha256:${createHmac("sha256", "legs").update(t).digest("hex")}` as const;

/** The sidecar's stand-in: a channel pair whose far end holds the imported values and serves the broker. */
async function standInSidecar(o: {
  readonly imported: ReadonlyMap<string, string>;
}): Promise<contracts.Result<LegSidecar, contracts.Refusal>> {
  const [near, far] = [new EventEmitter(), new EventEmitter()];
  const end = (self: EventEmitter, other: EventEmitter) =>
    Object.assign(self, {
      send: (m: unknown, cb?: (e: Error | null) => void) => {
        const copy = structuredClone(m);
        setImmediate(() => other.emit("message", copy));
        cb?.(null);
        return true;
      },
    }) as unknown as egress.BrokerChannel;
  const child = end(far, near);
  const held = keystore.holdImportedSecrets(child);
  for (const [name, value] of o.imported) {
    held.put(name, new Uint8Array(Buffer.from(value, "latin1")));
  }
  const network: egress.BrokerNetwork = {
    resolve: egress.resolverStub({}),
    connect: () => {
      throw new Error("no upstream in this test");
    },
  };
  const server = egress.serveBroker(child, { secrets: held, network });
  const stop = async () => {
    server.close();
    for (const side of [far, near]) {
      side.emit("disconnect");
    }
    await server.closed;
  };
  return contracts.ok({ channel: end(near, far), stop });
}

/** A case's world: the bound broker, the job's environment object and home, and every appended draft. */
function world(start = standInSidecar) {
  const root = tempRoot("legs-broker");
  const drafts: unknown[] = [];
  const broker = legBroker({
    start,
    listen: { kind: "unix", path: join(root, "b.sock") },
    client: {
      append: async (d) => void drafts.push(...d),
      keyed: async (t) => keyed(t),
      content: async (v) =>
        ({ digest: keyed(JSON.stringify(v)), byteLength: 1 }) as unknown as contracts.ContentRef,
    },
    grants: [GRANT],
    policy: POLICY,
    placement: {
      id: "pl-1",
      run: { scope: {}, run: "run-1" } as unknown as contracts.RunRef,
      expiresAt: "2030-01-01T00:00:00.000Z",
    },
  });
  const environment: Record<string, string | undefined> = { [NAME]: SECRET, PATH: "/usr/bin" };
  const open = (childEnvNames: readonly string[]) => {
    const input = {
      leg: "LV-10",
      gate: "GATE-LIVE-0",
      cell: "LV-10",
      runs: 1,
      minutes: 60,
    } as const;
    const plan = planLegJob({ ...input, target: "host", credentials: [NAME], childEnvNames });
    const { job } = plan as LegPlan;
    return openLegChildren(job, { environment, home: join(root, "home"), broker });
  };
  return { broker, environment, drafts, open };
}
const shown = (r: unknown) => JSON.stringify(r);

describe("the broker binding (T100c AC4; A3)", () => {
  it("merges the minted names after the allowlist and records them as credentialNames, no value in any record", async () => {
    const w = world();
    const opened = await w.open(["PATH"]);
    await w.broker.close();
    expect("code" in opened ? opened.code : opened.record).toEqual({
      placement: "pl-1",
      names: ["HOME", "PATH", "TMPDIR"],
      credentialNames: MINTED,
      exposures: [],
    });
    expect(w.broker.minted()).toEqual(MINTED);
    expect(Object.keys(w.environment)).toEqual(["PATH"]);
    const records = shown([opened, w.drafts]);
    expect(w.drafts.length > 0 && !records.includes(SECRET)).toBe(true);
    expect(contracts.findCredentials(records)).toEqual([]);
  });

  it("refuses a plan naming a minted name, env_name_conflict, whether or not the environment holds it", async () => {
    const absent = world();
    const [key] = MINTED as [string];
    expect(await absent.open(["PATH", key])).toMatchObject({
      code: "env_name_conflict",
      path: ["plan", "childEnvNames", key],
    });
    const present = world();
    present.environment[key] = "a parent value";
    expect(await present.open([key])).toMatchObject({
      code: "env_name_conflict",
      path: ["environment", key],
    });
    await Promise.all([absent.broker.close(), present.broker.close()]);
    const gone = contracts.refusal("custody_unavailable", "the sidecar is gone");
    const lost = world(async () => contracts.err(gone));
    expect(await lost.open(["PATH"])).toEqual(gone);
  });
});
