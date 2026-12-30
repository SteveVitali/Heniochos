// T94m's lease-gate fixtures (ADR-328), over T94j's approval world and T94j.1's broker fixtures: a run whose
// model requests really cross the sidecar's broker to a loopback stub on an address literal, through the
// test-only `modelPolicy` option, with the model key granted at the stub. The transport is `node:http`,
// since the loopback guard refuses the global `fetch`. The account is read back from its accounting stream.
// Fake credentials only; every root is temporary; each server is closed by the test that opened it.
import http from "node:http";
import type net from "node:net";
import { Readable } from "node:stream";
import { type RunRef, unwrap } from "@heniochos/contracts";
import type { AccountVector, FundingState } from "@heniochos/contracts/run";
import { DEFAULT_EXECUTION_ENVELOPE, callVector } from "@heniochos/budget";
import { estimateBody } from "@heniochos/model";
import { referenceCodingDefinition } from "@heniochos/sdk";
import { runAllocation, runBudget, takenAccount } from "../src/defaults/run-budget.js";
import type { ModelPolicyOption } from "../src/defaults/run-broker.js";
import { createLiveCoreComposition } from "../src/defaults/live.js";
import { type ApprovalOptions, KINDS, controlledTime, startAsking } from "./approval-support.js";
import {
  type Block,
  type Composed,
  MODEL,
  ROUTE_PATH,
  TARIFF,
  composed,
  exchange,
  install,
  ofKind,
} from "./composed-support.js";
import { later } from "./live-support.js";

/** A model-provider preset id no committed preset has: its routes are metered. */
export const FIXTURE_MODEL = "heniochos/egress-preset/model-provider/fixture@1";
/** A `fetch` over `node:http`, which the loopback guard admits to a loopback literal only. */
export const overHttp = ((url: string, init?: RequestInit) =>
  new Promise<Response>((resolve, reject) => {
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const req = http.request(url, { method: init?.method ?? "GET", headers }, (res) =>
      resolve(
        new Response(Readable.toWeb(res) as ReadableStream, {
          status: res.statusCode ?? 0,
          headers: res.headers as Record<string, string>,
        }),
      ),
    );
    init?.signal?.addEventListener("abort", () => req.destroy(new Error("aborted")));
    req.on("error", reject).end(init?.body as Uint8Array | undefined);
  })) as unknown as typeof fetch;

/** A loopback stub of the Messages route: each request's body in order, answered by the next of `turns`, then "Done". */
export interface ModelStub {
  readonly port: number;
  readonly bodies: Uint8Array[];
  /** Each request's headers as the stub received them, in order (T94n.4c). */
  readonly heads: http.IncomingHttpHeaders[];
  /** Called as a request reaches the stub, before it is answered; a number it resolves to is the status of a provider error answered in the turn's place (FIX.21). */
  before: ((n: number) => Promise<unknown>) | undefined;
}
export async function modelStub(turns: readonly (readonly Block[])[]): Promise<ModelStub> {
  const bodies: Uint8Array[] = [];
  const heads: http.IncomingHttpHeaders[] = [];
  const self: { before: ModelStub["before"] } = { before: undefined };
  const server = http.createServer((req, res) => {
    heads.push(req.headers);
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      const n = bodies.push(Buffer.concat(chunks));
      void Promise.resolve(self.before?.(n)).then((status) => {
        if (typeof status === "number") {
          const error = { type: "error", error: { type: "api_error", message: "the stub failed" } };
          res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(error));
          return;
        }
        const { response } = exchange(ROUTE_PATH, turns[n - 1]);
        res.writeHead(response.status, response.headers).end(response.chunks.join(""));
      });
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))));
  const { port } = server.address() as net.AddressInfo;
  return Object.assign(self, { port, bodies, heads });
}
/** The model placement's routes in a test: the Messages route from a model-provider preset, to the stub at `port`. */
export const stubModelPolicy = (port: number, preset = FIXTURE_MODEL): ModelPolicyOption =>
  ({
    routes: [
      {
        id: "anthropic-messages",
        from: { preset },
        upstream: { origin: `http://127.0.0.1:${String(port)}`, tls: "loopback-plain" },
        verdict: "permit",
        http: [{ methods: ["POST"], paths: { exact: [ROUTE_PATH] }, query: "none" }],
        credential: { slot: "x-api-key" },
      },
    ],
    addresses: { literals: ["127.0.0.1"] },
    presets: [],
  }) as unknown as ModelPolicyOption;

