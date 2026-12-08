import "./loopback.js";
// T94n.2 deliverables 2, 3 and 5 (F6 and the restart dispatch, D-T94j-1 item 1; F7, item 3; the parked
// cancel, D-T94h-1 cut 2; ADR-339; worker rulings 1 and 2 for T94n.2), through the engine's methods over
// the composed run on the SQLite store. Deliverable 2's holder is killed in the lapse form inside its
// second model call and taken over by a fresh engine past the lease's expiry. Deliverable 3's and 5's
// run's first step dispatches a granted CHECK, so its placement's probe is recorded; its next step asks,
// and the run is host-stopped `evicted` at the ask's wait, after the suspension closed the turn
// `awaiting_decision`. A fresh engine over the same world resumes it attended (`runs/resume`); it exits
// `awaiting_decision` with its lease released, the approval listed `route_unavailable`. An answer then
// goes through the pre-check, before any takeover, and on through the write form: a takeover, the
// answer committed by the resume binding through the resumed run's own mediator, the run's own close.
// A `runs/cancel` of the undriven run takes it over through the resumer's cancel and closes it. The
// egress case's command meets an origin-scoped egress ask (test-only policy, `broker-support`'s
// `egressAsk`) and its holder is killed inside the next model call, with no stop recorded; it connects
// only to loopback listeners its test opens. No case stops or kills a run inside the kernel finding's
// window. Fake credentials only.
import { createHash } from "node:crypto";
import net from "node:net";
import { type EventEnvelope, type RunRef, digest } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import { type StartedRun, startRun } from "../src/defaults/composed-run.js";
import { steppedClock } from "@heniochos/testkit";
import type { LocalIdentity } from "@heniochos/authority";
import type { ProbeReport } from "@heniochos/contracts/compute";
import { ASKED, answerPending, asking } from "./approval-support.js";
import {
  CALLER,
  LOOPBACK,
  brokerWorld,
  connectVia,
  credentialsOf,
  egressAsk,
  journalOf,
  probedListener,
} from "./broker-support.js";
import {
  type Backend,
  type Block,
  CHECK,
  PLACEMENT,
  ROUTE_PATH,
  backend,
  depsOf,
  exchange,
  requestOf,
  seamsFor,
} from "./composed-support.js";
import {
  type Answer,
  CODING,
  type EngineWorld,
  LATER,
  engineWorld,
  recordsOf,
  until,
} from "./engine-support.js";
import { leasesOf } from "./lease-support.js";
import { later } from "./live-support.js";
import { writersWith } from "./recovery-support.js";

/** The user layer's ask for modifying `src/a.txt` in the workspace under `root`. */
const fsAsk = (root: string) => ({
  kind: "fs.write",
  mode: "ask",
  scope: { paths: { include: [`${root}/workspace/src/a.txt`], except: [] }, mode: "modify" },
});
type View = {
  approval: string;
  binding: string;
  effect?: number;
  controls?: { reason?: string };
};
const codeOf = (a: Answer) =>
  (a.result as { refusal?: { code?: string } } | undefined)?.refusal?.code ?? a.error?.code;
const ofKind = (es: readonly EventEnvelope[], kind: string) => es.filter((e) => e.kind === kind);
const effectOf = (e: EventEnvelope | undefined) => (e?.scope as { effect?: number })?.effect;
const headOf = async (e: EngineWorld, run: RunRef) => {
  const store = e.k.c.store();
  return store.ok ? store.value.ledger.reader.head(run) : undefined;
};
/** The engine's view of the run's approval once the engine no longer holds the run: its route reads `route_unavailable`. */
async function unheld(e: EngineWorld): Promise<View> {
  for (let turn = 0; turn < 20_000; turn += 1) {
    const listed = await e.call("approvals/list", {});
    const view = (listed.result as { approvals?: View[] } | undefined)?.approvals?.[0];
    if (view?.controls?.reason === "route_unavailable") {
      return view;
    }
    // A turn of the event loop, never a wall-clock wait: the resumed drive's exit settles meanwhile.
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error("the engine still holds the run");
}
/** Once the run's drive has exited: it is closed, or its lease is released. */
async function exited(e: EngineWorld, run: RunRef) {
  const store = e.k.c.store();
  for (let turn = 0; turn < 200_000; turn += 1) {
    const open = store.ok ? await store.value.ledger.open() : [];
    const lease = open.find((o) => o.run.run === run.run)?.lease;
    if (lease === undefined || lease === "released") {
      return;
    }
    // A turn of the event loop, never a wall-clock wait.
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error("the run's drive has not exited");
}
/** Run `n` asking `call`, host-stopped `evicted` at the ask's wait, then resumed attended by a fresh engine, which no longer holds it. */
async function parked(label: string, n: number, call: Block, edits = false) {
  const first = await engineWorld(label);
  const b: Backend = backend({ files: { "src/a.txt": "a\n" } });
  const host = asking(first.k, { grants: edits ? [fsAsk(first.k.w.root)] : [] });
  first.k.script([
    exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }]),
    exchange(ROUTE_PATH, [call]),
    ...Array.from({ length: 4 }, () => exchange(ROUTE_PATH)),
  ]);
  const q = requestOf(first.k.w, n, CODING);
  const definitionDigest = digest(CODING);
  const started = await startRun(q, depsOf(first.k, seamsFor({ history: [] }), b, host), {
    ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
    channel: () => true,
  });
  if (!started.ok) {
    throw new Error(JSON.stringify(started.error));
  }
  await until(first.k, q.run, (es) => es.some((x) => x.kind === "ledger.run.suspended"));
  started.value.run.handle.stop("evicted");
  expect(await started.value.run.handle.exit).toMatchObject({ kind: "suspended", stop: "evicted" });
  await first.k.c.drain(LATER);
  const e = await engineWorld(label, { w: first.k.w });
  [e.host, e.backend] = [host, b];
  const resumed = await e.call("runs/resume", {
    operationId: "op-r",
    run: q.run,
    expectedHead: await headOf(e, q.run),
  });
  expect(resumed.result?.class).toBe("success");
  return { e, run: q.run, view: await unheld(e) };
}
const answer = (
  e: EngineWorld,
  view: View,
  choice: "approve" | "deny",
  id: string,
  binding?: string,
  scope?: "run",
) =>
  e.call("approvals/answer", {
    operationId: id,
    approval: view.approval,
    binding: binding ?? view.binding,
    answer: choice,
    ...(scope ? { scope } : {}),
  });
