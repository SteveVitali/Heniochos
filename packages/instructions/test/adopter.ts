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
