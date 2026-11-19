// T41 AC1–AC8 at the fixture layer, on the memory and SQLite stores: the resumer's ordered procedure,
// its six refusals (each appending nothing), the resumed record, the pinned code check and the newer
// stamp, the replay journal, the crash-loop park and its unpark and cancel, the reconstructed model
// call through the injected builder, and approvals, permits and deadlines at resume. Synthetic values only.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type EventEnvelope, check, digest } from "@heniochos/contracts";
import { RESUME_REFUSALS, RESUME_STEPS } from "@heniochos/contracts/run";
import {
  EFFECTS_PROJECTION,
  RESUME_SCHEMAS,
  type ResumeOutcome,
  type ResumeStep,
  checkCode,
  inactivity,
} from "@heniochos/effects/replay";
import { afterAll, describe, expect, it } from "vitest";
import { cref } from "./fixtures/gate.fixture.js";
import { revalidator } from "./fixtures/recovery.fixture.js";
import {
  CODE,
  OPERATOR,
  PLAN,
  PRINCIPAL,
  PRODUCERS,
  type ResumeRig,
  STAMPED,
  STRATEGY,
  type StoreKind,
  cancelledTerminal,
  cleanup,
  completedCall,
  completedTerminal,
  effect,
  requestedCall,
  resumeRig,
} from "./fixtures/resume.fixture.js";

