// T57 (REQ-ARCH-119, -1403, REQ-HST-218, REQ-RUN-625, REQ-SEC-217 to -219, -610 to -612; SD-117): approval
// stage A over a run admitted through `createAuthority`, its real decision point and testkit's fake ledger.
// An ask leaves a durable pending approval and the run awaits a decision; the binding digest covers every
// REQ-SEC-610 field; eligibility follows the class table; a bad submission is refused with SR-08's value
// and leaves the approval pending; the first valid committed answer, expiry and cancellation resolve it
// exactly once under seeded random interleavings; a retry is answered from its receipt; and current
// dispatch authority is re-decided apart from receipt re-access. Every record is checked against its
// committed schema.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type ContentRef, RefusedError, check, digest, refusal } from "@heniochos/contracts";
import {
  PRESENCE_VERIFIER_NOT_ADMITTED,
  SUBMISSION_REFUSALS,
} from "@heniochos/contracts/authority";
import type { AnswerCallResult, ApprovalResolved } from "@heniochos/contracts/authority";
import {
  APPROVER_ELIGIBILITY,
  AUTHORITY_EVENT_SCHEMAS,
  AUTHORITY_KINDS,
  type ApprovalBindingFields,
  SUBMISSION_REFUSAL_SCHEMA,
  approvalBinding,
  checkPreview,
  createApprovalStage,
  eligibleAnswer,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { RUN, admitRun, context, cref, effect } from "./decide-support.js";
import {
  APPROVERS,
  ASKED,
  DEADLINE,
  ROUTE,
  STAGE_DEPS,
  askOf,
  op,
  rig,
  submission,
} from "./stage-support.js";

const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const RESOLVED = schema("authority/approval-resolved.1.json");
const RECEIPT = schema("approval-continuation/answer-receipt.1.json");
const REQUESTED = schema("authority/approval-requested.1.json");
const REFUSALS = schema("approval-continuation/submission-refusal.1.json");
const USE_REFUSAL = schema("approval-continuation/use-refusal-body.1.json");
const valid = (s: Record<string, unknown>, v: unknown) => check(s, v).ok;
const refusalOf = (r: AnswerCallResult) =>
  r.kind === "submission-refused" && typeof r.reason === "object" ? r.reason.code : undefined;
const iso = (ms: number) => new Date(ms).toISOString();
const fresh = (n: number) =>
  effect(
    [
      {
        kind: "fs.read",
        scope: { paths: { include: [`/fixture/data/${n}.txt`], except: [] } },
      } as never,
    ],
    "observe",
    n,
  );

describe("the recorded ask and awaiting_decision (AC1; REQ-ARCH-119, REQ-SEC-217)", () => {
  it("commits the ask's decision and request, leaves a pending approval carrying REQ-SEC-217's fields with its wait, and the run awaits a decision", async () => {
    const r = await rig();
    expect((await r.stage.outcome()).ok && (await r.stage.outcome())).toEqual({
      ok: true,
      value: undefined,
    });
    const d = askOf(await r.ask());
    expect(d.verdict).toBe("ask");
    const kinds: string[] = [];
    for await (const e of r.ledger.events(RUN)) {
      kinds.push(e.kind);
    }
    expect(kinds).toEqual([
      "effects.effect.intended",
      "authority.decision.recorded",
      "authority.approval.requested",
    ]);
    const pending = await r.stage.pending();
    if (!pending.ok) {
      throw new Error(pending.error.code);
    }
    const [p] = pending.value;
    expect(p?.request).toMatchObject({
      approval: d.approval,
      effect: { ordinal: 1 },
      approvalClass: "routine",
      deadline: iso(DEADLINE),
      argsDigest: `hmac-sha256:${"d".repeat(64)}`,
      preview: cref("f"),
      requirements: cref("9"),
    });
    expect(
      valid(REQUESTED, p?.request) &&
        /^sha256:[0-9a-f]{64}$/u.test(p?.request.requirementDigest ?? ""),
    ).toBe(true);
    expect([p?.binding, p?.wait]).toEqual([
      d.binding,
      {
        id: `wait-${d.approval}`,
        source: {
          kind: "hitl_response",
          approval: d.approval,
          effect: 1,
          request: { seq: 3, hash: expect.any(String) as unknown },
        },
        tier: "wait",
        ttl: { kind: "deadline", at: iso(DEADLINE) },
      },
    ]);
    expect(await r.stage.outcome()).toEqual({ ok: true, value: "awaiting_decision" });
    await r.stage.answer(op("op-1"), submission(d.approval, d.binding));
    expect(await r.stage.outcome()).toEqual({ ok: true, value: undefined });
  });

  it("refuses at creation a preview shorter than the executed payload: no records, and the check names it", async () => {
    const r = await rig();
    const short = { ...cref("f"), byteLength: 10 } as ContentRef;
    const e = effect(
      [
        {
          kind: "fs.read",
          scope: { paths: { include: ["/fixture/data/a.txt"], except: [] } },
        } as never,
      ],
      "observe",
      1,
      { preview: short },
    );
    expect(checkPreview(short, cref("a"))).toMatchObject({
      ok: false,
      error: { code: "preview_incomplete" },
    });
    expect(checkPreview(cref("f"), cref("a")).ok).toBe(true);
    expect((await r.ask(e)).verdict).toBe("ask");
    const pending = await r.stage.pending();
    expect([(await r.ledger.head(RUN)).seq, pending.ok && pending.value.length]).toEqual([0, 0]);
  });

  it("states authority.approval.resolved with its own C0 body, audit retention and no content slot", () => {
    expect(AUTHORITY_KINDS["authority.approval.resolved"]).toEqual({
      body: "heniochos/authority/approval-resolved@1",
      retention: "audit",
      slots: [],
    });
    expect([
      RESOLVED.$id,
      digest(RESOLVED).ok && (digest(RESOLVED) as { value: string }).value,
    ]).toEqual([
      AUTHORITY_EVENT_SCHEMAS["authority.approval.resolved"].id,
      AUTHORITY_EVENT_SCHEMAS["authority.approval.resolved"].digest,
    ]);
    expect([
      REFUSALS.$id,
      digest(REFUSALS).ok && (digest(REFUSALS) as { value: string }).value,
    ]).toEqual([SUBMISSION_REFUSAL_SCHEMA.id, SUBMISSION_REFUSAL_SCHEMA.digest]);
  });
});

describe("bindingDigest (AC2; REQ-SEC-610; SD-117)", () => {
  const base: ApprovalBindingFields = {
    approval: "ap-1",
    run: RUN,
    effect: 1,
    argsDigest: `hmac-sha256:${"d".repeat(64)}`,
    requirementDigest: `sha256:${"e".repeat(64)}`,
    preview: cref("f"),
    approvalClass: "routine",
    offeredScopes: ["once", "run", "standing"],
    route: ROUTE,
    deadline: iso(DEADLINE),
  };
  const changes: [string, Partial<ApprovalBindingFields>][] = [
    ["approval id", { approval: "ap-2" }],
    ["run", { run: { ...RUN, run: "run-2" } as never }],
    ["run's store", { run: { ...RUN, scope: { ...RUN.scope, storeEpoch: 1 } } as never }],
    ["effect", { effect: 2 }],
    ["arguments", { argsDigest: `hmac-sha256:${"c".repeat(64)}` }],
    ["requirements", { requirementDigest: `sha256:${"a".repeat(64)}` }],
    ["preview content", { preview: cref("b") }],
    ["preview length", { preview: { ...cref("f"), byteLength: 65 } as ContentRef }],
    ["class", { approvalClass: "principal" }],
    ["offered scope", { offeredScopes: ["once"] }],
    ["route principal", { route: { ...ROUTE, principal: "p-2" } }],
    ["route eligibility", { route: { ...ROUTE, eligibility: "routine-reviewer" } }],
    ["original deadline", { deadline: iso(DEADLINE + 1) }],
  ];
  const of = (f: ApprovalBindingFields) => {
    const d = approvalBinding(f);
    if (!d.ok) {
      throw new Error(d.error.code);
    }
    return d.value;
  };
  for (const [name, change] of changes) {
    it(`changes when the ${name} changes`, () =>
      expect(of({ ...base, ...change })).not.toBe(of(base)));
  }
  it("gives each change its own digest, and is deterministic", () => {
    expect(new Set([of(base), ...changes.map(([, c]) => of({ ...base, ...c }))]).size).toBe(
      changes.length + 1,
    );
    expect(of(structuredClone(base))).toBe(of(base));
  });
  it("is the binding the point records for an ask, over the request's recorded fields and the run's route", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    const p = await r.stage.pending();
    const q = p.ok ? p.value[0]?.request : undefined;
    if (!q) {
      throw new Error("no pending approval");
    }
    expect(
      of({
        approval: q.approval,
        run: RUN,
        effect: q.effect.ordinal,
        argsDigest: q.argsDigest,
        requirementDigest: q.requirementDigest,
        preview: q.preview as ContentRef,
        approvalClass: q.approvalClass,
        offeredScopes: q.offeredScopes,
        route: ROUTE,
        deadline: q.deadline,
      }),
    ).toBe(d.binding);
  });
});