/**
 * A world whose transport reaches the broker's listener, with the reference definition's packages, of `src`;
 * `through` wraps the recording transport, as T94m.2's re-issuing one does.
 */
export async function leaseWorld(
  label: string,
  through: (f: typeof fetch) => typeof fetch = (f) => f,
) {
  const time = controlledTime();
  // Each answer the model client received: its status, its refusal header and its body.
  const answers: { status: number; refusal: string | null; body: string }[] = [];
  const k = await composed(label, {
    clock: time.clock,
    create: createLiveCoreComposition,
    fetch: through((async (url: string, init?: RequestInit) => {
      const r = await overHttp(url, init);
      const body = await r.clone().text();
      answers.push({ status: r.status, refusal: r.headers.get("heniochos-refusal"), body });
      return r;
    }) as typeof fetch),
  });
  install(k.w, KINDS);
  return { k, time, answers };
}
/** The reference definition with `set` over its default execution envelope. */
export function enveloped(set: object) {
  const d = referenceCodingDefinition({ model: MODEL });
  const envelope = { profile: "default@1", set };
  return { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } } as typeof d;
}
/** Starts run `n` of `w`, its model route at `stub`. */
export const startLeased = (
  w: Awaited<ReturnType<typeof leaseWorld>>,
  n: number,
  stub: Pick<ModelStub, "port">,
  o: ApprovalOptions = {},
) =>
  startAsking(w.k, n, [], {
    time: w.time,
    ...o,
    host: { ...o.host, secret: `127.0.0.1:${String(stub.port)}` },
    build: { modelPolicy: stubModelPolicy(stub.port), ...o.build },
  });

/** The run account's steps, its state and its open reservations, folded from its accounting stream by the run's own meter. */
export async function accountOf(k: Pick<Composed, "c">, run: RunRef) {
  const { ledger } = unwrap(k.c.store(), "sdk-test");
  const conversation = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4c99";
  const taken = await takenAccount(ledger, run, "principal-1", conversation);
  const envelope = DEFAULT_EXECUTION_ENVELOPE;
  const budget = runBudget({
    run,
    principal: "principal-1",
    conversation,
    envelope,
    ledger,
    taken,
  });
  const steps = taken.history.map((e) => ({
    event: e.kind,
    ...(e.payload as Partial<Record<"kind" | "reservation", string>>),
    ...(e.payload as Partial<Record<"amount" | "consumed", AccountVector>>),
  }));
  const state = (await budget.meter.view(budget.account)) as FundingState;
  const x = await budget.meter.exposure(budget.account);
  return { steps, state, open: "exposures" in x ? x.exposures : [] };
}
/** The account reservation that funds `lease` of `run`: `src`'s copy of `lease.ts`' `grant`, pinned by the cases that read it (ADR-364). */
export { leaseReservation as reservationOf } from "../src/defaults/run-leases.js";
/** A body's estimate on the default account's funded keys: what the gate reserves for it. */
export const estimateOf = (body: Uint8Array): AccountVector | null => {
  const e = estimateBody("anthropic-messages", body);
  return (
    e &&
    callVector(
      {
        inputTokens: Number(e.inputTokens.value) + Number(e.inputTokens.errorBound),
        outputTokens: Number(e.outputCap),
      },
      Object.keys(runAllocation(DEFAULT_EXECUTION_ENVELOPE)),
      TARIFF as never,
    )
  );
};
/** The leases a run's `egress.request.decided` records name, in order. */
export const leasesOf = (events: Parameters<typeof ofKind>[0]) =>
  ofKind(events, "egress.request.decided").flatMap((e) => {
    const { lease } = e.payload as { lease?: { id: string; amount: AccountVector } };
    return lease ? [lease] : [];
  });
/** The sum of `vs`, per key. */
export const sumOf = (vs: readonly AccountVector[]): Record<string, bigint> => {
  const out: Record<string, bigint> = {};
  for (const [k, n] of vs.flatMap((v) => Object.entries(v))) {
    out[k] = (out[k] ?? 0n) + BigInt(n);
  }
  return out;
};
