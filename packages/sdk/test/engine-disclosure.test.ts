import "./no-network.js";
// T94n.9's disclosure gate over the composed engine's plaintext export (ADR-363; deliverable 5). Each run is
// the composed coding run over the fixture backend on SQLite under a per-test temporary root, with T94a's
// sidecar, and each spilled item is 40,000 bytes of the task's text, the scans' canary. The destination is
// `governance-support.ts`' fixture under the test's root, its chunks logged and one of them held (the latch).
// Pass-through mocks record without changing a call or a result: the registry's `erase` and `resuming` calls
// (AC3's and AC7's signals), each request key a committer is given (AC1's zero-fill), and T70's authorities.
// One flag swaps T70's landed `covers` into governance: AC6's committed mutant.
// T94n.9a (ADR-364): a held run's export over its live meter, its release retried under its own ids (AC3),
// and `drain`'s revokes, their order and the slot marking (AC6).
// FIX.4 (ADR-386): runs started without the engine in `composed-support.ts`' one conversation share an
// erasure scope; a plaintext export is charged to the run that captured its selection, or refused.
import { readFileSync } from "node:fs";
import {
  type ContentRef,
  type EventEnvelope,
  type RunRef,
  type StreamRef,
  digest,
  ok,
} from "@heniochos/contracts";
import type * as AuthorityPart from "@heniochos/authority";
import type * as BudgetPart from "@heniochos/budget";
import type { ExportChannel } from "@heniochos/kernel";
import type * as LedgerPart from "@heniochos/ledger";
import { LEASE_SCHEMAS, foldSystem, referencedDigests } from "@heniochos/ledger";
import { describe, expect, it, vi } from "vitest";
import * as Disclosure from "../dist/defaults/run-disclosure.js";
import {
  ASKED,
  type ControlledTime,
  asking,
  controlledTime,
  suspended,
} from "./approval-support.js";
import { startRun } from "../src/defaults/composed-run.js";
import {
  BIG,
  CHECK,
  KEY,
  ROUTE_PATH,
  SECRET_USE,
  type ScriptOptions,
  backend,
  depsOf,
  exchange,
  runOf as numbered,
  requestOf,
  runScripted,
  seamsFor,
} from "./composed-support.js";
import {
  type Answer,
  CODING,
  type EngineWorld,
  engineWorld,
  exitOf,
  recordsOf,
  runOf,
  terminalOf,
  until,
} from "./engine-support.js";
import { confirming, erasingIdentity, parkedBeside } from "./erasure-support.js";
import {
  ROOTS,
  TASK,
  codeOf,
  destination,
  disclosuresOf,
  received,
  scopeOf,
  start,
  streamOf,
  systemOf,
  taskOf,
} from "./governance-support.js";
import { SCOPE, children, until as turns, world } from "./live-support.js";
import { CLEAN, SHELL_DESCRIPTION, canaryForms, kekOf, scanWorld } from "./scan-support.js";

const t = vi.hoisted(() => ({
  /** The registry's `erase` and `resuming` calls, in order. */
  calls: [] as string[],
  /** Told of each such call once its synchronous part has run. */
  on: undefined as ((call: string) => void) | undefined,
  /** Each request key a committer is given, with a copy of its bytes then. */
  keys: [] as { key: Uint8Array; bytes: Uint8Array }[],
  /** T70's authorities, as the engine builds them. */
  releases: [] as { covers: (ref: never, to: never) => boolean }[],
  /** AC6's committed mutant: governance takes T70's landed `covers`. */
  mutant: false,
  /** Each governance erase's external copies (`governance.ts:794–801`). */
  external: [] as (readonly { seq: number }[])[],
  /** The engine's registry inputs, whose `held` reads whether the engine still holds a run (T94n.9a). */
  inputs: undefined as Pick<Disclosure.DisclosureInputs, "held"> | undefined,
  /** Awaited once the registry's `revokeAll` has settled, before `drain` returns (T94n.9a). */
  revoked: undefined as (() => Promise<void>) | undefined,
}));
vi.mock("../dist/defaults/run-disclosure.js", async (original) => {
  const m = await original<typeof Disclosure>();
  const seen = <R>(call: string, out: R) => (t.calls.push(call), t.on?.(call), out);
  const engineDisclosures: typeof m.engineDisclosures = (i) => {
    const r = m.engineDisclosures(i);
    t.inputs = i;
    return {
      ...r,
      erase: (scopes) => seen("erase", r.erase(scopes)),
      resuming: (run) => seen("resuming", r.resuming(run)),
      revokeAll: () => r.revokeAll().then(() => t.revoked?.()),
    };
  };
  return { ...m, engineDisclosures };
});
vi.mock("@heniochos/budget", async (original) => {
  const m = await original<typeof BudgetPart>();
  const requestCommitter: typeof m.requestCommitter = (key, ...rest) => (
    t.keys.push({ key, bytes: new Uint8Array(key) }),
    m.requestCommitter(key, ...rest)
  );
  return { ...m, requestCommitter };
});
vi.mock("@heniochos/authority", async (original) => {
  const m = await original<typeof AuthorityPart>();
  const createContentRelease: typeof m.createContentRelease = (deps) => {
    const r = m.createContentRelease(deps);
    t.releases.push(r as never);
    return r;
  };
  return { ...m, createContentRelease };
});
vi.mock("@heniochos/ledger", async (original) => {
  const m = await original<typeof LedgerPart>();
  const covers = (ref: never, to: never) => t.releases.at(-1)?.covers(ref, to) === true;
  const createGovernance: typeof m.createGovernance = (ledger, deps) => {
    const g = m.createGovernance(ledger, t.mutant ? { ...deps, release: { covers } } : deps);
    const erase: typeof g.erase = async (q, o) => {
      const r = await g.erase(q, o);
      t.external.push(r.ok && r.value.kind === "erased" ? r.value.external : []);
      return r;
    };
    return { ...g, erase };
  };
  return { ...m, createGovernance };
});

