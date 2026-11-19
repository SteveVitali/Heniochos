// T36 deliverable 7 and the meter's construction (SD-066; ADR-151): the journal's kinds are stated and
// budget-owned with derived maxima, their schemas are the committed bodies, the meter's vocabularies are
// the bodies' own, the memory journal never claims durability, and the meter refuses what it cannot meter.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { digest, kindTable } from "@heniochos/contracts";
import {
  BUDGET_EVENT_SCHEMAS,
  CLOSURE_POOLS,
  UNCERTAIN_CAUSES,
  createBudgetMeter,
  createMemoryJournal,
  requestCommitter,
} from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  ACCOUNTING,
  CONFIG,
  RUN_STREAM,
  TEST_KEY,
  meterOver,
  op,
  reservation,
} from "./fixtures/meter.fixture.js";

const schema = (name: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../contracts/schemas/budget-${name}.1.json`, import.meta.url)),
      "utf8",
    ),
  ) as Record<string, unknown>;
const thrown = (f: () => unknown): string | undefined => {
  try {
    f();
    return undefined;
  } catch (e) {
    return (e as { code?: string }).code;
  }
};

describe("the journal's kinds and bodies", () => {
  it("names each committed body schema by its id and file digest, and each kind is stated, budget-owned and on the control stream", () => {
    for (const [kind, s] of Object.entries(BUDGET_EVENT_SCHEMAS)) {
      const committed = schema(s.id.replace("heniochos/budget-", "").replace("@1", ""));
      expect([committed.$id, (digest(committed) as { value: string }).value], kind).toEqual([
        s.id,
        s.digest,
      ]);
      const spec = kindTable.find((k) => k.kind === kind);
      expect(
        [spec?.owner, spec?.tier, typeof spec?.maxBodyBytes, spec?.streams.includes("control")],
        kind,
      ).toEqual(["budget", "C0", "number", true]);
    }
  });
  it("uses the bodies' own vocabularies for the uncertain causes and the closure pools", () => {
    const held = schema("reservation-held") as {
      properties: { cause: { anyOf: { const: string }[] } };
    };
    expect(held.properties.cause.anyOf.map((x) => x.const).sort()).toEqual(
      [...UNCERTAIN_CAUSES].sort(),
    );
    const opened = schema("account-opened") as {
      properties: { closure: { properties: Record<string, unknown> } };
    };
    expect(Object.keys(opened.properties.closure.properties).sort()).toEqual(
      [...CLOSURE_POOLS].sort(),
    );
  });
});

describe("the memory journal", () => {
  it("is volatile: it never claims a durable commit, and refuses a stream that is not an accounting control stream", () => {
    expect(createMemoryJournal({ stream: ACCOUNTING }).capabilities()).toEqual({
      durable: false,
      fencedCAS: true,
      atomicCursorAndBalance: true,
      atomicTransfer: false,
      postTerminalEvidence: false,
      limits: "unknown",
    });
    expect(thrown(() => createMemoryJournal({ stream: RUN_STREAM }))).toBe(
      "budget/journal_stream_invalid",
    );
  });
  it("commits only at the revision an entry names, and an aborted call writes nothing", async () => {
    const journal = createMemoryJournal({ stream: ACCOUNTING });
    const m = meterOver(journal);
    await m.open(op(0));
    const aborted = AbortSignal.abort();
    await expect(
      m.reserve(reservation("res-1", { model_calls: "1" }, 0), op(1), { signal: aborted }),
    ).rejects.toThrow();
    expect(journal.entries().length).toBe(1);
    const [entry] = journal.entries();
    expect(await journal.transact(entry?.entry as never)).toEqual({
      kind: "conflict",
      revision: 0,
    });
  });
});

describe("the meter's construction and account boundary", () => {
  it("refuses a missing seam, an allocation that is not additive, closure pools beyond the allocation and a short request key", () => {
    const journal = createMemoryJournal({ stream: ACCOUNTING });
    const commit = requestCommitter(TEST_KEY, 0);
    expect(thrown(() => createBudgetMeter(CONFIG, { journal, commit: undefined as never }))).toBe(
      "budget/seam_missing",
    );
    expect(
      thrown(() =>
        createBudgetMeter({ ...CONFIG, allocation: { depth: "3" } }, { journal, commit }),
      ),
    ).toBe("budget/config_invalid");
    expect(
      thrown(() =>
        createBudgetMeter(
          { ...CONFIG, closure: { failure: { ledger_events: "101" } } },
          { journal, commit },
        ),
      ),
    ).toBe("budget/config_invalid");
    expect(thrown(() => requestCommitter(new Uint8Array(8), 0))).toBe("budget/request_key_invalid");
  });
  it("answers only for the account it opened, and refuses a non-additive or unbudgeted key", async () => {
    const m = meterOver(createMemoryJournal({ stream: ACCOUNTING }));
    await expect(
      m.reserve(reservation("res-1", { model_calls: "1" }, 0), op(1)),
    ).rejects.toMatchObject({ code: "budget/account_not_open" });
    expect(await m.view(ACCOUNT)).toMatchObject({ kind: "refused", code: "account_not_open" });
    await m.open(op(0));
    await expect(
      m.reserve(
        {
          ...reservation("res-1", { model_calls: "1" }, 0),
          account: { ...ACCOUNT, id: "acct-other" } as never,
        },
        op(1),
      ),
    ).rejects.toMatchObject({ code: "budget/account_unknown" });
    const gauge = await m.reserve(reservation("res-1", { live_sandboxes: "1" }, 0), op(2));
    const unbudgeted = await m.reserve(reservation("res-1", { tool_calls: "1" }, 0), op(3));
    const empty = await m.reserve(reservation("res-1", {}, 0), op(4));
    const pool = await m.reserveClosure(
      { ...reservation("res-1", { ledger_events: "1" }, 0), pool: "spare" as never },
      op(5),
    );
    expect(
      [gauge, unbudgeted, empty, pool].map((o) => (o.kind === "refused" ? o.reason.code : o.kind)),
    ).toEqual(["dimension_not_additive", "dimension_unbudgeted", "amount_invalid", "pool_unknown"]);
  });
  it("commits an opening to everything it opens with: another allocation under the same operation conflicts", async () => {
    const journal = createMemoryJournal({ stream: ACCOUNTING });
    await meterOver(journal).open(op(0));
    const other = meterOver(journal, undefined, {
      ...CONFIG,
      allocation: { ...CONFIG.allocation, model_calls: "99" },
    });
    const conflict = await other.open(op(0));
    expect(conflict.kind === "refused" && conflict.reason.code).toBe("operation_conflict");
  });
});
