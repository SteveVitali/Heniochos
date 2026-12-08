import "./no-network.js";
// T94n.5 deliverable 3 (REQ-DX-110 as a part; ADR-352) on the composed run over SQLite, through T94h's
// engine, with one admitted skill whose tree holds a script that never runs:
// - granted by a test-only user-layer grant over the mounts' parent in mode `create` (the host's form;
//   the engine mints the run's id, so no grant can name the run's own mount before it starts), the first
//   activation records one decided `workspace.materialize` effect of origin `kernel` after its body's
//   group, with its fact; the mount holds the admitted tree; a second activation materialises nothing;
//   the box reads the root, denies writes to it and its parent, keeps every rule at or inside the parent
//   out of `write.allow`, and its first subtree is still the workspace; the root is empty after the close;
// - with no grant, attended and unattended, the effect is denied and never asked, the body still
//   delivered, nothing written and no fact recorded; a skill with no script materialises nothing;
// - a resumed run's and an eval verifier's probed `exec` profiles deny writes under the mounts' parent.
// No record, store file, body or request header holds the fake key. Every root is under the test's temporary root.
import { existsSync, readdirSync } from "node:fs";
import { type EventEnvelope, type RunRef, digest, unwrap } from "@heniochos/contracts";
import { defaultLayout } from "@heniochos/deployment";
import { nodeFiles, treeDigest } from "@heniochos/instructions";
import { scanStoreFiles } from "@heniochos/ledger/sqlite";
import { compositionRoots } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { VERIFIER_PLACEMENT } from "../src/defaults/eval-scorer.js";
import {
  type HostOptions,
  KEY,
  PLACEMENT,
  ROUTE_PATH,
  eventsOf,
  exchange,
} from "./composed-support.js";
import { CODING, LATER, recordsOf, runOf, terminalOf } from "./engine-support.js";
import { evalWorld } from "./eval-support.js";
import { ofKind, storeOf } from "./flow-support.js";
import { evictedAfter, resumedBy } from "./recovery-support.js";
import {
  NOTES,
  appended,
  invocation,
  send,
  skillEngine,
  skillFile,
  stepped,
} from "./skill-support.js";

const SCRIPTED = {
  "SKILL.md": skillFile("fmt"),
  "notes.md": NOTES,
  "scripts/check.sh": "#!/bin/sh\necho t94n.5 fixture script, never run\n",
};
type Rule = { readonly path: string; readonly match: string };
type Profile = {
  readonly placement?: string;
  readonly fs?: { read?: { allow?: Rule[] }; write?: { allow?: Rule[]; deny?: Rule[] } };
};
const tempOf = (home: string) =>
  compositionRoots(unwrap(defaultLayout({ platform: "darwin", home }), "test"), home).temp;
/** The run's mount root, derived here as ADR-352 states it: `<temp>/skills/<32 hex of the run id's digest>`. */
const mountRootOf = (home: string, run: RunRef) =>
  `${tempOf(home)}/skills/${unwrap(digest(run.run), "test").slice(7, 39)}`;
const parentOf = (root: string) => root.slice(0, root.lastIndexOf("/"));
const under = (r: Rule, dir: string) => r.path === dir || r.path.startsWith(`${dir}/`);
const denies = (p: Profile, path: string) =>
  (p.fs?.write?.deny ?? []).some((r) => r.path === path && r.match === "subtree");
/** The test-only user-layer grant of a `create` write over `path`. */
const create = (path: string) => ({
  kind: "fs.write",
  scope: { paths: { include: [path], except: [] }, mode: "create" },
  mode: "permit",
});
/** Each settled `workspace.materialize` effect's outcome kind. */
const settled = (events: readonly EventEnvelope[]) =>
  ofTool(events, "effects.effect.settled", "workspace.materialize").map(
    (e) => (e.payload as { outcome: { kind: string } }).outcome.kind,
  );
/** The decision recorded for an intent's effect. */
const decisionOf = (events: readonly EventEnvelope[], intent: EventEnvelope | undefined) =>
  events.find(
    (e) =>
      e.kind === "authority.decision.recorded" &&
      (e.payload as { effect?: number }).effect ===
        (intent?.scope as { effect?: number } | undefined)?.effect,
  )?.payload;
/** The reference coding definition, unattended: its decisions have no approver (T94n.5 AC4). */
const UNATTENDED = {
  ...CODING,
  mode: { ...CODING.mode, mediation: "unattended" },
} as typeof CODING;
const ofTool = (events: readonly EventEnvelope[], kind: string, tool: string) =>
  events.filter(
    (e) =>
      e.kind === kind &&
      ((e.payload as { tool?: { id?: string } }).tool?.id === tool ||
        (e.payload as { outcome?: { tool?: string } }).outcome?.tool === tool),
  );

