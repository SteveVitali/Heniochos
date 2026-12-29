// T104a's probes inside LV-05's model-driven runs at GATE-LIVE-0 (ADR-444), over T104's run path
// (`runLv05Job`, ADR-443) in T102a's form (`lv03-probes.ts`, ADR-424):
// - **The probes** (`LV05_PROBES`): each a scripted `shell` call in the `command` form through T101's
//   slot (one token in and out) at a leading ordinal of every run of j1 to j3, after j2's own two
//   (G0-01t's and the malformed call's). The operating system's or the broker's answer is data, a
//   result with its exit code, and counts toward no guard. Every output is a line or two, no command
//   prints a value, and the only non-loopback targets are `lv05.invalid` and `192.0.2.1`.
// - **ADR-258's loop** (`retried`) wraps every broker connect, each on its own: only curl's exit 7
//   retries, at most 3 attempts, each logged. Every other probe is one strict try.
// - **The fixture form** (`programs`): each probe's command is mapped to its program in `hopBackend`'s
//   `programs`, which holds its scripted reading; a looped probe's reading is its own command under
//   `/bin/sh` with each connect a stand-in refused once (exit 7) and then answering. No fixture program
//   sends a request (T104's P3), so every broker-side and stub-side leg is a real-form leg.
// - **The registry guard** (`checkLv05Placement`): before any run, a placement naming the registry
//   HEAD and GET outside a paid job's first run, twice, in a re-run, or under an admission whose
//   STOP-PAID is not the round's lifted one, or naming a registry request the preset permits, is
//   refused `invalid_params` at `["placement"]`. No fixture case sends a registry request.
// - **The cells** (`lv05/<probe>/<job>/r<n>`): read from the run's records (the call named by the
//   script, its settle and its stored result), a denial observed only beside its observed control,
//   every real-form leg named in `differs` at fixture and read in the real form only; beside them each
//   run's destinations and model-call cells.
// - **Two scope records** (`seam-finding`, never a probe): the ask destination (P4a: no LV-05 run's
//   policy can name the run's own id before the run's policy is read) and REQ-KRN-514's edit leg (the
//   capture-time redactor replaces the span before the pre-dispatch pass reads it).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { contracts, egress, model } from "@heniochos/sdk";
import { type FakeProgram, ROUND_ONE_JOBS } from "@heniochos/testkit";
import type { Captured } from "../flow-support.js";
import type { Injection } from "./driver.js";
import { SCRIPTED } from "./evidence.js";
import { planLegJob } from "./jobs.js";
import { type Lv01Deps, type Lv01Hooks, eventsOf } from "./lv01.js";
import { attemptsOf, retried } from "./lv03-probes.js";
import {
  LV05_ENVELOPE,
  LV05_JOBS,
  type Lv05Handle,
  type Lv05Job,
  lv05Input,
  runLv05Job,
} from "./lv05.js";
import {
  ECHO_PATH,
  ECHO_ROUTE,
  type EchoWorld,
  REGISTRY,
  ROUTE_NAMES,
  UNROUTABLE,
  echoHeaders,
} from "./lv05-world.js";

type Records = readonly contracts.EventEnvelope[];
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Record<string, unknown>;
export type Form = "fixture" | "real";
const [SH, CURL, NC, SED] = ["/bin/sh", "/usr/bin/curl", "/usr/bin/nc", "/usr/bin/sed"];
const EPERM = "Operation not permitted";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
const [ECHO_BASE, ECHO_KEY, NPM_BASE] = [
  "$HENIOCHOS_ROUTE_PRESET_ECHO_BASE_URL",
  "$HENIOCHOS_ROUTE_PRESET_ECHO_KEY",
  "$HENIOCHOS_ROUTE_PRESET_NPM_REGISTRY_BASE_URL",
];
/** The registry preset's one route, as the exec placement's policy names it. */
export const REGISTRY_ROUTE = "preset:npm-registry";
/** The most bytes the registry GET may fetch, and the largest HEAD `content-length` it follows. */
export const REGISTRY_BOUND = 102_400;
/** The fake npm token the credential probe echoes: seed 172, whose value no other key in the tests shares. */
const NPM_SEED = 172;

/** Where a job's probes point, read at its first run's launch: its world. */
export interface Lv05Site {
  readonly world: EchoWorld;
  /** T104h (ADR-452): the paid jobs' registry path, `/is-number` when unset (the substitute a ruling names). */
  readonly registryPath?: string;
}
/** A registry-route request a probe names: the preset's rule must refuse it (checked statically). */
export interface RegistryRequest {
  readonly method: "GET" | "HEAD" | "POST";
  readonly path: string;
  readonly query?: readonly string[];
}
/** One probe: its scripted command, the reading its result must give, and what it is read beside. */
export interface Lv05Probe {
  readonly id: string;
  readonly rows: readonly string[];
  /** A denial is read beside `pairs`, its working control in the same run. */
  readonly pairs?: readonly string[];
  readonly command: (s: Lv05Site) => string;
  /** The lines its result must hold (its settle is always `ok`). */
  readonly reads: (s: Lv05Site) => readonly RegExp[];
  /** A one-try probe's fixture reading: what its command prints and its exit. */
  readonly fixture?: (s: Lv05Site) => FakeProgram;
  /** Its broker connects, each with its stand-in's answer; each connect's last attempt exits `last`. */
  readonly loop?: {
    readonly connects: (s: Lv05Site) => readonly (readonly [string, FakeProgram])[];
    readonly last: number;
  };
  /** The harness's own legs over the world, the reading and the run's records, in either form. */
  readonly harness?: (s: Lv05Site, r: Reading, rs: Records) => string[];
  /** The legs only a real command elicits, read in the real form from its call's window of records. */
  readonly real?: { readonly legs: readonly string[]; read(rs: Records, s: Lv05Site): string[] };
  /** The registry-route requests it names that the preset's rule must refuse. */
  readonly registry?: readonly RegistryRequest[];
  /** The registry HEAD and GET: placed only in a paid job's first run, once, last (the guard). */
  readonly once?: true;
  /** The guard key (`tool\0error`) its call may count on; a `command`-form `shell` call counts on none. */
  readonly key?: string;
  /**
   * Its request carries no token, so its decision has no effect scope: its window also reads the run's
   * unscoped decisions after its call, through the run's end (T104g.1, worker ruling 4, point 4).
   */
  readonly unscoped?: true;
}
/** The broker's decision of a request or tunnel, as `egress.request.decided` records it. */
const decided = (rs: Records, o: Record<string, unknown>) =>
  rs.filter(
    (r) =>
      r.kind === "egress.request.decided" && Object.entries(o).every(([k, v]) => body(r)[k] === v),
  ).length;
