/**
 * `@heniochos/contracts/engine` (SD-141; spec §9.6 REQ-DX-200, -204, -220, -244, -250, REQ-ARCH-221, -230,
 * REQ-POS-306, -316; §13.7 REQ-SCOPE-110, -313; U4 §3): the one engine protocol, `heniochos/engine@1`
 * (JSON-RPC 2.0). Its method registry with each method's principal action, the closed stream frames, the
 * `engine.rpc-error@1` table, the feature tags and the four result classes of a mutation, declared
 * once; the `Engine` interface every surface is a client of, with its router, handler and receipt
 * seams; and the transcript replay every binding passes. `kernel` implements `createEngine` over it.
 * Types, data and pure functions only.
 */
export {
  COMMON_ERRORS,
  ENGINE_METHODS,
  type MethodRoute,
  type MethodSpec,
  type EngineAction,
  type PresentationRule,
  methodSpec,
} from "./registry.js";
export {
  ENGINE_ERRORS,
  ENGINE_ERROR_CODES,
  ENGINE_FEATURES,
  ENGINE_PROTOCOL,
  ENGINE_REVISION,
  type EngineErrorCode,
  EXEMPT_METHODS,
  FRAME_TYPES,
  MUTATION_CLASSES,
  RESYNC_REASONS,
} from "./vocabulary.js";
export type {
  Engine,
  EngineAuthority,
  EngineBinding,
  EngineCall,
  EngineHandled,
  EngineHandler,
  EngineMethods,
  EnginePrincipal,
  EngineTranscript,
  ReceiptJournal,
  TranscriptExchange,
  TranscriptReport,
} from "./seams.js";
export { replayTranscript } from "./transcript.js";
export { type EngineClient, type EngineReply, engineClient } from "../generated/engine-client.js";
export { ENGINE_ROUTES } from "../generated/engine-routes.js";
export type {
  EngineFrame,
  EngineMutationResult,
  EngineRequest,
  EngineResponse,
} from "../generated/types.js";
