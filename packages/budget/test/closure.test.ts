// T36 AC5 (REQ-OBS-324) and AC6's oversized-result half (REQ-OBS-325): an atomic-closure claim needs
// the journal's public limits and every transition's serialized maximum, which the journal's own kinds
// have, derived from their committed bodies; an oversized post-dispatch result closes by a bounded
// reference, and its producer runs once.
import { type AccountRef, type JsonValue, type RecordRef, kindTable } from "@heniochos/contracts";
import type { ClosureDemand, ClosureProfile, JournalLimits } from "@heniochos/contracts/run";
import {
  BUDGET_EVENT_SCHEMAS,
  admitClosure,
  closeResult,
  createMemoryJournal,
} from "@heniochos/budget";
import { describe, expect, it } from "vitest";
import { ACCOUNT, ACCOUNTING, H, RUN_STREAM } from "./fixtures/meter.fixture.js";

const LIMITS = {
  maxEventsPerGroup: 64,
  maxMetadataBytesPerGroup: 262_144,
  maxEncryptedContentBytesPerGroup: 16_777_216,
  maxRecordBytes: 65_536,
} as JournalLimits;
const max = (kind: keyof typeof BUDGET_EVENT_SCHEMAS) =>
  kindTable.find((k) => k.kind === kind)?.maxBodyBytes as number;
const RECONCILED = BUDGET_EVENT_SCHEMAS["budget.account.reconciled"];
const HELD = BUDGET_EVENT_SCHEMAS["budget.reservation.held"];
const profile = (over: Partial<ClosureProfile> = {}): ClosureProfile =>
  ({
    identity: { digest: H("1"), schema: { id: "heniochos/closure-profile@1", digest: H("2") } },
    serializer: { digest: H("3"), schema: { id: "heniochos/serializer@1", digest: H("4") } },
    maxAttempts: 1,
    limits: LIMITS,
    maxFrontierSlots: 1,
    maxOpenEffects: 0,
    maxOpenChildren: 0,
    maxPendingApprovals: 0,
    maxPendingInputs: 0,
    maxResidualEntriesPerPage: 1,
    maxResidualPages: 1,
    terminalClasses: ["completed", "failed"],
    transitions: [
      { schema: RECONCILED, multiplicity: 2, maxEncodedBytes: max("budget.account.reconciled") },
      { schema: HELD, multiplicity: 1, maxEncodedBytes: max("budget.reservation.held") },
    ],
    protected: { events: 6, metadataBytes: 65_536, contentBytes: 0, work: ACCOUNT as AccountRef },
    ...over,
  }) as ClosureProfile;
const DEMAND = {
  feature: "budget.closure",
  transitions: [
    { schema: RECONCILED, multiplicity: 2 },
    { schema: HELD, multiplicity: 1 },
  ],
  frontier: {
    openEffects: 0,
    openChildren: 0,
    pendingApprovals: 0,
    pendingInputs: 0,
    frontierSlots: 0,
  },
} as ClosureDemand;
const journal = (limits?: JournalLimits) =>
  createMemoryJournal({ stream: ACCOUNTING, ...(limits ? { limits } : {}) });

describe("an atomic-closure claim (AC5)", () => {
  it("is refused journal_limits_unknown when the journal states no limits", () => {
    expect(admitClosure(journal().capabilities(), profile(), DEMAND)).toMatchObject({
      kind: "refused",
      code: "journal_limits_unknown",
    });
  });
  it("is refused closure_maximum_unknown when any declared transition's serialized maximum is unknown, demanded or not", () => {
    const unknown = profile({
      transitions: [
        ...profile().transitions,
        {
          schema: { id: "heniochos/other@1", digest: H("5") },
          multiplicity: 1,
          maxEncodedBytes: "unknown",
        },
      ],
    });
    expect(admitClosure(journal(LIMITS).capabilities(), unknown, DEMAND)).toMatchObject({
      kind: "refused",
      code: "closure_maximum_unknown",
      path: ["profile", "transitions", 2],
    });
  });
  it("is admitted with both present, over the maxima the journal's kinds derive from their committed bodies", () => {
    expect(
      [max("budget.account.reconciled"), max("budget.reservation.held")].every(
        (n) => Number.isSafeInteger(n) && n <= LIMITS.maxRecordBytes,
      ),
    ).toBe(true);
    expect(admitClosure(journal(LIMITS).capabilities(), profile(), DEMAND)).toEqual({
      kind: "fits",
      protectedEvents: 3,
      protectedBytes: 2 * max("budget.account.reconciled") + max("budget.reservation.held"),
    });
  });
  it("is refused with T9's typed reason when the profile assumes limits the journal does not give", () => {
    expect(
      admitClosure(
        journal({ ...LIMITS, maxRecordBytes: 1024 } as JournalLimits).capabilities(),
        profile(),
        DEMAND,
      ),
    ).toMatchObject({ kind: "refused", code: "closure_limits_exceed_store" });
  });
});

describe("an oversized post-dispatch result (AC6)", () => {
  const receipt = { stream: RUN_STREAM, seq: 7, hash: H("7") } as RecordRef;
  it("closes by a bounded reference to its authoritative receipt, and its producer is not called again", () => {
    let calls = 0;
    const produce = (): JsonValue => ((calls += 1), { text: "x".repeat(4096) });
    const result = produce();
    const closed = closeResult(result, receipt, {
      ...LIMITS,
      maxRecordBytes: 1024,
    } as JournalLimits);
    expect(
      closed.ok &&
        closed.value.kind === "reference" &&
        closed.value.receipt === receipt &&
        closed.value.bytes > 1024 &&
        JSON.stringify(closed.value).length < 1024,
    ).toBe(true);
    expect(calls).toBe(1);
  });
  it("closes inline when its record fits, and by reference when the journal's limits are unknown", () => {
    expect(closeResult({ ok: true }, receipt, LIMITS)).toEqual({
      ok: true,
      value: { kind: "inline", result: { ok: true }, bytes: 11 },
    });
    expect(closeResult({ ok: true }, receipt, "unknown")).toMatchObject({
      ok: true,
      value: { kind: "reference", receipt },
    });
  });
});
