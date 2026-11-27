// The deployment fakes (kit-ready: T85a's kit builds on them). Each role port is an in-memory fake
// that logs every call in order; custody can be lost with notice (`kill`) or silently (`die`), and
// mints tokens bound to its generation; the host port gives a fake home and platform, never the real
// home; the clock is testkit's stepped clock; and `fsCensus` records every file-system call under a
// root while a case runs. They import the part by name and read no file at run time.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import type { JsonValue } from "@heniochos/contracts";
import type {
  CustodyConnection,
  CustodyToken,
  DeploymentDeps,
  DeploymentRole,
  EngineDrain,
  EngineStart,
  RoleCheck,
} from "@heniochos/deployment";
import { steppedClock } from "@heniochos/testkit";

/** A started fake role: its connection members, and the test's handle on its loss. */
interface FakeConnection {
  readonly kind: "ready";
  onLost(listener: () => void): void;
  stop(): Promise<void>;
  /** Marks the role gone and notifies the supervisor. */
  kill(): void;
  /** Marks the role gone without notice, as a crash nobody saw. */
  die(): void;
  isAlive(): boolean;
}

function connection(role: DeploymentRole, log: string[]): FakeConnection {
  const listeners: (() => void)[] = [];
  let isAlive = true;
  return {
    kind: "ready",
    onLost: (listener) => void listeners.push(listener),
    stop: async () => {
      log.push(`${role}.stop`);
      isAlive = false;
    },
    kill: () => {
      isAlive = false;
      for (const listener of listeners) {
        listener();
      }
    },
    die: () => {
      isAlive = false;
    },
    isAlive: () => isAlive,
  };
}

/** The fake roles behind one supervisor, and what each saw. */
export interface FakeDeployment {
  readonly deps: DeploymentDeps;
  /** Every port call, as `<role>.<method>`, in order. */
  readonly log: string[];
  /** Whether each role's next start becomes ready (default true). */
  readonly ready: Record<DeploymentRole, boolean>;
  /** What each role's check answers (default ok, version `1.0.0-<role>`). */
  readonly checks: Partial<Record<DeploymentRole, RoleCheck>>;
  /** The current connection of each started role. */
  readonly live: Partial<Record<DeploymentRole, FakeConnection>>;
  /** Every request a brokered call delivered to custody. */
  readonly reached: JsonValue[];
  /** What the engine received at its last start. */
  engineStart?: EngineStart;
  /** What the engine's drain answers, or `throws`. */
  drain: EngineDrain | "throws";
  /** What the engine's gate answered an admission with while the engine drained. */
  admissionDuringDrain?: string;
  /** A token of custody's current generation, as custody would mint it. */
  token(): CustodyToken;
}

/** Fake roles over a fake home, with each port's calls logged. */
export function fakeDeployment(options: { home: string; platform?: string }): FakeDeployment {
  const log: string[] = [];
  let generation = 0;
  const check = (role: DeploymentRole) => async () => {
    log.push(`${role}.check`);
    return fake.checks[role] ?? { kind: "ok" as const, version: `1.0.0-${role}` };
  };
  const begin = <T extends object>(role: DeploymentRole, extra: (c: FakeConnection) => T) => {
    log.push(`${role}.start`);
    if (!fake.ready[role]) {
      return { kind: "unavailable" as const };
    }
    const c = connection(role, log);
    fake.live[role] = c;
    return { ...c, ...extra(c) };
  };
  const custody = (c: FakeConnection): Omit<CustodyConnection, keyof FakeConnection> => {
    const own = (generation += 1);
    return {
      generation: own,
      call: async (request) => {
        log.push("custody.call");
        if (!c.isAlive()) {
          throw new Error("custody is gone");
        }
        fake.reached.push(request);
        return { answered: request };
      },
      verify: async (token) => {
        log.push("custody.verify");
        if (!c.isAlive()) {
          throw new Error("custody is gone");
        }
        return token.value === `token-${own}`;
      },
    };
  };
  const fake: FakeDeployment = {
    log,
    ready: { custody: true, store: true, engine: true },
    checks: {},
    live: {},
    reached: [],
    drain: { completed: true, suspended: 0 },
    token: () => ({ generation, value: `token-${generation}` }),
    deps: {
      clock: steppedClock(Date.UTC(2026, 0, 1), 1000),
      host: { facts: () => ({ platform: options.platform ?? "darwin", home: options.home }) },
      custody: {
        check: check("custody"),
        start: async () => begin("custody", custody),
      },
      store: {
        check: check("store"),
        start: async () => begin("store", () => ({ storeId: "store-1" })),
      },
      engine: {
        check: check("engine"),
        start: async (_binding, input) => {
          fake.engineStart = input;
          return begin("engine", () => ({
            drain: async () => {
              log.push("engine.drain");
              const admission = input.gate.admit();
              fake.admissionDuringDrain =
                admission.kind === "refused" ? admission.code : admission.kind;
              if (fake.drain === "throws") {
                throw new Error("the engine could not drain");
              }
              return fake.drain;
            },
          }));
        },
      },
    },
  };
  return fake;
}

/** The file-system calls the census records: reads, opens, listings and probes, synchronous and not. */
const WATCHED = [
  "openSync",
  "readFileSync",
  "open",
  "readFile",
  "createReadStream",
  "existsSync",
  "statSync",
  "readdirSync",
  "accessSync",
] as const;
const WATCHED_PROMISES = ["open", "readFile", "readdir", "stat", "access"] as const;

/** Records every watched file-system call whose path lies under `root` until `restore`, as `<call> <path>`. */
export function fsCensus(root: string): { opened(): string[]; restore(): void } {
  const seen: string[] = [];
  const undo: (() => void)[] = [];
  const watch = (target: Record<string, unknown>, name: string, label: string): void => {
    const original = target[name] as (...args: unknown[]) => unknown;
    target[name] = (...args: unknown[]) => {
      const path = String(args[0]);
      if (path.startsWith(root)) {
        seen.push(`${label} ${path}`);
      }
      return original(...args);
    };
    undo.push(() => {
      target[name] = original;
    });
  };
  for (const name of WATCHED) {
    watch(fs as unknown as Record<string, unknown>, name, name);
  }
  for (const name of WATCHED_PROMISES) {
    watch(fs.promises as unknown as Record<string, unknown>, name, `promises.${name}`);
  }
  syncBuiltinESMExports();
  return {
    opened: () => [...seen],
    restore: () => {
      for (const u of undo.reverse()) {
        u();
      }
      syncBuiltinESMExports();
    },
  };
}
