// T16 AC1–AC4 and AC7: licence classification (SD-014), notices and the copied-source ledger (SD-014),
// the project licence and package convention (SD-015), the published text, and the six LV-11 checks
// with their mutants. Offline: fixtures are fictitious or come from the repository's own LICENSE,
// installed closure and packed artifacts.
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT, sha256 } from "../lib/common.mjs";
import { jsonDigest } from "../lib/canonical.mjs";
import { POLICY_FILE, TRUSTED_POLICY_DIGEST } from "../admission/admit.mjs";
import { writeAudit } from "../admission/audit.mjs";
import { resolveClosure } from "../admission/closure.mjs";
import { installedPackages } from "../admission/install.mjs";
import {
  checkLicenceReview,
  classifyLicence,
  family,
  identifyText,
  licenceSubject,
  spdxBranches,
} from "../admission/licence.mjs";
import {
  copiedSourceCheck,
  incumbentCodeCheck,
  licenceAdmissionCheck,
  noticesCheck,
  oneLicenceCheck,
  projectLicenceCheck,
} from "../admission/licence-checks.mjs";
import {
  COPIED_SOURCE_FILE,
  bindNotices,
  extractArtifact,
  readFiles,
  readLedger,
  retainedNotice,
} from "../admission/notices.mjs";
import { PUBLISHED_TEXTS, scanPublishedText } from "../admission/project-licence.mjs";
import { IDS, SCHEMAS } from "../admission/schemas.mjs";
import registry from "../lv11/registry.mjs";
import { packAll } from "../pack/harness.mjs";
import { fixtureRoot } from "./admission-fixtures.mjs";
import {
  COPIED,
  MODIFIED_MIT,
  RULES,
  TEXTS,
  file,
  ledgerEntry,
  licenceRoot,
  tarball,
  templateRoot,
} from "./licence-fixtures.mjs";
import { writeTree } from "./helpers.mjs";

const C = await import(join(REPO_ROOT, "packages/contracts/dist/index.js"));
const D = `sha256:${"d".repeat(64)}`;
const subject = (files, x = {}) =>
  licenceSubject(
    { identity: { name: "fixture", version: "1.0.0", digest: D }, scope: "runtime", files, ...x },
    RULES,
  );
const classify = (s, reviews = []) =>
  classifyLicence(s, RULES, { policyDigest: TRUSTED_POLICY_DIGEST, reviews });
const codes = (fs) => fs.map((f) => f.code);
const human = {
  reviewer: "a scoped licence reviewer",
  reviewedAt: "2001-02-03T04:05:06.000Z",
  interactive: true,
};
const ctx = (root, artifacts = []) => ({ root, artifacts, now: new Date() });