afterAll(cleanup);
const STORES: readonly StoreKind[] = ["memory", "sqlite"];
const schema = (path: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/${path}`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
type Resumed = Extract<ResumeOutcome, { resumed: unknown }>;
const value = <T>(r: { ok: boolean; value?: T; error?: { code: string; path?: unknown } }): T => {
  if (!r.ok) {
    throw new Error(`refused: ${r.error?.code} ${JSON.stringify(r.error?.path)}`);
  }
  return r.value as T;
};
const resumed = (o: ResumeOutcome): Resumed => {
  if (!("resumed" in o)) {
    throw new Error(`not resumed: ${JSON.stringify(o)}`);
  }
  return o;
};
const payloadOf = <T>(e: EventEnvelope | undefined) => e?.payload as T;
const after = async (r: ResumeRig, seq: number) => (await r.events()).filter((e) => e.seq > seq);

describe("the ordered procedure (AC1, REQ-RUN-400)", () => {
  for (const kind of STORES) {
    it(`performs the steps in order, appending nothing before the takeover, and shows no resumed state before it (${kind})`, async () => {
      const r = await resumeRig(kind);
      await effect(r, "Ik", { dispatch: true });
      await effect(r, "In");
      await r.writer.append([requestedCall(1)]);
      const pre = await r.head();
      const seen: [ResumeStep, number, string][] = [];
      const view = async () => {
        let rows: unknown;
        for (const e of await r.events()) {
          rows = EFFECTS_PROJECTION.apply(e, rows as never) ?? rows;
        }
        return JSON.stringify(rows);
      };
      const before = await view();
      const out = resumed(
        value(
          await r
            .resumer(2)
            .resume(
              r.run,
              r.options({ trace: async (s) => void seen.push([s, await r.head(), await view()]) }),
            ),
        ),
      );
      expect(seen.map(([s]) => s)).toEqual([...RESUME_STEPS]);
      expect(out.resumed.steps).toEqual([...RESUME_STEPS]);
      // Read, admit and the takeover's own start see the store as it was: no projection shows resumed state.
      for (const [s, head, rows] of seen.slice(0, 3)) {
        expect([s, head, rows]).toEqual([s, pre, before]);
      }
      const first = (await after(r, pre))[0];
      expect(first?.kind).toBe("ledger.run.resumed");
      expect(
        (await after(r, pre)).filter((e) => e.commit === first?.commit).map((e) => e.kind),
      ).toEqual(["ledger.run.resumed"]);
      // After the handoff: the in-doubt keyed effect re-executed and settled, the permit dispatched as attempt 1, the call closed.
      expect(out.resumed.effects.effects.map((x) => [x.effect, x.found, x.state])).toEqual([
        [1, "in_doubt", "settled"],
        [2, "permitted", "settled"],
      ]);
      expect(out.resumed.modelCalls).toEqual([{ call: 1, attempt: 1, resend: "retry_policy" }]);
      await out.lease.release();
    });
  }

  it("uses a snapshot only when its format, fold implementation, anchor and state digest all check, and records the one it used", async () => {
    const r = await resumeRig();
    for (let i = 0; i < 3; i += 1) {
      await effect(r, "O", { settle: true });
    }
    const intents = (await r.events()).filter((e) => e.kind === "effects.effect.intended");
    const anchor = intents[1] as EventEnvelope;
    const fold = {
      declaration: {
        id: "P-count",
        schemaVersion: 1,
        sources: ["effects.effect.intended"],
        ephemeral: false,
        drops: [],
        maxLagMs: "synchronous",
        rows: "per-run",
        update: "on-demand",
      },
      apply: (_e: unknown, cur: number | undefined) => (cur ?? 0) + 1,
      format: "heniochos/replay-fold@1",
      implDigest: `sha256:${"a".repeat(64)}`,
    } as never;
    const good = {
      seq: anchor.seq,
      anchorHash: anchor.hash,
      format: "heniochos/replay-fold@1",
      foldImpl: `sha256:${"a".repeat(64)}`,
      state: 2,
      stateDigest: (digest(2) as { value: string }).value,
    } as const;
    const bad = [
      { ...good, anchorHash: `sha256:${"b".repeat(64)}` },
      { ...good, foldImpl: `sha256:${"c".repeat(64)}` },
      { ...good, stateDigest: `sha256:${"d".repeat(64)}` },
      { ...good, format: "heniochos/replay-fold@2" },
    ];
    let pid = 2;
    for (const snapshot of bad) {
      const out = resumed(
        value(
          await r
            .resumer(pid, {}, { maxResumesWithoutProgress: 9 })
            .resume(r.run, r.options({ fold, snapshot: snapshot as never })),
        ),
      );
      expect([out.resumed.facts.snapshot, out.state]).toEqual([undefined, 3]);
      pid += 1;
    }
    const used = resumed(
      value(
        await r
          .resumer(pid, {}, { maxResumesWithoutProgress: 9 })
          .resume(r.run, r.options({ fold, snapshot: good as never })),
      ),
    );
    expect([used.resumed.facts.snapshot, used.state]).toEqual([
      { seq: anchor.seq, digest: good.stateDigest },
      3,
    ]);
    const record = (await r.events(["ledger.run.resumed"])).at(-1);
    expect(payloadOf<{ resume: unknown }>(record).resume).toEqual(used.resumed.facts);
    expect(check(schema("ledger/run-resumed.1.json"), record?.payload).ok).toBe(true);
  });
});

describe("the refusals and the resumed record (AC2, AC3, REQ-RUN-401, -402, -404, REQ-POS-817)", () => {
  for (const kind of STORES) {
    it(`produces each ResumeRefusal from its own fixture and leaves the store head unchanged (${kind})`, async () => {
      const codes: string[] = [];
      const refuse = async (
        r: ResumeRig,
        run: () => Promise<{ ok: boolean; value?: ResumeOutcome }>,
      ) => {
        const head = await r.head();
        const out = value(await run()) as ResumeOutcome;
        if (!("refused" in out)) {
          throw new Error("not refused");
        }
        expect([out.refused.code, await r.head()]).toEqual([out.refused.code, head]);
        codes.push(out.refused.code);
        return out.refused;
      };
      // closed
      const closed = await resumeRig(kind);
      value(await closed.gate.close([completedTerminal()]));
      const terminal = (await closed.events()).at(-1) as EventEnvelope;
      expect(
        await refuse(closed, () => closed.resumer(2).resume(closed.run, closed.options())),
      ).toEqual({ code: "closed", terminal: { seq: terminal.seq, hash: terminal.hash } });
      // held: the holder (pid 1) is alive and its lease unexpired
      const held = await resumeRig(kind);
      expect(
        await refuse(held, () => held.resumer(1).resume(held.run, held.options())),
      ).toMatchObject({ code: "held", holder: { pid: 1 } });
      // parked: five resumes with no progress fact
      const parked = await resumeRig(kind);
      for (let pid = 2; pid <= 6; pid += 1) {
        value(await parked.resumer(pid).resume(parked.run, parked.options()));
      }
      expect(
        await refuse(parked, () => parked.resumer(7).resume(parked.run, parked.options())),
      ).toMatchObject({ code: "parked", resumesWithoutProgress: 5 });
      // schema_version_unsupported: a newer writer stamped an event at version 2
      const stamped = await resumeRig(kind, {
        extensions: [STAMPED([1, 2])],
        producers: [...PRODUCERS, { part: "_t41" }],
      });
      await stamped.writer.append([
        {
          kind: "_t41.fixture.stamped",
          schema: { id: "heniochos/t41-fixture/stamped@2", digest: `sha256:${"5".repeat(64)}` },
          payload: { n: 1 },
        } as never,
      ]);
      const { loadKindRegistry, decodeEvent, SPEC_VERSIONS } = await import("@heniochos/ledger");
      const { resumeTable } = await import("./fixtures/resume.fixture.js");
      const older = loadKindRegistry({ table: resumeTable(), extensions: [STAMPED([1])] });
      expect(
        await refuse(stamped, () =>
          stamped
            .resumer(2, {
              versions: { supported: SPEC_VERSIONS, decode: (e) => decodeEvent(e, older) },
            })
            .resume(stamped.run, stamped.options()),
        ),
      ).toEqual({
        code: "schema_version_unsupported",
        recorded: "heniochos/t41-fixture/stamped@2",
        supported: [...SPEC_VERSIONS],
      });
      // resume_code_mismatch: a changed plan digest, then a changed strategy binding
      const code = await resumeRig(kind);
      const other = { ...CODE, planDigest: `sha256:${"9".repeat(64)}` };
      expect(
        await refuse(code, () =>
          code.resumer(2).resume(code.run, code.options({ code: other as never })),
        ),
      ).toEqual({ code: "resume_code_mismatch", recorded: CODE, running: other });
      expect(
        await refuse(code, () =>
          code.resumer(2).resume(
            code.run,
            code.options({
              code: { ...CODE, strategy: { ...STRATEGY, version: "1.1.0" } } as never,
            }),
          ),
        ),
      ).toMatchObject({ code: "resume_code_mismatch" });
      // history_unavailable: a store copy whose prefix through position 3 is pruned, with no base snapshot
      const pruned = await resumeRig(kind);
      const l = pruned.ledger(2);
      const reader = {
        ...l.reader,
        events: (run: never, o: { after?: number } = {}) =>
          l.reader.events(run, { ...o, after: Math.max(o.after ?? 0, 3) as never }),
      };
      expect(
        await refuse(pruned, () =>
          pruned
            .resumer(2, { ledger: { reader, acquire: l.acquire.bind(l) } as never })
            .resume(pruned.run, pruned.options()),
        ),
      ).toEqual({ code: "history_unavailable", earliestAvailable: 4 });
      expect([...new Set(codes)].sort()).toEqual([...RESUME_REFUSALS].sort());
    });
  }

  it("onRefusal 'close' takes the fence and ends the run refused with the code; the resumed record states the mismatch", async () => {
    const r = await resumeRig();
    await effect(r, "X");
    const pre = await r.head();
    const other = { ...CODE, planDigest: `sha256:${"9".repeat(64)}` };
    const out = value(
      await r.resumer(2).resume(r.run, r.options({ code: other as never, onRefusal: "close" })),
    );
    expect(
      "closed" in out && [out.closed.refusal.code, out.closed.effects.map((v) => v.state)],
    ).toEqual(["resume_code_mismatch", ["abandoned"]]);
    const added = await after(r, pre);
    expect(added.map((e) => e.kind)).toEqual([
      "ledger.run.resumed",
      "effects.effect.settled",
      "ledger.run.refused",
    ]);
    expect([
      payloadOf<{ resume: { code: { result: string } } }>(added[0]).resume.code.result,
      payloadOf(added[2]),
    ]).toEqual([
      "mismatch",
      { kind: "refused", by: "kernel", reason: "resume_code_mismatch", cause: "infrastructure" },
    ]);
    expect(r.log.calls).toEqual([]);
    expect(value(await r.resumer(3).resume(r.run, r.options()))).toMatchObject({
      refused: { code: "closed" },
    });
    // 'close' on a refusal that has no terminal outcome (held) leaves the run as it was.
    const live = await resumeRig();
    const head = await live.head();
    expect(
      value(await live.resumer(1).resume(live.run, live.options({ onRefusal: "close" }))),
    ).toMatchObject({ refused: { code: "held" } });
    expect(await live.head()).toBe(head);
  });

  it("pins a hand-rolled loop's code identity on its first resume and refuses another later; checkCode's table", async () => {
    const r = await resumeRig("memory", { plan: false });
    const mine = { codeIdentity: `sha256:${"1".repeat(64)}` } as never;
    const first = resumed(value(await r.resumer(2).resume(r.run, r.options({ code: mine }))));
    expect([first.resumed.facts.code.result, first.resumed.facts.resumesWithoutProgress]).toEqual([
      "recorded",
      1,
    ]);
    await first.lease.release();
    expect(
      resumed(value(await r.resumer(3).resume(r.run, r.options({ code: mine })))).resumed.facts.code
        .result,
    ).toBe("equal");
    expect(
      value(
        await r
          .resumer(4)
          .resume(
            r.run,
            r.options({ code: { codeIdentity: `sha256:${"2".repeat(64)}` } as never }),
          ),
      ),
    ).toMatchObject({ refused: { code: "resume_code_mismatch" } });
    expect([
      checkCode(CODE, CODE),
      checkCode(CODE, { planDigest: PLAN } as never),
      checkCode({}, CODE),
      checkCode(
        { participant: { package: "@acme/agent", version: "1.0.0" } } as never,
        { participant: { package: "@acme/agent", version: "1.0.1" } } as never,
      ),
      checkCode({}, { participant: { package: "@acme/agent", version: "1.0.0" } } as never),
    ]).toEqual(["equal", "mismatch", "mismatch", "mismatch", "recorded"]);
  });
});

describe("replay against the journal (AC4, REQ-RUN-114, REQ-POS-800, REQ-RUN-200)", () => {
  /** A recorded run of three settled effects, the tool name `acme-send` at ordinals 1 and 2; `patch` alters the copy's recorded intent at ordinal 2. */
  async function recorded(patch: { readonly tool?: string; readonly variant?: "Ik" } = {}) {
    const r = await resumeRig();
    await effect(r, "X", { settle: true });
    await effect(r, patch.variant ?? "X", { settle: true, tool: patch.tool ?? "acme-send" });
    await effect(r, "O", { settle: true, tool: "acme-lookup" });
    const out = resumed(value(await r.resumer(2).resume(r.run, r.options())));
    return { r, out };
  }
  const CODE_INTENTS = [
    { name: "acme-send", kind: "irreversible" },
    { name: "acme-send", kind: "irreversible" },
    { name: "acme-lookup", kind: "observe" },
  ] as const;

  it("serves every settled effect from the journal by its run-local ordinal, one name at two ordinals included, re-executing nothing", async () => {
    const { r, out } = await recorded();
    const answers = [];
    for (const intent of CODE_INTENTS) {
      answers.push(await out.journal.next(intent));
    }
    expect(
      answers.map((a) => ("served" in a ? [a.served.ordinal, a.served.outcome.kind] : a)),
    ).toEqual([
      [1, "ok"],
      [2, "ok"],
      [3, "ok"],
    ]);
    expect(
      out.journal.entries.map((e) => [e.ordinal, e.name, e.kind, e.view.state, e.view.attempts]),
    ).toEqual([
      [1, "acme-send", "irreversible", "settled", 1],
      [2, "acme-send", "irreversible", "settled", 1],
      [3, "acme-lookup", "observe", "settled", 1],
    ]);
    expect(await out.journal.next({ name: "acme-new", kind: "observe" })).toEqual({
      live: { ordinal: 4 },
    });
    expect(r.log.calls).toEqual([]);
  });

  for (const [what, patch] of [
    ["kind", { variant: "Ik" }],
    ["name", { tool: "acme-post" }],
  ] as const) {
    it(`stops with a typed nondeterminism error when the copy's recorded ${what} at an ordinal differs, re-executing nothing`, async () => {
      const { r, out } = await recorded(patch);
      expect("served" in (await out.journal.next(CODE_INTENTS[0]))).toBe(true);
      const stop = await out.journal.next(CODE_INTENTS[1]);
      expect(stop).toMatchObject({ nondeterminism: { ordinal: 2, produced: CODE_INTENTS[1] } });
      expect(await out.journal.next(CODE_INTENTS[2])).toEqual(stop);
      const last = (await r.events()).at(-1);
      expect([last?.kind, payloadOf<{ reason: string }>(last).reason, r.log.calls]).toEqual([
        "ledger.run.failed",
        "nondeterminism",
        [],
      ]);
    });
  }
});

