// T55 AC4's EffectGate half (REQ-SEC-202; SD-114; ADR-205): with `decide` wired, the gate dispatches an
// approved call only under an authorization the decision point verifies for that effect, and refuses an
// absent, forged, reused and digest-mismatched one, one fixture each, writing no marker. `effects` has no
// `authority` edge, so the decision point's `verify` is testkit's stand-in, and the presentations are the
// shared vectors `authority`'s suite runs against its real `verify` and guard. The gate binds every
// authorization to its own effect, so reuse is a presentation for a second effect; a vector that is not
// single-use reuses within one call, which only the guard sees (sandbox's suite runs it).
import type {
  Authorization,
  Decision,
  DecisionPoint,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { EffectTicket } from "@heniochos/contracts/run";
import {
  AUTHORIZATION_VECTORS,
  type AuthorizationRefusal,
  createStandInAuthority,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";

const DISPATCHED = "effects.effect.dispatched";
const GATE_CODE: Readonly<Record<AuthorizationRefusal, string>> = {
  absent: "recheck_required",
  forged: "authorization_mismatch",
  mismatched: "digest_mismatch",
  reused: "authorization_mismatch",
};

describe("the EffectGate with decide wired (AC4, REQ-SEC-202)", () => {
  for (const v of AUTHORIZATION_VECTORS.filter((x) => x.singleUse)) {
    it(`answers the shared vector "${v.name}"`, async () => {
      const r = await gateRig();
      const authority = createStandInAuthority({
        stream: { kind: "run", ref: r.writer.run },
        seq: 1,
        hash: `sha256:${"b".repeat(64)}`,
      } as never);
      // An approved call: decide asks, and the approval's current re-check permits.
      const decide: DecisionPoint = {
        decide: async (e) =>
          ({
            verdict: "ask",
            approval: `ap-${e.effect.ordinal}`,
            binding: `sha256:${"e".repeat(64)}`,
            class: "routine",
            deadline: "2099-01-01T00:00:00.000Z",
          }) as Decision,
        revalidate: async (ref) => ({ verdict: "permit", authorization: ref }) as Decision,
        verify: authority.verify,
      };
      const gate = r.gate({}, { decide });
      const args = cref("a");
      const tickets: EffectTicket[] = [];
      const answers: (string | null)[] = [];
      for (const [i, p] of v.presented.entries()) {
        const t = (await gate.begin(proposal(spec(), args), r.context)) as {
          ok: true;
          value: EffectTicket;
        };
        tickets.push(t.value);
        const proposed = {
          effect: t.value.effect,
          argsDigest: args.digest,
        } as unknown as ProposedEffect;
        if (i === 0) {
          authority.mint(proposed, r.context, v.singleUse);
        }
        const first = {
          effect: tickets[0]?.effect,
          argsDigest: args.digest,
        } as unknown as ProposedEffect;
        const presented = authority.present(p, first, r.context) as Authorization | undefined;
        const d = await gate.dispatch(t.value, {
          recheck: {
            authorization: presented as Authorization,
            input: { value: {}, digest: args.digest, schema: {} },
          },
        });
        answers.push(d.ok ? null : d.error.code);
      }
      expect(answers).toEqual(v.expect.map((x) => (x === null ? null : GATE_CODE[x])));
      expect((await r.events([DISPATCHED])).length).toBe(v.expect.filter((x) => x === null).length);
    });
  }
});
