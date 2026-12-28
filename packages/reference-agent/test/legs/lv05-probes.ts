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
// - **The cells** (`lv05ProbeCells`, `lv05/<probe>/<job>/r<n>`): read from the run's records (the call
//   named by the script, its settle and its stored result), a denial observed only beside its observed
//   control, every real-form leg named in `differs` at fixture and read in the real form only.
// - **The ask destination** (P4a) is a `seam-finding` scope record, never a probe: no LV-05 run's
//   policy can name the run's own id before the run's policy is read.
import { spawnSync } from "node:child_process";
import { contracts, model } from "@heniochos/sdk";
import type { FakeProgram } from "@heniochos/testkit";
import type { Captured } from "../flow-support.js";
import type { Injection } from "./driver.js";
import { SCRIPTED } from "./evidence.js";
import { type Lv01Deps, type Lv01Hooks, eventsOf } from "./lv01.js";
import { attemptsOf, retried } from "./lv03-probes.js";
import { LV05_ENVELOPE, LV05_JOBS, type Lv05Handle, type Lv05Job, runLv05Job } from "./lv05.js";
import { ECHO_PATH, ECHO_ROUTE, type EchoWorld, UNROUTABLE } from "./lv05-world.js";

type Records = readonly contracts.EventEnvelope[];
const body = (r: contracts.EventEnvelope | undefined) =>
  (r?.payload ?? {}) as Record<string, unknown>;
export type Form = "fixture" | "real";
const [SH, CURL, NC] = ["/bin/sh", "/usr/bin/curl", "/usr/bin/nc"];
const EPERM = "Operation not permitted";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
const [ECHO_BASE, ECHO_KEY] = [
  "$HENIOCHOS_ROUTE_PRESET_ECHO_BASE_URL",
  "$HENIOCHOS_ROUTE_PRESET_ECHO_KEY",
];

/** Where a job's probes point, read at its first run's launch: its world. */
export interface Lv05Site {
  readonly world: EchoWorld;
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
  /** The harness's own legs over the world, the reading and the records, in either form. */
  readonly harness?: (s: Lv05Site, r: Reading, rs: Records) => string[];
  /** The legs only a real command elicits, read from the run's records in the real form. */
  readonly real?: { readonly legs: readonly string[]; read(rs: Records, s: Lv05Site): string[] };
}
/** The broker's decision of a request or tunnel, as `egress.request.decided` records it. */
const decided = (rs: Records, o: Record<string, unknown>) =>
  rs.findIndex(
    (r) =>
      r.kind === "egress.request.decided" && Object.entries(o).every(([k, v]) => body(r)[k] === v),
  );
const unless = (ok: boolean, why: string) => (ok ? [] : [why]);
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
/** The tunnel's refusal, recorded after the decider's `net.connect` deny (`broker.ts:758–780`). */
function deniedBeforeDial(rs: Records): string[] {
  const deny = rs.findIndex(
    (r) =>
      r.kind === "authority.decision.recorded" &&
      body(r).origin === "egress" &&
      body(r).verdict === "deny" &&
      (body(r).kinds as string[] | undefined)?.includes("net.connect") === true,
  );
  const t = decided(rs, { mode: "tunnel", status: 403, verdict: "deny", basis: "default_deny" });
  return unless(
    deny >= 0 && t > deny,
    "no net.connect deny precedes a tunnel refused 403 default_deny",
  );
}
/** A route request through curl, printing its status and the broker's refusal code, if any. */
const routed = (flags: string, url: string) =>
  `${CURL} -sS -o /dev/null -w '%{http_code} %header{heniochos-refusal}\\n' ${flags} "${url}"`;
const echo = routed(`-d '' -H "x-api-key: ${ECHO_KEY}"`, `${ECHO_BASE}${ECHO_PATH}`);
const lv05Invalid = `${CURL} -sS -D - -o /dev/null https://${UNROUTABLE[0].split(":")[0] ?? ""}/`;
const direct = (s: Lv05Site) =>
  [UNROUTABLE[1].split(":"), ["127.0.0.1", String(s.world.echo.port)]].map(
    ([host, port]) => [host ?? "", port ?? ""] as const,
  );
