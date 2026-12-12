// T97c.1 deliverable 1 (REQ-SEC-445; ADR-383, SD-103): the secret-path census of S4 §6's C0 paths on the
// composed build, over `sdk`'s composed test support on the fixture backend. One composed world binds a
// fake credential of each class C0 binds, the model route's `provider-key` and a `service-token` on a
// loopback upstream's route, runs each C0 row's scripted step, and gives every sink it reaches to T97c's
// census command (ADR-382), the secrets on its standard input only: clean, each pass's control found.
// Rows 11 and 13, user content outside custody, run in a residual census of their own, whose finds are
// pinned (ruling 6 for the T97 split). Fake credentials only, made at run time; the network is each
// case's own loopback (the broker's listener and a scripted upstream); every root is the case's own; no
// sandboxed command runs. No title, message or record here holds a canary form or a fingerprint.
import "../../packages/sdk/test/loopback.ts";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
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
  TOOL_KEY,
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
import { localIdentity, runInputs } from "../../packages/sdk/test/live-support.ts";
import { SHELL_DESCRIPTION, kekOf, scanKeys } from "../../packages/sdk/test/scan-support.ts";
import { httpRoute, policy } from "../../packages/egress/test/support.ts";

const dist = (path) => import(join(REPO_ROOT, "packages", path));
const { credentialFingerprint } = await dist("contracts/dist/index.js");
const { compileBindings } = await dist("egress/dist/index.js");
const { referenceCodingDefinition } = await dist("sdk/dist/index.js");

