/**
 * A fresh start's plan resolution (T94o; ADR-365; REQ-SEC-342, REQ-SEC-301, REQ-KRN-216 bound). An
 * identified plan is resolved through compose's `resolvePlan` under the compile options it was
 * compiled with, so each placement is checked against trust and `binding.trust` lists the
 * in-process admission ids beside the plan digest. An unidentified plan keeps `toPlan`'s resolution
 * (ADR-301 decision 1): a component with no digest is never first-party, and no admission names it.
 * Internal.
 */
import { type Digest, type Issue, type Result, type RunRef, ok } from "@heniochos/contracts";
import type { AdmissionReader, AdmittedSubject } from "@heniochos/contracts/authority";
import { type PlanResolution, resolvePlan } from "@heniochos/compose";
import { type CompiledPlan, type DefinitionCompileOptions, compileOptionsOf } from "./assembly.js";

/** What a fresh start resolves its compiled plan with. */
export interface RunPlanInputs {
  readonly run: RunRef;
  /** The options the plan was compiled with, for `resolvePlan`'s compile. */
  readonly options: DefinitionCompileOptions;
  /**
   * The host's digests of the plan's own kinds, the installed release's packages: first-party code.
   */
  readonly firstParty: readonly Digest[];
  /** The run's admission reader (`runTrust`'s), which answers only an active admission. */
  readonly reader: AdmissionReader;
}

/**
 * `compiled`'s resolution for a fresh start of `inputs.run`: compileDefinition's own for an
 * unidentified plan; for an identified one, `resolvePlan`'s, with each component that is not
 * first-party checked against the reader's current admission of its digest, read first by kind. A
 * refused placement answers compose's issues with their paths; nothing is moved or widened.
 */
export async function resolveRunPlan(
  compiled: CompiledPlan,
  inputs: RunPlanInputs,
): Promise<Result<PlanResolution, readonly Issue[]>> {
  if (!compiled.plan.identified) {
    return ok(compiled.resolution);
  }
  const { source } = compiled;
  const components = [
    ...source.components,
    ...(source.overlays ?? []).flatMap((o) => o.components ?? []),
  ];
  const admissions: Record<string, AdmittedSubject> = {};
  for (const c of components) {
    const code = c.implDigest;
    if (code === undefined || inputs.firstParty.includes(code)) {
      continue;
    }
    const current = await inputs.reader.current(code);
    if (current) {
      admissions[c.declaration.kind] = current;
    }
  }
  return resolvePlan(source, {
    ...compileOptionsOf(inputs.options),
    run: inputs.run,
    firstParty: inputs.firstParty,
    admissions,
  });
}
