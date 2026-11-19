import "./no-network.js";
// T61 AC7 (SD-097; REQ-DX-154) at the fixture layer: the local process-group fence stops a fixture
// process group the backend started, from a second backend instance over the same state root (a
// takeover), and returns `StopEvidence` that T39's recovery accepts: read here field by field against
// `stopOf` (packages/effects/src/recovery.ts) and the gate's proof check (`fenceCompute` in packages/effects/src/gate.ts),
// with the proof read back from testkit's fake ledger. `effects` is not a graph edge of `sandbox`,
// so the two first meet on LV-02 (D-T39-1; T41's pattern). A child that leaves its group yields no
// confirmed stop. Every group a test starts is its own; teardown asserts each gone, killing it by its own
// group id if not.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { RunRef } from "@heniochos/contracts";
import { STOP_MECHANISMS } from "@heniochos/contracts/run";
import { FenceRegistry } from "@heniochos/sandbox/macos";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FENCE,
  PLACEMENT,
  RUN,
  type World,
  backend,
  dispose,
  outcome,
  placement,
  profileOf,
  request,
  world,
} from "./support.js";

let w: World;
const started: number[] = [];
const alive = (pgid: number) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};
beforeEach(() => {
  w = world();
});
afterEach(async () => {
  // A group the test left running on purpose (an escaped child) is killed here, by its own group id.
  const escaped = started.splice(0);
  for (const g of escaped.filter(alive)) {
    process.kill(-g, "SIGKILL");
  }
  const recorded = (new FenceRegistry(join(w.roots.state, "fence")).read(RUN) ?? []).flatMap((x) =>
    x.pgid ? [x.pgid] : [],
  );
  const left = recorded.filter(alive);
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  await vi.waitFor(() => expect(escaped.filter(alive)).toEqual([]), {
    timeout: 10_000,
    interval: 20,
  });
  dispose(w);
  expect(left).toEqual([]);
});
const target = (ms = 30_000) => ({
  run: RUN,
  placements: [PLACEMENT],
  deadline: new Date(Date.now() + ms).toISOString(),
});
const registry = () => new FenceRegistry(join(w.roots.state, "fence"));
const runningGroup = async () => {
  await vi.waitFor(
    () =>
      expect(
        registry()
          .read(RUN)
          ?.some((x) => x.pgid !== undefined && !x.exited),
      ).toBe(true),
    { timeout: 30_000, interval: 20 },
  );
  return (registry().read(RUN) ?? []).find((x) => x.pgid !== undefined)?.pgid as number;
};

