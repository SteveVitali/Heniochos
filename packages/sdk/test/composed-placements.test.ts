import "./no-network.js";
// T94n.8a AC4 (deliverable 4; REQ-SEC-521; ADR-297 decision 10; T94e's deliverable 9): the composed
// REQ-SEC-521 check, over the real SQLite store, T94a's sidecar and the fixture backend, in two composed
// runs and an eval verifier's:
// - a brokered run whose `exec` placement runs a `shell` command, with an MCP server whose bound preset
//   holds a binding over its placement (the backend states its broker hop) and a test command declaring
//   `oracleFiles`, so the oracle's placement is admitted after the server's; the model's placement is
//   the broker's;
// - an engine run whose admitted skill is mounted, its script and a `shell` command dispatched, with the
//   same test command;
// - an eval verifier's run, its probed profile as T94n.5's case reads it.
// Then each `AUTHORITY_PLACEMENTS` row's component is found in its row's process; no command request or
// server start holds the sidecar's channel, a custody or keystore root, the store's file or a fake key;
// a command carries placeholders only for its own placement's bound routes; and every probed profile
// denies the sidecar's reported roots. Two committed mutant providers fail the check. `sdk` gains no
// checking code. Fake credentials only; every root is temporary; the server's child is this file's own.
import { spawnSync } from "node:child_process";
import { custodyDenials } from "@heniochos/authority";
import type { EventEnvelope } from "@heniochos/contracts";
import type { ProtectedRoot, SandboxProfile } from "@heniochos/contracts/authority";
import { AUTHORITY_PLACEMENTS } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { VERIFIER_PLACEMENT } from "../src/defaults/eval-scorer.js";
import { startAsking } from "./approval-support.js";
import {
  STUB_ROUTE,
  TOOL_KEY,
  brokerWorld,
  credentialsOf,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import {
  type Backend,
  CHECK,
  type Composed,
  KEY,
  PLACEMENT,
  ROUTE_PATH,
  backend,
  eventsOf,
  exchange,
  ofKind,
} from "./composed-support.js";
import { recordsOf, runOf, terminalOf } from "./engine-support.js";
import { evalWorld } from "./eval-support.js";
import { childExec, interactive, server } from "./mcp-support.js";
import {
  SELECTION,
  SH,
  commandGrant,
  createGrant,
  invocation,
  mountRootOf,
  scriptCall,
  scripted,
  send,
  skillEngine,
  stepped,
} from "./skill-support.js";
import { FILES, ORACLE, strongConfig } from "./strong-support.js";
import { FIELDS } from "./support.js";

/** The stub preset's port: its route is bound, and no request is made to it. */
const PORT = 9;
const SHELL = { tool: "shell", id: "toolu_3", input: { argv: [CHECK] } };
type Profile = SandboxProfile & { readonly placement?: string };
type Box = {
  readonly command?: { readonly argv?: readonly string[] };
  readonly request?: { readonly cwd?: string; readonly environment?: object };
};
const ps = (field: string, pid: number) =>
  spawnSync("/bin/ps", ["-o", `${field}=`, "-p", String(pid)], { encoding: "utf8" }).stdout.trim();
const partOf = (e: EventEnvelope) => (e as { producer?: { part?: string } }).producer?.part;
const routesOf = (request: unknown) => Object.keys(credentialsOf(request)?.routes ?? {});

/** The sidecar's custody report over `k`, and what no box may hold, by label. */
async function custodyOf(k: Composed) {
  const port = k.c.keystore();
  const read = port.ok ? await port.value.custody() : undefined;
  const report = read && "roots" in read ? read : undefined;
  const roots: readonly ProtectedRoot[] = report?.roots ?? [];
  const forbidden: Record<string, string> = {
    channel: "NODE_CHANNEL_FD",
    serialization: "NODE_CHANNEL_SERIALIZATION_MODE",
    ...Object.fromEntries(roots.map((r) => [`${r.purpose} root`, r.root])),
    store: `${k.w.home}/.heniochos/data/ledger.db`,
    key: KEY,
    "tool key": TOOL_KEY,
  };
  return { report, roots, forbidden };
}
/** What a box holds that no box may (its argv, cwd, environment and credentials), by label only. */
const boxFailures = (boxes: readonly Box[], forbidden: Record<string, string>) =>
  boxes.flatMap((b, i) => {
    const { argv } = b.command ?? {};
    const text = JSON.stringify([
      argv,
      b.request?.cwd,
      b.request?.environment,
      credentialsOf(b.request),
    ]);
    return Object.entries(forbidden)
      .filter(([, v]) => text.includes(v))
      .map(([label]) => `box ${String(i)} holds the ${label}`);
  });
/** Each probed profile's missing custody denial over `roots`. */
const profileFailures = (profiles: readonly unknown[], roots: readonly ProtectedRoot[]) =>
  (profiles as Profile[]).flatMap((p) =>
    custodyDenials(p, roots).map((r) => `${String(p.placement)}: ${r.reason}`),
  );

/**
 * The brokered run `n`: a `shell` command, the stub server with its preset bound, and the test command
 * declaring `oracleFiles`; `wrap` is a mutant provider.
 */
async function placed(label: string, n: number, wrap?: (b: Backend, k: Composed) => Backend) {
  const { k, time } = await brokerWorld(label);
  const stand = childExec();
  const seen: Box[] = [];
  const root = `${k.w.root}/workspace`;
  const r = await startAsking(k, n, [[{ ...SHELL, id: "toolu_1" }]], {
    time,
    host: { programs: [process.execPath], grants: stubGrants(PORT) },
    backend: { brokerHop: true, files: FILES, seen },
    wrap: (b) => interactive(wrap ? wrap(b, k) : b, stand).b,
    edit: (request, deps) => [
      {
        ...request,
        mcp: { servers: [server("stub", root)], presets: { stub: [stubPreset(PORT)] } },
        verification: { config: strongConfig(root), task: FIELDS },
      },
      deps,
    ],
  });
  const exit = await r.exit();
  const events = await eventsOf(k, r.run);
  return { k, r, stand, seen, exit, events, ...(await custodyOf(k)) };
}
type Placed = Awaited<ReturnType<typeof placed>>;
/** Each row whose component is not found in its row's process, and a model placement admitted to a sandbox. */
function rowFailures(p: Placed): string[] {
  const pid = p.k.brokers.at(-1)?.pid ?? 0;
  const args = ps("args", pid);
  const sidecar =
    args.startsWith(process.execPath) &&
    args.includes("sidecar") &&
    Number(ps("ppid", pid)) === process.pid &&
    ![pid, process.pid].some((x) => /sandbox-exec|bwrap|sandbox-linux/u.test(ps("args", x))) &&
    p.report?.placement === "sidecar";
  // The orchestrator's rows: their records committed to this process's composition's store.
  const by = (kind: string, part: string) =>
    ofKind(p.events, kind).length > 0 && ofKind(p.events, kind).every((e) => partOf(e) === part);
  const found: Record<string, boolean> = {
    "decision-point": by("authority.decision.recorded", "authority"),
    ledger: by("ledger.run.created", "ledger"),
    "budget-guard": by("budget.usage.consumed", "budget"),
    broker: sidecar,
    keystore: sidecar,
    // None at C0: the run records no spawn.
    spawner: !p.events.some((e) => e.kind.includes("spawn")),
  };
  return [
    ...AUTHORITY_PLACEMENTS.filter((row) => found[row.component] !== true).map(
      (row) => `${row.component} is not found in the ${row.process}`,
    ),
    ...(p.r.b.probed as Profile[])
      .filter((x) => x.placement?.startsWith("model-"))
      .map(() => "the model's placement is admitted to a sandbox"),
  ];
}
/** The whole check over a brokered run. */
const failures = (p: Placed) => [
  ...rowFailures(p),
  ...boxFailures([...p.seen, ...p.stand.starts], p.forbidden),
  ...profileFailures(p.r.b.probed, p.roots),
];

describe("the composed REQ-SEC-521 check (T94n.8a AC4)", () => {
  it("finds every row in its process, no ambient authority in a box, and every profile denying the custody roots", async () => {
    const p = await placed("placed", 91);
    expect(p.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    // The placements: the run's own, the server's and then the oracle's, each probed, and no model's.
    const placements = [...new Set((p.r.b.probed as Profile[]).map((x) => x.placement))];
    expect(placements[0]).toBe(PLACEMENT);
    expect(placements.at(-1)).toBe(ORACLE);
    expect(placements).toHaveLength(3);
    expect([p.seen.length > 1, p.stand.starts.length, p.roots.length]).toEqual([true, 1, 2]);
    // The server's profile is networked by its bound preset, through the broker's listener only.
    const { port } = p.k.brokers.at(-1)?.endpoint as { readonly port: number };
    const server = (p.r.b.probed as Profile[]).find((x) => x.placement === placements[1]);
    expect(server?.net).toEqual({
      mode: "broker",
      endpoints: [{ kind: "loopback", host: "127.0.0.1", port }],
    });
    expect(failures(p)).toEqual([]);
    // Placeholders only for a placement's own bound routes: the server's preset; no command's.
    expect(p.seen.map((b) => routesOf(b.request))).toEqual(p.seen.map(() => []));
    expect(p.stand.starts.map((s) => routesOf(s.request))).toEqual([[STUB_ROUTE]]);
  });

  it("holds over a skill's mount and script and the oracle, each profile with the mount root read-only", async () => {
    const s = await skillEngine("placed-mount", scripted("fmt"), {
      host: (w) => ({ grants: [createGrant(w.home), commandGrant(w.home)] }),
    });
    const { e } = s;
    const seen: Box[] = [];
    e.backend = backend({
      files: FILES,
      seen,
      programs: { [SH]: async (_o, _r, echo) => echo?.("checked") },
    });
    const root = `${s.w.root}/workspace`;
    e.request = {
      skills: SELECTION,
      verification: { config: strongConfig(root), task: FIELDS },
    } as typeof e.request;
    e.k.script([
      exchange(ROUTE_PATH, [scriptCall("toolu_1") as never]),
      exchange(ROUTE_PATH, [scriptCall("toolu_2") as never]),
      exchange(ROUTE_PATH, [SHELL]),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", {
      operationId: "op-placed",
      definition: { tag: "coding" },
    });
    stepped(e.k, {
      1: async () =>
        void (await send(
          e,
          s.sender.client,
          runOf(await started),
          "op-invoke",
          invocation("fmt", s.sender.session),
        )),
    });
    const run = runOf(await started);
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const events = await recordsOf(e.k, run);
    const tools = ofKind(events, "effects.effect.intended").map(
      (x) => (x.payload as { tool?: { id?: string } }).tool?.id,
    );
    expect(tools).toEqual(expect.arrayContaining(["skill.script", "shell"]));
    const { roots, forbidden } = await custodyOf(e.k);
    const mount = mountRootOf(s.w.home, run);
    const profiles = e.backend.probed as Profile[];
    for (const placement of [PLACEMENT, ORACLE]) {
      const own = profiles.filter((x) => x.placement === placement);
      expect(own.length, placement).toBeGreaterThan(0);
      for (const x of own) {
        expect(x.fs?.read?.allow).toContainEqual({ path: mount, match: "subtree" });
        expect(x.fs?.write?.deny).toContainEqual({ path: mount, match: "subtree" });
      }
    }
    expect([...boxFailures(seen, forbidden), ...profileFailures(profiles, roots)]).toEqual([]);
    // No command carries a placeholder: no placement here binds a route.
    expect(seen.map((b) => routesOf(b.request))).toEqual(seen.map(() => []));
  });

  it("holds over an eval verifier's probed profile", async () => {
    const v = await evalWorld("placed-verifier");
    expect((await v.k.c.eval(v.request())).ok).toBe(true);
    const verifiers = (v.b.probed as Profile[]).filter((x) => x.placement === VERIFIER_PLACEMENT);
    const { roots } = await custodyOf(v.k);
    expect([verifiers.length > 0, roots.length]).toEqual([true, 2]);
    expect(profileFailures(verifiers, roots)).toEqual([]);
  });

  it("fails on a mutant provider that hands the exec placement's request the sidecar's channel", async () => {
    const channelled = (b: Backend): Backend => {
      type Handle = { exec: (c: unknown, q: Box["request"], o?: unknown) => Promise<unknown> };
      const setup = b.provider.setup.bind(b.provider) as unknown as (r: unknown) => Promise<Handle>;
      const handed = async (r: { placement: string }) => {
        const h = await setup(r);
        const env = (q: Box["request"]) => ({ ...q?.environment, NODE_CHANNEL_FD: "3" });
        return r.placement !== PLACEMENT
          ? h
          : {
              ...h,
              exec: (c: unknown, q: Box["request"], o?: unknown) =>
                h.exec(c, { ...q, environment: env(q) }, o),
            };
      };
      return { ...b, provider: { ...b.provider, setup: handed } as never };
    };
    const p = await placed("placed-channel", 92, channelled);
    expect(failures(p)).toEqual(expect.arrayContaining(["box 0 holds the channel"]));
  });

  it("fails on a mutant provider whose admitted profile drops the keystore root's deny", async () => {
    const unkept = (b: Backend, k: Composed): Backend => {
      const keys = `${k.w.home}/.heniochos/keys`;
      const drop = (rules?: readonly { path: string }[]) => rules?.filter((x) => x.path !== keys);
      const probe = b.provider.probe.bind(b.provider) as (p: Profile) => Promise<unknown>;
      const dropped = (p: Profile) =>
        probe({
          ...p,
          fs: {
            ...p.fs,
            read: { ...p.fs?.read, deny: drop(p.fs?.read?.deny) },
            ...(p.fs?.write ? { write: { ...p.fs.write, deny: drop(p.fs.write.deny) } } : {}),
          },
        } as unknown as Profile);
      return { ...b, provider: { ...b.provider, probe: dropped } as never };
    };
    const p = await placed("placed-unkept", 93, unkept);
    expect(failures(p)).toEqual(
      expect.arrayContaining([
        `${PLACEMENT}: the profile does not deny reads of the keystore root`,
      ]),
    );
  });
});
