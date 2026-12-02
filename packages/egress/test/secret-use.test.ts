import "./no-network.js";
// T94l.1 deliverable 3 (D-T70-8's decider-path clause; REQ-SEC-712, REQ-SEC-447; ADR-326): the decider
// with the secret-use check injected, and the egress effect builder that extends `egressEffect`. For a
// miss whose facts name a credential binding, the decided effect carries that binding's `secret.use`
// requirement beside `net.connect`, written into the stored arguments too, so an ask's effect rebuilt
// from its preview carries it; the binding and its scope are read once, before the decision; on a
// permit the check runs before the binding returns, and anything but its permit denies the miss. A miss
// naming no binding decides exactly as `createEgressDecider` does.
import type { ContentRef, JsonValue, RunRef } from "@heniochos/contracts";
import type { Decision, DecisionContext, ProposedEffect } from "@heniochos/contracts/authority";
import {
  type EgressRequestFacts,
  type SecretUseDeciderDeps,
  createEgressDecider,
  createSecretUseDecider,
  egressEffect,
  secretUseEffect,
} from "@heniochos/egress";
import { describe, expect, it } from "vitest";

const RUN = { scope: { store: "st-1", storeEpoch: 1 }, run: "run-1" } as unknown as RunRef;
const AUTHORIZATION = { id: "authz-1" };
const SCOPE = {
  name: "FIXTURE_TOOL_KEY",
  destination: ["127.0.0.1:4100"],
  exposure: "header",
} as const;
const ROUTE: EgressRequestFacts = {
  placement: "exec-1",
  origin: 3,
  mode: "route",
  host: "127.0.0.1",
  port: 4100,
  protocol: "http",
};
const TUNNEL: EgressRequestFacts = {
  ...ROUTE,
  mode: "tunnel",
  protocol: "https",
  sni: "127.0.0.1",
};
const refOf = (value: JsonValue): ContentRef =>
  ({
    digest: `hmac-sha256:${String(JSON.stringify(value).length).padStart(64, "0")}`,
    byteLength: JSON.stringify(value).length,
  }) as unknown as ContentRef;
const verdicts = {
  permit: { verdict: "permit", authorization: AUTHORIZATION },
  deny: { verdict: "deny", reason: { code: "default_deny" } },
  ask: { verdict: "ask", approval: "appr-1" },
} as unknown as Record<"permit" | "deny" | "ask", Decision>;

/** A decider over a point answering `answer`, the binding `binding` and the check `check`, with every call logged in order. */
function world(
  answer: keyof typeof verdicts,
  over: Partial<SecretUseDeciderDeps> = {},
): { readonly deps: SecretUseDeciderDeps; readonly log: string[]; readonly stored: JsonValue[] } {
  const log: string[] = [];
  const stored: JsonValue[] = [];
  const decided: ProposedEffect[] = [];
  let reads = 0;
  const deps: SecretUseDeciderDeps = {
    point: {
      decide: async (effect: ProposedEffect) => (
        decided.push(effect),
        log.push("decide"),
        verdicts[answer]
      ),
    } as never,
    context: () => ({ run: RUN }) as unknown as DecisionContext,
    content: async (value) => (stored.push(value), refOf(value)),
    record: async (_d, effect) => void log.push(`record:${effect.requirements.length}`),
    // A second read answers another binding, so a decider that asks again after the permit returns it.
    binding: () => (log.push("binding"), (reads += 1) === 1 ? "b-1" : "b-other"),
    secretUse: (binding) => (log.push(`scope:${binding}`), SCOPE),
    check: async (use) => (
      log.push(`check:${String((use.authorization as { id?: string }).id)}`),
      { verdict: "permit" }
    ),
    ...over,
  };
  return { deps, log, stored };
}

