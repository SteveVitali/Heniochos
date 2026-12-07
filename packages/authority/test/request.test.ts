// T94n.4b (the operator's addendum 25, (a2); ADR-349; T94n.4's AC3): a model request's decision. Its one
// `secret.use` requirement is judged against the run's grants, floor and forbids with no budget, fidelity or
// class step, and it never asks. A permit mints a single-use authorization bound to the call, attempt, the
// sent body's plain digest, the binding, the requirement and the generations, which only this point's
// `verify` accepts. Its record is `decision-recorded@2`, naming the stored body by its keyed digest, which
// every reader of the kind passes by.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type EventEnvelope, check, digest, unwrap } from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionRecorded,
  RequestAuthorization,
} from "@heniochos/contracts/authority";
import {
  type FlowFact,
  type RequestDecision,
  type RequestSubject,
  type SecretUseDeps,
  census,
  checkAuthorityBody,
  checkSecretUse,
  createDecisionPoint,
  currentRevision,
  recompute,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { READ_ASK, readEffect, world } from "./continuation-support.js";
import { BOUND, CONFIG, RUN, admitRun, context, cref, effect } from "./decide-support.js";

const SCHEMAS = fileURLToPath(new URL("../../contracts/schemas/", import.meta.url));
const schemaOf = (id: string): object =>
  JSON.parse(
    readFileSync(
      `${SCHEMAS}${id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
      "utf8",
    ),
  ) as object;
const committed = (id: string) => ({ id, digest: unwrap(digest(schemaOf(id)), "schema") });
const valid = (id: string, v: unknown) => check(schemaOf(id), JSON.parse(JSON.stringify(v))).ok;
const V1 = committed("heniochos/authority/decision-recorded@1");
const V2 = committed("heniochos/authority/decision-recorded@2");
const H = (c: string) => `sha256:${c.repeat(64)}`;
const AT = "2026-11-16T12:00:30.000Z";

const KEY = {
  kind: "secret.use",
  scope: { name: "MODEL_KEY", destination: ["127.0.0.1:9"], exposure: "header" },
} as unknown as CapabilityRequirement;
const grant = (mode: "permit" | "ask") => ({ ...KEY, mode, id: `model-key-${mode}` });
const subject = (over: Partial<Record<keyof RequestSubject, unknown>> = {}) =>
  ({
    call: 2,
    attempt: 1,
    digest: H("5"),
    body: cref("7"),
    binding: "b-model",
    requirement: KEY,
    ...over,
  }) as RequestSubject;
const permitOf = (d: RequestDecision) =>
  (d.verdict === "permit" ? d.authorization : undefined) as RequestAuthorization;
/** A run admitted under `grants`, and its decision point, whose facts report `facts` for every effect. */
async function pointOver(
  grants: readonly object[],
  o: Parameters<typeof admitRun>[1] = {},
  facts: object = {},
) {
  const run = await admitRun(grants, o);
  const made = createDecisionPoint(CONFIG, {
    grants: () => run.view(),
    bound: BOUND,
    facts: () => facts,
  });
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  return made.value;
}

describe("the request decision (AC1; REQ-SEC-202, REQ-SEC-203)", () => {
  it("permits under a secret.use grant containing the route's secret and destination, denies otherwise, and never asks", async () => {
    const spent = await pointOver(
      [grant("permit")],
      { unmatched: "deny" },
      { budgetExhausted: "a" },
    );
    const permit = spent.requests.decide(subject(), context());
    expect(permitOf(permit)).toMatchObject({
      request: { call: 2, attempt: 1, digest: H("5") },
      binding: "b-model",
      decision: BOUND,
      expiresAt: "2026-11-16T12:01:00.000Z",
      singleUse: true,
    });
    // The same point denies an effect under the spent budget: the request's permit is not the budget's.
    expect((await spent.point.decide(effect([KEY]), context())).verdict).toBe("deny");
    const elsewhere = { ...KEY, scope: { ...KEY.scope, destination: ["127.0.0.1:10"] } };
    const forbid = await pointOver([grant("permit")], { forbid: [{ ...KEY, id: "no-key" }] });
    const asks = await pointOver([grant("ask")]);
    const unmatched = await pointOver([], { unmatched: "ask" });
    const denied = [
      [spent, subject({ requirement: elsewhere })],
      [forbid, subject()],
      [asks, subject()],
      [unmatched, subject()],
    ] as const;
    expect(
      denied.map(([p, s]) => {
        const d = p.requests.decide(s, context());
        const [r] = p.requests.drafts(d, s, context());
        return [d, (r?.payload as { basis?: string } | undefined)?.basis];
      }),
    ).toEqual([
      [{ verdict: "deny", code: "default_deny" }, "default-deny"],
      [{ verdict: "deny", code: "forbid" }, "forbid"],
      [{ verdict: "deny", code: "no_approver" }, "no-approver"],
      [{ verdict: "deny", code: "no_approver" }, "no-approver"],
    ]);
  });

  it("records it at decision-recorded@2 by the stored body's keyed digest with no effect scope, and a second point reproduces it", async () => {
    const [a, b] = [await pointOver([grant("permit")]), await pointOver([grant("permit")])];
    const [da, db] = [a, b].map((p) => p.requests.decide(subject(), context())) as [
      RequestDecision,
      RequestDecision,
    ];
    const [ra] = a.requests.drafts(da, subject(), context());
    const [rb] = b.requests.drafts(db, subject(), context());
    const p = ra?.payload as { subject: string; request: { digest: string } };
    expect([ra?.kind, ra?.schema, ra && "scope" in ra]).toEqual([
      "authority.decision.recorded",
      V2,
      false,
    ]);
    expect([valid(V2.id, p), valid(V1.id, p), p.subject, p.request.digest]).toEqual([
      true,
      false,
      "model-request",
      cref("7").digest,
    ]);
    expect(JSON.stringify(p)).not.toContain(H("5"));
    const essence = (r: typeof ra) => {
      const q = r?.payload as Record<string, unknown>;
      return [q.verdict, q.basis, q.requirementDigest, q.inputDigest];
    };
    expect(essence(rb)).toEqual(essence(ra));
    expect(a.requests.drafts(db, subject(), context())).toEqual([]);
    const at = (schema: object) => currentRevision({ kind: "authority.decision.recorded", schema });
    expect([
      at(V1),
      at(V2),
      at({ ...V2, digest: H("0") }),
      at({ id: "heniochos/authority/decision-recorded@3", digest: V2.digest }),
    ]).toEqual([true, true, false, false]);
  });

  it("verifies only its own authorization for exactly the request and generations, unexpired and unconsumed; consume answers once", async () => {
    const [a, b] = [await pointOver([grant("permit")]), await pointOver([grant("permit")])];
    const auth = permitOf(a.requests.decide(subject(), context()));
    const theirs = permitOf(b.requests.decide(subject(), context()));
    const g = context().generation;
    const exact = (s: Parameters<typeof subject>[0] = {}, o: object = {}) => ({
      subject: subject(s),
      generation: g,
      at: AT,
      ...o,
    });
    const elsewhere = { ...KEY, scope: { ...KEY.scope, destination: ["127.0.0.1:10"] } };
    expect(theirs).toEqual(auth);
    expect([
      a.requests.verify(auth, exact()),
      a.requests.verify(auth, exact({ call: 3 })),
      a.requests.verify(auth, exact({ attempt: 2 })),
      a.requests.verify(auth, exact({ digest: H("6") })),
      a.requests.verify(auth, exact({ binding: "b-other" })),
      a.requests.verify(auth, exact({ requirement: elsewhere })),
      a.requests.verify(auth, exact({}, { generation: { ...g, grants: 2 } })),
      a.requests.verify(auth, exact({}, { at: "2026-11-16T12:01:00.000Z" })),
      a.requests.verify(theirs, exact()),
    ]).toEqual([true, false, false, false, false, false, false, false, false]);
    expect([
      a.requests.consume(theirs),
      a.requests.consume(auth),
      a.requests.consume(auth),
      a.requests.verify(auth, exact()),
    ]).toEqual([false, true, false, false]);
  });
});

describe("checkSecretUse's request form (AC1; REQ-SEC-712)", () => {
  it("permits only through verifyRequest and the subject's requirement; without it, or failing it, denies secret_use_unauthorized", async () => {
    const a = await pointOver([grant("permit")]);
    const authorization = permitOf(a.requests.decide(subject(), context()));
    const route = { secret: "MODEL_KEY", destination: "127.0.0.1:9", recipient: "127.0.0.1:9" };
    const use = { authorization, subject: subject(), generation: context().generation, at: AT };
    // An authentic, current request fact and no export, so only the authority predicate decides.
    const deps = {
      verify: () => false,
      facts: { isAuthentic: () => true, currency: () => "current" },
      releases: { covers: () => false },
    } as unknown as SecretUseDeps;
    const checked = { ...deps, verifyRequest: a.requests.verify.bind(a.requests) };
    const request = {} as FlowFact;
    expect(checkSecretUse({ ...use, route, request }, checked).verdict).toBe("permit");
    for (const [name, u, d] of [
      ["no verifyRequest", use, deps],
      ["another digest", { ...use, subject: subject({ digest: H("6") }) }, checked],
      ["no authorization", { ...use, authorization: undefined }, checked],
    ] as const) {
      expect(checkSecretUse({ ...u, route, request }, d), name).toMatchObject({
        verdict: "deny",
        failed: ["authority"],
        code: "secret_use_unauthorized",
      });
    }
    const other = { ...route, destination: "127.0.0.1:10" };
    expect(checkSecretUse({ ...use, route: other, request }, checked).failed).toEqual([
      "authority",
    ]);
  });
});

describe("the readers pass a model-request record by (AC1; ruling 3 for T94n.4)", () => {
  it("B's run and journal folds, stage A, the body check, the census and recompute each pass it by", async () => {
    const w = await world({ grants: [READ_ASK, grant("permit")] });
    const d = w.decisions.requests.decide(subject(), w.ctx());
    await w.ledger.sink(RUN).append(w.decisions.requests.drafts(d, subject(), w.ctx()));
    const key = await w.approve(readEffect(1), "run");
    const v = await w.stage.continue(key);
    const [recorded] = (await w.runEvents(["authority.decision.recorded"])) as EventEnvelope[];
    if (!recorded) {
      throw new Error("no record");
    }
    expect([d.verdict, (v as { state?: string }).state, await w.restart().continue(key)]).toEqual([
      "permit",
      "issued",
      v,
    ]);
    expect([
      (recorded.payload as { subject?: string }).subject,
      currentRevision(recorded),
      checkAuthorityBody(recorded.kind, recorded.payload),
      await w.stageA.pending(),
    ]).toEqual(["model-request", true, [], { ok: true, value: [] }]);
    // A dispatch with only the model request's permit before it traces to no permit.
    const marker = {
      kind: "effects.effect.dispatched",
      seq: Number(recorded.seq) + 9,
      scope: { effect: 7 },
      payload: { correlationId: "e7.a1" },
    } as unknown as EventEnvelope;
    expect(census([recorded, marker])).toEqual([
      { code: "dispatch_without_permit", seq: Number(recorded.seq) + 9, effect: 7 },
    ]);
    expect(recompute([{ body: recorded.payload as DecisionRecorded, input: {} as never }])).toEqual(
      [],
    );
  });
});
