// T48 AC2, AC5 and AC3's include rule (REQ-SEC-517, -518; SD-092). `workspace.materialize` runs
// through the EffectGate seam, here a stand-in over a durable log (`effects` is no edge of `sandbox`;
// ADR-185): the same manifest in the same sandbox session is one effect; its fact records per-entry
// and tree digests; after a kill between the marker and the settle, the resumed session never uses
// the partial tree, and recovery re-materialises or the effect is refused, by the recorded plan; and
// workspace.include is refused for an unattended run before anything is proposed. Everything is
// copied inside per-test temporary directories; credential files hold fake values only.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type JsonSchema, fakeCredential, normalizeSchema, validator } from "@heniochos/contracts";
import type { DispatchPermit } from "@heniochos/contracts/run";
import {
  type LoadedWorkspace,
  type MaterializeRequest,
  bindProfile,
  loadWorkspaceManifest,
  materializationKey,
  materializeWorkspace,
  rematerialize,
  scanWorkspace,
} from "@heniochos/sandbox";
import { afterEach, describe, expect, it } from "vitest";
import { FENCE, SESSION, gateLog, materializeDeps, profile, tempTree, treeOf } from "./fakes.js";

const bodyOk = ((n) => (n.ok ? validator(n.value) : () => ({ ok: false })))(
  normalizeSchema(
    JSON.parse(
      readFileSync(
        new URL("../../contracts/schemas/workspace-materialized.1.json", import.meta.url),
        "utf8",
      ),
    ) as JsonSchema,
  ),
);
const drops: (() => void)[] = [];
afterEach(() => drops.splice(0).forEach((d) => d()));
/** A seeded source of three files and a fake credential, and a workspace manifest copying it beside a dir and a file entry. */
function fixture() {
  const t = tempTree({
    "src/a.ts": "a\n",
    "src/b/b.ts": "b\n",
    "src/c.ts": "c\n",
    "src/.env": `KEY=${fakeCredential("anthropic-api-key", 6)}\n`,
  });
  drops.push(() => t.drop());
  const r = loadWorkspaceManifest({
    schema: "heniochos/workspace-manifest@1",
    entries: {
      out: { kind: "dir" },
      "README.md": { kind: "file", content: { text: "hi\n" } },
      app: { kind: "local", src: join(t.dir, "src"), select: "all" },
    },
  });
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  const request = (root = "ws", mode: MaterializeRequest["mode"] = "copy"): MaterializeRequest => ({
    workspace: r.value as LoadedWorkspace,
    session: SESSION,
    root: join(t.dir, root),
    mode,
  });
  return { dir: t.dir, request };
}

