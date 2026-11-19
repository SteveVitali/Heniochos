/**
 * The one local `ComputeFence` (SD-097; ADR-217; REQ-DX-154; T9's seam, for T39's recovery and LV-02):
 * a process-group fence over a durable registry.
 * - **The registry.** Before a command starts, the backend appends `starting` for it (run, placement,
 *   holder generation); once its process group exists, `started` with the group's id and start time;
 *   when it has ended, `exited`. Each line is synced before the next step, and the file lives in the
 *   backend's state root, which no sandboxed process can read or write. A takeover in another process
 *   reads the same file.
 * - **A stop** of a previous holder generation on a run's placements kills each of that generation's
 *   live groups and then observes, from the process table, that none remains. It is `confirmed` only
 *   when every execution is accounted for: no `starting` without its group, no process descended from a
 *   group that has left it, and no group alive at the deadline. Anything else is `held`, naming each
 *   residual. Either way the stop is recorded first (`sandbox.fence.applied`), and a confirmed stop's
 *   `StopEvidence` cites that record as its proof, as T39's `stopOf` requires; a stop that cannot be
 *   recorded, or a registry or table that cannot be read, is `held` or `unsupported`, never confirmed.
 * - **Identity.** A group is signalled only while its leader is the process that was recorded, judged by
 *   its start time, so a reused process id is never signalled.
 * A descendant that leaves its group and whose parent has already exited is not visible in the table;
 * the run's start-up sweep is that gap's closure, as on the Linux helper (spec §7.1).
 */
import { appendFileSync, closeSync, fsyncSync, mkdirSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type RecordRef, type RunRef, digest, unwrap } from "@heniochos/contracts";
import type {
  ComputeFence,
  FenceTarget,
  HolderGeneration,
  SandboxFenceAppliedBody,
} from "@heniochos/contracts/compute";
import type { StopEvidence, StopResult } from "@heniochos/contracts/run";
import { type ProcessRow, processTable, signalGroup } from "./spawn.js";

/** Records the fence's stop on the run (the `sandbox.fence.applied` body) and returns the committed record. */
export type FenceRecorder = (body: SandboxFenceAppliedBody) => Promise<RecordRef>;
type Line =
  | {
      readonly e: "starting";
      readonly id: string;
      readonly placement: string;
      readonly holder: string;
      readonly generation: number;
      readonly at: number;
    }
  | { readonly e: "started"; readonly id: string; readonly pgid: number; readonly at: number }
  | { readonly e: "exited"; readonly id: string; readonly at: number };
/** One execution as the registry holds it. */
export interface Execution {
  readonly id: string;
  readonly placement: string;
  readonly holder: string;
  readonly generation: number;
  readonly at: number;
  readonly pgid?: number;
  readonly startedAt?: number;
  readonly exited: boolean;
}

/** The residual reasons a held stop names. */
export const FENCE_RESIDUALS = [
  "start_unrecorded",
  "descendant_outside_group",
  "group_survived",
  "registry_unreadable",
  "table_unreadable",
  "target_invalid",
  "stop_unrecorded",
] as const;
export type FenceResidual = (typeof FENCE_RESIDUALS)[number];
export const FENCE_REASONS = Object.freeze({
  id: "heniochos/sandbox/fence-residual@1",
  digest: unwrap(digest([...FENCE_RESIDUALS]), "sandbox"),
});
/** How far a leader's table start time may sit from the recorded one, the table having second precision. */
const START_SLACK_MS = 2_000;

const runKey = (run: RunRef): string => unwrap(digest(run), "sandbox").slice("sha256:".length);

