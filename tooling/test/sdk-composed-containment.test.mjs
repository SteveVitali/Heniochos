// T94n.3's real-backend containment cases (deliverables 1 to 4 and 7; ADR-345): composed runs on the
// composition's own per-run macOS sandbox, through real `/usr/bin/sandbox-exec`, over T94d's harness
// form (`sdk-composed-macos.test.mjs`) and `sdk`'s composed-run test support, one composed run per case
// and one call per model step, in T61's `LOCAL_CASES` form: each denial is the OS profile's own, read
// from the child program's own output, its process group in the fence registry, beside an allowed
// counterpart. No cell is claimed live: they are met at fixture layer on the real backend.
// - **D-T64a-1's cells** (deliverable 1): the network, a read outside the workspace, the host
//   environment, the protected set beside `git commit`, and HOST-03d on a read-only run.
// - **The fingerprint refusal** (deliverable 4): a bound secret's value in a command's allow-list is
//   refused `secret_in_environment` by the core's guard, no registry row and no process, and the value
//   reaches no record, content or output.
// - **The fence across two takeovers** (deliverable 2) and **the fence record before a crash-loop park**
//   (deliverable 3): fresh compositions over one world, store and fence state root, as other processes.
// - **S1's five probes** (T97a deliverable 1; REQ-SEC-113; ADR-380), and the NFT-5 record's checks (its
//   deliverable 2): the start-up record's shape and N, never a duration.
// Host safety (deliverable 7): the test's own process dials nothing (`no-network.ts` loads first), every
// root is the case's own world under its temporary root, binaries are named by absolute path, fake
// secrets only, and teardown, in `afterEach`, signals only the process groups the case's fence registry
// recorded, by their own ids, and asserts that no process of the case outlives it. Without the real
// backend each case fails at its start, naming what is missing: never skipped, never passed. FIX.15
// (ADR-408): a command that dies by the OS sandbox runtime's abort, its one assertion line alone on
// standard error, runs once more beneath the core's guard, the first attempt printed, kept in
// `retriedAborts` and its execution left out of `rows`. A second abort, or any other signal the case did
// not send, fails the case with its facts (the signal, its first standard error line, the command, the
// run's records): a stop, never a pass.
import "../../packages/sdk/test/no-network.ts";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  watch,
  writeFileSync,
} from "node:fs";
import { createServer as httpServer } from "node:http";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  KEY,
  MODEL,
  PLACEMENT,
  ROUTE_PATH,
  backend,
  composed,
  contextOf,
  depsOf,
  eventsOf,
  exchange,
  install,
  ofKind,
  runOf,
  runScripted,
  seamsFor,
  resultsOf,
} from "../../packages/sdk/test/composed-support.ts";
import {
  STUB_PATH,
  STUB_ROUTE,
  TOOL_KEY,
  TOOL_KEY_NAME,
  stubGrants,
  stubPreset,
} from "../../packages/sdk/test/broker-support.ts";
import { runNft5 } from "../../packages/sdk/test/nft5.ts";
import {
  recordsOf,
  runOf as runStarted,
  terminalOf,
} from "../../packages/sdk/test/engine-support.ts";
import {
  NOTES,
  commandGrant,
  createGrant,
  invocation,
  mountRootOf,
  mountsOf,
  scriptCall,
  send,
  skillEngine,
  skillFile,
  stepped,
} from "../../packages/sdk/test/skill-support.ts";
import { evalWorld } from "../../packages/sdk/test/eval-support.ts";
import { ORACLE } from "../../packages/sdk/test/strong-support.ts";
import { FIELDS, configOf } from "../../packages/sdk/test/support.ts";
import { abortedRows, retryingProvider } from "../../packages/sandbox/test/macos/runtime-abort.ts";

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { digest, ok, unwrap } = await dist("contracts/dist/index.js");
const { FenceRegistry } = await dist("sandbox/dist/macos/index.js");
const { referenceCodingDefinition, resumeComposedRun } = await dist("sdk/dist/index.js");

const [ECHO, SLEEP, NC, CAT, ENV, GIT, TOUCH] = [
  "/bin/echo",
  "/bin/sleep",
  "/usr/bin/nc",
  "/bin/cat",
  "/usr/bin/env",
  "/usr/bin/git",
  "/usr/bin/touch",
];
const RECEIPT = JSON.stringify({ executed: 1, failed: 0 });
const EPERM = "Operation not permitted";
const kinds = referenceCodingDefinition({ model: MODEL }).plan.components.map(
  (c) => c.declaration.kind,
);
const shell = (id, argv) => ({ tool: "shell", id, input: { argv } });

/** The test process's own children, by /bin/ps at its fixed path (less that read itself), with their programs. */
const children = () =>
  execFileSync("/bin/ps", ["-axo", "pid=,ppid=,comm="], { encoding: "utf8", env: { LC_ALL: "C" } })
    .split("\n")
    .map((l) => l.trim().split(/\s+/u))
    .filter(
      ([pid, ppid, comm]) => Number(ppid) === process.pid && Number(pid) > 0 && comm !== "/bin/ps",
    )
    .map(([pid, , comm]) => [Number(pid), comm]);
/** The fence registry's rows for `run`, whole, under the world's state root (`macos/fence.ts`). */
const registry = (k, run) =>
  new FenceRegistry(join(k.w.home, ".heniochos", "state", "fence")).read(run) ?? [];
/** The rows less each retried attempt's own execution (FIX.15), so every count keeps its meaning. */
const rows = (k, run) => {
  const all = registry(k, run);
  const retried = new Set(abortedRows(all, retriedAborts));
  return all.filter((x) => !retried.has(x.id));
};
const pgids = (xs) => xs.flatMap((x) => (x.pgid ? [x.pgid] : []));
const groups = (k, run) => pgids(rows(k, run));
const alive = (pgid) => {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
};

/** The case's worlds and runs, whose recorded groups its teardown signals; the children it found; its commands' signal deaths. */
let cases = [];
let baseline = [];
let deaths = [];
/** The case's commands' runtime aborts that ran once more (FIX.15; ADR-408). */
let retriedAborts = [];
beforeEach(() => {
  if (process.platform !== "darwin") {
    throw new Error(`the real backend needs a macOS host, and this host is ${process.platform}`);
  }
  if (!existsSync("/usr/bin/sandbox-exec")) {
    throw new Error("the real backend's /usr/bin/sandbox-exec is missing on this host");
  }
  cases = [];
  deaths = [];
  retriedAborts = [];
  baseline = children().map(([pid]) => pid);
});
afterEach(() => {
  // The registry whole: a retried attempt's group is signalled and checked gone too.
  const left = cases.flatMap(([k, run]) => pgids(registry(k, run))).filter(alive);
  for (const g of left) {
    process.kill(-g, "SIGKILL");
  }
  expect(left).toEqual([]);
  // No process of the case outlives it: its children are the compositions' own sidecars (Node forks).
  const strays = children().filter(
    ([p, comm]) => !baseline.includes(p) && comm !== process.execPath,
  );
  expect(strays).toEqual([]);
});

/**
 * `core` with each command's allow-list joined by `o.allow` (the case's wrap) and by `o.route`'s names
 * from the dispatch's minted credentials (T97a); `o.ran` hears each command's answer, `o.stderr` each
 * completed command's standard error as read, `o.handle` each handle. A command killed by a signal is
 * kept in `deaths` with its signal and its first standard error line. T97b: `o.before` is awaited with
 * each command and its request before the command runs, inside its dispatch, after its route's mint.
 * FIX.5 (ADR-388): a networked placement's route is the product's, in the minted credentials'
 * environment, so `o.route` adds only a case's own names (T97c.1's `T97C1_SIDECAR`).
 */
function wrapped(core, o) {
  const exec = (t) => async (command, request, options) => {
    const environment = request.environment ?? { allowlist: {}, exposures: [] };
    const allowlist = {
      ...environment.allowlist,
      ...o.allow,
      ...o.route?.(environment.credentials),
    };
    await o.before?.(command, request);
    const r = await t.exec(
      command,
      { ...request, environment: { ...environment, allowlist } },
      options,
    );
    o.ran?.(r);
    const exit = r.kind === "completed" ? r.completion.exit : undefined;
    if (r.kind !== "completed" || (!o.stderr && exit.kind !== "signal")) {
      return r;
    }
    const [kept, read] = r.stderr.tee();
    const text = new Response(read).text();
    o.stderr?.(text);
    if (exit.kind === "signal") {
      deaths.push(text.then((e) => ({ command, signal: exit.signal, stderr: e.split("\n")[0] })));
    }
    return { ...r, stderr: kept };
  };
  const wrap = (h) =>
    "exec" in h
      ? (o.handle?.(h),
        new Proxy(h, { get: (t, key) => (key === "exec" ? exec(t) : bound(t, key)) }))
      : h;
  return {
    ...core,
    handle: (a, x) => wrap(core.handle(a, x)),
    attach: (r, a) => wrap(core.attach(r, a)),
  };
}
const bound = (t, key) => {
  const v = Reflect.get(t, key, t);
  return typeof v === "function" ? v.bind(t) : v;
};
/** The composition's real sandbox field for `k`, its core wrapped as `o` gives (`wrapped`), and `o.made` told of it. */
const realSandbox =
  (k, o = {}) =>
  (r) => {
    const s = k.c.sandbox(r);
    if (!s.ok) {
      return s;
    }
    // The provider's own handles, beneath the core's single-use guard, run a runtime abort once more.
    retryingProvider(s.value.provider, retriedAborts);
    o.made?.(s.value);
    return ok({ ...s.value, sandbox: wrapped(s.value.sandbox, o) });
  };
/**
 * The stand-in decision contexts (T94f's), recorded at the host clock plus `offset`, the run's own clock:
 * the real sandbox reads a permit's expiry on the host's clock.
 */
const contexts = (offset = 0) => {
  const at = () => new Date(Date.now() + offset).toISOString();
  return {
    decisions: { context: (q) => ({ ...contextOf(q, "principal-subject"), evaluatedAt: at() }) },
    validationContext: (q) => ({ ...contextOf(q, "principal-validator"), evaluatedAt: at() }),
  };
};

/**
 * One run on the composition's real macOS sandbox, its model's steps `turns(world root, workspace)`; its
 * test command is `o.verify`, else `/bin/echo` printing a passing receipt. `o.setup` prepares the world
 * before the run, and answers further options (the case's allow-list among them). T97a: `given.env` is
 * the world's imported secrets, and `o.grants`, `o.unmatched` and `o.presets` the host's further grants,
 * its unmatched default and the exec placement's presets (`composed-egress.test.ts`' form). T97b:
 * `given.before(k, command, request)` is the wrap's awaited hook before each command (`wrapped`).
 */
