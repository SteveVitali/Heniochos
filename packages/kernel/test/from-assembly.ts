import type { Assembly } from "@heniochos/contracts/compose";
import type { PlanBinding } from "@heniochos/contracts/run";
import { type AssemblyDeps, type Kernel, createKernelFromAssembly } from "@heniochos/kernel";

/** A composition's kernel: its plan's binding, its assembly, and each other part's binder output in `deps`. */
export function kernelOf(binding: PlanBinding, assembly: Assembly, deps: AssemblyDeps): Kernel {
  return createKernelFromAssembly(binding, assembly, {
    ...deps,
    // The validator's effect records land on the run under `effects` (D-T87a-6).
    producers: [...(deps.producers ?? []), { part: "effects" }],
  });
}
