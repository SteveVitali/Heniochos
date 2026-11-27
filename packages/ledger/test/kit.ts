// ledger's conformance kit (SD-048; T21 AC9, T23, T24, T72). Its construction opens the ledger over the
// memory store, its adoption commits the bare loop's groups through a real run writer, `LEDGER_CASES` are
// the registry and envelope cases, and two scenarios run the store conformance suite (SD-060) over the
// memory store and over SQLite stores in a temporary directory that the scenario removes;
// `MIGRATION_SCENARIO` holds the SQLite migration gate (T25). S4 runs its knobs and the journal limit.
// T42 adds `WAIT_CASES` to S3 and the wait adoption to S2's bare-loop adoption (REQ-RUN-633). T71 adds
// `GOVERNANCE_CASES` to S3: the system stream, erasure through the scope freeze/quiesce primitive,
// redaction, export profiles and restore (SD-071). T83 adds `ERASE_CASES` to S3: the erase operation,
// the stop evidence before destruction, the copy reservations with their crash fixture, and the
// per-destination report with the one-writer check (SD-124). T72 adds T38's projection cases to S3, the invariant
// checker as T20's oracle with one seeded corruption per invariant as its required mutants (SD-186), and
// `LIVE_CASES` as S6. CI-11a runs it like every part's kit, so it imports only public entry points (S1).
// S6 is a live leg against the disk store, run through the live hook by LV-11's tickets (T106, T121;
// ADR-101), so the report stays blocked here.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type EventEnvelope,
  type KindSpec,
  type StoreScope,
  kindTable,
} from "@heniochos/contracts";
import type { EventSink, RunHeader } from "@heniochos/contracts/run";
import {
  CONTENT_FIELDS,
  LEDGER_INVARIANTS,
  type LedgerConfig,
  type LedgerDeps,
  type StoreAdapter,
  type StoreMigration,
  checkLedger,
  checkMetadataBody,
  createLedger,
  createMemoryStore,
  decodeEvent,
  fixtureTime,
  ledgerConformance,
  loadKindRegistry,
  taxonomyOf,
  validateDraft,
} from "@heniochos/ledger";
import {
  SQLITE_MIGRATIONS,
  type SqliteStore,
  openSqliteStore,
  scanStoreFiles,
  storeFiles,
} from "@heniochos/ledger/sqlite";
import type {
  KitAdoption,
  KitContext,
  LimitCase,
  LoopSeams,
  MutantSuite,
  Scenario,
  StandaloneKit,
} from "@heniochos/testkit";
import {
  BARE_LOOP_KINDS,
  CONVERSATION,
  EXTENSIONS,
  H,
  STATED_DRAFTS,
  content,
  extension,
  extensionDraft,
  media,
} from "./fixtures/drafts.fixture.js";
import { CHECKER_REGISTRY, CORRUPTIONS, cleanStore } from "./fixtures/checker.fixture.js";
import { ERASE_CASES } from "./erase-cases.js";
import { GOVERNANCE_CASES } from "./governance-cases.js";
import { LEDGER_PROJECTION_CASES } from "./projection-cases.js";
import { WAIT_CASES, waitAdoption } from "./wait-cases.js";

const registry = loadKindRegistry({
  extensions: [...EXTENSIONS, extension("_acme.media.attached", { contentSlots: ["image"] })],
});
const ctx = (part: string) => ({ registry, producer: { part }, conversation: CONVERSATION });
const accepts = (draft: unknown, part: string) => validateDraft(draft, ctx(part)).ok;
const refuses = (draft: unknown, part: string, reason: string) =>
  ((r) => !r.ok && r.error.code === "refused" && r.error.reason === reason)(
    validateDraft(draft, ctx(part)),
  );
const FIELDS = [
  "owner",
  "durability",
  "versions",
  "retention",
  "contentSlots",
  "maxBodyBytes",
  "tier",
  "intent",
] as const;
const stated = (k: KindSpec) => FIELDS.every((f) => k[f] !== "unknown");