const TEXT = "make the tests pass";
/** BIG's output: its call's number, then 40,000 bytes; three chunks of at most 16 KiB. */
const SPILLED = `${TEXT}\n`.repeat(2000);
let spills = 0;
const big = async () => ({
  kind: "completed",
  completion: {
    environment: { placement: "p", exposures: [], names: [], credentialNames: [] },
    exit: { kind: "code", code: 0 },
    ms: 1,
  },
  stdout: new Blob([`${(spills += 1)}`, SPILLED]).stream(),
  stderr: new Blob([]).stream(),
});
/** The coding definition with `total_tokens` enforced at 35,000: each of its calls fits, a spilled item does not. */
const TIGHT = {
  ...CODING,
  plan: {
    ...CODING.plan,
    bindings: {
      ...CODING.plan.bindings,
      envelope: { profile: "default@1", set: { budget: { total_tokens: 35_000 } } },
    },
  },
} as typeof CODING;
const shell = (n: number) => ({ tool: "shell", id: `toolu_${n}`, input: { argv: [BIG] } });
/** A promise and the call that settles it. */
function signal() {
  let fire = () => undefined as void;
  const fired = new Promise<void>((r) => (fire = r));
  return { fire: () => fire(), fired };
}
/** The fixture destination, its chunks and its erase logged in order; chunk `latch.at` is held until `latch.held` fires. */
function latched(root: string) {
  const d = destination(root, "dest-1");
  const erased = d.erase as NonNullable<typeof d.erase>;
  const sizes: number[] = [];
  const log: string[] = [];
  const latch = { at: 0, reached: signal(), held: signal(), erasing: signal() };
  return {
    ...d,
    sizes,
    log,
    latch,
    async deliver(chunk: Uint8Array) {
      const n = sizes.push(chunk.byteLength);
      if (n === latch.at) {
        latch.reached.fire();
        await latch.held.fired;
      }
      await d.deliver(chunk);
      log.push(`chunk ${n}`);
    },
    erase: async (q: never) => (log.push("erase"), latch.erasing.fire(), erased(q)),
  };
}
let operations = 0;
const exportOf = (selection: readonly ContentRef[]) => ({
  operationId: `op-x-${(operations += 1)}`,
  selection,
  destination: "dest-1",
  plaintext: true,
});
/** The run's account stream (`composed-spend.test.ts`' form) and its entries as `<kind> <reservation>`. */
const accountOf = (run: RunRef, partition = "principal-1") =>
  ({
    kind: "control",
    ref: {
      scope: SCOPE,
      partition,
      domain: "accounting",
      stream: `acct-${run.run}`,
    },
  }) as unknown as StreamRef;
const entries = (es: readonly EventEnvelope[]) =>
  es.map((e) => {
    const p = e.payload as { kind?: string; reservation?: string };
    return `${p.kind} ${p.reservation ?? ""}`.trim();
  });
const storeOf = (e: EngineWorld) => {
  const s = e.k.c.store();
  if (!s.ok) {
    throw new Error(s.error.code);
  }
  return s.value;
};
const erasureOf = (e: EngineWorld) => {
  const c = e.k.c.erasure();
  if (!c.ok) {
    throw new Error(c.error.code);
  }
  return c.value;
};
/** The spilled refs of `es`: each settle's `spill` content, in order. */
const spillsOf = (es: readonly EventEnvelope[]) =>
  es.flatMap((x) =>
    x.kind === "effects.effect.settled"
      ? ((x.payload as { spill?: { content: ContentRef }[] }).spill ?? []).map((s) => s.content)
      : [],
  );
/**
 * An engine under the test-only identity with the latched destination, whose run spills `n` outputs of
 * BIG in one step and has ended; compute stops are confirmed, so an erase of its scope can proceed.
 */
async function spilled(label: string, n = 1, tag = "coding", clock?: ControlledTime["clock"]) {
  const ids = erasingIdentity();
  const w = world(label);
  const dest = latched(w.root);
  const definitions = { tight: TIGHT };
  const e = await engineWorld(label, {
    w,
    identity: ids.wrap,
    exports: [dest],
    definitions,
    ...(clock ? { clock } : {}),
  });
  e.backend = confirming(backend({ programs: { [BIG]: big } }));
  e.k.script([
    exchange(
      ROUTE_PATH,
      Array.from({ length: n }, (_, x) => shell(x + 1)),
    ),
    ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
  ]);
  const run = runOf(await e.call("runs/start", { ...start("op-run", TASK), definition: { tag } }));
  await terminalOf(e.k, run);
  return { e, dest, run, refs: spillsOf(await recordsOf(e.k, run)), session: ids.session };
}
const erase = (e: EngineWorld, op: string, scope: unknown, s: () => unknown) =>
  erasureOf(e).erase({
    operation: op,
    scope,
    reason: "user_request",
    session: s(),
    rootExclusion: ROOTS,
  } as never);

/** The export's result in an answer's receipt. */
const resultOf = (a: { result?: { receipt?: { result?: unknown } } }) => a.result?.receipt?.result;
const accountAfter = async (e: EngineWorld, run: RunRef, n: number) =>
  entries(await streamOf(e.k, accountOf(run))).slice(n);

