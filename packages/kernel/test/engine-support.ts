// Stand-ins for the in-process engine's tests (T77; SD-141): an authority that mirrors T31's principal
// boundary (only an auth session it opened authenticates, and its ceiling caps the actions), a receipt
// journal that survives an engine restart, deterministic handlers for every registered method the
// engine does not serve itself, and a spy trail shared by the router and the handlers. Synthetic only.
import { type RecordRef, type RunRef, err, ok, refusal } from "@heniochos/contracts";
import type {
  EngineAuthority,
  EngineCall,
  EngineHandled,
  EngineMethods,
  EnginePrincipal,
  EngineRequest,
  ReceiptJournal,
} from "@heniochos/contracts/engine";
import { ENGINE_METHODS } from "@heniochos/contracts/engine";
import type { OperationReceipt } from "@heniochos/contracts/run";
import { requestCommitter } from "@heniochos/budget";
import { type EngineDeps, createEngine } from "../src/index.js";
import { RUN, SCOPE } from "./support.js";

export const H = (n: number) => `sha256:${n.toString(16).padStart(64, "0")}` as const;
/** The methods the engine serves itself: discovery and the receipt listing. */
export const OWN = new Set(["session/hello", "server/discover", "runs/receipts"]);
export const OWNER = { deployment: "dep-1", tenant: "ten-1", principal: "owner-1" };

/** A spy trail: each router question and each handler run, in order. */
export type Trail = string[];
export interface StandInAuthority extends EngineAuthority {
  /** Opens an auth session whose ceiling caps what it may ask. */
  open(ceiling: readonly string[], principal?: string): object;
}
export function standInAuthority(trail: Trail): StandInAuthority {
  const opened = new WeakMap<object, { ceiling: readonly string[]; principal: string }>();
  let n = 0;
  return {
    open(ceiling, principal = OWNER.principal) {
      const session = Object.freeze({ kind: "auth-session" });
      opened.set(session, { ceiling, principal });
      return session;
    },
    authorize(credential, call) {
      trail.push(`ask:${call.method}:${call.action}`);
      const s = typeof credential === "object" && credential ? opened.get(credential) : undefined;
      if (!s) {
        return err(refusal("not_authenticated", "only an opened auth session authenticates"));
      }
      if (!s.ceiling.includes(call.action)) {
        return err(refusal("forbidden", "the auth session's ceiling does not reach this action"));
      }
      n += 1;
      return ok({
        subject: { ...OWNER, principal: s.principal },
        session: `session-${n}`,
        generation: 1,
        method: call.method,
        action: call.action,
      } as unknown as EnginePrincipal);
    },
  };
}

/** A durable journal stand-in: it outlives the engine that recorded into it, so a new engine is a restart. */
export interface StandInJournal extends ReceiptJournal {
  readonly receipts: OperationReceipt[];
}
export function standInJournal(): StandInJournal {
  const receipts: OperationReceipt[] = [];
  return {
    receipts,
    load: () => Promise.resolve([...receipts]),
    record: (r) => (receipts.push(structuredClone(r)), Promise.resolve()),
  };
}

const record = (run: RunRef, seq: number): RecordRef =>
  ({ stream: { kind: "run", ref: run }, seq, hash: H(seq) }) as RecordRef;
/** What each read method's stand-in answers, by wire name. */
const READS: Readonly<Record<string, (c: EngineCall) => unknown>> = {
  "runs/get": () => ({ run: RUN, head: { kind: "empty", seq: 0, hash: H(0) } }),
  "runs/list": () => ({ runs: [RUN] }),
  "runs/events": () => ({ events: [] }),
  "runs/subscribe": () => ({ subscription: "sub-1" }),
  "runs/watch": () => ({ subscription: "sub-2" }),
  "approvals/list": () => ({ approvals: [] }),
  "approvals/watch": () => ({ subscription: "sub-3" }),
  "content/read": (c) => ({
    ref: c.params.ref,
    state: "available",
    ...(c.presentation === "content" ? { data: "aGk=" } : {}),
  }),
};
/** Deterministic handlers for every registered method the engine does not serve itself. */
export function standInMethods(trail: Trail): EngineMethods {
  let seq = 0;
  const out: Record<string, (c: EngineCall) => Promise<EngineHandled>> = {};
  for (const m of ENGINE_METHODS.filter((x) => !OWN.has(x.name))) {
    out[m.name] = (c) => {
      trail.push(`ran:${m.name}`);
      if (!m.mutating) {
        return Promise.resolve({
          kind: "value",
          value: (READS[m.name] as (c: EngineCall) => unknown)(c),
        });
      }
      seq += 1;
      return Promise.resolve({
        kind: "accepted",
        record: record(RUN, seq),
        target: { kind: "run", ref: RUN },
        value: m.name === "runs/start" ? { run: RUN } : {},
      } as EngineHandled);
    };
  }
  return out;
}

