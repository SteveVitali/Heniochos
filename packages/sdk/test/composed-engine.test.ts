import "./no-network.js";
// T94h's composed engine (ADR-311): the engine's four seams bound at the engine role's start, with no
// engine input and no stand-in seam but T94n's receipt journal (AC1); `launch` behind the gate's `admit`
// and the one-live-run rule, recording the stored definition's digest on the plan binding (AC2); the
// definitions store across a restart (AC3). Each run is the composed coding run over the fixture backend
// and T94e's scripted exchanges, on the scope's SQLite store under a per-test temporary root.
import { readFileSync, readdirSync } from "node:fs";
import { digest } from "@heniochos/contracts";
import { ENGINE_METHODS } from "@heniochos/contracts/engine";
import { compileDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type Answer,
  CODING,
  LATER,
  engineWorld,
  hangingShell,
  hold,
  recordsOf,
  runOf,
  runsOf,
  terminalOf,
} from "./engine-support.js";
import { children, until } from "./live-support.js";

const SRC = new URL("../src/defaults/", import.meta.url);
/** A refused mutation's code, or an error's. */
const codeOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ??
  (a.error?.data as { code?: string } | undefined)?.code ??
  a.error?.code;
const CODING_DIGEST = (() => {
  const d = digest(CODING);
  if (!d.ok) {
    throw new Error("the coding definition has no digest");
  }
  return d.value;
})();
const start = (operationId: string, definition: object = { tag: "coding" }) => ({
  operationId,
  definition,
});

describe("the engine's seams, bound at the engine role's start (AC1)", () => {
  it("serves every C0 method after start, over no engine input and no stand-in seam", async () => {
    const e = await engineWorld("seams");
    const found = await e.call("server/discover", {});
    expect(found.result?.methods).toEqual(ENGINE_METHODS.map((m) => m.name));
    expect((await e.call("session/hello", {})).result?.protocol).toMatchObject({
      id: "heniochos/engine@1",
    });
    // `c0Methods` refuses a set with a C0 method unserved, so a started engine serves each one.
    const listed = await e.call("runs/list", {});
    expect(listed.result).toEqual({ runs: [] });
    // The composition binds every seam itself: no source names T77's or T94b's stand-ins.
    const sources = readdirSync(SRC)
      .filter((f) => f.endsWith(".ts"))
      .map((f) => readFileSync(new URL(f, SRC), "utf8"))
      .join("\n");
    for (const name of [
      "engineSeams",
      "standInJournal",
      "sessionAuthority",
      "stand-in authority",
    ]) {
      expect(sources).not.toContain(name);
    }
    expect(readFileSync(new URL("live.ts", SRC), "utf8")).not.toMatch(
      /readonly engine: EngineDeps/u,
    );
  });

  it("drains a driven composed run host_shutdown, reports it suspended, and stops custody last", async () => {
    const e = await engineWorld("drain");
    const hung = hangingShell(e);
    const run = runOf(await e.call("runs/start", start("op-drain")));
    await hung.reached;
    expect(await e.k.c.drain(LATER)).toMatchObject({
      kind: "drained",
      completed: true,
      suspended: 1,
      stopped: ["engine", "store", "custody"],
    });
    expect(children()).toEqual([]);
    const again = await engineWorld("drain", { w: e.k.w });
    const suspended = (await recordsOf(again.k, run)).filter(
      (r) => r.kind === "ledger.run.suspended",
    );
    expect(suspended.map((r) => (r.payload as { driverStop?: string }).driverStop)).toEqual([
      "host_shutdown",
    ]);
  });
});

