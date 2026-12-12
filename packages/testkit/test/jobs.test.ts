// T98 AC1 (REQ-PLAT-414) and AC4 (REQ-PLAT-413): live-job control and the round's finite job list.
// Every plan, price and step here is synthetic, and no case reaches a provider (spec §3.8): a step is
// a scripted function. STOP-PAID is read from a file under each case's own temporary root.
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Money, RefusedError, compareMoney, fakeCredential } from "@heniochos/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  type JobAdmission,
  type JobBook,
  type JobPlan,
  type JobUsage,
  ROUND_ONE_JOBS,
  admitJob,
  createJobBook,
  runJob,
} from "../src/jobs.js";

const usd = (text: string): Money => {
  const [whole = "0", fraction = ""] = text.split(".");
  return {
    currency: "USD",
    amount: { coefficient: String(BigInt(whole + fraction)), scale: fraction.length },
  };
};
/** Exactly equal amounts, across scales. */
const same = (a: Money | null | undefined, b: string): boolean =>
  a !== null && a !== undefined && compareMoney(a, usd(b)) === "equal";
const KEY = "ANTHROPIC_API_KEY";
/** Spec §3.8's synthetic rates: USD 0.10 and 0.50 per MTok, five times that past 100,000 prompt tokens. */
const PRICE = {
  inputPerMTok: usd("0.10"),
  outputPerMTok: usd("0.50"),
  tier: { inputTokens: 100_000, inputPerMTok: usd("0.50"), outputPerMTok: usd("2.50") },
};
/** One call's worst case is 8,192 × 0.10 + 1,024 × 0.50 per million tokens: USD 0.0013312, six calls 0.0079872. */
const PLAN: JobPlan = {
  id: "LV-10",
  gate: "GATE-LIVE-0",
  authorization: "release-g0",
  credentials: [KEY],
  routeCredential: KEY,
  trials: 2,
  callsPerTrial: 3,
  callBounds: { inputTokens: 8192, outputTokens: 1024 },
  price: PRICE,
  limits: { call: usd("0.01"), trial: usd("0.30"), job: usd("0.60") },
  childEnvNames: ["PATH", "LANG"],
};
const BOUNDED: JobUsage = { inputTokens: 8192, outputTokens: 1024 };

let root = "";
let book: JobBook;
const stopPaid = () => existsSync(join(root, "STOP-PAID"));
const present = (name: string) => name === KEY;
/** A change to the plan; an `undefined` member removes it. */
type PlanPatch = { readonly [K in keyof JobPlan]?: JobPlan[K] | undefined };
const admit = (plan: PlanPatch = {}, deps: { present?: (n: string) => boolean } = {}) =>
  admitJob({ ...PLAN, ...plan } as JobPlan, { book, present, stopPaid, ...deps });
