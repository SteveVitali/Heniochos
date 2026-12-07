// T94j.1's broker fixtures (ADR-318), over T94j's approval world (`approval-support`): a loopback stub on an
// address literal, a sealed egress preset with one credentialed route to it, the host's grants of the
// tool key at the stub and of the loopback literal, and a stand-in command (`CALLER`) that reaches the
// broker's listener with its dispatch's minted credentials, read from the request the backend received.
// The loopback grant (`net.fetch` of `127.0.0.1:9`) is test-only policy in the user layer: the exec
// placement's compiled egress admits the stub's address only as a literal, which `authority`'s compile
// adds only from a grant on an IP literal (worker ruling 1 for T94j.1, point 3). Fake credentials only;
// every root is temporary; each server is closed by the test that opened it.
import http from "node:http";
import net from "node:net";
import { digest, fakeCredential, unwrap } from "@heniochos/contracts";
import type { EgressPreset } from "@heniochos/contracts/authority";
import type { PlacementCredentials } from "@heniochos/contracts/compute";
import { KINDS, type ControlledTime, controlledTime } from "./approval-support.js";
import type { EventEnvelope, RunRef } from "@heniochos/contracts";
import { type Backend, type Composed, SECRET_USE, composed, install } from "./composed-support.js";
import { later } from "./live-support.js";

export const TOOL_KEY_NAME = "FIXTURE_TOOL_KEY";
export const TOOL_KEY = fakeCredential("anthropic-api-key", 95);
/** The stub's credentialed route, as the exec placement's compile names a preset's rule. */
export const STUB_ROUTE = "preset:stub";
export const STUB_PATH = "/v1/echo";
/** The stand-in command that reaches the broker's listener. */
export const CALLER = "/fixture/bin/caller";
/** The test-only loopback literal grant (see the header). */
export const LOOPBACK = {
  kind: "net.fetch",
  scope: { hosts: ["127.0.0.1:9"], methods: ["GET"] },
  mode: "permit",
};

/** A world whose sidecar imports the tool key, on a controlled clock, with the reference definition's packages. */
export async function brokerWorld(
  label: string,
  o: Pick<NonNullable<Parameters<typeof composed>[1]>, "create"> = {},
): Promise<{ readonly k: Composed; readonly time: ControlledTime }> {
  const time = controlledTime();
  const k = await composed(label, { clock: time.clock, env: { [TOOL_KEY_NAME]: TOOL_KEY }, ...o });
  install(k.w, KINDS);
  return { k, time };
}

export interface Stub {
  readonly port: number;
  /** Each request's `x-api-key` slot, as the stub received it. */
  readonly seen: string[];
}
/** A loopback stub on `127.0.0.1`: answers 200 whose body repeats the slot's value `reflect` times. */
export async function stub(reflect = 0): Promise<Stub> {
  const seen: string[] = [];
  const server = http.createServer((req, res) =>
    req.resume().on("end", () => {
      const slot = String(req.headers["x-api-key"] ?? "");
      seen.push(slot);
      res.writeHead(200, { "content-type": "text/plain" });
      res.end(reflect > 0 ? Array.from({ length: reflect }, () => slot).join(" ") : "ok");
    }),
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  later(() => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))));
  return { port: (server.address() as net.AddressInfo).port, seen };
}

/** A sealed preset with one credentialed POST route to the stub at `port`; a model-provider `id` makes it metered (T94m). */
export function stubPreset(
  port: number,
  id = "heniochos/egress-preset/fixture-stub@1",
): EgressPreset {
  const body = {
    id,
    version: 1,
    destinations: [],
    routes: [
      {
        id: "stub",
        from: { preset: id },
        upstream: { origin: `http://127.0.0.1:${String(port)}`, tls: "loopback-plain" },
        verdict: "permit",
        http: [{ methods: ["POST"], paths: { exact: [STUB_PATH] }, query: "none" }],
        credential: { slot: "x-api-key" },
      },
    ],
  };
  return { ...body, digest: unwrap(digest(body), "sdk-test") } as unknown as EgressPreset;
}
/** The user layer's grants: the tool key at the stub, and the loopback literal. */
export const stubGrants = (port: number): readonly object[] => [
  SECRET_USE(`127.0.0.1:${String(port)}`, TOOL_KEY_NAME),
  LOOPBACK,
];

/**
 * The user layer's `ask` grant for a tunnel to `target` from effect `ordinal` of `run`: a `net.connect`
 * scope names its origin effect, so an egress approval's stage B mints its run grant carved out of this
 * one (`continuation.ts:736–746`); an ask from the unmatched default mints nothing (ADR-318). Test-only policy.
 */
