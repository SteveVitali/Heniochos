import "./loopback.js";
// T94n deliverable 4, "Refused after the hand-over" (ADR-335; worker ruling 2 for T94n, form (a)), over the
// default composed world: the SQLite store, the real broker child, the fixture backend and scripted model
// exchanges. A skills run's host crashed after its test command was permitted, before its marker; its
// skill tree then changed. A fresh composition takes it over: the hand-over admits the run inside
// `recover`, and recovery re-dispatches the command through the restarted broker, whose program tunnels
// once through the placement's minted token, so the broker's batch holds that dispatch's record. `finish`
// then refuses the resume `digest_mismatch`. Its close (`broker.leases.end()`) flushes the broker's batch
// onto the run's stream before the run's lease is released, and nothing is appended after the release; the
// run stays open with its takeover recorded, the broker's child is stopped at the exit (`closingWith`),
// and the next takeover reads `released`. The file connects to the broker's listener, so it takes the
// loopback-only guard (T94a; worker ruling 2, point 4).
import { writeFileSync } from "node:fs";
import { type EventEnvelope, type RunRef, ok } from "@heniochos/contracts";
import type { ComposedRunDeps, ComposedRunRequest } from "@heniochos/sdk";
import { TEST_COMMAND_TOOL } from "@heniochos/verify";
import { describe, expect, it } from "vitest";
import { connectVia } from "./broker-support.js";
import { CHECK } from "./composed-support.js";
import { type Stopped, crashedAt, markerOf, resumedBy } from "./recovery-support.js";
import { SELECTION, extensionsOf, installSkill } from "./skill-support.js";

/** What the takeover's broker and store did, in order (each flush settled, each lease released, with the record's length then), and its listener. */
interface Watch {
  readonly order: string[];
  readonly released: number[];
  port?: number;
  token?: string;
  state?: () => string;
}
/** `d` with its broker's flush and mint, and its store's takeover lease, watched into `w`. */
function watched(d: ComposedRunDeps, run: RunRef, w: Watch): ComposedRunDeps {
  const length = async (reader: { events(r: RunRef): AsyncIterable<unknown> }) => {
    let n = 0;
    for await (const _ of reader.events(run)) {
      n += 1;
    }
    return n;
  };
  return {
    ...d,
    composition: {
      ...d.composition,
      egress: async (start, deps) => {
        const h = await d.composition.egress(start, deps);
        if (!h.ok) {
          return h;
        }
        [w.port, w.state] = [(h.value.endpoint as { port: number }).port, () => h.value.state()];
        return ok({
          ...h.value,
          flush: async () => {
            await h.value.flush();
            w.order.push("flushed");
          },
          mint: async (p) => {
            const m = await h.value.mint(p);
            if (m.ok) {
              w.token = m.value.routeToken;
            }
            return m;
          },
        });
      },
      store: () => {
        const s = d.composition.store();
        if (!s.ok) {
          return s;
        }
        const { ledger } = s.value;
        const acquire: typeof ledger.acquire = async (...a) => {
          const r = await ledger.acquire(...a);
          if (!r.ok) {
            return r;
          }
          const { lease } = r.value;
          const release: typeof lease.release = async () => {
            w.released.push(await length(ledger.reader));
            w.order.push("released");
            return lease.release();
          };
          return ok({
            ...r.value,
            lease: Object.assign(Object.create(lease) as object, { release }) as typeof lease,
          });
        };
        return ok({
          ...s.value,
          ledger: new Proxy(ledger, {
            get: (t, key) => {
              if (key === "acquire") {
                return acquire;
              }
              const v: unknown = Reflect.get(t, key, t);
              return typeof v === "function" ? (v as (...x: unknown[]) => unknown).bind(t) : v;
            },
          }),
        });
      },
    },
  };
}
const kinds = (events: readonly EventEnvelope[]) => events.map((e) => e.kind);

describe("a resume refused after the hand-over (AC4; worker ruling 2 for T94n)", () => {
  it("is admitted in recover and re-dispatches through the broker; finish refuses digest_mismatch, flushes the broker's batch before the release, appends nothing after it, and the next takeover reads released", async () => {
    // The recovered command tunnels once through the restarted broker with its dispatch's minted token.
    const w: Watch = { order: [], released: [] };
    const tunnels: unknown[] = [];
    const s: Stopped = await crashedAt("refused-handover", 78, [], markerOf(TEST_COMMAND_TOOL), {
      backend: {
        programs: {
          [CHECK]: async (_options, _request, echo) => {
            tunnels.push(await connectVia(w.port as number, w.token as string, "127.0.0.1:9"));
            return echo?.(JSON.stringify({ executed: 1, failed: 0 }));
          },
        },
      },
      edit: (q, d, k) => {
        const fmt = installSkill(k.w, "fmt");
        return [{ ...q, trust: { admissions: [fmt] }, skills: SELECTION }, d];
      },
    });
    const run = s.request.run as RunRef;
    writeFileSync(`${extensionsOf(s.k.w)}/fmt/notes.md`, "changed since the start");
    // The resume names the same selection and no configured admission.
    const { trust: _trust, ...again } = s.request;
    const resumed = await resumedBy({ ...s, request: again as ComposedRunRequest }, [], {
      deps: (d) => watched(d, run, w),
    });
    expect(resumed.exit).toMatchObject({
      kind: "resume_refused",
      refusal: { code: "digest_mismatch" },
    });
    const events = resumed.events;
    const taken = events.findIndex((e) => e.kind === "ledger.run.resumed");
    const since = events.slice(taken);
    // The admission inside `recover`, then the command's re-dispatch through the broker: minted, its one
    // tunnel refused by the placement's policy and recorded, revoked at its settle.
    const minted = since.findIndex((e) => e.kind === "secrets.placement.minted");
    const dispatched = since.findIndex((e) => e.kind === "effects.effect.dispatched");
    expect(taken).toBeGreaterThan(0);
    expect(minted).toBeGreaterThan(0);
    expect(dispatched).toBeGreaterThan(minted);
    expect(tunnels).toEqual([{ status: 403, refusal: "host_not_allowed" }]);
    expect(
      since.filter(
        (e) =>
          e.kind === "egress.request.decided" && (e.payload as { mode?: string }).mode === "tunnel",
      ),
    ).toHaveLength(1);
    expect(kinds(since)).toContain("secrets.placement.revoked");
    expect(kinds(since)).not.toContain("model.call.requested");
    // `finish`'s close: the broker's batch flushed onto the stream before the release, and nothing after it.
    expect(w.order).toEqual(["flushed", "released"]);
    expect(w.released).toEqual([events.length]);
    // The run is open; the broker is closed at the exit (`closingWith`), its listener gone with every
    // credential it minted, the dispatch's revoked at its settle before that.
    expect(kinds(events).some((k) => /^ledger\.run\.(completed|failed|cancelled)$/u.test(k))).toBe(
      false,
    );
    const after = await connectVia(w.port as number, w.token as string, "127.0.0.1:9").catch(
      (e: unknown) => (e as { code?: string }).code,
    );
    expect([w.state?.(), after]).toEqual(["unavailable", "ECONNREFUSED"]);
    // The next takeover reads `released`.
    const next = await resumedBy({ ...s, request: again as ComposedRunRequest }, [], {
      after: resumed.k,
    });
    expect(
      next.events
        .filter((e) => e.kind === "ledger.run.resumed")
        .map((e) => (e.payload as { reason?: string }).reason),
    ).toEqual(["released", "released"]);
  });
});
