// T18 AC4 (REQ-KRN-200; SD-047): the plain-library adoption check passes a part built from its seams
// and typed configuration alone, and fails each injected fixture that reads an environment
// variable, a global, a registry, a container or a context object at construction. The fakes and
// the bare loop are themselves plain libraries.
import { type AmbientDeps, type StoreScope, requireSeams, systemClock } from "@heniochos/contracts";
import type { ExecHandle } from "@heniochos/contracts/compute";
import type { EventSink } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  LOOKUP_KINDS,
  checkPlainLibrary,
  createBareLoop,
  createFakeBudget,
  createFakeDecisionPoint,
  createFakeExec,
  createFakeLedger,
  createFakeModel,
  createFakeScorer,
  createLoopFixture,
} from "../src/index.js";

interface CounterConfig {
  readonly label: string;
}
interface CounterDeps extends AmbientDeps {
  readonly sink: EventSink;
  readonly exec: ExecHandle;
}
/** A synthetic part done right: it holds its seams, reads data from one and calls the clock for a number. */
function createCounter(config: CounterConfig, deps: CounterDeps) {
  requireSeams("counter", deps, ["sink", "exec"]);
  const isolation = deps.exec.capabilities.isolation;
  const started = (deps.clock ?? systemClock).now();
  return { label: config.label, isolation, started, sink: deps.sink };
}
const fixture = createLoopFixture();
const seams = { sink: fixture.seams.sink, exec: fixture.seams.exec, clock: fixture.deps.clock };
type Any = Record<PropertyKey, unknown>;
/** The same part, finding its sink one forbidden way instead. */
const finds = (lookup: (deps: Any) => unknown) => (config: CounterConfig, deps: Any) => {
  const sink = lookup(deps);
  return createCounter(config, { ...(deps as unknown as CounterDeps), sink: sink as EventSink });
};
declare const counterBare: unknown;

