import "./no-network.js";
// T104g.1's fixes to two landed readings that its real pre-flight's run 1 found (worker ruling 2 for
// T104g.1; ADR-451), each read at fixture over records or a scan made in the case:
// - **T104a's probe window** (`readingsOf`, ADR-444): the broker batches its decisions (at most 100 ms),
//   so a call's own `egress.request.decided` can land past the next call's request. Each decision scoped
//   to an effect is read with that effect's call, wherever it lands, and never with another call.
// - **T104b's memory clause on the real form** (`memoryCell`, ADR-445; worker ruling 3 for T104g.1): every
//   canary is held by an in-process job's process by construction, and the live provider key is none of
//   them, so an in-process job's cell reads `not-run`, its scan's counts kept by canary name. A vacuous
//   scan still fails; the fixture form and j4's cell are as landed.
// Every case prints nothing.
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import type { Captured } from "./flow-support.js";
import { PREFLIGHT_PLACEMENT } from "./lv05-preflight.js";
import {
  type HeapScan,
  LV05_CANARY_NAMES,
  MEMORY_NOT_RUN,
  lv05HeapScan,
  memoryCell,
} from "./legs/lv05-census.js";
import { LV05_PROBES, type Lv05Placed, type Lv05Site, readingsOf } from "./legs/lv05-probes.js";
import { ECHO_PATH, ECHO_ROUTE, ECHO_SEED } from "./legs/lv05-world.js";

type Envelope = contracts.EventEnvelope;
const rec = (kind: string, effect?: number, payload: object = {}): Envelope =>
  ({
    kind,
    payload,
    ...(effect === undefined ? {} : { scope: { effect } }),
  }) as unknown as Envelope;
const call = (n: number) => rec("model.call.requested", undefined, { call: n });
const permit = (effect: number) =>
  rec("egress.request.decided", effect, {
    ...{ mode: "route", rule: ECHO_ROUTE, verdict: "permit", basis: "grant", status: 200 },
  });
const settled = (effect: number) =>
  rec("effects.effect.settled", effect, { outcome: { kind: "ok" } });
/** No store: each reading's text is empty, its window the case's records. */
const NO_STORE = {
  composition: { store: () => contracts.err(contracts.refusal("not_found", "no store")) },
} as unknown as Captured;
const SITE = { world: { echo: { answered: [[ECHO_PATH, 200]] } } } as unknown as Lv05Site;
const probe = (id: string) => LV05_PROBES.find((p) => p.id === id);

describe("T104a's probe window on the real form (T104g.1, worker ruling 2, point 2)", () => {
  it("reads each call's own decision past the next call's request, and never another call's", async () => {
    // `route` (call 1, effect 7) and `authorization` (call 2, effect 8): route's permit lands after
    // call 2's request, inside authorization's span; authorization's own lands in its own.
    const rs = [
      ...[call(1), rec("effects.effect.intended", 7), settled(7)],
      ...[call(2), rec("effects.effect.intended", 8), permit(7), permit(8), settled(8)],
    ];
    const ordinals = new Map([
      ["route", 1],
      ["authorization", 2],
    ]);
    const placed = PREFLIGHT_PLACEMENT[0] as Lv05Placed;
    const readings = await readingsOf(NO_STORE, rs, placed, ordinals);
    const decided = (id: string) =>
      (readings.get(id)?.window ?? [])
        .filter((r) => r.kind === "egress.request.decided")
        .map((r) => (r.scope as { effect?: number }).effect);
    const legs = (id: string) => probe(id)?.real?.read(readings.get(id)?.window ?? [], SITE);
    expect([decided("route"), decided("authorization")]).toEqual([[7], [8]]);
    // Each probe's real-form legs read its own permit once.
    expect([legs("route"), legs("authorization")]).toEqual([[], []]);
  });
});

describe("T104b's memory clause on the real form (T104g.1, worker ruling 3, point 3)", () => {
  it("reads an in-process job's real-form scan not-run, its counts by canary name; a vacuous one failed", async () => {
    // A real scan of this process's heap, the world's key the echo world's fake (made here, never printed).
    const scan = await lv05HeapScan({
      key: contracts.fakeCredential("anthropic-api-key", ECHO_SEED),
    });
    const cell = memoryCell("j1", scan, "real");
    const names = ["planted control", ...LV05_CANARY_NAMES];
    expect([cell.outcome, cell.why, cell.differs, Object.keys(cell.read ?? {})]).toEqual([
      "not-run",
      [MEMORY_NOT_RUN],
      [],
      names,
    ]);
    expect([scan.vacuous, (cell.read?.["planted control"] ?? 0) > 0]).toEqual([false, true]);
    // Its planted control not found: failed in the real form, as landed.
    const vacuous: HeapScan = { ...scan, found: scan.found.map(() => 0), vacuous: true };
    expect([
      memoryCell("j1", vacuous, "real").outcome,
      memoryCell("j1", vacuous, "real").why,
    ]).toEqual(["failed", ["the scan is vacuous: its planted control was not found"]]);
    // The fixture form and j4's cell, as landed.
    expect([
      memoryCell("j1", scan, "fixture").outcome,
      memoryCell("j4", undefined, "real").outcome,
    ]).toEqual(["observed", "not-run"]);
  }, 120_000);
});
