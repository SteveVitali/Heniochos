// ledger's conformance kit (SD-048; T21 AC9, T23, T24). Its construction opens the ledger over the memory
// store, its adoption commits the bare loop's groups through a real run writer, `LEDGER_CASES` are the
// registry and envelope cases T72's ledger kit and invariant checker take over, and two scenarios run
// the store conformance suite (SD-060) over the memory store and over SQLite stores in a temporary
// directory that the scenario removes. S4 runs its knobs and the journal limit. CI-11a runs it like
// every part's kit, so it imports only public entry points (S1). S6 is a live leg against the disk
// store, run through the live hook by the live-leg tickets (ADR-101), so the report stays blocked here.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type KindSpec, type StoreScope, kindTable } from "@heniochos/contracts";
import type { EventSink, RunHeader } from "@heniochos/contracts/run";
import {
  CONTENT_FIELDS,
  type LedgerConfig,
  type LedgerDeps,
  type StoreAdapter,
  checkMetadataBody,
  createLedger,
  createMemoryStore,
  decodeEvent,
  ledgerConformance,
  loadKindRegistry,
  taxonomyOf,
  validateDraft,
} from "@heniochos/ledger";
import { type SqliteStore, openSqliteStore } from "@heniochos/ledger/sqlite";
import type { KitAdoption, LimitCase, LoopSeams, Scenario, StandaloneKit } from "@heniochos/testkit";
import { BARE_LOOP_KINDS, CONVERSATION, EXTENSIONS, H, STATED_DRAFTS, content, extension, extensionDraft, media } from "./fixtures/drafts.fixture.js";

const registry = loadKindRegistry({ extensions: [...EXTENSIONS, extension("_acme.media.attached", { contentSlots: ["image"] })] });
const ctx = (part: string) => ({ registry, producer: { part }, conversation: CONVERSATION });
const accepts = (draft: unknown, part: string) => validateDraft(draft, ctx(part)).ok;
const refuses = (draft: unknown, part: string, reason: string) => ((r) => !r.ok && r.error.code === "refused" && r.error.reason === reason)(validateDraft(draft, ctx(part)));
const FIELDS = ["owner", "durability", "versions", "retention", "contentSlots", "maxBodyBytes", "tier", "intent"] as const;
const stated = (k: KindSpec) => FIELDS.every((f) => k[f] !== "unknown");

