import "./no-network.js";
// T94n.6a AC3 (deliverables 2 and 3; ADR-356; REQ-KRN-417, REQ-DX-152; D-T54-4): the recorder's strict
// value and the view's strict check on the composed run over SQLite, its model replaying T94e's
// scripted exchanges through `model-aisdk`'s backend:
// - under a record stating `tools.strictSchemas: true`, the surface asks strict, `model-aisdk` warns
//   `strict_not_applied`, and each main call records `{ requested: true, applied: false }` and reads
//   `downgraded` with `strict_downgraded` naming the asked tools; the summariser's call, whose assembly
//   allows no tool, records `requested: false` and reads `consistent`;
// - under the composition's own record (`strictSchemas: false`) every call records
//   `{ requested: false, applied: false }` and reads `consistent` with no warning.
// Fake credentials only; every root is temporary; no real sandbox-exec.
import type { ModelCallRequestedBodyV2 } from "@heniochos/contracts/model";
import { lastSurface } from "@heniochos/tools";
import { describe, expect, it } from "vitest";
import { type Composed, ofKind, runOf, runScripted } from "./composed-support.js";
import {
  ANSWERED,
  ON_TEMPLATE,
  summarising,
  summarisingTurns,
  viewOf,
  world,
} from "./views-support.js";

const requested = (events: Parameters<typeof ofKind>[0]) =>
  ofKind(events, "model.call.requested").map((e) => e.payload as ModelCallRequestedBodyV2);
/** The summarising run declaring a strict final output, under a record stating `strictSchemas` as given. */
const strictRun = (k: Composed, n: number, strict: boolean) =>
  runScripted(k, n, summarisingTurns([ON_TEMPLATE, ANSWERED]), summarising({ strict }));

describe("the recorded strict value and its warning (AC3)", () => {
  it("reads strict_downgraded on each main call sent through model-aisdk under a strict record, and consistent on the summariser's", async () => {
    const k = await world("strict-warning");
    const r = await strictRun(k, 90, true);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    // The surface asks strict of `submit` alone, whose schema is the declared final output's.
    const asked = (lastSurface(events)?.tools ?? [])
      .filter((t) => t.strict === "requested")
      .map((t) => t.surfaceName);
    expect(asked).toEqual(["submit"]);
    const calls = requested(events);
    const main = { requested: true, applied: false };
    const summary = { requested: false, applied: false };
    expect(calls.map((c) => [c.purpose, c.strict])).toEqual([
      ["main", main],
      ["main", main],
      ["main", main],
      ["compaction", summary],
      ["main", main],
    ]);
    const view = await viewOf(k, runOf(90));
    const downgraded = {
      state: "downgraded",
      warnings: [{ code: "strict_downgraded", detail: { tools: asked } }],
    };
    expect(view.ok && view.value.strict).toEqual(
      calls.map((c, i) => ({
        call: c.call,
        attempt: c.attempt,
        at: ofKind(events, "model.call.requested")[i]?.seq,
        ...(c.purpose === "compaction" ? { state: "consistent", warnings: [] } : downgraded),
      })),
    );
  });

  it("records no strict and reads consistent with no warning under the composition's own record", async () => {
    const k = await world("strict-none");
    const r = await strictRun(k, 91, false);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const calls = requested(r.events ?? []);
    expect(calls.map((c) => c.purpose)).toEqual(["main", "main", "main", "compaction", "main"]);
    expect(calls.map((c) => c.strict)).toEqual(
      calls.map(() => ({ requested: false, applied: false })),
    );
    const view = await viewOf(k, runOf(91));
    expect(view.ok && view.value.strict.map((s) => [s.state, s.warnings])).toEqual(
      calls.map(() => ["consistent", []]),
    );
  });
});
