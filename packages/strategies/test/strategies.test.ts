// T88 AC1, AC2 and AC3 (REQ-KRN-106, REQ-DX-111, REQ-KRN-110, REQ-KRN-107): the property row's fixture
// half and the declarations. Ledger histories generated from fixed seeds, fed to each strategy, give
// the same directives on every repetition; at every point the state round-trips through JSON with
// the same next directive and the same next state, and refolding the serialised facts rebuilds it;
// inputs are frozen, so nothing is mutated; and every directive is valid against contracts' committed
// `directive@1`. Spies on testkit's model, exec, store and decision fakes see no call while a strategy
// function runs in the bare loop. Each declaration is valid against `control-strategy@1`, selection
// and `init` refuse with typed codes, and importing the package does nothing.
import { readFileSync, readdirSync } from "node:fs";
import { type JsonObject, type JsonSchema, RefusedError, validator } from "@heniochos/contracts";
import type { ControlStrategy, Directive } from "@heniochos/contracts/harness";
import {
  STRATEGIES,
  TOOL_LOOP_ID,
  VERIFY_RETRY_ID,
  selectStrategy,
  toolLoop,
  verifyRetry,
  withVerification,
} from "@heniochos/strategies";
import { createBareLoop, createLoopFixture, seededRandom } from "@heniochos/testkit";
import { describe, expect, it, vi } from "vitest";
import { adoptStrategy } from "./adopter.js";
import { type FixtureStep, H, context, envelope, observation } from "./support.js";

const SCHEMAS = new URL("../../contracts/schemas/", import.meta.url);
const committed = (file: string) =>
  validator(JSON.parse(readFileSync(new URL(file, SCHEMAS), "utf8")) as JsonSchema);
const DIRECTIVE = committed("directive.1.json");
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const freeze = <T>(v: T): T => {
  if (v && typeof v === "object") {
    Object.values(v).forEach(freeze);
    Object.freeze(v);
  }
  return v;
};

const KINDS = [
  "ledger.turn.opened",
  "ledger.step.opened",
  "ledger.step.closed",
  "model.call.completed",
  "effects.effect.intended",
  "ledger.turn.closed",
  "verify.requirement.verdict",
  "verify.task.verdict",
];
const DECISIONS = ["allow", "retry", "escalate", "block", "exhausted"];
const STOPS = ["end_turn", "tool_use", "max_tokens", "stop_sequence", "error"];
const OUTCOME = { kind: "scored", target: { digest: H("1") }, raw: { value: false }, evidence: [] };
/** A ledger history of `length` facts and observations, generated from `seed` alone. */
function history(seed: number, length = 48): FixtureStep[] {
  const r = seededRandom(seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r.next() * xs.length)] as T;
  return Array.from({ length }, (): FixtureStep => {
    if (r.next() < 0.5) {
      const kind = pick(KINDS);
      const decision = { kind: pick(DECISIONS), round: 1 + Math.floor(r.next() * 3), rounds: 3 };
      return { fact: kind, payload: kind === "verify.task.verdict" ? { decision } : {} };
    }
    const last = {
      stop: pick(STOPS),
      proposed: Math.floor(r.next() * 4),
      truncated: r.next() < 0.2,
    };
    const validations = r.next() < 0.3 ? [OUTCOME] : [];
    return { observe: { ...(r.next() < 0.8 ? { last } : {}), validations } as never };
  });
}
/** Each strategy under each of its knob settings the property row covers. */
const SUBJECTS: readonly [ControlStrategy<unknown>, JsonObject][] = [
  [toolLoop as ControlStrategy<unknown>, {}],
  [toolLoop as ControlStrategy<unknown>, { onFinal: "yield" }],
  [verifyRetry as ControlStrategy<unknown>, {}],
  [verifyRetry as ControlStrategy<unknown>, { maxRounds: 1 }],
  [verifyRetry as ControlStrategy<unknown>, { onFinal: "yield", maxRounds: 2 }],
];
const SEEDS = Array.from({ length: 40 }, (_, i) => 8_800 + i);