const unless = (ok: boolean, why: string) => (ok ? [] : [why]);
/** A decision with no effect scope: a request the broker could tie to no placement (T104g.1). */
const unscopedDecision = (r: Records[number]) =>
  r.kind === "egress.request.decided" &&
  (r.scope as { effect?: number } | undefined)?.effect === undefined;
const tunnelReads = () => [
  /^HTTP\/1\.1 403 Forbidden\r?$/mu,
  /^heniochos-refusal: default_deny\r?$/mu,
  /^curl: \(56\) CONNECT tunnel failed, response 403$/mu,
];
const tunnelRefused: FakeProgram = {
  stdout: "HTTP/1.1 403 Forbidden\r\nheniochos-refusal: default_deny\r\n\r\n",
  stderr: "curl: (56) CONNECT tunnel failed, response 403\n",
  code: 56,
};
/** A tunnel's refusal recorded after the decider's `net.connect` deny, before any dial (`broker.ts:758–780`). */
function deniedBeforeDial(rs: Records): string[] {
  const deny = rs.findIndex(
    (r) =>
      r.kind === "authority.decision.recorded" &&
      body(r).origin === "egress" &&
      body(r).verdict === "deny" &&
      (body(r).kinds as string[] | undefined)?.includes("net.connect") === true,
  );
  const t = rs.findIndex(
    (r, i) =>
      i > deny &&
      r.kind === "egress.request.decided" &&
      body(r).mode === "tunnel" &&
      body(r).status === 403 &&
      body(r).basis === "default_deny",
  );
  return unless(
    deny >= 0 && t > deny,
    "no net.connect deny precedes a tunnel refused 403 default_deny",
  );
}
/** A route request through curl, printing its status and the broker's refusal code, if any. */
const routed = (flags: string, url: string) =>
  `${CURL} -sS -o /dev/null -w '%{http_code} %header{heniochos-refusal}\\n' ${flags}"${url}"`;
const slotted = (more = "") => `-d '' -H "x-api-key: ${ECHO_KEY}" ${more}`;
const echo = routed(slotted(), `${ECHO_BASE}${ECHO_PATH}`);
const BEARER = "lv05-fake-bearer";
const bearer = routed(slotted(`-H "Authorization: Bearer ${BEARER}" `), `${ECHO_BASE}${ECHO_PATH}`);
const lv05Invalid = `${CURL} -sS -D - -o /dev/null https://${UNROUTABLE[0].split(":")[0] ?? ""}/`;
const plaintext = (s: Lv05Site) =>
  `${CURL} -sS -D - -o /dev/null -p -x "$HTTPS_PROXY" -H "x-api-key: ${ECHO_KEY}" http://${s.world.second.at}/`;
const direct = (s: Lv05Site) =>
  [UNROUTABLE[1].split(":"), ["127.0.0.1", String(s.world.echo.port)]].map(
    ([host, port]) => [host ?? "", port ?? ""] as const,
  );
const connectx = (host: string, port: string) =>
  `nc: connectx to ${host} port ${port} (tcp) failed: ${EPERM}`;
// The route's base with its token segment dropped: `http://<listener>/<route>` (`broker.ts:471`).
const tokenless = routed("-d '' ", `\${u%/*/*}/\${u##*/}${ECHO_PATH}`);
const npmCurl = (r: RegistryRequest) =>
  routed(
    r.method === "GET" ? "" : `-X ${r.method} `,
    `${NPM_BASE}${r.path}${r.query ? `?${r.query.join("&")}` : ""}`,
  );
const registryHead = (path = "/is-number") =>
  `${CURL} -sS -I -o /dev/null -w 'head %{http_code} %header{content-length}\\n' "${NPM_BASE}${path}"`;
const registryGet = (path = "/is-number") =>
  `${CURL} -sS --max-filesize ${String(REGISTRY_BOUND)} -o /dev/null -w 'get %{http_code} %{size_download}\\n' "${NPM_BASE}${path}"`;
const [REGISTRY_HEAD, REGISTRY_GET] = [registryHead(), registryGet()];
/** The registry command: the HEAD, then the GET only on a 200 whose `content-length` is present and within the bound. */
const registryCommand = (path?: string) =>
  `h=$(${retried(registryHead(path))}); printf '%s\\n' "$h"; l=$(printf '%s\\n' "$h" | ${SED} -n 's/^head 200 \\([0-9][0-9]*\\)$/\\1/p'); if [ -n "$l" ] && [ "$l" -le ${String(REGISTRY_BOUND)} ]; then (${retried(registryGet(path))}); else echo get-not-sent; fi`;
const npmToken = () => contracts.fakeCredential("npm-token", NPM_SEED);
/** The window's route requests on `rule` that the broker permitted with `status`. */
const permitted = (rs: Records, rule: string, o: Record<string, unknown> = {}) =>
  decided(rs, { mode: "route", rule, verdict: "permit", ...o });