/**
 * Answers `approval` `approve` at run scope through the run's own channel while the engine holds the
 * run, then waits until its stage B is settled and, once issued, its version is pushed (worker ruling 3
 * for T94n.2b). Each wait is a bounded number of event-loop turns, never a wall-clock wait.
 */
async function answeredLive(e: EngineWorld, run: RunRef, approval: string): Promise<Answer> {
  let view: View | undefined;
  for (let turn = 0; turn < 20_000 && !view; turn += 1) {
    const listed = await e.call("approvals/list", {});
    view = (listed.result as { approvals?: View[] } | undefined)?.approvals?.find(
      (x) => x.approval === approval,
    );
    await new Promise((resolve) => setImmediate(resolve));
  }
  const answered = await answer(
    e,
    view ?? { approval, binding: "" },
    "approve",
    "op-b",
    undefined,
    "run",
  );
  const settled = async () =>
    (await journalOf(e.k)).find(
      (x) =>
        (x.kind === "authority.issuance.issued" || x.kind === "authority.issuance.refused") &&
        (x.payload as { key?: { approval?: string } }).key?.approval === approval,
    );
  let issued: EventEnvelope | undefined;
  for (let turn = 0; turn < 200_000 && !issued; turn += 1) {
    issued = await settled();
    await new Promise((resolve) => setImmediate(resolve));
  }
  if (issued?.kind === "authority.issuance.issued") {
    const resolvedAt = async () =>
      ofKind(await recordsOf(e.k, run), "authority.approval.resolved").find(
        (x) => (x.payload as { approval?: string }).approval === approval,
      )?.seq ?? Infinity;
    // The push: the version carrying B's grant, loaded for the dispatch that holds the placement.
    for (let turn = 0; turn < 200_000; turn += 1) {
      const at = await resolvedAt();
      const records = await recordsOf(e.k, run);
      if (records.some((x) => x.kind === "egress.policy.loaded" && x.seq > at)) {
        break;
      }
      await new Promise((resolve) => setImmediate(resolve));
    }
  }
  return answered;
}
/** Calls `go` and asserts it appended nothing: the run's head is unchanged, and no takeover was recorded. */
async function nothingAppended(e: EngineWorld, run: RunRef, go: () => Promise<Answer>) {
  const before = await headOf(e, run);
  const a = await go();
  expect(await headOf(e, run)).toEqual(before);
  return codeOf(a);
}

describe("F7: an answer to a run with no lease (deliverable 3; AC3)", () => {
  it("refuses a stale binding and a shell approve before any takeover, and commits a deny after a new takeover, settling the call denied", async () => {
    const shell = { tool: "shell", id: "toolu_2", input: { argv: [ASKED] } };
    const { e, run, view } = await parked("held-deny", 1, shell);
    const stale = `sha256:${"0".repeat(64)}`;
    expect(await nothingAppended(e, run, () => answer(e, view, "approve", "op-1", stale))).toBe(
      "answer_binding_mismatch",
    );
    // T94n's table cannot rebuild a `shell` step: its approve is refused before any takeover.
    expect(await nothingAppended(e, run, () => answer(e, view, "approve", "op-2"))).toBe(
      "recovery_unsupported",
    );
    const denied = await answer(e, view, "deny", "op-3");
    expect(denied.result?.class).toBe("success");
    await exited(e, run);
    const records = await recordsOf(e.k, run);
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
    const taken = ofKind(records, "ledger.run.resumed");
    const resolved = ofKind(records, "authority.approval.resolved");
    // The answer committed after the answer's own takeover, the run's second, under its fence.
    expect(taken).toHaveLength(2);
    expect(resolved.map((x) => [x.seq > (taken[1]?.seq ?? Infinity), x.payload])).toMatchObject([
      [true, { resolution: "denied" }],
    ]);
    const n = effectOf(ofKind(records, "authority.approval.requested")[0]);
    const settled = ofKind(records, "effects.effect.settled").filter((x) => effectOf(x) === n);
    expect(settled.map((x) => (x.payload as { outcome: { kind: string } }).outcome.kind)).toEqual([
      "denied",
    ]);
  });
});

/** The ask for `src/a.txt`'s edit, `a` to `b`. */
const EDIT = {
  tool: "edit",
  id: "toolu_2",
  input: { path: "src/a.txt", edits: [{ old_text: "a", new_text: "b" }] },
};
const PRE_A = `sha256:${createHash("sha256").update("a\n").digest("hex")}`;
const text = (b: Backend) => new TextDecoder().decode(b.files.get(PLACEMENT)?.get("src/a.txt"));

