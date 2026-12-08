import "./no-network.js";
// T94n.2a deliverable 4 (ADR-340; rulings 1, 2, 4 and 5 for T94n.2a; REQ-DX-110's part, REQ-KRN-415 bound): the
// resume binding's `proposed` member, through `proposedCalls` beside `completedUsage`, over T94n.1's kill support
// (`recovery-support`, unchanged). Each resume is a fresh composition over the same SQLite store and the fixture
// backend with its loopback broker hop (`backend({ brokerHop: true })`).
// - The crash (a kept turn): step 1 dispatches a granted CHECK, so its placement's probe is recorded; step 2
//   finishes with one `shell` CHECK, and the holder is killed before the second group holding an intent (the
//   restored call's decide group), its lease left to lapse. The resume restores the call and `tool-loop`
//   dispatches it once, through the gate with its load, mint and revoke on the restarted broker.
// - The recorded host stop (a closed turn): the same steps, step 2's close held while the run is stopped
//   `host_shutdown`, then appended. The resume's batch answers the call, settled `abandoned` and never dispatched.
// - The mid-batch crash (T94n.7a, ADR-358): one step's two calls, the holder killed at call 2's intent after
//   call 1's settle. Call 1's intent names its id at revision 2, so the binding answers it, and the resume
//   restores call 2 alone and dispatches it once.
// - Ruling 5's direct case of the helper's fail-closed paths, and T94n.7a's cases of the ids it reads.
// No resume is stopped or killed. Fake credentials only.
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import type { ContentResult, EventDraft } from "@heniochos/contracts/run";
import type { ComposedRun } from "@heniochos/sdk";
import { steppedClock } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { proposedCalls } from "../src/defaults/run-takeover.js";
import { CHECK, type Composed, KEY, PLACEMENT, bodyTurns, ofKind } from "./composed-support.js";
import { crashedAt, evictedAfter, holding, resumedBy, writersWith } from "./recovery-support.js";
import { CLEAN, SHELL_DESCRIPTION, canaryForms, kekOf, scanWorld } from "./scan-support.js";

const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CHECK] } });
const STEPS = [[shell("toolu_1")], [shell("toolu_2")]];
/** The resuming store's clock, past the lapsed lease's expiry. */
const LAPSED = steppedClock(Date.UTC(2026, 0, 1, 12), 1000);
const ANSWERS = ["effects.effect.intended", "tools.call.rejected"];
const effectOf = (e: { scope?: unknown }) => (e.scope as { effect?: number } | undefined)?.effect;
/** The second group holding an intent: the restored call's decide group, or a batch's second call's. */
const secondIntent = () => {
  let n = 0;
  return (g: readonly EventDraft[]) => holding("effects.effect.intended")(g) && (n += 1) === 2;
};
/**
 * The record before the takeover, and the resume's from its takeover to its first model request: what the
 * restore did, before the run's later steps and its completion gate's own command.
 */
const split = (events: readonly EventEnvelope[]) => {
  const at = events.findIndex((e) => e.kind === "ledger.run.resumed");
  const after = events.slice(at);
  return [
    events.slice(0, at),
    after.slice(
      0,
      after.findIndex((e) => e.kind === "model.call.requested"),
    ),
    after,
  ] as const;
};
/** Effect `n`'s records, with the exec placement's load, mint and revoke, in order. */
const dispatchOf = (events: readonly EventEnvelope[], n: number | undefined) =>
  events
    .filter(
      (x) =>
        (n !== undefined && effectOf(x) === n) ||
        ((x.payload as { placement?: string }).placement === PLACEMENT &&
          /^(egress\.policy\.loaded|secrets\.placement\.(minted|revoked))$/u.test(x.kind)),
    )
    .map((x) => x.kind);
const dispatched = (events: readonly EventEnvelope[]) =>
  ofKind(events, "effects.effect.dispatched").length;
const completed = (exit: unknown) =>
  expect((exit as { outcome?: object }).outcome).toMatchObject({ kind: "completed" });