describe("the plaintext export through the disclosure gate (AC1)", () => {
  it("reserves on the run's account before the first decrypt and releases after the last handoff, delivers the item in 16 KiB chunks, closes every key and leaks nothing", async () => {
    const { e, dest, run, refs, session } = await spilled("plain");
    const [item] = refs as [ContentRef];
    const { reader } = storeOf(e).ledger;
    const read = reader.content.bind(reader);
    const before = (await streamOf(e.k, accountOf(run))).length;
    // At the item's decrypt: the account's new entries, the decisions, and a copy of the bytes read.
    const at: { account: string[]; decisions: number; bytes?: Buffer }[] = [];
    vi.spyOn(reader, "content").mockImplementation(async (ref, options) => {
      const seen =
        (ref as ContentRef).digest === item.digest
          ? {
              account: await accountAfter(e, run, before),
              decisions: (await disclosuresOf(e.k)).length,
            }
          : undefined;
      const r = await read(ref, options);
      if (seen) {
        at.push({ ...seen, ...(r.state === "ok" ? { bytes: Buffer.from(r.bytes) } : {}) });
      }
      return r;
    });
    const keys = t.keys.length;
    const a = await e.call("content/export", exportOf([item]));
    expect(resultOf(a)).toMatchObject({ delivery: "plaintext", items: 1 });
    const decision = (await disclosuresOf(e.k)).map((x) => x.payload as { decision: string });
    expect(decision).toEqual([expect.objectContaining({ delivery: "plaintext" })]);
    const reserved = `disclosure-${decision[0]?.decision}`;
    // The decision committed and its budget reserved before the first decrypt; released after the last
    // handoff with nothing consumed, so the account's consumed balance is the run's close.
    expect(at.map((x) => [x.decisions, x.account])).toEqual([[1, [`reserve ${reserved}`]]]);
    const account = (await streamOf(e.k, accountOf(run))).slice(before);
    expect(account.map((x) => x.payload)).toEqual([
      expect.objectContaining({ kind: "reserve", amount: { total_tokens: `${item.byteLength}` } }),
      expect.objectContaining({
        kind: "release",
        released: { total_tokens: `${item.byteLength}` },
      }),
    ]);
    // Exactly the item's bytes, in chunks of at most 16 KiB.
    expect(readFileSync(dest.file).equals(at[0]?.bytes ?? Buffer.alloc(0))).toBe(true);
    expect(dest.sizes).toEqual([16_384, 16_384, item.byteLength - 32_768]);
    const copies = foldSystem(await systemOf(e.k)).copies;
    expect(copies.map((c) => [c.body.destination, c.body.sources])).toEqual([
      [
        expect.objectContaining({ kind: "external", id: "dest-1" }),
        [expect.objectContaining({ erasureScope: item.erasureScope })],
      ],
    ]);
    // The one key the export's committer was given is zero-filled at its end.
    const given = t.keys.slice(keys);
    expect(given.map((k) => k.key.every((b) => b === 0))).toEqual([true]);
    const canaries = canaryForms({
      text: [KEY, TEXT],
      keys: [...kekOf(e.k.w.home), ...given.map((k) => k.bytes)],
    });
    const controls = { principal: "principal-1", description: SHELL_DESCRIPTION };
    expect(scanWorld(e.k.w.home, canaries, controls)).toMatchObject(CLEAN);
    expect(JSON.stringify(a)).not.toContain(TEXT);
    // No content port or released key is left open: the scope's erasure destroys its keys.
    const erased = await erase(e, "op-erase", await scopeOf(e.k, run), session);
    expect(erased.ok && erased.value).toMatchObject({ keys: "destroyed" });
  });
});

describe("provenance and a later erasure (AC5)", () => {
  it("records the export in the provenance index bound to its decision record, and a later erasure of its source scope lists it among the external copies", async () => {
    const { e, run, refs, session } = await spilled("provenance");
    const a = await e.call("content/export", exportOf(refs));
    const { decision } = resultOf(a) as { decision: { stream: StreamRef; seq: number } };
    const [authorized] = await disclosuresOf(e.k);
    expect([authorized?.kind, authorized?.seq]).toEqual([
      "content.disclosure.authorized",
      decision.seq,
    ]);
    // The copy's profile binds that decision record (`recordContentExport`).
    const id = "heniochos/export-profile/content-release@1";
    const profile = digest({ id, delivery: "plaintext", decision });
    const copy = (await systemOf(e.k)).find((x) => x.kind === "data.copy.published");
    expect(copy?.payload).toMatchObject({
      items: 1,
      destination: { kind: "external", id: "dest-1", profile: profile.ok && profile.value },
    });
    const erased = await erase(e, "op-erase", await scopeOf(e.k, run), session);
    expect(erased.ok).toBe(true);
    expect(t.external.at(-1)?.map((x) => x.seq)).toEqual([copy?.seq]);
  });
});

