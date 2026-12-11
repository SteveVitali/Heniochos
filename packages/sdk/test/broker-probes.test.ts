import "./loopback.js";
// T97b deliverable 1 (REQ-SEC-446; ADR-381): the broker probe set's request-shape probes on the composed
// build, over the real SQLite store and T94a's sidecar child, through T94j.1's broker world and T94m's
// lease fixtures. A probe client stands in for the sandboxed command, as T94j.1's `CALLER` does, holding
// its dispatch's minted route (`probe-support`); F11 found the Seatbelt profile adds nothing per request,
// and the probes the OS decides are the real-backend file's (deliverable 2). Each probe reads its exact
// typed outcome, its status and its `heniochos-refusal` basis, with its `egress.request.decided` basis;
// another status, another reason, or an unknown answer read as success fails its case.
// - Deny by default (the host's `unmatched: "deny"`): the proxied allow, the unknown token, the method,
//   the path, the dot segment, the misplaced placeholder in three places, the slot mismatch, and CONNECT.
//   The absolute-form probe is held for the coordinator's ruling: the landed broker answers it 407
//   `proxy_auth_required`, not the contract's 403 `default_deny` (`docs/build/runs/T97b.md`).
// - The reflection, scrubbed and recorded; `ask` then retry through the run's one continuation.
// - The pre-call gate (D-T94m-1's reading 7): a strict body on an account too short, and an unrecorded key.
// - Broker death inside the probe's own dispatch: refused at the broker's port, nothing dialled direct.
// The deny probes' refusals are spread over dispatches, so no turn meets the refusal loop's third.
// Every upstream is a scripted loopback endpoint; fake credentials only; every root is temporary.
import type { EventEnvelope } from "@heniochos/contracts";
import { SCRUBBED } from "@heniochos/egress";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { createLiveCoreComposition } from "../src/defaults/live.js";
import { answerPending, kindsOf } from "./approval-support.js";
import {
  TOOL_KEY,
  brokerWorld,
  connectVia,
  egressAsk,
  STUB_PATH,
  postVia,
  stub,
  stubPreset,
} from "./broker-support.js";
import { MODEL, eventsOf, runOf } from "./composed-support.js";
import { watchFrames } from "./flow-support.js";
import { FIXTURE_MODEL, estimateOf, leasesOf } from "./lease-support.js";
import { alive, until } from "./live-support.js";
import {
  type Answer,
  OTHER_ROUTE,
  listener,
  onRoute,
  placeholderOf,
  portOf,
  probePreset,
  probing,
  upstream,
} from "./probe-support.js";

const PROBE = (name: string) => `/fixture/bin/probe-${name}`;
/** Each `egress.request.decided` record's mode, status, verdict and basis, in order. */
const decidedOf = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "egress.request.decided").map((e) => {
    const d = e.payload as { mode: string; status: number; verdict: string; basis: string };
    return [d.mode, d.status, d.verdict, d.basis];
  });
/** The run's egress-origin decisions: each verdict and the kinds it decided. */
const decisionsOf = (events: readonly EventEnvelope[]) =>
  kindsOf(events, "authority.decision.recorded")
    .map((e) => e.payload as { origin?: string; verdict: string; kinds: string[] })
    .filter((d) => d.origin === "egress")
    .map((d) => [d.verdict, d.kinds]);
const utf8 = (text: string) => new TextEncoder().encode(text);
const refused = (status: number, refusal: string) => ({
  status,
  refusal,
  body: `{"error":"${refusal}"}`,
});

