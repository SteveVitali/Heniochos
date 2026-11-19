// Runs a module script in a fresh Node process on the same binary as the test (the matrix line).
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

export const PACKAGE_DIR = fileURLToPath(new URL("../..", import.meta.url));
export const DIST = pathToFileURL(`${PACKAGE_DIR}dist/index.js`).href;
export const fixture = (name: string): string =>
  fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

export function runNode(
  script: string,
  { preload }: { preload?: string } = {},
): { status: number | null; stdout: string; stderr: string } {
  const args = [
    ...(preload ? ["--import", pathToFileURL(preload).href] : []),
    "--input-type=module",
    "-e",
    script,
  ];
  const r = spawnSync(process.execPath, args, { cwd: PACKAGE_DIR, encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
