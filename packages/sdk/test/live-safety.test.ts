import "./no-network.js";
// T94b AC7 (deliverable 7; D-T85-3's host clause; T85a's host-safety scan is the model; ADR-299). A
// source scan of `sdk`'s `src/` and `child/` finds the host reads only in the host port module: a
// `homedir` or `userInfo` identifier, `process.env`, `process.platform`, `import.meta.resolve`, a
// `macosFacts` or `checkHelper` call, `createRequire`, and an import of `node:fs`, `node:fs/promises`,
// `node:os` or `node:module`, or of bare `fs` or `os`. It admits one other file-system import, the
// policy-file reader's `node:fs/promises` (ADR-298), and finds no literal that starts with `~`
// anywhere. A `homedir()` call or a file-system import put into another module fails it. Beside it, a
// scan of this ticket's tests finds every host port built with all of its readers injected, and no
// test reaching for the real home or Node's own environment object.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const PKG = fileURLToPath(new URL("..", import.meta.url));
const HOST = "src/defaults/host.ts";
const FS_IMPORTS = [
  "node:fs",
  "node:fs/promises",
  "node:os",
  "node:module",
  "fs",
  "fs/promises",
  "os",
];
/** The host-reading imports admitted outside the host port, by module. */
const ADMITTED: Readonly<Record<string, readonly string[]>> = {
  "src/defaults/policy-files.ts": ["node:fs/promises"],
};
const walk = (dir: string): string[] =>
  readdirSync(join(PKG, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? walk(join(dir, e.name))
      : /\.(m?[jt]s)$/u.test(e.name)
        ? [join(dir, e.name)]
        : [],
  );
const read = (f: string) => readFileSync(join(PKG, f), "utf8");
const isId = (n: ts.Node | undefined, text: string) =>
  n !== undefined && ts.isIdentifier(n) && n.text === text;

/** Every host read in `text`, and every `~` literal, as `<file>: <what>`. */
function hostReads(file: string, text: string): string[] {
  const out: string[] = [];
  const at = (what: string) => out.push(`${file}: ${what}`);
  const visit = (node: ts.Node): void => {
    if (ts.isIdentifier(node) && ["homedir", "userInfo", "createRequire"].includes(node.text)) {
      at(node.text);
    }
    if (ts.isPropertyAccessExpression(node) && isId(node.expression, "process")) {
      if (node.name.text === "env" || node.name.text === "platform") {
        at(`process.${node.name.text}`);
      }
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      node.name.text === "resolve" &&
      ts.isMetaProperty(node.expression)
    ) {
      at("import.meta.resolve");
    }
    if (
      ts.isCallExpression(node) &&
      (isId(node.expression, "macosFacts") || isId(node.expression, "checkHelper"))
    ) {
      at(`${(node.expression as ts.Identifier).text}()`);
    }
    const spec =
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier
        ? node.moduleSpecifier
        : undefined;
    if (spec && ts.isStringLiteral(spec) && FS_IMPORTS.includes(spec.text)) {
      at(`import ${spec.text}`);
    }
    if ((ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) && node.text.startsWith("~")) {
      out.push(`${file}: literal ~`);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}
/** The reads the rule does not admit: any `~` literal, and any host read outside the host port or its admitted imports. */
const stray = (file: string, text: string) =>
  hostReads(file, text).filter((f) => {
    const what = f.slice(file.length + 2);
    return (
      what === "literal ~" ||
      (file !== HOST && !(ADMITTED[file] ?? []).some((s) => what === `import ${s}`))
    );
  });

/** Every import of a `test/` module in `text`, static or dynamic (T94m.3: no test-only identity reaches `src`). */
function testImports(file: string, text: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    const spec =
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier
        ? node.moduleSpecifier
        : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
          ? node.arguments[0]
          : undefined;
    const to = spec && ts.isStringLiteral(spec) ? spec.text : "";
    const target = to.startsWith(".") ? join(dirname(file), to) : to;
    if (target.startsWith("test/") || target.includes("/test/")) {
      out.push(`${file}: import ${to}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}

describe("the host-safety scan of sdk's source (AC7)", () => {
  const files = [...walk("src"), ...walk("child")];

  it("finds the host reads in the host port only, besides the policy reader's file-system import", () => {
    expect(files).toContain(HOST);
    expect(files.flatMap((f) => stray(f, read(f)))).toEqual([]);
    // The host port holds each read the scan looks for.
    expect(
      hostReads(HOST, read(HOST))
        .map((f) => f.slice(HOST.length + 2))
        .sort(),
    ).toEqual(
      expect.arrayContaining([
        "checkHelper()",
        "homedir",
        "import node:fs",
        "import node:os",
        "import.meta.resolve",
        "macosFacts()",
        "process.env",
        "process.platform",
      ]),
    );
  });

  it("fails on a homedir() call, a file-system import or a ~ path put into another module", () => {
    const live = "src/defaults/live.ts";
    for (const [line, finding] of [
      ['import { homedir } from "node:os";\nexport const h = () => homedir();', "homedir"],
      ['import { readFileSync } from "node:fs";', "import node:fs"],
      ['import { readFile } from "node:fs/promises";', "import node:fs/promises"],
      ['import { createRequire } from "node:module";', "createRequire"],
      ["export const p = () => process.platform;", "process.platform"],
      ["export const e = () => process.env;", "process.env"],
      ['export const t = "~/.heniochos";', "literal ~"],
    ] as const) {
      expect(stray(live, `${read(live)}\n${line}\n`)).toContain(`${live}: ${finding}`);
    }
    // T94l's and T94m.1's new modules hold the scan too, and its mutant fails there.
    for (const added of [
      "src/defaults/engine-content.ts",
      "src/defaults/engine-governance.ts",
      "src/defaults/custody-recorder.ts",
    ]) {
      expect(files).toContain(added);
      const mutant = `${read(added)}\nimport { homedir } from "node:os";\nexport const h = () => homedir();\n`;
      expect(stray(added, mutant)).toContain(`${added}: homedir`);
    }
    expect(
      stray(
        "src/defaults/policy-files.ts",
        `${read("src/defaults/policy-files.ts")}\nimport os from "node:os";\n`,
      ),
    ).toEqual(["src/defaults/policy-files.ts: import node:os"]);
  });

  it("finds no src or child module importing a test module, and fails on one put into governance (T94m.3)", () => {
    expect(files.flatMap((f) => testImports(f, read(f)))).toEqual([]);
    const added = "src/defaults/engine-governance.ts";
    const mutant = `${read(added)}\nimport { erasingIdentity } from "../../test/erasure-support.js";\n`;
    expect(testImports(added, mutant)).toEqual([`${added}: import ../../test/erasure-support.js`]);
  });
});

// This ticket's tests: every host port has all seven readers injected (T94k adds the instruction
// files reader), and none reads the real host.
const TESTS = [
  "test/live-support.ts",
  "test/live-start.test.ts",
  "test/live-fields.test.ts",
  "test/host-port.test.ts",
  "test/model-route.test.ts",
  // The census's module and its world (T94k.3), which build their host port in memory.
  "test/census.ts",
  "test/census-world.ts",
  // T94l's content release, governance and erasure tests and their support.
  "test/governance-support.ts",
  "test/engine-export.test.ts",
  "test/engine-governance.test.ts",
  "test/engine-erasure.test.ts",
  "test/erasure-support.ts",
  // T94m.1's custody facts and their support.
  "test/custody-support.ts",
  "test/custody-facts.test.ts",
  "test/custody-recorder.test.ts",
  // T94m.3's restored-store world and its retention and restore cases.
  "test/restored-support.ts",
  "test/engine-restore.test.ts",
  "test/engine-policy.test.ts",
  // T94n's resume support and its re-attach and re-execution cases.
  "test/recovery-support.ts",
  "test/composed-reattach.test.ts",
  "test/composed-reexecute.test.ts",
  "test/composed-reedit.test.ts",
  "test/composed-materialize-resume.test.ts",
  "test/recovery-steps.test.ts",
  "test/composed-refused-handover.test.ts",
  "test/composed-redispatch.test.ts",
  "test/composed-resumed-route.test.ts",
  "test/composed-unrebuilt.test.ts",
  "test/composed-checkpoint.test.ts",
  // T94n.1's resume and hand-over cases, its rebind and its MCP reconnection.
  "test/composed-resume-ledger.test.ts",
  "test/composed-takeover-cases.test.ts",
  "test/composed-rebind.test.ts",
  "test/composed-mcp-reconnect.test.ts",
  // T94n.1a's exec turn push and resumed turn cases.
  "test/composed-exec-turn.test.ts",
  "test/composed-resumed-turn.test.ts",
  // T94n.1b's custody view and gate-marked loss cases.
  "test/custody-view.test.ts",
  "test/custody-gate-loss.test.ts",
  // T94n.2's answered-before-stop pin, its engine cases and its recovery operations case.
  "test/composed-answered-resume.test.ts",
  "test/engine-held-answer.test.ts",
  "test/composed-recovery-operations.test.ts",
  // T94n.2a's restored proposed calls: the composed crash, host-stop and interim cases, and the helper's.
  "test/composed-restored-calls.test.ts",
  // T94n.2b's resumed approved calls: the built-ins' first-attempt read, and the ordinal case.
  "test/builtin-precondition.test.ts",
  "test/composed-resumed-ordinal.test.ts",
  // T94n.3's cases: the refused fingerprints' close (O1), the resumed request's fingerprints, the stand-in
  // fence's read-back and repeats, and the validator's budget admission.
  "test/composed-refused-fingerprints.test.ts",
  "test/composed-sandbox-fingerprints.test.ts",
  "test/composed-stand-in-fence.test.ts",
  "test/composed-validation-budget.test.ts",
  // T94n.4's cases: the exec placement's permitted credentialed route.
  "test/composed-exec-credential.test.ts",
  // T94n.4a's cases: decision 1's mint from the unmatched default on the composed run.
  "test/composed-default-ask.test.ts",
  // T94n.4c's cases: the model route's request check, and its retried and resumed requests.
  "test/composed-request-check.test.ts",
  "test/composed-request-attempts.test.ts",
  // T94n.5's cases: the read-only skill mount, its table and its recovery check.
  "test/composed-mount.test.ts",
  "test/run-mounts.test.ts",
  // T94n.5a's cases: the skill script on the mount, and its mint exclusion under the broker hop.
  "test/composed-script.test.ts",
  "test/composed-script-broker.test.ts",
  // T94n.5b's cases: the narrow form's tiers, and a server's credentialed egress and its turn push.
  "test/binding-tiers.test.ts",
  "test/composed-mcp-credential.test.ts",
  // T94n.6's cases: the recorded request at revision 2, read back, and its other-run mutant.
  "test/composed-recorded-request.test.ts",
  "test/composed-recorded-request-mutant.test.ts",
  // T94n.6a's cases and support: the run's views and strict check, the usage half and the byte scan.
  "test/views-support.ts",
  "test/composed-views.test.ts",
  "test/composed-views-mutant.test.ts",
  "test/composed-strict.test.ts",
  "test/composed-strict-mutant.test.ts",
  "test/composed-usage.test.ts",
  "test/scan-support.ts",
  "test/composed-scan.test.ts",
  // T94n.8's cases and support: the oracle's placement and view, its refusal, no mint and recovery.
  "test/strong-support.ts",
  "test/composed-strong.test.ts",
  "test/composed-strong-recovery.test.ts",
  // FIX.2's tools' write over the macOS handle (AC8), which builds no host port.
  "test/handle-pre-image.test.ts",
  // T94n.8a's cases: the credential modes, the composed REQ-SEC-521 check and the held attempt.
  "test/composed-credential-mode.test.ts",
  "test/composed-placements.test.ts",
  "test/composed-held-attempt.test.ts",
  // T94n.9's cases: the disclosure gate over the composed engine's plaintext export.
  "test/engine-disclosure.test.ts",
  // T94n.9a's cases: the resumed lease gate, the host-stop lease, and the held orchestrator with its stub.
  "test/resumed-leases.test.ts",
  "test/composed-resumed-lease.test.ts",
  "test/composed-held-orchestrator.test.ts",
  "test/fixtures/held-stub.worker.mjs",
  // T94o's cases and support: the plan's trust binding, the budget notice, the eval path's oracle
  // mapping with the oracle's layer joined, and the raw-TCP preset's refusal.
  "test/run-plan.test.ts",
  "test/composed-plan-trust.test.ts",
  "test/composed-plan-trust-mutant.test.ts",
  "test/budget-notice-support.ts",
  "test/composed-notice.test.ts",
  "test/composed-notice-mutant.test.ts",
  "test/oracle-layer.test.ts",
  "test/eval-oracle.test.ts",
  "test/eval-oracle-mutant.test.ts",
  "test/egress-raw-support.ts",
  "test/composed-egress-raw.test.ts",
  "test/composed-egress-raw-mutant.test.ts",
  // T94o.1's docs test and the page's second snippet, which it runs over the composed world.
  "test/docs.test.ts",
  "test/run.snippet.ts",
  // FIX.8's cases: the eval path's in-loop test environment.
  "test/eval-environment.test.ts",
  // FIX.9's cases: the operator's workspace include on the composed run.
  "test/composed-operator.test.ts",
  // FIX.10's cases: the composed run's plan artifact and its copy's credential-store roots.
  "test/composed-integrity.test.ts",
  // FIX.16's cases: the eval subject's seeded entries under the operator include.
  "test/eval-operator.test.ts",
  // FIX.23's cases: an answer or a cancel sent while a held run is closing.
  "test/engine-answer-closing.test.ts",
];
const READERS = [
  "platform",
  "home",
  "environment",
  "macosFacts",
  "checkHelper",
  "packageDir",
  "instructionFiles",
];
/** Each host port built without all seven readers, and each real-host reach, in a test file. */
function testReaches(file: string, text: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && isId(node.expression, "createCompositionHost")) {
      const arg = node.arguments[0];
      const keys =
        arg && ts.isObjectLiteralExpression(arg)
          ? arg.properties.flatMap((p) => (p.name && ts.isIdentifier(p.name) ? [p.name.text] : []))
          : [];
      if (!READERS.every((r) => keys.includes(r))) {
        out.push(`${file}: a host port with a production reader`);
      }
    }
    if (ts.isIdentifier(node) && (node.text === "homedir" || node.text === "userInfo")) {
      out.push(`${file}: ${node.text}`);
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      isId(node.expression, "process") &&
      node.name.text === "env"
    ) {
      out.push(`${file}: process.env`);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}

describe("this ticket's tests inject every host reader (AC7)", () => {
  it("builds each host port with all seven readers and reaches for no real home or environment", () => {
    expect(TESTS.flatMap((t) => testReaches(t, read(t)))).toEqual([]);
    const mutant = `${read("test/live-support.ts")}\nexport const real = createCompositionHost({ platform: () => "darwin" });\n`;
    expect(testReaches("test/live-support.ts", mutant)).toEqual([
      "test/live-support.ts: a host port with a production reader",
    ]);
    // A port with every reader but the instruction files reader fails too (T94k).
    const readers = READERS.filter((r) => r !== "instructionFiles").map((r) => `${r}: () => 1`);
    const six = `export const host = createCompositionHost({ ${readers.join(", ")} });\n`;
    expect(testReaches("test/live-support.ts", six)).toEqual([
      "test/live-support.ts: a host port with a production reader",
    ]);
  });
});
