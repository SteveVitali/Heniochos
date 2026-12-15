// T100b AC1's cases (SD-170; ADR-395): the case manifest over T100a's case set. It lists every case
// once in T86's format, seals the dataset version as `evals.fixtureDataset` does, and gives each case a
// verifier spec that validates, its `cwd` under the eval root, its digests T94o's mapping, and its
// argv run in a fresh root of only its artifacts and instrument writing the declared reward file. Each
// case's root is its own temporary root; the PATH is a fixture sentinel, or this Node's directory for
// a child it starts; the identity is a fixture's.
import "../no-network.js";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { deployment, evals } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { localIdentity, tempRoot } from "../support.js";
import {
  CASE_SET,
  PATCHES,
  RECEIPT_KEY,
  REWARD_ARGS,
  REWARD_FILES,
  REWARD_KEY,
  SEEDED,
} from "./cases/case-set.js";
import { type CaseManifest, caseManifest, checkPrincipal, evalRoot } from "./manifest.js";

type Case = evals.BenchmarkCase;
const SENTINEL = "/opt/fixture-toolchain/bin";
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;
const layoutOf = (home: string) => {
  const layout = deployment.defaultLayout({ platform: "darwin", home });
  if (!layout.ok) {
    throw new Error(layout.error.code);
  }
  return layout.value;
};
const digestOf = (text: string) =>
  `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`;

