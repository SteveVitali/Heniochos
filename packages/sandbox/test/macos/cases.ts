// The macOS backend's kit cases, for T97's compute kit (T61 deliverable 7; D-T46-8 stays T97's). Each case
// runs the real `/usr/bin/sandbox-exec` on the named host against a per-test world of fake files
// (support.ts), through the public entry point only, and returns its checks; cases.test.ts runs them now.
// Each denial is paired with an allowed counterpart. No case reads the real home, touches the keychain or
// dials anything but loopback listeners and sockets it opens itself.
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExecHandle } from "@heniochos/contracts/compute";
import { matchesCredentialList } from "@heniochos/sandbox";
import { KEYCHAIN_SERVICES, canonical, renderProfile } from "@heniochos/sandbox/macos";
import type { Scenario } from "@heniochos/testkit";
import {
  HOME_SECRETS,
  WORKSPACE_SECRETS,
  type World,
  backend,
  dispose,
  listeners,
  outcome,
  placement,
  profileOf,
  request,
  socketAt,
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
];
