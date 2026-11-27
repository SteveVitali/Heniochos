// The ledger kit's T83 cases (SD-124; deliverable 6), in its S3 stage beside T71's: the authorized,
// idempotent erase operation with the freeze through T71's primitive and the append-time guard (AC1);
// the parked, suspended and live runs and the stop evidence before destruction (AC2); copy reservations
// against the freeze, a crash at every write point of a publication, the copy inventory and its
// propagation (AC3); and the per-destination report with the one-writer check (AC4). Each runs on the
// memory and SQLite stores, in a temporary directory it removes. Public entry points and fixtures only.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type ContentRef,
  type EventEnvelope,
  type RecordRef,
  type RunRef,
  type StreamRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { ErasureScopeRef, PrincipalAuthSession } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  type ComputeStop,
  type EraseAuthorize,
  type EraseRequest,
  type ErasureDestination,
  type Governance,
  LEASE_SCHEMAS,
  type LedgerWriter,
  createEraseCoordinator,
  createGovernance,
  createLedger,
  createMemoryStore,
  fixtureTime,
  systemStream,
} from "@heniochos/ledger";
import { openSqliteStore } from "@heniochos/ledger/sqlite";
import type { Scenario } from "@heniochos/testkit";
import { STATED_DRAFTS } from "./fixtures/drafts.fixture.js";
import {
  PRODUCERS,
  ROOTS,
  type Rig,
  SCOPE,
  cancelRun,
  custody,
  erasureBody,
  header,
  recordsOf,
  rig,
  utf8,
} from "./fixtures/governance.fixture.js";

type Check = { readonly name: string; readonly holds: boolean };
const C1 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4b01";
const C3 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4b03";
const H = (c: string) => `sha256:${c.repeat(64)}`;
const scopeOf = (conversation: string) =>
  ({ scope: SCOPE, erasureScope: `conversation:${conversation}` }) as ErasureScopeRef;
const dataset = (id: string) =>
  ({ scope: SCOPE, erasureScope: `dataset:${id}` }) as ErasureScopeRef;
const SESSION = {
  subject: { deployment: "dep-1", tenant: "ten-1", principal: "p-1" },
  session: "as-1",
  kind: "human",
  generation: 1,
  ceiling: ["data.erase", "content.export"],
} as unknown as PrincipalAuthSession;
const STRANGER = { ...SESSION, session: "as-2" } as PrincipalAuthSession;
/** The stand-in of current authority: only the owner's current auth session acts, as principal p-1. */
const authorize: EraseAuthorize = async ({ session }) =>
  session.session === "as-1"
    ? ok({ principal: "p-1" })
    : err(refusal("forbidden", "the auth session holds no current authority"));
const evidence = (run: RunRef) =>
  ({
    subject: { placement: "pl-1", holder: run.run, generation: 1 },
    mechanism: "process-group",
    observedAt: "2026-11-01T00:00:00.000Z",
    proof: [{ stream: systemStream(SCOPE), seq: 1, hash: H("5") }],
    coveredDescendants: [],
    keyHolders: [],
    keyReleaseProof: [],
    residual: [],
    externalEffects: [],
  }) as never;
const RESUME = {
  code: { check: "pinned", result: "equal", identity: { codeIdentity: H("c") } },
  resumesWithoutProgress: 1,
} as const;
const refsIn = (v: unknown, out: ContentRef[] = []): ContentRef[] => {
  if (typeof v === "object" && v !== null) {
    const r = v as Partial<ContentRef>;
    if (r.digestDomain === "keyed-content@1" && typeof r.digest === "string") {
      out.push(v as ContentRef);
    } else {
      Object.values(v).forEach((x) => refsIn(x, out));
    }
  }
  return out;
};
const systemRecords = async (r: Rig): Promise<EventEnvelope[]> => {
  const out: EventEnvelope[] = [];
  for await (const e of r.gov.reader.stream(systemStream(SCOPE))) {
    out.push(e);
  }
  return out;
};
const head = async (r: Rig) => (await r.store.state(systemStream(SCOPE))).head.seq;
const codeOf = (x: { ok: boolean; error?: unknown }) =>
  x.ok
    ? "ok"
    : ((x.error as { detail?: { code: string }; code: string }).detail?.code ??
      (x.error as { code: string }).code);
