import "./no-network.js";
// T94d worker rulings 2 and 3 (ADR-303): the materialise hook's copy under the run's real decision
// point. The floor protects paths inside every writable root (`authority`'s `PROTECTED_PATHS`), so the
// hook's write scope is the root less those paths: the real point permits it, and the materialiser
// holds the staged tree to that scope. A manifest holding a protected file fails closed: the
// materialisation is refused, and nothing reaches the protected path. Since T94k it runs in the
// run's `createRun` wrap before the instruction set's compile, so the refusal suspends the run at
// the header, with no command and no model call (ADR-319).
import { existsSync } from "node:fs";
import { PROTECTED_PATHS, normalizeRequirements } from "@heniochos/authority";
import { describe, expect, it } from "vitest";
import { materialized, ofKind } from "./composed-support.js";

const decisions = (events: readonly { kind: string; payload: unknown }[] | undefined) =>
  ofKind((events ?? []) as never, "authority.decision.recorded").map(
    (e) => e.payload as { verdict: string; requirementDigest: string; ruleIds: string[] },
  );

describe("the materialise hook under the run's real decision point (worker rulings 2 and 3)", () => {
  it("asks for the root less the floor's protected paths, is permitted, and materialises once", async () => {
    const { r, root } = await materialized("materialize-ok", 41, { "a.txt": "a\n" });
    expect(r.exit?.outcome).toMatchObject({
      kind: "completed",
      verification: { status: "passed" },
    });
    // The copy's decided requirement: the root, less every protected path under it.
    const scope = {
      include: [`${root}/**`],
      except: Object.values(PROTECTED_PATHS)
        .flat()
        .map((p) => `${root}/${p}`),
    };
    const expected = normalizeRequirements([
      { kind: "fs.write", scope: { paths: scope, mode: "modify" } },
    ]);
    const copy = decisions(r.events).filter(
      (d) => "digest" in expected && d.requirementDigest === expected.digest,
    );
    expect(copy.map((d) => d.verdict)).toEqual(["permit"]);
    expect(ofKind(r.events ?? [], "sandbox.workspace.materialized")).toHaveLength(1);
    expect(existsSync(`${root}/a.txt`)).toBe(true);
  });

  it("fails closed on a manifest holding a floor-protected file: refused at the header, the run suspended, no command, nothing written there", async () => {
    const { k, r, root } = await materialized("materialize-protected", 42, {
      "a.txt": "a\n",
      "AGENTS.md": "fixture instructions\n",
    });
    // The copy is permitted by its decided scope; the materialiser refuses the staged AGENTS.md.
    expect(decisions(r.events).map((d) => d.verdict)).toEqual(["permit"]);
    expect(r.exit).toMatchObject({ kind: "suspended", stop: "recording-degraded" });
    expect(r.b.calls).not.toContain("exec");
    expect(ofKind(r.events ?? [], "model.call.requested")).toHaveLength(0);
    expect(k.bodies).toHaveLength(0);
    expect(ofKind(r.events ?? [], "sandbox.workspace.materialized")).toHaveLength(0);
    expect([existsSync(`${root}/AGENTS.md`), existsSync(`${root}.materializing`)]).toEqual([
      false,
      false,
    ]);
  });
});