/** The durable registry of a backend's executions, one file per run under `dir`. */
export class FenceRegistry {
  constructor(readonly dir: string) {}
  file(run: RunRef): string {
    return join(this.dir, `${runKey(run)}.jsonl`);
  }
  append(run: RunRef, line: Line): void {
    mkdirSync(this.dir, { recursive: true, mode: 0o700 });
    const fd = openSync(this.file(run), "a", 0o600);
    try {
      appendFileSync(fd, `${JSON.stringify(line)}\n`);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  }
  /** The run's executions, or null when the file cannot be read or holds a line it cannot read. */
  read(run: RunRef): readonly Execution[] | null {
    let text: string;
    try {
      text = readFileSync(this.file(run), "utf8");
    } catch (e) {
      return (e as NodeJS.ErrnoException).code === "ENOENT" ? [] : null;
    }
    const byId = new Map<string, Execution>();
    for (const raw of text.split("\n")) {
      if (!raw) {
        continue;
      }
      let l: Line;
      try {
        l = JSON.parse(raw) as Line;
      } catch {
        return null;
      }
      const x = byId.get(l.id);
      if (l.e === "starting") {
        byId.set(l.id, {
          id: l.id,
          placement: l.placement,
          holder: l.holder,
          generation: l.generation,
          at: l.at,
          exited: false,
        });
      } else if (!x) {
        return null;
      } else {
        byId.set(
          l.id,
          l.e === "started" ? { ...x, pgid: l.pgid, startedAt: l.at } : { ...x, exited: true },
        );
      }
    }
    return [...byId.values()];
  }
}

const iso = (ms: number) => new Date(ms).toISOString();
const descendants = (rows: readonly ProcessRow[], roots: ReadonlySet<number>): ProcessRow[] => {
  const out: ProcessRow[] = [];
  const seen = new Set(roots);
  for (let grew = true; grew;) {
    grew = false;
    for (const r of rows) {
      if (!seen.has(r.pid) && seen.has(r.ppid)) {
        seen.add(r.pid);
        out.push(r);
        grew = true;
      }
    }
  }
  return out;
};

export interface FenceDeps {
  readonly registry: FenceRegistry;
  readonly record: FenceRecorder;
  readonly clock: { now(): number };
  /** The process table; the backend's `/bin/ps` read by default. */
  readonly processes?: () => Promise<readonly ProcessRow[] | null>;
  /** Waits between table reads while a killed group drains. */
  readonly pause?: (ms: number) => Promise<void>;
}

/** The process-group fence over `deps.registry`. */
export function createProcessGroupFence(deps: FenceDeps): ComputeFence {
  const table = deps.processes ?? processTable;
  const pause = deps.pause ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  return {
    async stop(previous: HolderGeneration, target: FenceTarget, options) {
      const t0 = deps.clock.now();
      const placements = [...(target?.placements ?? [])];
      const deadline = Date.parse(target?.deadline ?? "");
      if (!placements.length || !Number.isFinite(deadline)) {
        return {
          kind: "unsupported",
          reason: { schema: FENCE_REASONS, code: "target_invalid" },
        } as StopResult;
      }
      const residual: FenceResidual[] = [];
      const all = deps.registry.read(target.run);
      if (!all) {
        residual.push("registry_unreadable");
      }
      const mine = (all ?? []).filter(
        (x) =>
          x.holder === previous.holder &&
          x.generation === previous.generation &&
          (placements as readonly string[]).includes(x.placement) &&
          !x.exited,
      );
      for (const x of mine) {
        if (x.pgid === undefined) {
          residual.push("start_unrecorded");
        }
      }
      const rows = await table();
      if (!rows) {
        residual.push("table_unreadable");
      }
      // The recorded groups whose leader, if still present, is the recorded process.
      const groups = mine.flatMap((x) => {
        if (x.pgid === undefined || !rows) {
          return [];
        }
        const leader = rows.find((r) => r.pid === x.pgid);
        return leader && Math.abs(leader.started - (x.startedAt ?? x.at)) > START_SLACK_MS
          ? []
          : [x.pgid];
      });
      let stopped = 0;
      for (const g of groups) {
        const members = new Set((rows ?? []).filter((r) => r.pgid === g).map((r) => r.pid));
        if (!members.size) {
          continue;
        }
        for (const _ of descendants(rows ?? [], members).filter((r) => r.pgid !== g)) {
          residual.push("descendant_outside_group");
        }
        if (signalGroup(g, "SIGKILL")) {
          stopped += 1;
        }
      }
      // Observe: no recorded group keeps a member, until the deadline or the caller's abort.
      let alive = groups.filter((g) => signalGroup(g, 0));
      while (alive.length > 0 && deps.clock.now() < deadline && !options?.signal?.aborted) {
        await pause(20);
        alive = alive.filter((g) => signalGroup(g, 0));
      }
      for (const _ of alive) {
        residual.push("group_survived");
      }
      const confirmed = residual.length === 0;
      const body: SandboxFenceAppliedBody = {
        previous: { holder: previous.holder, generation: previous.generation },
        placements: placements as SandboxFenceAppliedBody["placements"],
        method: "process-group",
        stopped,
        unaccounted: residual.length,
        confirmed,
        ms: Math.max(0, Math.round(deps.clock.now() - t0)),
      };
      let proof: RecordRef;
      try {
        proof = await deps.record(body);
      } catch {
        return {
          kind: "unsupported",
          reason: { schema: FENCE_REASONS, code: "stop_unrecorded" },
        } as StopResult;
      }
      const evidence = {
        subject: {
          holder: previous.holder,
          generation: previous.generation,
          placement: placements[0],
        },
        mechanism: "process-tree",
        observedAt: iso(deps.clock.now()),
        proof: [proof],
        coveredDescendants: [],
        keyHolders: [],
        keyReleaseProof: [],
        residual: residual.map((code) => ({
          reason: { schema: FENCE_REASONS, code },
          holder: previous.holder,
        })),
        externalEffects: [],
      } as unknown as StopEvidence;
      return (
        confirmed
          ? { kind: "confirmed", evidence }
          : {
              kind: "held",
              evidence,
              reasons: residual.map((code) => ({ schema: FENCE_REASONS, code })),
            }
      ) as StopResult;
    },
  };
}
