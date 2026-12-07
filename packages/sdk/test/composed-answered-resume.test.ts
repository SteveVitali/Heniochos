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
// (`binding_changed`) settles the effect `denied` and fails this case; the window's mutant is
// unobservable here, since a built-in file write carries no authorization (worker ruling 2 for T94n.2b).
// The case also carries deliverable 2's first three constraints (ADR-342): nothing before the takeover,
// one sandbox, and the two reopens' one read of the revocations, through a second imported secret
// granted and revoked before the kill. Fake credentials only.
import { createHash } from "node:crypto";
import { type RunRef, ok } from "@heniochos/contracts";
import type { AuthenticatedSubmission } from "@heniochos/contracts/authority";
import type { ComposedRunDeps } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { precheck } from "../src/defaults/composed-engine.js";
import type { StartedRun } from "../src/defaults/composed-run.js";
import {
  answerPending,
  approvalWorld,
  kindsOf,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import { TOOL_KEY, TOOL_KEY_NAME, stubGrants, stubPreset } from "./broker-support.js";
import { CHECK, NAME, PLACEMENT } from "./composed-support.js";
import { markerOf, resumedBy, writersWith } from "./recovery-support.js";

const EDIT = {
  tool: "edit",
  id: "toolu_2",
  input: { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] },
};
const effectOf = (e: { scope?: unknown }) => (e.scope as { effect?: number } | undefined)?.effect;
/**
 * A second imported secret, granted at the start and revoked on the run's stream before the kill: the
 * tool key, at the stub preset's credentialed route on a port nothing listens on (never reached).
 */
const SECOND = TOOL_KEY_NAME;
const NOWHERE = 9;
const namesOf = (grants: readonly { scope: unknown }[] | undefined) =>
  (grants ?? []).map((g) => (g.scope as { name: string }).name).sort();
/** What the resume's store `acquire` saw at its call, before it delegates (it commits the takeover itself). */
interface AtAcquire {
  readonly head: unknown;
  readonly calls: readonly string[];
  readonly seen: number;
  readonly minted: number;
}
/**
 * The resume's `deps`, watched with test wraps only: the store's `acquire`, checked at its call; the
 * composition's `sandbox` field, counted; and the restarted broker's minted credentials.
 */
function watched(
  d: ComposedRunDeps,
  run: RunRef,
  w: {
    at: AtAcquire[];
    sandboxes: unknown[];
    minted: unknown[];
    check: (head: unknown) => AtAcquire;
  },
): ComposedRunDeps {
  const bound = (t: object, key: string | symbol) => {
    const v: unknown = Reflect.get(t, key, t);
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
  };
  return {
    ...d,
    composition: {
      ...d.composition,
      store: () => {
        const s = d.composition.store();
        if (!s.ok) {
          return s;
        }
        const ledger = new Proxy(s.value.ledger, {
          get: (t, key) =>
            key === "acquire"
              ? async (...a: unknown[]) => {
                  // Read from the resuming store: the drained one before it is closed.
                  w.at.push(w.check(await t.reader.head(run)));
                  return (t.acquire as (...x: unknown[]) => unknown)(...a);
                }
              : bound(t, key),
        });
        return ok({ ...s.value, ledger });
      },
      sandbox: (q) => {
        const made = d.composition.sandbox(q);
        w.sandboxes.push(made.ok ? made.value.provider : undefined);
        return made;
      },
      egress: async (start, e) => {
        const h = await d.composition.egress(start, e);
        return h.ok
          ? ok({
              ...h.value,
              mint: async (p: Parameters<typeof h.value.mint>[0]) => {
                const m = await h.value.mint(p);
                if (m.ok) {
                  w.minted.push(m.value);
                }
                return m;
              },
            })
          : h;
      },
    },
  };
}

