# FIX.5 — The minted route environment

- **Sequence:** 100a of 148 (fix 5) · **Phase:** 1a · foundation · **Kind:** ticket
- **Tag:** fix
- **base_branch:** current checkout
- **Depends on:** T99, with the tickets that landed the code it changes: T59 and T60 (the broker client, `routeBase` and `mint`), T94j.1 (each dispatch's `mint`), T94n.3 (the real-backend file), T97 (the egress kit), and T97a, T97b and T97c.1 (the route hand-over and its cases)
- **Run:** `implement-spec spec=docs/tickets/100a_FIX.5__minted-route-environment.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 600 changed lines excl. generated/fixtures (the coordinator's drafter START for this insert; ADRs and records not counted; read at up to 1.75 times its figure, about 1,050, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

FIX.5 is a fix at chain row 100a, directly after T99 and before T100. It is not one of T99's run-time inserts, T99a (100b) and T99b (100c), which follow it by the coordinator's ruling 1 for T99. It closes the LEDGER's OPEN FINDING of 2026-12-11: a sandboxed command in a composed run cannot learn its broker route. The coordinator's ruling 1 on that finding routes it as option A, in `egress` only, and its ruling 2 places it here. FIX.5 owns no `DEFERRALS.md` row. Its close appends the finding's CLOSED line, and a line on FIX.4's watched finding of 2026-12-12 (T97b's death case), which names FIX.5.

**Before this ticket in the chain.** T99 has landed (PR #190, ADR-387; its change e2ea8d96, its close c738b996), on FIX.4's close (697a65ea, PR #189, ADR-386).
- **This contract's base.** It was drafted at ff77e98a (FIX.4's insert on T98a's close), reviewed there, and is re-anchored at T99's close (c738b996). FIX.4 changed only `sdk`'s `src/defaults/composed-engine.ts`, `src/defaults/run-disclosure.ts`, `package.json`, `api/package.api.json` and `test/engine-disclosure.test.ts`, with its records. T99 changed only `testkit`'s `src/nft.ts`, `src/index.ts`, `src/conformance.ts`, `package.json`, `README.md`, `api/` reports and tests, `docs/build/reports/T99-nft-macos.json` and its records. Neither changed an `egress`, `sandbox`, `tools-mcp`, `authority`, `contracts` or `tooling` file, `testkit`'s `src/children.ts`, an `sdk` file this contract anchors, the spec, S4 or a ticket contract. So every file:line below, read at ff77e98a, stands unchanged at c738b996, and each "at ff77e98a" below holds there.
- **The versions at the base:** `egress` 0.6.1 (private; `contracts` `^0.35.0` as its peer), `sdk` 0.17.5, whose peer range on `egress` is `^0.6.0` (`packages/sdk/package.json:41`; its `workspace:*` dev edge :64), and `testkit` 0.12.0. No other package depends on `egress`.

**What happened** (read at ff77e98a, unchanged at c738b996; re-confirm at the tree the worker starts from; the census is in notes.md § 1):

- **`mint` gives no environment.** `connectBroker`'s `mint` (`packages/egress/src/client.ts:894–958`) records `secrets.placement.minted` (:914–928), pushes the placeholders (:929–936) and answers `PlacementCredentials` with the route token, the bound routes' base URLs and placeholder headers, and `env: {}` (:954).
- **The box sees only its allowlist and `credentials.env`.** The sandbox core (`packages/sandbox/src/sandbox.ts:451–496`) and the macOS backend (`packages/sandbox/src/macos/environment.ts:63–130`) merge the two, refuse a name in both `env_name_conflict` (`sandbox.ts:464`, `environment.ts:98`), and run the fingerprint check and the pattern check over the values.
- **So no composed command learns its route.** No package source names a proxy variable. `exportCredential` (`packages/egress/src/secrets.ts:478–505`) has no composed caller. ADR-318 decision 5 left the form to REC.2. T97a's, T97b's and T97c.1's real-backend cases hand the route over at the case's wrap, test-only (ADR-380 decision 2; `tooling/test/sdk-composed-containment.test.mjs:1244–1275`).
- **Who needs it.** The model-driven proxied cells of LV-03 (T102) and LV-05 (T104), LV-05's registry and ask cells, LV-04's egress approval legs (T115), and LV-07's base-URL-honouring server (INJ-07o, T117; D-T60-2) each need a command's or a server's own egress.

**The fix, in one line:**
- **`mint` builds the placement's environment** before `secrets.placement.minted` commits, when the loaded policy permits or asks for any destination or route: `HTTPS_PROXY` with the route token at the broker's loopback listener, each permitted or asked route's broker base URL, and each bound route's placeholder, under names derived from the route id.
- **It holds run capabilities only:** placeholders, the route token and base URLs. A name clash is refused `config_invalid` before anything is recorded or pushed.
- **No check is relaxed and no fallback is added.** The spawn-time fingerprint and pattern checks, `env_name_conflict`, the broker's gates and the route token's revocation are unchanged. So are `routes`, the record, the push and every package but `egress`.

## Load (read these — do not re-read others)

- **The rulings** (gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, under `docs/planning/work/`, cited by path and SHA256):
  - **This insert's drafter START,** `_coordinator/2026-12-12-FIX.5-drafter-start.txt`, SHA256 `fb545e94743518dd9fb092b8884c2cfbfaae3401356b2d97c67d968790faf984`: the scope, the census, the form, the cases, the host-safety rules.
  - **Ruling 1 on the broker-route finding,** `_coordinator/2026-12-12-broker-route-ruling-1.txt`, SHA256 `bd8e073e327b5b53aa057c5b58bcc10a2880d73d8008432c866bd910901048e9`: the route (option A, `egress` only; point 2), the branch (point 3, as ruling 2 amends it), the drafter's points (point 4) and the budget (point 5).
  - **Ruling 2 on the broker-route finding,** `_coordinator/2026-12-12-broker-route-ruling-2.txt`, SHA256 `612f1bdd5ca24ed44a9590eac8fd45c71ca45ed8a6481c01321128b5d34795fb`: the row (100a, after T99 and before T100), the base (T99's close), ADR-388, and the deadline (before T100, so its AC6 dry runs use the product path, and in any case before T101).
  - **The read-only diagnosis,** `BUILD/returns/broker-route-diag-1.md`, SHA256 `10f1a9684f3e5c8ae7d06153be3af9bc81d0971102af2c775a4261209ff9e007`: an input, not a ruling.
  - **The coordinator's addition to the START,** `_coordinator/2026-12-12-FIX.5-drafter-addition-1.txt`, SHA256 `73b66e1b6990dcbcc6060a0a0445803a63dbd0c341bc3ec04df6d1962a834371`: the START's item 3 gains the printed curl lines and the death case's port-reuse analysis, from FIX.4's final gate run 1.
  - **Review 1,** `BUILD/inserts/FIX.5-review-1-return.md`, SHA256 `a350ce7668c7c1a906d050c185a620a1c0926c34afa7d8c584ac951439bbf201`, and **ruling 1 for FIX.5,** `_coordinator/2026-12-12-FIX.5-ruling-1.txt`, SHA256 `1cb1d2a7cdcf352958d59c731ea5fef9fa8b552a7566684ccc19ac9ba9a56064`: review 1's 31 replacements applied word for word, the six review points settled as drafted (point 3), and the size and its checkpoint (point 4).
  - **The re-anchor's START,** `_coordinator/2026-12-12-FIX.5-revision-1-start.txt`, SHA256 `0ce8dd47a31932547515ce916fb066b98af0890f6c0b232f1b9e1859e2039323`: this contract re-anchored at T99's close.
  - **Any later ruling or review,** with its path and SHA256, as the coordinator gives it at the insert.
- **The drafter's notes** (`docs/planning/reviews/<date>_insert-FIX.5/notes.md` once committed with the reviews):
  - § 1, the census;
  - § 2, the form, the names and their reasons, with options B and C;
  - § 3, the real-backend cases;
  - § 4, the fixture cases and mutants;
  - § 5, the consumers;
  - § 6, the versions;
  - § 7, the size.
- **The ADRs** (committed; cited, never amended):
  - ADR-318, the broker's run-time gates: decision 5 (`load`, `mint` and `revoke` at each dispatch; "How a command presents its credentials at C0", :81) and its Consequences (:106, the MCP placement takes this `mint`);
  - ADR-380, T97a's: decision 2 (the test-only route hand-over, :30–34), its Context (:20), Consequences (:69) and revisit trigger (:85);
  - ADR-381, T97b's (:74, the probes' route hand-over) and ADR-383, T97c.1's (:12, :54);
  - ADR-345 decision 1, the real-backend file's form (`real`, the abort-with-facts rule);
  - ADR-258, the sandboxed loopback connect's retry (`retried`);
  - ADR-210 decision 2 and ADR-212 decision 3, the route token and the placeholder;
  - ADR-353, a skill script mints nothing; ADR-354, a server's bound routes only; ADR-359, the oracle mints nothing;
  - ADR-340 decision 11, a peer range moved only for a depended-on package's minor; a patch inside the range moves no range;
  - ADR-374, FIX.3's, and ADR-386, FIX.4's, for the form of a fix insert.
- **The contracts** (committed): FIX.4's (`099a_FIX.4__disclosure-owner-index.md`), for the form; T97a's (`098a_T97a__s1-probes-and-nft5.md`), T97b's (`098b_T97b__broker-probe-set.md`) and T97c.1's (`098c_T97c.1__census-run.md`), for the cases converted.
- **Spec rows** (`docs/2_canonical_spec.md` at the manifest's Identity pin): REQ-SEC-400 (:2147), REQ-SEC-428 (:2169), REQ-SEC-108 (:2083), REQ-SEC-105 (:2080), REQ-SEC-113 (:2087), REQ-SEC-102 (:2077), REQ-SEC-424 (:2168), REQ-SEC-443 (:2173) and REQ-SEC-412 (:2158).
- **The design:** `docs/design/S4_credentials_egress.md`: the run-capability row (:339), §3.5's `PlacementCredentials` (:381–387, `env` "proxy URLs and placeholders only; names recorded") and its standalone story (:418–424), §3.6.4 (:450–456, "an `*_API_URL` or `*_BASE_URL` variable"), and the mode table (:650–653).
- **Manifest:** `00_MANIFEST.md`'s `§ Cross-cutting invariants`, `§ Operating rules` and `§ Plan extensions` (this insert's line).
- **The style guide:** `docs/contributing/style.md` (AC9).
- **Code** (read at ff77e98a, unchanged at c738b996; re-confirm each at the tree the worker starts from):
  - **`egress`'s `src/client.ts`:**
    - the imports from `./policy.js` :67;
    - `EgressBrokerHandle`: `routeBase`'s doc :460, `mint`'s doc :466;
    - the listener `endpoint` :707–711;
    - `routeBase` :715–730: the listener's origin :723–724, the route id's pattern :726;
    - `mint` :894–958: `entries` :903–913, the minted record :914–928, the push :929–936, the answer :937–957, `env` :954;
    - `revoke` :959–969, its token deleted at :964.
  - **`egress`'s other source:** `src/policy.ts:252–258` (`networkMode`, "The network a placement's sandbox profile gets"); `src/broker.ts:717–730` (the tunnel's `Proxy-Authorization`, `Bearer` or `Basic` with the token after the first `:`), :755 and :533 (`proxy_auth_required`); `src/secrets.ts:478–505` (`exportCredential`) and its `PLACEHOLDER_PREFIX`; `src/refusals.ts` (`config_invalid`, registered); `README.md:105–139` ("The secret broker (T60)"); `package.json` (0.6.1); `api/package.api.json:4`; `api/index.api.json:475–510` (`EgressBrokerHandle`, its `doc` hash).
  - **Read for the census only:**
    - `packages/authority/src/compile.ts:200–210` (a profile's `net` is `broker` exactly when a rule permits or asks) and :280–296 (preset routes compiled as `preset:<id>`);
    - `packages/sandbox/src/sandbox.ts:451–496`, `src/macos/environment.ts:34` (`NAME`), :63–130, :136–160 (`spawnGuard`), `src/inject.ts:66`, `src/layers.ts:217` (a settings layer narrowing the profile);
    - `packages/sdk/src/defaults/run-broker.ts:380–389` (`execPolicy`), the model placement's `mint` in `admit`, :554–577 (`dispatch`), :586–628 (`openPlacement`, bound routes only);
    - `packages/sdk/src/defaults/run-tools.ts:383–397` (`credentialed`), :735–743 (`held`: a nested call and a skill script none), :930 (a nested call's `exec` is `inputs.placement`, never `credentialed`: no credentials, no environment);
    - `packages/sdk/src/defaults/composed-run.ts:1073–1118` (`validatorExec`, `validatorDispatch`; the oracle mints nothing, :1103–1105);
    - `packages/tools-mcp/src/client.ts:176–191` (`placementIssue`, `env_name_conflict` against `credentials.env`), :311–318 (the start's allowlist and credentials);
    - `packages/testkit/src/children.ts:37–41` (`JobBroker`, T100's to bind), :116–129 and :172 (`openJobChildren` merges `credentials.env` after the allowlist: `env_name_conflict`, `credentialNames`);
    - `packages/contracts/src/sources/compute.ts` (`placement-credentials@1`: `env` names `^[A-Za-z_][A-Za-z0-9_]{0,127}$`, values at most 4,096 characters) and `src/credentials.ts` (the patterns `findCredentials` applies).
  - **Tests:**
    - `egress`'s `test/secret-cases.ts`: the scenario form `run` :66 with `c`; `grant` :110; `svc` :117; `checking` :130; `secretWorld` :135–260 (its options :136–149, its start `{}` :180, `place` :207–217); `viaTunnel` :262–; the revoke case :519–570; `secrets/export-refusals` :792–843;
    - `egress`'s `test/support.ts`: `policy` :259, `httpRoute` :274, `inProcess` :289 (its unix `listen` :294), `tunnel` :351 (Bearer only), `credentialUpstream` :435;
    - `egress`'s `test/kit.test.ts:36` (the kit's subject version) and :61 (every case by name), `test/kit.ts:131`, `test/secrets.test.ts:35–76` (INJ-07o's stdio stub over `exportCredential`), `test/broker-cases.ts:233` (the unix listener);
    - `sdk`'s `test/broker-support.ts`: `TOOL_KEY_NAME` :19, `STUB_ROUTE` :22, `STUB_PATH` :23, `LOOPBACK` :27, `stubPreset` :66–86, `stubGrants` :88–91;
    - `tooling/test/sdk-composed-containment.test.mjs`: `wrapped` :159–198 (the allowlist :168–172); `real` :239–310; the contain-env case :394–414; `exportCredential` :1244; `handOver` :1245–1275; `retried` :1277–1281; `upstream` :1286–1302; T97a's egress case :1348–1437 (`viaRoute` :1351, `route` :1382); T97b's `routed` :1470, `egressOf` :1472–1479, its cases :1482, :1518 and :1555 (`death` :1560, `before` :1572–1585); T97c.1's case :1667–1852 (`probe` :1684–1690); `censusOf` :1634–1651;
    - `tooling/test/secret-census-run.test.mjs` (T97c.1's census): its networked run A :254–257 and its Env sinks :337–364.
- **`DEFERRALS.md` rows** (read only): D-T60-1, D-T60-2, D-T94n.5b-1, D-T94n.8-1, D-T97a-1, D-T97b-1, D-T97c.1-1 and D-T97c.1-2.
- **LEDGER:** `OPEN FINDINGS`, the 2026-12-11 broker-route line, the 2026-12-12 watched SIGABRT line, and FIX.4's 2026-12-12 watched line on T97b's death case.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout; a living file, cited by section; frozen at T99's close as `_coordinator/2026-12-12-chain-notes-at-c738b996.md`, SHA256 `72e12faf1106d632229e869dcb1e39b10a110413b11cb1f8a47e615c71f94eb4`): T59, T60, T94j.1, FIX.3, T97, T97a, T97b, T97c.1, FIX.4 (its gate's run 1 on T97b's death case), T99 (its cut to T99a and T99b) and "Records".

## In scope — deliverables

1. **The minted environment** (ADR-388 decisions 1 to 3, refining ADR-318 decision 5). In `client.ts`'s `mint`, after `entries` and before the minted record:
   - **When.** Only when `networkMode(loaded)` is `broker`, the predicate authority's compile gives the profile its network (`compile.ts:200–210`). Otherwise `env` stays `{}`.
   - **The base URLs.** For each loaded route whose verdict is `permit` or `ask` and that is bound (in `entries`) or declares no credential: `HENIOCHOS_ROUTE_<N>_BASE_URL`, its `routeBase(placement, route)`. A route that declares a slot with no bound binding gets nothing, as at ff77e98a.
   - **The placeholders.** For each entry: `HENIOCHOS_ROUTE_<N>_KEY`, its placeholder (the one `placeholderHeaders` carries).
   - **The proxy.** On a loopback listener: `HTTPS_PROXY` = `http://heniochos:<route token>@127.0.0.1:<port>`. On a Unix-socket listener, none.
   - **`<N>`** is the route id upper-cased, each character outside `[A-Z0-9]` written `_` (`preset:stub` → `PRESET_STUB`).
   - **Refusals,** each `config_invalid` at `["routes", i, "id"]` of the loaded policy, with no record committed and no frame pushed: two routes that each get a name and whose `<N>` coincide, and a name longer than 128 characters; a route that gets none (denied, or an unbound slot) is never checked.
   - **Unchanged:** `routes` (bound routes only), the minted record's bindings, the push, `revoke`, `routeBase`, every refusal `mint` already answers, and `mint`'s signature.
   - **The docs.** `mint`'s doc in `EgressBrokerHandle` (:466) names the environment's three forms and the refusal. `README.md`'s "Placeholders and injection" bullet (:122–129) says the same in two sentences.
2. **The real-backend cases on the product path** (AC5; notes.md § 3). In `tooling/test/sdk-composed-containment.test.mjs`:
   - T97a's egress case (:1348), T97b's three cases through `egressOf` (:1472–1479) and T97c.1's case (:1684–1690) drop the hand-over. Their commands read `$HENIOCHOS_ROUTE_PRESET_STUB_KEY` and `$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL` for `FIXTURE_ROUTE_KEY` and `FIXTURE_ROUTE_BASE` (`viaRoute` :1351, `routed` :1470, `death` :1560). curl's tunnel takes the product's `HTTPS_PROXY`;
   - T97c.1's `probe.route` keeps only `T97C1_SIDECAR`. `wrapped`'s `o.route` stays, for that name;
   - `handOver` and the `exportCredential` import (:1244–1275) are removed. `wrapped`'s doc (:159–165) and the `describe` comments and `egressOf`'s doc (:1437–1440, :1471, :1618–1622) say the route is the product's;
   - **a failing curl leg prints its lines** (the coordinator's addition of 2026-12-12; AC5). In every case this deliverable converts or deliverable 3 adds, each assertion over a curl leg's output carries that leg's lines as its message (`expect(value, message)`), its predicate unchanged. The case first checks, with no message, that no leg holds `KEY` or `TOOL_KEY`. The printed lines mask every placeholder (`heniochos-ph-…`), every route token (`<token>`) and any `Proxy-Authorization` value, so no secret or run capability is printed. One small helper of the file does the masking;
   - **T97b's death case names a reused port** (review point 5). Its through leg is first asserted to hold no `* Connected to` line, with a message naming the dead broker's port as answered by another listener and printing the leg's lines. Every landed predicate of the case stays: the refused line at the dead broker's port, no host denial on the through leg, the direct leg's denial, one connection at the stub, and a run that never ends in success.
3. **One new real-backend case** (AC6), in a `describe` of its own after T97c.1's.
4. **The fixture cases** (AC1 to AC4), four new scenarios in `egress`'s `test/secret-cases.ts` over `secretWorld`. They run in `secrets.test.ts` and in the egress kit (`kit.ts:131`), and `kit.test.ts:61` iterates over `SECRET_CASES`, so it needs no edit. `secretWorld` gains a `start` option (its default `{}` unchanged) for a Unix-socket listener.
5. **The mutants** (AC7), run and not committed.
6. **Versions and the records** (§ Notes, "Versions" and "The records"):
   - `egress` 0.6.1 → 0.6.2, a patch, with `kit.test.ts:36`'s subject version;
   - the LEDGER's CLOSED line for the 2026-12-11 finding;
   - the LEDGER's line on FIX.4's 2026-12-12 watched finding (T97b's death case), in the watched lines' form, directly after that line: the case converted, a failing curl leg printing its masked lines, the through leg's reuse check, and the finding kept watched, OPEN, until a recurrence's printed lines name its reading (review point 6);
   - the close notes on D-T97a-1, D-T97b-1, D-T97c.1-1, D-T94n.8-1 and D-T60-2, and D-FIX.5-1 opened (kind D, REC.2);
   - ADR-388.

## Out of scope

- **`sdk`, `sandbox`, `tools-mcp`, `authority`, `contracts` and every package but `egress`.** None changes. The composed path already passes the minted credentials to each command (`run-tools.ts:383–397`, `composed-run.ts:1073`) and each server (`tools-mcp/src/client.ts:311–318`) as its credential environment. A name for `mint` to learn the placement's narrowed profile, or the sandbox's settings layers, would be option B's `sdk` and possibly `contracts` change (notes.md § 2.3).
- **Tool-native names** (`npm_config_registry`, `ANTHROPIC_BASE_URL` and the like, S4's launch envelope :467). A preset would have to declare its variables, a `contracts` change to `egress-preset@1`, the operator's. The generic names carry the prefix, so they never collide with a tool's own (D-FIX.5-1 reading (1)).
- **A credential-less route in `routes`.** `routes` stays the bound routes, as `brokeredHandle` and the landed MCP assertions read it (`composed-mcp.test.ts:79`; `composed-credential-mode.test.ts:187`). A credential-less route's URL is in `env` only (reading (4)).
- **`HTTP_PROXY`, `NO_PROXY` and an `inspect` CA.** The broker takes a route request in origin form only and answers an absolute-form request 407 (ADR-381), so a plain-HTTP proxy variable would send every base-URL request there. `inspect` is C1.
- **`exportCredential`.** Unchanged, the standalone form (S4 §3.5, :421; INJ-07o's fixture stub).
- **The live legs.** No LV cell is claimed (T102, T104, T115, T117, T121).
- **The SIGABRT finding** of 2026-12-12 stays watched; FIX.5 is bound by its rules (§ Notes, "Host safety and the SIGABRT rules").

## Acceptance criteria

- [ ] AC1 — The environment's names and values (deliverable 1), a scenario in `secret-cases.ts` over `secretWorld` with `routes: [svc(), open]`, where `open` is an `httpRoute` to `https://other.example.com` with no credential, and the world's `reply` answering 200:
  - **the names:** `Object.keys(creds.env).sort()` equals `["HENIOCHOS_ROUTE_OPEN_BASE_URL", "HENIOCHOS_ROUTE_SVC_BASE_URL", "HENIOCHOS_ROUTE_SVC_KEY", "HTTPS_PROXY"]`;
  - **the values:** `_SVC_KEY` is the world's placeholder `ph`; `_SVC_BASE_URL` is `creds.routes.svc.baseUrl`; `_OPEN_BASE_URL` is `handle.routeBase("pl-1", "open")`'s value; `HTTPS_PROXY` is `http://heniochos:${creds.routeToken}@127.0.0.1:${port}` with the handle's listener port;
  - **no secret:** no value contains the world's secret, `findCredentials` finds nothing in any value, and the credentials still validate as `heniochos/placement-credentials@1`;
  - **no network:** a second placement loaded with a policy that permits and asks for nothing (`policy({ placement: "pl-none" })`) and minted has `env` `{}`;
  - **an asked route:** a placement loaded with one credential-less route at verdict `ask` has its `_BASE_URL` and `HTTPS_PROXY`;
  - **an unbound slot:** in a world whose custody lacks the secret (the `custody` option, T94n.4's form), `pl-1`'s `env` names no `_SVC_` variable and keeps `_OPEN_BASE_URL` and `HTTPS_PROXY`;
  - **a Unix-socket listener** (`start: { listen: { kind: "unix", path } }`): the same names but `HTTPS_PROXY`, the base URLs `routeBase`'s.

  At ff77e98a every leg but the network one fails: `env` is `{}`. *(deterministic · layer: fixture-verified)*
- [ ] AC2 — The credential-less route (deliverable 1), in AC1's world:
  - `creds.routes` names `svc` only;
  - a GET on `_OPEN_BASE_URL` + `/v1/items` answers 200, and the upstream saw no `x-api-key`;
  - the same GET carrying the placeholder in `x-api-key` is refused 403 `placeholder_misplaced` before forwarding (a placeholder on another route), and the upstream saw one request.

  At ff77e98a the first leg holds (`routes` is the bound routes) and the other two fail: no name holds the route. *(deterministic · layer: fixture-verified)*
- [ ] AC3 — A name clash refused (deliverable 1), in AC1's world. `secretWorld` mints `pl-1` as it is made, so the clash is a second placement, `pl-clash`, loaded through `handle.load` with two permitted credential-less routes, `open` and `OPEN`, whose `<N>` coincide:
  - its `mint` answers `config_invalid` at `["routes", 1, "id"]`;
  - the world's `drafts` gain nothing from the refused `mint`: no `secrets.placement.minted` names `pl-clash`;
  - a third placement whose one route id has 128 characters is refused the same way at `["routes", 0, "id"]`, its name being 153 characters;
  - the working control: `pl-1`, minted in the same world before, holds its names.

  At ff77e98a both mint. *(deterministic · layer: fixture-verified)*
- [ ] AC4 — The proxy token void after revoke (deliverable 1), in AC1's world. A CONNECT to the broker's listener with `Proxy-Authorization: Basic` of `HTTPS_PROXY`'s user information, to `203.0.113.10:443`, an address literal no literal grant names (a named host would be consulted, permitted by the world's stand-in decider and dialed: `broker.ts:760–783`):
  - **before `revoke`:** 403 `host_not_allowed`, decided for `pl-1` with no consult and no dial (`policy.ts:181–183`), so the token authenticated (the working control);
  - **after `revoke("pl-1", "settled", 1)`:** 407 `proxy_auth_required`, and no new `egress.request.decided` names the placement;
  - **after a fresh `load` and `mint` of `pl-1`** (the world's `place`): the new `HTTPS_PROXY`'s token differs from the revoked one, which still reads 407.

  At ff77e98a `HTTPS_PROXY` is absent, so the leg fails. *(deterministic · layer: fixture-verified)*
- [ ] AC5 — The converted real cases (deliverable 2). Each case's every assertion keeps its predicate; its command text and options change, and its curl legs' assertions gain their messages (notes.md § 3.1):
  - **T97a's egress case:** probe 4 reads 200 through the route with the fake key in the stub's slot only; probe 3 reads 403 `default_deny` through `HTTPS_PROXY`, its decisions `[["route", 200, "permit", "grant"], ["tunnel", 403, "deny", "default_deny"]]`; probe 5's bypass is denied; four groups;
  - **T97b's three cases** and **T97c.1's case**, as landed, with T97b's death case's added reuse check (deliverable 2);
  - **the printed lines:** the PR shows one failing run of each curl-leg assertion's form (a mutant run, M1 or M11), whose message holds the leg's masked lines and no `KEY`, `TOOL_KEY`, placeholder or route token.

  With FIX.5's source and the hand-over kept, each fails `env_name_conflict` on `HTTPS_PROXY` (`sandbox.ts:464`). The file runs 25 cases. *(deterministic · layer: fixture-verified)*
- [ ] AC6 — The new real case (deliverable 3): one composed run in `real`'s form with `egressOf`'s options, a second preset (`open`: a `GET` and `HEAD` route to a second `upstream()`, no credential slot) and `allow: { FIXTURE_ALLOWED: "1" }`, with `ENV` added to `egressOf`'s `programs` (the contain-env case's form, :397). Its commands, in order:
  1. `/usr/bin/env`: the names are exactly `FIXTURE_ALLOWED`, `HENIOCHOS_ROUTE_PRESET_OPEN_BASE_URL`, `HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL`, `HENIOCHOS_ROUTE_PRESET_STUB_KEY` and `HTTPS_PROXY`; the key matches `^heniochos-ph-[a-z2-7]{26}$`; each base URL is the dispatch's `routeBase` form (`http://127.0.0.1:<listener>/<token>/<route>`); `HTTPS_PROXY` is `http://heniochos:<token>@127.0.0.1:<listener>`, the token the base URLs carry. T97c's census command (`censusOf`) over that output, the command's argv and the run's records, with `KEY` and `TOOL_KEY` as the values, reads `secret-census: clean`, the control (`FIXTURE_ALLOWED`) found; the file's `scan` finds neither the route token nor the placeholder in `records` (S4 :560, AC-S4-3), their copies in the captured content and the model's bodies being S4 :339's run capabilities, revoked at settle;
  2. a GET on `$HENIOCHOS_ROUTE_PRESET_OPEN_BASE_URL` (in `retried`'s form): 200 `ok`, the second upstream's `x-api-key` empty;
  3. a POST there, in `retried`'s form (a positive broker connect: ADR-381 :74; T97a's probe 3, :1373): 403 `method_not_allowed`, as T97b's method probe reads it (ADR-381), and the second upstream accepted one connection only.

  The decided records read `route` 200 `permit` then `route` 403 `deny` for `preset:open`. Each leg's assertions carry its masked lines as their message (deliverable 2), the census first. At ff77e98a the first leg prints `FIXTURE_ALLOWED` alone. *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The mutants, each failing its named cases, none committed. The PR names each mutant, its diff and its failing cases:
  - **M1, `env` back to `{}`:** AC1, AC2's last two legs, AC4, AC5 (every converted case's route or tunnel leg) and AC6;
  - **M2, the network gate removed** (the environment built for every placement): AC1's no-network leg (the landed contain-env case, :394, would fail too; it is not run under M2);
  - **M3, `permit` only** (an asked route or destination neither counted nor given a URL): AC1's asked-route leg;
  - **M4, the credential-less routes dropped:** AC1's `_OPEN_BASE_URL` and AC2;
  - **M5, an unbound slot-declaring route given a URL:** AC1's unbound-slot leg;
  - **M6, the clash check removed:** AC3;
  - **M7, the length check removed:** AC3's long-id leg;
  - **M8, the placement id as the proxy's user:** AC1's `HTTPS_PROXY` leg;
  - **M9, `HTTPS_PROXY` on a Unix-socket listener:** AC1's Unix leg;
  - **M10, the token not deleted at `revoke`** (`client.ts:964`, the client side) and **M10b, the broker's revoke keeping the placement's token** (`broker.ts`, its `byToken` entry): M10 AC4's re-place leg (the re-load reuses the kept token, `client.ts:741`, which the broker then admits), M10b AC4's after-leg;
  - **M10c, the clash and length checks run after `secrets.placement.minted` commits:** AC3's no-record leg;
  - **M11, a case-side mutant: AC6's expected names given one wrong name:** AC6's first leg fails, and its message shows the leg's lines with every placeholder, the route token and the proxy's user information masked (AC5's printed lines).

  M1 also runs once against the real file (the whole file, under the SIGABRT rules), killing AC5's and AC6's route legs. Each mutant builds before its run is read (chain notes, T97b). *(deterministic · layer: fixture-verified)*
- [ ] AC8 — No other landed assertion changes, and no key, secret or credential.
  - **Every other landed assertion passes unchanged,** and the PR lists each file that reads the changed path:
    - in `egress`: `test/secret-cases.ts` (its landed scenarios, the revoke case's byte scan of events :548–553 included), `test/secrets.test.ts`, `test/custody.test.ts` (the orchestrator child's heap census, `fixtures/orchestrator.child.mjs:89`), `test/broker.test.ts`, `test/cases.test.ts`, `test/kit.test.ts`, `test/docs.test.ts` and `test/surface.test.ts`;
    - in `sdk`: `test/composed-dispatch.test.ts`, `test/composed-broker.test.ts`, `test/composed-credential-mode.test.ts`, `test/composed-defaults.test.ts`, `test/composed-mcp*.test.ts` (:79's `toMatchObject` reads `routes: {}`), `test/broker-probes.test.ts`, `test/composed-egress.test.ts` and every other `sdk` case;
    - `tools-mcp`'s `test/isolation.test.ts` and `test/kit-cases.ts` (fixture credentials of their own);
    - the kits: T97c.1's census (`tooling/test/secret-census-run.test.mjs`), reading `secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)`, its Env sinks now holding the placeholders, base URLs and proxy URL of run A's networked commands; `tooling/test/sdk-composed-containment.test.mjs` but AC5's inputs, messages and reuse check; `tooling/test/sdk-composed-macos.test.mjs`.

    If another must change, the worker stops and returns.
  - **Secrets:** fake credentials only, and no credential value anywhere.
  - **Host safety:**
    - the fixture cases: the in-process broker over `channelPair`, loopback only, `no-network.ts` first, per-test temporary roots, no real home, no wall-clock sleep;
    - the real cases: real `/usr/bin/sandbox-exec` only there, through ADR-345's `real()`, each positive broker connect in `retried`'s form and each negative check one strict try (ADR-258), never a sleep.

  *(deterministic · layer: fixture-verified)*
- [ ] AC9 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines, `pnpm test:tooling` with it;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with plat-410 and krn-224 passing;
  - `pnpm api` drift and semver:
    - `egress` 0.6.2, a patch: `index.api.json` moves at most its `doc` hashes (`tooling/api/semver.mjs:184–185`, `doc-changed`), with no signature line, and `package.api.json` moves only its version line;
    - every other package unmoved. If the gate sizes anything else, the worker stops and returns;
    - `pnpm-lock.yaml` does not move;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - the composition census passes, with no entry added (§ Notes, "The census and the kits");
  - krn-221's member kits pass unchanged;
  - both sweeps;
  - `check-build-memory.sh . --staged --json <scratch>` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-file breakdown. *(deterministic · layer: fixture-verified)*
- [ ] AC10 — ADR owned: one (ADR-388). It records:
  1. the environment's three forms, the names and their grammar, and the gate on the loaded policy's network mode;
  2. the forms not taken and why (notes.md § 2): option B, the `sdk`-side form with a configuration member; option C, `HTTPS_PROXY` alone; tool-native names; the placement id as the proxy's user; `HTTP_PROXY`; a credential-less route in `routes`; a base URL for an unbound slot-declaring route;
  3. the network-denied choice, nothing, with its residual: a placement whose profile a settings layer narrows gets names it cannot use, its connect denied by the OS (review point 1);
  4. the census (notes.md § 1): each consumer of `mint`'s credentials, what it received at ff77e98a and what it receives now;
  5. the refusals, and why they are `config_invalid` and nothing recorded;
  6. the converted cases, the hand-over retired, and ADR-380's revisit trigger met;
  7. what it leaves, as D-FIX.5-1's readings.

  It cites, never amends, ADR-318, ADR-380, ADR-381, ADR-383, ADR-345, ADR-258, ADR-210, ADR-212, ADR-353, ADR-354, ADR-359 and ADR-340, and names its consumers (§ Notes). It says that no `@heniochos` package has been published, so the fix lands at these pre-release versions. *(agentic · layer: engineered)*
- [ ] AC11 — The records (deliverable 6). At the close:
  - **The LEDGER's CLOSED line** for the 2026-12-11 broker-route finding, in the earlier CLOSED lines' form (ledger lines § 6.2);
  - **The LEDGER's line on FIX.4's watched finding** of 2026-12-12, in the watched lines' form, after that line (ledger lines § 6.1). It names the case's conversion, the printed lines and the reuse check, and keeps the finding OPEN, owner the coordinator;
  - **notes, no flips,** on D-T97a-1, D-T97b-1 and D-T97c.1-1 (their fixture evidence on the product path), D-T94n.8-1 (reading (1): a non-oracle validator's command now holds the names) and D-T60-2 (INJ-07o's server on the composed path). A note on a row that already names the close's UTC date carries the full `date -u +%FT%TZ` stamp (chain notes, "Records");
  - **opened:** D-FIX.5-1 (kind D, REC.2), with ADR-388's readings.

  *(agentic · layer: engineered)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

REQ-SEC-400 and REQ-SEC-428 stay indexed to their owner, T60, in the manifest's generated index. This ticket stamps each as a part, naming what it holds:
- **REQ-SEC-400:** a composed run's sandboxed commands and MCP servers receive their placeholders and broker routes in their environment, and no value (ADR-388 decision 1);
- **REQ-SEC-428:** a base-URL-honouring server or command on the composed path gets its placeholder and its route's base URL by environment (ADR-388 decisions 1 and 2). HOST-07p's refusal and INJ-07o's leg stay T117's (D-T60-2).

The owners' rows and the LV legs (D-T60-1, D-T60-2) stay theirs.

REQ-SEC-400
REQ-SEC-428

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts:**
  - `egress` owns the minted environment;
  - no new graph edge, no new public export, and no export's signature moves.
- **enforced safety by default.** Each check comes with the case that fails without it:
  - **run capabilities only in the environment:** AC1 and AC6, with M1 and M2;
  - **no environment for a placement with no network:** AC1's no-network leg and the contain-env case, with M2; an asked route counted, with M3;
  - **no URL without its key on a slot-declaring route:** AC1's unbound-slot leg, with M5;
  - **a clash refused, nothing recorded:** AC3, with M6 and M7;
  - **the proxy token revoked with the placement:** AC4, with M10 and M10b;
  - the spawn-time checks and `env_name_conflict`, unchanged, refuse a command whose allowlist names a minted name (AC5's evidence).
- **one ledger identity:** the minted record is unchanged; a refused mint records nothing; the environment is never recorded, only its names by the backend (`environment.ts:126`);
- **secrets:** fake credentials only; the environment's values are run capabilities (S4 :339);
- **live-first acceptance:** no LV cell is claimed;
- **reserved strings:** `config_invalid`, `env_name_conflict`, `proxy_auth_required`, `default_deny`, `method_not_allowed`, `placeholder_misplaced` and the `heniochos-ph-` prefix, exactly as landed;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **The design points** (notes.md § 2 gives the evidence; the coordinator rules any other at the insert):
  1. **Why `networkMode`.** `egress`'s `networkMode` is the predicate authority's compile gives a profile its network by (`compile.ts:200–210`; `policy.ts:252` names it so). A placement with no egress rule has no route to use, and its environment stays `{}`, which keeps the landed contain-env case (:394, `["FIXTURE_ALLOWED"]`), NFT-5's runs and every default composed run unchanged.
  2. **Why these names.** S4 fixes none. `HENIOCHOS_ROUTE_` keeps them out of any tool's own namespace, and `_BASE_URL` follows S4 §3.6.4 (:453) and the contracts fixture (`ANTHROPIC_BASE_URL`, `compute.test.ts:63`). `_KEY` follows `exportCredential`'s `keyVariable`. A route's `_KEY` can never equal another route's `_BASE_URL` (the suffixes differ), so a clash needs two route ids with one `<N>`.
  3. **Why a fixed proxy user.** The broker reads the token after the first `:` of a Basic credential (`broker.ts:717–730`), and a placement id may hold `:` (ID_PATTERN). `heniochos` cannot, so the token parses.
  4. **Why ask routes.** `decide` addresses a route at `ask` (`policy.ts:174`), and a command reaches the ask only by its URL. An asked request answers `approval_required`, as T97b's probe reads.
  5. **Why `HTTPS_PROXY` for every networked placement.** A tunnel client then reaches the broker, which decides and records the request; without it, the box's direct connect is denied by the OS and nothing is recorded (REQ-SEC-105). A route-only placement's tunnel reads `default_deny`.
  6. **The pattern check.** The route token is now in the environment's values, which the spawn-time pattern check scans. A token is 43 random base64url characters; the chance that one spells a T3 pattern (`npm_` and 36, for example) is about 1 in 750,000 per mint (about 1.3 × 10⁻⁶, summed over the `AIza`, `gh?_`, `e2b_`, `npm_` and `xox?-` forms), and the spawn then fails closed. No check is relaxed (D-FIX.5-1 reading (8)).
- **The consumers** (notes.md § 5). FIX.5 makes these landed statements outdated. Each is recorded without an edit of a landed record:
  - **ADR-318 decision 5** (:81), "`mint`'s `env` is empty …, so the credential environment adds no variable … No `exportCredential` request is made, because no command declares a base-URL setting at C0 … This is for REC.2." After FIX.5 a networked placement's environment holds its names. Recorded in ADR-388 and REC.2's note.
  - **ADR-380** decision 2 (:30–34; "The gap stays the LEDGER's finding for T104"), its Context (:20), its Consequences (:69, "T104 owns the finding") and its revisit trigger (:85, "A C0 command gains its route without a test-side hand-off"), which FIX.5 meets. **ADR-381** :74 and **ADR-383** :12 and :54 ("T97a's route hand-over (test-only)"). Recorded in ADR-388 and the LEDGER's CLOSED line.
  - **T97a's records:** its run ledger (`docs/build/runs/T97a.md:55`, :65, :111) and its PR body (`docs/build/pr/T97a.md:19`, :28, :164, "A composed command has no route of its own at C0"). **T97c.1's:** `docs/build/runs/T97c.1.md:191` and :203 and `docs/build/pr/T97c.1.md:20` and :53. They stand as records of their time. Recorded in D-T97a-1's, D-T97b-1's and D-T97c.1-1's close notes, citing ADR-388. The chain notes' T97a, T97b and T97c.1 entries are the coordinator's to update.
  - **The LEDGER's OPEN FINDING of 2026-12-11** closes by FIX.5's CLOSED line. Its owner clause ("a FIX insert, or REC.2 if no leg needs it") is met by the first.
  - **T102's and T104's notes of 2026-12-11** ("A cell that needs a command's own egress waits on the coordinator's ruling on that finding") are answered by their notes at this insert (ledger lines § 4).
  - **D-T94n.8-1's reading (1)** ("a validator without `oracleFiles` is minted") now gives that validator's command the names; the oracle's still mints nothing. A close note.
  - **`egress`'s `README.md`** :109 ("sandboxed processes, MCP servers and model clients hold placeholders and broker routes") becomes true of the box's environment; deliverable 1 adds the names.
- **The census and the kits.**
  - **The composition census** (ADR-323; `sdk`'s `test/census.ts`) stays passing, with no entry added. No shipped component and no `RunEnv` seam is new.
  - **krn-221's member kits** run unchanged.
  - **The egress conformance kit** (T97; `test/kit.ts`, `test/kit.test.ts`) runs the four new scenarios by name, with its S2 to S4 results unchanged and S6 not-run.
  - **T97c.1's census** (`tooling/test/secret-census-run.test.mjs`) reads clean, unchanged: its Env sinks now hold the placeholders and URLs, which are run capabilities, not secret values.
  - **The real kits:** `sdk-composed-containment.test.mjs` runs 25 cases (AC5, AC6); `sdk-composed-macos.test.mjs` binds no egress preset and passes unchanged.
  - **NFT-5 and T99's report.** T99's ADR-387 (decision 7) judges NFT-5 on the composed handle path from T97a's committed record, held (D-T99-3, D-T99-4). That record's runner (`packages/sdk/test/nft5.ts`) binds no egress rule, so FIX.5 gives its commands no variable and moves no figure T99 judged; `docs/build/reports/T99-nft-macos.json` stays as committed. T99a and T99b measure after FIX.5 (D-T99-5).
- **Versions** (notes.md § 6):
  - **`egress` moves 0.6.1 → 0.6.2, a patch.** `mint`'s signature, `PlacementCredentials` and every export are unchanged; `networkMode` is already exported. The doc of `EgressBrokerHandle` moves, which the gate sizes as a patch (`doc-changed`). `package.api.json` moves its version line (:4), and `kit.test.ts:36` its subject.
  - **`sdk`'s peer range** `^0.6.0` (`package.json:41`) holds 0.6.2, so by ADR-340 decision 11's rule it does not move. Its `workspace:*` dev edge (:64) and the lockfile do not move. No other package depends on `egress`.
  - `contracts` 0.35.8, `sandbox`, `sdk` 0.17.5, `testkit` 0.12.0, `tools-mcp` and every other package stay.
- **ADR owned:** ADR-388 (AC10). Its consumers are:
  - **T102** (D-T97a-1, LV-03): the model-driven proxied probes read the route from the product's names, with no hand-over;
  - **T104** (D-T60-1, D-T97b-1, D-T97c.1-1, LV-05): the command's own egress through `HTTPS_PROXY` and the base URLs, the registry preset's GET by its base URL, the ask destination through the tunnel, and the request without the token;
  - **T115** (LV-04): an egress ask raised by a command through `HTTPS_PROXY` or an asked route's URL;
  - **T117** (D-T60-2, LV-07): INJ-07o's server on the composed path reads `HENIOCHOS_ROUTE_<N>_BASE_URL` and `_KEY`, or is wrapped to; its configuration's `env` may not name a minted name (`env_name_conflict`, `tools-mcp/src/client.ts:184–190`);
  - **T121:** the re-checks of the above at GATE-LIVE-1;
  - **REC.2,** for D-FIX.5-1's readings and ADR-318 decision 5's "This is for REC.2".
- **The records.**
  - **At the insert,** no `DEFERRALS.md` row changes. The finding has no row, and none is opened for it.
  - **At the close** (ledger lines § 5 and § 6):
    - the LEDGER's CLOSED line, where AC1 to AC6 are met;
    - the close notes on D-T97a-1, D-T97b-1, D-T97c.1-1, D-T94n.8-1 and D-T60-2, each a note and no flip;
    - **D-FIX.5-1** (kind D, REC.2) opens with ADR-388's readings.
- **The ids this ticket binds but does not stamp:** REQ-SEC-108 and REQ-SEC-102 (T61's; the allowlist plus placeholders, and the profile's broker-only network), REQ-SEC-105 and REQ-SEC-424 (both T59's; one proxy, the route token), REQ-SEC-113 (T97's; T97a's probes on the product path), REQ-SEC-443 (T47's; the registry preset's GET by its base URL) and REQ-SEC-412 (T60's; no secret value by environment). The PR names them.
- **The spec.** REQ-SEC-400 asks that sandboxed processes and MCP servers receive placeholders and broker routes; REQ-SEC-428 asks that a base-URL-honouring server or CLI get a placeholder and a broker route; REQ-SEC-108 allows placeholders in the environment; REQ-SEC-412 forbids only a secret value by environment. S4 §3.5 types `env` as "proxy URLs and placeholders only; names recorded", and its run-capability row (:339) allows both in a sandboxed placement's environment. No spec change is needed, and no `contracts` type changes.
- **Ruled:**
  - **By ruling 1 on the broker-route finding:** the route (option A, round 1, `egress` only, no `contracts` change; point 2), the branch (point 3), the drafter's points (point 4) and the budget (point 5).
  - **By ruling 2 on the broker-route finding** (amending ruling 1's point 3): the row (100a, after T99 and before T100), the base (T99's close), ADR-388, and the deadline (before T100, and in any case before T101).
  - **By ruling 1 for FIX.5:** review 1 accepted in full, its 31 replacements applied word for word; the six review points below, as drafted (point 3); the size and its checkpoint (point 4).
  - **By this insert's START:** the census, the form, the cases, the versions, the host-safety rules and the ADR.
  - **By the coordinator's addition to the START** (2026-12-12, from FIX.4's final gate run 1, where T97b's death case failed on Node v26.13.0 only at its through-the-broker assertion, with no timeout and no signal death, and printed none of curl's lines; the coordinator's watched finding names FIX.5): every converted or added case prints a failing curl leg's lines, masked, and the death case's port reuse is analysed (deliverable 2; review points 5 and 6).
  - **By the coordinator at the insert:** any later change to the above.
- **Review points** (the drafter's choices, each settled as drafted by ruling 1 for FIX.5, point 3):
  1. **The network-denied choice: nothing** (design point 1). A placement whose loaded policy permits and asks for nothing gets `{}`, since its profile has no network to use. The residual: where a settings layer narrows a networked placement's profile to `none` (`sandbox/src/layers.ts:217`), `egress` cannot see it, and the box gets names it cannot use; its connect is denied by the OS. Closing that needs option B's input (D-FIX.5-1 reading (2)).
  2. **The names,** `HENIOCHOS_ROUTE_<N>_BASE_URL`, `HENIOCHOS_ROUTE_<N>_KEY` and `HTTPS_PROXY` (design point 2; the diagnosis proposed `_URL`).
  3. **Ask routes and destinations** count as networked and get their URLs (design point 4).
  4. **One new real case** with three commands, rather than two cases (AC6): one composed run, so one more exposure to the SIGABRT finding, not two.
  5. **A reused port in T97b's death case** (the coordinator's addition; notes.md § 3.3). The case's form lets another listener take the dead broker's port. The port is an ephemeral loopback port the sidecar bound; its SIGKILL closes the listening socket, which leaves no `TIME_WAIT`, and nothing holds the port between the kill (`before`, :1572–1585) and curl's connect, which waits on the command's spawn through `sandbox-exec`. Inside the case nothing binds in that window (its stub was bound before, and no broker restarts within the dispatch), but any other process binding an ephemeral loopback port may take it: another test file's broker or stub on a parallel worker, or a host process. The profile admits that port number, so curl would connect. A reuse can only fail the case, never pass it: the refused line is then absent, and curl prints `* Connected to` with its request. The smallest change is the named check (deliverable 2): it makes a reuse a failure that names itself. Holding the port (the test binding it after the kill) would change what the leg proves, from a refused connect at the dead broker to an answer from the test's listener, so it is not proposed. Exit 7 alone is never accepted, and a host denial on the through leg still fails the case.
  6. **The other readings of FIX.4's failure,** which the printed lines will tell apart, with no change proposed here: (a) ADR-258's intermittent host denial on a box's first loopback connect, since the through leg is that command's first connect and one strict try by design, which `* Immediate connect fail for 127.0.0.1: Operation not permitted` would show; (b) a refused connect worded otherwise than the landed line, for example in curl's immediate form, which the landed predicate does not accept. Either needs the coordinator's ruling before any predicate moves: a retry on the host denial only, or a second accepted wording naming the same port.
- **Points left to the worker,** each recorded in the ADR:
  - the environment helper's name and place in `client.ts` (not exported);
  - the clash refusal's reason text;
  - the new real case's preset id and route paths, and its `describe` title;
  - the fixture scenarios' ids, in the file's `secrets/…` form.
- **Stop clauses** (each returns to the coordinator):
  - a landed assertion would change beyond AC5's inputs, its messages and the death case's added reuse check, or a landed predicate would move (review point 6 is the coordinator's) (AC8);
  - a landed refusal's code or reason would change;
  - a package other than `egress` would need a source change, an `egress` export's signature would move, or `contracts`' `placement-credentials@1` would need a change;
  - the gate sizes a version other than `egress`'s patch;
  - the spawn-time pattern check refuses a minted environment in any landed or new case (design point 6);
  - any change outside `egress`'s `src/client.ts`, `README.md`, `package.json`, `api/` reports and `test/`, and `tooling/test/sdk-composed-containment.test.mjs`.
- **Host safety and the SIGABRT rules** (the LEDGER's watched finding of 2026-12-12; ADR-345 decision 1):
  - an abort in a real case fails it with its facts (the signal, the line, the command, the exit and the run's record kinds), as `real` does; it is never passed;
  - a recurrence in a gate run is answered by one whole-gate rerun under the operator's addendum 9, the rerun evidence only; the PR names both runs;
  - real `/usr/bin/sandbox-exec` runs only in the real file; every other case uses the fixture backend or none.
- **Anchors to re-confirm at build time:**
  - the code and test lines in § Load, read at ff77e98a and unchanged at c738b996, against the tree the worker starts from (FIX.5's insert commit on T99's close);
  - `egress`'s version 0.6.1 and `sdk`'s `^0.6.0`;
  - spec :2077, :2080, :2083, :2087, :2147, :2158, :2168, :2169 and :2173.
- **Hints from earlier gates** (not requirements):
  - **Vitest.** A vitest called directly needs `--testTimeout=120000 --hookTimeout=120000` (chain notes, T94e).
  - **The real file.** Its 24 cases ran in about 38 to 43 s (chain notes, T97c.1), and in 39.4 to 42.6 s at FIX.4's and T99's gates, T97b's death case in 1.17 / 1.41 s at T99's (chain notes, FIX.4 and T99). curl's exit 7 on the first sandboxed connect to the broker is common; `retried` takes it (ADR-258). After a sidecar's death, a later dispatch is refused `egress_unavailable` at `load`.
  - **Mutants.** A mutant's kill must be the probe's own assertion, and a mutant must build before its run is read (chain notes, T97b).
  - **Commands.** Name binaries by absolute path, and check `pwd` inside the worktree. Never use `npx` (`npx --no-install` included), a package-manager exec, `cd` in an env script, `..` in a redirect target, or a redirect into `/tmp` (chain notes, T69). Give every validator run `--json` into scratch.
  - **ADRs.** BM-ADR-01 refuses any appended note on a landed ADR other than a "Superseded by" line (chain notes, T94n.4).
  - **Watched gates:** the composition census; krn-221; the SIGABRT finding.
- **Size.** Raw counts, priced at 3.4 times, with 2.9 beside it; the source, the fixture cases and the real cases apart (notes.md § 7). The 3.4-times price is the one the checkpoint and the stop use, against the read budget of about 1,050. The removed hand-over is priced as it stands: a deletion is counted once. Review 1's fixes add about 9 raw (its figure): AC4's re-place leg, about 4 in `secret-cases.ts`, and AC6's `ENV` and its records scan, about 5 in the real file.

  | file | raw | at 3.4 times | at 2.9 times |
  |---|---|---|---|
  | `egress`'s `src/client.ts`: the import 1, the environment helper with its doc 24, `mint`'s call and refusal 5, `env` 1, `mint`'s doc 3, a comment 2 | 36 | 122 | 104 |
  | `egress`'s `README.md` | 3 | 10 | 9 |
  | `egress`'s `package.json` | 1 | 3 | 3 |
  | **source** | **40** | **136** | **116** |
  | `egress`'s `test/secret-cases.ts`: `secretWorld`'s `start` 2, a Basic CONNECT helper 10, AC1 40, AC2 26, AC3 24, AC4 24 with its re-place leg, headers 6 | 132 | 449 | 383 |
  | `egress`'s `test/kit.test.ts`: the subject version | 1 | 3 | 3 |
  | **fixture cases** | **133** | **452** | **386** |
  | `tooling/test/sdk-composed-containment.test.mjs`: the conversions 9, the docs and comments 6, AC6's preset 16 and case 65 (with `ENV` and its records scan), the masking helper 8, the leak checks first 6, the messages 12, the death case's reuse check 4 | 126 | 428 | 365 |
  | the same file: `handOver` and its import removed | 29 | 29 | 29 |
  | **real cases** | **155** | **457** | **394** |
  | **FIX.5** | **328** | **1,045** | **896** |

  Reports and the lockfile are generated or unmoved, and the mutants are run, not committed.
  - **At the measured rates, by class:**
    - **the source at FIX.4's 1.5** (a fix insert's whole) **to T99's 3.1** (overall): about 60 to 124;
    - **the fixture cases at 2.0 to 2.5** (case-heavy work): about 266 to 333;
    - **the real cases at T97b's 2.2 to T97c.1's 2.5** (real-backend cases), with the removal as it stands: about 306 to 344;
    - **together:** about 632 to 801. The rates chosen, FIX.4's 1.5 for the source and 2.5 for each case class, give about 737;
    - **T99's 3.1 over the whole,** the highest fitting reading: about 956.
    - No fitting rate puts FIX.5 past the read budget of about 1,050, and the 3.4-times price leaves about 5. So no cut is planned beyond the named one.
- **The worker's checkpoint.**
  - **What comes first:** the source and the fixture cases, deliverables 1 and 4, with the version: about 173 raw, about 588 at 3.4 times and about 502 at 2.9 times (about 393 at the chosen rates, about 536 at T99's 3.1). Then the worker measures, and states the measured figure (ruling 1 for FIX.5, point 4).
  - **The rest** is about 155 raw: the real cases, deliverables 2 and 3.
  - **The stop-past figure.** If the measured count is above about 591, the rest, run at the rate the work so far ran, would take the whole past the read budget. Then the worker commits the work so far, green, and returns PLAN-CHECK with the per-file breakdown. Here 591 is 1,050 × 588 / 1,045, so the stop catches a rate above about 3.4 times (591 / 173): the margin is thin, and a checkpoint read more than about 3 lines above the 3.4-times price stops the work. The measured count is compared as it stands, never multiplied.
  - **The named cut.** On a PLAN-CHECK, AC6's credential-less legs (its commands 2 and 3, with the `open` preset) move out first, about 26 raw (about 88 at 3.4 times). AC2 holds the credential-less route at fixture layer, and the real legs become T104's registry cell (D-FIX.5-1 reading (4)). The printed lines and the reuse check are not cut: they are the coordinator's addition.
  - **No split is planned:** the whole is about 1,045 at 3.4 times, under the read budget. On a PLAN-CHECK the coordinator rules any move; the worker does not take one alone.
- **Why this is an insert.** T97a's real-backend cases found that no composed path gives a sandboxed command its broker route, and handed it over test-only (ADR-380). The coordinator's read-only diagnosis placed the defect in landed `egress` code. Ruling 1 on the broker-route finding routed it as option A, and its ruling 2 placed it here, after T99 and before T100, committed on T99's close, to land before T100, whose AC6 dry runs then use the product path, and in any case before T101. Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.