describe("F7's held approve, dispatched after the takeover (T94n.2b deliverable 5; AC5)", () => {
  it("commits a held edit approve after a new takeover and dispatches it once through the taken-over writer, under the precondition read then", async () => {
    const { e, run, view } = await parked("held-approve", 1, EDIT, true);
    const approved = await answer(e, view, "approve", "op-1");
    expect(approved.result?.class).toBe("success");
    await exited(e, run);
    const records = await recordsOf(e.k, run);
    // The run goes on through its own hand-over and completes.
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
    const taken = ofKind(records, "ledger.run.resumed");
    const resolved = ofKind(records, "authority.approval.resolved");
    expect(taken).toHaveLength(2);
    expect(resolved.map((x) => [x.seq > (taken[1]?.seq ?? Infinity), x.payload])).toMatchObject([
      [true, { resolution: "approved" }],
    ]);
    const n = effectOf(ofKind(records, "authority.approval.requested")[0]);
    const on = (kind: string) => ofKind(records, kind).filter((x) => effectOf(x) === n);
    // One marker, after the approve, under the answer's takeover's fence, with the precondition read then.
    const markers = on("effects.effect.dispatched");
    expect(markers).toHaveLength(1);
    expect((markers[0]?.seq ?? 0) > (resolved[0]?.seq ?? Infinity)).toBe(true);
    const fence = (taken[1]?.payload as { fence?: number } | undefined)?.fence;
    expect(markers[0]?.payload).toMatchObject({ attempt: 1, fence, precondition: { pre: PRE_A } });
    const settled = on("effects.effect.settled").map((x) => x.payload as { outcome: object });
    expect(settled.map((x) => x.outcome)).toMatchObject([{ kind: "ok" }]);
    expect(text(e.backend)).toBe("b\n");
  });

  it("settles a held edit approve abandoned after the takeover when its own check fails, and the run goes on with a result for the call", async () => {
    const { e, run, view } = await parked("held-own-check", 1, EDIT, true);
    // The file no longer holds the edit's old text when the run is taken over again.
    e.backend.files.get(PLACEMENT)?.set("src/a.txt", new TextEncoder().encode("z\n"));
    const sent = e.k.bodies.length;
    const approved = await answer(e, view, "approve", "op-1");
    expect(approved.result?.class).toBe("success");
    await exited(e, run);
    const records = await recordsOf(e.k, run);
    const taken = ofKind(records, "ledger.run.resumed");
    expect(taken).toHaveLength(2);
    const after = records.filter((x) => x.seq > (taken[1]?.seq ?? Infinity));
    // No crash and no park: the binding returned, and the run completed through its own hand-over.
    expect(after.filter((x) => /^ledger\.run\.(suspended|parked)$/u.test(x.kind))).toEqual([]);
    expect(records.at(-1)?.kind).toBe("ledger.run.completed");
    const n = effectOf(ofKind(records, "authority.approval.requested")[0]);
    const on = (kind: string) => after.filter((x) => x.kind === kind && effectOf(x) === n);
    expect(ofKind(after, "authority.approval.resolved").map((x) => x.payload)).toMatchObject([
      { resolution: "approved" },
    ]);
    expect(on("effects.effect.dispatched")).toEqual([]);
    expect(on("effects.effect.settled").map((x) => x.payload)).toMatchObject([
      { outcome: { kind: "abandoned", reason: "cancelled" } },
    ]);
    expect(text(e.backend)).toBe("z\n");
    // The next request carries the call's result: its typed answer, never the call with none.
    const next = JSON.parse(new TextDecoder().decode(e.k.bodies[sent])) as {
      messages?: { content?: unknown }[];
    };
    const results = (next.messages ?? [])
      .flatMap((m) => (Array.isArray(m.content) ? (m.content as Record<string, unknown>[]) : []))
      .filter((b) => b.type === "tool_result" && b.tool_use_id === "toolu_2");
    expect(results).toHaveLength(1);
    expect(JSON.stringify(results[0])).toContain("abandoned");
  });
});

describe("the parked cancel (deliverable 5; AC5)", () => {
  it("refuses a shell approve recovery_unsupported, cancels the undriven run through the resumer's cancel, and refuses an answer to its approval closed", async () => {
    // A `shell` ask since T94n.2b, whose held `edit` approve is dispatched after the takeover (ADR-342).
    const shell = { tool: "shell", id: "toolu_2", input: { argv: [ASKED] } };
    const { e, run, view } = await parked("parked-cancel", 1, shell);
    // T94n's table cannot rebuild a `shell` step: its approve is refused before any takeover.
    expect(await nothingAppended(e, run, () => answer(e, view, "approve", "op-1"))).toBe(
      "recovery_unsupported",
    );
    const before = await recordsOf(e.k, run);
    const cancelled = await e.call("runs/cancel", {
      operationId: "op-c",
      run,
      reason: "not needed",
    });
    expect(cancelled.result).toMatchObject({
      class: "success",
      receipt: { result: { terminal: "cancelled" } },
    });
    const records = await recordsOf(e.k, run);
    const after = records.slice(before.length);
    const end = after.at(-1) as EventEnvelope;
    expect([after[0]?.kind, end.kind]).toEqual(["ledger.run.resumed", "ledger.run.cancelled"]);
    // The cancel's takeover checks the code as the resume's did (REQ-RUN-404).
    const code = (x?: EventEnvelope) => (x?.payload as { resume?: { code?: object } }).resume?.code;
    expect(code(after[0])).toEqual(code(ofKind(before, "ledger.run.resumed")[0]));
    // The pending call settles `abandoned` in the closing group, before the terminal; nothing is retried.
    const n = effectOf(ofKind(records, "authority.approval.requested")[0]);
    const closing = after.filter((x) => x.commit === end.commit);
    expect(closing.map((x) => [x.kind, effectOf(x)])).toEqual([
      ["effects.effect.settled", n],
      ["ledger.run.cancelled", undefined],
    ]);
    expect(closing[0]?.payload).toMatchObject({
      outcome: { kind: "abandoned", reason: "run_ended" },
    });
    expect(ofKind(after, "effects.effect.dispatched")).toEqual([]);
    // The reason is captured content of the run's own scope, read back through the store.
    const store = e.k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    const reason = (end.payload as { reason: { erasureScope: unknown } }).reason;
    const read = await store.value.ledger.reader.content(reason as never);
    expect(read.state === "ok" && new TextDecoder().decode(read.bytes)).toBe("not needed");
    const scope = await store.value.ledger.reader.erasureScope(run);
    expect(reason.erasureScope).toBe(scope.erasureScope);
    // No lease of the run is open, and the takeover's build loaded and minted nothing.
    expect((await store.value.ledger.open()).some((o) => o.run.run === run.run)).toBe(false);
    expect(
      after.filter((x) => /^secrets\.placement\.minted|^egress\.policy\./u.test(x.kind)),
    ).toEqual([]);
    // The cancelled run's approval, still listed, is refused at the pre-check, nothing appended.
    expect(await nothingAppended(e, run, () => answer(e, view, "deny", "op-2"))).toBe("closed");
  });

  it("refuses a retention-expired run's cancel at T84's gate, appending nothing", async () => {
    const shell = { tool: "shell", id: "toolu_2", input: { argv: [ASKED] } };
    const { e, run } = await parked("cancel-retention", 1, shell);
    await e.k.c.drain(LATER);
    const later = await engineWorld("cancel-retention", {
      w: e.k.w,
      clock: { now: () => Date.now() + 400 * 86_400_000 },
    });
    const before = await recordsOf(later.k, run);
    const a = await later.call("runs/cancel", { operationId: "op-c", run, reason: "late" });
    expect(codeOf(a)).toBe("retention_expired");
    expect(await recordsOf(later.k, run)).toHaveLength(before.length);
  });
});

