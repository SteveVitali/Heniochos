/**
 * The verification task contract's static rules (SD-041; ADR-067; spec §4.1 REQ-ARCH-217; X1 §8,
 * K6 §4.2–§4.3), pure and total, so the kernel, a hand-rolled loop and an experiment cell agree.
 * `acceptance.required` is the one authoritative required set. Each required id names exactly one
 * requirement with its bound oracle, and `binding.stopOn` lists exactly those oracle instances once
 * each: a missing, extra, duplicate or unbound binder fails. The binder that resolves `stopOn`
 * against an assembly is `verify`'s (T90). The rewind receipt's completeness check and the
 * revocation narrowing (SD-038; ADR-076) follow.
 */
import { canonicalize } from "../canonical.js";
import type {
  ContextRewindReceipt,
  ImmutableRef,
  Revocation,
  TaskContract,
} from "../generated/types.js";
import { type Issue, type Result, err, ok } from "../result.js";

const issue = (
  code: string,
  path: (string | number)[],
  message: string,
  part = "verify",
): Issue => ({ code: `${part}/${code}`, path, message });

/** The repair rounds `maxRounds` allows: it counts the initial round plus repairs, so 3 is the initial round and two repairs. */
export const repairRounds = (maxRounds: number): number => Math.max(0, Math.trunc(maxRounds) - 1);

/** The contract with its binder set checked, or every issue found, by path. */
export function checkTaskContract(contract: TaskContract): Result<TaskContract, Issue[]> {
  const out: Issue[] = [];
  const byId = new Map<string, number>();
  contract.requirements.forEach((r, i) => {
    if (byId.has(r.id)) {
      out.push(
        issue("requirement_duplicate", ["requirements", i, "id"], "a requirement id appears twice"),
      );
    } else {
      byId.set(r.id, i);
    }
  });
  const required = contract.acceptance.required;
  if (new Set(required).size !== required.length) {
    out.push(
      issue("required_duplicate", ["acceptance", "required"], "a required id appears twice"),
    );
  }
  if (contract.acceptance.class === "verified" && required.length === 0) {
    out.push(
      issue(
        "required_empty",
        ["acceptance", "required"],
        "a verified task needs a nonempty required set",
      ),
    );
  }
  const bound = new Set<string>();
  required.forEach((id, i) => {
    const at = byId.get(id);
    const requirement = at === undefined ? undefined : contract.requirements[at];
    if (requirement === undefined) {
      out.push(
        issue(
          "required_unknown",
          ["acceptance", "required", i],
          "a required id names no requirement",
        ),
      );
    } else {
      bound.add(requirement.oracle.instance);
    }
  });
  const stopOn = contract.binding.stopOn;
  if (new Set(stopOn).size !== stopOn.length) {
    out.push(
      issue("binder_duplicate", ["binding", "stopOn"], "a validator instance appears twice"),
    );
  }
  stopOn.forEach((instance, i) => {
    if (!bound.has(instance)) {
      out.push(
        issue(
          "binder_unbound",
          ["binding", "stopOn", i],
          "a stopOn instance is bound to no required requirement",
        ),
      );
    }
  });
  const listed = new Set<string>(stopOn);
  for (const instance of bound) {
    if (!listed.has(instance)) {
      out.push(
        issue(
          "binder_missing",
          ["binding", "stopOn"],
          "a required requirement's oracle is missing from stopOn",
        ),
      );
    }
  }
  return out.length === 0 ? ok(contract) : err(out);
}

/** A value's canonical text, the identity the rules below compare by; the values are schema-checked records. */
const key = (v: unknown): string => {
  const c = canonicalize(v);
  return c.ok ? c.value : JSON.stringify(v);
};

/**
 * The active versions a current revocation leaves (REQ-ARCH-216; SD-038; ADR-076): `active` without
 * the withdrawn ones. A revocation has no member that adds a version, so the result is always a
 * subset of `active`, in its order.
 */
export function narrowBy(active: readonly ImmutableRef[], revocation: Revocation): ImmutableRef[] {
  const withdrawn = new Set(revocation.withdrawn.map(key));
  return active.filter((v) => !withdrawn.has(key(v)));
}

/**
 * The rewind receipt with its enumeration checked, or every issue found (REQ-ARCH-215; X1 §8.1): it
 * names each effect of the rewound suffix once, settled or held unresolved, and as many as the
 * suffix holds; it removes each principal input once. Its schema already admits no other removal.
 */
export function checkRewindReceipt(
  receipt: ContextRewindReceipt,
): Result<ContextRewindReceipt, Issue[]> {
  const out: Issue[] = [];
  const seen = new Set<string>();
  const named: [unknown, (string | number)[]][] = [
    ...receipt.settledSuffix.map((s, i): [unknown, (string | number)[]] => [
      s.effect,
      ["settledSuffix", i, "effect"],
    ]),
    ...receipt.unresolved.map((e, i): [unknown, (string | number)[]] => [e, ["unresolved", i]]),
  ];
  for (const [effect, path] of named) {
    const k = key(effect);
    if (seen.has(k)) {
      out.push(
        issue("rewind_effect_duplicate", path, "an effect of the suffix is named twice", "context"),
      );
    }
    seen.add(k);
  }
  if (seen.size !== receipt.suffix.effects) {
    out.push(
      issue(
        "rewind_receipt_incomplete",
        ["suffix", "effects"],
        "the receipt does not name every effect of the rewound suffix",
        "context",
      ),
    );
  }
  const removed = new Set<string>();
  receipt.removed.forEach((r, i) => {
    if (removed.has(key(r.item))) {
      out.push(
        issue(
          "rewind_removal_duplicate",
          ["removed", i],
          "a principal input is removed twice",
          "context",
        ),
      );
    }
    removed.add(key(r.item));
  });
  return out.length === 0 ? ok(receipt) : err(out);
}