export const egressAsk = (run: RunRef, ordinal: number, target: string) => {
  const [host, port] = target.split(":");
  return {
    kind: "net.connect",
    scope: { host, port: Number(port), protocol: "https", sni: host, origin: { run, ordinal } },
    mode: "ask",
  };
};

/** Every event of the run's authority journal, where stage B commits (its control stream). */
export async function journalOf(k: Pick<Composed, "c">): Promise<EventEnvelope[]> {
  const store = k.c.store();
  const out: EventEnvelope[] = [];
  if (store.ok) {
    for (const s of await store.value.ledger.reader.streams()) {
      if ((s as { ref?: { domain?: string } }).ref?.domain === "authority") {
        for await (const e of store.value.ledger.reader.stream(s)) {
          out.push(e as EventEnvelope);
        }
      }
    }
  }
  return out;
}
/** The journal once `done` holds of it, read again at each of the store's commit notifications. */
export async function whenJournal(
  k: Pick<Composed, "c">,
  done: (events: readonly EventEnvelope[]) => boolean,
): Promise<readonly EventEnvelope[]> {
  const store = k.c.store();
  for (;;) {
    let off = () => undefined as void;
    const next = new Promise<void>((resolve) => {
      off = store.ok ? store.value.ledger.onCommit(() => resolve()) : () => undefined;
    });
    const events = await journalOf(k);
    if (done(events)) {
      off();
      return events;
    }
    await next;
    off();
  }
}

/** The credentials a command presented, as the backend received its request. */
export const credentialsOf = (request: unknown): PlacementCredentials | undefined =>
  (request as { environment?: { credentials?: PlacementCredentials } } | undefined)?.environment
    ?.credentials;

/** A POST of `sent` to the stub's route under `credentials`, presenting its placeholder: the status and body. */
export function postVia(
  credentials: PlacementCredentials,
  sent = "{}",
): Promise<{ readonly status: number; readonly body: string }> {
  const route = credentials.routes[STUB_ROUTE];
  const [slot, placeholder] = Object.entries(route?.placeholderHeaders ?? {})[0] ?? ["", ""];
  return new Promise((resolve, reject) => {
    const req = http.request(
      `${route?.baseUrl ?? ""}${STUB_PATH}`,
      { method: "POST", headers: { [slot]: placeholder, "accept-encoding": "identity" } },
      (res) => {
        let body = "";
        res.on("data", (c: Buffer) => (body += c.toString()));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
      },
    );
    req.on("error", reject);
    req.end(sent);
  });
}

/** A tunnel `CONNECT` to `target` through the listener at `port` under `token`: the status and the refusal and approval headers. */
export function connectVia(
  port: number,
  token: string,
  target: string,
): Promise<{ readonly status: number; readonly refusal?: string; readonly approval?: string }> {
  return new Promise((resolve, reject) => {
    let head = "";
    const answer = () => {
      const lines = head.split("\r\n");
      const header = (name: string) =>
        lines
          .find((l) => l.toLowerCase().startsWith(`${name}:`))
          ?.slice(name.length + 1)
          .trim();
      const [refusal, approval] = [header("heniochos-refusal"), header("heniochos-approval")];
      resolve({
        status: Number(lines[0]?.split(" ")[1] ?? 0),
        ...(refusal ? { refusal } : {}),
        ...(approval ? { approval } : {}),
      });
    };
    const s = net.connect(port, "127.0.0.1", () =>
      s.write(
        `CONNECT ${target} HTTP/1.1\r\nhost: ${target}\r\nproxy-authorization: Bearer ${token}\r\n\r\n`,
      ),
    );
    s.on("data", (c: Buffer) => {
      head += c.toString("latin1");
      if (head.includes("\r\n\r\n")) {
        head = head.slice(0, head.indexOf("\r\n\r\n"));
        s.destroy();
        answer();
      }
    });
    s.on("error", reject);
    s.on("close", answer);
  });
}
/** The listener port of the run's broker, the latest the composition connected. */
export const listenerOf = (k: Pick<Composed, "brokers">): number =>
  (k.brokers.at(-1)?.endpoint as { readonly port?: number } | undefined)?.port ?? 0;
/**
 * The broker listener the run's compiled `exec` profile names: the last endpoint of the last profile `b`
 * probed whose `net` is `broker` (T94n.2b; ruling 1 for T94n.2b, point 3). An engine's resumed run never
 * reaches the test's `brokers`, but a grant change probes its pending profile through the run's backend.
 */
export const probedListener = (b: Pick<Backend, "probed">): number => {
  const net = b.probed
    .map((p) => (p as { net?: { mode?: string; endpoints?: { port?: number }[] } }).net)
    .filter((n) => n?.mode === "broker")
    .at(-1);
  return net?.endpoints?.at(-1)?.port ?? 0;
};