const admitted = (plan: PlanPatch = {}): JobAdmission => {
  const a = admit(plan);
  if ("kind" in a) {
    throw new Error(`refused ${a.code}`);
  }
  return a;
};
const steps = (usage: JobUsage) => async () => usage;

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "testkit-jobs-")));
  book = createJobBook({ cap: usd("162") });
  expect(book.release("GATE-LIVE-0", usd("27.00"), "release-g0")).toBeNull();
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("job admission (AC1)", () => {
  it("admits a paid job under its gate's release, reserves its priced worst case, and records credential presence only", () => {
    const value = fakeCredential("anthropic-api-key", 7);
    const environment: Record<string, string> = { [KEY]: value };
    const a = admitJob(PLAN, { book, present: (n) => Object.hasOwn(environment, n), stopPaid });

    expect("kind" in a).toBe(false);
    const admission = a as JobAdmission;
    expect(admission.ref).toBe("LV-10/1");
    expect(same(admission.reserved, "0.0079872")).toBe(true);
    expect(admission.credentials).toEqual([{ name: KEY, provided: "yes" }]);
    expect(same(book.remaining("GATE-LIVE-0"), "26.9920128")).toBe(true);
    // The control holds the value, so the scan below can find it; the admission never does.
    expect(JSON.stringify(environment).includes(value)).toBe(true);
    expect(JSON.stringify(admission).includes(value)).toBe(false);
  });

  it.each([
    ["a job outside the round's list", { id: "LV-99" }, {}, "not_admitted", ["plan", "id"]],
    ["a job at a gate it does not run at", { id: "LV-04" }, {}, "not_admitted", ["plan", "id"]],
    [
      "no authorization",
      { authorization: undefined },
      {},
      "unauthorized",
      ["plan", "authorization"],
    ],
    [
      "another release's authorization",
      { authorization: "release-g1" },
      {},
      "unauthorized",
      ["plan", "authorization"],
    ],
    [
      "an unreleased gate",
      { gate: "GATE-LIVE-1" as const, authorization: "release-g0" },
      {},
      "unauthorized",
      ["plan", "authorization"],
    ],
    [
      "an unnamed route credential",
      { routeCredential: "OPENAI_API_KEY" },
      {},
      "secret_unbound",
      ["plan", "routeCredential"],
    ],
    [
      "a named credential not present",
      {},
      { present: () => false },
      "secret_unavailable",
      ["credentials", KEY],
    ],
    [
      "an unpriced output",
      { price: { inputPerMTok: usd("0.10") } },
      {},
      "budget_unpriced",
      ["plan", "price"],
    ],
    [
      "a prompt bound past a tier with no rates",
      {
        callBounds: { inputTokens: 200_000, outputTokens: 1 },
        price: {
          inputPerMTok: usd("0.10"),
          outputPerMTok: usd("0.50"),
          tier: { inputTokens: 100_000 },
        },
      },
      {},
      "budget_unpriced",
      ["plan", "price"],
    ],
    ["no hard limits", { limits: undefined }, {}, "budget_unpriced", ["plan", "limits"]],
    [
      "a worst case past the gate's release",
      { trials: 10_000, callsPerTrial: 3_000 },
      {},
      "budget_insufficient",
      ["aggregate", "GATE-LIVE-0"],
    ],
  ] as const)("refuses %s, typed, and reserves nothing", (_title, plan, deps, code, path) => {
    const before = book.remaining("GATE-LIVE-0");

    const refused = admit(plan as PlanPatch, deps);

    expect(refused).toMatchObject({ kind: "refused", code, path });
    expect(book.remaining("GATE-LIVE-0")).toEqual(before);
    expect(book.entry("LV-10/1")).toBeUndefined();
  });

  it("refuses every paid job while STOP-PAID is present, and admits a model-free one with no reservation", () => {
    writeFileSync(join(root, "STOP-PAID"), "");

    expect(admit()).toMatchObject({ kind: "refused", code: "forbidden", path: ["STOP-PAID"] });
    const free = admitted({ id: "LV-11", authorization: undefined, credentials: [] });
    expect(free).toMatchObject({ paid: false, reserved: null, credentials: [] });
  });

  it("holds the round's cap across gates and jobs: a release past the cap and a job past what is left are refused", () => {
    expect(book.release("GATE-LIVE-1", usd("135.01"), "release-g1")).toMatchObject({
      code: "budget_insufficient",
      path: ["cap"],
    });
    expect(book.release("GATE-LIVE-0", usd("1"), "again")).toMatchObject({
      code: "invalid_params",
    });
    const small = createJobBook({ cap: usd("162") });
    small.release("GATE-LIVE-0", usd("0.01"), "release-g0");
    const first = admitJob(PLAN, { book: small, present, stopPaid });
    const second = admitJob({ ...PLAN, id: "LV-01" }, { book: small, present, stopPaid });

    expect("kind" in first).toBe(false);
    expect(second).toMatchObject({
      code: "budget_insufficient",
      path: ["aggregate", "GATE-LIVE-0"],
    });
    expect(() => createJobBook({ cap: { currency: "EUR", amount: usd("1").amount } })).toThrow(
      RefusedError,
    );
  });
});

