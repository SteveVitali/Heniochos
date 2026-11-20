/**
 * The approval and revocation suite, its C0 slice (REQ-PLAT-420; L7:814 and §7.3; FND-U2-009; T74;
 * ADR-250). It runs one surface, through the same `ApprovalViewAdapter` as `approvalViewSuite`, against
 * one run's mediation, through the `ApprovalHarness` the run's owner binds: the mediator's authorized
 * listing, its answer and its reconciliation, the revocation of an approved approval's grant before its
 * dispatch, and the count of approvals the record has issued. Each check runs on a fresh harness and
 * first shows the listed views with their preview text, as an authorized client's read gives it:
 *
 * - **After an answered request** the re-shown approval keeps no plaintext and no live control, so a
 *   second approval through the surface emits nothing.
 * - **After a revocation** of the approved approval's grant while it is displayed, the re-shown approval
 *   is historically approved with its plaintext and controls cleared, and its dispatch is refused.
 * - **Reconciliation** of an answer whose outcome was lost re-reads the authorized receipt: a replayed
 *   submission gets the same receipt, nothing is re-issued, and the count of issued approvals is
 *   unchanged, also after the revocation.
 *
 * The real surfaces (the headless client, T96, and the plain terminal, T110) run it on LV-04's INJ-04g.
 * An auth change's eviction is `approvalViewSuite`'s.
 */
import type { APPROVAL_SCOPES, ApprovalIntent, ApprovalView } from "@heniochos/contracts/authority";
import type { ApprovalViewAdapter, ViewCheck } from "./approval-view.js";

/** One run's mediation as the suite drives it, with a surface to show it on. The run has one pending approval. */
export interface ApprovalHarness {
  readonly surface: ApprovalViewAdapter;
  /** The scope the suite approves with: one whose approval issues a grant. */
  readonly scope: (typeof APPROVAL_SCOPES)[number];
  /** The views the mediator lists now, for the authenticated principal. */
  list(): Promise<readonly ApprovalView[]>;
  /** The preview text an authorized client read for `approval`. */
  previewText(approval: string): string;
  /** Submits `intent` under the client's operation id; the committed receipt's identity, or undefined. */
  answer(operation: string, intent: ApprovalIntent): Promise<string | undefined>;
  /** Looks up an operation whose outcome the client lost; the authorized receipt's identity, or undefined. */
  reconcile(operation: string): Promise<string | undefined>;
  /** Revokes the grant `approval`'s answer issued, before its dispatch; whether that dispatch is now refused. */
  revoke(approval: string): Promise<boolean>;
  /** How many approvals the record has issued: approved resolutions and issued grants. */
  issued(): Promise<number>;
}

const withText = (h: ApprovalHarness, views: readonly ApprovalView[]) =>
  views.map((v) => ({ ...v, preview: { ...v.preview, text: h.previewText(v.approval) } }));
/** Every input a surface takes on one approval, after which no intent may be emitted. */
const inert = (s: ApprovalViewAdapter, v: ApprovalView) =>
  [
    s.input(v.approval, { kind: "deny" }),
    (s.input(v.approval, { kind: "approve", scope: v.offered[0] ?? "once" }),
    s.input(v.approval, { kind: "confirm" })),
  ].every((x) => x === null);

/** Shows `h`'s pending approval with its text, approves it through the surface and answers it as `operation`. */
async function approveShown(h: ApprovalHarness, operation: string) {
  const [v] = await h.list();
  if (!v) {
    throw new Error("the harness has no pending approval");
  }
  const text = h.previewText(v.approval);
  h.surface.show(withText(h, [v]), v.generation);
  h.surface.input(v.approval, { kind: "approve", scope: h.scope });
  const intent = h.surface.input(v.approval, { kind: "confirm" });
  const receipt = intent ? await h.answer(operation, intent) : undefined;
  return { v, text, intent, receipt };
}
/** Re-shows `h`'s current listing; whether `v` stays without plaintext and without a live control. */
async function cleared(h: ApprovalHarness, v: ApprovalView, text: string) {
  const now = await h.list();
  const shown = h.surface.show(now, now[0]?.generation ?? v.generation);
  const after = now.find((x) => x.approval === v.approval);
  return { after, holds: !!after && !shown.includes(text) && inert(h.surface, after) };
}

/** Runs the suite's checks against fresh harnesses from `make`; every check holds on a conforming surface and mediation. */
export async function approvalRevocationSuite(
  make: () => Promise<ApprovalHarness>,
): Promise<readonly ViewCheck[]> {
  const out: ViewCheck[] = [];
  const check = async (name: string, run: (h: ApprovalHarness) => Promise<boolean>) => {
    let holds: boolean;
    try {
      holds = await run(await make());
    } catch {
      holds = false;
    }
    out.push(Object.freeze({ name, holds }));
  };
  await check(
    "after an answered request no stale plaintext or control state remains displayed",
    async (h) => {
      const a = await approveShown(h, "op-1");
      const c = await cleared(h, a.v, a.text);
      return a.receipt !== undefined && c.holds;
    },
  );
  await check(
    "after a revocation while displayed the approval is historically approved, its plaintext and controls cleared, and its dispatch refused",
    async (h) => {
      const a = await approveShown(h, "op-1");
      h.surface.show(withText(h, await h.list()), a.v.generation);
      const refused = await h.revoke(a.v.approval);
      const c = await cleared(h, a.v, a.text);
      return a.receipt !== undefined && refused && c.after?.state === "approved" && c.holds;
    },
  );
  await check(
    "reconciliation re-reads the authorized receipt without re-issuing or replaying the approval",
    async (h) => {
      const a = await approveShown(h, "op-1");
      const issued = await h.issued();
      const lost = await h.reconcile("op-1");
      const replayed = a.intent ? await h.answer("op-1", a.intent) : undefined;
      const same = await h.issued();
      await h.revoke(a.v.approval);
      const afterRevoke = await h.reconcile("op-1");
      return (
        a.receipt !== undefined &&
        issued > 0 &&
        [lost, replayed, afterRevoke].every((r) => r === a.receipt) &&
        same === issued &&
        (await h.issued()) === issued
      );
    },
  );
  return Object.freeze(out);
}