const taskOf = async (r: Rig, w: LedgerWriter) =>
  refsIn(await recordsOf(r.gov, w.run))[0] as ContentRef;
const parkedDraft = {
  kind: "ledger.run.parked",
  schema: LEASE_SCHEMAS["ledger.run.parked"],
  payload: { resumesWithoutProgress: 5, maxResumesWithoutProgress: 5 },
} as unknown as EventDraft;
const draft = (kind: string, id: string, payload: unknown) =>
  ({ kind, schema: { id, digest: H("a") }, scope: { turn: 1, step: 1 }, payload }) as EventDraft;

/** T71's governance module behind a call spy, and the coordinator over it, logging into the rig's log. */
function setup(
  r: Rig,
  o: {
    readonly stop?: (run: RunRef) => void | Promise<void>;
    readonly compute?: ComputeStop;
    readonly destinations?: readonly ErasureDestination[];
  } = {},
) {
  const gov = r.governance({
    ...(o.stop ? { stop: o.stop } : {}),
    release: { covers: () => true },
  });
  const spied: Governance = {
    ...gov,
    quiesce: (q, options) => (r.log.push("quiesce"), gov.quiesce(q, options)),
    erase: (q, options) => (r.log.push("erase"), gov.erase(q, options)),
  };
  const none: ComputeStop = async (h) => (r.log.push(`compute ${h.run.run}`), { kind: "none" });
  const ec = createEraseCoordinator(r.gov, spied, {
    authorize,
    compute: o.compute ?? none,
    destinations: o.destinations ?? [],
  });
  return { gov, ec };
}
const request = (operation: string, over: Partial<EraseRequest> = {}): EraseRequest => ({
  operation,
  scope: scopeOf(C1),
  reason: "user_request",
  session: SESSION,
  rootExclusion: ROOTS,
  ...over,
});
/** Runs `body` on each store in a fresh temporary directory, which it removes. */
async function eachStore(
  id: string,
  body: (r: Rig, store: "memory" | "sqlite", dir: string) => Promise<readonly Check[]>,
): Promise<readonly Check[]> {
  const dir = mkdtempSync(join(tmpdir(), `heniochos-t83-${id}-`));
  const closers: (() => void)[] = [];
  try {
    const out: Check[] = [];
    for (const store of ["memory", "sqlite"] as const) {
      const checks = await body(rig(store, dir, `${id}-${store}`, closers), store, dir);
      out.push(...checks.map((c) => ({ name: `${store}: ${c.name}`, holds: c.holds })));
    }
    return out;
  } finally {
    closers.forEach((c) => c());
    rmSync(dir, { recursive: true, force: true });
  }
}

