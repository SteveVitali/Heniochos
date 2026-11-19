// T58 (REQ-ARCH-1008, REQ-HST-219, REQ-POS-519, REQ-RUN-623, REQ-SEC-220, -613, -618, -714; SD-118, SD-078):
// approval stages B and C over a run admitted through `createAuthority`, its real decision point, stage A
// (T57), testkit's fake ledger as the run's record and a stand-in scope journal for its authority stream.
// Issuance commits the selection and its result in one transaction or nothing; a run or standing mint lies
// between the request and its ask grant and is carved out of it; standing grants stay in their run; stage
// C commits in the marker's group through the SD-196 hook; and each element of the revalidation set, and
// each sealed member of a prepared permit, denies when it changes. Every journal record is checked against
// its committed schema by the stand-in.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { RecordRef } from "@heniochos/contracts";
import type {
  CapabilityRequirement,
  IssuanceView,
  ProposedEffect,
  UseCommand,
} from "@heniochos/contracts/authority";
import {
  authorityJournal,
  contains,
  normalizeCapability,
  standingGrants,
} from "@heniochos/authority";
import { createFakeLedger, seededRandom } from "@heniochos/testkit";
import { describe, expect, it } from "vitest";
import {
  READ_ASK,
  READ_FORBID,
  STANDING_TTL,
  admitInto,
  intentDraft,
  readEffect,
  world as base,
} from "./continuation-support.js";
import { R, RUN, cref } from "./decide-support.js";
import { STORE } from "./admission-support.js";

// Every journal record is checked against its committed schema here (the kit cases run from a transpiled copy, with no schema files).
const SCHEMAS = fileURLToPath(new URL("../../contracts/schemas/", import.meta.url));
const schemaOf = (id: string): unknown =>
  JSON.parse(
    readFileSync(
      `${SCHEMAS}${id.replace(/^heniochos\//u, "").replace(/@(\d+)$/u, ".$1")}.json`,
      "utf8",
    ),
  );
const world = (o: Omit<Parameters<typeof base>[0] & object, "schema"> = {}) =>
  base({ ...o, schema: schemaOf });
const kinds = (w: Awaited<ReturnType<typeof world>>) => w.journal.records().map((e) => e.kind);
const issued = (v: unknown) => (v as { state: string; result: Record<string, unknown> }).result;
const stateOf = (v: unknown) => (v as { state?: string }).state;
const codeOf = (v: unknown) =>
  (v as { reason?: { code?: string } }).reason?.code ??
  (issued(v)?.["reason"] as { code?: string } | undefined)?.code;
const capOf = (g: { kind: string; scope: unknown }) =>
  ({ kind: g.kind, scope: g.scope }) as CapabilityRequirement;
const refused = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? "ok" : r.error?.code);

