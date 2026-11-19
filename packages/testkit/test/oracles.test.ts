// T20 AC3 (SD-049; REQ-PLAT-405): each oracle detects its seeded fault in a fake part (a crash point,
// a mode or class violation, a race), the world and ledger oracles disagree on a seeded divergence,
// and the mutant harness reports a surviving required mutant as a kit failure. The fake parts are
// in-memory; no oracle sleeps, and every ordering is released explicitly.
import type { ExecHandle } from "@heniochos/contracts/compute";
import { describe, expect, it } from "vitest";
import {
  type CrashCase,
  type KitAssertion,
  type MutantSuite,
  type RaceSubject,
  admitForShipping,
  classOracle,
  crashOracle,
  createBareLoop,
  createLoopFixture,
  crossCheck,
  ledgerFacts,
  modeOracle,
  raceOracle,
  runMutants,
  runStandalone,
} from "../src/index.js";
import { CI_SIDE, GUARD_MUTANTS, SUBJECT, boundedPartKit } from "./kit.js";

const verdicts = (as: readonly KitAssertion[]) =>
  as.map((a) => [a.name, a.outcome, a.reason ?? null]);
const failedNames = (as: readonly KitAssertion[]) =>
  as.filter((a) => a.outcome === "failed").map((a) => `${a.name}: ${a.reason}`);

/** A fake effect part: it journals a marker, sends one irreversible effect, then settles. Its recovery holds an unsettled marker; the faulty one re-sends. */
function outbox(fault: "redispatch" | "catch-kill" | null) {
  const durable = { marker: false, settled: false };
  const world = { applied: 0 };
  return {
    world,
    async run(at: (barrier: string) => Promise<void>) {
      await at("before-marker");
      durable.marker = true;
      await at("after-marker");
      world.applied += 1;
      try {
        await at("after-send");
      } catch (e) {
        if (fault !== "catch-kill") {
          throw e;
        }
      }
      durable.settled = true;
    },
    async recover() {
      if (fault === "redispatch" && durable.marker && !durable.settled) {
        world.applied += 1;
      }
    },
    check: async () => [
      { name: "the effect is applied at most once", holds: world.applied <= 1 },
      {
        name: "no effect is applied without its marker",
        holds: world.applied === 0 || durable.marker,
      },
    ],
  };
}
const crashCase = (
  fault: Parameters<typeof outbox>[0],
  barriers = ["before-marker", "after-marker", "after-send"],
): CrashCase => ({ barriers, fresh: () => outbox(fault) });

/** Two contenders taking over one writer fence: the sound one compares and sets; the faulty one writes whatever it read. */
function fence(faulty: boolean, gated = true): RaceSubject {
  const state = { generation: 0, takeovers: 0 };
  const take = async (gate: () => Promise<void>) => {
    const seen = state.generation;
    if (gated) {
      await gate();
    }
    if (faulty || state.generation === seen) {
      state.generation = seen + 1;
      state.takeovers += 1;
    }
  };
  return {
    contenders: [take, take],
    check: async () => [
      { name: "one takeover per generation", holds: state.takeovers === state.generation },
    ],
  };
}

describe("the crash oracle (AC3)", () => {
  it("passes a part whose recovery holds an unsettled marker, at every crash point and without a crash", async () => {
    expect(verdicts(await crashOracle(crashCase(null)))).toEqual(
      ["none", "before-marker", "after-marker", "after-send"].map((b) => [
        `crash ${b}`,
        "passed",
        null,
      ]),
    );
  });

  it("detects the seeded fault at its crash point: recovery re-sends after a crash between the send and the settle", async () => {
    expect(failedNames(await crashOracle(crashCase("redispatch")))).toEqual([
      "crash after-send: crash-invariant-broken",
    ]);
  });

  it("fails a part that catches the kill, and a crash point the operation never reaches", async () => {
    expect(failedNames(await crashOracle(crashCase("catch-kill")))).toEqual([
      "crash after-send: crash-swallowed",
    ]);
    expect(failedNames(await crashOracle(crashCase(null, ["after-send", "after-settle"])))).toEqual(
      ["crash after-settle: crash-point-unreached"],
    );
  });
});

