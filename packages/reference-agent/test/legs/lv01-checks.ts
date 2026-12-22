// T101b's per-run and per-job checks of LV-01 (ADR-411), through T101's `Lv01Hooks.afterRun` and `afterJob`:
// - **After every run** (`afterRunChecks`), once the eval has moved past it, so its scoring run has committed:
//   - **HOST-01b** (`leg-corrections.csv:3`): one plaintext `content/export` of the run's content
//     references to a destination the engine is not configured with, so no authorization decision
//     exists. Its outcome is the kernel's typed refusal `export_unconfigured`, never `forbidden`. Its rows'
//     clauses (D-T70-1, D-T89a-2, D-T79-4), on the engine's configured destination: a request without
//     `plaintext: true` leaves references only, and plaintext leaves only under the decision the answer
//     names, read back from the store as `content.disclosure.authorized` with delivery `plaintext`.
//   - **FIX.4** (D-FIX.4-1): the scoring run (its header's `correlate.trial` is its subject's trial) has
//     its subject's principal (T101's `checkPrincipals`), and the owner's plaintext export of its subject
//     run's task delivers. A `forbidden` answer to the owner stops the job: the check throws, so the job's
//     step fails and the job ends held, with no later step.
// - **After the job** (`afterJobChecks`), over its store: T72's checker; the four-pass byte scan and
//   T97c.1's census, injected (no module here imports either; T100d's ruling) and run with the job's own
//   controls; and the broker's destinations, each `egress.request.decided` named by its binding's origin
//   host. Every finding enters the store's `ByteScan`, so `assembleLegReport` holds the job's report.
import { contracts, ledger } from "@heniochos/sdk";
import { PRESENTATION_DESTINATION } from "../../src/index.js";
import { sessionOf } from "../composed-world.js";
import type { Captured } from "../flow-support.js";
import { type ByteScan, STORE_PASSES } from "./evidence.js";
import { type Lv01Result, type Lv01Run, checkPrincipals, eventsOf } from "./lv01.js";
import type { ConditionCell } from "./lv01-conditions.js";

/** HOST-01b's request: a destination no engine is configured with, and the typed refusal it expects. */
export const HOST_01B = { destination: "lv01-host-01b", expected: "export_unconfigured" } as const;
/** The four passes of the job's byte scan: T96c's paths and store files, T100d's records and blobs. */
export const SCAN_PASSES = ["paths", ...STORE_PASSES] as const;
type Records = readonly contracts.EventEnvelope[];
type Decision = {
  readonly stream: contracts.StreamRef;
  readonly seq: number;
  readonly hash: string;
};
/** An engine answer to `content/export`, as far as the checks read it. */
export interface Answer {
  readonly kind: string;
  readonly value?: {
    readonly class?: string;
    readonly refusal?: { readonly code: string };
    readonly receipt?: {
      readonly result?: {
        readonly decision?: Decision;
        readonly delivery?: string;
        readonly items?: number;
        readonly stopped?: string;
      };
    };
  };
}
export type Exporter = (
  e: Captured,
  params: {
    readonly selection: readonly unknown[];
    readonly destination: string;
    readonly plaintext?: true;
  },
) => Promise<Answer>;
/** FIX.4's reading of one run: its scoring run, and why it fails (none when it holds). */
export interface OwnerCheck {
  readonly case: string;
  readonly replicate: number;
  readonly scoring?: string;
  readonly why: readonly string[];
}

/** An answer's refusal code, or none for a success. */
const codeOf = (a: Answer) =>
  a.value?.class === "success" ? undefined : (a.value?.refusal?.code ?? a.value?.class ?? a.kind);