describe("the local process-group fence (AC7)", () => {
  it("stops a fixture process group from a takeover and returns stop evidence T39's recovery accepts", async () => {
    const h = await placement(backend(w).backend, profileOf(w));
    const running = h.exec(
      { kind: "shell", script: "/bin/sleep 60 & /bin/sleep 60; wait" },
      request(),
    );
    const pgid = await runningGroup();
    expect(alive(pgid)).toBe(true);
    const takeover = backend(w);
    const result = await takeover.backend.fence.stop(FENCE, target());
    expect(result.kind).toBe("confirmed");
    if (result.kind !== "confirmed") {
      return;
    }
    const ev = result.evidence;
    // stopOf's reading: a stop mechanism, proof, no residual holder, no key holder, the previous generation on a target placement.
    expect(STOP_MECHANISMS).toContain(ev.mechanism);
    expect(ev.proof.length).toBeGreaterThan(0);
    expect(ev.residual).toEqual([]);
    expect(ev.keyHolders).toEqual([]);
    expect(ev.subject).toEqual({
      holder: FENCE.holder,
      generation: FENCE.generation,
      placement: PLACEMENT,
    });
    // The gate's reading: each proof is a committed record of the run's own stream.
    for (const p of ev.proof) {
      expect(p.stream).toEqual({ kind: "run", ref: RUN });
      expect(
        (await takeover.ledger.get({ run: RUN as RunRef, seq: p.seq, hash: p.hash }))?.hash,
      ).toBe(p.hash);
    }
    expect(takeover.bodies).toEqual([
      {
        previous: FENCE,
        placements: [PLACEMENT],
        method: "process-group",
        stopped: 1,
        unaccounted: 0,
        confirmed: true,
        ms: expect.any(Number) as unknown,
      },
    ]);
    expect(alive(pgid)).toBe(false);
    const o = await outcome(await running);
    expect(o.code).toBe("signal:SIGKILL");
  });

  it("yields no confirmed stop when a child leaves its group, naming the residual", async () => {
    const ready = join(w.ws, "forked.marker");
    const script = `/usr/bin/perl -e 'use POSIX; $| = 1; my $p = fork(); if ($p == 0) { POSIX::setsid(); sleep 60; exit 0 } print "$p\\n"; open(my $m, ">", "${ready}"); close($m); sleep 60'`;
    const h = await placement(backend(w).backend, profileOf(w));
    const running = h.exec({ kind: "shell", script }, request());
    await runningGroup();
    await vi.waitFor(() => expect(existsSync(ready)).toBe(true), { timeout: 30_000, interval: 20 });
    const takeover = backend(w);
    const result = await takeover.backend.fence.stop(FENCE, target());
    expect(result.kind).toBe("held");
    if (result.kind === "held") {
      expect(result.reasons.map((r) => r.code)).toContain("descendant_outside_group");
      expect(result.evidence.residual.length).toBeGreaterThan(0);
    }
    expect(takeover.bodies[0]).toMatchObject({ confirmed: false, stopped: 1 });
    // The escaped child still holds the output pipe; the command answers once its leader is gone (DRAIN_MS).
    const escaped = Number((await outcome(await running)).out.trim());
    expect(Number.isSafeInteger(escaped) && escaped > 1).toBe(true);
    started.push(escaped);
    expect(alive(escaped)).toBe(true);
  });

  it("holds a stop while an execution's start has no recorded group, and confirms one with nothing to stop", async () => {
    const empty = backend(w);
    expect((await empty.backend.fence.stop(FENCE, target())).kind).toBe("confirmed");
    expect(empty.bodies[0]).toMatchObject({ stopped: 0, unaccounted: 0, confirmed: true });
    registry().append(RUN, {
      e: "starting",
      id: "fixture-start",
      placement: PLACEMENT,
      holder: FENCE.holder,
      generation: FENCE.generation,
      at: Date.now(),
    });
    const held = await backend(w).backend.fence.stop(FENCE, target());
    expect(held.kind === "held" && held.reasons.map((r) => r.code)).toEqual(["start_unrecorded"]);
    // Another generation's execution is not this stop's.
    expect((await backend(w).backend.fence.stop({ ...FENCE, generation: 2 }, target())).kind).toBe(
      "confirmed",
    );
  });

  it("is unsupported when the stop cannot be recorded or the target is malformed", async () => {
    const b = backend(w, {}, { record: () => Promise.reject(new Error("store down")) }).backend;
    expect(await b.fence.stop(FENCE, target())).toMatchObject({
      kind: "unsupported",
      reason: { code: "stop_unrecorded" },
    });
    expect(
      await b.fence.stop(FENCE, { run: RUN, placements: [], deadline: "never" } as never),
    ).toMatchObject({ kind: "unsupported", reason: { code: "target_invalid" } });
  });

  it("kills a command's group at its timeout and on the caller's stop", async () => {
    const h = await placement(backend(w).backend, profileOf(w));
    expect(
      (
        await outcome(
          await h.exec({ kind: "argv", argv: ["/bin/sleep", "30"] }, request({ timeoutMs: 200 })),
        )
      ).code,
    ).toBe("killed:timeout");
    const ac = new AbortController();
    const stopped = h.exec({ kind: "argv", argv: ["/bin/sleep", "30"] }, request(), {
      signal: ac.signal,
    });
    ac.abort();
    expect((await outcome(await stopped)).code).toBe("killed:stop");
    for (const x of registry().read(RUN) ?? []) {
      expect(x.exited && x.pgid !== undefined && !alive(x.pgid)).toBe(true);
    }
  });
});