describe("issuance in one transaction (AC1; REQ-HST-219, REQ-RUN-623)", () => {
  it("commits the selection and the result together on the run's authority journal for once, run and standing answers", async () => {
    for (const [scope, expected] of [
      ["once", ["authority.issuance.pending", "authority.issuance.issued"]],
      [
        "run",
        ["authority.issuance.pending", "authority.issuance.issued", "authority.grant.issued"],
      ],
      [
        "standing",
        ["authority.issuance.pending", "authority.issuance.issued", "authority.grant.issued"],
      ],
    ] as const) {
      const w = await world();
      const key = await w.approve(readEffect(1), scope);
      const before = (await w.runEvents()).length;
      const v = await w.stage.continue(key);
      expect([stateOf(v), issued(v)["scopeKind"]], scope).toEqual(["issued", scope]);
      const records = w.journal.records(authorityJournal(RUN, "p-1"));
      expect(
        [records.map((e) => e.kind), new Set(records.map((e) => e.commit)).size],
        scope,
      ).toEqual([expected, 1]);
      // B writes nothing to the run stream: its records are the authority journal's.
      expect((await w.runEvents()).length, scope).toBe(before);
      // A terminal result is returned as committed, by the same stage and after a process loss.
      expect(await w.stage.continue(issued(v)["key"] as never), scope).toEqual(v);
      expect(await w.restart().lookup(issued(v)["key"] as never), scope).toEqual({
        kind: "visible",
        value: v,
      });
    }
  });

  it("leaves neither the selection nor the result, nor a minted grant, when the store fails between them, and issues on the retry", async () => {
    for (const scope of ["once", "run"] as const) {
      const w = await world();
      const key = await w.approve(readEffect(1), scope);
      const version = w.admitted.view().version;
      w.fault.point = 1;
      expect(
        [stateOf(await w.stage.continue(key)), codeOf(await w.stage.continue(key))],
        scope,
      ).toEqual(["unavailable", "store_error"]);
      expect([kinds(w), w.admitted.view().version], scope).toEqual([[], version]);
      w.fault.point = -1;
      expect(
        stateOf(await w.stage.lookup(key).then((l) => (l.kind === "visible" ? l.value : l))),
        scope,
      ).toBe("pending");
      expect(stateOf(await w.stage.continue(key)), scope).toBe("issued");
      expect(w.admitted.view().version, scope).toBe(scope === "run" ? version + 1 : version);
    }
  });

  it("refuses an answer whose principal is no longer eligible, and records the refusal with no grant", async () => {
    const w = await world();
    const key = await w.approve(readEffect(1), "run");
    w.revoked.add("p-1");
    const v = await w.stage.continue(key);
    expect([stateOf(v), codeOf(v), kinds(w)]).toEqual([
      "refused",
      "ineligible_principal",
      ["authority.issuance.pending", "authority.issuance.refused"],
    ]);
    expect(
      w.admitted
        .view()
        .grants()
        .filter((g) => g.origin === "approval"),
    ).toEqual([]);
  });

  it("issues nothing for a wake signal or an inbox message that carries no answer, or for a denied one", async () => {
    const w = await world();
    const d = await w.ask(readEffect(1));
    const wake = {
      approval: { scope: STORE, id: d.approval },
      winningAnswer: { scope: STORE, id: "an-from-a-wake" },
      ordinal: 1,
    } as never;
    expect([stateOf(await w.stage.continue(wake)), codeOf(await w.stage.continue(wake))]).toEqual([
      "unavailable",
      "issuance_not_found",
    ]);
    const denied = await w.stageA.answer(
      { scope: STORE, principal: "p-1", id: "o-deny" } as never,
      {
        approval: { scope: STORE, id: d.approval },
        binding: d.binding,
        request: {
          domain: "scoped-request@1",
          scope: STORE,
          epoch: 1,
          digest: `hmac-sha256:${"4".repeat(64)}`,
        },
        choice: { approve: false, scope: "once" },
      } as never,
    );
    expect(denied.kind).toBe("committed");
    const key = {
      approval: { scope: STORE, id: d.approval },
      winningAnswer: {
        scope: STORE,
        id: (denied as { receipt: { answer: { id: string } } }).receipt.answer.id,
      },
      ordinal: 1,
    } as never;
    expect(codeOf(await w.stage.continue(key))).toBe("issuance_not_found");
    expect(kinds(w)).toEqual([]);
  });
});