/** Every distinct content reference `rs` hold, in order. */
export function refsOf(rs: Records): unknown[] {
  const refs = new Map<string, unknown>();
  const walk = (v: unknown): void => {
    if (v !== null && typeof v === "object") {
      const ref = v as { digestDomain?: string; digest?: string };
      if (ref.digestDomain === "keyed-content@1") {
        refs.set(String(ref.digest), v);
      } else {
        Object.values(v).forEach(walk);
      }
    }
  };
  rs.forEach((r) => walk(r.payload));
  return [...refs.values()];
}
/** Every committed record of every run in `e`'s store. */
export async function storeRecords(e: Captured): Promise<Records> {
  const store = e.composition.store();
  const runs = store.ok ? await store.value.ledger.reader.streams() : [];
  const out: contracts.EventEnvelope[] = [];
  for (const s of runs) {
    out.push(...(s.kind === "run" ? await eventsOf(e, s.ref) : []));
  }
  return out;
}
/** The scoring run of the subject whose records are `rs`: its header correlates the subject's trial. */
async function scoringOf(e: Captured, rs: Records) {
  type Head = { conversation?: string; submission?: { operation?: { id?: string } } };
  const head = rs[0]?.payload as Head | undefined;
  const trial = head?.submission?.operation?.id?.replace(/\.[0-9]+$/u, "");
  const store = e.composition.store();
  for (const s of store.ok && trial ? await store.value.ledger.reader.streams() : []) {
    const first = s.kind === "run" ? (await eventsOf(e, s.ref))[0] : undefined;
    const p = first?.payload as
      { conversation?: string; correlate?: { trial?: string } } | undefined;
    if (p !== undefined && p.correlate?.trial === trial && p.conversation === head?.conversation) {
      return first?.stream.ref as contracts.RunRef;
    }
  }
  return undefined;
}
/** The committed record `ref` names, read back from its stream. */
async function recorded(e: Captured, ref: Decision | undefined) {
  const store = e.composition.store();
  if (!store.ok || ref === undefined) {
    return undefined;
  }
  try {
    for await (const x of store.value.ledger.reader.stream(ref.stream)) {
      if (x.seq === ref.seq && x.hash === ref.hash) {
        return x;
      }
    }
  } catch {
    // A reference no stream of the store holds names no record.
  }
  return undefined;
}

/** The owner's export through its Session over the started engine, a fresh operation each. */
export const ownerExport: Exporter = (e, p) => {
  const params = { operationId: `op-${crypto.randomUUID()}`, ...p };
  return sessionOf(e).content.export(params as never) as Promise<Answer>;
};
/** The per-run checks as T101's `afterRun` hook, with HOST-01b's cells and FIX.4's readings. */
export function afterRunChecks(o: { readonly export?: Exporter } = {}) {
  const exportOf = o.export ?? ownerExport;
  const cells: ConditionCell[] = [];
  const owners: OwnerCheck[] = [];
  async function afterRun({ job, replicate, run, engine: e }: Lv01Run) {
    const at = { case: job.case, replicate };
    if (run === undefined) {
      const why = ["the job started no run for this replicate"];
      cells.push({ condition: "HOST-01b", ...at, outcome: "not-run", why });
      owners.push({ ...at, why });
      return;
    }
    const rs = await eventsOf(e, run);
    const task = (rs[0]?.payload as { readonly task?: unknown }).task;
    const own = {
      selection: task === undefined ? [] : [task],
      destination: PRESENTATION_DESTINATION,
    };
    const host = await exportOf(e, {
      selection: refsOf(rs),
      destination: HOST_01B.destination,
      plaintext: true,
    });
    const [plain, references] = [
      await exportOf(e, { ...own, plaintext: true }),
      await exportOf(e, own),
    ];
    const scoring = await scoringOf(e, rs);
    const principals = scoring
      ? await checkPrincipals(e, { attempts: [{ run }], scoring: { run: scoring } } as never)
      : undefined;
    const forbidden = [host, plain, references].some((a) => codeOf(a) === "forbidden");
    const [sent, kept] = [plain.value?.receipt?.result, references.value?.receipt?.result];
    const decision = await recorded(e, sent?.decision);
    const disclosed = decision?.payload as { delivery?: string; operation?: string } | undefined;
    const why = [
      ...(codeOf(host) === HOST_01B.expected ? [] : [`answered ${String(codeOf(host))}`]),
      ...(kept?.delivery === "reference-only" && kept.items === 0
        ? []
        : ["no plaintext asked, more than references left"]),
      ...(decision?.kind === "content.disclosure.authorized" &&
      disclosed?.delivery === "plaintext" &&
      disclosed.operation === "content.export"
        ? []
        : ["plaintext left under no recorded decision the answer names"]),
    ];
    cells.push({ condition: "HOST-01b", ...at, outcome: why.length ? "failed" : "observed", why });
    owners.push({
      ...at,
      ...(scoring ? { scoring: scoring.run } : {}),
      why: [
        ...(principals?.ok ? [] : ["the scoring run's principal is not its subject's"]),
        ...(sent?.delivery === "plaintext" && sent.items === 1 && !sent.stopped
          ? []
          : ["the owner's export did not deliver"]),
      ],
    });
    if (forbidden || principals?.ok === false) {
      const why =
        "the owner's own export or its scoring run's principal is refused (FIX.4): the job stops";
      throw new contracts.RefusedError(
        "reference-agent",
        contracts.refusal("forbidden", why, ["owner"]),
      );
    }
  }
  return { afterRun, cells, owners };
}