describe("the crash-loop park (AC5, REQ-RUN-406)", () => {
  for (const kind of STORES) {
    it(`parks after five resumes without progress, never failing; skipped, refused, then moved on by an unpark or a cancel (${kind})`, async () => {
      const r = await resumeRig(kind);
      // A pending approval makes no progress at resume: the recovery table leaves it pending.
      await effect(r, "X", { verdict: "ask" });
      const counts: number[] = [];
      let out: ResumeOutcome | undefined;
      for (let pid = 2; pid <= 6; pid += 1) {
        // The count is durable before the attempt recovers anything: read back at the fence step.
        out = value(
          await r.resumer(pid).resume(
            r.run,
            r.options({
              trace: async (s) =>
                void (
                  s === "fence" &&
                  counts.push(
                    payloadOf<{ resume: { resumesWithoutProgress: number } }>(
                      (await r.events(["ledger.run.resumed"])).at(-1),
                    ).resume.resumesWithoutProgress,
                  )
                ),
            }),
          ),
        );
      }
      expect(counts).toEqual([1, 2, 3, 4, 5]);
      expect(out).toMatchObject({ parked: { resumesWithoutProgress: 5 } });
      const park = (await r.events(["ledger.run.parked"])).at(-1);
      expect([
        payloadOf(park),
        check(schema("ledger/run-parked.1.json"), park?.payload).ok,
      ]).toEqual([{ resumesWithoutProgress: 5, maxResumesWithoutProgress: 5 }, true]);
      expect(
        (await r.events()).some(
          (e) =>
            e.kind.startsWith("ledger.run.") &&
            ["failed", "refused", "cancelled", "completed"].some((t) => e.kind.endsWith(t)),
        ),
      ).toBe(false);
      const sweep = async (q?: { parked: boolean }) => {
        const out: string[] = [];
        for await (const s of r.resumer(7).suspended([r.run], q)) {
          out.push(s.run.run);
        }
        return out;
      };
      expect([await sweep(), await sweep({ parked: true })]).toEqual([[], [r.run.run]]);
      const head = await r.head();
      expect(value(await r.resumer(7).resume(r.run, r.options()))).toMatchObject({
        refused: { code: "parked", at: { seq: park?.seq } },
      });
      expect(await r.head()).toBe(head);
      // The recorded unpark moves it on: the unpark first in the takeover group, the count restarting.
      const by = OPERATOR;
      const unparked = resumed(
        value(
          await r.resumer(7).unpark(r.run, { by, operation: "op-1" }, r.options()),
        ) as ResumeOutcome,
      );
      const group = (await after(r, head)).filter((e, _i, all) => e.commit === all[0]?.commit);
      expect(group.map((e) => e.kind)).toEqual(["ledger.run.unparked", "ledger.run.resumed"]);
      expect([
        payloadOf(group[0]),
        unparked.resumed.facts.resumesWithoutProgress,
        unparked.resumed.unparked?.seq,
        check(schema("ledger/run-unparked.1.json"), group[0]?.payload).ok,
      ]).toEqual([{ by, operation: "op-1" }, 1, group[0]?.seq, true]);
      await unparked.lease.release();
      const again = await r.head();
      expect(
        value(await r.resumer(8).unpark(r.run, { by, operation: "op-1" }, r.options())),
      ).toEqual({ unparked: { seq: group[0]?.seq, hash: group[0]?.hash }, repeated: true });
      expect(
        await r.resumer(8).unpark(r.run, { by, operation: "op-2" }, r.options()),
      ).toMatchObject({ ok: false, error: { code: "not_parked" } });
      expect(await r.head()).toBe(again);
    });
  }

  it("refuses an unpark of a run that is not parked, resets the count on a progress fact, and a cancel closes a parked run", async () => {
    const r = await resumeRig();
    await effect(r, "X");
    expect(
      await r.resumer(2).unpark(r.run, { by: PRINCIPAL, operation: "op-9" }, r.options()),
    ).toMatchObject({ ok: false, error: { code: "not_parked" } });
    const one = resumed(value(await r.resumer(2).resume(r.run, r.options())));
    // A definite settle is a progress fact: the next resume counts from 1 again.
    await one.gate.settle(1, {
      kind: "abandoned",
      tool: "acme-send",
      reason: "cancelled",
    } as never);
    expect(
      resumed(value(await r.resumer(3).resume(r.run, r.options()))).resumed.facts
        .resumesWithoutProgress,
    ).toBe(1);
    const p = await resumeRig();
    await effect(p, "X", { verdict: "ask" });
    for (let pid = 2; pid <= 6; pid += 1) {
      value(await p.resumer(pid).resume(p.run, p.options()));
    }
    const cancelled = value(
      await p.resumer(7).cancel(p.run, [cancelledTerminal()], { code: CODE }),
    );
    expect(cancelled).toMatchObject({
      cancelled: [{ effect: { ordinal: 1 }, state: "abandoned" }],
    });
    expect([(await p.events()).at(-1)?.kind, p.log.calls]).toEqual(["ledger.run.cancelled", []]);
    expect(value(await p.resumer(8).resume(p.run, p.options()))).toMatchObject({
      refused: { code: "closed" },
    });
    expect(
      value(await p.resumer(8).cancel(p.run, [cancelledTerminal()], { code: CODE })),
    ).toMatchObject({ refused: { code: "closed" } });
  });
});

