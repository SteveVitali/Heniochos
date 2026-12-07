import "./no-network.js";
// T94l.1 deliverable 3 (D-T70-8's decider-path clause; REQ-SEC-712, REQ-SEC-447; ADR-326): the decider
// with the secret-use check injected, and the egress effect builder that extends `egressEffect`. For a
// miss whose facts name a credential binding, the decided effect carries that binding's `secret.use`
// requirement beside `net.connect`, written into the stored arguments too, so an ask's effect rebuilt
// from its preview carries it; the binding and its scope are read once, before the decision; on a
// permit the check runs before the binding returns, and anything but its permit denies the miss. A miss
// naming no binding decides exactly as `createEgressDecider` does.
import type { ContentRef, JsonValue, RunRef } from "@heniochos/contracts";
import type {
  Decision,
  DecisionContext,
  ProposedEffect,
  RequestAuthorization,
} from "@heniochos/contracts/authority";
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

// T94n.4 AC2 (deliverable 2; ADR-346): a permitted route's credential consult, whose facts carry its
// binding and the body's digest. With an origin, an effect requiring only the binding's `secret.use` is
// decided and recorded before the check; with none, only the `request` dependency's permit permits.
describe("the decider's credential mode (T94n.4 AC2)", () => {
  const DIGEST = `sha256:${"a".repeat(64)}`;
  const CREDENTIAL = { ...ROUTE, credential: { binding: "b-1", request: DIGEST } };
  const { origin: _origin, ...unplaced } = CREDENTIAL;
  const MODEL: EgressRequestFacts = { ...unplaced, placement: "model-1" };
  const DENIED = { verdict: "deny", basis: "default_deny" };
  /** A request authorization binding `binding` and `digest` (T94n.4c; ADR-351). */
  const authorizes = (binding: string, digest: string) =>
    ({ binding, request: { call: 1, attempt: 1, digest } }) as unknown as RequestAuthorization;

  it("with an origin, decides and records a secret.use-only effect, then checks it before it returns the binding", async () => {
    const decided: ProposedEffect[] = [];
    const w = world("permit");
    const decider = createSecretUseDecider({
      ...w.deps,
      point: {
        decide: async (e: ProposedEffect) => (
          decided.push(e),
          w.log.push("decide"),
          verdicts.permit
        ),
      } as never,
    });
    expect(await decider.decide(CREDENTIAL)).toEqual({ verdict: "permit", binding: "b-1" });
    expect(w.log).toEqual(["binding", "scope:b-1", "decide", "record:1", "check:authz-1"]);
    expect(decided[0]?.requirements).toEqual([{ kind: "secret.use", scope: SCOPE }]);
    expect([decided[0]?.origin, decided[0]?.effect.ordinal]).toEqual(["egress", 3]);
    expect(JSON.stringify(w.stored)).not.toContain(DIGEST);
    const failed = world("permit", { check: async () => ({ verdict: "deny" }) });
    expect(await createSecretUseDecider(failed.deps).decide(CREDENTIAL)).toEqual(DENIED);
    const asked = world("ask");
    expect(await createSecretUseDecider(asked.deps).decide(CREDENTIAL)).toEqual(verdicts.ask);
    const denied = world("deny");
    expect(await createSecretUseDecider(denied.deps).decide(CREDENTIAL)).toEqual(DENIED);
    expect([...asked.log, ...denied.log].some((l) => l.startsWith("check"))).toBe(false);
  });

  it("with no origin, permits only on the request dependency's permit, and denies without one", async () => {
    const seen: unknown[] = [];
    const request: SecretUseDeciderDeps["request"] = async (use) => (
      seen.push(use),
      use.digest === DIGEST
        ? { verdict: "permit", authorization: authorizes(use.binding, use.digest) }
        : { verdict: "deny" }
    );
    const w = world("permit", { request });
    expect(await createSecretUseDecider(w.deps).decide(MODEL)).toEqual({
      verdict: "permit",
      binding: "b-1",
    });
    expect(seen).toEqual([{ binding: "b-1", digest: DIGEST, facts: MODEL, context: { run: RUN } }]);
    expect(w.log).toEqual(["binding"]);
    const other = { ...MODEL, credential: { binding: "b-1", request: `sha256:${"b".repeat(64)}` } };
    expect(await createSecretUseDecider(world("permit", { request }).deps).decide(other)).toEqual(
      DENIED,
    );
    expect(await createSecretUseDecider(world("permit").deps).decide(MODEL)).toEqual(DENIED);
  });

  // T94n.4c AC2 (deliverable 3; ADR-351): the enforcement point's own check of what it is handed.
  it("with no origin, permits only an authorization binding the consult's own binding and digest (T94n.4c AC2)", async () => {
    const answering = (authorization: RequestAuthorization) =>
      createSecretUseDecider(
        world("permit", { request: async () => ({ verdict: "permit", authorization }) }).deps,
      );
    expect(await answering(authorizes("b-1", DIGEST)).decide(MODEL)).toEqual({
      verdict: "permit",
      binding: "b-1",
    });
    const mismatched = [authorizes("b-2", DIGEST), authorizes("b-1", `sha256:${"c".repeat(64)}`)];
    for (const authorization of mismatched) {
      expect(await answering(authorization).decide(MODEL)).toEqual(DENIED);
    }
  });

  it("denies a binding other than the loaded route's, and answers a fault decider_unavailable", async () => {
    const elsewhere = { ...CREDENTIAL, credential: { binding: "b-2", request: DIGEST } };
    const w = world("permit");
    expect(await createSecretUseDecider(w.deps).decide(elsewhere)).toEqual(DENIED);
    expect(w.log).toEqual(["binding"]);
    const faults: Partial<SecretUseDeciderDeps>[] = [
      { request: () => Promise.reject(new RangeError("no table")) },
      { secretUse: () => fail() },
      { content: () => Promise.reject(new RangeError("no store")) },
    ];
    for (const over of faults) {
      const facts = over.request ? MODEL : CREDENTIAL;
      expect(await createSecretUseDecider(world("permit", over).deps).decide(facts)).toEqual({
        verdict: "deny",
        basis: "decider_unavailable",
      });
    }
  });
});
const fail = (): never => {
  throw new RangeError("unreadable");
};
