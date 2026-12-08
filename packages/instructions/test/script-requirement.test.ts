import "./no-network.js";
// T94n.5 deliverable 1 (REQ-DX-110 as a part; ADR-352): the script call's requirement, exported for the
// `skill.script` definition's `requires(args)`. It equals the requirement `scriptEffect` checks a
// proposal against, for a call with arguments and one without, so a proposal built from it is the call's;
// a malformed call or mount refuses `script_invalid`, and a path the file lookup refuses, `path_escape`.
import { type ScriptRequest, type ScriptRun, scriptRequirement } from "@heniochos/instructions";
import { describe, expect, it } from "vitest";
import { FMT_TREE } from "./fixtures/skills.fixture.js";
import { AUTH, rig, scriptRun } from "./skill-support.js";

const SCRIPT: ScriptRequest = {
  path: "scripts/run.sh",
  interpreter: ["/bin/sh"],
  timeoutMs: 5_000,
};
const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

describe("the script call's requirement export (T94n.5 AC1)", () => {
  it("equals the requirement scriptEffect checks, for a call with arguments and one without", async () => {
    const r = await rig({ "a/fmt": FMT_TREE });
    try {
      const cat = await r.skills.catalogue([(await r.admitted("a/fmt", "team")).source]);
      const act = cat.ok
        ? await r.skills.activate(cat.value, {
            by: "principal",
            skill: "team/fmt",
            authSession: AUTH,
          })
        : cat;
      if (!act.ok) {
        throw new Error(act.error.refusal.code);
      }
      for (const request of [SCRIPT, { ...SCRIPT, args: ["--check", "two words"] }]) {
        const s = scriptRun();
        const required = scriptRequirement(request, s.run.mount);
        // A proposal carrying the export's requirement passes scriptEffect's exact-call check.
        const propose: ScriptRun["propose"] = async (intent) => ({
          ...(await s.run.propose(intent)),
          requirements: required.ok ? [required.value] : [],
        });
        const done = await r.skills.script(act.value, request, { ...s.run, propose });
        expect(done.ok).toBe(true);
        const checked = done.ok ? done.value.intent.requirement : undefined;
        expect(required).toEqual({ ok: true, value: checked });
        expect(checked?.scope).toMatchObject({
          commands: [
            [["/bin/sh"], ["/skills/fmt/scripts/run.sh"], ...(request.args ?? []).map((w) => [w])],
          ],
          cwd: { include: ["/skills/fmt"], except: [] },
          network: "none",
        });
      }
    } finally {
      r.done();
    }
  });

  it("refuses a malformed call or mount script_invalid, and a path the file lookup refuses path_escape", () => {
    expect(code(scriptRequirement({ ...SCRIPT, interpreter: ["sh"] }, "/skills/fmt"))).toBe(
      "script_invalid",
    );
    expect(code(scriptRequirement({ ...SCRIPT, args: [""] }, "/skills/fmt"))).toBe(
      "script_invalid",
    );
    expect(code(scriptRequirement(SCRIPT, "skills/fmt"))).toBe("script_invalid");
    for (const path of [
      "../run.sh",
      "/skills/fmt/scripts/run.sh",
      "scripts//run.sh",
      "file:run.sh",
    ]) {
      expect(code(scriptRequirement({ ...SCRIPT, path }, "/skills/fmt"))).toBe("path_escape");
    }
  });
});
