// T20 AC5 (SD-049; REQ-PLAT-419, its C0 slice: a refusal): a fake-clock observation does not
// type-check where an observed elapsed wait is required, and is refused at run time; a timeout or a
// lease expiry is refused as stop evidence. AC6 (REQ-PLAT-418): a timing claim with fewer than five
// samples in a condition, warm-ups mixed into its samples, no raw iterations, or no host, durability
// or workload qualification is refused. The real samples here are taken inside the parallel test
// suite and recorded as `parallel-suite`; no test asserts any wall-clock bound.
import { readFileSync } from "node:fs";
import { validator } from "@heniochos/contracts";
import type { StopResult } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  type FakeClockObservation,
  type ObservedElapsedWait,
  type TimingRecord,
  acceptStopEvidence,
  checkElapsedClaim,
  checkTimingClaim,
  monotonicClock,
  observeElapsedWait,
  sampleTiming,
  steppedClock,
  timingHost,
  timingRecord,
} from "../src/index.js";
import { d } from "./support/cells.js";
import { compile } from "./support/compile.js";

const FAKE: FakeClockObservation = { basis: "fake", startMs: 0, endMs: 172_800_000 };
const refusalOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? null : r.error?.code);
/** A compile reads both packages' declarations: seconds under the parallel suite. */
const HEAVY = 60_000;

describe("the time basis (AC5)", () => {
  it(
    "does not type-check a fake-clock observation where an observed elapsed wait is required",
    () => {
      // @ts-expect-error a fake-clock observation is not an observed elapsed wait
      const typed: ObservedElapsedWait = FAKE;
      expect(typed.basis).toBe("fake");
      const head = `import { type FakeClockObservation, type ObservedElapsedWait, checkElapsedClaim } from "@heniochos/testkit";\ndeclare const fake: FakeClockObservation;\ndeclare const observed: ObservedElapsedWait;\n`;
      expect(compile(`${head}checkElapsedClaim({ claimedMs: 1, wait: observed });\n`)).toEqual([]);
      expect(
        compile(`${head}checkElapsedClaim({ claimedMs: 1, wait: fake });\n`).join(" "),
      ).toMatch(/FakeClockObservation.*ObservedElapsedWait/);
    },
    HEAVY,
  );

  it("refuses fixture time at run time, and admits a really observed wait only as long as it was", async () => {
    expect(
      refusalOf(checkElapsedClaim({ claimedMs: 1, wait: FAKE as unknown as ObservedElapsedWait })),
    ).toBe("fake_clock_not_elapsed_wait");
    const wait = await observeElapsedWait(async () => undefined);
    expect(wait).toMatchObject({ basis: "monotonic-real" });
    expect(checkElapsedClaim({ claimedMs: 0, wait }).ok).toBe(true);
    const span = wait.monotonicEndMs - wait.monotonicStartMs;
    expect(refusalOf(checkElapsedClaim({ claimedMs: span + 1, wait }))).toBe("elapsed_wait_short");
    expect(
      refusalOf(
        checkElapsedClaim({
          claimedMs: 0,
          wait: { ...wait, monotonicEndMs: wait.monotonicStartMs - 1 },
        }),
      ),
    ).toBe("elapsed_wait_invalid");
    await expect(
      observeElapsedWait(async () => undefined, {
        monotonic: { basis: "fake", ...steppedClock(0, 1000) },
      }),
    ).rejects.toMatchObject({ refusal: { code: "fake_clock_not_elapsed_wait" } });
  });
});

