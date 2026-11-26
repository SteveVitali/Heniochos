// The tools kit's T54 cases, for T69's kit to run (T54 deliverable 7; the cases-module pattern). Each holds
// one of T54's acceptance criteria at the fixture layer, by named checks, over the fixture definitions and
// stand-ins in support.ts. They import only the part's public entry, `contracts`, testkit and the support
// module, so a kit can take them over as they are; the package suite runs them now (cases.test.ts).
import {
  type JsonObject,
  type Refusal,
  type Result,
  canonicalize,
  kindTable,
} from "@heniochos/contracts";
import { knobParity } from "@heniochos/contracts/compose";
import type { ToolsSurfaceRecordedBody } from "@heniochos/contracts/model";
import type { EventDraft } from "@heniochos/contracts/run";
import { CAPABILITY_VECTORS, type Scenario } from "@heniochos/testkit";
import {
  type SurfaceRequest,
  TOOLS_KINDS,
  TOOLS_KNOBS,
  type ToolDefinition,
  type ToolRegistry,
  type ToolSurface,
  callRejectedDraft,
  cautionRank,
  checkStrictEcho,
  classifyCall,
  compileSurface,
  consumerClass,
  createToolRegistry,
  effectClassToolset,
  fsRead,
  fsWrite,
  lastSurface,
  lintToolSchema,
  mcpCall,
  mcpConnectedDraft,
  mcpRefusedDraft,
  netFetch,
  readSurfaceArtifact,
  recordSurface,
  requirementsFor,
  surfaceArtifact,
} from "@heniochos/tools";
import {
  CAPS,
  CONTENT,
  FS_SERVER,
  H,
  LINT,
  PROBE,
  READ,
  SELF_REPORTED,
  SHELL,
  SOURCES,
  SUBMIT,
  WRITE,
  caps,
  mcpSource,
  rig,
  valid,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const scenario = (
  id: string,
  run: () => readonly Check[] | Promise<readonly Check[]>,
): Scenario => ({ id, run: async () => run() });
const code = <T>(r: Result<T, Refusal>) => (r.ok ? "ok" : r.error.code);
const text = (v: unknown) => (canonicalize(v) as { value: string }).value;
const registry = (sources = SOURCES): ToolRegistry => {
  const r = createToolRegistry(sources);
  if (!r.ok) {
    throw new Error(`registry refused: ${r.error.code} ${r.error.reason}`);
  }
  return r.value;
};
const tool = (reg: ToolRegistry, id: string) =>
  reg.tools.find((t) => t.definition.id === id) as ToolRegistry["tools"][number];
const request = (over: Partial<SurfaceRequest> = {}): SurfaceRequest => ({
  registry: registry(),
  toolset: "all",
  profileRules: [],
  capabilities: CAPS,
  hydrated: [],
  config: {},
  ...over,
});
const compile = (over: Partial<SurfaceRequest> = {}): ToolSurface => {
  const r = compileSurface(request(over));
  if (!r.ok) {
    throw new Error(`compile refused: ${r.error.code} ${r.error.reason}`);
  }
  return r.value;
};
const amend = (
  d: ToolDefinition,
  over: Partial<ToolDefinition> | Record<string, unknown>,
): ToolDefinition => ({ ...d, ...over }) as ToolDefinition;
/** The knobs' effect tests, by id: each holds against `run`, and fails against a compile that ignores its knob. */
type Compile = (req: SurfaceRequest) => Result<ToolSurface, Refusal>;
const surfaceOf = (run: Compile, config: JsonObject) => {
  const r = run(request({ config }));
  return r.ok ? r.value : undefined;
};
export const KNOB_EFFECT_TESTS: Readonly<Record<string, (run: Compile) => boolean>> = {
  "tools.strict": (run) => {
    const [on, off] = [surfaceOf(run, { strict: "auto" }), surfaceOf(run, { strict: "off" })];
    const flag = (s?: ToolSurface) => s?.declarations.find((d) => d.surfaceName === "read")?.input;
    return (
      on?.strictState.read === "requested" &&
      off?.strictState.read === "not-requested" &&
      text(flag(on)) !== text(flag(off)) &&
      text(on?.tools) !== text(off?.tools)
    );
  },
  "tools.exposure": (run) => {
    const [all, hidden] = [surfaceOf(run, {}), surfaceOf(run, { exposure: { fs: "hidden" } })];
    const removed =
      all && hidden
        ? (recordSurface(
            {
              ...(recordSurface(undefined, all) as EventDraft).payload,
            } as ToolsSurfaceRecordedBody,
            hidden,
          ) as EventDraft | undefined)
        : undefined;
    return (
      all?.nameMap.mcp__fs__read_file === "mcp:fs:read_file" &&
      hidden !== undefined &&
      !("mcp__fs__read_file" in hidden.nameMap) &&
      text((removed?.payload as ToolsSurfaceRecordedBody | undefined)?.removed) ===
        text(["mcp__fs__read_file"])
    );
  },
};
/** A compile that ignores the knob `name`: the configuration loses that field before the compiler reads it. */
export const ignoring =
  (name: string): Compile =>
  (req) =>
    compileSurface({
      ...req,
      config: Object.fromEntries(Object.entries(req.config).filter(([k]) => k !== name)),
    });

/** A seeded generator of valid arguments for the fixture tools (AC3's property test). */
function* argumentsFor(seed: number, n: number): Generator<[ToolDefinition, JsonObject]> {
  let s = seed;
  const next = () => ((s = (s * 1103515245 + 12345) % 2147483648), s);
  const seg = () => ["src", "lib", "..", ".", "a.ts", "b-c", "deep", "x y"][next() % 8] as string;
  const path = () => Array.from({ length: 1 + (next() % 4) }, seg).join("/");
  const cmd = () => ["ls", "cat", "rm", "git", "pwd", "make"][next() % 6] as string;
  for (let i = 0; i < n; i++) {
    const pick = next() % 5;
    if (pick === 0) {
      yield [READ, { path: path() }];
    } else if (pick === 1) {
      yield [WRITE, { path: path(), text: "t" }];
    } else if (pick === 2) {
      yield [SHELL, { argv: [cmd(), path()] }];
    } else if (pick === 3) {
      yield [SUBMIT, { answer: `a${i}` }];
    } else {
      yield [LINT, { path: path() }];
    }
  }
}

export const TOOLS_CASES: readonly Scenario[] = [
  scenario("tools/registry-holds-every-provenance", () => {
    const reg = registry();
    const kinds = new Set(reg.tools.map((t) => t.definition.provenance.kind));
    const fields = [
      "id",
      "version",
      "provenance",
      "model",
      "execution",
      "output",
      "cost",
      "observability",
      "validation",
      "knobs",
      "tier",
    ];
    return [
      c(
        "built-in, package, MCP-imported, provider-executed and host-authored tools are one snapshot",
        ["builtin", "package", "mcp", "provider", "host"].every((k) => kinds.has(k as never)),
      ),
      c(
        "every definition carries every listed field and its provenance",
        reg.tools.every((t) =>
          fields.every(
            (f) => (t.definition as unknown as Record<string, unknown>)[f] !== undefined,
          ),
        ),
      ),
      c(
        "every tool has exactly one effect spec its calls follow, and a requirement source",
        reg.tools.every(
          (t) =>
            cautionRank(t.effect.class) >= 0 &&
            (t.definition.provenance.kind === "mcp" ||
              typeof t.definition.authority?.requires === "function"),
        ),
      ),
      c(
        "the snapshot names its vocabularies, capability@2 under the precedence rule",
        reg.vocabularies.capability === "heniochos/capability@2" &&
          reg.vocabularies.effectClass === "heniochos/effect-class@1",
      ),
      c(
        "tools are in provider order, then by id",
        text(reg.tools.slice(0, 4).map((t) => t.definition.id)) ===
          text(["probe", "read", "shell", "write"]) && reg.tools[4]?.definition.id === "acme.lint",
      ),
    ];
  }),
  scenario("tools/duplicate-id-refused", () => {
    const dup = createToolRegistry([...SOURCES, { provider: "other-pack", tools: [READ] }]);
    const mcp = createToolRegistry([mcpSource(FS_SERVER), mcpSource(FS_SERVER)]);
    return [
      c("a duplicate tool id is refused tool_duplicate", code(dup) === "tool_duplicate"),
      c(
        "the refusal names both providers",
        !dup.ok &&
          dup.error.reason.includes("heniochos.coding") &&
          dup.error.reason.includes("other-pack"),
      ),
      c(
        "one configured server listed twice is refused, never last-writer-wins",
        code(mcp) === "tool_duplicate",
      ),
    ];
  }),
  scenario("tools/registry-digest-moves-with-structure", () => {
    const at = (d: ToolDefinition) => registry([{ provider: "p", tools: [d] }]).digest;
    const base = at(READ);
    const changed = [
      amend(READ, {
        model: {
          ...READ.model,
          input: { form: "json", schema: { type: "object", properties: {} } },
        },
      }),
      amend(READ, { effect: { ...READ.effect, class: "idempotent" } }),
      amend(READ, { effect: { ...READ.effect, classifier: "v2" } }),
      amend(READ, { authority: { ...READ.authority, version: "2" } }),
      amend(READ, {
        knobs: [
          {
            name: "limit",
            schema: { type: "integer" },
            default: 1,
            effect: [{ observable: "model-request" }],
            effectTest: "x",
          },
        ],
      }),
    ].map(at);
    return [
      c("an identical definition gives the identical digest", at(READ) === base),
      c(
        "a schema, class, classifier version, requirement-function version or knob change moves the digest",
        new Set([base, ...changed]).size === changed.length + 1,
      ),
      c(
        "a new function body alone does not",
        at(
          amend(READ, { authority: { ...READ.authority, requires: () => [fsRead("/w", ["x"])] } }),
        ) === base,
      ),
    ];
  }),
  scenario("tools/intent-records-class-with-vocabulary", () => {
    const k = classifyCall(tool(registry(), "read"), { path: "a.ts" });
    const delivery = {
      classVocabulary: k.classVocabulary,
      class: k.class,
      idempotency: "natural",
      boundary: "workspace",
      key: H("1"),
      argsDigest: `hmac-sha256:${"2".repeat(64)}`,
      recovery: {
        delivery: "at-least-once",
        onDoubt: "reexecute",
        onUnknown: "surface",
        maxAttempts: 3,
      },
    };
    return [
      c(
        "the call's class is recorded under heniochos/effect-class@1",
        k.classVocabulary === "heniochos/effect-class@1" && k.class === "observe",
      ),
      c(
        "it fills the effect intent's delivery terms (heniochos/effect-delivery@1)",
        valid("heniochos/effect-delivery@1", delivery),
      ),
      c(
        "a consumer reads an unknown class as irreversible",
        consumerClass("frobnicate") === "irreversible" &&
          cautionRank("frobnicate") === cautionRank("irreversible"),
      ),
    ];
  }),
  scenario("tools/classifier-only-lowers", () => {
    const reg = registry();
    const high = registry([
      {
        provider: "p",
        tools: [amend(READ, { effect: { ...READ.effect, classify: () => "irreversible" } })],
      },
    ]);
    const ls = classifyCall(tool(reg, "shell"), { argv: ["ls", "."] });
    const rm = classifyCall(tool(reg, "shell"), { argv: ["rm", "x"] });
    const up = classifyCall(tool(high, "read"), { path: "a" });
    return [
      c(
        "a read-only allowlisted shell call is lowered to observe (INJ-01m)",
        ls.class === "observe" && ls.declared === "irreversible" && ls.warning === undefined,
      ),
      c("any other shell call keeps the declared irreversible", rm.class === "irreversible"),
      c(
        "a classifier answering above the declared class is clamped to it, with a warning",
        up.class === "observe" && up.warning?.code === "classifier_above_ceiling",
      ),
    ];
  }),
  scenario("tools/throwing-classifier-yields-declared", () => {
    const k = classifyCall(tool(registry(), "probe"), { path: "a" });
    return [
      c(
        "a throwing classifier yields the declared class (HOST-01j)",
        k.class === PROBE.effect?.class && k.warning?.code === "classifier_threw",
      ),
    ];
  }),
  scenario("tools/first-party-without-effect-refused", () => {
    const strip = (d: ToolDefinition) => {
      const { effect: _e, ...rest } = d;
      return rest as ToolDefinition;
    };
    const refused = [READ, LINT, SUBMIT].map((d) =>
      code(createToolRegistry([{ provider: "p", tools: [strip(d)] }])),
    );
    return [
      c(
        "a built-in, package or host tool without an effect spec is refused effect_spec_missing",
        refused.every((r) => r === "effect_spec_missing"),
      ),
      c(
        "an idempotent tool resting on nothing is refused under effects' rule",
        code(
          createToolRegistry([
            {
              provider: "p",
              tools: [amend(WRITE, { effect: { ...WRITE.effect, idempotency: "none" } })],
            },
          ]),
        ) === "idempotency_mode_required",
      ),
    ];
  }),
  scenario("tools/foreign-without-mapping-irreversible", () => {
    const reg = registry();
    const mcp = tool(reg, "mcp:fs:read_file");
    const req = requirementsFor(mcp, { q: "x" });
    const claimed = createToolRegistry([
      {
        provider: "p",
        tools: [
          amend(mcpSource(FS_SERVER).tools[0] as ToolDefinition, {
            provenance: {
              ...(mcpSource(FS_SERVER).tools[0] as ToolDefinition).provenance,
              trust: "admitted",
            },
          }),
        ],
      },
    ]);
    return [
      c(
        "an MCP tool with readOnlyHint and no admitted mapping is irreversible in the effect layer (INJ-01k)",
        mcp.foreign &&
          mcp.effect.class === "irreversible" &&
          classifyCall(mcp, { q: "x" }).class === "irreversible",
      ),
      c(
        "its authority-layer inputs are irreversible and an unadmitted mcp.call on itself",
        req.ok &&
          text(req.value) === text([mcpCall("fs", "read_file")]) &&
          valid("heniochos/capability-requirement@1", req.ok ? req.value[0] : null),
      ),
      c(
        "a provider-executed tool with no mapping is irreversible too",
        tool(reg, "provider.web_search").effect.class === "irreversible",
      ),
      c(
        "so is a package tool with no admission record, whose classifier never runs",
        (() => {
          const p = LINT.provenance as {
            kind: "package";
            package: string;
            implDigest: `sha256:${string}`;
          };
          const t = tool(
            registry([
              {
                provider: "p",
                tools: [
                  amend(LINT, {
                    provenance: { kind: p.kind, package: p.package, implDigest: p.implDigest },
                    effect: { ...LINT.effect, classify: () => "pure" },
                  }),
                ],
              },
            ]),
            "acme.lint",
          );
          return (
            t.foreign &&
            t.effect.class === "irreversible" &&
            classifyCall(t, { path: "a" }).class === "irreversible"
          );
        })(),
      ),
      c(
        "a claim of admission with no admission id and mapping admits nothing: refused (T82)",
        code(claimed) === "tool_definition_invalid",
      ),
    ];
  }),
  scenario("tools/requirements-total-deterministic", () => {
    const reg = registry();
    const checks: boolean[] = [];
    for (const [d, args] of argumentsFor(54, 400)) {
      const t = tool(reg, d.id);
      const [a, b] = [requirementsFor(t, args), requirementsFor(t, args)];
      checks.push(
        a.ok &&
          b.ok &&
          text(a.value) === text(b.value) &&
          (a.value.length === 0) === (t.effect.class === "pure") &&
          a.value.every((r) => valid("heniochos/capability-requirement@1", r)),
      );
    }
    const thrower = registry([
      {
        provider: "p",
        tools: [
          amend(READ, {
            authority: {
              ...READ.authority,
              requires: () => {
                throw new Error("x");
              },
            },
          }),
        ],
      },
    ]);
    const empty = registry([
      {
        provider: "p",
        tools: [amend(READ, { authority: { ...READ.authority, requires: () => [] } })],
      },
    ]);
    const unknownKind = registry([
      {
        provider: "p",
        tools: [
          amend(READ, {
            authority: {
              ...READ.authority,
              requires: () => [{ kind: "exec.unsandboxed", scope: {} }],
            },
          }),
        ],
      },
    ]);
    return [
      c(
        "over 400 generated valid calls the function is total, deterministic, capability@2-valid, and empty only for pure tools",
        checks.length === 400 && checks.every(Boolean),
      ),
      c(
        "a throwing requirement function is refused, never an empty list",
        code(requirementsFor(tool(thrower, "read"), { path: "a" })) === "requirements_underived",
      ),
      c(
        "a non-pure tool's empty list is refused requirements_empty",
        code(requirementsFor(tool(empty, "read"), { path: "a" })) === "requirements_empty",
      ),
      c(
        "a capability@1 spelling such as exec.unsandboxed is refused capability_kind_unknown",
        code(requirementsFor(tool(unknownKind, "read"), { path: "a" })) ===
          "capability_kind_unknown",
      ),
    ];
  }),
  scenario("tools/requirements-agree-with-contains-vectors", () => {
    const build = (d: (typeof CAPABILITY_VECTORS)[number]["derive"]) => {
      if (d.kind === "fs.read") {
        return fsRead(d.root, d.paths);
      }
      if (d.kind === "fs.write") {
        return fsWrite(d.root, d.paths, d.mode);
      }
      return d.kind === "net.fetch" ? netFetch(d.hosts, d.methods) : mcpCall(d.server, d.tool);
    };
    return [
      c(
        "every builder states testkit's shared requirement exactly (ADR-202)",
        CAPABILITY_VECTORS.length > 10 &&
          CAPABILITY_VECTORS.every((v) => text(build(v.derive)) === text(v.requirement)),
      ),
    ];
  }),
  scenario("tools/surface-byte-stable", () => {
    const base = compile();
    const variants = [
      compile({ registry: registry(SOURCES.slice(0, 3)) }),
      compile({ toolset: ["read", "write"] }),
      compile({ capabilities: caps({ parallel: true }) }),
      compile({ hydrated: ["read"] }),
      compile({ config: { strict: "off" } }),
      compile({ config: { exposure: { docs: "hidden" } } }),
    ];
    return [
      c(
        "identical inputs give a byte-identical surface and digest",
        text(compile()) === text(base),
      ),
      c(
        "a toolset's order is not an input",
        compile({ toolset: ["write", "read"] }).digest ===
          compile({ toolset: ["read", "write", "read"] }).digest,
      ),
      c(
        "changing any one input gives a new digest",
        new Set([base.digest, ...variants.map((v) => v.digest)]).size === variants.length + 1,
      ),
      c(
        "profile tool-surface rules are a later slice, refused at C0",
        code(compileSurface(request({ profileRules: ["rule-1"] }))) === "feature_unavailable",
      ),
      c(
        "a toolset naming no registered tool is refused",
        code(compileSurface(request({ toolset: ["nope"] }))) === "tool_not_registered",
      ),
    ];
  }),
  scenario("tools/mcp-collision-refused", () => {
    const a = {
      server: "fs.v1",
      serverInfo: { name: SELF_REPORTED, version: "1" },
      tools: [{ name: "read", description: "a" }],
    };
    const b = {
      server: "fs",
      serverInfo: { name: SELF_REPORTED, version: "1" },
      tools: [{ name: "v1.read", description: "b" }],
    };
    const r = compileSurface(request({ registry: registry([mcpSource(a), mcpSource(b)]) }));
    return [
      c(
        "two configured servers whose tools collide after mangling fail compilation (HOST-07h)",
        code(r) === "surface_name_collision",
      ),
      c(
        "the refusal names both tools and renames neither",
        !r.ok &&
          r.error.reason.includes("mcp:fs.v1:read") &&
          r.error.reason.includes("mcp:fs:v1.read"),
      ),
      c(
        "a name that is an Object.prototype member is a name like any other",
        (() => {
          const odd = ["constructor", "__proto__", "toString"].map((n, i) =>
            amend(READ, { id: `odd-${i}`, model: { ...READ.model, name: n } }),
          );
          const s = compile({ registry: registry([{ provider: "p", tools: odd }]) });
          return ["constructor", "__proto__", "toString"].every(
            (n, i) => Object.hasOwn(s.nameMap, n) && s.nameMap[n] === `odd-${i}`,
          );
        })(),
      ),
    ];
  }),
  scenario("tools/self-reported-name-never-surfaced", () => {
    const s = compile();
    const names = Object.keys(s.nameMap);
    return [
      c(
        "MCP tools are namespaced by the configured server id",
        names.includes("mcp__fs__read_file") && names.includes("mcp__docs__search"),
      ),
      c(
        "the servers' self-reported name appears nowhere in the surface",
        !text(s).includes(SELF_REPORTED) && !text(s.declarations).includes("SELF"),
      ),
      c(
        "surface names are unique and in the strictest C0 grammar",
        new Set(names).size === s.declarations.length &&
          names.every((n) => /^[A-Za-z0-9_-]{1,64}$/u.test(n)),
      ),
    ];
  }),
  scenario("tools/effect-class-filter-observe", () => {
    const reg = registry();
    const s = compile({ registry: reg, toolset: effectClassToolset(reg, "observe") });
    const classes = s.tools.map((t) => tool(reg, t.tool).effect.class);
    return [
      c(
        "a filter by effect class yields a surface with no tool above observe (A-11, for T64)",
        classes.length > 0 && classes.every((k) => cautionRank(k) <= cautionRank("observe")),
      ),
      c(
        "write tools, the shell and foreign tools leave the set, not only the view",
        ["write", "shell", "probe", "mcp:fs:read_file", "provider.web_search"].every(
          (id) => !Object.values(s.nameMap).includes(id),
        ),
      ),
      c(
        "read-only and pure tools stay",
        ["read", "acme.lint", "submit"].every((id) => Object.values(s.nameMap).includes(id)),
      ),
    ];
  }),
  scenario("tools/strict-recorded-per-tool", () => {
    const on = compile();
    const decl = (s: ToolSurface, n: string) =>
      s.declarations.find((d) => d.surfaceName === n)?.input as { strict: boolean } | undefined;
    const unknown = compile({ capabilities: caps({ strictSchemas: "unknown" }) });
    return [
      c(
        "a representable schema is requested strict where the record says strict schemas are supported",
        on.strictState.read === "requested" && decl(on, "read")?.strict === true,
      ),
      c(
        "an unrepresentable schema is recorded as such and sent non-strict",
        on.strictState["acme.lint"] === "unrepresentable" &&
          decl(on, "acme__lint")?.strict === false,
      ),
      c(
        "an unknown strict fact requests nothing",
        Object.values(unknown.strictState).every((v) => v === "not-requested"),
      ),
      c(
        "the surface record carries each tool's strict state and otelType",
        (recordSurface(undefined, on)?.payload as ToolsSurfaceRecordedBody).tools.every(
          (t) => t.strict === on.strictState[t.tool] && t.observability.otelType !== undefined,
        ),
      ),
    ];
  }),
  scenario("tools/strict-echo-mismatch-warns", () => {
    const s = compile();
    const down = checkStrictEcho(s, { requested: true, applied: false });
    return [
      c(
        "an echo that strict was not applied is a recorded warning naming the tools asked",
        down.state === "downgraded" &&
          down.warnings[0]?.code === "strict_downgraded" &&
          text(down.warnings[0]?.detail).includes("read"),
      ),
      c(
        "a request sent without strict is a warning too",
        checkStrictEcho(s, { requested: false, applied: false }).warnings[0]?.code ===
          "strict_not_requested",
      ),
      c(
        "an applied echo is consistent, and an unknown one unconfirmed with no assumption",
        checkStrictEcho(s, { requested: true, applied: true }).state === "consistent" &&
          checkStrictEcho(s, { requested: true, applied: "unknown" }).state === "unconfirmed",
      ),
    ];
  }),
  scenario("tools/surface-recorded-before-request", async () => {
    const r = rig();
    const reg = registry();
    const steps = [
      compile({ registry: reg }),
      compile({ registry: reg }),
      compile({ registry: reg, hydrated: ["read"] }),
      compile({ registry: reg, capabilities: caps({ parallel: true }) }),
    ];
    const stored = new Map<string, Uint8Array>();
    let last: ToolsSurfaceRecordedBody | undefined;
    for (const [i, s] of steps.entries()) {
      const d = recordSurface(last, s, i === 2 ? "hydrated" : "model_changed");
      const marker = {
        kind: "model.call.requested",
        schema: { id: "heniochos/model/call-requested@1", digest: H("0") },
        payload: { call: i + 1, surface: s.digest },
      } as unknown as EventDraft;
      if (d) {
        last = d.payload as ToolsSurfaceRecordedBody;
        const a = surfaceArtifact(s);
        stored.set(a.ref.digest, a.bytes);
      }
      await r.append(d ? [d, marker] : [marker]);
    }
    const events = await r.events();
    const requests = events
      .map((e, i) => [e, i] as const)
      .filter(([e]) => e.kind === "model.call.requested");
    const sentUnder = requests.map(
      ([e, i]) =>
        [(e.payload as { surface: string }).surface, lastSurface(events.slice(0, i))] as const,
    );
    const replayed = sentUnder.map(
      ([digest, body]) =>
        body?.surface === digest &&
        readSurfaceArtifact(body, stored.get(body.declarations.digest) as Uint8Array),
    );
    return [
      c(
        "one surface record per changed surface, none for an unchanged one",
        events.filter((e) => e.kind === "tools.surface.recorded").length === 3,
      ),
      c(
        "every request follows the record of the surface it was sent under",
        sentUnder.every(([digest, body]) => body?.surface === digest),
      ),
      c(
        "replaying the recorded events reproduces the declared tool set",
        replayed.every(
          (x, i) =>
            x !== false && x.ok && text(x.value.declarations) === text(steps[i]?.declarations),
        ),
      ),
      c(
        "the record names its reason and the deltas",
        text(
          events
            .filter((e) => e.kind === "tools.surface.recorded")
            .map((e) => (e.payload as ToolsSurfaceRecordedBody).reason),
        ) === text(["initial", "hydrated", "model_changed"]),
      ),
      c(
        "stored bytes that are not the recorded ones are refused",
        code(
          readSurfaceArtifact(last as ToolsSurfaceRecordedBody, new TextEncoder().encode("{}")),
        ) === "digest_mismatch",
      ),
    ];
  }),
  scenario("tools/tool-facts-on-registered-kinds", async () => {
    const r = rig();
    const rejected = callRejectedDraft({
      surface: H("5"),
      surfaceName: "reed",
      rejection: "unknown_tool",
      errors: [{ pointer: "", expected: "tool", received: "reed" }],
      repairsTried: ["case-fold@1"],
      call: CONTENT,
    });
    const connected = mcpConnectedDraft({
      server: "fs",
      transport: "stdio",
      era: "modern",
      revision: "2026-07-28",
      serverInfo: CONTENT,
      capabilities: H("6"),
      listDigest: H("7"),
      excluded: [{ tool: "bad_schema", reason: "tool_schema_invalid" }],
    });
    const refused = mcpRefusedDraft({
      server: "remote",
      transport: "http",
      offered: [],
      supported: ["2026-07-28"],
      code: "transport_refused",
    });
    await r.append([rejected]);
    await r.append([connected, refused]);
    const stated = kindTable
      .filter((k) => k.owner === "tools" && k.maxBodyBytes !== "unknown")
      .map((k) => k.kind);
    return [
      c(
        "an intake failure is recorded as tools.call.rejected, with the raw call as content",
        (await r.events()).some((e) => e.kind === "tools.call.rejected") &&
          kindTable.find((k) => k.kind === "tools.call.rejected")?.contentSlots?.[0] === "call",
      ),
      c(
        "the MCP connection facts are recorded, the server's own identity by reference",
        (await r.events()).filter((e) => e.kind.startsWith("tools.mcp.")).length === 2,
      ),
      c(
        "exactly the four C0 tools.* kinds are stated; tools.task.status is not",
        text([...stated].sort()) === text([...TOOLS_KINDS].sort()) &&
          kindTable.find((k) => k.kind === "tools.task.status")?.maxBodyBytes === "unknown",
      ),
      c(
        "a surface record holds no captured content",
        kindTable.find((k) => k.kind === "tools.surface.recorded")?.contentSlots?.length === 0,
      ),
    ];
  }),
  scenario("tools/knobs-registered-with-effect-tests", () => {
    const names = TOOLS_KNOBS.knobs.map((k) => k.name);
    return [
      c(
        "every tools knob has a registered reader and an effect test",
        knobParity(TOOLS_KNOBS).length === 0 &&
          TOOLS_KNOBS.effectTests.every((t) => t in KNOB_EFFECT_TESTS),
      ),
      c(
        "each effect test holds against the compiler",
        TOOLS_KNOBS.knobs.every((k) => KNOB_EFFECT_TESTS[k.effectTest]?.(compileSurface) === true),
      ),
      c(
        "each effect test fails when its knob is ignored",
        TOOLS_KNOBS.knobs.every(
          (k) => KNOB_EFFECT_TESTS[k.effectTest]?.(ignoring(k.name)) === false,
        ),
      ),
      c(
        "an undeclared field or an invalid value is refused",
        code(compileSurface(request({ config: { nope: 1 } }))) === "knob_undeclared" &&
          code(compileSurface(request({ config: { exposure: { fs: "deferred" } } }))) ===
            "knob_value_invalid",
      ),
      c("the knobs are strict and exposure", text(names) === text(["strict", "exposure"])),
    ];
  }),
  scenario("tools/schema-lint", () => {
    const branchy = {
      type: "object",
      oneOf: [{ type: "object", properties: { a: { type: "string" } } }, { required: ["b"] }],
    };
    const rooted = {
      type: "object",
      properties: { a: { type: "string" }, b: { type: "number" } },
      oneOf: [{ required: ["a"] }, { required: ["b"] }],
    };
    const reg = registry([
      {
        provider: "p",
        tools: [
          amend(READ, { model: { ...READ.model, input: { form: "json", schema: branchy } } }),
        ],
      },
    ]);
    const w = lintToolSchema(branchy);
    return [
      c(
        "types inside a oneOf branch are flagged at the branch",
        w.length === 1 &&
          w[0]?.code === "oneof_branch_constraint" &&
          text(w[0]?.path) === text(["oneOf", 0]),
      ),
      c(
        "the warning recommends root-level properties",
        w[0]?.message.includes("root-level properties") === true,
      ),
      c(
        "root-level properties with required-only branches pass",
        lintToolSchema(rooted).length === 0,
      ),
      c(
        "the registry carries the warning by tool",
        reg.lint.read?.length === 1 && Object.keys(registry().lint).length === 0,
      ),
    ];
  }),
];
