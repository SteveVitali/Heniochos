// The front door's interim checks (ADR-350). They read tracked text only and fetch nothing. DOC.3
// retires the links, commands, build-words and glossary cases (its docs:check and grown lint), and
// DOC.4 retires or keeps the status hold with its generated status block.
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import YAML from "yaml";
import { REPO_ROOT, readJson } from "../lib/common.mjs";
import { candidatePaths } from "../lib/git.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { lintItems, proseLines } from "../glossary/lint.mjs";

const { glossary } = await import(
  pathToFileURL(join(REPO_ROOT, "packages/contracts/dist/index.js")).href
);
const read = (path) => readFileSync(join(REPO_ROOT, path), "utf8");
const PATHS = new Set(candidatePaths(REPO_ROOT));
const DIRS = new Set(
  [...PATHS].flatMap((path) =>
    path
      .split("/")
      .slice(0, -1)
      .map((_, index, parts) => parts.slice(0, index + 1).join("/")),
  ),
);
const SCRIPTS = new Set(Object.keys(readJson(join(REPO_ROOT, "package.json")).scripts));

const FORM_DIR = ".github/ISSUE_TEMPLATE";
/** Each issue form and the one existing label it carries. */
const FORMS = {
  "bug-report.yml": { label: "bug", requires: ["git rev-parse --short HEAD"] },
  "feature-request.yml": { label: "enhancement", requires: ["seven calendar days"] },
  "question.yml": { label: "question", requires: [] },
  "docs-issue.yml": { label: "documentation", requires: [] },
};
const FORM_PATHS = Object.keys(FORMS).map((name) => `${FORM_DIR}/${name}`);
const CONFIG = `${FORM_DIR}/config.yml`;
const PR_TEMPLATE = ".github/pull_request_template.md";
const NEW_MARKDOWN = [
  "README.md",
  "CODE_OF_CONDUCT.md",
  "SUPPORT.md",
  "docs/guide/README.md",
  PR_TEMPLATE,
];
/** The Markdown files whose links and commands are checked: the new files, and all of CONTRIBUTING.md. */
const LINKED = [...NEW_MARKDOWN, "CONTRIBUTING.md"];
const SECURITY_LINK = {
  name: "Report a security vulnerability",
  url: "https://github.com/SteveVitali/Heniochos/security/advisories/new",
};
const ALLOWED = new Set([
  ...["README.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "SUPPORT.md", "SECURITY.md"],
  ...["GOVERNANCE.md", "LICENSE", "NOTICE", "packages", "examples", "docs/2_canonical_spec.md"],
  ...["docs/adr/README.md", "docs/contributing/style.md", "docs/guide/README.md"],
]);
const BUILD_IDS = [
  /\bT\d+[a-z]?(?:\.\d+[a-z]?)?\b/g,
  /\b(?:DOC|REC|CAP)\.\d+\b/g,
  /\b(?:HUMAN-[A-Z]\d+|GATE-[A-Z0-9-]+|SD-\d+)\b/g,
  /\bD-[A-Za-z0-9.]+-\d+\b/g,
  /\bQ-\d+\b|\bQ\d+-\d+\b/g,
];
const CREDENTIALS = "Never paste credentials, tokens, keys or captured run content";
const ROLE_WORDS = /\b(?:coordinators?|rulings?|tickets?)\b/gi;
const PLATFORMS = new Set(["darwin-arm64", "aarch64-apple-darwin", "node"]);

const isFence = (line) => /^\s*(```|~~~)/.test(line);
const blank = (text) => " ".repeat(text.length);
const numbered = (lines, first = 1) => lines.map((text, index) => ({ text, line: first + index }));
/** Markdown with its fenced blocks and code spans blanked, line for line. */
function withoutCode(markdown) {
  let isFenced = false;
  return markdown.split("\n").map((line) => {
    if (isFence(line)) {
      isFenced = !isFenced;
      return "";
    }
    return isFenced ? "" : line.replace(/`[^`]*`/g, blank);
  });
}
/** The lines of one `## ` section, its heading included, or from it to the end. */
function section(text, heading, { toEnd = false } = {}) {
  const lines = text.split("\n");
  const start = lines.indexOf(`## ${heading}`);
  expect(start, heading).toBeGreaterThan(-1);
  const next = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  const end = toEnd || next === -1 ? lines.length : next;
  return { first: start + 1, lines: lines.slice(start, end) };
}

