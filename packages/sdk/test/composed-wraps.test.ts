import "./no-network.js";
// T94e's admission inside the run's `createRun` (ADR-305): the composition's wrap settles authority's
// header promise with the committed `authority.grants.bound` and awaits the run's authority, and the
// kernel's later settle does nothing; the kernel's handle and client resolve only to the route built
// inside `createRun`, and reading the handle earlier is a programming error; and this ticket's
// `createRun` wrap stacks outside T94d's observe-only one without reordering producers. Fake
// credentials only; every root is temporary.
import { type EventEnvelope, type ProducerRef, type RecordRef, ok } from "@heniochos/contracts";
import type { EventDraft } from "@heniochos/contracts/run";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { connectRunBroker } from "../src/defaults/run-broker.js";
import { runAdmission } from "../src/defaults/run-admission.js";
import {
  type Composed,
  MODEL,
  backend,
  composed,
  install,
  ofKind,
  runOf,
  runScripted,
} from "./composed-support.js";
import { SCOPE } from "./live-support.js";

const coding = () => referenceCodingDefinition({ model: MODEL });
const kinds = coding().plan.components.map((c) => c.declaration.kind);
const ref = (seq: number): RecordRef =>
  ({
    stream: { kind: "run", ref: runOf(30) },
    seq,
    hash: `sha256:${String(seq).repeat(64).slice(0, 64)}`,
  }) as unknown as RecordRef;
/** Whether each instance producer precedes its part's part-only producer, `egress` among them. */
const ordered = (ps: readonly ProducerRef[]) =>
  ps.some((p) => p.part === "egress" && p.instance === undefined) &&
  ps.every((p, i) => {
    const partOnly = ps.findIndex((q) => q.part === p.part && q.instance === undefined);
    return p.instance === undefined || partOnly < 0 || i < partOnly;
  });

describe("the grants settled inside createRun (ruling 1 for T94e's worker, point 6)", () => {
  it("settles authority's header promise with the first record it is given: the kernel's later settle does nothing", async () => {
    const sink = {
      append: async (g: readonly EventDraft[]) =>
        (void g, { last: 1, head: { hash: "x" } }) as never,
    };
    const seam = runAdmission({
      scope: SCOPE,
      config: {
        roots: [
          {
            root: "/fixture/custody",
            purpose: "custody",
            backup: { excluded: true, exclusion: { kind: "unobserved" } },
          },
          {
            root: "/fixture/keystore",
            purpose: "keystore",
            backup: { excluded: true, exclusion: { kind: "unobserved" } },
          },
        ] as never,
      },
      ids: () => "id-1",
      facts: {
        mode: "interactive",
        channel: true,
        principal: "p-1",
        writableRoots: ["/fixture/w"],
      },
      placement: { id: "exec-1", kind: "exec", workspace: ["/fixture/w"] },
      selection: coding().mode,
      sandbox: () => ok({ sandbox: {} as never, provider: backend().provider }),
      record: (s) => ({ record: async () => ({}) as RecordRef, sink: s }),
      authorizations: { use: () => null },
      writer: () => undefined,
    });
    const answered = await seam.admit({ run: runOf(30), spec: {} as never, sink });
    expect(answered).toMatchObject({ kind: "admitted" });
    // The composition's wrap settles first, with the record it read back; the kernel's settle follows.
    seam.recorded?.(runOf(30), ok(ref(3)));
    seam.recorded?.(runOf(30), ok(ref(9)));
    const authority = await seam.authorized();
    expect(authority?.bound).toEqual(ref(3));
    expect(seam.authority()).toBe(authority);
  });
});

describe("the lazily built route and handle (ruling 3 for T94e, point 2)", () => {
  it("throws a programming error when the handle or the client is read before the route is built inside createRun", async () => {
    const closed: string[] = [];
    const broker = await connectRunBroker({
      run: runOf(31),
      composition: {
        egress: async () =>
          ok({
            fingerprints: async () => ok({ key: new Uint8Array(32), fingerprints: [] }),
            close: async () => void closed.push("closed"),
          } as never),
        keystore: () => ({ ok: false, error: { code: "custody_unavailable" } }) as never,
        model: () => ({ ok: false, error: { code: "config_invalid" } }) as never,
      },
      reader: {} as never,
      secrets: [],
      route: { endpoint: MODEL.endpoint } as never,
      now: () => 0,
    });
    if (!broker.ok) {
      throw new Error("the stub broker did not connect");
    }
    const b = broker.value;
    expect(() => b.handle.kind).toThrow(RangeError);
    expect(() => (b.handle as unknown as { baseUrl: string }).baseUrl).toThrow(RangeError);
    expect(() => b.client.estimate({} as never)).toThrow(RangeError);
    expect(b.base()).toBe("");
    await b.close();
    expect(closed).toEqual(["closed"]);
  });
});

describe("the two createRun wraps compose (AC3; ruling 2 for T94e, point 4)", () => {
  /** One run over `k` whose store's `createRun` is observed, and, for the mutant, given its producers reversed. */
  async function observed(k: Composed, n: number, reorder: boolean) {
    const seen: ProducerRef[][] = [];
    const r = await runScripted(k, n, [], {
      edit: (q, d) => [
        q,
        {
          ...d,
          composition: {
            ...d.composition,
            store: () => {
              const s = d.composition.store();
              if (!s.ok) {
                return s;
              }
              const ledger = new Proxy(s.value.ledger, {
                get: (t, key) => {
                  if (key === "createRun") {
                    return (header: never, producers: readonly ProducerRef[], ...rest: never[]) => {
                      const given = reorder ? [...producers].reverse() : producers;
                      seen.push([...given]);
                      return t.createRun(header, given, ...rest);
                    };
                  }
                  const v: unknown = Reflect.get(t, key, t);
                  return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
                },
              });
              return ok({ ...s.value, ledger });
            },
          },
        },
      ],
    });
    return { r, producers: seen[0] ?? [] };
  }

  it("keeps the producers' order and T94d's identify over the lazily built route; the broker's records follow the header group in order; a reordering mutant fails", async () => {
    const k = await composed("wraps");
    install(k.w, kinds);
    const { r, producers } = await observed(k, 32, false);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(ordered(producers)).toBe(true);
    const events: readonly EventEnvelope[] = r.events ?? [];
    // identify names each call's committed request record and the guard's reservation for it.
    const requested = ofKind(events, "model.call.requested");
    const consumed = ofKind(events, "budget.usage.consumed");
    expect(consumed.length).toBe(requested.length);
    for (const c of consumed) {
      const p = c.payload as {
        attempt: string;
        reservation: string;
        observation: { seq: number; hash: string };
      };
      const [, call, attempt] = p.attempt.split(":").map(Number);
      const req = requested.find(
        (e) =>
          (e.payload as { call: number; attempt: number }).call === call &&
          (e.payload as { call: number; attempt: number }).attempt === attempt,
      );
      expect([p.observation.seq, p.observation.hash]).toEqual([req?.seq, req?.hash]);
      expect(p.reservation.endsWith(p.attempt)).toBe(true);
    }
    const header = events.find((e) => e.kind === "ledger.run.created")?.commit;
    const after = events.filter((e) => e.commit !== header).map((e) => e.kind);
    const at = [
      "egress.broker.lifecycle",
      "egress.policy.loaded",
      "secrets.bindings.bound",
      "secrets.placement.minted",
      "model.call.requested",
    ].map((x) => after.indexOf(x));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    // The mutant: a wrap that reorders the producers it passes on fails the order.
    const mutant = await observed(k, 33, true);
    expect(ordered(mutant.producers)).toBe(false);
  });
});
