// T94n.6a's composed worlds (ADR-356): the spill world, the summarising world with a stated strict
// record, and `inspectComposedRun` over a world's store. It loads no guard: it takes the guard of the
// test that imports it.
import { type JsonObject, type RunRef, type StreamRef, digest } from "@heniochos/contracts";
import { SUMMARY_TEMPLATE } from "@heniochos/context";
import {
  type PublishedDefinition,
  inspectComposedRun,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import {
  BIG,
  type Block,
  CAPABILITIES,
  type Composed,
  MODEL,
  type ScriptOptions,
  composed,
  install,
  runScripted,
} from "./composed-support.js";

export const call = (tool: string, id: string, input: object): Block => ({ tool, id, input });
/** A program whose output is `n` characters of `c`, as a command's stdout. */
export const talk = (n: number, c: string) => async (): Promise<unknown> => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([c.repeat(n)]).stream(),
  stderr: new Blob([]).stream(),
});
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"];
/** The summariser's reply on the template: each heading, then a line. */
export const ON_TEMPLATE = SUMMARY_TEMPLATE.headings
  .map((h) => `## ${h}\nThe span's ${h}.`)
  .join("\n");
/** Three commands, whose outputs reach the chain's threshold, then the summariser's replies. */
export const summarisingTurns = (replies: readonly string[]) => [
  ...TALK.map((p, i) => [call("shell", `toolu_${i + 1}`, { argv: [p] })]),
  ...replies.map((text) => [{ text }]),
];

const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
export async function world(label: string): Promise<Composed> {
  const k = await composed(label);
  install(k.w, kinds);
  return k;
}

/** A final output's schema in the strict subset (`composed-output.test.ts`' form), so `submit` takes it. */
const ANSWER: JsonObject = {
  type: "object",
  properties: { answer: { type: "integer" } },
  required: ["answer"],
  additionalProperties: false,
};
const REF = {
  id: "heniochos/t94n6a/answer@1",
  digest: (digest(ANSWER) as { value: string }).value,
};
/** The final output's reply, the run's last. */
export const ANSWERED = '{"answer": 42}';
/** The reference agent's plan declaring that final output. */
function answering(): PublishedDefinition {
  const d = referenceCodingDefinition({ model: MODEL });
  const envelope = { profile: "default@1", set: { validation: { finalOutput: REF } } };
  return { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } } as never;
}

/**
 * The summarising world (`composed-context.test.ts`' `compacting()`): the model's record with a stated
 * window and the summariser role bound. With `strict` stated, the plan declares a final output whose
 * schema is in the strict subset, so the surface's `submit` takes it, and the record states
 * `tools.strictSchemas` as given: `true` asks strict of `submit`, `false` of no tool.
 */
export const summarising = (o: { readonly strict?: boolean } = {}): ScriptOptions => ({
  ...(o.strict === undefined ? {} : { definition: answering() }),
  backend: {
    programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "abc"[i] ?? "d")])),
  },
  host: { programs: TALK },
  seams: {
    model: {
      endpoint: MODEL.endpoint,
      capabilities: [
        {
          ...(CAPABILITIES as object),
          tools: { supported: true, strictSchemas: o.strict === true, providerTools: [] },
          limits: { contextTokens: 30_000, maxOutputTokens: 256 },
        },
      ] as never,
    },
    summariser: { role: "summariser" },
    ...(o.strict === undefined
      ? {}
      : { output: { schemas: (r: { id: string }) => (r.id === REF.id ? ANSWER : undefined) } }),
  },
});

/** The spill world: one command whose output, 40,000 characters, spills to the handle `out:1`. */
export const spill = (k: Composed, n: number) =>
  runScripted(k, n, [[call("shell", "toolu_1", { argv: [BIG] })]], {
    backend: { programs: { [BIG]: talk(40_000, "x") as never } },
  });

/** `inspectComposedRun` over `k`'s store: its reader, its chain check and its content read. */
export async function viewOf(
  k: Composed,
  run: RunRef,
  options: Parameters<typeof inspectComposedRun>[2] = {},
): ReturnType<typeof inspectComposedRun> {
  const store = k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  const { ledger } = store.value;
  return inspectComposedRun(
    {
      reader: ledger.reader,
      verify: (r) => ledger.verify({ kind: "run", ref: r } as StreamRef),
      content: (ref, o) => ledger.reader.content(ref, o),
    },
    run,
    options,
  );
}
