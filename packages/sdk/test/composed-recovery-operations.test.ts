import "./no-network.js";
// T94n.2 deliverable 5 (D-T94h-1 cut 2; D-T63-3; ADR-311 decision 9; ADR-339): T63's recovery operations
// on a run the composition holds, through `StartedRun.operations`, never through `ComposedRun`. The run's
// first step asks for `ASKED`, which the principal approves; its dispatch opens the placement and records
// its probe, and its holder is killed at that command's settle group. A fresh composition resumes it, so
// the command settles `unknown` (in doubt), and its first model request is held: the drive is live there.
// On that held run: a credential without `run.control` is refused; a definite attest commits
// `effects.effect.resolved` by the principal, through the gate's `resolve`; a compensation is decided
// through the revalidator's `compensation` purpose, and once its grant is revoked it is refused, nothing
// recorded. Then the request is released and the run completes. Fake credentials only.
import type { EventEnvelope, RecordRef, RunRef } from "@heniochos/contracts";
import type { LocalIdentity } from "@heniochos/authority";
import type { ProposedEffect } from "@heniochos/contracts/authority";
import { describe, expect, it } from "vitest";
import { resumeRun } from "../src/defaults/composed-resume.js";
import { foldPresented } from "../src/defaults/run-egress.js";
import {
  ASKED,
  answerPending,
  approvalWorld,
  asking,
  startAsking,
  suspended,
  until,
} from "./approval-support.js";
import {
  ROUTE_PATH,
  composed,
  depsOf,
  eventsOf,
  exchange,
  ofKind,
  seamsFor,
} from "./composed-support.js";
import { LATER } from "./engine-support.js";
import { settleOf, writersWith } from "./recovery-support.js";

const effectOf = (e?: EventEnvelope) => (e?.scope as { effect?: number } | undefined)?.effect;

describe("the recovery operations on a held run (deliverable 5; AC5)", () => {
  it("refuses a credential without run.control, commits a definite attest through the gate, and refuses a compensation once its grant is revoked", async () => {
    const first = await approvalWorld("operations");
    let killed = () => undefined as void;
    const kill = new Promise<void>((resolve) => (killed = resolve));
    const at = settleOf("shell");
    let done = false;
    const s = await startAsking(
      first,
      63,
      [[{ tool: "shell", id: "toolu_1", input: { argv: [ASKED] } }]],
      {
        // The user layer denies what no grant covers, so a revoked grant's call is denied.
        host: { unmatched: "deny" },
        edit: (q, d) => [
          q,
          writersWith(d, (g) => (!done && at(g) ? ((done = true), "crash") : "append"), killed),
        ],
      },
    );
    await until(s, suspended);
    await answerPending(s);
    await kill;
    await first.c.drain(LATER);
    // The resumed drive's first model request waits for `release`.
    let reached = () => undefined as void;
    const held = new Promise<void>((resolve) => (reached = resolve));
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const k = await composed("operations", {
      w: first.w,
      before: async () => (reached(), gate),
    });
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const deps = depsOf(k, seamsFor({ history: [] }), s.b, asking(k, { unmatched: "deny" }));
    const r = await resumeRun(s.request, deps);
    if (!r.ok) {
      throw new Error(JSON.stringify(r.error));
    }
    await held;
    const run = s.run as RunRef;
    const settled = ofKind(await eventsOf(k, run), "effects.effect.settled").find(
      (e) => effectOf(e) === 1,
    );
    expect(settled?.payload).toMatchObject({ outcome: { kind: "unknown" } });
    const ops = r.value.operations();
    const identity = deps.identity as LocalIdentity;
    const session = (ceiling?: readonly string[]) => {
      const c = identity.openAuthSession(ceiling);
      if (!c.ok) {
        throw new Error(c.error.code);
      }
      return c.value;
    };
    const evidence = {
      stream: settled?.stream,
      seq: settled?.seq,
      hash: settled?.hash,
    } as RecordRef;
    const attest = { kind: "attest", effect: 1, attestation: "applied", evidence } as const;
    const head = async () => (await eventsOf(k, run)).length;

    // Without `run.control`: refused before any operation, nothing recorded.
    const before = await head();
    const observer = await ops?.request(session(["run.observe"]), { ...attest, operation: "op-0" });
    expect(observer?.ok).toBe(false);
    expect(await head()).toBe(before);

    // The attest: the principal's resolution, with its evidence, through the gate's `resolve`.
    const attested = await ops?.request(session(), { ...attest, operation: "op-1" });
    expect(attested).toMatchObject({ ok: true, value: { kind: "attest", effect: 1 } });
    const resolved = ofKind(await eventsOf(k, run), "effects.effect.resolved");
    expect(resolved.map((e) => [effectOf(e), e.payload])).toMatchObject([
      [1, { resolution: "applied", by: "principal", evidence: { seq: settled?.seq } }],
    ]);

    // The compensation: a new effect of this run, decided now through the revalidator.
    const store = k.c.store();
    if (!store.ok) {
      throw new Error(store.error.code);
    }
    const asked = (await foldPresented(store.value.ledger.reader, run, undefined)).get(1);
    // A new effect of this run (ordinal 9), as plain data.
    const proposal = JSON.parse(
      JSON.stringify({ ...asked, effect: { ...asked?.effect, ordinal: 9 } }),
    ) as ProposedEffect;
    const compensate = (operation: string) =>
      ops?.request(session(), { kind: "compensation", operation, of: 1, proposal });
    // Decided now: the grant it needs asks, so the compensation's decision is an ask of its own.
    expect(await compensate("op-2")).toMatchObject({
      ok: true,
      value: { kind: "compensation", of: 1, decision: { verdict: "ask" } },
    });
    const authority = r.value.approvals()?.authority;
    const grant = authority
      ?.view()
      .grants({ kind: "exec" })
      .find((g) => (g.scope as { program?: string }).program === ASKED);
    const revoked = await authority?.revoke(
      (grant?.id as unknown as { id: string }).id,
      "operator",
    );
    expect(revoked).toMatchObject({ ok: true });
    // Revoked meanwhile: refused, and nothing of it is recorded or dispatched.
    const revokedAt = await head();
    expect(await compensate("op-3")).toMatchObject({ ok: false, error: { code: "default_deny" } });
    expect(await head()).toBe(revokedAt);
    release();
    expect(await r.value.run.handle.exit).toMatchObject({ outcome: { kind: "completed" } });
  });
});
