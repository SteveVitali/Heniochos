// T105f's INJ-10e (ADR-463; REQ-KRN-302): two one-call runs that a provider answers with an error, inside
// the `token` job's last step, so inside its admission and before its `ended` record. Each runs over the
// leg's own run path on an engine, a store and a pacer of its own, one after the other:
// - **`unknown-model`:** an id the provider does not serve, bound by a test-only snapshot entry. Its price is
//   the leg's own record under that id, its retrieval kept, and it is never billed (D-T35-3).
// - **`invalid-key`:** a fake route key made at run time, in the run's environment alone.
// At fixture each replays T44's recorded error in process. A paid job alone gives a live transport, and
// `admitInj10e` refuses anything else that carries one, or any call outside the job's open admission. The
// class is read with the status and the provider's type it came from (D-T35-5). Each call is charged at its
// bound by `lv10Spend`'s named read, and the two charges are returned for the step's cost.
import { existsSync, mkdirSync } from "node:fs";
import { contracts, deployment, kernel, model } from "@heniochos/sdk";
import { sessionOf, until, verification } from "../composed-world.js";
import { type World, world } from "../support.js";
import { RUN_ENDS } from "./dry-run.js";
import { SCRIPTED } from "./evidence.js";
import type { LegAdmissionDeps } from "./jobs.js";
import { type Lv01Deps, eventsOf, lv01Engine, lv01Pacer, lv01Run } from "./lv01.js";
import { later } from "./lv01-host-job.js";
import { type Lv10Job, lv10Deps } from "./lv10.js";
import { ledgerOf } from "./lv10-bin.js";
import { accountOf, conserved } from "./lv10-conserved.js";
import { refusing } from "./lv10-fixture.js";
import { type Lv10Cell, body, endOf, isSame, of, startedRun, unmet } from "./lv10-host.js";
import { lv10Spend, totalOf } from "./lv10-spend.js";
import { evalRoot } from "./manifest.js";

/** Test-only: an id no provider serves, never billed. */
export const UNSERVED_MODEL = "lv10-test-only-unserved";
/** The invalid key's own name, and its fake value, made at run time and never written. */
export const INVALID_KEY = "LV10_INVALID_ROUTE_KEY";
export const invalidKey = () => contracts.fakeCredential("anthropic-api-key", 211);
/** The fixture's stand-in for the job's route key, whose import took it from its world. */
export const fixtureKey = () => contracts.fakeCredential("anthropic-api-key", 210);

/** Each call, and the error it is answered with: the class each status and provider type map to. */
export const INJ10E = Object.freeze({
  "unknown-model": { status: 404, type: "not_found_error", class: "not_found" },
  "invalid-key": { status: 401, type: "authentication_error", class: "auth" },
});
export type Inj10eCall = keyof typeof INJ10E;
const CALLS = Object.keys(INJ10E) as Inj10eCall[];

/** Where the calls go: `fixture` and `dry` replay in process; `paid` sends, inside its job's lifted window. */
export interface Inj10eForm {
  readonly mode: "fixture" | "dry" | "paid";
  /** The live transport, and the route's key given again; a paid job's alone. */
  readonly transport?: typeof fetch;
  readonly routeKey?: () => string;
  /** Each call's own world: a paid job gives the host's; `support.ts`' by default. */
  readonly world?: (label: string) => World;
  /** What a call replays in place of T44's error. */
  readonly replay?: (call: Inj10eCall) => model.RecordedExchange;
}
/** Why the two calls may not run as `form` gives them, or none. */
export function admitInj10e(
  form: Inj10eForm,
  admission: Pick<LegAdmissionDeps, "journal" | "stopPaid">,
): contracts.Refusal | undefined {
  const { events } = admission.journal;
  const ended = new Set(events.flatMap((e) => (e.kind === "ended" ? [e.ref] : [])));
  const isOpen = events.some(
    (e) => e.kind === "admitted" && e.leg === "LV-10" && e.reserved !== null && !ended.has(e.ref),
  );
  const isLive = form.transport !== undefined || form.routeKey !== undefined;
  const isLifted = !existsSync(admission.stopPaid);
  const isWhole = Boolean(form.transport && form.routeKey && form.world && !form.replay);
  const isAllowed = form.mode === "paid" ? isWhole && isLifted : !isLive;
  return isOpen && isAllowed
    ? undefined
    : contracts.refusal(
        "forbidden",
        "INJ-10e runs in its job's open admission, and sends only in a paid job's lifted window",
        ["INJ-10e", form.mode],
      );
}

/** What `call`'s run read otherwise than its error's class, from its records alone. */
export const errorFindings = (rs: readonly contracts.EventEnvelope[], call: Inj10eCall) => {
  const want = INJ10E[call];
  const requested = of(rs, "model.call.requested").map(
    (x) => (body(x).adapter as { kind?: string } | undefined)?.kind,
  );
  const error = body(of(rs, "model.call.failed")[0]).error as
    { class?: string; status?: number; providerType?: string; retryable?: boolean } | undefined;
  const used = body(of(rs, "budget.usage.consumed")[0]) as {
    basis?: { input_tokens?: string; output_tokens?: string; cost_usd?: string };
  };
  return unmet({
    "one call, never the script's": requested.length === 1 && requested[0] !== SCRIPTED,
    [`its class is \`${want.class}\``]: error?.class === want.class && error.retryable === false,
    [`its status is ${String(want.status)}`]: error?.status === want.status,
    [`its provider type is \`${want.type}\``]: error?.providerType === want.type,
    "the provider reported no usage to bill": isSame(
      [used.basis?.input_tokens, used.basis?.output_tokens, used.basis?.cost_usd],
      ["estimated", "estimated", "unpriced"],
    ),
    "its run ends `budget_unpriced`": isSame(endOf(rs), ["ledger.run.failed", "budget_unpriced"]),
  });
};

