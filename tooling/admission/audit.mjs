// Supply-chain decisions as committed, immutable, content-addressed audit files (REQ-PLAT-233;
// OQ-07 #1; ADR-083). A record's file is `<hex>.json` under AUDIT_DIR: its canonical JSON text and
// one newline, where `sha256:<hex>` is the record's canonical digest, so any rewrite breaks the name.
// A confidential captured attachment is refused at C0 with a typed reason, and nothing is written:
// first-write encryption under a separate keystore is not built in round 1. Dependency-free.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { finding } from "../lib/common.mjs";
import { canonicalJson, jsonDigest } from "../lib/canonical.mjs";
import { IDS } from "./schemas.mjs";

export const AUDIT_DIR = "tooling/admission/audit";
const KNOWN = new Set(Object.values(IDS));
const NAME = /^[0-9a-f]{64}\.json$/;
const refused = (code, reason, path) => ({
  ok: false,
  error: { kind: "refused", code: `supply-chain/${code}`, reason, ...(path ? { path } : {}) },
});

/** Writes `record` once under `root`; an identical record already present is not rewritten. */
export function writeAudit(root, record) {
  if (!KNOWN.has(record?.schema)) {
    return refused("record-schema-unknown", "only a registered supply-chain record is persisted");
  }
  const i = (record.attachments ?? []).findIndex((a) => a?.classification !== "public");
  if (i >= 0) {
    return refused(
      "attachment-confidential",
      "a confidential captured attachment needs first-write encryption under a separate keystore, which C0 does not provide",
      ["attachments", i],
    );
  }
  let text;
  try {
    text = canonicalJson(record);
  } catch (e) {
    return refused("record-not-i-json", `the record is not I-JSON (${e.code})`, e.path);
  }
  const digest = jsonDigest(record);
  const dir = join(root, AUDIT_DIR);
  const file = join(dir, `${digest.slice(7)}.json`);
  if (existsSync(file)) {
    return readFileSync(file, "utf8") === `${text}\n`
      ? {
          ok: true,
          value: { digest, path: `${AUDIT_DIR}/${digest.slice(7)}.json`, written: false },
        }
      : refused("audit-collision", "a different file holds this record's name");
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, `${text}\n`, { flag: "wx" });
  return {
    ok: true,
    value: { digest, path: `${AUDIT_DIR}/${digest.slice(7)}.json`, written: true },
  };
}

/** Every audit file's record, with its name and any location-only findings (rewritten, not canonical, unknown type, confidential attachment). */
export function readAuditStore(root) {
  const dir = join(root, AUDIT_DIR);
  const records = [];
  const findings = [];
  for (const name of existsSync(dir) ? readdirSync(dir).sort() : []) {
    const path = `${AUDIT_DIR}/${name}`;
    const F = (code) => findings.push(finding("REQ-PLAT-233", code, path));
    if (!NAME.test(name)) {
      F("audit-file-unaddressed");
      continue;
    }
    const text = readFileSync(join(dir, name), "utf8");
    const body = text.endsWith("\n") ? text.slice(0, -1) : text;
    if (createHash("sha256").update(body, "utf8").digest("hex") !== name.slice(0, 64)) {
      F("audit-file-rewritten");
      continue;
    }
    let record;
    try {
      record = JSON.parse(body);
      if (`${canonicalJson(record)}\n` !== text) {
        throw new Error();
      }
    } catch {
      F("audit-file-not-canonical");
      continue;
    }
    if (!KNOWN.has(record?.schema)) {
      F("record-schema-unknown");
      continue;
    }
    if ((record.attachments ?? []).some((a) => a?.classification !== "public")) {
      F("attachment-confidential");
      continue;
    }
    records.push({ name, path, digest: `sha256:${name.slice(0, 64)}`, record });
  }
  return { records, findings };
}