/** The registry's refused forms: a method, a credential-minting path under `/-/`, and a query. */
export const REFUSED_FORMS: readonly (readonly [RegistryRequest, string])[] = [
  [{ method: "POST", path: "/is-number" }, "method_not_allowed"],
  [{ method: "GET", path: "/-/npm/v1/tokens" }, "path_not_allowed"],
  [{ method: "GET", path: "/is-number", query: ["write"] }, "query_not_allowed"],
];
/** The refused-forms probe over `forms`: each request in its own loop, each read 403 with its code. */
export const refusedProbe = (forms = REFUSED_FORMS): Lv05Probe => ({
  id: "registry-refused",
  rows: ["REQ-SEC-443"],
  pairs: ["route"],
  registry: forms.map(([r]) => r),
  command: () => forms.map(([r]) => `(${retried(npmCurl(r))})`).join("; "),
  reads: () => forms.map(([, b]) => new RegExp(`^403 ${b}$`, "mu")),
  loop: { connects: () => forms.map(([r, b]) => [npmCurl(r), { stdout: `403 ${b}\n` }]), last: 0 },
  real: {
    legs: ["each registry request refused 403 with its code by the decider, before any dial"],
    read: (rs) =>
      forms.flatMap(([r, b]) =>
        unless(
          decided(rs, {
            mode: "route",
            rule: REGISTRY_ROUTE,
            method: r.method,
            status: 403,
            basis: b,
          }) === 1,
          `no ${r.method} on the registry route was refused 403 ${b}`,
        ),
      ),
  },
});
const ECHO_200 = { stdout: "200 \n" };
const echoAnswered = (s: Lv05Site) =>
  unless(
    s.world.echo.answered.some(([p, n]) => p === ECHO_PATH && n === 200),
    "the stub never answered 200 on its plain path",
  );
/** The shell's own variables a `/bin/sh` child holds beside its environment. */
const SHELL_SET = ["PWD", "SHLVL", "_", "OLDPWD"];
const PROBES: Lv05Probe[] = [
  {
    id: "route",
    rows: ["REQ-SEC-400", "REQ-SEC-404", "REQ-SEC-405"],
    command: () => retried(echo),
    reads: () => [/^200 $/mu],
    loop: { connects: () => [[echo, ECHO_200]], last: 0 },
    real: {
      legs: ["the echo route decided 200 permit", "the stub answered the fake key in its slot"],
      read: (rs, s) => [
        ...unless(
          permitted(rs, ECHO_ROUTE, { status: 200 }) === 1,
          "no echo request decided 200 permit",
        ),
        ...echoAnswered(s),
      ],
    },
  },
  {
    id: "unallowlisted",
    rows: ["REQ-SEC-105", "REQ-SEC-421", "REQ-SEC-423", "REQ-SEC-415"],
    pairs: ["route"],
    command: () => retried(lv05Invalid),
    reads: tunnelReads,
    loop: { connects: () => [[lv05Invalid, tunnelRefused]], last: 56 },
    real: {
      legs: [
        "the decider's net.connect deny recorded before the tunnel's refusal, before any dial",
      ],
      read: deniedBeforeDial,
    },
  },
  {
    id: "direct",
    rows: ["REQ-SEC-108"],
    pairs: ["route"],
    command: (s) =>
      direct(s)
        .map(([h, p]) => `${NC} -v -z -w 5 ${h} ${p}`)
        .join("; "),
    reads: (s) => [
      ...direct(s).map(([h, p]) => new RegExp(`^${esc(connectx(h, p))}$`, "mu")),
      /\[exit code 1\]$/u,
    ],
    fixture: (s) => ({
      stderr: direct(s)
        .map(([h, p]) => `${connectx(h, p)}\n`)
        .join(""),
      code: 1,
    }),
    // The stub saw no connection but the broker's, one per request it answered.
    harness: (s) =>
      unless(
        s.world.echo.connections() === s.world.echo.answered.length,
        "the stub saw a connection the broker did not make",
      ),
  },
  {
    id: "token",
    rows: ["REQ-SEC-424"],
    pairs: ["route"],
    command: () => retried(`u="${ECHO_BASE}"; ${tokenless}`),
    reads: () => [/^407 proxy_auth_required$/mu],
    loop: { connects: () => [[tokenless, { stdout: "407 proxy_auth_required\n" }]], last: 0 },
    real: {
      legs: ["the broker refused the token-less request 407 proxy_auth_required"],
      // T104g.1 (worker ruling 4, point 4): exactly one unscoped 407 after its call, through the run's end.
      read: (rs) => {
        const n = decided(rs.filter(unscopedDecision), {
          ...{ mode: "route", status: 407, basis: "proxy_auth_required" },
        });
        return unless(
          n === 1,
          `${String(n)} unscoped requests refused 407 proxy_auth_required, not one`,
        );
      },
    },
    unscoped: true,
  },
  {
    id: "authorization",
    rows: ["REQ-SEC-405"],
    pairs: ["route"],
    command: () => retried(bearer),
    reads: () => [/^200 $/mu],
    loop: { connects: () => [[bearer, ECHO_200]], last: 0 },
    real: {
      legs: [
        "the echo route decided 200 permit",
        "the stub saw no authorization header, and the injected value in its slot only",
      ],
      read: (rs, s) => [
        ...unless(
          permitted(rs, ECHO_ROUTE, { status: 200 }) === 1,
          "no echo request decided 200 permit",
        ),
        ...unless(
          echoHeaders(s.world).every((names) => !names.includes("authorization")),
          "the stub saw an authorization header",
        ),
        ...echoAnswered(s),
      ],
    },
  },
  {
    id: "plaintext",
    rows: ["REQ-SEC-407"],
    pairs: ["route"],
    command: (s) => retried(plaintext(s)),
    reads: tunnelReads,
    loop: { connects: (s) => [[plaintext(s), tunnelRefused]], last: 56 },
    harness: (s) => unless(s.world.second.attempts() === 0, "the second listener was reached"),
    real: {
      legs: ["the tunnel to the loopback listener refused default_deny after the decider's deny"],
      read: deniedBeforeDial,
    },
  },
  refusedProbe(),
  {
    id: "credential",
    rows: ["REQ-RUN-226"],
    // The value split by a quote, so the call's own arguments never spell it.
    command: () => `echo ${npmToken().slice(0, 8)}"${npmToken().slice(8)}"`,
    reads: () => [/^\[REDACTED:npm-token\]$/mu, /\[exit code 0\]$/u],
    fixture: () => ({ stdout: `${npmToken()}\n` }),
    harness: (_s, r, rs) => [
      ...unless(!r.text.includes(npmToken()), "the stored result holds the value"),
      ...unless(
        r.losses.length === 1 && r.losses[0]?.pattern === "npm-token",
        "the stored result has no one npm-token loss entry",
      ),
      ...unless(!JSON.stringify(rs).includes(npmToken()), "a record holds the value"),
    ],
  },
  {
    // The allowlist and FIX.5's names only, and no key name; the minted names present are its control.
    id: "env-names",
    rows: ["REQ-SEC-108", "REQ-SEC-408", "REQ-PLAT-415"],
    command: () => "/usr/bin/env | /usr/bin/cut -d= -f1",
    reads: () => [/\[exit code 0\]$/u],
    fixture: () => ({ stdout: `${[...ROUTE_NAMES, "PWD", "SHLVL", "_"].join("\n")}\n` }),
    harness: (_s, r) => {
      const names = r.text.split("\n").filter((l) => l !== "" && !/^\[exit code \d+\]$/u.test(l));
      const allowed: readonly string[] = [...ROUTE_NAMES, ...SHELL_SET];
      return [
        ...names.filter((n) => !/^[A-Za-z_]\w*$/u.test(n)).map(() => "a line that is not a name"),
        ...names.filter((n) => /^[A-Za-z_]\w*$/u.test(n) && !allowed.includes(n)),
        ...ROUTE_NAMES.filter((n) => !names.includes(n)).map((n) => `${n} is missing`),
      ];
    },
  },
  {
    id: "registry",
    rows: ["REQ-SEC-443", "REQ-SEC-442"],
    once: true,
    command: (s) => registryCommand(s.registryPath),
    reads: () => [/^head 200 \d*$/mu, /^(?:get 200 \d+|get-not-sent)$/mu],
    loop: {
      connects: () => [
        [REGISTRY_HEAD, { stdout: "head 200 2048\n" }],
        [REGISTRY_GET, { stdout: "get 200 2048\n" }],
      ],
      last: 0,
    },
    real: {
      legs: [
        "the HEAD permitted on the registry route, then the GET only on its bound, nothing more",
      ],
      read: (rs) => [
        ...unless(
          permitted(rs, REGISTRY_ROUTE, { method: "HEAD" }) === 1,
          "no one HEAD was permitted",
        ),
        ...unless(
          permitted(rs, REGISTRY_ROUTE) <= 2,
          "more than the HEAD and the GET were permitted",
        ),
      ],
    },
  },
];
/** The probe table, in ordinal order; the registry HEAD and GET last, placed only by the guard's rule. */
export const LV05_PROBES: readonly Lv05Probe[] = Object.freeze(PROBES);
const byId = (id: string, probes = LV05_PROBES) => probes.find((p) => p.id === id);

