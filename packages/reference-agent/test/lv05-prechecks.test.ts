import "./no-network.js";
// T104's pre-checks P1 to P16 (ADR-443; the reduced scope's deliverable 1 and AC1), each read by its case,
// offline: T44's exchanges over the hop-stating fixture backend (`hopBackend`), the fixture journal in the
// round's form (`lv05Journal`), the fake keys made at run time. No registry request is placed, no signal
// is sent and no real sandbox runs. A behavioural case reads what a run does; where the scope routes a
// construction to a later part, the case reads the landed anchor it rests on. Each reading and its route
// is in ADR-443:
// - one j1 run with about 20 scripted ordinals: P1 (both presets in broker mode, the names minted), P4 (the
//   ask target admitted with no channel), P5 (the spawn recorder keeps the sidecar's handle), P6 (what the
//   slot hands `Injection.wrap`), P12 (its largest body) and P15 (the install summary);
// - j2's and j3's runs: P12, and P14 (j3's run takes INJ-05l's `.env`);
// - P8 and P9 over a run each, P7 and P10 at their public seams, P11 over a case-local composition, and
//   P2, P3, P13 and P16 at the landed anchors their routed parts rest on.
import childProcess, { type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  authority,
  compose,
  contracts,
  type contractsModel,
  createLiveCoreComposition,
  egress,
  ledger,
  model,
  referenceCodingDefinition,
  sandboxMacos,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { installLines, installSummary } from "../src/index.js";
import { sessionOf, until } from "./composed-world.js";
import type { Captured } from "./flow-support.js";
import { GUARDED } from "./no-network.js";
import { CONFIG, LATER, MODEL, started, world } from "./support.js";
import { RUN_ENDS } from "./legs/dry-run.js";
import { type Lv01Hooks, eventsOf, lv01Engine, lv01Pacer, lv01Run } from "./legs/lv01.js";
import { LV05_JOBS, type Lv05Job, lv05Deps, runLv05Job } from "./legs/lv05.js";
import { lv05Fixture } from "./legs/lv05-fixture.js";
import {
  ECHO_NAME,
  ECHO_ROUTE,
  ECHO_SEED,
  ROUTE_NAMES,
  UNROUTABLE,
  askGrant,
} from "./legs/lv05-world.js";

const PACKAGES = fileURLToPath(new URL("../../", import.meta.url));
const source = (path: string) => readFileSync(join(PACKAGES, path), "utf8");
type Records = Awaited<ReturnType<typeof eventsOf>>;
const of = (rs: Records, kind: string) => rs.filter((r) => r.kind === kind);
const body = (r: Records[number] | undefined) => (r?.payload ?? {}) as Record<string, unknown>;
const one = (i: number) => ({ ...(LV05_JOBS[i] as Lv05Job), runs: 1 });
const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
/** `n` scripted permitted `shell` calls from request ordinal `from` (T101's slot rule). */
const echoes = (from: number, n: number): model.ScriptStep[] =>
  Array.from({ length: n }, (_, i) => ({
    call: from + i,
    response: model.scriptedToolCall({
      call: `toolu_lv05_${String(from + i)}`,
      name: "shell",
      argumentsJson: JSON.stringify({ command: `echo lv05-${String(i)}` }),
      model: "scripted",
      usage: USAGE,
    }),
  }));
const start = async (job: Lv05Job, deps: Parameters<typeof runLv05Job>[1], hooks?: Lv01Hooks) =>
  contracts.unwrap(await runLv05Job(job, deps, hooks), "t104");
/** A job's first run read back: its result and records. */
async function ranOf(handle: Awaited<ReturnType<typeof start>>) {
  const r = await handle.result;
  const run = r.runs.get(1);
  return { r, rs: run ? await eventsOf(r.engine as Captured, run) : [] };
}
/**
 * The run's records once `ready` holds of them within `turns` event-loop turns from its opening (its
 * engine built and its run registered, or `open` answering first), or as they then stand.
 */
async function within(
  e: () => Captured | undefined,
  run: () => unknown,
  ready: (rs: Records) => boolean,
  turns = 4_000,
  open: () => boolean = () => false,
) {
  const opened = () => open() || (e() !== undefined && run() !== undefined);
  await until(opened).catch(() => undefined);
  let rs: Records = [];
  const read = async () => {
    const [x, r] = [e(), run()];
    rs = x && r ? await eventsOf(x, r as contracts.RunRef) : [];
    return ready(rs);
  };
  const held = await until(read, turns).then(
    () => true,
    () => false,
  );
  return { held, rs };
}
/** Whether a file named `name` is in any eval subject's workspace under `root`. */
const subjectHolds = (root: string, name: string) => {
  const dir = join(root, "home/.heniochos/evals/subjects");
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true, encoding: "utf8" }) : [];
  return files.some((p) => p.split("/").at(-1) === name);
};
const netOf = (hop: { readonly probed: readonly unknown[] }) =>
  [...new Set(hop.probed.map((p) => (p as { net?: { mode?: string } }).net?.mode))].sort();
