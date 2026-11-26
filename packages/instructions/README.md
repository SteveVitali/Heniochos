# @heniochos/instructions

The instructions part binds the guidance a run reads and the skills it may load. Guidance comes from root and nested `AGENTS.md` files under explicit workspace roots, and from explicit principal guidance. Skills follow the pinned `Agent Skills` format. The part compiles both into bound versions, records them on the run, and discloses them in order. Guidance and skills order what the model reads; they never grant, permit or approve anything. The part imports `@heniochos/contracts` only, and its C0 slice is the instruction part and the skill part. Memory and migration come at C1 and later (§9.2 Tiers).

## The instruction set

This is T53's C0 core (ADR-198 to ADR-200):

- **The instruction set.** `compileInstructions` inventories each root, reads every `AGENTS.md` bound to the file identity it selected, and captures its path, scope, bytes and flow label as encrypted content. Each entry carries its exact version and content reference, scope, trust, byte count and inclusion state. `sourceConfiguration` gives the set's digest as the source configuration of the `instructions/source@1` slot, so it is part of the plan identity, and `instruction.discovered` records it with every file the run loaded.
- **Scope selection.** `forAction` takes an explicit root, an action and every target: both ends of a rename, each file of a multi-file action, an execute's working directory. The order is deterministic. Root ancestors come before descendants, so a nearer `AGENTS.md` overrides a farther one, and explicit principal guidance comes last, overriding both. A link, a case or normalization alias, an unselected root, a file swapped between selection and read, and an opaque operation with no bounded scope are each refused with a typed reason.
- **Trust.** A repository source is untrusted whatever the workspace decision, and its label travels with it.
- **Version binding.** `revealInstruction` serves only bytes the run bound. `observeChanges` records an edited, added or removed file as pending for the next run, and `suppressInstruction` withdraws a source at once. `resumeInstructions` rebuilds the bound set from the run's records alone, with the prompt, skill-catalogue and memory-snapshot versions resolved at compile, and never looks a channel up again.
- **Accounting and budgets.** Bytes and tokens are recorded by source, version, tier and load stage, with the count method. Tokens come only from an injected `TokenCounter`; with none, a count is `unknown`. A hard limit needs an exact or conservative full-request bound. Required guidance over budget is refused, and optional guidance is excluded whole, in set order, never truncated (`selectWithinBudget`). `checkStaticAssets` enforces each static asset's token budget, and `checkStaticPrefix` refuses ceilings whose iteration count times the static prefix exceeds the input-token ceiling.
- **The file port.** `nodeFiles` reads through `node:fs` and never follows a link.

## Trust rules

T80's C0 extension trust rules (ADR-264):

- **Digest identity.** `identify` names a skill or plugin by its tree, a package by its installed tree, and a stdio MCP server by its binary and package; a range, tag, branch or path is resolved to a digest first. An HTTP MCP server is refused. `treeDigest` covers every entry, and refuses a link.
- **The load recheck.** `verifyLoad` recomputes the tree from bytes read once and hands on only those bytes, recording `trust.load.verified` on a match and `trust.load.refused` on a mismatch.
- **No install path.** `installSteps` lists each install step a tree packages as a refusal under T15's code, `identify` refuses a declared step before anything is resolved, and nothing executes either. `offersInstall` finds an install tool in a tool set. Run-written files stay inert until a principal admits them (`selectLoadable`).
- **Admissions.** `admit` builds a content-addressed `admission@1` record. `commitAdmission` commits it on the principal's authority stream, and `foldAdmissions` keeps its status history append-only. `admissionReader` answers the current admission of a tree, and `reconcileAdmissions` records a revoke at the next admission. A declared permission is a request, never a grant (`declaredClaims`), and `checkUpdate` refuses a changed summary until a principal consents again.

## Skills

T81's skills loader (ADR-265), built by `createSkills`:

