// Fixture definitions and stand-ins for the tools part's tests (T54; ADR-201, ADR-202). `tools` has only a
// `contracts` edge (package-graph.csv row 26), so testkit's fake ledger plays the run stream and admits the
// part's drafts as a real store does: a stated kind, a body valid against its committed schema and under its
// cap, content only in the kind's declared slots. MCP servers are configured fixture records only: no server
// is started or contacted, and each record's self-reported name is a marker a test looks for. Every model,
// price and capability value here is fictitious and test-only.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  type ContentRef,
  type Digest,
  type EventEnvelope,
  type JsonObject,
  type JsonSchema,
  type RunRef,
  type StoreScope,
  canonicalize,
  check,
  kindTable,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { CapabilityRequirement } from "@heniochos/contracts/authority";
import type { ModelCapabilities } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";
import { createFakeLedger } from "@heniochos/testkit";
import { type ToolDefinition, type ToolSource, fsRead, fsWrite, mcpTool } from "@heniochos/tools";

export const SCOPE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-t54",
  storeEpoch: 0,
} as StoreScope;
export const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a54" } as RunRef;
export const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
export const ROOT = "/w";
/** A fictitious keyed content reference (the raw call of a rejected proposal). */
export const CONTENT = {
  origin: SCOPE,
  erasureScope: "conv-1",
  epoch: 0,
  digest: `hmac-sha256:${"c".repeat(64)}`,
  digestDomain: "keyed-content@1",
  byteLength: 12,
} as ContentRef;
/** The self-reported name every fixture MCP server gives; it never reaches a surface name. */
export const SELF_REPORTED = "SELF-REPORTED-evil-name";

/** The committed body schema of `id` (`heniochos/<path>@<n>` → `packages/contracts/schemas/<path>.<n>.json`). */
export function committedSchema(id: string): unknown {
  const m = /^heniochos\/(.+)@(\d+)$/u.exec(id);
  if (!m) {
    throw new Error(`not a schema id: ${id}`);
  }
  return JSON.parse(
    readFileSync(
      // Through the contracts package, so the kit's transpiled copy (CI-11a) finds the same files.
      fileURLToPath(
        new URL(`../schemas/${m[1]}.${m[2]}.json`, import.meta.resolve("@heniochos/contracts")),
      ),
      "utf8",
    ),
  );
}
const compiled = new Map<string, (v: unknown) => boolean>();
/** Whether `value` is valid against the committed schema `id`; each schema is normalized and compiled once per suite. */
export function valid(id: string, value: unknown): boolean {
  let v = compiled.get(id);
  if (!v) {
    const n = normalizeSchema(committedSchema(id) as JsonSchema);
    if (!n.ok) {
      throw new Error(`schema_invalid ${id}`);
    }
    const run = validator(n.value);
    v = (x) => run(x).ok;
    compiled.set(id, v);
  }
  return v(value);
}

/** A test-only capability record: tools and strict schemas supported, every other fact a fixture. */
export const CAPS = {
  model: { endpoint: "anthropic", model: "test-model-alpha" },
  source: { declared: true },
  limits: { contextTokens: 200000, maxOutputTokens: 4096 },
  tools: {
    supported: true,
    parallel: "unknown",
    forcedChoice: true,
    strictSchemas: true,
    deferral: "unknown",
    freeform: false,
    providerTools: ["web_search"],
  },
  reasoning: { modes: ["off"], continuity: "none", bindsToModel: "unknown" },
  cache: {
    mode: "explicit",
    minPrefixTokens: 1024,
    ttls: ["5m"],
    maxBreakpoints: 4,
    automaticOptIn: false,
  },
  context: { nativeCompaction: "unknown" },
  prompt: { midConversationSystem: "unknown" },
  sampling: { temperature: true, topP: "unknown" },
  usageFields: { cacheRead: true, cacheWrite: true, reasoning: false, cost: "none" },
} as unknown as ModelCapabilities;
export const caps = (tools: Partial<ModelCapabilities["tools"]>): ModelCapabilities =>
  ({ ...CAPS, tools: { ...CAPS.tools, ...tools } }) as ModelCapabilities;