/** A loopback listener no rule names, counting the connections it accepts. */
async function target(): Promise<{ readonly at: string; readonly accepted: () => number }> {
  let n = 0;
  const server = net.createServer((x) => ((n += 1), x.destroy()));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => server.close(resolve)));
  const { port } = server.address() as net.AddressInfo;
  return { at: `127.0.0.1:${String(port)}`, accepted: () => n };
}

describe("the egress resume case (deliverable 3; AC3)", () => {
  it("keeps a crashed run's egress ask pending, answers it through the form, issues stage B on the resumed run and passes the retry through the restarted broker", async () => {
    const { k, time } = await brokerWorld("egress-resume");
    const t = await target();
    const seen: { status: number; refusal?: string; approval?: string }[] = [];
    // Leg 2 (worker ruling 3 for T94n.2b): on the resumed run, the dispatch's own ask is answered live
    // through the run's channel, then retried inside that same dispatch.
    const live: { e?: EngineWorld; accepted?: number; answered?: Answer; retry?: unknown } = {};
    const b = backend({
      brokerHop: true,
      programs: {
        [CALLER]: async (_o, request, echo) => {
          const token = credentialsOf(request)?.routeToken ?? "";
          // The listener the run's compiled `exec` profile names, the restarted one's on the resume (test support).
          const asked = await connectVia(probedListener(b), token, t.at);
          seen.push(asked);
          if (live.e && asked.approval) {
            live.accepted = t.accepted();
            live.answered = await answeredLive(live.e, q.run as RunRef, asked.approval);
            live.retry = await connectVia(probedListener(b), token, t.at);
          }
          return echo?.("called");
        },
      },
    });
    const q = requestOf(k.w, 71, CODING);
    // The command's gate ordinal is 1: no effect precedes it. Leg 2's ask is the resumed run's next
    // command, ordinal 2: a matched `ask` grant's mint is carved out of it, and a `net.connect` grant
    // names its origin effect (ADR-318 decision 4), so it has its own test-only grant.
    const host = {
      programs: [CALLER],
      grants: [LOOPBACK, egressAsk(q.run as RunRef, 1, t.at), egressAsk(q.run as RunRef, 2, t.at)],
    };
    const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CALLER] } });
    k.script([
      exchange(ROUTE_PATH, [shell("toolu_1")]),
      ...Array.from({ length: 3 }, () => exchange(ROUTE_PATH)),
    ]);
    // The kill: the second group holding `model.call.completed`, the next model call's, with no stop.
    let calls = 0;
    const second = (g: readonly EventDraft[]) =>
      g.some((d) => d.kind === "model.call.completed") && (calls += 1) === 2;
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const deps = writersWith(
      depsOf(k, seamsFor({ history: [] }), b, host),
      (g) => (second(g) ? "crash" : "append"),
      killed,
    );
    const definitionDigest = digest(CODING);
    const started = await startRun(q, deps, {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
      channel: () => true,
    });
    expect(started.ok).toBe(true);
    await kill;
    expect(seen).toMatchObject([{ status: 403, refusal: "approval_required" }]);
    await k.c.drain(LATER);
    const e = await engineWorld("egress-resume", { w: k.w, clock: time.clock });
    [e.host, e.backend] = [host, b];
    live.e = e;
    e.k.script([
      exchange(ROUTE_PATH, [shell("toolu_2")]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const run = q.run as RunRef;
    const resumed = await e.call("runs/resume", {
      operationId: "op-r",
      run,
      expectedHead: await headOf(e, run),
    });
    expect(resumed.result?.class).toBe("success");
    const view = await unheld(e);
    // Resumed attended, the run keeps the egress ask pending: the binding's count takes it in.
    expect(view.effect).toBe(1);
    const kept = await recordsOf(e.k, run);
    const answered = await answer(e, view, "approve", "op-a", undefined, "run");
    expect(answered.result?.class).toBe("success");
    await exited(e, run);
    const records = await recordsOf(e.k, run);
    const taken = ofKind(records.slice(kept.length), "ledger.run.resumed")[0];
    const resolved = ofKind(records, "authority.approval.resolved");
    // The answer before the stop's, then leg 2's live one (worker ruling 3 for T94n.2b).
    expect(resolved.map((x) => x.seq > (taken?.seq ?? Infinity))).toEqual([true, true]);
    expect(resolved.map((x) => (x.payload as { approval: string }).approval)).toEqual([
      view.approval,
      seen[1]?.approval,
    ]);
    // Converted from T94n.2's pin by T94n.2b (BM-TEST-01; ADR-342): stage B, issued in the binding through
    // the run's one continuation, is judged by the authority reopened over the restarted broker's endpoint,
    // the broker's egress enforcer and the run's backend. One issuance, for the run's own approval and
    // its origin effect, then the version carrying its grant pushed to the restarted broker. Leg 2's
    // follows it, for its own approval (below).
    const journal = await journalOf(e.k);
    const issuance = journal.filter((x) => x.kind.startsWith("authority.issuance."));
    const shapeOf = (x: EventEnvelope) => [x.kind, (x.payload as { code?: string }).code];
    const forApproval = (approval: string | undefined) =>
      issuance.filter(
        (x) => (x.payload as { key?: { approval?: string } }).key?.approval === approval,
      );
    expect(issuance.map(shapeOf)).toEqual([
      ["authority.issuance.pending", undefined],
      ["authority.issuance.issued", undefined],
      ["authority.issuance.pending", undefined],
      ["authority.issuance.issued", undefined],
    ]);
    expect(forApproval(view.approval).map(shapeOf)).toEqual(issuance.slice(0, 2).map(shapeOf));
    expect(issuance[1]?.payload).toMatchObject({ key: { approval: view.approval }, effect: 1 });
    const exec = ofKind(records, "egress.policy.loaded").filter(
      (x) => (x.payload as { placement: string }).placement === "exec-t94c",
    );
    const versionOf = (x: EventEnvelope | undefined) =>
      (x?.payload as { version?: number })?.version;
    const before = exec.filter((x) => x.seq < (resolved[0]?.seq ?? 0));
    const after = exec.filter((x) => x.seq > (resolved[0]?.seq ?? Infinity));
    expect(versionOf(after[0])).toBeGreaterThan(versionOf(before.at(-1)) ?? Infinity);
    // Leg 1 (worker ruling 3 for T94n.2b; W2): B's grant names its origin, effect 1, which settled
    // before the kill. The resumed run's next CALLER dispatch, effect 2, reaches the restarted broker,
    // is decided at the pushed version and is asked again under its own origin, with nothing accepted.
    const decided = ofKind(records, "egress.request.decided").filter(
      (x) => x.seq > (taken?.seq ?? 0),
    );
    const reasked = decided[0]?.payload as Record<string, unknown> | undefined;
    expect(reasked).toMatchObject({
      origin: 2,
      policyVersion: versionOf(after[0]),
      verdict: "ask",
      basis: "approval_required",
      approval: seen[1]?.approval,
      // The restarted broker's first refusal under the kept turn (ADR-337 decision 5).
      refusals: 1,
    });
    expect(seen[1]).toMatchObject({ status: 403, refusal: "approval_required" });
    expect(seen[1]?.approval).not.toBe(view.approval);
    expect(live.accepted).toBe(0);
    // Leg 2: that approval, answered live through the run's own channel, issues stage B once for
    // origin 2 through the reopened authority, pushed to the dispatch that holds the placement; the
    // retry inside that dispatch passes through the restarted broker: 200.
    expect(live.answered?.result?.class).toBe("success");
    expect(forApproval(seen[1]?.approval).map(shapeOf)).toEqual(issuance.slice(2).map(shapeOf));
    expect(issuance[3]?.payload).toMatchObject({ key: { approval: seen[1]?.approval }, effect: 2 });
    const resolved2 = ofKind(records, "authority.approval.resolved")[1];
    const pushed2 = exec.find((x) => x.seq > (resolved2?.seq ?? Infinity));
    expect(versionOf(pushed2)).toBeGreaterThan(versionOf(after[0]) ?? Infinity);
    expect(live.retry).toMatchObject({ status: 200 });
    expect(seen).toHaveLength(2);
    expect(t.accepted()).toBe(1);
    expect(ofKind(records, "ledger.run.completed")).toHaveLength(1);
    // ADR-335 decision 10, over each leg's span: no model-placement lease or renewal is recorded
    // between stage B's push and the kernel guard's next record. No model policy is forwarded on a
    // resume (T94n.9's), so the restarted broker holds no lease, and no lease reservation is released.
    const guard = (from: number) =>
      records.find((x) => x.seq > from && x.kind.startsWith("budget."))?.seq ?? Infinity;
    for (const from of [resolved[0]?.seq ?? Infinity, pushed2?.seq ?? Infinity]) {
      const span = records.filter((x) => x.seq > from && x.seq < guard(from));
      expect(leasesOf(span)).toEqual([]);
    }
    expect(leasesOf(records)).toEqual([]);
    const released = ofKind(records, "budget.reservation.released").map(
      (x) => (x.payload as { reservation: string }).reservation,
    );
    expect(released.filter((x) => x.startsWith("lease-"))).toEqual([]);
  });

  it("refuses on the resumed run, with the same code from the same probe reports, a stage-B issue the fresh run's check refuses (the parity case)", async () => {
    // T94n.2b deliverable 2 (ADR-342): the run's own backend probes the pending profile live on both. Once
    // the ask is recorded, the fixture backend's probe reports `net` partial: a dimension not enforced.
    const degraded = { on: false, fresh: [] as unknown[], resumed: [] as unknown[] };
    const at = (into: unknown[]) => (r: ProbeReport) => {
      if (!degraded.on) {
        return r;
      }
      const out = {
        ...r,
        dimensions: { ...r.dimensions, net: { state: "partial", prerequisite: "helper_missing" } },
      } as ProbeReport;
      into.push(out.dimensions);
      return out;
    };
    const refusedOf = async (k: Pick<EngineWorld["k"], "c">) =>
      (await journalOf(k))
        .filter((x) => x.kind.startsWith("authority.issuance."))
        .map((x) => [x.kind, (x.payload as { code?: string }).code]);
    const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CALLER] } });
    const definitionDigest = digest(CODING);

    // The fresh run: its command's own ask, answered at run scope through its channel inside the dispatch.
    const fresh = await brokerWorld("egress-parity-fresh");
    const t1 = await target();
    const q1 = requestOf(fresh.k.w, 73, CODING);
    const live: { started?: StartedRun; identity?: LocalIdentity } = {};
    const b1: Backend = backend({
      brokerHop: true,
      report: at(degraded.fresh),
      programs: {
        [CALLER]: async (_o, request, echo) => {
          const token = credentialsOf(request)?.routeToken ?? "";
          await connectVia(probedListener(b1), token, t1.at);
          degraded.on = true;
          await answerPending(
            { started: live.started as StartedRun, identity: live.identity as LocalIdentity },
            { scope: "run", operation: "op-f" },
          );
          await live.started?.egress?.idle();
          degraded.on = false;
          return echo?.("called");
        },
      },
    });
    fresh.k.script([
      exchange(ROUTE_PATH, [shell("toolu_1")]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const host1 = { programs: [CALLER], grants: [LOOPBACK, egressAsk(q1.run as RunRef, 1, t1.at)] };
    const deps1 = depsOf(fresh.k, seamsFor({ history: [] }), b1, host1);
    live.identity = deps1.identity as LocalIdentity;
    const s1 = await startRun(q1, deps1, {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
      channel: () => true,
    });
    if (!s1.ok) {
      throw new Error(JSON.stringify(s1.error));
    }
    live.started = s1.value;
    await s1.value.run.handle.exit;

    // The resumed run: the egress resume case's set-up, the probe degraded before the resume.
    const { k, time } = await brokerWorld("egress-parity-resumed");
    const t2 = await target();
    const b2: Backend = backend({
      brokerHop: true,
      report: at(degraded.resumed),
      programs: {
        [CALLER]: async (_o, request, echo) => {
          const token = credentialsOf(request)?.routeToken ?? "";
          await connectVia(probedListener(b2), token, t2.at);
          return echo?.("called");
        },
      },
    });
    const q2 = requestOf(k.w, 74, CODING);
    const host2 = { programs: [CALLER], grants: [LOOPBACK, egressAsk(q2.run as RunRef, 1, t2.at)] };
    k.script([
      exchange(ROUTE_PATH, [shell("toolu_1")]),
      ...Array.from({ length: 3 }, () => exchange(ROUTE_PATH)),
    ]);
    let calls = 0;
    const second = (g: readonly EventDraft[]) =>
      g.some((d) => d.kind === "model.call.completed") && (calls += 1) === 2;
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const deps2 = writersWith(
      depsOf(k, seamsFor({ history: [] }), b2, host2),
      (g) => (second(g) ? "crash" : "append"),
      killed,
    );
    const s2 = await startRun(q2, deps2, {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
      channel: () => true,
    });
    expect(s2.ok).toBe(true);
    await kill;
    await k.c.drain(LATER);
    degraded.on = true;
    const e = await engineWorld("egress-parity-resumed", { w: k.w, clock: time.clock });
    [e.host, e.backend] = [host2, b2];
    e.k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const run = q2.run as RunRef;
    const resumed = await e.call("runs/resume", {
      operationId: "op-r",
      run,
      expectedHead: await headOf(e, run),
    });
    expect(resumed.result?.class).toBe("success");
    const view = await unheld(e);
    const answered = await answer(e, view, "approve", "op-a", undefined, "run");
    expect(answered.result?.class).toBe("success");
    // Stage B is the binding's, before the answer's reply: the probe is restored once it has replied.
    degraded.on = false;
    await exited(e, run);

    // The same code on both, from the same probe reports: each check probed every compiled placement.
    const refusedFresh = await refusedOf(fresh.k);
    expect(refusedFresh).toEqual([
      ["authority.issuance.pending", undefined],
      ["authority.issuance.refused", "backend_dimension_missing"],
    ]);
    expect(await refusedOf(e.k)).toEqual(refusedFresh);
    expect(degraded.fresh.length).toBeGreaterThan(0);
    expect(degraded.resumed).toEqual(degraded.fresh);
  });
});

