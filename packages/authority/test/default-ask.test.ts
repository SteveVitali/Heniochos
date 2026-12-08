// T94n.4a (decision 1, the operator's addendum 21, item 30; its record form, addendum 24, item 36; ADR-348):
// stage B mints an approved egress ask from the unmatched default, answered `run`, that the broker recorded
// as a tunnel on the run's `exec` placement: the requirement's own `net.connect`, a permit with no expiry and
// no carve, recorded at `grant-issued@2` in B's one group. Every other unmatched ask is still refused
// `mint_without_ask`, and the v4 calls answer `unsupported-revision` for the issuance (approval-contract.md:345).
// Over T58's continuation world, the broker's recorded ask appended to the run's stream as the egress client
// commits it; the run's grant table is reached from source for its own cases (ADR-133).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type EventEnvelope, check, digest, unwrap } from "@heniochos/contracts";
import type {
  AnswerReceipt,
  ApprovalView,
  CapabilityRequirement,
  ProposedEffect,
} from "@heniochos/contracts/authority";
import type { EventDraft } from "@heniochos/contracts/run";
import {
  POLICY_SCHEMA,
  checkAuthorityBody,
  createApprovalMediator,
  currentRevision,
  normalizeCapability,
  resolvePolicy,
  standingGrants,
} from "@heniochos/authority";
import { describe, expect, it, vi } from "vitest";
import { createAuthority as createFromSource, reopenAuthority, tableOf } from "../src/admit.js";
import { type GrantChange, openGrantTable } from "../src/grants.js";
import {
  EXEC,
  FACTS,
  MCP,
  STORE,
  config,
  fakeBackend,
  headerSeam,
  ids,
} from "./admission-support.js";
import { world as base, readEffect } from "./continuation-support.js";
import { GR, R, RUN, admitRun, effect } from "./decide-support.js";
import { localIdentity } from "./mediator-support.js";
import { ROUTE, op, submission, waitStandIn } from "./stage-support.js";

// The table's injected check, its change rewritten by `forge.f` when set: a change the table's mint did not produce.
const forge = vi.hoisted(() => ({ f: undefined as ((c: GrantChange) => GrantChange) | undefined }));
vi.mock("../src/grants.js", async (original) => {
  const m = await original<{ openGrantTable: typeof openGrantTable }>();
  return {
    ...m,
    // A reopened set (T94n.7a) is passed through, so a reopen rebuilds from its record.
    openGrantTable: (
      r: never,
      d: Parameters<typeof openGrantTable>[1],
      reopened?: Parameters<typeof openGrantTable>[2],
    ) =>
      m.openGrantTable(
        r,
        {
          ...d,
          ...(d.check
            ? { check: async (p, c) => d.check?.(p, forge.f ? forge.f(c) : c) ?? null }
            : {}),
        },
        reopened,
      ),
  };
});