describe("running a job (AC1)", () => {
  it("runs every step, keeps the exact spend, and frees the unspent reservation at the end", async () => {
    const a = admitted();

    const record = await runJob(a, {
      book,
      stopPaid,
      step: steps({ inputTokens: 1000, outputTokens: 100 }),
    });

    expect(record).toMatchObject({ ref: "LV-10/1", outcome: "completed", steps: 6 });
    expect(same(record.spent, "0.0009")).toBe(true);
    expect(same(book.remaining("GATE-LIVE-0"), "26.9991")).toBe(true);
  });

  it.each([
    ["call", { limits: { call: usd("0.001"), trial: usd("0.30"), job: usd("0.60") } }, 0],
    ["trial", { limits: { call: usd("0.01"), trial: usd("0.003"), job: usd("0.60") } }, 2],
    ["job", { limits: { call: usd("0.01"), trial: usd("0.30"), job: usd("0.005") } }, 3],
  ] as const)(
    "stops at the %s limit, typed, before the step that could pass it",
    async (limit, plan, ran) => {
      const record = await runJob(admitted(plan), { book, stopPaid, step: steps(BOUNDED) });

      expect(record).toMatchObject({
        outcome: "stopped",
        steps: ran,
        reason: { code: "budget_exhausted", path: ["limits", limit] },
      });
    },
  );

  it("stops at the call limit after a call whose actual cost passes it", async () => {
    const record = await runJob(admitted(), {
      book,
      stopPaid,
      step: steps({ inputTokens: 50_000, outputTokens: 20_000 }),
    });

    expect(record).toMatchObject({
      outcome: "stopped",
      steps: 1,
      reason: { path: ["limits", "call"] },
    });
  });

  it("stops at the aggregate limit when another job's reservation leaves too little for the next step", async () => {
    const small = createJobBook({ cap: usd("162") });
    small.release("GATE-LIVE-0", usd("0.010"), "release-g0");
    const a = admitJob(PLAN, { book: small, present, stopPaid }) as JobAdmission;
    const other = admitJob(
      { ...PLAN, id: "LV-01", trials: 1, callsPerTrial: 1 },
      { book: small, present, stopPaid },
    );
    expect("kind" in other).toBe(false);

    const record = await runJob(a, {
      book: small,
      stopPaid,
      step: steps({ inputTokens: 16_384, outputTokens: 2048 }),
    });

    expect(record).toMatchObject({
      outcome: "stopped",
      steps: 3,
      reason: { code: "budget_exhausted", path: ["limits", "aggregate"] },
    });
  });

  it("reads STOP-PAID before every paid step: once present, no further step starts", async () => {
    let calls = 0;
    const step = async () => {
      calls += 1;
      writeFileSync(join(root, "STOP-PAID"), "");
      return BOUNDED;
    };

    const record = await runJob(admitted(), { book, stopPaid, step });

    expect(calls).toBe(1);
    expect(record).toMatchObject({
      outcome: "stopped",
      steps: 1,
      reason: { code: "forbidden", path: ["STOP-PAID"] },
    });
  });

  const UNTIERED = {
    inputPerMTok: usd("0.10"),
    outputPerMTok: usd("0.50"),
    tier: { inputTokens: 100_000 },
  };
  it.each([
    ["a usage count left out", PRICE, steps({ inputTokens: 10 })],
    [
      "a prompt past a tier the table does not price",
      UNTIERED,
      steps({ inputTokens: 100_001, outputTokens: 1 }),
    ],
    [
      "a step that throws",
      PRICE,
      async (): Promise<JobUsage> => Promise.reject(new Error("transport")),
    ],
  ] as const)(
    "holds the job on %s: its reservation stays, never counted as zero, until reconciled",
    async (_title, price, step) => {
      const a = admitted({ price });
      const left = book.remaining("GATE-LIVE-0");

      const record = await runJob(a, { book, stopPaid, step });

      expect(record).toMatchObject({
        outcome: "held",
        steps: 1,
        reason: { code: "reservation_held", path: ["trial", 1, "call", 1] },
      });
      expect(book.entry(a.ref)).toMatchObject({ isHeld: true });
      expect(book.remaining("GATE-LIVE-0")).toEqual(left);
      expect(book.reconcile(a.ref, usd("0.002"))).toBeNull();
      expect(book.entry(a.ref)).toMatchObject({ isHeld: false });
      expect(same(book.remaining("GATE-LIVE-0"), "26.998")).toBe(true);
    },
  );

  it("runs an admission once: a second run, or a held job's, starts no step and leaves the book as it was", async () => {
    const a = admitted();
    const held = await runJob(a, { book, stopPaid, step: steps({ inputTokens: 10 }) });
    const left = book.remaining("GATE-LIVE-0");
    let calls = 0;

    const again = await runJob(a, { book, stopPaid, step: async () => ((calls += 1), BOUNDED) });

    expect(held.outcome).toBe("held");
    expect(again).toMatchObject({ outcome: "stopped", steps: 0, reason: { code: "not_admitted" } });
    expect(calls).toBe(0);
    expect(book.entry(a.ref)).toMatchObject({ isHeld: true });
    expect(book.remaining("GATE-LIVE-0")).toEqual(left);
    expect(admitted().ref).toBe("LV-10/2");
  });

  it("runs a model-free job's steps without a price, a reservation or a STOP-PAID read", async () => {
    writeFileSync(join(root, "STOP-PAID"), "");
    const a = admitted({ id: "LV-11", credentials: [] });

    const record = await runJob(a, { book, stopPaid, step: steps({}) });

    expect(record).toMatchObject({ outcome: "completed", steps: 6, reserved: null });
  });
});

describe("the round's finite job list (AC4)", () => {
  it("is frozen and enumerable, lists the live core's four parts, and names both witnesses", () => {
    const ids = ROUND_ONE_JOBS.jobs.map((j) => j.id);

    expect(Object.isFrozen(ROUND_ONE_JOBS.jobs)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^LV-(0[1-9]|1[0-3])$/u.test(id))).toBe(true);
    expect(ROUND_ONE_JOBS.core).toEqual(["model", "sandbox", "ledger", "evals"]);
    expect(ROUND_ONE_JOBS.witnesses).toEqual({ standalone: "S-HR1", composed: "reference-agent" });
    expect(ROUND_ONE_JOBS.jobs.every((j) => j.gates.length > 0)).toBe(true);
    expect(ROUND_ONE_JOBS.jobs.find((j) => j.id === "LV-01")?.gates).toEqual([
      "GATE-LIVE-0",
      "GATE-LIVE-1",
    ]);
  });
});