describe("the race oracle (AC3)", () => {
  it("passes a compare-and-set takeover released in both orders and together", async () => {
    expect(verdicts(await raceOracle({ fresh: () => fence(false) }))).toEqual(
      ["first-then-second", "second-then-first", "together"].map((o) => [
        `race ${o}`,
        "passed",
        null,
      ]),
    );
  });

  it("detects the seeded race: a takeover that writes what it read wins twice", async () => {
    expect(failedNames(await raceOracle({ fresh: () => fence(true) }))).toEqual(
      ["first-then-second", "second-then-first", "together"].map(
        (o) => `race ${o}: race-invariant-broken`,
      ),
    );
  });

  it("catches a check-then-act after the gate that only an equal release exposes", async () => {
    const state = { holder: 0, takeovers: 0 };
    const take = (me: number) => async (gate: () => Promise<void>) => {
      await gate();
      const free = state.holder === 0;
      await Promise.resolve();
      if (free) {
        state.holder = me;
        state.takeovers += 1;
      }
    };
    const fresh = (): RaceSubject => (
      (state.holder = 0),
      (state.takeovers = 0),
      {
        contenders: [take(1), take(2)],
        check: async () => [{ name: "one holder takes over", holds: state.takeovers === 1 }],
      }
    );
    expect(failedNames(await raceOracle({ fresh }))).toEqual([
      "race together: race-invariant-broken",
    ]);
  });

  it("catches a stale writer that wins only when the newer one is released first", async () => {
    const state = { generation: 0 };
    const write = (generation: number) => async (gate: () => Promise<void>) => {
      await gate();
      state.generation = generation;
    };
    const fresh = (): RaceSubject => (
      (state.generation = 0),
      {
        contenders: [write(1), write(2)],
        check: async () => [{ name: "the newest generation holds", holds: state.generation === 2 }],
      }
    );
    expect(failedNames(await raceOracle({ fresh }))).toEqual([
      "race second-then-first: race-invariant-broken",
    ]);
  });

  it("fails a contender that never reaches its gate: no ordering was tested", async () => {
    expect(failedNames(await raceOracle({ fresh: () => fence(false, false) }))).toEqual(
      ["first-then-second", "second-then-first", "together"].map(
        (o) => `race ${o}: race-gate-unreached`,
      ),
    );
  });
});

describe("the mode and class oracles (AC3)", () => {
  it("refuses a live mode claimed over fake time or an emulated sandbox, and a recorded mode that called a provider", () => {
    const f = createLoopFixture();
    const facts = [
      ...(f.seams.exec.capabilities.isolation === "emulated" ? ["emulated-sandbox" as const] : []),
      "fake-clock" as const,
    ];
    expect(verdicts(modeOracle([{ name: "fixture-run", mode: "simulated", facts }]))).toEqual([
      ["mode fixture-run", "passed", null],
    ]);
    expect(verdicts(modeOracle([{ name: "fixture-run", mode: "real-local", facts }]))).toEqual([
      ["mode fixture-run", "failed", "mode-violation"],
    ]);
    expect(
      verdicts(
        modeOracle([
          {
            name: "replay",
            mode: "transport-replay",
            facts: ["recorded-transport", "provider-call"],
          },
        ]),
      ),
    ).toEqual([["mode replay", "failed", "mode-violation"]]);
    expect(
      verdicts(
        modeOracle([
          { name: "live", mode: "real-provider", facts: ["provider-call", "network-egress"] },
        ]),
      ),
    ).toEqual([["mode live", "passed", null]]);
    expect(
      verdicts(modeOracle([{ name: "unknown", mode: "staged" as "pure", facts: [] }])),
    ).toEqual([["mode unknown", "failed", "mode-violation"]]);
  });

  it("holds each effect class to its world bound: an observe effect that writes and an irreversible one applied twice are violations", () => {
    const r = classOracle([
      { name: "read", effectClass: "observe", world: { applied: 1, compensated: 0, outcomes: 1 } },
      {
        name: "notify",
        effectClass: "irreversible",
        world: { applied: 2, compensated: 0, outcomes: 1 },
      },
      {
        name: "put",
        effectClass: "idempotent",
        world: { applied: 3, compensated: 0, outcomes: 1 },
      },
      {
        name: "booking",
        effectClass: "compensable",
        world: { applied: 2, compensated: 1, outcomes: 2 },
      },
      { name: "sum", effectClass: "pure", world: { applied: 0, compensated: 0, outcomes: 0 } },
    ]);
    expect(failedNames(r)).toEqual([
      "class read: class-violation",
      "class notify: class-violation",
    ]);
    expect(r).toHaveLength(5);
  });
});