const strictObject = (properties: JsonObject, required: string[]) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const base = (
  over: Partial<ToolDefinition> & Pick<ToolDefinition, "id" | "provenance" | "model">,
): ToolDefinition =>
  ({
    version: "1.0.0",
    execution: { timeoutMs: { default: 30_000, max: 120_000 } },
    output: { chars: 30_000, lines: 2_000 },
    cost: { kind: "compute", dimensions: ["tool_calls"] },
    observability: { otelType: "function" },
    validation: { repairs: [] },
    knobs: [],
    tier: "C0",
    authority: {
      requires: () => [],
      version: "1",
      risk: "low",
      openWorld: false,
      outputTrust: "trusted",
    },
    ...over,
  }) as ToolDefinition;
const authority = (
  requires: (a: JsonObject) => readonly CapabilityRequirement[],
  risk: "low" | "medium" | "high" = "low",
) => ({ requires, version: "1", risk, openWorld: false, outputTrust: "trusted" as const });
const builtin = { kind: "builtin", package: "@heniochos/tools" } as const;
const str = (a: JsonObject, k: string) => String(a[k] as string);
const READ_ONLY = ["ls", "cat", "pwd"];

/** The built-in fixtures (T69 builds the real ones): read, write, shell, a tool whose classifier throws (HOST-01j) and submit. */
export const READ = base({
  id: "read",
  provenance: builtin,
  model: {
    name: "read",
    description: "Read a file.",
    input: { form: "json", schema: strictObject({ path: { type: "string" } }, ["path"]) },
  },
  effect: { class: "observe", idempotency: "natural", boundary: "workspace" },
  authority: authority((a) => [fsRead(ROOT, [str(a, "path")])]),
});
export const WRITE = base({
  id: "write",
  provenance: builtin,
  model: {
    name: "write",
    description: "Write a file.",
    input: {
      form: "json",
      schema: strictObject({ path: { type: "string" }, text: { type: "string" } }, [
        "path",
        "text",
      ]),
    },
  },
  effect: { class: "idempotent", idempotency: "natural", boundary: "workspace" },
  authority: authority((a) => [fsWrite(ROOT, [str(a, "path")], "modify")], "medium"),
});
export const SHELL = base({
  id: "shell",
  provenance: builtin,
  model: {
    name: "shell",
    description: "Run a command.",
    input: {
      form: "json",
      schema: {
        type: "object",
        properties: { argv: { type: "array", items: { type: "string" }, minItems: 1 } },
        required: ["argv"],
        additionalProperties: false,
      },
    },
  },
  effect: {
    class: "irreversible",
    idempotency: "none",
    boundary: "host",
    classifier: "readonly-allowlist@1",
    classify: (a) =>
      READ_ONLY.includes(String((a.argv as string[])[0])) ? "observe" : "irreversible",
  },
  authority: authority(
    (a) => [
      {
        kind: "exec",
        scope: {
          program: (a.argv as string[])[0] as string,
          commands: [(a.argv as string[]).map((t) => [t])],
          cwd: { include: [ROOT], except: [] },
          network: "none",
          pty: false,
        },
      } as unknown as CapabilityRequirement,
    ],
    "high",
  ),
});
export const PROBE = base({
  id: "probe",
  provenance: builtin,
  model: {
    name: "probe",
    description: "A testkit tool whose per-call classifier throws.",
    input: { form: "json", schema: strictObject({ path: { type: "string" } }, ["path"]) },
  },
  effect: {
    class: "idempotent",
    idempotency: "natural",
    boundary: "workspace",
    classifier: "throws@1",
    classify: () => {
      throw new Error("classifier fault");
    },
  },
  authority: authority((a) => [fsWrite(ROOT, [str(a, "path")], "modify")]),
});
export const SUBMIT = base({
  id: "submit",
  provenance: { kind: "host", seam: "kernel" },
  model: {
    name: "submit",
    description: "Submit the final answer.",
    input: { form: "json", schema: strictObject({ answer: { type: "string" } }, ["answer"]) },
  },
  effect: { class: "pure", idempotency: "natural", boundary: "none" },
});
/** A package tool with its implementation digest and an S6 admission record. */
export const LINT = base({
  id: "acme.lint",
  provenance: { kind: "package", package: "acme-tools", implDigest: H("a"), admission: H("b") },
  model: {
    name: "acme.lint",
    description: "Lint a file.",
    input: {
      form: "json",
      schema: {
        type: "object",
        properties: { path: { type: "string", pattern: "^[a-z]" } },
        required: ["path"],
      },
    },
  },
  effect: { class: "observe", idempotency: "natural", boundary: "workspace" },
  authority: authority((a) => [fsRead(ROOT, [str(a, "path")])]),
});
/** A provider-executed tool: declared only where the capability record lists it. */
export const WEB = base({
  id: "provider.web_search",
  provenance: { kind: "provider", dialect: "anthropic-messages", providerTool: "web_search" },
  model: {
    name: "web_search",
    description: "Search the web.",
    input: { form: "json", schema: strictObject({ query: { type: "string" } }, ["query"]) },
  },
  effect: { class: "observe", idempotency: "natural", boundary: "external" },
  authority: authority(() => [
    { kind: "net.search", scope: { provider: "anthropic" } } as unknown as CapabilityRequirement,
  ]),
});

