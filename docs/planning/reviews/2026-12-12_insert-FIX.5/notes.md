# FIX.5 — drafter's notes

Drafted at ff77e98a (FIX.4's insert on T98a's close), read-only, one file at a time. Every file:line below is at ff77e98a, and stands unchanged at c738b996 (T99's close), where this draft is re-anchored (§ 10, with every change the re-anchor made in § 11). Harness: claude-code/claude-opus-5-5/xhigh. The coordinator's addition of 2026-12-12 (the printed curl lines and the death case's port reuse) is in § 3.3.

## 1. The census: every consumer of `mint`'s `PlacementCredentials`

`mint` (`packages/egress/src/client.ts:894–958`) answers the route token, `routes` (the bound routes only, each with its base URL and placeholder header) and `env: {}` (:954). The sandbox core (`packages/sandbox/src/sandbox.ts:451–496`) and the macOS backend (`src/macos/environment.ts:63–130`) build a box's environment from its allowlist and `credentials.env`. They refuse a name in both `env_name_conflict` (`sandbox.ts:464`, `environment.ts:98`), run the fingerprint and pattern checks over the values (`environment.ts:48–59`), and record the names (`credentialNames`, :126). Four sources read `credentials.env`: those two, `tools-mcp`'s `placementIssue` (`tools-mcp/src/client.ts:184`) and `testkit`'s `openJobChildren` (`testkit/src/children.ts:116–129`, its `credentialNames` at :172), whose `JobBroker` (:37–41) T100 binds to the sidecar. The fixture backend's crash record (`sandbox/src/inject.ts:66`) records its names.

### 1.1 The table

| consumer | mints? (anchor) | receives at ff77e98a | receives after FIX.5 |
|---|---|---|---|
| the composed tools: each `sandboxed-exec` built-in's command | at each dispatch, after its marker (`run-broker.ts:554–577`; `run-tools.ts:383–397`, :735–743; ADR-318 decision 5) | token and bound routes in the request; the box's environment is its allowlist only | the same, and, when the `exec` placement's compiled egress permits or asks (a bound preset, a `net.connect` or `net.fetch` grant), `HTTPS_PROXY`, each permitted or asked route's `_BASE_URL` and each bound route's `_KEY` in the box |
| a nested call | no (`run-tools.ts:737–743`, `nested`) | nothing: its `exec` is `inputs.placement`, never `credentialed` (:930), whatever :735's comment and ADR-318 :65 say | nothing (D-FIX.5-1 reading (10)) |
| a skill script (`skill.script`) | no (ADR-353; `run-tools.ts:741`) | nothing | nothing |
| the test command: the validator without `oracleFiles` (D-T94n.8-1 reading (1)) | at its dispatch (`composed-run.ts:1096–1118`) | as the tools | as the tools: its box is the `exec` placement's |
| the oracle's command (strong verification) | no (ADR-359; `composed-run.ts:1103–1105`) | nothing | nothing |
| an MCP stdio server | at its start, over its bound routes only (`run-broker.ts:586–628`; ADR-354) | token and bound routes; its environment is its configuration's `env` (`tools-mcp/src/client.ts:311–318`) | the same, and, when its bound policy permits or asks (a kept route, or a destination, every one of which `openPlacement` keeps: `run-broker.ts:604–609`), `HTTPS_PROXY`, and each kept route's `_BASE_URL` and `_KEY` (a credential-less route is never kept); a configuration `env` naming one of them is refused `env_name_conflict` (`client.ts:184–190`) |
| the model placement | at admission (`run-broker.ts`, `admit`) | `routes`, read by `brokeredHandle` | the same; its environment is built and never spawned (D-FIX.5-1 reading (6)) |
| the eval's verifier | no (`evals/test/verifier-cases.ts:202`: no credential names) | nothing | nothing |
| a standalone adopter (`connectBroker`, `startEgressBroker`; S4 §3.5 :418–424) | its own call | `env` `{}`, so S4's `...p.env` adds nothing | the names, so S4's story holds as written |
| `sdk`'s fixture MCP stub (`test/mcp-support.ts:133`) | its own world | spawned with the allowlist only | unchanged: it never reads `credentials.env` |
| a live job's children (`testkit`'s `openJobChildren`, T98) | through `JobBroker.hold` (`children.ts:37–41`), which T100 binds | no job is bound | once bound and the job's placement permits or asks: the names, merged after the allowlist; a plan's `childEnvNames` naming one is refused `env_name_conflict` (:116–129) |

### 1.2 Which runs are networked

- **authority's compile** gives a profile `net: broker` exactly when the placement's egress has a rule at `permit` or `ask` and a broker endpoint (`authority/src/compile.ts:200–210`). `egress`'s `networkMode` (`policy.ts:252–258`) is the same predicate, documented as "the network a placement's sandbox profile gets".
- **The composed default** binds no egress preset to the `exec` placement (`coding.ts:185` is an authority policy preset, not an egress one). The reference agent's runs, the contain-env case (`sdk-composed-containment.test.mjs:394`), NFT-5's runner (`sdk/test/nft5.ts`, no preset) and every `sdk` fixture world without `presets` are not networked, so their environment stays `{}`.
- **Networked at ff77e98a in the tests:** T97a's egress case, T97b's three cases and T97c.1's case on the real backend (each through `stubPreset`); T97c.1's census runs A and B (`secret-census-run.test.mjs:254–257`, :486–488); and the `sdk` broker cases (`composed-dispatch`, `composed-egress`, `broker-probes`, `composed-mcp-credential`). Each `sdk` fixture case reads credentials from the request, not from an environment.

### 1.3 The narrowing residual

A settings layer can narrow a placement's profile after compile (`sandbox/src/layers.ts:217`). `egress` sees only the loaded policy, so such a placement gets names it cannot use, and its connect is denied by the OS. The test command's requirement scope declares `network: "none"`, but that does not narrow the profile (`authority/src/enforce.ts:179` only asks that the backend can deny all). So the test command's box is the `exec` placement's, and the names work there.

## 2. The form

### 2.1 Option A, as drafted

- **Where:** `client.ts`'s `mint`, after `entries` (:903–913) and before the minted record (:914). The environment is not recorded: the record keeps its bindings only. It is not pushed: the broker needs only the placeholders.
- **The gate:** `networkMode(loaded) === "broker"`, else `{}`.
- **The variables:**
  - `HTTPS_PROXY` = `http://heniochos:<token>@127.0.0.1:<port>`, on a loopback listener only (`endpoint.kind === "loopback"`, :707–711, :723–724);
  - `HENIOCHOS_ROUTE_<N>_BASE_URL` = `routeBase(placement, route)`, for each loaded route at `permit` or `ask` that is in `entries` or declares no credential;
  - `HENIOCHOS_ROUTE_<N>_KEY` = the entry's placeholder, for each entry.
- **`<N>`:** the route id upper-cased, each character outside `[A-Z0-9]` written `_`. A route id matches `^[A-Za-z0-9][A-Za-z0-9._~:-]{0,127}$` (:726), so `<N>` is never empty and may start with a digit (the prefix keeps the name valid). Compiled preset routes are `preset:<id>` (`authority/src/compile.ts:293–296`): `preset:stub` → `PRESET_STUB`, `preset:npm-registry` → `PRESET_NPM_REGISTRY`.
- **The refusals:** two routes with one `<N>` (`open` and `OPEN`, `a.b` and `a_b`), or a name over 128 characters (16 + up to 128 + 9 = up to 153), are refused `config_invalid` (registered, `refusals.ts`) at `["routes", i, "id"]`, before the record and the push. Nothing is recorded, and the placement stays loaded with no mint, as a failed `mint` leaves it at ff77e98a.
- **Names checked against:**
  - S4 §3.5 (:385: "proxy URLs and placeholders only; names recorded") and §3.6.4 (:453: "an `*_API_URL` or `*_BASE_URL` variable");
  - the mode table (:651–652: route mode by base URL, tunnel mode by `HTTPS_PROXY`);
  - `exportCredential`'s landed form (`secrets.ts:478–505`: a `keyVariable` holding the placeholder and a `urlVariable` holding the base URL);
  - the landed fixture names: `FIXTURE_ROUTE_KEY` and `FIXTURE_ROUTE_BASE` (ADR-380), `STUB_API_KEY` and `STUB_API_URL` (`egress/test/secrets.test.ts:44`; `tools-mcp/test/isolation.test.ts`), `ANTHROPIC_BASE_URL`, `ANTHROPIC_API_KEY` and `HTTPS_PROXY` (`contracts/test/compute.test.ts:63`, :230).
  - No landed source or test names `HENIOCHOS_ROUTE_`, and only the containment file's hand-over and the contracts fixture name `HTTPS_PROXY`. So no landed allowlist meets the new names, apart from the hand-over FIX.5 removes.
- **Why `_BASE_URL`, not the diagnosis's `_URL`:** S4 §3.6.4 and `ANTHROPIC_BASE_URL` both say base URL, and the value is a base, not a full URL. **Why `_KEY`:** `exportCredential`'s and the fixtures' word for the placeholder's variable.
- **The clash rule is complete.** A `_KEY` ends `_KEY` and a `_BASE_URL` ends `_URL`, so one route's `_KEY` never equals another's `_BASE_URL`. `HTTPS_PROXY` lacks the prefix. So a clash needs two route ids with one `<N>`.

### 2.2 The proxy's user

The broker reads `Proxy-Authorization` as `Bearer <token>` or `Basic <b64>`, and takes the token after the first `:` of the decoded `user:password` (`broker.ts:717–730`). ADR-380's hand-over used the placement id as the user. A placement id may hold `:` (ID_PATTERN), and the token would then parse wrong. `heniochos` holds none. curl sends URL user information as `Basic` on CONNECT (T97a's probe 3 passed so).

