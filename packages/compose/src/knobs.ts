/**
 * The knob validator and the executable-as-data rule (SD-053; ADR-125; REQ-KRN-215, REQ-DX-144,
 * REQ-SCOPE-304, REQ-KRN-211; K7 §5.4 rule 3, §5.6, U1 §5.3 rules 1, 2 and 5). A component's
 * configurable fields are its declared `KnobSpec`s and nothing else:
 * - each declaration is exactly a `KnobSpec`: a field name, a JSON Schema 2020-12 document holding
 *   its bounds, a default that schema accepts, at least one observable effect, an effect-test id, an
 *   optional precondition in the closed grammar below, and the optional research-only mark;
 * - a set value is a declared knob's, and its schema accepts it;
 * - a knob whose effect is `exec-arguments` holds an executable as argv data, never a shell string,
 *   and the resolution hands it on only as a `sandboxed-exec` effect request (compose runs nothing);
 * - a knob set where its precondition cannot hold in the plan is reported `dormant`.
 * The only knob digest is the instance's `configDigest` (identity.ts).
 */
import {
  type Issue,
  type JsonObject,
  type JsonValue,
  identifierPatterns,
  normalizeSchema,
  validator,
} from "@heniochos/contracts";
import type { KnobRegistration, KnobSpec } from "@heniochos/contracts/compose";
import { type Path, issue } from "./issues.js";

const KNOB_MEMBERS = new Set([
  "name",
  "schema",
  "default",
  "effect",
  "effectTest",
  "precondition",
  "researchOnly",
]);
const OBSERVABLES = new Set(["event", "model-request", "exec-arguments"]);
const FIELD = new RegExp(identifierPatterns.fieldName, "u");
/**
 * The precondition grammar: `slot:<slot key>` holds when the plan fills that slot, and
 * `component:<kind>` when the plan holds a component of that kind.
 */
const PRECONDITION = new RegExp(
  `^(?:slot:(${identifierPatterns.slotKey.slice(1, -1)})|component:(${identifierPatterns.componentKind.slice(1, -1)}))$`,
  "u",
);

const isObject = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
/** True for argv data: a non-empty array of non-empty strings. */
export const isArgv = (v: unknown): v is readonly string[] =>
  Array.isArray(v) && v.length > 0 && v.every((a) => typeof a === "string" && a.length > 0);
/** True when the knob's value is an executable reference: its declared effect changes a sandboxed exec's arguments. */
export const isExecKnob = (k: KnobSpec): boolean =>
  Array.isArray(k.effect) && k.effect.some((e) => isObject(e) && e.observable === "exec-arguments");

/** The knob's value check, over its schema normalised by T2's one engine (SD-154); null when the schema is no 2020-12 document. */
function valueCheck(k: KnobSpec): ((v: unknown) => boolean) | null {
  const schema = normalizeSchema(k.schema as never);
  if (!schema.ok) {
    return null;
  }
  const validate = validator(schema.value);
  return (v) => validate(v).ok;
}

/** Issues for each knob of a declaration that is not exactly a `KnobSpec`, and for a repeated knob name. */
export function knobSpecIssues(knobs: readonly unknown[], at: Path): Issue[] {
  const out: Issue[] = [];
  const names = new Set<string>();
  knobs.forEach((raw, i) => {
    const p = [...at, i];
    const bad = (path: Path, message: string) =>
      out.push(issue("knob_spec_invalid", path, message));
    if (!isObject(raw)) {
      return bad(p, "a knob is declared as a KnobSpec");
    }
    const k = raw as unknown as KnobSpec;
    for (const key of Object.keys(raw)) {
      if (!KNOB_MEMBERS.has(key)) {
        bad([...p, key], "a knob is declared as a KnobSpec and nothing else");
      }
    }
    if (typeof k.name !== "string" || !FIELD.test(k.name)) {
      return bad([...p, "name"], "a knob's name is a field name");
    }
    if (names.has(k.name)) {
      out.push(issue("knob_duplicate", [...p, "name"], "a component declares each knob once"));
    }
    names.add(k.name);
    const check = valueCheck(k);
    if (check === null) {
      bad([...p, "schema"], "a knob's bounds are a JSON Schema 2020-12 document");
    } else if (!Object.hasOwn(raw, "default") || !check(k.default)) {
      bad([...p, "default"], "a knob's default is a value its schema accepts");
    }
    if (
      !Array.isArray(k.effect) ||
      k.effect.length === 0 ||
      !k.effect.every((e) => isObject(e) && OBSERVABLES.has(String(e.observable)))
    ) {
      bad([...p, "effect"], "a knob names at least one observable effect");
    }
    if (typeof k.effectTest !== "string" || !/^\S{1,256}$/u.test(k.effectTest)) {
      bad([...p, "effectTest"], "a knob names the effect test that flips it");
    }
    if (
      k.precondition !== undefined &&
      (typeof k.precondition !== "string" || !PRECONDITION.test(k.precondition))
    ) {
      bad([...p, "precondition"], "a precondition is slot:<slot key> or component:<kind>");
    }
    if (k.researchOnly !== undefined && k.researchOnly !== true) {
      bad([...p, "researchOnly"], "the research-only mark is true or absent");
    }
    if (isExecKnob(k) && check !== null && !isArgv(k.default)) {
      out.push(
        issue(
          "exec_not_argv",
          [...p, "default"],
          "an executable is argv data, never a shell string",
        ),
      );
    }
  });
  return out;
}

