/**
 * The one `Engine` interface and its in-process seams (SD-141; REQ-DX-200, -204, -220, -244, REQ-SCOPE-110,
 * -313, REQ-POS-306, -316). Every surface is a client of `Engine`: in process at C0, over a transport
 * from C1, with identical messages, and every binding passes the one transcript replay. The engine's
 * router asks `authority` for the principal subject of each method's action before the method runs;
 * its handlers produce the events a method's operation records; its receipt journal answers a retry.
 */
import type { CallOptions } from "../cancellation.js";
import type { Refusal } from "../errors.js";
import type {
  EngineRequest,
  EngineResponse,
  OperationReceipt,
  OperationRef,
  PrincipalRef,
  RecordRef,
  RequestCommitment,
  StreamRef,
} from "../generated/types.js";
import type { Id } from "../identity.js";
import type { Result } from "../result.js";
import type { EngineAction } from "./registry.js";

/** The engine: one JSON-RPC 2.0 request in, its response out. `call` never rejects. */
export interface Engine {
  call(credential: unknown, request: unknown, options?: CallOptions): Promise<EngineResponse>;
  /** The in-process binding of one credential: the C0 binding of the one operation set. */
  bind(credential: unknown): EngineBinding;
}
/** A binding: what every transport presents to a client, and what the transcript replay drives. */
export type EngineBinding = (
  request: EngineRequest,
  options?: CallOptions,
) => Promise<EngineResponse>;

/** The principal subject `authority` gave for a method's action (T31's `PrincipalSubject`). It is no grant. */
export interface EnginePrincipal {
  readonly subject: PrincipalRef;
  readonly session: Id<"auth-session">;
  readonly generation: number;
  readonly method: string;
  readonly action: EngineAction;
}
/** The router's authority (T31's `LocalIdentity.authorize`): an auth session's ceiling only caps what it may ask. */
export interface EngineAuthority {
  authorize(
    credential: unknown,
    call: { readonly method: string; readonly action: string },
  ): Result<EnginePrincipal, Refusal>;
}

/** One routed call, as a handler receives it. A mutating call carries its operation and request commitment. */
export interface EngineCall {
  readonly method: string;
  readonly params: Readonly<Record<string, unknown>>;
  /** Absent only for the two discovery methods, which declare no action. */
  readonly principal?: EnginePrincipal;
  readonly operation?: OperationRef;
  readonly request?: RequestCommitment;
  /** `content` only on an explicit request the router authorized for the principal as recipient; otherwise `metadata`. */
  readonly presentation: "metadata" | "content";
}
/**
 * What a handler answers. A read gives its `value`. A mutation gives the record its operation produced,
 * with the operationId on it, or a refusal before any mutation, or `unavailable`; a handler that throws
 * after it may have mutated leaves the outcome unknown.
 */
export type EngineHandled =
  | { readonly kind: "value"; readonly value: unknown }
  | {
      readonly kind: "accepted";
      readonly record: RecordRef;
      readonly target: StreamRef;
      readonly targets?: readonly RecordRef[];
      readonly value?: unknown;
    }
  | { readonly kind: "refused"; readonly refusal: Refusal }
  | { readonly kind: "unavailable"; readonly refusal: Refusal };
export type EngineHandler = (call: EngineCall, options?: CallOptions) => Promise<EngineHandled>;
/** The bound handlers, by wire name; a registered method with none answers `feature_unavailable`. */
export type EngineMethods = Readonly<Partial<Record<string, EngineHandler>>>;

/**
 * The engine's durable receipts (REQ-DX-204, REQ-POS-306): every accepted operation's receipt, in record
 * order. The engine rebuilds its index from `load` at start, so a retry after a restart is answered with
 * the original receipt. The composition binds it to the ledger facts the operations produced.
 */
export interface ReceiptJournal {
  load(options?: CallOptions): Promise<readonly OperationReceipt[]>;
  record(receipt: OperationReceipt, options?: CallOptions): Promise<void>;
}

/** One recorded exchange of a transcript. */
export interface TranscriptExchange {
  readonly request: EngineRequest;
  readonly response: EngineResponse;
}
/** A recorded conformance transcript: every binding must answer each request with the recorded response. */
export interface EngineTranscript {
  readonly protocol: string;
  readonly exchanges: readonly TranscriptExchange[];
}
export interface TranscriptReport {
  readonly passed: boolean;
  readonly exchanges: number;
  readonly mismatches: readonly { readonly index: number; readonly method: string }[];
}