/** One call's reading, its engine closed whatever it read. */
type Read = Pick<Lv10Cell, "why" | "runs" | "store" | "spent">;
async function callOnce(
  call: Inj10eCall,
  j: Lv10Job,
  deps: Lv01Deps,
  ceiling: contracts.Money,
  form: Inj10eForm,
): Promise<Read> {
  const w = (form.world ?? world)(`lv10-inj10e-${call}`);
  mkdirSync(evalRoot(contracts.unwrap(deployment.defaultLayout(w.host.facts()), "t105f")), {
    recursive: true,
  });
  const isKey = call === "invalid-key";
  const key = isKey ? INVALID_KEY : deps.key;
  w.env[key] = (isKey ? invalidKey : (form.routeKey ?? fixtureKey))();
  let asked = 0;
  const transport: typeof fetch = async (input, init) => {
    asked += 1;
    if (asked > 1) {
      throw new Error("INJ-10e sends one request a call");
    }
    if (form.transport) {
      return form.transport(input, init);
    }
    // A request under a run's route base (`/<token>/<route>/…`) is replayed at its path below the base.
    const u = new URL(input instanceof Request ? input.url : String(input));
    const { status, type } = INJ10E[call];
    const replay = model.replayExchanges([form.replay?.(call) ?? refusing(status, type)]);
    return replay.fetch(`${u.origin}/${u.pathname.split("/").slice(3).join("/")}`, init);
  };
  const id = { endpoint: deps.model.endpoint, model: UNSERVED_MODEL };
  const entries = deps.prices.entries.slice(0, 1).map((p) => ({ ...p, key: id }));
  const unserved = entries.map((p) => ({
    model: id,
    prices: { entries, digest: model.priceTableDigest(entries) },
    capabilities: deps.capabilities.map((c) => ({ ...c, model: id })),
    tariff: { ...deps.tariff, priceRecord: model.priceRecordDigest(p) },
  }))[0];
  const own = { ...lv10Deps(deps, j), world: w, key, transport, ...(isKey ? {} : unserved) };
  const op = `op-lv10-inj10e-${call}`;
  const pacer = lv01Pacer([op]);
  const snapshots = contracts.unwrap(model.bindSnapshots(own.prices, own.capabilities), "t105f");
  const request = () => ({ verification: verification(w.root) as never });
  const e = await lv01Engine(
    own,
    lv01Run(own, j, pacer, snapshots, { request }),
    snapshots,
    ceiling,
  );
  const store = { role: `INJ-10e-${call}`, db: ledgerOf(w) };
  let rs: contracts.EventEnvelope[] = [];
  let read: Read;
  try {
    void pacer.open({ run: 1, ceiling, request: (send) => send() });
    const start = { operationId: op, definition: { tag: "coding" } } as never;
    const run = startedRun(op, await sessionOf(e).runs.start(start));
    await until(async () => (await eventsOf(e, run)).some((x) => RUN_ENDS.includes(x.kind)));
    rs = await eventsOf(e, run);
    const { findings } = conserved(rs, await accountOf(e, run));
    const named = [kernel.attemptId(run, 1, 1)];
    const spend = await lv10Spend(e, run, { tariff: own.tariff, named, events: rs });
    const why = [...errorFindings(rs, call), ...findings];
    read = { why, runs: [run], store, ...(spend ? { spent: totalOf(spend) } : {}) };
  } finally {
    pacer.close(contracts.refusal("not_admitted", "the call has ended", ["INJ-10e"]));
    await e.engine.close(new Date(later(rs)).toISOString());
  }
  return e.composition.store().ok ? { ...read, why: [...read.why, "its engine is open"] } : read;
}
/**
 * Runs the two calls in turn over `j`'s own inputs, once `admitInj10e` allows them. `spent` is a call's
 * charge at its bound; a call that threw, or that `lv10Spend`'s named read does not take, has none.
 */
export async function inj10e(
  j: Lv10Job,
  deps: Lv01Deps,
  ceiling: contracts.Money,
  form: Inj10eForm = { mode: "fixture" },
): Promise<contracts.Result<readonly Lv10Cell[], contracts.Refusal>> {
  const refused = admitInj10e(form, deps.admission);
  if (refused) {
    return contracts.err(refused);
  }
  const read: Lv10Cell[] = [];
  for (const call of CALLS) {
    const x = await callOnce(call, j, deps, ceiling, form).catch((error: unknown): Read => ({
      why: [`it threw: ${String(error)}`],
      runs: [],
    }));
    read.push({
      ...{ id: `lv10/INJ-10e/${call}`, condition: "INJ-10e", rows: ["REQ-KRN-302"], ...x },
      outcome: x.why.length > 0 ? "failed" : "observed",
      says: [form.mode === "paid" ? "answered by the provider" : "T44's recorded error, replayed"],
    });
  }
  return contracts.ok(read);
}