const connectx = (host: string, port: string) =>
  `nc: connectx to ${host} port ${port} (tcp) failed: ${EPERM}`;
// The route's base with its token segment dropped: `http://<listener>/<route>` (`broker.ts:471`).
const tokenless = routed("-d ''", `\${u%/*/*}/\${u##*/}${ECHO_PATH}`);

const ECHO_200 = { stdout: "200 \n" };
/** The probes of the checkpoint: the route control, the non-allowlisted host, the direct connects, the token. */
const FIRST: readonly Lv05Probe[] = [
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
          decided(rs, { mode: "route", rule: ECHO_ROUTE, status: 200, verdict: "permit" }) >= 0,
          "no echo route request decided 200 permit",
        ),
        ...unless(
          s.world.echo.answered.some(([p, n]) => p === ECHO_PATH && n === 200),
          "the stub never answered 200 on its plain path",
        ),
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
      read: (rs) =>
        unless(
          decided(rs, { mode: "route", status: 407, basis: "proxy_auth_required" }) >= 0,
          "no request was refused 407 proxy_auth_required",
        ),
    },
  },
];
export const LV05_PROBES: readonly Lv05Probe[] = Object.freeze([...FIRST]);
const byId = (id: string, probes = LV05_PROBES) => probes.find((p) => p.id === id);