describe("the mint and its carve (AC2; REQ-SEC-220, REQ-SEC-618, REQ-POS-519)", () => {
  // A seeded generator over capability@2 path scopes: an ask grant over a random subtree, a request inside it.
  const SEED = 58;
  it(`mints a run grant between the request's scope and the ask grant's, carved out of it, never wider than the selection (seed ${SEED}, 24 cases)`, async () => {
    const random = seededRandom(SEED);
    const pick = (xs: readonly string[]) => xs[Math.floor(random.next() * xs.length)] as string;
    for (let n = 0; n < 24; n += 1) {
      const segs = Array.from({ length: 1 + Math.floor(random.next() * 3) }, () =>
        pick(["a", "b", "c", "d"]),
      );
      const cut = Math.floor(random.next() * segs.length);
      const root = `/fixture/data/${segs.slice(0, cut).join("/")}`.replace(/\/$/u, "");
      const except = random.next() < 0.5 ? [`${root}/zz-${n}/**`] : [];
      const ask = {
        kind: "fs.read",
        scope: { paths: { include: [`${root}/**`], except } },
        mode: "ask",
        id: "read-ask",
      };
      const path = `/fixture/data/${segs.join("/")}/f${n}.txt`;
      const w = await world({ grants: [ask] });
      const v = await w.stage.continue(await w.approve(readEffect(1, path), "run"));
      expect(stateOf(v), path).toBe("issued");
      const view = w.admitted.view();
      const minted = view.grants().find((g) => g.origin === "approval");
      const asked = view.grants().find((g) => g.mode === "ask");
      if (!minted || !asked) throw new Error("no grant");
      const request = R.read(path);
      const selection = normalizeCapability(request);
      if (!selection.ok) throw new Error("selection");
      expect(
        [
          contains(capOf(minted), request),
          contains(capOf(asked), capOf(minted)),
          contains(selection.value, capOf(minted)),
        ],
        path,
      ).toEqual([true, true, true]);
      // The carve: the minted scope no longer matches the ask grant; the rest of the ask grant still asks.
      const sibling = R.read(`${root}/sibling-${n}.txt`);
      expect(
        [view.matching(request).map((g) => g.mode), view.matching(sibling).map((g) => g.mode)],
        path,
      ).toEqual([["permit"], ["ask"]]);
      expect(issued(v)["carve"], path).toMatchObject({
        matchedAsk: { id: asked.id.id },
        mintedGrant: { id: minted.id.id },
      });
    }
  });

  it("mints no reusable grant for a once answer: the next call with the same scope still asks", async () => {
    const w = await world();
    const v = await w.stage.continue(await w.approve(readEffect(1), "once"));
    expect([issued(v)["scopeKind"], issued(v)["grant"], w.admitted.view().grants().length]).toEqual(
      ["once", undefined, 1],
    );
    expect((await w.decisions.point.decide(readEffect(2), w.ctx())).verdict).toBe("ask");
  });

  it("records a standing grant with the tool's identity, its argument pattern and a finite expiry, and refuses one with a bare tool name", async () => {
    const w = await world();
    await w.stage.continue(await w.approve(readEffect(1), "standing"));
    const [g] = await standingGrants(w.journal, RUN, "p-1");
    expect(g).toMatchObject({
      scopeKind: "standing",
      toolIdentity: { tool: "read", version: "1.0.0" },
      pattern: cref("9"),
      selected: cref("9"),
      expiresAt: new Date(w.clock.now + STANDING_TTL).toISOString(),
    });
    const minted = w.admitted
      .view()
      .grants()
      .find((x) => x.origin === "approval");
    expect(minted?.expiresAt).toBe((g as { expiresAt?: string } | undefined)?.expiresAt);
    // Past its expiry the standing grant no longer matches.
    expect(
      w.admitted
        .view()
        .matching(R.read(), new Date(w.clock.now + STANDING_TTL + 1).toISOString())
        .map((x) => x.mode),
    ).toEqual(["ask"]);
    const bare = await world();
    const v = await bare.stage.continue(
      await bare.approve(readEffect(1), "standing", { id: "read" }),
    );
    expect([stateOf(v), codeOf(v), kinds(bare), bare.admitted.view().grants().length]).toEqual([
      "refused",
      "standing_scope_unbound",
      ["authority.issuance.refused"],
      1,
    ]);
  });
});