describe("budgets before preparing (AC2)", () => {
  it("answers an export over the run's budget stopped disclosure_budget_exhausted, decrypting nothing, and a second export the same", async () => {
    const { e, dest, refs } = await spilled("exhausted", 1, "tight");
    const { reader } = storeOf(e).ledger;
    const read = vi.spyOn(reader, "content");
    for (const _ of [1, 2]) {
      const a = await e.call("content/export", exportOf(refs));
      expect(resultOf(a)).toMatchObject({ items: 0, stopped: "disclosure_budget_exhausted" });
    }
    expect([read.mock.calls.length, received(dest)]).toEqual([0, false]);
  });

  it("refuses a selection over two runs bounds_exceeded, recording nothing", async () => {
    const { e, refs } = await spilled("one-run");
    const other = runOf(await e.call("runs/start", start("op-other", TASK)));
    await terminalOf(e.k, other);
    const two = [...refs, taskOf(await recordsOf(e.k, other))];
    expect(codeOf(await e.call("content/export", exportOf(two)))).toBe("bounds_exceeded");
    expect([(await disclosuresOf(e.k)).length, (await systemOf(e.k)).length]).toEqual([0, 0]);
  });

  it("delivers a held run's plaintext export over its live meter, its reservation and release on the run's own account stream, and the run then completes with its next append not stale", async () => {
    const w = world("held");
    const dest = destination(w.root, "dest-1");
    const e = await engineWorld("held", { w, exports: [dest], clock: controlledTime().clock });
    e.host = asking(e.k);
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_1", input: { argv: [ASKED] } }]),
      ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
    ]);
    const run = runOf(await e.call("runs/start", start("op-held", TASK)));
    await until(e.k, run, suspended);
    const before = (await streamOf(e.k, accountOf(run))).length;
    const keys = t.keys.length;
    const a = await e.call("content/export", exportOf([taskOf(await recordsOf(e.k, run))]));
    expect([resultOf(a), received(dest)]).toEqual([
      expect.objectContaining({ delivery: "plaintext", items: 1 }),
      true,
    ]);
    const [decision] = (await disclosuresOf(e.k)).map((x) => x.payload as { decision: string });
    const reserved = `disclosure-${decision?.decision}`;
    // On the run's own stream through its live journal: no request key was given to a rebuilt meter,
    // and the release frees the whole reservation, so the disclosure charged nothing.
    const account = (await streamOf(e.k, accountOf(run))).slice(before);
    const [{ amount } = {}] = account.map((x) => x.payload as { amount?: unknown });
    expect([entries(account), account[1]?.payload, t.keys.length - keys]).toEqual([
      [`reserve ${reserved}`, `release ${reserved}`],
      expect.objectContaining({ released: amount }),
      0,
    ]);
    const [view] = (
      (await e.call("approvals/list", {})).result as {
        approvals: { approval: string; binding: string }[];
      }
    ).approvals;
    const { approval, binding } = view ?? {};
    await e.call("approvals/answer", { operationId: "op-a", approval, binding, answer: "approve" });
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    // The run's next appends followed the release on the same journal: its guard reserved again.
    expect((await accountAfter(e, run, before)).slice(2)).toContainEqual(
      expect.stringMatching(/^reserve guard~/u),
    );
    // A started run keeps its live meter off the public run (REQ-POS-221).
    await exitOf(e, run);
    const direct = await startRun(
      requestOf(e.k.w, 1, CODING),
      depsOf(e.k, seamsFor({ history: [] }), backend()),
    );
    if (!direct.ok) {
      throw new Error(JSON.stringify(direct.error));
    }
    expect(["budget" in direct.value.run, direct.value.budget()?.account]).toEqual([
      false,
      expect.objectContaining({ id: `acct-${direct.value.run.handle.run.run}` }),
    ]);
    await direct.value.run.handle.exit;
  });

  it("retries a held run's release under its own operation id when the book moved: the first try revision_stale, the second accepted, the reservation released", async () => {
    const tries: string[] = [];
    const ids = new Map<string, number>();
    const open = new Set<string>();
    let revision = 1;
    // A stand-in live meter: a reused operation id with a new revision is refused, as `meter.ts` does.
    const meter = {
      view: async () => ({ revision, cursors: [] }),
      reserve: async (q: { reservation: string }) => (
        open.add(q.reservation),
        (revision += 1),
        { kind: "accepted" }
      ),
      settle: async (q: { reservation: string; expectedRevision: number }, o: { id: string }) => {
        tries.push(o.id);
        if ((ids.get(o.id) ?? q.expectedRevision) !== q.expectedRevision) {
          return { kind: "refused", reason: { code: "operation_conflict" } };
        }
        ids.set(o.id, q.expectedRevision);
        // The run's guard steps on the book between the first try's view and its append.
        revision += 1;
        if (tries.length === 1) {
          return { kind: "refused", reason: { code: "revision_stale" } };
        }
        open.delete(q.reservation);
        return { kind: "accepted" };
      },
    };
    const t70 = {
      open: async () =>
        ok({
          decrypt: async () => ok(new Uint8Array(1)),
          enqueue: async () => ok(1),
          handoff: async () => ok(1),
        }),
      revoke: async () => undefined,
    };
    const [rebuilt, retired] = [[] as unknown[], [] as unknown[]];
    const r = Disclosure.engineDisclosures({
      owning: async (refs) =>
        ok({
          run: { scope: SCOPE, run: refs[0]?.erasureScope } as never,
          principal: "principal-1",
          conversation: "c-1",
        }),
      held: async () => true,
      meter: async () => ({ meter, account: {} }) as never,
      account: async (o) => (rebuilt.push(o), ok({ meter, account: {} } as never)),
      retire: async (x) => void retired.push(x),
    });
    const ref = { erasureScope: "es-1", origin: SCOPE } as never as ContentRef;
    const answer = await r.ending((async (_call: never, o: object) => {
      const taken = await r.take([ref], o);
      if (!taken.ok) {
        return taken;
      }
      taken.value("d-1");
      const c = await r.open("d-1", { limits: { bytes: 1 } } as never, t70 as never);
      return c.ok ? c.value.handoff() : c;
    }) as never)({} as never, {});
    expect(answer).toMatchObject({ ok: true });
    expect([tries, [...open], rebuilt, retired]).toEqual([
      ["op-disclosure-d-1-release", "op-disclosure-d-1-release-1"],
      [],
      [],
      [],
    ]);
  });
});

describe("the barrier: revoke and erase ordered with each handoff (AC3)", () => {
  it("delivers item 1 and not item 2 when the call aborts at item 1's last chunk: stopped authority_revoked, T70's decision revoked", async () => {
    const { e, dest, refs } = await spilled("revoke", 2);
    dest.latch.at = 3;
    const abort = new AbortController();
    const request = { jsonrpc: "2.0", id: 1, method: "content/export", params: exportOf(refs) };
    const answer = e.owner.call(request as never, { signal: abort.signal });
    await dest.latch.reached.fired;
    const to = { recipient: "dest-1", route: "content.export" } as never;
    const covered = () => t.releases.at(-1)?.covers(refs[1] as never, to);
    expect(covered()).toBe(true);
    abort.abort();
    dest.latch.held.fire();
    expect(resultOf((await answer) as never)).toMatchObject({
      items: 1,
      stopped: "authority_revoked",
    });
    expect([dest.log, covered()]).toEqual([["chunk 1", "chunk 2", "chunk 3"], false]);
  });

  it("orders a scope's erasure after item 1's last chunk: no byte of item 2, an unknown outcome, and the report lists the export's copy", async () => {
    const { e, dest, run, refs, session } = await spilled("erase", 2);
    dest.latch.at = 3;
    const answer = e.call("content/export", exportOf(refs));
    await dest.latch.reached.fired;
    // Released at the registry's erase, or at the destination's erase adapter if that is never called.
    t.on = (call) => call === "erase" && dest.latch.held.fire();
    void dest.latch.erasing.fired.then(() => dest.latch.held.fire());
    const erased = await erase(e, "op-erase", await scopeOf(e.k, run), session);
    t.on = undefined;
    expect((await answer).result?.class).toBe("outcome-unknown");
    expect(dest.log).toEqual(["chunk 1", "chunk 2", "chunk 3", "erase"]);
    expect(
      erased.ok && erased.value.copies.map((c) => [c.target.kind, c.target.id, c.outcome]),
    ).toEqual([["destination", "dest-1", "verified_deleted"]]);
  });

  it("the gate's own barrier: a handoff after the registry's revoke or erase sends nothing, and an open after its scope's erasure reserves and decrypts nothing", async () => {
    const [sent, reserved] = [[] as string[], [] as string[]];
    const revoked = signal();
    const meter = {
      view: async () => ({ revision: 1, cursors: [] }),
      reserve: async (q: { reservation: string }) => (
        reserved.push(q.reservation),
        { kind: "accepted" }
      ),
      settle: async () => ({ kind: "accepted" }),
    };
    // T70's channel, its revoke held until released: only the gate's barrier stops a send.
    const t70 = {
      open: async () =>
        ok({
          decrypt: async () => (sent.push("decrypt"), ok(new Uint8Array(1))),
          enqueue: async () => ok(1),
          handoff: async () => (sent.push("handoff"), ok(1)),
        }),
      revoke: () => revoked.fired,
    };
    const r = Disclosure.engineDisclosures({
      owning: async (refs) =>
        ok({
          run: { scope: SCOPE, run: refs[0]?.erasureScope } as never,
          principal: "principal-1",
          conversation: "c-1",
        }),
      held: async () => false,
      meter: async () => undefined,
      account: async () => ok({ meter, account: {}, key: new Uint8Array(32) } as never),
      retire: async () => undefined,
    });
    const ref = (scope: string) => ({ erasureScope: scope, origin: SCOPE }) as never as ContentRef;
    const erase = (scope: string) => r.erase([{ erasureScope: scope } as never]);
    /** One export of `scope`'s item through the wrapped handler: `first` before its open, `then` on its channel. */
    const exported = (
      scope: string,
      then: (c: ExportChannel, d: string) => Promise<unknown>,
      first?: () => Promise<unknown>,
    ) =>
      r.ending((async (_call: never, o: object) => {
        const taken = await r.take([ref(scope)], o);
        if (!taken.ok) {
          return taken;
        }
        taken.value(`d-${scope}`);
        await first?.();
        const c = await r.open(`d-${scope}`, { limits: { bytes: 1 } } as never, t70 as never);
        return c.ok ? then(c.value, `d-${scope}`) : c;
      }) as never)({} as never, {}) as Promise<unknown>;
    const one = exported("es-1", (c, d) => {
      void r.revoke(d);
      const h = c.handoff();
      revoked.fire();
      return h;
    });
    expect(await one).toMatchObject({ ok: false, error: { code: "authority_revoked" } });
    const two = exported("es-2", (c) => (void erase("es-2"), c.handoff()));
    expect(await two).toMatchObject({ ok: false, error: { code: "generation_stale" } });
    const three = exported(
      "es-3",
      (c) => c.decrypt(ref("es-3")),
      () => erase("es-3"),
    );
    expect(await three).toMatchObject({ ok: false, error: { code: "generation_stale" } });
    expect([reserved, sent]).toEqual([["disclosure-d-es-1", "disclosure-d-es-2"], []]);
  });
});