/** The registry and envelope cases (REQ-RUN-104, -106, -111, -200, -211, -212, -213, -215, -216, -223, REQ-POS-606, -1407, REQ-OBS-118). */
export const LEDGER_CASES: readonly Scenario[] = [
  {
    id: "loads-exactly-the-stated-kinds",
    run: async () => [
      {
        name: "every loaded kind is its table entry, every field stated",
        holds: registry
          .loaded()
          .filter((k) => !k.kind.startsWith("_"))
          .every((k) => kindTable.includes(k.spec) && stated(k.spec)),
      },
      {
        name: "every other entry is refused at load with a typed reason",
        holds:
          registry.refused().every((r) => typeof r.refusal.code === "string") &&
          registry.loaded().length + registry.refused().length ===
            kindTable.length + EXTENSIONS.length + 1,
      },
      {
        name: "a kind with an unstated field is refused",
        holds:
          loadKindRegistry({
            table: [
              {
                ...(kindTable.find((k) => k.kind === "ledger.run.created") as KindSpec),
                retention: "unknown",
              },
            ],
          }).refused()[0]?.refusal.code === "field_unstated",
      },
    ],
  },
  {
    id: "audits-authority-approvals-and-outcomes",
    run: async () => {
      const base = {
        ...(kindTable.find((k) => k.kind === "ledger.run.created") as KindSpec),
        kind: "authority.decision.recorded",
        prefix: "authority",
        owner: "authority",
      };
      return [
        {
          name: "an authority decision other than durable audit is refused at load",
          holds:
            loadKindRegistry({ table: [{ ...base, retention: "eval" }] }).refused()[0]?.refusal
              .code === "audit_retention_required",
        },
      ];
    },
  },
  {
    id: "refuses-ephemeral-and-foreign-owner-appends",
    run: async () => {
      const delta = {
        ...(kindTable.find((k) => k.kind === "model.call.delta") as KindSpec),
        versions: [1],
        retention: "none",
        contentSlots: [],
        maxBodyBytes: 64,
        tier: "C0",
        intent: false,
      } as KindSpec;
      const r = loadKindRegistry({ table: [delta] });
      const draft = {
        kind: "model.call.delta",
        schema: { id: "heniochos/model/call-delta@1", digest: H("a") },
        payload: {},
      };
      const e = validateDraft(draft, {
        registry: r,
        producer: { part: "model" },
        conversation: CONVERSATION,
      });
      return [
        {
          name: "an ephemeral kind is refused ephemeral_kind",
          holds: !e.ok && e.error.code === "refused" && e.error.reason === "ephemeral_kind",
        },
        {
          name: "a kind under another first-party producer is refused",
          holds: refuses(STATED_DRAFTS["model.call.requested"], "kernel", "owner_mismatch"),
        },
        {
          name: "its owner and a hand-rolled loop append it",
          holds:
            accepts(STATED_DRAFTS["model.call.requested"], "model") &&
            accepts(STATED_DRAFTS["model.call.requested"], "_acme"),
        },
      ];
    },
  },
  {
    id: "keeps-content-out-of-metadata",
    run: async () => [
      {
        name: "each stated kind's fixture body is clean metadata",
        holds: Object.values(STATED_DRAFTS).every(
          (d) =>
            checkMetadataBody(d.payload, registry.get(d.kind)?.contentSlots ?? [], {
              positions: registry.get(d.kind)?.structuralPositions ?? [],
            }).length === 0,
        ),
      },
      {
        name: "a body carrying an error body, command line, path, argument or output fails the case",
        holds: CONTENT_FIELDS.every(
          (f) =>
            checkMetadataBody({ ...STATED_DRAFTS["model.call.completed"].payload, [f]: "x" }, [
              "response",
            ]).length === 1,
        ),
      },
      {
        name: "media by artifact reference passes; inline binary is refused",
        holds:
          accepts(extensionDraft("_acme.media.attached", { image: media }), "_acme") &&
          refuses(
            extensionDraft("_acme.media.attached", { image: new Uint8Array(1) }),
            "_acme",
            "content_inline",
          ),
      },
    ],
  },
  {
    // T56a (ADR-207): a kind's structural positions skip the content-field name check at that exact member only.
    id: "honours-structural-positions",
    run: async () => {
      const bound = STATED_DRAFTS["authority.grants.bound"];
      const paths = { include: ["/work/**"], except: [] };
      const withOutcome = (outcome: unknown) => ({
        ...bound,
        payload: { ...bound.payload, admissionOutcomes: [outcome] },
      });
      const created = kindTable.find((k) => k.kind === "ledger.run.created") as KindSpec;
      return [
        {
          name: "a declared member admits definition-layer scopes with paths and cwd",
          holds: accepts(bound, "authority"),
        },
        {
          name: "a content field beside a declared member is refused",
          holds: refuses(
            withOutcome({
              request: { kind: "fs.read", scope: { paths, stdout: "x" }, required: true },
              outcome: "dropped",
            }),
            "authority",
            "content_inline",
          ),
        },
        {
          name: "a declared member's name at an undeclared position is refused",
          holds: refuses(
            withOutcome({
              request: { kind: "fs.read", scope: { paths }, required: true, paths },
              outcome: "dropped",
            }),
            "authority",
            "content_inline",
          ),
        },
        {
          name: "a position on a kind outside REQ-SEC-223's six fails to load",
          holds:
            loadKindRegistry({
              table: [{ ...created, structuralPositions: ["/paths"] }],
            }).refused()[0]?.refusal.code === "kind_spec_invalid",
        },
      ];
    },
  },
  {
    id: "validates-envelope-and-identity",
    run: async () => {
      const d = STATED_DRAFTS["model.call.requested"];
      const ok = validateDraft(
        { ...d, scope: { turn: 1, step: 2, effect: 3 } },
        {
          ...ctx("model"),
          producer: {
            part: "model",
            instance: "model-main",
            version: "0.1.0",
            participant: "p-1",
          } as never,
        },
      );
      return [
        {
          name: "a random per-event id is refused",
          holds: refuses(
            { ...d, id: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5d" },
            "model",
            "envelope_invalid",
          ),
        },
        {
          name: "a malformed ordinal is refused",
          holds: refuses({ ...d, scope: { step: 0 } }, "model", "envelope_invalid"),
        },
        {
          name: "the envelope carries the conversation, the ordinals and the producer reference",
          holds:
            ok.ok &&
            ok.value.scope.conversation === CONVERSATION &&
            ok.value.scope.effect === 3 &&
            ok.value.producer.instance === "model-main",
        },
        {
          name: "a provider id outside surface is refused",
          holds: refuses(
            extensionDraft("_acme.plan.noted", { toolCallId: "call_1" }),
            "_acme",
            "envelope_invalid",
          ),
        },
      ];
    },
  },
  {
    id: "decodes-older-versions-and-refuses-newer",
    run: async () => {
      const r = loadKindRegistry({ table: [], extensions: EXTENSIONS });
      const e = (v: number) =>
        ({
          ...extensionDraft("_com.example.plan.noted", { v }, v),
          stream: { kind: "run" },
          producer: { part: "_com.example" },
          scope: { conversation: CONVERSATION },
        }) as never;
      return [
        {
          name: "versions 1 to 3 decode, each the stored event itself",
          holds: [1, 2, 3].every((v) =>
            ((env) =>
              ((x) => x.ok && x.value.version === v && x.value.envelope === env)(
                decodeEvent(env, r),
              ))(e(v)),
          ),
        },
        {
          name: "version 4 is refused version_newer",
          holds: ((x) => !x.ok && x.error.code === "version_newer")(decodeEvent(e(4), r)),
        },
      ];
    },
  },
  {
    id: "keeps-the-c0-taxonomy",
    run: async () => [
      {
        name: "a C1 family kind is refused at C0",
        holds:
          ((r) => !r.ok && r.error.code === "kind_unloaded")(
            registry.admit("subagents.child.spawned"),
          ) && taxonomyOf("subagents.child.spawned")?.c0 === false,
      },
      {
        name: "kernel.directive.issued is refused",
        holds: refuses(
          { ...STATED_DRAFTS["model.call.requested"], kind: "kernel.directive.issued" },
          "kernel",
          "unknown_kind",
        ),
      },
      {
        name: "an extension body passes through unchanged",
        holds: ((r) =>
          r.ok &&
          JSON.stringify(r.value.payload) ===
            JSON.stringify(extensionDraft("_acme.plan.noted").payload))(
          validateDraft(extensionDraft("_acme.plan.noted"), ctx("_acme")),
        ),
      },
      {
        name: "a malformed `_` kind is refused",
        holds: refuses(extensionDraft("_acme.noted"), "_acme", "unknown_kind"),
      },
    ],
  },
  {
    id: "records-the-otel-fields",
    run: async () => {
      const req = STATED_DRAFTS["model.call.requested"].payload;
      const done = STATED_DRAFTS["model.call.completed"].payload;
      return [
        {
          name: "model.call.requested loads with its request slot and carries params and the endpoint",
          holds:
            registry.get("model.call.requested")?.contentSlots.includes("request") === true &&
            req.params.stream === true &&
            req.endpoint.port === 443 &&
            accepts(STATED_DRAFTS["model.call.requested"], "model"),
        },
        {
          name: "model.call.completed loads with its response slot and carries the first-chunk timing",
          holds:
            registry.get("model.call.completed")?.contentSlots.includes("response") === true &&
            done.timing.firstChunkMs === 412 &&
            accepts(STATED_DRAFTS["model.call.completed"], "model"),
        },
        {
          name: "a spawn carries the spawning effect in scope.effect",
          holds: accepts(
            {
              ...extensionDraft("_acme.plan.noted"),
              scope: { effect: 7, childRun: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61" },
            },
            "_acme",
          ),
        },
        { name: "content is referenced, never inline", holds: req.request === content },
      ];
    },
  },
];

/** The kit's own store scope, apart from the bare loop's fixture scope. */
const SCOPE = {
  deployment: "kit",
  tenant: "kit",
  store: "ledger-kit",
  storeEpoch: 0,
} as StoreScope;
const CONFIG: LedgerConfig = { workers: 1, extensions: BARE_LOOP_KINDS };
const PRODUCERS = [{ part: "_app" }];
const HEADER = {
  conversation: CONVERSATION,
  principal: "unknown",
  participantClass: "native",
  start: "started",
} as RunHeader;
const memory = (limits?: { maxEventsPerGroup: number }): StoreAdapter =>
  createMemoryStore({ scope: SCOPE, ...(limits ? { limits } : {}) });
const appDraft = {
  kind: "_app.model.completed",
  schema: { id: "heniochos/app/model-completed@1", digest: H("a") },
  payload: { step: 1 },
} as never;
/** A store that declares no atomic writer fence: a foreign backend, as the `workers` knob meets it. */
const unfenced = (): StoreAdapter =>
  ((s) => ({
    ...s,
    describe: () => ({
      ...s.describe(),
      capabilities: { ...s.describe().capabilities, atomicFencedAppend: false as never },
    }),
  }))(memory());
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
  if (!run.ok) {
    throw new Error("the kit's header was refused");
  }
  return run.value;
};

/** The adoption: the loop's groups commit through a run writer over the memory store, and at the end every event decodes. */
export async function adopt(seams: LoopSeams): Promise<KitAdoption> {
  const ledger = createLedger(CONFIG, { store: memory() });
  const writer = await ledger.createRun(HEADER, PRODUCERS);
  if (!writer.ok) {
    throw new Error("the kit's header was refused");
  }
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
        for await (const e of ledger.reader.events(writer.value.run)) {
          if (decodeEvent(e, ledger.registry).ok) {
            events += 1;
          }
        }
        if (groups === 0 || events !== writer.value.head.seq) {
          throw new Error("the loop's groups did not all commit through the run writer");
        }
        for await (const e of seams.reader.events(result.terminal.run)) {
          if (!decodeEvent(e, ledger.registry).ok) {
            throw new Error("a recorded event does not decode");
          }
        }
        // T42: the persisted wait outlives its writer and is resumed once, through the lease, by the sweep.
        if (!(await waitAdoption())) {
          throw new Error("the persisted wait did not resume once");
        }
      },
    },
  } as KitAdoption;
}

