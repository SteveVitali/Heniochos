// T16 AC5 and AC6: the contribution-intake terms with DCO deferred (SD-016; Amendment 1, A-05) and
// the release-group governance artifacts (REQ-PLAT-602, -603, -604, -624), each engineered and
// reported `release-gate`. They name roles, never people, and claim no contact, route or affiliation.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import { candidatePaths } from "../lib/git.mjs";
import { scanPublishedText } from "../admission/project-licence.mjs";
import registry from "../lv11/registry.mjs";

const read = (p) => readFileSync(join(REPO_ROOT, p), "utf8");
/** The body of one `## ` section of a Markdown file. */
const section = (text, heading) => {
  const start = text.indexOf(`\n## ${heading}\n`);
  expect(start, heading).toBeGreaterThan(-1);
  const rest = text.slice(start + heading.length + 5);
  return rest.slice(0, rest.search(/\n## |$/));
};
/** The rows of the first Markdown table in `text`, as cell arrays, header and rule excluded. */
const rows = (text) =>
  text
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .slice(2)
    .map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim()),
    );

describe("AC5 — contribution intake, with DCO sign-off deferred to the first public release gate (REQ-PLAT-601)", () => {
  const text = read("CONTRIBUTING.md");

  it("states the DCO 1.1, inbound-terms and third-party-provenance rules", () => {
    expect(section(text, "Developer Certificate of Origin")).toMatch(
      /Developer Certificate of Origin, version 1\.1/,
    );
    expect(section(text, "Developer Certificate of Origin")).toMatch(
      /not a cryptographic signature and not a copyright assignment/,
    );
    const inbound = section(text, "Inbound terms");
    expect(inbound).toMatch(
      /Inbound equals outbound\.\*\* A contribution is made under the Apache License, Version 2\.0/,
    );
    expect(inbound).toMatch(/rights are never inferred from an employment relationship/);
    expect(inbound).toMatch(/rights are never inferred in generated output/);
    const third = section(text, "Third-party material");
    expect(third).toMatch(/\*\*Provenance\.\*\*/);
    expect(third).toMatch(/copied-source ledger, `tooling\/admission\/copied-source\.json`/);
    expect(third).toMatch(/documented wire formats only/);
  });

  it("defers DCO sign-off to the first public release gate (HUMAN-H16), with no DCO claim on the round-1 history", () => {
    const dco = section(text, "Developer Certificate of Origin");
    expect(dco).toMatch(
      /\*\*Deferred\.\*\* DCO sign-off is not enforced on the commits of round 1 of the build, and that history makes no DCO claim/,
    );
    expect(dco).toMatch(
      /at the first public release gate, before anything is published \(HUMAN-H16\)/,
    );
  });

  it("enforces DCO nowhere: no registered check, hook or workflow", () => {
    expect(registry.flatMap((e) => e.requirements)).not.toContain("REQ-PLAT-601");
    const paths = candidatePaths(REPO_ROOT);
    expect(
      paths.filter((p) =>
        /(^|\/)(\.husky|\.githooks)\/|(^|\/)(commit-msg|prepare-commit-msg)$|^\.github\/workflows\//.test(
          p,
        ),
      ),
    ).toEqual([]);
    expect(
      paths
        .filter(
          (p) => p.startsWith("tooling/") && /\.m?js$/.test(p) && !p.startsWith("tooling/test/"),
        )
        .filter((p) => /Signed-off-by/.test(read(p))),
    ).toEqual([]);
  });
});

describe("AC6 — the release-group governance artifacts (REQ-PLAT-602, -603, -604, -624)", () => {
  it("documents the roster by role and the decision process, granting no runtime authority", () => {
    const text = read("GOVERNANCE.md");
    const roster = rows(section(text, "Roster"));
    expect(roster.map((r) => r[0])).toEqual([
      "Project operator",
      "Project lead",
      "Package owners",
      "Release reviewers (at least two)",
      "Security contacts and backups (at least two)",
    ]);
    expect(roster.every((r) => ["the project operator", "not yet named"].includes(r[1]))).toBe(
      true,
    );
    const process = section(text, "Decision process");
    for (const term of [
      "quorum of two",
      "**Recusal.**",
      "**Appeal.**",
      "**Authority revocation.**",
      "two-thirds",
      "project operator's ratification",
      "never falls back to self-approval",
    ]) {
      expect(process, term).toContain(term);
    }
    expect(section(text, "No runtime authority")).toMatch(
      /grants no authority inside any Heniochos run/,
    );
    expect(section(text, "No runtime authority")).toMatch(
      /Project decision records are not run events/,
    );
  });

  it("names the private reporting route in words and claims no security contact until HUMAN-H9, with the disclosure targets and supported-version table", () => {
    const text = read("SECURITY.md");
    const status = section(text, "Status");
    expect(status).toMatch(
      /Private vulnerability reporting is open on GitHub: the repository's \*\*Security\*\* tab, then "Report a vulnerability"\./,
    );
    expect(status).toMatch(
      /No security contact person is named yet, and the disclosure and response targets below take effect when one is named\./,
    );
    expect(status).not.toMatch(/HUMAN-/);
    const reporting = section(text, "Reporting");
    expect(reporting).toMatch(/choose "Report a vulnerability"/);
    expect(reporting).toMatch(
      /Never put vulnerability details, exploit code or captured run content in an issue, a pull request or any other public place\./,
    );
    expect(text).not.toMatch(/https?:\/\//);
    expect(rows(section(text, "Supported versions"))).toEqual([
      ["every package", "none: nothing has been released"],
    ]);
    const targets = section(text, "Disclosure and response targets");
    for (const t of ["three business days", "seven calendar days", "every seven days", "90 days"]) {
      expect(targets).toContain(t);
    }
  });

  it("points the private-evidence rule at the content store and keystore mechanisms", () => {
    const rule = section(read("SECURITY.md"), "Private security evidence");
    expect(rule).toMatch(/encrypted from their first write, under a key held in separate custody/);
    expect(rule).toMatch(
      /the ledger's content store encrypts captured content under its erasure scope's data key/,
    );
    expect(rule).toMatch(/the `keystore` part holds the keys/);
    expect(rule).toMatch(/only reviewed metadata or a redacted rationale/);
    expect(rule).toMatch(/audit store refuses a confidential attachment/);
    expect(rule).toMatch(
      /\*\*Until those mechanisms exist, the project's own stores hold no private evidence\.\*\*/,
    );
  });

  it("records standards alignment with no affiliation claim", () => {
    const text = section(read("GOVERNANCE.md"), "Standards alignment");
    expect(text).toMatch(
      /Heniochos claims no affiliation with, endorsement by or membership of any foundation, standards body or project/,
    );
    expect(text).toMatch(/without the project operator's separate authorization/);
    const table = rows(text);
    expect(table.length).toBeGreaterThan(0);
    expect(table.every((r) => r[2] === "none claimed")).toBe(true);
  });

  it("names no person, address or handle in any governance artifact, and claims no trademark", () => {
    for (const p of ["CONTRIBUTING.md", "GOVERNANCE.md", "SECURITY.md", "NOTICE"]) {
      expect(scanPublishedText(p, read(p)), p).toEqual([]);
    }
    expect(section(read("GOVERNANCE.md"), "Name and trademarks")).toMatch(
      /"Heniochos" is a working name\. It has had no trademark or common-law review; that review is the project operator's, before any publication \(HUMAN-H8\)/,
    );
  });
});