describe("approval classes and eligibility (AC3; REQ-SEC-218)", () => {
  const classes = ["routine", "principal", "human-interactive"] as const;
  const kinds = ["human", "human-interactive", "policy", "reviewer"] as const;
  const reviewerRoute = { principal: "p-1", eligibility: "routine-reviewer" } as const;
  const expected: Record<string, Record<string, string>> = {
    routine: {
      human: "ok",
      "human-interactive": PRESENCE_VERIFIER_NOT_ADMITTED,
      policy: "ok",
      reviewer: "ok",
    },
    principal: {
      human: "ok",
      "human-interactive": PRESENCE_VERIFIER_NOT_ADMITTED,
      policy: "ineligible",
      reviewer: "ineligible",
    },
    "human-interactive": {
      human: PRESENCE_VERIFIER_NOT_ADMITTED,
      "human-interactive": PRESENCE_VERIFIER_NOT_ADMITTED,
      policy: PRESENCE_VERIFIER_NOT_ADMITTED,
      reviewer: PRESENCE_VERIFIER_NOT_ADMITTED,
    },
  };
  const answer = (
    cls: (typeof classes)[number],
    kind: (typeof kinds)[number],
    approve: boolean,
    scope = "once",
    weaken = false,
  ) => {
    const e = eligibleAnswer(
      cls,
      { kind, principal: "p-1" },
      { approve, scope: scope as "once" },
      reviewerRoute,
      weaken,
    );
    return e.ok ? "ok" : e.error.code;
  };
  for (const cls of classes) {
    for (const kind of kinds) {
      it(`${kind} approving a ${cls} ask: ${expected[cls]?.[kind]}; denying it: accepted`, () => {
        expect(answer(cls, kind, true)).toBe(expected[cls]?.[kind]);
        expect(answer(cls, kind, false)).toBe("ok");
      });
    }
  }
  it("holds the table: automated reviewers and policy rules approve routine only, and only a verified-presence human approves human-interactive", () => {
    expect(APPROVER_ELIGIBILITY).toEqual({
      routine: ["human", "human-interactive", "policy", "reviewer"],
      principal: ["human", "human-interactive"],
      "human-interactive": ["human-interactive"],
    });
  });
  it("routes: a human answers only for the route's principal, a reviewer only where the route admits one", () => {
    expect(
      eligibleAnswer(
        "routine",
        { kind: "human", principal: "p-2" },
        { approve: false, scope: "once" },
        ROUTE,
      ),
    ).toMatchObject({ ok: false, error: { code: "ineligible" } });
    expect(
      eligibleAnswer(
        "routine",
        { kind: "reviewer", principal: "rev-1" },
        { approve: true, scope: "once" },
        ROUTE,
      ),
    ).toMatchObject({ ok: false, error: { code: "ineligible" } });
  });
  it("refuses sandbox.weaken: it needs human-interactive with scope once, which C0 cannot verify, and decide refuses the ask itself", async () => {
    expect(answer("human-interactive", "human", true, "run", true)).toBe("scope_not_once");
    expect(answer("principal", "human", true, "once", true)).toBe("scope_not_once");
    expect(answer("human-interactive", "human", true, "once", true)).toBe(
      PRESENCE_VERIFIER_NOT_ADMITTED,
    );
    await expect(
      admitRun([
        {
          kind: "sandbox.weaken",
          scope: { mode: "network-direct", placement: "exec" },
          mode: "ask",
          id: "weaken-ask",
        },
      ]),
    ).rejects.toThrow(PRESENCE_VERIFIER_NOT_ADMITTED);
    const r = await rig({ unmatched: "ask" });
    const d = await r.ask(
      effect(
        [{ kind: "sandbox.weaken", scope: { mode: "network-direct", placement: "exec" } } as never],
        "observe",
        1,
      ),
    );
    expect(d).toMatchObject({ verdict: "deny", reason: { code: PRESENCE_VERIFIER_NOT_ADMITTED } });
    expect((await r.ledger.head(RUN)).seq).toBe(0);
  });
  it("records the decider kind; a principal ask refuses a reviewer and a policy rule, and a human principal approves it", async () => {
    const r = await rig();
    const d = askOf(await r.ask(fresh(1)));
    const p = askOf(
      await r.ask(
        effect(
          [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/data/b.txt"], except: [] } },
            } as never,
          ],
          "irreversible",
          2,
        ),
      ),
    );
    expect([d.class, p.class]).toEqual(["routine", "principal"]);
    expect(
      refusalOf(await r.stage.answer(op("op-r", "rev-1"), submission(p.approval, p.binding))),
    ).toBe("ineligible-answerer");
    expect(
      refusalOf(await r.stage.answer(op("op-p", "pol-1"), submission(p.approval, p.binding))),
    ).toBe("ineligible-answerer");
    expect(
      refusalOf(await r.stage.answer(op("op-o", "p-2"), submission(p.approval, p.binding))),
    ).toBe("ineligible-answerer");
    expect((await r.stage.answer(op("op-h"), submission(p.approval, p.binding))).kind).toBe(
      "committed",
    );
    expect(
      (
        await r.stage.answer(
          op("op-d", "pol-1"),
          submission(d.approval, d.binding, { approve: false }),
        )
      ).kind,
    ).toBe("committed");
    const bodies = (await r.resolutions()).map((e) => e.payload as ApprovalResolved);
    expect(bodies.map((b) => [b.resolution, b.decider])).toEqual([
      ["approved", { kind: "human", id: "p-1" }],
      ["denied", { kind: "policy", id: "pol-1" }],
    ]);
    expect(bodies.every((b) => valid(RESOLVED, b))).toBe(true);
  });
});

