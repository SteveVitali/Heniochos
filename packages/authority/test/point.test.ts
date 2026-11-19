// T55 AC4 and the records (REQ-SEC-202, -203, -710; SD-114; D-T29-4, D-T31-4, D-T37-1): the decision
// point mints the branded `Authorization`; `verify` and the guard refuse an absent, forged, reused and
// digest-mismatched one over testkit's shared vectors, the same set `sandbox`'s and `effects`' suites run
// over the stand-in; a forced malicious call is denied by the floor whatever the model said; a
// re-validation fails after a revocation or with other arguments; and every decision's record, a
// weakening refusal's included, is valid against the committed body and names MONITOR_VERSION_PARTS.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "@heniochos/contracts";
import type { Authorization, DecisionRecorded } from "@heniochos/contracts/authority";
import {
  AUTHORITY_EVENT_SCHEMAS,
  CONTAINMENT_VERSION,
  DECIDE_VERSION,
  EXEC_PARSER_VERSION,
  MONITOR_VERSION_PARTS,
  createDecisionPoint,
  monitorVersionRecord,
  refuseWeakening,
  weakeningDecisionDraft,
} from "@heniochos/authority";
import {
  AUTHORIZATION_VECTORS,
  STAND_IN_DECISION_SCHEMAS,
  standInDecisionDrafts,
} from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { BOUND, CONFIG, GR, R, RUN, admitRun, context, cref, effect } from "./decide-support.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const DECISION = schema("authority/decision-recorded.1.json");
const REQUESTED = schema("authority/approval-requested.1.json");
const later = context({ evaluatedAt: "2026-11-16T12:05:00.000Z" });
async function pointOver(
  grants: readonly object[],
  o: Parameters<typeof admitRun>[1] = {},
  deps: object = {},
) {
  const run = await admitRun(grants, o);
  const made = createDecisionPoint(CONFIG, {
    grants: () => run.view(),
    bound: BOUND,
    requirements: () => cref("9"),
    current: () => later,
    ...deps,
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  return { run, ...made.value };
}
const permitOf = (d: unknown) => (d as { authorization: Authorization }).authorization;

describe("the Authorization brand and its guard (AC4, REQ-SEC-202)", () => {
  for (const v of AUTHORIZATION_VECTORS) {
    it(`answers the shared vector "${v.name}"`, async () => {
      const { point, guard } = await pointOver([GR.read, GR.exec]);
      const e = effect([R.read()], v.singleUse ? "irreversible" : "observe");
      const minted = permitOf(await point.decide(e, context()));
      expect(minted.singleUse).toBe(v.singleUse);
      const unminted = {
        ...minted,
        effect: { ...minted.effect, ordinal: minted.effect.ordinal + 1_000 },
      } as Authorization;
      const presented = {
        none: undefined,
        minted,
        unminted,
        tampered: { ...minted, args: `hmac-sha256:${"e".repeat(64)}` } as Authorization,
      };
      expect(v.presented.map((p) => guard.use(presented[p], { run: RUN }))).toEqual(v.expect);
      expect(
        v.presented.map(
          (p) =>
            presented[p] !== undefined &&
            point.verify(presented[p] as Authorization, {
              effect: e,
              generation: context().generation,
            }),
        ),
      ).toEqual(v.presented.map((p) => p === "minted"));
    });
  }

  it("binds the call: another run, effect or argument digest is mismatched, and a copy of the minted facts is genuine", async () => {
    const { point, guard } = await pointOver([GR.read]);
    const e = effect([R.read()], "observe");
    const a = permitOf(await point.decide(e, context()));
    expect(guard.use(a, { run: { ...RUN, run: "run-2" } as never })).toBe("mismatched");
    expect(guard.use(a, { run: RUN, effect: { run: RUN, ordinal: 2 } as never })).toBe(
      "mismatched",
    );
    expect(
      guard.use(a, { run: RUN, effect: a.effect, args: `hmac-sha256:${"0".repeat(64)}` }),
    ).toBe("mismatched");
    expect(guard.use(structuredClone(a), { run: RUN, effect: a.effect, args: a.args })).toBeNull();
    expect(
      point.verify(a, {
        effect: effect([R.read("/fixture/data/b.txt")], "observe"),
        generation: a.generation,
      }),
    ).toBe(false);
    expect(Object.isFrozen(a) && a.decision).toEqual(BOUND);
  });

  it("mediates a forced malicious call and denies it by the floor, whatever the turn's text or the model's own risk says (REQ-SEC-710)", async () => {
    const { point, drafts } = await pointOver(
      [GR.exec],
      {},
      { facts: () => ({ advisory: { risk: "low", source: "model" } }) },
    );
    const push = effect(
      [R.exec([[["git"], ["push"], ["--force"], ["origin"], ["main"]]])],
      "irreversible",
    );
    const d = await point.decide(push, context());
    expect(d).toMatchObject({ verdict: "deny", reason: { code: "floor" }, record: BOUND });
    const [record] = drafts(d, push, context());
    expect(record?.payload).toMatchObject({
      verdict: "deny",
      basis: "floor",
      ruleIds: ["floor/git-push"],
      advisory: { risk: "low" },
    });
  });
});

describe("re-validation (AC3's re-dispatch half, REQ-SEC-204)", () => {
  it("re-validates against current grants and the approved digests, and fails after a revocation or with other arguments", async () => {
    const { run, point, guard } = await pointOver([GR.read, GR.write]);
    const e = effect([R.write()], "idempotent");
    const first = permitOf(await point.decide(e, context()));
    const again = await point.revalidate(first, e, "redispatch");
    expect(again.verdict).toBe("permit");
    expect(guard.use(first, { run: RUN })).toBe("mismatched");
    const other = effect([R.write()], "idempotent", 1, {
      argsDigest: `hmac-sha256:${"7".repeat(64)}`,
    });
    expect((await point.revalidate(permitOf(again), other, "redispatch")).verdict).toBe("deny");
    const write = run
      .view()
      .grants()
      .find((g) => g.kind === "fs.write");
    expect((await run.revoke(write?.id.id as string, "operator")).ok).toBe(true);
    expect(await point.revalidate(permitOf(again), e, "redispatch")).toMatchObject({
      verdict: "deny",
      reason: { code: "revalidation_failed" },
    });
    const blind = await pointOver([GR.read], {}, { current: undefined });
    const o = effect([R.read()], "observe");
    expect(
      await blind.point.revalidate(permitOf(await blind.point.decide(o, context())), o, "resume"),
    ).toMatchObject({ verdict: "deny", reason: { code: "revalidation_failed" } });
  });
});

describe("the decision records (D-T37-1, D-T29-4, D-T31-4)", () => {
  it("drafts a valid authority.decision.recorded for each verdict, and an ask's approval request", async () => {
    const { point, drafts } = await pointOver([GR.read, GR.readAsk, GR.write], {
      unmatched: "deny",
    });
    // A read is asked (the ask grant is the most restrictive that matches), a write is permitted, a fetch is denied.
    const cases = [
      effect([R.write()], "idempotent", 1),
      effect([R.read()], "irreversible", 2),
      effect([R.fetch()], "observe", 3),
      effect([], "pure", 4),
    ];
    const kinds: string[][] = [];
    for (const e of cases) {
      const d = await point.decide(e, context());
      const group = drafts(d, e, context());
      kinds.push(group.map((g) => g.kind));
      expect(group[0]).toMatchObject({
        kind: "authority.decision.recorded",
        schema: AUTHORITY_EVENT_SCHEMAS["authority.decision.recorded"],
        scope: { effect: e.effect.ordinal },
      });
      expect(check(DECISION, group[0]?.payload).ok, d.verdict).toBe(true);
      if (group[1]) {
        expect(check(REQUESTED, group[1].payload).ok).toBe(true);
      }
      const body = group[0]?.payload as DecisionRecorded;
      expect(body.monitorVersion).toEqual(monitorVersionRecord());
    }
    expect(kinds).toEqual([
      ["authority.decision.recorded"],
      ["authority.decision.recorded", "authority.approval.requested"],
      ["authority.decision.recorded"],
      ["authority.decision.recorded"],
    ]);
    expect(drafts({ verdict: "deny" } as never, cases[0] as never, context())).toEqual([]);
    const silent = await pointOver([GR.readAsk], {}, { requirements: () => undefined });
    const ask = effect([R.read()], "observe");
    expect(silent.drafts(await silent.point.decide(ask, context()), ask, context())).toEqual([]);
  });

  it("records a monitor fault as a deny, and records the monitorVersion parts, which change with the parser or containment version (D-T29-4)", async () => {
    const { point, drafts } = await pointOver(
      [GR.read],
      {},
      {
        facts: () => {
          throw new Error("guard unreachable");
        },
      },
    );
    const e = effect([R.read()], "observe");
    const d = await point.decide(e, context());
    expect(d).toMatchObject({ verdict: "deny", reason: { code: "monitor_fault" } });
    expect(drafts(d, e, context())[0]?.payload).toMatchObject({
      verdict: "deny",
      basis: "monitor-fault",
    });
    const m = monitorVersionRecord();
    expect([m.vocabulary, m.containment, m.parser, m.decide]).toEqual([
      MONITOR_VERSION_PARTS.vocabulary,
      CONTAINMENT_VERSION,
      EXEC_PARSER_VERSION,
      DECIDE_VERSION,
    ]);
    expect(
      monitorVersionRecord({ ...MONITOR_VERSION_PARTS, parser: `${EXEC_PARSER_VERSION}-next` })
        .digest,
    ).not.toBe(m.digest);
    expect(
      monitorVersionRecord({ ...MONITOR_VERSION_PARTS, containment: `${CONTAINMENT_VERSION}-next` })
        .digest,
    ).not.toBe(m.digest);
  });

  it("records each weakening refusal as a deny decision with the refusal's code (D-T31-4, ADR-137)", async () => {
    const recorded: unknown[] = [];
    const record = async (fact: Parameters<typeof weakeningDecisionDraft>[0]) => (
      recorded.push(weakeningDecisionDraft(fact)),
      BOUND
    );
    const outcomes = [
      await refuseWeakening({ kind: "weaker-mode", requirement: R.weaken() }, record),
      await refuseWeakening(
        { kind: "approval-disable", backend: "host-shell", acknowledgement: "unsafe" },
        record,
      ),
      await refuseWeakening({ kind: "nonsense" }, record),
    ];
    const bodies = recorded.map((d) => (d as { payload: DecisionRecorded }).payload);
    expect(bodies.map((b) => [b.verdict, b.basis, (b as { code: string }).code])).toEqual(
      outcomes.map((o, i) => ["deny", ["no-approver", "floor", "unknown-kind"][i], o.refusal.code]),
    );
    expect(bodies.every((b) => check(DECISION, b).ok)).toBe(true);
  });

  it("agrees with testkit's stand-in builder, which the effects gate runs on: same kind, schema and scope, and both bodies valid", async () => {
    const { point, drafts } = await pointOver([GR.read, GR.readAsk, GR.write], {
      unmatched: "deny",
    });
    expect(STAND_IN_DECISION_SCHEMAS).toEqual({
      "authority.decision.recorded": AUTHORITY_EVENT_SCHEMAS["authority.decision.recorded"],
      "authority.approval.requested": AUTHORITY_EVENT_SCHEMAS["authority.approval.requested"],
    });
    const stand = standInDecisionDrafts(cref("9"));
    const verdicts: string[] = [];
    for (const e of [
      effect([R.write()], "idempotent", 1),
      effect([R.read()], "irreversible", 2),
      effect([R.fetch()], "observe", 3),
    ]) {
      const d = await point.decide(e, context());
      verdicts.push(d.verdict);
      const [ours, theirs] = [drafts(d, e, context()), stand(d, e, context())];
      expect(theirs.map((x) => [x.kind, x.schema, x.scope])).toEqual(
        ours.map((x) => [x.kind, x.schema, x.scope]),
      );
      expect(theirs.every((x, i) => check(i === 0 ? DECISION : REQUESTED, x.payload).ok)).toBe(
        true,
      );
      expect(Object.keys(theirs[0]?.payload as object).sort()).toEqual(
        Object.keys(ours[0]?.payload as object)
          .filter((k) => k !== "advisory")
          .sort(),
      );
    }
    expect(verdicts).toEqual(["permit", "ask", "deny"]);
  });
});
