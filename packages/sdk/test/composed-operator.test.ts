import "./no-network.js";
// FIX.9 AC1 to AC4 (ADR-401; REQ-SEC-518 as a part) on the composed run over SQLite with the fixture
// backend. AC1's and AC3's workspaces hold `.npmrc`, mostly a `local` entry whose source is a synthetic
// file under the test's own temporary root, beside the workspace root; AC2's and AC4's hold a plain
// file. The test command of each AC1 to AC3 run declares `oracleFiles`, so the oracle's placement is
// admitted after the run's own. The sandbox cores are watched, as T94n.8's cases watch them, and every
// admission is kept.
// - AC1: with the host's `workspace.include` naming the source, every admission carries the binding the
//   run's first `authority.grants.bound` records, the copy holds the source's bytes and counts it
//   included, and neither the materialised fact nor a probe record holds the path. An MCP server's
//   placement is admitted with the same binding.
// - AC2: with no operator settings, or an empty include, no admission carries `operator`.
// - AC3: an uncovered source, a `file` entry at the credential path and the floor's unattended run are
//   each refused as landed, with nothing written under the workspace root.
// - AC4: a resume admits under the start's recorded binding, whatever its own host's settings say.
// Fake content only; no network; every root is temporary.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { ok } from "@heniochos/contracts";
import { type SandboxAdmission, loadWorkspaceManifest } from "@heniochos/sandbox";
import {
  type ComposedRunDeps,
  type PublishedDefinition,
  referenceCodingDefinition,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  CHECK,
  type Composed,
  type HostOptions,
  MODEL,
  PLACEMENT,
  composed,
  install,
  ofKind,
  runScripted,
} from "./composed-support.js";
import { mcpRun, server } from "./mcp-support.js";
import { crashedAt, holding, resumedBy } from "./recovery-support.js";
import { FILES, ORACLE, receipt, strongConfig } from "./strong-support.js";
import { FIELDS } from "./support.js";

const CODING = referenceCodingDefinition({ model: MODEL });
const KINDS = CODING.plan.components.map((c) => c.declaration.kind);
const NPMRC = "; FIX.9's synthetic .npmrc: no registry, no credential\ncolor=false\n";
type Entries = Record<string, object>;
/** The `.npmrc` entry from `src`, a `local` entry. */
const local = (src: string): Entries => ({ ".npmrc": { kind: "local", src, select: "all" } });
const PLAIN: Entries = { "a.txt": { kind: "file", content: { text: "a\n" } } };
/** `entries` as a loaded workspace manifest. */
function manifestOf(entries: Entries) {
  const m = loadWorkspaceManifest({ schema: "heniochos/workspace-manifest@1", entries });
  if (!m.ok) {
    throw new Error(JSON.stringify(m.error));
  }
  return m.value;
}
/** `d` with its sandbox cores watched: each admission is kept in `into`. */
const watched =
  (into: SandboxAdmission[]) =>
  (d: ComposedRunDeps): ComposedRunDeps => ({
    ...d,
    composition: {
      ...d.composition,
      sandbox: (q) => {
        const s = d.composition.sandbox(q);
        if (!s.ok) {
          return s;
        }
        const core = s.value.sandbox;
        const admit: typeof core.admit = async (...a) =>
          ((x) => (into.push(x as SandboxAdmission), x))(await core.admit(...a));
        return ok({ ...s.value, sandbox: { ...core, admit } });
      },
    },
  });
/** The operator layer the run's first `authority.grants.bound` records. */
const layerOf = (events: readonly { kind: string; payload: unknown }[]) =>
  (
    ofKind(events as never, "authority.grants.bound")[0]?.payload as {
      set: { operator: { digest: string; workspaceInclude: string[] } };
    }
  ).set.operator;

/** Run `n`: its workspace `entries(src)`, its host `host(src)`, with `src` the synthetic `.npmrc`. */
async function operated(
  label: string,
  n: number,
  o: {
    readonly entries: (src: string) => Entries;
    readonly host: (src: string) => HostOptions;
    readonly definition?: PublishedDefinition;
  },
) {
  const k = await composed(label);
  install(k.w, KINDS);
  const src = `${k.w.root}/seeded/.npmrc`;
  mkdirSync(`${k.w.root}/seeded`);
  writeFileSync(src, NPMRC);
  const root = `${k.w.root}/workspace`;
  const manifest = manifestOf(o.entries(src));
  const admitted: SandboxAdmission[] = [];
  const r = await runScripted(k, n, [], {
    backend: { files: FILES, scripts: { [CHECK]: () => receipt(true) } },
    host: o.host(src),
    ...(o.definition ? { definition: o.definition } : {}),
    edit: (q, d) => [
      {
        ...q,
        workspace: { manifest, root },
        verification: { config: strongConfig(root), task: FIELDS },
      },
      watched(admitted)(d),
    ],
  });
  const exit = r.exit as { kind?: string; outcome?: object; error?: object } | undefined;
  return { k, src, root, admitted, exit, events: r.events ?? [] };
}