describe("answers, the answer-stage refusal and re-validation (AC4; REQ-SEC-219, REQ-ARCH-1403)", () => {
  it("refuses a wrong approval id or binding digest with SR-08's value, distinct from the use stage's, and leaves the approval pending and answerable", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    const wrongId = await r.stage.answer(op("op-1"), submission("ap-unknown", d.binding));
    const wrongDigest = await r.stage.answer(
      op("op-2"),
      submission(d.approval, `sha256:${"0".repeat(64)}`),
    );
    expect([refusalOf(wrongId), refusalOf(wrongDigest)]).toEqual([
      "malformed-submission",
      "answer-binding-mismatch",
    ]);
    expect(wrongDigest).toEqual({
      kind: "submission-refused",
      operation: op("op-2"),
      reason: { code: "answer-binding-mismatch", schema: SUBMISSION_REFUSAL_SCHEMA },
    });
    const values = (REFUSALS.anyOf as { const: string }[]).map((m) => m.const);
    const useValues = JSON.stringify(USE_REFUSAL);
    expect([values.sort(), [...SUBMISSION_REFUSALS].sort()]).toEqual([
      [...SUBMISSION_REFUSALS].sort(),
      values,
    ]);
    expect([
      values.includes("binding-mismatch"),
      useValues.includes('"binding-mismatch"'),
      useValues.includes("answer-binding-mismatch"),
    ]).toEqual([false, true, false]);
    expect((await r.resolutions()).length).toBe(0);
    expect((await r.stage.outcome()).ok && (await r.stage.outcome())).toEqual({
      ok: true,
      value: "awaiting_decision",
    });
    const ok = await r.stage.answer(op("op-3"), submission(d.approval, d.binding));
    expect(ok.kind).toBe("committed");
    expect(ok.kind === "committed" && valid(RECEIPT, ok.receipt)).toBe(true);
  });

  it("refuses a malformed or stale submission, a scope it did not offer and an argument pattern, consuming nothing", async () => {
    const r = await rig();
    const d = askOf(
      await r.ask(
        effect(
          [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/data/a.txt"], except: [] } },
            } as never,
          ],
          "observe",
          1,
          { origin: "egress" },
        ),
      ),
    );
    const s = submission(d.approval, d.binding);
    const stale = {
      ...s,
      request: { ...s.request, scope: { ...s.request.scope, storeEpoch: -1 } },
    };
    const cases = [
      [{ ...s, choice: { approve: "yes", scope: "once" } }, "malformed-submission"],
      [stale, "stale-submission"],
      [s, "malformed-submission"], // `once` is not offered to an egress ask (REQ-SEC-620's C0 branch)
      [
        { ...s, choice: { approve: true, scope: "run", pattern: cref("p") } },
        "malformed-submission",
      ],
    ] as const;
    for (const [i, [sub, want]] of cases.entries()) {
      expect(refusalOf(await r.stage.answer(op(`op-${i}`), sub as never)), want).toBe(want);
    }
    expect((await r.resolutions()).length).toBe(0);
    expect(
      (await r.stage.answer(op("op-run"), submission(d.approval, d.binding, { scope: "run" })))
        .kind,
    ).toBe("committed");
  });

  it("answers unavailable with the store's refusal when the resolution cannot be committed, and the approval stays pending", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    const shut = createApprovalStage({
      ...STAGE_DEPS(r),
      sink: {
        append: async () =>
          Promise.reject(new RefusedError("ledger", refusal("run_closed", "the run is closed"))),
      },
    });
    if (!shut.ok) {
      throw new Error(shut.error.code);
    }
    expect(await shut.value.answer(op("op-1"), submission(d.approval, d.binding))).toMatchObject({
      kind: "unavailable",
      reason: { code: "run_closed" },
    });
    expect((await r.resolutions()).length).toBe(0);
    expect((await r.stage.answer(op("op-1"), submission(d.approval, d.binding))).kind).toBe(
      "committed",
    );
  });

  it("re-decides an approved answer against the grant set current at that moment: unchanged it holds, and a new forbid still denies", async () => {
    const r = await rig();
    const e = fresh(1);
    const d = askOf(await r.ask(e));
    expect(await r.stage.revalidate(d.approval, e, context())).toEqual({
      kind: "refused",
      code: "not_approved",
    });
    await r.stage.answer(op("op-1"), submission(d.approval, d.binding));
    const now = context({ evaluatedAt: iso(ASKED + 120_000) });
    expect(await r.stage.revalidate(d.approval, e, now)).toMatchObject({
      kind: "revalidated",
      decision: { verdict: "ask", approval: d.approval },
    });
    expect(
      await r.stage.revalidate(
        d.approval,
        { ...e, argsDigest: `hmac-sha256:${"c".repeat(64)}` },
        now,
      ),
    ).toEqual({ kind: "refused", code: "binding_changed" });
    r.regrant(
      await admitRun(
        [
          {
            kind: "fs.read",
            scope: { paths: { include: ["/fixture/data/**"], except: [] } },
            mode: "ask",
            id: "read-ask",
          },
        ],
        {
          forbid: [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/data/1.txt"], except: [] } },
              id: "no-1",
            },
          ],
        },
      ),
    );
    expect(await r.stage.revalidate(d.approval, e, now)).toMatchObject({
      kind: "refused",
      code: "forbid",
      decision: { verdict: "deny" },
    });
    expect(
      await r.stage.revalidate(d.approval, e, context({ evaluatedAt: iso(DEADLINE) })),
    ).toEqual({ kind: "refused", code: "approval_expired" });
    expect((await r.resolutions()).length).toBe(1);
  });
});

