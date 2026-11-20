// The assembler's run harness (T66) over support.ts's rig. It plays the composition's part: it records
// each assembled request as `model.call.requested@2` (checked against the committed schema), with the
// chunks as its request-body chunk list and the stored assembly by structural reference, the shape
// T94's composition commits. Other parts' events are fixtures. Everything is synthetic.
import { type EventEnvelope, type EventRef, canonicalize, digest } from "@heniochos/contracts";
import type { InstructionSet } from "@heniochos/contracts/harness";
import type { ToolDeclaration } from "@heniochos/contracts/model";
import type { ArtifactRef, EventDraft } from "@heniochos/contracts/run";
import {
  type Assembled,
  type AssemblerConfig,
  type AssemblyInput,
  type DialectLayout,
  type RecordedRequest,
  type RecordedSurface,
  type RunContext,
  assemble,
  lastRequest,
  readRequest,
} from "@heniochos/context";
import {
  ASSEMBLER,
  COUNTER,
  DECLARATIONS,
  INSTANCE,
  INSTRUCTION_FILES,
  HOST,
  SKILLS,
  STABLE,
  SURFACE_SCHEMA,
  WINDOW,
} from "./fixtures/assembly.fixture.js";
import { RUN, type Rig, fx, itemOf, rig } from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const enc = new TextEncoder();
const fixture = (kind: string, payload: object, scope?: object): EventDraft =>
  ({
    kind,
    schema: { id: `heniochos/fixture/${kind}@1`, digest: H("0") },
    ...(scope ? { scope } : {}),
    payload,
  }) as EventDraft;
const ref = (e: EventEnvelope): EventRef =>
  ({ run: e.stream.ref, seq: e.seq, hash: e.hash }) as EventRef;
/** The revision-1 members of a recorded call, synthetic. */
const callMembers = (call: number) => ({
  call,
  attempt: 1,
  purpose: "main",
  model: { endpoint: "fixture", model: "fixture-model" },
  endpointClass: "provider",
  dialect: "anthropic-messages",
  adapter: { kind: "@heniochos/model#wire", version: "0.4.0", implDigest: H("7") },
  params: { maxTokens: 1024, stream: true },
  endpoint: { host: "api.example.invalid", port: 443 },
  estimate: {
    inputTokens: { value: "100", method: "heuristic", errorBound: "0" },
    outputCap: "1024",
    cost: { state: "unpriced" },
  },
  strict: { requested: false, applied: false },
});

export interface Harness {
  readonly r: Rig;
  readonly config: AssemblerConfig;
  context: RunContext;
  stable: AssemblyInput["stable"];
  readonly surfaces: RecordedSurface[];
  /** Every recorded request event, in order. */
  readonly requests: EventEnvelope[];
  readonly reader: Parameters<typeof lastRequest>[0];
}

/** The run's instruction set, its paths, scopes and text captured as content (K5's records, as data). */
async function instructions(r: Rig): Promise<InstructionSet> {
  const items = [];
  for (const [n, f] of INSTRUCTION_FILES.entries()) {
    const [path, base, text] = [await r.text(f.path), await r.text(f.scope), await r.text(f.text)];
    items.push({
      item: {
        id: `src-${n}`,
        version: {
          schema: { id: "heniochos/fixture/instruction@1", digest: H("0") },
          digest: H(String(n + 1)),
        },
        path,
        root: "workspace",
        scope: { base, targets: base, actions: ["read", "write"] },
        profile: { schema: { id: "heniochos/fixture/profile@1", digest: H("0") }, digest: H("8") },
        content: text,
        bytes: f.text.length,
        required: false,
        precedence: { sourceRank: 0, depth: n, ordinal: n },
        truncation: f.excluded
          ? { state: "excluded", reason: "optional_over_budget", originalBytes: f.text.length }
          : { state: "none", originalBytes: f.text.length },
      },
      origin: "repository",
      integrity: "untrusted",
      label: path,
    });
  }
  const set = {
    items,
    profile: { schema: { id: "heniochos/fixture/profile@1", digest: H("0") }, digest: H("8") },
    workspace: "untrusted",
    bindings: [],
  } as unknown as InstructionSet;
  r.store.confirm(set);
  return set;
}

/** Records a tool surface as `tools.surface.recorded` would, and returns it as the assembler reads it. */
export async function recordSurface(
  h: Pick<Harness, "r" | "surfaces">,
  declarations: readonly ToolDeclaration[],
): Promise<RecordedSurface> {
  const surface = digest(declarations);
  await h.r.fixture([
    fixture("tools.surface.recorded", { surface: surface.ok ? surface.value : H("0") }),
  ]);
  const e = (await h.r.events()).at(-1) as EventEnvelope;
  const s = {
    event: ref(e),
    schema: SURFACE_SCHEMA,
    surface: surface.ok ? surface.value : H("0"),
    declarations,
  } as RecordedSurface;
  h.surfaces.push(s);
  return s;
}