/** The store conformance suite over the memory store, one assertion per check. */
const STORE_SCENARIO: Scenario = {
  id: "passes-the-store-conformance-suite",
  run: async () =>
    (await ledgerConformance((deps) => createMemoryStore({ scope: SCOPE }, deps))).flatMap((c) =>
      c.checks.map((k) => ({ name: `${c.id}: ${k.name}`, holds: k.holds })),
    ),
};
/** The same suite over SQLite stores, one file each, in a directory removed when the scenario ends (T24). */
const SQLITE_SCENARIO: Scenario = {
  id: "passes-the-store-conformance-suite-on-sqlite",
  run: async () => {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-ledger-kit-"));
    const opened: SqliteStore[] = [];
    try {
      const open = (deps: { readonly fault?: (point: number) => void }) =>
        ((s) => (opened.push(s), s))(
          openSqliteStore(
            { scope: SCOPE, path: join(dir, `${opened.length}.db`), busyTimeoutMs: 1000 },
            deps,
          ),
        );
      return (await ledgerConformance(open)).flatMap((c) =>
        c.checks.map((k) => ({ name: `${c.id}: ${k.name}`, holds: k.holds })),
      );
    } finally {
      for (const s of opened) {
        s.close();
      }
      rmSync(dir, { recursive: true, force: true });
    }
  },
};
/** The SQLite store at `path` in a fresh directory, removed with every store `run` opened in it. */
async function onDisk<T>(run: (open: (name: string) => SqliteStore, dir: string) => Promise<T>) {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-ledger-kit-"));
  const opened: SqliteStore[] = [];
  try {
    return await run(
      (name) =>
        ((s) => (opened.push(s), s))(openSqliteStore({ scope: SCOPE, path: join(dir, name) })),
      dir,
    );
  } finally {
    opened.forEach((s) => s.close());
    rmSync(dir, { recursive: true, force: true });
  }
}
const violations = async (s: StoreAdapter) =>
  (await checkLedger(s, { registry: CHECKER_REGISTRY })).violations;