const operationCase: Scenario = {
  id: "erase-operation-authorized-idempotent-and-frozen-through-the-primitive",
  run: () =>
    eachStore("op", async (r) => {
      const { gov, ec } = setup(r);
      const w = await r.run(1, C1, "task SECRETWORD");
      const task = await taskOf(r, w);
      const copied = await gov.copy(
        [task],
        { kind: "dataset", id: "ds-1" },
        {
          by: "p-1",
          purpose: "dataset_build",
        },
      );
      const h0 = await head(r);
      const stranger = await ec.erase(request("op-1", { session: STRANGER }));
      const ceiling = ["run.observe"] as unknown as PrincipalAuthSession["ceiling"];
      const narrow = await ec.erase(request("op-1", { session: { ...SESSION, ceiling } }));
      const h1 = await head(r);
      r.log.length = 0;
      const first = await ec.erase(request("op-1"));
      const pass = [...r.log];
      // The guard, while the scope is frozen and its live writer has not stopped.
      const captured = await w.content.capture({
        bytes: utf8("new SECRETWORD"),
        mediaType: "text/plain",
      });
      const ref = captured.ok ? captured.value.ref : task;
      const done = { call: 1, stop: "end_turn", timing: { firstChunkMs: 5 }, response: ref };
      const content = await w.tryAppend([
        draft("model.call.completed", "heniochos/model/call-completed@1", done),
      ]);
      const settled = await w.tryAppend([
        draft("effects.effect.settled", "heniochos/effect-settled@1", {
          correlationId: "e1",
          content: ref,
        }),
      ]);
      const effect = await w.tryAppend([
        draft("effects.effect.intended", "heniochos/effect-intended@1", { correlationId: "1" }),
      ]);
      const started = await r.ledger(4).createRun(header(C1), [...PRODUCERS], undefined, {
        task: { bytes: utf8("a new run"), mediaType: "text/plain" },
      });
      const into = await gov.copy(
        [task],
        { kind: "dataset", id: "ds-2" },
        {
          by: "p-1",
          purpose: "dataset_build",
        },
      );
      const fromCopy = copied.ok
        ? await gov.copy(
            [copied.value.refs[0] as ContentRef],
            { kind: "dataset", id: "ds-3" },
            {
              by: "p-1",
              purpose: "dataset_build",
            },
          )
        : copied;
      const lane = await cancelRun(w);
      const conflict = await ec.erase(request("op-1", { reason: "other_reason" }));
      const second = await ec.erase(request("op-1"));
      const h2 = await head(r);
      const third = await ec.erase(request("op-1"));
      const sys = await systemRecords(r);
      const freezes = sys.filter((e) => e.kind === "data.erase.frozen");
      const freeze = freezes[0]?.payload as
        { operation?: string; copies: ErasureScopeRef[] } | undefined;
      const same = (a?: RecordRef, b?: RecordRef) => a?.seq === b?.seq && a?.hash === b?.hash;
      return [
        {
          name: "an erase without current authority is refused and appends nothing",
          holds: codeOf(stranger) === "forbidden" && codeOf(narrow) === "forbidden" && h1 === h0,
        },
        {
          name: "the operation is persisted first, then T71's primitive freezes the scope and its copy in one record",
          holds:
            first.ok &&
            first.value.phase === "blocked" &&
            pass[0] === "data.erase.requested" &&
            pass.indexOf("quiesce") < pass.indexOf("data.erase.frozen") &&
            freezes.length === 1 &&
            freeze?.operation === "op-1" &&
            freeze.copies.some((s) => s.erasureScope === "dataset:ds-1"),
        },
        {
          name: "the coordinator freezes only through the primitive (call spy), never a freeze of its own",
          holds:
            pass.filter((k) => k === "quiesce").length === 1 &&
            r.log.filter((k) => k === "quiesce").length === 2 &&
            r.log.filter((k) => k === "data.erase.frozen").length === 1,
        },
        {
          name: "content, an effect's settle with content, an effect intent and a new run in the frozen scope are refused scope_frozen",
          holds: [content, settled, effect, started].every((x) => codeOf(x) === "scope_frozen"),
        },
        {
          name: "a copy into the frozen scope's reach or out of its frozen copy is refused scope_frozen",
          holds:
            copied.ok && codeOf(into) === "scope_frozen" && codeOf(fromCopy) === "scope_frozen",
        },
        {
          name: "the fenced bookkeeping lane still appends the run's cancel",
          holds: lane.ok,
        },
        {
          name: "a repeat continues the same operation, and another request under its id is refused",
          holds:
            codeOf(conflict) === "operation_conflict" &&
            second.ok &&
            first.ok &&
            same(second.value.requested, first.value.requested) &&
            second.value.phase === "complete" &&
            third.ok &&
            same(third.value.report, second.value.report) &&
            (await head(r)) === h2,
        },
      ];
    }),
};