- **The native profile.** `readSkillFile` reads a `SKILL.md` against the pinned format (`SKILLS_PIN`) under `SKILLS_PROFILE`, a deliberately stricter subset. Each field is checked as given, nothing is coerced or repaired, and each refusal names its field. A value the pinned prose admits but the profile refuses has its own code, so it is never called an invalid skill. `SKILL_REFUSALS` lists every code.
- **The catalogue.** A skill is selected as a source namespace and an admitted tree's digest. `catalogue` reads the admission now and re-hashes the tree, and two skills that share a name are both refused. `catalogueChannel` gives the catalogue's version to `compileInstructions` through the `skill-catalogue` binding.
- **Disclosure.** `index` gives the metadata, `activate` the body, and `read` one resource on request. Each delivery is untrusted text with a provenance record, a flow label and its attribution. Only an explicit principal invocation whose auth session verifies activates a skill. A model proposal or a mention activates nothing.
- **The recheck.** Every disclosure and script call reads the admission and re-hashes the tree again, on a resumed catalogue too.
- **Resources and scripts.** A resource read stays inside the immutable root, acyclic, within `SKILL_LIMITS`, and is never cut. A script runs only as a per-call `sandboxed-exec` effect through the injected gate (`ScriptRun`), and activation grants it nothing.

## Adopting `instructions` by hand

A hand-rolled loop adopts the instruction part and the skill part each alone, through its own minimal ports. It needs no kernel, compose, model client, YAML library or remote memory, and a token counter is optional. The kit's S2 runs `adopt` from `test/adopter.ts` on testkit's bare loop, and the docs test runs each adoption alone against the kit's fixtures. The file imports only `@heniochos/*` entries and `node:` built-ins:

```ts
// The instructions part's smallest adopters (spec §9.2, standalone adoption; K5 §3.1 and §4.1): the
// instruction part and the skill part, each adopted alone through its own minimal ports, with no
// kernel, compose, model client, YAML library or remote memory. A hand-rolled loop with no event
// sink commits the drafts each call returns to its own ledger before it uses the result; here
// testkit's fake ledger plays that ledger. The files live in a temporary directory, removed after.
// The kit's S2 runs `adopt` on testkit's bare loop, and the docs page shows this file as it is.
import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type ContentRef,
  type Digest,
  type Refusal,
  type Result,
  type RunRef,
  type StoreScope,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { GenerationTuple, PrincipalAuthSession } from "@heniochos/contracts/authority";
import type { ArtifactRef, ContentInput, EventDraft } from "@heniochos/contracts/run";
import {
  type AdmissionDecision,
  type ContentPort,
  type SkillRefused,
  admit,
  compileInstructions,
  createSkills,
  forAction,
  identify,
  nodeFiles,
  revealInstruction,
  treeDigest,
} from "@heniochos/instructions";
import { type KitAdoption, createFakeLedger } from "@heniochos/testkit";

const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t81a", storeEpoch: 0 };
const RUN = { scope: SCOPE, run: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a8a" } as RunRef;
const GENERATION = {
  storeEpoch: 0,
  session: 1,
  principalPolicy: 1,
  grants: 1,
  writer: 1,
  scopeFreeze: 0,
  placement: 1,
} as GenerationTuple;
const H = (c: string) => `sha256:${c.repeat(64)}` as Digest;
/** The principal and the auth session the loop authenticated: the one invocation that activates. */
const AUTH = {
  subject: { kind: "principal", id: "principal-t81a" },
  kind: "human",
  session: "auth-t81a",
  generation: 1,
  ceiling: ["run.control"],
} as unknown as PrincipalAuthSession;
/** The admission decision a principal makes for the skill: its identities are the fixture's own. */
const DECISION = {
  scope: SCOPE,
  placement: "sandboxed-exec",
  admissionScope: { level: "user" },
  capabilitySummary: H("c"),
  evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
  policy: { schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") }, digest: H("f") },
  decider: { principal: "principal-t81a", approvalClass: "principal" },
} as unknown as Omit<AdmissionDecision, "identity">;

const FRONTMATTER = "name: fmt\ndescription: Format the code.\n";
const SKILL = `---\n${FRONTMATTER}---\nRun the formatter on every changed file.\n`;

/** A result's value, or a thrown error naming the step and its refusal code. */
function must<T>(step: string, result: Result<T, Refusal | SkillRefused>): T {
  if (!result.ok) {
    const code = "refusal" in result.error ? result.error.refusal.code : result.error.code;
    throw new Error(`${step} refused: ${code}`);
  }
  return result.value;
}

/** Writes `files` under a fresh temporary directory: its real path, and how to remove it. */
function workspace(files: Readonly<Record<string, string>>) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "t81a-")));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), text);
  }
  return { base, done: () => rmSync(base, { recursive: true, force: true }) };
}

/** The loop's content port: keyed references over memory. A real loop passes its own store. */
function memoryContent(): ContentPort {
  const key = randomBytes(32);
  const blobs = new Map<string, Uint8Array>();
  return {
    capture(input: ContentInput) {
      const mac = createHmac("sha256", key).update(input.bytes).digest("hex");
      const digest = `hmac-sha256:${mac}` as const;
      blobs.set(digest, new Uint8Array(input.bytes));
      const ref = {
        origin: SCOPE as StoreScope,
        erasureScope: "conv-t81a",
        epoch: 0,
        digest,
        digestDomain: "keyed-content@1",
        byteLength: input.bytes.length,
      } as ContentRef as ArtifactRef;
      return Promise.resolve(ok({ ref }));
    },
    read(ref: ContentRef) {
      const bytes = blobs.get(ref.digest);
      return Promise.resolve(
        bytes
          ? { state: "ok" as const, bytes, mediaType: "text/markdown", losses: [] }
          : { state: "missing" as const },
      );
    },
  };
}

/** The loop's own ledger: each call's drafts commit here before the loop uses the result. */
function ownLedger() {
  const sink = createFakeLedger({ scope: SCOPE as StoreScope }).sink(RUN);
  return async (drafts: readonly EventDraft[]) => {
    if (drafts.length > 0) {
      await sink.append(drafts);
    }
  };
}

/** The instruction part alone: the root and nested `AGENTS.md` for one edit target, in order. */
export async function adoptInstructions(): Promise<readonly string[]> {
  const w = workspace({
    "AGENTS.md": "Run the tests before every commit.\n",
    "pkg/AGENTS.md": "Indent pkg with two spaces.\n",
  });
  try {
    const files = nodeFiles();
    const content = memoryContent();
    const commit = ownLedger();
    const selection = { roots: [{ id: "repo", path: w.base }], generation: GENERATION };
    const compiled = must("compile", await compileInstructions(selection, { files, content }));
    await commit(compiled.drafts);
    const edit = { kind: "write" as const, targets: [{ root: "repo", path: "pkg/src/index.ts" }] };
    const selected = must("select", await forAction(compiled.bound, edit, files));
    await commit(selected.drafts);
    const texts: string[] = [];
    for (const { source } of selected.ordered) {
      // With no compose plan, the loop names the instruction set it bound as its plan.
      const id = source.entry.item.id;
      const shown = must(
        "reveal",
        await revealInstruction(compiled.bound, id, compiled.bound.digest, content),
      );
      await commit(shown.drafts);
      texts.push(shown.text);
    }
    return texts;
  } finally {
    w.done();
  }
}

/** The skill part alone: the selected skill's metadata, then its exact body when invoked. */
export async function adoptSkill(): Promise<{ readonly metadata: string; readonly body: string }> {
  const w = workspace({ "fmt/SKILL.md": SKILL });
  try {
    const files = nodeFiles();
    const commit = ownLedger();
    // The loop's one installed skill, by its path or its digest; the loader re-hashes it anyway.
    const resolver = { resolve: () => Promise.resolve(ok({ root: join(w.base, "fmt") })) };
    const found = must(
      "identify",
      await identify(
        { kind: "skill", source: { form: "path", value: "fmt" } },
        { files, resolver },
      ),
    );
    const tree = must("digest", await treeDigest(files, join(w.base, "fmt"))).digest;
    // The principal admits the tree; the loop keeps the record and answers the lookup with it.
    const { record } = must("admit", admit({ ...DECISION, identity: found.identity }));
    const skills = createSkills(
      { generation: GENERATION },
      {
        files,
        content: memoryContent(),
        // documents-yaml fills this seam in a composition; one recorded answer stands in here.
        yaml: {
          parse: (text: string) =>
            Promise.resolve(
              text === FRONTMATTER
                ? ok({ name: "fmt", description: "Format the code." })
                : err(refusal("yaml_syntax", "not the loop's one skill")),
            ),
        },
        admissions: {
          current: (subject) => Promise.resolve(subject === tree ? record : undefined),
        },
        resolver,
        authSessions: { verify: (s) => Promise.resolve(s.session === AUTH.session) },
      },
    );
    const catalogue = must("catalogue", await skills.catalogue([{ namespace: "local", tree }]));
    await commit(catalogue.drafts);
    const index = must("index", await skills.index(catalogue));
    await commit(index.delivery.drafts);
    const invocation = { by: "principal" as const, skill: "local/fmt", authSession: AUTH };
    const activation = must("activate", await skills.activate(catalogue, invocation));
    await commit(activation.body.drafts);
    return { metadata: index.delivery.text, body: activation.body.text };
  } finally {
    w.done();
  }
}

/** Both adoptions, each with its own ports, their texts joined to the loop's system prompt. */
export async function adopt(): Promise<KitAdoption> {
  const guidance = await adoptInstructions();
  const skill = await adoptSkill();
  const text = [...guidance, skill.metadata, skill.body].join("\n");
  return {
    attach: {
      beforeModel: (request) =>
        Promise.resolve({ ...request, system: [...request.system, { type: "text", text }] }),
    },
  };
}
```