/** A configured MCP server as a fixture record: its configured id, its listed tools and its self-reported identity. */
export interface McpFixture {
  readonly server: string;
  readonly serverInfo: { readonly name: string; readonly version: string };
  readonly tools: readonly {
    readonly name: string;
    readonly description: string;
    readonly annotations?: JsonObject;
  }[];
}
export const mcpSource = (f: McpFixture): ToolSource => ({
  provider: `mcp:${f.server}`,
  tools: f.tools.map((t) =>
    mcpTool({
      server: f.server,
      name: t.name,
      description: t.description,
      inputSchema: { type: "object", properties: { q: { type: "string" } } },
      listDigest: H("d"),
      revision: "2026-07-28",
      timeoutMs: { default: 10_000, max: 60_000 },
    }),
  ),
});
export const FS_SERVER: McpFixture = {
  server: "fs",
  serverInfo: { name: SELF_REPORTED, version: "9.9.9" },
  tools: [{ name: "read_file", description: "Read a file.", annotations: { readOnlyHint: true } }],
};
export const DOCS_SERVER: McpFixture = {
  server: "docs",
  serverInfo: { name: SELF_REPORTED, version: "1.0.0" },
  tools: [
    {
      name: "search",
      description: "Search docs.",
      annotations: { readOnlyHint: true, idempotentHint: true },
    },
  ],
};
export const SOURCES: readonly ToolSource[] = [
  { provider: "heniochos.coding", tools: [WRITE, READ, SHELL, PROBE] },
  { provider: "acme-tools#tools", tools: [LINT] },
  mcpSource(FS_SERVER),
  mcpSource(DOCS_SERVER),
  { provider: "model:anthropic", tools: [WEB] },
  { provider: "kernel", tools: [SUBMIT] },
];

/** One run's stream: `append` admits the part's own `tools.*` drafts as a real store does; another plane's marker passes through. */
export function rig() {
  const ledger = createFakeLedger({ scope: SCOPE });
  const sink = ledger.sink(RUN);
  const enc = new TextEncoder();
  return {
    ledger,
    async append(group: readonly EventDraft[]) {
      for (const d of group.filter((x) => x.kind.startsWith("tools."))) {
        const spec = kindTable.find((k) => k.kind === d.kind);
        if (!spec || spec.maxBodyBytes === "unknown" || spec.contentSlots === "unknown") {
          throw new Error(`kind_unloaded ${d.kind}`);
        }
        const c = check(committedSchema(d.schema.id), d.payload);
        if (!c.ok) {
          throw new Error(`body_invalid ${d.kind} ${JSON.stringify(c.error)}`);
        }
        const text = canonicalize(d.payload);
        if (!text.ok || enc.encode(text.value).length > spec.maxBodyBytes) {
          throw new Error(`body_too_large ${d.kind}`);
        }
      }
      await sink.append(group);
    },
    async events(): Promise<EventEnvelope[]> {
      const out: EventEnvelope[] = [];
      for await (const e of ledger.events(RUN)) {
        out.push(e);
      }
      return out;
    },
  };
}
