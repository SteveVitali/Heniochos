import "./loopback.js";
// T94n.4c AC4 and AC6 (deliverables 4, 5 and 8; ruling 3 for T94n.4, design point 2; rulings 2 and 4 for
// T94n.4b; ADR-351): a retried and a resumed model request, over the real SQLite store and sidecar child.
// - Retried: a scripted run whose third answer overflows the context window has that call retried by the
//   kernel; each attempt is decided under its own call and attempt, its permit recorded before its
//   request. The scripted transport sends both, so neither consults.
// - Resumed: a run stopped `evicted` as its second request is sent, after its first answer's command was
//   dispatched (ADR-337 decision 6) and outside the kernel finding's window (ADR-340 decision 10), is
//   resumed by the same composition with no test-only `modelPolicy`. Its first credentialed request is
//   decided after `ledger.run.resumed`, through the taken-over writer, and the scripted transport sends it.
//   Before anything is posted on the restarted broker's model route, whose upstream is the real preset's,
//   the case checks that a body no decision binds was refused `default_deny` on a fresh run's loopback
//   model route earlier in the case, that a `model-request` record after the resume names the resumed
//   run's first request, and that none names the completed pre-stop body's keyed digest. Only then is that
//   body posted, under the resumed run's token and placeholder, and refused `default_deny`; the broker's
//   batch is flushed so the refusal's record commits. No mutant runs against this case (deliverable 8).
// - AC6: no key value in a record, a store file, or a model request's body or headers.
// Fake credentials only; every root is temporary.
import type { RunRef } from "@heniochos/contracts";
import { referenceCodingDefinition, resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { MODEL_ROUTE } from "../src/defaults/model-route.js";
import {
  CHECK,
  MODEL,
  ROUTE_PATH,
  type ScriptOptions,
  composed,
  eventsOf,
  exchange,
  install,
  ofKind,
  runOf,
  runScripted,
} from "./composed-support.js";
import { talk, windowed } from "./flow-support.js";
import { leaseWorld, modelStub, overHttp, startLeased } from "./lease-support.js";
import { evictedAfter } from "./recovery-support.js";
import {
  NONE,
  isRequestDecision,
  payloadOf,
  recordOf,
  recordsOf,
  requestOf,
  tokenOf,
  utf8,
} from "./request-check-support.js";

const KINDS = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const TALK = ["/fixture/bin/talk-1", "/fixture/bin/talk-2"];
const shell = (id: string, program: string) => ({ tool: "shell", id, input: { argv: [program] } });

describe("a retried and a resumed model request (T94n.4c AC4, AC6)", () => {
  it("decides a retried attempt under its own call and attempt, each permit recorded before its request", async () => {
    const k = await composed("request-retried");
    install(k.w, KINDS);
    const r = await runScripted(
      k,
      35,
      [
        [shell("toolu_1", TALK[0] as string)],
        [shell("toolu_2", TALK[1] as string)],
        { blocks: [{ text: "Too long." }], stop: "model_context_window_exceeded" },
      ],
      {
        backend: {
          programs: Object.fromEntries(TALK.map((p, i) => [p, talk(9_000, "ab"[i] ?? "c")])),
        },
        host: { programs: TALK },
        seams: { model: { endpoint: MODEL.endpoint, capabilities: windowed(30_000) } },
      } as ScriptOptions,
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const c = await recordsOf(k, runOf(35));
    const retries = ofKind(c.events, "kernel.retry.scheduled").map((e) => payloadOf(e).errorClass);
    expect(retries).toEqual(["context_overflow"]);
    const retried = c.requested.find((q) => q.attempt === 2);
    const attempts = c.requested.filter((q) => q.call === retried?.call).map((q) => q.attempt);
    expect(attempts).toEqual([1, 2]);
    expect(c.decided).toEqual(c.requested);
    expect(c.verdicts.every((v) => v === "permit")).toBe(true);
    expect(c.order).toEqual(c.requested.flatMap(() => ["context", "permit", "requested"]));
    expect(c.leaked).toEqual(NONE);
  });

  it("decides a resumed run's first request after its resume, and refuses a pre-stop body on the restarted broker's model route default_deny", async () => {
    // The guard's first leg: on a fresh run's loopback model route, a body no decision binds is refused.
    const loopback: { status: number; refusal: string | null }[] = [];
    const fresh = await leaseWorld(
      "request-resume-guard",
      (f) =>
        (async (url: string, init?: RequestInit) => {
          const answer = await f(url, init);
          if (loopback.length === 0) {
            const p = await overHttp(url, {
              method: "POST",
              headers: init?.headers ?? {},
              body: new TextEncoder().encode(`${utf8(init?.body)} `),
            });
            loopback.push({ status: p.status, refusal: p.headers.get("heniochos-refusal") });
            await p.text();
          }
          return answer;
        }) as typeof fetch,
    );
    const g = await startLeased(fresh, 36, await modelStub([]));
    expect(await g.exit()).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    // The stopped run: its first answer's command dispatched, then stopped as its second request is sent.
    const s = await evictedAfter("request-resume", 37, [[shell("toolu_1", CHECK)]]);
    expect(s.exit).toMatchObject({ kind: "suspended", stop: "evicted" });
    expect(s.seen).toHaveLength(1);
    const run = s.request.run as RunRef;
    const stopped = await recordsOf(s.k, run);
    // The completed pre-stop request, never the one in flight at the stop: its keyed digest.
    const [pre] = stopped.requested;
    expect(stopped.decided).toContainEqual({
      call: pre?.call,
      attempt: pre?.attempt,
      digest: pre?.digest,
    });
    const completed = ofKind(stopped.events, "model.call.completed").map((e) => payloadOf(e).call);
    expect(completed).toEqual([pre?.call]);
    // The probe rule: the first answer's command was dispatched before the stop, and its probe recorded.
    expect(ofKind(stopped.events, "effects.effect.dispatched")).toHaveLength(1);
    expect(ofKind(stopped.events, "sandbox.probe.recorded")).toHaveLength(1);
    // At the resumed run's first request, once its hook has run: the guard, then the post if it holds.
    const guard = { loopback: false, resumed: false, unbound: false };
    const posted: { status: number; refusal: string | null; restarted: boolean }[] = [];
    const modelRoutes = () =>
      s.k.minted.flatMap((m) =>
        Object.hasOwn(m.routes, MODEL_ROUTE) ? [m.routes[MODEL_ROUTE]] : [],
      );
    const [before] = modelRoutes();
    let reached = false;
    s.k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    s.k.before = async () => {
      if (reached) {
        return;
      }
      reached = true;
      const events = await eventsOf(s.k, run);
      const since = events.slice(events.findIndex((e) => e.kind === "ledger.run.resumed"));
      const decided = since.filter(isRequestDecision).map(requestOf);
      const [first] = ofKind(since, "model.call.requested").map(recordOf(since));
      guard.loopback = loopback[0]?.status === 403 && loopback[0].refusal === "default_deny";
      guard.resumed =
        since[0]?.kind === "ledger.run.resumed" &&
        decided.some(
          (d) =>
            d.call === first?.call && d.attempt === first?.attempt && d.digest === first?.digest,
        );
      guard.unbound = pre !== undefined && !decided.some((d) => d.digest === pre.digest);
      // The resumed run's model route on the restarted broker, under its own token and placeholder.
      const route = modelRoutes().at(-1);
      if (guard.loopback && guard.resumed && guard.unbound && route !== undefined) {
        const p = await overHttp(`${route.baseUrl}${ROUTE_PATH}`, {
          method: "POST",
          headers: { ...s.k.heads[0], ...route.placeholderHeaders },
          body: s.k.bodies[0] as Uint8Array,
        });
        const restarted = route.baseUrl !== before?.baseUrl;
        posted.push({ status: p.status, refusal: p.headers.get("heniochos-refusal"), restarted });
        await p.text();
        // The restarted broker hands over its batch now, so the refusal's record commits before the run ends.
        await s.k.brokers.at(-1)?.flush();
      }
    };
    const resumed = await resumeComposedRun(s.request, s.deps);
    expect(resumed.ok ? "resumed" : JSON.stringify(resumed.error)).toBe("resumed");
    await (resumed.ok ? resumed.value.handle.exit : undefined);
    expect(guard).toEqual({ loopback: true, resumed: true, unbound: true });
    expect(posted).toEqual([{ status: 403, refusal: "default_deny", restarted: true }]);
    const c = await recordsOf(s.k, run);
    const at = c.events.findIndex((e) => e.kind === "ledger.run.resumed");
    const since = c.events.slice(at);
    // Each resumed request decided after the resume, its permit recorded before its record; none consulted.
    const tokens = since.flatMap(tokenOf).filter((t) => t !== "context");
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens).toEqual(
      ofKind(since, "model.call.requested").flatMap(() => ["permit", "requested"]),
    );
    // The one request the restarted broker handled is the posted body: its route's rule matched and its
    // consult refused it, before anything is injected or dialled.
    const handled = ofKind(since, "egress.request.decided").map(
      (e) => e.payload as { verdict: string; basis: string; status: number; rule?: string },
    );
    expect(handled.map((p) => [p.verdict, p.basis, p.status, p.rule !== undefined])).toEqual([
      ["deny", "default_deny", 403, true],
    ]);
    expect(c.leaked).toEqual(NONE);
  });
});