## Standalone ports

| part | port | its type | K5's port | what the adopter supplies |
|---|---|---|---|---|
| instruction | `CompileDeps.files` | `InstructionFiles` | FileSnapshot (K5:128) | `nodeFiles()` over a temporary tree |
| instruction | `CompileDeps.content` | `ContentPort` | ContentPort (K5:128) | a memory port of keyed references |
| instruction | `CompileDeps.channels`, optional | `ChannelResolver` | not in K5:128 | none, since it binds no version channel |
| instruction | `CompileDeps.counter`, optional | `TokenCounter` | not in K5:128 | none, so its counts are `unknown` |
| instruction | `InstructionSelection.roots` | `WorkspaceRoot` | current-read authorization (K5:128) | the one root it selects; no separate port is built at C0 |
| skill | `SkillsDeps.files` | `InstructionFiles` | content-addressed directory reader (K5:195) | `nodeFiles()` |
| skill | `SkillsDeps.resolver` | `ExtensionResolver` | content-addressed directory reader (K5:195) | its one installed skill |
| skill | `SkillsDeps.admissions` | the admission reader seam of contracts | trust and admission lookup (K5:195) | the record `admit` gave for the principal's admission |
| skill | `SkillsDeps.yaml` | the YAML parse seam of contracts | not in K5:195 | one recorded answer, where a composition binds `documents-yaml` |
| skill | `SkillsDeps.content` | `ContentPort` | not in K5:195 | a memory port of keyed references |
| skill | `SkillsDeps.authSessions` | `AuthSessionCheck` | not in K5:195 | a check that verifies its one auth session |
| skill | `ScriptRun`, per script call | `ScriptRun` | the script executor (K5:195) | none: it runs no script |

Neither part takes an event sink, K5's last port for both (K5:128, K5:195). Each call returns its drafts, and the adopter commits them to its own ledger before it uses the result.

## The conformance kit

`test/kit.ts` runs on testkit's stage runner over the bare loop. At C0 it owes S0 to S4; S5, a foreign loop, is C1, and S6 is not applicable, because the part has no real backend.

