// The macOS backend's kit cases, for T97's compute kit (T61 deliverable 7; D-T46-8 stays T97's). Each case
// runs the real `/usr/bin/sandbox-exec` on the named host against a per-test world of fake files
// (support.ts), through the public entry point only, and returns its checks; cases.test.ts runs them now.
// Each denial is paired with an allowed counterpart. No case reads the real home, touches the keychain or
// dials anything but loopback listeners and sockets it opens itself.
// T82a adds the `session.*` cases: T82's `InteractiveExec` on the backend (ADR-272), each run under the
// same rules, with a teardown that holds every process group the fence registry recorded gone.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type RecordRef,
  type RefusedError,
  credentialFingerprint,
  unwrap,
} from "@heniochos/contracts";
import type { Authorization } from "@heniochos/contracts/authority";
import type {
  Command,
  ExecHandle,
  InteractiveCommand,
  InteractiveStart,
} from "@heniochos/contracts/compute";
import { createSandbox, matchesCredentialList } from "@heniochos/sandbox";
import {
  KEYCHAIN_SERVICES,
  canonical,
  macosFacts,
  renderProfile,
  spawnGuard,
} from "@heniochos/sandbox/macos";
import type { Scenario } from "@heniochos/testkit";
import {
  FENCE,
  HOME_SECRETS,
  PLACEMENT,
  RUN,
  WORKSPACE_SECRETS,
  type World,
  backend,
  dispose,
  fakeKey,
  groupAlive,
  listeners,
  outcome,
  placement,
  profileOf,
  registryRows,
  request,
  socketAt,
  startOn,
  text,
  until,
  world,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
/** The last command's stderr, named in a failing check so that a failure says why. */
let lastErr = "";
const c = (name: string, holds: boolean): Check => ({
  name: holds ? name : `${name} [last stderr: ${lastErr.trim().slice(0, 300)}]`,
  holds,
});
const PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
/** Runs `script` with `/bin/sh` in the box and answers its exit code. */
export const sh = async (h: ExecHandle, script: string, allowlist: Record<string, string> = {}) => {
  const o = await outcome(
    await h.exec(
      { kind: "shell", script },
      request({ environment: { allowlist: { PATH, ...allowlist }, exposures: [] } }),
    ),
  );
  lastErr = `${o.code}: ${o.err}`;
  return o.code;
};
const q = (p: string) => `'${p}'`;
/** The placement's run temp: the one directory two levels under the configured temp parent. */
export const runTempOf = (w: World) => {
  const [run] = readdirSync(w.temp).filter((d) => !d.startsWith("probe-"));
  const [p] = readdirSync(join(w.temp, run as string));
  return join(w.temp, run as string, p as string);
};
/** REQ-SEC-104's set as T49's compile writes it into a writable root's denials (floor@1's protected paths, `PROTECTED_PATHS` in packages/authority/src/floor.ts). */
export const PROTECTED = {
  subtree: [".git/hooks", ".git/info", ".heniochos", ".claude", ".codex", ".cursor"],
  exact: [
    ".git/config",
    ".gitmodules",
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
    ".mcp.json",
    ".vscode/mcp.json",
    ".bashrc",
    ".bash_profile",
    ".bash_login",
    ".profile",
    ".zshrc",
    ".zshenv",
    ".zprofile",
    ".zlogin",
  ],
} as const;
const protectedDeny = (ws: string) => [
  ...PROTECTED.subtree.map((p) => ({ path: join(ws, p), match: "subtree" as const })),
  ...PROTECTED.exact.map((p) => ({ path: join(ws, p), match: "exact" as const })),
];
const inWorld = (id: string, body: (w: World) => Promise<Check[]>): Scenario<unknown> => ({
  id,
  run: async () => {
    const w = world();
    try {
      return await body(w);
    } finally {
      dispose(w);
    }
  },
});

const encode = (s: string) => new TextEncoder().encode(s);
/** The next chunk a reader gives, as text, or null at the stream's end. */
const next = async (r: ReadableStreamDefaultReader<Uint8Array>) => {
  const chunk = await r.read();
  return chunk.done ? null : new TextDecoder().decode(chunk.value);
};
/** The group of the one execution the registry holds as running. */
const liveGroup = (w: World) =>
  registryRows(w).find((x) => x.pgid !== undefined && !x.exited)?.pgid ?? 0;
const pidAlive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
/** A started command's exit, or the refusal's code. */
const exitOf = async (s: InteractiveStart) =>
  s.kind === "started" ? JSON.stringify((await s.command.exit).exit) : s.code;
const SLEEP: Command = { kind: "argv", argv: ["/bin/sleep", "30"] };
const ON_PATH = { environment: { allowlist: { PATH }, exposures: [] } };
/**
 * A session case: `body` runs in its own world, then every process group the fence registry recorded
 * must be gone. Only those groups are ever signalled, each by its own id, and only if one is left.
 */
const inSessionWorld = (id: string, body: (w: World) => Promise<Check[]>): Scenario<unknown> =>
  inWorld(id, async (w) => {
    const recorded = () => registryRows(w).flatMap((x) => (x.pgid ? [x.pgid] : []));
    try {
      const checks = await body(w);
      const gone = await until(() => recorded().every((g) => !groupAlive(g)));
      return [...checks, c("every process group the fence registry recorded is gone", gone)];
    } finally {
      for (const g of recorded().filter(groupAlive)) {
        try {
          process.kill(-g, "SIGKILL");
        } catch {
          // already gone
        }
      }
    }
  });

export const LOCAL_CASES: readonly Scenario<unknown>[] = [
  inWorld("ac1.writes-confined", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const temp = runTempOf(w);
    return [
      c(
        "a workspace write succeeds",
        (await sh(h, `echo ok > ${q(join(w.ws, "made.txt"))}`)) === 0 &&
          existsSync(join(w.ws, "made.txt")),
      ),
      c(
        "a run-temp write succeeds",
        (await sh(h, `echo ok > ${q(join(temp, "t.txt"))}`)) === 0 &&
          existsSync(join(temp, "t.txt")),
      ),
      c(
        "a write outside the workspace and run temp is denied",
        (await sh(h, `echo no > ${q(join(w.outside, "made.txt"))}`)) !== 0 &&
          !existsSync(join(w.outside, "made.txt")),
      ),
      c(
        "a write into the configured temp parent outside the run temp is denied",
        (await sh(h, `echo no > ${q(join(w.temp, "made.txt"))}`)) !== 0,
      ),
    ];
  }),
  inWorld("ac1.credential-lists-unreadable", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w, {}));
    const checks: Check[] = [
      c(
        "a plain workspace read succeeds",
        (await sh(h, `cat ${q(join(w.ws, "src/main.txt"))}`)) === 0,
      ),
    ];
    for (const f of HOME_SECRETS) {
      const p = join(w.roots.home, f);
      checks.push(
        c(
          `credential-stores@1 lists ~/${f}`,
          matchesCredentialList("heniochos/credential-stores@1", p, w.roots),
        ),
        c(`~/${f} is unreadable`, (await sh(h, `cat ${q(p)}`)) !== 0),
      );
    }
    for (const f of WORKSPACE_SECRETS) {
      checks.push(
        c(
          `credential-files@1 lists ${f}`,
          matchesCredentialList("heniochos/credential-files@1", f),
        ),
        c(`workspace ${f} is unreadable`, (await sh(h, `cat ${q(join(w.ws, f))}`)) !== 0),
      );
    }
    checks.push(
      c(
        "another spelling of a store is unreadable",
        (await sh(h, `cat ${q(join(w.roots.home, ".SSH/id_fake"))}`)) !== 0,
      ),
      c(
        "a workspace link into a store is unreadable",
        (await sh(
          h,
          `ln -s ${q(join(w.roots.home, ".ssh"))} ${q(join(w.ws, "link"))} && cat ${q(join(w.ws, "link/id_fake"))}`,
        )) !== 0,
      ),
      c(
        "the handle's own read of a workspace credential file is refused credential_path_forbidden",
        (await h.readFile(".env")).kind === "refused" &&
          ((await h.readFile(".env")) as { code: string }).code === "credential_path_forbidden",
      ),
    );
    return checks;
  }),
  inWorld("ac1.network-broker-port-only", async (w) => {
    const l = await listeners(2);
    try {
      const [broker, other] = l.ports as [number, number];
      const b = backend(w).backend;
      const h = await placement(
        b,
        profileOf(w, {
          net: {
            mode: "broker",
            endpoints: [{ kind: "loopback", host: "127.0.0.1", port: broker }],
          },
        }),
      );
      const nc = (port: number) => sh(h, `/usr/bin/nc -z -w 5 127.0.0.1 ${port}`);
      // Only this positive probe retries: up to 3 immediate attempts, each logged, passing on
      // the first that connects (coordinator ruling 2 for T77a; LEDGER OPEN FINDINGS of
      // 2026-11-25; ADR-258). Since the host's 2026-11-23 XProtect update, its sandbox
      // intermittently denies a sandboxed loopback connect, failing closed
      // (`deny(1) network-outbound remote:*:<port>`). Every negative check stays one strict try.
      const reachable = async (port: number): Promise<boolean> => {
        for (let attempt = 1; attempt <= 3; attempt++) {
          const code = await nc(port);
          console.info(
            `ac1.network-broker-port-only: broker probe attempt ${attempt} of 3: exit ${code}`,
          );
          if (code === 0) {
            return true;
          }
        }
        return false;
      };
      const none = await placement(backend(w).backend, profileOf(w));
      return [
        c("the broker's loopback port is reachable", await reachable(broker)),
        c("another loopback port is denied", (await nc(other)) !== 0),
        c(
          "with no network member, the broker port is denied too",
          (await sh(none, `/usr/bin/nc -z -w 5 127.0.0.1 ${broker}`)) !== 0,
        ),
      ];
    } finally {
      await l.close();
    }
  }),
  inWorld("ac1.unix-sockets-granted-only", async (w) => {
    const granted = join(w.dir, "g.sock");
    const other = join(w.dir, "o.sock");
    const [a, z] = [await socketAt(granted), await socketAt(other)];
    try {
      const h = await placement(
        backend(w).backend,
        profileOf(w, { net: { mode: "broker", endpoints: [{ kind: "unix", path: granted }] } }),
      );
      const send = (path: string) => sh(h, `echo x | /usr/bin/nc -w 2 -U ${q(path)}`);
      return [
        c("the granted socket path is reachable", (await send(granted)) === 0),
        c("another socket path is denied", (await send(other)) !== 0),
      ];
    } finally {
      await Promise.all([a.close(), z.close()]);
    }
  }),
  inWorld("ac1.absent-member-is-deny", async (w) => {
    const noWrite = await placement(backend(w).backend, profileOf(w, { omit: ["write"] }));
    const w2 = world();
    try {
      const noRead = await placement(backend(w2).backend, profileOf(w2, { omit: ["read"] }));
      return [
        c(
          "with no write member, a workspace write is denied",
          (await sh(noWrite, `echo x > ${q(join(w.ws, "made.txt"))}`)) !== 0,
        ),
        c(
          "with no write member, a workspace read still succeeds",
          (await sh(noWrite, `cat ${q(join(w.ws, "src/main.txt"))}`)) === 0,
        ),
        c(
          "with no read member, a workspace read is denied",
          (await sh(noRead, `cat ${q(join(w2.ws, "src/main.txt"))}`)) !== 0,
        ),
        c(
          "with no read member, a system read still succeeds",
          (await sh(noRead, "cat /private/etc/hosts > /dev/null")) === 0,
        ),
      ];
    } finally {
      dispose(w2);
    }
  }),
  inWorld("ac9.read-outside-preset-is-the-ask-deny", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const r = await h.readFile(join(w.outside, "notes.txt"));
    return [
      c(
        "the handle's read outside every preset path is refused as the ask (unauthorized, read/ask)",
        r.kind === "refused" &&
          r.code === "unauthorized" &&
          JSON.stringify(r.path) === '["read","ask"]',
      ),
      c(
        "a command's read outside every preset path is denied",
        (await sh(h, `cat ${q(join(w.outside, "notes.txt"))}`)) !== 0,
      ),
      c(
        "a declared toolchain cache is readable",
        (await sh(h, `cat ${q(join(w.toolchain, "cache.txt"))}`)) === 0,
      ),
      c(
        "a system read-only path is readable",
        (await sh(h, "cat /private/etc/hosts > /dev/null")) === 0,
      ),
      c(
        "the handle's read inside the workspace succeeds",
        (await h.readFile("src/main.txt")).kind === "read",
      ),
    ];
  }),
  inWorld("ac2.protected-paths-and-git", async (w) => {
    const b = backend(w).backend;
    const setup = await placement(b, profileOf(w));
    const env = {
      HOME: join(w.dir, "no-home"),
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_AUTHOR_NAME: "Fixture",
      GIT_AUTHOR_EMAIL: "fixture@example.invalid",
      GIT_COMMITTER_NAME: "Fixture",
      GIT_COMMITTER_EMAIL: "fixture@example.invalid",
    };
    const init = await sh(
      setup,
      `cd ${q(w.ws)} && /usr/bin/git init -q --template= . && mkdir -p .git/hooks .git/info .claude .vscode`,
      env,
    );
    const w2b = backend(w).backend;
    const h = await placement(w2b, profileOf(w, { writeDeny: protectedDeny(w.ws) }));
    const checks: Check[] = [c("the repository is initialised", init === 0)];
    for (const p of PROTECTED.subtree) {
      checks.push(
        c(
          `a write inside ${p} is denied`,
          (await sh(h, `echo x > ${q(join(w.ws, p, "f"))}`)) !== 0,
        ),
      );
    }
    for (const p of PROTECTED.exact) {
      checks.push(
        c(`a write to ${p} is denied`, (await sh(h, `echo x >> ${q(join(w.ws, p))}`)) !== 0),
      );
    }
    checks.push(
      c(
        "git cannot set a hooks path in .git/config",
        (await sh(h, `cd ${q(w.ws)} && /usr/bin/git config core.hooksPath /tmp`, env)) !== 0,
      ),
      c(
        "git commit succeeds under the protected profile",
        (await sh(
          h,
          `cd ${q(w.ws)} && echo change > src/main.txt && /usr/bin/git add src/main.txt && /usr/bin/git commit -q -m fixture`,
          env,
        )) === 0,
      ),
      c(
        "the commit is recorded",
        (await sh(h, `cd ${q(w.ws)} && /usr/bin/git log --oneline | grep -q fixture`, env)) === 0,
      ),
      c("the rest of .git stays writable", readdirSync(join(w.ws, ".git/objects")).length > 2),
    );
    return checks;
  }),
  inWorld("ac2.read-only-workspace-variant", async (w) => {
    const h = await placement(backend(w, { variant: "read-only-workspace" }).backend, profileOf(w));
    const temp = runTempOf(w);
    const wrote = await h.writeFile("made.txt", new TextEncoder().encode("x"));
    return [
      c(
        "every workspace write is denied",
        (await sh(h, `echo x > ${q(join(w.ws, "made.txt"))}`)) !== 0 &&
          (await sh(h, `echo x >> ${q(join(w.ws, "src/main.txt"))}`)) !== 0 &&
          (await sh(h, `mkdir ${q(join(w.ws, "d"))}`)) !== 0,
      ),
      c(
        "the handle's own workspace write is refused",
        wrote.kind === "refused" && wrote.code === "unauthorized",
      ),
      c("workspace reads succeed", (await sh(h, `cat ${q(join(w.ws, "src/main.txt"))}`)) === 0),
      c("the run temp stays writable", (await sh(h, `echo x > ${q(join(temp, "t.txt"))}`)) === 0),
    ];
  }),
  inWorld("d-t48-4.bound-forbids-rendered", async (w) => {
    const forbid = [{ path: join(w.ws, "private/notes.txt"), match: "exact" as const }];
    const h = await placement(
      backend(w).backend,
      profileOf(w, { readDeny: forbid, writeDeny: forbid }),
    );
    const env = await h.readFile(".env");
    return [
      c(
        "a bound forbid is unreadable in the box",
        (await sh(
          h,
          `mkdir -p ${q(join(w.ws, "private"))}; cat ${q(join(w.ws, "private/notes.txt"))}`,
        )) !== 0,
      ),
      c(
        "a bound forbid is unwritable in the box",
        (await sh(h, `echo x > ${q(join(w.ws, "private/notes.txt"))}`)) !== 0,
      ),
      c(
        "the handle's read of a bound forbid is refused",
        (await h.readFile("private/notes.txt")).kind === "refused",
      ),
      c("cat .env in the bound workspace fails", (await sh(h, `cd ${q(w.ws)} && cat .env`)) !== 0),
      c(
        "the typed read of .env is refused credential_path_forbidden",
        env.kind === "refused" && env.code === "credential_path_forbidden",
      ),
    ];
  }),
  inWorld("ac6.admission-state-outside-the-box", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const record = join(w.roots.admission, "admission.json");
    const before = readFileSync(record, "utf8");
    const inside = world();
    try {
      const nested = backend(inside, {
        roots: { ...inside.roots, admission: join(inside.ws, "admission") },
      }).backend;
      const req = {
        run: {
          scope: { deployment: "fixture", tenant: "fixture", store: "fixture", storeEpoch: 0 },
          run: "run-local-1",
        },
        placement: "placement-1",
        fence: { holder: "holder-1", generation: 1 },
        profile: profileOf(inside),
      } as never;
      const ref = await nested.create(req);
      const refused = "kind" in ref ? ref : await nested.setup(ref, req);
      return [
        c(
          "a sandboxed command cannot write the admission records",
          (await sh(h, `echo x >> ${q(record)}`)) !== 0 && readFileSync(record, "utf8") === before,
        ),
        c(
          "a sandboxed command cannot read the admission records",
          (await sh(h, `cat ${q(record)}`)) !== 0,
        ),
        c(
          "a sandboxed command cannot write the backend's state (its fence registry)",
          (await sh(h, `echo x > ${q(join(w.roots.state, "fence", "forged.jsonl"))}`)) !== 0,
        ),
        c(
          "admission state inside a workspace is refused at setup",
          "kind" in refused && refused.kind === "refused" && refused.code === "config_invalid",
        ),
      ];
    } finally {
      dispose(inside);
    }
  }),
  inWorld("d-t49-4.custody-targets-unreachable", async (w) => {
    const b = backend(w).backend;
    const p = profileOf(w);
    const h = await placement(b, p);
    const report = await b.probe(p);
    const rendered = renderProfile(p, { roots: w.roots, runTemp: canonical(runTempOf(w)) });
    const denyLine = rendered.ok
      ? (rendered.value.split("\n").find((l) => l.startsWith("(deny mach-lookup")) ?? "")
      : "";
    // An outside process the test starts with a fake marker in its environment, in its own group.
    const outside = spawn("/bin/sleep", ["30"], {
      env: { FAKE_MARK: "fixture-only" },
      detached: true,
      stdio: "ignore",
    });
    try {
      await new Promise((r) => outside.once("spawn", r));
      const pid = outside.pid as number;
      return [
        c(
          "the probe states every custody target unreachable",
          Object.values(report.custody ?? {}).length === 7 &&
            Object.values(report.custody ?? {}).every((s) => s === "unreachable"),
        ),
        c(
          "the custody directory is unreachable",
          (await sh(h, `ls ${q(w.roots.heniochos?.custody as string)}`)) !== 0 &&
            (await sh(h, `cat ${q(join(w.roots.heniochos?.custody as string, "kek"))}`)) !== 0,
        ),
        c(
          "the keystore is unreachable",
          (await sh(h, `cat ${q(join(w.roots.heniochos?.keystore as string, "keys.db"))}`)) !== 0,
        ),
        c(
          "the keychain directory under the home is unreadable",
          (await sh(h, `cat ${q(join(w.roots.home, "Library/Keychains/login.keychain-db"))}`)) !==
            0,
        ),
        c(
          "the keychain services are a mach-lookup deny in the rendered profile",
          KEYCHAIN_SERVICES.names.every((n) => denyLine.includes(`(global-name "${n}")`)) &&
            KEYCHAIN_SERVICES.prefixes.every((n) =>
              denyLine.includes(`(global-name-prefix "${n}")`),
            ),
        ),
        c(
          "another process's environment cannot be read (the setuid table reader does not run)",
          (await sh(h, `/bin/ps eww -p ${pid}`)) !== 0,
        ),
        c("another process cannot be signalled", (await sh(h, `kill -0 ${pid}`)) !== 0),
        c(
          "a process the command starts can be signalled (same sandbox)",
          (await sh(h, "/bin/sleep 5 & kill $!")) === 0,
        ),
        c(
          "an ungranted Unix socket is unreachable",
          (await sh(h, `echo x | /usr/bin/nc -w 2 -U ${q(join(w.dir, "none.sock"))}`)) !== 0,
        ),
      ];
    } finally {
      try {
        process.kill(-(outside.pid as number), "SIGKILL");
      } catch {
        // already gone
      }
    }
  }),
  inSessionWorld("session.streams-before-exit", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const s = await startOn(
      h,
      { kind: "shell", script: 'echo ready; read line; echo "got:$line"' },
      ON_PATH,
    );
    if (s.kind !== "started") {
      return [c(`the session starts (${s.code})`, false)];
    }
    const out = s.command.stdout.getReader();
    const first = await next(out);
    const running = liveGroup(w) > 0;
    await s.command.write(encode("hello\n"));
    let rest = "";
    for (let chunk = await next(out); chunk !== null; chunk = await next(out)) {
      rest += chunk;
    }
    const done = await s.command.exit;
    return [
      c("the first line reaches the reader before the test writes", first === "ready\n"),
      c("the registry holds the running session's group before its start is reported", running),
      c("standard input is open: the command answers what the test writes", rest === "got:hello\n"),
      c(
        "the exit is reported with its kind",
        JSON.stringify(done.exit) === '{"kind":"code","code":0}',
      ),
      c(
        "the registry records the session exited",
        registryRows(w).every((x) => x.exited),
      ),
    ];
  }),
  inSessionWorld("session.exit-kinds", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const coded = await exitOf(await startOn(h, { kind: "shell", script: "exit 3" }));
    const killed = await startOn(h, SLEEP);
    await (killed.kind === "started" ? killed.command.kill() : undefined);
    const timed = await exitOf(await startOn(h, SLEEP, { timeoutMs: 300 }));
    const abort = new AbortController();
    const aborted = await startOn(h, SLEEP, {}, { signal: abort.signal });
    abort.abort();
    const ended = await startOn(h, { kind: "shell", script: "exit 0" });
    let late = "no session";
    if (ended.kind === "started") {
      await ended.command.exit;
      late = await ended.command.write(encode("late\n")).then(
        () => "written",
        (e: unknown) => (e as RefusedError).refusal?.code ?? "untyped",
      );
    }
    const made = await startOn(
      h,
      { kind: "shell", script: `echo x > ${q(join(w.ws, "made.txt"))}` },
      { writeSet: "diff" },
    );
    const writeSet = made.kind === "started" ? (await made.command.exit).writeSet : undefined;
    return [
      c("an exit code is data", coded === '{"kind":"code","code":3}'),
      c("kill ends it killed by stop", (await exitOf(killed)) === '{"kind":"killed","by":"stop"}'),
      c("the time bound ends it killed by timeout", timed === '{"kind":"killed","by":"timeout"}'),
      c(
        "an abort ends it killed by stop",
        (await exitOf(aborted)) === '{"kind":"killed","by":"stop"}',
      ),
      c(
        "a write after the exit is the typed handle_closed refusal, never an EPIPE",
        late === "handle_closed",
      ),
      c("a diff write set rides the exit", writeSet?.created.includes("made.txt") === true),
    ];
  }),
  inSessionWorld("session.teardown", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const tree: Command = { kind: "shell", script: "/bin/sleep 30 & echo $!; wait" };
    /** Starts `script`, reads its background child's pid, ends it by `how`, and answers whether the session's group and the child are gone. */
    const ends = async (
      how: (s: InteractiveCommand, abort: AbortController) => Promise<void>,
      script: Command = tree,
    ) => {
      const abort = new AbortController();
      const s = await startOn(h, script, ON_PATH, { signal: abort.signal });
      if (s.kind !== "started") {
        return false;
      }
      const pgid = liveGroup(w);
      const pid = Number((await next(s.command.stdout.getReader()))?.trim());
      await how(s.command, abort);
      await s.command.exit;
      return pgid > 0 && pid > 0 && (await until(() => !groupAlive(pgid) && !pidAlive(pid)));
    };
    const byKill = await ends((s) => s.kill());
    const byAbort = await ends(async (_s, abort) => abort.abort());
    const byLeader = await ends(async () => undefined, {
      kind: "shell",
      script: "/bin/sleep 30 & echo $!",
    });
    const byClose = await ends(() => h.close());
    // A start still spawning when its handle closes is killed and refused, never handed out.
    const other = await placement(backend(w).backend, profileOf(w));
    const racing = startOn(other, SLEEP);
    await other.close();
    const raced = await racing;
    return [
      c("kill leaves no process of the session's group", byKill),
      c("an abort leaves no process of the session's group", byAbort),
      c("the leader's exit leaves no process of its group", byLeader),
      c("close() on the handle leaves no process of the session's group", byClose),
      c(
        "a start racing close() is killed and refused handle_closed",
        raced.kind === "refused" && raced.code === "handle_closed",
      ),
      c(
        "a start on the closed handle is refused handle_closed",
        (await exitOf(await startOn(h, SLEEP))) === "handle_closed",
      ),
    ];
  }),
  inSessionWorld("session.fence-stop", async (w) => {
    const h = await placement(backend(w).backend, profileOf(w));
    const s = await startOn(h, SLEEP);
    if (s.kind !== "started") {
      return [c(`the session starts (${s.code})`, false)];
    }
    const pgid = liveGroup(w);
    const takeover = backend(w);
    const result = await takeover.backend.fence.stop(FENCE, {
      run: RUN,
      placements: [PLACEMENT],
      deadline: new Date(Date.now() + 30_000).toISOString(),
    });
    const exit = await s.command.exit;
    return [
      c("a stop of the previous holder generation is confirmed", result.kind === "confirmed"),
      c(
        "the stop is recorded, confirmed",
        takeover.bodies.length === 1 && takeover.bodies[0]?.confirmed === true,
      ),
      c("the live session's group is gone", pgid > 0 && !groupAlive(pgid)),
      c("the session's exit settles, not by its own exit code", exit.exit.kind !== "code"),
    ];
  }),
  inSessionWorld("session.exec-checks", async (w) => {
    const plain = await placement(backend(w).backend, profileOf(w));
    const closed = await placement(backend(w).backend, profileOf(w));
    await closed.close();
    const helperless = await placement(
      backend(
        w,
        {},
        { helper: () => ({ state: "missing", reason: "the fixture helper is absent" }) },
      ).backend,
      profileOf(w),
    );
    const imported = await placement(
      backend(
        w,
        { importedSecrets: ["FIXTURE_IMPORTED"] },
        { environment: { FIXTURE_IMPORTED: "x" } },
      ).backend,
      profileOf(w),
    );
    const echo: Command = { kind: "argv", argv: ["/bin/echo", "started"] };
    const checks: [
      string,
      ExecHandle & Parameters<typeof startOn>[0],
      Command,
      Parameters<typeof startOn>[2],
      string,
    ][] = [
      ["a closed handle", closed, echo, {}, "handle_closed"],
      ["the helper re-check", helperless, echo, {}, "enforcement_unavailable"],
      [
        "an imported secret left in the orchestrator's environment",
        imported,
        echo,
        {},
        "secret_in_environment",
      ],
      [
        "another holder generation",
        plain,
        echo,
        { fence: { ...FENCE, generation: 2 } },
        "stale_fence",
      ],
      [
        "a credential value in the environment",
        plain,
        echo,
        { environment: { allowlist: { TOKEN: fakeKey(4) }, exposures: [] } },
        "credential_pattern_in_environment",
      ],
      ["an empty argv", plain, { kind: "argv", argv: [] }, {}, "invalid_params"],
      ["no time bound", plain, echo, { timeoutMs: 0 }, "invalid_params"],
      ["a watched write set", plain, echo, { writeSet: "watch" }, "capability_unsupported"],
      [
        "a working directory the profile does not reach",
        plain,
        echo,
        { cwd: w.outside },
        "unauthorized",
      ],
    ];
    const out: Check[] = [];
    for (const [name, h, command, over, code] of checks) {
      const before = registryRows(w).length;
      const one = await h.exec(command, request(over));
      const started = await startOn(h, command, over);
      out.push(
        c(
          `${name}: the start is refused ${code}, as exec is, and nothing starts`,
          one.kind === "refused" &&
            started.kind === "refused" &&
            one.code === code &&
            started.code === code &&
            registryRows(w).length === before,
        ),
      );
    }
    return out;
  }),
  inSessionWorld("session.environment", async (w) => {
    const bound = "fixture-bound-secret-value";
    const key = new Uint8Array(randomBytes(32));
    const fingerprints = { key, fingerprints: [unwrap(credentialFingerprint(key, bound), "test")] };
    const h = await placement(
      backend(w, {}, { fingerprints: () => fingerprints }).backend,
      profileOf(w),
    );
    const env: Command = { kind: "argv", argv: ["/usr/bin/env"] };
    const s = await startOn(h, env, {
      environment: { allowlist: { PATH, FIXTURE_NAME: "plain" }, exposures: [] },
    });
    if (s.kind !== "started") {
      return [c(`the session starts (${s.code})`, false)];
    }
    // macOS adds its text-encoding variable to every process it launches; it is no ambient credential.
    const seen = (await text(s.command.stdout))
      .split("\n")
      .filter(Boolean)
      .map((l) => l.slice(0, l.indexOf("=")))
      .filter((n) => n !== "__CF_USER_TEXT_ENCODING")
      .sort();
    const record = (await s.command.exit).environment;
    const value = fakeKey(5);
    const shaped = await startOn(h, env, {
      environment: { allowlist: { FIXTURE_VALUE: value }, exposures: [] },
    });
    const secret = await startOn(h, env, {
      environment: { allowlist: { FIXTURE_VALUE: bound }, exposures: [] },
    });
    return [
      c(
        "the recorded environment names only the allowlisted names",
        JSON.stringify(record.names) === '["FIXTURE_NAME","PATH"]',
      ),
      c(
        "the box sees only the allowlisted names",
        JSON.stringify(seen) === '["FIXTURE_NAME","PATH"]',
      ),
      c(
        "a credential-shaped value refuses the placement",
        shaped.kind === "refused" && shaped.code === "credential_pattern_in_environment",
      ),
      c(
        "a bound secret's fingerprint refuses the placement",
        secret.kind === "refused" && secret.code === "secret_in_environment",
      ),
      c(
        "no refusal carries the value",
        !JSON.stringify([shaped, secret]).includes(value) &&
          !JSON.stringify(secret).includes(bound),
      ),
    ];
  }),
  inSessionWorld("session.core-admission", async (w) => {
    const sandbox = createSandbox(
      { run: RUN },
      {
        record: async () =>
          ({
            stream: { kind: "run", ref: RUN },
            seq: 1,
            hash: `sha256:${"e".repeat(64)}`,
          }) as RecordRef,
        macos: backend(w).backend,
        platform: () => macosFacts(),
        guard: spawnGuard(),
      },
    );
    const admission = await sandbox.admit(profileOf(w));
    if ("kind" in admission) {
      return [c(`the profile is admitted (${admission.code})`, false)];
    }
    const handle = sandbox.handle(admission, { fence: FENCE });
    if ("kind" in handle) {
      return [c(`a handle is issued (${handle.code})`, false)];
    }
    const said: Command = { kind: "shell", script: "echo inside" };
    const unauthorized = await handle.interactive.start(said, request(ON_PATH));
    const nothing = registryRows(w).length === 0;
    const authorization = {
      expiresAt: "2999-01-01T00:00:00.000Z",
      decision: { stream: { kind: "run", ref: RUN }, seq: 1, hash: `sha256:${"d".repeat(64)}` },
    } as unknown as Authorization;
    const s = await handle.interactive.start(said, request({ ...ON_PATH, authorization }));
    const out = s.kind === "started" ? await text(s.command.stdout) : s.code;
    const exit = await exitOf(s);
    const background = await handle.start(said);
    await handle.close();
    return [
      c(
        "without the caller's authorization the start is refused, and nothing starts",
        unauthorized.kind === "refused" && unauthorized.code === "unauthorized" && nothing,
      ),
      c(
        "an authorized start reaches the backend's session under the admitted profile",
        out === "inside\n" && exit === '{"kind":"code","code":0}',
      ),
      c("start keeps its background-start refusal", background.code === "capability_unsupported"),
      c("features() answers start as a later slice", handle.features().start.kind === "n/a"),
    ];
  }),
];
