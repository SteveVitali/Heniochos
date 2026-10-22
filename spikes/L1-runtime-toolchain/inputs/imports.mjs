// L1 start-up probe with a CLI-like import set: fs, crypto, child_process and the runtime's SQLite binding,
// plus one in-memory query. Measures the start-up cost of what a Heniochos CLI would load on every run.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

void readFileSync;
void spawnSync;
let v;
if (typeof globalThis.Bun !== "undefined") {
  const { Database } = await import("bun:sqlite");
  const db = new Database(":memory:");
  v = db.query("select sqlite_version() as v").get().v;
  db.close();
} else {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:");
  v = db.prepare("select sqlite_version() as v").get().v;
  db.close();
}
console.log(createHash("sha256").update(String(v)).digest("hex").slice(0, 8));