/** GitHub's heading anchor: inline links reduced to their text, lower case, punctuation but `-` and `_` dropped, each space a `-`. */
const slug = (heading) =>
  heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
function anchors(markdown) {
  const ids = new Set(
    [...markdown.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)].map((match) => match[1]),
  );
  const seen = new Map();
  let isFenced = false;
  for (const line of markdown.split("\n")) {
    isFenced = isFence(line) ? !isFenced : isFenced;
    const heading = !isFenced && /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      const base = slug(heading[1]);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      ids.add(count ? `${base}-${count}` : base);
    }
  }
  return ids;
}
function links(markdown) {
  const out = [];
  withoutCode(markdown).forEach((text, index) => {
    const add = (target) => out.push({ target, line: index + 1 });
    [...text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].forEach((match) =>
      add(match[1]),
    );
    const reference = /^\s{0,3}\[[^\]]+\]:\s*<?([^>\s]+)>?/.exec(text);
    if (reference) {
      add(reference[1]);
    }
    const prose = text.replace(/\]\([^)]*\)/g, blank).replace(/^\s{0,3}\[[^\]]+\]:\s*\S+/, blank);
    [...prose.matchAll(/\bhttps?:\/\/[^\s<>)\]]+/g)].forEach((match) => add(match[0]));
  });
  return out;
}
const ANCHORS = new Map();
const anchorsOf = (path) => ANCHORS.get(path) ?? ANCHORS.set(path, anchors(read(path))).get(path);
/** Findings for every link of one Markdown file: resolved, inside the allowlist, `https` when external. */
function linkFindings(file, markdown) {
  const out = [];
  for (const { target, line } of links(markdown)) {
    const add = (code) => out.push({ code, file, line });
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      if (!target.startsWith("https://")) {
        add("external-not-https");
      }
      continue;
    }
    const [relative, anchor] = target.split("#");
    const path = relative ? posix.join(posix.dirname(file), relative).replace(/\/$/, "") : file;
    if (path === "docs/build" || path.startsWith("docs/build/")) {
      add("build-record-link");
    } else if (!PATHS.has(path) && !DIRS.has(path)) {
      add("missing-target");
    } else if (!ALLOWED.has(path) && !/^packages\/[^/]+\/README\.md$/.test(path)) {
      add("off-allowlist");
    } else if (anchor !== undefined) {
      const isFound =
        path.endsWith(".md") && (path === file ? anchors(markdown) : anchorsOf(path)).has(anchor);
      if (!isFound) {
        add("missing-anchor");
      }
    }
  }
  return out;
}
const formLinkFindings = (file, yaml) =>
  yaml.split("\n").flatMap((line, index) =>
    [...line.matchAll(/\]\(([^)]*)\)|\bhttp:\/\/\S+/g)]
      .filter((match) => !match[1]?.startsWith("https://"))
      .map((match) => ({
        code: match[1] === undefined ? "external-not-https" : "form-relative-link",
        file,
        line: index + 1,
      })),
  );

