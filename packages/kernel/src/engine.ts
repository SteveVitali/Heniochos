/**
 * `createEngine` (SD-141; spec §9.6 REQ-ARCH-230, REQ-DX-200, -204, -220, -244, REQ-POS-306, -316,
 * REQ-ARCH-221; §13.7 REQ-SCOPE-110, -313): the in-process engine, the kernel's optional export and the C0
 * binding of the one operation set in `contracts/engine`. Every call passes one pipeline:
 * 1. a JSON-RPC 2.0 request object, params by name, never a batch;
 * 2. the exact registered method, or `engine/method_not_found` (no prefix, namespace or pattern);
 * 3. the router: `authority` is asked for the principal subject of the method's action before the method
 *    runs, and an auth session's ceiling only caps what it may ask; the two discovery methods declare none;
 * 4. the params, against the method's schema;
 * 5. presentation: metadata by default, content only on the method's explicit flag, for the principal the
 *    router authorized as the recipient;
 * 6. a mutation's operation: its client-chosen `operationId`, scoped to the principal, and its keyed
 *    request commitment. A recorded receipt answers a retry (`replayed: true`); the same id with another
 *    request is refused before any mutation; a receipt past the horizon answers `outcome-unknown`.
 *    One operation runs at a time per id, so a resubmission while the first is live admits nothing twice.
 * 7. the handler, which produces the event its operation records, with the operationId on it;
 * 8. one of the four result classes for a mutation. A handler fault is `outcome-unknown`, which the
 *    engine never retries. Every protocol error of a mutating method states `refused-before-mutation`.
 *
 * The engine has no UI and reads no terminal: it is a client-neutral interface over injected seams.
 */
import {
  type CallOptions,
  type JsonSchema,
  type Refusal,
  RefusedError,
  type StoreScope,
  canonicalize,
  digest,
  refusal,
  unwrap,
  validator,
} from "@heniochos/contracts";
import {
  ENGINE_ERRORS,
  ENGINE_FEATURES,
  ENGINE_METHODS,
  ENGINE_PROTOCOL,
  ENGINE_REVISION,
  type Engine,
  type EngineAuthority,
  type EngineCall,
  type EngineErrorCode,
  type EngineHandled,
  type EngineMethods,
  type EngineMutationResult,
  type EnginePrincipal,
  type EngineResponse,
  type MethodSpec,
  type ReceiptJournal,
  methodSpec,
} from "@heniochos/contracts/engine";
import type { OperationReceipt, OperationRef } from "@heniochos/contracts/run";
import type { RequestCommitter } from "@heniochos/budget";

const PART = "kernel";
/** The default receipt horizon: the most recent receipts a retry is answered from and a listing shows. */
export const RECEIPT_HORIZON = 1024;

export interface EngineConfig {
  /** The store scope the engine's operations are scoped to. */
  readonly store: StoreScope;
  /** The feature tags served, each an exact registered feature (default: none). */
  readonly features?: readonly string[];
  readonly receiptHorizon?: number;
}
export interface EngineDeps {
  /** The router's authority: T31's `LocalIdentity` (its `authorize`), bound by the composition. */
  readonly authority: EngineAuthority;
  readonly receipts: ReceiptJournal;
  /** The scope's keyed request commitment a retry is matched on (`budget`'s committer). */
  readonly commit: RequestCommitter;
  readonly methods?: EngineMethods;
}

type RpcId = string | number | null;
type Indexed = { readonly receipt: OperationReceipt; readonly order: number };
const ERRORS: ReadonlyMap<string, (typeof ENGINE_ERRORS)[number]> = new Map(
  ENGINE_ERRORS.map((e) => [e.code, e]),
);
const isObject = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const canon = (v: unknown) => {
  const r = canonicalize(v);
  return r.ok ? r.value : null;
};
const fail = (code: string, why: string, path: readonly (string | number)[] = []) =>
  new RefusedError(PART, refusal(code, why, path));
