// T87a over the built packages (REQ-KRN-612, -617, -621, REQ-POS-110; SD-140; ADR-282): T87's real
// completion gate bound as the kernel's `deps.completion`, its validator committing records on the
// subject run through the run's own writer, drives kernel runs over the ledger's memory store
// (deliverable 8, the seam check); a verification fact after the terminal is refused `closed` by the store
// (deliverable 5); and C0 scores are offline records in a run of their own, keyed by the judged run and
// step (deliverable 7). The kernel has no ledger, verify or evals edge, so the parts first meet here.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  H,
  SCOPE,
  completion,
  contracts,
  kernel,
  ledgers,
  strategy,
  testkit,
  world,
} from "./kernel-run.mjs";

const evals = await import(join(REPO_ROOT, "packages/evals/dist/index.js"));
const REQUIREMENT = "verify.requirement.verdict";
const TASK = "verify.task.verdict";
const kindsOf = (events) => events.map((e) => e.kind);
const terminalOf = (events) =>
  events.find((e) => /^ledger\.run\.(completed|failed|cancelled|budget_exhausted)$/u.test(e.kind));
const refusedCode = (p) =>
  p.then(
    () => "appended",
    (e) => e?.error?.code ?? e?.refusal?.code ?? "threw",
  );

describe("T87's completion gate bound in the kernel over the memory store (T87a deliverable 8, AC6)", () => {
  it("the allow case: its validator's records land on the subject run, admit accepts at the head the reader returns, and the run completes", async () => {
    const w = world();
    const g = completion(w, { commits: 2 });
    const { run, exit } = await w.run(1, { completion: g.factory });
    expect(exit).toEqual({
      kind: "ended",
      outcome: {
        kind: "completed",
        reason: "submitted",
        cause: "subject",
        verification: { required: true, status: "passed" },
      },
    });
    const events = await w.events(run);
    const task = events.find((e) => e.kind === TASK);
    const { target, token, fence, decision } = task.payload;
    expect(decision).toEqual({ kind: "allow" });
    // The token binds the head after the gate's own two validation records, never the candidate's (T87a ruling 2).
    expect(token.head).toBe(target.head + 2);
    expect(fence).toBe(token.head);
    expect(
      events.filter((e) => e.seq > target.head && e.seq <= token.head).map((e) => e.kind),
    ).toEqual(["effects.effect.intended", "effects.effect.intended"]);
    expect(g.log.admits).toEqual([expect.objectContaining({ head: token.head, ok: true })]);
    // The drafts and the terminal are one group, the terminal last; every verdict is attributed producer verify.
    expect(kindsOf(events).slice(-4)).toEqual([
      REQUIREMENT,
      TASK,
      "ledger.turn.closed",
      "ledger.run.completed",
    ]);
    expect(new Set(events.slice(-4).map((e) => e.commit)).size).toBe(1);
    expect(events.filter((e) => e.kind.startsWith("verify.")).map((e) => e.producer.part)).toEqual([
      "verify",
      "verify",
    ]);
  });

  it("a head moved after the token is refused completion_stale at the head, its drafts commit first, and the gate is asked again", async () => {
    const w = world();
    let moved = false;
    const g = completion(w, {
      after: async (d, at) => {
        if (d.kind === "allow" && !moved) {
          moved = true;
          await at.writer.append([at.intent()]);
        }
      },
    });
    const s = strategy();
    const { run, exit } = await w.run(2, { strategy: s, completion: g.factory });
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", verification: { required: true, status: "passed" } },
    });
    expect(g.log.admits.map((a) => [a.ok, a.code, a.path])).toEqual([
      [false, "completion_stale", ["head"]],
      [true, undefined, undefined],
    ]);
    const events = await w.events(run);
    const verdicts = events.filter((e) => e.kind === TASK);
    expect(verdicts.map((e) => e.payload.decision.kind)).toEqual(["allow", "allow"]);
    // The refused allow's verdicts committed in a group of their own, before the decision that saw them.
    const first = events.indexOf(verdicts[0]);
    expect(events[first - 1].kind).toBe(REQUIREMENT);
    expect(events[first - 1].commit).toBe(verdicts[0].commit);
    expect(events.filter((e) => e.commit === verdicts[0].commit)).toHaveLength(2);
    expect(s.seen.at(-1).validations).toEqual(g.log.decisions[0].feedback);
    expect(kindsOf(events).filter((k) => k === "ledger.run.completed")).toHaveLength(1);
  });

  it("a stale snapshot is refused completion_stale at the snapshot, and the next round on the new snapshot completes", async () => {
    const w = world();
    const g = completion(w, {
      after: async (d, at) => {
        if (d.kind === "allow" && at.workspace.digest === H("1")) {
          at.workspace.digest = H("2");
        }
      },
    });
    const { run, exit } = await w.run(3, { completion: g.factory });
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(g.log.admits.map((a) => [a.ok, a.code, a.path])).toEqual([
      [false, "completion_stale", ["snapshot"]],
      [true, undefined, undefined],
    ]);
    const tokens = (await w.events(run))
      .filter((e) => e.kind === TASK)
      .map((e) => e.payload.token.snapshot);
    expect(tokens).toEqual([H("1"), H("2")]);
  });

  it("a retry to exhaustion commits each round's verdicts before the next decision and ends failed/verification_failed", async () => {
    const w = world();
    const s = strategy();
    const g = completion(w, { passes: () => false });
    const { run, exit } = await w.run(4, { strategy: s, completion: g.factory });
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "failed", reason: "verification_failed", cause: "subject" },
    });
    const events = await w.events(run);
    expect(events.filter((e) => e.kind === TASK).map((e) => e.payload.decision)).toEqual([
      { kind: "retry", round: 1, rounds: 3 },
      { kind: "retry", round: 2, rounds: 3 },
      { kind: "block", blocked: "verification_failed" },
    ]);
    expect(kindsOf(events)).not.toContain("ledger.run.completed");
    // The decisions after each retry saw exactly that retry's feedback, rebuilt from its committed verdict.
    const feedback = g.log.decisions.slice(0, 2).map((d) => d.feedback);
    expect(s.seen.slice(-2).map((o) => o.validations)).toEqual(feedback);
  });
});