describe("standing grants at C0 (AC3, AC7; REQ-ARCH-1008, REQ-SEC-220; OQ-09)", () => {
  it("records a standing grant in its minting run's authority stream, and refuses a new run that would reload it with standing-import-unavailable", async () => {
    const w = await world();
    await w.stage.continue(await w.approve(readEffect(1), "standing"));
    const standing = await standingGrants(w.journal, RUN, "p-1");
    expect([standing.length, w.journal.records(authorityJournal(RUN, "p-1")).length]).toEqual([
      1, 3,
    ]);
    const next = createFakeLedger({ scope: STORE });
    const { admitted, log } = await admitInto(next, [READ_ASK], { standing });
    expect(
      !admitted.ok && [admitted.error.refusal.code, admitted.error.standing, log.length],
    ).toEqual(["standing_import_unavailable", "standing-import-unavailable", 0]);
    expect(
      (await admitInto(createFakeLedger({ scope: STORE }), [READ_ASK], { standing: [] })).admitted
        .ok,
    ).toBe(true);
  });

  it("uses an issuance only under the run's one authenticated authority header, committed before the first intent and any C", async () => {
    const w = await world();
    const e = readEffect(1);
    const key = await w.stage
      .continue(await w.approve(e, "once"))
      .then((v) => issued(v)["key"] as never);
    // A header the authority did not record (a tampered digest changes the record) is refused.
    const live = w.live;
    w.live = { ...live, bound: { ...live.bound, hash: `sha256:${"0".repeat(64)}` } as RecordRef };
    expect(refused(await w.gate(w.command(key, e)))).toBe("grants_bound_invalid");
    w.live = live;
    // A second header in the run's stream is refused too.
    const twice = await world();
    const e2 = readEffect(1);
    const k2 = await twice.stage
      .continue(await twice.approve(e2, "once"))
      .then((v) => issued(v)["key"] as never);
    await twice.ledger
      .sink(RUN)
      .append([
        {
          kind: "authority.grants.bound",
          schema: {
            id: "heniochos/approval-continuation/grants-bound-body-v4@1",
            digest: `sha256:${"1".repeat(64)}`,
          },
          payload: {},
        } as never,
      ]);
    expect(refused(await twice.gate(twice.command(k2, e2)))).toBe("grants_bound_invalid");
    expect(refused(await w.gate(w.command(key, e)))).toBe("ok");
    // A header committed after the run's first intent is refused.
    const late = await world({ before: (l) => l.sink(RUN).append([intentDraft(9)]) });
    const e3 = readEffect(1);
    const k3 = await late.stage
      .continue(await late.approve(e3, "once"))
      .then((v) => issued(v)["key"] as never);
    expect(refused(await late.gate(late.command(k3, e3)))).toBe("grants_bound_invalid");
  });

  it("admits nothing when the header group is killed, so no grant exists to issue or use (INJ-04r's fixture branch)", async () => {
    const ledger = createFakeLedger({ scope: STORE });
    const { admitted, log } = await admitInto(ledger, [READ_ASK], { kill: true });
    const events: unknown[] = [];
    for await (const x of ledger.events(RUN)) events.push(x);
    expect([admitted.ok, log.length, events.length]).toEqual([false, 1, 0]);
  });
});

describe("stage C in the marker transaction (AC4; SD-078, SD-196)", () => {
  it("commits the current decision in the marker's group, and a forced failure leaves neither", async () => {
    const w = await world();
    const e = readEffect(1);
    const key = await w.stage
      .continue(await w.approve(e, "once"))
      .then((v) => issued(v)["key"] as never);
    w.armSink();
    expect(refused(await w.gate(w.command(key, e)))).toBe("append_refused");
    expect(
      (await w.runEvents(["effects.effect.dispatched", "authority.decision.recorded"])).map(
        (x) => x.kind,
      ),
    ).toEqual(["authority.decision.recorded"]);
    expect(refused(await w.gate(w.command(key, e)))).toBe("ok");
    const group = (await w.runEvents()).slice(-2);
    expect([group.map((x) => x.kind), group[0]?.commit === group[1]?.commit]).toEqual([
      ["effects.effect.dispatched", "authority.decision.recorded"],
      true,
    ]);
    expect(group[1]?.payload).toMatchObject({
      verdict: "permit",
      basis: "revalidated",
      approval: { id: (key as { approval: { id: string } }).approval.id },
    });
    // The once entitlement is consumed: another use of it is refused at its marker slot, which writes nothing.
    expect(refused(await w.gate(w.command(key, e, { attempt: 2 })))).toBe("binding_mismatch");
    expect(refused(await w.gate(w.command(key, readEffect(1))))).toBe("once_consumed");
  });

  it("refuses a use whose marker slot is not the command's, writing nothing", async () => {
    const w = await world();
    const e = readEffect(1);
    const key = await w.stage
      .continue(await w.approve(e, "run"))
      .then((v) => issued(v)["key"] as never);
    const command = w.command(key, e);
    const hook = w.stage.hook(command);
    const h = await hook.stageC({
      effect: 1,
      attempt: 2,
      fence: { stream: { kind: "run", ref: RUN }, fence: 1 },
      key: `sha256:${"5".repeat(64)}`,
    } as never);
    expect(refused(h)).toBe("binding_mismatch");
    expect(refused(await w.gate(command))).toBe("ok");
  });
});

