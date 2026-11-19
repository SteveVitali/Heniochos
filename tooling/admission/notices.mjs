// Notices bound to each packed artifact, and the copied-source ledger (SD-014; REQ-PLAT-203,
// REQ-PLAT-204; ADR-091). A binding names every material a shipped artifact must carry: the project
// LICENSE and NOTICE by file digest, and each copied file's retained third-party notice by the digest
// of its notice text. It is verified on the files `tar` extracts from the packed tarball, never on the
// source tree. The ledger records each copy of OSI source: upstream identity and path, the selected
// grant, the retained notices, the modifications and the destination files, each bound by digest.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finding, lineOf, readJson, rel, run, sha256, walk } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { carriesText, family, isLicenceFile, isNoticeFile, textsCarried } from "./licence.mjs";
import { EXACT_VERSION, IDS, INTEGRITY_PATTERN } from "./schemas.mjs";

export const COPIED_SOURCE_FILE = "tooling/admission/copied-source.json";

/** Every file under `dir` as { path, sha256, text? }: text for licence and notice files, or for all with `allTexts`. */
export function readFiles(dir, { allTexts = false } = {}) {
  return walk(dir, new Set(["node_modules"]))
    .map((p) => {
      const body = readFileSync(p);
      const path = rel(dir, p);
      return {
        path,
        sha256: sha256(body),
        ...(allTexts || isLicenceFile(path) || isNoticeFile(path)
          ? { text: body.toString("utf8") }
          : {}),
      };
    })
    .sort((x, y) => (x.path < y.path ? -1 : 1));
}