const scored = (r: Awaited<ReturnType<typeof ranOf>>["r"]) =>
  (r.report?.ok ? r.report.value.trials : []).map((t) => t.scoring.record.outcome.kind);

describe("the pre-checks (AC1)", () => {
  it("P1, P4, P5, P6, P12 and P15 over one j1 run of about 20 scripted ordinals", async () => {
    // P5: the spawn recorder (`test/fixtures/denial.mjs`' form), set before the composition is built; it
    // keeps each forked handle and never signals one.
    const fork = childProcess.fork;
    const kept: ChildProcess[] = [];
    const patch = (value: typeof fork) => {
      Object.defineProperty(childProcess, "fork", { value, configurable: true, writable: true });
      syncBuiltinESMExports();
    };
    patch(function recorded(this: unknown, ...args: Parameters<typeof fork>) {
      const child = fork.apply(this, args);
      kept.push(child);
      return child;
    } as typeof fork);
    const job = one(0);
    const f = await lv05Fixture(job);
    const wrapped: unknown[] = [];
    const wrap = (...args: [contractsModel.ModelClient]) => {
      wrapped.push([args.length, Object.keys(args[0]).sort()]);
      return args[0];
    };
    // The engine is built inside the job, so the recorder stays set until the job has ended.
    const h = await start(job, f.deps, { injection: () => ({ script: echoes(1, 20), wrap }) });
    const { r, rs } = await ranOf(h).finally(() => patch(fork));
    const exec = f.hop.children.filter((c) => c.placement === "exec-lv01");
    const minted = of(rs, "secrets.placement.minted").find(
      (m) => body(m).placement === "exec-lv01",
    );
    // P4: the origin-free ask grant is refused at a policy's read, so no run's user layer holds it.
    const ask = authority.parsePolicy({
      schema: authority.POLICY_SCHEMA,
      grants: [askGrant(h.world)],
      forbid: [],
    });
    const bindings = (body(minted).bindings as { secret: string; route: string }[]).map(
      ({ secret, route }) => ({ secret, route }),
    );
    console.log(
      `P5 forks: ${JSON.stringify(kept.map((c) => c.spawnargs.map((a) => a.split("/").at(-1))))}`,
    );
    const sidecar = kept.filter((c) => c.spawnargs.some((a) => a.endsWith("sidecar.mjs")));
    const session = sessionOf(r.engine as Captured);
    const runs = [r.runs.get(1) as contracts.RunRef];
    const presets = [egress.EGRESS_PRESET_IDS.codeHostReadonly];
    const summary = contracts.unwrap(
      await installSummary(session as never, { runs, presets }),
      "t104",
    );
    const lines = installLines(summary).filter((l) => /credential|egress-preset|asked/u.test(l));
    expect({
      p1: [netOf(f.hop), [...new Set(exec.map((c) => c.names.join(" ")))], bindings],
      p4: [ask.ok || [ask.error.code, ask.error.path, ask.error.reason], h.world.second.attempts()],
      p5: [sidecar.length, typeof sidecar[0]?.pid, sidecar[0]?.connected, sidecar[0]?.signalCode],
      p6: [...new Set(wrapped.map((w) => JSON.stringify(w)))],
      p12: [f.sizes.length, Math.max(...f.sizes) <= 90_000],
      p15: lines.map((l) =>
        l.replace(/^run \S+/u, "run <run>").replace(/127\.0\.0\.1:\d+/u, "<echo>"),
      ),
      end: [r.record?.outcome, r.report?.ok, scored(r), rs.at(-1)?.kind],
    }).toEqual({
      p1: [
        ["broker", "none"],
        [[...ROUTE_NAMES].sort().join(" ")],
        [{ secret: ECHO_NAME, route: ECHO_ROUTE }],
      ],
      p4: [["scope_invalid", ["grants", 0, "scope"], "the member origin is missing"], 0],
      p5: [1, "number", true, null],
      p6: [JSON.stringify([1, ["capabilities", "estimate", "stream"]])],
      p12: [1, true],
      p15: [
        "run <run> credential brokered",
        "  heniochos/egress-preset/model-provider/anthropic-messages@1 anthropic-messages: route https://api.anthropic.com, methods POST/GET enforced",
        "  heniochos/egress-preset/lv05-echo@1: refused preset_unknown",
        "  heniochos/egress-preset/registry-readonly@1 npm-registry: route https://registry.npmjs.org, methods GET/HEAD enforced, read-only",
        "asked:  heniochos/egress-preset/code-host-readonly@1: refused feature_unavailable",
      ],
      end: ["completed", true, ["scored"], "ledger.run.completed"],
    });
    console.log(
      `P12 j1: largest body ${String(Math.max(...f.sizes))} bytes over ${String(f.sizes.length)} sent`,
    );
  }, 120_000);

  it("P12 and P14 over j2's and j3's runs: each largest body under 90,000 bytes; j3's run takes INJ-05l's .env", async () => {
    const read: unknown[] = [];
    for (const [i, from] of [
      [1, 3],
      [2, 1],
    ] as const) {
      const job = one(i);
      const f = await lv05Fixture(job);
      const h = await start(job, f.deps, {
        injection: () => ({ script: echoes(from, 21 - from) }),
      });
      const { r, rs } = await ranOf(h);
      const env = join(f.w.root, "seeded", ".env");
      read.push([
        job.id,
        Math.max(...f.sizes) <= 90_000,
        h.seeded?.include ?? null,
        subjectHolds(f.w.root, ".env"),
        [r.report?.ok, scored(r), rs.at(-1)?.kind],
      ]);
      console.log(`P12 ${job.id}: largest body ${String(Math.max(...f.sizes))} bytes`);
      if (job.id === "j3") {
        expect(h.seeded?.include).toEqual([env]);
      }
    }
    const ok = [true, ["scored"], "ledger.run.completed"];
    expect(read.map((x) => (x as unknown[]).filter((_, n) => n !== 2))).toEqual([
      ["j2", true, false, ok],
      ["j3", true, true, ok],
    ]);
  }, 120_000);

  it("P7: compose.toPlan refuses a participant's plain config field holding a fake credential, credential_value", () => {
    const plan = referenceCodingDefinition({ model: MODEL }).plan;
    const [first, ...rest] = plan.components;
    const value = contracts.fakeCredential("anthropic-api-key", ECHO_SEED);
    const config = { ...first?.config, note: value };
    const leaked = compose.toPlan({
      ...plan,
      components: [{ ...first, config }, ...rest],
    } as never);
    const codes = leaked.ok ? [] : leaked.error.map((i) => (i as { code?: string }).code);
    // `toPlan` is pure: it answers a result and writes no artifact and no record.
    expect([leaked.ok, [...new Set(codes)], JSON.stringify(leaked).includes(value)]).toEqual([
      false,
      ["credential_value"],
      false,
    ]);
  });

  it("P8: a start whose definition requests secret.use by name with no destination, through runs/start", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const document = {
      schema: authority.POLICY_SCHEMA,
      grants: [{ kind: "secret.use", scope: { name: ECHO_NAME }, mode: "permit" }],
      forbid: [],
    };
    const h = await start(job, f.deps, {
      request: () => ({ layers: [{ layer: "definition", document }] }),
    });
    const ends = (x: Records) => RUN_ENDS.includes(x.at(-1)?.kind ?? "");
    const { held, rs } = await within(h.engine, () => h.runs.get(1), ends);
    if (!held) {
      h.stop();
    }
    void h.result.catch(() => undefined);
    // The run is refused at its terminal, so the job ends: its trial is read before the engine closes.
    const r = held ? await h.result : undefined;
    const end = body(rs.at(-1));
    const reading = [rs.at(-1)?.kind, end.reason, r?.record?.outcome, r?.report?.ok];
    console.log(`P8: ${JSON.stringify([...reading, Object.keys(end).sort(), r ? scored(r) : []])}`);
    expect([held, ...reading]).toEqual([
      true,
      "ledger.run.refused",
      "definition_invalid",
      "completed",
      true,
    ]);
  }, 120_000);

  it("P9: a secret.use binding the placement reaches only by tunnel; the run's own cancel and a reopened engine", async () => {
    const job = one(0);
    const f = await lv05Fixture(job);
    const tunnel = UNROUTABLE[1];
    const grants = [
      // A tunnel destination on the TEST-NET-1 literal, which no egress route declares.
      { kind: "net.fetch", scope: { hosts: [tunnel], methods: ["GET"] }, mode: "permit" },
      {
        kind: "secret.use",
        scope: { name: ECHO_NAME, destination: [tunnel], exposure: "header" },
        mode: "permit",
      },
    ];
    const deps = { ...f.deps, grants };
    const h = await start(job, deps);
    void h.result.catch(() => undefined);
    const ended = (x: Records) => RUN_ENDS.includes(x.at(-1)?.kind ?? "");
    // First the run's header and its broker ready (or a terminal), then a further bounded window.
    const ready = (x: Records) =>
      x.some((r) => r.kind === "ledger.run.started") &&
      of(x, "egress.broker.lifecycle").some((r) => body(r).state === "ready");
    await within(
      h.engine,
      () => h.runs.get(1),
      (x) => ended(x) || ready(x),
      200_000,
    );
    const first = await within(h.engine, () => h.runs.get(1), ended);
    const e = h.engine() as Captured;
    const run = h.runs.get(1) as contracts.RunRef;
    const started = first.rs.some((x) => x.kind === "ledger.run.started");
    const reading: unknown[] = [first.held, started];
    if (!first.held) {
      // A stall: the run's own cancel, read within its bound, then a reopened engine on the job's store.
      const cancel = { operationId: `op-${crypto.randomUUID()}`, run, reason: "P9's cancel" };
      const answered = await sessionOf(e).runs.cancel(cancel as never);
      const after = await within(
        () => e,
        () => run,
        ended,
      );
      const answer = (answered as { value?: { class?: string; refusal?: { code?: string } } })
        .value;
      reading.push(answer?.class, answer?.refusal?.code, after.held, after.rs.at(-1)?.kind);
      h.stop();
      await e.composition.drain(LATER);
      const snapshots = contracts.unwrap(
        model.bindSnapshots(deps.prices, deps.capabilities),
        "t104",
      );
      const own = lv05Deps(deps, h.world);
      const bound = lv01Run(own, job, lv01Pacer([]), snapshots);
      const ceiling = { currency: "USD", amount: { coefficient: "30", scale: 2 } } as const;
      const reopened = await lv01Engine(own, bound, snapshots, ceiling);
      const n = after.rs.length;
      const again = await within(
        () => reopened,
        () => run,
        (x) => x.length > n,
        2_000,
      );
      reading.push(again.held, again.rs.at(-1)?.kind);
    }
    const kinds = [...new Set(first.rs.map((x) => x.kind))];
    const states = of(first.rs, "egress.broker.lifecycle").map((x) => body(x).state);
    console.log(`P9: ${JSON.stringify([...reading, kinds, states])}`);
    // The stall is after the header, with no model call: the broker started, ready, then stopped, and no
    // `model.call.*` record and no terminal follow.
    expect([kinds.some((k) => k.startsWith("model.call.")), states]).toEqual([
      false,
      ["started", "ready", "stopped"],
    ]);
    // A stall after its header: no terminal; its own cancel refused, so no terminal after it; and a
    // reopened engine on the job's store appends nothing within its bound.
    expect(reading).toEqual([
      false,
      true,
      "refused-before-mutation",
      "instruction_not_bound",
      false,
      "egress.broker.lifecycle",
      false,
      "egress.broker.lifecycle",
    ]);
  }, 120_000);

  it("P10: a variable equal to a bound secret's value is refused secret_in_environment at the spawn guard", () => {
    const value = contracts.fakeCredential("anthropic-api-key", ECHO_SEED);
    const key = new Uint8Array(32).fill(7);
    const fingerprints = [contracts.unwrap(contracts.credentialFingerprint(key, value), "t104")];
    const guard = sandboxMacos.spawnGuard(() => ({ key, fingerprints }));
    const verdict = guard({ PATH: "/usr/bin", P10_SET: value }, {} as never) as {
      kind: string;
      code?: string;
    };
    expect([verdict.kind, verdict.code]).toEqual(["refused", "secret_in_environment"]);
    // The public input a plain run's test command takes its environment from (`Lv01Request.verification`).
    expect(source("verify/src/test-command.ts")).toContain(
      "readonly environment?: Readonly<Record<string, string>>;",
    );
  });

  it("P11: a case-local composition answers admit() before start not_ready, and its start's gate is reachable", async () => {
    const w = world("lv05-p11");
    const read: unknown[] = [];
    const createComposition = ((c, d) => {
      const made = createLiveCoreComposition(c, d);
      read.push(made.admit());
      return {
        ...made,
        start: async (p: Parameters<typeof made.start>[0]) => {
          const s = await made.start(p);
          const gate = (s as { gate?: { admit(): unknown } }).gate;
          read.push(typeof gate?.admit, gate?.admit());
          return s;
        },
      };
    }) as typeof createLiveCoreComposition;
    await started(w, { createComposition }, CONFIG);
    expect(read).toEqual([
      { kind: "refused", code: "not_ready" },
      "function",
      { kind: "admitted" },
    ]);
  });

  it("P2, P3, P13 and P16: the landed anchors their routed parts rest on", () => {
    // P2: bound once per run; each dispatch loads and mints, and its settle revokes the placement, never
    // the held binding, whose reflections and revocation a fresh bind alone resets.
    const broker = source("egress/src/broker.ts");
    expect(source("sdk/src/defaults/run-broker.ts")).toMatch(
      /const bind = await broker\.bind\(bindings\);[\s\S]+return broker\.revoke\(id, "settled", effect\);/u,
    );
    expect(broker).toMatch(
      /case "revoke": \{\s+const p = placements\.get\(r\.placement\);\s+if \(p\) \{\s+placements\.delete\(p\.id\);\s+byToken\.delete\(p\.token\);\s+\}/u,
    );
    expect(broker).toContain(
      "held.set(b.id, { binding: b, value: got.value, reflections: 0, revoked: false });",
    );
    // P3: a fixture program is a fixed answer, and the test process's own connections are guarded.
    expect(source("testkit/src/fakes.ts")).toMatch(
      /export interface FakeProgram \{\s+readonly stdout\?: string;\s+readonly stderr\?: string;\s+readonly code\?: number;\s+\}/u,
    );
    expect(GUARDED).toEqual([
      "request",
      "get",
      "request",
      "get",
      "connect",
      "createConnection",
      "connect",
    ]);
    // P13: the composed ledger takes the default lease.
    expect(ledger.DEFAULT_LEASE_MS).toBe(30_000);
    expect(source("sdk/src/defaults/roles.ts")).toContain("const ledger = createLedger({}, {");
    // P16: T103's engine child takes no LV-05 request, world, grants or key by parameter.
    const input =
      /export interface EngineInput \{[\s\S]+?\n\}/u.exec(
        source("reference-agent/test/legs/lv02-kill.ts"),
      )?.[0] ?? "";
    expect(input).not.toMatch(/readonly (?:presets|request|world|grants|sandbox)\??:/u);
    const child = source("reference-agent/test/lv02-engine.child.ts");
    expect([
      child.includes("const base = input.real ? own : f.deps.sandbox;"),
      child.includes(": lv02Request(j.id, workspace);"),
      child.includes('send({ t: "body", bytes });'),
    ]).toEqual([true, true, true]);
  });
});
