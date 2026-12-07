import "./no-network.js";
// T94n.2b deliverable 1 (AC1; ADR-342; ruling 1 for T94n.2b, point 1(b)): `sdk`'s first-attempt read
// for the built-ins, `builtinPrecondition`, reached directly from `src/defaults/` over a stub `coding`
// and a stub reader. Its three answers follow the fresh path's own test (`run-tools.ts`): a precondition;
// the call's own check failed, when `prepare` gives none with the signal not aborted; else no read
// possible, for an aborted signal, a tool outside `REEXECUTED`, arguments it cannot read, or a throw.
import type { ExecHandle } from "@heniochos/contracts/compute";
import { describe, expect, it } from "vitest";
import { builtinPrecondition } from "../src/defaults/run-tools.js";

const ARGS = { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] };
const PRE = { pre: `sha256:${"a".repeat(64)}`, post: `sha256:${"b".repeat(64)}` };
const EXEC = { placement: "exec-t94n2b" } as unknown as ExecHandle;
const intentOf = (tool: string) =>
  ({ tool: { id: tool }, args: { digest: "args" }, timeoutMs: 1_000 }) as never;
/** The reader over a stub store and `coding`, its `prepare` answering `answer` and recording each call. */
function readerOf(
  answer: () => Promise<unknown>,
  stored: { readonly state: string; readonly bytes?: Uint8Array } = {
    state: "ok",
    bytes: new TextEncoder().encode(JSON.stringify(ARGS)),
  },
) {
  const calls: unknown[] = [];
  const read = builtinPrecondition(
    {
      reader: { content: async () => stored, events: () => undefined } as never,
      coding: {
        prepare: async (call: unknown, run: unknown) => (calls.push([call, run]), answer()),
      } as never,
    },
    EXEC,
  );
  return {
    calls,
    read: (tool: string, signal?: AbortSignal) =>
      read({ effect: 2, intent: intentOf(tool), attempt: 1 }, signal ? { signal } : {}),
  };
}

describe("the built-ins' first-attempt read (deliverable 1; AC1)", () => {
  it("answers prepare's precondition, read on the run's placement from the intent's recorded arguments", async () => {
    const r = readerOf(async () => PRE);
    expect(await r.read("edit")).toEqual({ kind: "read", precondition: PRE });
    expect(r.calls).toEqual([[{ tool: "edit", args: ARGS, timeoutMs: 1_000 }, { exec: EXEC }]]);
  });

  it("answers the own check failed when prepare gives none with the signal not aborted", async () => {
    const r = readerOf(async () => undefined);
    expect(await r.read("write", new AbortController().signal)).toEqual({ kind: "check_failed" });
  });

  it("answers no read possible for an aborted signal, another tool, unreadable arguments, or a throw", async () => {
    const aborted = new AbortController();
    aborted.abort();
    const none = readerOf(async () => undefined);
    const other = readerOf(async () => PRE);
    const unread = readerOf(async () => PRE, { state: "erased" });
    const notObject = readerOf(async () => PRE, {
      state: "ok",
      bytes: new TextEncoder().encode("[]"),
    });
    const thrown = readerOf(async () => {
      throw new Error("the read failed");
    });
    expect(
      await Promise.all([
        none.read("edit", aborted.signal),
        other.read("shell"),
        unread.read("edit"),
        notObject.read("edit"),
        thrown.read("edit"),
      ]),
    ).toEqual(Array.from({ length: 5 }, () => ({ kind: "unreadable" })));
    // Nothing is read for a tool outside `REEXECUTED` or for arguments the store cannot give.
    expect([other.calls, unread.calls, notObject.calls]).toEqual([[], [], []]);
  });
});