describe("stop evidence (AC5)", () => {
  const scope = { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 };
  const proof = [{ stream: { kind: "run", ref: { scope, run: "run-1" } }, seq: 1, hash: d(1) }];
  const evidence = {
    subject: { generation: 1, placement: "placement-1", holder: "holder-1" },
    mechanism: "process-tree",
    observedAt: "1970-01-01T00:00:00Z",
    proof,
    coveredDescendants: [],
    keyHolders: [],
    keyReleaseProof: [],
    residual: [],
    externalEffects: [],
  };
  const confirmed = { kind: "confirmed", evidence } as unknown as StopResult;

  it("admits a confirmed stop with its observed mechanism and proof, which is a valid committed StopResult", () => {
    const schema = validator(
      JSON.parse(
        readFileSync(
          new URL("../../contracts/schemas/stop-result.1.json", import.meta.url),
          "utf8",
        ),
      ) as Parameters<typeof validator>[0],
    );
    expect(schema(JSON.parse(JSON.stringify(confirmed))).ok).toBe(true);
    expect(acceptStopEvidence(confirmed)).toEqual({ ok: true, value: evidence });
    expect(
      acceptStopEvidence({
        kind: "confirmed",
        evidence: { ...evidence, mechanism: "target-expiry" },
      } as unknown as StopResult).ok,
    ).toBe(true);
  });

  it("refuses a timeout and a lease expiry as stop evidence, and a held, unsupported or unproved stop", () => {
    expect(refusalOf(acceptStopEvidence({ kind: "timeout", afterMs: 30_000 }))).toBe(
      "timeout_not_stop_evidence",
    );
    expect(refusalOf(acceptStopEvidence({ kind: "lease-expiry", lease: "writer-1" }))).toBe(
      "lease_expiry_not_stop_evidence",
    );
    expect(
      refusalOf(
        acceptStopEvidence({ kind: "held", evidence, reasons: [] } as unknown as StopResult),
      ),
    ).toBe("stop_held");
    expect(
      refusalOf(
        acceptStopEvidence({
          kind: "unsupported",
          reason: { code: "no-fence", schema: { id: "heniochos/testkit/reason@1", digest: d(2) } },
        } as StopResult),
      ),
    ).toBe("stop_unsupported");
    expect(
      refusalOf(
        acceptStopEvidence({
          kind: "confirmed",
          evidence: { ...evidence, proof: [] },
        } as unknown as StopResult),
      ),
    ).toBe("stop_evidence_invalid");
    expect(
      refusalOf(
        acceptStopEvidence({
          kind: "confirmed",
          evidence: { ...evidence, mechanism: "lease-expiry" },
        } as unknown as StopResult),
      ),
    ).toBe("stop_evidence_invalid");
  });
});