describe("AC1 — licence classification from the artifact's own files (REQ-ARCH-1110, REQ-PLAT-200, -201, -202)", () => {
  it("classifies from the licence file, never the forge identifier, and records the disagreement", () => {
    const d = classify(
      subject([file("LICENSE", TEXTS.MIT), file("index.js")], {
        declaredExpression: "MIT",
        forgeExpression: "Apache-2.0",
      }),
    );
    expect(d).toMatchObject({
      verdict: "allow",
      code: "licence/allowed",
      expression: "MIT",
      obligations: ["notice"],
      reasons: [],
    });
    expect(d.disagreements).toEqual([
      { source: "forge", reported: "Apache-2.0", concluded: "MIT" },
    ]);
    // A manifest identifier that disagrees with the file is recorded too; the file still decides.
    expect(
      classify(subject([file("LICENSE", TEXTS.MIT)], { declaredExpression: "GPL-3.0-only" })),
    ).toMatchObject({
      verdict: "allow",
      expression: "MIT",
      disagreements: [{ source: "manifest", reported: "GPL-3.0-only", concluded: "MIT" }],
    });
  });

  it("does not admit a badge-only package: a declared or forge-reported licence with no licence file", () => {
    const d = classify(
      subject([file("index.js"), file("README.md", "[![license: MIT](badge.svg)]\n")], {
        declaredExpression: "MIT",
        forgeExpression: "MIT",
      }),
    );
    expect(d).toMatchObject({
      verdict: "review",
      code: "licence/review_required",
      expression: null,
      reasons: [{ code: "licence-file-missing", path: null }],
    });
  });

  it("admits each reviewed permissive licence automatically, from fixture texts and from real installed texts", () => {
    for (const id of RULES.permissive) {
      expect(classify(subject([file("LICENSE", TEXTS[id])])), id).toMatchObject({
        verdict: "allow",
        expression: id,
      });
    }
    // Every real licence file in the installed closure that names one recognised text is the licence its manifest declares.
    const seen = new Set();
    for (const p of installedPackages(REPO_ROOT) ?? []) {
      const roots = readFiles(join(REPO_ROOT, dirname(p.path))).filter(
        (f) => !f.path.includes("/") && f.text !== undefined && /^licen[cs]e/i.test(f.path),
      );
      for (const f of roots) {
        const { terms } = identifyText(f.text, RULES);
        if (terms) {
          expect(
            spdxBranches(p.manifest.license ?? "")
              ?.flat()
              .map(family) ?? [],
            p.id,
          ).toContain(terms);
          seen.add(terms);
        }
      }
    }
    expect(identifyText(TEXTS["Apache-2.0"], RULES).terms).toBe("Apache-2.0");
    expect(seen.size).toBeGreaterThan(0);
  });

  it("routes another OSI licence to scoped review and never bans it; denies known non-OSI terms", () => {
    for (const id of ["MPL-2.0", "GPL-3.0"]) {
      expect(classify(subject([file("LICENSE", TEXTS[id])])), id).toMatchObject({
        verdict: "review",
        code: "licence/review_required",
        reasons: [{ code: "licence-osi-review", path: "LICENSE" }],
      });
    }
    expect(classify(subject([file("LICENSE", TEXTS["BUSL-1.1"])]))).toMatchObject({
      verdict: "deny",
      code: "licence/denied",
      reasons: [{ code: "licence-not-osi", path: "LICENSE" }],
    });
  });

  it("records an SPDX OR branch choice with the file that offers it, and combines AND obligations", () => {
    const either = classify(
      subject([file("LICENSE-MIT", TEXTS.MIT), file("LICENSE-APACHE", TEXTS["Apache-2.0"])], {
        declaredExpression: "(MIT OR Apache-2.0)",
      }),
    );
    expect(either).toMatchObject({ verdict: "allow", expression: "Apache-2.0", disagreements: [] });
    expect(either.branchChoices).toEqual([
      { expression: "(MIT OR Apache-2.0)", selected: "Apache-2.0", offeredBy: ["LICENSE-APACHE"] },
    ]);
    // Only the MIT file is shipped: the branch the files offer is selected.
    expect(
      classify(subject([file("LICENSE", TEXTS.MIT)], { declaredExpression: "MIT OR Apache-2.0" }))
        .branchChoices,
    ).toEqual([{ expression: "MIT OR Apache-2.0", selected: "MIT", offeredBy: ["LICENSE"] }]);
    const both = classify(
      subject([file("LICENSE-MIT", TEXTS.MIT), file("LICENSE-BSD", TEXTS["BSD-3-Clause"])], {
        declaredExpression: "MIT AND BSD-3-Clause",
      }),
    );
    expect(both).toMatchObject({
      verdict: "allow",
      expression: "MIT AND BSD-3-Clause",
      obligations: ["notice", "other"],
    });
    // A subtree under another grant combines with the root's obligations.
    expect(
      classify(
        subject([file("LICENSE", TEXTS.MIT), file("vendor/x/LICENSE", TEXTS["Apache-2.0"])]),
      ),
    ).toMatchObject({ verdict: "allow", obligations: ["notice", "attribution", "modifications"] });
    expect(
      classify(subject([file("LICENSE", TEXTS.MIT), file("vendor/x/LICENSE", TEXTS["MPL-2.0"])]))
        .verdict,
    ).toBe("review");
    expect(spdxBranches("(MIT OR Apache-2.0) AND ISC")).toEqual([
      ["MIT", "ISC"],
      ["Apache-2.0", "ISC"],
    ]);
    for (const bad of ["", "MIT OR", "(MIT", "MIT AND OR ISC", "Apache 2.0 license"]) {
      expect(spdxBranches(bad), bad).toBeNull();
    }
  });

  it("blocks automatic admission on unknown, modified, combined or contradictory terms", () => {
    const reasonOf = (files, x) => {
      const d = classify(subject(files, x));
      expect(d.verdict).toBe("review");
      return d.reasons.map((r) => r.code);
    };
    expect(reasonOf([file("LICENSE", TEXTS.custom)])).toEqual(["licence-text-unknown"]);
    expect(reasonOf([file("LICENSE", MODIFIED_MIT)])).toEqual(["licence-text-modified"]);
    // A recognised text grown past its word bound carries added terms, marker or not.
    expect(
      reasonOf([
        file(
          "LICENSE",
          `${TEXTS.MIT}\nAdditional terms: ${"the licensee shall also observe these further terms. ".repeat(40)}`,
        ),
      ]),
    ).toEqual(["licence-text-modified"]);
    expect(reasonOf([file("LICENSE", `${TEXTS.MIT}\n${TEXTS.ISC}`)])).toEqual([
      "licence-text-ambiguous",
    ]);
    expect(reasonOf([file("LICENSE", TEXTS.MIT), file("LICENSE-ISC", TEXTS.ISC)])).toEqual([
      "licence-terms-contradictory",
    ]);
    expect(
      reasonOf([file("LICENSE", TEXTS.MIT), file("LICENSE-ISC", TEXTS.ISC)], {
        declaredExpression: "MIT AND Apache-2.0",
      }),
    ).toEqual(["licence-terms-contradictory"]);
    // A contradictory set that includes a non-OSI grant is denied.
    expect(
      classify(subject([file("LICENSE", TEXTS.MIT), file("LICENSE-EE", TEXTS["BUSL-1.1"])]))
        .verdict,
    ).toBe("deny");
  });

  it("applies a scoped human review only to its exact subject and scope", () => {
    const s = subject([file("LICENSE", TEXTS["MPL-2.0"])]);
    const review = {
      schema: IDS.licenceReview,
      subject: jsonDigest(s),
      artifactScope: "runtime",
      decision: "allow",
      expression: "MPL-2.0",
      obligations: ["notice", "source"],
      rationale: "an unmodified build tool, never redistributed",
      review: human,
    };
    expect(checkLicenceReview(review)).toEqual([]);
    expect(classify(s, [review])).toMatchObject({
      verdict: "allow",
      code: "licence/reviewed",
      reviewer: jsonDigest(review),
      obligations: ["notice", "source"],
    });
    const changed = subject([file("LICENSE", TEXTS["MPL-2.0"]), file("extra.js")]);
    expect(classify(changed, [review]).verdict).toBe("review");
    expect(
      classify(subject([file("LICENSE", TEXTS["MPL-2.0"])], { scope: "build-only" }), [
        { ...review, subject: jsonDigest({ ...s, scope: "build-only" }) },
      ]).verdict,
    ).toBe("review");
    expect(
      checkLicenceReview({ ...review, review: { ...human, interactive: false }, rationale: "" }),
    ).toEqual(["rationale", "human-review"]);
    // A review never overrides a denial.
    const busl = subject([file("LICENSE", TEXTS["BUSL-1.1"])]);
    expect(classify(busl, [{ ...review, subject: jsonDigest(busl) }]).verdict).toBe("deny");
  });

  it("emits records that validate against their schemas by T2's one engine", () => {
    const s = subject([file("LICENSE", TEXTS.MIT), file("NOTICE", "Fixture\n")], {
      declaredExpression: "MIT",
    });
    const d = classify(s);
    for (const [id, value] of [
      [IDS.licenceSubject, s],
      [IDS.licenceDecision, d],
      [IDS.copiedSourceLedger, readLedger(REPO_ROOT)],
    ]) {
      expect(C.validator(SCHEMAS[id])(value).ok, id).toBe(true);
    }
    expect(s.notices).toEqual([{ path: "NOTICE", digest: `sha256:${sha256("Fixture\n")}` }]);
    expect(() =>
      licenceSubject(
        { identity: { name: "x", version: "1.0.0", digest: D }, scope: "anywhere", files: [] },
        RULES,
      ),
    ).toThrow(/distribution scope/);
  });
});