- **Construction** is `createSkills`. A configuration without `generation`, or seams without `files`, `content`, `yaml`, `admissions`, `resolver` or `authSessions`, is a typed refusal.
- **S2** adopts both parts, each alone, as the file above does. Its module-load probe admits only `contracts`, `testkit` and this part, so the kit's YAML seam is a fixture parser of recorded answers, never `documents-yaml`.
- **S3** runs T53's `INSTRUCTIONS_CASES`, T80's `TRUST_CASES` and T81's `SKILL_CASES`, each by name.
- **S4** shows that `generation` and `limits` each take effect, and that each cap of `SKILL_LIMITS` trips one below its fixture load and holds at and above it.

## The skills conformance matrix

The `Agent Skills` conformance matrix is revision 1, read against `agentskills/agentskills@69ef37e9424c0a7ea9dd2293b559e43ec8176379:docs/specification.mdx` under `heniochos-skills@1`. It has one row for each field and surface of K5 §4.2, and keeps three columns apart:

- **Normative prose** cites the pinned file's line ranges and quotes none of it. A surface the pin does not specify cites the frontmatter table.
- **The reference parser and validator** column restates K5 §4.2's reading of `skills-ref`, as K5 F1 read it at the pin. Every cell is `engineered`: design-layer, as read at the pin in K5 F1, and not re-read at build. This part claims no validator conformance, and a design matrix is not implemented conformance.
- **The native stricter choice** is this part's own, with the refusal codes and the kit cases that hold it. Each such cell is `fixture-verified`.

