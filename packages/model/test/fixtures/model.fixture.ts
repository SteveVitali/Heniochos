// TEST-ONLY fixtures for the model part's T35 slice. Every price, model id, gateway code and
// capability value here is fictitious and labelled so: none is a real provider's price or fact, and
// none may be copied into a shipped table (the real Claude Haiku 5.5 table and snapshot are the live
// legs', D-T35-3). Instants are synthetic (`future-ok` does not apply: they are all in the past and
// name no event); a fixture carries no retrieval or observation date of its own.
import { createHash } from "node:crypto";
import type { ChargeRef, ContentRef, Decimal, RecordRef, RunRef } from "@heniochos/contracts";
import type {
  ModelCapabilities,
  ModelRequest,
  PriceRecord,
  PriceTable,
} from "@heniochos/contracts/model";
import { priceTableDigest } from "@heniochos/model";

export const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-1", storeEpoch: 0 };
export const RUN = { scope: SCOPE, run: "run-1" } as unknown as RunRef;
export const ref = (seq: number): RecordRef =>
  ({
    stream: { kind: "run", ref: RUN },
    seq,
    hash: `sha256:${String(seq % 10).repeat(64)}`,
  }) as unknown as RecordRef;
export const charge = (n: string): ChargeRef =>
  ({ scope: SCOPE, id: `charge-${n}` }) as unknown as ChargeRef;
/** A content reference whose keyed digest is a stand-in derived from `label` (no key, no content behind it). */
export const content = (label: string): ContentRef =>
  ({
    origin: SCOPE,
    erasureScope: "conversation:conv-1",
    epoch: 1,
    digest: `hmac-sha256:${createHash("sha256").update(label).digest("hex")}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as unknown as ContentRef;
export const d = (coefficient: string, scale = 0): Decimal => ({ coefficient, scale }) as Decimal;

/** Fictitious model ids on the Anthropic endpoint (test-only). */
export const MODEL = { endpoint: "anthropic", model: "test-model-alpha" } as const;
export const OTHER = { endpoint: "anthropic", model: "test-model-unpriced" } as const;
export const AT = "2001-01-01T00:00:00Z"; // synthetic call instant

const source = { kind: "operator", retrievedAt: "2000-01-01T00:00:00Z" } as const; // synthetic: declared by the test, never retrieved
/** TEST-ONLY rates per 1,000,000 tokens, in USD, chosen for hand-checkable arithmetic. */
export const ALPHA: PriceRecord = {
  key: MODEL,
  kind: "list",
  currency: "USD",
  denominator: "1000000",
  rates: {
    input: d("1"),
    output: d("5"),
    cacheRead: d("1", 1),
    cacheWrite: { "5m": d("125", 2), "1h": d("2") },
  },
  tiers: [
    {
      when: { promptTokensAbove: "1000" },
      rates: {
        input: d("2"),
        output: d("10"),
        cacheRead: d("2", 1),
        cacheWrite: { "5m": d("25", 1), "1h": d("4") },
      },
    },
  ],
  modifiers: { inferenceGeo: { "test-geo": d("11", 1) }, batch: d("5", 1) },
  source,
  validFrom: "2000-01-01T00:00:00Z",
} as unknown as PriceRecord;
/** The same key's earlier record, expired before `AT`: its stale rate must never be used. */
const { tiers: _tiers, ...untiered } = ALPHA;
export const ALPHA_OLD: PriceRecord = {
  ...untiered,
  rates: { input: d("9"), output: d("9") },
  validFrom: "1999-01-01T00:00:00Z",
  validUntil: "2000-01-01T00:00:00Z",
} as unknown as PriceRecord;
/** A record that has expired by `AT` with nothing after it. */
export const EXPIRED: PriceRecord = {
  ...ALPHA,
  key: { endpoint: "anthropic", model: "test-model-expired" },
  validUntil: "2000-06-01T00:00:00Z",
} as unknown as PriceRecord;
/** A declared-free local model (test-only). */
export const FREE: PriceRecord = {
  key: { endpoint: "local:test@host", model: "test-model-local" },
  kind: "free",
  currency: "USD",
  denominator: "1000000",
  rates: { input: d("0"), output: d("0") },
  source,
  validFrom: "2000-01-01T00:00:00Z",
} as unknown as PriceRecord;

export const table = (entries: readonly PriceRecord[]): PriceTable =>
  ({ entries: [...entries], digest: priceTableDigest(entries) }) as PriceTable;
export const PRICES = table([ALPHA_OLD, ALPHA, EXPIRED, FREE]);

/** A TEST-ONLY declared capability record: every fact chosen, none observed. */
export const CAPS: ModelCapabilities = {
  model: MODEL,
  source: { declared: true },
  limits: { contextTokens: 200000, maxOutputTokens: 4096 },
  tools: {
    supported: true,
    parallel: "unknown",
    forcedChoice: true,
    strictSchemas: true,
    deferral: "unknown",
    freeform: false,
    providerTools: "unknown",
  },
  reasoning: { modes: ["off", "budget"], continuity: "opaque", bindsToModel: "unknown" },
  cache: {
    mode: "explicit",
    minPrefixTokens: 1024,
    ttls: ["5m", "1h"],
    maxBreakpoints: 4,
    automaticOptIn: false,
  },
  context: { nativeCompaction: "unknown" },
  prompt: { midConversationSystem: "unknown" },
  sampling: { temperature: true, topP: "unknown" },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: false, cost: "none" },
} as unknown as ModelCapabilities;

/** A minimal request for the fictitious model. */
export const request = (over: Partial<ModelRequest> = {}): ModelRequest =>
  ({
    call: 1,
    attempt: 1,
    purpose: "main",
    model: MODEL,
    system: [{ type: "text", text: "You are a test." }],
    messages: [{ role: "user", content: [{ type: "text", text: "Say hi." }] }],
    output: { maxTokens: 100 },
    ...over,
  }) as ModelRequest;

/** TEST-ONLY gateway error codes (gateways are C1): a fictitious product and code. */
export const TEST_GATEWAY = {
  product: "test-gateway",
  codes: { test_quota_spent: "quota_exhausted" },
} as const;
