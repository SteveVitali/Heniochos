// The `sdk` census's world (T94k.3, deliverables 1 and 4; ADR-323), built whole in memory: this module
// and `census.ts` load in the census gate's child, where neither `vitest` nor `live-support.ts` loads.
// One world serves one census run of one cell, over the start's own code (`startCensusRun`):
// - the store is the ledger's memory store, sealing through `ledger`'s test keystore;
// - custody is a stand-in of its own that releases fake raw MAC bytes and states a custody report;
// - the broker is a stand-in for `EgressBrokerHandle`'s 14 members: each member the run calls answers
//   as egress's own client does, recording through the client deps' `append` with egress's exported
//   drafts; `extend` and `routeBase` refuse `egress_unavailable`; `turn` answers `ok` and, with `flush`
//   and `close`, records nothing (T94m.2, amending ADR-323 decision 8 on this one member: every run
//   pushes its model placement's turn at each opening). It listens on nothing, and the model route's
//   requests go to the scripted exchanges;
// - the sandbox is `sandbox`'s core over testkit's exec and probe fakes;
// - the host port injects every reader, holds one `AGENTS.md` in memory and reads nothing real.
// Compose takes the world's forwarding fillers and seams before the run builds; the census option
// binds each one once, through the binders here, to the run's own. An unbound forwarder throws.
// Fake credentials only; no network, no child, no file.
import {
  type EventEnvelope,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  credentialFingerprint,
  digest,
  err,
  fakeCredential,
  ok,
  refusal,
  unwrap,
} from "@heniochos/contracts";
import type { EgressPolicy } from "@heniochos/contracts/authority";
import {
  CUSTODY_TARGETS,
  type CredentialBinding,
  type PlacementCredentials,
  type RunCustodyReport,
} from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import { POLICY_SCHEMA, bootstrapLocalIdentity } from "@heniochos/authority";
import type { AssemblySinks } from "@heniochos/compose";
import {
  BROKER_ENFORCEMENT,
  type BrokerClientDeps,
  type BrokerEndpoint,
  type EgressBrokerHandle,
  checkPolicy,
  custodyBoundDraft,
  mintPlaceholder,
  placementMintedDraft,
  placementRevokedDraft,
  policyLoadedDraft,
} from "@heniochos/egress";
import type { InstructionFiles } from "@heniochos/instructions";
import type { CustodyKeystore } from "@heniochos/keystore";
import { createLedger, createMemoryStore, testKeystore } from "@heniochos/ledger";
import {
  EXCHANGE_FORMAT,
  type RecordedExchange,
  eventChunks,
  replayExchanges,
} from "@heniochos/model";
import { type SandboxProvider, createSandbox } from "@heniochos/sandbox";
import { spawnGuard } from "@heniochos/sandbox/macos";
import {
  type ComposedRunCensus,
  type ComposedRunDeps,
  type ComposedRunRequest,
  type CompositionHost,
  type DefinitionFillers,
  type LiveCoreComposition,
  type PublishedDefinition,
  createCompositionHost,
  createLiveCoreComposition,
} from "@heniochos/sdk";
import { createFakeExec, createFakeProbe, steppedClock } from "@heniochos/testkit";
import { FIELDS, H, MODEL, configOf } from "./support.js";

