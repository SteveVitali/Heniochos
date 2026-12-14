# @heniochos/model

The model part owns model calls and their accounting: it is the sole writer of model attempts and of
their usage and cost records (spec §6.1). This page is the part's docs page. The part is two packages:
`@heniochos/model` (the client, the dialect tables, records and pricing, the wire backend behind
`@heniochos/model/wire`) and its satellite `@heniochos/model-aisdk`, the default backend over the AI SDK
provider layer, which is the only place a third-party package is imported.

## The client

- **One normalized stream, one terminal.** `createModelClient(config, deps)` serves `ModelClient` over
  one backend. Its stream yields only the 13 `ModelEvent` kinds and ends in exactly one terminal
  (`finish`, `error` or `aborted`) carrying the call's usage and cost; `checkEventStream` states the
  invariant. An aborted, timed-out or cut stream keeps every count it was sent, and its running output
  count reads `unknown/aborted`, so a budget charges the reservation for it.
- **Nothing is sent before `start`.** The backend renders and calls the client's gate once. The gate
  checks the destination and every header, takes the digest of the exact bytes, and holds them; the
  client yields `start` with that digest (and, by policy, the stored body's reference) and dispatches
  only when the consumer pulls again. A second attempt, an undeclared header or an undeclared
  `providerOptions` key is refused.
- **Credentials are handles.** A call carries a `brokered` or `direct` `CredentialHandle`; the gate puts
  it in the dialect's slot at dispatch, and it never appears in a request body, an event, a record or a
  stored error body. The transport is always injected: the client never reaches an ambient `fetch`.
- **Tool calls are complete.** A tool call is emitted at the message-level stop with its exact argument
  string and an object or a typed `malformed` parse; a length-truncated one shows by its `max_tokens` stop.
- **The wire backend** (`@heniochos/model/wire`) renders only what a recorded source states, refusing
  the rest before anything is sent. Recorded exchanges (`heniochos/model/exchange@1`) replay through an
  injected `fetch` (`replayExchanges`), the recorder captures them (`recordExchanges`), and `tableGaps`
  lists what an exchange holds that the dialect tables do not map. `scriptModelClient` answers named
  calls with scripted exchanges through the same path, for deterministic test legs. Its
  `scripted_response` warning stays in memory; with `{ adapter: "scripted" }` a scripted call's
  `start` carries the wrapper's own adapter identity, which the call's `model.call.requested` records.

## What the tables and records guarantee

- **Raw values are kept, unknown is never success.** A backend reports what the provider sent as
  `RawCallFacts`. `mapStopReason` maps a raw stop value through the dialect's table into
  `heniochos/stop@1` and keeps the raw value beside it; a value the table does not list is `unknown`,
  never `end_turn`. The C0 dialect is Anthropic Messages (`ANTHROPIC_MESSAGES`), and its tables hold
  only values a recorded source states.
- **Errors are classified from more than the status.** `classifyError` reads the gateway's code, the
  provider's error type and the HTTP status, in that order, into `heniochos/model-error@1`. It records
  `retryable`, `retryAfterMs`, the status, the type, the gateway metadata and the redacted body
  reference. A type or code the tables do not list is `unknown`.
- **Usage comes from raw usage.** `usageFromRaw` builds the one `UsageRecord`: each count a value or
  `unknown`, the input total inclusive of cache reads and writes, cache writes under their TTL class,
  a zero the call's own output contradicts marked suspect, and absence never read as zero.
- **No default price.** `priceCall` prices a call per component from a content-addressed
  `PriceTable`. The reported cost, when the response carries one, is effective, with the estimate and
  `costDivergence` beside it. No valid record is `unpriced` with its reason (`effectiveCost`), an
  expired record is `unpriced/price_expired`, and `free` comes only from a record that declares it.
  `estimate` gives the pre-call input tokens with their method and error bound, the output cap and a
  cost upper bound at the highest reachable tier and rate.
- **Capabilities refuse, never degrade.** `checkRequest` and `checkNeeds` refuse a request or a
  setting that needs a capability the model's record marks unsupported, naming it; an unknown fact is
  reported as unknown. Each call's strict mode is recorded as requested and applied.
- **A run keeps its snapshots.** `bindSnapshots` binds the price table and the capability snapshot by
  digest before the first call and keeps frozen copies for the run's lifetime.
- **Records.** `requestedDraft`, `completedDraft`, `failedDraft` and `deltaFrame` build the
  `model.call.*` records: the model reference, endpoint class, product, dialect, adapter identity and
  digest, response model and routed upstream, with an abort as `model.call.failed` of class `aborted`.
  Usage and cost ride as structural artifacts, and each carries the call's purpose.

## The default backend

`createAiSdkBackend()` from `@heniochos/model-aisdk` consumes the provider layer's `LanguageModelV4`
through `doStream()` only, pinned exactly (`AISDK_ADOPTION`), with one provider-spec major; it maps the
stop, the usage and the message-start facts from their raw fields, sends nothing the wire tables would
not render for the same request, and makes one HTTP attempt per stream. Its README has the details.

## Offline plans

`bindOfflinePlan` binds the admitted price and capability snapshots, by the digests they were admitted
under, to one explicitly authorized endpoint and its inference path, with the adapter's, the serving
software's (or `unknown`) and the model's identity and the snapshots' provenance. It adds no fact: an
unpriced model stays `unpriced` and an unstated capability stays unknown. `offlineTransport` carries
inference to that endpoint only and refuses, and records, any other request: a catalogue refresh, a
discovery probe, a model download or a cloud fallback. The packaged offline profile is a later tier.

## Adopting the part, and its conformance kit

A hand-rolled loop adopts the part with no ledger, kernel or composer: it builds a client with
`createModelClient({ endpoint, backend: createAiSdkBackend(), prices }, { fetch, identify })`, passes a
credential handle on each call, and reads the terminal's usage and cost. The adoption example is
`examples/model/standalone.ts` (`examples/model/pricing.ts` shows the tables and pricing alone).

The part's conformance kit is `packages/model-aisdk/test/kit.ts`, in the satellite because only it
reaches both backends. Its S2 stage runs the example's adoption on the bare loop; S3 replays each
recorded stream the kit lists (text, tool call, reasoning with replay, cache pair, length stop, abort,
404, 401, 429 and 5xx) through the wire backend, which is the oracle, and the AI SDK backend, and requires
identical normalized records and one HTTP attempt each; S4 shows each configuration key taking effect.
Its S6 stage is a live leg's. Every upgrade of an adopted provider package re-runs it.

No price or capability data ships with the part. An adopter supplies its own, and the tests use
fictitious, test-only tables and synthetic exchanges.
