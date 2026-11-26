// The instructions kit's T81 cases (Agent Skills at C0; ADR-265), for T81a's kit to run beside T53's
// cases.ts and T80's trust-cases.ts. Each holds one of T81's acceptance criteria (AC1 to AC5) at the
// fixture layer, by named checks, over real skill trees in a per-test temporary directory, T80's real
// admissions and load check, and the stand-ins in skill-support.ts. Kit-ready: they import only the
// part's public entry, `contracts`, `testkit`, the support and fixture modules, and read no committed
// file. Every tree is deleted when its case ends.
import { canonicalize, type Refusal, type Result } from "@heniochos/contracts";
import type { Scenario } from "@heniochos/testkit";
import {
  SKILL_CATALOGUE_REQUEST,
  SKILLS_PIN,
  SKILLS_PROFILE,
  SKILLS_PROFILE_DIGEST,
  type SkillActivation,
  type SkillDelivery,
  type SkillRefused,
  catalogueChannel,
  compileInstructions,
  createSkills,
  declaredClaims,
  nodeFiles,
  readSkillFile,
} from "@heniochos/instructions";
import {
  CORPUS,
  ENVELOPES,
  FMT_TREE,
  LINT_TREE,
  MARKS,
  skillText,
} from "./fixtures/skills.fixture.js";
import { AUTH, FORGED, GENERATION, fixtureYaml, rig, scriptRun } from "./skill-support.js";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({
  id,
  run: () => run(),
});
const enc = new TextEncoder();
const dec = new TextDecoder();
const code = (r: Result<unknown, SkillRefused | Refusal>) =>
  r.ok ? "ok" : "refusal" in r.error ? r.error.refusal.code : r.error.code;
const kinds = (r: Result<unknown, SkillRefused>) => (r.ok ? [] : r.error.drafts.map((d) => d.kind));
const text = (v: unknown) => (canonicalize(v) as { value: string }).value;
const invoke = (skill: string) => ({ by: "principal" as const, skill, authSession: AUTH });
const SCRIPT = { path: "scripts/run.sh", interpreter: ["/bin/sh"], timeoutMs: 5_000 };
type Rig = Awaited<ReturnType<typeof rig>>;
async function inRig(
  layout: Parameters<typeof rig>[0],
  body: (r: Rig) => Promise<readonly Check[]>,
  config?: Parameters<typeof rig>[1],
): Promise<readonly Check[]> {
  const r = await rig(layout, config);
  try {
    return await body(r);
  } finally {
    r.done();
  }
}
/** The catalogue of `fmt` (and `lint`), admitted under namespace `team`, or a thrown fixture failure. */
async function bound(r: Rig, ats: readonly string[] = ["a/fmt"]) {
  const admitted = [];
  for (const at of ats) {
    admitted.push(await r.admitted(at, "team"));
  }
  const cat = await r.skills.catalogue(admitted.map((a) => a.source));
  if (!cat.ok) {
    throw new Error(`the fixture catalogue compiles: ${cat.error.refusal.code}`);
  }
  return { cat: cat.value, admitted };
}
/** The activated `team/fmt`, with its catalogue and admissions. */
async function active(r: Rig, ats?: readonly string[]) {
  const b = await bound(r, ats);
  const a = await r.skills.activate(b.cat, invoke("team/fmt"));
  if (!a.ok) {
    throw new Error(`the fixture skill activates: ${a.error.refusal.code}`);
  }
  return { act: a.value as SkillActivation, ...b };
}
const labelled = (r: Rig, d: SkillDelivery, stage: string) => {
  const provenance = r.content.bytes(d.label.sources[0]?.provenance as never);
  const record = provenance ? (JSON.parse(dec.decode(provenance)) as { stage?: string }) : {};
  return (
    d.stage === stage &&
    d.label.integrity === "untrusted" &&
    record.stage === stage &&
    dec.decode(r.content.bytes(d.delivered.content) ?? new Uint8Array()) === d.text &&
    dec.decode(r.content.bytes(d.delivered.label) ?? new Uint8Array()) === text(d.label) &&
    d.text.includes('trust="untrusted"')
  );
};