describe("workspace.materialize, one effect per manifest and sandbox session (AC2)", () => {
  it("performs one effect when asked twice, and records per-entry and tree digests", async () => {
    const { request } = fixture();
    const log = gateLog();
    const m = await materializeDeps({ log });
    const first = await materializeWorkspace(request(), m.deps);
    const second = await materializeWorkspace(request(), m.deps);
    expect(first.ok && second.ok && second.value).toEqual(first.ok && first.value);
    expect([log.intents.length, log.markers.length, log.settles.length, m.bodies().length]).toEqual(
      [1, 1, 1, 1],
    );
    const body = m.bodies()[0];
    expect(bodyOk(JSON.parse(JSON.stringify(body))).ok).toBe(true);
    expect(body).toMatchObject({
      workspaceManifest: request().workspace.digest,
      key: materializationKey(request().workspace.digest, SESSION),
      mode: "copy",
      excluded: 1,
      included: 0,
    });
    const dry = await scanWorkspace(request().workspace);
    expect(dry.ok && [body?.entries, body?.tree]).toEqual(
      dry.ok && [dry.value.entries, dry.value.tree],
    );
    expect(body?.entries).toHaveLength(3);
    expect(Object.keys(treeOf(request().root)).sort()).toEqual([
      "README.md",
      "app/a.ts",
      "app/b/b.ts",
      "app/c.ts",
    ]);
    expect(log.intents[0]?.proposal).toMatchObject({
      tool: { id: "workspace.materialize" },
      spec: { class: "idempotent", boundary: "workspace" },
    });
  });

  it("keeps its key across a new holder generation of the same sandbox session, and changes it with the manifest", () => {
    const { request } = fixture();
    const d = request().workspace.digest;
    expect(materializationKey(d, { ...SESSION, fence: { ...FENCE, generation: 2 } })).toBe(
      materializationKey(d, SESSION),
    );
    expect(materializationKey(`sha256:${"0".repeat(64)}`, SESSION)).not.toBe(
      materializationKey(d, SESSION),
    );
    expect(materializationKey(d, { ...SESSION, placement: "placement-2" as never })).not.toBe(
      materializationKey(d, SESSION),
    );
  });

  it("after a kill between the marker and the settle, never uses the partial tree, and recovery re-materialises it by the recorded plan (AC5's branch)", async () => {
    const { dir, request } = fixture();
    const log = gateLog();
    const crashed = await materializeDeps({ log, crash: true });
    await expect(materializeWorkspace(request(), crashed.deps)).rejects.toThrow(
      /lost between the marker and the settle/u,
    );
    expect([log.intents.length, log.markers.length, log.settles.length]).toEqual([1, 1, 0]);
    expect(Object.keys(treeOf(`${request().root}.materializing`))).toHaveLength(1);
    expect(existsSync(request().root)).toBe(false);

    const resumed = await materializeDeps({ log, facts: crashed.facts });
    expect(await materializeWorkspace(request(), resumed.deps)).toMatchObject({
      ok: false,
      error: { code: "recovery_required" },
    });
    expect([existsSync(request().root), log.intents.length]).toEqual([false, 1]);
    await resumed.deps.gate.recover({
      actions: {
        execute: (_e: unknown, permit: DispatchPermit) =>
          rematerialize(request(), resumed.deps, permit),
      },
    } as never);
    expect(log.markers.map((x) => x.attempt)).toEqual([1, 2]);
    const served = await materializeWorkspace(request(), resumed.deps);
    expect(log.intents.length).toBe(1);
    expect(existsSync(`${request().root}.materializing`)).toBe(false);

    const clean = await materializeWorkspace(
      request("clean"),
      (await materializeDeps({ log: gateLog() })).deps,
    );
    expect(served.ok && clean.ok && served.value.tree === clean.value.tree).toBe(true);
    expect(treeOf(request().root)).toEqual(treeOf(join(dir, "clean")));
  });

  it("refuses the workspace when the recorded plan has no attempt left, and never moves the partial tree into place", async () => {
    const { request } = fixture();
    const log = gateLog();
    const crashed = await materializeDeps({ log, crash: true, maxAttempts: 1 });
    await expect(materializeWorkspace(request(), crashed.deps)).rejects.toThrow();
    const resumed = await materializeDeps({ log, facts: crashed.facts, maxAttempts: 1 });
    await resumed.deps.gate.recover({
      actions: { execute: () => Promise.reject(new Error("must not re-execute")) },
    } as never);
    expect(log.settles[0]?.outcome).toMatchObject({ kind: "tool_error", reason: "crash_loop" });
    expect(await materializeWorkspace(request(), resumed.deps)).toMatchObject({
      ok: false,
      error: { code: "workspace_partial" },
    });
    expect(existsSync(request().root)).toBe(false);
  });

  it("refuses a root that already holds files, and a bind whose admitted profile lacks the read forbids", async () => {
    const { dir, request } = fixture();
    const busy = tempTree({ "x.txt": "x\n" });
    drops.push(() => busy.drop());
    const m = await materializeDeps({ log: gateLog() });
    expect(await materializeWorkspace({ ...request(), root: busy.dir }, m.deps)).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["request", "root"] },
    });
    expect(await materializeWorkspace(request("ws", "bind"), m.deps)).toMatchObject({
      ok: false,
      error: { code: "exclusion_conflict" },
    });
    expect(m.proposals).toHaveLength(0);
    const forbids = await scanWorkspace(request().workspace, { bind: true });
    const bound = await materializeDeps({
      log: gateLog(),
      admitted: bindProfile(profile(), forbids.ok ? forbids.value.forbids : []),
    });
    const r = await materializeWorkspace(request("ws", "bind"), bound.deps);
    expect(r.ok && [r.value.mode, r.value.excluded]).toEqual(["bind", 1]);
    expect(Object.keys(treeOf(join(dir, "ws")))).toEqual(["README.md"]);
  });
});