/** One run of `fmt` (of `files`) under `host`, the sender invoking it at the first request and again at the second. */
async function mountRun(
  label: string,
  host: (home: string) => HostOptions,
  o: { readonly files?: Record<string, string>; readonly unattended?: boolean } = {},
) {
  const s = await skillEngine(label, o.files ?? SCRIPTED, {
    host: (w) => host(w.home),
    definitions: { unattended: UNATTENDED },
  });
  const { e } = s;
  // An unattended run: the unattended definition, and its admission facts with no channel.
  const facts = { principal: "principal-1", writableRoots: [`${s.w.root}/workspace`] };
  e.request = {
    ...e.request,
    ...(o.unattended
      ? { admission: { facts: { ...facts, mode: "unattended", channel: false } } }
      : {}),
  };
  // Each of the first two answers proposes a call (answered unknown_tool), so each invocation lands mid-run.
  const call = (id: string) => [{ tool: "fmt", id, input: {} }];
  e.k.script([
    exchange(ROUTE_PATH, call("toolu_1")),
    exchange(ROUTE_PATH, call("toolu_2")),
    exchange(ROUTE_PATH),
    exchange(ROUTE_PATH),
  ]);
  const started = e.call("runs/start", {
    operationId: "op-mount",
    definition: { tag: o.unattended ? "unattended" : "coding" },
  });
  let seen: string | undefined;
  stepped(e.k, {
    1: async () =>
      void (await send(
        e,
        s.sender.client,
        runOf(await started),
        "op-invoke",
        invocation("fmt", s.sender.session),
      )),
    2: async () => {
      const run = runOf(await started);
      // The mount as the run holds it, before its close: digested as the admitted tree is.
      const [loaded] = appended(await recordsOf(e.k, run), "skill_loaded");
      const tree = (loaded?.payload as { source: { digest: string } }).source.digest;
      const at = `${mountRootOf(s.w.home, run)}/${tree.slice(7)}`;
      const d = existsSync(at) ? await treeDigest(nodeFiles(), at) : undefined;
      seen = d?.ok ? `${tree} ${d.value.digest}` : "unmade";
      await send(e, s.sender.client, run, "op-again", invocation("fmt", s.sender.session));
    },
  });
  const run = runOf(await started);
  const terminal = await terminalOf(e.k, run);
  const events = await recordsOf(e.k, run);
  // The drain waits for the run's exit, after which its mount root has been emptied.
  await e.k.c.drain(LATER);
  const root = mountRootOf(s.w.home, run);
  const probed = (e.backend.probed as Profile[]).filter((p) => p.placement === PLACEMENT);
  return { s, run, terminal, events, root, seen, probed };
}
/** Where the fake key would show, as booleans, as T94l.1's cases scan, so no value is printed (AC6). */
const leaked = (r: Awaited<ReturnType<typeof mountRun>>) => {
  const scan = scanStoreFiles(storeOf(r.s.e.k), [new TextEncoder().encode(KEY)]);
  return {
    records: JSON.stringify(r.events).includes(KEY),
    // A scan that read no file finds nothing, so it counts as a leak.
    store: scan.files.length === 0 || scan.findings.length > 0,
    requests: [
      ...r.s.e.k.bodies.map((b) => new TextDecoder().decode(b)),
      JSON.stringify(r.s.e.k.heads),
    ].some((t) => t.includes(KEY)),
  };
};
const NONE = { records: false, store: false, requests: false };

describe("the read-only skill mount on the composed run (T94n.5 AC3)", () => {
  it("materialises a script-holding skill's tree once, by its own decided effect under a host grant, and boxes every command off it", async () => {
    const r = await mountRun("mount-granted", (home) => ({
      grants: [create(`${tempOf(home)}/skills/**`)],
    }));
    expect(r.terminal.kind).toBe("ledger.run.completed");
    // One decided workspace.materialize effect, of origin kernel, after the body's group, with its fact.
    const [loaded] = appended(r.events, "skill_loaded");
    const intents = ofTool(r.events, "effects.effect.intended", "workspace.materialize");
    expect(intents).toHaveLength(1);
    expect(decisionOf(r.events, intents[0])).toMatchObject({ origin: "kernel", verdict: "permit" });
    expect(intents[0]?.seq).toBeGreaterThan(loaded?.seq ?? Infinity);
    expect(settled(r.events)).toEqual(["ok"]);
    const facts = r.events.filter((e) => e.kind === "sandbox.workspace.materialized");
    expect(facts).toHaveLength(1);
    // The mount held the admitted tree, by its digest; the second activation materialised nothing.
    const [tree, held] = (r.seen ?? "").split(" ");
    expect(held).toBe(tree);
    // The box: the root read alone and last, it and its parent never written, the workspace first.
    const parent = parentOf(r.root);
    expect(r.probed.length).toBeGreaterThan(0);
    for (const p of r.probed) {
      expect(p.fs?.read?.allow?.at(-1)).toEqual({ path: r.root, match: "subtree" });
      expect((p.fs?.read?.allow ?? []).filter((x) => under(x, parent))).toHaveLength(1);
      expect([denies(p, r.root), denies(p, parent)]).toEqual([true, true]);
      expect((p.fs?.write?.allow ?? []).filter((x) => under(x, parent))).toEqual([]);
      expect(p.fs?.write?.allow?.find((x) => x.match === "subtree")?.path).toBe(
        `${r.s.w.root}/workspace`,
      );
    }
    // The close: after the terminal, the run's mount root is empty.
    expect(readdirSync(r.root)).toEqual([]);
    expect(leaked(r)).toEqual(NONE);
  });
});

