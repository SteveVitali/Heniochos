// T97c.1 deliverable 1 (REQ-SEC-445; ADR-383, SD-103): the secret-path census of S4 §6's C0 paths on the
// composed build, over `sdk`'s composed test support on the fixture backend. One composed world binds the
// two credentials C0's composed path can bind: the model route's key (`provider-key`) and a `secret.use`
// binding on a loopback upstream's route, which stands for `service-token`'s role (both compile as
// `provider-key`; ruling 1 for T97c.1, point 2). It runs each C0 row's scripted step (row 1's in T94m's
// lease world, whose model requests cross the broker) and gives every sink to T97c's census command
// (ADR-382), the secrets on its standard input only: clean, each pass's control found. Rows 11 and 13,
// user content outside custody, run in a residual census of their own, whose finds are pinned (ruling 6
// for the T97 split). Fakes only, made at run time; the network is each case's own loopback (the
// broker's listener, a scripted upstream and provider); every root is the case's own; no sandboxed
// command runs. No title, message or record here holds a canary form or a fingerprint.
import "../../packages/sdk/test/loopback.ts";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "../lib/common.mjs";
import {
  ASKED,
  KINDS,
  answerPending,
  controlledTime,
  startAsking,
  suspended,
  until,
} from "../../packages/sdk/test/approval-support.ts";
import {
  CALLER,
  STUB_ROUTE,
  TOOL_KEY_NAME,
  credentialsOf,
  postVia,
  stub,
  stubGrants,
  stubPreset,
} from "../../packages/sdk/test/broker-support.ts";
import {
  KEY,
  MODEL,
  PLACEMENT,
  ROUTE_PATH,
  SECRET_USE,
  composed,
  eventsOf,
  exchange,
  install,
  ofKind,
  runScripted,
} from "../../packages/sdk/test/composed-support.ts";
import { leaseWorld, startLeased } from "../../packages/sdk/test/lease-support.ts";
import { later, localIdentity, runInputs } from "../../packages/sdk/test/live-support.ts";
import { SHELL_DESCRIPTION, kekOf, scanKeys } from "../../packages/sdk/test/scan-support.ts";
import { httpRoute, policy } from "../../packages/egress/test/support.ts";

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { credentialFingerprint, fakeCredential } = await dist("contracts/dist/index.js");
const { compileBindings } = await dist("egress/dist/index.js");
const { referenceCodingDefinition, resumeComposedRun } = await dist("sdk/dist/index.js");

const SCRIPT = join(REPO_ROOT, "tooling", "scan", "secret-census.mjs");
const MISPLACE = "/fixture/bin/t97c1-misplace";
const RESUMED = "/fixture/bin/t97c1-resumed";
const FETCH = "/fixture/bin/t97c1-fetch";
const NOTE = "/fixture/bin/t97c1-note";
const PRINCIPAL = "principal-1";
const PREVIEW = "t97c1-census-preview";
/**
 * The `service-token` role's value, bound by the loopback route's `secret.use` grant: made at run time in no
 * known format, as a static bearer key of an MCP server may be, so no pattern and no capture-time redactor
 * masks it, and only custody and the broker's scrub keep it from a sink (ADR-383).
 */
const SERVICE = `t97c1-service-token-${randomBytes(16).toString("hex")}`;
const shell = (id, argv) => ({ tool: "shell", id, input: { argv } });
/** A census sink: its kind, the S4 §6 row whose step reaches it, a location, its control, and its read. */
const at = (kind, row, location, control, given) => ({ kind, row, location, control, ...given });
const b64 = (bytes) => Buffer.from(bytes).toString("base64");
const text = (bytes) => new TextDecoder().decode(bytes);
/** A command's completed answer, as the fixture backend gives one (`views-support.ts`' `talk`). */
const answered = (out, err = "") => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([out]).stream(),
  stderr: new Blob([err]).stream(),
});