/** An artifact's bytes through the composition's store, as text. */
async function contentOf(k: Composed, ref: unknown): Promise<string> {
  const store = k.c.store();
  const r = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
  return r?.state === "ok" ? new TextDecoder().decode(r.bytes) : "";
}
/** The record before the takeover ends at a close of `proposed` calls, with no answer after it. */
function endsAtClose(before: readonly EventEnvelope[], proposed: number) {
  const close = ofKind(before, "ledger.step.closed").at(-1) as EventEnvelope;
  expect(close.payload).toMatchObject({ proposed });
  expect(before.filter((e) => e.seq > close.seq && ANSWERS.includes(e.kind))).toEqual([]);
}

describe("the composed binding of a resumed run's proposed calls (deliverable 4; AC4)", () => {
  it("the crash in the window: the kept turn's restored call is dispatched once through the gate, with its load, mint and revoke, and the first request carries its result", async () => {
    const s = await crashedAt("restored-crash", 91, STEPS, secondIntent(), {
      lapse: true,
      backend: { brokerHop: true },
    });
    const r = await resumedBy(s, [], { clock: LAPSED });
    completed(r.exit);
    const [before, after] = split(r.events);
    endsAtClose(before, 1);
    expect(ofKind(before, "ledger.turn.closed")).toEqual([]);
    // The resumed first request carries the restored call followed by its result, on its id.
    expect(bodyTurns(r.k, 0).slice(-2)).toEqual([
      { role: "assistant", blocks: ["use toolu_2 shell"] },
      { role: "user", blocks: [expect.stringMatching(/^result toolu_2: /u)] },
    ]);
    expect(after[0]?.payload).toMatchObject({ reason: "lease_expired" });
    const intent = ofKind(after, "effects.effect.intended")[0];
    expect(dispatchOf(after, effectOf(intent ?? {}))).toEqual([
      "effects.effect.intended",
      "authority.decision.recorded",
      "effects.effect.dispatched",
      "egress.policy.loaded",
      "secrets.placement.minted",
      "effects.effect.settled",
      "secrets.placement.revoked",
    ]);
    // Its intent carries the stored call's arguments.
    expect(JSON.parse(await contentOf(r.k, (intent?.payload as { args?: unknown }).args))).toEqual(
      shell("toolu_2").input,
    );
    expect([dispatched(before), dispatched(after)]).toEqual([1, 1]);
  });

  it("the recorded host stop in the window: the closed turn's restored call is settled abandoned, never dispatched, and the first request carries its typed answer", async () => {
    const run: { current?: ComposedRun } = {};
    let closes = 0;
    const s = await evictedAfter("restored-host-stop", 92, STEPS, {
      backend: { brokerHop: true },
      // Step 2's close is held while the run is stopped, then appended.
      edit: (q, d) => [
        q,
        writersWith(d, (g) => {
          const close = g.find((x) => x.kind === "ledger.step.closed");
          if (close && Number((close.payload as { proposed?: number }).proposed) > 0) {
            closes += 1;
            if (closes === 2) {
              run.current?.handle.stop("host_shutdown");
            }
          }
          return "append";
        }),
      ],
      started: (x) => (run.current = x),
    });
    expect(s.exit).toMatchObject({ kind: "suspended", stop: "host_shutdown" });
    const r = await resumedBy(s, []);
    completed(r.exit);
    const [before, after] = split(r.events);
    endsAtClose(before, 1);
    expect(ofKind(before, "ledger.turn.closed").at(-1)?.payload).toMatchObject({
      outcome: { kind: "suspended" },
    });
    // The resumed first request carries the call followed by its typed answer, with nothing between.
    expect(bodyTurns(r.k, 0).slice(-2)).toEqual([
      { role: "assistant", blocks: ["use toolu_2 shell"] },
      { role: "user", blocks: [expect.stringMatching(/^result toolu_2 error: .*cancelled/u)] },
    ]);
    const intent = ofKind(after, "effects.effect.intended")[0];
    expect(dispatchOf(after, effectOf(intent ?? {}))).toEqual([
      "effects.effect.intended",
      "authority.decision.recorded",
      "effects.effect.settled",
    ]);
    expect(ofKind(after, "effects.effect.settled")[0]?.payload).toMatchObject({
      outcome: { kind: "abandoned" },
    });
    expect([dispatched(before), dispatched(after)]).toEqual([1, 0]);
  });

  it("an answer after the close: call 1's intent names it, so call 2 alone is restored and dispatched once, call 1 ran once, and the run is driven on", async () => {
    const s = await crashedAt(
      "restored-interim",
      93,
      [[shell("toolu_1"), shell("toolu_2")]],
      secondIntent(),
      {
        lapse: true,
        backend: { brokerHop: true },
      },
    );
    const r = await resumedBy(s, [], { clock: LAPSED });
    completed(r.exit);
    const [before, after, all] = split(r.events);
    expect(ofKind(before, "effects.effect.settled")).toHaveLength(1);
    expect([dispatched(before), dispatched(after)]).toEqual([1, 1]);
    const named = (e: EventEnvelope) =>
      (e.payload as { surface?: { toolCallId?: string } }).surface?.toolCallId;
    // The one answer the restore writes: call 2's intent at revision 2, settled once.
    const answers = after.filter((e) => ANSWERS.includes(e.kind));
    expect(answers.map((e) => [e.kind, (e.schema as { id: string }).id, named(e)])).toEqual([
      ["effects.effect.intended", "heniochos/effect-intended@2", "toolu_2"],
    ]);
    const settled = ofKind(after, "effects.effect.settled");
    expect(settled.filter((e) => effectOf(e) === effectOf(answers[0] ?? {}))).toHaveLength(1);
    // Nothing after the takeover names call 1 or its effect.
    const one = effectOf(
      ofKind(before, "effects.effect.intended").find((e) => named(e) === "toolu_1") ?? {},
    );
    expect([one, all.filter((e) => effectOf(e) === one)]).toEqual([expect.any(Number), []]);
    expect(ofKind(all, "effects.effect.intended").filter((e) => named(e) === "toolu_1")).toEqual(
      [],
    );
    // The resumed first request carries both calls, each followed by its result on its id.
    expect(bodyTurns(r.k, 0).slice(-2)).toEqual([
      { role: "assistant", blocks: ["use toolu_1 shell", "use toolu_2 shell"] },
      {
        role: "user",
        blocks: [
          expect.stringMatching(/^result toolu_1: /u),
          expect.stringMatching(/^result toolu_2: /u),
        ],
      },
    ]);
    expect(
      ofKind(all, "ledger.run.suspended").map(
        (e) => (e.payload as { driverStop?: string }).driverStop,
      ),
    ).toEqual(["crashed"]);
    expect(r.k.bodies.length).toBeGreaterThan(0);
    const canaries = canaryForms({ text: [KEY], keys: kekOf(r.k.w.home) });
    expect(
      scanWorld(r.k.w.home, canaries, { principal: "principal-1", description: SHELL_DESCRIPTION }),
    ).toMatchObject(CLEAN);
  });
});