describe("an allow vetoed at every admission spends its round (T89 AC1; REQ-KRN-616)", () => {
  for (const durable of [false, true]) {
    it(`the gate blocks at the contract's rounds and the run ends failed/verification_unavailable (${durable ? "on the record" : "in memory"})`, async () => {
      const w = world();
      const g = completion(w, {
        durable,
        // Each allow is followed by an edit that moves the head, so its admission is refused.
        after: async (d, at) => {
          if (d.kind === "allow") {
            const edit = at.intent();
            const tool = { id: "fixture.edit", version: "0.1.0" };
            await at.writer.append([{ ...edit, payload: { ...edit.payload, tool } }]);
          }
        },
      });
      const { run, exit } = await w.run(durable ? 21 : 20, { completion: g.factory });
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: { kind: "failed", reason: "verification_unavailable" },
      });
      expect(g.log.decisions.map((d) => d.kind)).toEqual(["allow", "allow", "allow", "block"]);
      expect(g.log.admits.map((a) => [a.ok, a.code])).toEqual([
        [false, "completion_stale"],
        [false, "completion_stale"],
        [false, "completion_stale"],
      ]);
      const decisions = (await w.events(run)).filter((e) => e.kind === TASK);
      expect(decisions.map((e) => e.payload.decision.kind)).toEqual([
        "allow",
        "allow",
        "allow",
        "block",
      ]);
    });
  }
});

describe("no verification fact after the subject's terminal (T87a deliverable 5, AC3; REQ-KRN-621)", () => {
  it("refuses either verdict kind through the run's writer closed, leaves the records unchanged, and refuses a takeover closed", async () => {
    const w = world();
    const { run, exit, writer } = await w.run(5, { completion: completion(w).factory });
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const before = (await w.events(run)).map((e) => contracts.digest(e).value);
    const drafts = (await w.events(run))
      .filter((e) => e.kind.startsWith("verify."))
      .map((e) => ({ kind: e.kind, schema: e.schema, payload: e.payload }));
    expect(drafts.map((d) => d.kind)).toEqual([REQUIREMENT, TASK]);
    for (const d of drafts) {
      expect(await refusedCode(writer().append([d])), d.kind).toBe("closed");
    }
    expect((await w.events(run)).map((e) => contracts.digest(e).value)).toEqual(before);
    const taken = await w.ledger.acquire(run, kernel.KERNEL_PRODUCERS);
    expect(taken.ok ? "taken" : taken.error.code).toBe("closed");
  });

  it("attributes every verdict to producer verify, and refuses one under another first-party producer owner_mismatch", async () => {
    const w = world();
    const { run } = await w.run(6, { completion: completion(w).factory });
    const verdicts = (await w.events(run)).filter((e) => e.kind.startsWith("verify."));
    expect(verdicts.map((e) => e.producer.part)).toEqual(["verify", "verify"]);
    const without = world({
      producers: (p) => [...p.filter((x) => x.part !== "verify"), { part: "effects" }],
    });
    const exit = (await without.run(7, { completion: completion(without).factory })).exit;
    expect(exit).toMatchObject({ kind: "suspended", stop: "recording-degraded" });
    expect(JSON.stringify(exit.error)).toContain("owner_mismatch");
  });
});

