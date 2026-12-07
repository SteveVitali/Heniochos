# Contributing

These are the terms every contribution to Heniochos is made under. Nothing is published yet. The parts marked **Deferred** take effect at the first public release gate.

## Inbound terms

- **Inbound equals outbound.** A contribution is made under the Apache License, Version 2.0, the project's licence (`LICENSE`), with no additional terms. The contributor keeps the copyright. There is no contributor licence agreement, and no rights are assigned.
- **No inferred rights.** A contribution grants only what its contributor can certify:
  - rights are never inferred from an employment relationship; a contributor whose employer may hold rights in the work confirms they may contribute it before it is accepted;
  - rights are never inferred in generated output. Material produced with an AI tool or another generator is accepted only from a human contributor who has reviewed it, is accountable for it and certifies it like any other contribution.
- A contribution whose contributor cannot make the certification below is not accepted.

## Developer Certificate of Origin

- Every contribution carries a sign-off under the Developer Certificate of Origin, version 1.1 (https://developercertificate.org/): a `Signed-off-by:` trailer in each commit, certifying the certificate's four clauses for that contribution.
- The sign-off is a certification of rights. It is not a cryptographic signature and not a copyright assignment. Sign-off names become permanent public records.
- **Deferred.** DCO sign-off is not enforced on the commits of round 1 of the build, and that history makes no DCO claim. The project operator decides how the DCO applies to that history at the first public release gate, before anything is published (HUMAN-H16). No check enforces sign-off until then.

## Third-party material

- **Provenance.** Material that comes from anywhere else, such as code, snippets, generated assets or data, is disclosed in the contribution with its source and its licence.
- **OSI-licensed source** may be included under that licence's obligations. Each copy is recorded in the copied-source ledger, `tooling/admission/copied-source.json`, with:
  - the upstream repository and full commit, or the exact published artifact and its integrity digest, and the upstream path;
  - the selected grant;
  - the retained notices, which stay in the files that contain the copy;
  - the modifications;
  - the destination files, each with its digest.
- **Copyleft source** is not included in an Apache-2.0 package. A grant outside the reviewed permissive set (MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause and ISC) needs a recorded licence review first.
- **Non-OSI source** is never included, in whole or in part, and nothing is written as a derivative of it. That covers source-available, enterprise-edition and proprietary terms. Interoperation with such products uses their documented wire formats only.

## One licence per package

- Each package declares exactly one licence in its package manifest, `"license": "Apache-2.0"`, and carries copies of the root `LICENSE` and `NOTICE`, listed in its `files`.
- No directory inside a package carries a licence of its own. A component under other terms ships as a separately named package.
- `node tooling/admission/project-licence.mjs --write` copies the root `LICENSE` and `NOTICE` into every workspace package. `pnpm lv11` runs the licence, notice, copied-source and project-licence checks.

## Code style

- **The guide.** `docs/contributing/style.md` is the code style guide. It covers layout, functions, naming, types, errors, comments and tests.
- **The commands.**
  - `pnpm format` formats every code file with Prettier at a width of 100, and `pnpm format:check` checks it.
  - `pnpm lint` runs ESLint with typescript-eslint over the whole tree: every package, the tooling and the examples. `pnpm lint:fix; pnpm format` applies its automatic fixes.
  - `pnpm format:check` and `pnpm lint` both pass before every commit that changes code, and before a pull request opens.
- **Exceptions.**
  - The only ESLint directive allowed is a line comment, `// eslint-disable-next-line <rule> -- <reason>`. It never names a rule of the async and error-handling class, and it is never inline rule configuration.
  - A `// prettier-ignore` is allowed only above an aligned table, with its reason.
  - Each exception is listed in the pull request under `## Lint and format exceptions`. So is each new use of TypeScript's expect-error directive.
- **Changing the configuration.** The configuration is `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig` and `tooling/eslint/`.
  - A change that loosens the standard needs the project operator's own recorded answer. Loosening means a rule turned off or downgraded, a new ignore or override, or a width change.
  - A change that tightens it needs a ticket that names it.
  - No other ESLint or Prettier configuration file may exist anywhere in the tree.

## Development

- **Prerequisites.** Each is pinned by a file:
  - Node.js, at the version each package's `engines` field requires;
  - pnpm, at the version the root `package.json` names in its `packageManager` field;
  - the exact Node.js, pnpm and Rust releases the tests run on, in `tooling/toolchain/manifest.json`. Their archives are for macOS on Apple silicon, and no other development platform is verified.
- **The toolchain.** `node tooling/toolchain/install.mjs`, or `pnpm toolchain:install`, downloads those releases from their official sources, checks each against the checksum its project publishes and the pin in that file, and installs them inside the checkout, under `.toolchain/`.
- **Installing.** `pnpm install` installs the workspace's dependencies. The workspace's settings, in `pnpm-workspace.yaml`, apply a seven-day release-age floor, turn lifecycle scripts off, and keep the package store and caches inside the checkout.
- **The commands.**
  - `pnpm build` builds every package.
  - `pnpm typecheck` type-checks every package's source and tests.
  - `pnpm test` builds every package, then runs every package's tests and the tooling tests.
  - `pnpm lint:glossary` checks the product packages' descriptions, docs and public identifiers against the glossary's banned forms.
- **Formatting and linting** are in [Code style](#code-style).

## Reporting issues

- Open an issue with one of the issue forms, on the repository's Issues tab: a bug report, a feature or design proposal, a question, or a documentation issue. Blank issues are turned off.
- Never paste credentials, tokens, keys or captured run content into an issue, and never suggest disabling the sandbox as a workaround.
- Report a security vulnerability privately, through the repository's **Security** tab and "Report a vulnerability", as [SECURITY.md](SECURITY.md#reporting) describes. Never report one in an issue.
