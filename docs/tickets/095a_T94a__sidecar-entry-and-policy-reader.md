# T94a — The custody+broker sidecar entry, the custody report record and the policy-file reader

- **Sequence:** 95a of 148 · **Phase:** 1a · measurement+surfaces · **Kind:** ticket
- **base_branch:** current checkout
- **Depends on:** T94
- **Run:** `implement-spec spec=docs/tickets/095a_T94a__sidecar-entry-and-policy-reader.md`
- **Gate status:** none
- **Live stage:** offline-only
- **Production mutations:** none
- **Size budget:** 1000 changed lines excl. generated/fixtures (ADRs and records not counted, as in the plan check's estimate; read at up to 1.75 times its figure, about 1,750, by the operator's answer that the T65a line of `00_MANIFEST.md § Plan extensions` quotes)

## Goal

This ticket is the first of seven run-time inserts that take T94's running composition. The coordinator split T94 eight ways on 2026-11-28, at the seam between `sdk`'s static surface and its running composition. T94's plan check had sized the whole ticket at about 8,600 changed lines raw (about 13,800 with its 60% margin) against its 1,000-line budget read at 1.75 times (about 1,750). Most of that was the composed run's owed bindings.

T94 keeps the static surface, as the coordinator's ruling 2 for T94 narrowed it: the re-exports and the default compositions' assembly, and AC5's digest half (deliverable 1 and AC5's three digests with the hand assembly). Its census went to T94g. This ticket takes T94's deliverables 3 and 4. It:
- builds the one custody+broker sidecar entry point (SD-182): a child of the orchestrator that runs T32's custody module and T59's broker module on its one IPC channel. The broker reads secrets inside that process, from custody and from the values the composition imports from its environment;
- shows that one child answers both ports, serves one run's broker at a time for as long as it lives, and fails both ports closed when it is killed;
- states the placement table that keeps every authority-bearing component outside every sandbox profile;
- defines the per-run custody report (D-T32-5) as a second revision of `secrets.bindings.bound`, an additive `contracts` source, which every composed run states at admission;
- builds the compositions' one policy-file reader (OQ-21; SD-200), which T95 imports;
- writes the ADRs for SD-182 and SD-200.

Each item moved here is cited from T94's contract, as `T94 deliverable n (moved)` or `T94 ACn (moved)`, and each owed row by its `DEFERRALS.md` id, and never restated. This ticket adds no mechanism to `sdk` (REQ-DX-110): every new `sdk` export is assembly code or definition data under `src/defaults/`, and the one new read of a secret lives in `keystore` (deliverable 1).

This ticket was inserted at run time on T94's close (e97e058). Its code citations were drafted at 747d98b, T93b's close, and hold at e97e058, where T94 changed no cited file outside `sdk`; T94's names are ADR-296's. The worker re-confirms:
- every file, symbol and line against the tree T94 left;
- every T94 name against T94's ADR and landed code;
- every name of an earlier insert of this split against that insert's ADR.

## Load (read these — do not re-read others)

- **The split's records.** These are gitignored work files in the main checkout, /Users/stevenvitali/Heniochos, cited by path and SHA256:
  - T94's plan check, `docs/planning/work/BUILD/inserts/T94-split/T94-plan-check.md`, SHA256 `f4858ada868d117cb8bfd71b0a351887019d43dba9a171fbc2aadeb0e21810b4`: its D3 and D4 rows and its proposed cut;
  - T94's run-ledger plan, `docs/planning/work/BUILD/inserts/T94-split/T94-run-ledger-plan.md`, SHA256 `f991536d4176141c8ddda71fe349d4128699755826ae64c4c59f15b4d3f26160`: the D3 and D4 rows of its size check, and its owed-row classification rows for D-T32-5 and D-T59-5;
  - the coordinator's ruling 1 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`: "T94 KEEPS", "MOVES TO SEVEN RUN-TIME INSERTS" (its T94a entry) and "THE SEAM AND THE RECORDS";
  - the coordinator's ruling 2 for T94, `docs/planning/work/_coordinator/2026-11-28-T94-ruling-2.txt`, SHA256 `38e8e59c6faac8b0850d284111cf8ef84ee5c8574f48a39541ba6f8177de05bc`: "THE ROUTING" (the census to T94g, the instance producers to T94c, the implementation digests to T94b), "T94 KEEPS" and "THE D-T94 ROW";
  - the coordinator's ruling 0 for T94a, `docs/planning/work/_coordinator/2026-11-28-T94a-ruling-0.txt`, SHA256 `eef1caf8bac3439978887158fc990c164f93b7d48470f7e1270db33bc1758e13`: points 1 (T94c binds revision 2 to every composed run), 3 (the one `keystore` export) and 4 (D-T64a-1's widening cell);
  - the coordinator's ruling 1 for T94a, `docs/planning/work/_coordinator/2026-11-28-T94a-ruling-1.txt`, SHA256 `5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f`. Its two corrections to ruling 0: no grammar change (point 1), and every composed run states revision 2, with `bindings` `minItems: 0` (point 2). Also point 4, the routing of the env-import intake, the placement table's re-check, the reader's module and the credential handles, and point 5, the cuts.
- **T94's contract** ([`095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md`](095_T94__sdk-livecorecomposition-and-the-sidecar-entry.md)), with its dated notes:
  - deliverables 3 and 4, AC3, AC4, and AC8's clauses for SD-182 and SD-200, with its Notes' SD-182 and SD-200 entries and the OQ-21 and MAP-MC G1, G7 and MAP-AUTH R9 gap lines;
  - for the boundary only: deliverables 1, 2, 5 and 6, AC1, AC2 and AC5 to AC7.
- **What T94 landed** (re-confirm each by name):
  - ADR-296, T94's ADR for SD-164's surface half: decision 1's namespaces, decision 3's export classes and decision 10, what the inserts take from T94's surface;
  - `packages/sdk/package.json`: the row-52 edges T94 added, among them `keystore`, `egress`, `documents-yaml`, `ledger` and `deployment`, beside T93's `authority`;
  - `packages/sdk/src/index.ts` and `api/index.api.json`;
  - sdk's test conventions after T94: `test/no-network.ts`, which every new sdk test file imports first and which refuses every connection, loopback included;
  - the D-T94 row T94 opened for the moved items (T94 ruling 1, "THE SEAM AND THE RECORDS", item 1), which also routes the census to T94g, the instance producers to T94c and the implementation digests to T94b (ruling 2, "THE D-T94 ROW");
  - `docs/build/pr/T94.md`, its moved-items list.
