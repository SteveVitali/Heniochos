/**
 * The task contract's C0 slice (SD-140; ADR-282; REQ-KRN-600; K6 §3.1): T12's
 * `heniochos/verification/task-contract@1`, bound once. Binding checks every field REQ-KRN-600
 * names (each predicate with its version, the exact oracle identity, evidence, scope, freshness,
 * coverage and the accepted adequacy limits) and returns a typed issue naming each missing or
 * invalid field; then `contracts`' binder-set rules. The bound contract is a frozen copy, and its
 * identity is T3's digest of its canonical form, so a changed predicate is a new identity. C0 admits
 * one required predicate: multi-predicate admission is C1 (REQ-KRN-612's later slice).
 */
import { type Digest, type Issue, type Result, digest, err, ok } from "@heniochos/contracts";
import { type TaskContract, checkTaskContract } from "@heniochos/contracts/harness";

/** The part id this package's refusals and issues carry. */
export const PART = "verify";
/** One accepted requirement of a task contract. */
export type Requirement = TaskContract["requirements"][number];
/** C0's caps (K6 §3.3): requirements and evidence references per requirement, and one required predicate. */
export const C0_TASK_LIMITS = Object.freeze({ requirements: 128, evidence: 256, required: 1 });

/** A contract bound for one run: its frozen content, its identity, and its required requirements in order. */
export interface BoundTaskContract {
  readonly contract: TaskContract;
  readonly identity: Digest;
  readonly required: readonly Requirement[];
}

type Test = (v: unknown) => boolean;
type Field = readonly [path: readonly string[], test: Test];
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const text: Test = (v) => typeof v === "string" && v.length > 0;
const sha: Test = (v) => typeof v === "string" && /^sha256:[0-9a-f]{64}$/u.test(v);
const ref: Test = (v) =>
  isObject(v) && sha(v.digest) && isObject(v.schema) && text(v.schema.id) && sha(v.schema.digest);
const content: Test = (v) =>
  isObject(v) && typeof v.digest === "string" && v.digest.startsWith("hmac-sha256:");
const list =
  (each: Test): Test =>
  (v) =>
    Array.isArray(v) && v.every(each);
const among =
  (...xs: readonly unknown[]): Test =>
  (v) =>
    xs.includes(v);
const count =
  (min: number, max: number): Test =>
  (v) =>
    Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const POLICY = among("retry", "block", "escalate");

/** The contract's bound fields. */
const CONTRACT: readonly Field[] = [
  [["id"], text],
  [["revision"], count(0, Number.MAX_SAFE_INTEGER)],
  [["instruction"], content],
  [["authoredBy", "kind"], among("principal", "run", "template")],
  [["scope", "workspace"], ref],
  [["scope", "exclusions"], list(content)],
  [["requirements"], Array.isArray],
  [["acceptance", "required"], list(text)],
  [["acceptance", "mode"], among("all")],
  [["acceptance", "class"], among("verified", "unverified")],
  [["binding", "stopOn"], list(text)],
  [["binding", "aggregation"], ref],
  [["maxRounds"], count(1, 64)],
];
/** Each requirement's bound fields: the predicate and its version, the exact oracle (its implementation digest included), evidence, coverage, freshness and both policies. */
const REQUIREMENT: readonly Field[] = [
  [["id"], text],
  [["statement"], content],
  [["predicate", "kind"], among("exact-equality", "schema", "assertion-group", "conjunction")],
  [["predicate", "definition"], ref],
  [["oracle", "component", "kind"], text],
  [["oracle", "component", "version"], text],
  [["oracle", "component", "implDigest"], sha],
  [["oracle", "configDigest"], sha],
  [["oracle", "instance"], text],
  [["evidence"], list(ref)],
  [["trigger"], among("post-effect", "pre-finish", "both")],
  [["coverage", "domain"], content],
  [["coverage", "exclusions"], list(content)],
  [
    ["coverage", "adequacy"],
    among("bounded-fixture", "reviewed-invariant", "formal", "unassessed"),
  ],
  [["coverage", "acceptedLimitations"], list(content)],
  [["freshness", "workspace"], among("exact-generation")],
  [["onFail"], POLICY],
  [["onNotScorable"], POLICY],
];

const issue = (code: string, path: readonly (string | number)[], message: string): Issue => ({
  code: `${PART}/${code}`,
  path,
  message,
});
const at = (v: unknown, path: readonly string[]): unknown =>
  path.reduce<unknown>((o, k) => (isObject(o) ? o[k] : undefined), v);
function fieldIssues(
  v: unknown,
  fields: readonly Field[],
  base: readonly (string | number)[],
): Issue[] {
  return fields.flatMap(([path, test]) => {
    const value = at(v, path);
    if (test(value)) {
      return [];
    }
    const name = [...base, ...path].join(".");
    return value === undefined
      ? [issue("field_missing", [...base, ...path], `the task contract binds ${name}`)]
      : [issue("field_invalid", [...base, ...path], `the task contract's ${name} is invalid`)];
  });
}
const freeze = <T>(v: T): T => {
  if (typeof v === "object" && v !== null) {
    Object.values(v).forEach(freeze);
    Object.freeze(v);
  }
  return v;
};

/**
 * REQ-KRN-600: binds `value` as a task contract, or returns every issue found, each naming its
 * field. The contract is copied and frozen, so the caller's later edits change nothing bound.
 */
export function bindTaskContract(value: unknown): Result<BoundTaskContract, Issue[]> {
  const requirements: unknown = at(value, ["requirements"]);
  const out = [
    ...fieldIssues(value, CONTRACT, []),
    ...(Array.isArray(requirements)
      ? requirements.flatMap((r, i) => fieldIssues(r, REQUIREMENT, ["requirements", i]))
      : []),
  ];
  if (out.length > 0) {
    return err(out);
  }
  // A contract with no canonical form (not I-JSON) has no identity, and nothing of it is bound.
  const identity = digest(value);
  if (!identity.ok) {
    return err([issue("contract_invalid", [], "the task contract has no canonical form")]);
  }
  const contract = freeze(structuredClone(value) as TaskContract);
  if (contract.requirements.length > C0_TASK_LIMITS.requirements) {
    out.push(issue("bounds_exceeded", ["requirements"], "C0 binds at most 128 requirements"));
  }
  contract.requirements.forEach((r, i) => {
    if (r.evidence.length > C0_TASK_LIMITS.evidence) {
      out.push(
        issue("bounds_exceeded", ["requirements", i, "evidence"], "at most 256 evidence refs"),
      );
    }
  });
  const rules = checkTaskContract(contract);
  if (!rules.ok) {
    out.push(...rules.error);
  }
  if (contract.acceptance.required.length > C0_TASK_LIMITS.required) {
    out.push(
      issue(
        "feature_unavailable",
        ["acceptance", "required"],
        "C0 admits one required predicate; multi-predicate admission is C1",
      ),
    );
  }
  if (out.length > 0) {
    return err(out);
  }
  const required = contract.acceptance.required.flatMap((id) =>
    contract.requirements.filter((r) => r.id === id),
  );
  return ok(Object.freeze({ contract, identity: identity.value, required }));
}
