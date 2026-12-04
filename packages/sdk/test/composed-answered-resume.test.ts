import "./no-network.js";
// T94n.2 deliverable 1 (F3; D-T94j-1 item 2; ADR-339; worker ruling 1 for T94n.2) over T94n's kill
// support. A run whose first step dispatched a granted CHECK (so its placement's probe is recorded) asks
// for an `edit`; its principal approves it through the run's channel, and its holder is killed at the
// group holding the edit's dispatch marker, with no stop recorded. Before the resume, F7's pre-check
// reads the stopped run's resolved approval and an approval it never requested, each refused with the
// head unchanged.
// Converted from T94n.2's pin by T94n.2b (BM-TEST-01; ADR-342): the resume binding answers the committed
// approve through the gate's `answer` with T94n's table. The gate's first attempt reads the edit's
// precondition after the takeover, under the taken-over lease (it has no marker), so the edit is dispatched
// once after re-validation, inside the recorder's window, and the run completes. F3's mutant
// (`binding_changed`) settles the effect `denied`, and the window's mutant has the edit refused `absent`;
// each fails this case. Fake credentials only.
import { createHash } from "node:crypto";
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

describe("an approve committed before a kill, met by the resume binding (T94n.2 deliverable 1; T94n.2b AC4)", () => {
  it("dispatches the approved edit once after the takeover, under the precondition read then, and the run completes", async () => {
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
    expect(resumed.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const taken = kindsOf(resumed.events, "ledger.run.resumed");
    expect(taken).toHaveLength(1);
    const on = (kind: string) => kindsOf(resumed.events, kind).filter((e) => effectOf(e) === n);
    // The approve is the one committed before the stop; the edit is dispatched once, after the takeover.
    expect(kindsOf(resumed.events, "authority.approval.resolved")).toEqual([resolved]);
    const [marker, ...again] = on("effects.effect.dispatched");
    expect(again).toEqual([]);
    expect(marker?.seq).toBeGreaterThan(taken[0]?.seq ?? Infinity);
    // Its marker carries the precondition read after the takeover: the digest of the file as it was.
    const pre = `sha256:${createHash("sha256").update("a\n").digest("hex")}`;
    expect(marker?.payload).toMatchObject({ attempt: 1, precondition: { pre } });
    expect(on("effects.effect.settled").map((e) => e.payload)).toMatchObject([
      { outcome: { kind: "ok" } },
    ]);
    expect(new TextDecoder().decode(r.b.files.get(PLACEMENT)?.get("src/a.txt"))).toBe("b\n");
  });
});