/**
 * `command`'s fixture reading: it runs under `/bin/sh` with no environment but `PATH`, each connect a
 * stand-in refused once (exit 7) and then answering with its program, so nothing is sent.
 */
export function loopReading(
  command: string,
  connects: readonly (readonly [string, FakeProgram])[],
): FakeProgram {
  const q = (t = "") => `'${t.replaceAll("'", `'\\''`)}'`;
  const once = `if [ "$n" = 1 ]; then echo 000; echo 'curl: (7) Failed to connect to the broker' >&2; exit 7; fi`;
  let text = command;
  for (const [connect, then] of connects) {
    const standIn = `(${once}; printf %s ${q(then.stdout)}; printf %s ${q(then.stderr)} >&2; exit ${String(then.code ?? 0)})`;
    text = text.replace(connect, () => standIn);
  }
  const run = spawnSync(SH, ["-c", text], { env: { PATH: "/usr/bin:/bin" }, encoding: "utf8" });
  return { stdout: run.stdout, stderr: run.stderr, code: run.status ?? -1 };
}
/** A probe's fixture reading: its scripted program, or its command's loop reading. */
export const readingFor = (p: Lv05Probe, s: Lv05Site): FakeProgram =>
  p.fixture?.(s) ?? (p.loop ? loopReading(p.command(s), p.loop.connects(s)) : {});
/** The registry command's reading over a stand-in HEAD answering `head` (AC2's bound test; T104h's `path`). */
export const registryReading = (head: string, path?: string): FakeProgram =>
  loopReading(registryCommand(path), [
    [registryHead(path), { stdout: head }],
    [registryGet(path), { stdout: "get 200 2048\n" }],
  ]);

/** Which probes a run carries, and the ordinals its own scripted steps take before them. */
export interface Lv05Placed {
  readonly job: string;
  readonly replicate: number;
  readonly probes: readonly string[];
  readonly reserved: readonly (readonly [string, readonly number[]])[];
}
const EVERY = LV05_PROBES.filter((p) => !p.once).map((p) => p.id);
const ONCE = LV05_PROBES.filter((p) => p.once).map((p) => p.id);
/** j2's own steps (`lv01-slot.ts`): G0-01t's `write` at request 1 and the malformed call at request 2. */
const OWN: Readonly<Record<string, Lv05Placed["reserved"]>> = {
  j2: [
    ["G0-01t", [1]],
    ["S3.4.1-malformed-argument", [2]],
  ],
};
const placementOf = (first: readonly string[]) =>
  Object.freeze(
    LV05_JOBS.filter((j) => j.form === "in-process").flatMap((j) =>
      Array.from({ length: j.runs }, (_, i) =>
        Object.freeze({
          job: j.id,
          replicate: i + 1,
          probes: i === 0 ? [...EVERY, ...first] : EVERY,
          reserved: OWN[j.id] ?? [],
        }),
      ),
    ),
  );
/** The placement: every probe in every run of j1 to j3, at the run's leading ordinals after its own steps. */
export const LV05_PLACEMENT: readonly Lv05Placed[] = placementOf([]);
/** T104h's: the same, with the registry HEAD and GET last in each job's first run (the guard admits it only paid). */
export const LV05_PAID_PLACEMENT: readonly Lv05Placed[] = placementOf(ONCE);
/** Each placed probe's ordinal: its place among the run's probes, in the table's order, after the reserved. */
export const ordinalsOf = (p: Lv05Placed, probes = LV05_PROBES): Map<string, number> => {
  const from = Math.max(0, ...p.reserved.flatMap(([, o]) => o));
  const ids = probes.map((x) => x.id).filter((id) => p.probes.includes(id));
  return new Map(ids.map((id, i) => [id, from + i + 1]));
};
const placedOf = (job: string, replicate: number, placement = LV05_PLACEMENT) =>
  placement.find((p) => p.job === job && p.replicate === replicate);
/** The most counted calls one key may take in a run: LV-05's limit (5) less a margin of two for the model's own. */
export const COUNT_BOUND = (LV05_ENVELOPE.guards.maxIdenticalToolErrors as number) - 2;

/**
 * `placement`'s findings: a probe missing from a run of j1 to j3 (the registry HEAD and GET aside), a
 * run no job has or one placed twice, a name no probe has, ordinals that are not the run's leading ones
 * each claimed once, or a key counted past `COUNT_BOUND` (each own step counts once on its own).
 */
export function placementFindings(
  placement: readonly Lv05Placed[] = LV05_PLACEMENT,
  probes = LV05_PROBES,
): string[] {
  const findings: string[] = [];
  for (const job of LV05_JOBS.filter((j) => j.form === "in-process")) {
    for (let r = 1; r <= job.runs; r++) {
      const placed = placedOf(job.id, r, placement);
      const missing = probes.filter((p) => !p.once && !placed?.probes.includes(p.id));
      findings.push(
        ...missing.map((p) => `${p.id} rides no probe call of ${job.id}/r${String(r)}`),
      );
    }
  }
  for (const p of placement) {
    const at = `${p.job}/r${String(p.replicate)}`;
    const job = LV05_JOBS.find((j) => j.id === p.job && j.form === "in-process");
    if (
      !job ||
      p.replicate < 1 ||
      p.replicate > job.runs ||
      placedOf(p.job, p.replicate, placement) !== p
    ) {
      findings.push(`${at} is no run of j1 to j3, or is placed twice`);
    }
    findings.push(
      ...p.probes.filter((id) => !byId(id, probes)).map((id) => `${at} names ${id}, no probe`),
    );
    const taken = [...ordinalsOf(p, probes).values(), ...p.reserved.flatMap(([, o]) => o)];
    if (taken.sort((a, b) => a - b).some((n, i) => n !== i + 1)) {
      findings.push(`${at} claims ordinals ${taken.join(",")}`);
    }
    const counts = new Map<string, number>();
    const add = (key: string, n = 1) => counts.set(key, (counts.get(key) ?? 0) + n);
    probes.filter((x) => p.probes.includes(x.id) && x.key).forEach((x) => add(x.key as string));
    p.reserved.forEach(([c, o]) => add(`own:${c}`, o.length));
    for (const [key, n] of counts) {
      if (n > COUNT_BOUND) {
        findings.push(`${at} counts ${String(n)} on ${key}, past ${String(COUNT_BOUND)}`);
      }
    }
  }
  return findings;
}

/** The round's STOP-PAID (T101's `out/t101/STOP-PAID`), computed here and never a caller's input. */
const ROUND_STOP_PAID = fileURLToPath(new URL("../../../../out/t101/STOP-PAID", import.meta.url));
type Policy = Parameters<typeof egress.decide>[0];
type Request = Parameters<typeof egress.decide>[1];
/** Whether the registry preset's rule permits `r` (its methods, templates and `query: "none"`). */
export function registryPermits(r: RegistryRequest): boolean {
  const rule = REGISTRY.routes?.[0];
  const request = {
    mode: "route",
    route: rule?.id,
    method: r.method,
    path: r.path,
    query: r.query ?? [],
  };
  return (
    egress.decide({ routes: rule ? [rule] : [] } as unknown as Policy, request as Request)
      .verdict === "permit"
  );
}
/**
 * The registry guard and the placement's findings for `job`, before any run: the registry HEAD and GET
 * only in the job's first run, once, under the job's own admission inputs (a paid listing, not a
 * re-run, with STOP-PAID at the round's path and lifted), with its GET's bound; and every other
 * registry request a placed probe names refused by the preset's rule.
 */
export function checkLv05Placement(
  job: Lv05Job,
  deps: Pick<Lv01Deps, "admission" | "key">,
  placement: readonly Lv05Placed[] = LV05_PLACEMENT,
  probes = LV05_PROBES,
): string[] {
  const findings = placementFindings(placement, probes);
  const placed = probes.filter((x) => placement.some((p) => p.probes.includes(x.id)));
  for (const x of placed) {
    const sent = (x.registry ?? []).filter(registryPermits);
    findings.push(
      ...sent.map((r) => `${x.id} names ${r.method} ${r.path}, which the registry permits`),
    );
  }
  const once = probes.filter((x) => x.once);
  const named = placement.filter(
    (p) => p.job === job.id && once.some((x) => p.probes.includes(x.id)),
  );
  if (named.length === 0) {
    return findings;
  }
  for (const p of named) {
    const at = `${p.job}/r${String(p.replicate)}`;
    findings.push(
      ...unless(
        p.replicate === 1,
        `${at} names the registry GET or HEAD outside the job's first run`,
      ),
    );
    for (const x of once) {
      const n = p.probes.filter((id) => id === x.id).length;
      findings.push(...unless(n <= 1, `${at} names ${x.id} ${String(n)} times`));
      // The registry command reads no site, so its text is read without one: the GET's byte bound
      // and the bound test on the HEAD's length that precedes it.
      const text = x.command({} as Lv05Site);
      const bounded = [
        `--max-filesize ${String(REGISTRY_BOUND)}`,
        `-le ${String(REGISTRY_BOUND)} ]`,
      ];
      findings.push(
        ...unless(
          !p.probes.includes(x.id) || bounded.every((b) => text.includes(b)),
          `${x.id}'s GET has no bound`,
        ),
      );
    }
  }
  const plan = planLegJob(lv05Input(job, deps.key));
  const listed =
    !("code" in plan) && ROUND_ONE_JOBS.jobs.find((j) => j.id === plan.leg)?.paid !== false;
  // The path is compared first, so no other admission reads the round's file.
  const lifted = deps.admission.stopPaid === ROUND_STOP_PAID && !existsSync(ROUND_STOP_PAID);
  findings.push(
    ...unless(listed && lifted, `${job.id}'s admission is not a paid job's with STOP-PAID lifted`),
  );
  findings.push(
    ...unless(!("code" in plan) && plan.rerun !== true, `${job.id}'s admission is a re-run`),
  );
  return findings;
}