/** T20's oracle harness over the checker (SD-186; ADR-244): the clean fixture passes it, and each invariant's seeded corruption is killed. */
const CHECKER_MUTANTS: MutantSuite<StoreAdapter> = {
  original: async () => ((s) => cleanStore(s).then(() => s))(memory()),
  mutants: CORRUPTIONS.map((c) => ({
    id: c.invariant,
    make: async () => ((s) => cleanStore(s).then((facts) => c.seed(s, facts)))(memory()),
  })),
  oracle: async (s) =>
    ((found) =>
      LEDGER_INVARIANTS.map((i) => ({
        name: i.id,
        holds: !found.some((v) => v.invariant === i.id),
      })))(await violations(s)),
};
const CAPTURES = ["checker fixture capture, kept", "checker fixture capture, redacted"].map((t) =>
  new TextEncoder().encode(t),
);
/**
 * S6, run by LV-11's CI-11a through the live hook against the disk store (T106 at GATE-LIVE-0, T121 at
 * GATE-LIVE-1): the suite over SQLite stores, then the checker and the byte scan over a written one.
 */
export const LIVE_CASES: readonly Scenario<KitContext>[] = [
  { id: "ci-11a.store-conformance-on-disk", run: () => SQLITE_SCENARIO.run(undefined as never) },
  {
    id: "ci-11a.checker-and-byte-scan-on-disk",
    run: () =>
      onDisk(async (open, dir) => {
        const store = open("live.db");
        await cleanStore(store);
        const found = await violations(store);
        const scan = scanStoreFiles(storeFiles(join(dir, "live.db")), CAPTURES);
        return [
          { name: "the checker finds no violation on the disk store", holds: found.length === 0 },
          {
            name: "the byte scan finds no sealed capture in the store's files",
            holds: scan.files.length > 0 && scan.findings.length === 0,
          },
        ];
      }),
  },
];
/**
 * The migration gate on SQLite (REQ-ARCH-814, REQ-ARCH-920; T25 AC4). Three store codes share one file:
 * the built-in steps, then a code adding step 2, which every admitted writer tolerates, then one adding
 * step 3, which declares minimum writer 3. Lease time is fixture time; no check waits on a clock.
 */