describe("consume and the use lookups (ApprovalContinuation; approval-contract.md:311-317)", () => {
  it("records a pre-use refusal once, answers its retry from the record, and conflicts on a changed request", async () => {
    const w = await world();
    const key = await w.approve(readEffect(1), "once");
    const c = w.command(key, readEffect(1));
    const r = await w.stage.consume(c);
    expect([r.kind, (r as { refusal?: { reason?: string } }).refusal?.reason]).toEqual([
      "pre-use-refused",
      "issuance-pending",
    ]);
    expect(await w.stage.consume(c)).toEqual(r);
    expect([
      kinds(w),
      (
        await w.stage.consume({
          ...c,
          request: { ...c.request, digest: `hmac-sha256:${"e".repeat(64)}` },
        } as UseCommand)
      ).kind,
    ]).toEqual([["authority.authorization.use_refused"], "unavailable"]);
  });

  it("dispatches a use through the gate and returns its committed receipt; a refused use is recorded with no marker", async () => {
    const w = await world();
    const e = readEffect(1);
    const key = await w.stage
      .continue(await w.approve(e, "once"))
      .then((v) => issued(v)["key"] as never);
    const c = w.command(key, e);
    const r = await w.stage.consume(c);
    expect([r.kind, (r as { receipt?: { result?: string } }).receipt?.result]).toEqual([
      "committed",
      "dispatched",
    ]);
    expect(await w.stage.lookupUse(c.use)).toEqual({
      kind: "visible",
      value: (r as { receipt: unknown }).receipt,
    });
    expect(await w.stage.lookupUseOperation(c.operation, c.request)).toEqual({
      kind: "visible",
      value: (r as { receipt: unknown }).receipt,
    });
    const again = w.command(key, readEffect(1), { operation: "u-2" });
    const refusedUse = await w.stage.consume(again);
    expect([
      refusedUse.kind,
      (refusedUse as { receipt?: { result?: string } }).receipt?.result,
    ]).toEqual(["committed", "use-refused"]);
    expect([kinds(w).at(-1), (await w.runEvents(["effects.effect.dispatched"])).length]).toEqual([
      "authority.authorization.use_refused",
      1,
    ]);
    w.revoked.add("p-1");
    expect((await w.stage.lookupUseOperation(c.operation, c.request)).kind).toBe("not-visible");
  });
});