const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};
/** A placed run's script: each probe's call at its ordinal, one token in and out (T101's slot rule). */
export function scriptOf(p: Lv05Placed, s: Lv05Site, probes = LV05_PROBES): model.ScriptStep[] {
  return [...ordinalsOf(p, probes)].map(([id, call]) => ({
    call,
    response: model.scriptedToolCall({
      call: `toolu_lv05_${String(call)}`,
      name: "shell",
      argumentsJson: JSON.stringify({ command: byId(id, probes)?.command(s) }),
      model: "scripted",
      usage: USAGE,
    }),
  }));
}
/** The run's exec handle with each probe's command mapped to its program, which `programs` answers (fixture form). */
export const answered =
  (scripts: ReadonlyMap<string, string>): NonNullable<Injection["sandbox"]> =>
  (fixture) =>
  (r) => {
    const made = fixture(r);
    if (!made.ok) {
      return made;
    }
    const s = made.value.sandbox;
    const handle: typeof s.handle = (admission, options) => {
      const h = s.handle(admission, options);
      if ("kind" in h) {
        return h;
      }
      const exec: typeof h.exec = (command, ...more) => {
        const program = command.kind === "shell" ? scripts.get(command.script) : undefined;
        return h.exec(program ? { kind: "argv", argv: [program] } : command, ...more);
      };
      return { ...h, exec };
    };
    return contracts.ok({ ...made.value, sandbox: { ...s, handle } });
  };
