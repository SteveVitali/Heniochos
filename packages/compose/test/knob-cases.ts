// compose's kit cases, T27 slice (deliverables 1–3; SD-053, SD-201): knobs declared only as
// KnobSpecs and set within their schemas, parity between declarations and runtime readers, dormant
// and research-only knobs, executables as argv data, and the compile-time credential refusal on the
// C0 plan path. Public entry points only (S1); each case returns named assertions.
import {
  type JsonObject,
  canonicalize,
  fakeCredential,
  findCredentials,
  unwrap,
} from "@heniochos/contracts";
import { type KnobRegistration, knobParity } from "@heniochos/contracts/compose";
import {
  COMPOSE_KNOBS,
  type CodePlan,
  assemble,
  configDigest,
  createPlanBinder,
  planBoundDraft,
  toPlan,
} from "@heniochos/compose";
import type { Scenario } from "@heniochos/testkit";
import {
  type Journal,
  component,
  fixtureSeams,
  planStore,
  runLog,
} from "./fixtures/assembly.fixture.js";
import {
  FINGERPRINT_CHECK,
  GOOD_KNOB,
  NOT_KNOBSPECS,
  SECRET_NAME,
  VALIDATOR,
  fingerprintPlan,
  leakedPlan,
  secretRefPlan,
  triggerPlan,
  validatorPlan,
  withKnob,
} from "./fixtures/knobs.fixture.js";
import { COMPACT, FIVE_KINDS, RUN, plan, use } from "./fixtures/plans.fixture.js";

const codes = (r: ReturnType<typeof toPlan>): string[] => (r.ok ? [] : r.error.map((i) => i.code));
const resolved = (p: CodePlan) => {
  const r = toPlan(p);
  if (!r.ok) {
    throw new Error("the fixture plan compiles");
  }
  return r.value;
};
const at = (k: unknown) => plan([...FIVE_KINDS, use(withKnob(k))]);

/** The C0 plan path a host runs: compile, then store and bind the plan, then assemble; it reports what reached the store and the run's events. */
async function hostRun(source: CodePlan) {
  const store = planStore();
  const log = runLog();
  const compiled = toPlan(source);
  if (!compiled.ok) {
    return { compiled, store, log, header: [] as unknown[] };
  }
  const bound = unwrap(
    await createPlanBinder({}, { plans: store }).bind(RUN, compiled.value),
    "compose",
  );
  const j: Journal = [];
  const declarations = [...source.components.map((c) => c.declaration)];
  const r = await assemble(bound, {
    components: declarations.map((d) => component(d, j)),
    seams: fixtureSeams([]),
    sinks: log.sinks,
  });
  if (r.ok) {
    await r.value.stop();
  }
  return {
    compiled,
    store,
    log,
    header: [planBoundDraft(bound), bound.planDigest, bound.binding] as unknown[],
  };
}
/** Everything the run wrote: its stored plan texts, its header records and its events, as one text. */
const written = (run: Awaited<ReturnType<typeof hostRun>>): string =>
  [
    ...run.store.texts.values(),
    ...run.header.map((x) => JSON.stringify(x)),
    ...run.log.events.map((e) => JSON.stringify(e)),
  ].join("\n");