export const SCOPE = {
  deployment: "dep-census",
  tenant: "ten-census",
  store: "store-census",
  storeEpoch: 0,
} as StoreScope;
/** Paths no reader opens: the home the layout derives from and the run's one workspace root. */
const HOME = "/census/home";
export const ROOT = "/census/workspace";
/** The world's one instruction file, which the compile binds under the `instructions` instance. */
const AGENTS = new TextEncoder().encode("# Census\nAnswer once the test command passes.\n");
/** Each component kind's implementation digest, as the census's host answers it. */
export const IMPL = H("7");
const CHECK = "/fixture/bin/check";
/** Three programs whose output fills the window, so the chain compacts before the next request (T94g.1's form). */
export const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2", "/fixture/bin/talk-3"] as const;
/** One output over the trigger with no older step to evict: the chain records a compaction that applies nothing. */
export const WIDE = "/fixture/bin/talk-wide";
/** The capability record the world binds: tools supported, and a window the compaction's trigger reads. */
const WINDOW = 30_000;
const CAPABILITIES = {
  model: MODEL,
  tools: { supported: true, strictSchemas: false, providerTools: [] },
  limits: { contextTokens: WINDOW, maxOutputTokens: 256 },
};
/** The imported secret the user layer grants the model route, as a fake credential (T3's convention). */
const NAME = "FIXTURE_PROVIDER_KEY";
const KEY = fakeCredential("anthropic-api-key", 943);
/** Fake key bytes: the scope's MAC key custody releases, and the run's fingerprint key. */
const MAC = new Uint8Array(32).fill(0x5c);
const FINGERPRINT_KEY = new Uint8Array(32).fill(0x36);
const TARIFF = {
  priceRecord: H("f"),
  currency: "USD",
  rates: [{ input: { coefficient: "1", scale: 6 }, output: { coefficient: "2", scale: 6 } }],
  change: { kind: "agreed" },
} as const;

