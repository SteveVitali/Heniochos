import "./no-network.js";
// T94n.2 deliverable 1 (F3; D-T94j-1 item 2; ADR-339; worker ruling 1 for T94n.2) over T94n's kill
// support. A run whose first step dispatched a granted CHECK (so its placement's probe is recorded) asks
// for an `edit`; its principal approves it through the run's channel, and its holder is killed at the
// group holding the edit's dispatch marker, with no stop recorded. Before the resume, F7's pre-check
// reads the stopped run's resolved approval and an approval it never requested, each refused with the
// head unchanged.
// A PIN, for T94n.2b to convert (BM-TEST-01): the resume binding answers the committed approve through
// the gate's `answer` with T94n's table. It passes re-validation with the folded binding, then the gate
// refuses it `precondition_required` (`reattempt`: an `edit` re-executes only under its first marker's
// precondition, and it has no marker), so nothing is dispatched, the approve stays committed, the effect
// stays `pending_approval`, and the run ends `suspended` `crashed`. The records carry no refusal code
// (the kernel's catch answers the throw); F3's mutant (`binding_changed`) settles the effect `denied`
// instead and fails the pin. Fake credentials only.
import type { RunRef } from "@heniochos/contracts";
import type { AuthenticatedSubmission } from "@heniochos/contracts/authority";
import { describe, expect, it } from "vitest";
import { precheck } from "../src/defaults/composed-engine.js";
import {
  answerPending,
  approvalWorld,
  kindsOf,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import { CHECK, PLACEMENT } from "./composed-support.js";
import { markerOf, resumedBy, writersWith } from "./recovery-support.js";

const EDIT = {
  tool: "edit",
  id: "toolu_2",
  input: { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] },
};
const effectOf = (e: { scope?: unknown }) => (e.scope as { effect?: number } | undefined)?.effect;

describe("an approve committed before a kill, met by the resume binding (deliverable 1; AC1; a pin)", () => {
  it("leaves the approved edit undispatched and pending, and the resume ends suspended crashed (T94n.2b converts this)", async () => {
    const k = await approvalWorld("answered-resume");
    const ask = {
      kind: "fs.write",
      scope: {
        paths: { include: [`${k.w.root}/workspace/src/a.txt`], except: [] },
        mode: "modify",
      },
      mode: "ask",
    };
    const host = { grants: [ask] };
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const at = markerOf("edit");
    let done = false;
    const r = await startAsking(
      k,
      61,
      [[{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }], [EDIT]],
      {
        host,
        backend: { files: { "src/a.txt": "a\n" } },
        edit: (q, d) => [
          q,
          writersWith(d, (g) => (!done && at(g) ? ((done = true), "crash") : "append"), killed),
        ],
      },
    );
    await until(r, suspended);
    await answerPending(r);
    await kill;
    const before = await until(r, () => true);
    const resolved = kindsOf(before, "authority.approval.resolved")[0];
    const request = kindsOf(before, "authority.approval.requested")[0];
    const n = effectOf(request ?? {});
    expect(resolved?.payload).toMatchObject({ resolution: "approved" });
    expect(kindsOf(before, "effects.effect.dispatched").filter((e) => effectOf(e) === n)).toEqual(
      [],
    );

    // F7's pre-check on the stopped run: its resolved approval, and an approval it never requested.
    const store = k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    const { reader } = store.value.ledger;
    const head = await reader.head(r.run);
    const { approval, binding } = request?.payload as { approval: string; binding?: string };
    const submission = (id: string) =>
      ({
        approval: { id },
        binding,
        choice: { approve: true },
      }) as unknown as AuthenticatedSubmission;
    expect(await precheck(reader, r.run as RunRef, "op-p", submission(approval))).toMatchObject({
      ok: true,
      value: { kind: "already-resolved" },
    });
    expect(
      await precheck(reader, r.run as RunRef, "op-q", submission("ap-other-run")),
    ).toMatchObject({
      ok: true,
      value: { kind: "submission-refused", reason: { code: "malformed-submission" } },
    });
    expect(await reader.head(r.run)).toEqual(head);

    const stopped = {
      label: "answered-resume",
      k,
      b: r.b,
      seen: [],
      request: r.request,
      deps: r.deps,
      exit: undefined,
    };
    const resumed = await resumedBy(stopped, [], { host });
    expect(resumed.exit).toEqual({ kind: "suspended", stop: "crashed" });
    const taken = kindsOf(resumed.events, "ledger.run.resumed");
    expect(taken).toHaveLength(1);
    const on = (kind: string) => kindsOf(resumed.events, kind).filter((e) => effectOf(e) === n);
    expect([on("effects.effect.dispatched"), on("effects.effect.settled")]).toEqual([[], []]);
    expect(kindsOf(resumed.events, "authority.approval.resolved")).toHaveLength(1);
    expect(new TextDecoder().decode(r.b.files.get(PLACEMENT)?.get("src/a.txt"))).toBe("a\n");
  });
});