/** The knob, data-only and credential cases (REQ-KRN-211, -213, -215, REQ-DX-144, REQ-SCOPE-304). */
export const KNOB_CASES: readonly Scenario[] = [
  {
    id: "declares-knobs-only-as-knobspecs",
    run: async () => {
      const r = resolved(plan([...FIVE_KINDS, use(COMPACT, { config: { keepLast: 2 } })]));
      const instance = r.plan.instances.find((i) => i.identity.kind === COMPACT.kind);
      const text = unwrap(canonicalize(r.plan), "compose");
      const isOnlyDigest = (i: NonNullable<typeof instance>) =>
        i.configDigest === unwrap(configDigest(i.knobs as JsonObject), "compose") &&
        text.split(i.configDigest).length === 2;
      return [
        {
          name: "an undeclared knob is refused",
          holds:
            codes(
              toPlan(plan([...FIVE_KINDS, use(COMPACT, { config: { keepFirst: 1 } })])),
            ).join() === "knob_undeclared",
        },
        {
          name: "a value outside its knob's schema is refused",
          holds:
            codes(
              toPlan(plan([...FIVE_KINDS, use(COMPACT, { config: { keepLast: 0 } })])),
            ).join() === "knob_value_invalid",
        },
        {
          name: "a knob declared other than as a KnobSpec fails the check",
          holds:
            NOT_KNOBSPECS.every((k) => codes(toPlan(at(k))).includes("knob_spec_invalid")) &&
            codes(toPlan(at(GOOD_KNOB))).length === 0,
        },
        {
          name: "a knob declared twice fails the check",
          holds: codes(
            toPlan(
              plan([...FIVE_KINDS, use({ ...withKnob(GOOD_KNOB), knobs: [GOOD_KNOB, GOOD_KNOB] })]),
            ),
          ).includes("knob_duplicate"),
        },
        {
          name: "the configuration digest is the only digest of the knobs",
          holds: instance !== undefined && isOnlyDigest(instance),
        },
      ];
    },
  },
  {
    id: "checks-knob-parity-and-dormancy",
    run: async () => {
      const registration: KnobRegistration = {
        knobs: [GOOD_KNOB],
        readers: { level: (c) => c.level },
        effectTests: [GOOD_KNOB.effectTest],
      };
      const parity = (r: KnobRegistration) =>
        knobParity(r)
          .map((i) => i.code)
          .join();
      const dormant = resolved(triggerPlan(false)).dormant;
      return [
        {
          name: "a registration whose every knob has a reader and an effect test passes",
          holds: parity(registration) === "" && parity(COMPOSE_KNOBS) === "",
        },
        {
          name: "a knob with no registered runtime reader fails parity",
          holds: parity({ ...registration, readers: {} }) === "knob_reader_missing",
        },
        {
          name: "a knob with no effect test fails parity",
          holds: parity({ ...registration, effectTests: [] }) === "knob_effect_test_missing",
        },
        {
          name: "a reader for no declared knob fails parity",
          holds:
            parity({
              ...registration,
              readers: { ...registration.readers, hidden: (c) => c.hidden },
            }) === "knob_reader_undeclared",
        },
        {
          name: "a knob set where its precondition cannot hold is reported dormant",
          holds: dormant.length === 1 && dormant[0]?.knob === "threshold",
        },
        {
          name: "the same knob is not dormant where its precondition holds, nor when unset",
          holds:
            resolved(triggerPlan(true)).dormant.length === 0 &&
            resolved(triggerPlan(false, {})).dormant.length === 0,
        },
      ];
    },
  },
  {
    id: "marks-and-refuses-research-only-plans",
    run: async () => {
      const research = plan([...FIVE_KINDS, use(COMPACT, { config: { aggressive: true } })]);
      const refused = toPlan(research, { production: true });
      return [
        {
          name: "a plan setting a research-only knob away from its default is marked researchOnly",
          holds:
            resolved(research).plan.researchOnly &&
            !resolved(plan([...FIVE_KINDS, use(COMPACT, { config: { aggressive: false } })])).plan
              .researchOnly,
        },
        {
          name: "a production composition refuses it, at the knob",
          holds:
            !refused.ok &&
            refused.error[0]?.code === "research_only_refused" &&
            refused.error[0]?.path.at(-1) === "aggressive",
        },
        {
          name: "a production composition compiles the same plan at the default",
          holds: toPlan(plan([...FIVE_KINDS, use(COMPACT)]), { production: true }).ok,
        },
      ];
    },
  },
  {
    id: "holds-executables-as-argv-data",
    run: async () => {
      const r = resolved(validatorPlan(["pnpm", "test", "--", "--reporter", "dot"]));
      const id = r.plan.instances.find((i) => i.identity.kind === VALIDATOR.kind)?.id;
      return [
        {
          name: "a test command as argv resolves",
          holds: r.plan.instances.some((i) => i.identity.kind === VALIDATOR.kind),
        },
        {
          name: "it reaches the run only as a sandboxed-exec effect request",
          holds:
            r.exec.length === 1 &&
            r.exec[0]?.effect === "sandboxed-exec" &&
            r.exec[0]?.instance === id &&
            r.exec[0]?.argv.join(" ") === "pnpm test -- --reporter dot",
        },
        {
          name: "a shell string is refused",
          holds: codes(toPlan(validatorPlan("pnpm test && rm -rf /"))).includes("exec_not_argv"),
        },
        {
          name: "an empty argv or an empty argument is refused",
          holds:
            codes(toPlan(validatorPlan([]))).length > 0 &&
            codes(toPlan(validatorPlan(["pnpm", ""]))).length > 0,
        },
        {
          name: "a shell-string default is refused at declaration",
          holds: codes(
            toPlan(
              at({
                ...GOOD_KNOB,
                schema: { type: "string" },
                default: "make check",
                effect: [{ observable: "exec-arguments" }],
              }),
            ),
          ).includes("exec_not_argv"),
        },
        {
          name: "a function in a plan is refused as code",
          holds: codes(toPlan(validatorPlan(() => "pnpm test"))).includes("plan_not_data"),
        },
      ];
    },
  },
  {
    id: "refuses-credential-values-at-compile",
    run: async () => {
      const leaked = await hostRun(leakedPlan());
      const issue = leaked.compiled.ok ? undefined : leaked.compiled.error[0];
      const named = await hostRun(secretRefPlan());
      const shapes = [
        "openai-api-key",
        "github-token",
        "aws-access-key-id",
        "private-key-block",
        "jwt",
      ].map((p) => codes(toPlan(leakedPlan(p))).join());
      return [
        {
          name: "a fake credential in a plain config field is refused with a typed reason, at its path",
          holds:
            issue?.code === "credential_value" && issue.path.join("/").endsWith("config/header"),
        },
        {
          name: "the refusal never carries the value",
          holds:
            issue !== undefined && findCredentials(JSON.stringify(leaked.compiled)).length === 0,
        },
        {
          name: "a credential used as a member name is refused at its object, never in a path",
          holds: ((r) =>
            !r.ok &&
            r.error[0]?.code === "credential_value" &&
            findCredentials(JSON.stringify(r.error)).length === 0)(
            toPlan(
              plan(FIVE_KINDS, { annotations: { [fakeCredential("github-token", 2)]: "note" } }),
            ),
          ),
        },
        {
          name: "no plan artifact or compose event is written",
          holds: leaked.store.texts.size === 0 && leaked.log.events.length === 0,
        },
        {
          name: "every pattern of the set is refused the same way",
          holds: shapes.every((c) => c === "credential_value"),
        },
        {
          name: "a secretRef name compiles, binds and assembles",
          holds:
            named.compiled.ok &&
            named.store.texts.size === 1 &&
            named.log.events.some((e) => e.kind === "compose.plan.resolved"),
        },
        {
          name: "the run's plan, digests and compose events carry no credential value, only the name",
          holds:
            findCredentials(written(named)).length === 0 && written(named).includes(SECRET_NAME),
        },
        {
          name: "a keyed-fingerprint check plugged into the hook refuses a registered secret",
          holds:
            toPlan(fingerprintPlan()).ok &&
            codes(toPlan(fingerprintPlan(), { credentialChecks: [FINGERPRINT_CHECK] })).join() ===
              "credential_value",
        },
      ];
    },
  },
  {
    id: "fails-a-patched-plan-on-its-digest",
    run: async () => {
      const store = planStore();
      const bound = unwrap(
        await createPlanBinder({}, { plans: store }).bind(RUN, resolved(secretRefPlan())),
        "compose",
      );
      const text = store.texts.get(bound.planDigest) as string;
      store.texts.set(
        bound.planDigest,
        text.replace(
          `"header":""`,
          `"header":"${leakedPlan().components.at(-1)?.config?.header as string}"`,
        ),
      );
      const back = await createPlanBinder({}, { plans: store }).resume(RUN, bound.binding);
      return [
        {
          name: "the fixture patch put a credential value into the stored artifact",
          holds: findCredentials(store.texts.get(bound.planDigest) as string).length > 0,
        },
        {
          name: "resume refuses it on its digest before anything reads the value",
          holds: !back.ok && back.error.code === "plan_artifact_mismatch",
        },
      ];
    },
  },
];