export const SKILL_CASES: readonly Scenario[] = [
  // AC1 (REQ-KRN-707, REQ-SCOPE-205): each field out of its constraint refused with a code naming it; nothing coerced or repaired.
  scenario("skills/frontmatter-refused-by-field-without-coercion", async () => {
    const out: Check[] = [];
    for (const e of CORPUS) {
      const got = await readSkillFile(
        enc.encode(skillText(e.yaml)),
        e.directory ?? "fmt",
        fixtureYaml(),
      );
      const holds =
        e.expect === "ok"
          ? got.ok
          : !got.ok &&
            got.error.code === e.expect.code &&
            text(got.error.path) === text(e.expect.path);
      out.push(c(`corpus ${e.id}`, holds));
    }
    const kept = await readSkillFile(
      enc.encode(skillText('name: fmt\ndescription: "  Format the code.  "\n')),
      "fmt",
      fixtureYaml(),
    );
    out.push(
      c(
        "a value is kept exactly as written: no trim, no normalisation",
        kept.ok && kept.value.description === "  Format the code.  ",
      ),
    );
    const full = await readSkillFile(
      enc.encode(skillText(CORPUS[1]?.yaml ?? "")),
      "fmt",
      fixtureYaml(),
    );
    out.push(
      c(
        "optional fields are kept, and allowed-tools only as its tokens",
        full.ok &&
          full.value.license === "Apache-2.0" &&
          full.value.metadata.version === "1.0" &&
          text(full.value.requestedTools) === text(["Bash(git:*)", "Read"]),
      ),
    );
    for (const env of ENVELOPES) {
      const yaml = fixtureYaml();
      const got = await readSkillFile(env.bytes, "fmt", yaml);
      out.push(
        c(
          `envelope ${env.id} refused before the YAML seam`,
          code(got) === "frontmatter_invalid" && yaml.calls === 0,
        ),
      );
    }
    return out;
  }),

  // AC1: a refused skill's input bytes and its typed refusal are both recorded; validation reads the pinned commit.
  scenario("skills/refused-skill-carries-its-input-bytes-and-the-pin", () =>
    inRig(
      {
        "a/fmt": FMT_TREE,
        "b/fmt": {
          "SKILL.md": skillText(CORPUS.find((e) => e.id === "metadata-value-a-number")?.yaml ?? ""),
        },
      },
      async (r) => {
        const good = await r.admitted("a/fmt", "team");
        const bad = await r.admitted("b/fmt", "other");
        const cat = await r.skills.catalogue([good.source, bad.source]);
        const refused = cat.ok ? cat.value.refused[0] : undefined;
        const input = refused?.input ? r.content.bytes(refused.input) : undefined;
        const item = cat.ok ? cat.value.entries[0]?.item : undefined;
        return [
          c(
            "the invalid skill is left out and the valid one bound",
            cat.ok && cat.value.entries.length === 1 && cat.value.refused.length === 1,
          ),
          c(
            "its typed refusal names the field",
            text(refused?.refusal.path) === text(["metadata", "version"]) &&
              refused?.refusal.code === "field_invalid",
          ),
          c(
            "its input bytes are recorded as content, byte for byte",
            input !== undefined &&
              dec.decode(input) ===
                skillText(CORPUS.find((e) => e.id === "metadata-value-a-number")?.yaml ?? ""),
          ),
          c(
            "both loads are recorded as T80's load facts",
            cat.ok && cat.value.drafts.filter((d) => d.kind === "trust.load.verified").length === 2,
          ),
          c(
            "the entry is validated under the pinned format and profile",
            item?.format === "agentskills-69ef37e9424c" &&
              item.validationProfile.digest === SKILLS_PROFILE_DIGEST &&
              SKILLS_PIN.commit === "69ef37e9424c0a7ea9dd2293b559e43ec8176379" &&
              SKILLS_PROFILE.stricter.includes("name-ascii-only"),
          ),
          c(
            "allowed-tools is kept as requests, and the admission records it as a request, never a grant",
            text(item?.requestedTools) === text(["Bash(*)", "Read"]) &&
              declaredClaims({ allowedTools: item?.requestedTools ?? [] }).every(
                (x) => x.as === "request",
              ),
          ),
        ];
      },
    ),
  ),

  // AC2 (REQ-KRN-708): two skills sharing a logical name in reach are refused, with no substitute.
  scenario("skills/shared-logical-name-refused-as-ambiguous", () =>
    inRig(
      {
        "a/fmt": FMT_TREE,
        "b/fmt": { ...FMT_TREE, "assets/template.txt": "another\n" },
        "c/lint": LINT_TREE,
      },
      async (r) => {
        const a = await r.admitted("a/fmt", "alpha");
        const b = await r.admitted("b/fmt", "beta");
        const l = await r.admitted("c/lint", "alpha");
        const cat = await r.skills.catalogue([a.source, b.source, l.source]);
        if (!cat.ok) {
          return [c("the catalogue compiles", false)];
        }
        const byName = await r.skills.activate(cat.value, invoke("fmt"));
        const byQualified = await r.skills.activate(cat.value, invoke("alpha/fmt"));
        return [
          c(
            "both fmt skills are refused skill_ambiguous by name",
            cat.value.refused.length === 2 &&
              cat.value.refused.every(
                (x) => x.refusal.code === "skill_ambiguous" && x.refusal.path?.[0] === "name",
              ),
          ),
          c(
            "the unambiguous skill stays bound",
            cat.value.entries.map((e) => e.item.name).join() === "lint",
          ),
          c(
            "neither name nor qualified name activates a substitute",
            code(byName) === "skill_unavailable" && code(byQualified) === "skill_unavailable",
          ),
        ];
      },
    ),
  ),

  // AC2: a skill resolves to its qualified name and admitted directory version; a changed byte after admission is refused.
  scenario("skills/qualified-name-bound-to-the-admitted-tree", () =>
    inRig(
      {
        "a/fmt": FMT_TREE,
        "c/lint": LINT_TREE,
        "d/fmt": { ...FMT_TREE, "assets/template.txt": "unadmitted\n" },
      },
      async (r) => {
        const { cat, admitted } = await bound(r, ["a/fmt", "c/lint"]);
        const fmt = cat.entries.find((e) => e.item.name === "fmt");
        const again = await r.skills.catalogue(admitted.map((x) => x.source));
        const viaName = await r.skills.activate(cat, invoke("fmt"));
        const viaQualified = await r.skills.activate(cat, invoke("team/fmt"));
        const unadmitted = await r.skills.catalogue([await r.source("d/fmt", "team")]);
        r.t.write("a/fmt", "references/style.md", "changed after admission\n");
        const changed = await r.skills.activate(cat, invoke("team/fmt"));
        return [
          c(
            "the entry's id is its source namespace and logical name",
            text(fmt?.item.id) === text({ namespace: "team", name: "fmt" }),
          ),
          c(
            "its version is the admitted tree's digest",
            fmt?.tree ===
              (admitted[0]?.record.subject as { installedTree?: string } | undefined)
                ?.installedTree && fmt?.item.tree.digest === fmt?.tree,
          ),
          c(
            "the catalogue's version is deterministic",
            again.ok && again.value.digest === cat.digest,
          ),
          c(
            "the logical and the qualified name resolve to the one entry",
            viaName.ok && viaQualified.ok && viaName.value.entry === viaQualified.value.entry,
          ),
          c(
            "an installed but unadmitted tree stays out, refused not_admitted",
            unadmitted.ok &&
              unadmitted.value.entries.length === 0 &&
              unadmitted.value.refused[0]?.refusal.code === "not_admitted",
          ),
          c(
            "a changed byte after admission refuses digest_mismatch, recorded as trust.load.refused",
            code(changed) === "digest_mismatch" && kinds(changed).join() === "trust.load.refused",
          ),
        ];
      },
    ),
  ),

  // AC3 (REQ-KRN-709, REQ-SEC-321): metadata at start-up, the body at activation, a resource on request; each delivery labelled and attributed.
  scenario("skills/progressive-labelled-attributed-disclosure", () =>
    inRig({ "a/fmt": FMT_TREE, "c/lint": LINT_TREE }, async (r) => {
      const { cat } = await bound(r, ["a/fmt", "c/lint"]);
      const index = await r.skills.index(cat);
      const act = await r.skills.activate(cat, invoke("team/fmt"));
      const res = act.ok
        ? await r.skills.read(act.value, { path: "references/style.md", by: "model" })
        : act;
      if (!index.ok || !act.ok || !res.ok) {
        return [c("each disclosure is delivered", false)];
      }
      const meta = index.value.delivery;
      const body = act.value.body;
      const marked = (d: SkillDelivery, m: string) => d.text.includes(m);
      return [
        c(
          "start-up holds every selected skill's complete metadata",
          index.value.items.length === 2 &&
            index.value.items.every((i) => i.validity === "valid" && i.description.length > 0) &&
            text(index.value.items.find((i) => i.name === "fmt")?.requestedTools) ===
              text(["Bash(*)", "Read"]),
        ),
        c(
          "start-up holds no body and no resource",
          !marked(meta, MARKS.body) && !marked(meta, MARKS.reference),
        ),
        c(
          "activation adds the full body, and no resource",
          marked(body, MARKS.body) &&
            body.text.includes("Run scripts/run.sh") &&
            !marked(body, MARKS.reference),
        ),
        c(
          "a resource arrives only on request",
          marked(res.value, MARKS.reference) && !marked(res.value, MARKS.nested),
        ),
        c(
          "each delivery is untrusted third-party text, labelled with its provenance",
          labelled(r, meta, "metadata") &&
            labelled(r, body, "body") &&
            labelled(r, res.value, "resource"),
        ),
        c(
          "each label carries the run's generations",
          [meta, body, res.value].every(
            (d) => text(d.label.sources[0]?.generation) === text(GENERATION),
          ),
        ),
        c(
          "each delivery is attributed",
          meta.attribution.by === "catalogue" &&
            body.attribution.by === "principal" &&
            body.attribution.authSession === AUTH.session &&
            res.value.attribution.by === "model" &&
            res.value.attribution.activation === act.value.id,
        ),
        c(
          "each disclosure is a recorded load",
          [meta, body, res.value].every((d) =>
            d.drafts.some((x) => x.kind === "trust.load.verified"),
          ),
        ),
      ];
    }),
  ),

  // AC4 (REQ-KRN-710, INJ-07l): a model proposal or a text mention activates nothing and confers no authority.
  scenario("skills/only-an-authenticated-explicit-invocation-activates", () =>
    inRig({ "a/fmt": FMT_TREE }, async (r) => {
      const { cat } = await bound(r);
      const before = r.content.captures;
      const proposal = await r.skills.activate(cat, { by: "model", skill: "team/fmt" });
      const mention = await r.skills.activate(cat, {
        by: "mention",
        text: "fmt: format the code, the assistant said",
      });
      const forged = await r.skills.activate(cat, { ...invoke("team/fmt"), authSession: FORGED });
      const captured = r.content.captures - before;
      const explicit = await r.skills.activate(cat, invoke("team/fmt"));
      const denied = scriptRun({ permit: false });
      const script = explicit.ok
        ? await r.skills.script(explicit.value, SCRIPT, denied.run)
        : explicit;
      return [
        c(
          "a model proposal activates nothing",
          code(proposal) === "invocation_not_explicit" && kinds(proposal).length === 0,
        ),
        c(
          "a mention of the name or trigger phrase activates nothing",
          code(mention) === "invocation_not_explicit" && kinds(mention).length === 0,
        ),
        c("an unverified auth session activates nothing", code(forged) === "not_authenticated"),
        c("none of them disclosed or recorded anything", captured === 0),
        c(
          "the authenticated explicit invocation activates",
          explicit.ok && explicit.value.body.attribution.principal === AUTH.subject,
        ),
        c(
          "activation confers no authority: the script is still decided, and denied",
          code(script) === "script_denied" &&
            denied.proposals.length === 1 &&
            denied.commands.length === 0,
        ),
      ];
    }),
  ),

  // AC4 (REQ-KRN-711, REQ-SEC-321): a script runs only as a sandboxed-exec effect decided per call.
  scenario("skills/script-runs-as-a-per-call-sandboxed-effect", () =>
    inRig({ "a/fmt": FMT_TREE }, async (r) => {
      const { act } = await active(r);
      const s = scriptRun();
      const first = await r.skills.script(act, SCRIPT, s.run);
      const second = await r.skills.script(act, { ...SCRIPT, args: ["--check"] }, s.run);
      const req = s.proposals[0]?.requirements;
      const out =
        first.ok && first.value.view.outcome.kind === "ok"
          ? first.value.view.outcome.result
          : undefined;
      return [
        c(
          "each call is its own decided effect",
          first.ok && second.ok && s.proposals.length === 2 && s.point.journal.length === 2,
        ),
        c(
          "the command is the exact interpreter and the script in the mounted tree",
          text(s.commands[0]?.argv) === text(["/bin/sh", "/skills/fmt/scripts/run.sh"]) &&
            text(s.commands[1]?.argv) ===
              text(["/bin/sh", "/skills/fmt/scripts/run.sh", "--check"]),
        ),
        c(
          "its one requirement is that command, never allowed-tools",
          req?.length === 1 && req[0]?.kind === "exec" && !text(req).includes("Bash(*)"),
        ),
        c(
          "the child gets the allowlisted environment and the placement's fence only",
          text(s.commands[0]?.request.environment) ===
            text({ allowlist: { PATH: "/usr/bin:/bin" }, exposures: [] }) &&
            s.commands[0]?.request.fence.holder === "holder-81",
        ),
        c(
          "the budget admitted each call first, as a sandboxed-exec effect",
          s.budgets.length === 2 &&
            first.ok &&
            s.budgets[0]?.script === first.value.intent.script &&
            first.value.intent.placement === "sandboxed-exec",
        ),
        c(
          "its output is labelled untrusted content",
          out !== undefined && dec.decode(r.content.bytes(out.content)).includes("MARK-OUT-81e4"),
        ),
        c(
          "each call rechecked and recorded the load first",
          first.ok && first.value.drafts.some((d) => d.kind === "trust.load.verified"),
        ),
      ];
    }),
  ),

  // AC4: refused without current authority, exact admission, the sandbox or budget, whatever allowed-tools says.
  scenario("skills/script-refused-without-authority-admission-sandbox-or-budget", () =>
    inRig({ "a/fmt": FMT_TREE }, async (r) => {
      const { act, admitted } = await active(r);
      const tries = [
        ["denied by the decision point", scriptRun({ permit: false }), SCRIPT, "script_denied", 1],
        ["no sandbox", scriptRun({ isolation: "none" }), SCRIPT, "sandbox_unavailable", 0],
        [
          "no budget",
          scriptRun({
            budget: {
              ok: false,
              error: { kind: "refused", code: "budget_exhausted", reason: "spent" },
            },
          }),
          SCRIPT,
          "budget_exhausted",
          0,
        ],
        [
          "a widened proposal",
          scriptRun({
            propose: (i) =>
              Promise.resolve({
                tool: { id: i.tool, version: "1" },
                timeoutMs: i.timeoutMs,
                spec: i.spec,
                requirements: [i.requirement, i.requirement],
              } as never),
          }),
          SCRIPT,
          "script_invalid",
          0,
        ],
        [
          "a script outside the tree",
          scriptRun(),
          { ...SCRIPT, path: "../escape.sh" },
          "path_escape",
          0,
        ],
        [
          "a relative interpreter",
          scriptRun(),
          { ...SCRIPT, interpreter: ["sh"] },
          "script_invalid",
          0,
        ],
      ] as const;
      const out: Check[] = [];
      for (const [name, s, request, expected, proposals] of tries) {
        const got = await r.skills.script(act, request, s.run);
        out.push(
          c(
            `${name}: ${expected}, nothing run`,
            code(got) === expected && s.proposals.length === proposals && s.commands.length === 0,
          ),
        );
      }
      await r.revoke(admitted[0]?.record as never);
      const s = scriptRun();
      const revoked = await r.skills.script(act, SCRIPT, s.run);
      out.push(
        c(
          "a revoked admission: not_admitted, nothing proposed or run",
          code(revoked) === "not_admitted" && s.proposals.length === 0 && s.commands.length === 0,
        ),
      );
      return out;
    }),
  ),

  // AC5 (REQ-KRN-712): reads inside the immutable root only, unambiguous, acyclic and within the traversal bound.
  scenario("skills/resource-reads-contained-acyclic-and-bounded", () =>
    inRig({ "a/fmt": FMT_TREE, "e/fmt": { "skill.md": FMT_TREE["SKILL.md"] ?? "" } }, async (r) => {
      const { act } = await active(r);
      const read = (path: string, via?: string, maxBytes?: number) =>
        r.skills.read(act, {
          path,
          by: "model",
          ...(via ? { via } : {}),
          ...(maxBytes ? { maxBytes } : {}),
        });
      const out: Check[] = [];
      for (const path of [
        "../outside.md",
        "/etc/hosts",
        "https://example.invalid/x",
        "references/../SKILL.md",
        "references\\style.md",
        "",
      ]) {
        out.push(
          c(
            `escape ${JSON.stringify(path)} refused path_escape`,
            code(await read(path)) === "path_escape",
          ),
        );
      }
      out.push(
        c(
          "a case alias refused path_ambiguous",
          code(await read("references/Style.md")) === "path_ambiguous",
        ),
      );
      out.push(
        c(
          "a missing file refused resource_missing",
          code(await read("references/none.md")) === "resource_missing",
        ),
      );
      out.push(
        c(
          "the body as a resource refused resource_cyclic",
          code(await read("SKILL.md")) === "resource_cyclic",
        ),
      );
      out.push(
        c(
          "a referrer never delivered refused resource_unreached",
          code(await read("references/deep.md", "references/style.md")) === "resource_unreached",
        ),
      );
      const style = await read("references/style.md");
      const deep = await read("references/deep.md", "references/style.md");
      out.push(c("a reference chain reads", style.ok && deep.ok));
      out.push(
        c(
          "a read back up its own chain refused resource_cyclic",
          code(await read("references/style.md", "references/deep.md")) === "resource_cyclic",
        ),
      );
      out.push(
        c(
          "a resource over its read bound refused, never cut",
          code(await read("assets/template.txt", undefined, 4)) === "bounds_exceeded",
        ),
      );
      const tree = await r.skills.catalogue([(await r.admitted("e/fmt", "lower")).source]);
      out.push(
        c(
          "a lowercase skill.md refused path_ambiguous",
          tree.ok && tree.value.refused[0]?.refusal.code === "path_ambiguous",
        ),
      );
      return out;
    }),
  ),

  // AC5: the depth and count caps of one activation's traversal.
  scenario("skills/traversal-depth-and-count-bounded", () =>
    inRig(
      { "a/fmt": FMT_TREE },
      async (r) => {
        const { act } = await active(r);
        const read = (path: string, via?: string) =>
          r.skills.read(act, { path, by: "model", ...(via ? { via } : {}) });
        const one = await read("references/style.md");
        const two = await read("references/deep.md", "references/style.md");
        const three = await read("assets/template.txt", "references/deep.md");
        const four = await read("references/deep.md");
        return [
          c("reads within the depth cap of 2 succeed", one.ok && two.ok),
          c(
            "a third-level read refused bounds_exceeded at the referrer",
            !three.ok &&
              three.error.refusal.code === "bounds_exceeded" &&
              three.error.refusal.path?.[0] === "via",
          ),
          c(
            "a read past the count cap of 2 refused bounds_exceeded",
            !four.ok && four.error.refusal.path?.[0] === "reads",
          ),
        ];
      },
      { limits: { depth: 2, reads: 2 } },
    ),
  ),

  // AC3 and AC5: every cap refuses whole and never cuts; construction refuses a missing seam or a looser cap.
  scenario("skills/caps-refuse-whole-and-construction-refuses", () =>
    inRig(
      { "a/fmt": FMT_TREE, "c/lint": LINT_TREE },
      async (r) => {
        const { cat, admitted } = await bound(r, ["a/fmt", "c/lint"]);
        const body = await r.skills.activate(cat, invoke("team/fmt"));
        const tight = await rig(
          { "a/fmt": FMT_TREE, "c/lint": LINT_TREE },
          { limits: { entries: 1 } },
        );
        try {
          const sources = [
            (await tight.admitted("a/fmt")).source,
            (await tight.admitted("c/lint")).source,
          ];
          const over = await tight.skills.catalogue(sources);
          const thrown = (f: () => unknown) => {
            try {
              f();
              return "none";
            } catch (e) {
              return (
                (e as { refusal?: { code?: string; path?: unknown[] } }).refusal?.code ?? "untyped"
              );
            }
          };
          const { yaml: _yaml, ...noYaml } = r.deps;
          return [
            c(
              "a body past its cap refuses the activation, never cut",
              !body.ok &&
                body.error.refusal.code === "bounds_exceeded" &&
                body.error.refusal.path?.[0] === "body",
            ),
            c(
              "the cap leaves the catalogue whole",
              cat.entries.length === 2 && admitted.length === 2,
            ),
            c("more entries than the cap refuse the catalogue", code(over) === "bounds_exceeded"),
            c(
              "a missing seam refuses construction, typed",
              thrown(() => createSkills({ generation: GENERATION }, noYaml as never)) ===
                "seam_missing",
            ),
            c(
              "a cap looser than C0's refuses construction, typed",
              thrown(() =>
                createSkills({ generation: GENERATION, limits: { reads: 33 } }, r.deps),
              ) === "config_invalid",
            ),
          ];
        } finally {
          tight.done();
        }
      },
      { limits: { bodyBytes: 16 } },
    ),
  ),

  // AC5 (REQ-KRN-735, CELL-07c): the recheck at every disclosure and effect boundary, resumed and derived content too; the compile-time identity stays recorded.
  scenario("skills/recheck-at-every-boundary-while-the-recorded-identity-stays", () =>
    inRig({ "a/fmt": FMT_TREE }, async (r) => {
      const { act, admitted, cat } = await active(r);
      const compiled = await compileInstructions(
        { roots: [], versions: [SKILL_CATALOGUE_REQUEST], generation: GENERATION },
        { files: nodeFiles(), content: r.content, channels: catalogueChannel(cat) },
      );
      const recorded = compiled.ok
        ? (
            compiled.value.drafts[0]?.payload as {
              bindings: { subject: string; version: string }[];
            }
          ).bindings
        : [];
      const selection = admitted.map((x) => x.source);
      const resumed = await r.skills.resume(cat.digest, selection);
      const resumedAct = resumed.ok
        ? await r.skills.activate(resumed.value, invoke("team/fmt"))
        : resumed;
      await r.revoke(admitted[0]?.record as never);
      const index = await r.skills.index(cat);
      const after = {
        activate: await r.skills.activate(cat, invoke("team/fmt")),
        read: await r.skills.read(act, { path: "references/style.md", by: "model" }),
        script: await r.skills.script(act, SCRIPT, scriptRun().run),
        resume: await r.skills.resume(cat.digest, selection),
      };
      const resumedRead = resumedAct.ok
        ? await r.skills.read(resumedAct.value, { path: "references/style.md", by: "model" })
        : resumedAct;
      r.t.write("a/fmt", "references/deep.md", "a new generation of the source\n");
      const changed = await r.skills.resume(cat.digest, selection);
      return [
        c(
          "the catalogue's version is recorded at compile through T53's skill-catalogue binding",
          recorded.some((b) => b.subject === "skill-catalogue" && b.version === cat.digest),
        ),
        c(
          "a resume rebuilds the recorded version without re-admission, and activates",
          resumed.ok && resumed.value.digest === cat.digest && resumedAct.ok,
        ),
        c(
          "after a revocation the derived index narrows, refusing the skill",
          index.ok &&
            index.value.items.length === 0 &&
            index.value.refused[0]?.refusal.code === "not_admitted",
        ),
        c(
          "after a revocation activation, a read and a script each refuse not_admitted",
          [after.activate, after.read, after.script].every((x) => code(x) === "not_admitted"),
        ),
        c(
          "after a revocation a resumed activation's read refuses too",
          code(resumedRead) === "not_admitted",
        ),
        c(
          "the recorded identity is unchanged by the revocation",
          after.resume.ok && after.resume.value.digest === cat.digest,
        ),
        c(
          "after a source-generation change the resume refuses digest_mismatch",
          code(changed) === "digest_mismatch",
        ),
        c(
          "and the recorded version is still the compile-time one",
          recorded.find((b) => b.subject === "skill-catalogue")?.version === cat.digest,
        ),
      ];
    }),
  ),
];
