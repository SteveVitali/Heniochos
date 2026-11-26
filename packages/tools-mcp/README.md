# @heniochos/tools-mcp

The `tools` part's MCP client satellite: stdio MCP servers over the official v2 client library
(`@modelcontextprotocol/client` 2.4.0, its one third-party dependency), with each server's
tools as ordinary `@heniochos/tools` definitions. C0 serves the stdio transport only. The design is
ADR-270.

- **Negotiation.** Each server's `protocol` is `auto` (the default), `legacy` or `2026-07-28`, and
  the client sets negotiation explicitly with its own revision lists, never the library's defaults.
  It prefers 2026-07-28 through `server/discover`, accepts 2025-11-25, 2025-06-18 and 2025-03-26
  through `initialize`, and refuses a server with no common revision (`no_common_revision`). The
  negotiated revision is on `tools.mcp.connected` and in every MCP tool's version
  (`0.0.0-<revision>`), so every effect intent carries it. A required server that fails refuses the
  run with `unsupported_requirement`; an optional one is dropped.
- **Placement.** A server starts only through the placement's `InteractiveExec` seam
  (`@heniochos/contracts/compute`), so it runs inside the run's sandbox. Its environment is the
  configured allowlist plus the secret broker's credential routes, it never runs in a protected
  root, and no secret rides its environment, arguments or frames. This package starts no process
  and opens no socket, and the library loads only at the first connect.
- **Lists.** A server's tool list is cached per server and credential identity for its time to live.
  A list-change notification marks it stale; `refresh` re-lists before the next model request, so
  the next surface is recorded, and a changed summary is appended, never rewritten. A tool whose
  name, schema or header annotations are invalid is excluded on its own.
- **Calls.** A broken response stream re-issues a call once only for `pure`, `observe` or naturally
  `idempotent` classes; any other class settles `unknown`. Elicitation and sampling are refused with
  a typed reason, and roots are answered from the configured roots on a `legacy` connection only.
- **Trust.** An unadmitted server's tools are `irreversible`, exclusive on their server, with
  `untrusted` output and an unadmitted `mcp.call` requirement, whatever their annotations say. An
  admitted server (T80's `AdmissionReader`, with the admitted mapping's digest) lowers class and
  concurrency only through that mapping.
- **HTTP.** A Streamable HTTP server is refused `feature_unavailable` and an HTTP+SSE server
  `transport_unsupported`, before anything is built or loaded (Amendment 1, A-16).

```ts
import { createListCache, mcpToolbox } from "@heniochos/tools-mcp";

const box = await mcpToolbox(servers, {
  placement, // the run's InteractiveExec seam, fence, stop, lifetime, credential routes and protected roots
  admissions, // T80's AdmissionReader
  cache: createListCache(),
  content, // stores a server's self-reported identity as content
  record, // commits each tools.mcp.* draft
  now: () => Date.now(),
});
```

The library's licence text is reproduced in `THIRD_PARTY_NOTICES`.
