/**
 * The headless client's approvals (SD-167; REQ-DX-321's C0 slice; U2 §5's unattended authority; T62's
 * `ApprovalView` contract; ADR-377).
 * - **The renderer.** Each `ApprovalView` is written as one `approval` record: its id, class, deadline
 *   and state, every scope line verbatim, the preview by reference and its completeness (never its
 *   text), the controls with the typed reason of one that is off, and the history item by item. Its
 *   adapter keeps T62's intent state machine, so it passes testkit's `approvalViewSuite`: deny is one
 *   action for the binding shown, and an approval takes an offered scope and a separate confirmation.
 * - **The unattended deny.** The client feeds the adapter one `deny` for each pending approval of its
 *   own run that it saw requested, and sends that intent as `approvals/answer` under a fresh operation
 *   id. It never feeds `approve`, reads no stdin and waits for no deadline; the output shows the
 *   `approval` record, the answer's `receipt` and a stable stderr code naming no eligible mediator.
 * - **The earliest bound** shown is `ledger.longHitl`'s over the definition's resolved envelope.
 */
import {
  type contracts,
  type contractsAuthority,
  type contractsEngine,
  ledger,
} from "@heniochos/sdk";
import type { DefinitionEntry } from "./commands.js";
import type { CliOutput, CliRecordBody } from "./headless-output.js";

type View = contractsAuthority.ApprovalView;
type Intent = contractsAuthority.ApprovalIntent;
type ApprovalRecord = Extract<CliRecordBody, { readonly kind: "approval" }>;
/** One user input on a shown approval, in testkit's `SurfaceInput` form. */
export type ApprovalInput =
  | { readonly kind: "enter" | "navigate" | "deny" | "confirm" }
  | { readonly kind: "paste"; readonly text: string }
  | { readonly kind: "approve"; readonly scope: View["offered"][number] };
/** The headless renderer under T62's contract: each method answers what it emitted. */
export interface HeadlessApprovalSurface {
  readonly surface: "headless";
  /** Shows `views` at auth generation `generation`, one `approval` record per line. */
  show(views: readonly View[], generation: number): string;
  /** One input on one shown approval: the intent it emits, or null. */
  input(approval: string, input: ApprovalInput): Intent | null;
  /** An auth change: every control off until `reauthenticate` answers a newer generation's views. */
  authChanged(
    reauthenticate: () => Promise<
      { readonly generation: number; readonly views: readonly View[] } | undefined
    >,
  ): Promise<string>;
}

/** The stderr code of an approval the client denied: C0 serves no eligible mediator for it. */
export const NO_ELIGIBLE_MEDIATOR = "approval/no-eligible-mediator";

/** The `approval` record of `view`, the preview by reference only; `off` turns every control off. */
export function approvalRecord(view: View, off?: "auth_changed"): ApprovalRecord {
  return {
    kind: "approval",
    approval: view.approval,
    class: view.class,
    deadline: view.deadline,
    state: view.state,
    scope: view.scope,
    preview: view.preview.ref,
    complete: view.preview.complete,
    controls: off ? { deny: false, approve: false, reason: off } : view.controls,
    history: view.history,
  };
}

/** The headless renderer's adapter, with no approval shown yet. */
export function headlessApprovalSurface(): HeadlessApprovalSurface {
  let generation = 0;
  let shown: readonly View[] = [];
  let off: "auth_changed" | undefined;
  let armed: { readonly approval: string; readonly view: View; readonly scope: string } | undefined;
  const emit = () => shown.map((v) => JSON.stringify(approvalRecord(v, off))).join("\n");
  return {
    surface: "headless",
    show(views, g) {
      if (g < generation || (off !== undefined && g <= generation)) {
        return emit();
      }
      generation = g;
      off = undefined;
      shown = [...views];
      // A new binding for the approval an armed choice was made on clears that choice.
      if (!shown.some((v) => v.approval === armed?.approval && v.binding === armed.view.binding)) {
        armed = undefined;
      }
      return emit();
    },
    input(approval, i) {
      const v = off === undefined ? shown.find((x) => x.approval === approval) : undefined;
      const a = armed;
      const isOffered = i.kind === "approve" && v?.controls.approve && v.offered.includes(i.scope);
      armed = isOffered && v ? { approval, view: v, scope: i.scope } : undefined;
      if (i.kind === "deny") {
        return v?.controls.deny ? { kind: "deny", approval, binding: v.binding } : null;
      }
      const isConfirmed = i.kind === "confirm" && a?.approval === approval && v?.controls.approve;
      return isConfirmed && a.view.binding === v.binding
        ? { kind: "approve", approval, binding: v.binding, scope: a.scope as never }
        : null;
    },
    async authChanged(reauthenticate) {
      off = "auth_changed";
      armed = undefined;
      const r = await reauthenticate().catch(() => undefined);
      if (r !== undefined && r.generation > generation) {
        generation = r.generation;
        off = undefined;
        shown = [...r.views];
      }
      return emit();
    },
  };
}

/** The earliest bound on a wait of a run under `entry`'s envelope, as `ledger.longHitl` reads it. */
export function earliestOf(entry: DefinitionEntry | undefined) {
  const read = entry && ledger.longHitl(entry.envelope, {});
  return read?.ok ? read.value.earliest : undefined;
}

/**
 * Denies each pending approval of `run` that `asked` holds, once, through a fresh adapter: its
 * `approval` record with `earliest`, then `approvals/answer` with the view's binding, its `receipt`,
 * and on a success the stderr code. Each approval sent leaves `asked`; each denied one joins `answered`.
 */
export async function denyAsked(
  session: contractsEngine.EngineClient,
  run: contracts.RunRef,
  out: CliOutput,
  seen: { readonly asked: Set<string>; readonly answered: Set<string> },
  earliest: ApprovalRecord["earliest"],
) {
  const listed = await session.approvals.list({ run });
  const views = listed.kind === "result" ? (listed.value.approvals as unknown as View[]) : [];
  const surface = headlessApprovalSurface();
  for (const v of views) {
    const isOurs = v.run.run === run.run && seen.asked.has(v.approval);
    if (!isOurs || v.state !== "pending") {
      continue;
    }
    seen.asked.delete(v.approval);
    surface.show([v], v.generation);
    await out.record({ ...approvalRecord(v), ...(earliest ? { earliest } : {}) });
    const intent = surface.input(v.approval, { kind: "deny" });
    if (intent?.kind !== "deny") {
      continue;
    }
    const operationId = `op-${crypto.randomUUID()}`;
    const { approval, binding } = intent;
    const reply = await session.approvals.answer({
      operationId,
      approval,
      binding,
      answer: "deny",
    });
    const r =
      reply.kind === "result" ? (reply.value as contractsEngine.EngineMutationResult) : null;
    const status =
      r?.class === "success" ? "accepted" : r?.class === "outcome-unknown" ? "unknown" : "refused";
    const refusal =
      reply.kind === "error"
        ? { code: reply.error.data.code, reason: reply.error.message }
        : r?.class === "success"
          ? undefined
          : r && { code: r.refusal.code, reason: r.refusal.reason };
    await out.record({
      kind: "receipt",
      operationId,
      status,
      ...(refusal ? { refusal } : {}),
    });
    if (status === "accepted") {
      seen.answered.add(v.approval);
      await out.diagnose(NO_ELIGIBLE_MEDIATOR);
    }
  }
}
