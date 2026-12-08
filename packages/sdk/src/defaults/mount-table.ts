/**
 * The run's skill mount table (T94n.5 deliverable 3; ADR-352): for each skill activated in the run whose
 * tree holds a script, its mount path and tree digest with its materialisation's outcome, materialised or
 * refused with its code. It is internal to `sdk`, and T94n.5a's executor is its one reader. A resumed
 * run's table starts empty.
 */
import type { Digest } from "@heniochos/contracts";

/** One skill's mount: where its admitted tree is, by digest, and whether its copy settled. */
export interface SkillMount {
  readonly mount: string;
  readonly tree: Digest;
  readonly outcome:
    { readonly state: "materialized" } | { readonly state: "refused"; readonly code: string };
}
/** The run's mounts, each by its tree digest. */
export interface MountTable {
  record(mount: SkillMount): void;
  get(tree: Digest): SkillMount | undefined;
}

/** An empty table for one run. */
export function createMountTable(): MountTable {
  const rows = new Map<Digest, SkillMount>();
  return {
    record: (mount) => void rows.set(mount.tree, Object.freeze({ ...mount })),
    get: (tree) => rows.get(tree),
  };
}
