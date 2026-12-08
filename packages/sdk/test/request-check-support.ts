// T94n.4c's composed fixtures (ADR-351): a run's model-request decisions and requests read back from its
// committed records, their order, and AC6's scans for the fake key's value, as booleans so no value is
// printed. Fake credentials only.
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import { type Composed, KEY, eventsOf, ofKind } from "./composed-support.js";
import { storeOf } from "./flow-support.js";

export const utf8 = (b: unknown) =>
  typeof b === "string" ? b : new TextDecoder().decode(b as Uint8Array | undefined);
type Payload = {
  readonly subject?: string;
  readonly verdict?: string;
  readonly basis?: string;
  readonly call?: number;
  readonly attempt?: number;
  readonly errorClass?: string;
  readonly request?: { readonly call?: number; readonly attempt?: number; readonly digest: string };
};
export const payloadOf = (e: { readonly payload: unknown }) => e.payload as Payload;
export const isRequestDecision = (e: EventEnvelope) =>
  e.kind === "authority.decision.recorded" && payloadOf(e).subject === "model-request";
/**
 * A `model.call.requested`'s body sent, by its keyed digest: the `derived.content` of the last flow fact
 * before the record in `events`, which the hook commits first. At revision 2 its `request` names the chunk
 * manifest (T94n.6; ADR-355).
 */
export const bodyOf = (events: readonly EventEnvelope[], e: EventEnvelope) =>
  (
    events.findLast((x) => x.kind === "flow.context.bound" && x.seq < e.seq)?.payload as
      { readonly derived?: { readonly content?: { readonly digest?: string } } } | undefined
  )?.derived?.content?.digest;
/** A model-request decision's request: its call, attempt and keyed digest. */
export const requestOf = (e: EventEnvelope) => {
  const p = payloadOf(e);
  return { call: p.request?.call, attempt: p.request?.attempt, digest: p.request?.digest };
};
/** A `model.call.requested`'s request in `events`, as a decision names it: its call, attempt and body's keyed digest. */
export const recordOf = (events: readonly EventEnvelope[]) => (e: EventEnvelope) => {
  const p = payloadOf(e);
  return { call: p.call, attempt: p.attempt, digest: bodyOf(events, e) };
};
const TOKENS: Readonly<Record<string, string>> = {
  "flow.context.bound": "context",
  "model.call.requested": "requested",
};
/** A record's order token: a flow fact, a request's record, or a model-request decision's verdict. */
export const tokenOf = (e: EventEnvelope): string[] => {
  const t = TOKENS[e.kind];
  if (t !== undefined) {
    return [t];
  }
  return isRequestDecision(e) ? [payloadOf(e).verdict ?? ""] : [];
};
/** Run `run`'s model-request decisions and requests, its decision-order tokens, and where the key would show. */
export async function recordsOf(k: Composed, run: RunRef) {
  const events = await eventsOf(k, run);
  const scan = scanStoreFiles(storeOf(k), [new TextEncoder().encode(KEY)]);
  return {
    events,
    decided: events.filter(isRequestDecision).map(requestOf),
    verdicts: events.filter(isRequestDecision).map((e) => payloadOf(e).verdict),
    requested: ofKind(events, "model.call.requested").map(recordOf(events)),
    // Each request's flow fact, its decision's verdict and its record, in commit order.
    order: events.flatMap(tokenOf),
    leaked: {
      records: JSON.stringify(events).includes(KEY),
      // A scan that read no file finds nothing, so it counts as a leak.
      store: scan.files.length === 0 || scan.findings.length > 0,
      requests: [...k.bodies.map(utf8), JSON.stringify(k.heads)].some((t) => t.includes(KEY)),
    },
  };
}
export const NONE = { records: false, store: false, requests: false };
