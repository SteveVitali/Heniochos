// Synthetic runs for T38's projection and P-live suites and kit cases. Every value is a fixture:
// ids, digests and bodies are made up, and the model drafts carry T21's fixture content reference.
import type { RunRef, StoreScope } from "@heniochos/contracts";
import type { EventDraft, RunHeader } from "@heniochos/contracts/run";
import type { LedgerWriter, RunLedger } from "@heniochos/ledger";
import { STATED_DRAFTS } from "./drafts.fixture.js";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t38",
  storeEpoch: 0,
} as StoreScope;
export const HEADER = {
  conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
/** A hand-rolled loop's producer, which may append the standard kinds (ADR-103). */
export const PRODUCERS = [{ part: "_t38" }] as const;
export const COMPLETED = {
  kind: "completed",
  reason: "answered",
  cause: "subject",
  verification: { required: false, status: "not-run" },
};
export const requested = (call: number) =>
  ({
    ...STATED_DRAFTS["model.call.requested"],
    payload: { ...STATED_DRAFTS["model.call.requested"].payload, call },
  }) as unknown as EventDraft;
export const completed = (call: number) =>
  ({
    ...STATED_DRAFTS["model.call.completed"],
    payload: { ...STATED_DRAFTS["model.call.completed"].payload, call },
  }) as unknown as EventDraft;
export const failed = (call: number) =>
  ({
    kind: "model.call.failed",
    schema: {
      id: "heniochos/model/call-failed@1",
      digest: STATED_DRAFTS["model.call.completed"].schema.digest,
    },
    scope: { turn: 1, step: 1 },
    payload: { call, attempt: 1, error: { class: "aborted", retryable: true } },
  }) as unknown as EventDraft;
export const terminal = (): EventDraft =>
  ({
    kind: "ledger.run.completed",
    schema: {
      id: "heniochos/terminal-outcome@1",
      digest: STATED_DRAFTS["model.call.completed"].schema.digest,
    },
    payload: COMPLETED,
  }) as EventDraft;

export async function open(ledger: RunLedger): Promise<LedgerWriter> {
  const w = await ledger.createRun(HEADER, PRODUCERS);
  if (!w.ok) {
    throw new Error(`createRun refused: ${w.error.code}`);
  }
  return w.value;
}
export async function append(w: LedgerWriter, group: readonly EventDraft[]): Promise<void> {
  const r = await w.tryAppend(group);
  if (!r.ok) {
    throw new Error(
      `append refused: ${r.error.code}${"reason" in r.error ? ` ${String(r.error.reason)}` : ""}`,
    );
  }
}

/** Two runs, their commits interleaved: A makes two calls (one fails) and completes; B makes one call and stays open. */
export async function twoRuns(ledger: RunLedger): Promise<readonly RunRef[]> {
  const a = await open(ledger);
  const b = await open(ledger);
  await append(a, [requested(1)]);
  await append(b, [requested(1), completed(1)]);
  await append(a, [failed(1)]);
  await append(a, [requested(2), completed(2)]);
  await append(a, [terminal()]);
  return [a.run, b.run];
}
