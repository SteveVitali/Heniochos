/**
 * The conversation view (T95b; SD-166's views; REQ-DX-312's "session view", its C0 slice; U2 §3.4's
 * "Sessions / attach"). It is a projection of one run's committed records, read through the Session
 * only (`runs/list`, `runs/get` and `runs/events`), and it appends nothing:
 * - **lineage:** the run's creation, its turns, and each start, suspension, resume, park and unpark
 *   of its writer, in record order; fork lineage is a later slice, refused by the call map;
 * - **the world binding:** the plan binding's plan and definition digests, the workspace manifest
 *   digest where one was materialised, and each placement's recorded probe report;
 * - **parking and holds:** a park with no later unpark, a run its engine holds and drives, and the
 *   store's recovery hold as the engine's health reads it;
 * - **the terminal outcome:** the terminal record's kind and `verification`, as recorded.
 * It offers reads and the run controls the call map holds, each a control of the run, never of
 * files: nothing it shows or offers changes the workspace, and an ended run offers none.
 */
import { contracts, type contractsEngine } from "@heniochos/sdk";

type Session = contractsEngine.EngineClient;
type Event = contracts.EventEnvelope;
type Payload = Readonly<Record<string, unknown>>;

/** The most records one `runs/events` page answers. */
const PAGE = 1024;
/** The records the lineage lists: the run's creation, its turns and its writer's life. */
const LINEAGE = new Set([
  "ledger.run.created",
  "ledger.turn.opened",
  "ledger.run.started",
  "ledger.run.suspended",
  "ledger.run.resumed",
  "ledger.run.parked",
  "ledger.run.unparked",
]);
/** A record after which the run's engine drives it, until a later stop record. */
const DRIVEN = new Set(["ledger.run.started", "ledger.run.resumed", "ledger.run.unparked"]);
const STOPPED = new Set(["ledger.run.suspended", "ledger.run.parked"]);
const TERMINAL = new Set(contracts.RUN_OUTCOMES.map((o) => `ledger.run.${o}`));

/** Every committed record of `run`, page after page, through the Session's `runs/events`. */
export async function recordsOf(
  session: Session,
  run: contracts.RunRef,
): Promise<contracts.Result<readonly Event[], contracts.Refusal>> {
  const records: Event[] = [];
  for (;;) {
    const after = records.at(-1)?.seq;
    const reply = await session.runs.events({ run, ...(after ? { after } : {}), limit: PAGE });
    if (reply.kind !== "result") {
      return contracts.err(contracts.refusal(reply.error.data.code, reply.error.message, ["run"]));
    }
    const { events } = reply.value as { readonly events: readonly Event[] };
    records.push(...events);
    if (events.length < PAGE) {
      return contracts.ok(records);
    }
  }
}
/** `record`'s payload, or an empty one. */
export const payloadOf = (record: Event | undefined): Payload => (record?.payload ?? {}) as Payload;

/** One lineage entry: its record's sequence and kind, and the record's scalar members. */
export interface LineageEntry {
  readonly seq: number;
  readonly kind: string;
  readonly detail: Readonly<Record<string, string | number | boolean>>;
}
/** One placement's recorded probe report: its level and each dimension's state. */
export interface ProbeView {
  readonly placement: string;
  readonly level: string;
  readonly enforcement: string;
  readonly dimensions: Readonly<Record<string, string>>;
}
/** A run control the call map holds: it acts on the run's record, never on its files. */
export interface RunControl {
  readonly control: "resume" | "unpark" | "cancel";
  readonly summary: string;
}
/** The view's states, each as the records hold it: a parked or suspended run never reads failed. */
export type ConversationState = "running" | "suspended" | "parked" | "ended";
/** One run's conversation view. */
export interface ConversationView {
  readonly run: contracts.RunRef;
  /** The last record the view read, which every member reflects. */
  readonly cursor: number;
  readonly state: ConversationState;
  readonly lineage: readonly LineageEntry[];
  readonly binding: {
    readonly planDigest?: string;
    readonly definitionDigest?: string;
    readonly workspaceManifest?: string;
    readonly probes: readonly ProbeView[];
  };
  readonly holds: {
    /** A park with no later unpark: the run waits for an authorized unpark, and has not failed. */
    readonly parked: boolean;
    /** The run's engine drives it now (ADR-364's held run), holding the one live run's slot. */
    readonly runHeld: boolean;
    /**
     * The store is in recovery hold, by the engine's health: every write but a restore fact is
     * refused.
     */
    readonly storeHeld: boolean;
  };
  /**
   * The terminal record as committed, which no control changes; none while the run has not ended.
   */
  readonly terminal?: { readonly seq: number; readonly outcome: Payload };
  readonly controls: readonly RunControl[];
}

const CONTROLS: Readonly<Record<RunControl["control"], string>> = Object.freeze({
  resume: "Resume the suspended run from its committed records",
  unpark: "Unpark the parked run, a gated resume under an eligible principal",
  cancel: "Cancel the run; its committed records stay as they are",
});
const controlsOf = (state: ConversationState): readonly RunControl[] => {
  const names: Record<ConversationState, readonly RunControl["control"][]> = {
    running: ["cancel"],
    suspended: ["resume", "cancel"],
    parked: ["unpark", "cancel"],
    ended: [],
  };
  return names[state].map((control) => Object.freeze({ control, summary: CONTROLS[control] }));
};
/** `payload`'s scalar members, the lineage's detail. */
const scalars = (payload: Payload) =>
  Object.fromEntries(
    Object.entries(payload).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)),
  ) as LineageEntry["detail"];
