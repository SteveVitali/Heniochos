import "./no-network.js";
// T47 AC2 and AC3 (REQ-SEC-415, REQ-SEC-442): the committed schemas admit no allow-all value and no
// global wildcard, and their default is deny only; every served preset and every compiled endpoint
// route validates against its committed schema. T59: each broker body is named by the digest of its
// committed schema, and the decided body's basis is `egress.basis@1` exactly; T60: so is each secret broker body.
import { readFileSync } from "node:fs";
import { type JsonSchema, digest, normalizeSchema, validator } from "@heniochos/contracts";
import {
  EGRESS_BASES,
  EGRESS_EVENT_SCHEMAS,
  EGRESS_PRESETS,
  SECRET_EVENT_SCHEMAS,
  compileEndpoint,
} from "@heniochos/egress";
import { describe, expect, it } from "vitest";
import { policy } from "./cases.js";

const schema = (n: string) =>
  JSON.parse(
    readFileSync(new URL(`../../contracts/schemas/egress-${n}.1.json`, import.meta.url), "utf8"),
  ) as JsonSchema;
const valid = (n: string) =>
  ((s) => (s.ok ? validator(s.value) : () => ({ ok: false })))(normalizeSchema(schema(n)));
const [policyOk, presetOk, routeOk, destOk] = [
  "policy",
  "preset",
  "route-rule",
  "destination-rule",
].map(valid) as [
  ReturnType<typeof valid>,
  ReturnType<typeof valid>,
  ReturnType<typeof valid>,
  ReturnType<typeof valid>,
];
const rule = (host: string) => ({
  id: "r",
  from: {},
  match: { host, port: 443, protocol: "https" },
  verdict: "permit",
  mode: "tunnel",
});

describe("the egress schemas", () => {
  it("have no allow-all value, no global wildcard and no default but deny", () => {
    const text = JSON.stringify(schema("policy"));
    expect(
      (schema("policy") as { properties: Record<string, unknown> }).properties.default,
    ).toMatchObject({ const: "deny" });
    for (const word of ["allow-all", "allowAll", '"const":"*"', '"const":"any"', '"const":"all"']) {
      expect(text, word).not.toContain(word);
    }
    for (const host of [
      "*",
      "*.com",
      "*.*",
      "**.example.com",
      "",
      "Example.com",
      "api.example.com.",
      "bücher.example",
    ]) {
      expect(destOk(rule(host)).ok, host).toBe(false);
    }
    for (const host of ["api.example.com", "*.example.com", "localhost", "198.51.100.7", "[::1]"]) {
      expect(destOk(rule(host)).ok, host).toBe(true);
    }
    for (const method of ["*", "ANY", "TRACE", "TRACK", "CONNECT"]) {
      expect(
        routeOk({
          ...(EGRESS_PRESETS["heniochos/egress-preset/registry-readonly@1"]?.routes[0] as object),
          http: [{ methods: [method], paths: {}, query: "none" }],
        }).ok,
        method,
      ).toBe(false);
    }
    expect(policyOk({ ...policy(), default: "permit" }).ok).toBe(false);
    expect(policyOk(policy()).ok).toBe(true);
  });

  it("admit every served preset and every compiled endpoint route", () => {
    for (const p of Object.values(EGRESS_PRESETS)) {
      expect(presetOk(JSON.parse(JSON.stringify(p))).ok, p.id).toBe(true);
    }
    for (const e of [
      { id: "a", class: "provider", baseUrl: "https://api.anthropic.com" },
      { id: "g", class: "gateway", baseUrl: "https://gateway.example.com/x" },
      { id: "l", class: "local", baseUrl: "http://127.0.0.1:11434" },
    ] as const) {
      const r = compileEndpoint({ ...e, dialect: "anthropic-messages" }, "grant-1");
      expect(r.ok && routeOk(JSON.parse(JSON.stringify(r.value.route))).ok, e.id).toBe(true);
    }
  });

  it("name each broker body by the digest of its committed schema, the decided basis being egress.basis@1", () => {
    for (const [k, s] of Object.entries({ ...EGRESS_EVENT_SCHEMAS, ...SECRET_EVENT_SCHEMAS })) {
      const file = JSON.parse(
        readFileSync(
          new URL(
            `../../contracts/schemas/${s.id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
            import.meta.url,
          ),
          "utf8",
        ),
      ) as Record<string, unknown>;
      expect([file.$id, (digest(file) as { value: string }).value], k).toEqual([s.id, s.digest]);
    }
    const decided = JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/egress-request-decided.1.json", import.meta.url),
        "utf8",
      ),
    ) as { properties: { basis: { anyOf: { const: string }[] } } };
    expect(decided.properties.basis.anyOf.map((b) => b.const).sort()).toEqual(
      [...EGRESS_BASES].sort(),
    );
  });
});