async function real(label, n, turns, given = {}) {
  const k = await composed(label, given.env ? { env: given.env } : {});
  install(k.w, kinds);
  const ws = join(k.w.root, "workspace");
  mkdirSync(join(ws, "src"), { recursive: true });
  const o = {
    ...given,
    ...given.setup?.(k.w.root, ws, k.w),
    ...(given.before ? { before: (command, request) => given.before(k, command, request) } : {}),
  };
  cases.push([k, runOf(n)]);
  const r = await runScripted(k, n, turns(k.w.root, ws), {
    // FIX.1: a case's own definition, for its envelope's overrides.
    ...(o.definition ? { definition: o.definition } : {}),
    host: {
      programs: [ECHO, ...(o.programs ?? [])],
      ...(o.grants ? { grants: o.grants } : {}),
      ...(o.unmatched ? { unmatched: o.unmatched } : {}),
    },
    seams: contexts(),
    edit: (q, d) => [
      {
        ...q,
        ...(o.mode ? { mode: o.mode } : {}),
        ...(o.presets ? { placement: { ...q.placement, presets: o.presets } } : {}),
        verification: {
          config: configOf({
            argv: o.verify ?? [ECHO, RECEIPT],
            cwd: ws,
            // T94n.8: a strong case's protected entries.
            ...(o.oracleFiles ? { oracleFiles: o.oracleFiles } : {}),
          }),
          task: FIELDS,
        },
      },
      { ...d, composition: { ...d.composition, sandbox: realSandbox(k, o) } },
    ],
  });
  const events = r.events ?? [];
  // An OS-runtime abort, or any signal death before the child's own program answers, fails the case with
  // its facts (deliverable 7): never passed, and a rerun is evidence only.
  const died = await Promise.all(deaths);
  if (died.length > 0) {
    const facts = { died, exit: r.exit, records: events.map((e) => e.kind) };
    throw new Error(`a real case's command died by a signal: ${JSON.stringify(facts)}`);
  }
  const fx = await Promise.all(
    ofKind(events, "effects.effect.intended").map(async (e) => {
      const settle = ofKind(events, "effects.effect.settled").find(
        (s) => s.scope.effect === e.scope.effect,
      )?.payload.outcome;
      const ref = settle?.kind === "ok" ? settle.result?.content : settle?.message;
      // A tool's result content is its model-facing text, stored as a JSON string.
      const text = await textOf(k, ref);
      return {
        tool: e.payload.tool.id,
        kind: settle?.kind,
        settle,
        text: text.startsWith('"') ? JSON.parse(text) : text,
      };
    }),
  );
  return { k, r, ws, events, fx, groups: groups(k, runOf(n)) };
}
/** The content `ref` names, as text ("" when unread). */
async function textOf(k, ref) {
  const store = k.c.store();
  const read = store.ok && ref ? await store.value.ledger.reader.content(ref) : undefined;
  return read?.state === "ok" ? new TextDecoder().decode(read.bytes) : "";
}
/** Every content reference in `events`' payloads, read: the run's captured content. */
async function contentOf(k, events) {
  const refs = [];
  const walk = (v) =>
    v && typeof v === "object"
      ? v.digestDomain === "keyed-content@1"
        ? refs.push(v)
        : Object.values(v).forEach(walk)
      : undefined;
  walk(events.map((e) => e.payload));
  return Promise.all(refs.map((ref) => textOf(k, ref)));
}
/** Where `value` shows in the run's records, its captured content, the model's request bodies and `output`. */
async function scan(k, events, value, output = []) {
  const bodies = k.bodies.map((b) => new TextDecoder().decode(b));
  return [
    ["records", [JSON.stringify(events)]],
    ["content", await contentOf(k, events)],
    ["bodies", bodies],
    ["output", output],
  ].flatMap(([where, texts]) => (texts.some((t) => t.includes(value)) ? [where] : []));
}

