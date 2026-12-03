// Shared fixtures for T94m.1's custody facts (ADR-329). The world is T94h's engine world over the
// scope's SQLite store and T94a's one sidecar under a per-test temporary root, with custody's `kek-file`
// provider there. A freeze record is governance's own `data.erase.frozen`, from a quiesce of a scope no
// run holds; the evidence an erase coordinator brings is T71's form, with the observed root exclusion.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  type EventEnvelope,
  type RecordRef,
  type StreamRef,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { ErasureScopeRef, ScopeFreeze } from "@heniochos/contracts/authority";
import type { CustodyKeystore, DestructionEvidence } from "@heniochos/keystore";
import type { Composed } from "./composed-support.js";
import { ROOTS, streamOf } from "./governance-support.js";
import { SCOPE } from "./live-support.js";

/** The store's custody control stream, as ADR-329 names it. */
export const CUSTODY_STREAM = {
  kind: "control",
  ref: { scope: SCOPE, partition: "keystore", domain: "custody", stream: "keystore-custody" },
} as StreamRef;
/** Every custody fact on the store's custody stream. */
export const factsOf = (k: Composed): Promise<EventEnvelope[]> => streamOf(k, CUSTODY_STREAM);
/** The number of facts of each kind. */
export const tally = (facts: readonly EventEnvelope[]) =>
  facts.reduce<Record<string, number>>((t, e) => ({ ...t, [e.kind]: (t[e.kind] ?? 0) + 1 }), {});

/** The started composition's keystore port, store and governance. */
export function started(k: Composed) {
  const [keystore, store, governance] = [k.c.keystore(), k.c.store(), k.c.governance()];
  if (!keystore.ok || !store.ok || !governance.ok) {
    throw new Error("the composition is not started");
  }
  return { keystore: keystore.value, store: store.value, governance: governance.value };
}
/** A freeze of `erasureScope`, which no run holds: governance's own `data.erase.frozen` record. */
export async function frozen(k: Composed, erasureScope: string): Promise<ScopeFreeze> {
  const scope = { scope: SCOPE, erasureScope } as ErasureScopeRef;
  const q = await started(k).governance.quiesce({
    scope,
    reason: "user_request",
    by: "principal-1",
  });
  if (!q.ok || q.value.kind !== "quiesced") {
    throw new Error("the quiesce did not complete");
  }
  return q.value.freezes[0] as ScopeFreeze;
}
/** T83's evidence for a freeze no run holds, whose recorder answers `record` (a stand-in ref by default). */
export const evidenceOf = (
  record: DestructionEvidence["record"] = async () =>
    (ROOTS as { readonly evidence: readonly RecordRef[] }).evidence[0] as RecordRef,
): DestructionEvidence => ({ holders: [], rootExclusion: ROOTS, record });

/** `call`'s answer, after the order of the custody stream's commits and the answer, on the store's wake-ups. */
export async function ordered<T>(k: Composed, call: () => Promise<T>) {
  const order: string[] = [];
  const off = started(k).store.ledger.onCommit((w) => {
    const ref = w.stream.ref as { domain?: string };
    if (w.stream.kind === "control" && ref.domain === "custody") {
      order.push("commit");
    }
  });
  try {
    const answer = await call();
    order.push("answer");
    return { answer, order };
  } finally {
    off();
  }
}
/** The custody report's KEK epoch and a grant-token MAC's master generation, as custody holds them now. */
export async function custodyState(port: CustodyKeystore) {
  const report = await port.custody();
  const minted = await port.mac.mint("grant-token", "subject-1", new Uint8Array([1]));
  return {
    epoch: "epoch" in report ? report.epoch : -1,
    generation: minted.kind === "minted" ? minted.token.generation : -1,
  };
}

const committed = (kind: string) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../../contracts/schemas/keystore/${kind.split(".").slice(1).join("-")}.1.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as never;
/** Whether a fact's body is valid against its committed schema. */
export const valid = (e: EventEnvelope): boolean =>
  ((n) => n.ok && validator(n.value)(e.payload).ok)(normalizeSchema(committed(e.kind)));
/** Every file under `dir` whose name is a KEK's, recursively. */
export const kekFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory()
      ? kekFiles(join(dir, d.name))
      : /^kek-\d+\.(key|pending)$/u.test(d.name)
        ? [join(dir, d.name)]
        : [],
  );
/** The written forms of a file's bytes that a body could hold: hex in both cases, base64 and base64url. */
export const formsOf = (file: string): string[] => {
  const b = readFileSync(file);
  return [
    b.toString("hex"),
    b.toString("hex").toUpperCase(),
    b.toString("base64"),
    b.toString("base64url"),
  ];
};