/** Runs `steps` once, checking the round trip at every point; returns the directives and final state. */
function run(strategy: ControlStrategy<unknown>, knobs: JsonObject, steps: readonly FixtureStep[]) {
  let state = strategy.init(freeze(context(knobs)));
  const facts = [];
  const directives: Directive[] = [];
  for (const [i, s] of steps.entries()) {
    const copy = json(state);
    if ("fact" in s) {
      const e = freeze(envelope(s.fact, s.payload, i + 1));
      facts.push(e);
      state = strategy.reduce(state, e);
      expect(json(strategy.reduce(copy, e))).toEqual(json(state));
    } else {
      const o = freeze(observation(s.observe));
      const d = strategy.decide(state, o);
      expect(strategy.decide(copy, o)).toEqual(d);
      directives.push(d);
    }
  }
  const refolded = json(facts).reduce(
    (x, e) => strategy.reduce(x, e),
    strategy.init(context(knobs)),
  );
  expect(json(refolded)).toEqual(json(state));
  return { directives, state };
}

describe("the package's edges (T88 AC1; REQ-DX-111)", () => {
  it("depends on contracts only, with testkit as a dev edge, and no source imports anything else", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as {
      peerDependencies: object;
      devDependencies: object;
      dependencies?: object;
    };
    // The peer covers exactly contracts' compatibility unit, `^0.y.0` in 0.x (ADR-052), read from its manifest.
    const { version } = JSON.parse(
      readFileSync(new URL("../../contracts/package.json", import.meta.url), "utf8"),
    ) as { version: string };
    const unit = version.split(".").slice(0, 2).join(".");
    expect([manifest.dependencies, manifest.peerDependencies]).toEqual([
      undefined,
      { "@heniochos/contracts": `^${unit}.0` },
    ]);
    expect(Object.keys(manifest.devDependencies)).toEqual([
      "@heniochos/contracts",
      "@heniochos/testkit",
    ]);
    const src = new URL("../src/", import.meta.url);
    const imported = readdirSync(src).flatMap((f) =>
      [...readFileSync(new URL(f, src), "utf8").matchAll(/from "([^"]+)"/gu)].map((m) => m[1]),
    );
    expect(imported).toContain("@heniochos/contracts/harness");
    expect(
      imported.filter((s) => !/^(?:\.\/|@heniochos\/contracts(?:\/[a-z]+)?$)/u.test(s ?? "")),
    ).toEqual([]);
  });
});

describe("the property row's fixture half (T88 AC1; REQ-KRN-106)", () => {
  it("gives identical, typed directives on every repetition of every generated history, with the state round-tripping", () => {
    let decided = 0;
    for (const [strategy, knobs] of SUBJECTS) {
      for (const seed of SEEDS) {
        const steps = history(seed);
        const first = run(strategy, knobs, steps);
        expect(run(strategy, knobs, history(seed)).directives).toEqual(first.directives);
        for (const d of first.directives) {
          expect(DIRECTIVE(json(d)).ok, `${strategy.id} ${seed} ${d.kind}`).toBe(true);
        }
        decided += first.directives.length;
      }
    }
    expect(decided).toBeGreaterThan(SUBJECTS.length * SEEDS.length * 10);
  });

  it("makes no model, tool, sandbox or store call: spies on the loop's fakes see none during a strategy call", async () => {
    for (const strategy of [toolLoop, verifyRetry] as ControlStrategy<unknown>[]) {
      const f = createLoopFixture();
      let inside = 0;
      const calls: string[] = [];
      const during: string[] = [];
      const spy = <T extends object>(name: string, target: T): T =>
        new Proxy(target, {
          get(t, key, receiver) {
            const v: unknown = Reflect.get(t, key, receiver);
            return typeof v !== "function"
              ? v
              : (...args: unknown[]) => {
                  calls.push(`${name}.${String(key)}`);
                  if (inside > 0) {
                    during.push(`${name}.${String(key)}`);
                  }
                  return (v as (...a: unknown[]) => unknown).apply(t, args);
                };
          },
        });
      const within =
        <A extends unknown[], R>(fn: (...a: A) => R) =>
        (...a: A): R => {
          inside += 1;
          try {
            return fn(...a);
          } finally {
            inside -= 1;
          }
        };
      const watched: ControlStrategy<unknown> = {
        ...strategy,
        init: within(strategy.init.bind(strategy)),
        decide: within(strategy.decide.bind(strategy)),
        reduce: within(strategy.reduce.bind(strategy)),
      };
      const seams = {
        ...f.seams,
        model: spy("model", f.seams.model),
        exec: spy("exec", f.seams.exec),
        sink: spy("store", f.seams.sink),
        reader: spy("store", f.seams.reader),
        decisions: spy("decisions", f.seams.decisions),
      };
      const binding = { id: strategy.id, version: strategy.version, knobs: {} };
      const adoption = adoptStrategy({ strategy: watched, binding }, seams);
      const result = await createBareLoop(f.config, { ...seams, ...f.deps, ...adoption }).run(
        f.task,
        { maxSteps: 4 },
      );
      expect(result.outcome).toBe("completed");
      expect(during).toEqual([]);
      for (const seam of ["model.stream", "exec.exec", "store.append", "decisions.decide"]) {
        expect(calls, strategy.id).toContain(seam);
      }
    }
  });
});