/** The registry and envelope cases (REQ-RUN-104, -106, -111, -200, -211, -212, -213, -215, -216, -223, REQ-POS-606, -1407, REQ-OBS-118). */
export const LEDGER_CASES: readonly Scenario[] = [
  {
    id: "loads-exactly-the-stated-kinds",
    run: async () => [
      { name: "every loaded kind is its table entry, every field stated", holds: registry.loaded().filter((k) => !k.kind.startsWith("_")).every((k) => kindTable.includes(k.spec) && stated(k.spec)) },
      { name: "every other entry is refused at load with a typed reason", holds: registry.refused().every((r) => typeof r.refusal.code === "string") && registry.loaded().length + registry.refused().length === kindTable.length + EXTENSIONS.length + 1 },
      { name: "a kind with an unstated field is refused", holds: loadKindRegistry({ table: [{ ...(kindTable.find((k) => k.kind === "ledger.run.created") as KindSpec), retention: "unknown" }] }).refused()[0]?.refusal.code === "field_unstated" },
    ],
  },
  {
    id: "audits-authority-approvals-and-outcomes",
    run: async () => {
      const base = { ...(kindTable.find((k) => k.kind === "ledger.run.created") as KindSpec), kind: "authority.decision.recorded", prefix: "authority", owner: "authority" };
      return [{ name: "an authority decision other than durable audit is refused at load", holds: loadKindRegistry({ table: [{ ...base, retention: "eval" }] }).refused()[0]?.refusal.code === "audit_retention_required" }];
    },
  },
  {
    id: "refuses-ephemeral-and-foreign-owner-appends",
    run: async () => {
      const delta = { ...(kindTable.find((k) => k.kind === "model.call.delta") as KindSpec), versions: [1], retention: "none", contentSlots: [], maxBodyBytes: 64, tier: "C0", intent: false } as KindSpec;
      const r = loadKindRegistry({ table: [delta] });
      const draft = { kind: "model.call.delta", schema: { id: "heniochos/model/call-delta@1", digest: H("a") }, payload: {} };
      const e = validateDraft(draft, { registry: r, producer: { part: "model" }, conversation: CONVERSATION });
      return [
        { name: "an ephemeral kind is refused ephemeral_kind", holds: !e.ok && e.error.code === "refused" && e.error.reason === "ephemeral_kind" },
        { name: "a kind under another first-party producer is refused", holds: refuses(STATED_DRAFTS["model.call.requested"], "kernel", "owner_mismatch") },
        { name: "its owner and a hand-rolled loop append it", holds: accepts(STATED_DRAFTS["model.call.requested"], "model") && accepts(STATED_DRAFTS["model.call.requested"], "_acme") },
      ];
    },
  },
  {
    id: "keeps-content-out-of-metadata",
    run: async () => [
      { name: "each stated kind's fixture body is clean metadata", holds: Object.values(STATED_DRAFTS).every((d) => checkMetadataBody(d.payload, registry.get(d.kind)?.contentSlots ?? []).length === 0) },
      { name: "a body carrying an error body, command line, path, argument or output fails the case", holds: CONTENT_FIELDS.every((f) => checkMetadataBody({ ...STATED_DRAFTS["model.call.completed"].payload, [f]: "x" }, ["response"]).length === 1) },
      { name: "media by artifact reference passes; inline binary is refused", holds: accepts(extensionDraft("_acme.media.attached", { image: media }), "_acme") && refuses(extensionDraft("_acme.media.attached", { image: new Uint8Array(1) }), "_acme", "content_inline") },
    ],
  },
  {
    id: "validates-envelope-and-identity",
    run: async () => {
      const d = STATED_DRAFTS["model.call.requested"];
      const ok = validateDraft({ ...d, scope: { turn: 1, step: 2, effect: 3 } }, { ...ctx("model"), producer: { part: "model", instance: "model-main", version: "0.1.0", participant: "p-1" } as never });
      return [
        { name: "a random per-event id is refused", holds: refuses({ ...d, id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5d" }, "model", "envelope_invalid") },
        { name: "a malformed ordinal is refused", holds: refuses({ ...d, scope: { step: 0 } }, "model", "envelope_invalid") },
        { name: "the envelope carries the conversation, the ordinals and the producer reference", holds: ok.ok && ok.value.scope.conversation === CONVERSATION && ok.value.scope.effect === 3 && ok.value.producer.instance === "model-main" },
        { name: "a provider id outside surface is refused", holds: refuses(extensionDraft("_acme.plan.noted", { toolCallId: "call_1" }), "_acme", "envelope_invalid") },
      ];
    },
  },
  {
    id: "decodes-older-versions-and-refuses-newer",
    run: async () => {
      const r = loadKindRegistry({ table: [], extensions: EXTENSIONS });
      const e = (v: number) => ({ ...extensionDraft("_com.example.plan.noted", { v }, v), stream: { kind: "run" }, producer: { part: "_com.example" }, scope: { conversation: CONVERSATION } }) as never;
      return [
        { name: "versions 1 to 3 decode, each the stored event itself", holds: [1, 2, 3].every((v) => ((env) => ((x) => x.ok && x.value.version === v && x.value.envelope === env)(decodeEvent(env, r)))(e(v))) },
        { name: "version 4 is refused version_newer", holds: ((x) => !x.ok && x.error.code === "version_newer")(decodeEvent(e(4), r)) },
      ];
    },
  },
  {
    id: "keeps-the-c0-taxonomy",
    run: async () => [
      { name: "a C1 family kind is refused at C0", holds: ((r) => !r.ok && r.error.code === "kind_unloaded")(registry.admit("subagents.child.spawned")) && taxonomyOf("subagents.child.spawned")?.c0 === false },
      { name: "kernel.directive.issued is refused", holds: refuses({ ...STATED_DRAFTS["model.call.requested"], kind: "kernel.directive.issued" }, "kernel", "unknown_kind") },
      { name: "an extension body passes through unchanged", holds: ((r) => r.ok && JSON.stringify(r.value.payload) === JSON.stringify(extensionDraft("_acme.plan.noted").payload))(validateDraft(extensionDraft("_acme.plan.noted"), ctx("_acme"))) },
      { name: "a malformed `_` kind is refused", holds: refuses(extensionDraft("_acme.noted"), "_acme", "unknown_kind") },
    ],
  },
  {
    id: "records-the-otel-fields",
    run: async () => {
      const req = STATED_DRAFTS["model.call.requested"].payload;
      const done = STATED_DRAFTS["model.call.completed"].payload;
      return [
        { name: "model.call.requested loads with its request slot and carries params and the endpoint", holds: registry.get("model.call.requested")?.contentSlots.includes("request") === true && req.params.stream === true && req.endpoint.port === 443 && accepts(STATED_DRAFTS["model.call.requested"], "model") },
        { name: "model.call.completed loads with its response slot and carries the first-chunk timing", holds: registry.get("model.call.completed")?.contentSlots.includes("response") === true && done.timing.firstChunkMs === 412 && accepts(STATED_DRAFTS["model.call.completed"], "model") },
        { name: "a spawn carries the spawning effect in scope.effect", holds: accepts({ ...extensionDraft("_acme.plan.noted"), scope: { effect: 7, childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61" } }, "_acme") },
        { name: "content is referenced, never inline", holds: req.request === content },
      ];
    },
  },
];

/** The kit's own store scope, apart from the bare loop's fixture scope. */
const SCOPE = { deployment: "kit", tenant: "kit", store: "ledger-kit", storeEpoch: 0 } as StoreScope;
const CONFIG: LedgerConfig = { workers: 1, extensions: BARE_LOOP_KINDS };
const PRODUCERS = [{ part: "_app" }];
const HEADER = { conversation: CONVERSATION, principal: "unknown", participantClass: "native", start: "started" } as RunHeader;
const memory = (limits?: { maxEventsPerGroup: number }): StoreAdapter => createMemoryStore({ scope: SCOPE, ...(limits ? { limits } : {}) });
const appDraft = { kind: "_app.model.completed", schema: { id: "heniochos/app/model-completed@1", digest: H("a") }, payload: { step: 1 } } as never;
/** A store that declares no atomic writer fence: a foreign backend, as the `workers` knob meets it. */
const unfenced = (): StoreAdapter => ((s) => ({ ...s, describe: () => ({ ...s.describe(), capabilities: { ...s.describe().capabilities, atomicFencedAppend: false as never } }) }))(memory());
const refusalCode = (f: () => unknown): string => {
  try {
    f();
    return "opened";
  } catch (e) {
    return (e as { refusal?: { code: string } }).refusal?.code ?? "threw";
  }
};
const opened = async (config: LedgerConfig, store: StoreAdapter) => {
  const run = await createLedger(config, { store }).createRun(HEADER, PRODUCERS);
  if (!run.ok) throw new Error("the kit's header was refused");
  return run.value;
};

/** The adoption: the loop's groups commit through a run writer over the memory store, and at the end every event decodes. */
export async function adopt(seams: LoopSeams): Promise<KitAdoption> {
  const ledger = createLedger(CONFIG, { store: memory() });
  const writer = await ledger.createRun(HEADER, PRODUCERS);
  if (!writer.ok) throw new Error("the kit's header was refused");
  let groups = 0;
  const sink: EventSink = {
    async append(group, options) {
      await writer.value.append(group, options);
      groups += 1;
      return seams.sink.append(group, options);
    },
  };
  return {
    sink,
    attach: {
      async onEnd(result) {
        let events = 0;
        for await (const e of ledger.reader.events(writer.value.run)) if (decodeEvent(e, ledger.registry).ok) events += 1;
        if (groups === 0 || events !== writer.value.head.seq) throw new Error("the loop's groups did not all commit through the run writer");
        for await (const e of seams.reader.events(result.terminal.run)) if (!decodeEvent(e, ledger.registry).ok) throw new Error("a recorded event does not decode");
      },
    },
  } as KitAdoption;
}

/** The store conformance suite over the memory store, one assertion per check. */
const STORE_SCENARIO: Scenario = {
  id: "passes-the-store-conformance-suite",
  run: async () => (await ledgerConformance((deps) => createMemoryStore({ scope: SCOPE }, deps))).flatMap((c) => c.checks.map((k) => ({ name: `${c.id}: ${k.name}`, holds: k.holds }))),
};
/** The same suite over SQLite stores, one file each, in a directory removed when the scenario ends (T24). */
const SQLITE_SCENARIO: Scenario = {
  id: "passes-the-store-conformance-suite-on-sqlite",
  run: async () => {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-ledger-kit-"));
    const opened: SqliteStore[] = [];
    try {
      const open = (deps: { readonly fault?: (point: number) => void }) => ((s) => (opened.push(s), s))(openSqliteStore({ scope: SCOPE, path: join(dir, `${opened.length}.db`), busyTimeoutMs: 1000 }, deps));
      return (await ledgerConformance(open)).flatMap((c) => c.checks.map((k) => ({ name: `${c.id}: ${k.name}`, holds: k.holds })));
    } finally {
      for (const s of opened) s.close();
      rmSync(dir, { recursive: true, force: true });
    }
  },
};
/** The per-group event limit (X1 §13.1): a group of three trips it below 3 and holds at and above 3. */
const GROUP_LIMIT: LimitCase = {
  name: "maxEventsPerGroup",
  boundary: 3,
  fires: async (_ctx, value) => !(await (await opened(CONFIG, memory({ maxEventsPerGroup: value }))).tryAppend([appDraft, appDraft, appDraft])).ok,
};

export const kit: StandaloneKit<LedgerConfig, LedgerDeps> = {
  part: "ledger",
  tier: "C0",
  config: CONFIG,
  deps: () => ({ store: memory() }),
  construct: createLedger,
  required: { config: [], seams: ["store"] },
  adopt,
  scenarios: [...LEDGER_CASES, STORE_SCENARIO, SQLITE_SCENARIO],
  knobs: [
    { name: "workers", values: [1, 2], observe: async (_ctx, value) => refusalCode(() => createLedger({ workers: value as number }, { store: unfenced() })) },
    { name: "extensions", values: [[], BARE_LOOP_KINDS as unknown as never], observe: async (_ctx, value) => (await (await opened({ extensions: value as unknown as readonly KindSpec[] }, memory())).tryAppend([appDraft])).ok },
  ],
  limits: [GROUP_LIMIT],
};
