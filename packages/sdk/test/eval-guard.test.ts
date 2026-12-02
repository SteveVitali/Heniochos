import "./no-network.js";
// T94i, worker ruling 2: the scoring run's sandbox guard (ADR-313's dated addendum to decision 12). The
// verifier's one effect runs two commands under one single-use permit. Every use goes through the run
// point's guard, but the dispatching authorization's second: that one is checked as the guard checks it
// (absent, forged, mismatched effect, run or args), with only its consumption relaxed, once. A third
// use is refused `reused`. The point here is a stand-in with authority's guard semantics
// (`authority/src/point.ts`): minted authorizations, mismatch checks, and single-use consumption.
import type { RunRef } from "@heniochos/contracts";
import { digest } from "@heniochos/contracts";
import type {
  Authorization,
  AuthorizationCall,
  AuthorizationGuard,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import { describe, expect, it } from "vitest";
import { type Dispatching, verifierGuard } from "../src/defaults/eval-scorer.js";

const RUN = { scope: { store: "s" }, run: "scoring-1" } as unknown as RunRef;
const OTHER_RUN = { scope: { store: "s" }, run: "scoring-2" } as unknown as RunRef;
const EFFECT = { run: RUN, ordinal: 1 };
const AUTH = {
  effect: EFFECT,
  args: `hmac-sha256:${"a".repeat(64)}`,
  requirements: `sha256:${"b".repeat(64)}`,
  generation: { writer: 1 },
  expiresAt: "2026-12-01T00:00:00.000Z",
  decision: { seq: 3 },
  singleUse: true,
} as unknown as Authorization;
const PROPOSED = { effect: EFFECT, argsDigest: AUTH.args } as unknown as ProposedEffect;
const same = (a: unknown, b: unknown) => {
  const [x, y] = [digest(a as never), digest(b as never)];
  return x.ok && y.ok && x.value === y.value;
};

/** A stand-in run point with authority's guard semantics over one minted authorization. */
function point() {
  let used = false;
  const minted = (ref: Authorization | undefined) => ref !== undefined && same(ref, AUTH);
  const guard: AuthorizationGuard = {
    use(ref, call) {
      if (ref === undefined) {
        return "absent";
      }
      if (!same(ref.effect, EFFECT)) {
        return "forged";
      }
      if (
        !minted(ref) ||
        !same(call.effect ?? ref.effect, ref.effect) ||
        !same(call.run, ref.effect.run) ||
        (call.args !== undefined && call.args !== ref.args)
      ) {
        return "mismatched";
      }
      if (used) {
        return "reused";
      }
      used = true;
      return null;
    },
  };
  return {
    guard,
    point: { verify: (ref: Authorization) => minted(ref) },
  };
}
type Factory = (
  decisions: ReturnType<typeof point>,
  held: () => Dispatching | undefined,
) => AuthorizationGuard;
/** The guard under test, admitted. */
const real: Factory = (decisions, held) => verifierGuard(decisions as never, held, () => true);
/** The mutant ruling 2 names: the dispatching authorization's second use, unchecked. */
const unchecked: Factory = (decisions, held) => ({
  use(ref, call) {
    const h = held();
    if (h?.uses === 1 && ref === h.authorization) {
      h.uses += 1;
      return null;
    }
    const why = decisions.guard.use(ref, call);
    if (why === null && h && ref === h.authorization) {
      h.uses += 1;
    }
    return why;
  },
});
/** The answers of a first use, then `second`, then the same first call once more. */
function uses(factory: Factory, second: AuthorizationCall, ref: Authorization = AUTH) {
  const held: Dispatching = { authorization: AUTH, effect: PROPOSED, uses: 0 };
  const g = factory(point(), () => held);
  const call = { run: RUN, effect: EFFECT, args: AUTH.args } as AuthorizationCall;
  return [g.use(AUTH, call), g.use(ref, second), g.use(AUTH, call)];
}
/** Whether every mismatched second use is refused `mismatched`. */
const refusesMismatched = (factory: Factory) =>
  [
    { run: RUN, effect: { run: RUN, ordinal: 2 } },
    { run: OTHER_RUN, effect: EFFECT },
    { run: RUN, effect: EFFECT, args: `hmac-sha256:${"c".repeat(64)}` },
  ].every((call) => uses(factory, call as AuthorizationCall)[1] === "mismatched");

describe("sdk: the scoring run's guard for the verifier's two commands (T94i, worker ruling 2)", () => {
  it("serves the dispatching permit for its two commands, then refuses a third use reused", () => {
    expect(uses(real, { run: RUN, effect: EFFECT, args: AUTH.args } as AuthorizationCall)).toEqual([
      null,
      null,
      "reused",
    ]);
  });

  it("refuses a second use naming another effect, another run or other args mismatched", () => {
    expect(refusesMismatched(real)).toBe(true);
  });

  it("refuses an altered authorization's second use, and an absent one", () => {
    const altered = { ...AUTH, args: `hmac-sha256:${"d".repeat(64)}` } as Authorization;
    expect(uses(real, { run: RUN } as AuthorizationCall, altered)[1]).toBe("mismatched");
    const held: Dispatching = { authorization: AUTH, effect: PROPOSED, uses: 1 };
    expect(real(point(), () => held).use(undefined, { run: RUN })).toBe("absent");
  });

  it("fails the mismatched case with the unchecked second use (the mutant)", () => {
    expect(refusesMismatched(unchecked)).toBe(false);
  });
});
