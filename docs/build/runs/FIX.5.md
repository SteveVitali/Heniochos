# Run ledger: FIX.5, the minted route environment

- Harness: claude-code/claude-opus-5-5/xhigh
- Skills: ca89962 (agent-skills)
- Started: 2026-12-12T21:17:14Z (the clock at the branch's creation)
- Closed: 2026-12-12T22:01:50Z
- Spec: docs/tickets/100a_FIX.5__minted-route-environment.md (SHA256 662cfaa7…, matching the START's pin)
- Base: stevenvitali/heniochos-spec1-t99 at 04d35cb8f3bf30219eeec48c239f4199c38c2385 (FIX.5's insert on T99's close c738b996)
- Branch: stevenvitali/heniochos-spec1-fix-5; PR stacked (opened by the coordinator at landing)
- Config: implement-spec full (autonomous); committed build memory; START `_coordinator/2026-12-12-FIX.5-worker-start.txt` (SHA256 2ef7b2a8…), worker prompt a65c9a4f…, chain notes 72e12faf…; no subagents, so the self-review and gap analysis follow implement-spec's on-disk fallback: each re-reads the contract and the tree from disk.
- Pins re-hashed at start, all matching: the contract 662cfaa7…; spec 116c9cc4…; package-graph.csv 2213cb9f…; the drafter START fb545e94…; ruling 1 on the broker-route finding bd8e073e…; ruling 2 612f1bdd…; the diagnosis 10f1a968…; the drafter addition 73b66e1b…; review 1 a350ce76…; ruling 1 for FIX.5 1cb1d2a7…; the re-anchor START 0ce8dd47…; the ledger lines beb574d1…; the frozen chain notes 72e12faf….

## Status

- 2026-12-12T21:17:14Z: branch made from 04d35cb8, clean. Load 2.6 to 3.5, disk 27 GiB free, swap 3.98 of 5.12 GB in use, AC power.
- 2026-12-12T21:59:53Z: the final gate green (§ Evidence log). Change commit `aa509768`.
- 2026-12-12T22:01:50Z: closed: the LEDGER advanced (`nextTicket` T100, `lastCompleted` FIX.5, `chainTip` stevenvitali/heniochos-spec1-fix-5), its two OPEN FINDINGS lines and the PHASE LOG done line (1,797 bytes) appended; five DEFERRALS notes and D-FIX.5-1 (stamp 2026-12-12T22:01:40Z); the BUILD_INDEX row `100a`; `ci: none-declared (locally-green)`.

## Deferrals read

`grep -E '^\| D-' docs/tickets/DEFERRALS.md | grep -E 'FIX\.5([^0-9a-z]|$)' | grep -v '| DONE'` names one row, D-T99-5 (kind H, T99's moved measurements), which names FIX.5 only as the insert T99a and T99b follow; T99a or T99b flips it, so FIX.5 neither notes nor flips it. No OPEN row is FIX.5's.

The rows FIX.5's close notes (ledger lines § 5), each read in full with every note: D-T97a-1 (opened 2026-12-11), D-T97b-1 (opened 2026-12-11), D-T97c.1-1 (opened 2026-12-12T05:49:22Z, so its note takes the full stamp), D-T94n.8-1 (opened 2026-12-08, notes 2026-12-08), D-T60-2 (no date). The row opened at the close: D-FIX.5-1 (kind D, REC.2). Read only: D-T60-1, D-T94n.5b-1, D-T97c.1-2.

## Requirements

1. **The minted environment** (deliverable 1; ADR-388 decisions 1 to 3): in `mint`, after `entries` and before the minted record; only when `networkMode(loaded)` is `broker`; `HENIOCHOS_ROUTE_<N>_BASE_URL` for each permitted or asked route that is bound or declares no credential; `HENIOCHOS_ROUTE_<N>_KEY` for each bound route; `HTTPS_PROXY` = `http://heniochos:<token>@127.0.0.1:<port>` on a loopback listener only; `<N>` the id upper-cased, each other character `_`; `config_invalid` at `["routes", i, "id"]` on a clash or a name over 128 characters, nothing recorded or pushed; `mint`'s doc and the README bullet.
2. **The real cases on the product path** (deliverable 2): T97a's egress case, T97b's three cases and T97c.1's case drop the hand-over; the product names in the commands; `probe.route` keeps `T97C1_SIDECAR` only; `handOver` and the `exportCredential` import removed; docs say the route is the product's; every curl-leg assertion carries its masked lines as its message after a message-free key check; T97b's death case first asserts no `* Connected to` line on its through leg.
3. **One new real case** (deliverable 3; AC6), in its own `describe` after T97c.1's.
4. **Four fixture scenarios** (deliverable 4; AC1 to AC4) in `secret-cases.ts`, with `secretWorld`'s `start` option.
5. **The mutants** (deliverable 5; AC7): M1 to M11 with M10b and M10c, none committed.
6. **Versions and records** (deliverable 6): `egress` 0.6.2 with `kit.test.ts:36`; the LEDGER's two lines; five close notes; D-FIX.5-1; ADR-388.

## Acceptance criteria

AC1 to AC4 (fixture scenarios), AC5 (converted real cases), AC6 (new real case), AC7 (mutants), AC8 (no other landed assertion changes; secrets; host safety), AC9 (the gate), AC10 (ADR-388), AC11 (the records), and the universal phase-gate AC. Layers: AC1 to AC9 fixture-verified; AC10, AC11 and the universal AC engineered.

## Plan

- **Estimate** (raw, × 3.4, × 2.9; the removal counted once): the source (client.ts helper, call, `env`, doc; README; package.json) about 37 raw, 126 / 107; the fixture cases (four scenarios, `start`, a Basic CONNECT helper; kit.test.ts) about 135 raw, 459 / 392; the real cases written about 127 raw, 432 / 368, with the removal 29 as it stands. Total about 299 raw written plus 29 removed: about 1,046 at 3.4 and 896 at 2.9, under the read budget of about 1,050, so the work proceeds (START size check). The contract's figure is the same (328 raw, 1,045 / 896).
- **Order:** the source (deliverable 1) and the version; the fixture scenarios (deliverable 4); typecheck and `egress`'s suite; the checkpoint's measured count; then the real cases (deliverables 2 and 3); the mutants; the ADR and records; the final gate; the close.

## Test matrix

| AC | test | where |
|---|---|---|
| AC1 | `secrets/minted-environment-names-and-values (FIX.5)` | `packages/egress/test/secret-cases.ts` (run by `secrets.test.ts` and the egress kit) |
| AC2 | `secrets/minted-environment-credential-less-route (FIX.5)` | the same |
| AC3 | `secrets/minted-environment-clash-refused (FIX.5)` | the same |
| AC4 | `secrets/minted-proxy-token-void-after-revoke (FIX.5)` | the same |
| AC5 | T97a's egress case, T97b's three cases, T97c.1's case, converted | `tooling/test/sdk-composed-containment.test.mjs` |
| AC6 | the new `describe` after T97c.1's, one case | the same |
| AC7 | M1 to M11, M10b, M10c, each by a test-name filter; M1 once over the whole real file | run, not committed |

## Progress

- **Deliverable 1** (the source): `routeEnvironment` (module-level, not exported) in `packages/egress/src/client.ts`, called in `mint` after `entries` and before the minted record; `env: env.value`; `networkMode` imported from `./policy.js`; `mint`'s doc in `EgressBrokerHandle`; two sentences in the README's "Placeholders and injection" bullet; `egress` 0.6.2 and `kit.test.ts:36`.
- **Deliverable 4** (the fixture cases): `secretWorld` gains `start` (default `{}`); helpers `open`, `opened`, `mintAs`, `names`, `refusedAt`, `viaProxy` (a Basic CONNECT); four scenarios `secrets/minted-environment-names-and-values (FIX.5)`, `secrets/minted-environment-credential-less-route (FIX.5)`, `secrets/minted-environment-clash-refused (FIX.5)`, `secrets/minted-proxy-token-void-after-revoke (FIX.5)`. AC4 counts consults with a counting decider in the world's `client` seam (permit, as the world's stand-in answers).
- **The checkpoint** (2026-12-12T21:26Z, from the suite's and lint's log times): `egress` typecheck exit 0, its suite 96/96 (92 landed + 4), prettier and eslint clean on the changed files. Measured, added plus removed by `git diff --numstat`: `client.ts` 63, `README.md` 5, `package.json` 2, `secret-cases.ts` 199, `kit.test.ts` 2: **271**, under the stop at about 591, so the work goes on (no PLAN-CHECK).
- **AC5's evidence before the conversion** (21:26Z): with the new source built and the hand-over kept, T97a's egress case failed `env_name_conflict: the allowlist and the placement's credential environment both name HTTPS_PROXY` (`sandbox.ts:464`'s refusal), 1 failed, 1 passed (its write case).
- **Deliverables 2 and 3** (the real file): `handOver` and the `exportCredential` import removed; the commands read `$HENIOCHOS_ROUTE_PRESET_STUB_KEY` and `$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL`; `probe.route` keeps `T97C1_SIDECAR` only; the docs and `describe` comments name the product's route; `lines` (the masking helper) and `keyless` (the message-free key check); every curl-leg assertion carries `lines(leg)`; T97b's death case first asserts no `* Connected to` line on its through leg; AC6's `describe` with `openPreset` (`preset:open`, GET and HEAD, no slot), run 99. The whole file ran 25/25 at the first try (21:28Z, load 4.5).
- **AC2 and AC4 guards** (21:30Z): AC2's two requests answer status 0 when no base URL is named, and `viaProxy` answers `no proxy` for an unparsable proxy, so M1 fails their checks, not a throw. AC3's checks reordered (clash, long id, no record, control) so each mutant fails its named leg first.
- **Mutants** (21:31:20Z to 21:32:51Z; load 3.2 to 4.1; swap 3.98 of 5.12 GB): each applied to `src` alone, `dist` rebuilt (exit 0 each, so each mutated module builds and loads), the file run by a `-t` filter naming its cases, the source restored byte-exact (`cmp`) and `dist` rebuilt (exit 0). All killed on their own checks (§ Evidence log).
- **API and checks** (21:33Z): `pnpm api` wrote 85 reports, of which only `packages/egress/api/package.api.json` moved (its version line); `index.api.json` is unmoved, since its `EgressBrokerHandle` doc hash covers the interface's own doc and not `mint`'s member doc, so `pnpm semver` read `pass (0 change(s) against HEAD)`. `api-report.test.mjs` and `licence.test.mjs` 30/30; `pnpm lint:glossary` clean.
- **The comment reflow** (21:36Z): style.md's "Comments wrap at 100 too": every comment block FIX.5 added or changed rewrapped at 100, the landed text of `wrapped`'s doc and T97b's block kept (FIX.5's sentence added), T97c.1's block rewrapped whole; the README's landed bullet kept, its two new sentences wrapped at 100. Only string, template and regex literals pass 100, as Prettier leaves them. After it: `egress` typecheck and build exit 0, its suite 96/96, `pnpm api` unchanged, prettier and eslint clean.
- **ADR-388** written (21:38Z) and the index regenerated (`adr-index.sh docs/adr`, one row added); `pnpm lint:glossary` clean; `licence`, `api-report` and T97c.1's census (`secret-census-run.test.mjs`) 32/32.
- **Self-review** (on-disk fallback; no subagent): every changed file re-read from disk against the contract. No change: `routeEnvironment` uses the landed `routeBase` cast idiom (`mint`'s `credentialed` map does the same), its gate, filter, checks and order match deliverable 1, and `entries` names only bound routes; the AC6 case reads its first dispatch's credentials (`minted[0]`), the dispatch the `env` leg ran in, since each dispatch mints a new token. T97c.1's case has no curl leg, so it gains no message.

## Gap table

The contract re-read in full from disk at 21:39Z and the requirements and ACs rebuilt fresh; they match § Requirements and § Acceptance criteria above, with no drift. Every row below cites the tree.

| item | required layer | achieved layer | status | evidence |
|---|---|---|---|---|
| D1, the environment (gate, three forms, `<N>`, refusals, docs) | fixture-verified | fixture-verified | met | `packages/egress/src/client.ts` `routeEnvironment` and `mint`'s call; `mint`'s doc; README bullet; AC1 to AC4 |
| D2, the real cases on the product path | fixture-verified | fixture-verified | met | `tooling/test/sdk-composed-containment.test.mjs`: no `handOver`, no `exportCredential`, no `FIXTURE_ROUTE_*`; `lines`, `keyless`; the death case's reuse check; 25/25 on both lines |
| D3, the new real case | fixture-verified | fixture-verified | met | the `describe` "a box's minted route environment on real sandbox-exec (FIX.5 deliverable 3)"; 1,498 / 1,375 ms |
| D4, the fixture scenarios and `start` | fixture-verified | fixture-verified | met | `packages/egress/test/secret-cases.ts`, four `secrets/minted-…(FIX.5)` scenarios; `secretWorld`'s `start` |
| D5, the mutants | fixture-verified | fixture-verified | met | § Evidence log, thirteen kills on their own checks; M1 over the whole file |
| D6, versions and records | engineered | engineered | met | `egress` 0.6.2, `kit.test.ts:36`; ADR-388; the close commit's LEDGER, DEFERRALS and BUILD_INDEX lines |
| AC1 | fixture-verified | fixture-verified | met | `secrets/minted-environment-names-and-values (FIX.5)`; M1 to M5, M8, M9 |
| AC2 | fixture-verified | fixture-verified | met | `secrets/minted-environment-credential-less-route (FIX.5)`; M1, M4 |
| AC3 | fixture-verified | fixture-verified | met | `secrets/minted-environment-clash-refused (FIX.5)`; M6, M7, M10c |
| AC4 | fixture-verified | fixture-verified | met | `secrets/minted-proxy-token-void-after-revoke (FIX.5)`; M1, M10, M10b |
| AC5 | fixture-verified | fixture-verified | met | the converted cases, 25/25; the `env_name_conflict` evidence before the conversion; M1's and M11's printed lines |
| AC6 | fixture-verified | fixture-verified | met | the new case; M1, M11 |
| AC7 | fixture-verified | fixture-verified | met | thirteen mutants, each named with its failing check |
| AC8 | fixture-verified | fixture-verified | met | the listed files pass unchanged in the gate (egress 96/96, sdk 556 + 1 skipped, tools-mcp, tooling 741, the kits); fake credentials only; host safety held |
| AC9 | fixture-verified | fixture-verified | met | § Evidence log, the final gate |
| AC10 | engineered | engineered | met | `docs/adr/ADR-388-the-minted-route-environment.md`: items 1 to 7, the cited ADRs, the consumers, the no-publication sentence |
| AC11 | engineered | engineered | met | the close commit: the two LEDGER lines, five notes, D-FIX.5-1 |
| universal | engineered | engineered | met | gate green; each new behaviour killed by a mutant; ids stamped; ADR; BUILD_INDEX and LEDGER; dates from `date -u`; `ci: none-declared (locally-green)` |
| out of scope (no other package, no tool-native names, no `HTTP_PROXY`, `NO_PROXY` or CA, `routes` unchanged, `exportCredential` unchanged, no LV cell) | — | — | met | `git diff --stat` names `egress` and one tooling test only; `secrets.ts` unchanged |
| invariants (no new export or signature, literal imports, no dependency, lockfile unmoved, no check relaxed) | — | — | met | `index.api.json` unmoved; `pnpm semver` pass; `pnpm-lock.yaml` not in the diff; the spawn-time checks untouched |

Gaps found after the first implementation, and how each closed: (1) M1 threw in AC2's and AC4's legs instead of failing their checks, closed by the status-0 and `no proxy` answers (21:30Z); (2) AC3's no-record leg came before its long-id leg, so M7 (whose long id then mints and records) would first fail the no-record check, closed by the reorder (clash, long id, no record, control); (3) comments past 100 columns against style.md, closed by the reflow (21:36Z).

## Evidence log

- **Mutants** (each failing case's own check message, from `<scratch>/FIX.5/mut/`):
  - M1 (`env: {}`): AC1 "a networked placement's environment names its permitted routes' base URLs, the bound route's placeholder and HTTPS_PROXY"; AC2 "a GET on the credential-less route's base URL answers 200, and the upstream saw no x-api-key"; AC4 "before revoke the proxy's token authenticates: 403 host_not_allowed for pl-1, no consult and no dial". Once over the whole real file (21:32Z, `--reporter=verbose`): 4 failed, 21 passed of 25, no signal death. Failed (lines as at that run; the comment reflow after it moved them to :1385, :1537, :1606 and :1940): T97a's egress case (:1383, `allowed`), T97b's direct case (:1532, `allowed`), T97b's death case (:1601, `control`), each message curl's lines (`curl: (3) URL rejected: No host part in the URL`, `status 000`, `broker connect attempt 1 of 3: exit 3`); AC6 (:1934, the names, message `FIXTURE_ALLOWED=1` alone). T97b's keystore case and T97c.1's case have no route leg and passed. The log holds no placeholder, no 43-character token-shaped string and no key.
  - M2 (the gate always networked): AC1 "a placement whose policy permits and asks for nothing gets no environment".
  - M3 (permit only, in the gate and the route filter): AC1 "an asked credential-less route gets its base URL, and the placement HTTPS_PROXY".
  - M4 (credential-less routes dropped): AC1's names check and AC2's GET check.
  - M5 (an unbound slot-declaring route given a URL): AC1 "a slot-declaring route whose secret is unbound gets no name; …".
  - M6 (no clash check): AC3 "two routes whose names coincide are refused config_invalid at the second's id".
  - M7 (no length check): AC3 "a 128-character route id, whose name is 153 characters, is refused config_invalid at its id".
  - M8 (the placement id as the proxy's user): AC1 "the values are the placeholder, each route's broker base URL, and the proxy with the route token at the listener".
  - M9 (`HTTPS_PROXY` on a Unix-socket listener): AC1 "on a Unix-socket listener the same names but HTTPS_PROXY, each base URL routeBase's".
  - M10 (`client.ts` revoke keeps the token): AC4 "a fresh load and mint gives HTTPS_PROXY a new token, and the revoked one still reads 407".
  - M10b (`broker.ts` revoke keeps `byToken`): AC4 "after revoke the token is a 407 proxy_auth_required, and no new decision names the placement".
  - M10c (the environment built after the minted record commits): AC3 "a refused mint records nothing: no secrets.placement.minted names either placement".
  - M11 (case-side: AC6's expected `HENIOCHOS_ROUTE_PRESET_STUB_KEY` read `…_STUB_TOKEN`; the test file restored byte-exact after): AC6 failed at its names assertion (:1934 at that run, now :1940), its message the env leg's lines masked: `HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL=http://127.0.0.1:60428/<token>/preset:stub`, `HENIOCHOS_ROUTE_PRESET_STUB_KEY=heniochos-ph-…`, `HTTPS_PROXY=http://<user>@127.0.0.1:60428`; the diff shows names only. The log holds no placeholder, token-shaped string or key.

- **The final gate** (2026-12-12T21:41:13Z to 21:59:53Z), on the final tree before the change commit, once, whole, with no change between commands, no disk wait and no interruption. Before each command: `pmset -g batt` read AC power, and the last three Sleep, Wake or DarkWake lines of `pmset -g log` were the same each time (Sleep 15:24:11 -0500, DarkWake 15:25:16 -0500, Wake 15:25:19 -0500, all before the gate); no Sleep line fell inside any command's window. Disk 27 GiB free throughout; swap 3,979 of 5,120 MB throughout.

  | command | window | result | load (1 min) start, end |
  |---|---|---|---|
  | `TURBO_FORCE=true pnpm typecheck` | 21:41:13Z to 21:41:35Z | 50/50, exit 0 | 2.70, 4.80 |
  | `TURBO_FORCE=true pnpm test:matrix` | 21:41:43Z to 21:50:32Z | exit 0: 51/51 on v24.22.2 (4 m 27.1 s) and v26.13.0 (4 m 20.0 s); tooling 741, `egress` 96, `sdk` 556 (1 skipped), `reference-agent` 202, `ledger` 217 on each | 4.68, 7.90 |
  | `pnpm lv11` (CONF_TERMS by path, floor 50) | 21:50:52Z to 21:58:10Z | exit 1: 59/66 pass, 6 not-run (dx-150, plat-207, plat-211, plat-212, plat-220, krn-221), as at the base; the one red is scope-104, `corpus-not-supplied`, expected; scope-107, plat-100, plat-410 and krn-224 pass. The copier (every 3 s, every `.turbo/turbo-test*.log`, the root's tooling log among them) kept three snapshots of each; no line named a failure | 8.48, 4.17 |
  | `pnpm format:check` | 21:58:33Z to 21:58:45Z | exit 0 | 3.93, 3.86 |
  | `TURBO_FORCE=true pnpm lint` | 21:58:47Z to 21:59:22Z | 51/51, exit 0 | 3.71, 5.13 |
  | `pnpm api` | 21:59:27Z to 21:59:37Z | 85 reports; only `egress`'s `package.api.json` version line differs from the base | 4.88, 4.33 |
  | `pnpm semver` | 21:59:39Z to 21:59:41Z | `pass (0 change(s) against HEAD)` | 4.33 |
  | `pnpm registry:check`, `pnpm schemas:check` | 21:59:43Z to 21:59:53Z | no drift | 4.38, 3.93 |

  `pnpm-lock.yaml` unmoved. No signal death, and no `SIGABRT` or `intern.c` line on either line; 8 `TimeoutOverflowWarning` lines on each line. No revisit trigger fired (krn-221 75.8 s at most, against 600 s; the context kit's shards at most 6.1 s).
- **The watched times** (v24.22.2, then v26.13.0):
  - **`egress`'s suite:** 14 files, 96/96, 4.02 and 4.76 s. `secrets.test.ts` 20/20, 1,827 and 2,422 ms, no case over vitest's 300 ms report threshold; `kit.test.ts` 2/2, 3,341 and 4,127 ms, its slowest case the egress kit's (S2, S3, S4; S6 not-run) at 3,340 and 4,124 ms.
  - **`sdk-composed-containment.test.mjs`:** 25/25, 45.7 and 44.4 s, no signal death. AC6's case 1,498 and 1,375 ms. T97a's writes case 1,532 and 1,520 ms; its egress case 2,051 and 1,670 ms. T97b's keystore case 1,925 and 1,512 ms; its direct case 1,695 and 1,252 ms; its sidecar-death case 1,557 and 1,129 ms, curl's refused line present. T97c.1's case 5,965 and 5,303 ms. The :932 case ("starts nothing for an oracle whose root lies outside the subject's workspace") 896 and 1,071 ms; the fence across two takeovers 3,290 and 3,047 ms.
  - **`sdk`'s suite:** 146 files, 556 passed and 1 skipped, 184.7 and 180.7 s. `composed-secret-use.test.ts`' first case 1,132 and 941 ms (its file 7.1 and 7.1 s).
  - **`ledger`:** `append.test.ts:94` ("accepts a conforming draft of each stated kind under its owner, …") 5,485 and 5,027 ms; the file 5.7 and 5.2 s.
  - **krn-221:** the conformance-kits case 75.7 and 75.8 s (600 s bound).
  - **The context kit's shards:** 6.1 and 6.0 s, 4.4 and 3.8 s, 3.4 and 3.6 s.
  - **The composition census:** 10/10, 38.5 and 34.7 s, no entry added; its real-tree cases 9.0, 9.7 and 9.1 s (v24) and 8.7, 8.2 and 7.8 s (v26).
  - **T97c.1's census** (`secret-census-run.test.mjs`): 2/2, 4.9 and 5.1 s, its assertion `secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)` holding.
  - **`sdk-composed-macos.test.mjs`:** 3/3, 2.6 and 2.6 s.
  - **The tooling suite:** 94 files, 741/741 (the base's 740 and AC6), 188.5 and 187.8 s.
  - **The package-reading tooling checks:** adoption-graph 25.4 and 25.1 s; package-rules 3.6 and 3.3 s; contracts-peers 40 and 46 ms; reference-agent-graph 2.0 and 2.0 s; engine-surfaces 217 and 144 ms; glossary 706 and 673 ms; licence 5.8 and 5.9 s; front-door 91 and 94 ms; api-report 29.8 and 28.2 s.
  - **The other watched files:** `composed-tools.test.ts` 21.5 and 22.0 s; `standalone.test.mjs` 88.8 and 89.0 s; `composed-skills-direct.test.ts` 2.1 and 1.9 s.
- **Sweeps** on the staged change: `confidentiality: clean (50 terms, floor 50; pre-commit)`; `secrets: clean (pre-commit)`.
- **The change commit:** `aa509768` (`fix(egress): mint gives a networked placement its route environment (FIX.5, ADR-388)`), 9 files.
- **CI:** `ci: none-declared (locally-green)` (`ci-boundary.sh --no-wait`, record `docs/build/logs/ci-FIX.5.json`, gitignored).
- **The trace:** `build-trace.py record` is not run, as at every earlier ticket in this build: it reads the harness's session transcripts and task records, which the START keeps this run from reading.

## Evidence report

FIX.5 closes the LEDGER's 2026-12-11 broker-route finding in `egress` only. `mint` now gives a networked placement an environment of run capabilities (`HENIOCHOS_ROUTE_<N>_BASE_URL`, `HENIOCHOS_ROUTE_<N>_KEY`, `HTTPS_PROXY`), none to a placement with no network, and refuses a name clash or an overlong name `config_invalid` before anything is recorded or pushed (ADR-388).

- **AC1 to AC4** (fixture-verified): the four `secrets/minted-…(FIX.5)` scenarios, in `secrets.test.ts` and the egress kit, on both Node lines.
- **AC5 and AC6** (fixture-verified): T97a's, T97b's and T97c.1's real cases on the product path, the hand-over retired, every predicate kept, and the new case; 25/25 on both lines. Before the conversion, with the new source, the hand-over failed `env_name_conflict` on `HTTPS_PROXY`.
- **AC7** (fixture-verified): thirteen mutants, each killed on its own check; M1 also over the whole real file (4 of 25 failed, each printing its leg's lines); M11's message shows the box's environment masked.
- **AC8 and AC9** (fixture-verified): every other landed assertion passed unchanged in the final gate; the gate was green as above.
- **AC10** (engineered): ADR-388. **AC11** (engineered): the close commit's records.
- **Size:** 531 hand-written lines, added plus removed by `git diff --numstat` against `04d35cb8`, never multiplied: deliverable 1, 73 (`client.ts` 65, `README.md` 6, `package.json` 2); deliverable 4, 217 (`secret-cases.ts` 215, `kit.test.ts` 2); deliverable 2, 122 (69 added, 53 removed, the hand-over among them); deliverable 3, 119. The checkpoint read 271 (the stop at about 591). Against the 600 budget, read at up to about 1,050. Besides these: the package report (2), ADR-388 (85) and its index row (1).
- **Deviations:** none. **Not run:** no LV cell (the contract claims none); `build-trace.py` (above).
