# Heniochos

Heniochos is an open-source, TypeScript-first platform for AI agents, built as a library of independently adoptable parts. It is for TypeScript teams building AI agent products or internal platforms, who can adopt its parts with or without its kernel, and for researchers and evaluators.

## Status

Heniochos is pre-release and under construction.

- **Nothing has been released or published.** There is no package to install and nothing to run as a product yet. The source is public, and pre-release.
- **Every package is versioned below 1.0,** and its API may change. No version is supported yet ([supported versions](SECURITY.md#supported-versions)).
- **Live results will come with each release's published conformance reports.** None exists yet.
- **Platform support will be stated with each release,** and will claim only the platforms whose live checks passed. The first planned statement names macOS 14.4 on Apple silicon. Linux stays a declared, unverified platform until its live check passes, and Windows refuses sandboxed execution ([§3.7 Platforms](docs/2_canonical_spec.md#s3-7)).
- **What runs today** is the repository's own checks, in a clone on macOS on Apple silicon, the one platform the pinned toolchain's archives serve. A contributor's first commands are `pnpm install`, `pnpm build` and `pnpm test` ([Development](CONTRIBUTING.md#development)).

## What its design aims at

Heniochos aims at a combination of four properties ([§1.1 What Heniochos is](docs/2_canonical_spec.md#s1-1)):

- one open, enforced data model across run, trace, score, dataset and experiment;
- safety enforced by default for every run, native or hosted;
- independently adoptable parts;
- governed hosting of third-party harnesses, with declared fidelity.

No single one of them is unique to Heniochos: the aim is the combination ([§1.3 Positioning by leg, with the closest incumbents and falsification checks](docs/2_canonical_spec.md#s1-3)). These are design aims, and the Status section says what exists today.

## What it is for

Each item is a design aim. It is marked **core** when the part that delivers it is in the first tier, the live-verified core, or **later** when that part is in a later tier ([§3.1 Tiers and rounds](docs/2_canonical_spec.md#s3-1)). The adoption stories are in [§2.3 Standalone-required set and adoption stories](docs/2_canonical_spec.md#s2-3).

- **core**: append a run's events to one ledger, and replay them ([§5.1 `ledger`](docs/2_canonical_spec.md#s5-1)).
- **core**: record and recover every action a run takes on the world ([§5.2 `effects`](docs/2_canonical_spec.md#s5-2)).
- **core**: run model-directed commands in a sandbox that is on by default and fails closed ([§7.1 `sandbox`](docs/2_canonical_spec.md#s7-1)).
- **core**: decide which effects a run may cause, with durable approvals ([§8.1 `authority`](docs/2_canonical_spec.md#s8-1)).
- **core**: call models through one client that reports usage and cost, with explicit unknowns ([§6.1 `model`](docs/2_canonical_spec.md#s6-1)).
- **core**: hold a run to a finite budget ([§5.3 `budget`](docs/2_canonical_spec.md#s5-3)).
- **core**: run a dataset through a scorer, into separate scoring runs ([§11.2 `evals`](docs/2_canonical_spec.md#s11-2)).
- **later**: project traces from the ledger, and export them ([§11.1 `trace`](docs/2_canonical_spec.md#s11-1)).
- **later**: run experiments over evals and budgets ([§11.3 `experiments`](docs/2_canonical_spec.md#s11-3)).
- **later**: host third-party harnesses as governed participants, with declared fidelity ([§9.7 `hosting`](docs/2_canonical_spec.md#s9-7)).
- **later**: orchestrate several AI agents, with subagents ([§10.1 `subagents`](docs/2_canonical_spec.md#s10-1)).

By design, a loop you write yourself can adopt the ledger, the sandbox, the authority, the budget, the model adapter and the evals without the kernel ([§1.1 What Heniochos is](docs/2_canonical_spec.md#s1-1)).

## What it is made of

The parts live in [`packages/`](packages/), grouped here by layer ([§2.1 Planes and layers](docs/2_canonical_spec.md#s2-1); [§2.2 The 40 parts](docs/2_canonical_spec.md#s2-2)). This list is not exhaustive: more parts are planned. Each package's README describes it.

### Foundation

- [`contracts`](packages/contracts/README.md): the inert types and JSON Schemas every other part depends on, and a few pure contract functions.
- [`compose`](packages/compose/README.md): turns a plan built in code into an identified plan, and assembles its components for a run.
- [`documents-yaml`](packages/documents-yaml/README.md): reads one YAML document into plain JSON data, evaluating nothing.
- [`testkit`](packages/testkit/README.md): execution evidence and the conformance kits every part runs against.

### Run

- [`ledger`](packages/ledger/README.md): the run ledger, which decides what may be appended and records it.
- [`effects`](packages/effects/README.md): records and recovers every action a run takes on the world.
- [`budget`](packages/budget/README.md): cost, latency and token accounting, and budgets.

### Model

- [`model`](packages/model/README.md): model calls, and their usage and cost records.
- [`model-aisdk`](packages/model-aisdk/README.md): the `model` part's default backend.

### Compute

- [`sandbox`](packages/sandbox/README.md): runs every model-directed command and file operation through one execution handle.
- [`egress`](packages/egress/README.md): what a run's sandboxed processes and model calls may reach, and the matcher that decides each request.

### Authority

- [`authority`](packages/authority/README.md): decides which effects a run may cause.
- [`keystore`](packages/keystore/README.md): holds the keys that encrypt captured content, and the secrets a run uses.

### Harness

- [`context`](packages/context/README.md): a run's context items, folded from the run's ledger events.
- [`tools`](packages/tools/README.md): every tool a run can call, and the built-in coding tools.
- [`tools-mcp`](packages/tools-mcp/README.md): tools served by stdio MCP servers.
- [`instructions`](packages/instructions/README.md): the guidance a run reads and the skills it may load.
- [`verify`](packages/verify/README.md): decides whether a run may complete.
- [`strategies`](packages/strategies/README.md): a run's control strategies, as pure decisions over its recorded facts.
- [`kernel`](packages/kernel/README.md): the optional composition that drives a native run's loop.

### Measurement

- [`evals`](packages/evals/README.md): measures runs without changing them.

### Surfaces

- [`sdk`](packages/sdk/README.md): the default definitions, as data.

### Platform

- [`deployment`](packages/deployment/README.md): validates a local deployment profile, and starts its roles in order.

## Repository map

- [`packages/`](packages/): the packages.
- [`examples/`](examples/): small programs that use the parts' public exports.
- `tooling/`: the repository's own build, test and check tooling.
- `docs/`: the canonical spec, the decision records, the contributor style guide, and the project's record, which is historical, not a guide.
- `spikes/`: throwaway experiments, never part of the workspace.

## Where to start

- **To evaluate the design,** read the design aims above and the project's [decision records](docs/adr/README.md). Then read the spec's first three sections: [§1 Product definition, positioning and scope](docs/2_canonical_spec.md#s1), [§2 Architecture](docs/2_canonical_spec.md#s2) and [§3 Tier ladder, build rounds and the live-verified core](docs/2_canonical_spec.md#s3). The spec is one large file. If GitHub shows it as raw text, search for a section's number and title.
- **To use it:** there is nothing to install yet. Each package's README describes its part, and the [examples](examples/) show the public exports in use.
- **To contribute,** read [CONTRIBUTING.md](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [style guide](docs/contributing/style.md).
- **To find your way,** use the [start page](docs/guide/README.md), which routes each kind of reader.

## Community

Questions, bug reports, documentation fixes and design proposals are welcome through the issue forms on the repository's Issues tab.

- [Contributing](CONTRIBUTING.md): the contribution terms, the development setup and the code style.
- [Code of conduct](CODE_OF_CONDUCT.md): the Contributor Covenant 2.1, adopted by reference.
- [Security](SECURITY.md#reporting): private vulnerability reporting is open. Use it as SECURITY.md describes, and never report a vulnerability in a public issue.
- [Support](SUPPORT.md): where to get help.
- [Governance](GOVERNANCE.md): how project decisions are made. Until the first public release gate, the project operator holds every governance role. GOVERNANCE.md lists the roles, which are filled at that gate.

## Licence and name

Heniochos is licensed under the Apache License, Version 2.0 ([LICENSE](LICENSE), [NOTICE](NOTICE)). The licence grants no trademark rights, and "Heniochos" is a working name ([name and trademarks](GOVERNANCE.md#name-and-trademarks)). The name is Greek, ἡνίοχος, for the charioteer: the one who holds the reins.
