# FIX.8 — drafter's notes

Drafted at 4e7eac6c (T100a's insert, on T100's close b6c3decb), read one file at a time from the repository. The contract cites these sections as notes.md § 1 to § 7.

## 1. The finding, re-checked at 4e7eac6c

Every point of T100a's worker return 1 holds at the base:
- **The eval path sets no environment.** `configOf` (`packages/sdk/src/defaults/eval-path.ts:267–297`) builds the config literal at :274–295: instance, version, `implDigest`, `argv` (the case's `tests.command`), `cwd` (the subject's root), `caseOracle`'s `oracleFiles`, `timeoutMs`, the receipt, `minExecuted`, the validator and `onFail`. There is no `environment`.
- **The test command passes it as the whole allowlist.** `TestCommandConfig.environment` is optional (`packages/verify/src/test-command.ts:112`). The attempt's exec passes `environment: { allowlist: { ...c.environment }, exposures: [] }` (:296), so an absent member is an empty allowlist.
- **The macOS start passes exactly that.** `launch` spawns `/usr/bin/sandbox-exec` with `env: { ...run.env }` (`packages/sandbox/src/macos/spawn.ts:68–76`). `buildEnvironment` merges the allowlist with the placement's minted credentials; an eval subject's oracle mints none (ADR-359, FIX.5's ADR-388).
- **The reading.** With no PATH, `/usr/bin/env` searches its built-in default path and exits 127. `observe` (:373–405) reads a non-zero exit with no receipt as `{ kind: "scored", value: { kind: "assertion", value: false } }` (:402–404). So the subject's verify loop scores the task as failed for an instrument that never started.
- **The read roots.** The profile allows `file-read*` on `SYSTEM_READ_PATHS` (`profile.ts:50–64`) and the profile's read allows (:220), and metadata on their ancestors (:221). `process-exec` is allowed whole (:216).
- **The landed forms that work:** `tooling/test/verify-protected.test.mjs:279` and `verifier-sandbox.test.mjs:412` pass `PATH = "/usr/bin:/bin"`; `mcp-sandbox.test.mjs:69–71` computes `NODE = realpathSync(process.execPath)` and `NODE_ROOT = dirname(dirname(NODE))` and grants the root through an `mcp-stdio` placement's workspace.

No requirement is contradicted by giving the command an environment (§ 3 of the contract's Notes, "The spec"). REQ-SEC-108 (:2083) and REQ-SEC-408 (:2155) ask for an explicit allowlist with recorded names, never the parent's environment: the slot is an explicit allowlist the evaluation gives. REQ-EVAL-527 (:3711) asks for a clean environment independent of the subject. REQ-SEC-409 (:2156) is the spawner's, and still runs.

## 2. The slot, its keys and its refusals

**Where it comes from: the eval request.** Three places were weighed.
- **The eval request (chosen).** `EvalRequest` (`eval-path.ts:62–74`) already carries each case's verifier through `verifier(record)`, and the verifier's spec carries the verifier's own clean environment (`packages/evals/src/verifier.ts:97`). Putting the in-loop test's environment beside it means both instruments' environments come from the same caller (the leg driver), per eval, and neither is a property of the engine or of the case.
- **The host's composition inputs (`LiveRuns`).** A member there would bind every eval on that engine, and would sit in the composition's construction. The eval path already discards the host's `verification` for its subjects (`eval-path.ts:303`), so the host's run inputs are not where the test command is made.
- **The operator layer.** A policy-file member for an environment would be a `contracts` or `authority` schema change, which START puts out of scope (DRAFT-BLOCKED if needed). Not needed.

**Its type:** `readonly testEnvironment?: { readonly PATH: string }`, inline, so no new export. The closed key list is in the public type, and the runtime check refuses any other key for a JavaScript caller or a cast.

**Why `PATH` alone.** The ruled case form needs exactly one variable: `/usr/bin/env` must find `node`. A locale is unset, which is deterministic, and the cases print counts. `HOME`, `NODE_OPTIONS` and `NODE_PATH` are refused, because each widens what the command reads or runs. A later key is a later change with its case (D-FIX.8-1 (4)).

**The checks, in `walk`, before the runner is built.** `walk` (:376–445) registers `running` and builds the runner before any subject starts; subjects start only in `runner.run` (:444). A check that throws through `fail` (:119–121) is caught by `run` (:366–369) and answered as a refusal. AC3's code, path and `datasets.get` legs hold the order (`ask` answers before `startRun`, `composed-engine.ts:789–795`, so the run count cannot), and M7 moves the check into `ask` to show that they do.
- **One key**, or the object refused at `["testEnvironment"]`.
- **The value:** a string of 1 to 4,096 characters (the verifier spec's own value bound, `verifier.ts:242–247`), no control character, no span `findCredentials` finds (the spawner's own pattern check, `packages/sandbox/src/macos/environment.ts:58`, made earlier so nothing starts).
- **Each segment:** non-empty, absolute, normal (no empty, `.` or `..` component, no trailing `/` but on `/` itself).
- **Outside the layout root and the host's write grants.** `defaultLayout(host.facts())`'s `root` holds the eval root (`<root>/evals`), every subject's root (`<eval root>/subjects/<operation>`), every verifier's root and the run temps. A host `fs.write` grant (operator or user layer, `permit` or `ask`) reaches every subject's write allows too (`compile.ts:180–186`), so a segment equal to, inside or holding one is refused as well. A PATH directory a subject writes would let it plant a `node` that the box's `process-exec` (`profile.ts:216`) would run, in the oracle's own placement. Every comparison is made under ADR-360's fold (`packages/sandbox/src/credentials.ts:68`); APFS is case-insensitive by default. The check reads the layout and the host's policy layers only, so every branch has a case; a link, or a spelling the fold does not join, is D-FIX.8-1 (5).
- **Not checked here:** a value equal to a bound secret. That needs the run's keyed fingerprints, which exist only once a run's broker does; the spawner checks it at each command (`environment.ts:51–56`), as landed.

**No caller text is echoed.** A refusal names `PATH` and a segment's index only. An unknown key is refused at `["testEnvironment"]`, never at its own name, so a mistaken key (a pasted token, say) never reaches a refusal, a log or a record.

**The carriage.** `Running` keeps the checked copy, frozen. `ask` builds each subject's inputs through `subjectInputs` → `configOf`; a resume takes the cached inputs (`ask` :328–331), so a resumed subject keeps its config. With no slot the spread adds nothing, the config is byte-identical to the landed one, and its `configDigest` is unchanged.

**No hidden default.** The host port's environment reader (`host.ts:59`, the live `process.env` at :231) is never read by the eval path. AC2 runs in a world whose reader holds `PATH` (`live-support.ts`' `world()`), so M2 (falling back to it) fails there.

## 3. The record question

Is the value recorded, where, and in what form?
- **The run's records: names only.** The macOS backend records `ExecCompletion.environment` as the allowlist's and the credentials' names (ADR-215 decision 3; `backend.ts` records `built.record`). The composed run stores the test command's arguments as `{ argv }` only (`composed-run.ts:1559`). The eval path records nothing new.
- **The verification record and the oracle's identity: a digest.** The test command's binding digests the whole config (`test-command.ts:358`), and the task contract's oracle identity holds `configDigest: digest(config)` (`packages/sdk/src/defaults/task.ts:117–126`). Both already cover the absolute `cwd` and `oracleFiles.root`, host paths under the layout root. With a slot they cover the PATH value too. Nothing else holds it.
- **Case content and the dataset digest: never.** The slot is on the request, not in `BenchmarkCase`, so no case, version or dataset digest holds it (worker ruling 1 for T100a, point 1).
- **Committed evidence: never.** AC4 computes the PATH (and its read root, the same directory) at run time from `process.execPath`, and AC6's host-safety list keeps it out of the PR, the run ledger and the ADR (written `<node bin>` where it must be named). T101's note says the same for its leg data and reports.
- **The read root** is host policy data. The grants record (`authority.grants.bound`, whose declared positions include grant paths) holds it in plain form, as it holds every granted path, in every run under that host policy, in the local store only; `sandbox.probe.recorded` holds the admitted profile's digest alone (`packages/sandbox/src/records.ts:46–58`). On a real host the read root is the same directory as the PATH value, so that record holds that path as the host's grant, never as the slot. AC4's scan therefore takes records by kind first (`scan` reports them as one bucket), leaves out exactly that kind and reads every other record; a hit there is a stop.
- **Checked by:** AC1's last leg (a sentinel value in no record or referenced content, fixture) and AC4's `scan` (the real value in no record but `authority.grants.bound`, and in no captured content or request body). If either finds it, the worker stops.

## 4. The read root and the verifier

**The read root needs no change.** `profileFor` (`packages/authority/src/compile.ts:143–170`) puts every permitted `fs.read` grant's include into each placement's read allows (:168), a `dir/**` include as a subtree (:108). The subject's `exec` placement, its oracle (`run-parts.ts:466`) and the verifier (`eval-scorer.ts:264`) each take the host's layers. So a host user- or operator-layer grant `{ kind: "fs.read", scope: { paths: { include: ["<node bin>/**"], except: [] } }, mode: "permit" }` gives the oracle its read root, `<node bin>` being `dirname(realpathSync(process.execPath))`. `enforce.ts:199–213` refuses such a grant only on a backend that cannot confine reads to roots; the macOS one can.
- **Not the workspace form.** `mcp-sandbox.test.mjs` grants the node root through an `mcp-stdio` placement's workspace; on an `exec` placement a workspace root is also a write allow, and the eval path sets the subject's workspace itself (`eval-path.ts:312`).
- **The bin directory, not the install root.** `mcp-sandbox.test.mjs:71` grants `dirname(dirname(NODE))`, the install's prefix. An npm prefix can hold a global configuration at `<prefix>/etc/npmrc`, which may carry a registry token; the credential-file list matches `**/.npmrc` (`packages/sandbox/src/credentials.ts:45`), not that name. `/usr/bin/env` needs only to find `node` in the PATH directory, and the binary needs only itself, so the read root is the bin directory alone. If Node under the box needs its prefix (a dynamic library outside the bin directory, say), the stop clause returns it.
- **The exec grant.** `/usr/bin/env` is a wrapper (`packages/authority/src/literals.ts:61–92`): a permit must name it, and an `opaque` permit matches any decomposed command (:379–383). AC4 grants it in `eval-support.ts`' `grant` form, under `<eval root>/subjects/**`. A narrower prefix rule naming `/usr/bin/env`, `node` and `--experimental-strip-types` is T101's choice for its host.
- **Not proven yet.** No landed case runs a TypeScript file under the box; `mcp-sandbox.test.mjs` runs a `.mjs` file. Node's package-scope lookup for a `.ts` file reads `package.json` files upward from the test, above the workspace, where the box denies reads. The contract's stop clause returns that case to the coordinator rather than widening a read.
- **What it reaches** (D-FIX.8-1 (3)). A host grant is not per placement, so the subject's own commands can read Node's bin directory too, read-only. It holds no secret.

**The verifier needs no change.** Its spec's `environment` is its command's whole allowlist (`verifier.ts:568–576`, "the spec's names only, never the host's or the subject's"), its schema admits `PATH` (:242–247), and the spec flows from `request.verifier(record)` through the scorer's seams (`eval-path.ts:411–424`). `tooling/test/verifier-sandbox.test.mjs:412` passes `PATH` on real sandbox-exec. T100b's spec can pass `{ PATH }`; its `instrumentDigest` then binds to the host's toolchain, as its `cwd` binds it to the layout (D-T94i-1 (4); D-FIX.8-1 (2)). Its host also needs `exec` of `/usr/bin/env` under `<eval root>/verifier/**` and the same read root (ledger lines § 5.6).

**What stays out.** `ts-05`'s stale reward file is T100b's re-anchor question; FIX.8's design does not touch the verifier's clear or its artifacts.

## 5. The landed readers, the census and the kits

Searched at 4e7eac6c, in `sdk`'s, `verify`'s, `sandbox`'s, `evals`', `reference-agent`'s and `tooling/`'s tests, for `configOf`, `TestCommandConfig`, `environment:`, `allowlist`, `evalWorld`, `EvalRequest`, `eval-support` and `.eval(`.
- **The eval path's readers** (`evalWorld`, `EvalRequest`, `eval-support`): `sdk`'s `eval-path.test.ts`, `eval-oracle.test.ts`, `eval-oracle-mutant.test.ts`, `composed-wrapper.test.ts`, `composed-placements.test.ts`, `composed-mount.test.ts` and `reexports.test.ts` (`EvalRequest`'s name, :175). None sets an environment, so with no slot each passes unchanged. `eval-support.ts`' four new members are optional and default to the landed values.
- **`TestCommandConfig` and `configOf` (sdk's own `support.ts` helper, not the eval path's):** `support.ts`, `verification.test.ts`, `census-world.ts`, `composed-strong*.test.ts`, `composed-reexecute.test.ts`, `digests.test.ts`, `compile.snippet.ts`, `strong-support.ts`, and `tooling/test/coding-run.mjs`, `sdk-composed-containment.test.mjs`, `sdk-composed-macos.test.mjs`, `verify-custody.test.mjs`, `verify-protected.test.mjs`, `verify-run.mjs`; `verify`'s `cases.ts`, `protected-cases.ts`, `support.ts`. None reaches the eval path's `configOf`; FIX.8 changes no `verify` type.
- **`allowlist`:** `sdk`'s `composed-mcp.test.ts`, `definition.test.ts`, `mcp-support.ts`, `nft5.ts`; `verify`'s `protected-support.ts`; tooling's `coding-run.mjs`, `front-door.test.mjs`, `kernel-run.mjs`, `mcp-sandbox.test.mjs`, `sdk-composed-containment.test.mjs`, `sdk-macos.test.mjs`, `standalone-witnesses.test.mjs`, `verify-protected.test.mjs`. None reads the eval path's.
- **`reference-agent`:** no source or test reads `EvalRequest` or calls `eval` (`test/legs/catalogue/catalogue.json` mentions an environment only as a condition's text). Its peer range alone moves.
- **The import and host scans:** `live-fields.test.ts:179–183` (no `node:` import outside the host port) and `live-safety.test.ts` (a scan of the listed tests for host reads; the new file joins `TESTS` at :182, building its host through `world()` with every reader injected and no `process.env`).
- **The census.** `sdk`'s `test/census.ts` lists components (`entry(...)`), and neither it nor `census-world.ts` nor `tooling/test/composition-census.test.mjs` reaches the eval path. An interface member is not an entry, so the census passes with no entry added, and krn-224 is unchanged.
- **The kits.** krn-221's member kits run unchanged. AC4 runs in `pnpm test:tooling` (`tooling/vitest.config.mjs`, 120 s a case and hook), inside `pnpm test:matrix` on v24.22.2 and v26.13.0, and in LV-11's plat-100 per line.
- **AC4's expected time.** T94n.3's real cases took 1.0 to 10.9 s each (chain notes). An eval adds the engine's start, one model step through the replay transport, the subject's and oracle's admissions on the real backend, and a fixture scoring run; the `sdk` eval cases carry a 300 s bound for the fixture form under load. About 5 to 30 s per case on each line is expected; past 120 s the worker stops rather than add a whole-tree bound (ADR-214's guarded list).

## 6. The versions

- **`sdk` 0.18.0 → 0.19.0.** `EvalRequest` is exported (`src/index.ts:79`) and reported (`api/index.api.json:484–495`). An optional member on an exported interface is `signature-changed`, the minor digit in 0.x, as FIX.7's `ModelRouteRequest.wrapper` took 0.17.6 → 0.18.0. `api/package.api.json` moves its version line only.
- **`reference-agent`'s peer** `@heniochos/sdk` `^0.18.0` → `^0.19.0` (`package.json:33`), by ADR-340 decision 11; no other package depends on `sdk`, and no example uses it.
- **Unchanged:** `verify` 0.4.2, `sandbox` 0.8.0, `evals` 0.3.0, `authority`, `contracts` and every other package. No source of theirs changes.
- **Re-confirm at T100e's close:** T100b to T100e change no package source (START), so the versions should be as above.

## 7. The size

Raw counts by file, priced at 3.4 times with 2.9 beside it, source and cases apart.

| file | raw | at 3.4 | at 2.9 |
|---|---|---|---|
| `sdk` `src/defaults/eval-path.ts`: the member and doc 6; the check 38 (keys and value 8, segments 12, layout root and fold 7, host write grants 8, credential 3); `Running` 1; the call in `walk` 2; the carriage 4; the module doc 1 | 52 | 177 | 151 |
| `sdk` `README.md` (a sentence, a claims row) and `package.json` | 4 | 14 | 12 |
| `reference-agent` `package.json` (the peer) | 1 | 3 | 3 |
| **source** | **57** | **194** | **165** |
| `sdk` `test/eval-support.ts`: four options | 12 | 41 | 35 |
| `sdk` `test/live-safety.test.ts` (`TESTS`) | 1 | 3 | 3 |
| `sdk` `test/eval-environment.test.ts` (new): header and imports 18, the capture 8, AC1 32, AC2 18, AC3 51 | 127 | 432 | 368 |
| `tooling/test/sdk-composed-containment.test.mjs`: imports 4, the case and its world 24, the pass case 24, the control 14 | 66 | 224 | 191 |
| **cases** | **206** | **700** | **597** |
| **FIX.8** | **263** | **894** | **763** |

**The measured rates beside them:**
- FIX.7: 2.5 (693 measured against about 273 raw);
- FIX.6: 1.8;
- FIX.5: 1.6 (source) and 2.5 (cases);
- T100: 2.3.

**At those rates:** the source at 1.6 to 2.5 is about 91 to 143; the cases at 2.5 about 515; together about 606 to 658. FIX.6's 1.8 overall gives about 473, T100's 2.3 about 605, FIX.7's 2.5 about 658. All are under the read budget of about 1,050 (600 × 1.75).

**The checkpoint.** First the source, `eval-support.ts`' options and AC4 (the real case, the one unproven path), with the versions: about 135 raw (57 + 12 + 66), about 459 at 3.4 times and about 392 at 2.9. The stop-past figure is about 539 (1,050 × 459 / 894), which catches a rate above about 4.0 times on that work. A measured count is compared as it stands, never multiplied. Past about 900 measured in all, the named cut is taken.

**The named cut:** AC2's config leg and the `createTestCommand` capture (about 14 raw, about 48 at 3.4 times). AC2 keeps the empty allowlist, the host-reader world and the landed eval cases; AC1 keeps the command's environment through `seen`.

## 8. The validator run

Run once, as START gives it: tree mode over a fresh `git archive` of 4e7eac6c in the scratch directory, with this contract, its chain row after row `101a`, the `## Plan extensions` line, the PHASE LOG `inserted` line and the CURRENT STATE edit placed (`<chainTip>` `stevenvitali/heniochos-spec1-t100`, `<base>` `4e7eac6c`, `<date>` the drafter's stamp), and the result compared against `BUILD/tools/accepted-warnings.txt`. The drafter's return gives the result.

**Result:** exit 0, no violations, 142 warnings. They are the 140 accepted lines, plus two:
- the expected reqindex line for REQ-EVAL-527 (ledger lines § 7);
- a `nextTicket` line, because the copy's chain row for T100a has not landed.

After the run, the read root was narrowed from Node's install prefix to its bin directory (§ 4). That was a wording change inside existing lines of the three files. It moved no row, heading, id or field the validator reads, and the PHASE LOG line is still under 2 KiB.
