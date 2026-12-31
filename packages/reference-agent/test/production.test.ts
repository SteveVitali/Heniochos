import "./no-network.js";
// FIX.11a AC1 to AC4 (ADR-404): the production configuration, `run` and the start through the
// shipped binding, `runHeadlessProcess`, over a world whose host's home is a per-test root.
// - **The document** is `trust/reference-agent.json` in the world's layout, read through the host
//   port's `operatorFile`: absent keeps T100e's start refusal; present it is the configuration,
//   refused at `["config"]`, at `["config", "mode"]` or at the schema's path, naming no host path.
// - **The check** refuses an operator include with an unattended run before any binding is built.
// - **The run** builds each launch's inputs from `runs` alone, with no wrapper and no sandbox.
// - **The controls** (FIX.24; ADR-461) are each refused at their path when invalid, a binding part's
//   own code named in the reason; what they do is `production-controls.test.ts`'.
// - **The start** binds the production identity and run, and a request naming an unknown definition
//   is refused before any model call; the transport is never dialled and nothing is placed.
// A recording `start` stands in for `createReferenceEngine` where a case reads only its inputs.
import { chmodSync, existsSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  budget,
  contracts,
  type contractsModel,
  type contractsRun,
  deployment,
  model,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type HeadlessEntry,
  type HeadlessProcess,
  type ReferenceConfig,
  createReferenceEngine,
  productionRun,
  runHeadlessProcess,
} from "../src/index.js";
import { CAPABILITIES, LIMITS, TARIFF } from "./composed-world.js";
import { PRICE, PRICES } from "./legs/lv01-fixture-support.js";
import { CONFIG, MODEL, type World, fakeComposition, localIdentity, world } from "./support.js";

const RUN = ["run", "--definition", "conversation", "--prompt-file", "-", "--format", "jsonl"];
const UNKNOWN = [
  "run",
  "--definition",
  "fix11a-unknown",
  "--prompt-file",
  "-",
  "--format",
  "jsonl",
];
const RUNS_OF = (workspace: string) => ({
  limits: LIMITS,
  workspace,
  admission: { mode: "interactive", channel: true },
  capabilities: [CAPABILITIES],
  tariff: TARIFF,
});
const DIGEST = `sha256:${"0".repeat(64)}` as const;
const tableOf = (...entries: contractsModel.PriceRecord[]) => ({
  entries,
  digest: model.priceTableDigest(entries),
});
const documentOf = (w: World, more: object = {}) =>
  ({
    ...CONFIG,
    operator: { designation: "op-fix11a" },
    runs: RUNS_OF(join(w.root, "workspace")),
    ...more,
  }) as unknown as ReferenceConfig;

/** The world's `trust/`, from its layout. */
function trustOf(w: World): string {
  const layout = deployment.defaultLayout(w.host.facts());
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  return layout.value.trust;
}
/** Writes `content` as the world's document, `mode` set on it, in an owner-only `trust/`. */
function writeDocument(w: World, content: unknown, mode = 0o600): string {
  mkdirSync(trustOf(w), { recursive: true, mode: 0o700 });
  const path = join(trustOf(w), "reference-agent.json");
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
  chmodSync(path, mode);
  return path;
}
const recorded = (w: World) => existsSync(join(trustOf(w), "installation.json"));

