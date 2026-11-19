// T37 AC1, AC2 (the journal fixture), AC3, AC4, AC5, AC5a, AC6, AC8, AC9 and AC11 at the fixture
// layer: the gate over the ledger's memory store with fixture time, a scriptable decision point and
// fake executors that read the ledger when they run.
import type { Authorization } from "@heniochos/contracts/authority";
import type { EffectOutcome, EffectView, EventDraft } from "@heniochos/contracts/run";
import { createEffectGate } from "@heniochos/effects";
import { describe, expect, it } from "vitest";
import { cref, gateRig, proposal, spec } from "./fixtures/gate.fixture.js";

const INTENDED = "effects.effect.intended";
const DISPATCHED = "effects.effect.dispatched";
const SETTLED = "effects.effect.settled";
const DECISION = "authority.decision.recorded";
const ok = (tool = "acme-send"): EffectOutcome =>
  ({ kind: "ok", tool, result: { content: cref("7"), label: cref("8") } }) as EffectOutcome;
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code}`);
  }
  return r.value as T;
};
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);
const turns = async (n = 20) => {
  for (let i = 0; i < n; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
};

describe("begin: one decision point before dispatch, intent with decision (AC1, REQ-ARCH-103, REQ-RUN-300, REQ-RUN-305)", () => {
  it("never dispatches while the decision point has not answered, and refuses a ticket it did not issue", async () => {
    const r = await gateRig();
    r.decide.hang = true;
    const gate = r.gate();
    let ran = 0;
    void gate.run(proposal(spec()), r.context, async () => ((ran += 1), ok()));
    await turns();
    expect([r.decide.calls.decide, ran, (await r.events([INTENDED, DISPATCHED])).length]).toEqual([
      1, 0, 0,
    ]);
    const forged = {
      effect: { run: r.writer.run, ordinal: 1 },
      key: `sha256:${"0".repeat(64)}`,
      plan: { delivery: "at-most-once", onDoubt: "surface", onUnknown: "surface", maxAttempts: 3 },
      verdict: "permit",
      folded: false,
    } as never;
    expect(code(await gate.dispatch(forged))).toBe("effect_unknown");
    expect(() =>
      createEffectGate({}, {
        writer: r.writer,
        reader: {} as never,
        lease: r.writer.lease,
        decisionDrafts: () => [],
      } as never),
    ).toThrow(/decide/u);
  });

  it("commits the intent with its decision in one group, and a deny with its settle and no marker", async () => {
    const r = await gateRig();
    const gate = r.gate();
    const t = value(await gate.begin(proposal(spec()), r.context));
    r.decide.verdict = "deny";
    let ran = 0;
    const denied = value(
      await gate.run(proposal(spec(), cref("b")), r.context, async () => ((ran += 1), ok())),
    );
    expect(await r.groups()).toEqual([
      [INTENDED, DECISION],
      [INTENDED, DECISION, SETTLED],
    ]);
    expect([
      t.verdict,
      t.effect.ordinal,
      denied.effect.ordinal,
      denied.state,
      denied.outcome.kind,
      ran,
    ]).toEqual(["permit", 1, 2, "settled_denied", "denied", 0]);
    const events = await r.events();
    expect(events.filter((e) => e.scope.effect === 2).map((e) => e.producer.part)).toEqual([
      "effects",
      "authority",
      "effects",
    ]);
  });

  it("commits a pure call that completes alone as one group, and records a spanning pure call's intent first", async () => {
    const r = await gateRig();
    const gate = r.gate();
    const pure = spec({ class: "pure", idempotency: "none", boundary: "none" });
    value(
      await gate.run(proposal(pure, cref("1"), "acme-json"), r.context, async () =>
        ok("acme-json"),
      ),
    );
    expect(await r.groups()).toEqual([[INTENDED, DECISION, DISPATCHED, SETTLED]]);
    const nested = value(
      await gate.run(proposal(pure, cref("2"), "acme-exec"), r.context, async () => {
        value(
          await gate.run(
            proposal(pure, cref("3"), "acme-json", { parent: 2 as never }),
            r.context,
            async () => ok("acme-json"),
          ),
        );
        return ok("acme-exec");
      }),
    );
    const groups = await r.groups();
    expect(groups.slice(1)).toEqual([
      [INTENDED, DECISION, DISPATCHED],
      [INTENDED, DECISION, DISPATCHED, SETTLED],
      [SETTLED],
    ]);
    const intents = (await r.events([INTENDED])).map((e) => e.scope.effect);
    expect([intents, nested.state]).toEqual([[1, 2, 3], "settled"]);
  });
});

describe("every call that passes intake is journaled (AC2, REQ-POS-808, REQ-RUN-300)", () => {
  it("journals each call of a fixture registry with one tool per class and mode", async () => {
    const r = await gateRig();
    const gate = r.gate();
    const registry = [
      spec({ class: "pure", boundary: "none" }),
      spec({ class: "observe", boundary: "workspace" }),
      spec({ class: "idempotent", idempotency: "natural" }),
      spec({ class: "idempotent", idempotency: "key" }),
      spec({ class: "idempotent", idempotency: "precondition", boundary: "workspace" }),
      spec({
        class: "compensable",
        compensation: { tool: "acme-undo", from: "preimage", absenceSafe: true } as never,
      }),
      spec({ class: "irreversible" }),
    ];
    for (const [i, s] of registry.entries()) {
      const begun = value(await gate.begin(proposal(s, cref(String(i)), `tool-${i}`), r.context));
      const permit = value(
        await gate.dispatch(
          begun,
          s.idempotency === "precondition"
            ? { precondition: { pre: `sha256:${"4".repeat(64)}` } }
            : undefined,
        ),
      );
      value(await gate.settle(permit.effect, ok(`tool-${i}`)));
    }
    const intents = await r.events([INTENDED]);
    expect(intents.map((e) => (e.payload as { tool: { id: string } }).tool.id)).toEqual(
      registry.map((_, i) => `tool-${i}`),
    );
    expect((await r.events([SETTLED])).length).toBe(registry.length);
  });
});

describe("dispatch: the marker before the action, after the re-checks (AC3, AC11, REQ-RUN-301, REQ-RUN-334)", () => {
  const cases = [
    { name: "pure", s: spec({ class: "pure", boundary: "none" }), folded: true },
    { name: "observe", s: spec({ class: "observe", boundary: "workspace" }), folded: true },
    {
      name: "idempotent natural",
      s: spec({ class: "idempotent", idempotency: "natural" }),
      folded: true,
    },
    { name: "idempotent key", s: spec({ class: "idempotent", idempotency: "key" }), folded: true },
    {
      name: "idempotent precondition",
      s: spec({ class: "idempotent", idempotency: "precondition" }),
      folded: false,
    },
    { name: "compensable", s: spec({ class: "compensable" }), folded: false },
    { name: "irreversible", s: spec({ class: "irreversible" }), folded: false },
  ];
  for (const k of cases) {
    it(`${k.name}: the marker is ${k.folded ? "folded into the decide group" : "its own commit"} and durable when the action runs`, async () => {
      const r = await gateRig();
      const gate = r.gate();
      let durable = -1;
      const exec = async () => ((durable = (await r.events([DISPATCHED])).length), ok());
      if (k.s.idempotency === "precondition") {
        const t = value(await gate.begin(proposal(k.s), r.context, { immediate: true }));
        const p = value(
          await gate.dispatch(t, { precondition: { pre: `sha256:${"5".repeat(64)}` } }),
        );
        await exec();
        value(await gate.settle(p.effect, ok()));
      } else {
        value(await gate.run(proposal(k.s), r.context, exec));
      }
      const groups = await r.groups();
      // CG-6: a pure computation changes nothing outside the run, so its one group commits after it runs.
      expect(durable).toBe(k.s.class === "pure" ? 0 : 1);
      if (k.s.class === "pure") {
        expect(groups).toEqual([[INTENDED, DECISION, DISPATCHED, SETTLED]]);
      } else {
        expect(groups).toEqual(
          k.folded
            ? [[INTENDED, DECISION, DISPATCHED], [SETTLED]]
            : [[INTENDED, DECISION], [DISPATCHED], [SETTLED]],
        );
      }
    });
  }

  it("folds nothing when folding is off or the call is not immediate, and refuses a precondition-mode marker without its read", async () => {
    const r = await gateRig();
    value(
      await r
        .gate({ foldMarkers: false })
        .run(proposal(spec({ class: "observe" })), r.context, async () => ok()),
    );
    const gate = r.gate();
    const t = value(
      await gate.begin(
        proposal(spec({ class: "idempotent", idempotency: "key" }), cref("b")),
        r.context,
      ),
    );
    expect(t.folded).toBe(false);
    const pre = value(
      await gate.begin(
        proposal(spec({ class: "idempotent", idempotency: "precondition" }), cref("c")),
        r.context,
      ),
    );
    expect(code(await gate.dispatch(pre))).toBe("precondition_required");
    expect((await r.groups()).slice(0, 2)).toEqual([[INTENDED, DECISION], [DISPATCHED]]);
  });

  it("settles a cancelled run's call abandoned with no marker, and cancels a running permit cooperatively", async () => {
    const r = await gateRig();
    const cancel = new AbortController();
    const gate = r.gate({}, { cancel: cancel.signal });
    const running = value(
      await gate.dispatch(value(await gate.begin(proposal(spec()), r.context))),
    );
    const t = value(await gate.begin(proposal(spec(), cref("b")), r.context));
    cancel.abort();
    expect([running.signal.aborted, code(await gate.dispatch(t))]).toEqual([true, "cancelled"]);
    expect(value(await gate.view(t.effect.ordinal)).outcome).toEqual({
      kind: "abandoned",
      tool: "acme-send",
      reason: "cancelled",
    });
    expect((await r.events([DISPATCHED])).length).toBe(1);
  });

  it("renews first in the last third of the lease, and dispatches no at-most-once effect when the renewal fails (INJ-02h's branch)", async () => {
    const r = await gateRig();
    const asked: number[] = [];
    const lease = {
      ...r.writer.lease,
      onLost: r.writer.lease.onLost.bind(r.writer.lease),
      assertDispatchable: async (min: number) => (
        asked.push(min),
        r.writer.lease.assertDispatchable(min)
      ),
    };
    const gate = r.gate({ leaseMs: 30_000 }, { lease: lease as never });
    const fresh = value(await gate.begin(proposal(spec()), r.context));
    value(await gate.dispatch(fresh));
    r.time.advance(21_000);
    const low = value(await gate.begin(proposal(spec(), cref("b")), r.context));
    const renewed = await gate.dispatch(low);
    expect([renewed.ok, asked]).toEqual([true, [10_000, 10_000]]);
    // The same last third with a store that cannot renew: no marker.
    Object.assign(r.store, { keep: async () => ({ kind: "refused", code: "store_error" }) });
    r.time.advance(21_000);
    const third = value(await gate.begin(proposal(spec(), cref("c")), r.context));
    const before = (await r.events([DISPATCHED])).length;
    expect(code(await gate.dispatch(third))).toBe("lease_low");
    expect((await r.events([DISPATCHED])).length).toBe(before);
    // A re-executable class is not held to the rule: the fence on its marker is the guarantee.
    expect(
      (await gate.run(proposal(spec({ class: "observe" }), cref("d")), r.context, async () => ok()))
        .ok,
    ).toBe(true);
  });
});

describe("pre-images on the marker as content (AC4, REQ-RUN-328)", () => {
  it("stores an edit's pre-image as a content reference on its marker, and the settle never carries it", async () => {
    const r = await gateRig();
    const gate = r.gate();
    const edit = spec({ class: "idempotent", idempotency: "precondition", boundary: "workspace" });
    const t = value(await gate.begin(proposal(edit, cref("a"), "acme-edit"), r.context));
    const p = value(
      await gate.dispatch(t, {
        precondition: { pre: `sha256:${"6".repeat(64)}` },
        preimage: cref("e"),
      }),
    );
    value(await gate.settle(p.effect, ok("acme-edit")));
    const [marker] = await r.events([DISPATCHED]);
    expect((marker?.payload as { preimage: unknown }).preimage).toEqual(cref("e"));
    expect(JSON.stringify((await r.events([SETTLED]))[0]?.payload)).not.toContain(cref("e").digest);
  });
});

describe("settle, resolve and visibility (AC5, REQ-RUN-102, REQ-RUN-302, REQ-RUN-303)", () => {
  it("settles and resolves once, never re-dispatches a settled effect, and shows unknown until the settle commits", async () => {
    const r = await gateRig();
    let release: () => void = () => undefined;
    const gate0 = r.gate();
    const slow = {
      ...r.writer,
      run: r.writer.run,
      fence: r.writer.fence,
      lease: r.writer.lease,
      get head() {
        return r.writer.head;
      },
      append: async (g: readonly EventDraft[], o?: never) =>
        g.some((d) => d.kind === SETTLED)
          ? new Promise<void>((resolve) => (release = resolve)).then(() => r.writer.append(g, o))
          : r.writer.append(g, o),
    };
    const gate = r.gate({}, { writer: slow as never });
    const t = value(await gate.begin(proposal(spec()), r.context));
    const p = value(await gate.dispatch(t));
    expect(value(await gate.view(1)).state).toBe("dispatched");
    let seen: EffectView | undefined;
    const settling = gate.settle(p.effect, ok()).then((x) => (seen = value(x)));
    await turns();
    // Durable before visible: neither the caller, the gate's view nor a ledger subscriber has the outcome.
    expect([
      seen,
      value(await gate.view(1)).outcome.kind,
      (await r.events([SETTLED])).length,
    ]).toEqual([undefined, "unknown", 0]);
    release();
    await settling;
    expect([seen?.state, seen?.outcome.kind, (await r.events([SETTLED])).length]).toEqual([
      "settled",
      "ok",
      1,
    ]);
    expect([
      code(await gate.settle(1, ok())),
      code(await gate.dispatch(t)),
      code(await gate.resolve(1, { resolution: "applied", by: "probe" })),
    ]).toEqual(["effect_settled", "effect_settled", "effect_not_unknown"]);
    // A settled unknown is resolved once.
    const u = value(await gate0.begin(proposal(spec(), cref("b")), r.context));
    value(await gate0.dispatch(u));
    expect(
      value(
        await gate0.settle(u.effect.ordinal, {
          kind: "unknown",
          tool: "acme-send",
          reason: "stop_unacknowledged",
        } as EffectOutcome),
      ).state,
    ).toBe("settled_unknown");
    expect(
      value(await gate0.resolve(u.effect.ordinal, { resolution: "unresolved", by: "run_close" }))
        .state,
    ).toBe("unresolved");
    expect(
      code(await gate0.resolve(u.effect.ordinal, { resolution: "applied", by: "probe" })),
    ).toBe("effect_not_unknown");
  });

  it("refuses outcomes that do not fit the effect: another tool, a deny, an abandon after a marker, an outcome before one", async () => {
    const r = await gateRig();
    const gate = r.gate();
    const t = value(await gate.begin(proposal(spec()), r.context));
    expect([
      code(await gate.settle(1, ok("other"))),
      code(await gate.settle(1, { kind: "denied", tool: "acme-send" } as EffectOutcome)),
      code(await gate.settle(1, ok())),
      code(await gate.settle(9, ok())),
    ]).toEqual(["outcome_invalid", "outcome_invalid", "effect_not_dispatched", "effect_unknown"]);
    value(await gate.dispatch(t));
    expect([
      code(
        await gate.settle(1, {
          kind: "abandoned",
          tool: "acme-send",
          reason: "cancelled",
        } as EffectOutcome),
      ),
      code(await gate.dispatch(t)),
    ]).toEqual(["outcome_invalid", "attempt_in_flight"]);
  });
});

describe("default resume crosses no unresolved effect (AC5a, REQ-POS-505 against REQ-RUN-315's surface default)", () => {
  it("folds an effect cut off after its marker to unknown, writes no marker and runs nothing for it", async () => {
    const r = await gateRig();
    const before = r.gate();
    const t = value(await before.begin(proposal(spec()), r.context));
    value(await before.dispatch(t));
    const permitted = value(await before.begin(proposal(spec(), cref("b")), r.context));
    // The process dies here; another takes the run over.
    const w2 = await r.takeOver(2);
    const after = r.gate({}, { lease: w2.lease }, w2);
    const v = value(await after.view(1));
    expect([v.state, v.outcome.kind, v.attempts]).toEqual(["in_doubt", "unknown", 1]);
    expect([code(await after.dispatch(t)), code(await after.dispatch(permitted))]).toEqual([
      "effect_in_doubt",
      "recovery_required",
    ]);
    expect((await r.events([DISPATCHED])).length).toBe(1);
    // The run continues: a new call is a new effect, with a new ordinal.
    let ran = 0;
    const next = value(
      await after.run(
        proposal(spec(), cref("c")),
        { ...r.context, run: w2.run },
        async () => ((ran += 1), ok()),
      ),
    );
    expect([next.effect.ordinal, ran, value(await after.view(1)).state]).toEqual([
      3,
      1,
      "in_doubt",
    ]);
    // Recovery's settle about the earlier writer's attempt is reconstructed.
    value(
      await after.settle(1, {
        kind: "unknown",
        tool: "acme-send",
        reason: "in_doubt",
      } as EffectOutcome),
    );
    expect(
      (await r.events([SETTLED])).map((e) => (e.payload as { mediation: string }).mediation),
    ).toEqual(["mediated", "reconstructed"]);
  });
});

describe("a lost lease stops the writer (AC6, AC11, REQ-RUN-332)", () => {
  it("aborts the attempt cooperatively then hard, stops superseded, writes no marker and appends nothing after (INJ-02k's branch)", async () => {
    const r = await gateRig();
    const gate = r.gate({ graceMs: 5 });
    const order: string[] = [];
    const running = gate.run(proposal(spec()), r.context, async (p) => {
      p.signal.addEventListener("abort", () => order.push("cooperative"));
      await new Promise<void>((resolve) =>
        p.kill.addEventListener("abort", () => (order.push("hard"), resolve())),
      );
      return { kind: "cancelled", tool: "acme-send", stop: "hard" } as EffectOutcome;
    });
    await turns();
    const queued = value(await gate.begin(proposal(spec(), cref("b")), r.context));
    await r.takeOver(2);
    await r.time.tick();
    const result = await running;
    expect([order, gate.stopped, code(result)]).toEqual([
      ["cooperative", "hard"],
      "superseded",
      "superseded",
    ]);
    expect([
      code(await gate.dispatch(queued)),
      code(await gate.begin(proposal(spec(), cref("c")), r.context)),
      code(await gate.settle(1, ok())),
    ]).toEqual(["superseded", "superseded", "superseded"]);
    expect(
      (
        await r.writer.tryAppend([
          {
            kind: SETTLED,
            schema: { id: "heniochos/effect-settled@1", digest: `sha256:${"0".repeat(64)}` },
            scope: { effect: 1 },
            payload: { correlationId: "e1", outcome: ok(), mediation: "mediated" },
          } as never,
        ])
      ).ok,
    ).toBe(false);
    expect([(await r.events([DISPATCHED])).length, (await r.events([SETTLED])).length]).toEqual([
      1, 0,
    ]);
  });
});

describe("re-check at dispatch of an approved call (AC8, REQ-POS-806)", () => {
  it("refuses a different digest, a schema-invalid input and a policy with no matching rule, each typed", async () => {
    const r = await gateRig({ verdict: "ask" });
    const gate = r.gate();
    // What stages A and B hand back for an approved call (T57, T58): an authorization bound to the effect and its digest.
    const approval = async (ordinal: number, args: ReturnType<typeof cref>) =>
      (
        (await r.decide.revalidate(
          {} as never,
          { effect: { run: r.writer.run, ordinal }, argsDigest: args.digest } as never,
          "dispatch",
        )) as { authorization: Authorization }
      ).authorization;
    const schema = {
      type: "object",
      required: ["to"],
      properties: { to: { type: "string" } },
      additionalProperties: false,
    };
    const t = value(await gate.begin(proposal(spec(), cref("a")), r.context));
    expect([t.verdict, value(await gate.view(1)).state]).toEqual(["ask", "pending_approval"]);
    const recheck = async (over: object = {}) => ({
      authorization: await approval(1, cref("a")),
      input: { value: { to: "a@example.test" }, digest: cref("a").digest, schema, ...over },
    });
    expect(code(await gate.dispatch(t))).toBe("recheck_required");
    expect(
      code(await gate.dispatch(t, { recheck: await recheck({ digest: cref("b").digest }) })),
    ).toBe("digest_mismatch");
    expect(code(await gate.dispatch(t, { recheck: await recheck({ value: { to: 7 } }) }))).toBe(
      "input_invalid",
    );
    expect(
      code(
        await gate.dispatch(t, {
          recheck: { ...(await recheck()), authorization: await approval(5, cref("a")) },
        }),
      ),
    ).toBe("authorization_mismatch");
    expect((await r.events([DISPATCHED])).length).toBe(0);
    const calls = r.decide.calls.revalidate;
    const permit = await gate.dispatch(t, { recheck: await recheck() });
    expect([permit.ok, r.decide.calls.revalidate - calls]).toEqual([true, 2]);
    // Another approved call, re-checked under a policy with no matching rule: denied, abandoned, never dispatched.
    const t2 = value(await gate.begin(proposal(spec(), cref("c")), r.context));
    const a2 = await approval(2, cref("c"));
    r.decide.policy = "none";
    expect(
      code(
        await gate.dispatch(t2, {
          recheck: {
            authorization: a2,
            input: { value: { to: "b@example.test" }, digest: cref("c").digest, schema },
          },
        }),
      ),
    ).toBe("recheck_denied");
    expect(value(await gate.view(2)).outcome).toEqual({
      kind: "abandoned",
      tool: "acme-send",
      reason: "recheck_denied",
    });
    expect((await r.events([DISPATCHED])).length).toBe(1);
  });
});

describe("the marker-transaction hook (AC9, SD-196)", () => {
  it("commits a fake stage-C record in the marker's group, and a refusal, a throw or a failed commit leaves neither", async () => {
    const stageC = (verdict: string) => [
      {
        kind: DECISION,
        schema: {
          id: "heniochos/t37-fixture/decision-recorded@1",
          digest: `sha256:${"1".repeat(64)}`,
        },
        payload: { verdict, by: "_t37.stage-c" },
      } as unknown as EventDraft,
    ];
    const armed = { point: -1 };
    const r = await gateRig({ fault: armed });
    const gate = r.gate();
    const t1 = value(await gate.begin(proposal(spec()), r.context));
    value(
      await gate.dispatch(t1, {
        hook: {
          stageC: async (m) => ({ ok: true, value: stageC(`use-${m.effect}-${m.attempt}`) }),
        },
      }),
    );
    expect((await r.groups())[1]).toEqual([DISPATCHED, DECISION]);
    const t2 = value(await gate.begin(proposal(spec(), cref("b")), r.context));
    const refused = await gate.dispatch(t2, {
      hook: {
        stageC: async () => ({
          ok: false,
          error: { kind: "refused", code: "binding_mismatch", reason: "stale" },
        }),
      },
    });
    const thrown = await gate.dispatch(t2, {
      hook: {
        stageC: async () => {
          throw new Error("stage C down");
        },
      },
    });
    const effects = await gate.dispatch(t2, {
      hook: {
        stageC: async () => ({
          ok: true,
          value: [{ kind: SETTLED, payload: {} } as unknown as EventDraft],
        }),
      },
    });
    expect([code(refused), code(thrown), code(effects)]).toEqual([
      "hook_refused",
      "hook_failed",
      "hook_draft_invalid",
    ]);
    // A store fault after the marker is staged and before stage C's record rolls back both.
    armed.point = 1;
    expect(
      code(
        await gate.dispatch(t2, {
          hook: { stageC: async () => ({ ok: true, value: stageC("use") }) },
        }),
      ),
    ).toBe("append_refused");
    armed.point = -1;
    expect([
      (await r.events([DISPATCHED])).length,
      (await r.events([DECISION])).filter((e) => e.scope.effect === 2).length,
    ]).toEqual([1, 1]);
    expect(value(await gate.view(2)).state).toBe("permitted");
  });
});