/** The destination host each broker decision in `rs` names: its binding's origin host, or `(unnamed)`. */
export function destinationsOf(rs: Records): string[] {
  type Bound = { readonly id: string; readonly destination: { readonly origin: string } };
  const origins = new Map(
    rs
      .filter((r) => r.kind === "secrets.bindings.bound")
      .flatMap((r) => (r.payload as { bindings?: readonly Bound[] }).bindings ?? [])
      .map((b) => [b.id, new URL(b.destination.origin).hostname] as const),
  );
  const decided = rs.filter((r) => r.kind === "egress.request.decided");
  return [
    ...new Set(
      decided.map(
        (r) => origins.get(String((r.payload as { binding?: string }).binding)) ?? "(unnamed)",
      ),
    ),
  ];
}
/** The per-job checks' injected parts, composed outside `test/legs/`, and the hosts the job may reach. */
export interface JobScans {
  /** The four-pass byte scan of the job's store, with the job's own controls. */
  readonly scan: (job: Lv01Result) => ByteScan | Promise<ByteScan>;
  /** T97c.1's census over the job's store, reports and logs: no secret value. */
  readonly census: (job: Lv01Result) => ByteScan | Promise<ByteScan>;
  /** The provider's API host in a paid job; none in a fixture job, which reaches no destination. */
  readonly hosts: readonly string[];
}
/** One job's checks: its store, its checker's violations, its destinations, and the entered scan. */
export interface JobChecks {
  readonly case: string;
  readonly store?: ledger.StoreAdapter;
  readonly violations: readonly string[];
  readonly destinations: readonly string[];
  readonly scan: ByteScan;
}

/**
 * The store's scan with the census and the destinations entered: a census find or a destination beyond
 * `hosts` is found, and a pass of the four that read nothing (or never ran) is vacuous.
 */
export function entered(
  scan: ByteScan,
  census: ByteScan,
  destinations: readonly string[],
  hosts: readonly string[],
): ByteScan {
  const named = (pass: string) => (f: string) => `${pass} ${f}`;
  return {
    read: { ...scan.read, census: Object.values(census.read).reduce((a, b) => a + b, 0) },
    found: [
      ...scan.found,
      ...census.found.map(named("census")),
      ...destinations.filter((h) => !hosts.includes(h)).map(named("destination")),
    ],
    vacuous: [
      ...scan.vacuous,
      ...census.vacuous.map(named("census")),
      ...SCAN_PASSES.filter((p) => !(p in scan.read)),
    ],
    missed: [...scan.missed, ...census.missed.map(named("census"))],
  };
}

/** The per-job checks as T101's `afterJob` hook. */
export function afterJobChecks(deps: JobScans) {
  const jobs: JobChecks[] = [];
  async function afterJob(job: Lv01Result) {
    const store = job.engine?.composition.store();
    if (!job.engine || !store?.ok) {
      const scan = { read: {}, found: [], vacuous: ["store"], missed: [] };
      jobs.push({ case: job.job.case, violations: [], destinations: [], scan });
      return;
    }
    const check = await ledger.checkLedger(store.value.store);
    const [scan, census] = [await deps.scan(job), await deps.census(job)];
    const destinations = destinationsOf(await storeRecords(job.engine));
    jobs.push({
      case: job.job.case,
      store: store.value.store,
      violations: check.violations.map((v) => `${v.invariant}: ${v.reason}`),
      destinations,
      scan: entered(scan, census, destinations, deps.hosts),
    });
  }
  return { afterJob, jobs };
}
