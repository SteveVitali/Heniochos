// T94o AC3's run (ADR-365): the reference agent under an envelope bounding steps and model calls at
// 5 (`composed-spend.test.ts`' `enveloped` form), with four read turns and its final answer, so
// `steps` warns at the fourth step's directive and `model_calls` after the fourth call's
// consumption. Each request is read as sent, its budget lines, and as stored, its assembly record's
// notices. Over the scope's SQLite store and T94a's one sidecar; the model replays scripted
// exchanges. It loads no guard: it takes the guard of the test that imports it.
import type { EventEnvelope } from "@heniochos/contracts";
import type { AssemblyArtifact } from "@heniochos/context";
import { referenceCodingDefinition } from "@heniochos/sdk";
import {
  type Block,
  type Composed,
  MODEL,
  composed,
  install,
  ofKind,
  runScripted,
} from "./composed-support.js";

const coding = () => referenceCodingDefinition({ model: MODEL });
/** The reference agent with its envelope's budget overridden by `set`. */
const enveloped = (set: object) => {
  const d = coding();
  return {
    ...d,
    plan: {
      ...d.plan,
      bindings: { ...d.plan.bindings, envelope: { profile: "default@1", set: { budget: set } } },
    },
  } as typeof d;
};
const read = (id: string): Block => ({ tool: "read", id, input: { path: "src/a.txt" } });
/** A budget notice's line as the body carries it, inside a JSON string. */
const LINE = /Budget: [^"\\]* remaining\./gu;

/**
 * One request: its record's seq, the budget lines its body carries, and its assembly record's
 * notices.
 */
export interface NoticedRequest {
  readonly seq: number;
  readonly lines: readonly string[];
  readonly notices: AssemblyArtifact["record"]["notices"];
}
/** The stored assembly a `model.call.requested` names. */
async function assemblyOf(k: Composed, e: EventEnvelope): Promise<AssemblyArtifact> {
  const store = k.c.store();
  const ref = (e.payload as { assembly?: unknown }).assembly;
  const read = store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
  if (read?.state !== "ok") {
    throw new Error("the request's assembly is not stored");
  }
  return JSON.parse(new TextDecoder().decode(read.bytes)) as AssemblyArtifact;
}

/** Run `n` of the two-warning envelope: its warnings and each request, in order. */
export async function noticeRun(label: string, n: number) {
  const k = await composed(label);
  const d = enveloped({ steps: 5, model_calls: 5 });
  install(
    k.w,
    d.plan.components.map((c) => c.declaration.kind),
  );
  const turns = [1, 2, 3, 4].map((i) => [read(`toolu_${String(i)}`)]);
  const r = await runScripted(k, n, turns, {
    definition: d,
    backend: { files: { "src/a.txt": "a\n" } },
  });
  const events = r.events ?? [];
  const requested = ofKind(events, "model.call.requested");
  const requests: NoticedRequest[] = [];
  for (const [i, e] of requested.entries()) {
    const body = new TextDecoder().decode(k.bodies[i]);
    const { notices } = (await assemblyOf(k, e)).record;
    requests.push({ seq: e.seq, lines: body.match(LINE) ?? [], notices });
  }
  return {
    warned: ofKind(events, "budget.limit.warned"),
    requests,
    sent: k.bodies.length,
    exit: r.exit,
  };
}
