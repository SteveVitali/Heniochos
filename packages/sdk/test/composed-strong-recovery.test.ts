import "./loopback.js";
// T94n.8 AC3 (ADR-359; ADR-318; ADR-335), on the composed run over SQLite with the fixture backend:
// - **No mint.** Under a networked `exec` profile with the broker hop (T94j.1's form), a strong test
//   command's dispatch records no policy load, mint or revoke under its gate ordinal, its request carries
//   no credentials, and its dial of the run's broker is answered 407; without `oracleFiles` it still
//   loads, mints and revokes.
// - **No unchecked re-execution.** Crashed at the strong command's marker, after a `shell` command
//   dispatched with its probe recorded, a fresh composition's resume passes R21 with the oracle's
//   placement in its list, fences it beside the `exec` placement, and is refused `recovery_unsupported`
//   with nothing run, the lease released and the run open; `runs/cancel` settles the call `abandoned`
//   `run_ended`. Crashed instead at a later `write` call's marker, after a strong attempt refuted the
//   initial bad patch, it resumes, and its next strong attempt runs in the oracle's box, placed anew at
//   the taker's generation.
// Each crash point is found by kind and tool id. No case stops inside the kernel finding's window. Fake
// credentials only; the stub and the dials are loopback only.
import { type EventEnvelope, type RunRef, digest, unwrap } from "@heniochos/contracts";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import type { EventDraft } from "@heniochos/contracts/run";
import { TEST_COMMAND_TOOL, type TestCommandConfig } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { startRun } from "../src/defaults/composed-run.js";
import {
  CALLER,
  TOOL_KEY,
  TOOL_KEY_NAME,
  connectVia,
  credentialsOf,
  listenerOf,
  stub,
  stubGrants,
  stubPreset,
} from "./broker-support.js";
import {
  type Block,
  CHECK,
  KEY,
  PLACEMENT,
  ROUTE_PATH,
  backend,
  composed,
  depsOf,
  eventsOf,
  exchange,
  install,
  ofKind,
  requestOf,
  runScripted,
  seamsFor,
} from "./composed-support.js";
import { CODING, LATER, engineWorld, recordsOf } from "./engine-support.js";
import { crashedAt, markerOf, recordingFence, resumedBy, writersWith } from "./recovery-support.js";
import { CLEAN, scanKeys } from "./scan-support.js";
import {
  FILES,
  MINTS,
  ORACLE,
  intended,
  mintsOf,
  receipt,
  strongConfig,
} from "./strong-support.js";
import { FIELDS } from "./support.js";

const KINDS = CODING.plan.components.map((c) => c.declaration.kind);
const check: Block = { tool: "shell", id: "toolu_1", input: { argv: [CHECK] } };
/** A completed command's answer, as the fixture's exec gives it. */
type Completed = { completion: { exit: unknown; environment: { placement: string } } };
const effectOf = (e: EventEnvelope) => (e.scope as { effect?: number } | undefined)?.effect;
const placementsOf = (events: readonly EventEnvelope[], kind: string) =>
  ofKind(events, kind).map(
    (e) =>
      (e.payload as { placements?: unknown; placement?: unknown }).placements ??
      (e.payload as { placement?: unknown }).placement,
  );
/** The request's strong verification over its workspace. */
const verifying = (root: string, over: Partial<TestCommandConfig> = {}) => ({
  verification: { config: strongConfig(root, over), task: FIELDS },
});

