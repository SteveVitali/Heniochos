# @heniochos/egress

The egress part, its minimal C0 policy: what a run's sandboxed processes and model calls may reach,
as data, and the matcher that decides each request; the broker that enforces it (T59); and the secret
broker inside it (T60). Its one
dependency is `@heniochos/contracts`.

This package contains no third-party proprietary material.

## The policy and the matcher

`heniochos/egress-policy@1` (`EgressPolicy` in `@heniochos/contracts/authority`) is one placement's
compiled rule table, deny by default: `default` has the one value `deny`, and an absent policy, rule or
field is its deny value. A host is matched as exact `host:port`; a `*.domain` wildcard (two or more
labels) holds every depth below its domain but never the domain itself; an IP literal matches only
when the policy's literal grants name it. Hosts are canonical ASCII or refused, never converted.

- `decide(policy, request)` combines every matching rule as deny over ask over permit, in any order.
  On a route it checks the HTTP rules (methods, paths as spelled, query keys); on a tunnel it pins the
  TLS server name to the CONNECT host. HTTP rules and credentials on a tunnel rule are refused as
  policy data by `checkPolicy`.
- Every decision carries its `egress.basis@1` value (`EGRESS_BASES`, the registered domain).
- `checkAddresses(policy, addresses, own)` is the broker's resolved-address rule: a host is refused
  `address_not_allowed` when any of its addresses is loopback, link-local, metadata, private, CGNAT,
  ULA or the host's own, unless a literal grant names that address.
- `networkMode(policy)` is `none` for a policy with no permit or ask rule: no egress grants, no network.
- `canonicalHost`, `ruleHost` and `hostWithin` agree with `authority`'s `contains` on testkit's shared
  `HOST_VECTORS`.

## Presets

`EGRESS_PRESETS` holds the versioned preset documents, each with its digest (`presetDocument(id,
digest)` checks a recorded one):
- `heniochos/egress-preset/none@1` permits nothing.
- `heniochos/egress-preset/model-provider/anthropic-messages@1`: `https://api.anthropic.com`, `POST
  /v1/messages`, `POST /v1/messages/count_tokens` and `GET /v1/models`, query key `beta`, credential
  slot `x-api-key`. Any other request is refused with its basis.
- `heniochos/egress-preset/registry-readonly@1`: the npm registry only, GET and HEAD on the package read
  forms (metadata and tarballs), no query and no credential. Every other path, its credential-minting
  paths among them, is refused.
- `heniochos/egress-preset/code-host-readonly@1` refuses at C0 with `feature_unavailable`; its rows are
  decided at round-1 exit.

`narrowPreset(preset, layers)` applies repository and definition layers, which may only drop a rule,
lower its verdict, or keep fewer methods, paths and query keys, by scope and never by order. A widening
rejects the layer with `widening_layer`.

## Endpoints and enforceability

`compileEndpoint(endpoint, grant)` compiles a model endpoint's base URL into a route: a provider or a
gateway over verified TLS under its dialect's route preset, and a local endpoint as a plain loopback
route that is reachable only with its explicit loopback grant.

`checkEnforceability(policy, report, reach)` reads the bound enforcer's `EgressEnforcementReport`
(`@heniochos/contracts/compute`) and the modes by which the placement reaches each destination. A rule
the enforcer cannot hold is a typed issue, `unenforceable_bound` or `backend_dimension_missing`: HTTP
rules on a destination reachable only by tunnel, a credential it cannot inject, a mode it lacks, a
server name it cannot pin, raw TCP at C0, or an absent or all-or-nothing platform setter.
`admitEgress` refuses any issue with `enforcement_unavailable`; nothing degrades to a silent no-op.

## The broker (T59)

The broker is the broker module of the one custody+broker sidecar child process, never on the
orchestrator's event loop. `serveBroker(channel, deps)` answers `heniochos/egress-broker@1` frames on the
child's IPC channel beside the keystore's custody module; a composition's sidecar entry hosts both, and
`startEgressBroker` forks a standalone broker child under the spawn-environment contract. The channel is
the lifeline: when it goes, the listener and every connection close, so no placement has network, and
nothing falls back to a direct connection.