describe("launch (AC2)", () => {
  it("drives the stored coding definition's run to completed, answering after its header with the digest the plan binding records", async () => {
    const e = await engineWorld("launch");
    const a = await e.call("runs/start", start("op-launch"));
    expect(a.result?.class).toBe("success");
    const result = a.result?.receipt?.result as { run: unknown; header: { seq: number } };
    expect(result).toMatchObject({ definition: CODING_DIGEST });
    const run = runOf(a);
    const records = await recordsOf(e.k, run);
    const end = records.find((r) => r.seq === result.header.seq);
    expect(end?.kind).toBe("ledger.run.started");
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const bound = records.find((r) => r.kind === "compose.plan.bound")?.payload as {
      binding: { definitionDigest: string; planDigest: string };
    };
    expect(bound.binding.definitionDigest).toBe(CODING_DIGEST);
    // No plan digest moves: the stored document compiles to the definition's own plan digest.
    const compiled = compileDefinition(CODING, { implDigests: {} });
    expect(compiled.ok && compiled.value.planDigest).toBe(bound.binding.planDigest);
  });

  it("refuses with the gate's code and starts no run while custody is lost", async () => {
    const e = await engineWorld("custody");
    const [pid] = children();
    process.kill(pid as number, "SIGKILL");
    await until(() => e.k.c.status().state === "degraded");
    const a = await e.call("runs/start", start("op-lost"));
    expect(a.result?.class).toBe("refused-before-mutation");
    expect(codeOf(a)).toBe("custody_unavailable");
    // The gate's own refusal, before the run's broker or store is reached.
    expect((a.result as { refusal?: { path?: unknown } }).refusal?.path).toEqual(["gate"]);
    expect(await runsOf(e.k)).toEqual([]);
  });

  it("refuses a second start, and a resume of another run, while one composed run is driven, appending nothing", async () => {
    const e = await engineWorld("one-live");
    const first = runOf(await e.call("runs/start", start("op-first")));
    await terminalOf(e.k, first);
    const held = hold(e.k);
    const second = runOf(await e.call("runs/start", start("op-second")));
    await held.reached;
    const before = await runsOf(e.k);
    const third = await e.call("runs/start", start("op-third"));
    expect(codeOf(third)).toBe("run_limit_reached");
    const store = e.k.c.store();
    const head = store.ok ? await store.value.ledger.reader.head(first) : undefined;
    const resumed = await e.call("runs/resume", {
      operationId: "op-resume",
      run: first,
      expectedHead: head,
    });
    expect(codeOf(resumed)).toBe("run_limit_reached");
    expect(await runsOf(e.k)).toEqual(before);
    expect((await recordsOf(e.k, first)).length).toBe(head && "seq" in head ? head.seq : -1);
    held.release();
    expect((await terminalOf(e.k, second)).kind).toBe("ledger.run.completed");
  });
});

describe("the definitions store (AC3)", () => {
  it("resolves a tag to the digest the first engine recorded after a restart, and refuses an inline-started run's resume typed", async () => {
    const e = await engineWorld("definitions");
    const tagged = runOf(await e.call("runs/start", start("op-tag")));
    await terminalOf(e.k, tagged);
    const held = hold(e.k);
    const inline = runOf(
      // An inline document other than the shipped one: it is stored for this engine's life only.
      await e.call(
        "runs/start",
        start("op-inline", { inline: { ...structuredClone(CODING), debt: [] } }),
      ),
    );
    await held.reached;
    const drained = e.k.c.drain(LATER);
    held.release();
    await drained;
    const again = await engineWorld("definitions", { w: e.k.w });
    // The drained inline run, its model call in flight, is suspended `host_shutdown` (T94m.2): the
    // restart's sweep is refused it `definition_unavailable`, appending nothing, so its suspension stays
    // the run's head; a start meeting the sweep waits it out.
    let reply = await again.call("runs/start", start("op-again"));
    for (let n = 1; codeOf(reply) === "sweep_pending"; n++) {
      await new Promise((r) => setImmediate(r));
      reply = await again.call("runs/start", start(`op-again-${String(n)}`));
    }
    const last = (await recordsOf(again.k, inline)).at(-1);
    expect([last?.kind, (last?.payload as { driverStop?: string }).driverStop]).toEqual([
      "ledger.run.suspended",
      "host_shutdown",
    ]);
    const third = runOf(reply);
    const bound = (await recordsOf(again.k, third)).find((r) => r.kind === "compose.plan.bound");
    expect((bound?.payload as { binding: { definitionDigest: string } }).binding).toMatchObject({
      definitionDigest: CODING_DIGEST,
    });
    await terminalOf(again.k, third);
    // The inline definition lived for the first engine's life only: its run's resume is refused typed.
    const store = again.k.c.store();
    const head = store.ok ? await store.value.ledger.reader.head(inline) : undefined;
    const count = (await recordsOf(again.k, inline)).length;
    const refused = await again.call("runs/resume", {
      operationId: "op-inline-resume",
      run: inline,
      expectedHead: head,
    });
    expect(codeOf(refused)).toBe("definition_unavailable");
    expect((await recordsOf(again.k, inline)).length).toBe(count);
  });
});