describe("custody lost (AC4)", () => {
  it("answers a plaintext export items 0 with a stopped code: no byte delivered and no reservation held", async () => {
    const { e, dest, run, refs } = await spilled("lost");
    // The test process's one child is the composition's sidecar (`engine-access.test.ts`' form).
    const kids = children();
    expect(kids).toHaveLength(1);
    process.kill(kids[0] as number, "SIGKILL");
    await turns(() => {
      const { state, roles } = e.k.c.status();
      return state === "degraded" && roles.custody === "lost";
    });
    const before = (await streamOf(e.k, accountOf(run))).length;
    const a = await e.call("content/export", exportOf(refs));
    const { items, stopped } = resultOf(a) as { items?: number; stopped?: string };
    expect([items, stopped]).toEqual([0, "custody_unavailable"]);
    expect([received(dest), await accountAfter(e, run, before)]).toEqual([false, []]);
  });
});

/** Every content ref in `v` (governance's walk: a `keyed-content@1` artifact ref). */
function refsIn(v: unknown): ContentRef[] {
  if (Array.isArray(v)) {
    return v.flatMap(refsIn);
  }
  if (typeof v !== "object" || v === null) {
    return [];
  }
  const keyed = (v as { digestDomain?: string }).digestDomain === "keyed-content@1";
  return keyed ? [v as ContentRef] : Object.values(v).flatMap(refsIn);
}
/**
 * Plaintext exports to dest-1 of every ref in the run's records that its principal can export (each in the
 * run's own erasure scope, 32 to a selection), then governance's content-bearing export of the run.
 */
async function bundled(label: string) {
  const { e, run, refs } = await spilled(label);
  const records = await recordsOf(e.k, run);
  const all = refsIn(records.map((x) => x.payload));
  const own = all.filter(
    (r, n) =>
      r.erasureScope === refs[0]?.erasureScope && all.findIndex((x) => x.digest === r.digest) === n,
  );
  for (let n = 0; n < own.length; n += 32) {
    const a = await e.call("content/export", exportOf(own.slice(n, n + 32)));
    expect(resultOf(a)).toMatchObject({
      delivery: "plaintext",
      items: own.slice(n, n + 32).length,
    });
  }
  const governance = e.k.c.governance();
  if (!governance.ok) {
    throw new Error(governance.error.code);
  }
  const system = (await systemOf(e.k)).length;
  const r = await governance.value.exportRuns({
    runs: [run],
    destination: { id: "dest-1", recipient: "dest-1", route: "content.export" },
    profile: { id: "with-content", content: "include" },
    by: "principal-1",
    purpose: "export",
  } as never);
  const at = r.ok ? undefined : (r.error.path?.[1] as number);
  return {
    r,
    at: records.find((x) => x.seq === at)?.kind,
    written: (await systemOf(e.k)).length - system,
  };
}

describe("governance's content-bearing export on the composed engine (AC6)", () => {
  it("refuses exportRuns with content included release_required at the run's first item, after plaintext exports of every item its principal can export, writing nothing", async () => {
    const { r, at, written } = await bundled("bundle");
    expect([r.ok || r.error.code, at, written]).toEqual([
      "release_required",
      "ledger.run.created",
      0,
    ]);
  });

  // The contract's form, the bundle passing with the plaintext in it, cannot be met by a composed run:
  // its `compose.plan.bound` names the plan document in the shared `plans` scope, which no principal owns.
  it("the committed mutant: governance over T70's landed covers finds every exported item covered, refusing only the plan document no principal's decision can name", async () => {
    t.mutant = true;
    try {
      const { r, at } = await bundled("bundle-mutant");
      expect([r.ok || r.error.code, at]).toEqual(["release_required", "compose.plan.bound"]);
    } finally {
      t.mutant = false;
    }
  });
});