- **Attribution.** One listener per run (a loopback port or a Unix socket). Each placement has its own
  route token, in a route's path (`/<token>/<route id><path>`) or a tunnel's `Proxy-Authorization`; a
  request without a known token is a 407 `proxy_auth_required`. An extension for an effect applies only
  to that effect's placement.
- **Decide before dial.** `decide` on the placement's checked policy; a tunnel miss or an `ask` goes to the
  `EgressDecider` under a 2 s deadline (`decider_unavailable` otherwise); an `ask` is a 403
  `approval_required` with `heniochos-approval: <id>`, never held. A permit resolves, has every address
  re-checked by `checkAddresses` with the host's own addresses, and only then is dialled; a route
  verifies its upstream's TLS, and a tunnel's ClientHello server name must equal its CONNECT host
  (`serverNamePinned`, else `misdirected`). Route and tunnel modes; `BROKER_ENFORCEMENT` states what each holds.
- **The credential consult (T94n.4).** A permitted route whose credential binding is held is decided
  once more before anything is injected: after the body is read and, on a model route, after the lease
  gate, the decider gets the facts with `credential: { binding, request }`, `request` the body's
  `sha256` digest. A deny, an ask or no answer within the 2 s deadline injects and dials nothing, and a
  lease taken is settled unused. A route with no held binding, and a tunnel, consult nothing.
- **The EgressDecider.** `createEgressDecider` sends a miss to the injected `DecisionPoint` as
  `ProposedEffect{origin:'egress', requires:[net.connect{host, port, protocol, sni, origin}]}`, with no
  header value, body, path or query, and records the decision before the verdict returns.
  `createSecretUseDecider` decides a credential consult too: from a placement with an origin, an
  effect requiring only the binding's `secret.use`, recorded and then checked; from one with none, its
  `request` dependency's answer, a permit only when its request authorization binds the consult's binding
  and digest (T94n.4c). A binding other than the loaded route's is denied.
- **Policy versions.** `connectBroker`'s `load` records `egress.policy.loaded` before it pushes a version,
  so a retry after an approval succeeds only once the new version is recorded and held.
- **The lease gate.** A model route reserves its estimate on the placement's cost lease (budget's
  `LeaseBroker`, taken structurally as `BrokerLeases`); a call the lease cannot cover after a 2 s renewal
  wait gets the provider-shaped 403 with `heniochos-refusal`. The third same-reason refusal in a turn
  interrupts it. A placement loaded `unmetered` (a standalone adopter with no budget part) is recorded so.
- **Records.** `egress.request.decided` per handled request (batched, at most 32 or 100 ms),
  `egress.policy.loaded`, `egress.broker.lifecycle` and `egress.journal.gap`, all audit and C0. An
  unmatched target appears only as a keyed digest; no record carries a header value, a body, a secret,
  a placeholder or a route token. `egress.participant.refusal_loop` is C1.
- **SD-190.** `resolverStub` and `upstreamFaultHop` are the public seams for INJ-05a and INJ-10f: a stubbed
  name in a refused range is refused exactly as a real one, and the scripted upstream serves a 529 with
  `retry-after` or a stream cut mid-body. Its upstream is also an explicit local test endpoint.

## The secret broker (T60)

Long-lived secrets rest in custody and, while a run uses them, only in the broker module of the sidecar.
The orchestrator, sandboxed processes, MCP servers and model clients hold placeholders and broker routes;
no broker frame or export returns a value. `serveBroker` takes custody's read as `deps.secrets`
(`SecretSource`), holds each value in a buffer it zero-fills at close, and no record carries a value, a
placeholder or a route token.

- **Classes and names.** `SecretRef` (`heniochos/secret-ref@1`) is a reference name, the plan's
  `bindings.secrets` grammar `SECRET_NAME_PATTERN`, and a class of the closed `SECRET_CLASSES`. C0 binds
  `provider-key` and `service-token`; an unknown class is `secret_class_unknown`.
