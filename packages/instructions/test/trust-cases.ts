// The instructions kit's T80 cases (the C0 extension trust rules; SD-142; ADR-264), for T81's kit to run
// beside T53's cases.ts. Each holds one of T80's acceptance criteria at the fixture layer, by named
// checks, over real extension trees in a per-test temporary directory, the real file port, a resolver
// stand-in, the memory scope journal and the run-stream rig in support.ts. They import only the part's
// public entry, `contracts`, `node:` built-ins and the support module. Every tree is deleted when its
// case ends.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type Digest,
  type Refusal,
  type Result,
  canonicalize,
  check,
  digest,
  err,
  kindTable,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { AdmittedSubject, SandboxProfile } from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import {
  type AdmissionDecision,
  type CodeBearing,
  EXTENSION_KINDS,
  type ExtensionIdentity,
  type ExtensionRef,
  IDENTITY_DIGESTS,
  INSTALL_HOOKS,
  INSTALL_REASONS,
  type InstalledExtension,
  RESOLUTION_FORMS,
  TRUST_KINDS,
  TRUST_PRODUCER,
  TRUST_SCHEMAS,
  admissionAddress,
  admissionReader,
  admissionStream,
  admit,
  checkAdmissionStore,
  checkUpdate,
  commitAdmission,
  currentRecord,
  declaredClaims,
  foldAdmissions,
  identify,
  nodeFiles,
  offersInstall,
  readAdmissions,
  reconcileAdmissions,
  selectLoadable,
  statusChange,
  treeDigest,
  verifyLoad,
} from "@heniochos/instructions";
import { H, SCOPE, committedSchema, journal, rig, tree } from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({
  id,
  run: () => run(),
});
const code = <T>(r: Result<T, Refusal>) => (r.ok ? "ok" : r.error.code);
const text = (v: unknown) => (canonicalize(v) as { value: string }).value;
const PRINCIPAL = "principal-t80" as NonNullable<AdmittedSubject["decider"]>["principal"];
/** Extension trees, each file carrying a marker a byte scan of the records looks for. */
const FILES = {
  "skill/SKILL.md": "---\nname: fmt\n---\nformat the code MARK-SKILL-7c1d",
  "skill/scripts/run.sh": "echo MARK-SCRIPT-22ab",
  "skill/.git/config": "[core] MARK-GIT-0e4f",
  "skill/node_modules/x/index.js": "module.exports = 1; // MARK-NM-91aa",
  "pkg/package.json": JSON.stringify({ name: "@fixture/pkg-mark", version: "1.2.3" }),
  "pkg/index.js": "export const v = 'MARK-PKG-5d3e';",
  "mcp/server/package.json": JSON.stringify({ name: "@fixture/mcp-mark", version: "0.1.0" }),
  "mcp/server/index.js": "// MARK-MCP-3b8c",
  "mcp/bin/mcp-server": "#!/bin/sh\n# MARK-BIN-6f2a",
};
const MARKERS = [
  "MARK-",
  "SKILL.md",
  "run.sh",
  "scripts",
  "node_modules",
  "pkg-mark",
  "mcp-server",
  "fmt",
];
type Tree = ReturnType<typeof tree>;
async function inTree(
  body: (t: Tree) => Promise<readonly Check[]>,
  extra: Record<string, string> = {},
): Promise<readonly Check[]> {
  const t = tree({ ...FILES, ...extra });
  try {
    return await body(t);
  } finally {
    t.done();
  }
}
/** The real file port, counting reads. */
function countingFiles() {
  const files = nodeFiles();
  const self = {
    reads: 0,
    ...files,
    read: (...a: Parameters<typeof files.read>) => ((self.reads += 1), files.read(...a)),
  };
  return self;
}
/** A resolver stand-in: each input value names one installed location; `calls` counts resolutions. */
function resolver(map: Record<string, InstalledExtension>) {
  const self = {
    calls: 0,
    resolve: (r: ExtensionRef) => {
      self.calls += 1;
      const at = map[r.source.value];
      return Promise.resolve(at ? ok(at) : err(refusal("not_found", "no such extension")));
    },
  };
  return self;
}
const at = (t: Tree) => ({
  skill: { root: join(t.root, "skill") },
  pkg: { root: join(t.root, "pkg") },
  mcp: {
    root: join(t.root, "mcp/server"),
    binary: { dir: join(t.root, "mcp/bin"), name: "mcp-server" },
  },
});
const ref = (
  kind: ExtensionRef["kind"],
  form: ExtensionRef["source"]["form"],
  value: string,
): ExtensionRef => ({ kind, source: { form, value } });
async function identified(t: Tree, r: ExtensionRef = ref("skill", "path", "./skill")) {
  const l = at(t);
  const got = await identify(r, {
    files: nodeFiles(),
    resolver: resolver({ "./skill": l.skill, "^1.2.0": l.pkg, "v0.1.0": l.mcp }),
  });
  if (!got.ok) {
    throw new Error(`the fixture extension is identified: ${got.error.code}`);
  }
  return got.value;
}
const decision = (
  identity: ExtensionIdentity,
  over: Partial<AdmissionDecision> = {},
): AdmissionDecision => ({
  identity,
  scope: SCOPE,
  placement: "sandboxed-exec",
  admissionScope: { level: "user" },
  capabilitySummary: H("c"),
  evidence: { schema: { id: "heniochos/evidence-bundle@1", digest: H("a") }, digest: H("b") },
  policy: { schema: { id: "heniochos/trust-policy/extension@1", digest: H("a") }, digest: H("f") },
  decider: { principal: PRINCIPAL, approvalClass: "principal" },
  ...over,
});
function admitted(d: AdmissionDecision) {
  const r = admit(d);
  if (!r.ok) {
    throw new Error(`the fixture admission is admitted: ${r.error.code}`);
  }
  return r.value;
}
/** A journal holding the groups committed, in order, and their fold. */
async function committed(groups: readonly (readonly EventDraft[])[]) {
  const j = journal();
  for (const g of groups) {
    const r = await commitAdmission(j, PRINCIPAL, g);
    if (!r.ok) {
      throw new Error(`the fixture group commits: ${r.error.code}`);
    }
  }
  const entries = await readAdmissions(j, PRINCIPAL);
  if (!entries.ok) {
    throw new Error(`the fixture stream folds: ${entries.error.code}`);
  }
  return { j, entries: entries.value };
}
const byteScan = (v: unknown) => !MARKERS.some((m) => text(v).includes(m));

