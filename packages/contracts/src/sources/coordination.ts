/**
 * The Coordination-plane records of the spawn and delegation seams (SD-041; ADR-066, ADR-067;
 * spec §4.1; A3 §5.2, W1 §3.3, W4 §6.1, X1 §8 and §10), C0 typing of C1 parts: a child run's spawn
 * request, attenuated in capabilities and budget, and W4's delegated assignment, which is
 * `coordination.DelegationTaskContract` and never the verification `TaskContract`. Off the export
 * map (ADR-023).
 */
import { Type } from "typebox";
import { vector } from "./accounting.js";
import { byKind } from "./authority.js";
import { runSpec } from "./harness.js";
import {
  contentDigest,
  contentRef,
  digest,
  eventRef,
  id,
  immutableRef,
  instant,
  object,
  runRef,
  safeUInt,
} from "./identity.js";
import { effectRef, operationRef } from "./run.js";

/** A child run to start: its spec, the capabilities it may hold (each covered by the parent's) and the budget carved for it. */
export const SpawnRequestSchema = object(
  { child: runSpec(), capabilities: Type.Array(byKind()), budget: vector() },
  "heniochos/spawn-request@1",
);
/** W4's immutable delegated work contract: an assignment with its parentage, funding and limits. A task is not a run. */
export const DelegationTaskContractSchema = object(
  {
    task: id("task"),
    owner: id("principal"),
    base: safeUInt(),
    parent: runRef(),
    parentSpawnEffect: effectRef(),
    definition: digest(),
    input: contentRef(),
    inputDigest: contentDigest(),
    resultSchema: digest(),
    domain: immutableRef(),
    authorityCeiling: digest(),
    derivation: eventRef(),
    funding: id("reservation"),
    limits: object({
      expiry: instant(),
      attended: Type.Boolean(),
      depthLeft: safeUInt(),
      spawnsLeft: safeUInt(),
      concurrencyPermit: id("permit"),
    }),
    placement: immutableRef(),
    operation: operationRef(),
  },
  "heniochos/coordination/delegation-task-contract@1",
);

export const coordinationSources = {
  SpawnRequest: SpawnRequestSchema,
  DelegationTaskContract: DelegationTaskContractSchema,
} as const;