/** One block of a scripted answer: text, or a tool call. */
type Block = { readonly text: string } | { readonly tool: string; readonly input: object };
/** One synthetic Messages exchange answering `blocks` (T94c's fixture form). */
export function exchange(blocks: readonly Block[]): RecordedExchange {
  const body = blocks.flatMap((b, index): object[] => [
    {
      type: "content_block_start",
      index,
      content_block:
        "text" in b
          ? { type: "text", text: "" }
          : { type: "tool_use", id: `toolu_${String(index + 1)}`, name: b.tool, input: {} },
    },
    {
      type: "content_block_delta",
      index,
      delta:
        "text" in b
          ? { type: "text_delta", text: b.text }
          : { type: "input_json_delta", partial_json: JSON.stringify(b.input) },
    },
    { type: "content_block_stop", index },
  ]);
  const usage = { input_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  const events = [
    {
      type: "message_start",
      message: { id: "msg-census", model: MODEL.model, usage: { ...usage, output_tokens: 1 } },
    },
    ...body,
    {
      type: "message_delta",
      delta: { stop_reason: blocks.some((b) => "tool" in b) ? "tool_use" : "end_turn" },
      usage: { output_tokens: 2 },
    },
    { type: "message_stop" },
  ];
  return {
    format: EXCHANGE_FORMAT,
    dialect: "anthropic-messages",
    provenance: { kind: "synthetic", basis: "hand-built for the sdk census (T94k.3)" },
    request: { method: "POST", path: "/v1/messages", headers: {} },
    response: {
      status: 200,
      headers: { "content-type": "text/event-stream" },
      chunks: eventChunks(
        events.map((data) => ({ event: (data as { type: string }).type, data: data as never })),
      ),
    },
  } as RecordedExchange;
}

/** The world's instruction files: one `AGENTS.md` at the workspace root, held in memory. */
function memoryFiles(): InstructionFiles {
  const absent = (code: string) => err(refusal(code, "the census reads its one instruction file"));
  return {
    root: async (path) => (path === ROOT ? ok(path) : absent("root_ambiguous")),
    list: async (at, dir) =>
      ok(
        at === ROOT && dir.length === 0
          ? [
              {
                name: "AGENTS.md",
                kind: "file" as const,
                identity: "census:1",
                size: AGENTS.length,
              },
            ]
          : undefined,
      ),
    read: async (at, path, identity) =>
      at === ROOT && path.join("/") === "AGENTS.md" && identity === "census:1"
        ? ok(AGENTS.slice())
        : absent("source_changed"),
  };
}
/** The host port with every reader injected (T94b's scan): no real home, environment or file. */
function host(): CompositionHost {
  const files = memoryFiles();
  const port = createCompositionHost({
    platform: () => "darwin",
    home: () => HOME,
    environment: () => ({}),
    macosFacts: () => ({ os: "darwin", arch: "arm64", kernel: "23.4.0" }),
    checkHelper: () => ({ state: "present" }),
    packageDir: () => undefined,
    instructionFiles: () => files,
    workspaceFile: () => undefined,
    freshWorkspace: () => {
      throw new RangeError("the census makes no workspace");
    },
  });
  // Each kind's digest is the census's, so the subject compiles the plan `buildRun` compiles.
  const implDigests = (kinds: readonly string[]) =>
    Object.freeze({
      digests: Object.fromEntries(kinds.map((k) => [k, IMPL])),
      unread: [],
      issues: [],
    });
  return Object.freeze({ ...port, implDigests });
}

/** Custody's stand-in: the run's scope keys as fake raw MAC bytes, and its custody report; every other member refuses. */
function custody(): CustodyKeystore {
  const report: RunCustodyReport = {
    placement: "sidecar",
    providers: { kek: "kek-file", "scope-key": "kek-file", secret: "kek-file", master: "kek-file" },
    escrow: "no-escrow",
    epoch: 0,
    roots: [
      {
        root: `${HOME}/.heniochos/keys`,
        purpose: "keystore",
        backup: { excluded: true, exclusion: { kind: "unobserved" } },
      },
    ],
    ledgerBackup: { kind: "unverified" },
  };
  const served = {
    writer: "census",
    scopeKeys: async (r: { scope: unknown; epoch: number }) => ({
      kind: "released",
      keys: { ...r, dek: new Uint8Array(32), mac: MAC.slice(), close: async () => undefined },
    }),
    custody: async () => report,
    close: async () => undefined,
  };
  const refused = async () =>
    refusal("custody_unavailable", "the census's custody serves its scope keys and report only");
  return new Proxy(served, {
    get: (t, k) => (k === "then" ? undefined : k in t ? t[k as keyof typeof t] : refused),
  }) as unknown as CustodyKeystore;
}

/** The broker's stand-in over the client deps the run connects with (ruling 2 for T94k.3, point 1). */
function broker(d: BrokerClientDeps): EgressBrokerHandle {
  const tokens = new Map<string, string>();
  const policies = new Map<string, EgressPolicy>();
  const bound = new Map<string, CredentialBinding>();
  const port = 9;
  const endpoint = { kind: "loopback", port } as BrokerEndpoint;
  const enforcement = unwrap(digest(BROKER_ENFORCEMENT), "sdk-census");
  const unavailable = (): Result<never, Refusal> =>
    err(refusal("egress_unavailable", "the census's broker serves no network"));
  // Each record commits before its member answers, as the client's do; a lost one refuses.
  const record = async (drafts: readonly EventDraft[]) =>
    d.append(drafts).then(
      () => true,
      () => false,
    );
  return {
    endpoint,
    enforcement: BROKER_ENFORCEMENT,
    pid: 0,
    state: () => "ready",
    async load(placement, policy) {
      const checked = checkPolicy(policy);
      if (!checked.ok) {
        return checked;
      }
      const token = tokens.get(placement.id) ?? `census-token-${String(tokens.size + 1)}`;
      const policyDigest = unwrap(digest(checked.value), "sdk-census");
      const body = {
        placement: placement.id,
        version: checked.value.version,
        grantSet: checked.value.grantSet,
        policy: policyDigest,
        presets: checked.value.presets,
        enforcement,
      };
      if (!(await record([policyLoadedDraft(body as never)]))) {
        return unavailable();
      }
      tokens.set(placement.id, token);
      policies.set(placement.id, checked.value);
      return ok({ token, version: checked.value.version, digest: policyDigest });
    },
    extend: async () => unavailable(),
    turn: async () => ok(undefined),
    routeBase: () => unavailable(),
    async bind(bindings) {
      const read = d.custody ? await d.custody() : undefined;
      if (!d.content || !read?.ok) {
        return read && !read.ok ? read : unavailable();
      }
      const content = d.content;
      const entries = await Promise.all(
        bindings.map(async (b) => ({
          ...b,
          destination: { ...b.destination, pathPrefix: await content(b.destination.pathPrefix) },
          ...(b.secret.name === NAME
            ? { custody: "env-import", outcome: "resolved" }
            : { outcome: "secret_unavailable" }),
        })),
      );
      if (
        !(await record([custodyBoundDraft({ bindings: entries, custody: read.value } as never)]))
      ) {
        return unavailable();
      }
      const missing = entries.findIndex((e) => e.outcome !== "resolved");
      if (missing >= 0) {
        return err(
          refusal("secret_unavailable", "a bound secret is not held", ["bindings", missing]),
        );
      }
      bindings.forEach((b) => bound.set(b.id, b));
      return ok(undefined);
    },
    async fingerprints(secrets) {
      if (secrets.some((s) => s.name !== NAME)) {
        return err(
          refusal("secret_unavailable", "a named secret could not be resolved", ["secrets"]),
        );
      }
      const fingerprints = secrets.map((s) =>
        unwrap(credentialFingerprint(FINGERPRINT_KEY, KEY), s.name),
      );
      return ok(Object.freeze({ key: FINGERPRINT_KEY.slice(), fingerprints }));
    },
    async mint(placement) {
      const [token, loaded] = [tokens.get(placement.id), policies.get(placement.id)];
      if (!token || !loaded) {
        return err(refusal("config_invalid", "the placement has no loaded policy", ["placement"]));
      }
      const entries = loaded.routes.flatMap((r) => {
        const id = r.credential?.binding;
        const b = id === undefined ? undefined : bound.get(id);
        return b ? [{ route: r, b, ph: mintPlaceholder() }] : [];
      });
      const origin = placement.origin === undefined ? {} : { origin: placement.origin };
      const minted = placementMintedDraft({
        placement: placement.id,
        ...origin,
        bindings: entries.map((e) => ({
          binding: e.b.id,
          secret: e.b.secret.name,
          route: e.route.id,
        })),
        expiresAt: placement.expiresAt,
      } as never);
      if (!(await record([minted]))) {
        return unavailable();
      }
      const routes = Object.fromEntries(
        entries.map((e) => [
          e.route.id,
          {
            baseUrl: `http://127.0.0.1:${String(port)}/${token}/${e.route.id}`,
            placeholderHeaders: { [e.b.slot.header]: e.ph },
          },
        ]),
      );
      const credentials = { placement: placement.id, run: placement.run, ...origin };
      return ok({
        ...credentials,
        routeToken: token,
        routes,
        env: {},
        expiresAt: placement.expiresAt,
      } as unknown as PlacementCredentials);
    },
    async revoke(placement, cause, effect) {
      tokens.delete(placement);
      policies.delete(placement);
      return (await record([placementRevokedDraft({ placement, cause } as never, effect)]))
        ? ok(undefined)
        : unavailable();
    },
    flush: async () => undefined,
    close: async () => undefined,
  };
}

/** The sandbox core's backend: testkit's probe and exec fakes, the fixture's programs scripted. */
function provider(): SandboxProvider {
  const probe = createFakeProbe({ level: "full" });
  const programs = {
    [CHECK]: { stdout: `${JSON.stringify({ executed: 1, failed: 0 })}\n` },
    ...Object.fromEntries(TALK.map((p, i) => [p, { stdout: "abc"[i]?.repeat(9_000) ?? "" }])),
    [WIDE]: { stdout: "w".repeat(20_000) },
  };
  const handleOf = (ref: { placement: string; fence: never }) => ({
    ...createFakeExec({ placement: ref.placement, fence: ref.fence, programs }),
    capabilities: probe.capabilities,
  });
  return {
    capabilities: probe.capabilities,
    access: "execution-capable",
    probe: async (p: never) => ({
      ...(await probe.probe(p)),
      custody: Object.fromEntries(CUSTODY_TARGETS.map((t) => [t, "unreachable"])),
    }),
    create: async (r: { run: RunRef; placement: string; fence: unknown }) => ({
      backend: probe.capabilities.backend.id,
      provider: `census-${r.placement}`,
      run: r.run,
      placement: r.placement,
      fence: r.fence,
    }),
    setup: async (ref: never) => handleOf(ref),
    resume: async (ref: never) => handleOf(ref),
    async *list() {
      // The census lists no placement.
    },
    fence: { stop: async () => ({ kind: "unproven", reason: "the census fences nothing" }) },
    deleteSnapshot: async () => ({
      kind: "refused",
      code: "capability_unsupported",
      reason: "none",
    }),
  } as unknown as SandboxProvider;
}

/** The composition's own `model` field, from a composition that is never started, over `transport`. */
export function modelField(transport: typeof fetch): LiveCoreComposition["model"] {
  const unused = () => {
    throw new RangeError("the census drives no engine");
  };
  const c = createLiveCoreComposition(
    { deployment: "local-census", scope: SCOPE },
    {
      host: host(),
      fetch: transport,
      runs: { identity: {}, authority: {}, definitions: {}, run: unused } as never,
      clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
    },
  );
  return (r) => c.model(r);
}

/** A forwarder: every member reads its bound target's, and before its one binding every read throws. */
function forwarder<T extends object>(name: string): { readonly value: T; bind(target: T): void } {
  let target: T | undefined;
  const of = (): T => {
    if (target === undefined) {
      throw new RangeError(`the census's ${name} forwarder is not bound`);
    }
    return target;
  };
  const value = new Proxy(Object.create(null) as T, {
    get(_t, k) {
      if (k === "then") {
        return undefined;
      }
      const t = of();
      const v: unknown = Reflect.get(t, k, t);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
    has: (_t, k) => k in of(),
    ownKeys: () => Reflect.ownKeys(of()),
    getOwnPropertyDescriptor(_t, k) {
      const d = Reflect.getOwnPropertyDescriptor(of(), k);
      return d === undefined ? undefined : { ...d, configurable: true };
    },
  });
  return {
    value,
    bind(t) {
      if (target !== undefined) {
        throw new RangeError(`the census's ${name} forwarder is bound once`);
      }
      target = t;
    },
  };
}
const SEAMS = ["decide", "budget", "model", "effects", "exec"] as const;
type Seam = (typeof SEAMS)[number];
type Own = Parameters<ComposedRunCensus["env"]>[0];

/** What one census run of a cell is built from. */
export interface Cell {
  readonly definition: PublishedDefinition;
  readonly overlay?: ComposedRunRequest["overlay"];
  readonly run: RunRef;
  /** The model's scripted answers, in order. */
  readonly answers: readonly RecordedExchange[];
}
/** A committed record as compose's census reads it, with its body for the oracles. */
export type Committed = Pick<EventEnvelope, "kind" | "seq" | "producer" | "payload">;
/** The store, deps and request of one census run, built on the world's first use. */
export interface Opened {
  readonly request: ComposedRunRequest;
  readonly deps: ComposedRunDeps;
  readonly replay: ReturnType<typeof replayExchanges>;
}
/** One census run's world: its forwarders and their binders, compose's sinks, and the run it opens. */
export interface World {
  readonly fillers: DefinitionFillers;
  readonly seams: Own;
  readonly bind: Pick<ComposedRunCensus, "fillers" | "env">;
  readonly sinks: AssemblySinks;
  open(): Opened;
  /** Compose's lifecycle records, then the run's committed records. */
  events(): Promise<readonly Committed[]>;
}

/** The host's authority configuration: a user layer granting the fixture's programs in the workspace and the model route's key. */
function authority(): ComposedRunDeps["authority"] {
  const exec = (program: string) => ({
    kind: "exec",
    scope: {
      program,
      commands: "opaque",
      cwd: { include: [`${ROOT}/**`], except: [] },
      network: "none",
      pty: false,
    },
    mode: "permit",
  });
  const key = { name: NAME, destination: ["api.anthropic.com:443"], exposure: "header" };
  return {
    policies: [
      {
        layer: "user",
        document: {
          schema: POLICY_SCHEMA,
          grants: [
            ...[CHECK, WIDE, ...TALK].map(exec),
            { kind: "secret.use", scope: key, mode: "permit" },
          ],
          forbid: [],
        },
      },
    ] as never,
    roots: (["custody", "keystore"] as const).map((purpose) => ({
      root: `${HOME}/.heniochos/${purpose === "custody" ? "custody" : "keys"}`,
      purpose,
      backup: { excluded: true, exclusion: { kind: "unobserved" } },
    })) as never,
  };
}
/** The request for `cell`'s run over the world's one workspace root (T94c's form). */
function requestOf(cell: Cell, verified: boolean): ComposedRunRequest {
  const ref = { schema: { id: "heniochos/census/closure@1", digest: H("c") }, digest: H("d") };
  return {
    definition: cell.definition,
    ...(cell.overlay ? { overlay: cell.overlay } : {}),
    run: cell.run,
    spec: {
      conversation: { scope: SCOPE, conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4e99" },
      principal: "principal-1",
    } as never,
    limits: {
      maxOutputTokens: 256,
      closure: {
        identity: ref,
        serializer: ref,
        maxAttempts: 3,
        maxFrontierSlots: 8,
        maxOpenEffects: 8,
        maxOpenChildren: 0,
        maxPendingApprovals: 4,
        maxPendingInputs: 1,
        maxResidualEntriesPerPage: 8,
        maxResidualPages: 2,
        terminalClasses: ["completed", "failed", "cancelled", "budget_exhausted", "refused"],
        protected: {
          events: 16,
          metadataBytes: 3 * 65_536,
          contentBytes: 0,
          work: { scope: SCOPE, id: "acct-recovery" },
        },
      } as never,
    },
    placement: { id: "exec-census", workspace: [ROOT] },
    admission: {
      facts: {
        mode: "interactive",
        channel: true,
        principal: "principal-1",
        writableRoots: [ROOT],
      },
    },
    ...(verified
      ? { verification: { config: configOf({ argv: [CHECK], cwd: ROOT }), task: FIELDS } }
      : {}),
  };
}
/** The deps of one run over `ledger`: the composition's five fields as the world's stand-ins, and the run's seams. */
function depsOf(ledger: ReturnType<typeof createLedger>, model: LiveCoreComposition["model"]) {
  const store = ledger as unknown;
  const sandbox = provider();
  const ids = ["dep-c", "ten-c", "principal-1", "dev-c", "s-1", "s-2", "s-3", "s-4"];
  const identity = bootstrapLocalIdentity(
    {
      channel: "in-process",
      installation: H("1"),
      operator: "op-c",
      ids: () => ids.shift() ?? "none",
    },
    {
      stores: [{ store: SCOPE.store, storeEpoch: SCOPE.storeEpoch }],
      reader: () => ({ run: async () => undefined, receipt: async () => undefined }) as never,
    },
  );
  const clock = steppedClock(Date.UTC(2026, 0, 1), 1000);
  const deps: ComposedRunDeps = {
    composition: {
      store: () => ok({ scope: SCOPE, store, ledger } as never),
      model,
      keystore: () => ok(custody()),
      egress: async (_start, d) => ok(broker(d)),
      sandbox: (r) =>
        ok({
          sandbox: createSandbox(
            { run: r.run },
            {
              record: r.record,
              macos: sandbox,
              platform: () => ({ os: "darwin", arch: "arm64", version: "14.4" }),
              guard: spawnGuard(() => r.fingerprints),
              ...(r.authorizations ? { authorizations: r.authorizations } : {}),
              // Before the decision contexts' instant, so a permit is current (T94c's fixture clock).
              clock,
            },
          ),
          provider: sandbox,
        }),
    },
    host: host(),
    authority: authority(),
    ...(identity.ok ? { identity: identity.value } : {}),
    seams: {
      validationBudget: { admit: async () => ({ kind: "admit" }) } as never,
      decisions: {},
      tariff: () => TARIFF as never,
      model: { endpoint: MODEL.endpoint, capabilities: [CAPABILITIES as never] },
    },
    clock,
  };
  return deps;
}

/** One fresh world for one census run of `cell`, the model field shared; `skip` names one forwarder left unbound. */
export function world(cell: Cell, model: LiveCoreComposition["model"], skip?: string): World {
  const holder = forwarder<DefinitionFillers["instructions"]>("instructions");
  const source = forwarder<DefinitionFillers["tools"]["source"]>("coding-tools");
  const validator = forwarder<NonNullable<DefinitionFillers["validator"]>>("tests-pass");
  const seams = Object.fromEntries(SEAMS.map((s) => [s, forwarder<object>(s)])) as Record<
    Seam,
    ReturnType<typeof forwarder<object>>
  >;
  const verified =
    cell.definition.verify.stopOn.length > 0 && cell.overlay?.verify?.stopOn.length !== 0;
  const bindUnlessSkipped = (name: string, f: () => void) => (name === skip ? undefined : f());
  const composed: Committed[] = [];
  const sink = {
    append: async (group: readonly EventDraft[]) =>
      void group.forEach((d) =>
        composed.push({
          kind: d.kind,
          seq: 0,
          producer: { part: "compose" },
          payload: d.payload,
        } as never),
      ),
  } as unknown as AssemblySinks["compose"];
  let ledger: ReturnType<typeof createLedger> | undefined;
  let opened: Opened | undefined;
  return {
    fillers: {
      instructions: holder.value,
      tools: { source: source.value } as DefinitionFillers["tools"],
      ...(verified ? { validator: validator.value } : {}),
    },
    seams: Object.fromEntries(SEAMS.map((s) => [s, seams[s].value])) as unknown as Own,
    bind: {
      fillers(own) {
        bindUnlessSkipped("instructions", () => holder.bind(own.instructions));
        bindUnlessSkipped("coding-tools", () => source.bind(own.tools.source));
        if (own.validator) {
          const v = own.validator;
          bindUnlessSkipped("tests-pass", () => validator.bind(v));
        }
      },
      env(own) {
        for (const s of SEAMS) {
          bindUnlessSkipped(s, () => seams[s].bind(own[s]));
        }
      },
    },
    sinks: { compose: sink, component: () => sink },
    open() {
      ledger ??= createLedger(
        {},
        { store: createMemoryStore({ scope: SCOPE }), keystore: testKeystore() },
      );
      opened ??= {
        request: requestOf(cell, verified),
        deps: depsOf(ledger, model),
        replay: replayExchanges(cell.answers),
      };
      return opened;
    },
    async events() {
      const out = [...composed];
      for await (const e of ledger?.reader.events(cell.run) ?? []) {
        out.push(e);
      }
      return out;
    },
  };
}
/** The model route's transport: a request under a run's route base (`/<token>/<route>`) replays at its path below it. */
export function transport(current: () => World | undefined): typeof fetch {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : input instanceof URL ? input.href : input;
    const u = new URL(url);
    const replay = current()?.open().replay;
    if (!replay) {
      throw new RangeError("no census run is open");
    }
    return replay.fetch(`${u.origin}/${u.pathname.split("/").slice(3).join("/")}`, init);
  }) as typeof fetch;
}
