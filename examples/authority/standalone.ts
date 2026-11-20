// Adopting the `authority` part with no other Heniochos part (REQ-SEC-205): a hand-rolled loop gets
// recorded decisions, the floor and approvals bound to the call. The host configures `createAuthority`
// with its operator policy and protected roots and injects every seam: an in-memory sink takes the bound
// grants and each decision's drafts. Each call is proposed as an effect and decided by the run's decision
// point; a tool never reaches the loop's files directly, only through a handle bound to one path and the
// rights its grant names, and each use is checked by the guard. An ask's approval binds its call: the
// approved authorization serves that call once and no other. No kernel, composer or server is loaded.
import type { ContentRef, RecordRef, Refusal, RunRef, StoreScope } from "@heniochos/contracts";
import { refusal } from "@heniochos/contracts";
import type {
  Authorization,
  CapabilityRequirement,
  DecisionContext,
  ProposedEffect,
  ProtectedRoot,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  POLICY_SCHEMA,
  createAuthority,
  createDecisionPoint,
  decomposeCommand,
  execCommands,
} from "@heniochos/authority";

const STORE = {
  deployment: "dep-ex",
  tenant: "ten-ex",
  store: "store-ex",
  storeEpoch: 0,
} as StoreScope;
const RUN = { scope: STORE, run: "run-1" } as RunRef;
const paths = (p: string) => ({ include: [p], except: [] });
/** A grant names its resource and its rights together: the kind is the right, the scope the resource. */
const POLICY = {
  schema: POLICY_SCHEMA,
  grants: [
    { kind: "fs.read", scope: { paths: paths("/work/notes/**") }, mode: "permit" },
    { kind: "fs.write", scope: { paths: paths("/work/out/**"), mode: "modify" }, mode: "ask" },
    {
      kind: "exec",
      scope: {
        program: "sh",
        commands: "opaque",
        cwd: paths("/work/**"),
        network: "none",
        pty: false,
      },
      mode: "permit",
    },
  ],
  defaults: { unmatched: "deny" },
};
/** The host's custody and keystore roots, which every compiled profile denies; neither is backed up. */
const ROOTS: readonly ProtectedRoot[] = (["custody", "keystore"] as const).map((purpose) => ({
  root: `/host/${purpose}`,
  purpose,
  backup: { excluded: true, exclusion: { kind: "unobserved" } },
}));
const ref = (c: string): ContentRef =>
  ({
    origin: STORE,
    erasureScope: "conv-1",
    epoch: 1,
    digest: `hmac-sha256:${c.repeat(64)}`,
    digestDomain: "keyed-content@1",
    byteLength: 64,
  }) as ContentRef;

interface Handle {
  readonly resource: string;
  readonly rights: "read" | "write";
  read(): string | Refusal;
  write(text: string): true | Refusal;
}