const SCRIPT = join(REPO_ROOT, "tooling", "scan", "secret-census.mjs");
const MISPLACE = "/fixture/bin/t97c1-misplace";
const PRINCIPAL = "principal-1";
const PREVIEW = "t97c1-census-preview";
const shell = (id, argv) => ({ tool: "shell", id, input: { argv } });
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
/** The census's secrets: the bound values and `others` as text, the world's KEK, and the bound values' fingerprints under a key made here. */
function secretsOf(home, bound, others = []) {
  const key = randomBytes(32);
  return {
    text: [...bound, ...others],
    keys: kekOf(home),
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
 * The C0 world: one composition with both C0 classes bound, a `presentation@1`-form export destination
 * (T96c's), and the runs each C0 row's step needs. It answers every sink with its row and control.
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
    env: { [TOOL_KEY_NAME]: TOOL_KEY },
    exports: [destination],
    runs: () => ({ ...runInputs(), identity }),
  });
  install(k.w, KINDS);
  const s = await stub(1);
  const seen = [];
  const recorded = [];
  const programs = {
    // Row 10's reflection, scrubbed, and row 8's placeholder and route token, printed to the context and
    // to standard error; on a resumed run (row 27) the first run's recorded credentials, void.
    [CALLER]: async (_o, request) => {
      const credentials = credentialsOf(request);
      const own = await postVia(credentials);
      // A recorded credential's broker is gone once its run has ended: the connect itself is refused.
      const stale = recorded[0]
        ? await postVia(recorded[0]).catch((e) => ({ status: e.code ?? "refused" }))
        : undefined;
      recorded.push(credentials);
      await k.brokers.at(-1)?.flush();
      const placeholder = Object.values(credentials.routes[STUB_ROUTE].placeholderHeaders)[0];
      const out = `status ${own.status}\n${own.body}\nplaceholder ${placeholder}\n`;
      const old = stale ? `stale status ${stale.status}\n` : "";
      return answered(
        `${out}${old}token ${credentials.routeToken}\n`,
        `placeholder ${placeholder}\n`,
      );
    },
    // Row 9: the placeholder written into the body, refused before forwarding.
    [MISPLACE]: async (_o, request) => {
      const credentials = credentialsOf(request);
      const placeholder = Object.values(credentials.routes[STUB_ROUTE].placeholderHeaders)[0];
      const sent = await postVia(credentials, JSON.stringify({ note: placeholder }));
      await k.brokers.at(-1)?.flush();
      return answered(`status ${sent.status}\n`);
    },
  };
  const options = {
    time,
    host: { programs: [CALLER, MISPLACE], grants: stubGrants(s.port) },
    backend: { brokerHop: true, seen, programs },
    edit: (request, deps) => [
      { ...request, placement: { ...request.placement, presets: [stubPreset(s.port)] } },
      deps,
    ],
  };
  // Run A: rows 8 to 10 and 21, then row 28's approval preview, answered.
  const a = await startAsking(
    k,
    61,
    [
      [shell("toolu_1", [CALLER])],
      [shell("toolu_2", [MISPLACE])],
      [shell("toolu_3", [ASKED, PREVIEW])],
    ],
    options,
  );
  await until(a, suspended);
  const { view } = await answerPending(a);
  const exitA = await a.exit();
  const eventsA = await eventsOf(k, a.run);
  const seenA = seen.length;
  // Run B: row 27, a new run: its command re-bound from the keystore, run A's recorded credentials void.
  const b = await startAsking(k, 62, [[shell("toolu_1", [CALLER])]], options);
  const exitB = await b.exit();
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
  // Row 1: the provider echoes the credential header it received in an error body, captured.
  k.before = async (init) => {
    k.before = undefined;
    const slot = new Headers(init?.headers).get("x-api-key") ?? "";
    const body = { type: "error", error: { type: "authentication_error", message: `key ${slot}` } };
    const failing = exchange(ROUTE_PATH);
    k.script([
      { ...failing, response: { status: 401, headers: {}, chunks: [JSON.stringify(body)] } },
    ]);
  };
  const r1 = await runScripted(k, 65, []);
  // Row 24: a keystore backup export through the composition's keystore port.
  const backup = join(k.w.root, "census.backup");
  const ks = k.c.keystore();
  const exported = ks.ok ? await ks.value.backup.export(backup) : ks.error;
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
  const at = (kind, row, location, control, given) => ({ kind, row, location, control, ...given });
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
    at("Log", 8, "the broker's records", "egress.request.decided", {
      bytes: Buffer.from(JSON.stringify(brokerLog)),
    }),
    at("Exp", 24, "the keystore backup", "no-escrow", { file: backup }),
    at("Exp", 26, "the plaintext export as delivered", "status 200", {
      bytes: Buffer.concat(delivered),
    }),
    // Held: the world's ledger store as a `store` sink (its files, TEXT values and blobs, control
    // PRINCIPAL, blob control SHELL_DESCRIPTION). T97c's scanner stops on its INTEGER columns; the run
    // ledger has the evidence and the smallest fix.
    at("Ldg", 17, "the keystore's file", "no-escrow", { file: join(db, "keys", "keys.db") }),
    at("Ldg", 17, "runs A and B's captured content, read back", "status 200", {
      bytes: Buffer.from(
        [...(await captured(k, eventsA)), ...(await captured(k, eventsB))].join("\n"),
      ),
    }),
    at("Ldg", 1, "the failed call's records and error body", "authentication_error", {
      bytes: await ledgerOf(k, r1.events ?? []),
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
    b: { exit: exitB, events: eventsB },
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

describe("the C0 secret-path census on the composed build (T97c.1 deliverable 1)", () => {
  it("finds no secret value in any C0 sink, each pass's control found, with each C0 class bound and the others refused", async () => {
    const w = await c0World();
    const home = w.k.w.home;
    const census = runCensus(w.k.w.root, w.sinks, secretsOf(home, [KEY, TOOL_KEY]));
    expect(census.lines).toEqual([
      "secret-census: clean (0 found; kinds Ctx,Tool,Env,Log,Exp,Ldg)",
    ]);
    expect(census.status).toBe(0);
    // Key material: the KEK and the bound values, in T94n.6a's three passes, each control found.
    expect(scanKeys(home, [KEY, TOOL_KEY], PRINCIPAL)).toMatchObject({
      found: [],
      vacuous: [],
      missed: [],
    });
    // The classes: both C0 classes bound on the run's broker; OAuth token sets and run capabilities
    // refused at binding, and the process-env weaker mode refused at C0 (row 19).
    const bound = ofKind(w.a.events, "secrets.bindings.bound").map((e) => e.payload);
    expect(bound.length).toBeGreaterThan(0);
    expect(["oauth-token-set", "run-capability"].map((c) => bindingOf(c).error)).toMatchObject([
      { code: "feature_unavailable", path: ["grants", 0, "secret", "class"] },
      { code: "feature_unavailable", path: ["grants", 0, "secret", "class"] },
    ]);
    expect(w.r19.exit?.error).toMatchObject({
      code: "feature_unavailable",
      path: ["grants", 1, "exposure"],
    });
    // Each row's step as it ran.
    expect(w.a.exit.outcome).toMatchObject({ kind: "completed" });
    expect(w.a.reflected).toMatch(/^"status 200\\n\[heniochos:scrubbed\]\\n/u);
    expect(w.a.misplaced).toMatch(/^"status 403\\n/u);
    expect(w.r12.refused).toMatchObject([{ code: "credential_value" }]);
    expect(w.r1.exit?.outcome).toMatchObject({ kind: "failed" });
    expect(w.exported).toMatchObject({ kind: "exported" });
    expect(w.content?.result?.receipt?.result).toMatchObject({ delivery: "plaintext" });
    expect(w.sidecar).not.toMatch(/--(report|heapsnapshot|inspect)/u);
  });
});
