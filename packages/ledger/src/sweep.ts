/**
 * The C0 listing, advance and start-up sweep over a store's suspended runs (SD-074; T42; spec §5.1,
 * §13.4; R5 §3.3, §4.2; L5:493–494; REQ-PLAT-315, -316, REQ-RUN-606, -610, REQ-ARCH-220). Nothing here
 * keeps a queue or a timer: every standing is read from the store's committed records and lease rows
 * at the moment of the call, and nothing is appended for a run that is skipped.
 * - **Standing.** A parked run, and every run in its lineage (its ancestors and descendants), stays
 *   where it is until an authorized unpark or cancel; a live-leased run and an engine-bound run are
 *   never advanced natively; an expired lease is no proof the holder stopped (`unproven`); an
 *   eligible run is `actionable` when it has work to resume, otherwise `waiting`.
 * - **Advance.** Only an actionable run is advanced, and only through the injected resume, which
 *   takes the run's lease and raises its fence by compare-and-set (T25, T41): a live holder refuses it
 *   `held` and nothing is written. A reconstructed stop is recorded after the takeover. The gate is
 *   asked again at `moment: 'resume'` just before (T84), and a refusal skips the run, appending nothing.
 * - **Sweep.** Roots before children, at most `limit` advances, and no child is advanced
 *   independently when its parent was held or did not resume.
 */
import { type AmbientDeps, type CallOptions, type RunRef, ambient } from "@heniochos/contracts";
import type { ResumeGate, RunWriter } from "@heniochos/contracts/run";
import type { OpenRun, RunLedger } from "./ledger.js";
import { type WaitFacts, type WaitView, readWaits, recordStop } from "./waits.js";

/** `closed` is an advance of a run that is not open (terminal, or not in this store); a listing never reports it. */
export type Standing =
  | "closed"
  | "parked"
  | "lineage_parked"
  | "live"
  | "engine_bound"
  | "unproven"
  | "gate_refused"
  | "waiting"
  | "actionable";
/** One open run as a listing reports it, with no client attached (REQ-PLAT-316). */
export interface RunStanding {
  readonly run: RunRef;
  readonly standing: Standing;
  readonly lease: OpenRun["lease"];
  /** Open ancestors above it: 0 for a root. */
  readonly depth: number;
  readonly parent?: string;
  readonly parked?: WaitFacts["parked"];
  readonly waits: readonly WaitView[];
}
/** What the injected resume (T41's resumer, or a hand-rolled loop's) did with one run. */
export type SweepOutcome =
  | { readonly kind: "resumed"; readonly writer?: RunWriter }
  | { readonly kind: "parked" }
  | { readonly kind: "refused"; readonly code: string };
export interface SweeperDeps extends AmbientDeps {
  readonly ledger: Pick<RunLedger, "open" | "reader">;
  /** Resumes one run under its pinned code identity, taking its lease and fence (T41's `Resumer.resume`). */
  resume(run: RunRef, options?: CallOptions): Promise<SweepOutcome>;
  /** The composer's engine bindings (REQ-ARCH-220, REQ-RUN-612): a bound run is advanced only by its adapter. C0 records none. */
  bound?(run: RunRef): boolean | Promise<boolean>;
  /** The start-up and resume gate (SD-195; T84's generation gate): a refused run is not advanced. */
  readonly gate?: ResumeGate;
}
export type AdvanceResult =
  | {
      readonly advanced: SweepOutcome;
      readonly stop?: { readonly seq: number; readonly hash: string };
    }
  | { readonly skipped: Standing };
export interface SweepReport {
  readonly visited: readonly {
    readonly run: RunRef;
    readonly standing: Standing;
    readonly advanced?: SweepOutcome;
    readonly skipped?: "ancestor_held" | "bound_reached";
  }[];
  readonly advanced: number;
  /** The bound stopped the sweep with actionable runs left. */
  readonly truncated: boolean;
}
export interface Sweeper {
  list(options?: CallOptions): Promise<readonly RunStanding[]>;
  advance(run: RunRef, options?: CallOptions): Promise<AdvanceResult>;
  sweep(options: CallOptions & { readonly limit: number }): Promise<SweepReport>;
}