/** Issues for each set value outside its knob's schema, and for an executable knob not set as argv. Undeclared names are the caller's. */
export function knobValueIssues(knobs: readonly KnobSpec[], config: JsonObject, at: Path): Issue[] {
  const out: Issue[] = [];
  for (const k of knobs) {
    if (!Object.hasOwn(config, k.name)) {
      continue;
    }
    const value = config[k.name];
    if (!(valueCheck(k)?.(value) ?? false)) {
      out.push(
        issue("knob_value_invalid", [...at, k.name], "a knob's value is one its schema accepts"),
      );
    }
    if (isExecKnob(k) && !isArgv(value)) {
      out.push(
        issue("exec_not_argv", [...at, k.name], "an executable is argv data, never a shell string"),
      );
    }
  }
  return out;
}

/** A knob set in the plan whose precondition cannot hold there (K7 §5.6 rule 5). */
export interface DormantKnob {
  readonly instance: string;
  readonly knob: string;
  readonly precondition: string;
}
/** An executable a plan references, as the run receives it: argv data for a `sandboxed-exec` effect its `DecisionPoint` decides. */
export interface SandboxedExecRequest {
  readonly instance: string;
  readonly knob: string;
  readonly effect: "sandboxed-exec";
  readonly argv: readonly string[];
}

/** What the plan holds, for the precondition grammar: its filled slots and its component kinds. */
export interface PlanFacts {
  readonly slots: ReadonlySet<string>;
  readonly kinds: ReadonlySet<string>;
}
/** Whether `precondition` can hold in a plan with `facts`. */
export function preconditionHolds(precondition: string, facts: PlanFacts): boolean {
  const m = PRECONDITION.exec(precondition);
  return (
    m !== null && (m[1] !== undefined ? facts.slots.has(m[1]) : facts.kinds.has(m[2] as string))
  );
}

/** One instance's dormant knobs and executable requests, from its declared knobs, the values set and its resolved values. */
export function instanceKnobFacts(
  instance: string,
  knobs: readonly KnobSpec[],
  set: JsonObject,
  resolved: JsonObject,
  facts: PlanFacts,
): { dormant: DormantKnob[]; exec: SandboxedExecRequest[] } {
  const dormant: DormantKnob[] = [];
  const exec: SandboxedExecRequest[] = [];
  for (const k of knobs) {
    if (
      k.precondition !== undefined &&
      Object.hasOwn(set, k.name) &&
      !preconditionHolds(k.precondition, facts)
    ) {
      dormant.push({ instance, knob: k.name, precondition: k.precondition });
    }
    const value: JsonValue | undefined = resolved[k.name];
    if (isExecKnob(k) && isArgv(value)) {
      exec.push({ instance, knob: k.name, effect: "sandboxed-exec", argv: [...value] });
    }
  }
  return { dormant, exec };
}

/**
 * compose's own configuration, its knob registration: `production`, which a production composition
 * sets so that a plan marked `researchOnly` is refused (REQ-DX-144). Compiling reads it only through
 * the registered reader (`readKnobs`), and the compose kit's S4 runs its effect test.
 */
export const COMPOSE_KNOBS: KnobRegistration = Object.freeze({
  knobs: Object.freeze([
    Object.freeze({
      name: "production",
      schema: Object.freeze({ type: "boolean" }),
      default: false,
      effect: Object.freeze([
        Object.freeze({
          observable: "event" as const,
          kind: "compose.plan.resolved",
          fields: Object.freeze(["researchOnly"]),
        }),
      ]),
      effectTest: "compose.production",
    }),
  ]) as unknown as readonly KnobSpec[],
  readers: Object.freeze({
    production: (c: JsonObject) => (typeof c.production === "boolean" ? c.production : undefined),
  }),
  effectTests: Object.freeze(["compose.production"]),
});
