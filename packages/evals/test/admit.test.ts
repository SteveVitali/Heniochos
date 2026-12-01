// T94i (deliverable 2, form (a); ADR-313): `AttemptSeams.admit`, the verifier admitted under its own
// scoring run. Given, the scoring run is opened before `prepare`, and the member answers the verifier's
// handle and both views from the writer of that run; a refusal is not-scorable `sandbox_unavailable`
// on the opened run, with its terminal and no command; without it, T91's order holds. Over T91's world
// (verifier-cases.ts): testkit's fake ledger, a stand-in placement and gate. Reads no file.
import { type RunRef, err, ok, refusal } from "@heniochos/contracts";
import type { RunWriter } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import type { AttemptSeams, PrepareSeams } from "../src/index.js";
import { passing, reading, world } from "./verifier-cases.js";

type World = Awaited<ReturnType<typeof world>>;
/** The world's seams with the handle and views left to `admit`; each call logs how many runs were open. */
function admitted(w: World, answer: "admit" | "refuse" | "subject" = "admit") {
  const { exec, placements, ...reads } = w.seams.prepare as PrepareSeams;
  const seen = { admitted: [] as RunRef[], readsAtOpen: [] as number[] };
  const seams: AttemptSeams = {
    ...w.seams,
    prepare: {
      ...reads,
      instrument: (file, o) => (seen.readsAtOpen.push(w.opened.length), reads.instrument(file, o)),
    },
    admit: async (writer: RunWriter) => {
      seen.admitted.push(writer.run);
      if (answer === "refuse") {
        return err(refusal("not_admitted", "the verifier's admission was refused"));
      }
      const views =
        answer === "subject" ? { ...placements, verifier: placements.subject } : placements;
      return ok({ exec, placements: views });
    },
  };
  return { seams, seen };
}

describe("evals: the verifier admitted under its scoring run (AttemptSeams.admit, form (a))", () => {
  it("opens the scoring run first, admits the verifier on its writer, then prepares and runs it", async () => {
    const w = await world({ script: passing });
    const { seams, seen } = admitted(w);
    const a = await w.attempt(0, seams);
    expect(seen.admitted.map((r) => r.run)).toEqual([a.run.run]);
    // Every instrument read came after the run was opened.
    expect(seen.readsAtOpen.length).toBeGreaterThan(0);
    expect(seen.readsAtOpen.every((n) => n === 1)).toBe(true);
    expect(reading(a)).toBe("scored:true");
    expect(w.log.commands.length).toBeGreaterThan(0);
    const kinds = (await w.events(a.run)).map((e) => e.kind);
    expect(kinds).toEqual([
      "ledger.run.created",
      "ledger.run.started",
      "evals.verifier.started",
      "evals.score.recorded",
      "ledger.run.completed",
    ]);
    const started = (await w.events(a.run)).find((e) => e.kind === "evals.verifier.started");
    expect((started?.payload as { placement: string }).placement).toBe("placement-verifier");
  });

  it("a refused admission is not-scorable sandbox_unavailable on the opened run, with its terminal and nothing run", async () => {
    const w = await world({ script: passing });
    const { seams, seen } = admitted(w, "refuse");
    const a = await w.attempt(0, seams);
    expect(seen.admitted).toHaveLength(1);
    expect(reading(a)).toBe("sandbox_unavailable/infrastructure");
    expect(a.verifier.executed).toBe(false);
    expect(a.started).toBeUndefined();
    expect(w.log.commands).toEqual([]);
    expect(seen.readsAtOpen).toEqual([]);
    expect((await w.events(a.run)).map((e) => e.kind)).toEqual([
      "ledger.run.created",
      "ledger.run.started",
      "evals.score.recorded",
      "ledger.run.completed",
    ]);
  });

  it("an admission answering the subject's placement is sandbox_unavailable, and nothing runs", async () => {
    const w = await world({ script: passing });
    const { seams } = admitted(w, "subject");
    const a = await w.attempt(0, seams);
    expect(reading(a)).toBe("sandbox_unavailable/infrastructure");
    expect(w.log.commands).toEqual([]);
  });

  it("without admit, T91's order holds: the verifier is prepared before the run is opened", async () => {
    const w = await world({ script: passing });
    const order: number[] = [];
    const prepare = w.seams.prepare as PrepareSeams;
    const a = await w.attempt(0, {
      ...w.seams,
      prepare: {
        ...prepare,
        instrument: (file, o) => (order.push(w.opened.length), prepare.instrument(file, o)),
      },
    });
    expect(reading(a)).toBe("scored:true");
    expect(order.every((n) => n === 0)).toBe(true);
  });

  it("without admit, a prepare seam missing the handle or the views refuses seam_missing, opening nothing", async () => {
    const w = await world({ script: passing });
    const { exec: _, ...noExec } = w.seams.prepare as PrepareSeams;
    const r = await w.attempt(0, { ...w.seams, prepare: noExec }).then(
      () => "ok",
      (e: unknown) => (e as { refusal?: { code?: string } }).refusal?.code,
    );
    expect(r).toBe("seam_missing");
    expect(w.opened).toEqual([]);
  });
});
