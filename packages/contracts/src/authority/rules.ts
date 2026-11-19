/**
 * The custody guards (SD-036; ADR-058; X1 §7; REQ-ARCH-210): pure contract functions over the
 * generated records, with no I/O. The keystore and data governance call them before acting.
 */
import type { KeyDestructionProof, ScopeFreeze, StoreScope } from "../generated/types.js";

const sameScope = (a: StoreScope, b: StoreScope) =>
  a.deployment === b.deployment &&
  a.tenant === b.tenant &&
  a.store === b.store &&
  a.storeEpoch === b.storeEpoch;

/** Whether `next` may follow `last`, the latest freeze of the same erasure scope: only at a strictly later epoch. A freeze never moves back or repeats. */
export function freezeAdvances(last: ScopeFreeze | undefined, next: ScopeFreeze): boolean {
  if (last === undefined) {
    return true;
  }
  return (
    sameScope(last.scope, next.scope) &&
    last.erasureScope === next.erasureScope &&
    next.epoch > last.epoch
  );
}

/** Whether `proof` covers `freeze`: the same scope, erasure scope and epoch, and a stop and key release for every holder the freeze inventoried. */
export function proofCoversFreeze(freeze: ScopeFreeze, proof: KeyDestructionProof): boolean {
  const proved = new Set(proof.holders.map((h) => h.holder));
  return (
    sameScope(freeze.scope, proof.scope) &&
    freeze.erasureScope === proof.erasureScope &&
    freeze.epoch === proof.epoch &&
    freeze.holders.every((h) => proved.has(h))
  );
}