describe("the recorded layer reaches every admission (FIX.9 AC1)", () => {
  it("admits each placement with the record's binding and copies the covered .npmrc, naming no path in the copy's facts", async () => {
    const o = await operated("operator-ac1", 91, {
      entries: local,
      host: (src) => ({ include: [src] }),
    });
    expect(o.exit?.outcome).toMatchObject({ kind: "completed" });
    const layer = layerOf(o.events);
    expect(layer.workspaceInclude).toEqual([o.src]);
    expect([...new Set(o.admitted.map((a) => a.placement))]).toEqual([PLACEMENT, ORACLE]);
    for (const a of o.admitted) {
      expect(a.operator).toEqual({ digest: layer.digest, workspaceInclude: [o.src] });
    }
    expect(readFileSync(`${o.root}/.npmrc`, "utf8")).toBe(NPMRC);
    const facts = ofKind(o.events, "sandbox.workspace.materialized");
    expect(facts.map((e) => (e.payload as { included: number }).included)).toEqual([1]);
    const probes = ofKind(o.events, "sandbox.probe.recorded");
    expect(probes.length).toBeGreaterThan(0);
    for (const e of [...facts, ...probes]) {
      expect(JSON.stringify(e.payload)).not.toContain(o.src);
    }
  });
  it("admits an MCP server's placement with the record's binding too", async () => {
    const k = await composed("operator-mcp");
    const src = `${k.w.root}/seeded/.npmrc`;
    const admitted: SandboxAdmission[] = [];
    const r = await mcpRun(k, 95, [], {
      servers: (root) => [server("stub", root, { required: true })],
      host: { include: [src] },
      deps: watched(admitted),
    });
    expect(r.exit.outcome).toMatchObject({ kind: "completed" });
    const binding = { digest: layerOf(r.events).digest, workspaceInclude: [src] };
    expect(admitted.map((a) => a.placement)).toContain("mcp-stub");
    expect(admitted.map((a) => a.operator)).toEqual(admitted.map(() => binding));
  });
});

describe("unused, nothing changes (FIX.9 AC2)", () => {
  it.each<[string, HostOptions]>([
    ["no operator settings", {}],
    ["an empty include", { include: [] }],
  ])("admits every placement with no operator member under %s", async (_name, host) => {
    const o = await operated(`operator-ac2-${host.include ? "empty" : "none"}`, 92, {
      entries: () => PLAIN,
      host: () => host,
    });
    expect(o.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(layerOf(o.events).workspaceInclude).toEqual([]);
    expect(o.admitted.map((a) => a.placement)).toEqual([PLACEMENT, ORACLE]);
    expect(o.admitted.filter((a) => "operator" in a)).toEqual([]);
  });
});

/** The reference coding definition, unattended: its decision context is not attached (T94n.5's form). */
const UNATTENDED = {
  ...CODING,
  mode: { ...CODING.mode, mediation: "unattended" },
} as typeof CODING;
const FILE_NPMRC = { ".npmrc": { kind: "file", content: { text: NPMRC } } };
const FLOOR = ["admission", "operator", "workspaceInclude"];
const COMPLETED = "model.call.completed";

describe("no check is weakened (FIX.9 AC3)", () => {
  it.each([
    ["an uncovered source", local, "sibling", undefined, "credential_path_forbidden"],
    ["a file entry", () => FILE_NPMRC, "seeded", undefined, "credential_path_forbidden"],
    ["the floor's unattended run", local, "seeded", UNATTENDED, "forbidden"],
  ] as const)(
    "refuses %s as landed, writing nothing",
    async (name, entries, dir, definition, code) => {
      const o = await operated(`operator-ac3-${dir}-${code}`, 93, {
        entries,
        host: (src) => ({ include: [src.replace("/seeded/", `/${dir}/`)] }),
        ...(definition ? { definition } : {}),
      });
      const path = code === "forbidden" ? FLOOR : ["entries", ".npmrc"];
      expect(o.exit, name).toMatchObject({ kind: "suspended", error: { code, path } });
      expect(ofKind(o.events, "sandbox.workspace.materialized")).toEqual([]);
      expect(readdirSync(o.root)).toEqual([]);
    },
  );
});

describe("a resume keeps the start's binding (FIX.9 AC4)", () => {
  it.each([
    ["an include at the start and none at the resume", true],
    ["none at the start and an include at the resume", false],
  ])("admits the resumed run under its start's record: %s", async (_name, atStart) => {
    const started: SandboxAdmission[] = [];
    const resumed: SandboxAdmission[] = [];
    const src = (k: Composed) => `${k.w.root}/seeded/.npmrc`;
    // Stopped as its first model call completes: after its exec admission and its copy.
    const s = await crashedAt(`operator-ac4-${String(atStart)}`, 94, [], holding(COMPLETED), {
      edit: (q, d, k) => [
        { ...q, workspace: { manifest: manifestOf(PLAIN), root: `${k.w.root}/workspace` } },
        watched(started)(
          atStart
            ? { ...d, authority: { ...d.authority, operator: { workspaceInclude: [src(k)] } } }
            : d,
        ),
      ],
    });
    const r = await resumedBy(s, [], {
      host: atStart ? {} : { include: [src(s.k)] },
      deps: watched(resumed),
    });
    const layer = layerOf(r.events);
    const binding = atStart ? { digest: layer.digest, workspaceInclude: [src(s.k)] } : undefined;
    expect(ofKind(r.events, "ledger.run.resumed").length).toBeGreaterThan(0);
    expect([started.length > 0, resumed.length > 0]).toEqual([true, true]);
    expect([...started, ...resumed].map((a) => a.operator)).toEqual(
      [...started, ...resumed].map(() => binding),
    );
  });
});
