// testkit's own conformance kit (SD-048; spec §4.4: its runner invokes runStandalone over a bounded
// fake part kit; `checkCensus` joins when T26 lands). CI-11a runs it like every part's kit, so it
// imports only public entry points (S1). The bounded fake part is a step guard: an attachment that
// refuses model requests past its limit and records each request it lets through as an event.
import { type Digest, type JsonObject, refusal, requireSeams, validateConfig } from "@heniochos/contracts";
import type { EventSink } from "@heniochos/contracts/run";
import { type KitAdoption, type KitAssertion, type LoopFixture, type LoopSeams, type StandaloneKit, admitForShipping, createBareLoop, createLoopFixture, runStandalone, validateConformanceReport } from "@heniochos/testkit";

export type StepGuardConfig = { readonly limit: number; readonly label: string; readonly record: boolean };
export type StepGuardDeps = { readonly sink: EventSink };
const SCHEMA = { type: "object", required: ["limit", "label", "record"], additionalProperties: false, properties: { limit: { type: "integer", minimum: 0 }, label: { type: "string" }, record: { type: "boolean" } } };
const EVENT = { id: "heniochos/testkit/step-guard-event@1", digest: `sha256:${"5".repeat(64)}` as Digest };
export const GUARD: StepGuardConfig = { limit: 8, label: "kit", record: true };

/** The bounded fake part: one hook, one limit, one label and one recording policy. */
export function createStepGuard(config: StepGuardConfig, deps: StepGuardDeps): KitAdoption {
  const c = validateConfig<StepGuardConfig>("stepguard", SCHEMA, config);
  requireSeams("stepguard", deps, ["sink"]);
  let seen = 0;
  return {
    attach: {
      async beforeModel(request) {
        seen += 1;
        if (seen > c.limit) return refusal("step_limit", "the step limit is reached");
        if (c.record) await deps.sink.append([{ kind: "_stepguard.request.passed", schema: EVENT, payload: { label: c.label, seen } }]);
        return request;
      },
    },
  };
}

/** Runs the standard two-step task with the guard attached, through `sink` (default the run's), and returns the outcome and the guard's events. */
export async function guarded(f: LoopFixture, config: StepGuardConfig, sink: EventSink = f.seams.sink) {
  const result = await createBareLoop(f.config, { ...f.seams, ...f.deps, ...createStepGuard(config, { sink }) }).run(f.task, { maxSteps: 4 });
  const events: JsonObject[] = [];
  for await (const e of f.ledger.events(f.config.run)) if (e.kind.startsWith("_stepguard.")) events.push(e.payload as JsonObject);
  return { outcome: result.outcome, events };
}

/** The bounded fake part's kit, with `over` replacing any member: conforming as given. */
export function boundedPartKit(over: Partial<StandaloneKit<StepGuardConfig, StepGuardDeps>> = {}): StandaloneKit<StepGuardConfig, StepGuardDeps> {
  return {
    part: "stepguard",
    tier: "C0",
    namespace: "_stepguard",
    config: GUARD,
    deps: (seams: LoopSeams) => ({ sink: seams.sink }),
    construct: createStepGuard,
    required: { config: ["limit", "label", "record"], seams: ["sink"] },
    adopt: (seams) => createStepGuard(GUARD, { sink: seams.sink }),
    scenarios: [{ id: "refuses-past-its-limit", run: async (f) => [{ name: "the second request is refused", holds: (await guarded(f, { ...GUARD, limit: 1 })).outcome === "refused" }] }],
    policies: [
      {
        name: "record",
        async run(f, enabled) {
          let attempts = 0;
          const sink: EventSink = { append: (group, options) => ((attempts += 1), f.seams.sink.append(group, options)) };
          const { events } = await guarded(f, { ...GUARD, record: enabled }, sink);
          return { attempts, observed: events.length };
        },
      },
    ],
    knobs: [
      { name: "label", values: ["kit", "other"], observe: async (f, v) => (await guarded(f, { ...GUARD, label: String(v) })).events.map((p) => p["label"] ?? null) },
      { name: "record", values: [true, false], observe: async (f, v) => (await guarded(f, { ...GUARD, record: v === true })).events.length },
    ],
    limits: [{ name: "limit", boundary: 2, fires: async (f, v) => (await guarded(f, { ...GUARD, limit: v })).outcome === "refused" }],
    ...over,
  };
}

/** The CI-side verdicts a scenario supplies for the fake part, which has no package of its own to check. */
export const CI_SIDE: { readonly S0: readonly KitAssertion[]; readonly S1: readonly KitAssertion[] } = { S0: [{ name: "s0.fixture", outcome: "passed" }], S1: [{ name: "s1.fixture", outcome: "passed" }] };
export const SUBJECT = { version: "0.0.0", implDigest: `sha256:${"1".repeat(64)}` as Digest };
const probe = (): readonly KitAssertion[] => [{ name: "s2.module-load", outcome: "passed" }];
const fixture = createLoopFixture();

/** testkit's kit: the bare loop is its construction, and its scenarios drive runStandalone over the bounded fake part kit. */
export const kit: StandaloneKit<typeof fixture.config, LoopSeams> = {
  part: "testkit",
  tier: "C0",
  config: fixture.config,
  deps: (seams) => seams,
  construct: createBareLoop,
  required: { config: ["model", "maxTokens", "run", "account", "principal", "generation", "policy", "fence", "case"], seams: ["model", "sink", "reader", "exec", "decisions", "meter", "scorer"] },
  adopt: () => ({}),
  scenarios: [
    {
      id: "runs-a-conforming-part",
      async run() {
        const r = await runStandalone(boundedPartKit(), { subject: SUBJECT, stages: CI_SIDE, probe });
        return [
          { name: "the report validates", holds: validateConformanceReport(r).ok },
          { name: "it passes, and ships", holds: r.summary.status === "passed" && admitForShipping(r).ok },
          { name: "S6 is not applicable", holds: r.stages.S6.reason === "not-applicable" },
        ];
      },
    },
    {
      id: "fails-a-permissive-default",
      async run() {
        const permissive = (config: StepGuardConfig, deps: StepGuardDeps) => createStepGuard(config, { sink: deps.sink ?? { append: async () => ({}) as never } });
        const r = await runStandalone(boundedPartKit({ construct: permissive }), { subject: SUBJECT, stages: CI_SIDE, probe });
        return [{ name: "S3 fails on the permissive default", holds: r.stages.S3.outcome === "failed" && r.stages.S3.details.some((d) => d.reason === "permissive-default") }];
      },
    },
    {
      id: "marks-an-inert-knob-ineligible",
      async run() {
        const inert = boundedPartKit().knobs?.map((k) => (k.name === "label" ? { ...k, observe: async () => "same" } : k));
        const r = await runStandalone(boundedPartKit({ knobs: inert ?? [] }), { subject: SUBJECT, stages: CI_SIDE, probe });
        const label = r.knobs.find((k) => k.name === "label");
        return [{ name: "the inert knob fails S4, is ineligible and blocks shipping", holds: r.stages.S4.outcome === "failed" && label?.factor === "ineligible" && !admitForShipping(r).ok }];
      },
    },
    {
      id: "never-passes-a-required-stage-not-run",
      async run() {
        const r = await runStandalone(boundedPartKit(), { subject: SUBJECT, probe });
        const shipped = admitForShipping(r);
        return [{ name: "S0 and S1 not supplied: blocked, and refused", holds: r.summary.status === "blocked" && !shipped.ok && shipped.error.code === "stage_not_run" }];
      },
    },
  ],
};