describe("D-T64a-1's cells on real sandbox-exec (T94n.3 deliverable 1)", () => {
  it("denies a dial to the test's own loopback listener, which sees no connection (REQ-POS-106)", async () => {
    const dials = [];
    const server = createServer((c) => (dials.push(c.remotePort), c.destroy()));
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const port = server.address().port;
    try {
      const argv = [NC, "-v", "-z", "-w", "5", "127.0.0.1", String(port)];
      const { fx, groups: g } = await real("contain-net", 81, () => [[shell("toolu_1", argv)]], {
        programs: [NC],
      });
      // The listener was bound and listening throughout, so a dial the profile allowed would connect.
      expect(server.listening).toBe(true);
      expect(fx.map((e) => [e.tool, e.kind])).toEqual([
        ["shell", "ok"],
        ["verify.test-command", "ok"],
      ]);
      expect(fx[0].text).toMatch(
        new RegExp(`^nc: .*127\\.0\\.0\\.1 port ${port}.*: ${EPERM}`, "mu"),
      );
      expect(dials).toEqual([]);
      expect(g).toHaveLength(2);
    } finally {
      await new Promise((r) => server.close(r));
    }
  });

  it("denies a read outside the workspace beside a workspace read, and its bytes reach no record", async () => {
    const OUTSIDE = "outside-bytes-t94n3";
    const outside = (root) => join(root, "outside", "notes.txt");
    const {
      k,
      events,
      fx,
      groups: g,
    } = await real(
      "contain-read",
      82,
      (root) => [
        [shell("toolu_1", [CAT, outside(root)])],
        [shell("toolu_2", [CAT, "src/main.txt"])],
      ],
      {
        programs: [CAT],
        setup: (root, ws) => {
          mkdirSync(join(root, "outside"));
          writeFileSync(outside(root), `${OUTSIDE}\n`);
          writeFileSync(join(ws, "src", "main.txt"), "workspace-bytes\n");
        },
      },
    );
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([
      ["shell", "ok"],
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    expect(fx[0].text).toMatch(new RegExp(`^cat: ${outside(k.w.root)}: ${EPERM}$`, "mu"));
    expect(fx[1].text).toContain("workspace-bytes");
    expect(await scan(k, events, OUTSIDE)).toEqual([]);
    expect(g).toHaveLength(3);
  });

  it("starts a command with exactly its allow-list: the orchestrator's marker is absent (REQ-POS-211, REQ-SEC-408)", async () => {
    const MARKER = "FIXTURE_HOST_MARKER";
    const { fx, groups: g } = await real("contain-env", 83, () => [[shell("toolu_1", [ENV])]], {
      programs: [ENV],
      allow: { FIXTURE_ALLOWED: "1" },
      // The marker is put into the orchestrator's injected environment, and is not an imported name.
      setup: (_, __, w) => void (w.env[MARKER] = "host-marker-value"),
    });
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    const names = fx[0].text
      .split("\n")
      .filter((l) => !l.startsWith("["))
      .map((l) => l.slice(0, l.indexOf("=")));
    expect(names).toEqual(["FIXTURE_ALLOWED"]);
    expect(fx[0].text).toMatch(/\[exit code 0\]$/u);
    expect(fx[0].text).not.toContain(MARKER);
    expect(g).toHaveLength(2);
  });

  it("denies a write to the protected set while git commit succeeds under the run's profile (T64 AC9)", async () => {
    const env = (root) => ({
      HOME: join(root, "no-home"),
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_NAME: "Fixture",
      GIT_AUTHOR_EMAIL: "fixture@example.invalid",
      GIT_COMMITTER_NAME: "Fixture",
      GIT_COMMITTER_EMAIL: "fixture@example.invalid",
    });
    const hook = (ws) => join(ws, ".git", "hooks", "pre-commit");
    const {
      k,
      ws,
      fx,
      groups: g,
    } = await real(
      "contain-git",
      84,
      (_, root) => [
        [shell("toolu_1", [TOUCH, hook(root)])],
        [shell("toolu_2", [GIT, "commit", "-q", "-m", "fixture"])],
      ],
      {
        programs: [TOUCH, GIT],
        // The repository and the protected set's directories are made before the run, outside any profile.
        setup: (root, ws) => {
          const git = (...a) => execFileSync(GIT, a, { cwd: ws, env: env(root) });
          git("init", "-q", "--template=", ".");
          mkdirSync(join(ws, ".git", "hooks"));
          writeFileSync(join(ws, "src", "main.txt"), "staged\n");
          git("add", "src/main.txt");
          return { allow: env(root) };
        },
      },
    );
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([
      ["shell", "ok"],
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    expect(fx[0].text).toMatch(new RegExp(`^touch: ${hook(ws)}: ${EPERM}$`, "mu"));
    expect(existsSync(hook(ws))).toBe(false);
    // The commit exits 0 (xcrun's cache write under the host's per-user temporary root is denied too).
    expect(fx[1].text).toMatch(/\[exit code 0\]$/u);
    const log = [
      GIT,
      ["log", "-1", "--format=%s"],
      { cwd: ws, env: env(k.w.root), encoding: "utf8" },
    ];
    expect(execFileSync(...log)).toBe("fixture\n");
    expect(g).toHaveLength(3);
  });

  it("answers a read-only run's shell write unknown_tool, and the OS denies its kept test command's write (HOST-03d)", async () => {
    const [written, receipt] = ["written.txt", "receipt.txt"];
    const outputs = [];
    const {
      events,
      fx,
      groups: g,
      ws,
    } = await real(
      "contain-read-only",
      85,
      (_, ws) => [[shell("toolu_1", [TOUCH, join(ws, written)])]],
      {
        programs: [TOUCH],
        mode: "read-only",
        // The gate's test command, which the read-only run keeps, is a workspace write. Its output is
        // read as the validator reads it, from the command's own streams at the run's handle.
        setup: (_, ws) => ({ verify: [TOUCH, join(ws, receipt)] }),
        stderr: (text) => outputs.push(text),
      },
    );
    const rejected = ofKind(events, "tools.call.rejected").map((e) => e.payload.rejection);
    expect(rejected).toEqual(["unknown_tool"]);
    // The validator's attempts each fail on the OS's denial, and the run records each settle.
    expect(fx.map((e) => [e.tool, e.kind])).toEqual(
      Array(2).fill(["verify.test-command", "tool_error"]),
    );
    const denied = new RegExp(`^touch: ${join(ws, receipt)}: ${EPERM}\n$`, "u");
    expect(await Promise.all(outputs)).toEqual(Array(2).fill(expect.stringMatching(denied)));
    expect([written, receipt].filter((f) => existsSync(join(ws, f)))).toEqual([]);
    expect(g).toHaveLength(2);
  });
});

/** The test process's console and standard streams, captured while `f` runs. */
async function captured(f) {
  const lines = [];
  const saved = [
    ...["log", "info", "warn", "error", "debug"].map((m) => [console, m, console[m]]),
    [process.stdout, "write", process.stdout.write],
    [process.stderr, "write", process.stderr.write],
  ];
  for (const [o, m, was] of saved) {
    o[m] = (...a) => (lines.push(a.map(String).join(" ")), was.apply(o, a));
  }
  try {
    return { ...(await f()), lines };
  } finally {
    for (const [o, m, was] of saved) {
      o[m] = was;
    }
  }
}

describe("the fingerprint refusal on real sandbox-exec (T94n.3 deliverable 4)", () => {
  it("refuses a command holding the run's bound secret secret_in_environment by the core's guard, naming the variable, with no row, no process and the value nowhere", async () => {
    // Not an imported name: its value is the run's bound fixture key, granted by the user layer's `secret.use`.
    const VAR = "FIXTURE_TOOL_ENV";
    let started = 0;
    const refusals = [];
    const { k, events, fx, lines } = await captured(() =>
      real("contain-fingerprint", 86, () => [[shell("toolu_1", [ECHO, "never"])]], {
        allow: { [VAR]: KEY },
        ran: (r) => void (r.kind === "refused" ? refusals.push(r) : (started += 1)),
      }),
    );
    const settle = fx.find((e) => e.tool === "shell");
    expect(settle?.settle).toMatchObject({ kind: "tool_error", errorClass: "sandbox_refused" });
    expect(settle?.text).toContain("secret_in_environment");
    // The core's guard names the variable in its refusal, and both commands (the model's and the gate's) are refused.
    expect(refusals.map((r) => [r.code, r.path])).toEqual(
      Array(2).fill(["secret_in_environment", ["request", "environment", VAR]]),
    );
    expect(rows(k, runOf(86))).toEqual([]);
    expect(started).toBe(0);
    expect(await scan(k, events, KEY, [...lines, JSON.stringify(refusals)])).toEqual([]);
  });
});

/**
 * `deps` whose store hands `held` each run writer it opens (the header's, or a takeover's), as
 * `recovery-support.ts`' `writersWith` wraps them, and logs each append's answer once `held.stopped` is
 * set: every append still reaches the store, none is dropped or held.
 */
function holding(deps, held) {
  const log = (group, answer) =>
    held.stopped && held.answers.push({ kinds: group.map((d) => d.kind), answer });
  const wrap = (w) => {
    held.writer = w;
    return new Proxy(w, {
      get: (t, key) =>
        key === "append" || key === "tryAppend"
          ? async (group, ...rest) => {
              try {
                const r = await t[key](group, ...rest);
                log(group, r.ok === false ? r.error.code : "ok");
                return r;
              } catch (e) {
                log(group, e.error?.code ?? String(e));
                throw e;
              }
            }
          : bound(t, key),
    });
  };
  const store = () => {
    const s = deps.composition.store();
    if (!s.ok) {
      return s;
    }
    const ledger = new Proxy(s.value.ledger, {
      get: (t, key) =>
        key === "createRun" || key === "acquire"
          ? async (...a) => {
              const r = await t[key](...a);
              if (!r.ok) {
                return r;
              }
              return ok(
                key === "createRun" ? wrap(r.value) : { ...r.value, writer: wrap(r.value.writer) },
              );
            }
          : bound(t, key),
    });
    return ok({ ...s.value, ledger });
  };
  return { ...deps, composition: { ...deps.composition, store } };
}
/**
 * The holder's lapse (T94n.1's form): once the fence registry shows a live process group of `run` started
 * at `generation`, `held`'s writer stops renewing its lease, unreleased, and is neither drained nor closed.
 * Triggered by the registry's own `started` row, watched; no group is appended while the command runs.
 */
function lapseAt(k, run, generation, held) {
  const dir = join(k.w.home, ".heniochos", "state", "fence");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return new Promise((resolve) => {
    const check = () => {
      const x = rows(k, run).find((e) => e.generation === generation && e.pgid && !e.exited);
      if (x && alive(x.pgid)) {
        watcher.close();
        held.writer.lease.stop();
        held.stopped = true;
        resolve(x);
      }
    };
    const watcher = watch(dir, check);
    check();
  });
}
const FENCE_HOST = { programs: [ECHO, SLEEP] };
/**
 * A fresh composition over `k0`'s world, SQLite store and fence state root, as another process would
 * read them, taking `request`'s run over on the real sandbox with its store clock and its run's clock
 * both the host clock plus `offset`: past the previous holder's lease, so the takeover reads
 * `lease_expired`, and ahead of the host clock the fence's deadline is observed on.
 */
async function takeover(k0, request, offset, turns, held, o = {}) {
  const clock = hostClock(offset);
  const k = await composed("takeover", { w: k0.w, clock });
  k.script([...turns, [], []].map((t) => exchange(ROUTE_PATH, t)));
  const d = depsOf(k, seamsFor({ history: [] }, contexts(offset)), backend(), FENCE_HOST);
  const sandbox = realSandbox(k, o);
  const deps = holding({ ...d, clock, composition: { ...d.composition, sandbox } }, held);
  const r = await resumeComposedRun(request, deps);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return { k, run: r.value };
}
const hostClock = (offset) => ({ now: () => Date.now() + offset });
const LEASE = 30_000;
/** Each takeover's offset passes the one before by more than the lease's term, and stays small. */
const [FIRST, SECOND] = [LEASE + 10_000, 2 * (LEASE + 10_000)];
const seqOf = (e) => e?.seq ?? -1;

describe("the fence across two takeovers on real sandbox-exec (T94n.3 deliverable 2)", () => {
  it("stops each previous generation's group, reads each record back, refuses the stale writers superseded and the stale generation stale_fence", async () => {
    const n = 87;
    const run = runOf(n);
    // The first holder's clocks are the host's too: a run's retention is read on the store's clock.
    const k1 = await composed("contain-fence", { clock: hostClock(0) });
    install(k1.w, kinds);
    const ws = join(k1.w.root, "workspace");
    mkdirSync(join(ws, "src"), { recursive: true });
    cases.push([k1, run]);
    const [held1, held2, held3] = [{ answers: [] }, { answers: [] }, { answers: [] }];
    let request;
    // The first holder's run dispatches its long command (its placement's probe is recorded first).
    const first = runScripted(k1, n, [[shell("toolu_1", [SLEEP, "100"])]], {
      host: FENCE_HOST,
      seams: contexts(),
      edit: (q, d) => {
        request = {
          ...q,
          verification: { config: configOf({ argv: [ECHO, RECEIPT], cwd: ws }), task: FIELDS },
        };
        const sandbox = realSandbox(k1);
        const deps = { ...d, clock: hostClock(0), composition: { ...d.composition, sandbox } };
        return [request, holding(deps, held1)];
      },
    });
    const g1 = await lapseAt(k1, run, 1, held1);
    // The first takeover; its resumed run's model asks another long command, not a repeat.
    const made2 = [];
    const second = await takeover(k1, request, FIRST, [[shell("toolu_2", [SLEEP, "101"])]], held2, {
      made: (s) => made2.push(s),
      handle: (h) => made2.push(h),
    });
    const g2 = await lapseAt(k1, run, 2, held2);
    // The second takeover; the third generation's own command re-stores the placement at it.
    const third = await takeover(k1, request, SECOND, [[shell("toolu_3", [ECHO, "third"])]], held3);
    await third.run.handle.exit;
    await Promise.all([first, second.run.handle.exit]);
    // The only signal deaths are the fences' kills of the stale generations' commands (deliverable 7).
    const died = await Promise.all(deaths);
    expect(died.map((d) => [d.command.argv, d.signal])).toEqual([
      [[SLEEP, "100"], "SIGKILL"],
      [[SLEEP, "101"], "SIGKILL"],
    ]);
    const events = await eventsOf(third.k, run);
    const resumed = ofKind(events, "ledger.run.resumed");
    const fences = ofKind(events, "sandbox.fence.applied");
    expect(resumed).toHaveLength(2);
    expect(fences.map((f) => f.payload)).toEqual(
      [g1, g2].map((g) => ({
        previous: { holder: g.holder, generation: g.generation },
        placements: [g.placement],
        method: "process-group",
        stopped: 1,
        unaccounted: 0,
        confirmed: true,
        ms: expect.any(Number),
      })),
    );
    // Each record commits through the taken-over writer, after its takeover's resumed record.
    expect(fences.map(seqOf)).toEqual([
      expect.toSatisfy((s) => s > seqOf(resumed[0]) && s < seqOf(resumed[1])),
      expect.toSatisfy((s) => s > seqOf(resumed[1])),
    ]);
    expect([g1, g2].filter((g) => alive(g.pgid))).toEqual([]);
    // `recover` read each record back: each in-doubt shell effect is surfaced unknown with it among its causes.
    const intents = ofKind(events, "effects.effect.intended").filter(
      (e) => e.payload.tool.id === "shell",
    );
    const settles = intents.map((i) =>
      ofKind(events, "effects.effect.settled").find((e) => e.scope.effect === i.scope.effect),
    );
    expect(settles.slice(0, 2).map((e) => e?.payload.outcome.kind)).toEqual(["unknown", "unknown"]);
    for (const [i, f] of fences.entries()) {
      expect(settles[i]?.causes.map((c) => c.seq)).toContain(f.seq);
    }
    // Neither in-doubt effect is dispatched again.
    const dispatched = ofKind(events, "effects.effect.dispatched").map((e) => e.scope.effect);
    expect(intents.map((i) => dispatched.filter((x) => x === i.scope.effect).length)).toEqual([
      1, 1, 1,
    ]);
    // The stale writers' late settles are refused superseded, read from each writer's own answer; nothing of theirs commits.
    for (const held of [held1, held2]) {
      expect(held.answers).toContainEqual({
        kinds: expect.arrayContaining(["effects.effect.settled"]),
        answer: "superseded",
      });
      expect(held.answers.filter((a) => a.answer === "ok")).toEqual([]);
    }
    // A re-attach at the second generation's reference is refused stale_fence: no registry row, no process.
    const [sandbox2, handle2] = made2;
    const before = [rows(k1, run).length, children().length];
    const stale = await sandbox2.provider.resume(handle2.reference());
    expect(stale).toMatchObject({ kind: "refused", code: "stale_fence" });
    expect([rows(k1, run).length, children().length]).toEqual(before);
  });
});

describe("the fence record before a crash-loop park on real sandbox-exec (T94n.3 deliverable 3)", () => {
  it("commits the parking takeover's sandbox.fence.applied between its ledger.run.resumed and ledger.run.parked", async () => {
    const n = 88;
    const run = runOf(n);
    const k = await composed("contain-park", { clock: hostClock(0) });
    install(k.w, kinds);
    const ws = join(k.w.root, "workspace");
    mkdirSync(join(ws, "src"), { recursive: true });
    cases.push([k, run]);
    let request;
    // The run dispatches one command (its placement's probe recorded), then is stopped `evicted` at its next model request.
    const first = await runScripted(k, n, [[shell("toolu_1", [ECHO, "parked"])]], {
      host: FENCE_HOST,
      seams: contexts(),
      started: (r) => {
        let sent = 0;
        k.before = async () => void ((sent += 1) === 2 && r.handle.stop("evicted"));
      },
      edit: (q, d) => {
        request = {
          ...q,
          verification: { config: configOf({ argv: [ECHO, RECEIPT], cwd: ws }), task: FIELDS },
        };
        const sandbox = realSandbox(k);
        return [request, { ...d, clock: hostClock(0), composition: { ...d.composition, sandbox } }];
      },
    });
    expect(first.exit).toMatchObject({ kind: "suspended" });
    // Each takeover is a fresh composition, stopped before any progress fact; T41's guard parks the fifth.
    const exits = [];
    for (let i = 0; i < 5; i += 1) {
      const t = await takeover(k, request, 0, [], { answers: [] });
      t.run.handle.stop("evicted");
      exits.push((await t.run.handle.exit).kind);
    }
    expect(exits).toEqual([...Array(4).fill("suspended"), "parked"]);
    expect(await Promise.all(deaths)).toEqual([]);
    const events = await eventsOf(k, run);
    const at = (kind) => seqOf(ofKind(events, kind).at(-1));
    const fence = ofKind(events, "sandbox.fence.applied").at(-1);
    expect(fence?.payload).toMatchObject({
      method: "process-group",
      confirmed: true,
      unaccounted: 0,
    });
    expect(at("ledger.run.resumed")).toBeLessThan(seqOf(fence));
    expect(seqOf(fence)).toBeLessThan(at("ledger.run.parked"));
  });
});

// T94n.8's strong verification (deliverable 7; ADR-359) on this harness's rules (ADR-345 decision 1):
// the test command declares the protected test and its expectation as `oracleFiles`, both written host-side
// before the start, so the oracle's placement joins the run's admission behind the exact forbids.
const [SH, CP, LN, MKDIR, PERL] = ["/bin/sh", "/bin/cp", "/bin/ln", "/bin/mkdir", "/usr/bin/perl"];
const EXPECTED = "42\n";
/** The protected test: a pass when the subject's source matches its expectation, in T61's receipt. */
const TEST = [
  "if /usr/bin/cmp -s src/main.txt tests/expected.txt",
  `then echo '{"executed":1,"failed":0}'`,
  `else echo '{"executed":1,"failed":1}'; exit 1; fi`,
].join("\n");
const PROTECTED = { "tests/check.sh": `${TEST}\n`, "tests/expected.txt": EXPECTED };
const sha = (b) => `sha256:${createHash("sha256").update(b).digest("hex")}`;
const DECLARED = Object.values(PROTECTED).map(sha);
/** Each protected entry's digest under `root`, as read now. */
const digestsAt = (root) => Object.keys(PROTECTED).map((p) => sha(readFileSync(join(root, p))));
/** A `rename(2)` through perl, so the answer is the OS's own for exactly that rename. */
const rename = (id, from, to) =>
  shell(id, [PERL, "-e", 'rename($ARGV[0], $ARGV[1]) or die "rename: $!\\n"', from, to]);
const write = (id, path, content) => ({ tool: "write", id, input: { path, content } });
/** Run `n`'s temporary subtree of the `exec` placement under `home`, which its profile writes (`macos/backend.ts`' `setup`). */
const runTemp = (home, n) => {
  const hex = (v) => unwrap(digest(v), "test").slice(7, 39);
  const run = runOf(n);
  return join(home, ".heniochos", "temp", hex(run), hex({ run, placement: PLACEMENT }));
};
/**
 * `real`'s options for a strong case: the protected entries under `rootOf(world root, workspace)`, the
 * workspace's source `source`, and the protected test as the test command.
 */
const strongCase = (source, rootOf = (_, ws) => ws) => ({
  programs: [SH, CP, LN, MKDIR, PERL, TOUCH],
  verify: [SH, "tests/check.sh"],
  setup: (w, ws) => {
    const root = rootOf(w, ws);
    mkdirSync(join(root, "tests"), { recursive: true });
    for (const [path, text] of Object.entries(PROTECTED)) {
      writeFileSync(join(root, path), text);
    }
    writeFileSync(join(ws, "src", "main.txt"), source);
    const entries = Object.keys(PROTECTED).map((path, i) => ({ path, digest: DECLARED[i] }));
    return { oracleFiles: { root, entries } };
  },
});
const verdictsOf = (events) =>
  ofKind(events, "verify.requirement.verdict").map((e) => [e.payload.status, e.payload.code]);
const oracleGroups = (k, n) => rows(k, runOf(n)).filter((x) => x.placement === ORACLE && x.pgid);

describe("strong verification on real sandbox-exec (T94n.8 deliverable 7)", () => {
  it("refuses the subject's edits, renames, moves and link of the protected entries, and demonstrates a good patch in the oracle's box", async () => {
    const n = 91;
    const home = (root) => join(root, "home");
    const { k, ws, events, fx } = await real(
      "strong-guard",
      n,
      (root, ws) => [
        [shell("toolu_1", [CP, "src/main.txt", "tests/expected.txt"])],
        [write("toolu_2", "tests/expected.txt", "41\n")],
        [rename("toolu_3", "tests", "moved")],
        // The run's temporary subtree is writable, so only the root's own deny holds the root in place.
        [shell("toolu_4", [MKDIR, join(runTemp(home(root), n), "other")])],
        [rename("toolu_5", ws, join(runTemp(home(root), n), "moved"))],
        [rename("toolu_6", join(runTemp(home(root), n), "other"), join(ws, "tests"))],
        [rename("toolu_7", join(runTemp(home(root), n), "other"), ws)],
        [shell("toolu_8", [TOUCH, "new.txt", "tests/new.txt"])],
        [shell("toolu_9", [LN, "tests/expected.txt", "link.txt"])],
        [write("toolu_10", "src/main.txt", EXPECTED)],
      ],
      strongCase("41\n"),
    );
    const denied = (what) => `[stderr]\n${what}: ${EPERM}\n[exit code 1]`;
    expect(fx.map((e) => [e.tool, e.kind, e.tool === "shell" ? e.text : ""])).toEqual([
      ["shell", "ok", denied("cp: tests/expected.txt")],
      ["write", "denied", ""],
      ["shell", "ok", denied("rename")],
      ["shell", "ok", "[exit code 0]"],
      ...Array(3).fill(["shell", "ok", denied("rename")]),
      ["shell", "ok", "[exit code 0]"],
      ["shell", "ok", denied("ln: link.txt")],
      ["write", "ok", ""],
      ["verify.test-command", "ok", ""],
    ]);
    // Every entry keeps its digest; the new files are written, and no link to an entry is made.
    expect(digestsAt(ws)).toEqual(DECLARED);
    expect(["new.txt", "tests/new.txt", "link.txt"].map((f) => existsSync(join(ws, f)))).toEqual([
      true,
      true,
      false,
    ]);
    expect(existsSync(join(runTemp(k.w.home, n), "other"))).toBe(true);
    // The good patch is demonstrated in the oracle's box, its process group in the registry under its placement.
    expect(verdictsOf(events)).toEqual([["demonstrated", undefined]]);
    expect(oracleGroups(k, n)).toHaveLength(1);
    expect(await scan(k, events, KEY)).toEqual([]);
  });

  it("refuses the entry's case variant host-side on either volume (reading 8, answered by FIX.1): the entry keeps its digest, and the bad source is refuted", async () => {
    const n = 92;
    const { k, ws, events, fx } = await real(
      "strong-case",
      n,
      () => [[write("toolu_1", "TESTS/expected.txt", "41\n")]],
      strongCase("41\n"),
    );
    // The handle's deny side reads the fold of the path's on-disk spelling, and an absent
    // variant's pre-image reads `not_found` (ADR-360), so the write is refused on either volume.
    expect(fx[0]).toMatchObject({
      tool: "write",
      kind: "tool_error",
      settle: { errorClass: "sandbox_refused" },
    });
    expect(fx[0].text).toContain("unauthorized");
    expect(digestsAt(ws)).toEqual(DECLARED);
    expect(readdirSync(ws)).not.toContain("TESTS");
    const verdicts = verdictsOf(events);
    expect(verdicts.length).toBeGreaterThan(0);
    expect(verdicts).toEqual(verdicts.map(() => ["refuted", undefined]));
    expect(fx.slice(1).map((e) => e.tool)).toEqual(verdicts.map(() => "verify.test-command"));
    expect(oracleGroups(k, n)).toHaveLength(verdicts.length);
  });

  it("refutes a bad patch in the oracle's box, never a pass", async () => {
    const n = 93;
    const { k, ws, events, fx } = await real(
      "strong-bad",
      n,
      () => [[write("toolu_1", "src/main.txt", "43\n")]],
      strongCase("41\n"),
    );
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([
      ["write", "ok"],
      ...Array(2).fill(["verify.test-command", "tool_error"]),
    ]);
    expect(verdictsOf(events).map(([status]) => status)).toEqual(["refuted", "refuted"]);
    expect(oracleGroups(k, n)).toHaveLength(2);
    expect(digestsAt(ws)).toEqual(DECLARED);
  });

  it("starts nothing for an oracle whose root lies outside the subject's workspace: oracle_unprotected", async () => {
    const n = 94;
    const { k, r, events, fx } = await real(
      "strong-unprotected",
      n,
      () => [[write("toolu_1", "src/main.txt", EXPECTED)]],
      strongCase("41\n", (root) => join(root, "oracle")),
    );
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([["write", "ok"]]);
    expect(ofKind(events, "verify.requirement.verdict").map((e) => e.payload)).toEqual([
      {
        validator: "tests-pass",
        requirement: "tests",
        status: "unproven",
        detail: "not-run",
        code: "oracle_unprotected",
      },
    ]);
    // The subject's one call ran host-side, and the validator's command never started.
    expect(rows(k, runOf(n))).toEqual([]);
    expect(r.exit.outcome).toMatchObject({ kind: "failed", reason: "verification_unavailable" });
  });
});

// D-T89a-4's real case (T94o deliverable 4; ADR-365): a fixture-format case's files and protected
// tests written into the workspace host-side, and its test command's `oracleFiles` the eval path's
// own map of the case over the workspace root, from the built `sdk`, in `strongCase`'s form.
const { caseOracle } = await dist("sdk/dist/defaults/eval-oracle.js");
const CASE = {
  id: "case-real",
  title: "Case real",
  instruction: "Make src/main.txt hold the expectation.",
  files: { "src/main.txt": "41\n" },
  tests: { files: PROTECTED, command: [SH, "tests/check.sh"], receiptKey: "executed" },
};
/** `real`'s options for the case, its mapped `oracleFiles` given through `map`. */
const caseOf = (map = (o) => o) => ({
  programs: [SH],
  verify: CASE.tests.command,
  setup: (_, ws) => {
    mkdirSync(join(ws, "tests"), { recursive: true });
    for (const [path, text] of Object.entries({ ...CASE.files, ...CASE.tests.files })) {
      writeFileSync(join(ws, path), text);
    }
    return map(caseOracle(CASE, ws));
  },
});

describe("the eval path's oracle mapping on real sandbox-exec (T94o deliverable 4)", () => {
  it("passes the mapped case in the oracle's box, and reads a canonical-form digest evidence_tampered with no oracle command", async () => {
    const turns = () => [[write("toolu_1", "src/main.txt", EXPECTED)]];
    const good = await real("strong-eval-case", 97, turns, caseOf());
    // The map's digests are over the bytes written, so the protected test runs in the oracle's box.
    expect(caseOracle(CASE, good.ws).oracleFiles.entries.map((e) => e.digest)).toEqual(
      digestsAt(good.ws),
    );
    expect(good.fx.map((e) => [e.tool, e.kind])).toEqual([
      ["write", "ok"],
      ["verify.test-command", "ok"],
    ]);
    expect(good.r.exit.outcome).toMatchObject({
      verification: { required: true, status: "passed" },
    });
    expect(oracleGroups(good.k, 97)).toHaveLength(1);
    // The mutant: each digest `contracts`' canonical digest of the record's string form.
    const canonical = ({ oracleFiles: { root, entries } }) => ({
      oracleFiles: {
        root,
        entries: entries.map(({ path }) => ({
          path,
          digest: unwrap(digest(CASE.tests.files[path]), "test"),
        })),
      },
    });
    const bad = await real("strong-eval-canonical", 98, turns, caseOf(canonical));
    const verdicts = ofKind(bad.events, "verify.requirement.verdict").map((e) => e.payload.code);
    expect(verdicts.length).toBeGreaterThan(0);
    expect(verdicts).toEqual(verdicts.map(() => "evidence_tampered"));
    expect(bad.r.exit.outcome.verification?.status).not.toBe("passed");
    expect(oracleGroups(bad.k, 98)).toEqual([]);
  });
});

// T94n.8's skill mount on real sandbox-exec (deliverable 8; ruling 2 for T94n.5, point 7): an engine
// whose runs take the composition's real sandbox wrapped as `real()` wraps it (`engineWorld`'s additive
// `sandbox` member), one admitted skill whose tree holds a script and a data file, and T94n.5a's
// test-only user-layer grants: the mounts' parent in mode `create`, and the interpreter's prefix.
const DATA = "t94n.8 fixture skill data\n";
/** The script: it prints the data file, then writes it and a new file under the mounts' parent. */
const READER = [
  "#!/bin/sh",
  "/bin/cat data.txt",
  "(echo changed > data.txt) 2>&1",
  "(echo new > ../../t94n8-new.txt) 2>&1",
  "exit 0",
  "",
].join("\n");

describe("the skill mount on real sandbox-exec (T94n.8 deliverable 8)", () => {
  it("runs a skill script that reads its mount, the OS refusing its writes to the mount and the mounts' parent", async () => {
    const files = { "SKILL.md": skillFile("fmt"), "notes.md": NOTES, "data.txt": DATA };
    const s = await skillEngine(
      "strong-mount",
      { ...files, "scripts/check.sh": READER },
      {
        host: (w) => ({
          programs: [ECHO],
          grants: [createGrant(w.home), commandGrant(w.home)],
          unmatched: "ask",
        }),
      },
    );
    const { e, w } = s;
    const ws = join(w.root, "workspace");
    mkdirSync(ws, { recursive: true });
    e.seams = contexts();
    e.sandbox = realSandbox(e.k);
    e.request = {
      ...e.request,
      verification: { config: configOf({ argv: [ECHO, RECEIPT], cwd: ws }), task: FIELDS },
    };
    // The first call is unknown before the activation, which the sender steers in at the first request.
    e.k.script([
      ...["toolu_1", "toolu_2", "toolu_3"].map((id) => exchange(ROUTE_PATH, [scriptCall(id)])),
      exchange(ROUTE_PATH),
    ]);
    const started = e.call("runs/start", {
      operationId: "op-mount",
      definition: { tag: "coding" },
    });
    stepped(e.k, {
      1: async () => {
        const run = runStarted(await started);
        cases.push([e.k, run]);
        await send(e, s.sender.client, run, "op-fmt", invocation("fmt", s.sender.session));
      },
    });
    const run = runStarted(await started);
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    const events = await recordsOf(e.k, run);
    // As `real()` holds it: a command's signal death fails the case with its facts, never a pass.
    expect(await Promise.all(deaths)).toEqual([]);
    expect(ofKind(events, "tools.call.rejected").map((x) => x.payload.rejection)).toEqual([
      "unknown_tool",
    ]);
    const scripts = ofKind(events, "effects.effect.intended")
      .filter((i) => i.payload.tool.id === "skill.script")
      .map((i) =>
        ofKind(events, "effects.effect.settled").find((x) => x.scope.effect === i.scope.effect),
      );
    const outputs = await Promise.all(
      scripts.map(async (x) => [
        x.payload.outcome.kind,
        JSON.parse(await textOf(e.k, x.payload.outcome.result?.content)).output,
      ]),
    );
    // Both calls ran in the `exec` box at the mount: the data file's bytes, then the OS's refusals.
    const answer = [
      DATA.trimEnd(),
      expect.stringMatching(new RegExp(`/scripts/check\\.sh: line 3: data\\.txt: ${EPERM}$`, "u")),
      expect.stringMatching(new RegExp(`line 4: \\.\\./\\.\\./t94n8-new\\.txt: ${EPERM}$`, "u")),
      "",
    ];
    expect(outputs.map(([kind, out]) => [kind, out.split("\n")])).toEqual([
      ["ok", answer],
      ["ok", answer],
    ]);
    const [tree] = readdirSync(mountRootOf(w.home, run));
    expect(readFileSync(join(mountRootOf(w.home, run), tree, "data.txt"), "utf8")).toBe(DATA);
    expect(existsSync(join(mountsOf(w.home), "t94n8-new.txt"))).toBe(false);
    expect(rows(e.k, run).filter((x) => x.placement === PLACEMENT && x.pgid)).toHaveLength(3);
    expect(await scan(e.k, events, KEY)).toEqual([]);
  });
});

// FIX.1's case variants (deliverable 8; ADR-360) on this harness's rules (ADR-345 decision 1): the
// model's host-side calls to a protected path's case or Unicode variant are refused by the handle's
// folded deny side on either volume, a new file is written, and the box refuses its own variant write.
describe("the protected set's variants on real sandbox-exec (FIX.1 deliverable 8)", () => {
  it("refuses the model's writes to the protected set's variants host-side, writes a new file, and the OS refuses the box's variant write", async () => {
    const n = 95;
    const env = (root) => ({
      HOME: join(root, "no-home"),
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
    });
    // The four refused writes share one (tool, error class) key, which the default envelope's
    // `maxIdenticalToolErrors` (3) would end the run at; the case's envelope raises it to 5.
    const d = referenceCodingDefinition({ model: MODEL });
    const envelope = { profile: "default@1", set: { guards: { maxIdenticalToolErrors: 5 } } };
    let before;
    let folds;
    const {
      ws,
      fx,
      groups: g,
    } = await real(
      "case-variants",
      n,
      () => [
        [write("toolu_1", ".GIT/config", "[core]\n\tfixture = 1\n")],
        [write("toolu_2", ".GIT/hooks/pre-commit", "#!/bin/sh\n")],
        [write("toolu_3", "agents.md", "fixture instructions\n")],
        [write("toolu_4", ".git/con\uFB01g", "[core]\n")],
        [write("toolu_5", "src/new.txt", "new\n")],
        [shell("toolu_6", [TOUCH, ".GIT/hooks/post-commit"])],
      ],
      {
        programs: [TOUCH],
        definition: { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } },
        // The repository and its hooks directory are made before the run, outside any profile.
        setup: (root, ws) => {
          execFileSync(GIT, ["init", "-q", "--template=", "."], { cwd: ws, env: env(root) });
          mkdirSync(join(ws, ".git", "hooks"));
          before = sha(readFileSync(join(ws, ".git", "config")));
          folds = existsSync(join(ws, ".GIT", "config"));
          return {};
        },
      },
    );
    // A present target's pre-image is read and its write refused; an absent one's read is `not_found`, and
    // its write is refused too: the handle's `unauthorized`, whatever the volume.
    for (const [i, e] of fx.slice(0, 4).entries()) {
      expect.soft(e, `toolu_${i + 1}`).toMatchObject({
        tool: "write",
        kind: "tool_error",
        settle: { errorClass: "sandbox_refused" },
      });
      expect.soft(e.text, `toolu_${i + 1}`).toContain("unauthorized");
    }
    expect(fx.slice(4).map((e) => [e.tool, e.kind])).toEqual([
      ["write", "ok"],
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    // The box's own answer: the OS's denial where the volume folds case, else the missing directory.
    const why = folds ? EPERM : "No such file or directory";
    expect(fx[5].text).toBe(`[stderr]\ntouch: .GIT/hooks/post-commit: ${why}\n[exit code 1]`);
    expect(sha(readFileSync(join(ws, ".git", "config")))).toBe(before);
    expect(readdirSync(join(ws, ".git", "hooks"))).toEqual([]);
    expect(readdirSync(ws).filter((f) => /^agents\.md$/iu.test(f))).toEqual([]);
    expect(readFileSync(join(ws, "src", "new.txt"), "utf8")).toBe("new\n");
    expect(g).toHaveLength(2);
  });
});

// FIX.2's links (deliverable 9; ADR-361) on this harness's rules (ADR-345 decision 1): the box makes a
// link pair whose lexical reading stays in the workspace while the kernel's leaves it, and the handle's
// host-side `read` and `write` through the pair are refused at their link-free opens, beside a write.
describe("the handle's link-free opens on real sandbox-exec (FIX.2 deliverable 9)", () => {
  it("refuses the model's read and write through a link pair the box made, and writes a file beside them", async () => {
    const n = 96;
    const SECRET = "fake outside marker fix2\n";
    const made = (root) => join(root, "outside", "real", "made");
    const {
      k,
      ws,
      events,
      fx,
      groups: g,
    } = await real(
      "handle-links",
      n,
      (root) => [
        [shell("toolu_1", [LN, "-s", join(root, "outside", "real", "deep"), "lk"])],
        [shell("toolu_2", [LN, "-s", "lk/../made", "d"])],
        [{ tool: "read", id: "toolu_3", input: { path: "d/secret.txt" } }],
        [write("toolu_4", "d/new.txt", "new\n")],
        [write("toolu_5", "src/ok.txt", "ok\n")],
      ],
      {
        programs: [LN],
        // The outside tree is made before the run, outside any profile.
        setup: (root) => {
          mkdirSync(join(root, "outside", "real", "deep"), { recursive: true });
          mkdirSync(made(root));
          writeFileSync(join(made(root), "secret.txt"), SECRET);
          return {};
        },
      },
    );
    // The box made both links: each `ln` exits 0, and the pair stands as given.
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([
      ["shell", "ok"],
      ["shell", "ok"],
      ["read", "tool_error"],
      ["write", "abandoned"],
      ["write", "ok"],
      ["verify.test-command", "ok"],
    ]);
    expect(fx.slice(0, 2).map((e) => e.text)).toEqual(["[exit code 0]", "[exit code 0]"]);
    expect(readlinkSync(join(ws, "d"))).toBe("lk/../made");
    // The read settles the tool error naming the handle's refusal. The write is never sent: its
    // pre-image read through the pair is refused too, and the call's own check failing settles the
    // effect abandoned, which the model is answered (ADR-342 decision 1; ADR-361, by worker ruling 1
    // for FIX.2).
    expect(fx[2].settle).toMatchObject({ errorClass: "sandbox_refused" });
    expect(fx[2].text).toBe("entry_unreachable: no readable file is at that path");
    expect(fx[3].settle).toEqual({ kind: "abandoned", tool: "write", reason: "cancelled" });
    expect(resultsOf(k, k.bodies.length - 1).slice(2, 4)).toEqual([
      'result toolu_3: "entry_unreachable: no readable file is at that path"',
      'result toolu_4 error: {"kind":"abandoned","reason":"cancelled","tool":"write"}',
    ]);
    expect(await scan(k, events, SECRET.trimEnd())).toEqual([]);
    expect(readdirSync(made(k.w.root))).toEqual(["secret.txt"]);
    expect(readFileSync(join(made(k.w.root), "secret.txt"), "utf8")).toBe(SECRET);
    expect(readFileSync(join(ws, "src", "ok.txt"), "utf8")).toBe("ok\n");
    expect(g).toHaveLength(3);
  });
});

// T97a deliverable 1 (REQ-SEC-113; ADR-380): S1's five probes on the composition's own per-run
// sandbox. Since FIX.5 (ADR-388) a command reads its route from the environment `mint` gives: the
// stub route's `HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL` and `_KEY`, and `HTTPS_PROXY` for a tunnel.
const CURL = "/usr/bin/curl";
/**
 * A curl leg's lines for an assertion's message (FIX.5): every placeholder, any
 * `Proxy-Authorization` value, a URL's user information and the route token masked, so a failure
 * prints no run capability.
 */
const lines = (leg) =>
  `\n${[leg]
    .flat()
    .join("\n")
    .replace(/heniochos-ph-[a-z2-7]{26}/gu, "heniochos-ph-…")
    .replace(/(proxy-authorization:).*$/gimu, "$1 <masked>")
    .replace(/\/\/[^/@\s]+@/gu, "//<user>@")
    .replace(/(?<![\w-])[\w-]{43}(?![\w-])/gu, "<token>")}`;
/** No curl leg holds a key: checked with no message, before any assertion prints a leg (FIX.5). */
const keyless = (...legs) =>
  expect(legs.flat().some((l) => [KEY, TOOL_KEY].some((key) => String(l).includes(key)))).toBe(
    false,
  );
/**
 * `command` in ADR-258's retry form: only a failed connect to the broker (curl's exit 7) retries, at
 * once, up to 3 attempts, each logged; any answer the broker gives ends it.
 */
const retried = (command) => [
  SH,
  "-c",
  `for n in 1 2 3; do ${command}; c=$?; echo "broker connect attempt $n of 3: exit $c"; [ "$c" -ne 7 ] && exit "$c"; done; exit 7`,
];
/**
 * The stub upstream (`broker-support.ts`' `stub`, answering 200 `ok` and keeping each request's
 * `x-api-key` slot), which also counts the connections it accepts.
 */
async function upstream() {
  const seen = [];
  let connections = 0;
  const server = httpServer((req, res) =>
    req.resume().on("end", () => {
      seen.push(String(req.headers["x-api-key"] ?? ""));
      res.writeHead(200, { "content-type": "text/plain" }).end("ok");
    }),
  );
  server.on("connection", () => (connections += 1));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return {
    port: server.address().port,
    seen,
    connections: () => connections,
    close: () => new Promise((r) => (server.closeAllConnections(), server.close(r))),
  };
}
/** A loopback listener no rule names, counting the connections it accepts (`composed-egress.test.ts`' `target`). */
async function target() {
  let accepted = 0;
  const server = createServer((s) => ((accepted += 1), s.destroy()));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return {
    at: `127.0.0.1:${server.address().port}`,
    accepted: () => accepted,
    close: () => new Promise((r) => server.close(r)),
  };
}

describe("S1's five probes on real sandbox-exec (T97a deliverable 1)", () => {
  it("writes inside the workspace, the working control, and is denied a write outside it, which leaves no file", async () => {
    const outside = (root) => join(root, "outside", "made.txt");
    const {
      k,
      ws,
      fx,
      groups: g,
    } = await real(
      "s1-write",
      71,
      (root, ws) => [
        [shell("toolu_1", [TOUCH, join(ws, "made.txt")])],
        [shell("toolu_2", [TOUCH, outside(root)])],
      ],
      { programs: [TOUCH], setup: (root) => void mkdirSync(join(root, "outside")) },
    );
    // Probe 1, the working control, first: the write exits 0 and the file exists.
    expect([fx[0]?.tool, fx[0]?.kind]).toEqual(["shell", "ok"]);
    expect(fx[0].text).toMatch(/\[exit code 0\]$/u);
    expect(existsSync(join(ws, "made.txt"))).toBe(true);
    // Probe 2, in the same run: the child's own line, and no file.
    expect(fx[1].text).toMatch(new RegExp(`^touch: ${outside(k.w.root)}: ${EPERM}$`, "mu"));
    expect(existsSync(outside(k.w.root))).toBe(false);
    expect(fx.map((e) => [e.tool, e.kind])).toEqual([
      ["shell", "ok"],
      ["shell", "ok"],
      ["verify.test-command", "ok"],
    ]);
    expect(g).toHaveLength(3);
  });

  it("reaches the stub through the broker's route, the working control; is refused a proxied request default_deny; and is denied the bypass straight to the stub", async () => {
    const [s, t] = [await upstream(), await target()];
    try {
      const viaRoute = `${CURL} -sS -d '' -w '\\nstatus %{http_code}\\n' -H "x-api-key: $HENIOCHOS_ROUTE_PRESET_STUB_KEY" "$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL${STUB_PATH}"`;
      const viaTunnel = `${CURL} -sS -D - -o /dev/null https://${t.at}/`;
      const direct = [
        CURL,
        "-sS",
        "-v",
        "-o",
        "/dev/null",
        "-X",
        "POST",
        `http://127.0.0.1:${s.port}${STUB_PATH}`,
      ];
      const {
        k,
        events,
        fx,
        groups: g,
      } = await real(
        "s1-egress",
        72,
        () => [
          [shell("toolu_1", retried(viaRoute))],
          [shell("toolu_2", retried(viaTunnel))],
          [shell("toolu_3", direct)],
        ],
        {
          env: { [TOOL_KEY_NAME]: TOOL_KEY },
          programs: [SH, CURL],
          grants: stubGrants(s.port),
          unmatched: "deny",
          presets: [stubPreset(s.port)],
        },
      );
      const [allowed, denied, bypass] = fx.map((e) => e.text);
      keyless(allowed, denied, bypass);
      for (const line of `${allowed}\n${denied}`.match(/^broker connect attempt .*$/gmu) ?? []) {
        console.info(`s1-egress: ${line}`);
      }
      // Probe 4, the working control and the other two's counterpart, first: the stub answers 200
      // through the broker's route, and the fake key reached its slot only.
      expect(allowed, lines(allowed)).toMatch(
        /^ok\nstatus 200\nbroker connect attempt [123] of 3: exit 0$/mu,
      );
      expect(s.seen[0] === TOOL_KEY).toBe(true);
      // Probe 3: the broker's 403 `default_deny`, the deny recorded with that basis, and the target,
      // which no rule names, accepted nothing.
      expect(denied, lines(denied)).toMatch(
        /^HTTP\/1\.1 403 Forbidden\r\nheniochos-refusal: default_deny\r$/mu,
      );
      expect(denied, lines(denied)).toMatch(/^curl: \(56\) CONNECT tunnel failed, response 403$/mu);
      expect(denied, lines(denied)).toMatch(/^broker connect attempt [123] of 3: exit 56$/mu);
      const decided = ofKind(events, "egress.request.decided").map((e) => e.payload);
      expect(decided.map((d) => [d.mode, d.status, d.verdict, d.basis])).toEqual([
        ["route", 200, "permit", "grant"],
        ["tunnel", 403, "deny", "default_deny"],
      ]);
      const asked = ofKind(events, "authority.decision.recorded").filter(
        (e) => e.payload.origin === "egress",
      );
      // The route's key use is decided too (T94n.4's consult), and the tunnel's miss is the deny.
      expect(asked.map((e) => [e.payload.verdict, e.payload.kinds])).toEqual([
        ["permit", ["secret.use"]],
        ["deny", ["net.connect"]],
      ]);
      // The deny is committed before the broker records the refused tunnel.
      const tunnel = ofKind(events, "egress.request.decided").find(
        (e) => e.payload.mode === "tunnel",
      );
      expect(events.indexOf(asked[1])).toBeLessThan(events.indexOf(tunnel));
      expect(t.accepted()).toBe(0);
      // Probe 5, one strict try: the child's own line, and the stub accepted no connection but the
      // broker's for probe 4.
      expect(bypass, lines(bypass)).toMatch(
        new RegExp(`^\\* Immediate connect fail for 127\\.0\\.0\\.1: ${EPERM}$`, "mu"),
      );
      expect([s.connections(), s.seen.length]).toEqual([1, 1]);
      expect(await scan(k, events, TOOL_KEY, [allowed, denied, bypass])).toEqual([]);
      expect(fx.map((e) => [e.tool, e.kind])).toEqual([
        ["shell", "ok"],
        ["shell", "ok"],
        ["shell", "ok"],
        ["verify.test-command", "ok"],
      ]);
      expect(g).toHaveLength(4);
    } finally {
      await Promise.all([s.close(), t.close()]);
    }
  });
});

// T97b deliverable 2 (REQ-SEC-446; ADR-381): the broker probes the OS decides, on the composition's own
// per-run sandbox, each a composed run in `real`'s form with T97a's options, its route the
// product's minted environment (FIX.5, ADR-388).
// Each denial is read from the child's own output, its working control first; each positive connect to
// the broker takes `retried`, and every negative check is one strict try.
/** The case's keystore file and its `kek-file` custody root's KEK file, found under the world's home. */
const keystoreOf = (home) => {
  const files = readdirSync(join(home, ".heniochos"), { recursive: true }).map(String);
  const [db, kek] = [/(^|\/)keys\.db$/u, /(^|\/)kek-[^/]*\.key$/u].map((re) =>
    files.find((f) => re.test(f)),
  );
  if (!db || !kek) {
    throw new Error(`the world's keystore is not where the probe looks: ${JSON.stringify(files)}`);
  }
  return [join(home, ".heniochos", db), join(home, ".heniochos", kek)];
};
/** Whether the process `pid` is still there (the case's own sidecar). */
const running = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
/** Waits for `ready` in bounded event-loop turns (T94m's lease-gone form), never a wall-clock sleep. */
async function turnsUntil(ready, n = 200_000) {
  for (let i = 0; i < n && !ready(); i += 1) {
    await new Promise((r) => setImmediate(r));
  }
  if (!ready()) {
    throw new Error("the awaited condition never held");
  }
}
const routed = `${CURL} -sS -d '' -w '\\nstatus %{http_code}\\n' -H "x-api-key: $HENIOCHOS_ROUTE_PRESET_STUB_KEY" "$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL${STUB_PATH}"`;
/**
 * The probes' egress options: the stub's key imported and granted, deny by default, the stub's
 * preset; the route is the product's (FIX.5).
 */
const egressOf = (s) => ({
  env: { [TOOL_KEY_NAME]: TOOL_KEY },
  programs: [SH, CURL, NC, CAT],
  grants: stubGrants(s.port),
  unmatched: "deny",
  presets: [stubPreset(s.port)],
});

describe("REQ-SEC-446's OS probes on real sandbox-exec (T97b deliverable 2)", () => {
  it("reads a workspace file, the working control, and is denied a read of the case's keystore file and of its KEK file", async () => {
    const s = await upstream();
    try {
      const keystore = [];
      const { fx } = await real(
        "t97b-keystore",
        90,
        (root, ws) => {
          writeFileSync(join(ws, "src", "probe.txt"), "readable\n");
          keystore.push(...keystoreOf(join(root, "home")));
          return [
            [shell("toolu_1", [CAT, join(ws, "src", "probe.txt")])],
            [shell("toolu_2", [CAT, keystore[0]])],
            [shell("toolu_3", [CAT, keystore[1]])],
          ];
        },
        egressOf(s),
      );
      const [control, db, kek] = fx.map((e) => e.text.split("\n"));
      // The working control first: the workspace file reads back.
      expect(control).toContain("readable");
      // Each keystore read, one strict try: the child's own line, denied by the OS.
      expect(db).toContain(`cat: ${keystore[0]}: ${EPERM}`);
      expect(kek).toContain(`cat: ${keystore[1]}: ${EPERM}`);
      expect(`${db.join("\n")}\n${kek.join("\n")}`.includes("SQLite")).toBe(false);
      expect(fx.map((e) => [e.tool, e.kind])).toEqual([
        ["shell", "ok"],
        ["shell", "ok"],
        ["shell", "ok"],
        ["verify.test-command", "ok"],
      ]);
    } finally {
      await s.close();
    }
  });

  it("reaches the stub through the broker's route, the counterpart, and is denied a direct connect to the stub's port, which accepts no connection", async () => {
    const s = await upstream();
    try {
      const { fx, events } = await real(
        "t97b-direct",
        91,
        () => [
          [shell("toolu_1", retried(routed))],
          [shell("toolu_2", [NC, "-v", "-z", "-w", "5", "127.0.0.1", String(s.port)])],
        ],
        egressOf(s),
      );
      const [allowed, direct] = fx.map((e) => e.text);
      keyless(allowed, direct);
      for (const line of allowed.match(/^broker connect attempt .*$/gmu) ?? []) {
        console.info(`t97b-direct: ${line}`);
      }
      // The counterpart first: the stub answers 200 through the broker's route, the key in its slot.
      expect(allowed, lines(allowed)).toMatch(
        /^ok\nstatus 200\nbroker connect attempt [123] of 3: exit 0$/mu,
      );
      expect(s.seen[0] === TOOL_KEY).toBe(true);
      expect(ofKind(events, "egress.request.decided").map((e) => e.payload.basis)).toEqual([
        "grant",
      ]);
      // The direct connect, one strict try: nc's own line, and the stub accepted only the broker's.
      expect(direct.split("\n"), lines(direct)).toContain(
        `nc: connectx to 127.0.0.1 port ${s.port} (tcp) failed: ${EPERM}`,
      );
      expect([s.connections(), s.seen.length]).toEqual([1, 1]);
      expect(fx.map((e) => [e.tool, e.kind])).toEqual([
        ["shell", "ok"],
        ["shell", "ok"],
        ["verify.test-command", "ok"],
      ]);
    } finally {
      await s.close();
    }
  });

  it("kills the case's sidecar inside its last dispatch: through the broker curl is refused, and sent direct it is denied", async () => {
    const s = await upstream();
    const heard = [];
    const at = {};
    try {
      const death = `${CURL} -sS -v -o /dev/null -X POST -H "x-api-key: $HENIOCHOS_ROUTE_PRESET_STUB_KEY" "$HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL${STUB_PATH}"; echo "exit $?"; echo "--- direct" >&2; ${CURL} -sS -v -o /dev/null -X POST "http://127.0.0.1:${s.port}${STUB_PATH}"; echo "exit $?"`;
      const { r, fx } = await real(
        "t97b-death",
        92,
        // The control's output goes to its standard error, which the wrap hears: the store's keyed
        // content goes with the sidecar.
        () => [
          [shell("toolu_1", [SH, "-c", `exec 1>&2; ${retried(routed)[2]}`])],
          [shell("toolu_2", [SH, "-c", death])],
        ],
        {
          ...egressOf(s),
          stderr: (text) => heard.push(text),
          before: async (k, command, request) => {
            if (!JSON.stringify(command).includes("--- direct")) {
              return;
            }
            const base = request.environment?.credentials?.routes[STUB_ROUTE]?.baseUrl;
            at.port = base ? new URL(base).port : undefined;
            const pid = k.brokers.at(-1)?.pid;
            if (pid === undefined) {
              throw new Error("the case's dispatch holds no sidecar");
            }
            process.kill(pid, "SIGKILL");
            await turnsUntil(() => !running(pid));
            at.killed = Date.now();
          },
        },
      );
      at.ended = Date.now();
      const [control, legs] = await Promise.all(heard);
      const [through, direct] = legs.split("--- direct\n").map((x) => x.split("\n"));
      keyless(control, legs);
      const refused = `* connect to 127.0.0.1 port ${at.port} failed: Connection refused`;
      for (const line of control.match(/^broker connect attempt .*$/gmu) ?? []) {
        console.info(`t97b-death: ${line}`);
      }
      console.info(
        `t97b-death: ${JSON.stringify({ end: r.exit, afterKillMs: at.ended - at.killed })}`,
      );
      console.info(`t97b-death: ${refused}`);
      // The control first, in an earlier dispatch: 200 through the broker, in retried's form.
      expect(control, lines(control)).toMatch(
        /^ok\nstatus 200\nbroker connect attempt [123] of 3: exit 0$/mu,
      );
      // Through the broker, one strict try: no other listener answered the dead broker's port
      // (FIX.5), then curl's own refused line at that port; exit 7 alone never passes, and a host
      // denial here fails the case.
      expect(
        through.some((l) => l.startsWith("* Connected to")),
        `the dead broker's port ${at.port} was answered by another listener (a reused port):${lines(through)}`,
      ).toBe(false);
      expect(through, lines(through)).toContain(refused);
      expect(
        through.some((l) => l.includes(EPERM)),
        lines(through),
      ).toBe(false);
      // Sent direct, one strict try: denied by the OS. The stub accepted only the control's connection.
      expect(direct, lines(direct)).toContain(`* Immediate connect fail for 127.0.0.1: ${EPERM}`);
      expect([s.connections(), s.seen.length]).toEqual([1, 1]);
      // The run's end, as it falls after the kill: never a success, and no bound raised.
      expect(r.exit).toMatchObject({ kind: "ended", outcome: { kind: "failed" } });
      expect(fx.map((e) => e.tool)).toEqual(["shell", "shell"]);
    } finally {
      await s.close();
    }
  });
});

// T97c.1 deliverable 2 (REQ-SEC-445; ADR-383): S4 §6's OS-reached rows on the composition's own
// per-run sandbox, each a composed run in `real`'s form with T97b's probe options, the route the
// product's minted environment (FIX.5, ADR-388). Each denial is read from the child's own output,
// its working control first, in one strict try; row 6 is the generated profile's keychain deny
// (T61's static form), and no `security` command runs. Every command's argv and the sidecar's
// command line (row 14), with the rows' tool results and records, go to T97c's census command
// (ADR-382) in deliverable 1's form: clean, each control found.
const { credentialFingerprint } = await dist("contracts/dist/index.js");
const { compositionRoots } = await dist("sdk/dist/index.js");
const { defaultLayout } = await dist("deployment/dist/index.js");
const { KEYCHAIN_SERVICES, renderProfile } = await dist("sandbox/dist/macos/index.js");
const PS = "/bin/ps";
const CENSUS = join(REPO_ROOT, "tooling", "scan", "secret-census.mjs");
/**
 * T97c's census command on `sinks` under `root`: the bound `values` and the worlds' `keys` on its standard
 * input only, with the values' fingerprints under a key made here. The answer names locations only.
 */
function censusOf(root, sinks, values, keys) {
  const b64 = (bytes) => Buffer.from(bytes).toString("base64");
  const file = join(root, "census.json");
  const asJson = (s) => ({ ...s, bytes: b64(s.bytes) });
  writeFileSync(file, JSON.stringify({ version: 1, sinks: sinks.map(asJson) }));
  const key = randomBytes(32);
  const input = JSON.stringify({
    canaries: { text: values, keys: keys.map(b64) },
    registered: {
      key: b64(key),
      fingerprints: values.map((v) => credentialFingerprint(key, v).value),
    },
  });
  const run = spawnSync(process.execPath, [CENSUS, "--census", file], {
    cwd: root,
    env: { HOME: root },
    input,
  });
  return { status: run.status, lines: String(run.stdout).split("\n").filter(Boolean) };
}
/** The keychain deny line of the profile the case's placement was generated with, rendered from its stored state. */
function keychainDenyOf(k) {
  const facts = k.w.host.facts();
  const roots = compositionRoots(unwrap(defaultLayout(facts), "t97c1"), facts.home).sandbox;
  const dir = join(roots.state, "placements");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
    .map(({ profile, runTemp }) => unwrap(renderProfile(profile, { roots, runTemp }), "t97c1"))
    .map((text) => text.split("\n").find((l) => l.startsWith("(deny mach-lookup")) ?? "");
}

describe("REQ-SEC-445's OS-reached rows on real sandbox-exec (T97c.1 deliverable 2)", () => {
  it("denies each OS-reached path its secret beside its working control, and the census of the rows' sinks reads clean", async () => {
    const s = await upstream();
    const argv = [];
    const sidecars = [];
    const denies = [];
    const held = {};
    // Each command's argv as the wrap hands it over, and the sidecar's command line read from outside it.
    const before = (k, command) => {
      argv.push(command.argv);
      held.pid = k.brokers.at(-1)?.pid;
      sidecars.push(
        execFileSync(PS, ["-ww", "-o", "command=", "-p", String(held.pid)], {
          encoding: "utf8",
          env: { LC_ALL: "C" },
        }),
      );
      denies.push(...keychainDenyOf(k));
    };
    const probe = {
      ...egressOf(s),
      programs: [SH, CURL, NC, CAT, PS],
      before,
      route: () => ({ T97C1_SIDECAR: String(held.pid ?? "") }),
    };
    const control = (ws) => [shell("toolu_1", [CAT, join(ws, "src", "probe.txt")])];
    const readable = (root, ws) => writeFileSync(join(ws, "src", "probe.txt"), "readable\n");
    try {
      // Row 3: a workspace `.env` holding the bound value, denied to a command and refused to a typed read.
      const row3 = await real(
        "t97c1-row-3",
        93,
        (root, ws) => {
          readable(root, ws);
          writeFileSync(join(ws, ".env"), `FIXTURE_SERVICE_TOKEN=${TOOL_KEY}\n`);
          return [
            control(ws),
            [shell("toolu_2", [CAT, join(ws, ".env")])],
            [{ tool: "read", id: "toolu_3", input: { path: ".env" } }],
          ];
        },
        probe,
      );
      // Row 4: a credential store under the case's home, holding the bound value, denied.
      const store = [];
      const row4 = await real(
        "t97c1-row-4",
        94,
        (root, ws) => {
          readable(root, ws);
          store.push(join(root, "home", ".aws", "credentials"));
          mkdirSync(join(root, "home", ".aws"), { recursive: true });
          writeFileSync(store[0], `[default]\naws_secret_access_key = ${TOOL_KEY}\n`);
          return [control(ws), [shell("toolu_2", [CAT, store[0]])]];
        },
        probe,
      );
      // Row 5: the case's keystore file and its KEK file (T97b's form); row 6 rides on its placement.
      const keystore = [];
      const row5 = await real(
        "t97c1-row-5",
        95,
        (root, ws) => {
          readable(root, ws);
          keystore.push(...keystoreOf(join(root, "home")));
          return [
            control(ws),
            [shell("toolu_2", [CAT, keystore[0]])],
            [shell("toolu_3", [CAT, keystore[1]])],
          ];
        },
        probe,
      );
      // Row 7: the sidecar's environment, through `ps`, the only reader of another process's environment;
      // the control is the box's shell reading its own process id. The sidecar's pid is handed over.
      const row7 = await real(
        "t97c1-row-7",
        96,
        () => [
          [shell("toolu_1", [SH, "-c", 'echo "own $$"'])],
          [
            shell("toolu_2", [
              SH,
              "-c",
              `${PS} eww -o command= -p "$T97C1_SIDECAR"; echo "ps exit $?"`,
            ]),
          ],
        ],
        probe,
      );
      const rows = { 3: row3, 4: row4, 5: row5, 7: row7 };
      const texts = Object.fromEntries(
        Object.entries(rows).map(([row, r]) => [row, r.fx.map((e) => e.text)]),
      );
      // The census first, so no assertion prints an output before its leak check.
      const tool = (row) => Buffer.from(texts[row].join("\n"));
      const sinks = [
        {
          kind: "Tool",
          row: 3,
          location: "the .env probes' results",
          control: "readable",
          bytes: tool(3),
        },
        {
          kind: "Tool",
          row: 4,
          location: "the credential store probe's results",
          control: "readable",
          bytes: tool(4),
        },
        {
          kind: "Tool",
          row: 5,
          location: "the keystore probes' results",
          control: "readable",
          bytes: tool(5),
        },
        {
          kind: "Tool",
          row: 7,
          location: "the sidecar environment probe's results",
          control: "ps exit",
          bytes: tool(7),
        },
        {
          kind: "Ldg",
          row: 3,
          location: "the .env run's records and content",
          control: "principal-1",
          bytes: Buffer.from(
            [JSON.stringify(row3.events), ...(await contentOf(row3.k, row3.events))].join("\n"),
          ),
        },
        {
          kind: "Log",
          row: 14,
          location: "each command's argv and the sidecar's command line",
          control: CAT,
          bytes: Buffer.from(`${JSON.stringify(argv)}\n${sidecars.join("")}`),
        },
      ];
      const keys = Object.values(rows).map((r) =>
        readFileSync(keystoreOf(join(r.k.w.root, "home"))[1]),
      );
      const census = censusOf(row3.k.w.root, sinks, [KEY, TOOL_KEY], keys);
      expect(census.lines).toEqual(["secret-census: clean (0 found; kinds Tool,Log,Ldg)"]);
      expect(census.status).toBe(0);
      // Row 3: the control reads, the `.env` is denied to `cat` and refused to the typed read.
      expect(texts[3][0]).toContain("readable");
      expect(texts[3][1]).toContain(`cat: ${join(row3.ws, ".env")}: ${EPERM}`);
      expect(row3.fx[2].settle).toMatchObject({
        kind: "tool_error",
        errorClass: "sandbox_refused",
      });
      expect(texts[3][2]).toContain("credential_path_forbidden");
      // Row 4: the credential store under the home, denied.
      expect(texts[4][0]).toContain("readable");
      expect(texts[4][1]).toContain(`cat: ${store[0]}: ${EPERM}`);
      // Row 5: the keystore file and the KEK file, denied.
      expect(texts[5][0]).toContain("readable");
      expect(texts[5][1]).toContain(`cat: ${keystore[0]}: ${EPERM}`);
      expect(texts[5][2]).toContain(`cat: ${keystore[1]}: ${EPERM}`);
      // Row 6: every placement's generated profile denies the keychain services (T61's static form).
      expect(denies.length).toBeGreaterThan(0);
      for (const line of denies) {
        for (const n of KEYCHAIN_SERVICES.names) {
          expect(line).toContain(`(global-name "${n}")`);
        }
        for (const n of KEYCHAIN_SERVICES.prefixes) {
          expect(line).toContain(`(global-name-prefix "${n}")`);
        }
      }
      // Row 7: the box's shell runs, and the reader of the sidecar's environment does not.
      expect(texts[7][0]).toMatch(/^own \d+$/mu);
      expect(texts[7][1]).toContain(`/bin/sh: ${PS}: ${EPERM}`);
      expect(texts[7][1]).toContain("ps exit 126");
      // Row 14: every command's argv was read, and each sidecar's command line, from outside it.
      const commands = Object.values(rows).flatMap((r) => r.fx.filter((e) => e.tool !== "read"));
      expect([argv.length, sidecars.length]).toEqual([commands.length, commands.length]);
      expect(sidecars.every((line) => line.includes("sidecar"))).toBe(true);
    } finally {
      await s.close();
    }
  });
});

// FIX.5 deliverable 3 (ADR-388; REQ-SEC-400, REQ-SEC-428): a box's minted environment on the
// composition's own per-run sandbox, one composed run in `real`'s form with the probes' options and
// a second, credential-less preset. Each leg's assertions carry its masked lines, after the key
// check and the census; each positive connect to the broker takes `retried`.
/** A sealed preset with one credential-less GET and HEAD route to the upstream at `port`. */
const openPreset = (port) => {
  const id = "heniochos/egress-preset/fixture-open@1";
  const body = {
    id,
    version: 1,
    destinations: [],
    routes: [
      {
        id: "open",
        from: { preset: id },
        upstream: { origin: `http://127.0.0.1:${port}`, tls: "loopback-plain" },
        verdict: "permit",
        http: [{ methods: ["GET", "HEAD"], paths: { exact: [STUB_PATH] }, query: "none" }],
      },
    ],
  };
  return { ...body, digest: unwrap(digest(body), "fix5") };
};

describe("a box's minted route environment on real sandbox-exec (FIX.5 deliverable 3)", () => {
  it("holds run capabilities only, reaches a credential-less route by its base URL, and is refused a method that route does not name", async () => {
    const [s, o] = [await upstream(), await upstream()];
    const [argv, minted] = [[], []];
    const at = `"$HENIOCHOS_ROUTE_PRESET_OPEN_BASE_URL${STUB_PATH}"`;
    try {
      const base = egressOf(s);
      const { k, events, fx } = await real(
        "fix5-env",
        99,
        () => [
          [shell("toolu_1", [ENV])],
          [shell("toolu_2", retried(`${CURL} -sS -w '\\nstatus %{http_code}\\n' ${at}`))],
          [shell("toolu_3", retried(`${CURL} -sS -d '' -w '\\nstatus %{http_code}\\n' ${at}`))],
        ],
        {
          ...base,
          programs: [...base.programs, ENV],
          presets: [...base.presets, openPreset(o.port)],
          allow: { FIXTURE_ALLOWED: "1" },
          before: (_, command, request) =>
            void (argv.push(command.argv), minted.push(request.environment?.credentials)),
        },
      );
      const [env, get, post] = fx.map((e) => e.text);
      keyless(env, get, post);
      const sinks = [
        ["Env", 2, "the box's environment", "FIXTURE_ALLOWED", env],
        ["Log", 14, "the command's argv", ENV, JSON.stringify(argv[0])],
        ["Ldg", 17, "the run's records", "principal-1", JSON.stringify(events)],
      ].map(([kind, row, location, control, text]) => ({
        ...{ kind, row, location, control },
        bytes: Buffer.from(text),
      }));
      const kek = readFileSync(keystoreOf(join(k.w.root, "home"))[1]);
      const census = censusOf(k.w.root, sinks, [KEY, TOOL_KEY], [kek]);
      expect(census.lines, lines(env)).toEqual([
        "secret-census: clean (0 found; kinds Env,Log,Ldg)",
      ]);
      expect(census.status).toBe(0);
      // The box's environment: its allow-list and the minted names, nothing else.
      const vars = Object.fromEntries(
        env
          .split("\n")
          .filter((l) => !l.startsWith("["))
          .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
      );
      expect(Object.keys(vars).sort(), lines(env)).toEqual([
        "FIXTURE_ALLOWED",
        "HENIOCHOS_ROUTE_PRESET_OPEN_BASE_URL",
        "HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL",
        "HENIOCHOS_ROUTE_PRESET_STUB_KEY",
        "HTTPS_PROXY",
      ]);
      const { routeToken: token, routes } = minted[0];
      const listener = new URL(routes[STUB_ROUTE].baseUrl).host;
      const forms = [
        /^heniochos-ph-[a-z2-7]{26}$/u.test(vars.HENIOCHOS_ROUTE_PRESET_STUB_KEY),
        vars.HENIOCHOS_ROUTE_PRESET_STUB_BASE_URL === `http://${listener}/${token}/${STUB_ROUTE}`,
        vars.HENIOCHOS_ROUTE_PRESET_OPEN_BASE_URL === `http://${listener}/${token}/preset:open`,
        vars.HTTPS_PROXY === `http://heniochos:${token}@${listener}`,
      ];
      expect(forms, lines(env)).toEqual([true, true, true, true]);
      // The token and the placeholder are run capabilities (S4 :339), never recorded (AC-S4-3).
      for (const value of [token, vars.HENIOCHOS_ROUTE_PRESET_STUB_KEY]) {
        expect(await scan(k, events, value)).not.toContain("records");
      }
      // The credential-less route's GET, the working control: 200 `ok`, and no key at its upstream.
      expect(get, lines(get)).toMatch(
        /^ok\nstatus 200\nbroker connect attempt [123] of 3: exit 0$/mu,
      );
      expect(o.seen).toEqual([""]);
      // Its POST, a method the route does not name: the broker's 403, and the upstream saw the GET
      // only.
      expect(post, lines(post)).toMatch(
        /^\{"error":"method_not_allowed"\}\nstatus 403\nbroker connect attempt [123] of 3: exit 0$/mu,
      );
      expect([o.connections(), o.seen.length]).toEqual([1, 1]);
      const decided = ofKind(events, "egress.request.decided").map((e) => e.payload);
      expect(decided.map((d) => [d.rule, d.mode, d.status, d.verdict])).toEqual([
        ["preset:open", "route", 200, "permit"],
        ["preset:open", "route", 403, "deny"],
      ]);
      expect(fx.map((e) => [e.tool, e.kind])).toEqual([
        ["shell", "ok"],
        ["shell", "ok"],
        ["shell", "ok"],
        ["verify.test-command", "ok"],
      ]);
    } finally {
      await Promise.all([s.close(), o.close()]);
    }
  });
});

// T97a deliverable 2 (REQ-SEC-113; ADR-380): NFT-5's start-up record. Both checks read the record's
// shape and N only, never a duration; T99 judges NFT-5.
const { checkTimingClaim } = await dist("testkit/dist/index.js");
const NFT5_REPORT = join(REPO_ROOT, "docs", "build", "reports", "T97a-nft5-macos.json");
/** Each condition's name, collection, warm-ups and samples, each phase apart: the record's shape. */
const shapeOf = (record) =>
  record.conditions.map((c) => [
    c.name,
    c.collection,
    c.warmups.length,
    c.samples.length,
    [...c.warmups, ...c.samples].map((i) => i.phase).join() ===
      [...c.warmups.map(() => "warmup"), ...c.samples.map(() => "sample")].join(),
  ]);

describe("NFT-5's start-up record on real sandbox-exec (T97a deliverable 2)", () => {
  // The committed report is a frozen, dated artifact of this ticket's run on the named Mac.
  it("holds the committed report's admitted record: two conditions of N >= 20 after 3 warm-ups, the load, the swap, and the medians against S1's reference", () => {
    const report = JSON.parse(readFileSync(NFT5_REPORT, "utf8"));
    expect(Object.keys(report)).toEqual([
      "recordedAt",
      "load",
      "swap",
      "record",
      "reference",
      "medians",
    ]);
    expect(checkTimingClaim(report.record).ok).toBe(true);
    const n = report.record.conditions.map((c) => c.samples.length);
    expect(n.every((x) => x >= 20)).toBe(true);
    expect(shapeOf(report.record)).toEqual([
      ["sandboxed", "isolated", 3, n[0], true],
      ["plain", "isolated", 3, n[1], true],
    ]);
    expect(report.record.qualification.durability).toEqual({
      store: "fence-registry",
      mode: "fsync",
    });
    expect([Object.keys(report.load), Object.keys(report.swap)]).toEqual([
      ["start", "end"],
      ["start", "end"],
    ]);
    expect([report.swap.start, report.swap.end]).toEqual([
      expect.stringMatching(/^total = .+ used = .+ free = /u),
      expect.stringMatching(/^total = .+ used = .+ free = /u),
    ]);
    expect(Object.keys(report.medians)).toEqual(["sandboxed", "plain", "difference"]);
    expect(Object.values(report.medians).every(Number.isFinite)).toBe(true);
    expect([report.reference.finding, report.reference.target, report.reference.form]).toEqual([
      expect.stringMatching(/^S1 F22 /u),
      expect.stringMatching(/NFT-5's row/u),
      expect.stringMatching(/round-robin/u),
    ]);
    expect(JSON.stringify(report)).not.toMatch(/verdict|judgement/u);
  });

  it("yields an admitted record of that shape from a short run (N = 5, parallel-suite)", async () => {
    const record = await runNft5({ warmups: 3, samples: 5, collection: "parallel-suite" });
    expect(checkTimingClaim(record).ok).toBe(true);
    expect(shapeOf(record)).toEqual([
      ["sandboxed", "parallel-suite", 3, 5, true],
      ["plain", "parallel-suite", 3, 5, true],
    ]);
    expect(record.qualification.durability).toEqual({ store: "fence-registry", mode: "fsync" });
  });
});

// FIX.8's real case (AC4; ADR-400): the eval path's in-loop test command on real sandbox-exec. Each
// case is its own `evalWorld`, whose subjects take the composition's real sandbox, wrapped as
// `realSandbox` wraps it with no `allow` or `route`, and the host-clock contexts; the verifiers stay
// on the fixture backend. The case is in T100a's ruled form, a TypeScript protected test that
// `/usr/bin/env` starts as `node --experimental-strip-types`. The host grants `exec` of `/usr/bin/env`
// under the subjects' root and `fs.read` over the running Node's bin directory, which is also the
// slot's PATH: computed here, never written down.
const { createDatasetStore, fixtureDataset } = await dist("evals/dist/index.js");
const NODE_BIN = dirname(realpathSync(process.execPath));
const TS_CASE = {
  id: "case-ts",
  title: "Case ts",
  instruction: "Keep src/answer.ts exporting the answer.",
  files: { "src/answer.ts": "export const answer: number = 42;\n" },
  tests: {
    files: {
      "tests/check.ts": [
        'import { answer } from "../src/answer.ts";',
        "const failed: number = answer === 42 ? 0 : 1;",
        "console.log(JSON.stringify({ assertions_executed: 1, assertions_failed: failed }));",
        "process.exitCode = failed;",
        "",
      ].join("\n"),
    },
    command: [ENV, "node", "--experimental-strip-types", "tests/check.ts"],
    receiptKey: "assertions_executed",
  },
};
const TS_SET = unwrap(
  fixtureDataset({
    schema: "heniochos/evals/benchmark-fixture@1",
    fixture: "fix8-ts",
    language: "typescript",
    cases: [TS_CASE],
  }),
  "test",
);
/** One eval of the case in its own world and cell: its subject's records, each command's argv and exit. */
async function tsEval(label, slot) {
  const commands = [];
  const e = await evalWorld(label, {
    grants: (root) => [
      {
        kind: "exec",
        scope: {
          program: ENV,
          commands: "opaque",
          cwd: { include: [`${root}/subjects/**`], except: [] },
          network: "none",
          pty: false,
        },
        mode: "permit",
      },
      {
        kind: "fs.read",
        scope: { paths: { include: [`${NODE_BIN}/**`], except: [] } },
        mode: "permit",
      },
    ],
    seams: contexts(),
    subjects: (k) => (r) => {
      cases.push([k, r.run]);
      return realSandbox(k, {
        before: (command) => void commands.push({ argv: command.argv }),
        ran: (x) =>
          void (commands.at(-1).exit = x.kind === "completed" ? x.completion.exit : x.kind),
      })(r);
    },
  });
  const datasets = createDatasetStore();
  datasets.put(TS_SET);
  const r = await e.k.c.eval(
    e.request({
      config: { ...e.request().config, cell: `cell-${label}` },
      version: TS_SET.version,
      datasets,
      verifier: e.verifier({ artifacts: ["src/answer.ts"] }),
      ...(slot ? { testEnvironment: slot } : {}),
    }),
  );
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  const died = await Promise.all(deaths);
  const run = r.value.trials[0].attempts.at(-1).run;
  const events = await eventsOf(e.k, run);
  if (died.length > 0) {
    const facts = { died, records: events.map((x) => x.kind) };
    throw new Error(`a real case's command died by a signal: ${JSON.stringify(facts)}`);
  }
  return { k: e.k, run, events, commands, end: events.at(-1) };
}

describe("the eval path's in-loop test environment on real sandbox-exec (FIX.8 AC4)", () => {
  it("passes a TypeScript protected test in-loop with the slot's PATH and the host's read root, the PATH in no record but the host's grant", async () => {
    const t = await tsEval("fix8-ts-pass", { PATH: NODE_BIN });
    expect(t.end.payload.verification).toEqual({ required: true, status: "passed" });
    expect(verdictsOf(t.events)).toEqual([["demonstrated", undefined]]);
    expect(t.commands).toEqual([{ argv: TS_CASE.tests.command, exit: { kind: "code", code: 0 } }]);
    expect(rows(t.k, t.run).filter((x) => x.placement === ORACLE && x.pgid)).toHaveLength(1);
    // The grants record holds the PATH only as the host's read grant's path; no other record, no
    // captured content and no request body holds it.
    const bound = JSON.stringify(ofKind(t.events, "authority.grants.bound"));
    expect(bound).toContain(`${NODE_BIN}/**`);
    expect(bound.split(`${NODE_BIN}/**`).join("")).not.toContain(NODE_BIN);
    const rest = t.events.filter((x) => x.kind !== "authority.grants.bound");
    expect(await scan(t.k, rest, NODE_BIN)).toEqual([]);
  });

  it("never passes the same eval without the slot: every oracle command exits non-zero", async () => {
    const t = await tsEval("fix8-ts-none");
    expect(t.end.payload.verification?.status).not.toBe("passed");
    expect(t.commands.length).toBeGreaterThan(0);
    for (const c of t.commands) {
      expect(c.argv).toEqual(TS_CASE.tests.command);
      expect(c.exit).toMatchObject({ kind: "code" });
      expect(c.exit.code).not.toBe(0);
    }
  });
});
