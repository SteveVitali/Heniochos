#!/usr/bin/env node
// The project licence and the package licence convention (SD-015; REQ-PLAT-600, REQ-POS-101,
// REQ-POS-100; ADR-092). The repository's LICENSE is the Apache-2.0 text and its NOTICE carries the
// neutral provenance phrase and the trademark statement. Every workspace package declares exactly one
// licence, the project's, as one SPDX id; carries byte copies of the root LICENSE and NOTICE and lists
// them in `files`; and has no licence file or licence declaration of its own below its root. No product
// path and no copied-source upstream lies in the non-OSI incumbent locations REQ-POS-100 names.
// `--write` copies the root LICENSE and NOTICE into every workspace package.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO_ROOT, finding, readJson, rel, sha256, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { POLICY_FILE } from "./admit.mjs";
import { isLicenceFile, isNoticeFile, normalizeText, spdxBranches } from "./licence.mjs";
import { COPIED_SOURCE_FILE, productFiles, readLedger } from "./notices.mjs";

/** The published text surfaces besides LICENSE (which is held to the canonical text by digest) and the packages' manifests and READMEs. */
export const PUBLISHED_TEXTS = [
  "NOTICE",
  "CONTRIBUTING.md",
  "GOVERNANCE.md",
  "SECURITY.md",
  "README.md",
  "CODE_OF_CONDUCT.md",
  "SUPPORT.md",
  "docs/guide/README.md",
  ".github/ISSUE_TEMPLATE/bug-report.yml",
  ".github/ISSUE_TEMPLATE/feature-request.yml",
  ".github/ISSUE_TEMPLATE/question.yml",
  ".github/ISSUE_TEMPLATE/docs-issue.yml",
  ".github/ISSUE_TEMPLATE/config.yml",
  ".github/pull_request_template.md",
];
const CONTACT = [
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/,
  /(^|[\s(["'`])@[A-Za-z0-9][A-Za-z0-9-]*(?![\w/-])/,
];
const PROVENANCE = [
  /\b(prior|previous|predecessor|earlier|original|internal)\s+(project|product|codebase|system|implementation|work)s?\b/i,
  /\b(derived|ported|adapted|forked|rewritten|copied|extracted|evolved)\s+from\s+(a|an|the|our|its|their)\s+(prior|previous|earlier|original|internal|proprietary|existing|private)\b/i,
  /\binspired\s+by\b/i,
  /\bsuccessor\s+(to|of)\b/i,
  /\b(fork|port|rewrite)\s+of\s+(a|an|the|our)\b/i,
];
const TRADEMARK_CLAIM = /™|®|\(tm\)|\bregistered\s+trademark\b|\btrademark\s+of\b/i;

/** Location-only findings for published text: a contact address or handle, provenance wording other than the neutral phrase, or a trademark claim. */
export function scanPublishedText(path, text) {
  const out = [];
  text.split("\n").forEach((line, i) => {
    if (CONTACT.some((re) => re.test(line))) {
      out.push(finding("REQ-PLAT-600", "published-text-contact", path, i + 1));
    }
    if (PROVENANCE.some((re) => re.test(line))) {
      out.push(finding("REQ-PLAT-600", "published-text-provenance", path, i + 1));
    }
    if (TRADEMARK_CLAIM.test(line)) {
      out.push(finding("REQ-PLAT-600", "published-text-trademark-claim", path, i + 1));
    }
  });
  return out;
}

/** REQ-PLAT-600: the root LICENSE and NOTICE, each package's licence and copies, and every published text surface. */
export function checkProjectLicence(root, extracted, rules) {
  const P = rules.project;
  const out = [];
  const F = (code, path, line) => out.push(finding("REQ-PLAT-600", code, path, line));
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p)) : null);
  const licence = read(P.licenceFile);
  const notice = read(P.noticeFile);
  if (!licence || sha256(licence) !== P.licenceSha256) {
    F("project-licence-not-canonical", P.licenceFile);
  }
  if (!notice) {
    F("project-notice-missing", P.noticeFile);
  } else {
    for (const phrase of P.noticeRequires) {
      if (!` ${normalizeText(notice.toString("utf8"))} `.includes(` ${normalizeText(phrase)} `)) {
        F("project-notice-incomplete", P.noticeFile);
      }
    }
  }
  const texts = PUBLISHED_TEXTS.filter((p) => read(p));
  for (const m of listMembers(root)) {
    if (m.manifest.license !== P.expression) {
      F("licence-field-not-project", rel(root, join(m.dir, "package.json")));
    }
    for (const [name, own] of [
      [P.licenceFile, licence],
      [P.noticeFile, notice],
    ]) {
      const copy = existsSync(join(m.dir, name)) ? readFileSync(join(m.dir, name)) : null;
      if (!copy) {
        F("package-licence-copy-missing", rel(root, join(m.dir, name)));
      } else if (!own || !copy.equals(own)) {
        F("package-licence-copy-differs", rel(root, join(m.dir, name)));
      }
      if (Array.isArray(m.manifest.files) && !m.manifest.files.includes(name)) {
        F("package-files-omit-licence", rel(root, join(m.dir, "package.json")));
      }
    }
    texts.push(
      ...["package.json", "README.md"].map((f) => rel(root, join(m.dir, f))).filter((p) => read(p)),
    );
  }
  for (const { artifact: a } of extracted) {
    if (a.manifest.license !== P.expression) {
      F("licence-field-not-project", a.file);
    }
  }
  for (const p of texts) {
    out.push(...scanPublishedText(p, read(p).toString("utf8")));
  }
  return out;
}

const depth = (path) => path.split("/").length - 1;
/** REQ-POS-101: each package manifest (source and packed) declares exactly one licence, and no file below a package root licenses part of it apart. */
export function checkOneLicence(root, extracted, ledger) {
  const out = [];
  const F = (code, path) => out.push(finding("REQ-POS-101", code, path));
  const notices = (name) =>
    new Set(
      (ledger?.entries ?? [])
        .filter((e) => e?.destination?.package === name)
        .flatMap((e) => (e.notices ?? []).map((n) => n.path)),
    );
  const manifest = (m, at) => {
    if (m.licenses !== undefined) {
      F("licence-field-list", at);
    }
    const b = typeof m.license === "string" ? spdxBranches(m.license) : null;
    if (typeof m.license !== "string") {
      F("licence-field-missing", at);
    } else if (!(b && b.length === 1 && b[0].length === 1 && !b[0][0].includes(" WITH "))) {
      F("licence-field-not-single", at);
    }
  };
  const nested = (name, files, at, own) => {
    const allowed = notices(name);
    for (const f of files.filter((x) => depth(x.path) > 0 && !allowed.has(x.path))) {
      if (isLicenceFile(f.path) || isNoticeFile(f.path)) {
        F("licence-directory-scoped", at(f.path));
      } else if (f.path.endsWith("/package.json")) {
        const inner = (() => {
          try {
            return JSON.parse(f.text());
          } catch {
            return {};
          }
        })();
        if (inner.license !== undefined && inner.license !== own) {
          F("licence-directory-scoped", at(f.path));
        }
      }
    }
  };
  for (const m of listMembers(root)) {
    manifest(m.manifest, rel(root, join(m.dir, "package.json")));
    const files = walk(m.dir, new Set(["node_modules", ".turbo", ".git"])).map((p) => ({
      path: rel(m.dir, p),
      text: () => readFileSync(p, "utf8"),
    }));
    nested(m.name, files, (p) => rel(root, join(m.dir, p)), m.manifest.license);
  }
  for (const { artifact: a, files } of extracted) {
    manifest(a.manifest, a.file);
    nested(
      a.name,
      files.map((f) => ({ path: f.path, text: () => f.text ?? "" })),
      (p) => `${a.file}/package/${p}`,
      a.manifest.license,
    );
  }
  return out;
}

const repo = (u) =>
  (u ?? "")
    .toLowerCase()
    .replace(/\.git$/, "")
    .replace(/\/+$/, "");
/** Whether a path lies in one incumbent's restricted directories. */
const inLocation = (path, inc) => {
  const lower = path.toLowerCase();
  return (
    inc.pathSegments.some((s) => lower.split("/").includes(s)) ||
    inc.pathPrefixes.some((p) => lower.includes(p))
  );
};
const marked = (s, inc) => Boolean(inc.nameMarker) && s.toLowerCase().includes(inc.nameMarker);
/** REQ-POS-100: no product or packed path lies in a non-OSI incumbent location, and no ledger entry copies from one. */
export function checkIncumbentCode(root, extracted, ledger, rules) {
  const at = (path) => rules.incumbents.some((inc) => inLocation(path, inc) || marked(path, inc));
  const out = [];
  for (const f of productFiles(root)) {
    if (at(f.path)) {
      out.push(finding("REQ-POS-100", "incumbent-path", f.path));
    }
  }
  for (const { artifact: a, files } of extracted) {
    for (const f of files) {
      if (at(`package/${f.path}`)) {
        out.push(finding("REQ-POS-100", "incumbent-path", `${a.file}/package/${f.path}`));
      }
    }
  }
  for (const e of ledger?.entries ?? []) {
    const u = e?.upstream ?? {};
    const path = u.path ?? "";
    const from = rules.incumbents.some(
      (inc) =>
        (inc.repository && repo(u.repository) === repo(inc.repository) && inLocation(path, inc)) ||
        marked(`${u.repository ?? ""}/${path}`, inc),
    );
    if (from) {
      out.push(finding("REQ-POS-100", "incumbent-source", COPIED_SOURCE_FILE));
    }
  }
  return out;
}

/** Copies the root LICENSE and NOTICE into every workspace package; returns the files written. */
export function syncProjectLicence(root, rules) {
  const written = [];
  for (const m of listMembers(root)) {
    for (const name of [rules.project.licenceFile, rules.project.noticeFile]) {
      const from = join(root, name);
      const to = join(m.dir, name);
      if (!existsSync(to) || !readFileSync(to).equals(readFileSync(from))) {
        copyFileSync(from, to);
        written.push(rel(root, to));
      }
    }
  }
  return written;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rules = readJson(join(REPO_ROOT, POLICY_FILE)).rules.licence;
  if (process.argv.includes("--write")) {
    for (const p of syncProjectLicence(REPO_ROOT, rules)) {
      console.log(`wrote ${p}`);
    }
  }
  const findings = [
    ...checkProjectLicence(REPO_ROOT, [], rules),
    ...checkOneLicence(REPO_ROOT, [], readLedger(REPO_ROOT)),
  ];
  for (const f of findings) {
    console.log(`${f.rule} ${f.code} ${f.path}${f.line ? `:${f.line}` : ""}`);
  }
  process.exit(findings.length ? 1 : 0);
}