describe("model calls at resume (AC6, REQ-RUN-403, -318, REQ-ARCH-918)", () => {
  it("closes each cut-off call with a reconstructed failure before any new request, flags above-observe ceilings, and never re-sends them", async () => {
    const r = await resumeRig();
    await r.writer.append([requestedCall(1)]);
    await r.writer.append([requestedCall(2, 1, "irreversible")]);
    await r.writer.append([requestedCall(3, 1, "observe"), completedCall(3)]);
    const pre = await r.head();
    const out = resumed(value(await r.resumer(2).resume(r.run, r.options())));
    expect(out.resumed.modelCalls).toEqual([
      { call: 1, attempt: 1, resend: "retry_policy" },
      {
        call: 2,
        attempt: 1,
        effectCeiling: "irreversible",
        providerEffects: "may_have_run",
        resend: "never",
      },
    ]);
    expect(out.resumed.observations).toEqual([{ kind: "may_have_run", call: 2, attempt: 1 }]);
    // The participant's next request comes after both reconstructions.
    await out.writer.append([requestedCall(1, 2)]);
    const added = await after(r, pre);
    const failed = added.filter((e) => e.kind === "model.call.failed");
    expect(
      failed.map((e) => [
        payloadOf<{ call: number }>(e).call,
        payloadOf<{ reconstructed: unknown }>(e).reconstructed,
        payloadOf<{ error: { class: string } }>(e).error.class,
        payloadOf<{ providerEffects?: string }>(e).providerEffects,
        e.producer.part,
      ]),
    ).toEqual([
      [1, { reason: "driver_stop" }, "aborted", undefined, "model"],
      [2, { reason: "driver_stop" }, "aborted", "may_have_run", "model"],
    ]);
    for (const e of failed) {
      expect(check(schema("model/call-failed.1.json"), e.payload).ok).toBe(true);
    }
    expect(added.findIndex((e) => e.kind === "model.call.requested")).toBeGreaterThan(
      Math.max(...failed.map((e) => added.indexOf(e))),
    );
    // Model calls stay in the model family: no effects record names them.
    expect(added.filter((e) => e.kind.startsWith("effects.")).length).toBe(0);
  });

  it("writes the reconstruction only under model's producer: without it the ledger refuses the append (owner_mismatch)", async () => {
    const producers = PRODUCERS.filter((p) => p.part !== "model");
    const r = await resumeRig();
    await r.writer.append([requestedCall(1)]);
    const out = await r.resumer(2, { producers }).resume(r.run, r.options());
    expect(out).toMatchObject({
      ok: false,
      error: { code: "append_refused", path: ["model", "owner_mismatch"] },
    });
    expect((await r.events(["model.call.failed"])).length).toBe(0);
  });
});