/** Every `pnpm <name>` and `node <path>` in a code span or fenced block is a root script, `pnpm install` or a tracked file. */
function commandFindings(file, markdown) {
  const out = [];
  let isFenced = false;
  markdown.split("\n").forEach((line, index) => {
    if (isFence(line)) {
      isFenced = !isFenced;
      return;
    }
    const code = isFenced ? [line] : [...line.matchAll(/`([^`]*)`/g)].map((match) => match[1]);
    for (const span of code) {
      for (const [, name] of span.matchAll(/\bpnpm\s+(?:run\s+)?([a-z][\w:.-]*)/g)) {
        if (name !== "install" && !SCRIPTS.has(name)) {
          out.push({ code: "unknown-pnpm-command", file, line: index + 1 });
        }
      }
      for (const [, path] of span.matchAll(/\bnode\s+(?:--\S+\s+)*([\w./-]+\.[cm]?js)\b/g)) {
        if (!PATHS.has(path.replace(/^\.\//, ""))) {
          out.push({ code: "missing-node-script", file, line: index + 1 });
        }
      }
    }
  });
  return out;
}

/** Build-process words in published lines: build ids always; role words and tier codes where asked. */
function wordFindings(file, lines, { hasRoles = true, hasTiers = false } = {}) {
  const out = [];
  for (const { text, line } of lines) {
    const add = (code) => out.push({ code, file, line });
    BUILD_IDS.flatMap((pattern) => [...text.matchAll(pattern)]).forEach(() => add("build-id"));
    if (hasTiers) {
      [...text.matchAll(/\bC[0-4]\b/g)].forEach(() => add("tier-code"));
    }
    if (hasRoles) {
      [...text.matchAll(ROLE_WORDS)].forEach(() => add("build-role"));
      [...text.matchAll(/\boperators?\b/gi)]
        .filter((match) => !/\bproject $/i.test(text.slice(0, match.index)))
        .forEach(() => add("build-role"));
    }
  }
  return out;
}
const proseOf = (text, { first, lines }) =>
  numbered(proseLines(text).slice(first - 1, first - 1 + lines.length), first);
/** The published lines the words and glossary cases read: [{ file, lines, prose, hasTiers }]; YAML is read line by line. */
function surfaces(text = read) {
  const markdown = NEW_MARKDOWN.map((file) => ({
    file,
    lines: numbered(text(file).split("\n")),
    prose: numbered(proseLines(text(file))),
    hasTiers: file === "README.md" || file === "docs/guide/README.md",
  }));
  const yaml = [...FORM_PATHS, CONFIG].map((file) => {
    const lines = numbered(text(file).split("\n"));
    return { file, lines, prose: lines };
  });
  const parts = [
    ["CONTRIBUTING.md", section(text("CONTRIBUTING.md"), "Development", { toEnd: true })],
    ["SECURITY.md", section(text("SECURITY.md"), "Status")],
    ["SECURITY.md", section(text("SECURITY.md"), "Reporting")],
  ].map(([file, part]) => ({
    file,
    lines: numbered(part.lines, part.first),
    prose: proseOf(text(file), part),
  }));
  return [...markdown, ...yaml, ...parts];
}
function wordsCase(text = read) {
  const style = numbered(text("docs/contributing/style.md").split("\n"));
  return [
    ...surfaces(text).flatMap((surface) => wordFindings(surface.file, surface.lines, surface)),
    ...wordFindings("docs/contributing/style.md", style, { hasRoles: false }),
  ];
}
/** The glossary's rules over every published line; on the README, the first-use rule replaces bare-agent. */
function glossaryCase(text = read) {
  const items = surfaces(text).map(({ file, prose }) => ({
    path: file,
    kind: "doc",
    lines: prose,
  }));
  const found = lintItems(items, { modes: glossary.modes }).filter(
    (finding) => !(finding.path === "README.md" && finding.code === "bare-agent"),
  );
  for (const [index, line] of proseLines(text("README.md")).entries()) {
    const match = /\bagents?\b/i.exec(line);
    if (match) {
      if (!/\bAI $/.test(line.slice(0, match.index))) {
        found.push({ code: "first-agent-unqualified", path: "README.md", line: index + 1 });
      }
      break;
    }
  }
  return found;
}

function formFindings(file, yaml, { label, requires }) {
  const out = [];
  const add = (code) => out.push({ code, file });
  const form = YAML.parse(yaml);
  const keys = new Set(["name", "description", "title", "labels", "body"]);
  Object.keys(form)
    .filter((key) => !keys.has(key))
    .forEach(() => add("form-unknown-key"));
  if (typeof form.name !== "string" || typeof form.description !== "string") {
    add("form-missing-name");
  }
  if (JSON.stringify(form.labels) !== JSON.stringify([label])) {
    add("form-label");
  }
  const body = Array.isArray(form.body) ? form.body : [];
  const ids = new Set();
  for (const element of body) {
    if (!["markdown", "textarea", "input", "dropdown", "checkboxes"].includes(element.type)) {
      add("form-unknown-type");
    } else if (element.type === "markdown") {
      if (
        typeof element.attributes?.value !== "string" ||
        "id" in element ||
        "validations" in element
      ) {
        add("form-markdown-shape");
      }
    } else if (!/^[A-Za-z0-9_-]+$/.test(element.id ?? "") || ids.has(element.id)) {
      add("form-bad-or-duplicate-id");
    } else if (typeof element.attributes?.label !== "string") {
      add("form-missing-label");
    }
    ids.add(element.id);
  }
  if (!body.some((element) => element.validations?.required === true)) {
    add("form-no-required-field");
  }
  const phrases = [
    ["form-no-credential-warning", [CREDENTIALS, "never suggest disabling the sandbox"]],
    ["form-no-private-route", ['"Report a vulnerability"']],
    ...requires.map((phrase) => ["form-missing-detail", [phrase]]),
  ];
  phrases
    .filter(([, parts]) => !parts.every((phrase) => yaml.includes(phrase)))
    .forEach(([code]) => add(code));
  return out;
}
function configFindings(yaml) {
  const out = [];
  const config = YAML.parse(yaml);
  const isSecurity = (link) =>
    JSON.stringify(Object.keys(link)) === '["name","url","about"]' &&
    link.name === SECURITY_LINK.name &&
    link.url === SECURITY_LINK.url &&
    /\bprivately\b/.test(link.about);
  const contacts = config.contact_links ?? [];
  if (
    JSON.stringify(Object.keys(config)) !== '["blank_issues_enabled","contact_links"]' ||
    config.blank_issues_enabled !== false
  ) {
    out.push("config-shape");
  }
  if (contacts.filter(isSecurity).length !== 1) {
    out.push("config-no-security-link");
  }
  if (contacts.some((link) => !isSecurity(link))) {
    out.push("config-other-link");
  }
  return out;
}
function formsCase(text = read) {
  const commands = [
    "`pnpm typecheck`",
    "`pnpm test`",
    "`pnpm format:check`",
    "`pnpm lint`",
    "`pnpm api`",
  ];
  const template = text(PR_TEMPLATE);
  return [
    ...FORM_PATHS.flatMap((file, index) =>
      formFindings(file, text(file), Object.values(FORMS)[index]),
    ),
    ...[...FORM_PATHS, CONFIG].flatMap((file) => formLinkFindings(file, text(file))),
    ...configFindings(text(CONFIG)).map((code) => ({ code, file: CONFIG })),
    ...[...commands, "`docs/adr/_TEMPLATE.md`", "\n## Lint and format exceptions\n"]
      .filter((phrase) => !template.includes(phrase))
      .map(() => ({ code: "template-missing-item", file: PR_TEMPLATE })),
  ];
}

/** Every member private and below 1.0.0, every toolchain archive for macOS on Apple silicon (or platform-free). */
function statusFindings(members, assets) {
  const status = "README.md, Status";
  return [
    ...members
      .filter((member) => member.private !== true)
      .map((member) => ({ code: "member-not-private", subject: member.rel, update: [status] })),
    ...members
      .filter((member) => !/^0\.\d+\.\d+/.test(member.version ?? ""))
      .map((member) => ({ code: "member-at-1.0", subject: member.rel, update: [status] })),
    ...assets
      .filter((asset) => !PLATFORMS.has(asset.platform))
      .map((asset) => ({
        code: "toolchain-platform",
        subject: asset.id,
        update: [status, "CONTRIBUTING.md, Development"],
      })),
  ];
}

const codes = (findings) => findings.map((finding) => finding.code);
/** A reader over the real tree with some files' text replaced. */
const mutated = (overrides) => (path) => overrides[path] ?? read(path);
const appended = (path, line) => mutated({ [path]: `${read(path)}\n${line}\n` });

describe("the front door", () => {
  it("resolves every link offline, inside the allowlist, with no link out of an issue form", () => {
    expect(LINKED.flatMap((file) => linkFindings(file, read(file)))).toEqual([]);
    expect([...FORM_PATHS, CONFIG].flatMap((file) => formLinkFindings(file, read(file)))).toEqual(
      [],
    );
  });

  it.each([
    ["[x](docs/build/LEDGER.md)", "build-record-link"],
    ["[x](docs/brief.md)", "off-allowlist"],
    ["[x](packages/no-such-part/README.md)", "missing-target"],
    ["[x](docs/2_canonical_spec.md#s99-9)", "missing-anchor"],
    ["[x](CONTRIBUTING.md#no-such-section)", "missing-anchor"],
    ["[x](http://example.com/)", "external-not-https"],
  ])("fails the link %s with exactly %s", (link, code) => {
    expect(codes(linkFindings("README.md", `${read("README.md")}\n${link}\n`))).toEqual([code]);
  });

  it("fails a relative link in an issue form", () => {
    expect(
      codes(formLinkFindings("question.yml", "      value: See [the guide](../README.md).")),
    ).toEqual(["form-relative-link"]);
  });

  it("names only root scripts, pnpm install and tracked files as commands", () => {
    expect(LINKED.flatMap((file) => commandFindings(file, read(file)))).toEqual([]);
    expect(codes(commandFindings("SUPPORT.md", "Run `pnpm docs:check`."))).toEqual([
      "unknown-pnpm-command",
    ]);
    expect(codes(commandFindings("SUPPORT.md", "```sh\nnode tooling/missing.mjs\n```"))).toEqual([
      "missing-node-script",
    ]);
  });

  it("carries no build-process word in a published line", () => {
    expect(wordsCase()).toEqual([]);
  });

  it.each([
    ["T95 in the README", appended("README.md", "Next is T95."), "build-id"],
    ["HUMAN-H9 in SUPPORT", appended("SUPPORT.md", "Staffing waits on HUMAN-H9."), "build-id"],
    [
      "(HUMAN-H9) restored in SECURITY's Status",
      mutated({
        "SECURITY.md": read("SECURITY.md").replace(
          "when one is named.",
          "when one is named (HUMAN-H9).",
        ),
      }),
      "build-id",
    ],
    [
      "coordinator in a form",
      appended(`${FORM_DIR}/question.yml`, "# Asked by the coordinator."),
      "build-role",
    ],
    ["C0 in the README", appended("README.md", "The parts at C0 come first."), "tier-code"],
    ["Q22-5 in the README", appended("README.md", "One store per scope (Q22-5)."), "build-id"],
    [
      "From T66 on in the style guide",
      appended("docs/contributing/style.md", "From T66 on, both are part of every gate."),
      "build-id",
    ],
  ])("fails %s", (_, text, code) => {
    expect(codes(wordsCase(text))).toEqual([code]);
  });

  it("keeps the glossary's rules on every published line, and the first-use rule on the README", () => {
    expect(glossaryCase()).toEqual([]);
  });

  it.each([
    [
      "an agent platform first in the README",
      mutated({
        "README.md": read("README.md").replace(
          "# Heniochos\n",
          "# Heniochos\n\nAn agent platform.\n",
        ),
      }),
      "first-agent-unqualified",
    ],
    ["bare agents in SUPPORT", appended("SUPPORT.md", "Other agents can help."), "bare-agent"],
    [
      "trace store on the start page",
      appended("docs/guide/README.md", "The ledger is a trace store."),
      "trace-store",
    ],
    [
      "session in a form",
      appended(`${FORM_DIR}/docs-issue.yml`, "# One session at a time."),
      "bare-session",
    ],
  ])("fails %s", (_, text, code) => {
    expect(codes(glossaryCase(text))).toEqual([code]);
  });

  it("holds each issue form, the chooser and the pull request template to their shape", () => {
    expect(formsCase()).toEqual([]);
  });

  const form = (edit) =>
    mutated({ [`${FORM_DIR}/question.yml`]: edit(read(`${FORM_DIR}/question.yml`)) });
  const config = (links) =>
    mutated({ [CONFIG]: YAML.stringify({ blank_issues_enabled: false, contact_links: links }) });
  const security = {
    ...SECURITY_LINK,
    about: "Report a vulnerability privately, never in a public issue.",
  };
  it.each([
    [
      "no required field",
      form((yaml) => yaml.replace("required: true", "required: false")),
      "form-no-required-field",
    ],
    [
      "no credential warning",
      form((yaml) => yaml.replace(/Never paste credentials[^\n]*\n/, "\n")),
      "form-no-credential-warning",
    ],
    [
      "an unknown element type",
      form((yaml) => yaml.replace("type: textarea", "type: slider")),
      "form-unknown-type",
    ],
    [
      "a duplicate id",
      form(
        (yaml) => `${yaml}  - type: input\n    id: question\n    attributes:\n      label: Again\n`,
      ),
      "form-bad-or-duplicate-id",
    ],
    ["a label not its own", form((yaml) => yaml.replace('["question"]', '["bug"]')), "form-label"],
    [
      "a label outside the four",
      form((yaml) => yaml.replace('["question"]', '["triage"]')),
      "form-label",
    ],
    ["a chooser without the security link", config([]), "config-no-security-link"],
    [
      "a chooser with another link",
      config([security, { name: "Chat", url: "https://example.com/", about: "Talk." }]),
      "config-other-link",
    ],
    [
      "a template without its exceptions section",
      mutated({
        [PR_TEMPLATE]: read(PR_TEMPLATE).replace("## Lint and format exceptions", "## Exceptions"),
      }),
      "template-missing-item",
    ],
  ])("fails %s", (_, text, code) => {
    expect(codes(formsCase(text))).toEqual([code]);
  });

  it("adopts the Contributor Covenant 2.1 by reference, with its own reporting and enforcement and no contact named", () => {
    const text = read("CODE_OF_CONDUCT.md");
    const preface = text.slice(0, text.indexOf("\n## "));
    expect(preface).toMatch(/takes effect once a reporting contact is named/);
    expect(preface).toMatch(/everyone in the project's spaces is asked to follow it/);
    expect(preface).not.toMatch(/release/);
    const standard = section(text, "The standard").lines.join("\n");
    expect(standard).toMatch(/Contributor Covenant, version 2\.1/);
    expect(standard).toContain(
      "<https://www.contributor-covenant.org/version/2/1/code_of_conduct/>",
    );
    expect(text).not.toMatch(/\b3\.0\b|TODO|<(?!https:)[^>]+>/);
    const reporting = section(text, "Reporting").lines.join("\n");
    expect(reporting).toMatch(
      /The reporting contact is not yet named, so no one can yet receive a conduct report privately/,
    );
    expect(reporting).toMatch(/This file names the reporting contact when there is one/);
    expect(reporting).toMatch(/It is not a route for conduct reports/);
    expect(section(text, "Handling").lines.join("\n")).toMatch(/kept confidential/);
    expect(section(text, "Enforcement").lines.join("\n")).toMatch(/decide the outcome/);
    const roles = section(text, "Contacts and roles")
      .lines.filter((line) => line.startsWith("|"))
      .slice(2);
    expect(roles.map((line) => line.split("|")[2].trim())).toEqual([
      "not yet named",
      "not yet named",
    ]);
  });

  it("keeps the README's Status true: every member private and below 1.0.0, every archive for macOS on Apple silicon", () => {
    const assets = readJson(join(REPO_ROOT, "tooling/toolchain/manifest.json")).assets;
    const members = listMembers(REPO_ROOT);
    expect(members.length).toBeGreaterThan(0);
    expect(statusFindings(members, assets)).toEqual([]);
    const member = { rel: "packages/fixture", private: true, version: "0.1.0" };
    expect(statusFindings([{ ...member, private: false }], [])).toEqual([
      { code: "member-not-private", subject: "packages/fixture", update: ["README.md, Status"] },
    ]);
    expect(codes(statusFindings([{ ...member, version: "1.0.0" }], []))).toEqual(["member-at-1.0"]);
    expect(statusFindings([], [{ id: "node-linux", platform: "linux-x64" }])).toEqual([
      {
        code: "toolchain-platform",
        subject: "node-linux",
        update: ["README.md, Status", "CONTRIBUTING.md, Development"],
      },
    ]);
  });
});