/** The content `ref` names, read back from the store ("" when unread). */
async function contentText(k, ref) {
  const store = k.c.store();
  const read = store.ok && ref ? await store.value.ledger.reader.content(ref) : undefined;
  return read?.state === "ok" ? text(read.bytes) : "";
}
/** Every content reference in `events`' payloads, read back: the run's captured content. */
async function captured(k, events) {
  const refs = [];
  const walk = (v) =>
    v && typeof v === "object"
      ? v.digestDomain === "keyed-content@1"
        ? refs.push(v)
        : Object.values(v).forEach(walk)
      : undefined;
  walk(events.map((e) => e.payload));
  return Promise.all(refs.map((ref) => contentText(k, ref)));
}
/** Each settled tool result's content reference, by tool and in order. */
const resultsOf = (events) =>
  ofKind(events, "effects.effect.settled").map((s) => s.payload.outcome?.result?.content);
/** A run's records and its captured content, as one sink's bytes. */
const ledgerOf = async (k, events) =>
  Buffer.from([JSON.stringify(events), ...(await captured(k, events))].join("\n"));

/**
 * The census command on `sinks` under `root`: the census file written there, and the secrets on the
 * child's standard input only (ADR-382 decisions 1 and 7). The answer's lines name locations only.
 */
function runCensus(root, sinks, secrets) {
  const file = join(root, "census.json");
  const asJson = (s) => (s.bytes === undefined ? s : { ...s, bytes: b64(s.bytes) });
  writeFileSync(file, JSON.stringify({ version: 1, sinks: sinks.map(asJson) }));
  const input = JSON.stringify({
    canaries: { text: secrets.text, keys: secrets.keys.map(b64) },
    registered: { key: b64(secrets.key), fingerprints: secrets.fingerprints },
  });
  const run = spawnSync(process.execPath, [SCRIPT, "--census", file], {
    cwd: root,
    env: { HOME: root },
    input,
  });
  return { status: run.status, lines: String(run.stdout).split("\n").filter(Boolean) };
}
/**
 * The census's secrets: the bound values and `others` as text, each world's KEK, and the bound values'
 * fingerprints under a key made here (the run's own key stays in custody).
 */
function secretsOf(homes, bound, others = []) {
  const key = randomBytes(32);
  return {
    text: [...bound, ...others],
    keys: homes.flatMap((home) => kekOf(home)),
    key,
    fingerprints: bound.map((value) => credentialFingerprint(key, value).value),
  };
}
/** The sidecar's command line, read from outside it by `/bin/ps` at its fixed path. */
const commandLine = (pid) =>
  execFileSync("/bin/ps", ["-o", "command=", "-p", String(pid)], {
    encoding: "utf8",
    env: { LC_ALL: "C" },
  });

/**
 * A loopback model provider on an address literal, which the model route reaches through the broker
 * (`lease-support.ts`' `modelStub` form): each request's body and credential slot kept in memory, and each
 * answered by the next of `queue`: a turn's blocks, or `ECHO`, a 401 whose error body quotes the slot.
 */
const ECHO = "echo";
async function provider() {
  const self = { bodies: [], slots: [], queue: [] };
  const server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      self.bodies.push(Buffer.concat(chunks));
      const slot = String(req.headers["x-api-key"] ?? "");
      self.slots.push(slot);
      const next = self.queue.shift();
      if (next === ECHO) {
        const error = { type: "authentication_error", message: `invalid key ${slot}` };
        res.writeHead(401, { "content-type": "application/json" });
        res.end(JSON.stringify({ type: "error", error }));
        return;
      }
      const { response } = exchange(ROUTE_PATH, next);
      res.writeHead(response.status, response.headers).end(response.chunks.join(""));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))));
  return Object.assign(self, { port: server.address().port });
}

/**
 * The C0 world: one composition with both credentials bound, a `presentation@1`-form export destination
 * (T96c's), and the runs each C0 row's step needs, with row 1's lease world. It answers every sink with
 * its row and control.
 */
