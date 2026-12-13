# FIX.5 — The minted route environment

- **Spec:** `docs/tickets/100a_FIX.5__minted-route-environment.md` (SHA256 `662cfaa7…`, the START's pin), unedited.
- **Branch:** `stevenvitali/heniochos-spec1-fix-5`, base `stevenvitali/heniochos-spec1-t99` at `04d35cb8` (FIX.5's insert, on T99's close `c738b996`). PR stacked (opened by the coordinator at landing).
- **Commits:**
  - the change (`fix(egress): mint gives a networked placement its route environment (FIX.5, ADR-388)`, `aa509768`): `egress`'s `src/client.ts`, `README.md`, `package.json` (0.6.2) with its package report, `test/secret-cases.ts` and `test/kit.test.ts`; `tooling/test/sdk-composed-containment.test.mjs`; ADR-388 and the ADR index;
  - then the close (`docs(build): close FIX.5`): the run ledger, this body, DEFERRALS, BUILD_INDEX and LEDGER.
- **ADR:** ADR-388 records the environment's three forms, the names and their grammar, and the gate on the loaded policy's network mode; the forms not taken (options B and C, tool-native names, the placement id as the proxy's user, `HTTP_PROXY`, a credential-less route in `routes`, a URL for an unbound slot); the network-denied choice and its residual; the census of `mint`'s consumers before and after; the refusals; the converted cases with the hand-over retired and ADR-380's revisit trigger met; and D-FIX.5-1's fourteen readings.
- **Requirement ids:**
  - **REQ-SEC-400** (spec :2147), stamped as a part, fixture-verified: a composed run's sandboxed commands and MCP servers receive their placeholders and broker routes in their environment, and no value (ADR-388 decision 1). It stays indexed to T60.
  - **REQ-SEC-428** (:2169), stamped as a part, fixture-verified: a base-URL-honouring server or command on the composed path gets its placeholder and its route's base URL by environment (ADR-388 decisions 1 and 2). HOST-07p's refusal and INJ-07o's leg stay T117's (D-T60-2). It stays indexed to T60.
  - **Bound, not stamped:** REQ-SEC-108 (:2083) and REQ-SEC-102 (:2077), T61's (the allowlist plus placeholders; the profile's broker-only network); REQ-SEC-105 (:2080) and REQ-SEC-424 (:2168), T59's (one proxy; the route token); REQ-SEC-113 (:2087), T97's (T97a's probes on the product path); REQ-SEC-443 (:2173), T47's (the registry preset's GET by its base URL); REQ-SEC-412 (:2158), T60's (no secret value by environment).

## Summary

No composed path gave a sandboxed command its broker route: `mint` answered `env: {}`, the box's environment is its allowlist and `credentials.env`, and T97a's, T97b's and T97c.1's real cases handed the route over at their wrap, test-only (ADR-380 decision 2; the LEDGER's OPEN FINDING of 2026-12-11). FIX.5 closes that finding in `egress` only (ruling 1 on the broker-route finding, option A).

- **The environment** (`client.ts`, `routeEnvironment`, a module function after `unrecorded`, not exported). `mint` builds it after its entries and before `secrets.placement.minted` commits, only when `networkMode(loaded)` is `broker`:
  - `HENIOCHOS_ROUTE_<N>_BASE_URL`, `routeBase`'s URL, for each loaded route at `permit` or `ask` that is bound or declares no credential;
  - `HENIOCHOS_ROUTE_<N>_KEY`, the placeholder, for each bound route;
  - `HTTPS_PROXY`, `http://heniochos:<route token>@127.0.0.1:<port>`, on a loopback listener only;
  - `<N>` is the route id upper-cased, each character outside `[A-Z0-9]` written `_` (`preset:stub` gives `PRESET_STUB`).
- **The refusals.** Two named routes whose `<N>` coincide ("two routes' environment names coincide") and a name over 128 characters ("a route's environment name is longer than 128 characters") are refused `config_invalid` at `["routes", i, "id"]`, before the record and the push, so nothing is recorded or pushed.
- **Unchanged:** `routes` (bound routes only), the minted record, the push, `revoke`, `routeBase`, every landed refusal, `mint`'s signature and every export; the spawn-time fingerprint and pattern checks, `env_name_conflict` and the broker's gates; every package but `egress`.
- **The docs:** `mint`'s doc in `EgressBrokerHandle` names the three forms and the refusal; the README's "Placeholders and injection" bullet says the same in two sentences.
- **The real cases on the product path** (`tooling/test/sdk-composed-containment.test.mjs`). T97a's egress case, T97b's three cases (through `egressOf`) and T97c.1's case drop the hand-over; their commands read `$HENIOCHOS_ROUTE_PRESET_STUB_KEY` and `$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL`, and curl's tunnel takes the product's `HTTPS_PROXY`. `handOver` and the `exportCredential` import are removed; `probe.route` keeps `T97C1_SIDECAR` only. Each curl-leg assertion carries the leg's masked lines (`lines`) after a message-free key check (`keyless`), and T97b's death case first asserts its through leg holds no `* Connected to` line, naming the dead broker's port as reused.
- **One new real case** (AC6), in its own `describe` after T97c.1's, and **four fixture scenarios** (AC1 to AC4) in `egress`'s `test/secret-cases.ts`, with `secretWorld`'s `start` option.

## Deviations

None. Every deliverable is built as the contract gives it, and no coordinator ruling moved one; the named cut (AC6's credential-less legs) was not taken. The points the contract left to the worker are recorded in ADR-388 (decision 7):
- the helper is `routeEnvironment`, after `unrecorded` in `client.ts`, not exported;
- the reasons: "two routes' environment names coincide" and "a route's environment name is longer than 128 characters";
- the new case's preset is `heniochos/egress-preset/fixture-open@1`, its route `open` (compiled `preset:open`), GET and HEAD at the stub's path on a second upstream, its `describe` "a box's minted route environment on real sandbox-exec (FIX.5 deliverable 3)", run 99;
- the scenarios are `secrets/minted-environment-names-and-values (FIX.5)`, `secrets/minted-environment-credential-less-route (FIX.5)`, `secrets/minted-environment-clash-refused (FIX.5)` and `secrets/minted-proxy-token-void-after-revoke (FIX.5)`.

Two notes on the forms:
- **`index.api.json` is unmoved.** Its `EgressBrokerHandle` doc hash covers the interface's own doc, not `mint`'s member doc, so `pnpm semver` reads no change (`pass (0 change(s) against HEAD)`); `package.api.json` moves only its version line. The contract allowed "at most its `doc` hashes", so this is within it; `egress` still moves 0.6.1 → 0.6.2 for the behaviour.
- **AC2's and AC4's helpers answer when a name is absent** (status 0, and `no proxy`), so M1 fails their checks rather than throwing.

## The landed assertions this change touches

Only AC5's inputs, its messages and the death case's reuse check change, in `tooling/test/sdk-composed-containment.test.mjs`; every landed predicate is kept. Each file that reads the changed path passed unchanged in the gate:
- **in `egress`:** `test/secret-cases.ts`' landed scenarios (the revoke case's byte scan of events included), `test/secrets.test.ts`, `test/custody.test.ts` (the orchestrator child's heap census), `test/broker.test.ts`, `test/cases.test.ts`, `test/kit.test.ts` (its subject version only), `test/docs.test.ts` and `test/surface.test.ts`;
- **in `sdk`:** `test/composed-dispatch.test.ts`, `test/composed-broker.test.ts`, `test/composed-credential-mode.test.ts`, `test/composed-defaults.test.ts`, `test/composed-mcp*.test.ts` (`routes: {}` as landed), `test/broker-probes.test.ts`, `test/composed-egress.test.ts` and every other `sdk` case;
- **`tools-mcp`:** `test/isolation.test.ts` and `test/kit-cases.ts`;
- **the kits:** T97c.1's census (`tooling/test/secret-census-run.test.mjs`), `tooling/test/sdk-composed-containment.test.mjs` (25 cases) and `tooling/test/sdk-composed-macos.test.mjs`.

## Acceptance criteria

| AC | layer | evidence |
|---|---|---|
| AC1 | fixture-verified | `secrets/minted-environment-names-and-values (FIX.5)`, in `secretWorld({ routes: [svc(), open] })` with `reply` 200: the names exactly `HENIOCHOS_ROUTE_OPEN_BASE_URL`, `HENIOCHOS_ROUTE_SVC_BASE_URL`, `HENIOCHOS_ROUTE_SVC_KEY`, `HTTPS_PROXY`; the values the world's `ph`, `routes.svc.baseUrl`, `routeBase("pl-1", "open")` and `http://heniochos:<routeToken>@127.0.0.1:<port>`; no value holds the secret or a `findCredentials` hit, and the credentials validate as `heniochos/placement-credentials@1`; `pl-none` (no rule) mints `{}`; an asked credential-less route gets its `_BASE_URL` and `HTTPS_PROXY`; with custody lacking the secret, `pl-1` has `_OPEN_BASE_URL` and `HTTPS_PROXY` only; on a Unix-socket listener the same names but `HTTPS_PROXY`, the base URLs `routeBase`'s (`http://localhost/…`). At base: every leg but no-network fails (`env` `{}`) |
| AC2 | fixture-verified | `secrets/minted-environment-credential-less-route (FIX.5)`: `routes` names `svc` only; a GET on `_OPEN_BASE_URL` + `/v1/items` answers 200 and the upstream saw no `x-api-key`; the same GET with the placeholder in `x-api-key` is refused 403 `placeholder_misplaced`, the upstream having seen one request. At base: the last two legs fail |
| AC3 | fixture-verified | `secrets/minted-environment-clash-refused (FIX.5)`: `pl-clash` (`open` and `OPEN`) refused `config_invalid` at `["routes",1,"id"]`; a 128-character id (its name 153 characters) refused at `["routes",0,"id"]`; `secrets.placement.minted` names `pl-1` only; `pl-1`'s four names kept. At base: both mint |
| AC4 | fixture-verified | `secrets/minted-proxy-token-void-after-revoke (FIX.5)`: a Basic CONNECT with `HTTPS_PROXY`'s user information to `203.0.113.10:443` reads 403 `host_not_allowed` decided for `pl-1` as `["tunnel","host_not_allowed"]`, no consult (a counting decider) and no dial; after `revoke("pl-1", "settled", 1)` 407 `proxy_auth_required` and no new decision for the placement; re-placed, a new token, the revoked one still 407. At base: no `HTTPS_PROXY` |
| AC5 | fixture-verified | T97a's egress case, T97b's three cases and T97c.1's case on the product path, every predicate kept, 25/25 in the file; with the new source and the hand-over kept, T97a's case failed `env_name_conflict: the allowlist and the placement's credential environment both name HTTPS_PROXY` (`sandbox.ts:464`); the printed lines in M1's and M11's failing runs (§ Mutants) |
| AC6 | fixture-verified | "a box's minted route environment on real sandbox-exec (FIX.5 deliverable 3)": `/usr/bin/env` shows exactly `FIXTURE_ALLOWED` and the four minted names, the key `^heniochos-ph-[a-z2-7]{26}$`, both base URLs `http://<listener>/<token>/<route>`, `HTTPS_PROXY` `http://heniochos:<token>@<listener>`; T97c's census over the output, the argv and the records `secret-census: clean (0 found; kinds Env,Log,Ldg)`; `scan` finds neither the token nor the placeholder in `records`; the GET 200 `ok` with an empty `x-api-key` upstream; the POST 403 `{"error":"method_not_allowed"}` with one upstream connection; decided `preset:open` `route` 200 `permit`, then `route` 403 `deny`. At base: `env` prints `FIXTURE_ALLOWED` alone (M1's run) |
| AC7 | fixture-verified | the thirteen mutants below, each killed on its own check |
| AC8 | fixture-verified | the files above pass unchanged in the gate; fake credentials only; § Host safety |
| AC9 | fixture-verified | § Verification |
| AC10 | engineered | ADR-388 |
| AC11 | engineered | the LEDGER's CLOSED line and its line on FIX.4's watched finding; notes, no flip, on D-T97a-1, D-T97b-1, D-T97c.1-1 (the full stamp), D-T94n.8-1 and D-T60-2; D-FIX.5-1 opened; all in the close commit |
| universal | engineered | the gate green; each new behaviour with a test that fails without it; REQ-SEC-400 and REQ-SEC-428 stamped; ADR-388; BUILD_INDEX row `100a`; LEDGER advanced; dates from the clock; `ci: none-declared (locally-green)`; no living-record pin; protected records appended only |

## Mutants

Each source mutant was applied to `egress`'s `src` alone. `egress`'s `dist` was rebuilt (`tsc -p tsconfig.build.json`, exit 0, so the mutated module builds and loads), `test/secrets.test.ts` was run with a `-t` filter naming the mutant's cases (HOME a scratch root), the source was restored byte-exact (`cmp`) and `dist` rebuilt. M11 is case-side. None is committed.

| mutant | diff | failing check |
|---|---|---|
| M1, `env` back to `{}` | `env: env.value` → `env: {}` | AC1 "a networked placement's environment names its permitted routes' base URLs, …"; AC2 "a GET on the credential-less route's base URL answers 200, …"; AC4 "before revoke the proxy's token authenticates: …"; over the whole real file, T97a's egress case, T97b's direct and death cases and AC6 (below) |
| M2, the network gate removed | `networkMode(loaded) === "none"` → never true | AC1 "a placement whose policy permits and asks for nothing gets no environment" |
| M3, `permit` only | the gate also `{}` with no `permit` rule, and the route filter `permit` only | AC1 "an asked credential-less route gets its base URL, and the placement HTTPS_PROXY" |
| M4, the credential-less routes dropped | `(r.credential && ph === undefined)` → `(ph === undefined)` | AC1's names check; AC2's GET check |
| M5, an unbound slot-declaring route given a URL | `ph === undefined` → `ph === "unbound"` | AC1 "a slot-declaring route whose secret is unbound gets no name; …" |
| M6, the clash check removed | `Object.hasOwn(env, url) \|\| url.length > 128` → `url.length > 128` | AC3 "two routes whose names coincide are refused config_invalid at the second's id" |
| M7, the length check removed | → `Object.hasOwn(env, url)` | AC3 "a 128-character route id, whose name is 153 characters, is refused config_invalid at its id" |
| M8, the placement id as the proxy's user | `http://heniochos:` → `http://${placement.id}:` | AC1 "the values are the placeholder, each route's broker base URL, and the proxy …" |
| M9, `HTTPS_PROXY` on a Unix-socket listener | `: undefined` → `` : `http://heniochos:${token}@127.0.0.1:0` `` | AC1 "on a Unix-socket listener the same names but HTTPS_PROXY, …" |
| M10, the client keeps the token at `revoke` | `tokens.delete(placement);` removed (`client.ts`) | AC4 "a fresh load and mint gives HTTPS_PROXY a new token, and the revoked one still reads 407" |
| M10b, the broker keeps `byToken` at revoke | `byToken.delete(p.token);` removed (`broker.ts`) | AC4 "after revoke the token is a 407 proxy_auth_required, and no new decision names the placement" |
| M10c, the checks after the record commits | the environment built after `secrets.placement.minted` commits | AC3 "a refused mint records nothing: no secrets.placement.minted names either placement" |
| M11, case-side | AC6's expected `HENIOCHOS_ROUTE_PRESET_STUB_KEY` → `…_STUB_TOKEN` | AC6's names assertion, its message the env leg masked (below) |

**M1 over the whole real file** (2026-12-12T21:32Z, under the SIGABRT rules): 4 failed and 21 passed of 25, no signal death. T97a's egress case, T97b's direct case and T97b's death case each failed at their first route leg, each message curl's lines: `curl: (3) URL rejected: No host part in the URL`, `status 000`, `broker connect attempt 1 of 3: exit 3`. AC6 failed at its names, its message `FIXTURE_ALLOWED=1` alone. T97b's keystore case and T97c.1's case have no route leg and passed.

**The printed lines (AC5)**, M11's message, the box's environment with every capability masked:

```
FIXTURE_ALLOWED=1
HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL=http://127.0.0.1:60428/<token>/preset:stub
HENIOCHOS_ROUTE_PRESET_STUB_KEY=heniochos-ph-…
HENIOCHOS_ROUTE_PRESET_OPEN_BASE_URL=http://127.0.0.1:60428/<token>/preset:open
HTTPS_PROXY=http://<user>@127.0.0.1:60428
[exit code 0]
```

Neither M1's nor M11's log holds a placeholder, a 43-character token-shaped string, `KEY` or `TOOL_KEY` (each grepped).

## Host safety

- **No network beyond loopback:** `egress`'s fixture cases run the in-process broker over `channelPair` with `no-network.ts` first, as landed; AC4's CONNECT target is the address literal `203.0.113.10`, refused before any dial. No run reached a non-loopback address.
- **Real `/usr/bin/sandbox-exec`** ran only in `tooling/test/sdk-composed-containment.test.mjs`, through ADR-345's `real()`; each positive broker connect in `retried`'s form, each negative check one strict try, no wall-clock sleep.
- **Isolation:** per-test temporary roots; every test, mutant and gate run with `HOME` a scratch root; fake credentials only; no placeholder, route token or `Proxy-Authorization` value printed unmasked.
- **Processes:** only my own, each ended; no Docker, no account, no publication, no push.

## Deferrals

- **Opened (kind D, REC.2):** D-FIX.5-1, ADR-388's readings (1) to (14).
- **Noted, no flip** (the ledger lines' § 5 forms, the close's full stamp): D-T97a-1, D-T97b-1, D-T97c.1-1, D-T94n.8-1 and D-T60-2.
- **Closed:** none. The LEDGER's 2026-12-11 broker-route finding closes by its CLOSED line; FIX.4's watched finding on T97b's death case stays OPEN, with a line naming the conversion, the printed lines and the reuse check.

## Versions

`@heniochos/egress` moves from 0.6.1 to 0.6.2, a patch, and stays private. `pnpm api` moves only `api/package.api.json`'s version line; `api/index.api.json` is unchanged, and `pnpm semver` passes. `sdk`'s peer range `^0.6.0` holds 0.6.2, so by ADR-340 decision 11 it does not move, nor its `workspace:*` dev edge. No other package moves, and `pnpm-lock.yaml` is unmoved. No `@heniochos` package has been published.

## Verification

The final gate ran once, whole, on the final tree (committed unchanged as `aa509768`), 2026-12-12T21:41:13Z to 21:59:53Z, with no disk wait and no interruption. Before each command `pmset -g batt` read AC power and the last three Sleep, Wake or DarkWake lines of `pmset -g log` were unchanged (the last Sleep at 15:24:11 -0500, before the gate); no Sleep line fell inside any command's window. Disk stayed at 27 GiB free, swap at 3,979 of 5,120 MB.

| command | window | result | load (1 min) start, end |
|---|---|---|---|
| `TURBO_FORCE=true pnpm typecheck` | 21:41:13Z to 21:41:35Z | 50/50 | 2.70, 4.80 |
| `TURBO_FORCE=true pnpm test:matrix` | 21:41:43Z to 21:50:32Z | 51/51 on v24.22.2 (4 m 27.1 s) and v26.13.0 (4 m 20.0 s): tooling 741, `egress` 96, `sdk` 556 (1 skipped), `reference-agent` 202, `ledger` 217 on each | 4.68, 7.90 |
| `pnpm lv11` (CONF_TERMS by path, floor 50) | 21:50:52Z to 21:58:10Z | exit 1: 59/66 pass, 6 not-run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), as at the base. The one red is scope-104, `corpus-not-supplied`, expected; scope-107, plat-100, plat-410 and krn-224 pass. My copier's snapshots of every `.turbo` test log named no failure on either line | 8.48, 4.17 |
| `pnpm format:check` | 21:58:33Z to 21:58:45Z | exit 0 | 3.93, 3.86 |
| `TURBO_FORCE=true pnpm lint` | 21:58:47Z to 21:59:22Z | 51/51 | 3.71, 5.13 |
| `pnpm api` | 21:59:27Z to 21:59:37Z | 85 reports; only `egress`'s `package.api.json` version line moved | 4.88, 4.33 |
| `pnpm semver` | 21:59:39Z to 21:59:41Z | `pass (0 change(s) against HEAD)` | 4.33 |
| `pnpm registry:check`, `pnpm schemas:check` | 21:59:43Z to 21:59:53Z | no drift | 4.38, 3.93 |

`pnpm-lock.yaml` is unmoved. No signal death appeared, and no `SIGABRT` or `intern.c` line; 8 `TimeoutOverflowWarning` lines appeared on each line.

The watched times (v24, then v26):
- **`egress`'s suite:** 96/96, 4.0 and 4.8 s. `secrets.test.ts` 20/20, 1.8 and 2.4 s, no case over 300 ms; `kit.test.ts` 2/2, 3.3 and 4.1 s, its slowest case the egress kit's at 3,340 and 4,124 ms.
- **`sdk-composed-containment.test.mjs`:** 25/25, 45.7 and 44.4 s, no signal death:
  - AC6's case: 1,498 and 1,375 ms;
  - T97a's writes and egress cases: 1,532 and 1,520 ms; 2,051 and 1,670 ms;
  - T97b's keystore, direct and sidecar-death cases: 1,925 and 1,512 ms; 1,695 and 1,252 ms; 1,557 and 1,129 ms, curl's refused line present;
  - T97c.1's case: 5,965 and 5,303 ms;
  - the :932 case ("starts nothing for an oracle whose root lies outside the subject's workspace"): 896 and 1,071 ms;
  - the fence across two takeovers: 3,290 and 3,047 ms.
- **`sdk`'s suite:** 184.7 and 180.7 s. `composed-secret-use.test.ts`' first case 1,132 and 941 ms, within its 2 s decider bound.
- **`ledger`:** `append.test.ts:94` 5,485 and 5,027 ms.
- **krn-221:** 75.7 and 75.8 s (600 s bound).
- **The context kit's shards:** 6.1 and 6.0 s, 4.4 and 3.8 s, 3.4 and 3.6 s.
- **The composition census:** 10/10, 38.5 and 34.7 s, no entry added; its real-tree cases 9.0, 9.7 and 9.1 s (v24) and 8.7, 8.2 and 7.8 s (v26).
- **T97c.1's census:** 2/2, 4.9 and 5.1 s, `secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)`.
- **`sdk-composed-macos.test.mjs`:** 3/3.
- **The tooling suite:** 741/741, 188.5 and 187.8 s.
- **The package-reading tooling checks:** adoption-graph 25.4 and 25.1 s; package-rules 3.6 and 3.3 s; contracts-peers 40 and 46 ms; reference-agent-graph 2.0 and 2.0 s; engine-surfaces 217 and 144 ms; glossary 706 and 673 ms; licence 5.8 and 5.9 s; front-door 91 and 94 ms; api-report 29.8 and 28.2 s.

No revisit trigger fired. Both sweeps were clean on each staged commit. CI read `ci: none-declared (locally-green)`.

## Size

Hand-written lines, added plus removed by `git diff --numstat` against `04d35cb8`, never multiplied:

| deliverable | files | lines |
|---|---|---|
| 1, the environment, its docs and the version | `client.ts` 65, `README.md` 6, `package.json` 2 | 73 |
| 4, the fixture scenarios | `test/secret-cases.ts` 215, `test/kit.test.ts` 2 | 217 |
| 2, the real cases on the product path | `sdk-composed-containment.test.mjs`: 69 added, 53 removed (the hand-over and its import among them) | 122 |
| 3, the new real case | the same file, its `describe` and `openPreset` | 119 |
| **in all** | | **531** |

The checkpoint, after deliverables 1 and 4 with the version, read 271, under the stop at about 591, so the work went on. The whole is 531 against the 600 budget, read at up to about 1,050. Besides these: the package report (2 lines), ADR-388 (85) and its index row (1).

## Lint and format exceptions

None. No `eslint-disable` directive, `prettier-ignore` comment or `@ts-expect-error` was added, and no style configuration was touched.

## Known limits

- **A narrowing settings layer** can leave a networked placement's box with names it cannot use, its connect denied by the OS: `egress` sees only the loaded policy (D-FIX.5-1 reading (2)).
- **The names are generic,** never a tool's own; a tool that reads only its own variable needs a wrapper (reading (1)).
- **A Unix-socket listener gets no `HTTPS_PROXY`** (reading (3)), and a credential-less route's URL is in the environment only, never in `routes` (reading (4)).
- **FIX.4's watched finding on T97b's death case stays OPEN:** a recurrence now prints its masked lines and names a reused port; no predicate moved (review point 6 is the coordinator's).
- **No LV cell is claimed:** T102, T104, T115, T117 and T121 own the live legs.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
