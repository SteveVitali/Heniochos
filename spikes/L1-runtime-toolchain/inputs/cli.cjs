// L1 packaging probe: a small CLI that every packager must embed. CommonJS so that Node 24's SEA
// (no ESM main) can run it. Uses only built-ins: argv parsing, crypto, and the runtime's SQLite.
"use strict";
const { createHash } = require("node:crypto");

const argv = process.argv.slice(2);
const name = argv.includes("--name") ? argv[argv.indexOf("--name") + 1] : "world";
let sqliteVersion;
let rows;
if (typeof globalThis.Bun !== "undefined") {
  const { Database } = require("bun:sqlite");
  const db = new Database(":memory:");
  db.exec("create table t (k integer primary key, v text)");
  const ins = db.prepare("insert into t (v) values (?)");
  for (let i = 0; i < 100; i++) ins.run(`v${i}`);
  rows = db.query("select count(*) as n from t").get().n;
  sqliteVersion = db.query("select sqlite_version() as v").get().v;
  db.close();
} else {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec("create table t (k integer primary key, v text)");
  const ins = db.prepare("insert into t (v) values (?)");
  for (let i = 0; i < 100; i++) ins.run(`v${i}`);
  rows = db.prepare("select count(*) as n from t").get().n;
  sqliteVersion = db.prepare("select sqlite_version() as v").get().v;
  db.close();
}
const digest = createHash("sha256").update(name).digest("hex").slice(0, 12);
console.log(JSON.stringify({ hello: name, digest, rows, sqliteVersion }));