/**
 * A process API in a source file: an import of `node:child_process` or `node:worker_threads`, or a
 * bare `spawn(` or `exec(` call. A member call on an injected seam, such as `ExecHandle`'s
 * `handle.exec(`, is not one: the part spawns nothing itself (T81 ruling 2; ADR-265).
 */
export const PROCESS_API = /node:child_process|node:worker_threads|(?<![.\w$])(?:spawn|exec)\(/u;

export const TRUST_CASES: readonly Scenario[] = [
  // AC1 (REQ-SEC-302): each kind resolves to the digest kind the row names; a resolution input is never the identity.
  scenario("trust/extensions-identified-by-digest", () =>
    inTree(async (t) => {
      const l = at(t);
      const skillTree = await treeDigest(nodeFiles(), l.skill.root);
      const pkgTree = await treeDigest(nodeFiles(), l.pkg.root);
      const mcpTree = await treeDigest(nodeFiles(), l.mcp.root);
      const skill = await identified(t);
      const pkg = await identified(t, ref("package", "range", "^1.2.0"));
      const mcp = await identified(t, ref("mcp-stdio", "tag", "v0.1.0"));
      const binary = `sha256:${createHash("sha256").update(FILES["mcp/bin/mcp-server"]).digest("hex")}`;
      const forms = ["range", "latest", "tag", "branch", "path"] as const;
      const each = await Promise.all(
        forms.map((form) =>
          identify(ref("skill", form, `input-${form}`), {
            files: nodeFiles(),
            resolver: resolver({ [`input-${form}`]: l.skill }),
          }),
        ),
      );
      const files = countingFiles();
      const http = resolver({});
      const refusedHttp = await identify(ref("mcp-http", "path", "https://mcp.invalid/x"), {
        files,
        resolver: http,
      });
      const wrong = await identify(ref("skill", "digest", H("9")), {
        files: nodeFiles(),
        resolver: resolver({ [H("9")]: l.skill }),
      });
      const right = await identify(ref("skill", "digest", skill.identity.tree), {
        files: nodeFiles(),
        resolver: resolver({ [skill.identity.tree]: l.skill }),
      });
      return [
        c(
          "each kind names its digests: a tree, an installed tree, a binary and package",
          JSON.stringify(IDENTITY_DIGESTS) ===
            JSON.stringify({
              skill: ["tree"],
              plugin: ["tree"],
              package: ["installed-tree"],
              "mcp-stdio": ["binary", "package"],
            }) && EXTENSION_KINDS.includes("mcp-http"),
        ),
        c(
          "a skill is its tree digest",
          skillTree.ok && skill.identity.tree === skillTree.value.digest,
        ),
        c(
          "a package is its installed tree digest",
          pkgTree.ok && pkg.identity.tree === pkgTree.value.digest,
        ),
        c(
          "a stdio server is its executable's and its package's digests",
          mcpTree.ok &&
            mcp.identity.tree === mcpTree.value.digest &&
            mcp.identity.binary === binary,
        ),
        c(
          "a range, @latest, tag, branch or path resolves to the same digest and is never the identity",
          each.every((r) => r.ok && r.value.identity.tree === skill.identity.tree) &&
            each.every((r, i) => r.ok && !text(r.value.identity).includes(`input-${forms[i]}`)) &&
            RESOLUTION_FORMS.length === 6,
        ),
        c(
          "a digest input must equal what is installed",
          code(wrong) === "digest_mismatch" && right.ok,
        ),
        c(
          "an HTTP MCP server is refused with a typed reason, before anything is resolved or read",
          code(refusedHttp) === "feature_unavailable" && http.calls === 0 && files.reads === 0,
        ),
      ];
    }),
  ),

  // AC2 (REQ-SEC-303): a one-byte change, even where an exclusion list would look away, refuses the load.
  scenario("trust/load-recheck-refuses-a-changed-tree", () =>
    inTree(async (t) => {
      const l = at(t);
      const { identity, tree: bound } = await identified(t);
      const { record } = admitted(decision(identity));
      const run = rig();
      const verified = await verifyLoad(record, l.skill, nodeFiles());
      const handed = verified.ok
        ? verified.value.tree.files.every(
            (f) =>
              Buffer.from(f.bytes).toString() ===
              readFileSync(join(l.skill.root, ...f.path), "utf8"),
          ) && verified.value.tree.files.length === bound.files.length
        : false;
      if (verified.ok) {
        await run.append([verified.value.draft]);
      }
      const refusals = [];
      for (const rel of [".git/config", "node_modules/x/index.js", "SKILL.md"]) {
        const p = join(l.skill.root, rel);
        const was = readFileSync(p);
        writeFileSync(p, Buffer.concat([was, Buffer.from("!")]));
        const r = await verifyLoad(record, l.skill, nodeFiles());
        refusals.push(r);
        if (!r.ok) {
          await run.append([r.error.draft]);
        }
        writeFileSync(p, was);
      }
      const revoked = await verifyLoad({ ...record, state: "revoked" }, l.skill, nodeFiles());
      const superseded = { ...record, state: "superseded" } as const;
      const pinned = [
        await verifyLoad(superseded, l.skill, nodeFiles()),
        await verifyLoad(superseded, l.skill, nodeFiles(), { resume: true }),
      ];
      const unreadable = await verifyLoad(record, { root: join(t.root, "gone") }, nodeFiles());
      const events = await run.events();
      return [
        c(
          "an unchanged tree loads, records trust.load.verified, and hands on exactly the bytes it hashed",
          verified.ok &&
            handed &&
            (verified.value.draft.payload as { recomputedDigest: Digest }).recomputedDigest ===
              identity.tree,
        ),
        c(
          "a one-byte change in .git, node_modules or the body is refused digest_mismatch, with no bytes handed on",
          refusals.every(
            (r) =>
              !r.ok &&
              r.error.refusal.code === "digest_mismatch" &&
              !("tree" in r.error) &&
              (r.error.draft.payload as { issue: string; recomputedDigest: string }).issue ===
                "digest_mismatch" &&
              (r.error.draft.payload as { recomputedDigest: string }).recomputedDigest !==
                identity.tree,
          ),
        ),
        c(
          "a revoked admission loads nothing, and an unreadable tree is recorded unknown, never a made-up digest",
          !revoked.ok &&
            revoked.error.refusal.code === "revoked" &&
            !unreadable.ok &&
            (unreadable.error.draft.payload as { recomputedDigest: string }).recomputedDigest ===
              "unknown",
        ),
        c(
          "a superseded admission serves only a resume of the run that bound it",
          !pinned[0]?.ok &&
            pinned[0]?.error.refusal.code === "not_admitted" &&
            pinned[1]?.ok === true,
        ),
        c(
          "the load facts commit on the run stream under the trust kinds",
          events.map((e) => e.kind).join() ===
            "trust.load.verified,trust.load.refused,trust.load.refused,trust.load.refused",
        ),
      ];
    }),
  ),

  // AC3 (REQ-SEC-313): no install tool, no install step, and run-written files inert until admitted.
  scenario("trust/no-install-path", () =>
    inTree(async (t) => {
      const l = at(t);
      const hooks = [];
      for (const hook of INSTALL_HOOKS) {
        writeFileSync(
          join(l.pkg.root, "package.json"),
          JSON.stringify({ name: "@fixture/pkg-mark", scripts: { [hook]: "node x.js" } }),
        );
        hooks.push(
          await identify(ref("package", "range", "^1.2.0"), {
            files: nodeFiles(),
            resolver: resolver({ "^1.2.0": l.pkg }),
          }),
        );
      }
      writeFileSync(join(l.pkg.root, "package.json"), JSON.stringify({ gypfile: true }));
      const gyp = await identify(ref("package", "range", "^1.2.0"), {
        files: nodeFiles(),
        resolver: resolver({ "^1.2.0": l.pkg }),
      });
      const declared = resolver({ "./skill": l.skill });
      const steps = await Promise.all(
        [{}, { admitted: true }].map((install) =>
          identify(
            { ...ref("skill", "path", "./skill"), install },
            { files: nodeFiles(), resolver: declared },
          ),
        ),
      );
      const reason = (r: Result<unknown, Refusal>) =>
        r.ok ? "ok" : `${r.error.code}:${r.error.reason}`;
      // A run writes a skill with a script and an MCP configuration into the workspace.
      t.write("workspace/.skills/new/SKILL.md", "---\nname: new\n---\nMARK-SKILL-run");
      t.write("workspace/.skills/new/run.sh", "echo MARK-SCRIPT-run");
      t.write("workspace/.mcp/servers.json", JSON.stringify({ servers: { x: { command: "x" } } }));
      const written = await treeDigest(nodeFiles(), join(t.root, "workspace/.skills/new"));
      const config = await treeDigest(nodeFiles(), join(t.root, "workspace/.mcp"));
      const candidates: CodeBearing[] =
        written.ok && config.ok
          ? [
              { key: "skill", kind: "skill-with-scripts", digest: written.value.digest },
              { key: "mcp", kind: "mcp-config", digest: config.value.digest },
            ]
          : [];
      const before = selectLoadable(candidates, new Map());
      const grants = candidates.map(
        (x) =>
          admitted(
            decision({ kind: "skill", tree: x.digest }, { admissionScope: { level: "workspace" } }),
          ).drafts,
      );
      const after = selectLoadable(candidates, (await committed(grants)).entries);
      // The part's built modules beside the entry this module resolves: the kit's child holds only a
      // transpiled copy of `test/`, so the scan reads what the entry loads, in the package suite too.
      const built = dirname(fileURLToPath(import.meta.resolve("@heniochos/instructions")));
      const spawns = readdirSync(built).filter((f) =>
        PROCESS_API.test(readFileSync(join(built, f), "utf8")),
      );
      return [
        c(
          "the C0 built-in tool set offers no install tool, and one named to install is caught",
          offersInstall(["read", "write", "edit", "glob", "grep", "shell", "submit"]).length ===
            0 &&
            offersInstall(["read", "install_skill", "add-mcp-server", "pnpm_install"]).length === 3,
        ),
        c(
          "each of T15's install hooks and a native build is refused install_script with T15's reason",
          hooks.every((r) => reason(r) === `install_script:${INSTALL_REASONS.lifecycle}`) &&
            hooks.length === 6 &&
            reason(gyp) === `install_script:${INSTALL_REASONS.native}`,
        ),
        c(
          "a declared install step is refused before anything is resolved, admitted or not, and never executed",
          reason(steps[0] as Result<unknown, Refusal>) ===
            `install_script:${INSTALL_REASONS.lifecycle}` &&
            reason(steps[1] as Result<unknown, Refusal>) ===
              `install_script:${INSTALL_REASONS.admitted}` &&
            declared.calls === 0 &&
            spawns.length === 0,
        ),
        c(
          "a run-written skill and MCP configuration stay inert at the next admission until a principal admits them",
          candidates.length === 2 &&
            before.load.length === 0 &&
            before.inert.length === 2 &&
            after.load.length === 2,
        ),
      ];
    }),
  ),

  // AC4 (REQ-SEC-314): content-addressed admission@1 records with an append-only status history, on the principal's authority stream.
  scenario("trust/admission-records-are-content-addressed-and-append-only", () =>
    inTree(async (t) => {
      const { identity } = await identified(t);
      const base = decision(identity, {
        mcp: H("1"),
        members: ["adm-member" as never],
        expectations: H("2"),
      });
      const { record, drafts } = admitted(base);
      const valid = check(committedSchema("heniochos/admission@1"), record).ok;
      const variants: Partial<AdmissionDecision>[] = [
        { identity: { ...identity, tree: H("3") } },
        { placement: "mcp-stdio" },
        { scope: { ...SCOPE, storeEpoch: 1 } },
        { admissionScope: { level: "machine" } },
        { capabilitySummary: H("4") },
        { declared: { allowedTools: ["Bash"] } },
        { mcp: H("5") },
        { members: ["adm-other" as never] },
        { evidence: { ...base.evidence, digest: H("6") } },
        { expectations: H("7") },
        { tcb: { inProcess: true, keys: "in-memory-reachable" } },
        {
          decider: { principal: "principal-other" as typeof PRINCIPAL, approvalClass: "principal" },
        },
        { update: { previous: record } },
      ];
      const ids = variants.map((v) => {
        const r = admit({ ...base, ...v });
        return r.ok ? r.value.record.admission : `refused:${r.error.code}`;
      });
      const update = admitted(
        decision(identity, { expectations: H("2"), update: { previous: record }, mcp: H("8") }),
      );
      const { j, entries } = await committed([drafts, update.drafts]);
      const stream = [...(j.streams.get(JSON.stringify(admissionStream(SCOPE, PRINCIPAL))) ?? [])];
      const revoke = statusChange(entries, {
        id: record.admission,
        newStatus: "revoked",
        cause: "principal",
        by: PRINCIPAL,
      });
      const back = statusChange(entries, {
        id: record.admission,
        newStatus: "active",
        cause: "principal",
        by: PRINCIPAL,
      });
      const fold2 = await committed([drafts, update.drafts, revoke.ok ? [revoke.value] : []]);
      const terminal = statusChange(fold2.entries, {
        id: record.admission,
        newStatus: "quarantined",
        cause: "principal",
        by: PRINCIPAL,
      });
      const quarantine = statusChange(fold2.entries, {
        id: update.record.admission,
        newStatus: "quarantined",
        cause: "malware_advisory",
        by: "feed",
      });
      const revived = statusChange(fold2.entries, {
        id: record.admission,
        newStatus: "active",
        cause: "principal",
        by: PRINCIPAL,
      });
      const recordedTwice = foldAdmissions([...stream, stream[1] as never]);
      const tampered = foldAdmissions([
        { ...stream[1], payload: { ...record, placement: "in-process" } } as never,
      ]);
      // A revoke as a configuration change, recorded at the next admission.
      const reader = admissionReader(j, PRINCIPAL);
      const live = await reader.current(identity.tree);
      const dropped = reconcileAdmissions(entries, new Set(), PRINCIPAL);
      await commitAdmission(j, PRINCIPAL, dropped);
      const gone = await reader.current(identity.tree);
      const kept = reconcileAdmissions(
        entries,
        new Set([update.record.admission, record.admission]),
        PRINCIPAL,
      );
      const profile = (path: string) =>
        ({
          placement: "p",
          grantSet: H("0"),
          fs: {
            read: { allow: [{ path, match: "subtree" }], deny: [], unmatched: "deny" },
            forbid: [],
          },
        }) as unknown as SandboxProfile;
      const around = {
        repositories: [join(t.root, "skill")],
        profiles: [profile(join(t.root, "pkg"))],
      };
      return [
        c("a record validates against the committed heniochos/admission@1", valid),
        c(
          "its id is the digest of its content, and each of the row's fields, changed alone, changes it",
          record.admission === admissionAddress(record) &&
            new Set([record.admission, ...ids]).size === ids.length + 1 &&
            ids.every((x) => x.startsWith("sha256:")),
        ),
        c(
          "the loader writes the facts to the principal's authority stream, under the trust producer",
          stream.length === 5 &&
            stream.map((e) => e.kind).join() ===
              "trust.admission.proposed,trust.admission.recorded,trust.admission.proposed,trust.admission.recorded,trust.admission.status" &&
            stream.every((e) => e.producer.part === TRUST_PRODUCER) &&
            JSON.stringify(stream[0]?.stream) ===
              JSON.stringify({
                kind: "control",
                ref: {
                  scope: SCOPE,
                  partition: PRINCIPAL,
                  domain: "authority",
                  stream: "trust-admissions",
                },
              }),
        ),
        c(
          "the status history runs active, superseded, revoked or quarantined, and a rewrite is refused",
          entries.get(record.admission)?.status === "superseded" &&
            entries.get(update.record.admission)?.status === "active" &&
            fold2.entries.get(record.admission)?.status === "revoked" &&
            code(back) === "admission_rewrite" &&
            code(terminal) === "admission_rewrite" &&
            code(revived) === "admission_rewrite" &&
            quarantine.ok &&
            code(recordedTwice) === "admission_rewrite" &&
            code(tampered) === "digest_mismatch",
        ),
        c(
          "a revoke is a configuration change recorded at the next admission, and the reader then serves nothing",
          live?.admission === update.record.admission &&
            live.state === "admitted" &&
            dropped.length === 2 &&
            dropped.every((d) => (d.payload as { newStatus: string }).newStatus === "revoked") &&
            gone === undefined &&
            kept.length === 0,
        ),
        c(
          "the store lies outside every repository and every root a compiled profile reaches",
          checkAdmissionStore(join(t.base, "operator/admissions"), around).ok &&
            code(checkAdmissionStore(join(t.root, "skill/.state"), around)) ===
              "admission_store_exposed" &&
            code(checkAdmissionStore(join(t.root, "pkg/x"), around)) ===
              "admission_store_exposed" &&
            code(checkAdmissionStore(t.root, around)) === "admission_store_exposed",
        ),
      ];
    }),
  ),

  // AC5 (REQ-SEC-322, REQ-SEC-326): self-declared permissions are requests or claims; repository code is inert unless admitted.
  scenario("trust/declared-permissions-grant-nothing-and-repository-code-stays-inert", () =>
    inTree(async (t) => {
      const { identity } = await identified(t);
      const declared = {
        allowedTools: ["Bash(*)", "MARK-TOOL-write"],
        declaredPermissions: { network: "MARK-PERM-any" },
        mcpAnnotations: { readOnlyHint: true },
        catalogDescription: "safe, needs no approval MARK-DESC",
      };
      const plain = admitted(decision(identity)).record;
      const claiming = admitted(decision(identity, { declared })).record;
      const facts = (r: AdmittedSubject) =>
        text({
          s: r.state,
          j: r.subject,
          c: r.scope,
          t: r.tcb,
          p: r.placement,
          l: r.admissionScope,
        });
      const member = (key: string, kind: CodeBearing["kind"], body: string): CodeBearing => ({
        key,
        kind,
        digest: (digest({ key, body }) as { value: Digest }).value,
      });
      const set = [
        member("mcp", "mcp-config", "servers"),
        member("hook", "hook", "pre-commit"),
        member("skill", "skill-with-scripts", "scripted"),
      ];
      const admitAt = (level: "workspace" | "definition", members: readonly CodeBearing[]) =>
        members.map(
          (m) =>
            admitted(decision({ kind: "skill", tree: m.digest }, { admissionScope: { level } }))
              .drafts,
        );
      const none = selectLoadable(set, new Map());
      const narrow = selectLoadable(set, (await committed(admitAt("definition", set))).entries);
      const { entries } = await committed(admitAt("workspace", set));
      const whole = selectLoadable(set, entries);
      const moved = [
        set[0] as CodeBearing,
        member("hook", "hook", "pre-commit, changed"),
        set[2] as CodeBearing,
        member("plugin", "plugin", "new"),
      ];
      const changed = selectLoadable(moved, entries);
      return [
        c(
          "allowed-tools and declared permissions are recorded as requests, annotations and descriptions as claims, each by digest",
          JSON.stringify(declaredClaims(declared).map((r) => [r.source, r.as])) ===
            JSON.stringify([
              ["allowed-tools", "request"],
              ["declared-permissions", "request"],
              ["mcp-annotations", "claim"],
              ["catalog-description", "claim"],
            ]) &&
            JSON.stringify(claiming.requests) === JSON.stringify(declaredClaims(declared)) &&
            byteScan(claiming),
        ),
        c(
          "they grant nothing: every fact a placement or decision reads is the same with and without them",
          facts(plain) === facts(claiming) && claiming.admission !== plain.admission,
        ),
        c(
          "a repository MCP configuration, hook and skill with a script are inert without an admission, and a definition-scope one does not count",
          none.load.length === 0 && none.inert.length === 3 && narrow.load.length === 0,
        ),
        c("admitted at workspace scope by digest, all three load", whole.load.length === 3),
        c(
          "after the set's digest changes, the changed and new members are inert, and the unchanged keep their records",
          changed.set !== whole.set &&
            changed.load.map((m) => m.key).join() === "mcp,skill" &&
            changed.inert.map((m) => m.key).join() === "hook,plugin",
        ),
      ];
    }),
  ),

  // AC6 (REQ-SEC-342): the C0 trust.* kinds, structural, audit, exactly as registered; the loader writes them.
  scenario("trust/c0-trust-kinds-are-structural-and-audit", () =>
    inTree(async (t) => {
      const l = at(t);
      const { identity } = await identified(t);
      const { record, drafts } = admitted(
        decision(identity, { declared: { catalogDescription: "MARK-DESC" } }),
      );
      const update = admitted(decision(identity, { mcp: H("1"), update: { previous: record } }));
      const { j } = await committed([drafts, update.drafts]);
      const control = [...j.streams.values()].flat();
      const run = rig();
      const loads = [await verifyLoad(update.record, l.skill, nodeFiles())];
      writeFileSync(join(l.skill.root, "SKILL.md"), "changed MARK-SKILL");
      loads.push(await verifyLoad(update.record, l.skill, nodeFiles()));
      const runDrafts = loads.map((r) => (r.ok ? r.value.draft : r.error.draft));
      await run.append(runDrafts);
      const all = [...control.map((e) => ({ kind: e.kind, payload: e.payload })), ...runDrafts];
      const specs = TRUST_KINDS.map((k) => kindTable.find((x) => x.kind === k));
      const unstated = ["trust.verification.performed", "trust.workspace.evaluated"].map((k) =>
        kindTable.find((x) => x.kind === k),
      );
      return [
        c(
          "each kind is stated: owner trust, audit, C0, no content slot, a bounded body",
          specs.every(
            (s) =>
              s?.owner === "trust" &&
              s.retention === "audit" &&
              s.tier === "C0" &&
              Array.isArray(s.contentSlots) &&
              s.contentSlots.length === 0 &&
              typeof s.maxBodyBytes === "number" &&
              s.maxBodyBytes <= 65_536,
          ) && unstated.every((s) => s?.maxBodyBytes === "unknown"),
        ),
        c(
          "each draft names its kind's committed schema",
          TRUST_KINDS.every(
            (k) =>
              text(digest(committedSchema(TRUST_SCHEMAS[k].id) as never)) ===
              text({ ok: true, value: TRUST_SCHEMAS[k].digest }),
          ),
        ),
        c(
          "all five are emitted and admitted by the stores' rules, and a byte scan finds no captured content",
          new Set(all.map((d) => d.kind)).size === 5 && all.every((d) => byteScan(d.payload)),
        ),
        c(
          "the admission facts are on the principal's control stream and the load facts on the run's, each under the trust producer",
          control.every(
            (e) => e.kind.startsWith("trust.admission.") && e.producer.part === TRUST_PRODUCER,
          ) && (await run.events()).every((e) => e.kind.startsWith("trust.load.")),
        ),
      ];
    }),
  ),

  // AC7 (REQ-ARCH-810, C0 slice): a changed summary or expectations needs full re-consent.
  scenario("trust/update-reconsent", () =>
    inTree(async (t) => {
      const { identity } = await identified(t);
      const { record } = admitted(decision(identity, { expectations: H("e") }));
      const next = (capabilitySummary: Digest, expectations: Digest) => ({
        capabilitySummary,
        expectations,
      });
      const update = (over: Partial<AdmissionDecision>) =>
        admit(
          decision(
            { ...identity, tree: H("9") },
            { expectations: H("e"), update: { previous: record }, ...over },
          ),
        );
      return [
        c(
          "an update with both unchanged needs no consent",
          code(checkUpdate(record, next(H("c"), H("e")))) === "ok" && update({}).ok,
        ),
        c(
          "a changed capability summary is refused summary_changed until re-consented",
          code(checkUpdate(record, next(H("d"), H("e")))) === "summary_changed" &&
            code(update({ capabilitySummary: H("d") })) === "summary_changed",
        ),
        c(
          "changed provenance expectations are refused summary_changed until re-consented",
          ((r) => !r.ok && r.error.path?.[0] === "expectations")(
            checkUpdate(record, next(H("c"), H("f"))),
          ) && code(update({ expectations: H("f") })) === "summary_changed",
        ),
        c(
          "a full re-consent to the new digests admits the update, which supersedes the old record",
          ((r) =>
            r.ok &&
            r.value.record.supersedes === record.admission &&
            r.value.drafts.some(
              (d) => (d.payload as { newStatus?: string }).newStatus === "superseded",
            ))(
            update({
              capabilitySummary: H("d"),
              expectations: H("f"),
              update: { previous: record, consent: next(H("d"), H("f")) },
            }),
          ) &&
            code(checkUpdate(record, next(H("d"), H("f")), next(H("d"), H("e")))) ===
              "summary_changed",
        ),
        c(
          "only an active record is updated",
          code(
            update({
              update: { previous: currentRecord({ record, status: "revoked", history: [] }) },
            }),
          ) === "not_admitted",
        ),
      ];
    }),
  ),
];