describe("serialization and races (AC5; REQ-SEC-611, REQ-RUN-625, REQ-HST-218)", () => {
  // Seeded, with no wall-clock sleep: each trial's sink yields a seeded number of microtasks per append,
  // and each call starts after a seeded number of microtasks, so the queue sees every order.
  const SEED = 57;
  const TRIALS = 30;
  const spin = async (k: number) => {
    for (let i = 0; i < k; i += 1) {
      await Promise.resolve();
    }
  };
  const mix = (seed: number) => {
    let t = seed >>> 0;
    return () => ((t = (Math.imul(t, 1_103_515_245) + 12_345) >>> 0), (t >>> 8) % 61);
  };
  for (const race of ["two answers", "an answer and expiry", "an answer and cancel"] as const) {
    it(`resolves one pending wait exactly once: ${race} (seed ${SEED}, ${TRIALS} trials)`, async () => {
      const seen = new Set<string>();
      const admitted = await rig();
      for (let trial = 0; trial < TRIALS; trial += 1) {
        const next = mix(SEED * 1_000 + trial);
        const r = admitted.world(SEED + trial);
        const d = askOf(await r.ask());
        const calls: (() => Promise<unknown>)[] = [
          () => r.stage.answer(op("op-a"), submission(d.approval, d.binding)),
          () => r.stage.answer(op("op-bad"), submission(d.approval, `sha256:${"0".repeat(64)}`)),
          race === "two answers"
            ? () =>
                r.stage.answer(op("op-b"), submission(d.approval, d.binding, { approve: false }))
            : race === "an answer and expiry"
              ? async () => ((r.clock.now = DEADLINE), r.stage.expire(d.approval))
              : () => r.stage.cancel(d.approval, "cancelled"),
        ];
        const order = trial % 2 === 0 ? calls : [...calls].reverse();
        await Promise.all(order.map(async (c) => (await spin(next()), c())));
        const done = await r.resolutions();
        expect(done.length, `trial ${trial}`).toBe(1);
        const b = done[0]?.payload as ApprovalResolved;
        seen.add(b.resolution);
        if (b.resolution === "system-denied" && b.decider.kind === "deadline") {
          expect(Date.parse(b.processedAt)).toBeGreaterThanOrEqual(DEADLINE);
        } else {
          expect(Date.parse(b.processedAt)).toBeLessThan(DEADLINE);
        }
        expect(valid(RESOLVED, b)).toBe(true);
      }
      expect([...seen].sort(), "both orders were seen").toEqual(
        race === "two answers" ? ["approved", "denied"] : ["approved", "system-denied"],
      );
    });
  }

  it("rejects a positive answer at expiry, recording the deadline's typed deny, and records processing apart from the due time", async () => {
    const r = await rig();
    const d = askOf(await r.ask(fresh(1)));
    const e = askOf(await r.ask(fresh(2)));
    r.clock.now = ASKED + 300_000;
    await r.stage.answer(op("op-1"), submission(e.approval, e.binding));
    expect(await r.stage.expire(d.approval)).toMatchObject({
      ok: false,
      error: { code: "not_due" },
    });
    r.clock.now = DEADLINE;
    const late = await r.stage.answer(op("op-2"), submission(d.approval, d.binding));
    expect(late.kind).toBe("already-resolved");
    const bodies = (await r.resolutions()).map((x) => x.payload as ApprovalResolved);
    expect(bodies.map((b) => [b.resolution, b.deadline, b.processedAt])).toEqual([
      ["approved", iso(DEADLINE), iso(ASKED + 300_000)],
      ["system-denied", iso(DEADLINE), iso(DEADLINE)],
    ]);
    expect(bodies[1]).toMatchObject({ decider: { kind: "deadline" }, code: "approval_expired" });
    expect(await r.stage.expire(d.approval)).toMatchObject({
      ok: true,
      value: { kind: "already-resolved" },
    });
    expect((await r.stage.answer(op("op-3"), submission(d.approval, d.binding))).kind).toBe(
      "already-resolved",
    );
  });

  it("keeps current dispatch authority and receipt re-access as separate checks", async () => {
    const r = await rig();
    const e = fresh(1);
    const d = askOf(await r.ask(e));
    const s = submission(d.approval, d.binding);
    await r.stage.answer(op("op-1"), s);
    const now = context({ evaluatedAt: iso(ASKED + 120_000) });
    r.regrant(
      await admitRun(
        [
          {
            kind: "fs.read",
            scope: { paths: { include: ["/fixture/data/**"], except: [] } },
            mode: "ask",
            id: "read-ask",
          },
        ],
        {
          forbid: [
            {
              kind: "fs.read",
              scope: { paths: { include: ["/fixture/data/**"], except: [] } },
              id: "no-data",
            },
          ],
        },
      ),
    );
    expect([
      (await r.stage.revalidate(d.approval, e, now)).kind,
      (await r.stage.lookupAnswer(op("op-1"), s.request)).kind,
    ]).toEqual(["refused", "visible"]);
    r.regrant(
      await admitRun([
        {
          kind: "fs.read",
          scope: { paths: { include: ["/fixture/data/**"], except: [] } },
          mode: "ask",
          id: "read-ask",
        },
      ]),
    );
    r.revoked.add("p-1");
    expect([
      (await r.stage.revalidate(d.approval, e, now)).kind,
      (await r.stage.lookupAnswer(op("op-1"), s.request)).kind,
    ]).toEqual(["revalidated", "not-visible"]);
  });
});