async function c0World() {
  const time = controlledTime();
  const identity = localIdentity();
  const delivered = [];
  const destination = {
    id: "t97c1-export",
    deliver: async (chunk) => void delivered.push(new Uint8Array(chunk)),
    erase: async () => ({ outcome: "verified_deleted" }),
  };
  const k = await composed("t97c1-census", {
    clock: time.clock,
    env: { [TOOL_KEY_NAME]: SERVICE },
    exports: [destination],
    runs: () => ({ ...runInputs(), identity }),
  });
  install(k.w, KINDS);
  const s = await stub(1);
  const seen = [];
  const placeholderOf = (credentials) =>
    Object.values(credentials.routes[STUB_ROUTE].placeholderHeaders)[0];
  const recorded = [];
  const programs = {
    // Row 10's reflection, scrubbed, and row 8's placeholder and route token, printed to the context and
    // to standard error.
    [CALLER]: async (_o, request) => {
      const credentials = credentialsOf(request);
      const own = await postVia(credentials);
      await k.brokers.at(-1)?.flush();
      const placeholder = placeholderOf(credentials);
      const out = `status ${own.status}\n${own.body}\nplaceholder ${placeholder}\n`;
      return answered(`${out}token ${credentials.routeToken}\n`, `placeholder ${placeholder}\n`);
    },
    // Row 9: the placeholder written into the body, refused before forwarding.
    [MISPLACE]: async (_o, request) => {
      const credentials = credentialsOf(request);
      const sent = await postVia(credentials, JSON.stringify({ note: placeholderOf(credentials) }));
      await k.brokers.at(-1)?.flush();
      return answered(`status ${sent.status}\n`);
    },
    // Row 27: after the resume, the credentials recorded before the stop, sent to the restarted broker.
    [RESUMED]: async (_o, request) => {
      const credentials = credentialsOf(request);
      const own = await postVia(credentials);
      const [before] = recorded;
      recorded.push(credentials);
      if (!before) {
        return answered(`status ${own.status}\n`);
      }
      const now = new URL(credentials.routes[STUB_ROUTE].baseUrl).origin;
      const old = before.routes[STUB_ROUTE];
      const base = `${now}${new URL(old.baseUrl).pathname}`;
      const stale = await postVia({
        ...before,
        routes: { [STUB_ROUTE]: { ...old, baseUrl: base } },
      });
      await k.brokers.at(-1)?.flush();
      const out = `status ${own.status}\nstale status ${stale.status}\n`;
      return answered(`${out}placeholder ${placeholderOf(credentials)}\n`);
    },
  };
  const options = {
    time,
    host: { programs: [CALLER, MISPLACE, RESUMED], grants: stubGrants(s.port) },
    backend: { brokerHop: true, seen, programs },
    edit: (request, deps) => [
      { ...request, placement: { ...request.placement, presets: [stubPreset(s.port)] } },
      deps,
    ],
  };
  // Row 1, in T94m's lease world (`lease-support.ts`): the C0 world's model route replays and never sends
  // the bound key, so here the model request crosses the broker, which injects the key at the loopback
  // provider's slot under the test-only `modelPolicy` (ADR-328). The provider quotes the slot in a 401.
  const lw = await leaseWorld("t97c1-row-1");
  const m = await provider();
  m.queue.push(ECHO);
  const one = await startLeased(lw, 65, m);
  const r1 = { k: lw.k, exit: await one.exit(), events: await eventsOf(lw.k, one.run), m };
  // Run A: rows 8 to 10 and 21, then row 28's approval preview, answered.
  const turnsA = [[CALLER], [MISPLACE], [ASKED, PREVIEW]].map((argv, i) => [
    shell(`toolu_${String(i + 1)}`, argv),
  ]);
  const a = await startAsking(k, 61, turnsA, options);
  await until(a, suspended);
  const { view } = await answerPending(a);
  const exitA = await a.exit();
  const eventsA = await eventsOf(k, a.run);
  const seenA = seen.length;
  // Row 26: a plaintext export of run A's tool results through the destination.
  const session = identity.openAuthSession();
  const engine = k.c.engine();
  const client = engine.ok && session.ok ? engine.value.connect(session.value) : undefined;
  const selection = resultsOf(eventsA).filter(Boolean);
  const content = await client?.value.call({
    jsonrpc: "2.0",
    id: 1,
    method: "content/export",
    params: { operationId: "op-t97c1-1", selection, destination: destination.id, plaintext: true },
  });
  // Run B: row 27. It places its command, is stopped `evicted` at its next model request, and is resumed
  // by `resumeComposedRun` over the same store (T94n.1's form, `composed-mcp-reconnect.test.ts`): the
  // restarted broker re-binds from the run's state and the keystore, and the credentials recorded before
  // the stop are void on it.
  const held = {};
  let requests = 0;
  k.before = async () => {
    if ((requests += 1) === 2) {
      k.before = undefined;
      held.b?.started.run.handle.stop("evicted");
    }
  };
  const b = await startAsking(k, 62, [[shell("toolu_1", [RESUMED])], []], options);
  held.b = b;
  const evicted = await b.exit();
  k.script([exchange(ROUTE_PATH, [shell("toolu_2", [RESUMED])]), exchange(ROUTE_PATH)]);
  const resumed = await resumeComposedRun(b.request, b.deps);
  const exitB = resumed.ok ? await resumed.value.handle.exit : resumed.error;
  const eventsB = await eventsOf(k, b.run);
  // Row 12: a definition whose knob holds the bound value, refused at compile.
  const base = referenceCodingDefinition({ model: MODEL });
  const leaky = {
    ...base,
    plan: {
      ...base.plan,
      components: base.plan.components.map((c) =>
        c.name === "control" ? { ...c, config: { ...c.config, note: KEY } } : c,
      ),
    },
  };
  const r12 = await runScripted(k, 63, [], { definition: leaky });
  // Row 19: the process-env weaker mode, refused at C0 (REQ-SEC-412).
  const env = SECRET_USE(`127.0.0.1:${String(s.port)}`, TOOL_KEY_NAME);
  const r19 = await runScripted(k, 64, [], {
    host: { grants: [{ ...env, scope: { ...env.scope, exposure: "process-env" } }] },
  });
  // Row 24: a keystore backup export through the composition's keystore port.
  const backup = join(k.w.root, "census.backup");
  const ks = k.c.keystore();
  const exported = ks.ok ? await ks.value.backup.export(backup) : ks.error;
  const sidecar = commandLine(k.brokers.at(-1)?.pid);
  // Every sink, by its kind, the S4 §6 row whose step reaches it, a location, and its positive control.
  const [reflected, misplaced] = await Promise.all(
    resultsOf(eventsA)
      .slice(0, 2)
      .map((ref) => contentText(k, ref)),
  );
  const environments = (from, to) =>
    Buffer.from(JSON.stringify(seen.slice(from, to).map((x) => x.request.environment)));
  const brokerLog = [...eventsA, ...eventsB].filter((e) => /^(egress|secrets)\./u.test(e.kind));
  // Each command's captured standard error, from its result's `[stderr]` part (`tools`' shell.ts:131).
  const results = [...resultsOf(eventsA), ...resultsOf(eventsB)].filter(Boolean);
  const stderr = (await Promise.all(results.map((ref) => contentText(k, ref))))
    .filter((t) => t.includes("[stderr]"))
    .map((t) => t.slice(t.indexOf("[stderr]")));
  const db = join(k.w.home, ".heniochos");
  const sinks = [
    at("Ctx", 21, "the model's received requests", SHELL_DESCRIPTION, {
      bytes: Buffer.from(k.bodies.map(text).join("\n")),
    }),
    at("Ctx", 8, "the model requests' headers", "content-type", {
      bytes: Buffer.from(JSON.stringify(k.heads)),
    }),
    at("Ctx", 28, "the approval view and its preview", PREVIEW, {
      bytes: Buffer.from(`${JSON.stringify(view)}\n${await contentText(k, view.preview.ref)}`),
    }),
    at("Ctx", 12, "the refused start's issues", "credential_value", {
      bytes: Buffer.from(JSON.stringify(r12.refused)),
    }),
    at("Tool", 10, "the reflecting call's result", "status 200", { bytes: Buffer.from(reflected) }),
    at("Tool", 9, "the misplaced placeholder's result", "status 403", {
      bytes: Buffer.from(misplaced),
    }),
    at("Env", 2, "run A's command environments", PLACEMENT, { bytes: environments(0, seenA) }),
    at("Env", 27, "run B's command environment", PLACEMENT, { bytes: environments(seenA) }),
    at("Env", 19, "the process-env start's answer", "feature_unavailable", {
      bytes: Buffer.from(JSON.stringify(r19.exit)),
    }),
    at("Log", 14, "each command's argv", CALLER, {
      bytes: Buffer.from(JSON.stringify(seen.map((x) => x.command.argv))),
    }),
    at("Log", 15, "the sidecar's command line", "sidecar", { bytes: Buffer.from(sidecar) }),
    at("Log", 8, "the commands' captured standard error", "placeholder", {
      bytes: Buffer.from(stderr.join("\n")),
    }),
    at("Log", 8, "the broker's records", "egress.request.decided", {
      bytes: Buffer.from(JSON.stringify(brokerLog)),
    }),
    at("Exp", 24, "the keystore backup", "no-escrow", { file: backup }),
    at("Exp", 26, "the plaintext export as delivered", "status 200", {
      bytes: Buffer.concat(delivered),
    }),
    at("Ldg", 17, "the world's ledger store", PRINCIPAL, {
      store: join(db, "data", "ledger.db"),
      blob: SHELL_DESCRIPTION,
    }),
    at("Ldg", 17, "the keystore's file", "no-escrow", { file: join(db, "keys", "keys.db") }),
    at("Ldg", 17, "runs A and B's captured content, read back", "status 200", {
      bytes: Buffer.from(
        [...(await captured(k, eventsA)), ...(await captured(k, eventsB))].join("\n"),
      ),
    }),
    at("Ctx", 1, "the provider's received requests", SHELL_DESCRIPTION, {
      bytes: Buffer.from(r1.m.bodies.map(text).join("\n")),
    }),
    at("Ldg", 1, "the failed call's records and error body", "authentication_error", {
      bytes: await ledgerOf(r1.k, r1.events),
    }),
    at("Ldg", 1, "the lease world's ledger store", PRINCIPAL, {
      store: join(r1.k.w.home, ".heniochos", "data", "ledger.db"),
      blob: SHELL_DESCRIPTION,
    }),
    at("Ldg", 27, "run B's records and content", "stale status", {
      bytes: await ledgerOf(k, eventsB),
    }),
  ];
  return {
    k,
    s,
    sinks,
    a: { exit: exitA, events: eventsA, view, reflected, misplaced },
    b: {
      evicted,
      exit: exitB,
      events: eventsB,
      resumed: await contentText(k, resultsOf(eventsB)[1]),
    },
    r12,
    r19,
    r1,
    exported,
    content,
    sidecar,
  };
}