describe("the oracle's command mints nothing (T94n.8 AC3)", () => {
  it("dispatches a strong command with no load, mint, revoke or credentials, its dial answered 407, while a plain one mints", async () => {
    const s = await stub();
    const legs = [];
    for (const [strong, n] of [
      [true, 51],
      [false, 52],
    ] as const) {
      const k = await composed(`strong-mint-${String(strong)}`, {
        env: { [TOOL_KEY_NAME]: TOOL_KEY },
      });
      install(k.w, KINDS);
      const presented: (PlacementCredentials | undefined)[] = [];
      const dials: number[] = [];
      const called = async (
        _o?: unknown,
        request?: unknown,
        echo?: (out: string) => Promise<unknown>,
      ) => {
        presented.push(credentialsOf(request));
        dials.push((await connectVia(listenerOf(k), "unknown", "127.0.0.1:9")).status);
        return echo?.(receipt(true));
      };
      const r = await runScripted(
        k,
        n,
        [[{ tool: "shell", id: "toolu_1", input: { argv: [CALLER] } }]],
        {
          host: { programs: [CALLER], grants: stubGrants(s.port) },
          backend: {
            brokerHop: true,
            files: FILES,
            programs: { [CALLER]: called, [CHECK]: called },
          },
          edit: (q, d) => {
            const root = `${k.w.root}/workspace`;
            const v = verifying(root);
            const { oracleFiles: _, ...plain } = v.verification.config;
            return [
              {
                ...q,
                placement: { ...q.placement, presets: [stubPreset(s.port)] },
                verification: { ...v.verification, config: strong ? v.verification.config : plain },
              },
              d,
            ];
          },
        },
      );
      const events = r.events ?? [];
      expect(r.exit?.outcome).toMatchObject({ verification: { status: "passed" } });
      legs.push({
        shell: mintsOf(events, intended(events, "shell")),
        command: mintsOf(events, intended(events, TEST_COMMAND_TOOL)),
        presented: presented.map((p) => p !== undefined),
        dials,
      });
      // AC6: neither fake key in a record, store file, key file or blob.
      expect(scanKeys(k.w.home, [KEY, TOOL_KEY])).toMatchObject(CLEAN);
    }
    expect(legs).toEqual([
      { shell: MINTS, command: [], presented: [true, false], dials: [407, 407] },
      { shell: MINTS, command: MINTS, presented: [true, true], dials: [407, 407] },
    ]);
  });
});

