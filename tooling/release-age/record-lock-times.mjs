#!/usr/bin/env node
// Records the registry publish instant of every locked version, so that the floor check can judge
// the lockfile offline (REQ-PLAT-105). Run it after every lockfile change; the check fails while the
// record is stale. Network: `npm view <name> time` (a read), with npm's cache inside the checkout.
// The instants are the registry's unauthenticated `time` field; T14 adds authenticated publish ages.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";
import { REPO_ROOT, run, sha256 } from "../lib/common.mjs";
import { LOCK_TIMES_FILE } from "./floor.mjs";

const lockText = readFileSync(join(REPO_ROOT, "pnpm-lock.yaml"), "utf8");
const keys = Object.keys(YAML.parse(lockText).packages ?? {}).sort();
const byName = new Map();
for (const key of keys) {
  const at = key.lastIndexOf("@");
  byName.set(key.slice(0, at), [...(byName.get(key.slice(0, at)) ?? []), key]);
}
const published = {};
for (const [name, entries] of byName) {
  const r = run("npm", ["view", name, "time", "--json"], {
    env: {
      ...process.env,
      npm_config_cache: join(REPO_ROOT, ".npm-cache"),
      npm_config_update_notifier: "false",
    },
  });
  if (r.status !== 0) {
    throw new Error(`npm view failed for a locked package (exit ${r.status})`);
  }
  const time = JSON.parse(r.stdout);
  for (const key of entries) {
    published[key] = time[key.slice(name.length + 1)] ?? null;
  }
}
const record = {
  record: "release-age.lock-times",
  schemaVersion: 1,
  resolvedAt: new Date().toISOString(),
  lockfileSha256: sha256(lockText),
  source: "npm registry time field (npm view <name> time), unauthenticated",
  published,
};
writeFileSync(join(REPO_ROOT, LOCK_TIMES_FILE), `${JSON.stringify(record, null, 2)}\n`);
console.log(`recorded ${keys.length} locked versions`);