describe("approvals, permits and deadlines at resume (AC8, REQ-RUN-307, -336, REQ-POS-603)", () => {
  it("default-denies an expired approval, keeps an unexpired one pending, and re-checks a permit before attempt 1 with no comparison evidence persisted", async () => {
    const r = await resumeRig();
    r.askMs = 1_000;
    await effect(r, "X", { verdict: "ask" });
    r.askMs = 10 * 60_000;
    await effect(r, "X", { verdict: "ask" });
    await effect(r, "In");
    r.time.advance(5_000);
    const pre = await r.head();
    const out = resumed(value(await r.resumer(2).resume(r.run, r.options())));
    expect(out.resumed.approvals).toEqual({
      pending: 1,
      expired: 1,
      revalidated: 1,
      invalidated: 0,
    });
    const views = out.journal.entries.map((e) => [
      e.ordinal,
      e.view.state,
      e.view.outcome.kind === "abandoned"
        ? (e.view.outcome as { reason: string }).reason
        : e.view.outcome.kind,
    ]);
    expect(views).toEqual([
      [1, "abandoned", "approval_expired"],
      [2, "pending_approval", "unknown"],
      [3, "settled", "ok"],
    ]);
    const added = await after(r, pre);
    expect(
      added
        .filter((e) => e.scope.effect === 3)
        .map((e) => [e.kind, payloadOf<{ attempt?: number }>(e).attempt]),
    ).toEqual([
      ["effects.effect.dispatched", 1],
      ["effects.effect.settled", 1],
    ]);
    // What a resume persists: the takeover, the fence's stop record and the effects' records; no authority record and no comparison evidence.
    expect([...new Set(added.map((e) => e.kind))].sort()).toEqual([
      "effects.effect.dispatched",
      "effects.effect.settled",
      "ledger.run.resumed",
      "sandbox.fence.applied",
    ]);
    expect(JSON.stringify(added.map((e) => e.payload))).not.toContain(cref("f").digest);
  });

  it("settles a permit presented with other arguments, or denied by current policy, abandoned with nothing dispatched", async () => {
    for (const how of ["digest", "policy"] as const) {
      const r = await resumeRig();
      await effect(r, "In");
      const base = r.options();
      const acts =
        how === "digest"
          ? {
              ...base.actions,
              propose: (s: never) =>
                ({
                  ...base.actions.propose(s),
                  args: cref("b"),
                  argsDigest: cref("b").digest,
                }) as never,
            }
          : base.actions;
      const resumer =
        how === "policy"
          ? r.resumer(2, {}, {}, { deps: { revalidator: revalidator("deny") } })
          : r.resumer(2);
      const out = resumed(value(await resumer.resume(r.run, r.options({ actions: acts }))));
      expect([
        how,
        out.resumed.approvals.invalidated,
        out.journal.entries[0]?.view.outcome,
        r.log.calls,
      ]).toEqual([how, 1, { kind: "abandoned", tool: "acme-send", reason: "recheck_denied" }, []]);
    }
  });

  it("compares each interrupted attempt's recorded deadline instant at resume; a heartbeat resets only the inactivity timeout", async () => {
    for (const late of [false, true]) {
      const r = await resumeRig();
      await effect(r, "X", { dispatch: true });
      const marker = (await r.events(["effects.effect.dispatched"]))[0];
      r.time.advance(late ? 61_000 : 1_000);
      const out = resumed(value(await r.resumer(2).resume(r.run, r.options())));
      expect(out.resumed.attempts).toEqual([
        {
          effect: 1,
          attempt: 1,
          deadline: payloadOf<{ deadline: string }>(marker).deadline,
          passed: late,
        },
      ]);
    }
    const r = await resumeRig();
    const deadline = new Date(r.time.clock.now() + 10_000).toISOString();
    const timer = inactivity(3_000, deadline, { clock: r.time.clock });
    const head = await r.head();
    const seen: (string | undefined)[] = [];
    for (let i = 0; i < 6; i += 1) {
      r.time.advance(2_000);
      timer.beat();
      seen.push(timer.expired());
    }
    expect([seen, await r.head()]).toEqual([
      [undefined, undefined, undefined, undefined, "deadline", "deadline"],
      head,
    ]);
    const idle = inactivity(3_000, new Date(r.time.clock.now() + 60_000).toISOString(), {
      clock: r.time.clock,
    });
    r.time.advance(3_000);
    expect(idle.expired()).toBe("inactive");
  });

  it("names the parked and terminal schemas it writes by their committed digests", () => {
    expect((digest(schema("ledger/run-parked.1.json")) as { value: string }).value).toBe(
      RESUME_SCHEMAS["ledger.run.parked"].digest,
    );
    expect((digest(schema("terminal-outcome.1.json")) as { value: string }).value).toBe(
      RESUME_SCHEMAS.terminal.digest,
    );
  });
});