export function createSweeper(deps: SweeperDeps): Sweeper {
  const { clock } = ambient(deps);
  const { reader } = deps.ledger;
  // Each listed run's committed head, for the gate's resume-moment check before its advance.
  const heads = new WeakMap<RunStanding, NonNullable<WaitFacts["head"]>>();

  async function list(options?: CallOptions): Promise<readonly RunStanding[]> {
    const open = await deps.ledger.open();
    const now = clock.now();
    const facts = new Map<string, { o: OpenRun; f: WaitFacts }>();
    for (const o of open) {
      facts.set(o.run.run, { o, f: await readWaits(reader, o.run, now, options) });
    }
    const up = (id: string): string[] => {
      const chain: string[] = [];
      for (
        let p = facts.get(id)?.f.parent;
        p && facts.has(p) && !chain.includes(p) && chain.length < 64;
        p = facts.get(p)?.f.parent
      ) {
        chain.push(p);
      }
      return chain;
    };
    // A parked run holds its whole lineage: its ancestors and every run below it (R5 §3.3 step 2; REQ-RUN-610).
    const held = new Set<string>();
    for (const [id, { f }] of facts) {
      if (f.parked) {
        for (const a of up(id)) {
          held.add(a);
        }
      }
    }
    for (const id of facts.keys()) {
      if (up(id).some((a) => facts.get(a)?.f.parked)) {
        held.add(id);
      }
    }
    const out: RunStanding[] = [];
    for (const [id, { o, f }] of facts) {
      // The first rule that holds, each checked only when the ones before it do not.
      let standing: Standing;
      if (f.parked) {
        standing = "parked";
      } else if (held.has(id)) {
        standing = "lineage_parked";
      } else if (o.lease === "live") {
        standing = "live";
      } else if (await deps.bound?.(o.run)) {
        standing = "engine_bound";
      } else if (o.lease === "expired") {
        standing = "unproven";
      } else if (
        deps.gate &&
        // A run this store's reader cannot read, such as one a restore recovered, is never admitted.
        (!f.head ||
          (
            await deps.gate.check(
              { run: o.run, moment: "start-up", head: { kind: "committed", ...f.head } } as never,
              options,
            )
          ).verdict !== "admit")
      ) {
        standing = "gate_refused";
      } else {
        standing = f.ready ? "actionable" : "waiting";
      }
      const s: RunStanding = {
        run: o.run,
        standing,
        lease: o.lease,
        depth: up(id).length,
        ...(f.parent ? { parent: f.parent } : {}),
        ...(f.parked ? { parked: f.parked } : {}),
        waits: f.waits,
      };
      if (f.head) {
        heads.set(s, f.head);
      }
      out.push(s);
    }
    // Roots before children; within a depth, by run id, so a sweep's order is reproducible.
    return out.sort(
      (a, b) => a.depth - b.depth || (a.run.run < b.run.run ? -1 : a.run.run > b.run.run ? 1 : 0),
    );
  }

  async function step(s: RunStanding, options?: CallOptions): Promise<AdvanceResult> {
    if (s.standing !== "actionable") {
      return { skipped: s.standing };
    }
    const head = heads.get(s);
    if (
      deps.gate &&
      (!head ||
        (
          await deps.gate.check(
            { run: s.run, moment: "resume", head: { kind: "committed", ...head } } as never,
            options,
          )
        ).verdict !== "admit")
    ) {
      return { skipped: "gate_refused" };
    }
    const advanced = await deps.resume(s.run, options);
    if (advanced.kind !== "resumed" || !advanced.writer) {
      return { advanced };
    }
    const stop = await recordStop(advanced.writer, reader, options);
    return { advanced, ...(stop.ok && stop.value ? { stop: stop.value } : {}) };
  }

  return {
    list,
    async advance(run, options) {
      const s = (await list(options)).find(
        (x) => x.run.run === run.run && x.run.scope.store === run.scope.store,
      );
      return s ? step(s, options) : { skipped: "closed" };
    },
    async sweep(options) {
      const visited: SweepReport["visited"][number][] = [];
      // The runs whose children wait: held, skipped, or advanced without resuming.
      const blocked = new Set<string>();
      let advanced = 0;
      let truncated = false;
      const all = await list(options);
      for (const s of all) {
        // A child is not advanced on its own when its parent cannot continue (R5 §3.3 step 3).
        const parent = s.parent === undefined ? undefined : all.find((x) => x.run.run === s.parent);
        if (
          parent &&
          (blocked.has(parent.run.run) || !["actionable", "waiting"].includes(parent.standing))
        ) {
          blocked.add(s.run.run);
          visited.push({
            run: s.run,
            standing: s.standing,
            ...(s.standing === "actionable" ? { skipped: "ancestor_held" as const } : {}),
          });
          continue;
        }
        if (s.standing === "actionable" && advanced >= options.limit) {
          truncated = true;
          blocked.add(s.run.run);
          visited.push({ run: s.run, standing: s.standing, skipped: "bound_reached" });
          continue;
        }
        const r = await step(s, options);
        if ("advanced" in r) {
          advanced += 1;
          if (r.advanced.kind !== "resumed") {
            blocked.add(s.run.run);
          }
          visited.push({ run: s.run, standing: s.standing, advanced: r.advanced });
        } else {
          // An actionable run the gate refused at its resume moment holds its children too.
          if (s.standing === "actionable") {
            blocked.add(s.run.run);
          }
          visited.push({ run: s.run, standing: s.standing });
        }
      }
      return { visited, advanced, truncated };
    },
  };
}
