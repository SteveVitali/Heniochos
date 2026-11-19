// T46 AC2 and AC9, the static checks (REQ-POS-623; SD-097): the compute side holds no approval
// authority, so no `sandbox` source names the decision seam, decides, asks or approves, or imports
// `authority`; and no local process-group fence is implemented here (T61 owns it): no source spawns or
// signals a process. The docs page exists and names what the C0 slice serves and refuses. T48's
// workspace materialisation adds the `EffectGate` seam's subpath and the host file system, hashing
// and path built-ins it copies with; still no other part, and no process.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SRC = new URL("../src/", import.meta.url);
const sources = readdirSync(SRC)
  .filter((f) => f.endsWith(".ts"))
  .map((f) => ({ f, text: readFileSync(new URL(f, SRC), "utf8") }));
/** Code without its comments, so prose that explains the rule is not read as breaking it. */
const code = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:"'`])\/\/.*$/gmu, "$1");

describe("the sandbox's static boundary", () => {
  it("holds no approval or decision call, and imports neither authority nor any part beyond contracts (AC2)", () => {
    expect(sources.length).toBeGreaterThan(5);
    for (const { f, text } of sources) {
      const c = code(text);
      expect(c, f).not.toMatch(
        /\bDecisionPoint\b|\.decide\s*\(|\bapprov\w*\s*\(|\.ask\s*\(|\banswer\s*\(/u,
      );
      for (const m of c.matchAll(/from\s+"([^"]+)"/gu)) {
        expect(m[1], f).toMatch(
          /^(?:\.\/[a-z-]+\.js|@heniochos\/contracts(?:\/(?:authority|compute|run))?|node:(?:os|crypto|path|fs\/promises))$/u,
        );
      }
    }
  });

  it("implements no local process-group fence and starts or signals no process (AC9; T61, SD-097)", () => {
    for (const { f, text } of sources) {
      expect(code(text), f).not.toMatch(
        /child_process|\.kill\s*\(|process\.kill|killpg|process-group|setpgid|\bspawn\s*\(|\bexec(?:File)?Sync\b/u,
      );
    }
  });

  it("has its docs page, naming the support statement, the refusals and the backends that are not here", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    for (const s of [
      "createSandbox",
      "macOS 14.4 arm64",
      "declared unverified",
      "os_unsupported",
      "presence_verifier_not_admitted",
      "injectExecFaults",
      "heniochos/credential-files@1",
      "T61",
    ]) {
      expect(readme, s).toContain(s);
    }
  });
});
