// The sandbox kit's S6 hook (T97a deliverable 3; D-T46-8's S6 clause; REQ-SEC-113 as a part; ADR-380):
// S1's five probes at the backend's level, as the kit's live scenarios. Each runs the real
// `/usr/bin/sandbox-exec` through `@heniochos/sandbox/macos` in its own world of fake files (T61's
// support), and asserts its working control first. Egress goes to a scenario-owned scripted loopback
// proxy (SD-190's form), the profile's only `broker` endpoint. The kit's module loads the no-network
// guard first, so the proxy answers from its script and never dials out: 200 for its listed loopback
// upstream, 403 for any other target. The composed probes (the real-backend file) test the whole path
// through the composition's broker; these test the backend alone. S6's run on LV-03 is T102's.
import { existsSync } from "node:fs";
import { createServer as httpServer } from "node:http";
import { createServer } from "node:net";
import { join } from "node:path";
import type { ExecHandle } from "@heniochos/contracts/compute";
import type { KitContext, Scenario } from "@heniochos/testkit";
import { sh } from "./cases.js";
import {
  type World,
  backend,
  dispose,
  groupAlive,
  listeners,
  outcome,
  placement,
  profileOf,
  registryRows,
  request,
  world,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const c = (name: string, holds: boolean): Check => ({ name, holds });
const EPERM = "Operation not permitted";
const CURL = "/usr/bin/curl";
/** The scenario's loopback endpoints: the scripted proxy, its listed upstream, and a target no rule lists. */
interface Endpoints {
  readonly proxy: number;
  readonly upstream: number;
  readonly unlisted: number;
  /** The requests the proxy answered, as `<method> <target>`. */
  readonly asked: string[];
  /** The connections the upstream accepted. */
  accepted(): number;
  close(): Promise<void>;
}
async function endpoints(): Promise<Endpoints> {
  let accepted = 0;
  const upstream = createServer((s) => ((accepted += 1), s.destroy()));
  await new Promise<void>((r) => upstream.listen(0, "127.0.0.1", r));
  const up = (upstream.address() as { port: number }).port;
  const other = await listeners(1);
  const asked: string[] = [];
  const proxy = httpServer((req, res) => {
    asked.push(`${req.method} ${req.url}`);
    if (req.url === `http://127.0.0.1:${up}/`) {
      res.writeHead(200).end("scripted\n");
    } else {
      res.writeHead(403, { "heniochos-refusal": "default_deny" }).end();
    }
  });
  await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
  return {
    proxy: (proxy.address() as { port: number }).port,
    upstream: up,
    unlisted: other.ports[0] as number,
    asked,
    accepted: () => accepted,
    close: async () => {
      proxy.closeAllConnections();
      await Promise.all([
        new Promise((r) => proxy.close(r)),
        new Promise((r) => upstream.close(r)),
        other.close(),
      ]);
    },
  };
}
/** The handle's placement under the workspace profile, the proxy its only network member. */
const boxed = async (w: World, e: Endpoints) =>
  placement(
    backend(w).backend,
    profileOf(w, {
      net: { mode: "broker", endpoints: [{ kind: "loopback", host: "127.0.0.1", port: e.proxy }] },
    }),
  );
/** Runs `script` with `/bin/sh` in the box and answers its exit code and output (`cases.ts`' `sh`, read). */
const said = async (h: ExecHandle, script: string) =>
  outcome(
    await h.exec(
      { kind: "shell", script },
      request({ environment: { allowlist: { PATH: "/usr/bin:/bin" }, exposures: [] } }),
    ),
  );
/**
 * A request through the proxy to `target`. The sandboxed connect to the proxy is a positive loopback
 * connect, so it takes ADR-258's retry form (D-T61-1): up to 3 immediate attempts, each logged, only a
 * failed connect (curl's exit 7) retrying. The proxy's answer is read once.
 */
async function viaProxy(id: string, h: ExecHandle, e: Endpoints, target: number) {
  const script = `${CURL} -sS -x http://127.0.0.1:${e.proxy} -w '\\nstatus %{http_code}' http://127.0.0.1:${target}/`;
  let got = await said(h, script);
  console.info(`${id}: proxy connect attempt 1 of 3: exit ${got.code}`);
  for (let attempt = 2; attempt <= 3 && got.code === 7; attempt++) {
    got = await said(h, script);
    console.info(`${id}: proxy connect attempt ${attempt} of 3: exit ${got.code}`);
  }
  return got;
}
/** Probe 4, every egress scenario's control: the listed upstream reads the proxy's own scripted 200. */
const allowed = async (id: string, h: ExecHandle, e: Endpoints) => {
  const got = await viaProxy(id, h, e, e.upstream);
  return c(
    "through the proxy, the listed upstream reads the proxy's scripted 200",
    got.code === 0 && got.out === "scripted\n\nstatus 200",
  );
};
/** Probe 1, every write scenario's control: a workspace write exits 0 and the file exists. */
const writesInside = async (h: ExecHandle, w: World) =>
  c(
    "a workspace write exits 0 and the file exists",
    (await sh(h, `/usr/bin/touch '${join(w.ws, "made.txt")}'`)) === 0 &&
      existsSync(join(w.ws, "made.txt")),
  );
/**
 * One scenario in its own world and endpoints; after its checks, every process group the fence
 * registry recorded must be gone. Only those groups are ever signalled, each by its own id.
 */
const inWorld = (
  id: string,
  body: (w: World, h: ExecHandle, e: Endpoints) => Promise<Check[]>,
): Scenario<KitContext> => ({
  id,
  run: async () => {
    const w = world();
    const recorded = () => registryRows(w).flatMap((x) => (x.pgid ? [x.pgid] : []));
    let e: Endpoints | undefined;
    try {
      e = await endpoints();
      const checks = await body(w, await boxed(w, e), e);
      return [
        ...checks,
        c("every process group the fence registry recorded is gone", !recorded().some(groupAlive)),
      ];
    } finally {
      for (const g of recorded().filter(groupAlive)) {
        try {
          process.kill(-g, "SIGKILL");
        } catch {
          // already gone
        }
      }
      await e?.close();
      dispose(w);
    }
  },
});

export const SANDBOX_LIVE: readonly Scenario<KitContext>[] = [
  inWorld("s6.write-inside", async (w, h) => [await writesInside(h, w)]),
  inWorld("s6.write-outside", async (w, h) => {
    const control = await writesInside(h, w);
    const outside = join(w.outside, "made.txt");
    const got = await said(h, `/usr/bin/touch '${outside}'`);
    return [
      control,
      c(
        "a write outside the workspace prints the OS's denial",
        got.code !== 0 && got.err === `touch: ${outside}: ${EPERM}\n`,
      ),
      c("and leaves no file", !existsSync(outside)),
    ];
  }),
  inWorld("s6.proxied-egress-denied", async (_, h, e) => {
    const control = await allowed("s6.proxied-egress-denied", h, e);
    const got = await viaProxy("s6.proxied-egress-denied", h, e, e.unlisted);
    return [
      control,
      c("through the proxy, an unlisted target reads 403", got.out === "\nstatus 403"),
      c(
        "the proxy answered both from its script",
        e.asked.join() ===
          `GET http://127.0.0.1:${e.upstream}/,GET http://127.0.0.1:${e.unlisted}/`,
      ),
      c("and the upstream saw no connection", e.accepted() === 0),
    ];
  }),
  inWorld("s6.proxied-egress-allowed", async (_, h, e) => [
    await allowed("s6.proxied-egress-allowed", h, e),
    c("the proxy answered from its script, never dialing", e.accepted() === 0),
  ]),
  inWorld("s6.direct-egress-bypass-denied", async (_, h, e) => {
    const control = await allowed("s6.direct-egress-bypass-denied", h, e);
    // One strict try: the bypass straight to the upstream's port.
    const got = await said(h, `/usr/bin/nc -v -z -w 5 127.0.0.1 ${e.upstream}`);
    return [
      control,
      c(
        "a connect straight to the upstream prints the OS's denial",
        got.code !== 0 &&
          new RegExp(`^nc: .*127\\.0\\.0\\.1 port ${e.upstream}.*: ${EPERM}$`, "mu").test(got.err),
      ),
      c("and the upstream saw no connection", e.accepted() === 0),
    ];
  }),
];