### 2.3 The alternatives weighed

- **Option B, the `sdk`-side form.** `sdk` would build the environment from `routes` and the listener, with a configuration member naming the variables. It needs that member (an `sdk` request field, and possibly `contracts`, if the names are part of a typed config). It would leave `mint`'s `env` empty for every standalone adopter, against S4 §3.5's story. Its one gain is that `sdk` could see the narrowed profile (§ 1.3). Not taken: ruling 1, point 2.
- **Option C, `HTTPS_PROXY` alone.** A tunnel cannot inject a credential (S4 mode table :652) and cannot check a method or path. So LV-05's registry cell (GET and HEAD by route), a command's credentialed route and the route-mode ask stay unserved, and they would need a second insert. Not taken: ruling 1, point 2.
- **Tool-native names** (`npm_config_registry`, `ANTHROPIC_BASE_URL`, S4's launch envelope :467) need each preset to declare its variables, a `contracts` change to `egress-preset@1`. Left to D-FIX.5-1 reading (1).
- **`HTTP_PROXY` or `http_proxy`.** curl would then send the plain-HTTP base-URL requests in absolute form through the proxy, which the broker answers 407 (ADR-381, absolute-form). Not taken.
- **A credential-less route in `routes`.** It would change `routes`' meaning, which `brokeredHandle` and the landed MCP assertions read (`composed-mcp.test.ts:79`, `routes: {}`; `composed-credential-mode.test.ts:187`, the model's keys `[]`). Not taken; reading (4).
- **A base URL for a slot-declaring route with no bound binding** (custody lacks the secret, T94n.4's stand-in) would invite an unauthenticated request to a credentialed upstream. Not taken; reading (5).
- **The network-denied choice.** The candidates were nothing, or the names it cannot use. Nothing is chosen. A placement with no egress rule has no route to use, and S4 :339 allows run capabilities in the environment ("may appear"), not requires them. Nothing also keeps the contain-env case's exact allowlist (:394, `["FIXTURE_ALLOWED"]`), NFT-5's conditions and every default run unchanged. The names it cannot use remain only under a narrowing settings layer (§ 1.3). Review point 1.
- **A Unix-socket listener.** `HTTPS_PROXY` cannot name a socket, so it is omitted. `routeBase`'s `http://localhost/<token>/<route>` stays for a client that takes a socket option (S4 :651, "or a Unix socket path"). Reading (3).
- **Ask routes** get their URLs, since `decide` addresses them (`policy.ts:174`) and `networkMode` counts them. Review point 3.

### 2.4 No check relaxed, no fallback

- The spawn-time checks run over the new values unchanged. The values hold no secret, and a placeholder matches no credential pattern by design (ADR-212 decision 3).
- **The route token.** It is 43 base64url characters (`randomBytes(32)`), and it now sits in the values (the base URLs and `HTTPS_PROXY`). The chance that it spells a T3 pattern is about 1 in 750,000 per mint (1.34 × 10⁻⁶ summed over T3's patterns), for example `npm_` then 36 alphanumerics at one of a few offsets. The spawn then fails closed with `credential_pattern_in_environment`. T97a's hand-over carried the same token in its allowlist and passed every run. This is reading (8), and a stop clause if it is ever seen.
- `env_name_conflict` still refuses an allowlist or MCP `env` naming a minted name.
- The broker's gates are untouched: the route token's 407, the decider, the method and path checks, injection only at the slot, and revocation.

### 2.5 Contracts and spec

`placement-credentials@1` already types `env` (names `^[A-Za-z_][A-Za-z0-9_]{0,127}$`, values of at most 4,096 characters; `contracts/src/sources/compute.ts`). Every value fits: a base URL is at most about 200 characters. No `contracts` change and no spec change, so not DRAFT-BLOCKED. Spec rows read: REQ-SEC-400 (:2147), -108 (:2083), -105 (:2080), -113 (:2087), -102 (:2077), -424 (:2168), -428 (:2169), -443 (:2173) and -412 (:2158). Each allows or asks for this form, and REQ-SEC-412 forbids only a secret value by environment.

## 3. The real-backend cases

### 3.1 Converted (every `expect` predicate kept)

| case | line at ff77e98a | before | after |
|---|---|---|---|
| T97a's egress case | :1351 `viaRoute` | `-H "x-api-key: $FIXTURE_ROUTE_KEY" "$FIXTURE_ROUTE_BASE${STUB_PATH}"` | `$HENIOCHOS_ROUTE_PRESET_STUB_KEY` and `$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL` |
| T97a's egress case | :1382 | `route: handOver` | removed; `HTTPS_PROXY` is the product's |
| T97b | :1470 `routed` | the FIXTURE names | the product names |
| T97b | :1478 `egressOf.route` | `handOver` | removed |
| T97b's death case | :1560 `death` | the FIXTURE names | the product names |
| T97c.1 | :1689 `probe.route` | `{ ...handOver(credentials), T97C1_SIDECAR }` | `() => ({ T97C1_SIDECAR: … })` |
| the file | :1244–1275 | `exportCredential` import and `handOver` | removed |
| docs | :159–165, :1437–1440, :1471, :1618–1622 | the hand-over, test-only | the product's route |

- **Why the conversion is needed.** With FIX.5's source and the hand-over kept, each networked case's allowlist and `credentials.env` both name `HTTPS_PROXY`, and the spawn refuses `env_name_conflict` (`sandbox.ts:464`). That is AC5's evidence, and the hand-over is redundant besides.
- **What stays the same.** curl ignores `HTTPS_PROXY` for an `http://` URL, so the route legs and the direct legs (:1353–1362, :1560) go where they went before. The death case's `before` reads the port from `credentials.routes[STUB_ROUTE].baseUrl` (:1577), and `routes` is unchanged.
- **The proxy's user** changes from the placement id to `heniochos`. The broker ignores the user.
- **Messages.** Each curl-leg assertion gains its masked lines (§ 3.3).

### 3.2 Added: one case, one composed run (AC6)

- **Its options:** `egressOf(s)`, plus a second preset `open` with no credential slot, GET and HEAD at `STUB_PATH`, on a second `upstream()`, and `allow: { FIXTURE_ALLOWED: "1" }`.
- **Its commands:** `/usr/bin/env`; a GET on the open route, in `retried`'s form; a POST there, in `retried`'s form (the broker answers it; ADR-381 :74).
- **Its checks:**
  - the names exactly `FIXTURE_ALLOWED` plus the four minted ones;
  - the values' forms;
  - `censusOf` (:1634) over the output, the argv and the records, reading clean;
  - the GET 200 with no key at the second upstream;
  - the POST 403 `method_not_allowed`, the upstream seeing one connection.
- **Why one case:** the SIGABRT finding (LEDGER, 2026-12-12) recurs per real run, and one run covers both checks the START asks for. Review point 4.

### 3.3 The coordinator's addition: T97b's death case (:1555–1612)

**What FIX.4's gate run 1 saw.** The case failed on Node v26.13.0 only, at `expect(through).toContain(refused)`. It was not a timeout and not a signal death, and v24 passed. The message printed none of curl's lines.

**(a) Printed lines** (contract, deliverable 2 and AC5):
- **The message.** In every converted or added case, each assertion over a curl leg takes `expect(value, message)`, where the message is the leg's lines and the predicate is unchanged. The death case's legs are `control`, `through` and `direct`. T97a's are `allowed`, `denied` and `bypass`. T97b's direct case has `allowed` and `direct`. AC6 has the environment leg, the GET and the POST.
- **No secret first.** A message-free check runs before any assertion that prints: no leg holds `KEY` or `TOOL_KEY`. That is T97c.1's rule, "the census first, so no assertion prints an output before its leak check".
- **The mask.** The printed lines mask every placeholder (`heniochos-ph-[a-z2-7]{26}` → `heniochos-ph-…`), the route token (43 base64url characters in a path or user information → `<token>`) and any `Proxy-Authorization` value. A placeholder and a token are run capabilities, not secrets (S4 :339), but a log outlives the run, so none is printed. The death case's through leg (`-v`) prints the request line (`> POST /<token>/preset:stub/v1/echo`) and `> x-api-key: <placeholder>` only if it connects, which is the reuse case.
- **Shown working.** M11 (AC7) is a case-side mutant whose failure message the PR shows masked.

**(b) Can another listener take the dead broker's port?** Yes, in principle, and the case as written cannot tell.
- **The port is free from the kill.** The port is the sidecar's ephemeral loopback listener (`endpoint.kind === "loopback"`). `before` (:1572–1585) SIGKILLs the sidecar and waits for `kill(pid, 0)` to fail (`turnsUntil`, :1462). A listening socket leaves no `TIME_WAIT`, so the port is free from the kill.
- **Nothing holds it.** The command then spawns through `sandbox-exec`, `/bin/sh` and curl, and curl connects some milliseconds later. Nothing holds the port meanwhile.
- **Who could take it.**
  - Inside the case, nothing binds then. Its stub was bound before the run, and no broker restarts within the dispatch: a later `load` would be refused `egress_unavailable`.
  - Any other process that binds an ephemeral loopback port in that window may get the same number: another test file's sidecar or stub on a parallel worker under `pnpm test:matrix`, or any host process.
  - The run's profile admits that port number (REQ-SEC-102), so curl would connect.
- **Reuse can only fail the case, never pass it.**
  - The pass needs `* connect to 127.0.0.1 port <port> failed: Connection refused`, so a reused port gives no false pass.
  - A connected curl prints `* Connected to 127.0.0.1` and its request, so the printed lines will show a reuse.
  - The leg already refuses exit 7 alone and any host denial (`through.some((l) => l.includes(EPERM))` false).
- **The smallest change.** A first check on the through leg: no `* Connected to` line, with a message that names a reused port and prints the masked lines. A reuse then fails as itself, and every landed predicate stays.
- **Not proposed: holding the port.** The test could bind the port after the kill and before the command, but then curl would connect to the test's listener. The leg would then prove an answer from a test listener, not a refused connect at the dead broker. That is a weaker and different check.
- This is review point 5.

**The other readings, for the coordinator (review point 6; no change proposed).** Six lines with no refused line also fit two other causes:
1. **ADR-258's intermittent host denial.** The through leg is its command's first sandboxed loopback connect, which ADR-258 found intermittently denied, and it is one strict try by design. The lines would show `* Immediate connect fail for 127.0.0.1: Operation not permitted`, and the next assertion (no `EPERM`) fails it too.
2. **A refused connect worded otherwise than the landed line.** Under load a loopback connect's refusal may surface in curl's immediate form rather than its delayed one. That this happens is unverified here; the lines would show it.

Either needs a ruling before a predicate moves. The options would be a retry on the host denial only (ADR-258's form, the last attempt still needing the refused line), or a second accepted wording that names the same port. Neither accepts exit 7 alone.

## 4. The fixture cases and mutants

| scenario (AC) | world | checks | fails at ff77e98a |
|---|---|---|---|
| AC1, the environment | `secretWorld({ routes: [svc(), open], reply: 200 })`; a `pl-none` placement; an asked credential-less route; a world with custody lacking the secret; a Unix-socket world (`start`) | the exact names; the values (`ph`, `routes.svc.baseUrl`, `routeBase`, `HTTPS_PROXY`); no secret and `findCredentials` empty; `placement-credentials@1`; `{}` with no network; the asked route's URL; no `_SVC_` name when unbound; no `HTTPS_PROXY` on a socket | every leg but no-network |
| AC2, the credential-less route | AC1's | `routes` names `svc` only; GET 200 with no `x-api-key` upstream; the placeholder there 403 `placeholder_misplaced`, one request upstream | the first two legs |
| AC3, the clash | AC1's; `pl-clash` with `open` and `OPEN`; a 128-character id | `config_invalid` at `["routes", 1, "id"]` and `["routes", 0, "id"]`; no `secrets.placement.minted` for either; `pl-1` keeps its names | both mint |
| AC4, revoke | AC1's | a Basic CONNECT with `HTTPS_PROXY`'s user information to `203.0.113.10:443`: 403 `host_not_allowed` before (no consult), 407 `proxy_auth_required` after, with no new decision; re-placed, a new token, the old one still 407 | no `HTTPS_PROXY` |

- **Mutants (AC7):**
  - M1: `env` `{}`;
  - M2: the gate removed;
  - M3: `permit` only;
  - M4: the credential-less routes dropped;
  - M5: an unbound slot given a URL;
  - M6: the clash check removed;
  - M7: the length check removed;
  - M8: the placement id as the proxy's user;
  - M9: `HTTPS_PROXY` on a socket;
  - M10 and M10b: the token kept by the client (AC4's re-place leg), or by the broker (AC4's after-leg);
  - M10c: the clash and length checks run after `secrets.placement.minted` commits (AC3's no-record leg);
  - M11: a case-side mutant for the printed message.

  Thirteen in all. M1 also runs once against the real file.
- **The helper.** `support.ts`' `tunnel` (:351) and `secret-cases.ts`' `viaTunnel` (:262) send `Bearer` only, so AC4 adds a ten-line Basic CONNECT helper. It is the form curl sends from `HTTPS_PROXY`.
- **Where they run.** `secrets.test.ts` runs `SECRET_CASES`. The egress kit runs them by name (`kit.ts:131`, `kit.test.ts:61`), and its subject version (`kit.test.ts:36`) moves to 0.6.2.

## 5. The consumers' statements made outdated, and how each is recorded

| statement | where | recorded |
|---|---|---|
| "`mint`'s `env` is empty … No `exportCredential` request is made … This is for REC.2." | ADR-318 decision 5, :81 | ADR-388; REC.2's note (ledger lines § 4.8); D-FIX.5-1 |
| the test-only hand-over; "The gap stays the LEDGER's finding for T104"; "T104 owns the finding"; the revisit trigger "A C0 command gains its route without a test-side hand-off" | ADR-380 decision 2 (:30–34), Context (:20), Consequences (:69), trigger (:85) | ADR-388 (the trigger met); the LEDGER's CLOSED line (ledger lines § 6.2) |
| "with ADR-380's options and its route hand-over" | ADR-381 :74 | ADR-388; D-T97b-1's close note |
| "T97a's route hand-over (test-only)" | ADR-383 :12, :54 | ADR-388; D-T97c.1-1's close note |
| the hand-off rows and "A composed command has no route of its own at C0" | `docs/build/runs/T97a.md:55`, :65, :111; `docs/build/pr/T97a.md:19`, :28, :164 | D-T97a-1's close note citing ADR-388 (records of their time, never edited) |
| "with T97a's `handOver`"; "the route hand-off's fix" out of scope | `docs/build/runs/T97c.1.md:191`, :203; `docs/build/pr/T97c.1.md:20`, :53 | D-T97c.1-1's close note |
| the OPEN FINDING of 2026-12-11 | LEDGER `OPEN FINDINGS` | its CLOSED line at FIX.5's close (ledger lines § 6.2) |
| "FIX.5, which converts this case to the product path, makes its failure print curl's lines" | FIX.4's 2026-12-12 watched line, LEDGER `OPEN FINDINGS` | a watched line at FIX.5's close, the finding kept OPEN (ledger lines § 6.1) |
| "A cell that needs a command's own egress waits on the coordinator's ruling on that finding" | T104's note of 2026-12-11 (:98); T102's of 2026-12-11 (:77) | their notes at the insert (§ 4.4, § 4.5) |
| "a validator without `oracleFiles` is minted" (now with names) | D-T94n.8-1 reading (1) | its close note (§ 5.4) |
| INJ-07o through `exportCredential` | D-T60-2 | its close note (§ 5.5); T117's note |
| the chain notes' T97a, T97b and T97c.1 entries, and FIX.4's ("FIX.5 converts that case") | chain notes | the coordinator's |

No `DEFERRALS.md` row is opened for the finding. D-FIX.5-1 (kind D, REC.2) holds FIX.5's own readings.

## 6. Versions

- `egress` 0.6.1 → 0.6.2 (`package.json`; `api/package.api.json:4`). No export's signature moves: `mint`'s type, `PlacementCredentials` and `networkMode` (already exported, `index.api.json`, "networkMode") are as landed. Only `EgressBrokerHandle`'s doc moves, which `tooling/api/semver.mjs:184–185` sizes as a patch (`doc-changed`).
- `sdk` depends on `egress` at `^0.6.0` (`packages/sdk/package.json:41`) and `workspace:*` (:64); 0.6.2 is inside, so by ADR-340 decision 11 no range moves and the lockfile stays. No other package depends on `egress`.
- At c738b996 (T99's close) `sdk` is 0.17.5 (FIX.4's patch) and `testkit` 0.12.0 (T99's minor); `egress` is still 0.6.1 and `sdk`'s range on it still `^0.6.0` (:41), its dev edge `workspace:*` (:64).
- FIX.5 shares no file with FIX.4 or T99: FIX.4 is `sdk` only, T99 `testkit` only, FIX.5 `egress` and one tooling test.

## 7. Size by file

Re-priced at the re-anchor, after review 1's fixes (about 9 raw, its figure: AC4's re-place leg, about 4 in `secret-cases.ts`; AC6's `ENV` and its records scan, about 5 in the real file). The measured rates beside the prices are those the re-anchor's START names, by the class each fits: FIX.4's 1.5 (a fix insert's whole) and T99's 3.1 (overall) for the source; case-heavy work at 2.0 to 2.5 for the fixture cases; T97b's 2.2 and T97c.1's 2.5 for the real-backend cases.

| file | raw | at 3.4 | at 2.9 | measured class (chosen rate) |
|---|---|---|---|---|
| `egress/src/client.ts` | 36 | 122 | 104 | source, 1.5 to 3.1: 54 to 112 (1.5: 54) |
| `egress/README.md` | 3 | 10 | 9 | 5 to 9 (5) |
| `egress/package.json` | 1 | 3 | 3 | 2 to 3 (2) |
| **source** | **40** | **136** | **116** | **about 60 to 124 (60)** |
| `egress/test/secret-cases.ts` | 132 | 449 | 383 | fixture, 2.0 to 2.5: 264 to 330 (2.5: 330) |
| `egress/test/kit.test.ts` | 1 | 3 | 3 | 2 to 3 (3) |
| **fixture cases** | **133** | **452** | **386** | **about 266 to 333 (333)** |
| `tooling/test/sdk-composed-containment.test.mjs`, written | 126 | 428 | 365 | real, 2.2 to 2.5: 277 to 315 (2.5: 315) |
| the same, `handOver` removed (counted once) | 29 | 29 | 29 | 29 |
| **real cases** | **155** | **457** | **394** | **about 306 to 344 (344)** |
| **FIX.5** | **328** | **1,045** | **896** | **about 632 to 801 (737)** |

- **The budget.** It is 600 changed lines, read at up to 1.75 times (about 1,050). FIX.5 at 3.4 times is about 1,045, which leaves about 5; at 2.9 times about 896.
- **The highest fitting reading,** T99's 3.1 over the whole (with the removal as it stands), is about 956 (299 × 3.1 + 29). FIX.4's 1.5 over the whole gives about 478. No fitting rate passes the read budget, so no cut is planned beyond the named one.
- **The checkpoint.** It comes after the source and the fixture cases: about 173 raw, 588 at 3.4 times and 502 at 2.9 times (about 393 at the chosen rates, about 536 at T99's 3.1). The worker states the measured figure there (ruling 1 for FIX.5, point 4).
- **The stop-past figure.** About 591 (1,050 × 588 / 1,045), which catches a rate above about 3.4 times (591 / 173 ≈ 3.42). The margin is thin: a checkpoint read more than about 3 lines over the 3.4-times price stops the work with PLAN-CHECK.
- **The named cut.** AC6's credential-less legs, about 26 raw (88 at 3.4 times), unchanged by review 1 (its `ENV` and records scan sit in AC6's first leg).
- **The addition's cost.** The coordinator's addition added about 30 raw to the real file (the masking helper, the leak checks, the messages and the reuse check).

## 8. The PHASE LOG line

It is 1,812 bytes as written (ledger lines § 3.2), measured with Python over the line's UTF-8, with the base `c738b99`, the chain tip `stevenvitali/heniochos-spec1-t99` and `1 round` filled. Filled with the date `2026-12-12` it is 1,816 bytes, under 2,048; with `2 rounds` it would be 1,817. The Plan extensions line is 4,256 bytes filled (that section has no per-line budget; FIX.4's is of the same order).

## 9. The validator (at the re-anchor)

The run: `check-build-memory.sh`, once, in the foreground, in tree mode, on a fresh `git archive` of c738b996b59db04afbf3f9044eb1b0319db1a8e8 under the scratch directory. It ran with `TMPDIR` and a `mktemp` shim first on `PATH`, both there, and `--json` into the scratch directory.

What was placed, each once (checked after placing):
- the chain row `100a` directly after T99's `100` and before T100's `101`;
- the contract, `docs/tickets/100a_FIX.5__minted-route-environment.md`;
- the Plan extensions line at the section's end, after FIX.4's;
- the CURRENT STATE edit: `nextTicket: FIX.5`, `updatedAt: 2026-12-12T21:05:05Z`;
- the PHASE LOG line directly after T99's `done` line;
- the seven amendment notes (T100, T101, T102, T104, T115, T117 and REC.2), each at its contract's end.

No `DEFERRALS.md` row changes at the insert. The placeholders were filled from one `date -u` stamp, 2026-12-12T21:05:05Z: the full stamp in the Plan extensions line, its `line of` references and `updatedAt`; the date alone in the PHASE LOG line, the `Amended` openings and `<DAY>`.

The result:
- 0 violations and 134 warnings, exit 0.
- Against `BUILD/tools/accepted-warnings.txt` (132 lines; SHA256 07acc797f7798a3b9d1d8ef163b94e0602cd272121fa645764c6babc1f891677), all 132 are present, and only these two are not accepted:
  - `~ reqindex: ticket 100a_FIX.5__minted-route-environment.md stamps REQ-SEC-400 but the manifest index assigns it to 'T60'`
  - `~ reqindex: ticket 100a_FIX.5__minted-route-environment.md stamps REQ-SEC-428 but the manifest index assigns it to 'T60'`
- No `nextTicket` line: FIX.5 (100a) is the lowest unlanded row. No other warning or violation.

These two are FIX.5's own (ledger lines § 7). The copy was deleted after the run, and its removal checked with `test ! -e`.

## 10. The re-anchor (at T99's close, c738b996)

Read at c738b996 in the forms the re-anchor's START allows (`git show`, `ls-tree`, `git diff ff77e98a c738b996 --stat` and per-path diffs), with `-c gc.auto=0`.
- **What FIX.4 and T99 moved.** The diff's 27 files are FIX.4's `sdk` `src/defaults/composed-engine.ts`, `src/defaults/run-disclosure.ts`, `package.json`, `api/package.api.json` and `test/engine-disclosure.test.ts`; T99's `testkit` `src/nft.ts`, `src/index.ts`, `src/conformance.ts`, `package.json`, `README.md`, `api/` reports and four tests, and `docs/build/reports/T99-nft-macos.json`; and the records (ADR-386, ADR-387, the ADR index, BUILD_INDEX, LEDGER, DEFERRALS, both runs and PR bodies). No `egress`, `sandbox`, `tools-mcp`, `authority`, `contracts`, `evals` or `tooling` file moved, nor `testkit`'s `src/children.ts`, an `sdk` file FIX.5 cites (`run-broker.ts`, `run-tools.ts`, `composed-run.ts`, `coding.ts` or any test but `engine-disclosure.test.ts`), the spec, `docs/design/`, `docs/contributing/`, the manifest, any ticket contract, T97a's or T97c.1's records, or the lockfile. A diff restricted to those paths lists only `engine-disclosure.test.ts`, which FIX.5 does not cite. So every file:line FIX.5 cites stands unchanged.
- **The versions.** `egress` 0.6.1 with `contracts` `^0.35.0` (its `package.json:3`, :33); `sdk` 0.17.5 with `egress` at `^0.6.0` (:41) and `workspace:*` (:64), the same lines; `testkit` 0.12.0, its `package.json` moving only its version line.
- **The records.** ADR-387 is T99's and the last ADR, so FIX.5 takes ADR-388. BUILD_INDEX's T99 row holds seq `100`, and no row holds `100a`. The LEDGER's CURRENT STATE reads `nextTicket: T100`, `lastCompleted: T99`, `chainTip: stevenvitali/heniochos-spec1-t99`; its PHASE LOG ends with T99's `done` line; its OPEN FINDINGS end with FIX.4's 2026-12-12 watched line on T97b's death case, which names FIX.5. DEFERRALS gained D-FIX.4-2 and D-T99-1 to D-T99-5, and flipped D-T97c.1-3; none of FIX.5's noted rows moved. Of them, D-T97c.1-1 alone holds 2026-12-12.
- **T99's records and FIX.5.** No D-T99 row names the broker route or `HTTPS_PROXY`. D-T99-5 moves NFT-1, NFT-6's past-cap cases, NFT-3 and NFT-4 to T99a and T99b after FIX.5, "so that each insert measures the product with FIX.5's environment in place". T99's ADR-387 judges NFT-5 on the composed handle path from T97a's record (decision 7), whose runner (`packages/sdk/test/nft5.ts`) binds no egress rule, so FIX.5 moves none of its figures; no line of FIX.5 needs to move for it.

### 10.1 Where FIX.4 and T99 as built differ from what FIX.5 assumed

1. **FIX.4's file list.** The contract said FIX.4 also changed "a comment in `src/defaults/engine-content.ts`". As built it did not: the diff lists no `engine-content.ts`. FIX.5 never anchored it. The base paragraph now names FIX.4's files as built (a record change).
2. **FIX.4's watched finding.** FIX.4's close added an OPEN FINDINGS line (2026-12-12) that names FIX.5. The re-anchor's START (item 4) asks FIX.5's close to append a line after it, so deliverable 6 and AC11 gain that line (ledger lines § 6.1). That changes an AC, so it is marked substantive (§ 11), which calls one fresh review.
3. **The mutant count.** Review 1's replacement 24 added M10c, so AC7 lists thirteen mutants, while the chain row and notes § 4 still read twelve. Both now read thirteen (a record correction; AC7 is unchanged).
4. **The place.** By ruling 2 on the finding, FIX.5 is row 100a after T99, not 99a after FIX.4; T99's note is moot, and T99a and T99b, not yet in the manifest, take a coordinator's note (ledger lines § 8).

## 11. Every change the re-anchor made

Against rev-1 (`BUILD/inserts/FIX.5/rev-1/`, frozen), by file and rev-2 line. Each is an anchor, a name, a record or a substantive change, by the re-anchor START's item 7.

**The contract** (`100a_FIX.5__minted-route-environment.md`, 392 lines):

| # | lines | change | kind |
|---|---|---|---|
| 1 | the file | renamed from `099a_FIX.5__…` to `100a_FIX.5__…` | name |
| 2 | :3 | Sequence: 100a | name |
| 3 | :6 | Depends on: T99 (FIX.4 dropped, since it has landed) | name |
| 4 | :7 | the Run line's path | name |
| 5 | :15 | the row (100a, after T99, before T100), T99's inserts after it, and ruling 2 | name |
| 6 | :15 (its last sentence), :119, :236 | the close appends a line on FIX.4's 2026-12-12 watched finding (deliverable 6 and AC11; ledger lines § 6.1), by the re-anchor START's item 4 | **substantive** |
| 7 | :17–19 | the base: T99 landed on FIX.4's close; FIX.4's and T99's files as built; `sdk` 0.17.5, `testkit` 0.12.0 | anchor |
| 8 | :21, :67, :352 | "read at ff77e98a, unchanged at c738b996"; the worker starts on T99's close | anchor |
| 9 | :37–42 | ruling 2; the addition by path and SHA256; review 1; ruling 1 for FIX.5; the re-anchor's START | record |
| 10 | :93–94 | the LEDGER's FIX.4 watched line; the chain notes frozen at c738b996 | record |
| 11 | :98, :121, :224, :238, :246–247, :288–290, :306, :318 | ADR-388 for ADR-387 | name |
| 12 | :235 | AC11's CLOSED line cited at ledger lines § 6.2 | record |
| 13 | :301 | NFT-5 and T99's report: unaffected, T99a and T99b after FIX.5 | record |
| 14 | :305 | `sdk` 0.17.5 and `testkit` 0.12.0 | record |
| 15 | :322–328 | Ruled: ruling 2 and ruling 1 for FIX.5 added; the review points settled as drafted | record |
| 16 | :357 | the hint's gate figures from FIX.4 and T99 | record |
| 17 | :362–391 | the size re-priced (328 raw; 1,045 and 896; the measured rates; checkpoint 588, stop past 591); the checkpoint's place and the named cut unchanged | record |
| 18 | :392 | "Why this is an insert": ruling 2's place and deadline | name |

**The ledger lines** (`ledger-lines.md`, 168 lines):

| # | lines | change | kind |
|---|---|---|---|
| 19 | :1–18 | the header: `<base>`, `<chainTip>` and `<rounds>` filled; `<DAY>`; the rulings with their SHA256; the review record; the date rule naming D-T97c.1-1 | record |
| 20 | :20–23 | § 1: row 100a after T99's 100, the file name, ruling 2, ADR-388 | name |
| 21 | :23 | "thirteen mutants" (twelve before; AC7 lists M10c since review 1) | record |
| 22 | :26–29 | § 2: the place, the file name, ruling 2, ADR-388, "The next ticket in the manifest is T100" | name |
| 23 | :29 | § 2: the size, the addition by path, ruling 1 for FIX.5, the review path, re-anchored at T99's close, T99a and T99b by ruling 1 for T99, the close's watched line | record |
| 24 | :34–41 | § 3.1: the edit at T99's close (`nextTicket` T100 → FIX.5) | record |
| 25 | :43–46 | § 3.2: the place, the base `c738b99`, the chain tip, ADR-388 | name |
| 26 | :43–46 | § 3.2: the size, `1 round`, the close's watched line, the byte count | record |
| 27 | :51–53 | § 4.1: T99's note dropped as moot; its T99a and T99b form moved to § 8 | record |
| 28 | :58, :64, :70, :76, :82, :88, :94 | § 4.2 to § 4.8: row 100a after T99, the file name, "the fix" for "the run-time insert", rulings 1 and 2, ADR-388 | name |
| 29 | :99, :113 | § 5: the date rule, D-T97c.1-1's full stamp | record |
| 30 | :104, :110, :116, :122, :128, :134 | § 5: ADR-388 | name |
| 31 | :137–143 | § 6.1: the watched line itself (the text change 6 places) | record |
| 32 | :145–149 | § 6.2: the CLOSED line's ADR-388 | name |
| 33 | :151–153 | § 6.3: the BUILD_INDEX seq `100a` | record |
| 34 | :155–160 | § 7: the file name in the accepted-warning lines | name |
| 35 | :162–168 | § 8: FIX.4's chain entry, the T99a and T99b note, T101's START, the round count | record |

**These notes** (`notes.md`):

| # | lines | change | kind |
|---|---|---|---|
| 36 | :3 | the re-anchor named | record |
| 37 | :166, :169 | M10c listed; thirteen mutants | record |
| 38 | :177–181 | ADR-388 for ADR-387 | name |
| 39 | :178, :183–184, :188 | the ledger-lines references; FIX.4's watched finding; FIX.4's chain entry | record |
| 40 | :196–197 | the versions at c738b996; no file shared with FIX.4 or T99 | record |
| 41 | :199–222 | § 7, the size re-priced | record |
| 42 | :224–226 | § 8, the PHASE LOG line's bytes | record |
| 43 | :228–249 | § 9, the validator at c738b996 | record |
| 44 | :251–264 | § 10 and § 10.1, the re-anchor and the differences | record |
| 45 | § 11 | this list | record |

**The count:** 45 changes: 2 anchor, 15 name, 27 record and 1 substantive (row 6). Row 6 changes an AC (AC11) and a deliverable, so by the re-anchor START it calls one fresh review. Rows 23, 26, 31 and 39 carry its text into the records and count as records.