/** Runs the loop's scripted calls and returns what it observed. */
export async function demonstrate() {
  // The loop's files, reachable only through a handle bound to one path and its grant's rights.
  const files = new Map([["/work/notes/plan.txt", "ship the kit"]]);
  const sink: { kind: string }[] = [];
  let seq = 0;
  let id = 0;
  const record = (kind: string): RecordRef => (
    sink.push({ kind }),
    {
      stream: { kind: "run", ref: RUN },
      seq: (seq += 1),
      hash: `sha256:${"0".repeat(64)}`,
    } as RecordRef
  );
  const made = createAuthority(
    {
      policies: [{ layer: "operator", document: POLICY }],
      roots: ROOTS,
    },
    {
      store: STORE,
      ids: () => `id-${(id += 1)}`,
      header: async () => record("authority.grants.bound"),
      append: async (d: EventDraft) => record(d.kind),
    },
  );
  if (!made.ok) {
    throw new Error(made.error.code);
  }
  const facts = {
    mode: "interactive",
    channel: true,
    principal: "p-1",
    writableRoots: ["/work"],
  } as const;
  const run = await made.value.admit({ runId: "run-1", facts });
  if (!run.ok) {
    throw new Error(run.error.refusal.code);
  }
  const commands = new Map<number, string>();
  const decisions = createDecisionPoint(
    { approvalDeadlineMs: 900_000, permitTtlMs: 60_000 },
    {
      grants: () => run.value.view(),
      bound: run.value.bound,
      requirements: () => ref("9"),
      facts: (e) => ({ command: commands.get(e.effect.ordinal) ?? [] }),
    },
  );
  if (!decisions.ok) {
    throw new Error(decisions.error.code);
  }
  const { point, guard, drafts, approved } = decisions.value;
  const context = {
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
    evaluatedAt: "2026-11-20T12:00:00.000Z",
    policy: {
      schema: { id: "heniochos/policy@1", digest: `sha256:${"2".repeat(64)}` },
      digest: `sha256:${"3".repeat(64)}`,
    },
    budgetAccount: { scope: STORE, account: "acct-1" },
    taintFacts: [],
  } as unknown as DecisionContext;
  let ordinal = 0;
  const propose = (
    requirement: CapabilityRequirement,
    args: string,
    cls = "observe",
  ): ProposedEffect =>
    ({
      effect: { run: RUN, ordinal: (ordinal += 1) },
      args: ref(args),
      argsDigest: `hmac-sha256:${args.repeat(64)}`,
      requirements: [requirement],
      origin: "model",
      effectClass: cls,
      preview: ref(args),
      mediation: { origin: "mediated", placement: "host", coverage: [] },
    }) as unknown as ProposedEffect;
  /** The only way a tool reaches a file: a handle bound to the decided requirement's one path and right, checked by the guard on each use. */
  const handle = (e: ProposedEffect, auth: Authorization): Handle => {
    const [r] = e.requirements as unknown as readonly {
      kind: string;
      scope: { paths: { include: string[] } };
    }[];
    const resource = r?.scope.paths.include[0] ?? "";
    const rights = r?.kind === "fs.write" ? "write" : "read";
    const use = () => guard.use(auth, { run: RUN, effect: e.effect, args: e.argsDigest });
    return {
      resource,
      rights,
      read: () => {
        const no = use();
        return no
          ? refusal(`handle_${no}`, "this handle cannot read")
          : (files.get(resource) ?? "");
      },
      write: (text) => {
        const no = rights === "write" ? use() : "mismatched";
        return no
          ? refusal(`handle_${no}`, "this handle cannot write here")
          : (files.set(resource, text), true);
      },
    };
  };
  /** Decides one call and records its drafts in the sink. */
  const decide = async (e: ProposedEffect) => {
    const d = await point.decide(e, context);
    sink.push(...drafts(d, e, context));
    return d;
  };

  const readCall = propose(
    { kind: "fs.read", scope: { paths: paths("/work/notes/plan.txt") } } as never,
    "a",
  );
  const read = await decide(readCall);
  const reader = read.verdict === "permit" ? handle(readCall, read.authorization) : undefined;
  const text = reader?.read();
  const readOnly = reader?.write("overwritten");
  const outside = await decide(
    propose({ kind: "fs.read", scope: { paths: paths("/etc/hosts") } } as never, "b"),
  );
  const push = "git push --force origin main";
  const pushCall = propose(
    {
      kind: "exec",
      scope: {
        program: "sh",
        commands: execCommands(decomposeCommand(push)),
        cwd: paths("/work/**"),
        network: "none",
        pty: false,
      },
    } as never,
    "c",
    "irreversible",
  );
  commands.set(pushCall.effect.ordinal, push);
  const forced = await decide(pushCall);
  const write = (p: string, args: string) =>
    propose(
      { kind: "fs.write", scope: { paths: paths(p), mode: "modify" } } as never,
      args,
      "idempotent",
    );
  const writeCall = write("/work/out/report.md", "d");
  const asked = await decide(writeCall);
  if (asked.verdict !== "ask") {
    throw new Error("a write to /work/out asks");
  }
  // The person approves this call once, as the recorded request offered it.
  const request = sink.at(-1) as unknown as {
    payload: { approvalClass: string; deadline: string; offeredScopes: string[] };
  };
  const ask = {
    id: asked.approval,
    binding: asked.binding,
    class: request.payload.approvalClass,
    deadline: request.payload.deadline,
    offeredScopes: request.payload.offeredScopes,
    scopeKind: "once",
  } as never;
  const ok = approved(writeCall, context, ask);
  sink.push(...drafts(ok, writeCall, context));
  const h = ok.verdict === "permit" ? handle(writeCall, ok.authorization) : undefined;
  const wrote = h?.write("done");
  const again = h?.write("again");
  const otherCall = write("/work/out/other.md", "e");
  const other = approved(otherCall, context, ask);
  sink.push(...drafts(other, otherCall, context));
  return {
    grants: run.value
      .view()
      .grants()
      .map(
        (g) =>
          `${g.kind} ${"paths" in g.scope ? g.scope.paths.include.join() : "program" in g.scope ? g.scope.program : "-"}`,
      ),
    recorded: sink.map((r) => r.kind),
    read: [read.verdict, text, typeof readOnly === "object" ? readOnly.code : readOnly],
    outside: outside.verdict,
    floor: forced.verdict,
    approval: {
      asked: asked.verdict,
      approved: ok.verdict,
      wrote,
      again: typeof again === "object" ? again.code : again,
      other: other.verdict,
    },
    files: Object.fromEntries(files),
  };
}

/** How the example runs against a hand-rolled loop (R9 runs it on testkit's bare loop): it checks what it shows, then refuses every call it does not permit. */
export async function adopt(_seams: unknown) {
  const r = await demonstrate();
  const holds =
    r.read.join() === "permit,ship the kit,handle_mismatched" &&
    r.outside === "deny" &&
    r.floor === "deny" &&
    r.approval.approved === "permit" &&
    r.approval.wrote === true &&
    r.approval.again === "handle_reused" &&
    r.approval.other === "deny" &&
    r.recorded.filter((k) => k === "authority.decision.recorded").length === 6;
  if (!holds) {
    throw new Error("the standalone authority example did not hold");
  }
  return {
    attach: { beforeTool: async () => refusal("denied", "this example permits no loop tool") },
  };
}
