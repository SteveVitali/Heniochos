// The egress part's smallest adopter (spec §7.2, standalone adoption; S4 §4.6 story 1): a hand-rolled
// loop routes a fake model request through the egress broker, which runs in its own child process,
// to an explicit local test endpoint. The endpoint is SD-190's scripted upstream on a loopback port,
// compiled as a local runtime with its own loopback literal grant (REQ-SEC-441), so the broker
// decides each request on the loop's policy, re-checks the address and only then dials. A request
// off the route's HTTP rules is refused before anything leaves, and each request comes back to the
// loop as an `egress.request.decided` record. No kernel, composer or server is loaded. The kit's S2
// runs `adoptEgress` on testkit's bare loop, and the docs page shows this file as it is.
import http from "node:http";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import type { ModelRequest } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";
import { compileEndpoint, startEgressBroker, upstreamFaultHop } from "@heniochos/egress";

/** The loop's keyed digest of an unmatched target: an HMAC under a key only this run holds. */
const KEY = crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const keyed = async (text: string): Promise<`hmac-sha256:${string}`> => {
  const mac = new Uint8Array(
    await crypto.subtle.sign("HMAC", await KEY, new TextEncoder().encode(text)),
  );
  return `hmac-sha256:${[...mac].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
};

/** The loop's hooks, the records the broker returned, and the teardown that stops both children's work. */
export async function adoptEgress(): Promise<{
  readonly attach: {
    beforeModel(request: ModelRequest): Promise<ModelRequest>;
    onEnd(): Promise<void>;
  };
  readonly records: readonly EventDraft[];
  dispose(): Promise<void>;
}> {
  const upstream = await upstreamFaultHop({
    fallback: { status: 200, headers: { "content-type": "application/json" }, body: "{}" },
  });
  const endpoint = compileEndpoint(
    {
      id: "local",
      class: "local",
      baseUrl: `http://127.0.0.1:${upstream.endpoint.port}`,
      dialect: "anthropic-messages",
    },
    "grant-local",
  );
  if (!endpoint.ok) {
    await upstream.close();
    throw new Error(endpoint.error.reason);
  }
  const records: EventDraft[] = [];
  const started = await startEgressBroker(
    {},
    { append: async (drafts) => void records.push(...drafts), keyed },
  );
  if (!started.ok) {
    await upstream.close();
    throw new Error(started.error.reason);
  }
  const broker = started.value;
  const dispose = async () => {
    await broker.close();
    await upstream.close();
  };
  const policy = {
    schema: "heniochos/egress-policy@1",
    placement: "loop",
    grantSet: `sha256:${"0".repeat(64)}`,
    version: 1,
    default: "deny",
    destinations: [],
    routes: [endpoint.value.route],
    addresses: { literals: [...endpoint.value.literals] },
    presets: [],
  } as unknown as EgressPolicy;
  // This loop adopts no budget part, so its model route is loaded unmetered, and the load records it.
  const loaded = await broker.load({ id: "loop", origin: 1, unmetered: true }, policy);
  const base = broker.routeBase("loop", endpoint.value.route.id);
  if (!loaded.ok || !base.ok) {
    await dispose();
    throw new Error("the loop's placement could not be loaded");
  }
  /** One fake model request through the broker's route: its status and typed refusal, if any. */
  const post = (path: string) =>
    new Promise<{ status: number; refusal: unknown }>((resolve, reject) => {
      const headers = { "content-type": "application/json" };
      const sent = http.request(`${base.value}${path}`, { method: "POST", headers }, (res) => {
        res
          .resume()
          .on("end", () =>
            resolve({ status: res.statusCode ?? 0, refusal: res.headers["heniochos-refusal"] }),
          );
      });
      sent.on("error", reject).end('{"model":"fake","max_tokens":8,"messages":[]}');
    });
  return {
    records,
    dispose,
    attach: {
      // Each model step first sends its fake model request through the broker, which forwards it.
      async beforeModel(request) {
        const answer = await post("/v1/messages");
        if (answer.status !== 200) {
          throw new Error(`the broker refused the model request: ${answer.status}`);
        }
        return request;
      },
      // At the end, a path off the route is refused, and the upstream saw only what was forwarded.
      async onEnd() {
        const refused = await post("/v1/files");
        await broker.flush();
        const decided = records.filter((r) => r.kind === "egress.request.decided");
        if (refused.status !== 403 || refused.refusal !== "path_not_allowed") {
          throw new Error("a path off the route's HTTP rules was not refused");
        }
        if (upstream.received.length !== decided.length - 1) {
          throw new Error("the upstream saw a request the broker did not forward");
        }
      },
    },
  };
}