describe("an approve committed before a kill, met by the resume binding (T94n.2 deliverable 1; T94n.2b AC4)", () => {
  it("dispatches the approved edit once after the takeover, under the precondition read then, and the run completes", async () => {
    const k = await approvalWorld("answered-resume", {
      env: { [SECOND]: TOOL_KEY },
    });
    const ask = {
      kind: "fs.write",
      scope: {
        paths: { include: [`${k.w.root}/workspace/src/a.txt`], except: [] },
        mode: "modify",
      },
      mode: "ask",
    };
    const host = { grants: [ask, ...stubGrants(NOWHERE)] };
    const seen: unknown[] = [];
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
        // The stub's route is a network grant, which needs the backend's broker hop.
        backend: { files: { "src/a.txt": "a\n" }, seen, brokerHop: true },
        edit: (q, d) => [
          { ...q, placement: { ...q.placement, presets: [stubPreset(NOWHERE)] } },
          writersWith(d, (g) => (!done && at(g) ? ((done = true), "crash") : "append"), killed),
        ],
      },
    );
    await until(r, suspended);
    // The start fingerprinted both secrets; the operator revokes the second's grant on the run's stream.
    expect(k.fingerprinted.map((x) => [...x].sort())).toEqual([[SECOND, NAME].sort()]);
    const authority = r.started.approvals()?.authority;
    const use = authority
      ?.view()
      .grants({ kind: "secret.use" })
      .find((g) => (g.scope as { name?: string }).name === SECOND);
    expect(
      await authority?.revoke((use?.id as unknown as { id: string }).id, "operator"),
    ).toMatchObject({ ok: true });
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
    // Deliverable 2's constraints, watched through the resume's deps (ADR-342).
    const stop = { head, calls: r.b.calls.length, seen: seen.length };
    const w = {
      at: [] as AtAcquire[],
      sandboxes: [] as unknown[],
      minted: [] as unknown[],
      check: (now: unknown): AtAcquire => ({
        head: now,
        calls: r.b.calls.slice(stop.calls),
        seen: seen.length - stop.seen,
        minted: w.minted.length,
      }),
    };
    let again: StartedRun | undefined;
    const resumed = await resumedBy(stopped, [], {
      host,
      // The restarted host imports the same secrets as its start.
      env: { [SECOND]: TOOL_KEY },
      deps: (d) => watched(d, r.run as RunRef, w),
      started: (s) => (again = s),
    });
    expect(resumed.exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    // Nothing before the takeover: at the store's `acquire`, nothing follows the stop on the run's
    // stream, and the backend has seen no call or command and the restarted broker minted nothing.
    expect(w.at[0]).toEqual({ head: stop.head, calls: [], seen: 0, minted: 0 });
    expect(resumed.events[before.length]?.kind).toBe("ledger.run.resumed");
    // One sandbox per run: the resume's one call, whose provider the probe and the commands reach.
    expect(w.sandboxes).toEqual([r.b.provider]);
    expect(r.b.calls.slice(stop.calls)).toEqual(expect.arrayContaining(["resume"]));
    // The two reopens read the same revocations: the restarted broker fingerprints exactly the run's
    // authority's `secret.use` grants, and neither holds the revoked one.
    const grants = namesOf(again?.approvals()?.authority.view().grants({ kind: "secret.use" }));
    expect(resumed.k.fingerprinted.map((x) => [...x].sort())).toEqual([grants]);
    expect(grants).toEqual([NAME]);
    const taken = kindsOf(resumed.events, "ledger.run.resumed");
    expect(taken).toHaveLength(1);
    const on = (kind: string) => kindsOf(resumed.events, kind).filter((e) => effectOf(e) === n);
    // The approve is the one committed before the stop; the edit is dispatched once, after the takeover.
    expect(kindsOf(resumed.events, "authority.approval.resolved")).toEqual([resolved]);
    const markers = on("effects.effect.dispatched");
    expect(markers).toHaveLength(1);
    const marker = markers[0];
    expect(marker?.seq ?? 0).toBeGreaterThan(taken[0]?.seq ?? Infinity);
    // Its marker carries the precondition read after the takeover: the digest of the file as it was.
    const pre = `sha256:${createHash("sha256").update("a\n").digest("hex")}`;
    expect(marker?.payload).toMatchObject({ attempt: 1, precondition: { pre } });
    expect(on("effects.effect.settled").map((e) => e.payload)).toMatchObject([
      { outcome: { kind: "ok" } },
    ]);
    expect(new TextDecoder().decode(r.b.files.get(PLACEMENT)?.get("src/a.txt"))).toBe("b\n");
  });
});