describe("C0 scores are offline records in a run of their own (T87a deliverable 7, AC5; REQ-POS-110)", () => {
  const DECLARATION = {
    scorer: { id: "@heniochos/evals#testCommand", version: "1.0.0" },
    scale: { kind: "binary" },
    direction: "higher",
    gating: true,
    threshold: true,
  };
  it("scores a subject run's step into a separate run, keyed by the run and the step's event, a not-scorable score as its typed outcome", async () => {
    // The subject's writer admits the evals producer too, so the store's own refusal of a late score shows.
    const w = world({ producers: (p) => [...p, { part: "effects" }, { part: "evals" }] });
    const { run, exit, writer } = await w.run(8, { completion: completion(w).factory });
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const events = await w.events(run);
    const step = events.find((e) => e.kind === "ledger.step.closed");
    const end = terminalOf(events);
    const terminal = { run, seq: end.seq, hash: end.hash };
    const judged = { run, seq: step.seq, hash: step.hash };
    const before = events.map((e) => contracts.digest(e).value);
    const scoring = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4aa1" };
    const fake = testkit.createFakeLedger({ scope: SCOPE });
    const sink = ledgers.createValidatingSink(
      { producer: { part: "evals" }, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4aa2" },
      { sink: fake.sink(scoring) },
    );
    const measurement = evals.createMeasurement(
      { declarations: [DECLARATION] },
      { reader: w.ledger.reader, sink },
    );
    const subject = {
      trial: { scope: SCOPE, trial: "trial-1", subject: run, scoring: [] },
      case: { schema: { id: "heniochos/case@1", digest: H("c") }, digest: H("1") },
      subject: { run, terminal },
      evidence: [],
    };
    const address = evals.declarationDigest(DECLARATION).value;
    const scored = {
      identity: { kind: DECLARATION.scorer.id, version: "1.0.0" },
      score: async (sub) => ({
        kind: "scored",
        target: sub.case,
        scale: { schema: evals.MEASUREMENT_SCHEMAS.declaration, digest: address },
        raw: { kind: "assertion", value: true },
        evidence: [],
      }),
    };
    const missing = {
      identity: scored.identity,
      score: async (sub) => ({
        kind: "not-scorable",
        target: sub.case,
        cause: "task",
        reason: { code: "evidence_missing", schema: evals.MEASUREMENT_SCHEMAS.notScorable },
      }),
    };
    for (const scorer of [scored, missing]) {
      await measurement.record(
        await measurement.score(scorer, subject, { qualifier: "K6" }),
        judged,
      );
    }
    const scores = [];
    for await (const e of fake.events(scoring)) {
      scores.push(e);
    }
    expect(scores.map((e) => e.kind)).toEqual(["evals.score.recorded", "evals.score.recorded"]);
    expect(sink.registry.get("evals.score.recorded")?.ownerPart).toBe("evals");
    expect(scores.map((e) => e.payload.target)).toEqual([judged, judged]);
    expect(scores[0].payload).toMatchObject({
      outcome: "scored",
      value: { kind: "assertion", value: true },
    });
    expect(scores[1].payload).toMatchObject({ outcome: "not-scorable", cause: "task" });
    expect(scores[1].payload.value).toBeUndefined();
    // The subject run is untouched, and a score appended to it is refused by the store.
    expect((await w.events(run)).map((e) => contracts.digest(e).value)).toEqual(before);
    const draft = {
      kind: "evals.score.recorded",
      schema: evals.MEASUREMENT_SCHEMAS.scoreRecorded,
      payload: scores[0].payload,
    };
    expect(await refusedCode(writer().append([draft]))).toBe("closed");
  });

  // The kernel reads `contracts/measurement` only for the verdict body's type; its `Scorer` port is matched by name.
  it("finds no scorer or sampling seam, no evals producer and no evals kind in the kernel's source", () => {
    const dir = join(REPO_ROOT, "packages/kernel/src");
    const hits = readdirSync(dir)
      .filter((f) => f.endsWith(".ts"))
      .flatMap((f) =>
        readFileSync(join(dir, f), "utf8")
          .split("\n")
          .map((l, i) => [f, i + 1, l]),
      )
      .filter(([, , l]) => /\bevals\b|scorer|sampl/iu.test(l))
      .map(([f, n]) => `${f}:${n}`);
    expect(hits).toEqual([]);
    expect(kernel.KERNEL_PRODUCERS.map((p) => p.part)).not.toContain("evals");
  });
});
