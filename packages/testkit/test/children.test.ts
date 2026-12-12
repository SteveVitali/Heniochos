// T98 AC2 (REQ-PLAT-415): a job's children. Each child is a plain `process.execPath` child with piped
// streams and no shell; its broker is a stand-in on the case's own loopback listener. Every canary is a
// `fakeCredential` set only in an environment object the case builds, and every scan finds its
// positive control first and reports sink names only, never a value.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { type Server, createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fakeCredential, findCredentials } from "@heniochos/contracts";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type JobBroker, type JobChild, openJobChildren } from "../src/children.js";
import type { JobPlan } from "../src/jobs.js";

const KEY = "ANTHROPIC_API_KEY";
const PLAN = {
  id: "LV-05",
  gate: "GATE-LIVE-0",
  credentials: [KEY],
  routeCredential: KEY,
  trials: 1,
  callsPerTrial: 1,
  callBounds: { inputTokens: 1, outputTokens: 1 },
  childEnvNames: ["PATH", "LANG"],
} satisfies JobPlan;
/** The child writes what it was given into its HOME, then calls the model route through the broker. */
const CHILD = [
  'import { writeFileSync } from "node:fs";',
  'writeFileSync(process.env.HOME + "/seen.json", JSON.stringify({ env: process.env, argv: process.argv }));',
  "const url = process.env.ANTHROPIC_BASE_URL;",
  'const r = url ? await fetch(url + "/v1/messages", { method: "POST", headers: { "x-api-key": process.env.ANTHROPIC_API_KEY } }) : null;',
  'process.stdout.write("status " + (r ? r.status + " " + (await r.text()) : "none"));',
  'process.stderr.write("done");',
].join("\n");
/** macOS's CoreFoundation sets this one in every process it starts in, the child included; it holds no secret. */
const OS_SET = "__CF_USER_TEXT_ENCODING";

let root = "";
let home = "";
let server: Server | null = null;
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "testkit-children-")));
  home = join(root, "job");
  mkdirSync(home);
});
afterEach(async () => {
  await new Promise((resolve) => (server ? server.close(resolve) : resolve(null)));
  server = null;
  rmSync(root, { recursive: true, force: true });
});

/** The sinks, by name, that hold any canary or any credential-shaped text. */
const holding = (sinks: Record<string, string>, canaries: readonly string[]): string[] =>
  Object.entries(sinks)
    .filter(([, t]) => canaries.some((c) => t.includes(c)) || findCredentials(t).length > 0)
    .map(([name]) => name);
const credentialsOf = (env: Record<string, string>): PlacementCredentials =>
  ({
    run: { scope: { deployment: "d", tenant: "t", store: "s", storeEpoch: 0 }, run: "run-1" },
    placement: "job-placement",
    expiresAt: "2026-01-01T00:00:00.000Z",
    routeToken: "route-token-0123456789",
    routes: {},
    env,
  }) as unknown as PlacementCredentials;