const sequenceCase: Scenario = {
  id: "erase-cancels-parked-quiesces-and-waits-for-every-stop",
  run: () =>
    eachStore("seq", async (r) => {
      const live = await r.run(1, C1, "live task");
      const suspended = await r.run(2, C1, "suspended task");
      await suspended.lease.release();
      const parked = await r.run(3, C1, "parked task");
      await parked.append([parkedDraft]);
      await parked.lease.release();
      let held = true;
      const compute: ComputeStop = async (h) => {
        r.log.push(`compute ${h.run.run}`);
        if (h.run.run !== live.run.run) {
          return { kind: "none" };
        }
        return held
          ? ({
              kind: "held",
              evidence: evidence(h.run),
              reasons: [{ code: "descendant_unaccounted" }],
            } as never)
          : ({ kind: "confirmed", evidence: evidence(h.run) } as never);
      };
      const cache: ErasureDestination = {
        kind: "cache",
        id: "projection-cache",
        erase: async () => ({ outcome: "verified_deleted" }),
      };
      const { ec } = setup(r, { compute, destinations: [cache] });
      const task = await taskOf(r, live);
      r.log.length = 0;
      const a = await ec.erase(request("op-2"));
      const logA = [...r.log];
      const readable = (await r.gov.reader.content(task)).state === "ok";
      r.dead.add(1);
      const resumed = await r
        .ledger(5)
        .acquire(live.run, [...PRODUCERS], { resume: RESUME } as never);
      r.log.length = 0;
      const b = await ec.erase(request("op-2"));
      const logB = [...r.log];
      held = false;
      r.log.length = 0;
      const c = await ec.erase(request("op-2"));
      const logC = [...r.log];
      const last = async (w: LedgerWriter) => (await recordsOf(r.gov, w.run)).at(-1)?.kind;
      const cancels = logA.flatMap((k, i) => (k === "ledger.run.cancelled" ? [i] : []));
      const order = (log: readonly string[], keys: readonly string[]) =>
        keys.every((k, i) => i === 0 || log.indexOf(keys[i - 1] as string) < log.indexOf(k));
      const blocked = (await systemRecords(r)).filter((e) => e.kind === "data.erase.blocked");
      return [
        {
          name: "plan, then the parked run's recorded cancel, then T71's call: the freeze, then the suspended run's cancel",
          holds:
            logA[0] === "data.erase.requested" &&
            cancels.length === 2 &&
            (cancels[0] as number) < logA.indexOf("quiesce") &&
            logA.indexOf("quiesce") < logA.indexOf("data.erase.frozen") &&
            logA.indexOf("data.erase.frozen") < (cancels[1] as number) &&
            (await last(parked)) === "ledger.run.cancelled" &&
            (await last(suspended)) === "ledger.run.cancelled",
        },
        {
          name: "an unobserved live holder blocks the erase with its keys intact",
          holds:
            a.ok &&
            a.value.phase === "blocked" &&
            a.value.blocked?.reason === "holder_stop_unobserved" &&
            a.value.blocked.holders.some((h) => h.run === live.run.run) &&
            !logA.some((k) => k.startsWith("destroy")) &&
            readable,
        },
        {
          name: "a resume during the cancellation hold is refused erasure_hold",
          holds:
            !resumed.ok &&
            resumed.error.code === "unavailable" &&
            resumed.error.cause === "erasure_hold",
        },
        {
          name: "an unobserved compute stop blocks destruction",
          holds:
            b.ok &&
            b.value.blocked?.reason === "compute_stop_unobserved" &&
            logB.includes(`compute ${live.run.run}`) &&
            !logB.some((k) => k.startsWith("destroy")) &&
            (await last(live)) === "ledger.run.cancelled",
        },
        {
          name: "stop evidence, then destroy, then propagate and report, in order",
          holds:
            c.ok &&
            c.value.phase === "complete" &&
            order(logC, [
              "quiesce",
              `compute ${live.run.run}`,
              "erase",
              `destroy conversation:${C1}`,
              "ledger.erasure.applied",
              "data.erase.key_destroyed",
              "data.erase.copy_result",
              "data.erase.completed",
            ]),
        },
        {
          name: "each blocked phase is recorded once, with its reason",
          holds:
            blocked.map((e) => (e.payload as { reason: string }).reason).join(" ") ===
            "holder_stop_unobserved compute_stop_unobserved",
        },
      ];
    }),
};

/** A ledger and governance module over a store whose transaction faults at `point` while `armed`, for the crash fixture. */
function faulted(kind: "memory" | "sqlite", dir: string, closers: (() => void)[]) {
  const state = { armed: false, point: -1, fired: false };
  const fault = (p: number) => {
    if (state.armed && p === state.point) {
      state.fired = true;
      throw new Error("fixture crash");
    }
  };
  const time = fixtureTime(Date.parse("2026-11-01T00:00:00.000Z"));
  const store =
    kind === "memory"
      ? createMemoryStore({ scope: SCOPE }, { clock: time.clock, fault })
      : openSqliteStore(
          { scope: SCOPE, path: join(dir, "crash.db") },
          { clock: time.clock, fault },
        );
  if ("close" in store) {
    closers.push(() => (store as { close(): void }).close());
  }
  const keys = custody([]);
  const ledger = createLedger(
    {},
    { store, clock: time.clock, timers: time.timers, keystore: keys },
  );
  return {
    state,
    store,
    keys,
    ledger,
    gov: createGovernance(ledger, { keystore: keys, erasureBody }),
  };
}

