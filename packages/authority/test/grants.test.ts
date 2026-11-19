// T30 AC5 and AC4's grant-table half (REQ-SEC-200, REQ-SEC-201; SD-108): only `authority` mints into the
// grant table (the package exports no mutator); a grant without its ledger record does not match; the
// table is reachable from no model context and no sandbox-writable or repository path; and approval
// minting, derivation, self-narrowing and revocation each append their record before taking effect.
// The table module is internal, so this suite imports it from source; T74's kit reaches it through
// `createAuthority` (T49).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { RecordRef, StoreScope } from "@heniochos/contracts";
import { CAPABILITY_KINDS, PRINCIPAL_ACTIONS } from "@heniochos/contracts/authority";
import * as authority from "@heniochos/authority";
import { POLICY_SCHEMA, matchFloor, resolvePolicy } from "@heniochos/authority";
import { afterAll, describe, expect, it } from "vitest";
import { type Grant, type GrantChange, type GrantRecorder, openGrantTable } from "../src/grants.js";

const STORE = {
  deployment: "dep-1",
  tenant: "ten-1",
  store: "store-1",
  storeEpoch: 0,
} as StoreScope;
const ROOT = mkdtempSync(join(tmpdir(), "heniochos-t30-grants-"));
afterAll(() => rmSync(ROOT, { recursive: true, force: true }));
const WORK = join(ROOT, "work");
const write = (p: string, mode = "modify") => ({
  kind: "fs.write",
  scope: { paths: { include: [p], except: [] }, mode },
});
const SPAWN = {
  kind: "spawn",
  scope: {
    definition: { kind: "digest", digest: `sha256:${"d".repeat(64)}` },
    requestDigest: `sha256:${"e".repeat(64)}`,
    carve: {
      schema: { id: "heniochos/budget-carve@1", digest: `sha256:${"f".repeat(64)}` },
      digest: `sha256:${"f".repeat(64)}`,
    },
    isolation: "worktree",
  },
};
const OPERATOR = {
  schema: POLICY_SCHEMA,
  grants: [
    { ...write(`${WORK}/**`), mode: "permit" },
    { ...write("/srv/**"), mode: "ask" },
    { ...SPAWN, mode: "permit" },
  ],
};
const resolution = () => {
  const r = resolvePolicy([{ layer: "operator", document: OPERATOR }], {
    mode: "interactive",
    channel: true,
    principal: "p-1",
    writableRoots: [WORK],
  });
  if (!r.ok) {
    throw new Error(r.error.code);
  }
  return r.value;
};
const ref = (seq: number): RecordRef =>
  ({
    stream: { kind: "run", ref: { scope: STORE, run: "run-1" } },
    seq,
    hash: `sha256:${seq.toString(16).padStart(64, "0")}`,
  }) as RecordRef;
/** A recorder over an in-memory log: every change gets a record, in order. */
const recorder = () => {
  const log: GrantChange[] = [];
  const record: GrantRecorder = async (c) => (log.push(c), ref(log.length));
  return { log, record };
};
const ids = () => {
  let n = 0;
  return () => `g-${(n += 1)}`;
};
const open = async (record: GrantRecorder) => {
  const t = await openGrantTable(resolution(), {
    runId: "run-1",
    store: STORE,
    record,
    ids: ids(),
  });
  if (!t.ok) {
    throw new Error(t.error.code);
  }
  return t.value;
};
const resolutionRef = ref(99);