describe("the helper's fail-closed paths (ruling 5 for T94n.2a, point 2)", () => {
  const run = { scope: {}, run: "run-1" } as unknown as RunRef;
  const completion = {
    seq: 7,
    stream: { kind: "run", ref: run },
    payload: { response: { digest: "stored" } },
  } as unknown as EventEnvelope;
  const RESPONSE = {
    v: "heniochos/model/response@1",
    role: "assistant",
    content: [
      { type: "text", text: "checking" },
      { type: "tool_call", call: "toolu_1", name: "shell", argumentsJson: '{"argv":["/x"]}' },
    ],
  };
  const stored = (body: unknown) =>
    ({
      state: "ok",
      bytes: new TextEncoder().encode(JSON.stringify(body)),
      mediaType: "application/json",
      losses: [],
    }) as ContentResult;
  /** A reader whose lineage after the completion holds `answers`, and whose content is `content`. */
  const reader = (content: ContentResult, answers: readonly string[] = []) => ({
    async *events() {
      for (const kind of answers) {
        yield { kind } as EventEnvelope;
      }
    },
    content: async () => content,
  });

  it("answers the stored calls in order, `parsed` rebuilt, with an empty answered set; and nothing once an answer whose id cannot be read follows (a record with no body)", async () => {
    expect(await proposedCalls(reader(stored(RESPONSE)), completion)).toEqual({
      calls: [
        {
          type: "tool_call",
          call: "toolu_1",
          name: "shell",
          argumentsJson: '{"argv":["/x"]}',
          parsed: { argv: ["/x"] },
        },
      ],
      answered: [],
    });
    expect(
      await proposedCalls(reader(stored(RESPONSE), ["tools.call.rejected"]), completion),
    ).toBeUndefined();
  });

  it.each([
    ["a response the store cannot read", { state: "erased", scope: {}, by: {} } as ContentResult],
    ["a stored response of another form", stored({ ...RESPONSE, role: "user" })],
    [
      "a part that is not a tool call where the form requires one",
      stored({ ...RESPONSE, content: [{ type: "tool_call", call: "toolu_1", name: "shell" }] }),
    ],
  ])("%s throws, and nothing is handed", async (_, content) => {
    await expect(proposedCalls(reader(content), completion)).rejects.toThrow(RangeError);
  });

  // T94n.7a (ADR-358): the ids the answers name, over a completion proposing two calls and a reader whose
  // content is per reference: the response, and each rejection's stored raw call.
  const call = (id: string) => ({
    type: "tool_call",
    call: id,
    name: "shell",
    argumentsJson: "{}",
  });
  const contents: Record<string, ContentResult> = {
    stored: stored({ ...RESPONSE, content: [call("toolu_1"), call("toolu_2")] }),
    first: stored({ call: "toolu_1", name: "shell", arguments: "{}" }),
    nested: stored({ call: "toolu_2", name: "read", arguments: "{}", parent: "toolu_1" }),
    outside: stored({ call: "toolu_9", name: "shell", arguments: "{}" }),
    erased: { state: "erased", scope: {}, by: {} } as ContentResult,
  };
  const intent = (payload: object, at = 2) =>
    ({
      kind: "effects.effect.intended",
      schema: { id: `heniochos/effect-intended@${String(at)}` },
      payload: { correlationId: "e1", ...payload },
    }) as unknown as EventEnvelope;
  const rejection = (digest: string) =>
    ({ kind: "tools.call.rejected", payload: { call: { digest } } }) as unknown as EventEnvelope;
  const names = (id: string) => intent({ surface: { toolCallId: id } });
  const answering = async (answers: readonly EventEnvelope[]) =>
    (
      await proposedCalls(
        {
          async *events() {
            yield* answers;
          },
          content: async (ref: unknown) => contents[(ref as { digest: string }).digest] as never,
        },
        completion,
      )
    )?.answered;

  it.each([
    ["a revision-2 intent naming the first call", [names("toolu_1")], ["toolu_1"]],
    ["a rejection whose stored call names it", [rejection("first")], ["toolu_1"]],
    ["an intent naming the second call, which it answers alone", [names("toolu_2")], ["toolu_2"]],
    [
      "a tool-initiated call's intent, passed by",
      [intent({ parent: 1 }), names("toolu_1")],
      ["toolu_1"],
    ],
    [
      "a tool-initiated call's rejection, passed by",
      [names("toolu_1"), rejection("nested")],
      ["toolu_1"],
    ],
    [
      "a rejection naming no call of the completion, passed by",
      [rejection("outside"), names("toolu_1")],
      ["toolu_1"],
    ],
    [
      "a repeated id, passed as found",
      [names("toolu_1"), rejection("first")],
      ["toolu_1", "toolu_1"],
    ],
    ["a revision-1 top-level intent", [names("toolu_1"), intent({}, 1)], undefined],
    ["an intent with neither surface nor parent", [intent({}), names("toolu_1")], undefined],
    ["a rejection whose stored call is not ok", [names("toolu_1"), rejection("erased")], undefined],
    ["answers that leave no id", [intent({ parent: 1 }), rejection("outside")], undefined],
  ])("%s", async (_, answers, answered) => {
    expect(await answering(answers)).toEqual(answered);
  });
});
