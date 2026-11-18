#!/usr/bin/env node
// Runs the workspace's pinned Turborepo with its writes kept inside the checkout and no telemetry.
// Tasks run on the Node binary that runs this wrapper and on the verified pnpm (.toolchain/pnpm).
// HENIOCHOS_NODE_VERSION, a turbo globalEnv, keys the cache by that exact Node version, so one
// line's results never stand in for another's (REQ-PLAT-100).
import { spawnSync } from "node:child_process";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const env = {
  ...process.env,
  PATH: [dirname(process.execPath), join(root, ".toolchain", "pnpm", "bin"), process.env.PATH ?? ""].join(delimiter),
  HENIOCHOS_NODE_VERSION: process.version,
  TURBO_TELEMETRY_DISABLED: "1",
  TURBO_TELEMETRY_MESSAGE_DISABLED: "1",
  TURBO_NO_UPDATE_NOTIFIER: "1",
  DO_NOT_TRACK: "1",
  TURBO_CONFIG_DIR_PATH: join(root, ".turbo", "config"),
  VERCEL_CONFIG_DIR_PATH: join(root, ".turbo", "config"),
};
const r = spawnSync(join(root, "node_modules", ".bin", "turbo"), process.argv.slice(2), { cwd: root, env, stdio: "inherit" });
process.exit(r.status ?? 1);