/** One headless invocation over pipes the case owns, with the bindings the `bin` hands. */
async function invoke(w: World, words: readonly string[], start?: HeadlessEntry["start"]) {
  let out = "";
  let err = "";
  const started: Parameters<HeadlessEntry["start"]>[] = [];
  const dialled: unknown[] = [];
  const pipe = (add: (t: string) => void) => ({
    write: (t: string, done: (e?: Error | null) => void) => (add(t), done()),
    on: () => undefined,
  });
  const exits: number[] = [];
  const proc: HeadlessProcess = {
    argv: ["node", "heniochos-cli", ...words],
    stdin: (async function* () {
      yield new TextEncoder().encode("Summarise the fixture repository, FIX11A-PROMPT");
    })(),
    stdout: pipe((t) => (out += t)),
    stderr: pipe((t) => (err += t)),
    on: () => undefined,
    off: () => undefined,
    exit: (code) => exits.push(code),
  };
  const fetch: typeof globalThis.fetch = (...a) => {
    dialled.push(a);
    return Promise.reject(new Error("the transport is never dialled"));
  };
  const recording: HeadlessEntry["start"] = async (...a) => {
    started.push(a);
    return contracts.err(contracts.refusal("engine_unavailable", "a recording start"));
  };
  const host = w.host;
  const code = await runHeadlessProcess(proc, {
    start: start ?? recording,
    host,
    configuration: { bindings: { fetch } },
  });
  const records = out
    .split("\n")
    .filter((l) => l !== "")
    .map((l) => JSON.parse(l) as Record<string, unknown>);
  expect(exits).toEqual([code]);
  expect(out + err, "a host path is named").not.toContain(w.root);
  return { code, err, records, started, dialled, fetch, host };
}
/** The invocation was refused at start at `path`, exit 2, and nothing was started or dialled. */
function refusedAt(r: Awaited<ReturnType<typeof invoke>>, path: readonly (string | number)[]) {
  expect(r.code).toBe(2);
  expect(r.err).toBe("heniochos-cli: config_invalid\n");
  expect(r.records).toHaveLength(1);
  expect(r.records[0]).toMatchObject({
    kind: "result",
    operation: { status: "invalid", refusal: { code: "config_invalid", path } },
    observed: "not_admitted",
    exitCode: 2,
  });
  expect(r.started).toEqual([]);
  expect(r.dialled).toEqual([]);
}

describe("the configuration document (FIX.11a AC1)", () => {
  it("answers T100e's start refusal unchanged when the document is absent", async () => {
    const w = world("fix11a-absent");
    refusedAt(await invoke(w, RUN), ["bindings", "identity"]);
    expect(recorded(w)).toBe(false);
  });

  it("gives the configuration an owner-only document holds, with the production bindings", async () => {
    const w = world("fix11a-valid");
    const document = documentOf(w);
    writeDocument(w, document);
    const r = await invoke(w, RUN);
    expect(r.code).toBe(3);
    expect(r.started).toHaveLength(1);
    const [config, bindings] = r.started[0] ?? [];
    expect(config).toEqual(document);
    expect(bindings).toMatchObject({ fetch: r.fetch, host: r.host });
    expect(bindings?.run({ principal: "p" } as never).request.placement.id).toBe(
      "exec-reference-agent",
    );
    expect(bindings?.identity.operator).toEqual({ kind: "machine-operator", id: "op-fix11a" });
    expect(recorded(w)).toBe(true);
  });

  it.each([
    ["not UTF-8", () => new Uint8Array([0x7b, 0xff, 0xfe, 0x7d])],
    ["not JSON", () => "{ deployment: local }"],
    ["over 65,536 bytes", (w: World) => JSON.stringify(documentOf(w)).padEnd(65_537, " ")],
  ])("refuses a document that is %s at config", async (_name, content) => {
    const w = world("fix11a-malformed");
    writeDocument(w, content(w));
    refusedAt(await invoke(w, RUN), ["config"]);
  });

  it.each([
    ["the file at 0644", (w: World) => writeDocument(w, documentOf(w), 0o644)],
    [
      "a link to a valid owner-only document",
      (w: World) => {
        const target = join(w.root, "elsewhere.json");
        writeFileSync(target, JSON.stringify(documentOf(w)));
        chmodSync(target, 0o600);
        mkdirSync(trustOf(w), { recursive: true, mode: 0o700 });
        symlinkSync(target, join(trustOf(w), "reference-agent.json"));
      },
    ],
    [
      "trust/ at 0755",
      (w: World) => (writeDocument(w, documentOf(w)), chmodSync(trustOf(w), 0o755)),
    ],
  ])("refuses %s at config/mode", async (_name, arrange) => {
    const w = world("fix11a-mode");
    arrange(w);
    refusedAt(await invoke(w, RUN), ["config", "mode"]);
    expect(recorded(w)).toBe(false);
  });

  it.each([
    [
      "an unknown member",
      (w: World) => JSON.stringify({ ...documentOf(w), extra: true }),
      ["config", "extra"],
    ],
    [
      "a top-level __proto__ member",
      (w: World) => `{"__proto__":{"deployment":"x"},${JSON.stringify(documentOf(w)).slice(1)}`,
      ["config", "__proto__"],
    ],
    [
      "a runs member off its schema",
      (w: World) => JSON.stringify(documentOf(w, { runs: { ...RUNS_OF("/w"), workspace: 7 } })),
      ["config", "runs", "workspace"],
    ],
    [
      "an unknown runs member",
      (w: World) => JSON.stringify(documentOf(w, { runs: { ...RUNS_OF("/w"), extra: true } })),
      ["config", "runs", "extra"],
    ],
  ])("refuses %s at the schema's path", async (_name, content, path) => {
    const w = world("fix11a-schema");
    writeDocument(w, content(w));
    refusedAt(await invoke(w, RUN), path);
  });
});

