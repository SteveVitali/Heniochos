// D-T34a-1 (ADR-332, amending ADR-125): a parse's deadline runs from its job's start in the worker, not
// from the worker's `online`, and a fixed startup limit stops a worker whose runner never loads. Fake
// timers hold the call's clock, so neither case waits on the host's load: the clock moves only where a
// case moves it, so the deadline's value does not matter, only where it starts: each parser runs at the
// test bound set (`bounds.ts`; T34a). Public imports only (S1); the spy wraps Node's own `Worker`, never
// a package member.
import { createYamlParser } from "@heniochos/documents-yaml";
import { EventEmitter } from "node:events";
import { Worker } from "node:worker_threads";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEST_BOUNDS } from "./bounds.js";

const TEXT = "name: fmt\ndescription: Formats the fixture.\n";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("the deadline's start (D-T34a-1; ADR-332)", () => {
  it("does not count the worker's start: a whole deadline passing at `online` leaves the parse to complete", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.spyOn(Worker.prototype, "emit").mockImplementation(function (
      this: Worker,
      event: string | symbol,
      ...args: unknown[]
    ) {
      // `Worker` inherits `emit`; the spy calls the inherited one, so every listener still runs first.
      const emitted = EventEmitter.prototype.emit.call(this, event, ...args);
      if (event === "online") {
        vi.advanceTimersByTime(TEST_BOUNDS.deadlineMs);
      }
      return emitted;
    });
    const result = await createYamlParser(TEST_BOUNDS).parse(TEXT);
    expect(result).toEqual({
      ok: true,
      value: { name: "fmt", description: "Formats the fixture." },
    });
  });

  it("terminates a worker that has not loaded its runner by the startup limit, `work_failed`", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const pending = createYamlParser(TEST_BOUNDS).parse(TEXT);
    vi.runOnlyPendingTimers();
    const result = await pending;
    expect(result.ok ? undefined : result.error).toMatchObject({
      code: "work_failed",
      reason:
        "the bounded worker did not load its job runner within its startup limit and was terminated",
    });
  });
});
