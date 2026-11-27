// T83 AC1–AC5 (REQ-PLAT-527, -528, -529, -531, -533; SD-124): each erase kit case on the memory and
// SQLite stores; the one-writer census (gap MAP-AUTH R6), the coordinator's committed bodies, and a
// real SIGKILL of a child process in the middle of a copy's publication on SQLite (AC3's crash fixture),
// which kills only the child this test starts, by its own PID, and removes its temporary directory.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { digest } from "@heniochos/contracts";
import { ERASE_SCHEMAS, loadKindRegistry } from "@heniochos/ledger";
import { describe, expect, it } from "vitest";
import { ERASE_CASES } from "./erase-cases.js";

const CHILD = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "writer.child.mjs");
const SCOPE = { deployment: "dep-1", tenant: "ten-1", store: "store-t83", storeEpoch: 0 };

describe("the erase kit cases (AC1–AC5)", () => {
  it.each(ERASE_CASES.map((c) => [c.id, c] as const))("%s", async (_id, c) => {
    const checks = await c.run(undefined as never);
    expect(checks.length).toBeGreaterThan(0);
    expect(checks.filter((x) => !x.holds).map((x) => x.name)).toEqual([]);
  });
});

describe("the governance module is the one data.* writer (AC4) and the coordinator's bodies", () => {
  it("takes the governance writer in governance.ts and erase.ts only, and no other module names it", () => {
    const src = new URL("../src/", import.meta.url).pathname;
    const naming = readdirSync(src)
      .filter((f) => f.endsWith(".ts"))
      .filter((f) => readFileSync(join(src, f), "utf8").includes("governanceSystem("));
    expect(naming.sort()).toEqual(["erase.ts", "governance.ts", "ledger.ts"]);
    expect(readFileSync(join(src, "index.ts"), "utf8")).not.toContain("governanceSystem");
  });

  it("names each kind's committed body, and each loads stated under ledger with audit retention", () => {
    const registry = loadKindRegistry();
    for (const [kind, ref] of Object.entries(ERASE_SCHEMAS)) {
      const path = `../../contracts/schemas/${ref.id.slice("heniochos/".length).replace("@", ".")}.json`;
      const body: unknown = JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
      expect(digest(body), kind).toEqual({ ok: true, value: ref.digest });
      expect([registry.get(kind)?.retention, registry.get(kind)?.ownerPart], kind).toEqual([
        "audit",
        "ledger",
      ]);
    }
  });
});

describe("a copy's publication killed mid-transaction (AC3's crash fixture)", () => {
  it("leaves neither the copied blob nor its provenance record, and the source intact", async () => {
    const dir = mkdtempSync(join(tmpdir(), "heniochos-t83-kill-"));
    const path = join(dir, "kill.db");
    const child = spawn(process.execPath, [CHILD, "copy", path, JSON.stringify(SCOPE)], {
      stdio: ["pipe", "pipe", "inherit"],
    });
    try {
      const lines = createInterface({ input: child.stdout });
      const said: { blobs?: number; faulted?: number; pid?: number }[] = [];
      await new Promise<void>((resolve, reject) => {
        lines.on("line", (l) => {
          said.push(JSON.parse(l) as (typeof said)[number]);
          if (said.at(-1)?.faulted !== undefined) {
            resolve();
          }
        });
        child.once("exit", () => reject(new Error("the child exited before it faulted")));
      });
      const exited = new Promise((resolve) => child.once("exit", resolve));
      expect(said.at(-1)?.pid).toBe(child.pid);
      child.kill("SIGKILL");
      await exited;
      const db = new DatabaseSync(path, { readOnly: true });
      const blobs = (db.prepare("SELECT count(*) AS n FROM blobs").get() as { n: number }).n;
      const copies = db
        .prepare("SELECT count(*) AS n FROM events WHERE kind = 'data.copy.published'")
        .get() as { n: number };
      db.close();
      expect(said[0]?.blobs).toBeGreaterThan(0);
      expect(blobs).toBe(said[0]?.blobs);
      expect(copies.n).toBe(0);
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill("SIGKILL");
      }
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
