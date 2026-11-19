// T62 AC3 and AC6 (REQ-SEC-625, -626; SD-119): testkit's `ApprovalView` contract suite run against a
// stand-in adapter per C0 surface (rich, plain, headless) with identical results, every check holding;
// each mutant adapter that breaks one rule of the contract fails the suite; the auth-change checks are
// REQ-SEC-626's C0 slice, a fixture exercise with no live path. Views a real mediator lists render on
// all three with the same exact scope, and a deliberate deny a surface emits is answered as the
// authenticated principal. This NONE (later) row closes at fixture-verified and is not live-verified.
import type { ApprovalView } from "@heniochos/contracts/authority";
import { APPROVAL_SURFACES } from "@heniochos/contracts/authority";
import { approvalViewSuite } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import { mediatorRig } from "./mediator-support.js";
import { askOf, commitment } from "./stage-support.js";
import { type Mutant, standInSurface } from "./surfaces.js";

/** Each mutant and the check of the suite that names the rule it breaks. */
const MUTANTS: readonly (readonly [Mutant, string])[] = [
  [
    "enter-confirms",
    "a stray Enter, a paste or navigation emits nothing and disarms a chosen approval",
  ],
  [
    "paste-confirms",
    "a stray Enter, a paste or navigation emits nothing and disarms a chosen approval",
  ],
  ["drops-exclusions", "every exact scope line is shown verbatim, its exclusions included"],
  ["truncates-preview", "each preview is shown by its reference, and its text whole when shown"],
  [
    "hides-hold-reason",
    "a view whose approval is off emits no approval and shows its typed reason",
  ],
  [
    "keeps-preview-text",
    "an auth change turns controls off and clears preview text while reauthentication fails",
  ],
  [
    "enables-without-reauthentication",
    "an auth change turns controls off and clears preview text while reauthentication fails",
  ],
  [
    "takes-old-generation",
    "only a successful reauthentication re-enables controls, with the refreshed views and the old generation discarded",
  ],
];

describe("the ApprovalView contract suite on every C0 surface (AC3, AC6; REQ-SEC-625, -626)", () => {
  it("runs on the rich, plain and headless stand-ins with identical results, every check holding", async () => {
    expect(APPROVAL_SURFACES).toEqual(["rich", "plain", "headless"]);
    const results = await Promise.all(
      APPROVAL_SURFACES.map((k) => approvalViewSuite(() => standInSurface(k))),
    );
    expect(results[0]?.length).toBe(10);
    for (const r of results) {
      expect(r.filter((c) => !c.holds).map((c) => c.name)).toEqual([]);
    }
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });

  it.each(MUTANTS)(
    "fails a surface that breaks the contract (%s) at the check naming that rule",
    async (mutant, check) => {
      const r = await approvalViewSuite(() => standInSurface("plain", mutant));
      expect(r.filter((c) => !c.holds).map((c) => c.name)).toContain(check);
    },
  );

  it("renders a real mediator's views with the same exact scope on each surface, and a surface's deliberate deny resolves the approval", async () => {
    const m = await mediatorRig();
    const d = askOf(await m.ask());
    const listed = await m.mediator.list(m.session);
    const views = (listed.ok ? listed.value : []) as readonly ApprovalView[];
    const surfaces = APPROVAL_SURFACES.map((k) => standInSurface(k));
    const shown = surfaces.map((s) => s.show(views, (views[0] as ApprovalView).generation));
    for (const out of shown) {
      for (const line of (views[0] as ApprovalView).scope) {
        expect(out).toContain(line);
      }
    }
    const intents = surfaces.map((s) => s.input(d.approval, { kind: "deny" }));
    expect(intents).toEqual(
      APPROVAL_SURFACES.map(() => ({ kind: "deny", approval: d.approval, binding: d.binding })),
    );
    const intent = intents[0] as { approval: string; binding: string };
    const r = await m.mediator.answer(m.session, "op-1", {
      approval: { scope: m.world.ledger.scope, id: intent.approval },
      binding: intent.binding,
      request: commitment(),
      choice: { approve: false, scope: "once" },
    } as never);
    expect(r).toMatchObject({
      ok: true,
      value: { kind: "committed", receipt: { result: "denied" } },
    });
  });
});