const json = (schema: unknown) => JSON.parse(JSON.stringify(schema)) as JsonSchema;

/** The protocol error `code`, stating `refused-before-mutation` for a mutating method. */
function error(id: RpcId, code: EngineErrorCode, r?: Refusal, mutating = false): EngineResponse {
  const e = ERRORS.get(code) as (typeof ENGINE_ERRORS)[number];
  return {
    jsonrpc: "2.0",
    id,
    error: {
      code: e.rpc,
      message: e.meaning,
      data: {
        code,
        ...(mutating ? { class: "refused-before-mutation", accepted: false } : {}),
        ...(r ? { refusal: r } : {}),
      },
    },
  } as EngineResponse;
}
const result = (id: RpcId, value: unknown): EngineResponse =>
  ({ jsonrpc: "2.0", id, result: value }) as EngineResponse;
/** A refusal's protocol error: its code when the engine table has it, else the fallback. */
const coded = (r: Refusal, fallback: EngineErrorCode): EngineErrorCode =>
  ERRORS.has(`engine/${r.code}`) ? (`engine/${r.code}` as EngineErrorCode) : fallback;

/** Creates the in-process engine over the injected authority, receipt journal, committer and handlers. */
export function createEngine(config: EngineConfig, deps: EngineDeps): Engine {
  const features = config?.features ?? [];
  const horizon = config?.receiptHorizon ?? RECEIPT_HORIZON;
  if (!isObject(config?.store) || typeof config.store.store !== "string") {
    throw fail("config_invalid", "the engine is scoped to one store", ["store"]);
  }
  if (!features.every((f) => (ENGINE_FEATURES as readonly string[]).includes(f))) {
    throw fail("config_invalid", "every served feature is an exact registered feature", [
      "features",
    ]);
  }
  if (!Number.isSafeInteger(horizon) || horizon < 1) {
    throw fail("config_invalid", "the receipt horizon is a positive count", ["receiptHorizon"]);
  }
  for (const seam of ["authority", "receipts", "commit"] as const) {
    if (!deps?.[seam]) {
      throw fail("seam_missing", `the engine needs its ${seam} seam`, [seam]);
    }
  }
  const store = config.store;
  const checks = new Map(
    ENGINE_METHODS.map((m) => [
      m.name,
      {
        params: validator(json(m.params)),
        result: validator(json(m.result)),
        presented: m.presented ? validator(json(m.presented)) : undefined,
        schema: { id: ENGINE_PROTOCOL, digest: unwrap(digest(json(m.params)), PART) },
      },
    ]),
  );
  const index = new Map<string, Indexed>();
  let recorded = 0;
  let ready: Promise<void> | undefined;
  const live = new Map<string, Promise<unknown>>();
  const keyOf = (o: { readonly principal: string; readonly id: string }) =>
    `${o.principal}\u0000${o.id}`;
  const add = (r: OperationReceipt) => {
    index.set(keyOf(r.operation), { receipt: r, order: recorded });
    recorded += 1;
  };
  const within = (x: Indexed) => x.order >= recorded - horizon;
  /** The receipt index, rebuilt once from the journal; a failed load is retried by the next call. */
  const load = (options?: CallOptions) =>
    (ready ??= deps.receipts.load(options).then(
      (rs) => rs.forEach(add),
      (e: unknown) => {
        ready = undefined;
        throw e;
      },
    ));

  /** The engine's own methods: discovery, and the receipt listing within its horizon (REQ-ARCH-221). */
  function own(spec: MethodSpec, params: Readonly<Record<string, unknown>>, p?: EnginePrincipal) {
    if (spec.name === "session/hello") {
      const range = params.protocol as { min: string; max: string } | undefined;
      const minor = (v: string) => Number(v.split(".")[1]);
      // One major, so the current revision is in range unless the client's minimum is above it.
      return range && minor(range.min) > minor(ENGINE_REVISION)
        ? undefined
        : { protocol: { id: ENGINE_PROTOCOL, revision: ENGINE_REVISION }, features: [...features] };
    }
    if (spec.name === "server/discover") {
      return {
        protocol: { id: ENGINE_PROTOCOL, current: ENGINE_REVISION, supported: [ENGINE_REVISION] },
        features: [...features],
        methods: ENGINE_METHODS.map((m) => m.name),
      };
    }
    const mine = [...index.values()]
      .filter((x) => within(x) && x.receipt.operation.principal === p?.subject.principal)
      .sort((a, b) => a.order - b.order)
      .map((x) => x.receipt);
    return { receipts: mine.slice(-((params.limit as number) ?? horizon)), horizon };
  }

  /** A mutation's one result class. */
  async function mutate(
    spec: MethodSpec,
    call: EngineCall & { readonly operation: OperationRef },
    options?: CallOptions,
  ): Promise<EngineMutationResult> {
    const key = keyOf(call.operation);
    const prior = index.get(key);
    if (prior) {
      if (!within(prior)) {
        return {
          class: "outcome-unknown",
          operation: call.operation,
          refusal: refusal(
            "receipt_expired",
            "the operation's receipt is past the horizon: it may have executed",
          ),
        } as EngineMutationResult;
      }
      const same =
        prior.receipt.binding.method === spec.name &&
        canon(prior.receipt.binding.requestDigest) === canon(call.request);
      return same
        ? ({
            class: "success",
            receipt: { ...prior.receipt, replayed: true },
          } as EngineMutationResult)
        : ({
            class: "refused-before-mutation",
            accepted: false,
            operation: call.operation,
            refusal: refusal(
              "operation_conflict",
              "the operation id was accepted with another request",
              ["params", "operationId"],
            ),
          } as EngineMutationResult);
    }
    const handler = deps.methods?.[spec.name];
    if (!handler) {
      return {
        class: "unavailable",
        accepted: false,
        refusal: refusal("feature_unavailable", "no handler serves this method", ["method"]),
      } as EngineMutationResult;
    }
    const unknown = (code: string, why: string): EngineMutationResult =>
      ({
        class: "outcome-unknown",
        operation: call.operation,
        refusal: refusal(code, why),
      }) as EngineMutationResult;
    let handled: EngineHandled;
    try {
      handled = await handler(call, options);
    } catch {
      return unknown("handler_fault", "the handler failed after it may have mutated");
    }
    if (handled.kind === "refused" || handled.kind === "unavailable") {
      return {
        class: handled.kind === "refused" ? "refused-before-mutation" : "unavailable",
        accepted: false,
        ...(handled.kind === "refused" ? { operation: call.operation } : {}),
        refusal: handled.refusal,
      } as EngineMutationResult;
    }
    if (handled.kind !== "accepted") {
      return unknown("handler_fault", "a mutation's handler answered no mutation outcome");
    }
    const receipt = {
      operation: call.operation,
      binding: {
        method: spec.name,
        schema: (checks.get(spec.name) as { schema: unknown }).schema,
        target: handled.target,
        requestDigest: call.request,
      },
      accepted: handled.record,
      targets: [...(handled.targets ?? [])],
      result: handled.value ?? {},
      replayed: false,
    } as unknown as OperationReceipt;
    try {
      await deps.receipts.record(receipt, options);
    } catch {
      return unknown(
        "receipt_unrecorded",
        "the mutation committed but its receipt was not recorded",
      );
    }
    add(receipt);
    return { class: "success", receipt } as EngineMutationResult;
  }

  /** A read's value, or its protocol error. */
  async function readValue(id: RpcId, spec: MethodSpec, call: EngineCall, options?: CallOptions) {
    const handler = deps.methods?.[spec.name];
    if (!handler) {
      return error(id, "engine/feature_unavailable");
    }
    let handled: EngineHandled;
    try {
      handled = await handler(call, options);
    } catch {
      return error(id, "engine/overloaded", refusal("handler_fault", "the handler failed"));
    }
    if (handled.kind === "refused") {
      return error(id, coded(handled.refusal, "engine/invalid_params"), handled.refusal);
    }
    if (handled.kind === "unavailable") {
      return error(id, "engine/feature_unavailable", handled.refusal);
    }
    const check = checks.get(spec.name);
    const shape = call.presentation === "content" ? check?.presented : check?.result;
    // An explicit request may still be answered with metadata alone, as a read of erased content is.
    const isShaped = (v: unknown) => shape?.(v).ok === true || check?.result(v).ok === true;
    if (handled.kind !== "value" || !isShaped(handled.value)) {
      // Metadata by default: a value the method's declared result does not admit is never presented.
      return error(
        id,
        "engine/overloaded",
        refusal("result_invalid", "the handler's value is not the method's declared result"),
      );
    }
    return result(id, handled.value);
  }

  async function call(
    credential: unknown,
    request: unknown,
    options?: CallOptions,
  ): Promise<EngineResponse> {
    const r = isObject(request) ? request : undefined;
    const id: RpcId =
      typeof r?.id === "string" || (typeof r?.id === "number" && Number.isInteger(r.id))
        ? r.id
        : null;
    if (
      !r ||
      id === null ||
      (r.jsonrpc !== undefined && r.jsonrpc !== "2.0") ||
      typeof r.method !== "string" ||
      (r.params !== undefined && !isObject(r.params))
    ) {
      return error(id, "engine/invalid_request");
    }
    const spec = methodSpec(r.method);
    if (!spec) {
      return error(id, "engine/method_not_found");
    }
    let principal: EnginePrincipal | undefined;
    if (spec.action !== "none") {
      const asked = deps.authority.authorize(credential, {
        method: spec.name,
        action: spec.action,
      });
      if (!asked.ok) {
        return error(id, coded(asked.error, "engine/forbidden"), asked.error, spec.mutating);
      }
      principal = asked.value;
    }
    const params = (r.params ?? {}) as Readonly<Record<string, unknown>>;
    const checked = (checks.get(spec.name) as { params: (v: unknown) => { ok: boolean } }).params(
      params,
    );
    if (!checked.ok) {
      return error(
        id,
        "engine/invalid_params",
        refusal("invalid_params", "the params are not the method's, by name", ["params"]),
        spec.mutating,
      );
    }
    const presentation =
      spec.presentation !== "metadata" && params[spec.presentation.explicit] === true
        ? "content"
        : "metadata";
    await load(options);
    if (spec.action === "none" || spec.name === "runs/receipts") {
      const value = own(spec, params, principal);
      return value === undefined ? error(id, "engine/protocol_unsupported") : result(id, value);
    }
    const base: EngineCall = {
      method: spec.name,
      params,
      presentation,
      ...(principal ? { principal } : {}),
    };
    if (!spec.mutating) {
      return readValue(id, spec, base, options);
    }
    const operation = {
      scope: store,
      principal: (principal as EnginePrincipal).subject.principal,
      id: params.operationId,
    } as OperationRef;
    const rest = Object.fromEntries(Object.entries(params).filter(([k]) => k !== "operationId"));
    const commitment = deps.commit(store, { method: spec.name, params: rest });
    const key = keyOf(operation);
    // One operation at a time per id: a resubmission waits for the first, then reads its receipt.
    for (let first = live.get(key); first; first = live.get(key)) {
      await first.catch(() => undefined);
    }
    const running = mutate(spec, { ...base, operation, request: commitment }, options);
    live.set(key, running);
    try {
      return result(id, await running);
    } finally {
      live.delete(key);
    }
  }

  const safe = (credential: unknown, request: unknown, options?: CallOptions) =>
    call(credential, request, options).catch(() =>
      error(null, "engine/overloaded", refusal("engine_fault", "the engine failed the call")),
    );
  return Object.freeze({
    call: safe,
    bind: (credential: unknown) => (request: unknown, options?: CallOptions) =>
      safe(credential, request, options),
  });
}
