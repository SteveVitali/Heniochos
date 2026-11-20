// T62's stand-in surface adapters for testkit's `ApprovalView` contract suite, one per C0 surface: rich
// terminal, plain (accessible) terminal and headless client. They share one state machine, the contract
// itself, and differ in what they emit: a framed screen, numbered literal lines, and one JSON object per
// approval with the preview by reference only. T96 (headless) and T110 (plain) replace them with their
// real renderers and run the same suite. `mutant` breaks one rule of the contract, for the suite's
// mutant check, and `keeps-stale-plaintext` breaks the approval and revocation suite's (T74). No surface
// here reads a terminal, a clipboard or stdin.
import type { ApprovalIntent, ApprovalView } from "@heniochos/contracts/authority";
import type { ApprovalViewAdapter, Reauthenticate, SurfaceInput } from "@heniochos/testkit";

export type SurfaceKind = "rich" | "plain" | "headless";
export type Mutant =
  | "enter-confirms"
  | "paste-confirms"
  | "drops-exclusions"
  | "keeps-preview-text"
  | "enables-without-reauthentication"
  | "takes-old-generation"
  | "hides-hold-reason"
  | "truncates-preview"
  | "keeps-stale-plaintext";

type Off = "auth_changed" | undefined;
function render(
  kind: SurfaceKind,
  views: readonly ApprovalView[],
  off: Off,
  mutant?: Mutant,
): string {
  const scope = (v: ApprovalView) =>
    mutant === "drops-exclusions" ? v.scope.filter((l) => !l.includes(" except: ")) : v.scope;
  const text = (v: ApprovalView) =>
    v.preview.text === undefined
      ? undefined
      : mutant === "truncates-preview"
        ? v.preview.text.slice(0, 20)
        : v.preview.text;
  const reason = (v: ApprovalView) =>
    off ?? (mutant === "hides-hold-reason" ? undefined : v.controls.reason);
  const history = (v: ApprovalView) =>
    v.history.map(
      (h) =>
        `${h.kind}${h.kind === "answered" ? ` ${h.result} by ${h.decider}` : h.kind === "dispatch-refused" ? ` ${h.code}` : ""} at ${h.record.hash}`,
    );
  if (kind === "headless") {
    return views
      .map((v) =>
        JSON.stringify({
          approval: v.approval,
          state: v.state,
          class: v.class,
          deadline: v.deadline,
          scope: scope(v),
          preview: {
            digest: v.preview.ref.digest,
            byteLength: v.preview.ref.byteLength,
            complete: v.preview.complete,
          },
          controls: off
            ? { deny: false, approve: false, reason: off }
            : { ...v.controls, reason: reason(v) },
          history: history(v),
        }),
      )
      .join("\n");
  }
  const banner = off
    ? ["AUTHENTICATION CHANGED: controls disabled (auth_changed); preview and plaintext cleared"]
    : [];
  if (kind === "plain") {
    const lines = views.flatMap((v) => [
      `Approval ${v.approval}: ${v.state}, class ${v.class}, until ${v.deadline}.`,
      ...scope(v).map((l) => `Scope: ${l}`),
      `Preview: ${v.preview.ref.digest}, ${v.preview.ref.byteLength} bytes, complete.`,
      ...(text(v) !== undefined ? [`Preview text: ${text(v)}`] : []),
      ...history(v).map((h) => `History: ${h}`),
      reason(v)
        ? `Controls off: ${reason(v)}.`
        : `Actions: deny; approve one of ${v.offered.join(", ")}, then confirm.`,
    ]);
    return [...banner, ...lines].map((l, i) => `${i + 1}. ${l}`).join("\n");
  }
  return [
    ...banner,
    ...views.map((v) =>
      [
        `+-- APPROVAL ${v.approval}  ${v.state.toUpperCase()} until ${v.deadline}`,
        `|  Class: ${v.class}   Effect: ${v.effect}   Binding: ${v.binding}`,
        ...scope(v).map((l) => `|  ${l}`),
        `|  Complete preview: ${v.preview.ref.digest} (${v.preview.ref.byteLength} bytes)`,
        ...(text(v) !== undefined ? [`|    ${text(v)}`] : []),
        ...history(v).map((h) => `|  ${h}`),
        reason(v)
          ? `|  [controls off: ${reason(v)}]`
          : `|  [Deny] [Approve selected scope… ${v.offered.join(" / ")}]`,
        "+--",
      ].join("\n"),
    ),
  ].join("\n");
}

/** The stand-in adapter for `kind`, following the contract unless `mutant` names the rule it breaks. */
export function standInSurface(kind: SurfaceKind, mutant?: Mutant): ApprovalViewAdapter {
  let generation = 0;
  let shown: readonly ApprovalView[] = [];
  let off: Off;
  let armed:
    | {
        readonly approval: string;
        readonly binding: ApprovalView["binding"];
        readonly scope: ApprovalView["offered"][number];
      }
    | undefined;
  const emit = () => render(kind, shown, off, mutant);
  const confirm = (approval: string): ApprovalIntent | null => {
    const v = shown.find((x) => x.approval === approval);
    const a = armed;
    armed = undefined;
    return a &&
      v &&
      !off &&
      a.approval === approval &&
      a.binding === v.binding &&
      v.controls.approve
      ? { kind: "approve", approval, binding: a.binding, scope: a.scope }
      : null;
  };
  return {
    surface: kind,
    show(views, g) {
      if (mutant !== "takes-old-generation" && (g < generation || (off && g <= generation))) {
        return emit();
      }
      generation = g;
      off = undefined;
      if (
        armed &&
        !views.some((v) => v.approval === armed?.approval && v.binding === armed.binding)
      ) {
        armed = undefined;
      }
      // The broken surface keeps an approval's earlier preview text where the refreshed view has none (REQ-PLAT-420).
      const kept = (v: ApprovalView) => shown.find((o) => o.approval === v.approval)?.preview.text;
      shown =
        mutant === "keeps-stale-plaintext"
          ? views.map((v) => {
              const text = v.preview.text ?? kept(v);
              return text === undefined ? v : { ...v, preview: { ...v.preview, text } };
            })
          : [...views];
      return emit();
    },
    input(approval, i: SurfaceInput) {
      const v = shown.find((x) => x.approval === approval);
      if (
        i.kind === "confirm" ||
        (mutant === "enter-confirms" && i.kind === "enter") ||
        (mutant === "paste-confirms" && i.kind === "paste")
      ) {
        return confirm(approval);
      }
      if (i.kind === "deny") {
        return (
          (armed = undefined),
          v && !off && v.controls.deny ? { kind: "deny", approval, binding: v.binding } : null
        );
      }
      if (i.kind === "approve") {
        armed =
          v && !off && v.controls.approve && v.offered.includes(i.scope)
            ? { approval, binding: v.binding, scope: i.scope }
            : undefined;
      } else {
        armed = undefined;
      }
      return null;
    },
    async authChanged(reauthenticate: Reauthenticate) {
      off = "auth_changed";
      armed = undefined;
      if (mutant !== "keeps-preview-text") {
        shown = shown.map((v) => ({ ...v, preview: { ref: v.preview.ref, complete: true } }));
      }
      const r = await reauthenticate().catch(() => undefined);
      if (mutant === "enables-without-reauthentication") {
        off = undefined;
      }
      if (!r || !(r.generation > generation)) {
        return emit();
      }
      generation = r.generation;
      off = undefined;
      shown = [...r.views];
      return emit();
    },
  };
}