- **Bindings.** `compileBindings(grants, policy, reach)` compiles each `secret.use{name, destination}`
  grant into one `CredentialBinding` (secret, origin, port, path prefix, methods, header slot, exposure)
  on the routes to that destination that declare a credential slot, and names it on those routes. It
  refuses `secret_unbound` (no destination binding), `binding_spans_destinations`, `unenforceable_bound`
  (reachable only by tunnel), and `feature_unavailable` for the C1 `process-env` exposure.
- **Placeholders and injection.** `connectBroker`'s `bind`, `mint` and `revoke` record
  `secrets.bindings.bound`, `secrets.placement.minted` and `secrets.placement.revoked`. A placeholder is
  `heniochos-ph-` and 26 base32 characters (130 random bits) per run, placement and secret, and matches no
  credential pattern. On every route the broker strips the client's credential headers
  (`CREDENTIAL_HEADERS` and the slot) and injects the value only into the binding's slot, when the
  placement's own placeholder is presented there, over verified TLS or to a declared loopback endpoint.
  Otherwise it refuses `placeholder_misplaced` (a placeholder in a body, query, path, other header or on
  another route) or `credential_slot_mismatch` (any other value in the slot). A tunnel never injects.
  When the placement's loaded policy permits or asks, `mint`'s `env` gives a sandboxed command or
  MCP server its run capabilities: `HENIOCHOS_ROUTE_<N>_BASE_URL` for each permitted or asked route
  that is bound or declares no credential, `HENIOCHOS_ROUTE_<N>_KEY` for each bound route's
  placeholder, and `HTTPS_PROXY` with the route token on a loopback listener (`<N>` the route id
  upper-cased, each other character `_`). Two routes with one `<N>`, or a name over 128 characters,
  are refused `config_invalid`.
- **Reflections.** A credentialed response is scrubbed while it streams (`createScrubber`, holding back
  `length - 1` bytes across chunk boundaries) and in its headers, with `[heniochos:scrubbed]`, and
  recorded as `secrets.reflection.scrubbed`. The third reflecting response in a run revokes the binding.
- **Fingerprints.** `fingerprints(secrets)` provisions the run's `FingerprintKey` and returns the contracts part's keyed
  fingerprints; `fingerprintCheck(registered)` plugs into `compose`'s `toPlan` as its credential check.
- **Handles, exports and the census.** `brokeredHandle` gives a model client its `brokered`
  `CredentialHandle`, and `admitCredentialHandle` refuses a `direct` one in a composition unless the
  operator layer names it (`credential_mode_refused`). `exportCredential` gives a base-URL-honouring
  command or MCP server a placeholder and a route, and refuses every other export
  (`secret_export_refused`). `credentialCensus` traces every injected credential to a `secret.use` grant.

## Standalone adoption and the conformance kit (T97)

`startEgressBroker(start, deps)` forks the broker child with an empty environment, no argument and
frames only; `connectBroker(channel, start, deps)` is the same client over any channel. Each refuses a
missing `append` or `keyed` seam with `seam_missing` (a `RefusedError`) before any fork or frame. The
smallest adopter routes a fake model request through the broker to SD-190's scripted local endpoint,
with no kernel, composer or server; `examples/egress/route.ts` tells the same story as R9 runs it.

```ts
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
```

The kit (`test/kit.ts`) runs in `krn-221.conformance-kits`:

- **S2** checks the client's construction as a plain library and runs the adopter above on testkit's
  bare loop.
- **S3** refuses a client with no `append` or `keyed` seam and runs every landed case, each with its own
  teardown: `EGRESS_CASES` (T47), `BROKER_CASES` (T59) and `SECRET_CASES` (T60).
- **S4** shows that each start key (`listen`, `restarts` and `counter`) takes effect.
- **S6**, the egress proxy's live leg, is LV-05's, so the kit's report is not a pass before it runs.

Out of scope here: the sidecar entry and the compositions' wiring (T94), the broker probes and the
secret-path census over the composed build (T97b, T97c), the Linux relay (T109), and the C1
`process-env` mode, `inspect` destinations and OAuth.