const copyCase: Scenario = {
  id: "copy-reservations-serialize-against-the-freeze",
  run: () =>
    eachStore("copy", async (r, kind, dir) => {
      const dest: ErasureDestination = {
        kind: "destination",
        id: "dest-1",
        erase: async () => ({ outcome: "verified_deleted" }),
      };
      const { gov, ec } = setup(r, { destinations: [dest] });
      const w = await r.run(1, C1, "source task SECRETWORD");
      const task = await taskOf(r, w);
      const child = await r.run(2, C1, "a child's task", { parent: { run: w.run.run } } as never);
      await child.lease.release();
      const other = await r.run(3, C3, "another source");
      const reserve = (
        reservation: string,
        cls: "dataset" | "derivation" | "summary" | "export",
        d: never,
      ) =>
        ec.reserve({
          reservation,
          class: cls,
          sources: [scopeOf(C1)],
          destination: d,
          session: SESSION,
          purpose: "fixture_copy",
        });
      const rs = [
        await reserve("rs-ds", "dataset", { kind: "scope", scope: dataset("ds-1") } as never),
        await reserve("rs-drv", "derivation", { kind: "scope", scope: dataset("drv-1") } as never),
        await reserve("rs-exp", "export", { kind: "external", id: "dest-1" } as never),
        await reserve("rs-sum", "summary", { kind: "scope", scope: dataset("sum-1") } as never),
      ];
      const again = await reserve("rs-ds", "dataset", {
        kind: "scope",
        scope: dataset("ds-1"),
      } as never);
      const unauthorized = await ec.reserve({
        reservation: "rs-x",
        class: "dataset",
        sources: [scopeOf(C1)],
        destination: { kind: "scope", scope: dataset("ds-9") } as never,
        session: STRANGER,
        purpose: "fixture_copy",
      });
      const by = { by: "p-1", purpose: "dataset_build" };
      const ds = await gov.copy([task], { kind: "dataset", id: "ds-1" }, by);
      const drv = await gov.copy([task], { kind: "dataset", id: "drv-1" }, by);
      const mixed = await gov.copy([await taskOf(r, other)], { kind: "dataset", id: "ds-1" }, by);
      const exported = await gov.exportRuns({
        runs: [w.run],
        destination: { id: "dest-1", recipient: "rcpt-1", route: "route-1" },
        profile: { id: "fixture/with-content@1", content: "include" },
        by: "p-1",
        purpose: "trace_export",
      });
      const inventory = await ec.inventory(scopeOf(C1));
      const unaccepted = await ec.erase(request("op-3"));
      const accepted = request("op-3", { collateral: [dataset("ds-1")] });
      const blocked = await ec.erase(accepted);
      const late = await gov.copy([task], { kind: "dataset", id: "sum-1" }, by);
      const lateReserve = await reserve("rs-late", "dataset", {
        kind: "scope",
        scope: dataset("ds-5"),
      } as never);
      await w.lease.release();
      const erased = await ec.erase(accepted);
      const entries = inventory.ok ? inventory.value : [];
      const has = (cls: string, state: string, target: string) =>
        entries.some((e) => e.class === cls && e.state === state && e.target.id === target);
      const results = erased.ok ? erased.value.copies : [];
      const outcome = (k: string, id: string) =>
        results.find((x) => x.target.kind === k && x.target.id === id)?.outcome;
      const copiedRefs = [ds, drv].flatMap((x) => (x.ok ? x.value.refs : []));
      const reads = await Promise.all(copiedRefs.map((x) => r.gov.reader.content(x)));
      // The crash fixture: a fault at each write point of a publication leaves it whole or absent.
      const closers: (() => void)[] = [];
      let whole = true;
      let points = 0;
      try {
        const f = faulted(kind, dir, closers);
        const made = await f.ledger.createRun(header(C1), [...PRODUCERS], undefined, {
          task: { bytes: utf8("crash source"), mediaType: "text/plain" },
        });
        const src = made.ok
          ? (refsIn(await recordsOf(f.ledger, made.value.run))[0] as ContentRef)
          : task;
        const sealed = await f.keys.seal(dataset("cr-1"), 1, utf8("crash source"));
        const target = "ref" in sealed ? sealed.ref.digest : "";
        for (let point = 0; point < 16; point += 1) {
          Object.assign(f.state, { armed: true, point, fired: false });
          const res = await f.gov.copy([src], { kind: "dataset", id: "cr-1" }, by);
          f.state.armed = false;
          const sys: EventEnvelope[] = [];
          for await (const e of f.ledger.reader.stream(systemStream(SCOPE))) {
            sys.push(e);
          }
          const record = sys.some((e) => e.kind === "data.copy.published");
          const blob = (await f.store.blob(target)) !== undefined;
          if (!f.state.fired) {
            whole &&= res.ok && record && blob;
            break;
          }
          points += 1;
          whole &&= !res.ok && !record && !blob;
        }
      } finally {
        closers.forEach((c) => c());
      }
      return [
        {
          name: "a copy, a derivation and an export reserved before the freeze are recorded and published",
          holds:
            rs.every((x) => x.ok) &&
            again.ok &&
            rs[0]?.ok === true &&
            again.value.seq === rs[0].value.seq &&
            codeOf(unauthorized) === "forbidden" &&
            ds.ok &&
            drv.ok &&
            mixed.ok &&
            exported.ok,
        },
        {
          name: "the inventory lists the inherited run, each dataset, derivation, summary and export, with collateral scopes",
          holds:
            entries.some((e) => e.class === "inherited" && e.id === child.run.run) &&
            has("dataset", "published", "dataset:ds-1") &&
            has("derivation", "published", "dataset:drv-1") &&
            has("summary", "reserved", "dataset:sum-1") &&
            has("export", "published", "dest-1") &&
            entries.some((e) => e.target.id === "dataset:ds-1" && e.mixed === true) &&
            entries
              .filter((e) => e.target.kind === "scope" && e.class !== "inherited")
              .every((e) => e.collateral !== undefined),
        },
        {
          name: "a copy scope that holds another source's content needs the request's acceptance",
          holds: codeOf(unaccepted) === "collateral_unaccepted",
        },
        {
          name: "propagation erases each listed copy and reports the export and its recipient copy",
          holds:
            erased.ok &&
            erased.value.phase === "residual" &&
            outcome("scope", "dataset:ds-1") === "verified_deleted" &&
            outcome("scope", "dataset:drv-1") === "verified_deleted" &&
            outcome("scope", "dataset:sum-1") === "verified_deleted" &&
            outcome("scope", child.run.run) === undefined &&
            results.some((x) => x.class === "inherited" && x.outcome === "verified_deleted") &&
            outcome("destination", "dest-1") === "verified_deleted" &&
            outcome("recipient_copy", "dest-1") === "out_of_control" &&
            reads.length === 2 &&
            reads.every((x) => x.state === "erased"),
        },
        {
          name: "after the freeze a reserved copy never publishes and a new reservation is refused",
          holds:
            blocked.ok &&
            blocked.value.phase === "blocked" &&
            codeOf(late) === "scope_frozen" &&
            codeOf(lateReserve) === "scope_frozen",
        },
        {
          name: "a crash at each write point of a publication leaves its membership whole or absent",
          holds: whole && points >= 2,
        },
      ];
    }),
};