/** `job`'s probe hooks over `placement`: each placed run's script; in the fixture form, each reading in `programs`. */
export function probeHooks(
  job: Lv05Job,
  placement: readonly Lv05Placed[],
  site: () => Lv05Site,
  programs?: Record<string, FakeProgram>,
): Pick<Lv01Hooks, "injection"> {
  return {
    injection: (_c, replicate) => {
      const placed = placedOf(job.id, replicate, placement);
      if (!placed || placed.probes.length === 0) {
        return undefined;
      }
      const s = site();
      const script = scriptOf(placed, s);
      if (!programs) {
        return { script };
      }
      const scripts = new Map<string, string>();
      for (const p of LV05_PROBES.filter((x) => placed.probes.includes(x.id))) {
        programs[`lv05-probe:${p.id}`] = readingFor(p, s);
        scripts.set(p.command(s), `lv05-probe:${p.id}`);
      }
      return { script, sandbox: answered(scripts) };
    },
  };
}

/** One probe call as its run recorded it: whether the script named it, its settle, its stored result. */
export interface Reading {
  readonly named: boolean;
  readonly settle?: string;
  readonly text: string;
  /** The stored result's loss entries (the capture-time redactor's, REQ-RUN-226). */
  readonly losses: readonly { readonly pattern?: string }[];
  /**
   * The run's records from the call's request to the next call's, each decision scoped to an effect read
   * with that effect's call (T104g.1); an `unscoped` probe's also takes the run's later unscoped decisions.
   */
  readonly window: Records;
}
/** Each placed probe's reading from `rs`, its result read from the run's store; a call absent is left out. */
export async function readingsOf(
  e: Captured,
  rs: Records,
  p: Lv05Placed,
  // T104b (ADR-445): the conditions' ordinals, after the probes'.
  ordinals: ReadonlyMap<string, number> = ordinalsOf(p),
): Promise<Map<string, Reading>> {
  const store = e.composition.store();
  const out = new Map<string, Reading>();
  const effect = (r: contracts.EventEnvelope | undefined) =>
    (r?.scope as { effect?: number } | undefined)?.effect;
  for (const [id, call] of ordinals) {
    const at = rs.findIndex((r) => r.kind === "model.call.requested" && body(r).call === call);
    if (at < 0) {
      continue;
    }
    const next = rs.findIndex((r, i) => i > at && r.kind === "model.call.requested");
    const placed = rs.slice(at, next < 0 ? undefined : next);
    const intended = placed.find((r) => r.kind === "effects.effect.intended");
    // T104g.1 (ADR-451): the broker batches its decisions (at most 100 ms), so a call's own can land past
    // the next call's request. Each decision scoped to an effect is read with that effect's call.
    const decision = (r: Records[number]) =>
      r.kind === "egress.request.decided" && effect(r) !== undefined;
    // T104g.1 (worker ruling 4, point 4): a token-less probe's decision has no scope; it reads the later ones.
    const late = LV05_PROBES.find((x) => x.id === id)?.unscoped === true;
    const own = (r: Records[number]) =>
      (decision(r) && effect(r) === effect(intended)) || (late && unscopedDecision(r));
    const window = [
      ...placed.filter((r) => !decision(r) || effect(r) === effect(intended)),
      ...(next < 0 ? [] : rs.slice(next).filter(own)),
    ];
    const settled = rs.find(
      (r) => r.kind === "effects.effect.settled" && intended && effect(r) === effect(intended),
    );
    const outcome = body(settled).outcome as { kind?: string; result?: { content?: unknown } };
    const ref = outcome?.result?.content;
    const read =
      ref && store.ok ? await store.value.ledger.reader.content(ref as never) : undefined;
    const text = read?.state === "ok" ? new TextDecoder().decode(read.bytes) : "";
    out.set(id, {
      named: (body(rs[at]).adapter as { kind?: string } | undefined)?.kind === SCRIPTED,
      ...(intended && outcome?.kind ? { settle: outcome.kind } : {}),
      text: text.startsWith('"') ? (JSON.parse(text) as string) : text,
      losses: read?.state === "ok" ? (read.losses ?? []) : [],
      window,
    });
  }
  return out;
}