/** A stand-in broker on the case's loopback: it holds the key and answers only its own placeholder. */
async function loopbackBroker(placeholder: string): Promise<{
  broker: JobBroker;
  held: Map<string, string>;
}> {
  const held = new Map<string, string>();
  server = createServer((req, res) => {
    const isOwn = req.headers["x-api-key"] === placeholder && held.has(KEY);
    res.writeHead(isOwn ? 200 : 407).end(isOwn ? "presented" : "refused");
  });
  const port = await new Promise<number>((resolve) => {
    server?.listen(0, "127.0.0.1", () => {
      const address = server?.address();
      resolve(typeof address === "object" && address ? address.port : 0);
    });
  });
  const env = { ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}/route-1`, [KEY]: placeholder };
  const broker: JobBroker = {
    hold: async (credentials) => {
      credentials.forEach((value, name) => held.set(name, value));
      return credentialsOf(env);
    },
  };
  return { broker, held };
}

describe("a job's children (AC2)", () => {
  it("gives a child only its allowlist, its own HOME and TMPDIR, and the broker's placeholders, so the key is reached only through the broker", async () => {
    const key = fakeCredential("anthropic-api-key", 3);
    const other = fakeCredential("github-token", 4);
    const environment: Record<string, string | undefined> = {
      PATH: "/usr/bin:/bin",
      LANG: "C",
      HOME: join(root, "parent-home"),
      [KEY]: key,
      DEPLOY_TOKEN: other,
      UNLISTED: "unlisted",
    };
    const control = JSON.stringify(environment);
    const { broker, held } = await loopbackBroker("placeholder-route-1-0123456789");

    const children = await openJobChildren(PLAN, { environment, home, broker });
    if ("kind" in children) {
      throw new Error(`refused ${children.code}`);
    }
    const child = (await children.start(process.execPath, [
      "--input-type=module",
      "-e",
      CHILD,
    ])) as JobChild;
    const seen = readFileSync(join(home, "seen.json"), "utf8");
    const { env } = JSON.parse(seen) as { env: Record<string, string> };

    expect(child).toMatchObject({ exitCode: 0, stdout: "status 200 presented", stderr: "done" });
    expect(
      Object.keys(env)
        .filter((n) => n !== OS_SET)
        .sort(),
    ).toEqual(["ANTHROPIC_BASE_URL", KEY, "HOME", "LANG", "PATH", "TMPDIR"].sort());
    expect([env.HOME, env.TMPDIR]).toEqual([home, join(home, "tmp")]);
    expect(Object.hasOwn(environment, KEY)).toBe(false);
    expect(held.get(KEY) === key).toBe(true);
    expect(children.record).toMatchObject({
      names: ["HOME", "LANG", "PATH", "TMPDIR"],
      credentialNames: [KEY, "ANTHROPIC_BASE_URL"],
    });
    expect(holding({ control }, [key, other])).toEqual(["control"]);
    const sinks = {
      environment: seen,
      stdout: child.stdout,
      stderr: child.stderr,
      command: JSON.stringify(child.command),
      record: JSON.stringify(children.record),
    };
    expect(holding(sinks, [key, other])).toEqual([]);
  });

  it.each([
    [
      "a credential-shaped allowlisted value",
      { childEnvNames: ["PATH", "GIT_TOKEN"] },
      {},
      "credential_pattern_in_environment",
      ["environment", "GIT_TOKEN"],
    ],
    [
      "a broker that hands the held key back",
      {},
      { [KEY]: "the-key" },
      "secret_in_environment",
      ["environment", KEY],
    ],
    [
      "a broker variable the allowlist names too",
      {},
      { PATH: "/opt/bin" },
      "env_name_conflict",
      ["environment", "PATH"],
    ],
    [
      "a credential among the child's names",
      { childEnvNames: ["PATH", KEY] },
      {},
      "secret_in_environment",
      ["plan", "childEnvNames", KEY],
    ],
    [
      "HOME among the child's names",
      { childEnvNames: ["HOME"] },
      {},
      "invalid_params",
      ["plan", "childEnvNames", "HOME"],
    ],
    ["the parent's HOME as the job's", { home: "parent" }, {}, "invalid_params", ["home"]],
  ] as const)(
    "refuses %s before any child starts, naming no value",
    async (_title, change, brokerEnv, code, path) => {
      const key = fakeCredential("anthropic-api-key", 5);
      const shaped = fakeCredential("github-token", 6);
      const environment: Record<string, string | undefined> = {
        PATH: "/usr/bin",
        HOME: home,
        GIT_TOKEN: shaped,
        [KEY]: key,
      };
      const env = Object.fromEntries(
        Object.entries(brokerEnv).map(([n, v]) => [n, v === "the-key" ? key : v]),
      );
      const broker: JobBroker = { hold: async () => credentialsOf(env) };
      const { home: _home, ...planChange } = { home: undefined, ...change };
      const ownHome = "home" in change ? home : join(root, "own");

      const refused = await openJobChildren(
        { ...PLAN, ...planChange },
        { environment, home: ownHome, broker },
      );

      expect(refused).toMatchObject({ kind: "refused", code, path });
      expect(holding({ refusal: JSON.stringify(refused) }, [key, shaped])).toEqual([]);
      expect(existsSync(join(ownHome, "seen.json"))).toBe(false);
    },
  );

  it.each([
    ["an argument holding a credential", "argument", "credential_in_argv", ["args", 2]],
    [
      "the credential set back in the job's environment",
      "returned",
      "secret_in_environment",
      ["environment", KEY],
    ],
  ] as const)("refuses a start on %s, and starts nothing", async (_title, how, code, path) => {
    const key = fakeCredential("anthropic-api-key", 8);
    const environment: Record<string, string | undefined> = { PATH: "/usr/bin", [KEY]: key };
    const broker: JobBroker = { hold: async () => credentialsOf({}) };
    const children = await openJobChildren(PLAN, { environment, home, broker });
    if ("kind" in children) {
      throw new Error(`refused ${children.code}`);
    }
    if (how === "returned") {
      environment[KEY] = key;
    }
    const args = ["--input-type=module", "-e", how === "argument" ? `// ${key}\n${CHILD}` : CHILD];

    const refused = await children.start(process.execPath, args);

    expect(refused).toMatchObject({ kind: "refused", code, path });
    expect(holding({ refusal: JSON.stringify(refused) }, [key])).toEqual([]);
    expect(existsSync(join(home, "seen.json"))).toBe(false);
  });
});