describe("AC2 — notices bound to each packed artifact, and the copied-source ledger (REQ-PLAT-203, REQ-PLAT-204)", () => {
  it("verifies each tarball from T1's pack harness after extraction; removing or changing a notice fails", async () => {
    const root = templateRoot();
    const artifacts = packAll(root, join(root, "out", "a"));
    const ok = await noticesCheck.run(ctx(root, artifacts));
    expect(ok.findings).toEqual([]);
    const binding = bindNotices(root, artifacts[0], null, RULES);
    expect(C.validator(SCHEMAS[IDS.noticeBinding])(binding).ok).toBe(true);
    expect(binding.materials.map((m) => [m.kind, m.path, m.sha256])).toEqual([
      ["licence", "LICENSE", RULES.project.licenceSha256],
      ["notice", "NOTICE", sha256(readFileSync(join(root, "NOTICE")))],
    ]);
    expect(extractArtifact(artifacts[0].path).find((f) => f.path === "NOTICE")?.sha256).toBe(
      sha256(readFileSync(join(root, "NOTICE"))),
    );
    rmSync(join(root, "tooling/package-template/NOTICE"));
    const without = await noticesCheck.run(ctx(root, packAll(root, join(root, "out", "b"))));
    expect(without.findings.map((f) => [f.rule, f.code, f.path])).toEqual([
      [
        "REQ-PLAT-203",
        "notice-missing.notice",
        "heniochos-package-template-0.0.0.tgz/package/NOTICE",
      ],
    ]);
    writeFileSync(join(root, "tooling/package-template/NOTICE"), "Another notice\n");
    expect(
      codes((await noticesCheck.run(ctx(root, packAll(root, join(root, "out", "c"))))).findings),
    ).toEqual(["notice-differs.notice"]);
  });

  it("fails a file copied from OSI source with no ledger entry, and passes a complete entry", async () => {
    const noticeSha256 = retainedNotice("src/copied.ts", COPIED, RULES, "MIT");
    const copied = { "packages/a/src/copied.ts": COPIED };
    expect(
      (await copiedSourceCheck.run(ctx(licenceRoot(copied, { ledger: [] })))).findings.map((f) => [
        f.code,
        f.path,
      ]),
    ).toEqual([["copied-source-untracked.copyright-line", "packages/a/src/copied.ts"]]);
    expect(codes((await copiedSourceCheck.run(ctx(licenceRoot(copied)))).findings)).toEqual([
      "copied-source-ledger-missing",
      "copied-source-untracked.copyright-line",
    ]);
    expect(
      await copiedSourceCheck.run(
        ctx(licenceRoot(copied, { ledger: [ledgerEntry(COPIED, { noticeSha256 })] })),
      ),
    ).toEqual({ findings: [], details: { entries: 1 } });
    // The project's own copyright holder (the root NOTICE's) is not a third-party mark; another holder is.
    expect(
      (
        await copiedSourceCheck.run(
          ctx(
            licenceRoot(
              {
                "packages/a/src/own.ts":
                  "// Copyright 2026 The Heniochos Authors\n// SPDX-License-Identifier: Apache-2.0\n",
              },
              { ledger: [] },
            ),
          ),
        )
      ).findings,
    ).toEqual([]);
    expect(
      codes(
        (
          await copiedSourceCheck.run(
            ctx(
              licenceRoot(
                {
                  "packages/a/src/own.ts":
                    "// Copyright 2026 The Heniochos Authors\n// Copyright (c) 2020 Example Upstream Authors\n",
                },
                { ledger: [] },
              ),
            ),
          )
        ).findings,
      ),
    ).toEqual(["copied-source-untracked.copyright-line"]);
    // Other marks: a foreign SPDX header and a bare licence text.
    expect(
      codes(
        (
          await copiedSourceCheck.run(
            ctx(
              licenceRoot(
                { "packages/a/src/x.ts": "// SPDX-License-Identifier: MIT\n" },
                { ledger: [] },
              ),
            ),
          )
        ).findings,
      ),
    ).toEqual(["copied-source-untracked.spdx-header"]);
    expect(
      codes(
        (
          await copiedSourceCheck.run(
            ctx(
              licenceRoot(
                { "packages/a/docs/terms.txt": TEXTS.ISC.replace(/^Copyright.*$/m, "") },
                { ledger: [] },
              ),
            ),
          )
        ).findings,
      ),
    ).toEqual(["copied-source-untracked.licence-text"]);
  });

  it("fails an incomplete, stale, unattributed, copyleft, non-OSI or unreviewed ledger entry", async () => {
    const noticeSha256 = retainedNotice("src/copied.ts", COPIED, RULES, "MIT");
    const run = async (entry, text = COPIED) =>
      codes(
        (
          await copiedSourceCheck.run(
            ctx(licenceRoot({ "packages/a/src/copied.ts": text }, { ledger: [entry] })),
          )
        ).findings,
      );
    const ok = ledgerEntry(COPIED, { noticeSha256 });
    expect(await run({ ...ok, upstream: { ...ok.upstream, commit: "abc" } })).toEqual([
      "copied-source-entry-incomplete",
    ]);
    expect(await run({ ...ok, modifications: "" })).toEqual(["copied-source-entry-incomplete"]);
    expect(
      await run({
        ...ok,
        upstream: {
          ...ok.upstream,
          commit: null,
          artifact: { name: "upstream", version: "1.2.3", integrity: `sha512:${"e".repeat(128)}` },
        },
      }),
    ).toEqual([]);
    const edited = COPIED.replace("copied = 1", "copied = 2");
    expect(await run(ok, edited)).toEqual(["copied-source-destination-changed"]);
    const stripped = `export const copied = 1;\n// ${"x".repeat(10)}\n`;
    expect(
      await run(
        {
          ...ok,
          destination: {
            ...ok.destination,
            files: [{ path: "packages/a/src/copied.ts", sha256: sha256(stripped) }],
          },
        },
        stripped,
      ),
    ).toEqual(["copied-source-notice-missing"]);
    expect(await run({ ...ok, grant: "GPL-3.0-only" })).toEqual([
      "copied-source-copyleft-conflict",
      "copied-source-notice-missing",
    ]);
    expect(await run({ ...ok, grant: "BUSL-1.1" })).toEqual([
      "copied-source-grant-not-osi",
      "copied-source-notice-missing",
    ]);
    expect(await run({ ...ok, grant: "MPL-2.0" })).toEqual([
      "copied-source-review-missing",
      "copied-source-notice-missing",
    ]);
    expect(
      await run({ ...ok, destination: { ...ok.destination, package: "@heniochos/absent" } }),
    ).toEqual(["copied-source-destination-missing"]);
  });

  it("binds and verifies a copied file's retained notice in the packed artifact, and the committed ledger entry holds", async () => {
    const root = templateRoot({ "tooling/package-template/src/copied.ts": COPIED });
    const [a] = packAll(root, join(root, "out", "a"));
    const shipped = extractArtifact(a.path).filter((f) => f.path.startsWith("dist/copied."));
    expect(shipped.map((f) => f.path)).toEqual(["dist/copied.d.ts", "dist/copied.js"]);
    const notices = shipped.map((f) => ({
      path: f.path,
      sha256: retainedNotice(f.path, f.text, RULES, "MIT"),
    }));
    const noticeSha256 = notices[0].sha256;
    const entry = {
      ...ledgerEntry(COPIED, { noticeSha256 }),
      notices,
      destination: {
        package: "@heniochos/package-template",
        files: [{ path: "tooling/package-template/src/copied.ts", sha256: sha256(COPIED) }],
        shipped: notices.map((n) => n.path),
      },
    };
    writeTree(root, { [COPIED_SOURCE_FILE]: { schema: IDS.copiedSourceLedger, entries: [entry] } });
    expect(noticeSha256).toBe(retainedNotice("src/copied.ts", COPIED, RULES, "MIT"));
    expect((await noticesCheck.run(ctx(root, [a]))).findings).toEqual([]);
    expect((await copiedSourceCheck.run(ctx(root, [a]))).findings).toEqual([]);
    expect(notices[1].sha256).toBe(noticeSha256);
    writeTree(root, {
      [COPIED_SOURCE_FILE]: {
        schema: IDS.copiedSourceLedger,
        entries: [{ ...entry, notices: [notices[0], { ...notices[1], sha256: "f".repeat(64) }] }],
      },
    });
    expect(codes((await noticesCheck.run(ctx(root, [a]))).findings)).toEqual([
      "notice-differs.attribution",
    ]);
    // A shipped copy with no bound notice, and a shipped copy the ledger does not list.
    writeTree(root, {
      [COPIED_SOURCE_FILE]: {
        schema: IDS.copiedSourceLedger,
        entries: [{ ...entry, notices: [notices[0]] }],
      },
    });
    expect(codes((await copiedSourceCheck.run(ctx(root, [a]))).findings)).toEqual([
      "copied-source-notice-unbound",
    ]);
    writeTree(root, {
      [COPIED_SOURCE_FILE]: {
        schema: IDS.copiedSourceLedger,
        entries: [
          {
            ...entry,
            notices: [notices[0]],
            destination: { ...entry.destination, shipped: ["dist/copied.d.ts"] },
          },
        ],
      },
    });
    expect(
      (await copiedSourceCheck.run(ctx(root, [a]))).findings.map((f) => [f.code, f.path]),
    ).toEqual([
      [
        "copied-source-untracked.copyright-line",
        "heniochos-package-template-0.0.0.tgz/package/dist/copied.js",
      ],
    ]);
    // The repository's own vendored interfaces: ledger, source and shipped notice agree.
    const ledger = readLedger(REPO_ROOT);
    const [own] = ledger.entries;
    expect(
      retainedNotice(
        own.destination.files[0].path,
        readFileSync(join(REPO_ROOT, own.destination.files[0].path), "utf8"),
        RULES,
        own.grant,
      ),
    ).toBe(own.notices[0].sha256);
  });
});

