// T62 AC5 (REQ-ARCH-815; X2:438's g6): a store fixture holding approval records at a prior contract
// revision (a patched copy of a real record, as HOST-04k patches a store copy) is never cast to current
// authority. Stage A neither lists nor resolves the approval and answers `submission-refused`
// `unsupported-revision`; stages B and C answer `unsupported-revision` on continue and lookup, refuse a
// consumption pre-use with `unsupported-revision`, and refuse the dispatch hook, so no grant, issuance
// or marker follows. `currentRevision` judges only `authority`'s own kinds, by their exact schema.
import type { EventEnvelope } from "@heniochos/contracts";
import {
  AUTHORITY_EVENT_SCHEMAS,
  createApprovalContinuation,
  createApprovalStage,
  currentRevision,
} from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { DISPATCHED, STANDING_TTL, readEffect, world } from "./continuation-support.js";
import { RUN } from "./decide-support.js";
import { PRIOR_SCHEMA, patchedJournal, patchedReader } from "./mediator-support.js";
import {
  APPROVERS,
  ROUTE,
  STAGE_DEPS,
  askOf,
  commitment,
  op,
  rig,
  submission,
} from "./stage-support.js";

const UNSUPPORTED = { kind: "unsupported-revision", required: "heniochos/approval-continuation@4" };
const at = (kind: string, schema: object) => ({ kind, schema }) as unknown as EventEnvelope;

describe("currentRevision (AC5; REQ-ARCH-815)", () => {
  it("holds an authority kind to its committed schema exactly and leaves every other kind unjudged", () => {
    for (const [kind, s] of Object.entries(AUTHORITY_EVENT_SCHEMAS)) {
      expect([
        currentRevision(at(kind, s)),
        currentRevision(at(kind, PRIOR_SCHEMA)),
        currentRevision(at(kind, { ...s, digest: PRIOR_SCHEMA.digest })),
        currentRevision(at(kind, {})),
      ]).toEqual([true, false, false, false]);
    }
    expect([
      currentRevision(at("effects.effect.intended", PRIOR_SCHEMA)),
      currentRevision(at("constructor", PRIOR_SCHEMA)),
    ]).toEqual([true, true]);
  });
});

describe("stage A over a prior-revision approval (AC5; REQ-ARCH-815)", () => {
  it("neither lists nor resolves it: answer is submission-refused unsupported-revision and nothing is recorded", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    const { reader: _r, ...deps } = STAGE_DEPS(r);
    const s = createApprovalStage({ ...deps, reader: patchedReader(r.ledger, d.approval) });
    if (!s.ok) {
      throw new Error(s.error.code);
    }
    expect([await s.value.pending(), await s.value.outcome()]).toEqual([
      { ok: true, value: [] },
      { ok: true, value: undefined },
    ]);
    expect(await s.value.answer(op("op-1"), submission(d.approval, d.binding))).toEqual({
      kind: "submission-refused",
      operation: op("op-1"),
      reason: "unsupported-revision",
    });
    expect(await s.value.expire(d.approval)).toMatchObject({
      ok: false,
      error: { code: "unsupported_revision" },
    });
    expect((await s.value.revalidate(d.approval, readEffect(1), deps.current())).kind).toBe(
      "refused",
    );
    expect(await r.resolutions()).toEqual([]);
    // The same record at the current revision is pending and answerable.
    expect(await r.stage.answer(op("op-1"), submission(d.approval, d.binding))).toMatchObject({
      kind: "committed",
    });
  });

  it("answers lookupAnswer on an operation whose resolution is at a prior revision with unsupported-revision", async () => {
    const r = await rig();
    const d = askOf(await r.ask());
    await r.stage.answer(op("op-1"), submission(d.approval, d.binding));
    const { reader: _r, ...deps } = STAGE_DEPS(r);
    const s = createApprovalStage({
      ...deps,
      reader: patchedReader(r.ledger, d.approval, ["authority.approval.resolved"]),
    });
    if (!s.ok) {
      throw new Error(s.error.code);
    }
    expect(await s.value.lookupAnswer(op("op-1"), commitment())).toEqual(UNSUPPORTED);
    expect(await s.value.answer(op("op-1"), submission(d.approval, d.binding))).toMatchObject({
      kind: "submission-refused",
      reason: "unsupported-revision",
    });
  });
});

describe("stages B and C over prior-revision records (AC5; REQ-ARCH-815)", () => {
  async function approvedThenPatched(patch: "run" | "journal") {
    const w = await world();
    const e = readEffect(1);
    const key = await w.approve(e, "run");
    if (patch === "journal") {
      await w.stage.continue(key);
    }
    const d = (await w.runEvents(["authority.approval.requested"]))[0]?.payload as {
      approval: string;
    };
    const reader = patch === "run" ? patchedReader(w.ledger, d.approval) : w.ledger;
    const journal =
      patch === "journal"
        ? patchedJournal(w.journal, [
            "authority.issuance.pending",
            "authority.issuance.issued",
            "authority.grant.issued",
          ])
        : w.journal;
    const s = createApprovalContinuation(
      { standingTtlMs: STANDING_TTL },
      {
        run: RUN,
        route: ROUTE as never,
        reader,
        journal,
        authority: () => w.live,
        decisions: w.decisions,
        approver: (x) => APPROVERS[x.principal],
        current: () => w.ctx(),
        proposed: (n) => w.proposals.get(n),
        dispatch: (c, hook) => w.gate(c, hook),
      },
    );
    if (!s.ok) {
      throw new Error(s.error.code);
    }
    return { w, e, key, s: s.value, grantsBefore: w.live.view().grants().length };
  }

  it.each(["run", "journal"] as const)(
    "on a prior-revision %s record: continue, lookup and lookupUse are unsupported-revision, consume is refused pre-use, and no authority follows",
    async (patch) => {
      const { w, e, key, s, grantsBefore } = await approvedThenPatched(patch);
      const issuedBefore = w.journal
        .records()
        .filter((x) => x.kind === "authority.issuance.issued").length;
      expect(await s.continue(key)).toEqual({
        state: "unsupported-revision",
        required: "heniochos/approval-continuation@4",
      });
      expect(await s.lookup(key)).toEqual(UNSUPPORTED);
      const command = w.command(key, e);
      expect(await s.lookupUse(command.use)).toEqual(UNSUPPORTED);
      expect(await s.consume(command)).toMatchObject({
        kind: "pre-use-refused",
        refusal: { stage: "pre-use", reason: "unsupported-revision" },
      });
      expect(
        await s.hook(command).stageC({
          effect: 1,
          attempt: 1,
          fence: { stream: { kind: "run", ref: RUN }, fence: 1 },
          key: `sha256:${"5".repeat(64)}`,
        } as never),
      ).toMatchObject({ ok: false, error: { code: "unsupported_revision" } });
      expect([
        w.live.view().grants().length,
        w.journal.records().filter((x) => x.kind === "authority.issuance.issued").length,
        (await w.runEvents([DISPATCHED])).length,
      ]).toEqual([grantsBefore, issuedBefore, 0]);
    },
  );
});