describe("the configuration check (FIX.11a AC2)", () => {
  const unattended = (w: World, include: readonly string[], mode: string) =>
    documentOf(w, {
      operator: { designation: "op-fix11a", workspaceInclude: include },
      runs: { ...RUNS_OF(join(w.root, "workspace")), admission: { mode, channel: false } },
    });

  it("refuses an operator include with an unattended run before any binding is built", async () => {
    const w = world("fix11a-unattended");
    writeDocument(w, unattended(w, [join(w.root, "seeded")], "unattended"));
    refusedAt(await invoke(w, RUN), ["config", "runs", "admission", "mode"]);
    expect(recorded(w)).toBe(false);
  });

  it.each([
    ["the include with an interactive run", true, "interactive"],
    ["no include with an unattended run", false, "unattended"],
  ])("passes %s", async (_name, included, mode) => {
    const w = world("fix11a-passes");
    writeDocument(w, unattended(w, included ? [join(w.root, "seeded")] : [], mode));
    const r = await invoke(w, RUN);
    expect(r.started).toHaveLength(1);
  });

  it("refuses the same configuration in createReferenceEngine before any binding is called", async () => {
    const w = world("fix11a-engine");
    const touched: string[] = [];
    const host = new Proxy(w.host, {
      get: (t, k, r) => (touched.push(String(k)), Reflect.get(t, k, r) as unknown),
    });
    const composition = fakeComposition();
    const refused = await createReferenceEngine(
      unattended(w, [join(w.root, "seeded")], "unattended"),
      {
        host,
        fetch: () => Promise.reject(new Error("never called")),
        identity: localIdentity(),
        run: () => {
          throw new Error("never called");
        },
        createComposition: composition.create,
      },
    );
    expect(refused).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["config", "runs", "admission", "mode"] },
    });
    expect(touched).toEqual([]);
    expect(composition.constructed).toEqual([]);
  });
});

describe("the production run (FIX.11a AC3)", () => {
  const WORKSPACE = "/fixture/workspace";
  const config = { ...CONFIG, runs: RUNS_OF(WORKSPACE) } as unknown as ReferenceConfig;

  it("gives each launch the configured request and seams, with no wrapper and no sandbox", () => {
    const run = productionRun(config);
    if (!run.ok) {
      throw new Error(run.error.code);
    }
    const inputs = run.value({ principal: "principal-fix11a" } as never);
    const { tariff, ...seams } = inputs.seams;
    expect({ ...inputs, seams }).toStrictEqual({
      request: {
        limits: LIMITS,
        placement: { id: "exec-reference-agent", workspace: [WORKSPACE] },
        admission: {
          facts: {
            mode: "interactive",
            channel: true,
            principal: "principal-fix11a",
            writableRoots: [WORKSPACE],
          },
        },
      },
      seams: {
        model: { endpoint: MODEL.endpoint, capabilities: [CAPABILITIES] },
        decisions: {},
      },
    });
    expect(tariff?.(MODEL as never)).toBe(TARIFF);
  });

  it.each(["limits", "workspace", "admission", "capabilities", "tariff"])(
    "refuses a missing runs member %s at its path",
    (member) => {
      const runs: Record<string, unknown> = { ...RUNS_OF(WORKSPACE) };
      delete runs[member];
      expect(productionRun({ ...config, runs } as never)).toMatchObject({
        ok: false,
        error: { code: "config_invalid", path: ["config", "runs", member] },
      });
    },
  );

  it.each([undefined, "workspace", "/fixture/../workspace", "/fixture//workspace", "/fixture/./w"])(
    "refuses no runs, or a workspace %s that is not absolute and resolved",
    (workspace) => {
      const runs = workspace === undefined ? undefined : { ...RUNS_OF(workspace) };
      const path = workspace === undefined ? ["config", "runs"] : ["config", "runs", "workspace"];
      expect(productionRun({ ...config, runs } as never)).toMatchObject({
        ok: false,
        error: { code: "config_invalid", path },
      });
    },
  );
});