describe("the mount's materialisation denied (T94n.5 AC4)", () => {
  it.each([
    ["attended", false],
    ["unattended", true],
  ])(
    "denies it, never asked, in an %s run with no grant: the body delivered, nothing written",
    async (label, unattended) => {
      const r = await mountRun(`mount-denied-${label}`, () => ({ unmatched: "ask" }), {
        unattended,
      });
      // Never asked, attended or not: asked, it would wait on an answer no step can take.
      const kinds = r.events.map((e) => e.kind);
      expect(kinds).not.toContain("authority.approval.requested");
      expect(r.terminal.kind).toBe("ledger.run.completed");
      expect(ofTool(r.events, "effects.effect.intended", "workspace.materialize")).toHaveLength(1);
      expect(settled(r.events)).toEqual(["denied"]);
      expect(kinds).not.toContain("sandbox.workspace.materialized");
      expect(appended(r.events, "skill_loaded")).toHaveLength(1);
      expect(r.seen).toBe("unmade");
      expect(existsSync(r.root) ? readdirSync(r.root) : []).toEqual([]);
      expect(leaked(r)).toEqual(NONE);
    },
  );

  it("materialises nothing for a skill with no script", async () => {
    const r = await mountRun(
      "mount-no-script",
      (home) => ({
        grants: [create(`${tempOf(home)}/skills/**`)],
      }),
      { files: { "SKILL.md": skillFile("fmt"), "notes.md": NOTES } },
    );
    expect(r.terminal.kind).toBe("ledger.run.completed");
    expect(appended(r.events, "skill_loaded")).toHaveLength(1);
    expect(ofTool(r.events, "effects.effect.intended", "workspace.materialize")).toEqual([]);
    expect(existsSync(r.root)).toBe(false);
  });
});

describe("the mount root at the resume and on the eval verifier (T94n.5 AC3)", () => {
  it("probes a resumed run's exec profile with the root read and it and its parent never written, as at its start", async () => {
    const r = await evictedAfter("mount-resume", 92, [
      [{ tool: "write", id: "toolu_1", input: { path: "notes.txt", content: "kept\n" } }],
    ]);
    // The stop: the first answer's command dispatched and its probe recorded, then evicted at the next request.
    expect(r.exit).toMatchObject({ kind: "suspended", stop: "evicted" });
    const stopped = await eventsOf(r.k, r.request.run as RunRef);
    expect(ofKind(stopped, "effects.effect.dispatched")).toHaveLength(1);
    expect(ofKind(stopped, "sandbox.probe.recorded")).toHaveLength(1);
    const at = r.b.probed.length;
    await resumedBy(r, [[{ tool: "read", id: "toolu_2", input: { path: "notes.txt" } }]]);
    const root = mountRootOf(r.k.w.home, r.request.run as RunRef);
    const exec = (ps: unknown[]) => (ps as Profile[]).filter((p) => p.placement === PLACEMENT);
    const [started, resumed] = [exec(r.b.probed.slice(0, at)), exec(r.b.probed.slice(at))];
    expect([started.length > 0, resumed.length > 0]).toEqual([true, true]);
    for (const p of [...started, ...resumed]) {
      expect(p.fs?.read?.allow?.at(-1)).toEqual({ path: root, match: "subtree" });
      expect([denies(p, root), denies(p, parentOf(root))]).toEqual([true, true]);
    }
  });

  it("probes an eval verifier's profile with the mounts' parent never written", async () => {
    const e = await evalWorld("mount-verifier");
    expect((await e.k.c.eval(e.request())).ok).toBe(true);
    const verifiers = (e.b.probed as Profile[]).filter((p) => p.placement === VERIFIER_PLACEMENT);
    const parent = `${tempOf(e.k.w.home)}/skills`;
    expect(verifiers.length).toBeGreaterThan(0);
    expect(verifiers.every((p) => denies(p, parent))).toBe(true);
  });
});