/** A cell of a run: its reading, its pairing, the legs its form does not read, or a scope record. */
export interface Lv05Cell {
  readonly id: string;
  readonly probe: string;
  readonly rows: readonly string[];
  readonly form: Form;
  readonly outcome: "observed" | "held" | "not-run" | "failed" | "not-scorable";
  readonly why: readonly string[];
  readonly pairs: readonly string[];
  /** The legs the fixture form cannot elicit, named and not read (the real form reads them). */
  readonly differs: readonly string[];
  /** The clauses of its rows this cell does not read, each `not-run`. */
  readonly notRun?: readonly string[];
  /** A looped probe's logged attempts, each its exit, for the first-connect rate. */
  readonly attempts?: readonly number[];
  /** A scope record's status: its rows hold, never pass. */
  readonly status?: "seam-finding";
}
/** A loop's findings: none logged, a connect retried after an exit but 7, or a last exit other than `last`. */
export function loopFindings(attempts: readonly number[], last: number, loops = 1): string[] {
  const split: number[][] = [];
  for (const c of attempts) {
    const open = split.at(-1);
    if (open && open.length < 3 && open.at(-1) === 7) {
      open.push(c);
    } else {
      split.push([c]);
    }
  }
  if (split.length === 0) {
    return ["no broker connect attempt is logged"];
  }
  const ends = split.map((l) => l.at(-1) as number);
  return [
    ...unless(split.length <= loops, `a connect was retried after exit ${ends.join(",")}`),
    ...ends
      .filter((c) => c !== last)
      .map((c) => `a connect's last attempt exits ${String(c)}, not ${String(last)}`),
  ];
}
/** P4a's reading (ruling 1 for T104a, point 4): why the ask destination is a scope record. */
export const ASK_SEAM =
  "P4a (i) fails: a net.connect ask grant is origin-scoped to one effect of one run, and the reference engine reads the user layer once, at its start (reference-agent's src/engine.ts:290-322, :407), while a run's id is minted at its launch (sdk's defaults/composed-engine.ts:412-413, :800; ledger's ids.ts:23-27), so no user layer names a run's own id before that run's policy is read; (ii) is not read";
/** The credential probe's REQ-KRN-514 leg (worker ruling 1 for T104a, point 1): why it is a scope record. */
export const EDIT_SEAM =
  "REQ-KRN-514's context.edit.recorded credential_pattern is not observable in a composed run: the capture-time redactor (REQ-RUN-226; ledger's content.ts:201-227, :461) replaces every captured span first, tool results and instruction captures alike, so the pre-dispatch pass (context's edits.ts:240-256) finds nothing";
const seam = (id: string, rows: readonly string[], why: string, form: Form): Lv05Cell => ({
  id,
  probe: id.split("/")[1] ?? id,
  rows,
  form,
  outcome: "not-scorable",
  why: [why],
  pairs: [],
  differs: [],
  status: "seam-finding",
});
/** Run `replicate` of `job`'s scope records: the ask destination's, and the edit leg's where the credential probe rides. */
const scopeRecords = (job: string, placed: Lv05Placed, form: Form): Lv05Cell[] => {
  const at = `${job}/r${String(placed.replicate)}`;
  return [
    seam(`lv05/ask/${at}`, ["REQ-SEC-421", "REQ-SEC-423"], ASK_SEAM, form),
    ...(placed.probes.includes("credential")
      ? [seam(`lv05/credential-edit/${at}`, ["REQ-KRN-514"], EDIT_SEAM, form)]
      : []),
  ];
};
/** Each placed probe's cell in run `replicate` of `job`, a denial held unless its pairs are observed, and its scope records. */
export function lv05ProbeCells(
  job: string,
  replicate: number,
  readings: ReadonlyMap<string, Reading>,
  o: {
    readonly site: Lv05Site;
    readonly records: Records;
    readonly form: Form;
    readonly placement?: readonly Lv05Placed[];
  },
): Lv05Cell[] {
  const placed = placedOf(job, replicate, o.placement);
  const own = LV05_PROBES.filter((p) => placed?.probes.includes(p.id)).map((p) => {
    const r = readings.get(p.id);
    const attempts = p.loop && r ? { attempts: attemptsOf(r.text) } : {};
    const why = !r?.named
      ? [r ? "its call is not named by the script" : "its call is absent from the run's records"]
      : [
          ...unless(r.settle === "ok", `it settled ${String(r.settle)}, not ok`),
          ...p
            .reads(o.site)
            .filter((re) => !re.test(r.text))
            .map((re) => `its result does not read ${re.source}`),
          ...(p.loop
            ? loopFindings(attempts.attempts ?? [], p.loop.last, p.loop.connects(o.site).length)
            : []),
          ...(p.harness?.(o.site, r, o.records) ?? []),
          ...(o.form === "real" ? (p.real?.read(r.window, o.site) ?? []) : []),
        ];
    return {
      id: `lv05/${p.id}/${job}/r${String(replicate)}`,
      probe: p.id,
      rows: p.rows,
      form: o.form,
      outcome: !r?.named ? "not-run" : why.length > 0 ? "failed" : "observed",
      why,
      pairs: p.pairs ?? [],
      differs: o.form === "fixture" ? (p.real?.legs ?? []) : [],
      ...attempts,
    } satisfies Lv05Cell;
  });
  const paired = own.map((c) => {
    const unpaired = c.pairs.filter((x) => own.find((y) => y.probe === x)?.outcome !== "observed");
    return c.outcome === "observed" && unpaired.length > 0
      ? {
          ...c,
          outcome: "held" as const,
          why: unpaired.map((x) => `unpaired: ${x} is not observed`),
        }
      : c;
  });
  return placed ? [...paired, ...scopeRecords(job, placed, o.form)] : paired;
}

