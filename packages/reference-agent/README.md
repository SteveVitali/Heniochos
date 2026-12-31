# `@heniochos/reference-agent`

The reference agent: a coding agent built on the sdk composition's public entry point only. It compiles the shipped definitions for production, reads the host's policy files through the sdk's reader, starts the local composition and serves its one engine, with a command tree built from each definition's published component list. The package is private and is not published.

## The operator's workspace include

`ReferenceConfig.operator.workspaceInclude` names the excluded host paths a run's workspace may copy in as `local` entries, such as a seeded `.npmrc`. Each path is absolute and resolved, with no empty, `.` or `..` segment, and at most 256 paths of up to 4,096 characters each are accepted. Any other path, or any member of `operator` other than `workspaceInclude` and `designation`, is refused `config_invalid` before any binding is read. The engine hands the include to each run's authority configuration as `operator.workspaceInclude`, and hands no `operator` member when the setting is absent. Nothing is read from the environment and nothing is defaulted. Each run records the layer in its first `authority.grants.bound`, and the sdk admits its placements under that record, so a resumed run keeps the include its start bound.

## The production identity

`productionIdentity(host, config)` bootstraps the host's local identity through `authority`'s `bootstrapLocalIdentity`, in process, over the installation record that the sdk's host port writes once in the layout's `trust/` directory and reads back after. The record's nonce digest is the device's installation binding, its four ids name the deployment, the tenant, the owner and the device, and later ids are fresh. `ReferenceConfig.operator.designation` is the operator, and the configured scope's store is the identity's one store. The designation must be set: without it the call is refused `config_invalid` at `config/operator/designation`. Any refusal from the host port or the bootstrap is returned unchanged. The designation is never handed to a run's authority.

## The production configuration

The installation's configuration is one JSON document, `reference-agent.json`, in the layout's `trust/` directory beside the operator policy file. The shipped `bin` reads it once at start, through the sdk host port's `operatorFile`. Both `trust/` and the file must be owned by the process's user, with no access for the group or others, and the file must not be a symbolic link. The file holds at most 65,536 bytes of UTF-8 JSON. A document that breaks a rule is refused `config_invalid`: at `config/mode` for the ownership and link rules, at `config` for the size, the encoding or the JSON syntax, and at the schema's path for a member. The document is a `ReferenceConfig`: `deployment`, `scope`, `profile`, `model`, and optionally `importedSecrets`, plus `operator` (`designation`, and optionally `workspaceInclude`) and `runs`. `runs` names the kernel `limits`, the run's one `workspace` (absolute and resolved), the `admission` `mode` (`interactive` or `unattended`) and approval `channel`, the model's `capabilities` records and the `tariff`, and optionally the four run controls below. No member is defaulted, and no path is read from the command line or the environment. A configuration that pairs a non-empty `operator.workspaceInclude` with the admission mode `unattended` is refused at `config/runs/admission/mode`, both by the `bin` and by `createReferenceEngine`.

### The run controls

Four optional members of `runs` reach every run. One left out changes nothing, and an invalid one is refused `config_invalid` at its path, with the binding part's own code named in the reason.

- `reasoning` is what each model request asks, in the model contract's own form: `{ "mode": "off" }` asks for none. A mode other than `off` still ends a run whose next call replays a reasoning block.
- `maxRequestBytes` bounds each rendered request body. A larger body, or one whose size cannot be read, is refused `bounds_exceeded` before it is sent.
- `prices` is the run's price table, with the digest of its entries. Each completed call's cost record is priced from it. Its digest and the digest of `capabilities` are recorded beside both shipped definitions' plans. The run's cost limit is still charged from the `tariff`, and nothing compares the two, so state one price in both.
- `envelope` overrides limits of the `default@1` execution envelope for both shipped definitions, such as `{ "budget": { "cost_usd": { "coefficient": "30", "scale": 2 } } }` for USD 0.30. Each run is held to it, and its header records it.

`createReferenceEngine` binds `prices` and `envelope` into the shipped definitions, so it refuses either beside a host's own `definitions`. Changing either, or the `capabilities` beside a table, changes the definitions: a run left open under the old ones is refused `definition_unavailable` when it is resumed. Finish or cancel open runs first.

## The start

With no document, the `bin` refuses at start, as it did before the document existed: `config_invalid` at `bindings/identity`, exit 2. With a document that sets both `operator.designation` and `runs`, the `bin` binds `productionIdentity` and `productionRun`, and starts the production composition. A document that sets only one of them is refused at the missing member's path. `productionRun(config)` builds each launch's request and seams from `runs` alone: the limits, a placement over the workspace, admission facts with the launch's principal and the workspace as the only writable root, the configured model endpoint with `runs.capabilities` and `runs.prices`, the tariff, and the decision inputs. It binds a model wrapper only when `runs` states `reasoning` or `maxRequestBytes`: the default model client with those two applied. It binds no sandbox of its own.