| surface (K5 §4.2) | normative prose at the pin | reference parser and validator, as K5 read them | native stricter choice | refusal codes | held by the kit's cases |
|---|---|---|---|---|---|
| Directory and `SKILL.md` | L8–L17 | accepts a lowercase `skill.md` as well, the uppercase name first (K5:203, F1 at K5:23–32; `parser.py` 12–27) · engineered | exactly one exact-case `SKILL.md` at the root; a lowercase one is refused, with no rename proposed (ADR-265) · fixture-verified | `path_ambiguous` | `skills/resource-reads-contained-acyclic-and-bounded` |
| YAML frontmatter and its delimiters | L21 | checks that the text starts with `---`, splits at its first two occurrences, and requires a mapping (K5:204, F1 at K5:23–32; `parser.py` 42–64) · engineered | strict UTF-8 with standalone `---` lines, a byte-order mark kept and so refused; the injected YAML seam refuses tags, anchors, aliases, merge keys and duplicate keys (ADR-265) · fixture-verified | `frontmatter_invalid`, `yaml_tag`, `yaml_duplicate_key` | `skills/frontmatter-refused-by-field-without-coercion` |
| `name`, required | L58–L65 | strips and NFKC-normalises the value, compares it with its lowercase form, admits Unicode alphanumerics and hyphens, and normalises the directory name for the equality (K5:205, F1 at K5:23–32) · engineered | ASCII `[a-z0-9]+(-[a-z0-9]+)*`, 1 to 64 characters, byte-equal to its directory, never normalised; a name only the Unicode reading admits is refused as unsupported, never called invalid (ADR-265) · fixture-verified | `field_missing`, `field_invalid`, `unsupported_name_profile`, `name_mismatch` | `skills/frontmatter-refused-by-field-without-coercion` |
| `description`, required | L91–L96 | refuses a non-string, a whitespace-only value and one past 1024 characters; the parser's property strips the text (K5:206, F1 at K5:23–32) · engineered | a string of 1 to 1024 characters with non-whitespace content, kept exactly as written (ADR-265) · fixture-verified | `field_missing`, `field_invalid`, `unsupported_field_profile` | `skills/frontmatter-refused-by-field-without-coercion` |
| `license`, optional | L110–L114 | `validate_metadata` checks neither its type nor its content (K5:207, F1 at K5:23–32) · engineered | a string of at most 1024 characters; a bundled-file name stays data, neither resolved nor checked at C0 (ADR-265) · fixture-verified | `field_invalid`, `unsupported_field_profile` | `skills/frontmatter-refused-by-field-without-coercion` |
| `compatibility`, optional | L123–L128 | `_validate_compatibility` checks a string and its maximum, and admits an empty string (K5:208, F1 at K5:23–32) · engineered | 1 to 500 characters with non-whitespace content; validated, not evaluated at activation, so C0 makes no incompatibility refusal (ADR-265) · fixture-verified | `field_invalid`, `unsupported_field_profile` | `skills/frontmatter-refused-by-field-without-coercion` |
| `metadata`, optional | L147–L152 | the parser coerces a map's entries to strings; the validator checks neither nested types nor the map's shape (K5:209, F1 at K5:23–32) · engineered | a flat string-to-string map, never coerced: at most 64 keys, 128-character keys, 2048-character values and 16 KiB, and no whitespace in a key (ADR-265) · fixture-verified | `field_invalid`, `unsupported_field_profile` | `skills/frontmatter-refused-by-field-without-coercion`, `skills/refused-skill-carries-its-input-bytes-and-the-pin` |
| `allowed-tools`, optional and experimental | L163–L167 | the validator allows the key and neither type-checks nor parses it (K5:210, F1 at K5:23–32) · engineered | a string of at most 4096 characters and tokens of at most 256, kept as unresolved requests; it grants nothing, and each script call is decided on its own (ADR-265) · fixture-verified | `field_invalid`, `unsupported_field_profile` | `skills/frontmatter-refused-by-field-without-coercion`, `skills/refused-skill-carries-its-input-bytes-and-the-pin`, `skills/script-runs-as-a-per-call-sandboxed-effect`, `trust/declared-permissions-grant-nothing-and-repository-code-stays-inert` |
| Unknown top-level keys | not specified at the pin (L25–L32) | the validator refuses every extra top-level key (K5:211, F1 at K5:23–32) · engineered | refused; C0 has no importer that keeps them (ADR-265) · fixture-verified | `field_unknown` | `skills/frontmatter-refused-by-field-without-coercion` |
| Body | L176–L185 | the parser strips the body's surrounding whitespace; the validator does not check it (K5:212, F1 at K5:23–32) · engineered | the exact bytes after the closing line, delivered as labelled untrusted text on activation only; past 65,536 bytes refused whole, never cut (ADR-265) · fixture-verified | `bounds_exceeded` | `skills/progressive-labelled-attributed-disclosure`, `skills/caps-refuse-whole-and-construction-refuses` |
| Progressive disclosure | L216–L224 | the metadata validator tests neither disclosure nor token cost (K5:213, F1 at K5:23–32) · engineered | metadata at start-up, the body on an authenticated invocation, one resource per request, each labelled and attributed; the caps count bytes, and the loader makes no token claim (ADR-265) · fixture-verified | `bounds_exceeded` | `skills/progressive-labelled-attributed-disclosure`, `skills/caps-refuse-whole-and-construction-refuses` |
| Triggers | L91–L96 | the reference parser implements no trigger engine (K5:214, F1 at K5:23–32) · engineered | only an explicit principal invocation whose auth session verifies activates; a model proposal or a mention activates nothing, and a name two skills share resolves to neither (ADR-265) · fixture-verified | `invocation_not_explicit`, `not_authenticated`, `skill_ambiguous` | `skills/only-an-authenticated-explicit-invocation-activates`, `skills/shared-logical-name-refused-as-ambiguous` |
| `scripts/` | L191–L198 | the parser neither inspects nor executes scripts (K5:215, F1 at K5:23–32) · engineered | loading runs none; a script runs only as a per-call `sandboxed-exec` effect through the injected gate, sandbox and budget (ADR-265) · fixture-verified | `script_denied`, `sandbox_unavailable`, `script_invalid`, `not_admitted` | `skills/script-runs-as-a-per-call-sandboxed-effect`, `skills/script-refused-without-authority-admission-sandbox-or-budget` |
| `references/`, `assets/` and extra files | L187–L189, L200–L214, L226–L237 | the parser validates neither containment nor the reference graph (K5:216, F1 at K5:23–32) · engineered | a relative path inside the immutable root, never absolute, a URL or `..`, by its exact spelling; acyclic, at depth 4, 32 reads per activation and 64 KiB each, never cut; other files inert (ADR-265) · fixture-verified | `path_escape`, `path_ambiguous`, `resource_missing`, `resource_unreached`, `resource_cyclic`, `bounds_exceeded` | `skills/resource-reads-contained-acyclic-and-bounded`, `skills/traversal-depth-and-count-bounded` |
| Version, digest and signature | not specified at the pin (L25–L32) | the validator supplies none (K5:217, F1 at K5:23–32) · engineered | a skill's version is its admitted tree's digest, held in the admission and the catalogue, never a portable field; a changed byte is refused; C0 has no signature verifier (ADR-264, ADR-265) · fixture-verified | `digest_mismatch`, `not_admitted` | `trust/extensions-identified-by-digest`, `skills/qualified-name-bound-to-the-admitted-tree`, `skills/recheck-at-every-boundary-while-the-recorded-identity-stays` |

