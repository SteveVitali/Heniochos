/**
 * The composed run's trust (T94k.1 deliverable 2; D-T80-5 less its load-facts clause, T94k.2's, and
 * `resolvePlan`'s `binding.trust`, T94o's; ADR-321). At each fresh admission, before the kernel starts:
 * 1. the principal's admission stream is read and folded through `ledger`'s `scopeJournal`, whose writer
 *    context's one producer is `{ part: "trust" }` (ADR-264's A-13), so its facts commit on the
 *    principal's authority stream in the run's store, never the run's own;
 * 2. each admission the run's request configures is identified by digest through the host port's
 *    installed-extension resolver, admitted, and committed when its record is not on the stream yet;
 * 3. every active or superseded admission the configuration no longer lists is recorded `revoked`.
 * A request that carries no configuration reconciles nothing, and a configured extension that cannot
 * be identified or admitted refuses the start. The reader over the same journal is `tools-mcp`'s
 * `McpClientDeps.admissions`, read fresh on each call.
 */
import { type Refusal, type Result, type StoreScope, err, ok, refusal } from "@heniochos/contracts";
import type { AdmissionReader, AdmittedSubject } from "@heniochos/contracts/authority";
import type { DeploymentLayout } from "@heniochos/deployment";
import {
  type AdmissionDecision,
  type ExtensionRef,
  type ExtensionResolver,
  type InstructionFiles,
  admissionReader,
  admit,
  commitAdmission,
  identify,
  readAdmissions,
  reconcileAdmissions,
} from "@heniochos/instructions";
import { type RunLedger, scopeJournal } from "@heniochos/ledger";

/** One admission the principal's configuration states: the extension and the decision, less the identity and scope the admission takes from the verified extension and the run's store. */
export interface ConfiguredAdmission {
  readonly extension: ExtensionRef;
  readonly decision: Omit<AdmissionDecision, "identity" | "scope">;
}
/** What one fresh admission's trust step reads and writes through. */
export interface RunTrustInputs {
  readonly ledger: RunLedger;
  readonly principal: string;
  readonly conversation: string;
  readonly files: InstructionFiles;
  readonly resolver: ExtensionResolver;
  /** The principal's configured admissions; absent, nothing is reconciled. */
  readonly admissions?: readonly ConfiguredAdmission[];
}

/** The installed-extension directory under one installation (ADR-321): beside the layout's `trust/`, never inside a protected root. */
export const extensionsRoot = (layout: DeploymentLayout): string => `${layout.root}/extensions`;

/** Reconciles the principal's configured admissions, then answers the reader over the same journal. */
export async function runTrust(inputs: RunTrustInputs): Promise<Result<AdmissionReader, Refusal>> {
  const journal = scopeJournal(inputs.ledger, {
    producers: [{ part: "trust" }],
    conversation: inputs.conversation,
  });
  const reader = admissionReader(journal, inputs.principal);
  if (inputs.admissions === undefined) {
    return ok(reader);
  }
  const folded = await readAdmissions(journal, inputs.principal);
  if (!folded.ok) {
    return folded;
  }
  const configured = new Set<AdmittedSubject["admission"]>();
  for (const [i, c] of inputs.admissions.entries()) {
    const at = (r: Refusal): Refusal => ({
      ...r,
      path: ["trust", "admissions", i, ...(r.path ?? [])],
    });
    const found = await identify(c.extension, { files: inputs.files, resolver: inputs.resolver });
    if (!found.ok) {
      return err(at(found.error));
    }
    const made = admit({
      ...c.decision,
      identity: found.value.identity,
      scope: journal.scope as StoreScope,
    });
    if (!made.ok) {
      return err(at(made.error));
    }
    const id = made.value.record.admission;
    configured.add(id);
    // A record is never rewritten: one already on the stream, under any status, is not committed again (REC.2).
    if (!folded.value.has(id)) {
      const done = await commitAdmission(journal, inputs.principal, made.value.drafts);
      if (!done.ok) {
        return err(at(done.error));
      }
    }
  }
  const revoked = reconcileAdmissions(folded.value, configured, inputs.principal);
  if (revoked.length > 0) {
    const done = await commitAdmission(journal, inputs.principal, revoked);
    if (!done.ok) {
      return err(refusal(done.error.code, done.error.reason, ["trust", "revoked"]));
    }
  }
  return ok(reader);
}