describe("the per-run order between an export and a resume (AC7)", () => {
  it("takes a suspended run over only once a plaintext export of it ends: the export's release precedes the resume's first account record, and the run completes", async () => {
    const w = world("order");
    const dest = latched(w.root);
    const e = await engineWorld("order", { w, exports: [dest] });
    // A run outside the engine (`engine-resume.test.ts`' form): its CHECK dispatched and settled, then
    // stopped host_shutdown while its next model request is held at the transport.
    const next = signal();
    let requests = 0;
    e.k.before = (init) =>
      (requests += 1) === 2
        ? (next.fire(),
          new Promise<void>((_, reject) =>
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason as Error), {
              once: true,
            }),
          ))
        : Promise.resolve();
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_1", input: { argv: [CHECK] } }]),
      ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
    ]);
    const definitionDigest = digest(CODING);
    const r = requestOf(e.k.w, 1, CODING);
    const started = await startRun(r, depsOf(e.k, seamsFor({ history: [] }), backend()), {
      ...(definitionDigest.ok ? { definitionDigest: definitionDigest.value } : {}),
    });
    if (!started.ok) {
      throw new Error(JSON.stringify(started.error));
    }
    await next.fired;
    started.value.run.handle.stop("host_shutdown");
    expect(await started.value.run.handle.exit).toMatchObject({ kind: "suspended" });
    const { run } = r;
    const kinds = (await recordsOf(e.k, run)).map((x) => x.kind);
    expect(kinds).toEqual(
      expect.arrayContaining(["sandbox.probe.recorded", "effects.effect.settled"]),
    );
    const before = (await streamOf(e.k, accountOf(run))).length;
    dest.latch.at = 1;
    // An item of the run's own erasure scope.
    const { erasureScope } = await scopeOf(e.k, run);
    const item = refsIn((await recordsOf(e.k, run)).map((x) => x.payload)).find(
      (x) => x.erasureScope === erasureScope,
    );
    const exported = e.call("content/export", exportOf([item as ContentRef]));
    await dest.latch.reached.fired;
    // Released at the resume's wait for the run's slot, or at the resumed run's first model request.
    const reached = signal();
    e.k.before = async () => reached.fire();
    t.on = (call) => call === "resuming" && dest.latch.held.fire();
    void reached.fired.then(() => dest.latch.held.fire());
    const head = await storeOf(e).ledger.reader.head(run);
    const resumed = e.call("runs/resume", { operationId: "op-resume", run, expectedHead: head });
    expect(resultOf(await exported)).toMatchObject({ delivery: "plaintext", items: 1 });
    expect((await resumed).result?.class).toBe("success");
    expect((await terminalOf(e.k, run)).kind).toBe("ledger.run.completed");
    t.on = undefined;
    const [decision] = (await disclosuresOf(e.k)).map((x) => x.payload as { decision: string });
    const reserved = `disclosure-${decision?.decision}`;
    expect((await accountAfter(e, run, before)).slice(0, 3)).toEqual([
      `reserve ${reserved}`,
      `release ${reserved}`,
      expect.stringMatching(/^reserve guard~/u),
    ]);
  });
});

describe("drain's revokes (T94n.9a AC6)", () => {
  it("revokes a plaintext export at drain without holding the driven run's stop: the run exits while item 1 is held, then the export stops authority_revoked after item 1, and drain resolves after its answer", async () => {
    // The controlled clock moves only when told, so the approval wait below never times out.
    const { e, dest, run, refs } = await spilled("drain", 2, "coding", controlledTime().clock);
    await exitOf(e, run);
    // A second run, driven and held in an approval wait.
    e.host = asking(e.k);
    e.k.script([
      exchange(ROUTE_PATH, [{ tool: "shell", id: "toolu_1", input: { argv: [ASKED] } }]),
      ...Array.from({ length: 6 }, () => exchange(ROUTE_PATH)),
    ]);
    const driven = runOf(await e.call("runs/start", start("op-driven", TASK)));
    await until(e.k, driven, suspended);
    expect(await t.inputs?.held(driven)).toBe(true);
    dest.latch.at = 3;
    const order: string[] = [];
    const answer = e.call("content/export", exportOf(refs)).then((a) => (order.push("answer"), a));
    await dest.latch.reached.fired;
    const to = { recipient: "dest-1", route: "content.export" } as never;
    const covered = () => t.releases.at(-1)?.covers(refs[1] as never, to);
    expect(covered()).toBe(true);
    // Read once the revokes have settled, before `drain` returns and the store's role stops.
    let copies: unknown[] = [];
    t.revoked = async () =>
      void (copies = (await systemOf(e.k))
        .filter((x) => x.kind === "data.copy.published")
        .map((x) => x.payload));
    // Still driven at the drain's call.
    expect(await t.inputs?.held(driven)).toBe(true);
    // A deadline after the exits: the controlled clock reads the wall clock until it is moved.
    const deadline = new Date(Date.now() + 120_000).toISOString();
    const drained = e.k.c.drain(deadline).then((d) => (order.push("drain"), d));
    // The order: the driven run's exit settles, and the engine lets it go, while the latch holds item 1.
    let held = true;
    for (let n = 0; n < 20_000 && held; n += 1) {
      held = (await t.inputs?.held(driven)) !== false;
      await new Promise((r) => setImmediate(r));
    }
    expect([held, order, dest.log]).toEqual([false, [], ["chunk 1", "chunk 2"]]);
    dest.latch.held.fire();
    expect(resultOf((await answer) as never)).toMatchObject({
      items: 1,
      stopped: "authority_revoked",
    });
    // The driven run's exit settled before the deadline.
    expect(await drained).toMatchObject({ kind: "drained", completed: true });
    t.revoked = undefined;
    expect([order, dest.log, covered(), copies]).toEqual([
      ["answer", "drain"],
      ["chunk 1", "chunk 2", "chunk 3"],
      false,
      [expect.objectContaining({ items: 1 })],
    ]);
  });

  it("refuses the open of a slot taken before revokeAll and opened after it, and of a slot taken after it, authority_revoked: nothing reserved, nothing decrypted", async () => {
    const [sent, reserved] = [[] as string[], [] as string[]];
    const meter = {
      view: async () => ({ revision: 1, cursors: [] }),
      reserve: async (q: { reservation: string }) => (
        reserved.push(q.reservation),
        { kind: "accepted" }
      ),
      settle: async () => ({ kind: "accepted" }),
    };
    const t70 = {
      open: async () =>
        ok({
          decrypt: async () => (sent.push("decrypt"), ok(new Uint8Array(1))),
          enqueue: async () => ok(1),
          handoff: async () => (sent.push("handoff"), ok(1)),
        }),
      revoke: async () => undefined,
    };
    const r = Disclosure.engineDisclosures({
      owning: async (refs) =>
        ok({
          run: { scope: SCOPE, run: refs[0]?.erasureScope } as never,
          principal: "principal-1",
          conversation: "c-1",
        }),
      held: async () => false,
      meter: async () => undefined,
      account: async () => ok({ meter, account: {}, key: new Uint8Array(32) } as never),
      retire: async () => undefined,
    });
    const ref = (scope: string) => ({ erasureScope: scope, origin: SCOPE }) as never as ContentRef;
    /** One export of `scope`'s item through the wrapped handler: `first` between its decision and its open. */
    const exported = (scope: string, first?: () => void) =>
      r.ending((async (_call: never, o: object) => {
        const taken = await r.take([ref(scope)], o);
        if (!taken.ok) {
          return taken;
        }
        taken.value(`d-${scope}`);
        first?.();
        const c = await r.open(`d-${scope}`, { limits: { bytes: 1 } } as never, t70 as never);
        return c.ok ? c.value.decrypt(ref(scope)) : c;
      }) as never)({} as never, {}) as Promise<unknown>;
    let all: Promise<void> | undefined;
    // Taken before the drain's revokeAll, opened after it; revokeAll settles once that call has answered.
    const one = exported("es-1", () => void (all = r.revokeAll()));
    expect(await one).toMatchObject({ ok: false, error: { code: "authority_revoked" } });
    await all;
    // Taken after it: the latch marks the slot as it is taken.
    const two = exported("es-2");
    expect(await two).toMatchObject({ ok: false, error: { code: "authority_revoked" } });
    expect([reserved, sent]).toEqual([[], []]);
  });
});

