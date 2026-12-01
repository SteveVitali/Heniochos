import "./no-network.js";
// T94f deliverable 3 (ruling 0 for T94f, point 6; ADR-307; REQ-POS-801, REQ-ARCH-209): a placement
// resumed at a taker's later holder generation is re-stored at it, so its commands run, and are
// registered for the fence, under the taker's generation, while a command at the superseded one is
// refused `stale_fence` with no process. A resume at an earlier generation than the stored one is
// refused `stale_fence`. Real `/usr/bin/sandbox-exec`, in the suite's pattern: every group a test
// starts is its own, and teardown asserts each gone, killing it by its own group id if not.
import { join } from "node:path";
import type { HolderGeneration } from "@heniochos/contracts/compute";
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
const alive = (pgid: number) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};
const rows = () => new FenceRegistry(join(w.roots.state, "fence")).read(RUN) ?? [];
beforeEach(() => {
  w = world();
});
afterEach(async () => {
  const left = rows()
    .flatMap((x) => (x.pgid ? [x.pgid] : []))
    .filter(alive);
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  await vi.waitFor(() => expect(left.filter(alive)).toEqual([]), { timeout: 10_000, interval: 20 });
  dispose(w);
});

const TAKER = { holder: "holder-2", generation: 2 } as HolderGeneration;
async function stored() {
  await placement(backend(w).backend, profileOf(w));
  const refs = [];
  for await (const ref of backend(w).backend.list({ run: RUN })) {
    refs.push(ref);
  }
  expect(refs).toHaveLength(1);
  return refs[0] as NonNullable<(typeof refs)[number]>;
}

describe("the macOS backend's resume at the taker's generation (deliverable 3)", () => {
  it("re-stores the placement at a later generation: its commands run and register under it, and the superseded one is refused with no process", async () => {
    const ref = await stored();
    const h = await backend(w).backend.resume({ ...ref, fence: TAKER });
    if ("kind" in h) {
      throw new Error(h.code);
    }
    const before = rows().length;
    expect(
      (
        await outcome(
          await h.exec({ kind: "argv", argv: ["/bin/echo", "x"] }, request({ fence: FENCE })),
        )
      ).code,
    ).toBe("stale_fence");
    expect(rows()).toHaveLength(before);
    const ran = await outcome(
      await h.exec({ kind: "argv", argv: ["/bin/echo", "taker"] }, request({ fence: TAKER })),
    );
    expect([ran.code, ran.out]).toEqual([0, "taker\n"]);
    expect(rows().at(-1)).toMatchObject({ holder: TAKER.holder, generation: TAKER.generation });
    // A later process reads the re-stored placement: it lists at the taker's generation.
    const listed = [];
    for await (const r of backend(w).backend.list({ run: RUN })) {
      listed.push(r);
    }
    expect(listed.map((r) => r.fence)).toEqual([TAKER]);
  });

  it("refuses a resume at an earlier generation than the stored one stale_fence", async () => {
    const ref = await stored();
    const taken = await backend(w).backend.resume({ ...ref, fence: TAKER });
    expect("kind" in taken ? taken.code : "resumed").toBe("resumed");
    const stale = await backend(w).backend.resume({ ...ref, fence: FENCE });
    expect("kind" in stale ? stale.code : "resumed").toBe("stale_fence");
    expect(PLACEMENT).toBe(ref.placement);
  });
});