describe("no unchecked re-execution of a strong command (T94n.8 AC3)", () => {
  it("refuses the resume recovery_unsupported at the strong command's marker, its fence naming the oracle, nothing run", async () => {
    const s = await crashedAt("strong-unrebuilt", 53, [[check]], markerOf(TEST_COMMAND_TOOL), {
      backend: { files: FILES, fence: recordingFence },
      edit: (q, d) => [{ ...q, ...verifying(`${q.placement.workspace?.[0]}`) }, d],
    });
    const before = await eventsOf(s.k, s.request.run as RunRef);
    const n = intended(before, TEST_COMMAND_TOOL);
    expect(ofKind(before, "sandbox.probe.recorded").length).toBeGreaterThan(0);
    const commands = s.seen.length;

    const r = await resumedBy(s, []);
    expect(r.exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "recovery_unsupported" },
    });
    const since = r.events.slice(before.length);
    // The takeover's fence target names the oracle's placement beside the recorded `exec` one.
    expect(placementsOf(since, "sandbox.fence.applied")).toEqual([[PLACEMENT, ORACLE]]);
    // Nothing of the effect runs, and the run stays open, its lease released.
    expect(since.filter((e) => effectOf(e) === n)).toEqual([]);
    expect(s.seen.length).toBe(commands);
    expect(r.events.some((e) => /^ledger\.run\.(completed|failed|cancelled)$/u.test(e.kind))).toBe(
      false,
    );
    const next = await resumedBy(s, [], { after: r.k });
    expect(
      ofKind(next.events, "ledger.run.resumed").map(
        (e) => (e.payload as { reason?: string }).reason,
      ),
    ).toEqual(["released", "released"]);
  });

  it("closes the pending strong call abandoned run_ended through runs/cancel, with no command run", async () => {
    const first = await engineWorld("strong-cancel");
    const seen: unknown[] = [];
    const b = backend({ files: FILES, seen });
    const q = requestOf(first.k.w, 54, CODING);
    const strong = verifying(`${first.k.w.root}/workspace`);
    const at = markerOf(TEST_COMMAND_TOOL);
    let crashed = () => undefined as void;
    const down = new Promise<void>((resolve) => (crashed = resolve));
    let done = false;
    const crash = (g: readonly EventDraft[]) =>
      done || !at(g) ? "append" : ((done = true), "crash");
    first.k.script([exchange(ROUTE_PATH, [check]), exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const deps = writersWith(depsOf(first.k, seamsFor({ history: [] }), b), crash, crashed);
    const started = await startRun({ ...q, ...strong }, deps, {
      definitionDigest: unwrap(digest(CODING), "test"),
      channel: () => true,
    });
    expect(started.ok).toBe(true);
    await down;
    await first.k.c.drain(LATER);
    const commands = seen.length;
    const e = await engineWorld("strong-cancel", { w: first.k.w, backend: b, request: strong });
    const before = await recordsOf(e.k, q.run);
    const n = intended(before, TEST_COMMAND_TOOL);
    const cancelled = await e.call("runs/cancel", {
      operationId: "op-c",
      run: q.run,
      reason: "not needed",
    });
    expect(cancelled.result).toMatchObject({
      class: "success",
      receipt: { result: { terminal: "cancelled" } },
    });
    const after = (await recordsOf(e.k, q.run)).slice(before.length);
    expect(after.filter((x) => effectOf(x) === n).map((x) => [x.kind, x.payload])).toMatchObject([
      ["effects.effect.settled", { outcome: { kind: "abandoned", reason: "run_ended" } }],
    ]);
    expect(seen.length).toBe(commands);
  });

  it("resumes after a write's crash, its next strong attempt in the oracle's box placed anew at the taker's generation", async () => {
    // Each `CHECK` command's placement: the shell's, then the strong attempts', the first failing.
    const ran: string[] = [];
    const checked = async (
      _o?: unknown,
      _q?: unknown,
      echo?: (out: string) => Promise<unknown>,
    ) => {
      const passed = ran.length !== 1;
      const r = (await echo?.(receipt(passed))) as Completed;
      ran.push(r.completion.environment.placement);
      return passed
        ? r
        : { ...r, completion: { ...r.completion, exit: { kind: "code", code: 1 } } };
    };
    const write: Block = {
      tool: "write",
      id: "toolu_2",
      input: { path: "src/main.txt", content: "42\n" },
    };
    const s = await crashedAt(
      "strong-rewrite",
      55,
      [[check], [{ text: "Done" }], [write]],
      markerOf("write"),
      {
        backend: { files: FILES, programs: { [CHECK]: checked } },
        edit: (q, d) => [{ ...q, ...verifying(`${q.placement.workspace?.[0]}`) }, d],
      },
    );
    const before = await eventsOf(s.k, s.request.run as RunRef);
    const statuses = (events: readonly EventEnvelope[]) =>
      ofKind(events, "verify.requirement.verdict").map(
        (e) => (e.payload as { status: string }).status,
      );
    // The first strong attempt refuted the initial bad patch; the write's marker never committed.
    expect(statuses(before)).toEqual(["refuted"]);
    const n = intended(before, "write");
    const r = await resumedBy(s, []);
    expect(r.exit).toMatchObject({
      kind: "ended",
      outcome: { kind: "completed", verification: { status: "passed" } },
    });
    const since = r.events.slice(before.length);
    // The write re-executed, then the next strong attempt ran in the oracle's box, placed anew.
    expect(ofKind(since, "effects.effect.settled").map(effectOf)[0]).toBe(n);
    expect(statuses(since)).toEqual(["demonstrated"]);
    expect(ran).toEqual([PLACEMENT, ORACLE, ORACLE]);
    expect(placementsOf(since, "sandbox.session.created")).toContain(ORACLE);
    const taker = ofKind(since, "ledger.run.resumed").at(-1)?.payload as {
      holder: { instance: string };
      fence: number;
    };
    expect((s.seen.at(-1) as { request: { fence?: unknown } }).request.fence).toEqual({
      holder: taker.holder.instance,
      generation: taker.fence,
    });
  });
});
