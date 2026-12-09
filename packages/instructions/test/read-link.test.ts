import "./no-network.js";
// FIX.2 AC10 (ADR-361 decision 12; REQ-KRN-703): `nodeFiles`' read opens with darwin's `O_NOFOLLOW_ANY`
// and non-blocking, so a directory swapped for a link after its parent's listing is refused
// `source_changed` on darwin rather than read outside the root, and a FIFO put at a listed name is
// refused at once by the identity check. The race is paced by the case's own steps, with no timing,
// through `nodeFiles()` alone over the case's own temporary root; the FIFO is made with
// `/usr/bin/mkfifo` (no shell), and the cleanup opens its writer end so no read is left waiting.
import { execFileSync } from "node:child_process";
import {
  closeSync,
  constants,
  mkdirSync,
  mkdtempSync,
  openSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nodeFiles } from "@heniochos/instructions";
import { afterEach, describe, expect, it } from "vitest";

const INSIDE = "fake inside guidance marker\n";
const OUTSIDE = "fake outside guidance marker\n";
const files = nodeFiles();
let dir: string | undefined;
let fifo: string | undefined;
afterEach(() => {
  if (fifo) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENXIO") {
        throw e;
      }
    }
    fifo = undefined;
  }
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  }
});
/** `<tmp>/root/sub/AGENTS.md` and `<tmp>/outside/AGENTS.md`, each with its marker; the resolved root. */
async function tree() {
  dir = realpathSync(mkdtempSync(join(tmpdir(), "hl-read-link-")));
  mkdirSync(join(dir, "root", "sub"), { recursive: true });
  mkdirSync(join(dir, "outside"));
  writeFileSync(join(dir, "root", "sub", "AGENTS.md"), INSIDE);
  writeFileSync(join(dir, "outside", "AGENTS.md"), OUTSIDE);
  const root = await files.root(join(dir, "root"));
  if (!root.ok) {
    throw new Error(root.error.code);
  }
  return { at: dir, root: root.value };
}
const listed = async (root: string, sub: readonly string[], name: string) => {
  const l = await files.list(root, sub);
  const e = l.ok ? l.value?.find((x) => x.name === name) : undefined;
  if (!e) {
    throw new Error(`${name} is not listed`);
  }
  return e;
};
const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe("AC10: instructions' port on a swapped directory", () => {
  it.skipIf(process.platform !== "darwin")(
    "refuses a read through a directory swapped for a link after its listing",
    async () => {
      const { at, root } = await tree();
      expect(await listed(root, [], "sub")).toMatchObject({ kind: "directory" });
      renameSync(join(root, "sub"), join(root, "aside"));
      symlinkSync(join(at, "outside"), join(root, "sub"));
      const e = await listed(root, ["sub"], "AGENTS.md");
      expect(e).toMatchObject({ kind: "file" });
      const r = await files.read(root, ["sub", "AGENTS.md"], e.identity);
      expect(r.ok).toBe(false);
      expect(r.ok ? null : r.error.code).toBe("source_changed");
      expect(JSON.stringify(r)).not.toContain("outside guidance");
    },
  );

  it("reads the listed file while its directory stays one, and refuses a leaf link", async () => {
    const { root } = await tree();
    const e = await listed(root, ["sub"], "AGENTS.md");
    const r = await files.read(root, ["sub", "AGENTS.md"], e.identity);
    expect(r.ok ? text(r.value) : r.error.code).toBe(INSIDE);
    symlinkSync(join(root, "sub", "AGENTS.md"), join(root, "link.md"));
    const link = await listed(root, [], "link.md");
    expect(link).toMatchObject({ kind: "link" });
    const refused = await files.read(root, ["link.md"], link.identity);
    expect(refused.ok ? "ok" : refused.error.code).toBe("source_changed");
  });

  it("refuses a FIFO put at a listed name without waiting for a writer", async () => {
    const { root } = await tree();
    const e = await listed(root, ["sub"], "AGENTS.md");
    rmSync(join(root, "sub", "AGENTS.md"));
    fifo = join(root, "sub", "AGENTS.md");
    execFileSync("/usr/bin/mkfifo", [fifo]);
    const r = await files.read(root, ["sub", "AGENTS.md"], e.identity);
    expect(r.ok ? "ok" : r.error.code).toBe("source_changed");
  });
});