/** FIX.4's commands: A's own, the one both runs run, and B's own, each answering its own path. */
const [ONLY_A, BOTH, ONLY_B] = ["/fixture/bin/only-a", "/fixture/bin/both", "/fixture/bin/only-b"];
const PROGRAMS = [ONLY_A, BOTH, ONLY_B];
const echoes = Object.fromEntries(
  PROGRAMS.map((p) => [
    p,
    async (_o?: unknown, _r?: unknown, echo?: (out: string) => unknown) => echo?.(p),
  ]),
);
/** An engine world with dest-1 (FIX.4): its runs start without the engine, in one conversation. */
async function sharing(label: string) {
  const w = world(label);
  const dest = destination(w.root, "dest-1");
  return { e: await engineWorld(label, { w, exports: [dest] }), dest };
}
/** Run `n`, one shell call of each program in turn, awaited to its exit; `grants` join the user layer. */
const scripted = (
  e: EngineWorld,
  n: number,
  programs: readonly string[],
  o: { grants?: readonly object[]; edit?: ScriptOptions["edit"] } = {},
) =>
  runScripted(
    e.k,
    n,
    programs.map((p, x) => [{ tool: "shell", id: `toolu_${x + 1}`, input: { argv: [p] } }]),
    {
      host: { programs: PROGRAMS, ...(o.grants ? { grants: o.grants } : {}) },
      backend: { programs: echoes },
      ...(o.edit ? { edit: o.edit } : {}),
    },
  );
/** Each settled tool result's content, in order (T97c.1's `resultsOf`). */
const resultsIn = (es: readonly EventEnvelope[] = []) =>
  es.flatMap((x) => {
    const p = x.payload as { outcome?: { result?: { content?: ContentRef } } };
    const c = x.kind === "effects.effect.settled" ? p.outcome?.result?.content : undefined;
    return c ? [c] : [];
  });
const refusalIn = (a: Answer) => (a.result as { refusal?: object } | undefined)?.refusal;
/** What an export may write: the decisions, the system stream and each named account, as counts. */
const written = async (e: EngineWorld, accounts: readonly StreamRef[]) =>
  Promise.all(
    [disclosuresOf(e.k), systemOf(e.k), ...accounts.map((s) => streamOf(e.k, s))].map(
      async (x) => (await x).length,
    ),
  );
/** A plaintext export of `selection` delivered whole: one reserve and its release on `run`'s account, nothing on `others'`. */
async function chargedTo(
  e: EngineWorld,
  selection: readonly ContentRef[],
  run: RunRef,
  others: readonly RunRef[],
) {
  const at = [run, ...others];
  const before = await Promise.all(at.map(async (r) => (await streamOf(e.k, accountOf(r))).length));
  const a = await e.call("content/export", exportOf(selection));
  expect(resultOf(a)).toMatchObject({ delivery: "plaintext", items: selection.length });
  const [{ decision } = { decision: "" }] = (await disclosuresOf(e.k))
    .slice(-1)
    .map((x) => x.payload as { decision: string });
  const reserved = `disclosure-${decision}`;
  expect(await Promise.all(at.map((r, n) => accountAfter(e, r, before[n] ?? 0)))).toEqual([
    [`reserve ${reserved}`, `release ${reserved}`],
    ...others.map(() => []),
  ]);
}
/** A header-only child of `parent` in a conversation of its own, parked as `parkedBeside` parks. */
async function childOf(e: EngineWorld, parent: RunRef): Promise<RunRef> {
  const header = {
    conversation: "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4d99",
    principal: "principal-1",
    participantClass: "native",
    start: "started",
    parent: { run: parent.run },
  };
  const created = await storeOf(e).ledger.createRun(header as never, [{ part: "_fix4" }]);
  if (!created.ok) {
    throw new Error(created.error.code);
  }
  const w = created.value;
  const payload = { resumesWithoutProgress: 5, maxResumesWithoutProgress: 5 };
  const schema = LEASE_SCHEMAS["ledger.run.parked"];
  const parked = await w.tryAppend([{ kind: "ledger.run.parked", schema, payload } as never]);
  if (!parked.ok) {
    throw new Error(parked.error.code);
  }
  await w.lease.release();
  return w.run as RunRef;
}
/** AC3's world: run A of its own command and the shared one, then run B of the shared one and its own. */
async function twoRuns(label: string) {
  const { e, dest } = await sharing(label);
  const a = await scripted(e, 1, [ONLY_A, BOTH]);
  const b = await scripted(e, 2, [BOTH, ONLY_B]);
  const [own, shared] = resultsIn(a.events) as [ContentRef, ContentRef];
  const [again, theirs] = resultsIn(b.events) as [ContentRef, ContentRef];
  return { e, dest, a, b, A: numbered(1), B: numbered(2), own, shared, again, theirs };
}