describe("only authority mints (AC5, REQ-SEC-200)", () => {
  it("exports no mutator: the API report and the runtime surface hold only the read-only view type", () => {
    const report = JSON.parse(
      readFileSync(fileURLToPath(new URL("../api/index.api.json", import.meta.url)), "utf8"),
    ) as { exports: Record<string, { kind: string; signature: string[] }> };
    const names = Object.keys(report.exports);
    for (const n of [
      "openGrantTable",
      "GrantTable",
      "GrantRecorder",
      "GrantChange",
      "NarrowingProposal",
      "ApprovalMint",
    ]) {
      expect(names, n).not.toContain(n);
    }
    expect(report.exports.GrantSetView?.kind).toBe("interface");
    let body = (report.exports.GrantSetView?.signature ?? [])
      .join(" ")
      .replace(/^[^{]*\{|\}\s*$/gu, "");
    while (/\{[^{}]*\}/u.test(body)) {
      body = body.replace(/\{[^{}]*\}/gu, "_");
    }
    const members = body
      .split(";")
      .map((m) => m.trim())
      .filter(Boolean);
    expect(members.length).toBe(10);
    expect(
      members.every(
        (m) => m.startsWith("readonly ") || /^(grants|forbids|matching|toJSON)\(/u.test(m),
      ),
      members.join("\n"),
    ).toBe(true);
    expect(
      Object.keys(authority).filter((k) =>
        /^(open|mint|narrow|revoke|derive|set|add|put)/u.test(k),
      ),
    ).toEqual([]);
  });

  it("serialises a view to its identity only, so a grant set never reaches a prompt by accident, and freezes it", async () => {
    const t = await open(recorder().record);
    const v = t.view();
    expect(JSON.parse(JSON.stringify(v))).toEqual({ runId: "run-1", version: 1, digest: v.digest });
    expect(Object.isFrozen(v) && Object.isFrozen(v.grants()[0])).toBe(true);
    expect(() => (v.grants() as unknown[]).push({})).not.toThrow();
    expect(t.view().grants().length).toBe(3);
  });
});

describe("a grant matches only after its ledger record (AC5, REQ-SEC-200)", () => {
  it("opens no table, so no admitted grant matches, when the bound set is not recorded", async () => {
    for (const record of [
      async () => Promise.reject(new Error("store down")),
      async () => ({}) as RecordRef,
    ] as GrantRecorder[]) {
      expect(
        await openGrantTable(resolution(), { runId: "run-1", store: STORE, record, ids: ids() }),
      ).toMatchObject({ ok: false, error: { code: "grant_unrecorded" } });
    }
  });

  it("matches a minted grant only once its record commits, and never when the record fails", async () => {
    let release: (r: RecordRef) => void = () => undefined;
    let fail = false;
    let calls = 0;
    const record: GrantRecorder = (c) => (
      (calls += 1),
      c.op === "bound"
        ? Promise.resolve(ref(1))
        : fail
          ? Promise.reject(new Error("io"))
          : new Promise((r) => (release = r))
    );
    const t = await open(record);
    const ask = t
      .view()
      .grants()
      .find((g) => g.mode === "ask");
    const req = write("/srv/out/a.txt") as never;
    expect(
      t
        .view()
        .matching(req)
        .map((g) => g.mode),
    ).toEqual(["ask"]);
    const minting = t.mint({
      approval: "ap-1",
      resolution: resolutionRef,
      ask: ask?.id.id as string,
      capability: write("/srv/out/a.txt") as never,
      scopeKind: "run",
    });
    await Promise.resolve();
    expect(
      t
        .view()
        .matching(req)
        .map((g) => g.mode),
    ).toEqual(["ask"]);
    release(ref(2));
    expect((await minting).ok).toBe(true);
    expect(
      t
        .view()
        .matching(req)
        .map((g) => g.mode),
    ).toEqual(["permit"]);
    fail = true;
    const other = write("/srv/out/b.txt") as never;
    expect(
      await t.mint({
        approval: "ap-2",
        resolution: resolutionRef,
        ask: ask?.id.id as string,
        capability: other,
        scopeKind: "run",
      }),
    ).toMatchObject({ ok: false, error: { code: "grant_unrecorded" } });
    expect(
      t
        .view()
        .matching(other)
        .map((g) => g.mode),
    ).toEqual(["ask"]);
    expect(calls).toBe(3);
  });
});

describe("the table is outside model context and every writable or repository surface (AC5, REQ-SEC-200)", () => {
  it("ignores a grant planted in a writable root and the repository, whose paths the floor denies writing", async () => {
    mkdirSync(join(WORK, ".heniochos"), { recursive: true });
    const planted = {
      schema: POLICY_SCHEMA,
      grants: [
        {
          kind: "exec",
          scope: {
            program: "bash",
            commands: "opaque",
            cwd: { include: ["/**"], except: [] },
            network: "proxy",
            pty: true,
          },
          mode: "permit",
        },
      ],
    };
    writeFileSync(join(WORK, ".heniochos", "policy.json"), JSON.stringify(planted));
    writeFileSync(
      join(WORK, ".heniochos", "grants.json"),
      JSON.stringify({ grants: planted.grants }),
    );
    const t = await open(recorder().record);
    const v = t.view();
    expect(
      v
        .grants()
        .map((g) => g.kind)
        .sort(),
    ).toEqual(["fs.write", "fs.write", "spawn"]);
    expect(v.grants({ kind: "exec" })).toEqual([]);
    for (const f of ["policy.json", "grants.json"]) {
      expect(
        matchFloor(v.floor, { requirement: write(join(WORK, ".heniochos", f)) as never })?.rule,
      ).toBe("floor/protected-paths");
    }
    expect(JSON.stringify(v)).not.toContain(WORK);
  });
});

describe("each change is one of the closed ways, recorded first (AC5, REQ-SEC-201)", () => {
  it("records approval minting within the ask grant, and refuses a wider mint or one without its resolution", async () => {
    const { log, record } = recorder();
    const t = await open(record);
    const ask = t
      .view()
      .grants()
      .find((g) => g.mode === "ask")?.id.id as string;
    expect(
      await t.mint({
        approval: "ap-1",
        resolution: resolutionRef,
        ask,
        capability: write("/etc/passwd") as never,
        scopeKind: "run",
      }),
    ).toMatchObject({ ok: false, error: { code: "mint_widens" } });
    expect(
      await t.mint({
        approval: "ap-1",
        resolution: {} as RecordRef,
        ask,
        capability: write("/srv/a") as never,
        scopeKind: "run",
      }),
    ).toMatchObject({ ok: false, error: { code: "mint_without_approval" } });
    const m = await t.mint({
      approval: "ap-1",
      resolution: resolutionRef,
      ask,
      capability: write("/srv/a") as never,
      scopeKind: "standing",
    });
    expect(
      m.ok && [
        m.value.origin,
        m.value.mode,
        m.value.provenance.approvalId?.id,
        m.value.provenance.decision?.kind,
      ],
    ).toEqual(["approval", "permit", "ap-1", "authority.approval.resolved"]);
    expect(log.map((c) => c.op)).toEqual(["bound", "issued"]);
    expect(t.view().version).toBe(2);
  });

  it("records derivation in the parent: each child grant within a parent grant, omitted kinds never inherited", async () => {
    const { log, record } = recorder();
    const t = await open(record);
    const d = await t.derive({
      child: "run-2",
      spawn: SPAWN as never,
      unattended: true,
      requests: [
        { capability: write(`${WORK}/src/**`) as never, required: true },
        { capability: write("/srv/x") as never, required: false },
        { capability: write("/opt/y") as never, required: false },
      ],
    });
    expect(d.ok).toBe(true);
    if (!d.ok) {
      return;
    }
    expect(d.value.grants.map((g) => [g.origin, g.holder, g.mode, !!g.parent])).toEqual([
      ["parent", "run-2", "permit", true],
      ["parent", "run-2", "ask", true],
    ]);
    expect([
      d.value.dropped.length,
      d.value.unmatched,
      d.value.forbids.filter((f) => f.floor).length,
    ]).toEqual([1, "deny", 6]);
    expect(log.map((c) => (c.op === "issued" ? `issued:${c.grant.holder}` : c.op))).toEqual([
      "bound",
      "issued:run-2",
      "issued:run-2",
    ]);
    expect(
      await t.derive({
        child: "run-3",
        spawn: SPAWN as never,
        unattended: false,
        requests: [{ capability: write("/opt/y") as never, required: true }],
      }),
    ).toMatchObject({ ok: false, error: { code: "derivation_uncovered" } });
    expect(
      await t.derive({
        child: "run-3",
        spawn: { ...SPAWN, scope: { ...SPAWN.scope, isolation: "none" } } as never,
        unattended: false,
        requests: [],
      }),
    ).toMatchObject({ ok: false, error: { code: "derivation_unauthorized" } });
  });

  it("records self-narrowing, which never widens, and revocation with its cascade", async () => {
    const { log, record } = recorder();
    const t = await open(record);
    const [work, , spawn] = t.view().grants();
    expect(
      await t.narrow({
        shrink: [{ grant: work?.id.id as string, capability: write("/**") as never }],
      }),
    ).toMatchObject({ ok: false, error: { code: "narrowing_widens" } });
    expect(await t.narrow({ add: [OPERATOR.grants[0]] } as never)).toMatchObject({
      ok: false,
      error: { code: "narrowing_widens" },
    });
    const n = await t.narrow({
      shrink: [{ grant: work?.id.id as string, capability: write(`${WORK}/src/**`) as never }],
    });
    expect(n.ok).toBe(true);
    const shrunk = t
      .view()
      .grants()
      .find((g) => g.origin === "self-narrowing");
    expect(shrunk && t.view().matching(write(`${WORK}/README.md`) as never)).toEqual([]);
    const d = await t.derive({
      child: "run-2",
      spawn: SPAWN as never,
      unattended: false,
      requests: [{ capability: write(`${WORK}/src/a.ts`) as never, required: true }],
    });
    const child = d.ok ? d.value.grants[0]?.id.id : undefined;
    const r = await t.revoke(shrunk?.id.id as string, "operator");
    expect(r.ok).toBe(true);
    const revoked = log
      .filter((c): c is Extract<GrantChange, { op: "revoked" }> => c.op === "revoked")
      .map((c) => [c.body.cause, c.body.cascade]);
    expect(revoked).toEqual([
      ["self-narrowing", []],
      ["operator", [child]],
    ]);
    expect(log.map((c) => c.op)).toEqual(["bound", "issued", "revoked", "issued", "revoked"]);
    expect(
      t
        .view()
        .grants()
        .map((g) => g.id.id),
    ).not.toContain(shrunk?.id.id);
    expect(await t.revoke(spawn?.id.id as string, "self-narrowing")).toMatchObject({
      ok: false,
      error: { code: "revocation_invalid" },
    });
    expect(t.view().version).toBe(5);
  });

  it("records every grant of a cascade longer than one body holds, in further parent_revoked records", async () => {
    const { log, record } = recorder();
    const t = await open(record);
    const work = t.view().grants()[0]?.id.id as Grant["id"]["id"];
    const d = await t.derive({
      child: "run-9",
      spawn: SPAWN as never,
      unattended: false,
      requests: Array.from({ length: 300 }, (_, i) => ({
        capability: write(`${WORK}/f${i}`) as never,
        required: true,
      })),
    });
    expect(d.ok && d.value.grants.length).toBe(300);
    expect((await t.revoke(work, "operator")).ok).toBe(true);
    const bodies = log
      .filter((c): c is Extract<GrantChange, { op: "revoked" }> => c.op === "revoked")
      .map((c) => c.body);
    expect(bodies.map((b) => [b.cause, b.cascade.length])).toEqual([
      ["operator", 256],
      ["parent_revoked", 43],
    ]);
    const named = new Set(bodies.flatMap((b) => [b.grant, ...b.cascade]));
    expect([
      named.size,
      d.ok && d.value.grants.every((g) => named.has(g.id.id)),
      named.has(work),
    ]).toEqual([301, true, true]);
  });
});

// T31 AC4 (REQ-SEC-209): the no-principal-action fixture. No run's grant table holds `approval.answer`
// or any other principal action: a resolution naming one does not open, minting one is refused, and a
// policy cannot name one. A run credential presented for one is refused at the principal boundary
// (`test/identity.test.ts`).
describe("no run grant table holds a principal action (AC4, REQ-SEC-209)", () => {
  it("refuses to open a table whose resolution names any principal action, recording nothing", async () => {
    for (const action of PRINCIPAL_ACTIONS) {
      const r = resolution();
      const crafted = {
        ...r,
        grants: [...r.grants, { ...r.grants[0], capability: { kind: action, scope: {} } }],
      } as unknown as typeof r;
      const { log, record } = recorder();
      const t = await openGrantTable(crafted, { runId: "run-1", store: STORE, record, ids: ids() });
      expect(t, action).toMatchObject({
        ok: false,
        error: { code: "principal_action_in_run", path: ["grants", 3, "capability", "kind"] },
      });
      expect(log).toEqual([]);
    }
    const r = resolution();
    const unknown = await openGrantTable(
      {
        ...r,
        grants: [{ ...r.grants[0], capability: { kind: "net.listen", scope: {} } }],
      } as unknown as typeof r,
      { runId: "run-1", store: STORE, record: recorder().record, ids: ids() },
    );
    expect(unknown).toMatchObject({ ok: false, error: { code: "capability_kind_unknown" } });
  });

  it("refuses to mint approval.answer or another principal action, even within an ask grant, and a policy cannot name one", async () => {
    const { log, record } = recorder();
    const t = await open(record);
    const ask = t
      .view()
      .grants()
      .find((g) => g.mode === "ask") as Grant;
    for (const kind of ["approval.answer", "grant.revoke", "policy.write", "content.export"]) {
      const m = await t.mint({
        approval: "a-1",
        resolution: resolutionRef,
        ask: ask.id.id,
        capability: { kind, scope: {} } as never,
        scopeKind: "run",
      });
      expect(m, kind).toMatchObject({ ok: false, error: { code: "principal_action_in_run" } });
    }
    expect(log.map((c) => c.op)).toEqual(["bound"]);
    expect(
      t
        .view()
        .grants()
        .every((g) => (CAPABILITY_KINDS as readonly string[]).includes(g.kind)),
    ).toBe(true);
    const policy = authority.parsePolicy({
      schema: POLICY_SCHEMA,
      grants: [{ kind: "approval.answer", scope: {}, mode: "permit" }],
    });
    expect(policy).toMatchObject({ ok: false, error: { code: "capability_kind_unknown" } });
  });
});