/** A run with its task, its run-start surface and its context-tier inputs. */
export async function harness(
  layout: DialectLayout,
  options: Pick<AssemblerConfig, "stepTime" | "notices"> = {},
): Promise<Harness> {
  const r = rig();
  await r.fixture([fx.created(await r.text("fix the failing test"))]);
  const created = (await r.events()).at(-1) as EventEnvelope;
  const h: Harness = {
    r,
    config: { assembler: ASSEMBLER, instance: INSTANCE, layout, ...options },
    context: {
      at: ref(created),
      instructions: await instructions(r),
      skills: SKILLS,
      host: HOST,
    },
    stable: STABLE,
    surfaces: [],
    requests: [],
    reader: { events: (run, o) => r.ledger.events(run, o), content: (a) => r.store.content(a) },
  };
  await recordSurface(h, DECLARATIONS);
  return h;
}

/** The next request's assembler arguments, its prior read back from the ledger, as a fresh process would. */
export async function inputs(
  h: Harness,
  overrides: Partial<AssemblyInput> = {},
): Promise<Parameters<typeof assemble>> {
  const prior = await lastRequest(h.reader, RUN);
  if (!prior.ok) {
    throw new Error(prior.error.code);
  }
  await h.r.fixture([fixture("ledger.step.opened", { step: h.requests.length + 1 })]);
  const step = (await h.r.events()).at(-1) as EventEnvelope;
  const input: AssemblyInput = {
    view: (await h.r.fold()).transcript,
    stable: h.stable,
    surfaces: [...h.surfaces],
    context: h.context,
    step: { event: ref(step), at: step.at },
    window: WINDOW,
    ...(prior.value ? { prior: prior.value } : {}),
    ...overrides,
  };
  return [h.config, { ...h.r.store, counter: COUNTER }, input];
}
/** Assembles the next request. */
export async function next(
  h: Harness,
  overrides: Partial<AssemblyInput> = {},
): ReturnType<typeof assemble> {
  return assemble(...(await inputs(h, overrides)));
}

/** Commits `a` as the next `model.call.requested@2`: the chunk list and the stored assembly, then the call's response. */
export async function record(h: Harness, a: Assembled, response = "done"): Promise<EventEnvelope> {
  const listed = [];
  for (const c of a.chunks) {
    // As a keyed store does: the bytes sent keep their digest only when they are that blob's bytes.
    const held = h.r.store.peek(c.segment.chunk);
    const isSame = held !== undefined && textOf(held) === textOf(c.bytes);
    const blob =
      c.segment.class === "content" && isSame
        ? c.segment.chunk
        : (await h.r.store.capture({ bytes: c.bytes, mediaType: "text/plain" })).value.ref.digest;
    listed.push({ digest: blob, byteLength: c.bytes.length });
  }
  const manifest = { v: "heniochos/request-manifest@1", chunks: listed };
  const text = canonicalize(manifest);
  const request = await h.r.store.capture({
    bytes: enc.encode(text.ok ? text.value : ""),
    mediaType: "application/json",
  });
  h.r.store.put(a.artifact.ref as ArtifactRef, a.artifact.bytes);
  const call = h.requests.length + 1;
  await h.r.append([
    {
      kind: "model.call.requested",
      schema: { id: "heniochos/model/call-requested@2", digest: H("0") },
      payload: { ...callMembers(call), request: request.value.ref, assembly: a.artifact.ref },
    } as EventDraft,
  ]);
  h.r.store.confirm(manifest);
  const e = (await h.r.events()).at(-1) as EventEnvelope;
  h.requests.push(e);
  await h.r.fixture([fx.completed(call, await h.r.text(response))]);
  return e;
}

/** Assembles and records the next request, failing loudly on a refusal (the cases assert on what follows). */
export async function step(
  h: Harness,
  overrides: Partial<AssemblyInput> = {},
  response?: string,
): Promise<Assembled> {
  const a = await next(h, overrides);
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  await record(h, a.value, response);
  return a.value;
}

/** A settled tool result of `text` for `effect`, committed as `effects.effect.settled`. */
export async function toolResult(h: Harness, effect: number, text: string): Promise<void> {
  await h.r.fixture([fx.settled(effect, await h.r.text(text))]);
}

/** Every recorded request, read back through the reader alone. */
export async function recorded(h: Harness): Promise<RecordedRequest[]> {
  const out: RecordedRequest[] = [];
  for (const e of h.requests) {
    const r = await readRequest(h.reader, e);
    if (!r.ok) {
      throw new Error(r.error.code);
    }
    out.push(r.value);
  }
  return out;
}
export const textOf = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
export { itemOf };
