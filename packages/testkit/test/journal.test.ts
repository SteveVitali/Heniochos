// T100c deliverables 5 and 6 (ADR-396): the job book's journal, which restores the book in another
// process, and LV-08 at GATE-LIVE-0. Every plan, price and step is synthetic (spec §3.8's rates).
import { type Money, RefusedError } from "@heniochos/contracts";
import { describe, expect, it } from "vitest";
import {
  type JobBook,
  type JobJournal,
  type JobPlan,
  ROUND_ONE_JOBS,
  admitJob,
  createJobBook,
  runJob,
} from "../src/jobs.js";

const usd = (coefficient: string, scale = 2): Money => ({
  currency: "USD",
  amount: { coefficient, scale },
});
const KEY = "ANTHROPIC_API_KEY";
const PLAN: JobPlan = {
  id: "LV-10",
  gate: "GATE-LIVE-0",
  authorization: "release-g0",
  credentials: [KEY],
  routeCredential: KEY,
  trials: 1,
  callsPerTrial: 2,
  callBounds: { inputTokens: 8192, outputTokens: 1024 },
  price: { inputPerMTok: usd("10"), outputPerMTok: usd("50") },
  limits: { call: usd("1"), trial: usd("30"), job: usd("60") },
  childEnvNames: [],
};
const deps = (book: JobBook) => ({ book, present: () => true, stopPaid: () => false });
const admit = (book: JobBook, plan: Partial<JobPlan> = {}) =>
  admitJob({ ...PLAN, ...plan }, deps(book));
const verdict = (r: ReturnType<typeof admitJob>) =>
  "kind" in r ? [r.code, r.path] : [r.ref, r.reserved];
/** A book with GATE-LIVE-0 released: one job held (its step throws), one completed, one admitted. */
async function used(): Promise<JobBook> {
  const book = createJobBook({ cap: usd("16200") });
  expect(book.release("GATE-LIVE-0", usd("2700"), "release-g0")).toBeNull();
  for (const step of [
    () => Promise.reject(new Error("unsettled")),
    () => Promise.resolve({ inputTokens: 100, outputTokens: 10 }),
  ]) {
    const a = admit(book);
    expect("kind" in a).toBe(false);
    await runJob(a as Exclude<typeof a, { kind: string }>, { ...deps(book), step });
  }
  expect("kind" in admit(book, { id: "LV-02" })).toBe(false);
  return book;
}
const restore = (journal: unknown) => () =>
  createJobBook({ cap: usd("16200"), journal: journal as JobJournal });
const refusedAt = (journal: unknown) => {
  try {
    restore(journal)();
  } catch (e) {
    return e instanceof RefusedError ? [e.refusal.code, e.refusal.path] : String(e);
  }
  return "restored";
};

describe("the job book's journal (T100c deliverable 5; ADR-384's revisit trigger)", () => {
  it("is a frozen copy from which the book is restored: the same shares, entries and next admission", async () => {
    const book = await used();
    const journal = book.journal();
    expect(Object.isFrozen(journal.entries[0]?.reserved.amount)).toBe(true);
    expect(journal.releases).toEqual([
      { gate: "GATE-LIVE-0", amount: usd("2700"), reference: "release-g0" },
    ]);
    expect(journal.entries.map((e) => [e.ref, e.isHeld, e.hasEnded])).toEqual([
      ["LV-10/1", true, true],
      ["LV-10/2", false, true],
      ["LV-02/1", false, false],
    ]);
    const again = restore(journal)();
    expect(again.journal()).toEqual(journal);
    for (const gate of ["GATE-LIVE-0", "GATE-LIVE-1"] as const) {
      expect(again.remaining(gate)).toEqual(book.remaining(gate));
    }
    for (const ref of ["LV-10/1", "LV-10/2", "LV-02/1"]) {
      expect(again.entry(ref)).toEqual(book.entry(ref));
    }
    expect(verdict(admit(again))).toEqual(verdict(admit(book)));
    expect(verdict(admit(again, { trials: 20_000 }))).toEqual(
      verdict(admit(book, { trials: 20_000 })),
    );
    expect(again.reconcile("LV-10/1", usd("1"))).toBeNull();
  });

  it("refuses a journal that does not replay, invalid_params at its place", async () => {
    const journal = (await used()).journal();
    const [held, done] = journal.entries;
    const g0 = journal.releases[0];
    expect(refusedAt({ releases: journal.releases })).toEqual(["invalid_params", ["journal"]]);
    for (const [releases, entries, at] of [
      [[g0, g0], [], ["releases", 1]],
      [[{ ...g0, amount: usd("16201") }], [], ["releases", 0]],
      [[{ ...g0, gate: "GATE-LIVE-2" }], [], ["releases", 0]],
      [[g0], [held, held], ["entries", 1]],
      [[g0], [done], ["entries", 0]],
      [[], [held], ["entries", 0]],
      [[g0], [{ ...held, spent: { currency: "EUR", amount: usd("1").amount } }], ["entries", 0]],
      [[g0], [{ ...held, hasEnded: false }], ["entries", 0]],
    ] as const) {
      expect(refusedAt({ releases, entries }), JSON.stringify(at)).toEqual([
        "invalid_params",
        ["journal", ...at],
      ]);
    }
  });
});

describe("LV-08 at GATE-LIVE-0 (T100c deliverable 6; ruling 2 for T100, point 12)", () => {
  it("lists LV-08 at both gates, model-free, and admits its GATE-LIVE-0 job with no reservation", () => {
    const book = createJobBook({ cap: usd("16200") });
    const lv08 = { id: "LV-08", credentials: [] };
    expect(verdict(admit(book, lv08))).toEqual(["LV-08/1", null]);
    expect(book.journal().entries).toEqual([]);
    expect(ROUND_ONE_JOBS.jobs.find((j) => j.id === "LV-08")).toEqual({
      id: "LV-08",
      gates: ["GATE-LIVE-0", "GATE-LIVE-1"],
      paid: false,
    });
  });
});