const STEP_2: StoreMigration = {
  version: 2,
  minWriter: 1,
  minReader: 1,
  change: "CREATE INDEX IF NOT EXISTS events_kind ON events (tenant, store, kind)",
};
const STEP_3: StoreMigration = {
  version: 3,
  minWriter: 3,
  minReader: 1,
  change:
    "CREATE TABLE IF NOT EXISTS migration_fixture (tenant TEXT NOT NULL, store TEXT NOT NULL, note TEXT, PRIMARY KEY (tenant, store)) STRICT",
};
export const MIGRATION_SCENARIO: Scenario = {
  id: "gates-sqlite-migrations",
  run: async () => {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-ledger-migrate-"));
    const opened: SqliteStore[] = [];
    try {
      const time = fixtureTime();
      const LEASE = 30_000;
      const path = join(dir, "store.db");
      const code = (steps: readonly StoreMigration[], pid: number) => {
        const store = ((s) => (opened.push(s), s))(
          openSqliteStore(
            { scope: SCOPE, path, busyTimeoutMs: 1000 },
            { clock: time.clock, migrations: steps },
          ),
        );
        return {
          store,
          ledger: createLedger(
            { leaseMs: LEASE, extensions: BARE_LOOP_KINDS },
            {
              store,
              timers: time.timers,
              host: {
                process: { host: "kit-host", pid, processStart: "2026-01-01T00:00:00.000Z" },
                probe: () => ({ kind: "running" }),
              },
            },
          ),
        };
      };
      const turn = () => new Promise((resolve) => setTimeout(resolve, 0));
      const old = code(SQLITE_MIGRATIONS, 1);
      const live = await old.ledger.createRun(HEADER, PRODUCERS);
      if (!live.ok) {
        throw new Error("the kit's header was refused");
      }
      const before: string[] = [];
      for await (const e of old.ledger.reader.events(live.value.run)) {
        before.push(e.hash);
      }
      const mid = code([...SQLITE_MIGRATIONS, STEP_2], 2);
      const next = code([...SQLITE_MIGRATIONS, STEP_2, STEP_3], 3);
      const unfenced = await next.ledger.migrate();
      const untouched = next.store.versions?.().current.schema;
      const tolerated = await mid.ledger.migrate();
      const oldStillWrites = await live.value.tryAppend([appDraft]);
      const raw = await next.store.commit({
        commit: "c-raw",
        writes: [],
        blobs: [],
        migration: STEP_3,
      });
      const fenced = next.ledger.migrate({ fence: true, drainMs: 2 * LEASE, pollMs: LEASE / 3 });
      for (let i = 0; i < 1000 && time.intervals().length < 2; i += 1) {
        await turn();
      }
      const paused = await live.value.tryAppend([appDraft]);
      time.advance(LEASE);
      await time.tick();
      const done = await fenced;
      const ops: EventEnvelope[] = [];
      for await (const e of next.ledger.reader.stream({
        kind: "control",
        ref: { scope: SCOPE, partition: "ledger", domain: "operations", stream: "maintenance" },
      } as never)) {
        ops.push(e);
      }
      const below = [
        await old.ledger.createRun(HEADER, PRODUCERS),
        await old.ledger.acquire(live.value.run, PRODUCERS),
      ];
      const reopened = code(SQLITE_MIGRATIONS, 4);
      const resumed = await next.ledger.acquire(live.value.run, PRODUCERS);
      const appended = resumed.ok ? await resumed.value.writer.tryAppend([appDraft]) : resumed;
      const after: EventEnvelope[] = [];
      for await (const e of next.ledger.reader.events(live.value.run)) {
        after.push(e);
      }
      const caps = next.store.describe().capabilities.migration;
      const cause = (x: unknown) =>
        (x as { error?: { cause?: string; code?: string } }).error?.cause ??
        (x as { error?: { code?: string } }).error?.code;
      return [
        {
          name: "a step that raises a minimum is refused without the maintenance fence, and nothing is applied",
          holds:
            !unfenced.ok &&
            unfenced.error.code === "maintenance_fence_required" &&
            unfenced.error.step === 3 &&
            untouched === 1 &&
            raw.kind === "refused" &&
            raw.code === "maintenance_fence_required",
        },
        {
          name: "a step every admitted older writer tolerates runs without the fence, and the older writer keeps writing",
          holds: tolerated.ok && tolerated.value.applied.join() === "2" && oldStillWrites.ok,
        },
        {
          name: "a fenced migration drains live writers, applies its step and records the D.3 events in order",
          holds:
            cause(paused) === "store_maintenance" &&
            done.ok &&
            done.value.applied.join() === "3" &&
            ops.map((e) => e.kind).join() ===
              "ledger.migration.step_applied,ledger.maintenance.fence_taken,ledger.migration.step_applied,ledger.maintenance.fence_released",
        },
        {
          name: "each step records its declared minimum writer and reader versions, and the store declares them",
          holds:
            JSON.stringify(
              ops.filter((e) => e.kind === "ledger.migration.step_applied").map((e) => e.payload),
            ) ===
              JSON.stringify([
                { version: 2, from: 1, minWriter: 1, minReader: 1, fenced: false },
                { version: 3, from: 2, minWriter: 3, minReader: 1, fenced: true, generation: 1 },
              ]) &&
            caps.minWriter.id === "heniochos/ledger/sqlite-store@3" &&
            caps.minReader.id === "heniochos/ledger/sqlite-store@1" &&
            next.store.versions?.().current.schema === 3,
        },
        {
          name: "a writer below the minimum is refused, though it still reads",
          holds:
            below.every((x) => cause(x) === "writer_below_minimum") &&
            reopened.store.versions?.().current.writer === 1,
        },
        {
          name: "a run created before the migration keeps its spec version and its records, and continues on a verifying chain",
          holds:
            resumed.ok &&
            resumed.value.resumed.reason === "lease_expired" &&
            appended.ok &&
            (after[0]?.payload as { specVersion?: string }).specVersion === "heniochos/ledger@1" &&
            before.every((h, i) => after[i]?.hash === h) &&
            (await next.ledger.verify({ kind: "run", ref: live.value.run })).kind === "verified",
        },
      ];
    } finally {
      for (const s of opened) {
        s.close();
      }
      rmSync(dir, { recursive: true, force: true });
    }
  },
};
/** The per-group event limit (X1 §13.1): a group of three trips it below 3 and holds at and above 3. */
const GROUP_LIMIT: LimitCase = {
  name: "maxEventsPerGroup",
  boundary: 3,
  fires: async (_ctx, value) =>
    !(
      await (
        await opened(CONFIG, memory({ maxEventsPerGroup: value }))
      ).tryAppend([appDraft, appDraft, appDraft])
    ).ok,
};

export const kit: StandaloneKit<LedgerConfig, LedgerDeps> = {
  part: "ledger",
  tier: "C0",
  config: CONFIG,
  deps: () => ({ store: memory() }),
  construct: createLedger,
  required: { config: [], seams: ["store"] },
  adopt,
  scenarios: [
    ...LEDGER_CASES,
    ...WAIT_CASES,
    STORE_SCENARIO,
    SQLITE_SCENARIO,
    MIGRATION_SCENARIO,
    ...GOVERNANCE_CASES,
    ...ERASE_CASES,
    ...LEDGER_PROJECTION_CASES,
  ],
  knobs: [
    {
      name: "workers",
      values: [1, 2],
      observe: async (_ctx, value) =>
        refusalCode(() => createLedger({ workers: value as number }, { store: unfenced() })),
    },
    {
      name: "extensions",
      values: [[], BARE_LOOP_KINDS as unknown as never],
      observe: async (_ctx, value) =>
        (
          await (
            await opened({ extensions: value as unknown as readonly KindSpec[] }, memory())
          ).tryAppend([appDraft])
        ).ok,
    },
  ],
  limits: [GROUP_LIMIT],
  mutants: CHECKER_MUTANTS as MutantSuite,
  live: LIVE_CASES,
};
