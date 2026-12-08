import "./no-network.js";
// T94n.5b AC3 (deliverable 3; ADR-354): the narrow form's tiers, at the unit layer, over compiled
// policies: the model placement's own route policy, and an `exec` placement's and two servers' egress in
// the compile's form, each a credentialed route per upstream. Each grant binds over exactly one placement:
// the model's, else the `exec` placement's, else the first configured server's that declares it, else
// the model's, whose compile refuses it `secret_unbound`.
import { unwrap } from "@heniochos/contracts";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import { type SecretUseGrant, compileBindings } from "@heniochos/egress";
import { describe, expect, it } from "vitest";
import { modelRoutePolicy } from "../src/defaults/model-route.js";
import { bindingTiers } from "../src/defaults/run-broker.js";
import { H } from "./support.js";

const MODEL = unwrap(modelRoutePolicy("model-run-1", H("a")), "sdk-test");
const MODEL_HOST = new URL(MODEL.routes[0]?.upstream.origin ?? "").hostname;
/** A placement's compiled egress with one credentialed route to each of `hosts`, on port 443. */
const compiled = (placement: string, hosts: readonly string[]): EgressPolicy =>
  ({
    ...MODEL,
    placement,
    routes: hosts.map((host, i) => ({
      id: `preset:route-${String(i)}`,
      from: { preset: "heniochos/egress-preset/fixture-tiers@1" },
      upstream: { origin: `https://${host}`, tls: "verify" },
      verdict: "permit",
      http: [{ methods: ["POST"], paths: { exact: ["/v1/echo"] }, query: "none" }],
      credential: { slot: "x-api-key" },
    })),
    presets: [],
  }) as unknown as EgressPolicy;
const grant = (id: string, host: string): SecretUseGrant => ({
  id,
  secret: { name: `FIXTURE_${id.toUpperCase()}`, class: "provider-key" },
  destination: [`${host}:443`],
  exposure: "header",
});

describe("the narrow form's tiers (T94n.5b AC3; ADR-354)", () => {
  it("binds each grant over one placement: the model's, else the exec placement's, else the first configured server's, else the model's", () => {
    const grants = [
      grant("model", MODEL_HOST),
      grant("exec", "tools.example.org"),
      grant("server", "mcp.example.org"),
      grant("none", "elsewhere.example.org"),
    ];
    const tiers = bindingTiers(grants, [
      { id: "model-run-1", policy: MODEL },
      { id: "exec-1", policy: compiled("exec-1", ["tools.example.org"]) },
      {
        id: "mcp-one",
        policy: compiled("mcp-one", [MODEL_HOST, "tools.example.org", "mcp.example.org"]),
      },
      { id: "mcp-two", policy: compiled("mcp-two", ["mcp.example.org"]) },
    ]);
    const ids = (placement: string) => (tiers.get(placement) ?? []).map((g) => g.id);
    expect([ids("model-run-1"), ids("exec-1"), ids("mcp-one"), ids("mcp-two")]).toEqual([
      ["model", "none"],
      ["exec"],
      ["server"],
      [],
    ]);
    // The model's compile refuses the grant no placement declares, as before the tiers.
    expect(compileBindings(tiers.get("model-run-1") ?? [], MODEL)).toMatchObject({
      ok: false,
      error: { code: "secret_unbound" },
    });
  });
});