## Claims and their evidence layers

Each claim names the layer its evidence reached, in BM-STATUS-01's words. Nothing here is above `fixture-verified`; every live leg is owed.

| claim | layer | evidence | the rest is owed to |
|---|---|---|---|
| The instruction set: selection, order, trust labels, version binding and budgets | fixture-verified | `INSTRUCTIONS_CASES` in the kit's S3 | LV-07 (T117), LV-10 (T105) |
| The trust rules: digest identity, the load recheck, no install path and admissions | fixture-verified | `TRUST_CASES` in the kit's S3 | LV-07 (T117) |
| The skills loader: the profile, the catalogue, disclosure, the recheck, resources and scripts | fixture-verified | `SKILL_CASES` in the kit's S3 | LV-07 (T117) |
| Each part adopts alone, with no kernel, model client or remote memory | fixture-verified | the kit's S2 over `test/adopter.ts`, through CI-11a's `runKit` | LV-11's CI-11a, kit stage S2 (T121) |
| The matrix's native column | fixture-verified | the kit cases each row names | LV-13 against the packed tarballs (T119) |
| The matrix's reference column | engineered | K5 §4.2 and F1, read at the pin | no validator conformance is claimed |
| This page, its matrix and its adopter, as shown | fixture-verified | the docs test, in the build worktree | LV-13 against the packed tarballs (T119) |

## Residual matrix

| claim class | C0 status | the rest is owed to |
|---|---|---|
| conformance | `fixture-verified` for the native profile; `engineered` for the reference column; no validator conformance | LV-13 (T119) and LV-07 (T117); OBS-K5-001 |
| erasure | no claim at C0: instruction and skill content rests in the injected content port, and its store erases it | T94's composed run (D-T53-3); the C1 memory slice (OBS-K5-002) |
| hook coverage | no claim at C0: no hook mapping or migration is built | the C1 migration and C2 foreign-hook slices (OBS-K5-004) |
| token savings | no claim at C0 | OBS-K5-003 |
| recall quality | no claim at C0: C0 has no memory part | the C1 memory slice (OBS-K5-002) |
| latency | no claim at C0 | OBS-K5-003 |

## The example and the owed legs

- **The example.** `instructions` is a next-adoption-tier part (§2.3), as `tools` and `context` are. Its smallest adopter is `test/adopter.ts`, shown above, and its row in `examples/index.csv` stays planned. So R9 reads the part not-run (`example-not-landed`), never a pass, and `dx-150.example-index` stays not-run. `arch-901.standalone-set` checks only the standalone-required C0 parts, so it does not read this part, and krn-221's plan for it reads `plan-without-example`, a detail and not a finding.
- **The owed legs.** REQ-KRN-706 and REQ-KRN-736 close on LV-13 against the packed tarballs (T119), and REQ-KRN-700 on LV-11's CI-11a at kit stage S2 (T121). The skills loader's rows close on LV-07 (T117).