describe("the timing sample record (AC6)", () => {
  const qualification = {
    host: {
      os: "darwin",
      osVersion: "23.4.0",
      arch: "arm64",
      cpu: "synthetic",
      cores: 8,
      memoryBytes: 2 ** 34,
      node: "24.22.2",
    },
    durability: { store: "none", mode: "in-memory" },
    workload: { name: "noop", parameters: {} },
  };
  const iterations = (warmups: number, samples: number) => ({
    warmups: Array.from({ length: warmups }, (_, i) => ({
      iteration: i + 1,
      phase: "warmup" as const,
      ms: 2,
    })),
    samples: Array.from({ length: samples }, (_, i) => ({
      iteration: warmups + i + 1,
      phase: "sample" as const,
      ms: 1,
    })),
  });
  /** A hand-written record: synthetic raw iterations, on the real basis, so each refusal is isolated. */
  const record = (over: Record<string, unknown> = {}): TimingRecord =>
    ({
      record: "testkit.timing-record",
      schemaVersion: 1,
      claim: "noop step cost",
      subjectDigest: d(1),
      basis: "monotonic-real",
      qualification,
      conditions: [
        { name: "baseline", collection: "isolated", ...iterations(2, 5) },
        { name: "candidate", collection: "isolated", ...iterations(2, 5) },
      ],
      ...over,
    }) as TimingRecord;
  const codes = (r: unknown) =>
    ((x) => (x.ok ? [] : [...new Set(x.error.map((i) => i.code))]))(checkTimingClaim(r));
  const condition = (over: object) =>
    record({ conditions: [{ ...record().conditions[0], ...over }] });

  it("admits a record of real samples taken through sampleTiming, kept raw, with warm-ups apart and how they were taken", async () => {
    const sampled = await sampleTiming("noop", () => undefined, {
      warmups: 2,
      samples: 5,
      collection: "parallel-suite",
    });
    const r = timingRecord(
      {
        claim: "noop",
        subjectDigest: d(1),
        qualification: { ...qualification, host: timingHost() },
      },
      [sampled],
    );
    expect(checkTimingClaim(r).ok).toBe(true);
    expect(r.basis).toBe("monotonic-real");
    const c = r.conditions[0];
    expect([c?.collection, c?.warmups.map((i) => i.phase), c?.samples.length]).toEqual([
      "parallel-suite",
      ["warmup", "warmup"],
      5,
    ]);
    expect(c?.samples.every((i) => Number.isFinite(i.ms) && i.ms >= 0)).toBe(true);
    expect(checkTimingClaim(record()).ok).toBe(true);
  });

  it("refuses fewer than five samples, warm-ups mixed into samples, and a condition without raw iterations", () => {
    expect(codes(condition(iterations(2, 4)))).toEqual(["timing_samples_insufficient"]);
    const { warmups, samples } = iterations(2, 5);
    expect(
      codes(condition({ warmups: warmups.slice(0, 1), samples: [warmups[1], ...samples] })),
    ).toEqual(["timing_warmups_mixed"]);
    expect(codes(condition({ warmups: [], samples: [...warmups, ...samples] }))).toEqual([
      "timing_warmups_mixed",
    ]);
    expect(
      codes(
        condition({ warmups: [warmups[0], samples[0], warmups[1]], samples: samples.slice(1) }),
      ),
    ).toEqual(["timing_samples_insufficient", "timing_warmups_mixed"]);
    expect(codes(condition({ samples: undefined, mean: 1 }))).toEqual([
      "unknown_field",
      "timing_raw_missing",
    ]);
    expect(codes(condition({ warmups: undefined }))).toEqual(["timing_warmups_missing"]);
  });

  it("refuses a record without its exact host, durability or workload qualification", () => {
    for (const bad of [{ cpu: undefined }, { cores: 0 }, { memoryBytes: undefined }]) {
      expect(
        codes(
          record({ qualification: { ...qualification, host: { ...qualification.host, ...bad } } }),
        ),
        JSON.stringify(bad),
      ).toEqual(["timing_host_missing"]);
    }
    expect(
      codes(record({ qualification: { ...qualification, durability: { store: "sqlite" } } })),
    ).toEqual(["timing_durability_missing"]);
    expect(
      codes(record({ qualification: { ...qualification, workload: { name: "noop" } } })),
    ).toEqual(["timing_workload_missing"]);
  });

  it("refuses fixture time, samples taken differently across conditions, and an old figure, which has no place in the record", async () => {
    expect(codes(record({ basis: "fake" }))).toEqual(["timing_basis_not_real"]);
    const fake = await sampleTiming("noop", () => undefined, {
      warmups: 0,
      samples: 5,
      collection: "isolated",
      clock: { basis: "fake", ...steppedClock(0, 1) },
    });
    expect(
      codes(timingRecord({ claim: "noop", subjectDigest: d(1), qualification }, [fake])),
    ).toEqual(["timing_basis_not_real"]);
    const real = await sampleTiming("noop-real", () => undefined, {
      warmups: 0,
      samples: 5,
      collection: "isolated",
      clock: monotonicClock,
    });
    expect(() =>
      timingRecord({ claim: "noop", subjectDigest: d(1), qualification }, [fake, real]),
    ).toThrow(
      expect.objectContaining({
        refusal: expect.objectContaining({ code: "timing_basis_mixed" }) as unknown,
      }),
    );
    expect(() => timingRecord({ claim: "noop", subjectDigest: d(1), qualification }, [])).toThrow(
      expect.objectContaining({
        refusal: expect.objectContaining({ code: "timing_conditions_missing" }) as unknown,
      }),
    );
    expect(
      codes(
        record({
          conditions: [
            record().conditions[0],
            { ...record().conditions[1], collection: "parallel-suite" },
          ],
        }),
      ),
    ).toEqual(["timing_collection_mismatch"]);
    expect(codes(record({ baselineMs: 1.2 }))).toEqual(["unknown_field"]);
    expect(codes(record({ conditions: [record().conditions[0], record().conditions[0]] }))).toEqual(
      ["timing_condition_duplicate"],
    );
  });
});