describe("AC3 — the project licence, one licence per package, and no incumbent code (REQ-PLAT-600, REQ-POS-100, REQ-POS-101)", () => {
  it("holds the root LICENSE to the Apache-2.0 text and requires the NOTICE", async () => {
    expect(sha256(readFileSync(join(REPO_ROOT, "LICENSE")))).toBe(
      "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    );
    expect(RULES.project).toMatchObject({
      expression: "Apache-2.0",
      licenceSha256: sha256(readFileSync(join(REPO_ROOT, "LICENSE"))),
    });
    expect(await projectLicenceCheck.run(ctx(licenceRoot()))).toEqual({ findings: [] });
    const altered = licenceRoot({
      LICENSE: TEXTS["Apache-2.0"].replace("January 2004", "January 2005"),
    });
    expect(codes((await projectLicenceCheck.run(ctx(altered))).findings)).toEqual([
      "project-licence-not-canonical",
      "package-licence-copy-differs",
    ]);
    const noPhrase = licenceRoot();
    for (const p of ["NOTICE", "packages/a/NOTICE"]) {
      writeFileSync(join(noPhrase, p), "Heniochos\n");
    }
    expect(codes((await projectLicenceCheck.run(ctx(noPhrase))).findings)).toEqual([
      "project-notice-incomplete",
      "project-notice-incomplete",
    ]);
  });

  it("requires every package to declare the project licence, carry the root copies and list them", async () => {
    const run = async (files) =>
      codes((await projectLicenceCheck.run(ctx(licenceRoot(files)))).findings);
    const manifest = (x) => ({
      "packages/a/package.json": {
        name: "@heniochos/a",
        version: "0.0.0",
        license: "Apache-2.0",
        files: ["dist", "LICENSE", "NOTICE"],
        ...x,
      },
    });
    expect(await run(manifest({ license: "MIT" }))).toEqual(["licence-field-not-project"]);
    expect(await run(manifest({ files: ["dist"] }))).toEqual([
      "package-files-omit-licence",
      "package-files-omit-licence",
    ]);
    expect(await run({ "packages/a/NOTICE": "Another notice\n" })).toEqual([
      "package-licence-copy-differs",
    ]);
    const root = licenceRoot();
    rmSync(join(root, "packages/a/LICENSE"));
    expect(codes((await projectLicenceCheck.run(ctx(root))).findings)).toEqual([
      "package-licence-copy-missing",
    ]);
  });

  it("fails a manifest with more than one licence and directory-scoped dual licensing", async () => {
    const run = async (files) =>
      (await oneLicenceCheck.run(ctx(licenceRoot(files)))).findings.map((f) => [f.code, f.path]);
    expect(await run({})).toEqual([]);
    const manifest = (x) => ({
      "packages/a/package.json": {
        name: "@heniochos/a",
        version: "0.0.0",
        files: ["dist", "LICENSE", "NOTICE"],
        ...x,
      },
    });
    expect(await run(manifest({ license: "(Apache-2.0 OR MIT)" }))).toEqual([
      ["licence-field-not-single", "packages/a/package.json"],
    ]);
    expect(await run(manifest({ license: "Apache-2.0 WITH LLVM-exception" }))).toEqual([
      ["licence-field-not-single", "packages/a/package.json"],
    ]);
    expect(await run(manifest({}))).toEqual([["licence-field-missing", "packages/a/package.json"]]);
    expect(await run(manifest({ license: "Apache-2.0", licenses: [{ type: "MIT" }] }))).toEqual([
      ["licence-field-list", "packages/a/package.json"],
    ]);
    expect(await run({ "packages/a/src/enterprise/LICENSE": TEXTS.custom })).toEqual([
      ["licence-directory-scoped", "packages/a/src/enterprise/LICENSE"],
    ]);
    expect(
      await run({ "packages/a/src/enterprise/package.json": { license: "BUSL-1.1" } }),
    ).toEqual([["licence-directory-scoped", "packages/a/src/enterprise/package.json"]]);
    // The packed artifact is checked too.
    const root = templateRoot({ "tooling/package-template/dist/extra/LICENSE.md": TEXTS.MIT });
    const packed = await oneLicenceCheck.run(ctx(root, packAll(root, join(root, "out"))));
    expect(packed.findings.map((f) => f.path)).toEqual([
      "tooling/package-template/dist/extra/LICENSE.md",
      "heniochos-package-template-0.0.0.tgz/package/dist/extra/LICENSE.md",
    ]);
  });

  it("finds no file from the non-OSI incumbent locations, in the tree, the packed artifacts or the ledger", async () => {
    const run = async (files, ledger = []) =>
      (await incumbentCodeCheck.run(ctx(licenceRoot(files, { ledger })))).findings.map((f) => [
        f.code,
        f.path,
      ]);
    expect(await run({})).toEqual([]);
    expect(await run({ "packages/a/src/ee/auth.ts": "export {};\n" })).toEqual([
      ["incumbent-path", "packages/a/src/ee/auth.ts"],
    ]);
    expect(
      await run({
        "packages/connect/package.json": { name: "@heniochos/connect", version: "0.0.0" },
        "packages/connect/src/providers/x.ts": "export {};\n",
      }),
    ).toEqual([["incumbent-path", "packages/connect/src/providers/x.ts"]]);
    expect(await run({ "packages/a/src/voltops-client.ts": "export {};\n" })).toEqual([
      ["incumbent-path", "packages/a/src/voltops-client.ts"],
    ]);
    const from = (repository, path) => ({
      ...ledgerEntry(""),
      upstream: { repository, commit: "a".repeat(40), artifact: null, path },
    });
    expect(
      await run({}, [
        from("https://github.com/mastra-ai/mastra.git", "packages/core/src/ee/fga.ts"),
      ]),
    ).toEqual([["incumbent-source", COPIED_SOURCE_FILE]]);
    expect(
      await run({}, [
        from("https://github.com/mastra-ai/mastra", "packages/connect/src/providers/a.ts"),
      ]),
    ).toEqual([["incumbent-source", COPIED_SOURCE_FILE]]);
    // The project's OSI-licensed paths are not incumbent locations.
    expect(
      await run({}, [
        from("https://github.com/mastra-ai/mastra", "packages/core/src/agent/index.ts"),
      ]),
    ).toEqual([]);
    const root = templateRoot({ "tooling/package-template/dist/ee/x.js": "export {};\n" });
    const packed = await incumbentCodeCheck.run(ctx(root, packAll(root, join(root, "out"))));
    expect(packed.findings.map((f) => f.path)).toEqual([
      "heniochos-package-template-0.0.0.tgz/package/dist/ee/x.js",
    ]);
  });
});

describe("AC4 — published text carries only the neutral phrase (REQ-PLAT-600, REQ-PLAT-602)", () => {
  it("keeps the neutral phrase in NOTICE and no provenance wording, address, handle or trademark claim in any published text", () => {
    expect(readFileSync(join(REPO_ROOT, "NOTICE"), "utf8")).toContain(
      RULES.project.noticeRequires[0],
    );
    for (const p of [
      ...PUBLISHED_TEXTS,
      "packages/contracts/package.json",
      "packages/contracts/README.md",
      "packages/testkit/package.json",
      "tooling/package-template/package.json",
    ]) {
      expect(scanPublishedText(p, readFileSync(join(REPO_ROOT, p), "utf8")), p).toEqual([]);
    }
  });

  it("finds each published-text mutant by location only", () => {
    const at = (text) =>
      scanPublishedText("GOVERNANCE.md", `# Governance\n${text}\n`).map((f) => [f.code, f.line]);
    expect(at("Write to someone at example.org: maintainer@example.org")).toEqual([
      ["published-text-contact", 2],
    ]);
    expect(at("Ping @maintainer-handle in the tracker.")).toEqual([["published-text-contact", 2]]);
    expect(at("The design was inspired by an earlier tool.")).toEqual([
      ["published-text-provenance", 2],
    ]);
    expect(at("It is the successor to an internal system.")).toEqual([
      ["published-text-provenance", 2],
    ]);
    expect(at("Ported from our previous codebase.")).toEqual([["published-text-provenance", 2]]);
    expect(at("Heniochos™ is a registered trademark.")).toEqual([
      ["published-text-trademark-claim", 2],
    ]);
    expect(at("Install `@heniochos/contracts`; none is derived from a vendor name.")).toEqual([]);
    const f = scanPublishedText("NOTICE", "x maintainer@example.org")[0];
    expect(Object.keys(f)).toEqual(["rule", "code", "path", "line", "column"]);
  });
});

describe("AC7 — LV-11 registration, each check with its mutant (SD-002)", () => {
  const T16 = [
    "arch-1110.licence-admission",
    "plat-203.notices",
    "plat-204.copied-source",
    "pos-100.incumbent-code",
    "pos-101.one-licence",
    "plat-600.project-licence",
  ];
  const checks = [
    licenceAdmissionCheck,
    noticesCheck,
    copiedSourceCheck,
    incumbentCodeCheck,
    oneLicenceCheck,
    projectLicenceCheck,
  ];

  it("registers the six checks over the CI rows they close", () => {
    const entries = registry.filter((e) => T16.includes(e.id));
    expect(entries.map((e) => e.id)).toEqual(T16);
    expect([...new Set(entries.flatMap((e) => e.requirements))].sort()).toEqual([
      "REQ-ARCH-1110",
      "REQ-PLAT-200",
      "REQ-PLAT-201",
      "REQ-PLAT-202",
      "REQ-PLAT-203",
      "REQ-PLAT-204",
      "REQ-PLAT-600",
      "REQ-POS-100",
      "REQ-POS-101",
    ]);
    expect(entries.every((e) => e.module === "../admission/licence-checks.mjs")).toBe(true);
  });

  it("classifies the installed closure: a runtime artifact not admitted fails, a build-only hold is not-run until a scoped review, a denial fails", async () => {
    const root = fixtureRoot();
    const install = (name, version, text, x = {}) =>
      writeTree(root, {
        [`node_modules/.pnpm/${name}@${version}/node_modules/${name}/package.json`]: {
          name,
          version,
          license: "MIT",
          ...x,
        },
        [`node_modules/.pnpm/${name}@${version}/node_modules/${name}/LICENSE`]: text,
      });
    install("fixture-runtime", "1.0.0", TEXTS.MIT);
    install("fixture-dev", "2.0.0", TEXTS.ISC);
    expect(await licenceAdmissionCheck.run(ctx(root))).toMatchObject({
      findings: [],
      details: { classified: 2, counts: { allow: 2, review: 0, deny: 0 }, pending: [] },
    });
    install("fixture-dev", "2.0.0", TEXTS["MPL-2.0"]);
    const held = await licenceAdmissionCheck.run(ctx(root));
    expect(held).toMatchObject({
      notRun: "licence-review-pending",
      details: {
        pending: [
          {
            artifact: "npm:fixture-dev@2.0.0",
            scope: "build-only",
            verdict: "review",
            reasons: ["licence-osi-review"],
          },
        ],
      },
    });
    // A scoped human review in the audit store answers the hold.
    const dir = join(root, "node_modules/.pnpm/fixture-dev@2.0.0/node_modules/fixture-dev");
    const integrity = resolveClosure(root).artifacts.find(
      (a) => a.id === "npm:fixture-dev@2.0.0",
    ).integrity;
    const s = licenceSubject(
      {
        identity: { name: "fixture-dev", version: "2.0.0", digest: integrity },
        scope: "build-only",
        files: readFiles(dir),
        declaredExpression: "MIT",
      },
      RULES,
    );
    const review = {
      schema: IDS.licenceReview,
      subject: jsonDigest(s),
      artifactScope: "build-only",
      decision: "allow",
      expression: "MPL-2.0",
      obligations: ["notice"],
      rationale: "a build tool, never redistributed",
      review: human,
    };
    expect(writeAudit(root, review).ok).toBe(true);
    expect(await licenceAdmissionCheck.run(ctx(root))).toMatchObject({
      findings: [],
      details: { counts: { allow: 2 } },
    });
    install("fixture-runtime", "1.0.0", TEXTS["GPL-3.0"]);
    expect(
      (await licenceAdmissionCheck.run(ctx(root))).findings.map((f) => [f.rule, f.code]),
    ).toEqual([["REQ-ARCH-1110", "licence.review.licence-osi-review"]]);
    install("fixture-runtime", "1.0.0", TEXTS["BUSL-1.1"]);
    expect(
      (await licenceAdmissionCheck.run(ctx(root))).findings.map((f) => [f.rule, f.code]),
    ).toEqual([["REQ-PLAT-201", "licence.deny.licence-not-osi"]]);
  });

  it("passes the template's own packed artifact, and fails a packed artifact without a licence file or under another licence", async () => {
    const root = templateRoot();
    expect(
      (await licenceAdmissionCheck.run(ctx(root, packAll(root, join(root, "out", "a"))))).findings,
    ).toEqual([]);
    // pnpm pack adds the workspace root's LICENSE to a package that lacks one, so the bare artifact is built by tar.
    const bare = tarball("bare", {
      "package.json": { name: "@heniochos/bare", version: "0.0.0", license: "Apache-2.0" },
      "index.js": "export {};\n",
    });
    const mpl = tarball("mpl", {
      "package.json": { name: "@heniochos/mpl", version: "0.0.0", license: "Apache-2.0" },
      LICENSE: TEXTS["MPL-2.0"],
    });
    const r = await licenceAdmissionCheck.run(ctx(root, [bare, mpl]));
    expect(r.findings.map((f) => [f.rule, f.code, f.path])).toEqual([
      ["REQ-ARCH-1110", "licence.review.licence-file-missing", "bare-0.0.0.tgz"],
      ["REQ-ARCH-1110", "licence.review.licence-osi-review", "mpl-0.0.0.tgz"],
    ]);
  });

  it("fails every T16 check closed on an untrusted policy", async () => {
    const root = licenceRoot();
    const policy = JSON.parse(readFileSync(join(root, POLICY_FILE), "utf8"));
    writeFileSync(
      join(root, POLICY_FILE),
      JSON.stringify({
        ...policy,
        rules: {
          ...policy.rules,
          licence: {
            ...policy.rules.licence,
            permissive: [...policy.rules.licence.permissive, "BUSL-1.1"],
          },
        },
      }),
    );
    for (const c of checks) {
      expect(codes((await c.run(ctx(root))).findings)).toEqual(["admission.policy-untrusted"]);
    }
  });

  it("passes the worktree's own tree and ledger; its closure holds only build-only artifacts for review", async () => {
    for (const c of [copiedSourceCheck, incumbentCodeCheck, oneLicenceCheck, projectLicenceCheck]) {
      expect((await c.run(ctx(REPO_ROOT))).findings).toEqual([]);
    }
    const own = await licenceAdmissionCheck.run(ctx(REPO_ROOT));
    expect(own.findings ?? []).toEqual([]);
    expect(own.details.counts.deny).toBe(0);
    expect(own.details.pending.every((p) => p.scope === "build-only")).toBe(true);
  });

  it("keeps the extraction outside the checkout and leaves no directory behind", () => {
    const root = templateRoot();
    const [a] = packAll(root, join(root, "out"));
    const before = new Set(readdirTmp());
    expect(extractArtifact(a.path).map((f) => f.path)).toEqual(
      expect.arrayContaining(["LICENSE", "NOTICE", "package.json", "dist/index.js"]),
    );
    expect(readdirTmp().filter((d) => !before.has(d))).toEqual([]);
  });
});

/** The extraction directories under the OS temp directory. */
const readdirTmp = () => readdirSync(tmpdir()).filter((d) => d.startsWith("heniochos-extract-"));