describe("the egress effect builder with the binding's secret use (AC3)", () => {
  it("carries the binding's secret.use beside net.connect in the requirements and the stored arguments, and rebuilds it from the value", async () => {
    const decided: ProposedEffect[] = [];
    const w = world("deny");
    const decider = createSecretUseDecider({
      ...w.deps,
      point: {
        decide: async (effect: ProposedEffect) => (decided.push(effect), verdicts.deny),
      } as never,
    });
    expect(await decider.decide(ROUTE)).toEqual({ verdict: "deny", basis: "default_deny" });
    const [value] = w.stored;
    const [effect] = decided;
    const origin = { run: RUN, ordinal: 3 } as unknown as ProposedEffect["effect"];
    expect((value as { secretUse?: unknown }).secretUse).toEqual(SCOPE);
    expect(effect?.requirements).toEqual([
      {
        kind: "net.connect",
        scope: { host: "127.0.0.1", port: 4100, protocol: "http", origin },
      },
      { kind: "secret.use", scope: SCOPE },
    ]);
    expect(secretUseEffect(origin, refOf(value as JsonValue), value as JsonValue)).toEqual(effect);
  });

  it("decides a miss that names no binding exactly as createEgressDecider does, and builds egressEffect's effect", async () => {
    const effects: ProposedEffect[][] = [[], []];
    const values: JsonValue[][] = [[], []];
    const plain = (n: 0 | 1) => ({
      ...world("permit").deps,
      point: { decide: async (e: ProposedEffect) => (effects[n]?.push(e), verdicts.permit) },
      content: async (v: JsonValue) => (values[n]?.push(v), refOf(v)),
      binding: () => undefined,
    });
    const ours = await createSecretUseDecider(plain(0) as never).decide(TUNNEL);
    const theirs = await createEgressDecider(plain(1) as never).decide(TUNNEL);
    expect(ours).toEqual({ verdict: "permit" });
    expect(theirs).toEqual(ours);
    expect(effects[0]).toEqual(effects[1]);
    expect(values[0]).toEqual(values[1]);
    const origin = { run: RUN, ordinal: 3 } as unknown as ProposedEffect["effect"];
    const value = values[0]?.[0] as JsonValue;
    expect(secretUseEffect(origin, refOf(value), value)).toEqual(
      egressEffect(origin, refOf(value), value),
    );
  });
});

describe("the secret-use decider's check (AC3)", () => {
  it("runs the check over the permit's authorization before it returns the binding read before the decision", async () => {
    const w = world("permit");
    expect(await createSecretUseDecider(w.deps).decide(ROUTE)).toEqual({
      verdict: "permit",
      binding: "b-1",
    });
    // The binding and its scope once, before the decision; the check after the record, on the permit's authorization.
    expect(w.log).toEqual(["binding", "scope:b-1", "decide", "record:2", "check:authz-1"]);
  });

  it("denies the miss default_deny with no binding on a failed check, and decider_unavailable on a throwing one", async () => {
    const failed = world("permit", { check: async () => ({ verdict: "deny" }) });
    expect(await createSecretUseDecider(failed.deps).decide(ROUTE)).toEqual({
      verdict: "deny",
      basis: "default_deny",
    });
    const threw = world("permit", {
      check: () => Promise.reject(new RangeError("no request fact")),
    });
    expect(await createSecretUseDecider(threw.deps).decide(ROUTE)).toEqual({
      verdict: "deny",
      basis: "decider_unavailable",
    });
  });

  it("never checks a deny or an ask, returns no binding for them or for a miss that named none, and denies a binding whose scope it cannot read", async () => {
    for (const answer of ["deny", "ask"] as const) {
      const w = world(answer);
      const v = await createSecretUseDecider(w.deps).decide(ROUTE);
      expect(v).toEqual(
        answer === "ask"
          ? { verdict: "ask", approval: "appr-1" }
          : { verdict: "deny", basis: "default_deny" },
      );
      expect(w.log.filter((l) => l.startsWith("check") || l === "binding")).toEqual(["binding"]);
    }
    const none = world("permit", { binding: () => undefined });
    expect(await createSecretUseDecider(none.deps).decide(ROUTE)).toEqual({ verdict: "permit" });
    expect(none.log.some((l) => l.startsWith("check"))).toBe(false);
    const unread = world("permit", { secretUse: () => undefined });
    expect(await createSecretUseDecider(unread.deps).decide(ROUTE)).toEqual({
      verdict: "deny",
      basis: "default_deny",
    });
    expect(unread.log).toEqual(["binding"]);
  });
});
