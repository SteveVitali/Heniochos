/**
 * `@heniochos/tools-mcp`: the `tools` part's stdio MCP client satellite (T82; ADR-270; K3 §7). It
 * carries the part's one third-party runtime dependency, the official v2 client library, which loads
 * at the first connect. A server runs only through the placement's `InteractiveExec` seam, so it starts
 * inside the run's sandbox; this package starts no process and opens no socket. It imports
 * `@heniochos/tools`, `@heniochos/contracts` and the client library only (package-graph.csv row 27).
 */
export {
  ACCEPTED_REVISIONS,
  LEGACY_REVISIONS,
  type McpServerConfig,
  type McpTransportConfig,
  PREFERRED_REVISION,
  PROTOCOL_MODES,
  type ProtocolMode,
  TOOLS_MCP_REFUSALS,
  type ToolsMcpRefusalCode,
  checkConfig,
} from "./config.js";
export {
  INPUT_REFUSALS,
  type McpClientDeps,
  type McpConnection,
  type McpListCache,
  type McpListing,
  type McpPlacement,
  type McpRefused,
  type McpSummary,
  type McpToolbox,
  connectServer,
  createListCache,
  mcpToolbox,
} from "./client.js";
export { headerAnnotationIssue } from "./headers.js";
export { FRAME_LIMIT, type FrameTap, InteractiveTransport, McpStartRefused } from "./transport.js";
export {
  type McpAdmissionMapping,
  type McpAdmitted,
  type McpToolHints,
  admittedReading,
  hintsOf,
  mappingDigest,
  readAdmission,
  toolMapping,
} from "./trust.js";
export { schemaValidator } from "./validator.js";