describe("the unmatched default's egress resume (T94n.4a AC6; ruling 1 for T94n.4, point 3; ADR-348)", () => {
  it("issues a crashed run's unmatched egress ask on the resumed run, whose next command to that destination passes with no re-ask", async () => {
    // The asymmetry with the case above: decision 1's grant names no origin, so it carries to effect 2,
    // where a matched mint's grant, bound to its asking effect, is asked again there.
    const { k, time } = await brokerWorld("default-ask-resume");
    const t = await target();
    const seen: { status: number; refusal?: string; approval?: string }[] = [];
    const q = requestOf(k.w, 72, CODING);
    const run = q.run as RunRef;
    const b = backend({
      brokerHop: true,
      programs: {
        [CALLER]: async (_o, request, echo) => {
          const token = credentialsOf(request)?.routeToken ?? "";
          const asked = await connectVia(probedListener(b), token, t.at);
          seen.push(asked);
          // The kill waits for the ask's broker record, which stage B mints from on the resumed run.
          if (asked.approval) {
            await until(k, run, (es) =>
              es.some(
                (x) =>
                  x.kind === "egress.request.decided" &&
                  (x.payload as { approval?: string }).approval === asked.approval,
              ),
            );
          }
          return echo?.("called");
        },
      },
    });
    // The host's unmatched default `ask`, with no `ask` grant for the target.
    const host = { programs: [CALLER], grants: [LOOPBACK], unmatched: "ask" as const };
    const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CALLER] } });
    k.script([
      exchange(ROUTE_PATH, [shell("toolu_1")]),
      ...Array.from({ length: 3 }, () => exchange(ROUTE_PATH)),
    ]);
    // The kill: the second group holding `model.call.completed`, the next model call's, with no stop.
    let calls = 0;
    const second = (g: readonly EventDraft[]) =>
      g.some((d) => d.kind === "model.call.completed") && (calls += 1) === 2;
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const deps = writersWith(
      depsOf(k, seamsFor({ history: [] }), b, host),
      (g) => (second(g) ? "crash" : "append"),
      killed,
    );
    const definitionDigest = digest(CODING);
    const started = await startRun(q, deps, {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
      channel: () => true,
    });
    expect(started.ok).toBe(true);
    await kill;
    expect(seen).toMatchObject([{ status: 403, refusal: "approval_required" }]);
    // Before the kill: the command's probe and the ask's broker record are committed (ADR-337 decision 6).
    const crashed = await recordsOf(k, run);
    expect(
      ["sandbox.probe.recorded", "egress.request.decided"].map((x) => ofKind(crashed, x).length),
    ).toEqual([1, 1]);
    await k.c.drain(LATER);
    const e = await engineWorld("default-ask-resume", { w: k.w, clock: time.clock });
    [e.host, e.backend] = [host, b];
    e.k.script([
      exchange(ROUTE_PATH, [shell("toolu_2")]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const resumed = await e.call("runs/resume", {
      operationId: "op-r",
      run,
      expectedHead: await headOf(e, run),
    });
    expect(resumed.result?.class).toBe("success");
    const view = await unheld(e);
    expect([view.effect, view.approval]).toEqual([1, seen[0]?.approval]);
    const kept = await recordsOf(e.k, run);
    const answered = await answer(e, view, "approve", "op-a", undefined, "run");
    expect(answered.result?.class).toBe("success");
    await exited(e, run);
    const records = await recordsOf(e.k, run);
    const taken = ofKind(records.slice(kept.length), "ledger.run.resumed")[0];
    // Stage B on the resumed run: one issuance, its grant at revision 2.
    const journal = await journalOf(e.k);
    expect(
      journal
        .filter(
          (x) => x.kind.startsWith("authority.issuance.") || x.kind === "authority.grant.issued",
        )
        .map((x) => [x.kind, x.schema.id]),
    ).toEqual([
      ["authority.issuance.pending", "heniochos/authority/issuance-pending@1"],
      ["authority.issuance.issued", "heniochos/authority/issuance-issued@1"],
      ["authority.grant.issued", "heniochos/authority/grant-issued@2"],
    ]);
    // The resumed run's next command, effect 2, passes with no re-ask: no egress decision and no ask
    // after the takeover.
    const after = records.filter((x) => x.seq > (taken?.seq ?? Infinity));
    expect([seen.length, seen[1], t.accepted()]).toEqual([2, { status: 200 }, 1]);
    expect(
      ofKind(after, "authority.decision.recorded").filter(
        (x) => (x.payload as { origin?: string }).origin === "egress",
      ),
    ).toEqual([]);
    expect(
      ofKind(after, "egress.request.decided").filter(
        (x) => (x.payload as { verdict?: string }).verdict === "ask",
      ),
    ).toEqual([]);
    expect([ofKind(records, "ledger.run.completed").length, leasesOf(records)]).toEqual([1, []]);
  });
});