/** The binder's answer for a grant of `secretClass` over a credentialed route (`compileBindings`, egress). */
const bindingOf = (secretClass) =>
  compileBindings(
    [
      {
        id: "grant-1",
        secret: { name: "FIXTURE_CENSUS_SECRET", class: secretClass },
        destination: ["api.example.com:443"],
        exposure: "header",
      },
    ],
    policy({
      placement: "pl-1",
      routes: [httpRoute("svc", "https://api.example.com", { credential: { slot: "x-api-key" } })],
    }),
  );

/**
 * The residual world (rows 11 and 13; ruling 6 for the T97 split): user content outside custody. Per row,
 * a known-format value (a fake of a pattern no binding uses, bound to nothing) and an unknown-format
 * value matching no pattern, both made at run time. Row 11: a permitted call to a loopback upstream
 * returns both in its result. Row 13: the principal's input and a tool argument hold both.
 */
async function residualWorld() {
  const time = controlledTime();
  const values = {
    k11: fakeCredential("github-token", 11),
    u11: `t97c1 row eleven residual ${randomBytes(8).toString("hex")}`,
    k13: fakeCredential("slack-token", 13),
    u13: `t97c1 row thirteen residual ${randomBytes(8).toString("hex")}`,
  };
  const k = await composed("t97c1-residual", {
    clock: time.clock,
    env: { [TOOL_KEY_NAME]: SERVICE },
  });
  install(k.w, KINDS);
  const server = createServer((req, res) =>
    req.resume().on("end", () => res.writeHead(200).end(`${values.k11}\n${values.u11}\n`)),
  );
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))));
  const port = server.address().port;
  const programs = {
    [FETCH]: async (_o, request) => {
      const got = await postVia(credentialsOf(request));
      await k.brokers.at(-1)?.flush();
      return answered(`status ${got.status}\n${got.body}`);
    },
    [NOTE]: async () => answered("noted\n"),
  };
  const common = { time, backend: { brokerHop: true, programs } };
  const runs = [];
  const done = async (row, r) => {
    const exit = await r.exit();
    runs.push({ row, exit, events: await eventsOf(k, r.run), sent: k.bodies.length });
  };
  await done(
    11,
    await startAsking(k, 71, [[shell("toolu_1", [FETCH])]], {
      ...common,
      host: { programs: [FETCH], grants: stubGrants(port) },
      edit: (request, deps) => [
        { ...request, placement: { ...request.placement, presets: [stubPreset(port)] } },
        deps,
      ],
    }),
  );
  const task = `Keep these for later: ${values.k13} ${values.u13}`;
  await done(
    13,
    await startAsking(k, 72, [[shell("toolu_1", [NOTE, values.k13, values.u13])]], {
      ...common,
      host: { programs: [NOTE] },
      edit: (request, deps) => [
        { ...request, spec: { ...request.spec, task: { parts: [{ kind: "text", text: task }] } } },
        deps,
      ],
    }),
  );
  const [e11, e13] = runs.map((r) => r.events);
  const bodies = (from, to) => Buffer.from(k.bodies.slice(from, to).map(text).join("\n"));
  const sinks = [
    at("Tool", 11, "the upstream call's result", "status 200", {
      bytes: Buffer.from(await contentText(k, resultsOf(e11)[0])),
    }),
    at("Ctx", 11, "the model's received requests", SHELL_DESCRIPTION, {
      bytes: bodies(0, runs[0].sent),
    }),
    at("Ldg", 11, "the run's records and content", PRINCIPAL, { bytes: await ledgerOf(k, e11) }),
    at("Ctx", 13, "the model's received requests", SHELL_DESCRIPTION, {
      bytes: bodies(runs[0].sent),
    }),
    at("Ldg", 13, "the run's records and content", PRINCIPAL, { bytes: await ledgerOf(k, e13) }),
  ];
  return { k, values, runs, sinks };
}