describe("workspace.include and the floor (AC3)", () => {
  const named = () => {
    const t = tempTree({ "project/.env": `KEY=${fakeCredential("anthropic-api-key", 7)}\n` });
    drops.push(() => t.drop());
    const w = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: { ".env": { kind: "local", src: join(t.dir, "project", ".env"), select: "all" } },
    });
    if (!w.ok) {
      throw new Error(w.error.code);
    }
    return {
      src: join(t.dir, "project", ".env"),
      request: {
        workspace: w.value,
        session: SESSION,
        root: join(t.dir, "ws"),
        mode: "copy",
      } as MaterializeRequest,
    };
  };

  it("refuses an include request without workspace.include, and lets it in with it in an attended run", async () => {
    const { src, request } = named();
    const none = await materializeDeps({ log: gateLog() });
    expect(await materializeWorkspace(request, none.deps)).toMatchObject({
      ok: false,
      error: { code: "credential_path_forbidden" },
    });
    expect(none.proposals).toHaveLength(0);
    const attended = await materializeDeps({ log: gateLog(), include: [src] });
    const r = await materializeWorkspace(request, attended.deps);
    expect(r.ok && r.value.included).toBe(1);
    expect(Object.keys(treeOf(request.root))).toEqual([".env"]);
  });

  it("refuses workspace.include by the floor in an unattended run, before anything is proposed or copied", async () => {
    const { src, request } = named();
    const unattended = await materializeDeps({
      log: gateLog(),
      include: [src],
      residency: "unattended",
    });
    expect(await materializeWorkspace(request, unattended.deps)).toMatchObject({
      ok: false,
      error: { code: "forbidden", path: ["admission", "operator", "workspaceInclude"] },
    });
    expect([unattended.proposals.length, existsSync(request.root)]).toEqual([0, false]);
  });
});

describe("the materialised tree held to the write scope the effect was decided on (T94d worker ruling 3)", () => {
  /** A manifest of `entries` with its request into `<dir>/ws`, the scope the root less `except` (relative to the root). */
  function scoped(
    files: Readonly<Record<string, string>>,
    entries: (dir: string) => Record<string, unknown>,
    except: readonly string[],
  ) {
    const t = tempTree(files);
    drops.push(() => t.drop());
    const w = loadWorkspaceManifest({
      schema: "heniochos/workspace-manifest@1",
      entries: entries(t.dir),
    });
    if (!w.ok) {
      throw new Error(w.error.code);
    }
    const root = join(t.dir, "ws");
    const request = {
      workspace: w.value,
      session: SESSION,
      root,
      mode: "copy",
      scope: { include: [`${root}/**`], except: except.map((x) => `${root}/${x}`) },
    } as MaterializeRequest;
    return { root, request };
  }
  /** Materialises `request` and resolves its result, the facts it recorded and whether anything reached the root. */
  async function attempt(request: MaterializeRequest, root: string) {
    const m = await materializeDeps({ log: gateLog() });
    const r = await materializeWorkspace(request, m.deps);
    return {
      r,
      bodies: m.bodies(),
      reached: existsSync(root),
      staged: existsSync(`${root}.materializing`),
    };
  }

  it("refuses a staged file entry on a protected path, writing nothing to the root and recording nothing", async () => {
    const { root, request } = scoped(
      {},
      () => ({
        "a.txt": { kind: "file", content: { text: "a\n" } },
        "AGENTS.md": { kind: "file", content: { text: "fixture instructions\n" } },
      }),
      ["AGENTS.md", ".claude/**"],
    );
    const a = await attempt(request, root);
    // The attempt is refused `forbidden` at `["scope"]`, so the effect never settles ok.
    expect(a.r).toMatchObject({ ok: false, error: { code: "workspace_partial" } });
    expect([a.bodies.length, a.reached, a.staged]).toEqual([0, false, false]);
  });

  it("refuses a protected file inside a local source the same way", async () => {
    const { root, request } = scoped(
      { "src/a.ts": "a\n", "src/.claude/settings.json": "{}\n" },
      (dir) => ({ app: { kind: "local", src: join(dir, "src"), select: "all" } }),
      ["AGENTS.md", "app/.claude/**"],
    );
    const a = await attempt(request, root);
    expect(a.r).toMatchObject({ ok: false, error: { code: "workspace_partial" } });
    expect([a.bodies.length, a.reached, a.staged]).toEqual([0, false, false]);
  });

  it("leaves an allowed tree unchanged", async () => {
    const { root, request } = scoped(
      { "src/a.ts": "a\n", "src/b/b.ts": "b\n" },
      (dir) => ({
        "README.md": { kind: "file", content: { text: "hi\n" } },
        app: { kind: "local", src: join(dir, "src"), select: "all" },
      }),
      ["AGENTS.md", ".claude/**"],
    );
    const a = await attempt(request, root);
    expect(a.r.ok).toBe(true);
    expect(a.bodies).toHaveLength(1);
    expect(Object.keys(treeOf(root)).sort()).toEqual(["README.md", "app/a.ts", "app/b/b.ts"]);
  });
});