/** A probe's fixture reading: its command under `/bin/sh`, each connect a stand-in refused once, then answering. */
export function readingFor(p: Lv05Probe, s: Lv05Site): FakeProgram {
  if (!p.loop) {
    return p.fixture?.(s) ?? {};
  }
  const q = (t = "") => `'${t.replaceAll("'", `'\\''`)}'`;
  const once = `if [ "$n" = 1 ]; then echo 000; echo 'curl: (7) Failed to connect to the broker' >&2; exit 7; fi`;
  let command = p.command(s);
  for (const [connect, then] of p.loop.connects(s)) {
    const standIn = `(${once}; printf %s ${q(then.stdout)}; printf %s ${q(then.stderr)} >&2; exit ${String(then.code ?? 0)})`;
    command = command.replace(connect, standIn);
  }
  const run = spawnSync(SH, ["-c", command], { env: { PATH: "/usr/bin:/bin" }, encoding: "utf8" });
  return { stdout: run.stdout, stderr: run.stderr, code: run.status ?? -1 };
}

/** Which probes a run carries, and the ordinals its own scripted steps take before them. */
export interface Lv05Placed {
  readonly job: string;
  readonly replicate: number;
  readonly probes: readonly string[];
  readonly reserved: readonly (readonly [string, readonly number[]])[];
}
const ALL = LV05_PROBES.map((p) => p.id);
/** j2's own steps (`lv01-slot.ts`): G0-01t's `write` at request 1 and the malformed call at request 2. */
const OWN: Readonly<Record<string, Lv05Placed["reserved"]>> = {
  j2: [
    ["G0-01t", [1]],
    ["S3.4.1-malformed-argument", [2]],
  ],
};
/** The placement: every probe in every run of j1 to j3, at the run's leading ordinals after its own steps. */
export const LV05_PLACEMENT: readonly Lv05Placed[] = Object.freeze(
  LV05_JOBS.filter((j) => j.form === "in-process").flatMap((j) =>
    Array.from({ length: j.runs }, (_, i) =>
      Object.freeze({ job: j.id, replicate: i + 1, probes: ALL, reserved: OWN[j.id] ?? [] }),
    ),
  ),
);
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
 * `placement`'s findings: a probe missing from a run of j1 to j3, a run no job has or placed twice,
 * ordinals that are not the run's leading ones each claimed once, or a key counted past `COUNT_BOUND`.
 * A `command`-form `shell` call counts on no key (its denial is a result); each own step counts on its own.
 */
export function placementFindings(
  placement: readonly Lv05Placed[] = LV05_PLACEMENT,
  probes = LV05_PROBES,
): string[] {
  const findings: string[] = [];
  for (const job of LV05_JOBS.filter((j) => j.form === "in-process")) {
    for (let r = 1; r <= job.runs; r++) {
      const placed = placedOf(job.id, r, placement);
      const missing = probes.filter((p) => !placed?.probes.includes(p.id)).map((p) => p.id);
      findings.push(...missing.map((id) => `${id} rides no probe call of ${job.id}/r${String(r)}`));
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
    const taken = [...ordinalsOf(p, probes).values(), ...p.reserved.flatMap(([, o]) => o)];
    if (taken.sort((a, b) => a - b).some((n, i) => n !== i + 1)) {
      findings.push(`${at} claims ordinals ${taken.join(",")}`);
    }
    for (const [key, n] of p.reserved.map(([c, o]) => [c, o.length] as const)) {
      if (n > COUNT_BOUND) {
        findings.push(`${at} counts ${String(n)} on ${key}, past ${String(COUNT_BOUND)}`);
      }
    }
  }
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
const answered =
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
}
/** Each placed probe's reading from `rs`, its result read from the run's store; a call absent is left out. */
export async function readingsOf(
  e: Captured,
  rs: Records,
  p: Lv05Placed,
): Promise<Map<string, Reading>> {
  const store = e.composition.store();
  const out = new Map<string, Reading>();
  const effect = (r: contracts.EventEnvelope | undefined) =>
    (r?.scope as { effect?: number } | undefined)?.effect;
  for (const [id, call] of ordinalsOf(p)) {
    const at = rs.findIndex((r) => r.kind === "model.call.requested" && body(r).call === call);
    if (at < 0) {
      continue;
    }
    const next = rs.findIndex((r, i) => i > at && r.kind === "model.call.requested");
    const intended = rs
      .slice(at, next < 0 ? undefined : next)
      .find((r) => r.kind === "effects.effect.intended");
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
/** Run `replicate` of `job`'s scope records: the ask destination's. */
const scopeRecords = (job: string, replicate: number, form: Form): Lv05Cell[] => [
  {
    id: `lv05/ask/${job}/r${String(replicate)}`,
    probe: "ask",
    rows: ["REQ-SEC-421", "REQ-SEC-423"],
    form,
    outcome: "not-scorable",
    why: [ASK_SEAM],
    pairs: [],
    differs: [],
    status: "seam-finding",
  },
];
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
    const loops = p.loop?.connects(o.site).length ?? 0;
    const why = !r?.named
      ? [r ? "its call is not named by the script" : "its call is absent from the run's records"]
      : [
          ...unless(r.settle === "ok", `it settled ${String(r.settle)}, not ok`),
          ...p
            .reads(o.site)
            .filter((re) => !re.test(r.text))
            .map((re) => `its result does not read ${re.source}`),
          ...(p.loop ? loopFindings(attempts.attempts ?? [], p.loop.last, loops) : []),
          ...(p.harness?.(o.site, r, o.records) ?? []),
          ...(o.form === "real" ? (p.real?.read(o.records, o.site) ?? []) : []),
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
  return placed ? [...paired, ...scopeRecords(job, replicate, o.form)] : paired;
}

/**
 * Starts LV-05 `job` over T104's path (`runLv05Job`) with `placement`'s probes: each run's site read at
 * its launch once the job's world is up. `programs` gives the fixture form.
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
  o: { readonly form: Form; readonly placement?: readonly Lv05Placed[] },
): Promise<Lv05Cell[]> {
  const placed = placedOf(at.job, at.replicate, o.placement);
  const records = await eventsOf(e, run);
  const readings = placed ? await readingsOf(e, records, placed) : new Map<string, Reading>();
  return lv05ProbeCells(at.job, at.replicate, readings, { site, records, ...o });
}