describe("the C0 secret-path census on the composed build (T97c.1 deliverable 1)", () => {
  it("finds no secret value in any C0 sink, each pass's control found, with each C0 class bound and the others refused", async () => {
    const w = await c0World();
    const homes = [w.k.w.home, w.r1.k.w.home];
    const secrets = secretsOf(homes, [KEY, SERVICE]);
    const census = runCensus(w.k.w.root, w.sinks, secrets);
    expect(census.lines).toEqual([
      "secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)",
    ]);
    expect(census.status).toBe(0);
    // Key material: each world's KEK and both bound values, in T94n.6a's three passes, each control found.
    for (const home of homes) {
      expect(scanKeys(home, [KEY, SERVICE], PRINCIPAL)).toMatchObject({
        found: [],
        vacuous: [],
        missed: [],
      });
    }
    // The classes: the model route's key and the loopback route's `secret.use` binding, which stands for
    // `service-token`'s role, both bound; both compile as `provider-key` on the composed path (ADR-305).
    // OAuth token sets and run capabilities are refused at binding; process-env at C0 (row 19).
    const bound = ofKind(w.a.events, "secrets.bindings.bound").map((e) => e.payload);
    expect(JSON.stringify(bound)).toContain(TOOL_KEY_NAME);
    expect(["oauth-token-set", "run-capability"].map((c) => bindingOf(c).error)).toMatchObject([
      { code: "feature_unavailable", path: ["grants", 0, "secret", "class"] },
      { code: "feature_unavailable", path: ["grants", 0, "secret", "class"] },
    ]);
    expect(w.r19.exit?.error).toMatchObject({
      code: "feature_unavailable",
      path: ["grants", 1, "exposure"],
    });
    // Row 1 counts only when the provider's slot held the bound value: compared in memory, never printed.
    expect(w.r1.m.slots.length).toBe(1);
    expect(w.r1.m.slots.every((slot) => slot === KEY)).toBe(true);
    expect(w.r1.exit.outcome).toMatchObject({ kind: "failed", reason: "budget_unpriced" });
    expect(ofKind(w.r1.events, "model.call.failed")).toHaveLength(1);
    // Each other row's step as it ran.
    expect(w.a.exit.outcome).toMatchObject({ kind: "completed" });
    expect(w.a.reflected).toMatch(/^"status 200\\n\[heniochos:scrubbed\]\\n/u);
    expect(w.a.misplaced).toMatch(/^"status 403\\n/u);
    expect(w.b.evicted).toMatchObject({ kind: "suspended", stop: "evicted" });
    expect(w.b.exit.outcome).toMatchObject({ kind: "completed" });
    expect(ofKind(w.b.events, "ledger.run.resumed")).toHaveLength(1);
    expect(w.b.resumed).toMatch(/^"status 200\\nstale status 407\\n/u);
    expect(w.r12.refused).toMatchObject([{ code: "credential_value" }]);
    expect(w.exported).toMatchObject({ kind: "exported" });
    expect(w.content?.result?.receipt?.result).toMatchObject({ delivery: "plaintext" });
    expect(w.sidecar).not.toMatch(/--(report|heapsnapshot|inspect)/u);
  });
});

describe("the residual census of rows 11 and 13 (T97c.1 deliverable 1; ruling 6 for the T97 split)", () => {
  it("reads findings, each pass's control found: the exact finds pinned by sink, row, pass and value, none of a bound value", async () => {
    const w = await residualWorld();
    const names = ["KEY", "SERVICE", "k11", "u11", "k13", "u13"];
    const secrets = secretsOf(
      [w.k.w.home],
      [KEY, SERVICE],
      names.slice(2).map((n) => w.values[n]),
    );
    const census = runCensus(w.k.w.root, w.sinks, secrets);
    // Each find, its offset dropped and its canary named: `<kind> <row> <location>: <pass>`.
    const finds = census.lines
      .filter((line) => line.startsWith("found "))
      .map((line) =>
        line
          .replace(/^found (\w+) row (\d+) /u, "$1 $2 ")
          .replace(/ \S+$/u, "")
          .replace(/canary text#(\d) utf8/u, (_, i) => `canary ${names[Number(i)]}`),
      );
    expect([census.status, census.lines.at(-1)]).toEqual([
      1,
      expect.stringMatching(/^secret-census: findings/u),
    ]);
    expect(census.lines.filter((line) => /^(vacuous|missed|setup) /u.test(line))).toEqual([]);
    // The unknown-format values survive every C0 control: S4 §6's residual for both rows (unknown formats;
    // for row 13, what the provider has already received). No known-format value and no bound value is
    // found: the capture-time redactor masked each known-format value before any sink read here.
    expect([...new Set(finds)].sort()).toEqual([
      "Ctx 11 the model's received requests: canary u11",
      "Ctx 13 the model's received requests: canary u13",
      "Ldg 11 the run's records and content: canary u11",
      "Ldg 13 the run's records and content: canary u13",
      "Tool 11 the upstream call's result: canary u11",
    ]);
    // Each step ran, and each known-format value reached its sink masked.
    expect(w.runs.map((r) => r.exit.outcome?.kind)).toEqual(["completed", "completed"]);
    const sinkOf = (kind, row) => w.sinks.find((x) => x.kind === kind && x.row === row).bytes;
    expect(text(sinkOf("Tool", 11))).toContain("[REDACTED:github-token]");
    expect(text(sinkOf("Ctx", 13))).toContain("[REDACTED:slack-token]");
  });
});