const reportCase: Scenario = {
  id: "erase-report-per-destination-and-one-writer",
  run: () =>
    eachStore("report", async (r) => {
      const adapter = (kind: ErasureDestination["kind"], id: string, outcome?: string) =>
        ({
          kind,
          id,
          erase: async () => {
            if (!outcome) {
              throw new Error("fixture backup outage");
            }
            return { outcome };
          },
        }) as ErasureDestination;
      const destinations = [
        adapter("backup", "nightly"),
        adapter("cache", "projection-cache", "verified_deleted"),
        adapter("raw_batch", "batch-1", "acknowledged_unverified"),
        adapter("destination", "dest-1", "verified_deleted"),
      ];
      const { gov, ec } = setup(r, { destinations });
      const w = await r.run(1, C1, "reported task SECRETWORD");
      await gov.exportRuns({
        runs: [w.run],
        destination: { id: "dest-1", recipient: "rcpt-1", route: "route-1" },
        profile: { id: "fixture/with-content@1", content: "include" },
        by: "p-1",
        purpose: "trace_export",
      });
      await w.lease.release();
      const before = await recordsOf(r.gov, w.run);
      const done = await ec.erase(request("op-4"));
      const status = await ec.status("op-4", SESSION);
      const foreign = await ec.status("op-4", STRANGER);
      const sys = await systemRecords(r);
      const report = sys.find((e) => e.kind === "data.erase.completed")?.payload as
        | {
            state: string;
            outcomes: { target: { kind: string; id: string }; outcome: string }[];
            metadata: { duty: string }[];
          }
        | undefined;
      const outcome = (kind: string, id: string) =>
        report?.outcomes.find((x) => x.target.kind === kind && x.target.id === id)?.outcome;
      const after = await recordsOf(r.gov, w.run);
      const reads = await Promise.all(refsIn(before).map((x) => r.gov.reader.content(x)));
      const plain = await r.gov.system();
      const viaSystem = plain.ok
        ? await plain.value.tryAppend([
            draft("data.erase.requested", "heniochos/ledger/erase-requested@1", {}),
          ])
        : plain;
      const stream = systemStream(SCOPE) as StreamRef;
      const viaTransact = await r.gov.transact(
        [
          {
            to: {
              stream,
              expected: (await r.store.state(stream)).head,
              fence: plain.ok ? plain.value.fence : 1,
            },
            group: [STATED_DRAFTS["data.copy.published"] as unknown as EventDraft],
          },
        ],
        { producers: [{ part: "_t83" }], conversation: SCOPE.store },
      );
      const other = await r.run(2, C3, "another run");
      const viaRun = await other.tryAppend([
        STATED_DRAFTS["data.erase.frozen"] as unknown as EventDraft,
      ]);
      return [
        {
          name: "each destination kind has its own outcome, and a failing backup leaves the others reported",
          holds:
            done.ok &&
            report?.state === "residual" &&
            outcome("backup", "nightly") === "failed" &&
            outcome("cache", "projection-cache") === "verified_deleted" &&
            outcome("raw_batch", "batch-1") === "acknowledged_unverified" &&
            outcome("destination", "dest-1") === "verified_deleted" &&
            outcome("recipient_copy", "dest-1") === "out_of_control" &&
            outcome("scope", `conversation:${C1}`) === undefined,
        },
        {
          name: "the metadata duties stay after content deletion: the run's records verify and its content reads erased",
          holds:
            ["structural_history", "provenance_journal", "metadata_export"].every((d) =>
              report?.metadata.some((m) => m.duty === d),
            ) &&
            JSON.stringify(after.slice(0, before.length)) === JSON.stringify(before) &&
            (await r.gov.verify({ kind: "run", ref: w.run } as StreamRef)).kind === "verified" &&
            reads.length > 0 &&
            reads.every((x) => x.state === "erased"),
        },
        {
          name: "the receipt states engineering-only assurance and an unresolved legal disposition, and status reads it back",
          holds:
            done.ok &&
            done.value.assurance === "engineering-only" &&
            done.value.legalDisposition === "unresolved" &&
            done.value.keys === "destroyed" &&
            status.ok &&
            status.value.report?.seq === done.value.report?.seq &&
            codeOf(foreign) === "forbidden",
        },
        {
          name: "data.* facts come only from the governance module: any other writer or producer is refused",
          holds:
            codeOf(viaSystem) === "governance_writer_only" &&
            !viaTransact.ok &&
            codeOf({ ok: false, error: viaTransact.error.error }) === "governance_writer_only" &&
            codeOf(viaRun) === "stream_not_allowed",
        },
      ];
    }),
};

/** T83's cases, in the order the kit lists them. */
export const ERASE_CASES: readonly Scenario[] = [operationCase, sequenceCase, copyCase, reportCase];