describe("operation dedupe and the AnswerCallResult shape (AC6, AC8; REQ-SEC-612)", () => {
  it("answers a resent operation with its original receipt, after a process loss too, and refuses the same id with a changed payload", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    const first = await r.stage.answer(
      op("op-1"),
      submission(d.approval, d.binding, { scope: "standing" }),
    );
    expect(
      first.kind === "committed" && valid(RECEIPT, first.receipt) && first.receipt.result,
    ).toBe("approved");
    r.clock.now = DEADLINE + 1;
    expect(
      await r.stage.answer(op("op-1"), submission(d.approval, d.binding, { scope: "standing" })),
    ).toEqual(first);
    expect(
      await r
        .restart()
        .answer(op("op-1"), submission(d.approval, d.binding, { scope: "standing" })),
    ).toEqual(first);
    expect(
      refusalOf(
        await r.stage.answer(
          op("op-1"),
          submission(d.approval, d.binding, { scope: "standing", request: "2" }),
        ),
      ),
    ).toBe("operation-conflict");
    expect((await r.stage.answer(op("op-2"), submission(d.approval, d.binding))).kind).toBe(
      "already-resolved",
    );
    expect((await r.resolutions()).length).toBe(1);
  });

  it("reads a historic receipt only under current rights: revoked is not-visible, another request a binding conflict, an unknown operation absent", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    const s = submission(d.approval, d.binding, { approve: false });
    const denied = await r.stage.answer(op("op-1"), s);
    expect(
      denied.kind === "committed" && valid(RECEIPT, denied.receipt) && denied.receipt.result,
    ).toBe("denied");
    expect(await r.stage.lookupAnswer(op("op-1"), s.request)).toEqual({
      kind: "visible",
      value: denied.kind === "committed" ? denied.receipt : undefined,
    });
    expect((await r.stage.lookupAnswer(op("op-1"), { ...s.request, epoch: 2 })).kind).toBe(
      "binding-conflict",
    );
    expect((await r.stage.lookupAnswer(op("op-9"), s.request)).kind).toBe("absent");
    r.revoked.add("p-1");
    expect(await r.stage.lookupAnswer(op("op-1"), s.request)).toEqual({ kind: "not-visible" });
    expect(refusalOf(await r.stage.answer(op("op-1"), s))).toBe("ineligible-answerer");
    expect(Object.keys(APPROVERS)).toContain("p-1");
  });
});