describe("the unmatched default's grant is not reloaded (T94n.7a AC6, AC9; D-T94n.4a-1 reading (2); ADR-358)", () => {
  it("asks a resumed run's next command to the destination a pre-kill run-scope answer granted, the journal holding that one grant", async () => {
    const { k, time } = await brokerWorld("default-ask-not-reloaded");
    const t = await target();
    const seen: { status: number; refusal?: string; approval?: string }[] = [];
    const q = requestOf(k.w, 75, CODING);
    const run = q.run as RunRef;
    const grants = async (c: Pick<EngineWorld["k"], "c">) =>
      (await journalOf(c)).filter((x) => x.kind === "authority.grant.issued");
    const live: {
      started?: StartedRun;
      identity?: LocalIdentity;
      e?: EngineWorld;
      held?: number;
      answered?: Answer;
    } = {};
    const b = backend({
      brokerHop: true,
      programs: {
        [CALLER]: async (_o, request, echo) => {
          const token = credentialsOf(request)?.routeToken ?? "";
          const asked = await connectVia(probedListener(b), token, t.at);
          seen.push(asked);
          if (asked.approval) {
            // Each ask is answered `run` once its broker record, which stage B mints from, is committed: before
            // the kill through the run's channel; on the resumed run live through the engine, when the journal
            // holds the pre-kill grant.
            await until(live.e?.k ?? k, run, (es) =>
              es.some(
                (x) =>
                  x.kind === "egress.request.decided" &&
                  (x.payload as { approval?: string }).approval === asked.approval,
              ),
            );
            if (live.e) {
              live.held = (await grants(live.e.k)).length;
              live.answered = await answeredLive(live.e, run, asked.approval);
            } else {
              await answerPending(
                { started: live.started as StartedRun, identity: live.identity as LocalIdentity },
                { scope: "run", operation: "op-f" },
              );
              await live.started?.egress?.idle();
            }
            seen.push(await connectVia(probedListener(b), token, t.at));
          }
          return echo?.("called");
        },
      },
    });
    // The host's unmatched default `ask`, with no `ask` grant for the target.
    const host = { programs: [CALLER], grants: [LOOPBACK], unmatched: "ask" as const };
    const shell = (id: string) => ({ tool: "shell", id, input: { argv: [CALLER] } });
    k.script([
      exchange(ROUTE_PATH, [shell("toolu_1")]),
      ...Array.from({ length: 3 }, () => exchange(ROUTE_PATH)),
    ]);
    // The kill: the second group holding `model.call.completed`, the next model call's, with no stop.
    let calls = 0;
    const second = (g: readonly EventDraft[]) =>
      g.some((d) => d.kind === "model.call.completed") && (calls += 1) === 2;
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const deps = writersWith(
      depsOf(k, seamsFor({ history: [] }), b, host),
      (g) => (second(g) ? "crash" : "append"),
      killed,
    );
    live.identity = deps.identity as LocalIdentity;
    const definitionDigest = digest(CODING);
    const started = await startRun(q, deps, {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
      channel: () => true,
    });
    if (!started.ok) {
      throw new Error(JSON.stringify(started.error));
    }
    live.started = started.value;
    await kill;
    // Before the kill: the command's probe, the ask's broker record and decision 1's grant, then the retry's pass.
    const crashed = await recordsOf(k, run);
    const asks = (es: readonly EventEnvelope[]) =>
      ofKind(es, "egress.request.decided").filter(
        (x) => (x.payload as { verdict?: string }).verdict === "ask",
      );
    expect([ofKind(crashed, "sandbox.probe.recorded").length, asks(crashed).length]).toEqual([
      1, 1,
    ]);
    expect(
      (await grants(k)).map((x) => [x.schema.id, (x.payload as { basis?: string }).basis]),
    ).toEqual([["heniochos/authority/grant-issued@2", "default-ask"]]);
    expect(seen.map((x) => x.status)).toEqual([403, 200]);
    await k.c.drain(LATER);
    const e = await engineWorld("default-ask-not-reloaded", { w: k.w, clock: time.clock });
    [e.host, e.backend] = [host, b];
    live.e = e;
    e.k.script([
      exchange(ROUTE_PATH, [shell("toolu_2")]),
      exchange(ROUTE_PATH),
      exchange(ROUTE_PATH),
    ]);
    const resumed = await e.call("runs/resume", {
      operationId: "op-r",
      run,
      expectedHead: await headOf(e, run),
    });
    expect(resumed.result?.class).toBe("success");
    await exited(e, run);
    // On the resumed run, the destination is asked again: one egress decision, one broker ask, one request.
    const records = await recordsOf(e.k, run);
    const taken = ofKind(records, "ledger.run.resumed")[0];
    const after = records.filter((x) => x.seq > (taken?.seq ?? Infinity));
    expect([
      ofKind(after, "authority.decision.recorded")
        .filter((x) => (x.payload as { origin?: string }).origin === "egress")
        .map((x) => (x.payload as { verdict?: string }).verdict),
      asks(after).length,
      ofKind(after, "authority.approval.requested").length,
    ]).toEqual([["ask"], 1, 1]);
    expect([live.held, live.answered?.result?.class]).toEqual([1, "success"]);
    expect([seen.map((x) => x.status), t.accepted()]).toEqual([[403, 200, 403, 200], 2]);
    expect([ofKind(records, "ledger.run.completed").length, leasesOf(records)]).toEqual([1, []]);
  });
});