/** The files of a packed tarball as a recipient gets them: extracted by `tar` into a fresh directory, read, then removed. */
export function extractArtifact(tarball) {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-extract-"));
  try {
    if (run("tar", ["-xzf", tarball, "-C", dir]).status !== 0) {
      throw new Error("tar extraction failed");
    }
    return readFiles(join(dir, "package"), { allTexts: true });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const squash = (s) => s.replace(/\s+/g, " ").trim();
/** The hex digest of the notice a file retains for `grant`: a licence or notice file's whole text, else its first block comment carrying the grant's text; null when none does. */
export function retainedNotice(path, text, rules, grant) {
  if (isLicenceFile(path) || isNoticeFile(path)) {
    return carriesText(text, rules, grant) ? sha256(squash(text)) : null;
  }
  for (const m of text.matchAll(/\/\*[\s\S]*?\*\//g)) {
    const inner = m[0]
      .slice(2, -2)
      .replace(/^!/, "")
      .split("\n")
      .map((l) => l.replace(/^\s*\*?/, ""))
      .join("\n");
    if (carriesText(inner, rules, grant)) {
      return sha256(squash(inner));
    }
  }
  return null;
}

const COPYRIGHT_LINE =
  /^[ \t]*(?:\/\/+|\/?\*+|#+|<!--)?[ \t]*copyright\b[ \t]*(?:\(c\)|©|\d{4}).*$/gim;
/** The project's own copyright holder: the rest of the root NOTICE's copyright line after its year, or null. */
export const ownHolder = (root) => {
  const notice = existsSync(join(root, "NOTICE")) ? readFileSync(join(root, "NOTICE"), "utf8") : "";
  return /^copyright\s+(?:\(c\)\s*)?\d{4}(?:-\d{4})?\s+(.+)$/im.exec(notice)?.[1].trim() ?? null;
};
/** A third-party mark in a product file: an SPDX header naming another licence, a copyright line of another holder than `own`, or a recognised licence text. */
export function thirdPartyMark(text, rules, own = null) {
  const spdx = /SPDX-License-Identifier:\s*([^\s*]+)/.exec(text);
  if (spdx && spdx[1] !== rules.project.expression) {
    return "spdx-header";
  }
  if ([...text.matchAll(COPYRIGHT_LINE)].some((m) => !own || !m[0].includes(own))) {
    return "copyright-line";
  }
  return textsCarried(text, rules).length ? "licence-text" : null;
}

/** The committed ledger, or null when the file is absent. */
export const readLedger = (root) =>
  existsSync(join(root, COPIED_SOURCE_FILE)) ? readJson(join(root, COPIED_SOURCE_FILE)) : null;

const memberOf = (root, name) => listMembers(root).find((m) => m.name === name);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const HEX64 = /^[0-9a-f]{64}$/;

/** REQ-PLAT-204: each ledger entry is complete, its grant may be copied, and its destination files exist unchanged and retain its notices. */
export function checkLedger(root, ledger, rules, reviewDigests = new Set()) {
  const F = (code, id) =>
    finding(
      "REQ-PLAT-204",
      code,
      COPIED_SOURCE_FILE,
      id
        ? lineOf(
            readFileSync(join(root, COPIED_SOURCE_FILE), "utf8"),
            `"id": ${JSON.stringify(id)}`,
          )
        : null,
    );
  if (!ledger) {
    return [F("copied-source-ledger-missing")];
  }
  if (ledger.schema !== IDS.copiedSourceLedger || !Array.isArray(ledger.entries)) {
    return [F("copied-source-ledger-malformed")];
  }
  const out = [];
  for (const e of ledger.entries) {
    const u = e?.upstream ?? {};
    const d = e?.destination ?? {};
    const pinned =
      /^[0-9a-f]{40}$/.test(u.commit ?? "") ||
      (text(u.artifact?.name) &&
        EXACT_VERSION.test(u.artifact?.version ?? "") &&
        new RegExp(INTEGRITY_PATTERN).test(u.artifact?.integrity ?? ""));
    const complete =
      text(e?.id) &&
      /^https:\/\/\S+$/.test(u.repository ?? "") &&
      pinned &&
      text(u.path) &&
      text(e.grant) &&
      text(e.modifications) &&
      Array.isArray(e.notices) &&
      e.notices.length > 0 &&
      e.notices.every((n) => text(n?.path) && HEX64.test(n?.sha256 ?? "")) &&
      text(d.package) &&
      Array.isArray(d.files) &&
      d.files.length > 0 &&
      d.files.every((f) => text(f?.path) && HEX64.test(f?.sha256 ?? "")) &&
      Array.isArray(d.shipped);
    if (!complete) {
      out.push(F("copied-source-entry-incomplete", e?.id));
      continue;
    }
    // Every shipped file that carries the copy is bound to a retained notice.
    if (!d.shipped.every((p) => e.notices.some((n) => n.path === p))) {
      out.push(F("copied-source-notice-unbound", e.id));
    }
    const grant = family(e.grant);
    if (rules.nonOsi.includes(grant) || !rules.texts[grant]) {
      out.push(F("copied-source-grant-not-osi", e.id));
    } else if (rules.copyleft.includes(grant)) {
      out.push(F("copied-source-copyleft-conflict", e.id));
    } else if (!rules.permissive.includes(grant) && !reviewDigests.has(e.review)) {
      out.push(F("copied-source-review-missing", e.id));
    }
    const member = memberOf(root, d.package);
    if (!member) {
      out.push(F("copied-source-destination-missing", e.id));
      continue;
    }
    for (const f of d.files) {
      const file = join(root, f.path);
      if (!existsSync(file) || !f.path.startsWith(`${member.rel}/`)) {
        out.push(F("copied-source-destination-missing", e.id));
        continue;
      }
      const body = readFileSync(file);
      if (sha256(body) !== f.sha256) {
        out.push(finding("REQ-PLAT-204", "copied-source-destination-changed", f.path));
      }
      if (
        !e.notices.some(
          (n) => retainedNotice(f.path, body.toString("utf8"), rules, grant) === n.sha256,
        )
      ) {
        out.push(finding("REQ-PLAT-204", "copied-source-notice-missing", f.path));
      }
    }
  }
  return out;
}

/** Product source files (workspace members and examples, outside dependency and output directories), as { path, member, text }. */
export function productFiles(root) {
  const members = listMembers(root);
  const files = members.flatMap((m) => walk(m.dir).map((p) => ({ path: rel(root, p), member: m })));
  files.push(...walk(join(root, "examples")).map((p) => ({ path: rel(root, p), member: null })));
  return files.map((f) => ({ ...f, text: readFileSync(join(root, f.path), "utf8") }));
}

/** The project's own LICENSE and NOTICE (at a package root or the repository root) are not third-party marks. */
function projectFile(path, sha, root, rules) {
  const name = path.split("/").at(-1);
  if (name !== rules.project.licenceFile && name !== rules.project.noticeFile) {
    return false;
  }
  const own = join(root, name);
  return existsSync(own) && sha256(readFileSync(own)) === sha;
}

/** REQ-PLAT-204: a product or packed file that carries a third-party mark is a destination of a ledger entry. */
export function untrackedCopies(root, extracted, ledger, rules) {
  const entries = Array.isArray(ledger?.entries) ? ledger.entries : [];
  const tracked = new Set(entries.flatMap((e) => e?.destination?.files?.map((f) => f.path) ?? []));
  const shipped = new Set(
    entries.flatMap((e) =>
      (e?.destination?.shipped ?? []).map((p) => `${e.destination.package}\0${p}`),
    ),
  );
  const out = [];
  const own = ownHolder(root);
  for (const f of productFiles(root)) {
    if (projectFile(f.path, sha256(f.text), root, rules) || tracked.has(f.path)) {
      continue;
    }
    const mark = thirdPartyMark(f.text, rules, own);
    if (mark) {
      out.push(finding("REQ-PLAT-204", `copied-source-untracked.${mark}`, f.path));
    }
  }
  for (const { artifact: a, files } of extracted) {
    for (const f of files) {
      if (projectFile(f.path, f.sha256, root, rules) || shipped.has(`${a.name}\0${f.path}`)) {
        continue;
      }
      const mark = thirdPartyMark(f.text, rules, own);
      if (mark) {
        out.push(
          finding("REQ-PLAT-204", `copied-source-untracked.${mark}`, `${a.file}/package/${f.path}`),
        );
      }
    }
  }
  return out;
}

/** REQ-PLAT-203: the materials one packed artifact must carry, as a `notice-binding@1` record: the pinned Apache-2.0 text, the root NOTICE, and each ledger notice for this package. */
export function bindNotices(root, artifact, ledger, rules) {
  const own = (kind, name, pinned) => ({
    kind,
    path: name,
    sha256:
      pinned ??
      (existsSync(join(root, name)) ? sha256(readFileSync(join(root, name))) : "0".repeat(64)),
    entry: null,
  });
  const copied = (ledger?.entries ?? [])
    .filter((e) => e?.destination?.package === artifact.name)
    .flatMap((e) =>
      (e.notices ?? []).map((n) => ({
        kind: "attribution",
        path: n.path,
        sha256: n.sha256,
        entry: e.id,
      })),
    );
  return {
    schema: IDS.noticeBinding,
    artifact: {
      name: artifact.name,
      version: artifact.version,
      digest: `sha256:${artifact.sha256}`,
    },
    materials: [
      own("licence", rules.project.licenceFile, rules.project.licenceSha256),
      own("notice", rules.project.noticeFile),
      ...copied,
    ],
  };
}

/** Each bound material, checked on the extracted files: present, and equal by file digest or by retained-notice digest. */
export function verifyBinding(binding, files, artifactFile, ledger, rules) {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const grant = (id) => family((ledger?.entries ?? []).find((e) => e?.id === id)?.grant ?? "");
  const out = [];
  for (const m of binding.materials) {
    const f = byPath.get(m.path);
    const at = `${artifactFile}/package/${m.path}`;
    if (!f) {
      out.push(finding("REQ-PLAT-203", `notice-missing.${m.kind}`, at));
      continue;
    }
    if (
      (m.kind === "attribution"
        ? retainedNotice(m.path, f.text ?? "", rules, grant(m.entry))
        : f.sha256) !== m.sha256
    ) {
      out.push(finding("REQ-PLAT-203", `notice-differs.${m.kind}`, at));
    }
  }
  return out;
}