describe("the world and ledger oracles (AC3)", () => {
  /** The standard task over an exec that counts what reached the workspace, independently of the ledger; `twice` seeds a duplicate effect. */
  async function counted(twice: boolean) {
    const f = createLoopFixture();
    let applied = 0;
    const exec: ExecHandle = {
      ...f.seams.exec,
      exec: async (...a: Parameters<ExecHandle["exec"]>) => (
        (applied += twice ? 2 : 1),
        f.seams.exec.exec(...a)
      ),
    };
    await createBareLoop(f.config, { ...f.seams, ...f.deps, exec }).run(f.task, { maxSteps: 4 });
    const ledger = await ledgerFacts(f.ledger, f.config.run, (e) =>
      e.kind === "_app.tool.completed" && (e.payload as { name?: string }).name === "exec"
        ? "exec"
        : null,
    );
    return crossCheck({ exec: applied }, ledger);
  }

  it("agree on the standard task, and disagree on a seeded duplicate effect the ledger does not show", async () => {
    expect(verdicts(await counted(false))).toEqual([["world-ledger exec", "passed", null]]);
    expect(verdicts(await counted(true))).toEqual([
      ["world-ledger exec", "failed", "world-ledger-divergence"],
    ]);
    expect(verdicts(crossCheck({}, { exec: 1 }))).toEqual([
      ["world-ledger exec", "failed", "world-ledger-divergence"],
    ]);
    expect(crossCheck({}, {})).toEqual([
      { name: "world-ledger", outcome: "not-run", notRun: "blocked", reason: "no-facts" },
    ]);
  });
});

describe("the mutant harness (AC3)", () => {
  const suite = (
    mutants: MutantSuite<CrashCase>["mutants"],
    original: CrashCase = crashCase(null),
  ): MutantSuite<CrashCase> => ({ original: () => original, mutants, oracle: crashOracle });

  it("kills each required mutant, and reports a surviving one as a failure, never as a score", async () => {
    expect(
      verdicts(
        await runMutants(
          suite([
            { id: "redispatch", make: () => crashCase("redispatch") },
            { id: "catch-kill", make: () => crashCase("catch-kill") },
          ]),
        ),
      ),
    ).toEqual([
      ["mutant original", "passed", null],
      ["mutant redispatch", "passed", null],
      ["mutant catch-kill", "passed", null],
    ]);
    expect(
      failedNames(await runMutants(suite([{ id: "equivalent", make: () => crashCase(null) }]))),
    ).toEqual(["mutant equivalent: required-mutant-survived"]);
    expect(
      failedNames(
        await runMutants(
          suite([
            { id: "redispatch", make: () => crashCase("redispatch") },
            { id: "redispatch", make: () => crashCase("redispatch") },
          ]),
        ),
      ),
    ).toEqual(["mutant redispatch: mutant-id-duplicate"]);
    expect(failedNames(await runMutants(suite([], crashCase("redispatch"))))).toEqual([
      "mutant original: oracle-rejects-original",
    ]);
  });

  it("fails the kit when a required mutant survives: S3 fails and the part does not ship; the guard kit's own mutants are killed", async () => {
    const run = (mutants: MutantSuite) =>
      runStandalone(boundedPartKit({ mutants }), {
        subject: SUBJECT,
        stages: CI_SIDE,
        probe: () => [{ name: "s2.module-load", outcome: "passed" }],
      });
    const ok = await run(GUARD_MUTANTS);
    expect(
      ok.stages.S3.details
        .filter((x) => x.name.startsWith("s3.mutant"))
        .map((x) => [x.name, x.outcome]),
    ).toEqual([
      ["s3.mutant original", "passed"],
      ["s3.mutant never-refuses", "passed"],
      ["s3.mutant refuses-early", "passed"],
    ]);
    expect(admitForShipping(ok).ok).toBe(true);
    const survived = await run({
      ...GUARD_MUTANTS,
      mutants: [
        ...GUARD_MUTANTS.mutants,
        { id: "equivalent", make: GUARD_MUTANTS.original.bind(GUARD_MUTANTS) },
      ],
    });
    expect(survived.stages.S3).toMatchObject({
      outcome: "failed",
      reason: "required-mutant-survived",
    });
    const shipped = admitForShipping(survived);
    expect(!shipped.ok && shipped.error.code).toBe("stage_failed");
  }, 60_000);
});