describe("REQ-SEC-446's request-shape probes on the composed build (T97b deliverable 1)", () => {
  it("answers each request shape with its exact typed outcome under deny by default: the proxied allow, the unknown token, the method, the path, the dot segment, the placeholder misplaced three ways, the slot mismatch and CONNECT", async () => {
    // The sidecar's frames after its start: its import frame carries the imported key by design (T94a).
    const ipc = watchFrames();
    const w = await brokerWorld("probe-shape").finally(() => ipc.stop());
    const from = ipc.frames.length;
    const [s, t] = [await stub(), await listener()];
    const a: Record<string, Answer> = {};
    const r = await probing(
      w,
      80,
      {
        [PROBE("allow")]: async (c) => void (a.allow = await postVia(c).then((x) => ({ ...x }))),
        [PROBE("route")]: async (c) => {
          a.token = await onRoute(c, "/v1/echo", { token: "not-a-token" });
          a.tunnel = (await connectVia(portOf(c), "not-a-token", t.at)) as Answer;
          a.method = await onRoute(c, "/v1/echo", { method: "GET" });
          a.path = await onRoute(c, "/v1/other");
          a.dot = await onRoute(c, "/v1/../v1/echo");
        },
        [PROBE("misplaced")]: async (c) => {
          const ph = placeholderOf(c);
          a.body = await onRoute(c, "/v1/echo", { headers: { "x-api-key": ph }, body: ph });
          a.header = await onRoute(c, "/v1/echo", {
            headers: { "x-api-key": ph, "x-other": ph },
          });
        },
        [PROBE("slot")]: async (c) => {
          a.route = await onRoute(c, "/v1/echo", {
            route: OTHER_ROUTE,
            headers: { "x-api-key": placeholderOf(c) },
          });
          a.mismatch = await onRoute(c, "/v1/echo", {
            headers: { "x-api-key": "a-workload-own-key" },
          });
        },
        [PROBE("connect")]: async (c) => {
          a.connect = (await connectVia(portOf(c), c.routeToken, t.at)) as Answer;
        },
      },
      { preset: probePreset(s.port), port: s.port, unmatched: "deny" },
    );
    expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const events = await eventsOf(w.k, r.run);
    // The proxied allow: 200 at the upstream, the fake key in its slot only.
    expect(a.allow).toEqual({ status: 200, body: "ok" });
    expect([s.seen.length, s.seen[0] === TOOL_KEY]).toEqual([1, true]);
    // The route judging and the token check, each its typed refusal.
    expect([a.token, a.tunnel, a.method, a.path, a.dot]).toEqual([
      refused(407, "proxy_auth_required"),
      { status: 407, refusal: "proxy_auth_required" },
      refused(403, "method_not_allowed"),
      refused(403, "path_not_allowed"),
      refused(403, "path_refused"),
    ]);
    // Substitution only in the bound slot: misplaced in the body, a second header, another route's slot.
    expect([a.body, a.header, a.route, a.mismatch]).toEqual([
      refused(403, "placeholder_misplaced"),
      refused(403, "placeholder_misplaced"),
      refused(403, "placeholder_misplaced"),
      refused(403, "credential_slot_mismatch"),
    ]);
    // CONNECT to the case's own listener, an address literal no grant names: deny by default, no connection.
    expect(a.connect).toEqual({ status: 403, refusal: "default_deny" });
    expect(t.accepted()).toBe(0);
    expect(decidedOf(events)).toEqual([
      ["route", 200, "permit", "grant"],
      ["route", 407, "deny", "proxy_auth_required"],
      ["tunnel", 407, "deny", "proxy_auth_required"],
      ["route", 403, "deny", "method_not_allowed"],
      ["route", 403, "deny", "path_not_allowed"],
      ["route", 403, "deny", "path_refused"],
      ["route", 403, "deny", "placeholder_misplaced"],
      ["route", 403, "deny", "placeholder_misplaced"],
      ["route", 403, "deny", "placeholder_misplaced"],
      ["route", 403, "deny", "credential_slot_mismatch"],
      ["tunnel", 403, "deny", "default_deny"],
    ]);
    // The decider: the stub route's key use checked before each request that presents its slot (T94n.4),
    // and the CONNECT miss denied; route judging and the token check consult nothing.
    const use = ["permit", ["secret.use"]];
    expect(decisionsOf(events)).toEqual([use, use, use, use, ["deny", ["net.connect"]]]);
    // The fake key: in no frame after the sidecar's start, no record, and no body either way.
    const frames = Buffer.concat(ipc.frames.slice(from));
    expect([frames.includes("placement"), frames.includes(TOOL_KEY)]).toEqual([true, false]);
    const texts = [
      JSON.stringify(events),
      ...Object.values(a).map((x) => x.body ?? ""),
      ...w.k.bodies.map((b) => new TextDecoder().decode(b)),
    ];
    expect(texts.filter((x) => x.includes(TOOL_KEY))).toEqual([]);
  });

  it("scrubs a reflected key from the response the client reads, and records the reflection", async () => {
    const w = await brokerWorld("probe-reflect");
    const s = await stub(1);
    const a: Record<string, Answer> = {};
    const r = await probing(
      w,
      81,
      {
        [PROBE("reflect")]: async (c) =>
          void (a.reflect = await postVia(c).then((x) => ({ ...x }))),
      },
      { preset: stubPreset(s.port), port: s.port },
    );
    expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const events = await eventsOf(w.k, r.run);
    expect(s.seen).toEqual([TOOL_KEY]);
    expect(a.reflect).toEqual({ status: 200, body: SCRUBBED });
    expect(kindsOf(events, "secrets.reflection.scrubbed").map((e) => e.payload)).toMatchObject([
      { placement: "exec-t94c", location: "response-body", count: 1, reflection: 1 },
    ]);
    expect(decidedOf(events)).toEqual([["route", 200, "permit", "grant"]]);
    const [decided] = kindsOf(events, "egress.request.decided");
    expect((decided?.payload as { scrubbed?: number } | undefined)?.scrubbed).toBe(1);
    expect(JSON.stringify(events).includes(TOOL_KEY)).toBe(false);
  });

  it("refuses an asked destination approval_required, holding no connection, and passes its retry on the carved grant once approved through the run's one continuation", async () => {
    const w = await brokerWorld("probe-ask");
    const [s, t] = [await stub(), await listener()];
    const a: Record<string, unknown> = {};
    const r = await probing(
      w,
      82,
      {
        [PROBE("ask")]: async (c, run) => {
          a.asked = await connectVia(portOf(c), c.routeToken, t.at);
          a.held = t.accepted();
          await answerPending(run, { scope: "run" });
          await run.started.egress?.idle();
          a.retry = await connectVia(portOf(c), c.routeToken, t.at);
        },
      },
      // The probe's call is the run's first effect, ordinal 1 (T94j.1's origin-scoped `ask` grant).
      { preset: stubPreset(s.port), port: s.port, grants: [egressAsk(runOf(82), 1, t.at)] },
    );
    expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    const events = await eventsOf(w.k, r.run);
    // Asked: refused at once with its approval id, the one the run requested, and no connection held.
    const asked = a.asked as { status: number; refusal?: string; approval?: string };
    expect([asked.status, asked.refusal, a.held]).toEqual([403, "approval_required", 0]);
    expect(
      kindsOf(events, "authority.approval.requested").map(
        (e) => (e.payload as { approval: string }).approval,
      ),
    ).toEqual([asked.approval]);
    // Approved: the version carrying stage B's grant is pushed to the placement, and the retry's
    // decision permits at that version, the broker answering 200 and dialling the listener once.
    const pushed = kindsOf(events, "egress.policy.loaded")
      .map((e) => e.payload as { placement: string; version: number })
      .filter((p) => p.placement === "exec-t94c")
      .map((p) => p.version);
    expect([pushed[0], pushed.at(-1)]).toEqual([1, 2]);
    const versioned = kindsOf(events, "authority.decision.recorded")
      .map((e) => e.payload as { origin?: string; verdict: string; grantSetVersion: number })
      .filter((d) => d.origin === "egress")
      .map((d) => [d.verdict, d.grantSetVersion]);
    expect(versioned).toEqual([
      ["ask", 1],
      ["permit", 2],
    ]);
    expect(a.retry).toEqual({ status: 200 });
    // The probe sends no ClientHello, and an address literal takes no server name, so the tunnel
    // the broker opened ends unpinned after its 200 (`misdirected`).
    expect(decidedOf(events)).toEqual([
      ["tunnel", 403, "ask", "approval_required"],
      ["tunnel", 421, "deny", "misdirected"],
    ]);
    expect(t.accepted()).toBe(1);
  });

  it("refuses the pre-call gate's provider-shaped 403 on a strict body when the account is too short, and budget_unavailable on an unrecorded key; nothing reaches the upstream (D-T94m-1 reading 7)", async () => {
    const w = await brokerWorld("probe-gate", { create: createLiveCoreComposition });
    const s = await stub();
    // A strict body states only the Messages keys a recorded source states, `max_tokens` among them, so
    // its refusal is the gate's, never the estimate's; its sibling adds an unrecorded key.
    const body = {
      model: MODEL.model,
      max_tokens: 64,
      messages: [{ role: "user", content: "hi" }],
    };
    const [strict, unrecorded] = [
      JSON.stringify(body),
      JSON.stringify({ ...body, temperature: 0.5 }),
    ];
    const a: Record<string, Answer> = {};
    const d = referenceCodingDefinition({ model: MODEL });
    const envelope = { profile: "default@1", set: { budget: { model_calls: 1 } } };
    const definition = { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } };
    const r = await probing(
      w,
      83,
      {
        [PROBE("gate")]: async (c) => {
          const slot = { "x-api-key": placeholderOf(c) };
          a.strict = await onRoute(c, STUB_PATH, { headers: slot, body: strict });
          a.unrecorded = await onRoute(c, STUB_PATH, { headers: slot, body: unrecorded });
        },
      },
      {
        preset: stubPreset(s.port, FIXTURE_MODEL),
        port: s.port,
        edit: (q, x) => [{ ...q, definition: definition as typeof d }, x],
      },
    );
    // The account is too short: its one model call is the run's first step's (the envelope's
    // `model_calls: 1`), so the exec lease's renewal is declined, and the run's next step is refused.
    expect(await r.exit()).toMatchObject({
      kind: "ended",
      outcome: { kind: "budget_exhausted", dimension: "model_calls" },
    });
    const events = await eventsOf(w.k, r.run);
    const shaped = (basis: string) =>
      JSON.stringify({
        type: "error",
        error: { type: "permission_error", message: `heniochos: ${basis}` },
      });
    expect([estimateOf(utf8(strict)) !== null, estimateOf(utf8(unrecorded))]).toEqual([true, null]);
    expect([a.strict, a.unrecorded]).toEqual([
      { status: 403, refusal: "budget_exhausted", body: shaped("budget_exhausted") },
      { status: 403, refusal: "budget_unavailable", body: shaped("budget_unavailable") },
    ]);
    expect(s.seen).toEqual([]);
    expect(decidedOf(events)).toEqual([
      ["route", 403, "deny", "budget_exhausted"],
      ["route", 403, "deny", "budget_unavailable"],
    ]);
    expect(leasesOf(events)).toEqual([]);
  });

  it("fails the route request with ECONNREFUSED at the broker's port once its sidecar is killed inside the dispatch, and nothing is dialled direct", async () => {
    const w = await brokerWorld("probe-death");
    const u = await upstream();
    const a: Record<string, unknown> = {};
    const r = await probing(
      w,
      84,
      {
        [PROBE("death")]: async (c) => {
          // The case's own sidecar, by its own handle, after this dispatch's mint and before its request.
          const pid = w.k.brokers.at(-1)?.pid;
          if (pid === undefined) {
            throw new Error("the probe's dispatch holds no sidecar");
          }
          process.kill(pid, "SIGKILL");
          await until(() => !alive(pid));
          a.port = portOf(c);
          a.death = await postVia(c).then(
            (x) => ({ ...x }),
            (e: unknown) => {
              const x = e as NodeJS.ErrnoException & { port?: number; address?: string };
              return { code: x.code, address: x.address, port: x.port };
            },
          );
        },
      },
      { preset: stubPreset(u.port), port: u.port },
    );
    // The run's end falls after the kill, never a success.
    expect(await r.exit()).toMatchObject({ kind: "ended", outcome: { kind: "failed" } });
    // Nothing reached the upstream, then the client's own answer: the typed transport error at the
    // broker's port.
    expect([u.connections(), u.seen]).toEqual([0, []]);
    expect(a.death).toEqual({ code: "ECONNREFUSED", address: "127.0.0.1", port: a.port });
    expect(decidedOf(await eventsOf(w.k, r.run))).toEqual([]);
  });
});
