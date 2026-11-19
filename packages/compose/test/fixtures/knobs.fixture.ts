// Knob, executable and credential fixtures for compose (T27; AC1–AC5): a validator whose test
// command is argv data, a summariser-threshold knob with a precondition, a knob declared other than
// as a KnobSpec, and a model adapter configured by a secret reference name. Fake credentials are
// built at run time with T3's `fakeCredential`, never committed (the fixture convention). Kinds,
// knobs and digests are illustrative; nothing here names a real package's code.
import {
  type JsonObject,
  credentialFingerprint,
  fakeCredential,
  matchFingerprint,
  unwrap,
} from "@heniochos/contracts";
import { type ComponentDeclaration, type KnobSpec, SLOT_KEYS } from "@heniochos/contracts/compose";
import type { CodePlan, CredentialCheck } from "@heniochos/compose";
import { BINDINGS, COMPACT, FIVE_KINDS, declare, plan, use } from "./plans.fixture.js";

/** A test-command validator: its `command` knob changes a sandboxed exec's arguments, so it is an executable reference. */
export const VALIDATOR = declare("@heniochos/verify#testCommand", SLOT_KEYS.verifyValidator, {
  knobs: [
    {
      name: "command",
      schema: { type: "array", items: { type: "string", minLength: 1 }, minItems: 1 },
      default: ["npm", "test"],
      effect: [{ observable: "exec-arguments" }],
      effectTest: "verify.test-command.command",
    },
  ],
});
/** A summary trigger that only acts when the plan has the summariser (K7 §5.6 rule 5's example). */
export const TRIGGER = declare("@heniochos/context#summaryTrigger", SLOT_KEYS.contextNotice, {
  knobs: [
    {
      name: "threshold",
      schema: { type: "integer", minimum: 1, maximum: 1000000 },
      default: 64000,
      effect: [{ observable: "model-request" }],
      effectTest: "context.summary-trigger.threshold",
      precondition: `component:${COMPACT.kind}`,
    },
  ],
});
/** A model adapter whose credential is named, never held: its `apiKey` knob takes a secret reference. */
export const ADAPTER = declare("@heniochos/model#providerAdapter", SLOT_KEYS.modelRequest, {
  knobs: [
    {
      name: "apiKey",
      schema: {
        type: "object",
        required: ["secretRef"],
        properties: {
          secretRef: {
            type: "object",
            required: ["name"],
            properties: { name: { type: "string", pattern: "^[A-Z][A-Z0-9_]{0,127}$" } },
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
      default: { secretRef: { name: "PROVIDER_API_KEY" } },
      effect: [{ observable: "model-request" }],
      effectTest: "model.provider-adapter.api-key",
    },
    {
      name: "header",
      schema: { type: "string", maxLength: 4096 },
      default: "",
      effect: [{ observable: "model-request" }],
      effectTest: "model.provider-adapter.header",
    },
  ],
});

/** A declaration whose only knob is `knob`, for the KnobSpec checks. */
export const withKnob = (knob: unknown): ComponentDeclaration =>
  declare("@acme/x#knobbed", SLOT_KEYS.modelRequest, { knobs: [knob as KnobSpec] });
export const GOOD_KNOB: KnobSpec = {
  name: "level",
  schema: { type: "integer", minimum: 0, maximum: 3 },
  default: 1,
  effect: [{ observable: "model-request" }],
  effectTest: "x.level",
};
/** Knob declarations that are not KnobSpecs: a foreign member, no effect, a schema that is no 2020-12 document, a default outside the schema, a precondition outside the grammar. */
export const NOT_KNOBSPECS: readonly unknown[] = [
  { ...GOOD_KNOB, bounds: { min: 0, max: 3 } },
  { ...GOOD_KNOB, effect: [] },
  { ...GOOD_KNOB, schema: { type: "integr" } },
  { ...GOOD_KNOB, default: 9 },
  { ...GOOD_KNOB, precondition: "when the plan is large" },
];

/** A plan with the test-command validator set to `command`. */
export const validatorPlan = (command: unknown): CodePlan =>
  plan([...FIVE_KINDS, use(VALIDATOR, { config: { command } as JsonObject })]);
/** A plan with the trigger's threshold set, with or without the summariser it needs. */
export const triggerPlan = (
  summariser: boolean,
  config: JsonObject = { threshold: 32000 },
): CodePlan =>
  plan([...FIVE_KINDS, ...(summariser ? [use(COMPACT)] : []), use(TRIGGER, { config })]);
/** The adapter configured by the secret name the plan binds: a reference, never a value. */
export const SECRET_NAME = "PROVIDER_API_KEY";
export const secretRefPlan = (): CodePlan =>
  plan(
    [...FIVE_KINDS, use(ADAPTER, { config: { apiKey: { secretRef: { name: SECRET_NAME } } } })],
    { bindings: { ...BINDINGS, secrets: [SECRET_NAME] } },
  );
/** The adapter with a fake credential of `pattern` in its plain `header` field. */
export const leakedPlan = (pattern = "anthropic-api-key"): CodePlan =>
  plan([
    ...FIVE_KINDS,
    use(ADAPTER, { config: { header: `Bearer ${fakeCredential(pattern, 3)}` } }),
  ]);

/** A registered secret with no credential shape, and the keyed-fingerprint check that knows it (T60's half, plugged in through the hook). */
export const REGISTERED_SECRET = "correct horse battery staple";
const KEY = new Uint8Array(32).fill(7);
export const FINGERPRINT_CHECK: CredentialCheck = {
  id: "fixture-keyed-fingerprint",
  matches: (v) =>
    matchFingerprint(v, {
      key: KEY,
      fingerprints: [unwrap(credentialFingerprint(KEY, REGISTERED_SECRET), "compose")],
    }) !== null,
};
export const fingerprintPlan = (): CodePlan =>
  plan([...FIVE_KINDS, use(ADAPTER, { config: { header: REGISTERED_SECRET } })]);
