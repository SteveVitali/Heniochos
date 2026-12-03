// T94n deliverable 2's `verify` half (ADR-335; ruling 2 for T94n, point 1): `testCommandAttempt` gives the
// test command's own intent and attempt, the ones `createTestCommand` proposes and runs, so a composition's
// recovery re-decides on the requirement `verify` proposes and never on a copy. Its intent's requirement is
// the one in `createTestCommand`'s proposal, and its attempt runs exactly one command, through the given
// handle and under the given fence. Stand-ins only: no socket, file or process.
import type { DispatchPermit, EffectProposal } from "@heniochos/contracts/run";
import { createTestCommand, testCommandAttempt } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { CONFIG, H, HEAD, RUN, receipt, scriptedExec, taskOf, world } from "./support.js";

describe("testCommandAttempt, the test command's own intent and attempt (T94n)", () => {
  it("gives the requirement createTestCommand proposes, and runs exactly one command through the given handle under the given fence", async () => {
    const w = world();
    const proposals: EffectProposal[] = [];
    const command = createTestCommand(CONFIG, {
      ...w.deps,
      propose: async (intent) => {
        const p = await w.deps.propose(intent);
        proposals.push(p);
        return p;
      },
    });
    const requirement = taskOf().requirements[0] as Parameters<typeof command.validate>[0];
    await command.validate(requirement, { run: RUN, head: HEAD, snapshot: H("1") });
    const { exec, calls } = scriptedExec([{ code: 0, stdout: receipt(3, 0) }]);
    const seen: unknown[] = [];
    const fence = { holder: "holder-recovery", generation: 7 } as never;
    const own = testCommandAttempt(CONFIG, {
      exec: {
        ...exec,
        exec: (command, request, options) => (
          seen.push(request.fence),
          exec.exec(command, request, options)
        ),
      },
      fence,
      capture: w.deps.capture,
    });
    const intent = own.intent("validation");
    expect(proposals.map((p) => p.requirements)).toEqual([[intent.requirement]]);
    expect(intent).toEqual(w.intents[0]);
    const signal = new AbortController().signal;
    const facts = { captured: [] };
    const outcome = await own.attempt({ effect: 1, signal } as unknown as DispatchPermit, facts);
    expect(outcome).toMatchObject({ kind: "ok", tool: intent.tool });
    expect(calls).toEqual([`exec ${CONFIG.argv.join(" ")}`]);
    expect(seen).toEqual([fence]);
    expect(facts).toMatchObject({ exit: 0, captured: [expect.anything()] });
  });
});