describe("the production run's controls, checked (FIX.24 AC5; ADR-461)", () => {
  /** Each invalid control: its member, its value and the path below the member it is refused at. */
  const INVALID: readonly [string, unknown, ...(string | number)[]][] = [
    ["reasoning", "off"],
    ["reasoning", {}],
    ["reasoning", { mode: "none" }, "mode"],
    ["reasoning", { mode: "off", extra: true }, "extra"],
    ["reasoning", { mode: "budget", budgetTokens: -1 }, "budgetTokens"],
    ["maxRequestBytes", 0],
    ["maxRequestBytes", -1],
    ["maxRequestBytes", 1.5],
    ["maxRequestBytes", "90000"],
    ["maxRequestBytes", 2 ** 53],
    ["prices", [PRICE]],
    ["prices", { entries: [PRICE] }],
    ["prices", { ...PRICES, extra: 1 }, "extra"],
    ["prices", { ...PRICES, entries: [{}] }, "entries", 0],
    ["prices", { ...PRICES, entries: [{ ...PRICE, rate: 1 }] }, "entries", 0, "rate"],
    ["prices", { ...PRICES, digest: DIGEST }],
    [
      "prices",
      { ...PRICES, entries: [{ ...PRICE, denominator: "0" }] },
      "entries",
      0,
      "denominator",
    ],
    ["envelope", "default@1"],
    ["envelope", { budgets: {} }, "budgets"],
    ["envelope", { budget: { cost: 1 } }],
    ["envelope", { budget: { model_calls: -1 } }],
    ["envelope", { guards: { maxIdenticalToolErrors: 0 } }, "guards", "maxIdenticalToolErrors"],
    ["envelope", { guards: { maxErrors: 1 } }, "guards", "maxErrors"],
    ["envelope", { timeouts: { stepMs: "1" } }, "timeouts", "stepMs"],
    ["envelope", { retry: { backoff: { initialMs: 1 } } }, "retry", "backoff"],
  ];

  it.each(INVALID)(
    "refuses an invalid runs.%s at its path, in a document and in an embedder's configuration (%#)",
    async (...[member, value, ...below]) => {
      const w = world("fix24-invalid");
      const runs = { ...RUNS_OF(join(w.root, "workspace")), [member]: value };
      writeDocument(w, documentOf(w, { runs }));
      const path = ["config", "runs", member, ...below];
      refusedAt(await invoke(w, RUN), path);
      expect(recorded(w)).toBe(false);
      expect(productionRun({ ...CONFIG, runs } as never)).toMatchObject({
        ok: false,
        error: { code: "config_invalid", path },
      });
    },
  );

  it("refuses a bound that is no number, which would bound nothing", () => {
    const runs = { ...RUNS_OF("/fixture/workspace"), maxRequestBytes: Number.NaN };
    expect(productionRun({ ...CONFIG, runs } as never)).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["config", "runs", "maxRequestBytes"] },
    });
  });

  const read = (more: object) =>
    productionRun({ ...CONFIG, runs: { ...RUNS_OF("/fixture/workspace"), ...more } } as never);
  it.each([
    ["envelope", { envelope: { budget: { cost: 1 } } }, "override_invalid"],
    ["prices", { prices: tableOf(PRICE, PRICE) }, "price_table_ambiguous"],
    ["prices", { prices: { ...PRICES, digest: DIGEST } }, "price_table_digest_mismatch"],
    [
      "prices",
      { prices: tableOf({ ...PRICE, validUntil: PRICE.validFrom }) },
      "price_record_invalid",
    ],
    [
      "capabilities",
      { prices: PRICES, capabilities: [CAPABILITIES, CAPABILITIES] },
      "capability_snapshot_ambiguous",
    ],
  ])("names the code runs.%s is refused by (%#)", (member, more, code) => {
    expect(read(more)).toMatchObject({
      ok: false,
      error: {
        code: "config_invalid",
        path: ["config", "runs", member],
        reason: expect.stringContaining(code) as string,
      },
    });
  });

  it("refuses a capability record that names no model only beside a price table", () => {
    expect(read({ capabilities: [{}] }).ok).toBe(true);
    const beside = () => read({ prices: PRICES, capabilities: [{}] });
    expect(beside).not.toThrow();
    expect(beside()).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["config", "runs", "capabilities", 0] },
    });
  });

  it("hands each launch the table and its capabilities, and binds no wrapper for them", () => {
    const run = contracts.unwrap(read({ prices: PRICES, envelope: {} }), "fix24");
    expect(run({ principal: "p" } as never).seams.model).toEqual({
      endpoint: MODEL.endpoint,
      capabilities: [CAPABILITIES],
      prices: PRICES,
    });
  });

  it("admits every member of a price record and of an envelope", () => {
    const rate = { coefficient: "1", scale: 0 };
    const rates = { input: rate, output: rate, cacheRead: rate, cacheWrite: { "5m": rate } };
    const factor = { any: rate };
    const record: Required<contractsModel.PriceRecord> = {
      key: { ...PRICE.key, upstream: "upstream" },
      kind: "contracted",
      currency: "USD",
      denominator: "1000000",
      rates,
      tiers: [{ when: { promptTokensAbove: "100000" }, rates }],
      modifiers: { inferenceGeo: factor, serviceTier: factor, speed: factor, batch: rate },
      source: { ...PRICE.source, url: "https://prices.test/list", digest: DIGEST },
      validFrom: PRICE.validFrom,
      validUntil: "2099-01-01T00:00:00.5Z",
    };
    const { profile: _profile, ...resolved } = budget.DEFAULT_EXECUTION_ENVELOPE;
    const envelope: Required<contractsRun.ExecutionEnvelopeOverrides> = {
      ...resolved,
      validation: {
        maxRepairAttempts: 0,
        finalOutput: { id: "heniochos/fix24/output@1", digest: DIGEST },
      },
    };
    expect(read({ prices: tableOf(record), envelope }).ok).toBe(true);
  });
});