describe("the plain-library adoption check (REQ-KRN-200)", () => {
  it("passes a part constructed from its seams and typed configuration alone", async () => {
    expect(await checkPlainLibrary(createCounter, { label: "c" }, seams)).toEqual({
      outcome: "passed",
      findings: [],
    });
  });

  it("fails a part that reads an environment variable at construction", async () => {
    const r = await checkPlainLibrary(
      finds(() => process.env["HENIOCHOS_COUNTER_SINK"]),
      { label: "c" },
      seams,
    );
    expect(r).toEqual({
      outcome: "failed",
      reason: "forbidden-lookup",
      findings: [{ lookup: "environment-variable", at: "process.env.HENIOCHOS_COUNTER_SINK" }],
    });
  });

  it("fails a part that reads a global, present or absent, by property or by bare name", async () => {
    const g = globalThis as Any;
    g["counterSink"] = fixture.seams.sink;
    try {
      expect(
        (
          await checkPlainLibrary(
            finds(() => g["counterSink"]),
            { label: "c" },
            seams,
          )
        ).findings,
      ).toEqual([{ lookup: "global", at: "globalThis.counterSink" }]);
    } finally {
      delete g["counterSink"];
    }
    expect(
      (
        await checkPlainLibrary(
          finds(() => g["counterAbsent"]),
          { label: "c" },
          seams,
        )
      ).findings,
    ).toEqual([{ lookup: "global", at: "globalThis.counterAbsent" }]);
    expect(
      (
        await checkPlainLibrary(
          finds(() => (typeof counterBare === "undefined" ? undefined : counterBare)),
          { label: "c" },
          seams,
        )
      ).findings,
    ).toEqual([{ lookup: "global", at: "globalThis.counterBare" }]);
  });

  it("fails a part that looks its seam up in a registry", async () => {
    const key = Symbol.for("heniochos.counter.registry");
    const g = globalThis as Any;
    g[key] = new Map([["sink", fixture.seams.sink]]);
    try {
      const r = await checkPlainLibrary(
        finds(() =>
          (g[Symbol.for("heniochos.counter.registry")] as Map<string, unknown>).get("sink"),
        ),
        { label: "c" },
        seams,
      );
      expect(r.outcome).toBe("failed");
      expect(r.findings).toEqual([
        { lookup: "registry", at: "Symbol.for(heniochos.counter.registry)" },
        { lookup: "registry", at: "globalThis.heniochos.counter.registry" },
      ]);
    } finally {
      delete g[key];
    }
  });

  it("fails a part that resolves its seam from an injected container", async () => {
    const container = {
      resolve: (name: string) => (name === "sink" ? fixture.seams.sink : undefined),
    };
    const r = await checkPlainLibrary(
      finds((d) => (d["container"] as typeof container).resolve("sink")),
      { label: "c" },
      { ...seams, container },
    );
    expect(r).toEqual({
      outcome: "failed",
      reason: "forbidden-lookup",
      findings: [{ lookup: "container", at: "deps.container.resolve()" }],
    });
  });

  it("fails a part that reads its seam from an injected context object", async () => {
    const context = { services: { sink: fixture.seams.sink } };
    const r = await checkPlainLibrary(
      finds((d) => (d["context"] as typeof context).services.sink),
      { label: "c" },
      { ...seams, context },
    );
    expect(r).toEqual({
      outcome: "failed",
      reason: "forbidden-lookup",
      findings: [{ lookup: "context-object", at: "deps.context.services.sink" }],
    });
  });

  it("fails configuration that is not data, a dep that is not a seam, and a construction that throws", async () => {
    expect(
      await checkPlainLibrary(createCounter, { label: "c", sink: () => undefined } as never, seams),
    ).toEqual({ outcome: "failed", reason: "config-not-data", findings: [] });
    expect(
      await checkPlainLibrary(createCounter, { label: "c" }, { ...seams, exec: "exec" as never }),
    ).toEqual({ outcome: "failed", reason: "deps-not-seams", findings: [] });
    expect(
      await checkPlainLibrary(
        createCounter,
        { label: "c" },
        { ...seams, sink: undefined as never, exec: {} as never },
      ),
    ).toMatchObject({ outcome: "failed", reason: "deps-not-seams" });
    expect(
      await checkPlainLibrary(
        () => {
          throw new Error("no");
        },
        {},
        {},
      ),
    ).toEqual({ outcome: "failed", reason: "construction-threw", findings: [] });
    expect(LOOKUP_KINDS).toEqual([
      "environment-variable",
      "global",
      "registry",
      "container",
      "context-object",
    ]);
  });

  it("removes every trap when it returns, even after a throw", async () => {
    const g = globalThis as Any;
    const before = {
      proto: Object.getPrototypeOf(globalThis),
      symbolFor: Symbol.for,
      env: Object.getOwnPropertyDescriptor(process, "env"),
      keys: Reflect.ownKeys(globalThis).map(String).sort(),
    };
    await checkPlainLibrary(
      () => {
        throw new Error("no");
      },
      {},
      {},
    );
    await checkPlainLibrary(
      finds(() => g["counterAbsent"]),
      { label: "c" },
      seams,
    );
    expect({
      proto: Object.getPrototypeOf(globalThis),
      symbolFor: Symbol.for,
      env: Object.getOwnPropertyDescriptor(process, "env"),
      keys: Reflect.ownKeys(globalThis).map(String).sort(),
    }).toEqual(before);
    expect(Object.getOwnPropertyDescriptor(process, "env")?.value).toBe(before.env?.value);
  });

  it("passes every fake and the bare loop: each is a plain library", async () => {
    const f = createLoopFixture();
    const scope = f.config.run.scope as StoreScope;
    const checks = [
      await checkPlainLibrary(createFakeLedger, { scope }, f.deps),
      await checkPlainLibrary(createFakeModel, { scope, turns: [] }, f.deps),
      await checkPlainLibrary(createFakeExec, { placement: "p", fence: f.config.fence }, f.deps),
      await checkPlainLibrary(createFakeDecisionPoint, { permit: ["exec"] }, f.deps),
      await checkPlainLibrary(createFakeBudget, { accounts: [] }, f.deps),
      await checkPlainLibrary(
        createFakeScorer,
        { verdicts: {}, scale: f.config.case },
        { ...f.deps, reader: f.ledger },
      ),
      await checkPlainLibrary(createBareLoop, f.config, { ...f.seams, ...f.deps }),
    ];
    expect(checks).toEqual(checks.map(() => ({ outcome: "passed", findings: [] })));
  });
});