describe("re-validation after approval and at dispatch (AC5; REQ-SEC-613, REQ-SEC-714)", () => {
  type W = Awaited<ReturnType<typeof world>>;
  const forbidding = async () => {
    const r = await admitInto(createFakeLedger({ scope: STORE }), [READ_ASK], {
      forbid: [READ_FORBID],
    });
    if (!r.admitted.ok) throw new Error("admission");
    return r.admitted.value;
  };
  /** Each element of the revalidation set, changed in turn. */
  const ELEMENTS: readonly [
    string,
    (w: W, e: ProposedEffect, minted?: string) => Promise<void> | void,
  ][] = [
    [
      "grant",
      async (w, e, minted) =>
        void (await w.admitted.revoke(
          minted ??
            (w.admitted
              .view()
              .grants()
              .find((g) => g.mode === "ask")?.id.id as string),
          "operator",
        )),
    ],
    [
      "floor",
      (w) => {
        const live = w.live;
        w.live = {
          ...live,
          view: () => ({
            ...live.view(),
            floor: { ...live.view().floor, digest: `sha256:${"f".repeat(64)}` },
          }),
        };
      },
    ],
    [
      "forbid",
      async (w) => {
        const other = await forbidding();
        w.live = { ...w.live, view: () => other.view() };
      },
    ],
    [
      "argument",
      (w, e) => void w.proposals.set(1, { ...e, argsDigest: `hmac-sha256:${"c".repeat(64)}` }),
    ],
    [
      "fidelity",
      (w, e) =>
        void w.proposals.set(1, {
          ...e,
          mediation: { origin: "reported", placement: "host", coverage: [] },
        } as never),
    ],
    ["budget", (w) => void (w.facts.budgetExhausted = "cost")],
    ["enforcement", (w) => void (w.now.generation = { placement: 1 })],
  ];
  it("refuses issuance when any element changed after the answer", async () => {
    const codes: Record<string, unknown> = {};
    for (const [name, change] of ELEMENTS) {
      const w = await world();
      const e = readEffect(1);
      const key = await w.approve(e, "run");
      await change(w, e);
      const v = await w.stage.continue(key);
      codes[name] = [
        stateOf(v),
        codeOf(v),
        w.admitted
          .view()
          .grants()
          .some((g) => g.origin === "approval"),
      ];
    }
    expect(codes).toEqual({
      grant: ["refused", "default_deny", false],
      floor: ["refused", "floor_changed", false],
      forbid: ["refused", "forbid", false],
      argument: ["refused", "binding_changed", false],
      fidelity: ["refused", "fidelity", false],
      budget: ["refused", "budget_exhausted", false],
      enforcement: ["refused", "enforcement_changed", false],
    });
  });

  it("denies the dispatch when any element changed after issuance, for run and once approvals", async () => {
    const codes: Record<string, unknown> = {};
    for (const scope of ["run", "once"] as const)
      for (const [name, change] of ELEMENTS) {
        const w = await world();
        const e = readEffect(1);
        const v = await w.stage.continue(await w.approve(e, scope));
        const minted = (issued(v)["carve"] as { mintedGrant?: { id: string } } | undefined)
          ?.mintedGrant?.id;
        await change(w, e, minted);
        const now = w.proposals.get(1) as ProposedEffect;
        codes[`${scope}/${name}`] = refused(
          await w.gate(w.command(issued(v)["key"] as never, now)),
        );
        expect((await w.runEvents(["effects.effect.dispatched"])).length, `${scope}/${name}`).toBe(
          0,
        );
      }
    expect(codes).toEqual({
      "run/grant": "revalidation_failed",
      "run/floor": "floor_changed",
      "run/forbid": "forbid",
      "run/argument": "permit_invalidated",
      "run/fidelity": "fidelity_changed",
      "run/budget": "budget_exhausted",
      "run/enforcement": "enforcement_changed",
      "once/grant": "default_deny",
      "once/floor": "floor_changed",
      "once/forbid": "forbid",
      "once/argument": "binding_mismatch",
      "once/fidelity": "fidelity_changed",
      "once/budget": "budget_exhausted",
      "once/enforcement": "enforcement_changed",
    });
  });

  it("invalidates a prepared permit when its arguments, source selection, destination or policy generation change", async () => {
    const out: Record<string, unknown> = {};
    const CHANGES: readonly [string, (w: W, e: ProposedEffect) => ProposedEffect][] = [
      ["arguments", (_w, e) => ({ ...e, argsDigest: `hmac-sha256:${"c".repeat(64)}` })],
      ["source selection", (_w, e) => ({ ...e, args: { ...e.args, epoch: 2 } })],
      ["destination", (_w, e) => ({ ...e, requirements: [R.read("/fixture/data/b.txt")] })],
      ["policy generation", (w, e) => ((w.now.generation = { principalPolicy: 2 }), e)],
    ];
    for (const [name, change] of CHANGES) {
      const w = await world();
      const e = readEffect(1);
      const v = await w.stage.continue(await w.approve(e, "run"));
      const now = change(w, e);
      w.proposals.set(1, now);
      out[name] = refused(await w.gate(w.command(issued(v)["key"] as never, now)));
    }
    expect(out).toEqual({
      arguments: "permit_invalidated",
      "source selection": "permit_invalidated",
      destination: "permit_invalidated",
      "policy generation": "permit_invalidated",
    });
  });

  it("re-validates an approval-backed authorization by the approval's own coverage at the gate's re-check", async () => {
    const w = await world();
    const e = readEffect(1);
    const d = await w.ask(e);
    const ask = {
      id: d.approval,
      class: d.class,
      binding: d.binding,
      deadline: d.deadline,
      offeredScopes: ["once", "run", "standing"],
      scopeKind: "once",
    } as const;
    const permit = w.decisions.approved(e, w.ctx(), ask);
    if (permit.verdict !== "permit") throw new Error("not covered");
    expect([
      permit.authorization.singleUse,
      w.decisions.point.verify(permit.authorization, {
        effect: e,
        generation: permit.authorization.generation,
      }),
    ]).toEqual([true, true]);
    expect((await w.decisions.point.revalidate(permit.authorization, e, "dispatch")).verdict).toBe(
      "permit",
    );
    await w.admitted.revoke(w.admitted.view().grants()[0]?.id.id as string, "operator");
    const again = w.decisions.approved(e, w.ctx(), ask);
    expect([
      again.verdict,
      (await w.decisions.point.revalidate(permit.authorization, e, "dispatch")).verdict,
    ]).toEqual(["deny", "deny"]);
  });
});
