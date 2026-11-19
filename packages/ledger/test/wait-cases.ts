// The ledger kit's T42 cases (SD-074, SD-199; deliverable 7), in its S3 stage, with the wait adoption
// in its S2 stage (`waitAdoption`, run from the kit's bare-loop adoption): C0 trigger admission, the
// approval deadline as the target acceptance TTL, SD-199's long-HITL refusal, and the listing that
// skips parked lineage, live and lease-expired runs. Public entry points and the shared fixture only.
import type { ExecutionEnvelopePolicy, TriggerSpec } from "@heniochos/contracts/run";
import {
  admitTrigger,
  approvalWait,
  createSweeper,
  longHitl,
  readWaits,
  suspendedDraft,
} from "@heniochos/ledger";
import type { Scenario } from "@heniochos/testkit";
import { COUNTERS, PRODUCERS, approvalDraft, parkedDraft, rig } from "./fixtures/waits.fixture.js";

const held = (id: string) =>
  ({
    id,
    source: { kind: "timer", at: "2026-11-01T00:00:05.000Z" },
    tier: "wait",
    ttl: { kind: "held" },
  }) as never;

/** The wait adoption S2 runs: a wait recorded at a boundary outlives its writer, is folded from the store alone and resumed once, by the sweep, through the lease. */
export async function waitAdoption(): Promise<boolean> {
  const r = rig();
  const w = await r.run(1);
  const d = suspendedDraft({ waits: [held("t")], counters: COUNTERS }, { clock: r.time.clock });
  if (!d.ok) {
    return false;
  }
  await w.append([d.value]);
  await w.lease.release();
  const before = (await readWaits(r.process(2).reader, w.run, r.time.clock.now())).waits[0]?.state;
  r.time.advance(5_000);
  const resume = async () =>
    ((t) =>
      t.ok ? ({ kind: "resumed" } as const) : ({ kind: "refused", code: t.error.code } as const))(
      await r.process(3).acquire(w.run, PRODUCERS),
    );
  const report = await createSweeper({ ledger: r.process(2), resume, clock: r.time.clock }).sweep({
    limit: 1,
  });
  return (
    before === "pending" && report.advanced === 1 && report.visited[0]?.advanced?.kind === "resumed"
  );
}

export const WAIT_CASES: readonly Scenario[] = [
  {
    id: "admits-the-c0-triggers-and-refuses-later-kinds",
    run: async () => {
      const r = rig();
      const run = (await r.run(1)).run;
      const t = (source: unknown, tier = "wait") =>
        admitTrigger({ source, target: { kind: "run", run }, tier } as TriggerSpec, run);
      const code = (x: ReturnType<typeof t>) => (x.ok ? "ok" : x.error.code);
      return [
        {
          name: "a timer, a HITL response and an input on the wait or manual tier are admitted",
          holds: [
            t({ kind: "timer", at: "2026-11-02T00:00:00.000Z" }),
            t({ kind: "input", operation: "op-1" }, "manual"),
          ].every((x) => x.ok),
        },
        {
          name: "cron, interval and source triggers are refused unsupported_source",
          holds: [
            t({ kind: "cron", expression: "0 * * * *" }),
            t({ kind: "interval", everyMs: 1 }),
            t({ kind: "source", source: "s-1" }),
          ].every((x) => code(x) === "unsupported_source"),
        },
        {
          name: "the deadline and scheduler tiers are refused tier_unsupported",
          holds: ["deadline", "scheduler"].every(
            (tier) => code(t({ kind: "input", operation: "op-1" }, tier)) === "tier_unsupported",
          ),
        },
      ];
    },
  },
  {
    id: "takes-the-approval-deadline-as-the-ttl-and-holds-every-other-wait",
    run: async () => {
      const r = rig();
      const w = await r.run(1);
      await w.append([approvalDraft(w.run, 1, "2026-11-01T00:10:00.000Z")]);
      let request;
      for await (const e of r
        .process(1)
        .reader.events(w.run, { kinds: ["authority.approval.requested"] })) {
        request = e;
      }
      const a = request ? approvalWait(request, "w-a") : undefined;
      const d = a?.ok
        ? suspendedDraft({
            waits: [
              a.value,
              {
                id: "w-i",
                source: { kind: "input", operation: "op-1" },
                tier: "manual",
                ttl: { kind: "held" },
              } as never,
            ],
            counters: COUNTERS,
          })
        : undefined;
      if (d?.ok) {
        await w.append([d.value]);
      }
      const at = async (iso: string) =>
        (await readWaits(r.process(2).reader, w.run, Date.parse(iso))).waits
          .map((x) => x.state)
          .join();
      return [
        {
          name: "the approval wait's TTL is its request's deadline",
          holds:
            a?.ok === true &&
            a.value.ttl.kind === "deadline" &&
            a.value.ttl.at === "2026-11-01T00:10:00.000Z",
        },
        {
          name: "before the deadline both wait; at it the approval expires and the held input still waits",
          holds:
            (await at("2026-11-01T00:09:59.999Z")) === "pending,pending" &&
            (await at("2026-11-01T00:10:00.000Z")) === "expired,pending" &&
            (await at("2126-01-01T00:00:00.000Z")) === "expired,pending",
        },
      ];
    },
  },
  {
    id: "refuses-a-long-hitl-profile-with-sd-199",
    run: async () => {
      const policy = {
        timeouts: { stepMs: 900_000, approvalDeadlineMs: 900_000 },
        guards: { noProgressMs: 600_000 },
        budget: { turn_wall_ms: 1_800_000, run_wall_ms: "not-enforced" },
      } as unknown as ExecutionEnvelopePolicy;
      const p = longHitl(policy, { profile: "long-hitl@1" });
      return [
        {
          name: "a long-HITL profile request is refused long_hitl_unsupported with the earliest bound",
          holds:
            !p.ok &&
            p.error.code === "long_hitl_unsupported" &&
            p.error.earliest.clock === "noProgressMs" &&
            p.error.earliest.ms === 600_000,
        },
        {
          name: "a wait within the bound is admitted and one past it refused",
          holds:
            longHitl(policy, { waitMs: 60_000 }).ok && !longHitl(policy, { waitMs: 600_001 }).ok,
        },
      ];
    },
  },
  {
    id: "lists-parked-lineage-live-and-unproven-runs-without-advancing-them",
    run: async () => {
      const r = rig();
      const parent = await r.run(1);
      const child = await r.run(1, parent.run);
      await child.append([parkedDraft()]);
      await child.lease.release();
      await parent.lease.release();
      const live = await r.run(2);
      const expired = await r.run(3);
      r.time.advance(31_000);
      await live.lease.renew();
      const calls: string[] = [];
      const s = createSweeper({
        ledger: r.process(8),
        resume: async (x) => (calls.push(x.run), { kind: "parked" }),
        clock: r.time.clock,
      });
      const listed = await s.list();
      const of = (x: { run: { run: string } }) =>
        listed.find((y) => y.run.run === x.run.run)?.standing;
      const report = await s.sweep({ limit: 4 });
      return [
        {
          name: "the parked child and its parent are held; the live run is live; the expired lease proves nothing",
          holds:
            [of(parent), of(child), of(live), of(expired)].join() ===
            "lineage_parked,parked,live,unproven",
        },
        {
          name: "the sweep advances none of them",
          holds: report.advanced === 0 && calls.length === 0,
        },
      ];
    },
  },
];