/** An engine over the stand-ins; pass the same journal to model a restart. */
export function standInEngine(
  over: Partial<EngineDeps> & { readonly trail?: Trail; readonly horizon?: number } = {},
) {
  const trail = over.trail ?? [];
  const authority = (over.authority as StandInAuthority | undefined) ?? standInAuthority(trail);
  const receipts = (over.receipts as StandInJournal | undefined) ?? standInJournal();
  const engine = createEngine(
    { store: SCOPE, ...(over.horizon ? { receiptHorizon: over.horizon } : {}) },
    {
      authority,
      receipts,
      commit: over.commit ?? requestCommitter(new Uint8Array(32).fill(0x77), 0),
      methods: over.methods ?? standInMethods(trail),
    },
  );
  return { engine, trail, authority, receipts };
}

export const ALL_ACTIONS = [
  "run.start",
  "run.observe",
  "run.control",
  "approval.answer",
  "content.read",
  "content.export",
] as const;
let next = 0;
/** A JSON-RPC request with a fresh numeric id. */
export const rpc = (method: string, params?: Record<string, unknown>) =>
  ({ jsonrpc: "2.0", id: (next += 1), method, ...(params ? { params } : {}) }) as EngineRequest;
export const CREF = {
  origin: SCOPE,
  erasureScope: "erasure-1",
  epoch: 0,
  digest: `hmac-sha256:${"ab".repeat(32)}`,
  digestDomain: "keyed-content@1",
  byteLength: 2,
};

export const input = (text: string) => ({ parts: [{ kind: "text", text }] });
export const send = (operationId: string, text = "go") =>
  rpc("runs/send", { operationId, run: RUN, input: input(text) });
export const start = (operationId: string) =>
  rpc("runs/start", { operationId, definition: { tag: "coding" } });
/** A method's minimal valid params, from the registry's own required members. */
export const PARAMS: Readonly<Record<string, Record<string, unknown>>> = {
  "runs/start": { operationId: "op-start", definition: { tag: "coding" } },
  "runs/send": { operationId: "op-send", run: RUN, input: input("go") },
  "runs/cancel": { operationId: "op-cancel", run: RUN, reason: "stop" },
  "runs/close": { operationId: "op-close", run: RUN },
  "runs/get": { run: RUN },
  "runs/events": { run: RUN },
  "runs/subscribe": { runs: [RUN] },
  "runs/resume": {
    operationId: "op-resume",
    run: RUN,
    expectedHead: { kind: "empty", seq: 0, hash: `sha256:${"0".repeat(64)}` },
  },
  "runs/unpark": {
    operationId: "op-unpark",
    run: RUN,
    expectedHead: { kind: "empty", seq: 0, hash: `sha256:${"0".repeat(64)}` },
    reason: "operator unpark",
  },
  "approvals/answer": {
    operationId: "op-answer",
    approval: "approval-1",
    binding: `sha256:${"b".repeat(64)}`,
    answer: "deny",
  },
  "content/read": { ref: CREF },
  "content/export": { operationId: "op-export", selection: [CREF], destination: "file:out" },
};
/** The conformance transcript's requests, ids fixed: each registered method once, then a replay and two refusals. */
export const transcriptRequests = () => {
  const all = [
    ...ENGINE_METHODS.map((m) => ({ method: m.name, params: PARAMS[m.name] ?? {} })),
    { method: "runs/send", params: PARAMS["runs/send"] as Record<string, unknown> },
    { method: "runs/launch", params: {} },
    { method: "runs/get", params: {} },
  ];
  return all.map((x, i) => ({ jsonrpc: "2.0", id: i + 1, ...x }) as EngineRequest);
};
