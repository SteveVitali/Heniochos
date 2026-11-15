# @heniochos/model-aisdk

The `model` part's default backend: the Anthropic Messages dialect over the AI SDK provider layer. It
plugs into the model client's backend seam (`createModelClient({ backend: createAiSdkBackend(), … })`),
and the part's docs page is [`@heniochos/model`](../model/README.md).

- **One provider-spec major, exact pins.** It consumes `LanguageModelV4` through `doStream()` only, from
  `@ai-sdk/anthropic` 4.0.81 and `@ai-sdk/provider` 4.0.28 (`AISDK_ADOPTION`), with no dependency on the
  `ai` core package. Another specification version is refused before anything is sent.
- **Raw values only.** The stop, the usage and the message-start facts are taken from
  `finishReason.raw`, `usage.raw` and the provider metadata, and the error status and `retry-after` from
  the transport itself; the client maps them through the dialect tables.
- **Nothing the oracle would not send.** The backend accepts the requests the wire backend accepts,
  switches off the provider layer's default tool-input streaming flag, and refuses before dispatch any
  body that differs from the wire tables' rendering of the same request. An equal body is sent in
  canonical form, so both backends send the same bytes.
- **One HTTP attempt.** The provider layer does not retry; a second attempt would be refused at the
  client's gate and show in the stream. Retries are the retry policy's.
- **No knobs.** It declares no `providerOptions` knob, so any such setting is refused before sending.

`THIRD_PARTY_NOTICES` carries the provider packages' licence notices unchanged, with the full Apache-2.0
text; the packages are dependencies, not bundled.

The model kit lives in this package (`test/kit.ts`) because only the satellite reaches both C0 backends.