describe("the declarations and the selection (T88 AC3; REQ-KRN-107)", () => {
  it("declares a stable id, a semver version, a family, requirements and a knob schema, valid against control-strategy@1", () => {
    const check = committed("control-strategy.1.json");
    const declared = STRATEGIES.map(({ id, version, family, knobs, requires }) => {
      expect(check(json({ id, version, family, knobs, requires })).ok, id).toBe(true);
      for (const k of knobs) {
        expect(validator(k.schema as JsonSchema)(k.default).ok, `${id} ${k.name}`).toBe(true);
      }
      return [id, version, family, knobs.map((k) => k.name), requires];
    });
    expect(declared).toEqual([
      [TOOL_LOOP_ID, "0.1.0", "tool-loop", ["onFinal"], { tools: "non-exec" }],
      [
        VERIFY_RETRY_ID,
        "0.1.0",
        "verify-retry",
        ["onFinal", "maxRounds"],
        { tools: "non-exec", validators: ["task-contract"] },
      ],
    ]);
  });

  it("selects by the binding's data with every knob resolved, and refuses an unknown strategy, version, knob or value", () => {
    const pick = (b: object) => selectStrategy(b as never);
    const verify = pick({ id: VERIFY_RETRY_ID, version: "0.1.0", knobs: { maxRounds: 2 } });
    expect(verify.ok && verify.value.strategy === verifyRetry).toBe(true);
    expect(verify.ok && verify.value.binding).toEqual({
      id: VERIFY_RETRY_ID,
      version: "0.1.0",
      knobs: { onFinal: "finish", maxRounds: 2 },
    });
    const refused = [
      { id: "@heniochos/strategies#PlanExecute", version: "0.1.0", knobs: {} },
      { id: TOOL_LOOP_ID, version: "0.2.0", knobs: {} },
      { id: TOOL_LOOP_ID, version: "0.1.0", knobs: { maxRounds: 2 } },
      { id: VERIFY_RETRY_ID, version: "0.1.0", knobs: { maxRounds: 0 } },
      { id: TOOL_LOOP_ID, version: "0.1.0", knobs: { onFinal: "stop" } },
    ].map((b) => {
      const r = pick(b);
      return r.ok ? "selected" : [r.error.code, r.error.path];
    });
    expect(refused).toEqual([
      ["strategy_unknown", ["id"]],
      ["strategy_version_mismatch", ["version"]],
      ["knob_unknown", ["knobs", "maxRounds"]],
      ["knob_value_invalid", ["knobs", "maxRounds"]],
      ["knob_value_invalid", ["knobs", "onFinal"]],
    ]);
  });

  it("refuses an invalid knob at init and a combinator whose inner strategy declares maxRounds, each typed", () => {
    const code = (f: () => unknown) => {
      try {
        f();
        return "none";
      } catch (e) {
        return e instanceof RefusedError ? e.refusal.code : "untyped";
      }
    };
    expect(code(() => toolLoop.init(context({ onFinal: 7 } as never)))).toBe("knob_value_invalid");
    expect(code(() => verifyRetry.init(context({ rounds: 2 })))).toBe("knob_unknown");
    expect(code(() => withVerification(verifyRetry, { id: `${VERIFY_RETRY_ID}2` }))).toBe(
      "knob_conflict",
    );
  });

  it("does nothing on import", async () => {
    vi.resetModules();
    const now = vi.spyOn(Date, "now");
    const random = vi.spyOn(Math, "random");
    const fetch = vi.spyOn(globalThis, "fetch");
    const mod = await import("../src/index.js");
    expect(typeof mod.selectStrategy).toBe("function");
    expect([now.mock.calls.length, random.mock.calls.length, fetch.mock.calls.length]).toEqual([
      0, 0, 0,
    ]);
    vi.restoreAllMocks();
  });
});