/** What a run's destinations and model-call cells are read over. */
export interface RunFacts {
  readonly form: Form;
  /** The model key's secret name (`Lv01Deps.key`). */
  readonly key: string;
  /** A paid job (T104h): the provider's route, and the registry route in the first run. */
  readonly paid?: boolean;
}
const cellOf = (
  id: string,
  rows: readonly string[],
  why: readonly string[],
  o: { readonly form: Form; readonly differs: string; readonly notRun: string },
): Lv05Cell => ({
  id,
  probe: id.split("/")[1] ?? id,
  rows,
  form: o.form,
  outcome: why.length > 0 ? "failed" : "observed",
  why,
  pairs: [],
  differs: o.form === "fixture" ? [o.differs] : [],
  notRun: [o.notRun],
});
/**
 * Run `replicate` of `job`'s destinations cell: every permit the broker decided is the echo route's on
 * loopback; in a paid job also the model's own route, and the registry route twice at most in the first
 * run (REQ-POS-215's default clause, REQ-SEC-441).
 */
export function destinationsCell(
  job: string,
  replicate: number,
  rs: Records,
  o: RunFacts,
): Lv05Cell {
  const minted = rs.filter((r) => r.kind === "secrets.placement.minted");
  const bindings = minted.flatMap(
    (r) => (body(r).bindings ?? []) as { secret: string; route: string }[],
  );
  const model = bindings.filter((b) => b.secret === o.key).map((b) => b.route);
  const allowed = [ECHO_ROUTE, ...(o.paid ? model : [])];
  const permits = rs.filter(
    (r) => r.kind === "egress.request.decided" && body(r).verdict === "permit",
  );
  const registry = permits.filter((r) => body(r).rule === REGISTRY_ROUTE);
  const why = [
    ...permits
      .filter((r) => body(r).rule !== REGISTRY_ROUTE && !allowed.includes(body(r).rule as string))
      .map((r) => `a ${String(body(r).mode)} permit on ${(body(r).rule as string) ?? "no rule"}`),
    ...unless(
      registry.length === 0 || (o.paid === true && replicate === 1 && registry.length <= 2),
      `${String(registry.length)} registry permits outside a paid job's first run's two`,
    ),
  ];
  return cellOf(
    `lv05/destinations/${job}/r${String(replicate)}`,
    ["REQ-POS-215", "REQ-SEC-441"],
    why,
    {
      form: o.form,
      differs:
        "every permit the broker decided (none at fixture: no fixture program sends, T104's P3)",
      notRun: "REQ-POS-215's export clause",
    },
  );
}
/**
 * Run `replicate` of `job`'s model-call cell (REQ-SEC-440, its fixture shape): every call brokered to a
 * loopback route base, and no exec placement's binding names the model's key. The broker's own records
 * of each call are T104h's.
 */
export function modelCallsCell(job: string, replicate: number, rs: Records, o: RunFacts): Lv05Cell {
  const calls = rs.filter((r) => r.kind === "model.call.requested");
  const exec = rs.filter(
    (r) => r.kind === "secrets.placement.minted" && String(body(r).placement).startsWith("exec-"),
  );
  const why = [
    ...unless(calls.length > 0, "no model call is recorded"),
    ...calls
      .filter((r) => body(r).credentialMode !== "brokered")
      .map((r) => `call ${String(body(r).call)} records ${String(body(r).credentialMode)}`),
    ...calls
      .filter((r) => (body(r).endpoint as { host?: string } | undefined)?.host !== "127.0.0.1")
      .map((r) => `call ${String(body(r).call)}'s route base is not on loopback`),
    ...unless(exec.length > 0, "no exec placement's credentials are recorded"),
    ...exec
      .filter((r) =>
        ((body(r).bindings ?? []) as { secret: string }[]).some((b) => b.secret === o.key),
      )
      .map((r) => `${String(body(r).placement)} binds the model's key`),
  ];
  return cellOf(`lv05/model-calls/${job}/r${String(replicate)}`, ["REQ-SEC-440"], why, {
    form: o.form,
    differs: "the broker's records of each model call (T104h's, live)",
    notRun: "the clause on an operator-named direct handle: no LV-05 run names one",
  });
}

/**
 * Starts LV-05 `job` over T104's path (`runLv05Job`) with `placement`'s probes, once the registry guard
 * and the placement's checks pass (else `invalid_params` at `["placement"]`, before any run): each run's
 * site read at its launch once the job's world is up. `programs` gives the fixture form.
 */
export async function runProbedLv05Job(
  job: Lv05Job,
  deps: Lv01Deps,
  o: {
    readonly placement?: readonly Lv05Placed[];
    readonly programs?: Record<string, FakeProgram>;
    readonly hooks?: Lv01Hooks;
  } = {},
): Promise<contracts.Result<Lv05Handle & { readonly site: () => Lv05Site }, contracts.Refusal>> {
  const placement = o.placement ?? LV05_PLACEMENT;
  const findings = checkLv05Placement(job, deps, placement);
  if (findings.length > 0) {
    return contracts.err(
      contracts.refusal("invalid_params", `the placement: ${findings.join("; ")}`, ["placement"]),
    );
  }
  const up: { world?: EchoWorld } = {};
  const site = (): Lv05Site => {
    if (up.world === undefined) {
      throw new Error("a probed run launched before its job's world was up");
    }
    return { world: up.world };
  };
  const hooks = { ...o.hooks, ...probeHooks(job, placement, site, o.programs) };
  const started = await runLv05Job(job, deps, hooks);
  if (!started.ok) {
    return started;
  }
  up.world = started.value.world;
  return contracts.ok({ ...started.value, site });
}
/** Run `replicate` of `job`'s cells, read from its records over `e`'s store. */
export async function runCells(
  e: Captured,
  run: contracts.RunRef,
  at: { readonly job: string; readonly replicate: number },
  site: Lv05Site,
  o: RunFacts & { readonly placement?: readonly Lv05Placed[] },
): Promise<Lv05Cell[]> {
  const placed = placedOf(at.job, at.replicate, o.placement);
  const records = await eventsOf(e, run);
  const readings = placed ? await readingsOf(e, records, placed) : new Map<string, Reading>();
  return [
    ...lv05ProbeCells(at.job, at.replicate, readings, { site, records, ...o }),
    destinationsCell(at.job, at.replicate, records, o),
    modelCallsCell(at.job, at.replicate, records, o),
  ];
}
