import "./no-network.js";
// T94n.5a (REQ-DX-110 as a part; D-T81-5's script clause; ADR-353) on the composed run over SQLite,
// through T94h's engine, with admitted skills whose trees hold a script and T94e's scripted exchanges.
// Test-only user-layer grants over the mounts' parent permit the materialisation (mode `create`) and the
// script's command (a prefix naming `/bin/sh`, `cwd` under the parent); the fixture backend's stand-in
// interpreter runs nothing on the host:
// - AC1: a `skill_script` call is unknown before its skill's activation; after it, the call runs once as
//   one decided `skill.script` effect at its own skill's mount, after the materialisations, its command
//   reading the mount with no write set and the clamped timeout, charged once to `tool_calls`, its result
//   untrusted with its provenance and its load facts in its settle group; an ungranted call in the
//   unattended run is denied before the plane, and `/bin/sh -c 'git push origin main'` is denied by the
//   floor, each running nothing;
// - AC3: a mount changed after the materialisation refuses the next call `digest_mismatch` with nothing
//   run; a refused materialisation leaves the call rejected `invalid_arguments` before any intent;
// - AC4: an engine-started run, drained after its script ran and swept by a fresh engine over the same
//   world, re-invokes the skill: its mount is served from the earlier fact, and the call is rejected
//   `invalid_arguments` with no second command, the mount still on disk before the resumed terminal.
// AC5: no record, store file, body or request header holds the fake key. Every root is temporary.
import { chmodSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { type ContentRef, type EventEnvelope, type RunRef, unwrap } from "@heniochos/contracts";
import { SCRIPT_TIMEOUT_MS, nodeFiles, treeDigest } from "@heniochos/instructions";
import { describe, expect, it } from "vitest";
import { KEY, PLACEMENT, ROUTE_PATH, backend, exchange, ofKind } from "./composed-support.js";
import { CODING, LATER, engineWorld, recordsOf, runOf, terminalOf } from "./engine-support.js";
import { CLEAN, scanKeys } from "./scan-support.js";
import {
  BODY,
  SELECTION,
  SH,
  admitSkills,
  appended,
  commandGrant,
  createGrant,
  extensionsOf,
  installSkill,
  invocation,
  leakedIn,
  mountRootOf,
  mountsOf,
  scriptCall,
  scripted,
  send,
  skillEngine,
  stepped,
  textOf,
} from "./skill-support.js";

const OUT = "t94n.5a fixture script output";
const NONE = { records: false, store: false, requests: false };
type Seen = {
  readonly command: { readonly argv: readonly string[] };
  readonly request: { readonly cwd: string; readonly writeSet: string; readonly timeoutMs: number };
};
type Profile = {
  readonly placement?: string;
  readonly fs?: {
    read?: { allow?: { path: string; match: string }[] };
    write?: { deny?: { path: string }[] };
  };
};
/** The reference coding definition, unattended: a call no grant permits is denied, never asked. */
const UNATTENDED = {
  ...CODING,
  mode: { ...CODING.mode, mediation: "unattended" },
} as typeof CODING;
const effectOf = (e: EventEnvelope | undefined) => (e?.scope as { effect?: number })?.effect;
const ofTool = (events: readonly EventEnvelope[], kind: string, tool: string) =>
  events.filter(
    (e) => e.kind === kind && (e.payload as { tool?: { id?: string } }).tool?.id === tool,
  );
/** Each settle of `intent`'s effect. */
const settles = (events: readonly EventEnvelope[], intent: EventEnvelope | undefined) =>
  events.filter((e) => e.kind === "effects.effect.settled" && effectOf(e) === effectOf(intent));
const outcomeOf = (e: EventEnvelope | undefined) =>
  (e?.payload as { outcome: Record<string, unknown> & { kind: string } }).outcome;
/** The installed tree's digest of skill `name` in `w`. */
const treeOf = async (w: { home: string }, name: string) =>
  unwrap(await treeDigest(nodeFiles(), `${extensionsOf(w)}/${name}`), "test").digest;
/** The stand-in interpreter: it answers `OUT`, and each command is kept as the backend received it. */
const scriptBackend = (seen: Seen[]) =>
  backend({
    programs: { [SH]: async (_o, _r, echo) => echo?.(OUT) },
    seen: seen as unknown[],
  });

/**
 * One unattended run of `fmt` and `lint`, both holding a script, under `grants`: the sender invokes both
 * at the first request, and the model answers `calls`, one per request, then ends. `steps` run before
 * the requests they name, given each skill's mount.
 */
async function scriptRun(
  label: string,
  grants: (home: string) => object[],
  calls: readonly object[],
  steps: (mountOf: (skill: string) => string) => Record<number, () => void> = () => ({}),
) {
  const s = await skillEngine(label, scripted("fmt"), {
    host: (w) => ({ grants: grants(w.home), unmatched: "ask" }),
    definitions: { unattended: UNATTENDED },
  });
  const { e } = s;
  // Both skills admitted in one trust step: each step's configured admissions are the principal's set.
  await admitSkills(e.k, [
    installSkill(s.w, "fmt", scripted("fmt")),
    installSkill(s.w, "lint", scripted("lint")),
  ]);
  const seen: Seen[] = [];
  e.backend = scriptBackend(seen);
  const facts = { principal: "principal-1", writableRoots: [`${s.w.root}/workspace`] };
  e.request = {
    skills: { selection: [...SELECTION.selection, { namespace: "local", path: "lint" }] },
    admission: { facts: { ...facts, mode: "unattended", channel: false } },
  } as typeof e.request;
  e.k.script([...calls.map((c) => exchange(ROUTE_PATH, [c as never])), exchange(ROUTE_PATH)]);
  const started = e.call("runs/start", {
    operationId: `op-${label}`,
    definition: { tag: "unattended" },
  });
  const trees = { fmt: await treeOf(s.w, "fmt"), lint: await treeOf(s.w, "lint") };
  const holder: { run?: RunRef } = {};
  const mountOf = (skill: string) =>
    `${mountRootOf(s.w.home, holder.run as RunRef)}/${trees[skill as "fmt"].slice(7)}`;
  stepped(e.k, {
    1: async () => {
      holder.run = runOf(await started);
      for (const skill of ["fmt", "lint"]) {
        await send(
          e,
          s.sender.client,
          holder.run,
          `op-${skill}`,
          invocation(skill, s.sender.session),
        );
      }
    },
    ...steps(mountOf),
  });
  const run = runOf(await started);
  const terminal = await terminalOf(e.k, run);
  const events = await recordsOf(e.k, run);
  // The composition drains after the case (`compose`), so its store still serves the result's content.
  const probed = (e.backend.probed as Profile[]).filter((p) => p.placement === PLACEMENT);
  const commands = seen.filter((x) => x.command.argv[0] === SH);
  return { s, run, terminal, events, commands, probed, trees, mountOf };
}

describe("a skill script on the composed run (T94n.5a AC1, AC3, AC5)", () => {
  it("runs one decided skill.script effect at its skill's mount, and none before activation, denied, at the floor or on a changed mount", async () => {
    const r = await scriptRun(
      "script-main",
      (home) => [createGrant(home), commandGrant(home)],
      [
        scriptCall("toolu_1"),
        scriptCall("toolu_2", "fmt", [SH], { timeoutMs: 900_000 }),
        scriptCall("toolu_3", "fmt", ["/usr/bin/python3"]),
        scriptCall("toolu_4", "fmt", [SH, "-c", "git push origin main"]),
        scriptCall("toolu_5"),
      ],
      // Before the fifth request, the fmt mount's script is rewritten host-side.
      (mountOf) => ({
        5: () => {
          const at = `${mountOf("fmt")}/scripts/check.sh`;
          chmodSync(at, 0o644);
          writeFileSync(at, "#!/bin/sh\necho changed\n");
        },
      }),
    );
    const { events } = r;
    const k = r.s.e.k;
    expect(r.terminal.kind).toBe("ledger.run.completed");
    // Before the activation the call is unknown, with no intent.
    const [loaded] = appended(events, "skill_loaded");
    const rejected = ofKind(events, "tools.call.rejected").map((e) => [
      (e.payload as { rejection: string }).rejection,
      e.seq < (loaded?.seq ?? 0),
    ]);
    expect(rejected).toEqual([["unknown_tool", true]]);
    // Each later call is one effect with one settle, after both skills' materialisations: the run, the
    // kernel's denials of the ungranted and the floor's calls, and the changed mount's error.
    const intents = ofTool(events, "effects.effect.intended", "skill.script");
    const copies = ofTool(events, "effects.effect.intended", "workspace.materialize");
    expect(copies).toHaveLength(2);
    expect(intents[0]?.seq).toBeGreaterThan(Math.max(...copies.map((c) => c.seq)));
    expect(intents.map((i) => settles(events, i).map((x) => outcomeOf(x).kind))).toEqual([
      ["ok"],
      ["denied"],
      ["denied"],
      ["tool_error"],
    ]);
    // One command, at fmt's own mount: the interpreter and the mount-joined path, reading it with no
    // write set, at the clamped timeout. The probed profile reads the run's root and denies its parent.
    const fmt = r.mountOf("fmt");
    expect(
      r.commands.map((c) => [
        c.command.argv,
        c.request.cwd,
        c.request.writeSet,
        c.request.timeoutMs,
      ]),
    ).toEqual([[[SH, `${fmt}/scripts/check.sh`], fmt, "none", SCRIPT_TIMEOUT_MS]]);
    const root = mountRootOf(r.s.w.home, r.run);
    expect(r.probed.length).toBeGreaterThan(0);
    for (const p of r.probed) {
      expect(p.fs?.read?.allow?.at(-1)).toEqual({ path: root, match: "subtree" });
      expect(p.fs?.write?.deny?.some((x) => x.path === mountsOf(r.s.w.home))).toBe(true);
    }
    // Each call charged once to tool_calls, the script's included: its budget's admit charges nothing.
    const counted = ofKind(events, "budget.usage.consumed").map(
      (e) => (e.payload as { counters: { tool_calls: number } }).counters.tool_calls,
    );
    expect(counted).toEqual([0, 1, 2, 3, 4, 5]);
    // The result: untrusted output with the skill, tree and script, its load facts in its settle group.
    const [ran] = settles(events, intents[0]);
    const result = outcomeOf(ran).result as { content: ContentRef; label: ContentRef };
    const script = readFileSync(`${extensionsOf(r.s.w)}/fmt/scripts/check.sh`);
    expect(JSON.parse((await textOf(k, result.content)) ?? "")).toEqual({
      provenance: {
        skill: { namespace: "local", name: "fmt" },
        tree: r.trees.fmt,
        script: `sha256:${createHash("sha256").update(script).digest("hex")}`,
      },
      output: `${OUT}\n`,
    });
    expect(JSON.parse((await textOf(k, result.label)) ?? "")).toEqual({ outputTrust: "untrusted" });
    expect(events.filter((e) => e.commit === ran?.commit).map((e) => e.kind)).toContain(
      "trust.load.verified",
    );
    // The denials, each before the plane with its decision: the ungranted command, and the floor's.
    const decisions = intents
      .slice(1, 3)
      .map((i) =>
        JSON.stringify(
          events.find(
            (e) =>
              e.kind === "authority.decision.recorded" &&
              (e.payload as { effect?: number }).effect === effectOf(i),
          )?.payload,
        ),
      );
    expect(decisions[0]).toContain('"verdict":"deny"');
    expect(decisions[1]).toContain("floor/git-push");
    // The changed mount: refused `digest_mismatch` as a precondition, with no command.
    const changed = outcomeOf(settles(events, intents[3])[0]);
    expect(changed.errorClass).toBe("precondition_failed");
    expect(await textOf(k, changed.message as ContentRef)).toContain("digest_mismatch");
    expect(leakedIn(k, events, KEY)).toEqual(NONE);
    // T94n.6a AC4: the store files with keys.db, records and blobs hold no key, skill body or output.
    expect(scanKeys(k.w.home, [KEY, BODY, OUT])).toMatchObject(CLEAN);
  });

  it("rejects a call invalid_arguments before any intent when its skill's materialisation was refused", async () => {
    const r = await scriptRun("script-unmade", (home) => [commandGrant(home)], [
      scriptCall("toolu_1"),
      scriptCall("toolu_2"),
    ]);
    const { events } = r;
    expect(r.terminal.kind).toBe("ledger.run.completed");
    // Denied, never asked; each body still delivered; the call rejected by the table's refused mount.
    const copies = ofTool(events, "effects.effect.intended", "workspace.materialize");
    expect(copies.map((c) => settles(events, c).map((x) => outcomeOf(x).kind))).toEqual([
      ["denied"],
      ["denied"],
    ]);
    expect(events.map((e) => e.kind)).not.toContain("authority.approval.requested");
    expect(appended(events, "skill_loaded")).toHaveLength(2);
    const rejected = ofKind(events, "tools.call.rejected").map((e) => [
      (e.payload as { rejection: string }).rejection,
      (e.payload as { errors: { expected: string }[] }).errors[0]?.expected,
    ]);
    expect(rejected).toEqual([
      ["unknown_tool", "tool"],
      // The table's row's own code: its denied copy is refused `workspace_partial`.
      ["invalid_arguments", "workspace_partial"],
    ]);
    expect(ofTool(events, "effects.effect.intended", "skill.script")).toEqual([]);
    expect(r.commands).toEqual([]);
    expect(leakedIn(r.s.e.k, events, KEY)).toEqual(NONE);
  });
});

describe("a resumed run's earlier skills (T94n.5a AC4)", () => {
  it("refuses a script of a skill activated before the resume, its mount served and on disk, with no second command", async () => {
    const grants = (home: string) => [createGrant(home), commandGrant(home)];
    const s = await skillEngine("script-resume", scripted("fmt"), {
      host: (w) => ({ grants: grants(w.home) }),
    });
    const { e } = s;
    const first: Seen[] = [];
    e.backend = scriptBackend(first);
    const unknown = (id: string) => [{ tool: "fmt", id, input: {} }];
    e.k.script([
      exchange(ROUTE_PATH, unknown("toolu_1")),
      exchange(ROUTE_PATH, [scriptCall("toolu_2")]),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", {
      operationId: "op-resume",
      definition: { tag: "coding" },
    });
    // The stop: the third request held at the transport, after the script's command and probe, then the
    // drain's host_shutdown, the request released to a final answer that proposes no call.
    let reached = () => undefined as void;
    let release = () => undefined as void;
    const third = new Promise<void>((r) => (reached = r));
    const held = new Promise<void>((r) => (release = r));
    stepped(e.k, {
      1: async () =>
        void (await send(
          e,
          s.sender.client,
          runOf(await started),
          "op-invoke",
          invocation("fmt", s.sender.session),
        )),
      3: () => (reached(), held),
    });
    const run = runOf(await started);
    await third;
    const drained = e.k.c.drain(LATER);
    release();
    await drained;
    expect(first.filter((x) => x.command.argv[0] === SH)).toHaveLength(1);

    // A fresh engine over the same world sweeps the run; the sender re-invokes once it is taken over.
    const again: Seen[] = [];
    let arrived = () => undefined as void;
    let go = () => undefined as void;
    const taken = new Promise<void>((r) => (arrived = r));
    const gate = new Promise<void>((r) => (go = r));
    const next = await engineWorld("script-resume", {
      w: s.w,
      host: { grants: grants(s.w.home) },
      request: { skills: SELECTION },
      backend: scriptBackend(again),
      before: () => (arrived(), gate),
    });
    next.k.script([
      exchange(ROUTE_PATH, unknown("toolu_3")),
      exchange(ROUTE_PATH, [scriptCall("toolu_4")]),
      exchange(ROUTE_PATH),
    ]);
    await taken;
    const opened = next.identity.openAuthSession();
    const client = opened.ok ? next.engine().connect(opened.value) : undefined;
    if (!opened.ok || !client?.ok) {
      throw new Error("no session");
    }
    await send(
      next,
      client.value,
      run,
      "op-again",
      invocation("fmt", opened.value.session as string),
    );
    const tree = await treeOf(s.w, "fmt");
    const mount = `${mountRootOf(s.w.home, run)}/${tree.slice(7)}`;
    let onDisk: string | undefined;
    stepped(next.k, {
      // Before the resumed run's terminal: the served mount, digested as the admitted tree is.
      2: async () => {
        const d = existsSync(mount) ? await treeDigest(nodeFiles(), mount) : undefined;
        onDisk = d?.ok ? d.value.digest : "unmade";
      },
    });
    go();
    const end = await terminalOf(next.k, run);
    const events = await recordsOf(next.k, run);
    await next.k.c.drain(LATER);
    expect(end.kind).toBe("ledger.run.completed");
    const takeover = events.findLast((x) => x.kind === "ledger.run.resumed")?.seq ?? Infinity;
    const [before, after] = [
      events.filter((x) => x.seq < takeover),
      events.filter((x) => x.seq > takeover),
    ];
    // Before the stop: the script's one effect, its command's probe, then the drain's suspension.
    const ran = ofTool(before, "effects.effect.intended", "skill.script");
    expect(ran.map((i) => settles(before, i).map((x) => outcomeOf(x).kind))).toEqual([["ok"]]);
    expect(ofKind(before, "sandbox.probe.recorded").length).toBeGreaterThan(0);
    expect(before.at(-1)?.payload).toMatchObject({ driverStop: "host_shutdown" });
    // The re-invocation's receipt, its mount served from the earlier fact with no new effect, and the
    // call rejected before any intent, by the activation's delivery before the resume's floor.
    expect(appended(after, "_skill_receipt")).toHaveLength(1);
    expect(ofTool(events, "effects.effect.intended", "workspace.materialize")).toHaveLength(1);
    expect(ofTool(events, "effects.effect.intended", "skill.script")).toHaveLength(1);
    expect(
      ofKind(after, "tools.call.rejected").map((x) => [
        (x.payload as { rejection: string }).rejection,
        (x.payload as { errors: { expected: string }[] }).errors[0]?.expected,
      ]),
    ).toEqual([
      ["unknown_tool", "tool"],
      ["invalid_arguments", "not_admitted"],
    ]);
    expect(again.filter((x) => x.command.argv[0] === SH)).toEqual([]);
    expect(onDisk).toBe(tree);
    // That process began a copy, so its close after the ended exit empties the run's mount root.
    expect(readdirSync(mountRootOf(s.w.home, run))).toEqual([]);
    expect(leakedIn(next.k, events, KEY)).toEqual(NONE);
  });
});