describe("F6 and the restart dispatch (deliverable 2; AC2)", () => {
  it("takes a lapsed holder's run over lease_expired, dispatches a permitted command through the restarted broker's wrapper, and commits a later ask's request through the taken-over writer", async () => {
    const first = await engineWorld("restart-dispatch");
    const seen: { command: { argv?: string[] } }[] = [];
    const b: Backend = backend({ brokerHop: true, seen });
    const host = asking(first.k);
    const shell = (id: string, program: string) => ({
      tool: "shell",
      id,
      input: { argv: [program] },
    });
    first.k.script([
      exchange(ROUTE_PATH, [shell("toolu_1", CHECK)]),
      ...Array.from({ length: 3 }, () => exchange(ROUTE_PATH)),
    ]);
    const q = requestOf(first.k.w, 81, CODING);
    const run = q.run as RunRef;
    // The kill: the second group holding `model.call.completed`, its lease left to lapse.
    let calls = 0;
    const second = (g: readonly EventDraft[]) =>
      g.some((d) => d.kind === "model.call.completed") && (calls += 1) === 2;
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const deps = writersWith(
      depsOf(first.k, seamsFor({ history: [] }), b, host),
      (g) => (second(g) ? "crash" : "append"),
      killed,
      true,
    );
    const definitionDigest = digest(CODING);
    const started = await startRun(q, deps, {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
      channel: () => true,
    });
    expect(started.ok).toBe(true);
    await kill;
    const before = await recordsOf(first.k, run);
    await first.k.c.drain(LATER);
    const e = await engineWorld("restart-dispatch", {
      w: first.k.w,
      clock: steppedClock(Date.UTC(2026, 0, 1, 12), 1000),
    });
    [e.host, e.backend] = [host, b];
    e.k.script([
      exchange(ROUTE_PATH, [shell("toolu_2", CHECK)]),
      exchange(ROUTE_PATH, [shell("toolu_3", ASKED)]),
      exchange(ROUTE_PATH),
    ]);
    const resumed = await e.call("runs/resume", {
      operationId: "op-r",
      run,
      expectedHead: await headOf(e, run),
    });
    expect(resumed.result?.class).toBe("success");
    // The resumed run waits at the later ask's wait, its request committed.
    const asked = (es: readonly EventEnvelope[]) =>
      ofKind(es, "authority.approval.requested").find((x) => x.seq > (before.at(-1)?.seq ?? 0));
    const all = await until(e.k, run, (es) =>
      ofKind(es, "ledger.run.suspended").some((x) => x.seq > (asked(es)?.seq ?? Infinity)),
    );
    const since = all.slice(before.length);
    const [taken] = ofKind(since, "ledger.run.resumed");
    expect(taken?.payload).toMatchObject({ reason: "lease_expired" });
    expect(ofKind(since, "ledger.run.suspended")[0]?.payload).toMatchObject({
      driverStop: "crashed",
      reconstructed: true,
    });
    // The permitted command's dispatch, in the wrapper's order: begin, continue, its marker, the exec
    // placement's load and mint for its ordinal, the command, the settle, then the revoke.
    const n = effectOf(ofKind(since, "effects.effect.intended")[0]);
    const mine = (x: EventEnvelope) =>
      effectOf(x) === n ||
      ((x.payload as { placement?: string }).placement === PLACEMENT &&
        /^(egress\.policy\.loaded|secrets\.placement\.(minted|revoked))$/u.test(x.kind));
    expect(since.filter(mine).map((x) => x.kind)).toEqual([
      "effects.effect.intended",
      "authority.decision.recorded",
      "effects.effect.dispatched",
      "egress.policy.loaded",
      "secrets.placement.minted",
      "effects.effect.settled",
      "secrets.placement.revoked",
    ]);
    expect(seen.map((x) => x.command.argv?.[0])).toEqual([CHECK, CHECK]);
    // The ask after the takeover: its request through the taken-over writer, after the dispatch's revoke.
    const request = asked(all);
    expect(
      [taken?.seq, ofKind(since, "secrets.placement.revoked")[0]?.seq].every(
        (x) => (x ?? Infinity) < (request?.seq ?? 0),
      ),
    ).toBe(true);
    const cancelled = await e.call("runs/cancel", { operationId: "op-c", run, reason: "done" });
    expect(cancelled.result?.class).toBe("success");
  });
});
