# ADR-046: The language and native-code admission check and its admission record

- **Status:** Accepted
- **Date:** 2026-11-12
- **Ticket:** T7
- **Requirement ids:** REQ-ARCH-913 (Q22-1 A)
- **Spec:** §4.1 REQ-ARCH-913 (X3:1659); §2.4 invariants 4 and 6; §2.2 (`sandbox-linux`, the Linux helper satellite); `package-graph.csv`; T1's Node-line policy (REQ-PLAT-100)

## Context

REQ-ARCH-913 makes every part TypeScript on the Node LTS reference runtime. Native code enters only as ADR-admitted exec-boundary helpers, and Python only at interop edges. Its Linux condition is met in execution only by LV-12 (Q-58). The first helper is T108's Rust launcher in `sandbox-linux`, a satellite whose graph row says "never loaded in process". Round 2's `pybridge` is the first Python interop edge. Round 1 admits neither, so the check needs an admission record that later tickets can fill and that cannot be satisfied by a list entry alone.

## Decision

- **The check** is `arch-913.language-admission` on LV-11 (`tooling/language/admission.mjs`). It runs over every workspace member: each part, and the template parts are copied from.
  - **TypeScript.** `src/` holds `.ts`, `.mts`, `.cts`, `.tsx` and JSON data only (`non-typescript-source`). The build script is `tsc` (`build-not-typescript`). `engines.node` admits the reference line of T1's policy (`reference-runtime-not-admitted`).
  - **Native code.** These are found anywhere in a package except `node_modules`:
    - a `.node` addon. It loads in process, so it is never an exec-boundary helper and is never admissible (`native-addon`);
    - a native build file: `binding.gyp`, `.gyp`, `.gypi`, `Cargo.toml` or `Cargo.lock`, `CMakeLists.txt`, or `gypfile` (`native-build-config`);
    - a C, C++, Rust, Zig, Go, Objective-C, Swift or assembly source (`native-source`);
    - an ELF, Mach-O or PE executable, found by its magic bytes whatever its name (`native-binary`);
    - a native-build dependency in any dependency field, such as `node-gyp`, `prebuild-install`, `node-addon-api` or `@napi-rs/cli` (`native-build-dependency`);
    - a script that runs a native build tool or compiler (`native-build-script`).

    Each fails unless an admission covers its path.
  - **Python.** A Python source or notebook, a Python project file, or a script that runs `python` or `pip` fails outside an interop edge (`python-outside-interop-edge`).
- **The admission record** is `tooling/language/admissions.json`.
  - `nativeHelpers: [{ package, adr, paths }]` admits a package's native artifacts at those package-relative globs (`package.json` covers its manifest entries).
  - `interopEdges: [{ package, adr }]` admits Python in that package.
  - An entry counts only when its `adr` names an existing ADR whose status is Accepted and whose text names the package. Otherwise it fails with `admission-adr-missing` or `admission-adr-unbound`.
  - A helper's package must be a satellite row (invariants 4 and 6), or the entry fails with `admission-not-satellite`.
  - An interop edge is never a C0 row (`interop-edge-at-c0`).
  - A malformed entry is `admission-malformed`, and an invalid entry admits nothing.
  - Both lists are empty in round 1 until T108.
- **Scope.** `tooling/` is JavaScript by ADR-002. `spikes/` is throwaway and excluded (REQ-SCOPE-106). The research and design records under `docs/` are not parts. None of them is scanned.

## Consequences

- T108 adds the `sandbox-linux` entry, with its ADR, for the launcher's sources and per-platform binaries. Its digest check before first use stays REQ-PLAT-109's. Until LV-12 passes, a Linux enforcement claim stays unmade.
- T8's install-script and per-platform optional-dependency rule (REQ-DX-109) sits beside this check; neither replaces the other.
- A test fixture with an executable's bytes inside a part fails the check. Fixtures of that kind live in `tooling/test`, outside the parts.

## Alternatives considered

- **Admitting by a list entry alone:** the requirement says "ADR-admitted", so the record must point at an Accepted ADR that names the package.
- **Admitting `.node` addons by ADR:** an addon runs in process, which REQ-ARCH-913 rules out for native code.
- **Detecting binaries by extension only:** helpers ship without extensions, so the check reads the magic bytes.

## Revisit trigger

T108 admits the Linux helper. Another trigger is round 2 adding `pybridge`, or a part needing WebAssembly (not native code under this check). A third is the reference Node line changing in T1's policy.
