# `@heniochos/reference-agent`

The reference agent: a coding agent built on the sdk composition's public entry point only. It compiles the shipped definitions for production, reads the host's policy files through the sdk's reader, starts the local composition and serves its one engine, with a command tree built from each definition's published component list. The package is private and is not published.

## The operator's workspace include

`ReferenceConfig.operator.workspaceInclude` names the excluded host paths a run's workspace may copy in as `local` entries, such as a seeded `.npmrc`. Each path is absolute and resolved, with no empty, `.` or `..` segment, and at most 256 paths of up to 4,096 characters each are accepted. Any other path, or any member of `operator` other than `workspaceInclude` and `designation`, is refused `config_invalid` before any binding is read. The engine hands the include to each run's authority configuration as `operator.workspaceInclude`, and hands no `operator` member when the setting is absent. Nothing is read from the environment and nothing is defaulted. Each run records the layer in its first `authority.grants.bound`, and the sdk admits its placements under that record, so a resumed run keeps the include its start bound.

## The production identity

`productionIdentity(host, config)` bootstraps the host's local identity through `authority`'s `bootstrapLocalIdentity`, in process, over the installation record that the sdk's host port writes once in the layout's `trust/` directory and reads back after. The record's nonce digest is the device's installation binding, its four ids name the deployment, the tenant, the owner and the device, and later ids are fresh. `ReferenceConfig.operator.designation` is the operator, and the configured scope's store is the identity's one store. The designation must be set: without it the call is refused `config_invalid` at `config/operator/designation`. Any refusal from the host port or the bootstrap is returned unchanged. The designation is never handed to a run's authority.
