// Shared fixtures for T94l's content release, governance and erasure tests (ADR-324, ADR-325). Each
// world is T94h's engine world (engine-support.ts) over the scope's SQLite store and T94a's one sidecar
// under a per-test temporary root, with custody's `kek-file` provider there. An export destination is a
// fixture under that root: it writes each delivered chunk to a file of its own and answers its erasure.
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ContentRef, EventEnvelope, RunRef, StreamRef } from "@heniochos/contracts";
import { systemStream } from "@heniochos/ledger";
import type { ExportDestination } from "@heniochos/sdk";
import type { Composed } from "./composed-support.js";
import type { Answer } from "./engine-support.js";
import { SCOPE } from "./live-support.js";

export const TASK = { parts: [{ kind: "text", text: "make the tests pass" }] };
export const start = (operationId: string, task?: object) => ({
  operationId,
  definition: { tag: "coding" },
  ...(task ? { task } : {}),
});
/** A refused answer's code: a mutation's refusal, or an error's. */
export const codeOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ??
  (a.error?.data as { code?: string } | undefined)?.code ??
  a.error?.code;
export const taskOf = (es: readonly EventEnvelope[]) =>
  (es.find((x) => x.kind === "ledger.run.created")?.payload as { task: ContentRef }).task;
/** The observed root exclusion an erase presents (T71's form). */
export const ROOTS = {
  observed: true,
  evidence: [
    {
      stream: {
        kind: "control",
        ref: { scope: SCOPE, partition: "p-1", domain: "custody", stream: "c-1" },
      },
      seq: 1,
      hash: `sha256:${"9".repeat(64)}`,
    },
  ],
} as never;

/** A fixture destination under `root`: each chunk appended to its own file; its erasure answers `outcome`. */
export function destination(
  root: string,
  id: string,
  outcome: "verified_deleted" | "failed" = "verified_deleted",
): ExportDestination & { readonly file: string; readonly erased: string[] } {
  const dir = join(root, "exports");
  const file = join(dir, id);
  const erased: string[] = [];
  return {
    id,
    file,
    erased,
    deliver: async (chunk) => {
      mkdirSync(dir, { recursive: true });
      appendFileSync(file, chunk);
    },
    erase: async (request) => (erased.push(request.operation), { outcome }),
  };
}
/** Whether a fixture destination received any byte. */
export const received = (d: { readonly file: string }) => existsSync(d.file);

/** Every record of `stream` in the composition's store. */
export async function streamOf(k: Composed, stream: StreamRef): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for await (const e of store.value.ledger.reader.stream(stream)) {
      out.push(e);
    }
  }
  return out;
}
/** The store's system stream: the provenance index and every governance fact. */
export const systemOf = (k: Composed) => streamOf(k, systemStream(SCOPE));
/** The host owner's content-disclosure stream, where the release records each decision (ADR-324). */
export const disclosuresOf = (k: Composed) =>
  streamOf(k, {
    kind: "control",
    ref: {
      scope: SCOPE,
      partition: "principal-1",
      domain: "authority",
      stream: "content-disclosure",
    },
  } as StreamRef);
/** The erasure scope of `run`. */
export async function scopeOf(k: Composed, run: RunRef) {
  const store = k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  return store.value.ledger.reader.erasureScope(run);
}