/**
 * Each placement's last recorded probe report: a placement is probed again at each of its sessions.
 */
export function probesOf(records: readonly Event[]): readonly ProbeView[] {
  const probes = records
    .filter((r) => r.kind === "sandbox.probe.recorded")
    .map((r) => {
      // The probe record's members, as `sandbox.probe.recorded`'s schema types them.
      const p = r.payload as Omit<ProbeView, "dimensions"> & {
        readonly dimensions: Readonly<Record<string, { readonly state: string }>>;
      };
      const states = Object.entries(p.dimensions).map(([d, v]) => [d, v.state] as const);
      const dimensions: Readonly<Record<string, string>> = Object.fromEntries(states);
      const { placement, level, enforcement } = p;
      return { placement, level, enforcement, dimensions };
    });
  return [...new Map(probes.map((p) => [p.placement, p])).values()];
}

/** The view of `records`, the committed records of `run`; `storeHeld` is the engine's health's. */
export function conversationOfRecords(
  run: contracts.RunRef,
  records: readonly Event[],
  storeHeld = false,
): ConversationView {
  const last = (kinds: ReadonlySet<string>) => records.findLast((r) => kinds.has(r.kind));
  const terminal = last(TERMINAL);
  const life = last(new Set([...DRIVEN, ...STOPPED]));
  const isParked = life?.kind === "ledger.run.parked";
  const isDriven = terminal === undefined && life !== undefined && DRIVEN.has(life.kind);
  let state: ConversationState = "suspended";
  if (terminal !== undefined) {
    state = "ended";
  } else if (isParked) {
    state = "parked";
  } else if (isDriven) {
    state = "running";
  }
  // Each read as its record's schema types it: the plan binding's digests, the manifest's digest.
  const { binding } = payloadOf(last(new Set(["compose.plan.bound"]))) as {
    readonly binding?: { readonly planDigest: string; readonly definitionDigest: string };
  };
  const { workspaceManifest } = payloadOf(last(new Set(["sandbox.workspace.materialized"]))) as {
    readonly workspaceManifest?: string;
  };

  return Object.freeze({
    run,
    cursor: records.at(-1)?.seq ?? 0,
    state,
    lineage: records
      .filter((r) => LINEAGE.has(r.kind))
      .map((r) => ({ seq: r.seq, kind: r.kind, detail: scalars(payloadOf(r)) })),
    binding: {
      ...(binding
        ? { planDigest: binding.planDigest, definitionDigest: binding.definitionDigest }
        : {}),
      ...(workspaceManifest ? { workspaceManifest } : {}),
      probes: probesOf(records),
    },
    holds: { parked: isParked && terminal === undefined, runHeld: isDriven, storeHeld },
    ...(terminal ? { terminal: { seq: terminal.seq, outcome: payloadOf(terminal) } } : {}),
    controls: controlsOf(state),
  });
}

/**
 * The runs the Session's principal may observe, through `runs/list`: each one a session to view.
 */
export async function listRuns(
  session: Session,
): Promise<contracts.Result<readonly contracts.RunRef[], contracts.Refusal>> {
  const reply = await session.runs.list({});
  return reply.kind === "result"
    ? contracts.ok(reply.value.runs as readonly contracts.RunRef[])
    : contracts.err(contracts.refusal(reply.error.data.code, reply.error.message));
}

/**
 * The conversation view of `run`, read through `session`: `runs/get` first, which answers the
 * Session's refusal for a run the principal cannot observe, then every record through
 * `runs/events`. The store's recovery hold is `storeHeld`, the reference engine's
 * `health().storeHeld`.
 */
export async function conversationView(
  session: Session,
  run: contracts.RunRef,
  storeHeld = false,
): Promise<contracts.Result<ConversationView, contracts.Refusal>> {
  const got = await session.runs.get({ run });
  if (got.kind !== "result") {
    return contracts.err(contracts.refusal(got.error.data.code, got.error.message, ["run"]));
  }
  const records = await recordsOf(session, run);
  return records.ok ? contracts.ok(conversationOfRecords(run, records.value, storeHeld)) : records;
}

/** The view as plain lines; the interactive rendering is T110's. */
export function conversationLines(view: ConversationView): readonly string[] {
  const { binding, holds, terminal } = view;
  return [
    `run ${view.run.run}: ${view.state}, read to record ${view.cursor}`,
    ...view.lineage.map((l) => `  ${l.seq} ${l.kind} ${JSON.stringify(l.detail)}`),
    [
      `binding: plan ${binding.planDigest ?? "none"}`,
      `definition ${binding.definitionDigest ?? "none"}`,
      `workspace ${binding.workspaceManifest ?? "none recorded"}`,
    ].join(", "),
    ...binding.probes.map(
      (p) => `  probe ${p.placement}: ${p.level} ${JSON.stringify(p.dimensions)}`,
    ),
    `holds: parked ${holds.parked}, run held ${holds.runHeld}, store held ${holds.storeHeld}`,
    terminal ? `terminal (as recorded): ${JSON.stringify(terminal.outcome)}` : "terminal: none yet",
    ...view.controls.map((c) => `control ${c.control}: ${c.summary}`),
  ];
}