describe("the case manifest (T100b AC1; SD-170)", () => {
  it("lists every case once with its stable id, and refuses a repeated id or another receipt key", () => {
    expect(built.ok).toBe(true);
    expect(manifest.cases.map((c) => c.id)).toEqual(CASE_SET.cases.map((c) => c.id));
    expect(new Set(manifest.cases.map((c) => c.id)).size).toBe(12);
    const [first, second, ...rest] = CASE_SET.cases as [Case, Case, ...Case[]];
    const cases = [first, { ...second, id: first.id }, ...rest] as evals.BenchmarkCase[];
    const repeated = caseManifest({ ...CASE_SET, cases });
    expect(repeated.ok ? undefined : repeated.error).toMatchObject({
      code: "case_repeated",
      path: ["cases", 1, "id"],
    });
    const tests = { ...first.tests, receiptKey: "checks_run" };
    const receipt = caseManifest({ ...CASE_SET, cases: [{ ...first, tests }, second, ...rest] });
    expect(receipt.ok ? undefined : receipt.error).toMatchObject({
      code: "invalid_params",
      path: ["cases", 0, "tests", "receiptKey"],
    });
  });

  it("seals the dataset version as fixtureDataset seals it, each case under its id", () => {
    const sealed = evals.fixtureDataset(CASE_SET);
    expect(sealed.ok && sealed.value.version).toBe(manifest.version);
    expect(manifest.version).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(manifest.dataset.cases.map((c) => [c.case, c.basis])).toEqual(
      CASE_SET.cases.map((c) => [c.id, "source"]),
    );
    expect(manifest.cases.map((c) => c.digest)).toEqual(
      manifest.dataset.cases.map((c) => c.digest),
    );
  });

  it("gives each case a verifier spec that validates, its cwd under the eval root", () => {
    const layout = layoutOf(join(tempRoot("t100b-spec"), "home"));
    const root = evalRoot(layout);
    const verifier = manifest.verifier({ layout, path: SENTINEL });
    for (const [i, record] of manifest.dataset.cases.entries()) {
      const config = verifier(record);
      const { spec } = config;
      const c = CASE_SET.cases[i] as evals.BenchmarkCase;
      expect(() => evals.createRewardFileVerifier(config)).not.toThrow();
      const tuple = evals.instrumentDigest(spec);
      expect(tuple.ok && tuple.value).toBe(config.instrument);
      expect(spec.cwd).toBe(`${root}/verifier/${c.id}`);
      expect(spec.cwd.startsWith(`${root}/subjects/`)).toBe(false);
      expect(spec.argv).toEqual([...c.tests.command, ...REWARD_ARGS]);
      expect(spec.argv[0]).toMatch(/^\//u);
      expect(spec).toMatchObject({ outputs: REWARD_FILES, keys: [REWARD_KEY] });
      expect(spec.receiptKey).toBe(RECEIPT_KEY);
      expect(spec.environment).toEqual({ PATH: SENTINEL });
      expect(spec.artifacts.filter((a) => a.startsWith("logs/verifier/"))).toEqual([]);
      expect([...spec.artifacts].sort()).toEqual(
        Object.keys(c.files)
          .filter((f) => !f.startsWith("logs/verifier/"))
          .sort(),
      );
    }
    expect(() => verifier({ ...manifest.dataset.cases[0], case: "ts-99" } as never)).toThrow(
      /no case ts-99/u,
    );
  });

  it("holds each tests.files digest as sha256 over its UTF-8 bytes, and a changed byte is caught", () => {
    for (const [i, c] of CASE_SET.cases.entries()) {
      const files = Object.entries(c.tests.files).map(([file, text]) => ({
        file,
        digest: digestOf(text),
      }));
      expect(manifest.cases[i]?.instrument).toEqual(files);
    }
    const [first, ...rest] = CASE_SET.cases as [evals.BenchmarkCase, ...evals.BenchmarkCase[]];
    const path = SEEDED[first.id]?.path as string;
    const text = first.tests.files[path] as string;
    const changed = `${text.slice(0, 40)}${text[40] === "a" ? "b" : "a"}${text.slice(41)}`;
    const tests = { ...first.tests, files: { ...first.tests.files, [path]: changed } };
    const mutant = caseManifest({ ...CASE_SET, cases: [{ ...first, tests }, ...rest] });
    const again = (mutant.ok ? mutant.value : undefined) as CaseManifest;
    expect(again.version).not.toBe(manifest.version);
    const at = Object.keys(first.tests.files).indexOf(path);
    expect(again.cases[0]?.instrument[at]?.digest).toBe(digestOf(changed));
    expect(again.cases[0]?.instrument[at]?.digest).not.toBe(
      manifest.cases[0]?.instrument[at]?.digest,
    );
    expect(again.cases.slice(1)).toEqual(manifest.cases.slice(1));
  });

  it("runs each spec's argv in a fresh root of only its artifacts and instrument, writing its reward file", () => {
    const root = tempRoot("t100b-run");
    const layout = layoutOf(join(root, "home"));
    const verifier = manifest.verifier({ layout, path: dirname(process.execPath) });
    for (const [i, record] of manifest.dataset.cases.entries()) {
      const c = CASE_SET.cases[i] as evals.BenchmarkCase;
      const { spec } = verifier(record);
      const tree = { ...c.files, ...PATCHES[c.id]?.good };
      const staged: Record<string, string> = { ...c.tests.files };
      for (const a of spec.artifacts) {
        staged[a] = tree[a] as string;
      }
      for (const [file, text] of Object.entries(staged)) {
        mkdirSync(dirname(join(spec.cwd, file)), { recursive: true });
        writeFileSync(join(spec.cwd, file), text);
      }
      const [program = "", ...args] = spec.argv;
      const env = { ...spec.environment, HOME: join(root, "home") };
      const ran = spawnSync(program, args, { cwd: spec.cwd, env, encoding: "utf8" });
      if (SEEDED[c.id]?.hold !== undefined) {
        expect(ran.status).not.toBe(0);
        continue;
      }
      const reward = JSON.parse(readFileSync(join(spec.cwd, spec.outputs.json), "utf8")) as object;
      expect(Object.keys(reward).sort(), c.id).toEqual([RECEIPT_KEY, REWARD_KEY].sort());
    }
  });

  it("carries the owner principal, and refuses another or one the runner refuses", () => {
    const identity = localIdentity();
    const config = manifest.config(identity);
    expect(config.ok && config.value.principal).toBe(identity.owner.principal);
    const other = checkPrincipal(
      { ...(config.ok && config.value), principal: "principal-eval" } as evals.LocalTaskConfig,
      identity,
    );
    expect(other.ok ? undefined : other.error).toMatchObject({
      code: "invalid_params",
      path: ["principal"],
    });
    const long = { owner: { ...identity.owner, principal: "p".repeat(65) } } as never;
    const refused = manifest.config(long);
    expect(refused.ok ? undefined : refused.error).toMatchObject({
      code: "config_invalid",
      path: ["config", "principal"],
    });
  });
});
