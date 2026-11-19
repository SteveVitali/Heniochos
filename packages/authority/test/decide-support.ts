// Fixtures for T55's decide, decision-point and census tests and kit cases: a run admitted through
// `createAuthority` over a fake backend (T49's support), synthetic proposed effects and decision
// contexts. Every id, digest and path is fictitious; no command string is ever executed.
import type { ContentRef, RecordRef, RunRef } from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  DecisionContext,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import {
  POLICY_SCHEMA,
  type RunAdmission,
  type RunAuthority,
  createAuthority,
} from "@heniochos/authority";
import {
  BROKER,
  EXEC,
  FACTS,
  ROOTS,
  STORE,
  WORK,
  fakeBackend,
  headerSeam,
  ids,
} from "./admission-support.js";

export const RUN = { scope: STORE, run: "run-1" } as unknown as RunRef;
export const cref = (c: string): ContentRef =>
  ({
    origin: STORE,
    erasureScope: "conv-1",
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;
const paths = (include: string[], except: string[] = []) => ({ include, except });
/** Requirements in `capability@2` normal form. */
export const R = {
  read: (p = "/fixture/data/a.txt") =>
    ({ kind: "fs.read", scope: { paths: paths([p]) } }) as CapabilityRequirement,
  write: (p = `${WORK}/out/a.txt`) =>
    ({ kind: "fs.write", scope: { paths: paths([p]), mode: "modify" } }) as CapabilityRequirement,
  exec: (commands: unknown = "opaque") =>
    ({
      kind: "exec",
      scope: { program: "bash", commands, cwd: paths([`${WORK}/**`]), network: "none", pty: false },
    }) as CapabilityRequirement,
  fetch: (host = "api.example.org:443") =>
    ({ kind: "net.fetch", scope: { hosts: [host], methods: ["GET"] } }) as CapabilityRequirement,
  connect: (host = "unlisted.example.net") =>
    ({
      kind: "net.connect",
      scope: { host, port: 443, protocol: "https", origin: { run: RUN, ordinal: 1 } },
    }) as CapabilityRequirement,
  weaken: () =>
    ({
      kind: "sandbox.weaken",
      scope: { mode: "network-direct", placement: "exec" },
    }) as CapabilityRequirement,
};
/** Grants as an operator policy states them. */
export const GR = {
  read: {
    kind: "fs.read",
    scope: { paths: paths(["/fixture/data/**"], ["/fixture/data/private/**"]) },
    mode: "permit",
    id: "read",
  },
  readAsk: {
    kind: "fs.read",
    scope: { paths: paths(["/fixture/data/**"]) },
    mode: "ask",
    id: "read-ask",
  },
  write: {
    kind: "fs.write",
    scope: { paths: paths([`${WORK}/out/**`]), mode: "modify" },
    mode: "permit",
    id: "write",
  },
  exec: {
    kind: "exec",
    scope: {
      program: "bash",
      commands: "opaque",
      cwd: paths([`${WORK}/**`]),
      network: "none",
      pty: false,
    },
    mode: "permit",
    id: "exec",
  },
  fetch: {
    kind: "net.fetch",
    scope: { hosts: ["api.example.org:443"], methods: ["GET"] },
    mode: "permit",
    id: "fetch",
  },
} as const;
export const FORBID = {
  kind: "fs.read",
  scope: { paths: paths(["/fixture/data/secret/**"]) },
  id: "no-secret",
} as const;

/** Admits run-1 under an operator policy of `grants` and `forbid`, unmatched requirements asking or denied. */
export async function admitRun(
  grants: readonly object[],
  o: {
    readonly forbid?: readonly object[];
    readonly unmatched?: "ask" | "deny";
    readonly factory?: typeof createAuthority;
  } = {},
): Promise<RunAuthority> {
  const seam = headerSeam();
  const document = {
    schema: POLICY_SCHEMA,
    grants,
    forbid: o.forbid ?? [],
    ...(o.unmatched ? { defaults: { unmatched: o.unmatched } } : {}),
  };
  const a = (o.factory ?? createAuthority)(
    { policies: [{ layer: "operator", document }], roots: ROOTS, broker: BROKER },
    { store: STORE, ids: ids(), header: seam.header, append: seam.append, egress: () => [] },
  );
  if (!a.ok) {
    throw new Error(a.error.code);
  }
  const r = await a.value.admit({
    runId: "run-1",
    facts: FACTS,
    placements: [EXEC],
    backend: fakeBackend(),
  } as RunAdmission);
  if (!r.ok) {
    throw new Error(r.error.refusal.code);
  }
  return r.value;
}

/** A proposed effect of `requirements`, ordinal `n`, class `cls` and argument digest `args`. */
export const effect = (
  requirements: readonly CapabilityRequirement[],
  cls = "observe",
  n = 1,
  over: Partial<Record<keyof ProposedEffect, unknown>> = {},
): ProposedEffect =>
  ({
    effect: { run: RUN, ordinal: n },
    args: cref("a"),
    argsDigest: `hmac-sha256:${"d".repeat(64)}`,
    requirements,
    origin: "model",
    effectClass: cls,
    preview: cref("f"),
    mediation: { origin: "mediated", placement: "host", coverage: [] },
    ...over,
  }) as unknown as ProposedEffect;
/** The decision context of run-1's principal: attached with a human approver unless `over` says otherwise. */
export const context = (
  over: Partial<Record<keyof DecisionContext, unknown>> = {},
): DecisionContext =>
  ({
    run: RUN,
    principal: "p-1",
    residency: "attached",
    approverEligibility: "human",
    generation: {
      storeEpoch: 0,
      session: 1,
      principalPolicy: 1,
      grants: 1,
      writer: 1,
      scopeFreeze: 0,
      placement: 0,
    },
    evaluatedAt: "2026-11-16T12:00:00.000Z",
    policy: {
      schema: { id: "heniochos/policy@1", digest: `sha256:${"2".repeat(64)}` },
      digest: `sha256:${"3".repeat(64)}`,
    },
    budgetAccount: { scope: STORE, account: "acct-1" },
    taintFacts: [],
    ...over,
  }) as unknown as DecisionContext;
export const BOUND = {
  stream: { kind: "run", ref: RUN },
  seq: 2,
  hash: `sha256:${"b".repeat(64)}`,
} as unknown as RecordRef;
export const CONFIG = { approvalDeadlineMs: 900_000, permitTtlMs: 60_000 } as const;
/** All orderings of `xs`. */
export const permutations = <T>(xs: readonly T[]): T[][] =>
  xs.length <= 1
    ? [[...xs]]
    : xs.flatMap((x, i) =>
        permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
      );