describe("the start over a configured installation (FIX.11a AC4)", () => {
  it("starts with the production bindings and refuses an unknown definition before any model call", async () => {
    const w = world("fix11a-start");
    mkdirSync(join(w.root, "workspace"));
    writeDocument(w, documentOf(w));
    const r = await invoke(w, UNKNOWN, createReferenceEngine);
    expect(r.code).toBe(2);
    // The engine started: its hello comes first, then the onboarding refuses the tag it lacks.
    expect(r.records.map((x) => x.kind)).toEqual(["hello", "result"]);
    expect(r.records.at(-1)).toMatchObject({
      kind: "result",
      operation: { status: "invalid", refusal: { code: "not_found", path: ["definition"] } },
      observed: "not_admitted",
      exitCode: 2,
    });
    expect(r.err).toBe("heniochos-cli: not_found\n");
    expect(r.dialled).toEqual([]);
    expect(recorded(w)).toBe(true);
  }, 60_000);

  it.each([
    ["runs alone", { operator: undefined }, ["config", "operator", "designation"]],
    ["the designation alone", { runs: undefined }, ["config", "runs"]],
  ])("refuses a document configuring %s at the missing member's path", async (_n, more, path) => {
    const w = world("fix11a-partial");
    writeDocument(w, documentOf(w, more));
    refusedAt(await invoke(w, RUN), path);
    expect(recorded(w)).toBe(false);
  });
});