describe("the capturing run in an erasure scope several runs share (FIX.4; ADR-386)", () => {
  it("delivers a completed run's export after a start in its conversation refused after its header, on its own account (AC1)", async () => {
    const { e, dest } = await sharing("refused-start");
    const a = await scripted(e, 1, [ONLY_A]);
    const env = SECRET_USE();
    const grant = { ...env, scope: { ...env.scope, exposure: "process-env" } };
    const r = await scripted(e, 2, [], { grants: [grant] });
    const [A, R] = [numbered(1), numbered(2)];
    expect([
      a.events?.at(-1)?.kind,
      (r.exit as { error?: unknown } | undefined)?.error,
      r.events?.map((x) => x.kind).includes("ledger.run.created"),
      (await streamOf(e.k, accountOf(R))).map((x) => x.kind),
    ]).toEqual([
      "ledger.run.completed",
      expect.objectContaining({ code: "feature_unavailable" }),
      true,
      [],
    ]);
    const items = resultsIn(a.events);
    expect(items.length).toBeGreaterThan(0);
    await chargedTo(e, items, A, [R]);
    expect(readFileSync(dest.file, "utf8")).toContain(ONLY_A);
  });

  it("delivers a completed run's export beside header-only runs of its scope, the scoring run's form and a child, on its own account (AC2)", async () => {
    const { e } = await sharing("header-only");
    const a = await scripted(e, 1, [ONLY_A]);
    const A = numbered(1);
    const items = resultsIn(a.events);
    expect([a.events?.at(-1)?.kind, items.length > 0]).toEqual(["ledger.run.completed", true]);
    const parked = await parkedBeside(e, A);
    await chargedTo(e, items, A, [parked]);
    const child = await childOf(e, A);
    expect(await scopeOf(e.k, child)).toEqual(await scopeOf(e.k, A));
    await chargedTo(e, items, A, [parked, child]);
  });

  it("charges each export to the first run whose records reference its item, never a later run (AC3)", async () => {
    const { e, a, b, A, B, own, shared, again, theirs } = await twoRuns("later-run");
    // One digest for the shared item, since content is keyed per scope; each own item in its run's records only.
    const inA = referencedDigests(a.events?.map((x) => x.payload));
    const inB = referencedDigests(b.events?.map((x) => x.payload));
    expect([
      [a, b].map((x) => x.events?.at(-1)?.kind),
      shared.digest === again.digest,
      [own, shared, theirs].map((x) => [inA.has(x.digest), inB.has(x.digest)]),
    ]).toEqual([
      ["ledger.run.completed", "ledger.run.completed"],
      true,
      [
        [true, false],
        [true, true],
        [false, true],
      ],
    ]);
    await chargedTo(e, [own], A, [B]);
    await chargedTo(e, [theirs], B, [A]);
    await chargedTo(e, [shared], A, [B]);
  });

  it("refuses a selection spanning two runs bounds_exceeded and an item no record references forbidden, recording nothing (AC4)", async () => {
    const { e, dest, A, B, own, theirs } = await twoRuns("no-capture");
    const forged = { ...own, digest: `hmac-sha256:${"0".repeat(64)}` } as const;
    const before = await written(e, [accountOf(A), accountOf(B)]);
    const span = await e.call("content/export", exportOf([own, theirs]));
    const unreferenced = await e.call("content/export", exportOf([forged]));
    expect([
      refusalIn(span),
      refusalIn(unreferenced),
      await written(e, [accountOf(A), accountOf(B)]),
      received(dest),
    ]).toEqual([
      expect.objectContaining({ code: "bounds_exceeded", path: ["selection"] }),
      expect.objectContaining({
        code: "forbidden",
        reason: "an export needs current read authority over every item",
        path: ["selection"],
      }),
      before,
      false,
    ]);
  });

  it("refuses another principal's item forbidden, though a header-only run of the caller's passes the owner check, recording nothing (AC4)", async () => {
    const { e, dest } = await sharing("other-principal");
    const x = await scripted(e, 1, [ONLY_A], {
      edit: (r, d) => [{ ...r, spec: { ...r.spec, principal: "principal-2" } as never }, d],
    });
    const X = numbered(1);
    const items = resultsIn(x.events);
    expect(items.length).toBeGreaterThan(0);
    await parkedBeside(e, X);
    const before = await written(e, [accountOf(X, "principal-2")]);
    const a = await e.call("content/export", exportOf(items));
    expect([refusalIn(a), await written(e, [accountOf(X, "principal-2")]), received(dest)]).toEqual(
      [
        expect.objectContaining({
          code: "forbidden",
          reason: "an export needs current read authority over every item",
        }),
        before,
        false,
      ],
    );
  });

  it("resolves the capturing run over stub runs: the first covering run of the call's principal, or a refusal, reading nothing past it (AC5)", async () => {
    const stub = (id: string, principal = "principal-1") =>
      ({ run: { scope: SCOPE, run: id } as never, principal, conversation: "c-1" }) as const;
    const [r1, r2, r3, r4] = [stub("r1"), stub("r2"), stub("r3", "principal-2"), stub("r4")];
    const referenced: Record<string, readonly string[]> = {
      r1: ["d1", "d2"],
      r2: ["d2", "d3"],
      r3: ["d4"],
      r4: ["d4"],
    };
    const item = (d: string) => ({ digest: d, erasureScope: "es-1", origin: SCOPE }) as never;
    const resolve = async (
      runs: readonly Disclosure.OwningRun[],
      digests: readonly string[],
      principal: string | undefined,
    ) => {
      const read: string[] = [];
      const r = await Disclosure.capturingRun(runs, digests.map(item), principal, async (o) => {
        read.push(o.run.run);
        return new Set(referenced[o.run.run]);
      });
      return [r.ok ? r.value.run.run : [r.error.code, r.error.path ?? null], read];
    };
    const p1 = "principal-1";
    expect(
      await Promise.all([
        resolve([r1, r2], ["d9"], p1),
        resolve([], ["d1"], p1),
        resolve([r1, r2], ["d1", "d3"], p1),
        resolve([r1, r2], ["d2"], p1),
        resolve([r3, r4], ["d4"], p1),
        resolve([r1], ["d1"], undefined),
      ]),
    ).toEqual([
      [
        ["forbidden", ["selection"]],
        ["r1", "r2"],
      ],
      [["forbidden", null], []],
      [
        ["bounds_exceeded", ["selection"]],
        ["r1", "r2"],
      ],
      ["r1", ["r1"]],
      [["forbidden", ["selection"]], ["r3"]],
      [["forbidden", ["selection"]], []],
    ]);
  });
});
