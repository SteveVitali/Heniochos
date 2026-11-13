/**
 * The verification task contract's static rules (SD-041; ADR-067; spec §4.1 REQ-ARCH-217; X1 §8,
 * K6 §4.2–§4.3), pure and total, so the kernel, a hand-rolled loop and an experiment cell agree.
 * `acceptance.required` is the one authoritative required set. Each required id names exactly one
 * requirement with its bound oracle, and `binding.stopOn` lists exactly those oracle instances once
 * each: a missing, extra, duplicate or unbound binder fails. The binder that resolves `stopOn`
 * against an assembly is `verify`'s (T90).
 */
import type { TaskContract } from "../generated/types.js";
import { type Issue, type Result, err, ok } from "../result.js";

const issue = (code: string, path: (string | number)[], message: string): Issue => ({ code: `verify/${code}`, path, message });

/** The repair rounds `maxRounds` allows: it counts the initial round plus repairs, so 3 is the initial round and two repairs. */
export const repairRounds = (maxRounds: number): number => Math.max(0, Math.trunc(maxRounds) - 1);

/** The contract with its binder set checked, or every issue found, by path. */
export function checkTaskContract(contract: TaskContract): Result<TaskContract, Issue[]> {
  const out: Issue[] = [];
  const byId = new Map<string, number>();
  contract.requirements.forEach((r, i) => {
    if (byId.has(r.id)) out.push(issue("requirement_duplicate", ["requirements", i, "id"], "a requirement id appears twice"));
    else byId.set(r.id, i);
  });
  const required = contract.acceptance.required;
  if (new Set(required).size !== required.length) out.push(issue("required_duplicate", ["acceptance", "required"], "a required id appears twice"));
  if (contract.acceptance.class === "verified" && required.length === 0) out.push(issue("required_empty", ["acceptance", "required"], "a verified task needs a nonempty required set"));
  const bound = new Set<string>();
  required.forEach((id, i) => {
    const at = byId.get(id);
    if (at === undefined) out.push(issue("required_unknown", ["acceptance", "required", i], "a required id names no requirement"));
    else bound.add(contract.requirements[at]!.oracle.instance);
  });
  const stopOn = contract.binding.stopOn;
  if (new Set(stopOn).size !== stopOn.length) out.push(issue("binder_duplicate", ["binding", "stopOn"], "a validator instance appears twice"));
  stopOn.forEach((instance, i) => {
    if (!bound.has(instance)) out.push(issue("binder_unbound", ["binding", "stopOn", i], "a stopOn instance is bound to no required requirement"));
  });
  const listed = new Set<string>(stopOn);
  for (const instance of bound) if (!listed.has(instance)) out.push(issue("binder_missing", ["binding", "stopOn"], "a required requirement's oracle is missing from stopOn"));
  return out.length === 0 ? ok(contract) : err(out);
}