- **Spec rows** (`docs/2_canonical_spec.md` at SHA256 `116c9cc4…fb36`, the manifest's Identity pin). Read each id's body row, its section's part table and its Appendix A index row:
  - [§12.6](../2_canonical_spec.md#s12-6): [REQ-DX-110](../2_canonical_spec.md#req-req-dx-110), this ticket's part;
  - for the boundary only:
    - [REQ-SEC-418](../2_canonical_spec.md#req-req-sec-418) (§7.2) and [REQ-SEC-521](../2_canonical_spec.md#req-req-sec-521) (§7.1), T59's rows, which this ticket's sidecar and placement table compose;
    - REQ-DX-120 (§12.6), T8's: no import-time effects, so an executable entry sits outside `src/`;
    - REQ-DX-106 (§12.6): the YAML parser lives in `documents-yaml` and a composition injects it;
    - REQ-DX-330 and REQ-KRN-231, T94's.
- **Spec sections:**
  - [§12.6](../2_canonical_spec.md#s12-6), the text above its table: `sdk` is a composition of re-exports, and any hook it needs becomes a typed public seam;
  - [§3.2](../2_canonical_spec.md#s3-2), the `LiveCoreComposition` pseudo-signature: its `keystore` (the custody child process, Q22-7b A) and `egress` (the minimal broker) fields, which T94b binds over this ticket's sidecar;
  - [§2.4](../2_canonical_spec.md#s2-4), AdoptionGraph invariants 3 (public exports only), 4 (satellites injected), 5 (factories; no import side effects) and 8 (the census);
  - [§12.1](../2_canonical_spec.md#s12-1), "Defaults": sandbox on, deny-first.
- **Design anchors** (re-confirm at build time):
  - `docs/design/S4_credentials_egress.md`:
    - S4:314: the broker is a component of the `egress` sidecar process, reads secrets from the `keystore` part inside that process, and returns no value to the orchestrator over its IPC channel;
    - S4:315: no broker API returns a secret value;
    - S4:346 (§3.3, source 3) and S4:969 (§5.6, the `env-import` row): imported variables are read once, removed from the orchestrator's environment before anything is spawned, and recorded as custody `env-import`, a lower-assurance source;
    - S4:890: the keystore is served by the same custody process;
    - S4:699–703: the broker is a forked Node child whose IPC channel is its lifeline, never in-process, with no network when it is gone;
    - S4:491 (§3.9's `secrets.bindings.bound` row) and S4:1007 (§5.8): run headers carry `keystore.custody` inside `secrets.bindings.bound`;
    - S4:1407, REQ-SEC-418's source;
  - `docs/design/S3_authority_capabilities.md`:
    - S3:543–550: architectural invariant 2. The ledger store, the keystore and every policy file are outside every compiled sandbox profile;
    - S3:567–575: the layering table (operator; user, `~/.heniochos/`; definition; repository; run);
  - S2:1126, REQ-SEC-521's source;
  - U1:1366, REQ-DX-110's anchor;
  - L5:268, the macOS user layout (`docs/design/L5_deployment_topologies.md`).
- **Manifest:**
  - `00_MANIFEST.md § Cross-cutting invariants` and `§ Operating rules`;
  - `§ Plan extensions`: this insert's line, and the lines for T65a (the 1.75 reading and the style gate), T85a, T93a and T93b;
  - `§ Decomposition decisions`: OQ-21's answer, "The composition reads (Recommended)", and ruling 13, C-D8 (T94 owns SD-200; T95 consumes it).
- **The style guide:** `docs/contributing/style.md` (AC10).
- **Code** (at 747d98b; re-confirm at T94's close):
  - `keystore`:
    - `src/ipc.ts`:
      - `KEYSTORE_CHANNEL`, `CustodyChannel` and `CustodyServer` (:22–36), and the frame test `isFrame` (:43–47);
      - `serveCustody` (:76–120). Its first frame opens custody with the client's configuration (:81–99), and it closes on the channel's `disconnect` (:111–118);
      - `channelTransport` (:144–221). When the channel goes, every pending and later call refuses `custody_unavailable` (:167–179);
    - `src/custody.ts`:
      - the module doc, and its Report bullet (:1–24);
      - `CustodyReport` (:98–110) and `report()` (:1186–1196);
      - the request switch, which has no secret read (:1198–1230), and `secret()` (:1140–1171);
      - the secret-name grammar `NAME` (:183);
      - the report's `roots`, the keystore and custody roots (:106);
    - `src/keystore.ts`:
      - `KeystoreDeps.channel` (:77–80);
      - `KeystoreSecrets`, whose methods return no value (:103–118);
      - `CustodyKeystore.custody` (:179–180, :657–658);
      - `createKeystore`'s sidecar mode (:263–305);
    - `src/config.ts`: `KEY_CLASSES` (:19), `custody` (:60), `workloadRoots` and the root checks (:68, :133–150);
    - `test/sidecar.test.ts`:
      - `provider-key` stored through the sidecar (:281–284);
      - the raw-request refusals (:213–252);
      - the MAC mint and verify through the port, before and after custody's loss (:412–433);
      - the fixture run that writes the report into a fixture store (:253–311, the report at :286–288);
      - the loss case (:409–437);
    - `test/fixtures/custody.child.mjs`.
  - `egress`:
    - `src/broker.ts`:
      - the module doc (:1–27);
      - `BROKER_CHANNEL` (:71);
      - `BrokerChannel`, `BrokerLeases` and `BrokerDeps` (:129–162): `leases` (:154), `estimate` (:155–156) and `secrets` (:160–161);
      - `serveBroker` (:284–293);
      - `start`, which serves one run's listener and refuses a second (:811–814);
      - `bind`'s reads through `deps.secrets`, with only `custody_locked` mapped (:927–952);
      - `stop` and `close`, which end the module and its listener while the channel stands (:1018–1063);
      - the frame filter (:1071) and the lifeline (:1085–1087);
    - `src/client.ts`:
      - the module doc (:1–17) and `BrokerClientDeps` (:151–170);
      - `EgressBrokerHandle` (:177–234), with `pid` (:180) and `bind` (:201–202);
      - `send`, which waits on the broker with no timeout (:278–290);
      - the frame filter (:357);
      - `lost` (:395–418) and its listeners (:419–420);
      - `bind` (:540–590): its bounds, which refuse an empty list (:541–549), the content check (:550–559) and the draft (:578–582);
      - `close`, which sends `stop` (:696–701);
      - `startEgressBroker` (:705–724), the spawn options;
    - `src/secrets.ts`: `SecretSource` (:78–86) and `credentialCensus` (:506–522);
    - `src/records.ts`: `SECRET_EVENT_SCHEMAS` (:41–58) and `bindingsBoundDraft` (:81–82);
    - `child/broker-child.mjs` (:1–10), and `package.json`'s `files`, which carry `child` (:16–22);
    - `test/sidecar.test.ts`: the kill case (:106–126) and REQ-SEC-521's broker half (:142–170);
    - `test/fixtures/secret-broker.child.mjs` (:11–27: the loopback upstream and the custody stand-in) and `orchestrator.child.mjs`;
    - `test/no-network.ts` (:1–8).
  - `contracts`:
    - `src/sources/egress.ts`: `SecretsBindingsBoundBodySchema` (:333–361), whose `bindings` take `minItems: 1` (:357), and `secretBodySources` (:401–407);
    - `src/compute/vocabulary.ts`:
      - `CUSTODY_TARGETS` (:18–33);
      - `SECRET_NAME_PATTERN`, `SECRET_CUSTODY_KINDS` and `SECRET_LIMITS` (:49–51);
    - `src/sources/custody.ts`: `ProtectedRootSchema` (:123–136), whose evidence list has no upper bound;
    - `src/compose/seams.ts`: `YamlParser` (:35–48), and `src/compose/vocabulary.ts`: `YAML_REFUSAL_CODES` (:35–51);
    - `src/factory.ts`: `requireSeams` (:49) and `validateConfig` (:69);
    - `src/sources/run.ts`: `RunHeaderSchema` (:444–468), for the rejected alternative (Notes).
  - `ledger`:
    - `src/header.ts`: the header group's five kinds and order (:1–10, :31–37, :66–89);
    - `src/append.ts`: `CONTENT_FIELDS` (:90–104).
  - `authority`:
    - `src/policy.ts`:
      - the module doc (:1–14): `parsePolicy` takes parsed data, the compositions read the files, and `authority` reads none;
      - `POLICY_LAYERS` (:37–41);
      - `parsePolicy` (:268–274);
      - `PolicyLayerInput` (:528–531);
      - `resolvePolicy` (:584–630), with `widening_layer` (:582) and the user-within-operator rule (:760–772), which applies only with an operator layer present (:763–766);
    - `src/admit.ts`:
      - `AuthorityConfig`, `AuthorityDeps` and `RunAdmission` (:81–123);
      - `checkConfig`, which takes only the operator and user layers and parses each document (:180–211);
      - `createAuthority` (:320), with a run's own layers (:370–378) and `admit`'s resolution over the host's and the run's layers (:398–402);
    - `src/custody.ts`: `custodyDenials` (:52) and its module doc (:1–10);
    - `src/compile.ts`: `PLACEMENT_KINDS` (:35).
  - `documents-yaml/src/index.ts`: the module doc (:1–9), `YAML_DEFAULTS` (:80–82) and `createYamlParser` (:95–119).
  - `sandbox/src/macos/environment.ts`: `takeImportedSecrets` (:162–180), which removes the imported variables from the orchestrator's environment and hands their values to the broker's `env-import` custody. T94b calls it and passes the values to this ticket's intake.
  - `deployment`:
    - `src/layout.ts`: `HostPort` (:18–21);
    - `src/supervisor.ts`: `CustodyConnection` (:57–61), `CustodyPort` (:91–94) and `DeploymentDeps.custody` (:173), which T94b binds;
    - `test/fakes.ts`: `fsCensus` (:170–205), the census form (deliverable 5).
  - `tooling`:
    - `registry/generate.mjs`: `kind-unregistered` (:196–199) and `body-unbounded` (:255–262);
    - `registry/bound.mjs`: a string's bound is six bytes per code point of its `maxLength` (:5, :208);
    - `registry/kind-fields.json`: the `secrets.bindings.bound` entry and its basis, with ADR-212's 65,536-byte rule and its clause "the custody report (S4:1007) is T94's (D-T32-5)"; and the precedent revisions, `model.call.requested`, `kernel.retry.scheduled` and `kernel.retry.abandoned` at versions `[1, 2]`;
    - `graph/gate.mjs`: plat-410's `sdk-non-reexport` (:292–300).
- **`DEFERRALS.md` rows:**
  - D-T32-5, the custody record (this ticket's, deliverable 4);
  - D-T59-5, the broker's composition (its hosting half, deliverables 1 and 2);
  - the D-T94 row of moved items;
  - for the boundary and the hand-offs:
    - D-T32-1, D-T32-3 and D-T32-4 (the custody legs), and D-T59-1 and D-T59-4 (the broker legs);
    - D-T47-3, D-T50-4 and D-T60-1 to D-T60-3;
    - D-T85-3 (T94b's supervisor bindings) and D-T64a-1. T94a meets D-T64a-1's widening cell with a widening user-scope file (ruling 0). The workspace-or-project-layer clause (T64 AC8) and the rest stay T94c's.
- **Chain notes** (gitignored, `docs/planning/work/BUILD/chain-notes.md`, in the main checkout): the sections for T27, T30, T32, T49, T50, T56a, T59, T60, T64, T66, T85, T85a, T93, T93a, T93b and T94, and "Records" (the DEFERRALS flip rule).
- **Earlier tickets:**
  - T27 (SD-053; ADR-125, ADR-126: `documents-yaml` and its seam);
  - T30 (SD-106; ADR-131 to ADR-135: `policy@1` and its layers);
  - T32 (SD-122; ADR-140, ADR-141: the custody module, the IPC channel and the report);
  - T49 (SD-112, SD-113; ADR-186 to ADR-188: `createAuthority`, compile and the custody denials);
  - T59 (SD-100, SD-190; ADR-210, ADR-211: the broker module and its child);
  - T60 (SD-101, SD-102; ADR-212, ADR-213: the secret broker, `secrets.bindings.bound` and the custody seam);
  - T66 (ADR-232: a body's second revision added additively);
  - T85 (SD-017; ADR-279: the supervisor);
  - T93 and T93a (ADR-293, ADR-294);
  - T94 (SD-164; its ADR).

## In scope — deliverables

1. **The sidecar entry** (T94 deliverable 3 (moved); D-T59-5's hosting half).
   - **The entry.** An executable module outside `src/`, under a `child/` directory of `packages/sdk`, off the export map and in `package.json`'s `files`, as egress's `child/broker-child.mjs` sits (REQ-DX-120; egress `package.json:16–22`).
     - It runs `serveCustody` (`ipc.ts:76–120`) and `serveBroker` (`broker.ts:284`) on the child's one IPC endpoint, its own `process`.
     - The two modules' frames are told apart by their tags, `heniochos/keystore@1` and `heniochos/egress-broker@1` (`ipc.ts:22–23, :43–47`; `broker.ts:71, :1071`; `client.ts:357`), so each ignores the other's.
     - When its broker module closes while the channel stands, the entry serves a fresh `serveBroker` on that channel, one run's listener at a time (frames carry no run id). It exits only when the channel goes.
       - This is needed because `serveBroker` serves one run's listener (`broker.ts:811–814`). A client's `close()` sends `stop`, which ends the module (`client.ts:696–701`; `broker.ts:1018–1063`), while custody lives on as the supervisor's role. A next or resumed run's `connectBroker` would otherwise wait forever, since its `send` has no timeout (`client.ts:278–290`).
       - The ADR records the one-run-at-a-time limit, for T94c and REC.2.
     - It imports only `@heniochos/keystore`, `@heniochos/egress` and `@heniochos/contracts`, whose runtime is `node:` built-ins and TypeBox (S4:699–703).
   - **The starter.** An exported assembly function under `src/defaults/` forks the entry under the spawn-environment contract, as `startEgressBroker` forks its child (`client.ts:705–724`): an empty environment, no argument, no `execArgv`, `serialization: 'advanced'`, and standard streams ignored beside the IPC channel.
     - It returns the forked child as the one channel both clients take: `createKeystore({ …, custody: "sidecar" }, { channel })` (`keystore.ts:263–305`) and `connectBroker(channel, start, deps)` (`client.ts:247–420`).
     - Custody's roots reach the child only in the keystore client's first frame (`ipc.ts:81–99`). No root, configuration or secret is ever on argv or in the environment (REQ-SEC-437; T32's rule).
     - The starter returns the child, its pid, a loss signal and a stop. The generation and token check are the keystore port's `mac` (`sidecar.test.ts:414–418`), which T94b binds. The supervisor's custody port over the starter is T94b's (D-T85-3), and the ADR names what the starter returns.
   - **The broker reads custody inside the sidecar** (S4:314; D-T59-5's dated note of 2026-11-17: "the keystore has no method that returns a value to a caller, so the sidecar entry needs one inside that process only").
     - `serveBroker`'s `deps.secrets` (`broker.ts:160–161`), the `SecretSource` seam (`secrets.ts:78–86`), is bound in the entry to a read of the custody module that runs in the same process.
     - That read is a `keystore` export, because `sdk` adds no mechanism (REQ-DX-110) and only `keystore` holds the KEK. It is additive: the semver gate runs on the additive form first, and the ADR records the form and its verdict.
     - It answers only in the process that holds custody, never over a frame. It returns a fresh buffer that the broker owns and zero-fills (`broker.ts:21–26`). Custody's frame dispatcher still has no secret read, so T32's raw-request refusals still hold (`sidecar.test.ts:213–252`).
     - Before the keystore client's first frame has opened custody, the read refuses `custody_locked`, which `bind` records as its outcome. `bind` maps only that code (`broker.ts:946–948`).
     - The read is structural over `contracts` types (`SecretRef`, `SECRET_CUSTODY_KINDS`), since `keystore` has no `egress` edge.
   - **Secret names.** Custody's grammar already admits every `SecretRef` name (`custody.ts:183`; `vocabulary.ts:49`). No grammar change. A test puts and resolves `PROVIDER_API_KEY` through the sidecar.
   - **The env-import intake** (T94a ruling 1, point 4 (a); S4:346, S4:969).
     - T94b takes the imported variables' values from the orchestrator's environment through sandbox's `takeImportedSecrets` (`environment.ts:162–180`).
     - The starter passes the taken values to the entry in frames before the first `bind`. The frames carry a tag of the entry's own, which the ADR names, so neither module sees them, and the call resolves once the entry acknowledges. Values travel only into the sidecar, as custody's `secret.put` does, never back out.
     - The entry's `SecretSource` answers those names with custody `env-import` (`SECRET_CUSTODY_KINDS`, `vocabulary.ts:50`), and every other name through custody's read. The ADR names which source answers when both hold a name.
     - The entry holds the values only in that process, hands the broker a fresh copy on each read, and zero-fills what it holds when the channel goes.
     - This is the one place the sidecar holds a value custody did not wrap. The ADR records it as S4 §3.3's lower-assurance development source.
   - **What the entry leaves to T94c** (D-T59-5's bindings half):
     - the broker's in-child `leases` and `estimate` (`broker.ts:154–156`), bound to budget's `LeaseBroker` over the lease log the guard grants into;
     - every client-side dep bound to a run.

     The broker's `network`, `trust` and `own` keep their production defaults (`broker.ts:285–293`). The ADR lists each in-child dep with its binder.

   (REQ-DX-110)
2. **One child, both ports, and failing closed** (T94 AC3 (moved), its first two clauses).
   - **One child.**
     - The starter forks once, and a process census shows exactly one new child of the test process.
     - The keystore port and the broker client are given that same child. `custody()` answers with placement `sidecar` (`custody.ts:1186–1196`), and the broker handle's `pid` is the child's pid (`client.ts:180`).
     - A mutant that starts one child per module fails this case.
   - **The secret path through the one child** (deliverable 1's custody read and env-import intake):
     - a fake credential (`fakeCredential`) is put through the keystore port over the channel (`KeystoreSecrets.put`);
     - `bind` then resolves it, `resolved` with custody `keystore`;
     - a `SecretRef` never put resolves `secret_unavailable`;
     - `PROVIDER_API_KEY`, put and resolved through the sidecar, resolves;
     - a value passed through the env-import intake resolves, with custody `env-import`;
     - one request through the broker to a loopback stub, which answers 200 only when its slot holds the real value (T60's form, `secret-broker.child.mjs:11–19`), succeeds. The test drives the client as T60's AC1 fixture does (`orchestrator.child.mjs`: load, bind, mint and one brokered request). Binding those calls to a run is T94c's.

     No frame the test process receives, and no draft or record, carries the value. With the entry's `secrets` binding removed, `bind` records `secret_unavailable` and the request is refused.
   - **Killing it fails both closed** (REQ-SEC-418; S4:699–703). SIGKILL on the child, by its own test, has these effects:
     - the keystore port refuses `custody_unavailable` and zero-fills the keys it held (`ipc.ts:167–179`; T32's case, `sidecar.test.ts:409–437`);
     - the broker client reads `unavailable`, `routeBase` and `load` refuse `egress_unavailable`, and the listener refuses connections. The `egress.broker.lifecycle` drafts read `started`, `ready`, `crashed` (`client.ts:395–420`; T59's case, `egress/test/sidecar.test.ts:106–126`);
     - nothing falls back to a direct connection.

     Each effect holds within one bounded wait.
   - **One run's broker at a time.** Two brokers connect in turn over the one child, with custody open and its pid unchanged. The first client's `close()` ends its broker module, and the second's `connectBroker` starts its own listener. A mutant entry that serves `serveBroker` once fails this case, because the second connect never answers within the test's bound.
   - **The lifeline.** When the orchestrator side closes the channel, the child exits with both modules closed.

   (REQ-DX-110)
3. **The placement table** (T94 AC3 (moved), its third clause; REQ-SEC-521, S2:1126; S3:543–550, invariant 2; the composition invariant of gap MAP-MC G7).
   - **The table** is definition data under `src/defaults/`, one row per authority-bearing component REQ-SEC-521 names:
     - the decision point (`createAuthority`'s run authority);
     - the ledger store and writer;
     - the budget guard;
     - the broker;
     - the keystore;
     - the parent's Spawner, which C0 has none of, because spawns are zero and budget's guard refuses `spawn_refused` (T93's safety defaults).

     Each row names its process, the orchestrator or the sidecar, and never a sandboxed placement, with its basis (S4:314, S4:890, REQ-SEC-418, REQ-SEC-521, S3:543–550). The ADR cites each.
   - **The checks** live in tests; `sdk` gains no checking code. They hold:
     - **the rows** are REQ-SEC-521's list, and no row names a sandboxed placement;
     - **the sidecar rows, statically.** The starter's source starts one process by a plain `fork` with the spawn-environment options, and imports no sandbox (T59's static case, `egress/test/sidecar.test.ts:142–156`);
     - **the sidecar rows, at run time.** The running child is the plain Node binary under the test process, with no sandbox launcher in its ancestry, and the same pid answers both ports (`:157–169`);
     - **the custody roots.** For each placement kind `compileAuthority` compiles a profile for (`PLACEMENT_KINDS`, `compile.ts:35`), under a host configuration whose protected roots are the sidecar's keystore and custody roots, `custodyDenials` finds no denial missing (`authority/src/custody.ts:52`). So both roots are outside every compiled profile. A keystore configured with a root inside a workload root is refused `custody_root_in_workload` (`config.ts:133–150`; ADR-140).
   - **Mutants.** Each of these fails the checks: a broker row placed in a sandbox; a compiled profile missing a root's deny; the starter launching through a wrapper.
   - **For later tickets.** T94c's composed REQ-SEC-521 check (D-T59-5) re-checks the table. The ADR names the hand-off.

   (REQ-DX-110)
4. **The custody report record** (D-T32-5; T94 ruling 1's "an additive `contracts` source"; T94a ruling 1, point 2).
   - **The form: `secrets.bindings.bound` revision 2, which every composed run states at admission.**
     - S4:491 records `secrets.bindings.bound` "at run admission, after `authority.grants.bound`", in the header group, at C0. S4:1007 says the run headers carry `keystore.custody` inside it, "so every run states the custody its content and credentials had". ADR-212's Consequences and D-T32-5's dated note of 2026-11-17 leave the report to this ticket, additively.
     - Revision 1 requires `bindings` to hold at least one entry (`minItems: 1`, `sources/egress.ts:357`). Revision 2, `heniochos/secrets-bindings-bound@2`, holds revision 1's members with `bindings` at `minItems: 0`, plus the custody report. Revision 1 stays byte-identical.
     - So a run that binds no credential still states revision 2, with an empty `bindings` list and the custody its content keys had.
     - This is the form T66 used for `model.call.requested` revision 2, which kept `contracts` additive (chain notes, T66), and T65 for the `kernel.retry.*` revisions (`kind-fields.json` versions `[1, 2]`).
   - **The report's source.** A new bounded `contracts` source holds the report: placement, provider per key class (in `KEY_CLASSES` order), escrow profile, KEK epoch, roots and the ledger-backup verdict.
     - These are the members of keystore's `CustodyReport` (`custody.ts:98–110`; ADR-140), and a test holds `custody()`'s answer valid against it.
     - It holds at most two roots, the keystore and the custody root (`custody.ts:106`). Each path is capped as the ADR names, with bounded evidence, where `ProtectedRootSchema`'s evidence list has no upper bound (`sources/custody.ts:123–136`). The generator refuses an unbounded body (`generate.mjs:255–262`).
     - The cap matters: a string costs six bytes per code point of its `maxLength` (`bound.mjs:5, :208`), so one root at the shared 4,096-character path bound would cost 24,576 B alone.
     - The ADR names its id and subpath. It is exported where the semver gate sizes it additive.
   - **The bound.** Revision 2's derived `maxBodyBytes` fits one store record of 65,536 bytes, ADR-212's rule for this kind.
     - The roots' cap comes first. Only if revision 2 still does not fit does it take a lower bindings cap of its own, with `bind` refusing past it as `bounds_exceeded` (`client.ts:541–549`).
     - The ADR records each bound.
   - **No new kind.** A `kind-fields.json` entry must name a registered kind (`generate.mjs:196–199`, `kind-unregistered`), and the registry has no per-run custody kind. Its `keystore.*` kinds are custody lifecycle facts (S4 §5.8), D-T50-4's, which T94f owns. The entry's basis is updated to name revision 2 and its report in place of "the custody report (S4:1007) is T94's (D-T32-5)", and to read "bindings at least 1" as revision 1's.
   - **The producer: egress's `bind`, for both records.**
     - `egress` owns `secrets.*` (`client.ts:540–590`; `records.ts:41–58, :81–82`). `bind` records revision 2 when its client is given the report through one seam the ADR names. The gate sizes a new member of `BrokerClientDeps` or `EgressBrokerHandle` `signature-changed` (`tooling/api/semver.mjs:175–181`), so `egress` likely moves 0.3.0 to 0.4.0, and `sdk`'s `egress` peer range follows. Without the report, it records revision 1 exactly as today.
     - **The zero-binding record.** Given the report, `bind` accepts an empty list and records revision 2 with `bindings: []`. Today it refuses an empty list as `bounds_exceeded`, "a run binds from 1 to 16 credentials at C0" (`client.ts:541–549`), and revision 1's schema could not hold one (`sources/egress.ts:357`). The broker's `bind` op already answers an empty list `bound`, with `resolved: []` (`broker.ts:927–952`).
     - So one call at admission states every run's record, binding or not, and no sibling call is needed. Without the report, an empty list is still refused as today. The ADR states whether an empty list keeps the content check (`client.ts:550–559`).
     - The composition binds that seam to the content writer's keystore port's `custody()` over the sidecar channel (`keystore.ts:179–180, :657–658`).
     - `SECRET_EVENT_SCHEMAS` is keyed by kind (`records.ts:41–58`). It gains a revision-2 schema ref beside the kind's revision-1 entry, in the form the ADR names, which a test holds equal to its committed schema. `credentialCensus` (`secrets.ts:506–522`) reads both revisions.
   - **The test.** It runs in `sdk`'s suite, because `egress` cannot import `keystore`. It runs over the real SQLite ledger store, the real sidecar and the keystore port, through `bind`, on runs the store created with `egress` among their producers. It holds:
     - **a one-binding record:** the store accepts `secrets.bindings.bound@2` as the registered kind, the record validates against the committed schema, and it reads back with its binding and the report: placement `sidecar`, provider `kek-file` per class, `no-escrow`, the KEK epoch, the two roots and `ledgerBackup` `unverified`;
     - **a zero-binding record:** `bind([])` with the report commits revision 2 with `bindings: []` and the same report, which the store accepts and the schema validates;
     - with no report given, revision 1 is recorded exactly as today, and `bind([])` is still refused `bounds_exceeded`;
     - a report missing a member is refused before any record.

     `egress`'s own suite holds the revision-2 drafts, with one binding and with none, over its stand-ins. The run ledger names the content port it binds for the path prefix.
   - **Semver.** Both new sources are registered after every other source in `schemaSources` (`contracts/src/schemas.ts:204–264`), as T66's revision 2 is, so no earlier type's printed form changes (`sources/bodies.ts:544–556`). The likely verdict is additive, as T66's 0.29.2 was, so every `contracts` peer range stays `^0.34.0`. If the form sizes major, the worker stops and returns to the coordinator (T94 ruling 1, "THE SEAM AND THE RECORDS", item 5). `egress` and `keystore` take the versions the gate sizes, and `sdk`'s peer ranges follow.
   - **What stays outside this ticket.**
     - T94c binds revision 2 to every composed run (T94a ruling 0, point 1, as ruling 1 amends it). D-T32-5's how-to-verify starts "Every composed run records the custody report", and there is no composed run before T94c.
     - `bind`'s group: the ledger's header group admits five kinds only (`header.ts:1–10, :31–37, :66–89`), so `bind` commits in the run's next group. The ADR records S4:491's "header group" against that, for REC.2.
5. **The policy-file reader** (T94 deliverable 4 (moved); T94 AC4 (moved); OQ-21 A; SD-200).
   - **One exported function**, assembly code under `src/defaults/`. The ADR gives its name, for T95 (T95 deliverable 7, AC7).
     - Its module reads the file system (`node:fs`). Beside T94b's host port, it is the one `sdk` module that does, and T94b's scan admits it (T94a ruling 1, point 4 (c)). The ADR names the module.
   - **Its input.**
     - The files, each a layer, `operator` or `user`, with an absolute path its caller gives: T94b's host port (D-T85-3) or T95's flows. The reader resolves no `~`, reads no environment variable and calls no `homedir()`.
     - Its dependency is the YAML parse seam `YamlParser` (`compose/seams.ts:35–48`). A composition injects `documents-yaml`'s `createYamlParser`, for example with `YAML_DEFAULTS` (`documents-yaml/src/index.ts:80–82, :95–119`; REQ-DX-106).
   - **Parsing.**
     - A `.json` file is parsed by `JSON.parse` with no reviver, so as data only.
     - A `.yaml` or `.yml` file is parsed through the injected parser, whose refusals keep the seam's codes (`YAML_REFUSAL_CODES`: tags, anchors, aliases, merge keys, several documents and the bounds).
     - Any other suffix, or a YAML file with no parser injected, is refused typed.
     - Each file is bounded before it is parsed; the ADR names the cap and its code.
     - A missing file is an absent layer, since `AuthorityConfig.policies` is optional (`admit.ts:81–87`); the ADR records this reading for REC.2. Any other read failure is refused typed.
     - An absent operator file lifts the operator's ceiling on user grants, since the user-within-operator rule applies only with an operator layer present (`policy.ts:763–766`). So the reader's output names each absent layer, and the ADR records it.
     - No refusal's reason carries the file's content.
   - **Its output** is the host's layers as `PolicyLayerInput` entries (`policy.ts:528–531`), for `AuthorityConfig.policies`, with the names of the layers whose files were absent.
   - **The reader adds no policy rule.**
     - `createAuthority` parses each document with `parsePolicy` and refuses at `["policies", i, "document", …]` (`admit.ts:180–211`; `policy.ts:268–274`).
     - `resolvePolicy` applies T30's fixed precedence: operator, user, definition, repository (`policy.ts:1–14, :37–41`).
     - A run's definition and repository layers are `RunAdmission.layers` (`admit.ts:110–123, :370–378`), never the reader's output.
   - **Refusals.** Each is typed, with a non-empty path that names the file by its layer. Its code is the YAML seam's, `parsePolicy`'s or the construction convention's (`factory.ts:49, :69`). A new code is used only where none fits, and the ADR names it.
   - **The tests,** over files in per-test temporary roots only:
     - an operator and a user file in JSON, in YAML through the real `documents-yaml` parser, and one of each, each reaching `createAuthority`;
     - T30's precedence:
       - an operator forbid prevails over a user grant;
       - a user grant within the operator's grants is resolved with origin `user-policy`;
       - a user grant beyond them is refused `widening_layer` (`policy.ts:582`, :760–772) at `admit` (`admit.ts:398–402`), with an operator file present, as D-T64a-1's widening cell;
       - with the operator file absent, the output names the operator layer absent, and the same user grant is not refused;
     - malformed files, each refused with its typed code and path:
       - a JSON syntax error;
       - a YAML tag, anchor or merge key;
       - a `$include` member (`policy_executable`);
       - interpolation (`policy_interpolation`);
       - a fake credential value (`policy_secret`);
     - **reads only what it is given.** A census in T85's `fsCensus` form (`deployment/test/fakes.ts:170–205`) shows the reader opens exactly the given files;
     - **no part reads for policy:**
       - while `createAuthority` and `admit` run over the reader's output, the census records no file-system call under the temporary root, and a trapped environment records no read;
       - a source scan finds no `node:fs` import and no `process.env` in `packages/authority/src` (`policy.ts:1–14`: "`authority` reads none");
       - a stand-in that reads the file after the reader fails the census.

   (REQ-DX-110)
6. **Host safety** (START's rules).
   - **No network and no model call.** Every request that crosses the broker targets a loopback stub the test starts. Every new test file loads a no-network guard first. T94's guard (`packages/sdk/test/no-network.ts`) refuses every connection, loopback included, so the files whose tests connect to the broker's listener load a second guard this ticket adds in egress's form, which admits loopback IP literals only (`egress/test/no-network.ts:1–8`). The sidecar child is the real entry under the spawn-environment options and loads no test guard; its only dial is the broker's, to a loaded route that names the loopback stub by IP literal.
   - **No real home, environment, policy files or OS keychain.** Custody's provider is `kek-file`, the only one C0 admits (`keystore/src/config.ts:21–37`). Keystore and custody roots, policy files and the ledger store are under per-test temporary roots, and are removed after.
   - **Fake credentials only** (`fakeCredential`, T3's convention).
   - **Children.** A child is killed only by the test that forked it, and teardown kills only that test's own children, by pid.
   - **The scan.** A source scan of this ticket's new `src` and `child` files finds no `homedir` or `userInfo` identifier, no `process.env` reference and no literal that starts with `~`. With a `homedir()` call put into the reader, the scan fails.
7. **The seam with T94, and the stop rule** (T94 ruling 1, "THE SEAM AND THE RECORDS"; T94 ruling 2, "T94 KEEPS").
   - **T94 owns:**
     - deliverable 1: the namespace re-exports of row 52's C0 entry points and the assembly code, with its `production: true` compile (D-T76-3);
     - AC1, AC5's digest half and the published component list;
     - REQ-KRN-231 whole, and REQ-DX-110 and REQ-DX-330 as parts;
     - AC8's ADR for SD-164's surface half;
     - the rows D-T93-4 and D-T26-1 (noted).

     The census, its mutants and krn-224's conversion are T94g's (T94 ruling 2), and krn-224 keeps its pending `sdk` reading until then.
   - **This ticket adds:**
     - the entry and its starter, the env-import intake, the placement table, the reader and its tests;
     - `keystore`'s custody read;
     - the report's `contracts` source and the revision-2 body;
     - `egress`'s revision-2 draft and schema ref, its client seam, `bind`'s empty list when given the report, and `credentialCensus`'s reading of both revisions;
     - `secrets.bindings.bound`'s versions and basis in `kind-fields.json`;
     - `sdk`'s `package.json` `files` entry;
     - the two ADRs and the records.

     Each new `sdk` export is classed in ADR-296 decision 3's table: the starter and the reader, with their types, as assembly code, and the placement table as definition data. T94's no-mechanism check holds that table exactly (`test/reexports.test.ts:121–165, :195–206`), so this ticket adds its exports to the `DATA` and `ASSEMBLY` sets, and its ADR lists them.
   - **It changes none of these:**
     - any export, value or test assertion T94's ADR names, beyond adding this ticket's exports to the re-export surface in T94's form;
     - the default compositions, the census (T94g) or `LiveCoreComposition` (T94b);
     - any `src` under `kernel`, `ledger`, `authority`, `budget`, `deployment`, `documents-yaml`, `sandbox`, `compose` or `testkit`;
     - in `contracts`, anything but the two additive sources and their regenerated outputs;
     - in `keystore`, anything but the custody read;
     - in `egress`, anything but revision 2's draft, its schema ref, the client seam, `bind`'s empty list when the report is given, and `credentialCensus`'s reading;
     - in `sdk`'s entry, anything but hosting the two modules and the env-import intake: its `SecretSource` composes the taken values with custody's read and adds no other rule;
     - `tooling/registry/kind-fields.json`, except `secrets.bindings.bound`'s versions and basis;
     - `sdk`'s dependency edges; its `egress` and `keystore` peer ranges follow the versions the gate sizes;
     - `package-graph.csv`, or `pnpm-lock.yaml` beyond what the edges T94 landed already hold;
     - a kind other than `secrets.bindings.bound`'s versions.
   - **The stop rule.** If this ticket would need any change outside these, the worker stops and returns to the coordinator before writing code around it. The likely cases are:
     - `sdk` at T94's close lacks the `keystore`, `egress`, `documents-yaml` or `ledger` edge;
     - a name T94's ADR gives is missing, or behaves otherwise than the ADR states;
     - the `contracts` form sizes major;
     - revision 2 cannot fit one store record with at most two capped roots and any bindings cap of at least 1;
     - custody's read could answer only over a frame;
     - T94b's starter, intake or custody-port names differ from the ones T94a's ADR gives;
     - the reader needs a rule `authority` lacks.
8. **Records.**
   - Two ADRs (AC8).
   - **The deferral rows** (AC9):
     - D-T32-5 takes a dated note with the record's evidence, one binding and none, and names the split. It does not flip: T94c binds revision 2 to every composed run, by the coordinator's ruling 0 for T94a (point 1, as ruling 1 amends it; deliverable 4);
     - D-T59-5 takes a dated note with the hosting half's evidence, and stays OPEN for T94c and T97;
     - the D-T94 row of moved items takes a dated note naming this ticket's items and their evidence, with no flip; the last insert of the split closes it;
     - D-T85-3 (T94b's) takes a dated note naming the starter, what it returns for the supervisor's custody port, and the env-import intake;
     - D-T64a-1 takes a dated note: T94a meets D-T64a-1's widening cell with a widening user-scope file (ruling 0). The workspace-or-project-layer clause (T64 AC8) and the rest stay T94c's;
     - D-T32-4 takes a dated note naming the kind and revision where each run's custody record now lives, for T121.

     None of these flips, and no row is deleted.
   - **No leg row of its own.** REQ-DX-110's LV-01 leg row is opened by the ticket that closes REQ-DX-110, which is T94g by T94 ruling 1. This ticket's PR names its part.
   - **The move.** The run ledger and the PR body record it: T94's deliverables 3 and 4, AC3, AC4, AC8's ADRs for SD-182 and SD-200, the custody report record, D-T32-5, and D-T59-5's hosting half, with REQ-DX-110 as a part. They moved by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), with T94a's rulings 0 and 1 (`2026-11-28-T94a-ruling-0.txt`, SHA256 `eef1caf8bac3439978887158fc990c164f93b7d48470f7e1270db33bc1758e13`; `2026-11-28-T94a-ruling-1.txt`, SHA256 `5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f`).

## Out of scope

- **Everything T94 keeps** (T94 ruling 2, "T94 KEEPS"): the re-export surface and the default compositions' assembly, AC5's digest half, the hand assembly and the published component list.
- **The other inserts of the split:**
  - T94b:
    - `LiveCoreComposition`'s seven §3.2 fields, the `keystore` and `egress` fields over this sidecar among them;
    - the supervisor's start order, and its custody port over this sidecar, with its generation and token checks through the keystore port's `mac`;
    - the production host port (D-T85-3), the take of the imported secrets that it hands this ticket's intake, the implementation digests (T94 ruling 2), and the macOS backend wiring (D-T61-4);
    - the model route's brokered handle (T94b ruling 0, item 3);
  - T94c:
    - D-T59-5's bindings half: the in-child `leases` and `estimate`, `renew`, `interrupt`, the decider's deps, `keyed`, `append`, the restart with `appended`, `compileBindings`, `bind` on the composed run, `fingerprints`, `mint` and `revoke`, `admitCredentialHandle` and every credential handle but the model route's, `content`, the reflection revocation, and the composed REQ-SEC-521 check, which re-checks the placement table;
    - the binding of revision 2 to every composed run (T94a ruling 0, point 1, as ruling 1 amends it), and the rest of D-T64a-1 beyond its widening cell;
  - T94d to T94g: their rows. T94g holds the census and its mutants, krn-224's conversion, the `sdk` docs page, which documents this ticket's exports, and the S0 stage.
- **Earlier parts:**
  - the custody module and its report: T32 and T50;
  - the broker module and its child: T59;
  - the secret broker and `secrets.bindings.bound` revision 1: T60;
  - `policy@1` and its layers: T30;
  - `createAuthority` and the custody denials: T49;
  - `documents-yaml`: T27;
  - the supervisor: T85.
- **Later:**
  - the `keystore.*` custody kinds: T94f (D-T50-4);
  - the reference agent's use of the reader: T95;
  - the egress kit's `BROKER_CASES` and `SECRET_CASES`: T97;
  - the policy files' own protected-path probe: its owners (S3 AC-S3-11).
- **The live closures:**
  - REQ-DX-110 on LV-01 (T101, then T121);
  - REQ-SEC-418 and REQ-SEC-521 on LV-05 (T104, then T121; D-T59-4, D-T59-1);
  - the custody roots and records on LV-08 (T107 and T121; D-T32-3, D-T32-4).

## Acceptance criteria

- [ ] AC1 — T94 AC3 (moved), its first two clauses (deliverables 1 and 2).
  - The starter forks one child running the entry, under the spawn-environment options. A process census finds exactly that one child.
  - The keystore port and the broker client share it: `custody()` reads placement `sidecar`, and the broker handle's pid is the child's.
  - A one-child-per-module mutant fails.
  - SIGKILL on the child has these effects within one bounded wait, with nothing falling back to a direct connection:
    - custody refuses `custody_unavailable` and zero-fills held keys;
    - the broker client reads `unavailable`, and `routeBase` and `load` refuse `egress_unavailable`;
    - the listener refuses connections, and the lifecycle drafts read `started`, `ready`, `crashed`.
  - Two brokers connect in turn over the one child, with custody open and its pid unchanged, and the serve-once mutant fails.
  - Closing the channel from the orchestrator's side ends the child.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC2 — T94 AC3 (moved), its third clause (deliverable 3).
  - The placement table's rows are REQ-SEC-521's list, each in the orchestrator or the sidecar, none in a sandbox.
  - The static scan and the run-time ancestry check hold for the sidecar rows.
  - `custodyDenials` finds no denial missing in any profile `compileAuthority` compiles over the sidecar's roots, and a keystore root inside a workload root is refused.
  - Each of the three mutants fails.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC3 — D-T59-5's hosting half (deliverables 1 and 2).
  - The broker's `deps.secrets` is the entry's `SecretSource`: custody's read inside the sidecar, with the env-import intake's values.
  - A credential put through the keystore port resolves in `bind` as `resolved`, with custody `keystore`. One never put resolves `secret_unavailable`, and `PROVIDER_API_KEY`, put and resolved through the sidecar, resolves. A value passed through the intake resolves with custody `env-import`. A request reaches the loopback stub with the value in its slot only.
  - No frame the test process receives, no draft and no record carries the value, and custody's frame dispatcher still refuses a secret read.
  - With the binding removed, `bind` records `secret_unavailable`.
  - The ADR lists the in-child deps left to T94c.

  *(deterministic · layer: fixture-verified)*
- [ ] AC4 — D-T32-5's record (deliverable 4).
  - `secrets.bindings.bound@2` and the report's source are committed, with `kind-fields.json` at versions `[1, 2]`. The derived bound fits one store record, and `registry:check` and `schemas:check` read no drift.
  - Over the real SQLite store and the real sidecar, `bind` given the report commits revision 2, both with one binding and with none (`bindings: []`). Each validates and reads back with every member.
  - Without the report, revision 1 is recorded exactly as today, and an empty list is still refused `bounds_exceeded`.
  - The report holds at most two roots, each path capped as the ADR names.
  - The semver gate sizes `contracts` additive.
  - `custody()`'s answer validates against the report's schema.

  *(deterministic · layer: fixture-verified)*
- [ ] AC5 — T94 AC4 (moved) (deliverable 5).
  - Operator and user policy files reach `createAuthority` as `policy@1` data with T30's layer precedence: JSON as data, and YAML through the injected `documents-yaml` parser.
  - With an operator file present, a widening user-scope file is refused `widening_layer` at `admit`, as D-T64a-1's widening cell. With it absent, the output names the operator layer absent.
  - A malformed file is refused with a typed reason and a path naming its layer.
  - The census shows the reader opens only the given files, and that nothing in `createAuthority` or `admit` touches the file system or the environment. The source scan of `authority/src` holds, and the stand-in reader fails the census.
  - The reader is one exported function.

  (REQ-DX-110) *(deterministic · layer: fixture-verified)*
- [ ] AC6 — Host safety (deliverable 6).
  - The source scan holds, and the `homedir()` mutant fails it.
  - Every root is temporary, every new test file loads a no-network guard, and the sidecar's only dial is to the loopback stub its loaded route names.
  - No test kills a child it did not fork.

  *(deterministic · layer: fixture-verified)*
- [ ] AC7 — The seam (deliverable 7).
  - A `git diff` against T94's close shows changes only where deliverable 7 allows them.
  - Each new `sdk` export is under `src/defaults/` and is classed for T94's AC1. plat-410 reads no `sdk-non-reexport`.
  - T94's tests pass unchanged, except an export list they hold. krn-224's `sdk` reading is as T94 left it (pending; ruling 2).
  - If the stop rule fired, the run ledger records the stop and the coordinator's ruling.

  *(deterministic · layer: fixture-verified)*
- [ ] AC8 — T94 AC8 (moved): the ADRs for SD-182 and SD-200, the next free numbers after T94's.
  - **SD-182's** records:
    - the one custody+broker sidecar entry point, on the basis of S4:314, S4:890 and REQ-SEC-418;
    - the entry, the starter and what it returns for T94b;
    - the frame tags and the lifeline;
    - the fresh `serveBroker` after each close, and the one-run-at-a-time limit, for T94c and REC.2;
    - the custody read and its additive form;
    - the env-import intake: its frames, its `SecretSource`, which source answers a name both hold, its lower-assurance reading (S4:346, S4:969), and why it adds no mechanism to `sdk` (REQ-DX-110) beside `keystore`'s `env-import` provider (`config.ts:21–37`), for REC.2;
    - the in-child deps and their binders;
    - the placement table and its basis;
    - the custody report's form (revision 2, S4:1007), with the rejected header-group alternative, its two-root bound and path cap, its producer seam and `bind`'s empty list;
    - the reading of S4:1007 that every composed run states revision 2 at admission, with an empty `bindings` list when it binds no credential, by the coordinator's ruling 1 for T94a (point 2).
  - **SD-200's** records:
    - the OQ-21 answer: the `sdk` composition reads the policy files through one reader, which T95 consumes;
    - its input, JSON data-only and YAML through the injected seam;
    - the absent-file reading and the absent layers the output names, the size cap, each refusal's code and path, the reader's module as `sdk`'s one file-system reader beside T94b's host port, and the no-part-reads census.
  - Each notes that T94's contract held these items, and that they land here by the coordinator's ruling 1 for T94 of 2026-11-28 (`2026-11-28-T94-ruling-1.txt`, SHA256 `a9ba588a2a60193f926cc012cd5aaff631c25ff50aa4844363fff83ff0cb91d0`), as T94a's rulings 0 and 1 settle them.
  - Each point where the spec, S3 or S4 is silent is marked for REC.2.

  *(agentic · layer: engineered)*
- [ ] AC9 — The records (deliverable 8).
  - D-T32-5, D-T59-5, the D-T94 row, D-T85-3, D-T64a-1 and D-T32-4 each take their dated note, with no flip.
  - D-T32-5's note names the split: T94c binds revision 2 to every composed run (T94a ruling 0, point 1, as ruling 1 amends it).
  - D-T64a-1's note reads: T94a meets D-T64a-1's widening cell with a widening user-scope file (ruling 0). The workspace-or-project-layer clause (T64 AC8) and the rest stay T94c's.
  - The PR and the run ledger record the move with the paths and SHA256s of T94 ruling 1 and T94a's rulings 0 and 1, and name REQ-DX-110's part.
  - No row is deleted.

  *(agentic · layer: engineered)*
- [ ] AC10 — The gate passes on the final tree in the build's forms:
  - forced typecheck;
  - the forced matrix on both Node lines;
  - `pnpm format:check` and a whole-tree `pnpm lint`, both exit 0:
    - new and changed code follows `docs/contributing/style.md`;
    - its only directive form is `// eslint-disable-next-line <rule> -- <reason>`, never for the correctness class;
    - each directive or `prettier-ignore` comment it adds is listed in the PR body under `## Lint and format exceptions`;
  - `pnpm lv11`, red only on the findings the latest boundary recorded as expected, with krn-224's `sdk` reading as T94 left it (pending; ruling 2) and plat-410 reading no `sdk-non-reexport`;
  - `pnpm api` drift and semver: `contracts` additive, and `keystore`, `egress` and `sdk` as the gate sizes them, with each dependent peer range following;
  - `pnpm registry:check` and `pnpm schemas:check`, each with no drift;
  - both sweeps;
  - `check-build-memory.sh . --staged` before the closeout commit.

  The PR records the size against this budget, read at up to 1.75 times, with a per-deliverable breakdown. *(deterministic · layer: fixture-verified)*
- [ ] verification green; every new behaviour has a test that fails if it is removed; requirement ids stamped in the PR; anything not automatically verifiable is a `DEFERRALS.md` row with its compensating control; ADRs written for every deviation and owned decision; `BUILD_INDEX.md` row and `LEDGER.md` advanced; operating clauses met — dates from the clock, PR checks read and recorded, AC layers stated, no living-record pins, protected records only appended, gate words verbatim, harness in the run-ledger header. *(agentic — the universal phase-gate AC)*

## Requirement IDs to satisfy and stamp in the PR

This id moved here as a part, with T94's deliverables 3 and 4 (T94 ruling 1, "MOVES TO SEVEN RUN-TIME INSERTS", and seam item 3). The manifest's generated index keeps it at T94 (Notes). This ticket stamps it as a part, naming what it holds: the sidecar entry point and the policy-file reader, as `sdk` assembly code adding no mechanism. T94 and the other inserts stamp their own parts, and T94g closes it.

REQ-DX-110

## Cross-cutting invariants

From `docs/tickets/00_MANIFEST.md § Cross-cutting invariants`, by name:
- **library of parts**: compositions use public exports only; the custody read is `keystore`'s, never `sdk`'s; the entry sits outside `src/` with no import-time effect; the YAML parser is injected;
- **enforced safety by default**: the broker and the keystore run in a child of the orchestrator, outside every sandbox. Killing it leaves no network and no custody, never a fallback. The custody roots are denied in every compiled profile;
- **one ledger identity**: the custody report is a registered kind's revision, which every composed run states at admission, recorded by its owner through the run's own groups;
- **secrets**: no frame returns a value. Values travel only into the sidecar, through custody's `secret.put` and the env-import intake, and never on argv or in the environment. They are read only inside the sidecar, and fixtures hold fake credentials only;
- **live-first acceptance**: no LV-01, LV-05 or LV-08 cell is claimed from fixtures;
- **reserved strings**: the kinds, codes, frame tags and schema ids exactly as registered;
- **precedence and the settled-wording table**;
- the **public-API conventions** (T2) and the **graph rules** (T8).

## Operating clauses

- Cited from `docs/tickets/00_MANIFEST.md § Operating rules`; the gap table has one row per clause.

## Notes

- **Shared decisions owned** (moved from T94, each recorded in an ADR):
  - SD-182, the custody+broker sidecar entry point, which composes the keystore custody module and the egress broker module (S4:314, :890; REQ-SEC-418);
  - SD-200, the policy-file reader of the compositions (OQ-21), consumed by T95.
- **ADR consumers:**
  - T94b: the supervisor's custody port, the two §3.2 fields, the env-import hand-over and its scan of the reader's module;
  - T94c: the bindings half, revision 2 on every composed run, and the composed REQ-SEC-521 check over the placement table;
  - T94g: the docs page;
  - T95: the reader;
  - T97: the egress kit;
  - T98, whose isolated children reach keys through the sidecar;
  - T100 and T104: the leg harness and LV-05;
  - T107 and T121: LV-08;
  - REC.2.
- **Shared decisions consumed:**
  - SD-001, SD-004 (T1); SD-146, SD-147, SD-148 (T2); SD-024, SD-026, SD-175 (T3);
  - SD-045 (T8); SD-053 (T27); SD-106 (T30); SD-122 (T32); SD-112, SD-113 (T49);
  - SD-100, SD-190 (T59); SD-101, SD-102 (T60); SD-017 (T85); SD-164 (T94).
- **Kit:** none of its own. `sdk` is a composition; its census and its S0 stage are T94g's (T94 ruling 2).
- **The requirement index** (form A, as the recent inserts use it):
  - `00_MANIFEST.md`'s index is generated, and it keeps REQ-DX-110 at T94;
  - this ticket lists it, so the validator's one `reqindex` warning falls on this file, and the coordinator records it in the accepted-warnings list;
  - T94's file has none, since the index assigns the id to T94;
  - each later insert of the split takes its own warning.
- **The custody record's form** (T94a rulings 0 and 1).
  - The alternative was the run's header group: a member of `RunHeader` carried on `ledger.run.created`, as T64 added `effectiveEnvelope`. That route sized `contracts` breaking (0.28.0, every peer range; chain notes, T64), and changes `ledger`'s header group (`header.ts`). It is not needed.
  - Revision 2 is additive and is S4:1007's placement. With `bindings` at `minItems: 0`, every composed run states it at admission, a run that binds no credential included, as S4:1007 asks: "so every run states the custody its content and credentials had" (T94a ruling 1, point 2).
- **The routing of D-T32-5's composed-run clause.** It is T94c's by the coordinator's ruling 0 for T94a (`2026-11-28-T94a-ruling-0.txt`, SHA256 `eef1caf8bac3439978887158fc990c164f93b7d48470f7e1270db33bc1758e13`), point 1, which ruling 1 (`2026-11-28-T94a-ruling-1.txt`, SHA256 `5566ed780b70f3f38b5fec6ef043d3663988bc93010bcc26a0d0222a822a042f`) amends to read "T94c binds revision 2 to every composed run".
- **Anchors to re-confirm at build time:**
  - the code lines in § Load, at T94's close;
  - T94's ADR names, sdk's edges, and its no-network module;
  - T94b's names for the starter's return, the intake and the custody port, against T94b's contract;
  - S4:314, :315, :346, :491, :699–703, :890, :969 and :1007; S3:543–550 and :567–575; S2:1126; U1:1366.
- **Hints from earlier gates** (not requirements):
  - **Spawning.** Fork with the absolute Node path the test runs under, and the spawn options `startEgressBroker` uses. A forked child resolves `@heniochos/*` from the built `dist`, so the build runs first.
  - **Kill timing.** After a kill, wait for `exit`, then one more tick, before the closed-state asserts (`egress/test/sidecar.test.ts:106–110`).
  - **The glossary lint** splits each exported name into words. It refuses a bare "session", "runtime", "envelope" or "manifest" (chain notes, T93a), so name the new exports with that in mind. `scanPublishedText` refuses a bare `@name`.
  - **New test files** import the package's no-network module first, where it has one. A new async type export is declared in the package's API policy (chain notes, T90).
  - **Binaries and directories.** Name binaries by absolute path and check `pwd` inside the worktree. Never use `npx`, a package-manager exec, or `cd` in an env script, and never use `..` in a redirect target.
  - **Disk.** A final gate wants at least about 12 GiB free (chain notes, T61 and T69).
- **Size.** This contract's figures give about 1,350 to 1,700 changed lines raw, with a centre near 1,540, the loopback guard (deliverable 6, about 40) included.
  - The plan check said about 1,000: D3 about 500 (the entry, starter and table about 280; their tests about 220) and D4 about 350 (the reader about 120; its tests about 230).
  - By file:
    - `sdk` `src/defaults/` and `child/`: the starter about 45, the entry with its fresh-broker loop about 40, the env-import intake and its `SecretSource` about 50, the table about 70, the reader about 140, and the re-exports about 10;
    - `keystore`'s custody read: about 40, with about 60 of tests;
    - the `contracts` sources: about 60, with the generated files not counted;
    - `egress`'s revision-2 draft, schema ref, client seam, empty list and `credentialCensus` reading: about 55, with about 80 of tests;
    - `sdk`'s tests:
      - the sidecar's one-child, two-brokers, kill and secret-path cases, with the intake, about 290;
      - the placement table, about 120;
      - the custody record over SQLite, one binding and none, about 130;
      - the reader, about 270;
      - the host-safety scan, about 40.
  - Recent tickets ran 17–90% over their plan checks. T93a landed about 1,369 against its own plan check's 1,090, and T93 about 1,103 against 885 (chain notes).

  Read at 1.75 times, this budget is about 1,750. That covers the centre only below an overrun of about 14%, so the first cut is likely. If this ticket's own plan check sizes it raw over about 1,750, the worker returns the per-deliverable breakdown, and the coordinator rules on the cut (T94a ruling 1, point 5). The cuts, in order:
  - **First, deliverable 4, the custody report record,** about 300 with its tests: to T94c, or to an insert of its own, by ruling. A ruling that cuts it also drops AC4.
  - **Second, the placement checks that repeat T59's cases** (the static fork scan and the run-time ancestry, about 120), moved to T94c's composed REQ-SEC-521 check. A ruling that cuts them also restates AC2's second clause.
- **Why this is an insert.**
  - T94's plan check sized T94 at about 8,600 changed lines raw, against 1,000 read at 1.75 times (about 1,750).
  - The coordinator accepted the eight-way cut it proposed (T94 ruling 1), and narrowed what T94 keeps (T94 ruling 2).
  - Fresh-context reviews of this contract are recorded under `docs/planning/reviews/` with the insert.

> Amended 2026-11-29 (coordinator, at the insert's commit): by the coordinator's ruling 2 for T94a (`2026-11-29-T94a-ruling-2.txt`, a gitignored work file, SHA256 `1b53eab1ad2aa467e341724d3c40e4e1deaac27d1b5605212265335aee4fbad3`), the env-import intake's holder is a `keystore` export, beside the in-process secret read. It stores the taken values in the sidecar process, hands the broker a fresh copy on each read, answers those names with custody `env-import`, and zero-fills what it holds when the channel goes. `keystore` lists `env-import` as its C0 custody provider (`packages/keystore/src/config.ts:21–37`), and REQ-DX-110 says `sdk` adds no mechanism. `sdk`'s entry keeps only the wiring: its frame tag, routing the starter's values into that holder, and the `SecretSource` that composes the holder's read with custody's read and adds no other rule. Where this contract says the entry holds the values, read that the `keystore` holder holds them, in the sidecar process. Read "in `keystore`, anything but the custody read" as "anything but the custody read and the env-import holder", and the stop rule's "the env-import intake" as that wiring. `keystore` moves as the semver gate sizes its exports, and the ADR for SD-182 records the holder's placement with its REQ-DX-110 reading.

> Amended 2026-11-30: by the coordinator's ruling 1 for this ticket's worker (`2026-11-29-T94a-worker-ruling-1.txt`, a gitignored work file, SHA256 `a651e057c3b677e9fd24ddff3b1464279710ffa7db6b5e963bc8fc231cd65585`), its first cut was taken. Deliverable 4 and AC4, the custody report record, left this ticket with D-T32-5 whole, so this ticket changes nothing in `contracts`, `egress` or `tooling/registry/kind-fields.json`, and those three items in deliverable 7's lists and stop rule read "no change". Its second cut was not taken. That ruling sent deliverable 4 to T94c; the coordinator's ruling 0 for T94c of 2026-11-29 (`2026-11-29-T94c-ruling-0.txt`, SHA256 `40fb80c12c9bc0fa712c91a04bcdcdcac3d441bc3365ad346761170c309463f8`; point 5; D-T94-1's dated note of 2026-11-30) sends it on to T94e, and the items the text above this note routes to T94c go to four inserts. Deliverable 4 and AC4, with D-T32-5 and the binding of `secrets.bindings.bound` revision 2 to every composed run, D-T59-5's admission clauses, the composed REQ-SEC-521 check over this ticket's placement table, and `admitCredentialHandle` with every credential handle but the model route's are T94e's. D-T59-5's run-time clauses (the in-child `leases` and `estimate`, `renew`, `interrupt`, the decider's deps, a tool placement's `mint` and `revoke`, and the reflection revocation) are T94j's, new at row 95j after T94i, by the coordinator's ruling 0 for T94e. D-T64a-1's composed cells after this ticket's widening cell are T94d's. The one-run-at-a-time limit that deliverable 1 and AC8 record for T94c (ADR-297 decision 3) binds T94c's runs, which use the one sidecar in turn, and T94e's per-run broker. Where the text above this note names T94d, T94e, T94f or T94g, read T94f, T94g, T94h or T94i. Nothing else here changes.

> Amended 2026-11-30: by the coordinator's ruling 0 for T94e of 2026-11-29 (`2026-11-29-T94e-ruling-0.txt`, a gitignored work file, SHA256 `86864443d2c4cd1410ad8ff21f0f1435549d0b7d4d5c145938d672d6adba0498`), point 1, with the letters of its ruling 2 of 2026-11-30 (`2026-11-30-T94e-ruling-2.txt`, SHA256 `7771168a59b2ef7e266bd18b7464528d5555709a02225f6c51741a9ae763659b`), point 5, the in-child `leases` and `estimate` this ticket's deliverable 1 leaves to its binder are T94m's, with `renew` and `interrupt`. The decider's deps, `mint` at a tool placement's dispatch and `revoke` at its settle, and the reflection revocation are T94j's. T94e (`095e_T94e__spend-and-secret-bindings.md`) connects each run's broker and binds `append`, `keyed`, `content`, `compileBindings`, `bind`, `fingerprints`, and the model placement's `load` and `mint`, and lands deliverable 4 and AC4. The credential handle and the composed REQ-SEC-521 check, which re-checks this ticket's placement table, are T94n's, by the coordinator's ruling 3 for T94e of 2026-11-30 (`2026-11-30-T94e-ruling-3.txt`, SHA256 `e3fbafebea9249366d4c1d1a5835f2e6b173f0bbc1dc56d0a8fd950b6a1596c7`), point 1. REQ-DX-110's close and its leg row (:394) are the split's last insert's, T94n's. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 0 for T94o of 2026-11-30 (`2026-11-30-T94o-ruling-0.txt`, a gitignored work file, SHA256 `47f88f1d6866de5ada9303eda55e5747f6ffcc13feba80e26431541dfc8359c3`), the split's last insert is T94o, a run-time insert at chain row 95o of `00_MANIFEST.md`. Where this contract or its notes give the `sdk` docs page (`packages/sdk/README.md`; :409, :561), REQ-DX-110's close or its leg row (:394) to T94i, T94j or T94n, read T94o. Nothing else here changes.

> Amended 2026-12-01: by the coordinator's ruling 2 for T94i of 2026-12-01 (`2026-12-01-T94i-ruling-2.txt`, a gitignored work file, SHA256 `c6c88de637bd3857ef41ee70d851e83fff582f61516752261fed72d92528c1aa`), point 3, the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close are T94k's, the run-time insert at chain row 95k of `00_MANIFEST.md`. Where this contract or its notes give the census, or REQ-DX-330's close, to T94i, read T94k. `sdk`'s S0 stage and the `eval` field stay T94i's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's worker ruling 1 for T94j of 2026-12-01 (`2026-12-01-T94j-worker-ruling-1.txt`, a gitignored work file, SHA256 `205f27ad6e03c9bb4666887f6406d12f6ed10ea678d2f04c0fa8c533d8e7a5ac`), point 1, where this contract or its notes give T94j the decider's deps, a tool placement's `mint` and `revoke`, and the reflection revocation (:619, :621), read T94j.1, the run-time insert at chain row 95j after T94j (`095j_T94j.1__broker-run-time-gates.md`). The approval flows stay T94j's. Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 5 for T94k of 2026-12-02 (`2026-12-02-T94k-ruling-5.txt`, a gitignored work file, SHA256 `7665b5f4111a390eee221a686100295edbcef1444326f5415d09da59e88e5691`), where this contract's note of 2026-12-01 gives T94k the `sdk` census, its missing-binder mutants, krn-224's conversion and REQ-DX-330's close (:625), read T94k.3, the run-time insert at chain row 95k after T94k.2 (`095k_T94k.3__sdk-census.md`) (ruling 5, point 1). Nothing else here changes.

> Amended 2026-12-02: by the coordinator's ruling 6 for T94m of 2026-12-02 (`2026-12-02-T94m-ruling-6.txt`, a gitignored work file, SHA256 `f5976875c083707882059f2588aa0762245c507e05a04e215e413fa5af7a7aaa`), point 1, where this contract or its notes name T94m for the client's `turn` or `interrupt`, the refusal count by turn, the third same-reason refusal's turn interrupt and the cases that reach one, or the in-flight stop (D-T94h-1), read T94m.2, the run-time insert at chain row 95m of `00_MANIFEST.md` after T94m.1 (`095m_T94m.2__turn-and-interrupt.md`). The lease gate, with the in-child `leases` and `estimate` and the client's `renew`, stays T94m's (`095m_T94m__lease-gate.md`). Until T94m.2 lands, no `turn` is pushed and `interrupt` stays unbound. Nothing else here changes.