const SCHEMAS = fileURLToPath(new URL("../../contracts/schemas/", import.meta.url));
const schemaOf = (id: string): object =>
  JSON.parse(
    readFileSync(
      `${SCHEMAS}${id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
      "utf8",
    ),
  ) as object;
const committed = (id: string) => ({ id, digest: unwrap(digest(schemaOf(id)), "schema") });
const EGRESS = committed("heniochos/egress-request-decided@1");
const V1 = committed("heniochos/authority/grant-issued@1");
const V2 = committed("heniochos/authority/grant-issued@2");
const OTHER = `sha256:${"0".repeat(64)}`;
const UNSUPPORTED = {
  state: "unsupported-revision",
  required: "heniochos/approval-continuation@4",
};
const valid = (id: string, v: unknown) => check(schemaOf(id), JSON.parse(JSON.stringify(v))).ok;

const connect = (port = 443, host = "unlisted.example.net") =>
  ({
    kind: "net.connect",
    scope: { host, port, protocol: "https", origin: { run: RUN, ordinal: 1 } },
  }) as CapabilityRequirement;
const SECRET = {
  kind: "secret.use",
  scope: { name: "fixture-key", destination: ["unlisted.example.net:443"], exposure: "header" },
} as CapabilityRequirement;
const egress = (requirements: readonly CapabilityRequirement[] = [connect()], origin = "egress") =>
  effect(requirements, "irreversible", 1, { origin });
const world = (o: Parameters<typeof base>[0] = {}) =>
  base({ unmatched: "ask", placements: [EXEC, MCP], schema: schemaOf, ...o });
type World = Awaited<ReturnType<typeof world>>;
type Approved = Extract<AnswerReceipt, { readonly result: "approved" }>;

/** The broker's recorded ask for `approval`, as the egress client commits it on the run's stream. */
const recordAsk = (w: World, approval: string, over: object = {}, schema: object = EGRESS) =>
  w.ledger.sink(RUN).append([
    {
      kind: "egress.request.decided",
      schema,
      scope: { effect: 1 },
      payload: {
        seq: 1,
        placement: EXEC.id,
        origin: 1,
        mode: "tunnel",
        verdict: "ask",
        basis: "approval_required",
        status: 403,
        bytes: { request: 0, response: 0 },
        durationMs: 1,
        scrubbed: 0,
        approval,
        ...over,
      },
    } as unknown as EventDraft,
  ]);
/** Asks, records the broker's ask (unless `schema` is null), answers and runs stage B. */
async function issue(
  w: World,
  e: ProposedEffect = egress(),
  o: { scope?: string; record?: object; schema?: object | null } = {},
) {
  const d = await w.ask(e);
  if (o.schema !== null) {
    await recordAsk(w, d.approval, o.record, o.schema);
  }
  const r = await w.stageA.answer(
    op("o-1"),
    submission(d.approval, d.binding, { scope: o.scope ?? "run" }),
  );
  if (r.kind !== "committed") {
    throw new Error(`not answered: ${r.kind}`);
  }
  const receipt = r.receipt as Approved;
  return { receipt, v: await w.stage.continue(receipt.issuance) };
}
const SPAWN = {
  kind: "spawn",
  scope: {
    definition: { kind: "digest", digest: `sha256:${"d".repeat(64)}` },
    requestDigest: `sha256:${"e".repeat(64)}`,
    carve: { schema: { id: "heniochos/budget-carve@1", digest: OTHER }, digest: OTHER },
    isolation: "worktree",
  },
};
const RESOLUTION = { stream: { kind: "run", ref: RUN }, seq: 3, hash: OTHER } as never;
const minted = (w: World) =>
  w.admitted
    .view()
    .grants()
    .find((g) => g.origin === "approval");
const askGrant = (w: World) =>
  w.admitted
    .view()
    .grants()
    .find((g) => g.mode === "ask")?.id.id;
const EGRESS_ASK = { ...connect(), mode: "ask", id: "egress-ask" };
const refOf = (e: EventEnvelope) => ({ stream: e.stream, seq: e.seq, hash: e.hash });

describe("decision 1's mint and its records (AC1, AC3, AC7; REQ-SEC-220)", () => {
  it("mints the approved connection at its own scope, a permit with no expiry and no carve, recorded at grant-issued@2 in B's one group", async () => {
    const w = await world();
    const version = w.admitted.view().version;
    const { receipt, v } = await issue(w);
    expect(v).toEqual(UNSUPPORTED);
    const records = w.journal.records();
    expect(records.map((e) => [e.kind, e.schema.id, e.commit])).toEqual([
      ["authority.issuance.pending", "heniochos/authority/issuance-pending@1", "commit-1"],
      ["authority.issuance.issued", "heniochos/authority/issuance-issued@1", "commit-1"],
      ["authority.grant.issued", V2.id, "commit-1"],
    ]);
    const view = w.admitted.view();
    const g = minted(w);
    const own = normalizeCapability(connect());
    if (!g || !own.ok) {
      throw new Error("no grant");
    }
    expect(g).toMatchObject({
      kind: "net.connect",
      scope: own.value.scope,
      mode: "permit",
      issuer: "authority",
      provenance: {
        approvalId: { id: receipt.issuance.approval.id },
        decision: { kind: "authority.approval.resolved" },
      },
    });
    expect([g.expiresAt, g.approvalClass, view.version, view.matching(connect())]).toEqual([
      undefined,
      undefined,
      version + 1,
      [g],
    ]);
    // AC5's compile case: one permitted tunnel of exactly its host, port and protocol, with no origin, on the exec placement only.
    const { host, port, protocol } = own.value.scope as {
      host: string;
      port: number;
      protocol: string;
    };
    const placed = w.admitted
      .compile()
      .placements.map((p) => [
        p.kind,
        p.egress.destinations.filter((d) => d.from.grant === g.id.id),
      ]);
    expect(placed).toEqual([
      [
        "exec",
        [
          {
            id: g.id.id,
            from: { grant: g.id.id },
            match: { host, port, protocol },
            verdict: "permit",
            mode: "tunnel",
          },
        ],
      ],
      ["mcp-stdio", []],
    ]);
    expect(records[1]?.payload).toMatchObject({
      scopeKind: "run",
      grants: [g.id.id],
      authorization: { singleUse: false },
    });
    // AC7: the records recompute, and name no binding.
    const body = records[2]?.payload as Record<string, unknown>;
    expect(body).toEqual({
      store: STORE,
      grant: g.id.id,
      holder: "run-1",
      kind: "net.connect",
      selected: (records[0]?.payload as { selection: { selected: unknown } }).selection.selected,
      scopeDigest: unwrap(digest({ kind: g.kind, scope: g.scope }), "scope"),
      key: {
        approval: receipt.issuance.approval.id,
        answer: receipt.issuance.winningAnswer.id,
        ordinal: 1,
      },
      basis: "default-ask",
      version: version + 1,
      grantSetDigest: view.digest,
      scopeKind: "run",
    });
    // AC1: revision 2 holds it, and refuses a carve, another scope, another basis and another kind.
    expect([valid(V2.id, body), valid(V1.id, body)]).toEqual([true, false]);
    for (const bad of [
      { carve: { ask: "read-ask" } },
      { scopeKind: "standing" },
      { scopeKind: "once" },
      { basis: "grant" },
      { kind: "fs.read" },
    ]) {
      expect(valid(V2.id, { ...body, ...bad }), JSON.stringify(bad)).toBe(false);
    }
  });

  it("registers decision 1's result form: built from its records, it validates as issued@2 only, and refuses a carve, another scope and another basis", async () => {
    const w = await world();
    const { receipt } = await issue(w);
    const [, issued, grant] = w.journal.records() as EventEnvelope[];
    const i = issued?.payload as { authorization: { id: string; expiresAt: string } } & {
      originalDeadline: string;
    };
    const g = grant?.payload as { grant: string; selected: unknown; grantSetDigest: string };
    const { winner } = receipt;
    const q = (id: string) => ({ scope: STORE, id });
    const resultRef = { kind: "authority.issuance.issued", record: refOf(issued as EventEnvelope) };
    const result = {
      stage: "B",
      result: "issued",
      key: receipt.issuance,
      winner,
      answerReceipt: winner.answerReceipt,
      resultRef,
      issuanceDecision: { kind: "authority.decision.recorded", record: resultRef.record },
      originTarget: winner.originTarget,
      originalDeadline: i.originalDeadline,
      scopeKind: "run",
      selection: winner.selection,
      authorization: {
        kind: "run",
        purpose: "issuance-result",
        id: q(i.authorization.id),
        issuance: receipt.issuance,
        result: resultRef,
        grant: q(g.grant),
        originTarget: winner.originTarget,
        scope: g.selected,
        grantSet: { schema: V2, digest: g.grantSetDigest },
        extensions: [],
        expiresAt: i.authorization.expiresAt,
      },
      grant: { schema: V2, digest: unwrap(digest(g), "grant") },
      basis: "default-ask",
    };
    const R2 = "heniochos/approval-continuation/issued@2";
    expect([valid(R2, result), valid("heniochos/approval-continuation/issued@1", result)]).toEqual([
      true,
      false,
    ]);
    for (const bad of [{ carve: {} }, { scopeKind: "standing" }, { basis: "grant" }]) {
      expect(valid(R2, { ...result, ...bad }), JSON.stringify(bad)).toBe(false);
    }
  });

  it("holds currentRevision for grant-issued@1 and @2 at their committed digests only", () => {
    const at = (kind: string, schema: object) => currentRevision({ kind, schema });
    const KIND = "authority.grant.issued";
    expect([
      at(KIND, V1),
      at(KIND, V2),
      at(KIND, { ...V2, digest: OTHER }),
      at(KIND, { ...V2, digest: V1.digest }),
      at(KIND, { id: "heniochos/authority/grant-issued@3", digest: V2.digest }),
      at("authority.issuance.issued", V2),
    ]).toEqual([true, true, false, false, false, false]);
  });

  it("folds the issuance as issued after a reload, commits nothing more, and its readers pass revision 2 by", async () => {
    const w = await world();
    const { receipt } = await issue(w);
    const n = w.journal.records().length;
    expect([
      await w.stage.continue(receipt.issuance),
      await w.restart().continue(receipt.issuance),
      w.journal.records().length,
    ]).toEqual([UNSUPPORTED, UNSUPPORTED, n]);
    expect([
      await standingGrants(w.journal, RUN, "p-1"),
      await w.stageA.pending(),
      await w.stageA.outcome(),
      checkAuthorityBody("authority.grant.issued", w.journal.records()[2]?.payload),
    ]).toEqual([[], { ok: true, value: [] }, { ok: true, value: undefined }, []]);
  });
});

describe("decision 1's coverage (AC2, AC3; REQ-SEC-220, REQ-SEC-421)", () => {
  const CASES: readonly [string, (w: World) => Promise<unknown>, object[]?][] = [
    ["a standing answer", (w) => issue(w, egress(), { scope: "standing" })],
    ["a credentialed miss", (w) => issue(w, egress([connect(), SECRET]))],
    ["a secret.use-only egress ask", (w) => issue(w, egress([SECRET]))],
    ["a model-origin net.connect ask", (w) => issue(w, egress([connect()], "model"))],
    ["a route-mode ask", (w) => issue(w, egress(), { record: { mode: "route" } })],
    ["an mcp-stdio placement's ask", (w) => issue(w, egress(), { record: { placement: MCP.id } })],
    ["a record for another effect", (w) => issue(w, egress(), { record: { origin: 2 } })],
    ["a recorded deny", (w) => issue(w, egress(), { record: { verdict: "deny" } })],
    ["no broker record", (w) => issue(w, egress(), { schema: null })],
    [
      "a record at another schema",
      (w) => issue(w, egress(), { schema: { ...EGRESS, digest: OTHER } }),
    ],
    [
      "a matched ask whose grant no longer matches",
      async (w) => {
        const d = await w.ask(egress());
        await recordAsk(w, d.approval);
        await w.admitted.revoke(askGrant(w) as string, "operator");
        const r = await w.stageA.answer(
          op("o-1"),
          submission(d.approval, d.binding, { scope: "run" }),
        );
        return w.stage.continue((r as { receipt: Approved }).receipt.issuance);
      },
      [EGRESS_ASK],
    ],
  ];
  for (const [name, run, grants] of CASES) {
    it(`refuses ${name} mint_without_ask, minting nothing`, async () => {
      const w = await world(grants ? { grants } : {});
      const version = w.admitted.view().version;
      await run(w);
      expect([
        w.journal.records().map((e) => e.kind),
        (w.journal.records()[1]?.payload as { code?: string }).code,
        minted(w),
      ]).toEqual([
        ["authority.issuance.pending", "authority.issuance.refused"],
        "mint_without_ask",
        undefined,
      ]);
      // The matched case's revocation is its one change.
      expect(w.admitted.view().version).toBe(version + (grants ? 1 : 0));
    });
  }

  it("keeps a matched egress mint as landed: carved out of its ask grant and recorded at grant-issued@1", async () => {
    const w = await world({ grants: [EGRESS_ASK] });
    const ask = askGrant(w);
    const { v } = await issue(w);
    expect((v as { state: string }).state).toBe("issued");
    const grant = w.journal.records()[2];
    expect([grant?.schema.id, (grant?.payload as { carve?: unknown }).carve]).toEqual([
      V1.id,
      { ask },
    ]);
  });
});

describe("the grant table's default-ask mint (AC3; REQ-SEC-220)", () => {
  const open = async (unmatched: "ask" | "deny") => {
    const r = resolvePolicy(
      [
        {
          layer: "operator",
          document: {
            schema: POLICY_SCHEMA,
            grants: [
              { ...SPAWN, mode: "permit" },
              { ...connect(443, "listed.example.net"), mode: "permit" },
            ],
            defaults: { unmatched },
          },
        },
      ],
      FACTS,
    );
    let n = 0;
    const t = r.ok
      ? await openGrantTable(r.value, {
          runId: "run-1",
          store: STORE,
          record: async () => ({ stream: { kind: "run", ref: RUN }, seq: 9, hash: OTHER }) as never,
          ids: () => `g-${(n += 1)}`,
        })
      : undefined;
    if (!t?.ok) {
      throw new Error("table");
    }
    return t.value;
  };
  const mint = (o: object = {}) => ({
    basis: "default-ask" as const,
    approval: "ap-1",
    resolution: RESOLUTION,
    capability: connect(),
    scopeKind: "run" as const,
    ...o,
  });

  it("mints only an unmatched net.connect for the run under the unmatched default ask, and derive passes it by", async () => {
    const t = await open("ask");
    const refusals = [
      await t.mint(mint({ capability: connect(443, "listed.example.net") })),
      await (await open("deny")).mint(mint()),
      await t.mint(mint({ scopeKind: "standing" })),
      await t.mint(mint({ expiresAt: "2026-11-16T13:00:00.000Z" })),
      await t.mint(
        mint({
          capability: { kind: "fs.read", scope: { paths: { include: ["/a"], except: [] } } },
        }),
      ),
    ].map((r) => (r.ok ? "ok" : r.error.code));
    expect([refusals, t.view().version]).toEqual([Array(5).fill("mint_without_ask"), 1]);
    const g = await t.mint(mint());
    expect(g.ok && [g.value.mode, g.value.expiresAt, t.view().version]).toEqual([
      "permit",
      undefined,
      2,
    ]);
    const child = (required: boolean) =>
      t.derive({
        child: "run-2",
        spawn: SPAWN as never,
        unattended: false,
        requests: [{ capability: connect() as never, required }],
      });
    expect(await child(true)).toMatchObject({ ok: false, error: { code: "derivation_uncovered" } });
    expect(await child(false)).toMatchObject({ ok: true, value: { grants: [] } });
  });
});

describe("the v4 calls for decision 1's issuance (AC4; REQ-ARCH-815)", () => {
  const PRE_USE = { kind: "pre-use-refused", refusal: { reason: "unsupported-revision" } };
  it("answers lookup, lookupUse, continue and consume unsupported-revision, again after a reload, and the history its answer only", async () => {
    const w = await world();
    const { identity, session } = localIdentity();
    const m = createApprovalMediator({
      run: RUN,
      sink: w.ledger.sink(RUN),
      reader: w.ledger,
      route: ROUTE as never,
      point: w.decisions.point,
      current: () => w.ctx(),
      wait: waitStandIn,
      clock: { now: () => w.clock.now },
      identity,
      proposed: (n) => w.proposals.get(n),
      issuance: w.stage,
    });
    if (!m.ok) {
      throw new Error(m.error.code);
    }
    const d = await w.ask(egress());
    await recordAsk(w, d.approval);
    const a = await m.value.answer(
      session,
      "op-1",
      submission(d.approval, d.binding, { scope: "run" }),
    );
    const key =
      a.ok && a.value.kind === "committed" ? (a.value.receipt as Approved).issuance : undefined;
    if (!key) {
      throw new Error("not answered");
    }
    const command = w.command(key, egress());
    expect(await w.stage.continue(key)).toEqual(UNSUPPORTED);
    for (const s of [w.stage, w.restart()]) {
      expect([
        await s.lookup(key),
        await s.lookupUse(command.use),
        await s.continue(key),
        await s.consume({ ...command, operation: op(`u-${s === w.stage ? 1 : 2}`) }),
      ]).toMatchObject([
        { kind: UNSUPPORTED.state, required: UNSUPPORTED.required },
        { kind: UNSUPPORTED.state, required: UNSUPPORTED.required },
        UNSUPPORTED,
        PRE_USE,
      ]);
    }
    const l = await m.value.list(session);
    const v = l.ok ? (l.value[0] as ApprovalView) : undefined;
    expect(v?.history.map((h) => [h.kind, (h as { result?: string }).result])).toEqual([
      ["answered", "approved"],
    ]);
  });

  it("keeps a matched mint's issuance visible as a v4 Issued", async () => {
    const w = await world();
    const { receipt } = await issue(w, readEffect(1), { schema: null });
    expect(await w.stage.lookup(receipt.issuance)).toMatchObject({
      kind: "visible",
      value: { state: "issued", result: { scopeKind: "run", carve: { mintedGrant: {} } } },
    });
  });
});

describe("the run's ceiling keeps decision 1's grants (worker ruling 1 for T94n.4a; ADR-187)", () => {
  it("permits two decision-1 mints in one run, still judges a carved mint and a derivation, and refuses a default-ask mint of another kind", async () => {
    const run = await admitRun([GR.readAsk, { ...SPAWN, mode: "permit" }], {
      unmatched: "ask",
      factory: createFromSource as never,
    });
    const t = tableOf(run);
    if (!t) {
      throw new Error("table");
    }
    const commit = async () =>
      ({ stream: { kind: "run", ref: RUN }, seq: 9, hash: OTHER }) as never;
    const ask = run
      .view()
      .grants()
      .find((g) => g.mode === "ask")?.id.id as string;
    const base = { approval: "ap-1", resolution: RESOLUTION, scopeKind: "run" as const, commit };
    const codes = [
      await t.mint({ ...base, basis: "default-ask", capability: connect(443) }),
      await t.mint({ ...base, basis: "default-ask", capability: connect(8443) }),
      await t.mint({ ...base, ask, capability: R.read() }),
      await t.mint({ ...base, basis: "default-ask", capability: R.read("/fixture/data/b.txt") }),
      await t.derive({
        child: "run-2",
        spawn: SPAWN as never,
        unattended: false,
        requests: [{ capability: R.read("/fixture/data/c.txt") as never, required: true }],
      }),
    ].map((r) => (r.ok ? "ok" : r.error.code));
    expect([codes, run.view().version]).toEqual([
      ["ok", "ok", "ok", "mint_without_ask", "feature_unavailable"],
      4,
    ]);
  });

  it("refuses a forged change widening_layer: decision 1's grant with no basis, or the basis on a grant of another origin", async () => {
    const run = await admitRun([GR.readAsk], {
      unmatched: "ask",
      factory: createFromSource as never,
    });
    const commit = async () =>
      ({ stream: { kind: "run", ref: RUN }, seq: 9, hash: OTHER }) as never;
    const forged = [
      ({ basis: _b, ...c }: GrantChange & { basis?: string }) => c as GrantChange,
      (c: GrantChange) =>
        ({ ...c, grant: { ...(c as { grant: object }).grant, origin: "parent" } }) as never,
    ];
    const codes: string[] = [];
    for (const f of forged) {
      forge.f = f;
      const r = await tableOf(run)?.mint({
        basis: "default-ask",
        approval: "ap-1",
        resolution: RESOLUTION,
        scopeKind: "run",
        capability: connect(443),
        commit,
      });
      codes.push(r?.ok ? "ok" : (r?.error.code ?? "none"));
    }
    forge.f = undefined;
    expect([codes, run.view().version]).toEqual([["widening_layer", "widening_layer"], 1]);
  });
});

describe("decision 1's grant is not reloaded by a reopen (T94n.7a AC6; D-T94n.4a-1 reading (2); ADR-358)", () => {
  it("reopens the run's recorded bound set without the minted grant: none for the destination, and the bound egress digest", async () => {
    const w = await world();
    await issue(w);
    expect(w.admitted.view().matching(connect())).toHaveLength(1);
    const [bound] = await w.runEvents(["authority.grants.bound"]);
    const body = JSON.parse(JSON.stringify(bound?.payload)) as {
      set: { grants: unknown[] };
      enforcement: { egressDigest: string };
    };
    // A reopen reads the bound set and its revocations only: no grant source, so a run-scope mint is not reloaded.
    const fresh = unwrap(
      createFromSource(config([]), { store: STORE, ids: ids(), ...headerSeam() }),
      "authority",
    );
    const reopened = await reopenAuthority(fresh, {
      runId: "run-1",
      bound: { ref: w.admitted.bound, schema: bound?.schema as never, payload: body },
      placements: [EXEC, MCP],
      backend: fakeBackend(),
    });
    expect(reopened.ok ? "reopened" : reopened.error.refusal.code).toBe("reopened");
    const r = reopened.ok ? reopened.value : undefined;
    expect([r?.view().matching(connect()), r?.compile().egressDigest]).toEqual([
      [],
      body.enforcement.egressDigest,
    ]);
  });
});
