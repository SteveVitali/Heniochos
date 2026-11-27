// T84 AC1, AC2, AC4 and AC7 (REQ-PLAT-524, -525, -526, -532; SD-125), each on the memory and SQLite
// stores over T71's rig and fixture time. AC1: the finite defaults and their rationale, an override's
// refusals and its versioned record, and a restriction's own authority and review. AC2: the generation
// gate refuses start-up access and resume for expired retention and for an erased or frozen scope, and
// a read, a suspension or a check moves no expiry. AC4 and AC7 (HOST-06c's condition, at fixture layer):
// a redaction suppresses every summary over the item, and a backup-wide claim is refused. Each test
// removes the temporary directory it makes. Synthetic values only.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type ContentRef,
  type EventEnvelope,
  type RunRef,
  err,
  ok,
  refusal,
} from "@heniochos/contracts";
import {
  type ErasureScopeRef,
  type PrincipalAuthSession,
  RETENTION_CLASSES,
} from "@heniochos/contracts/authority";
import type { EventDraft, Redactor, ResumeGate } from "@heniochos/contracts/run";
import {
  type GovernanceAuthorize,
  type LedgerWriter,
  RETENTION_DEFAULTS,
  SUMMARY_SUPPRESSED_RULE,
  createGenerationGate,
  createSweeper,
  foldPolicy,
  suspendedDraft,
  systemStream,
} from "@heniochos/ledger";
import { afterEach, describe, expect, it } from "vitest";
import { STATED_DRAFTS } from "./fixtures/drafts.fixture.js";
import {
  PRODUCERS,
  ROOTS,
  type Rig,
  SCOPE,
  cancelRun,
  header,
  modelCall,
  recordsOf,
  rig,
  utf8,
} from "./fixtures/governance.fixture.js";

const C1 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a11";
const C2 = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a12";
const DAY = 86_400_000;
const SESSION = { session: "s-1", principal: "p-owner" } as unknown as PrincipalAuthSession;
const COUNTERS = { activeMs: 1, steps: 1, modelCalls: 0, effects: 0, consumed: {} } as never;
const scopeOf = (c: string) =>
  ({ scope: SCOPE, erasureScope: `conversation:${c}` }) as ErasureScopeRef;
/** A redactor that replaces the word "person" and records a loss per replacement. */
const pii: Redactor = {
  redact(bytes) {
    const parts = new TextDecoder().decode(bytes).split("person");
    return {
      bytes: utf8(parts.join("[PII]")),
      losses: parts
        .slice(1)
        .map((_, at) => ({ rule: "fixture/pii@1", pattern: "word", at, length: 6 })),
    };
  },
};
const dirs: string[] = [];
const closers: (() => void)[] = [];
afterEach(() => {
  closers.splice(0).forEach((c) => c());
  dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true }));
});
function setup(kind: "memory" | "sqlite"): Rig {
  const dir = mkdtempSync(join(tmpdir(), "heniochos-t84-"));
  dirs.push(dir);
  return rig(kind, dir, "t84", closers);
}
/** An authority stand-in that records each request and refuses the changes named in `deny`. */
function authority(deny: readonly string[] = []) {
  const calls: { change: string; action: string; scopes: number }[] = [];
  const authorize: GovernanceAuthorize = async (q) => {
    calls.push({ change: q.change, action: q.action, scopes: q.scopes.length });
    return deny.includes(q.change)
      ? err(refusal("forbidden", "the stand-in denies it"))
      : ok({ principal: "p-owner" });
  };
  return { calls, authorize };
}
const systemHead = async (r: Rig) => (await systemRecordsOf(r)).at(-1)?.seq ?? 0;
async function systemRecordsOf(r: Rig): Promise<EventEnvelope[]> {
  const out: EventEnvelope[] = [];
  for await (const e of r.gov.reader.stream(systemStream(SCOPE))) {
    out.push(e);
  }
  return out;
}
const headOf = async (r: Rig, run: RunRef) => {
  const last = (await recordsOf(r.gov, run)).at(-1) as EventEnvelope;
  return { kind: "committed", seq: last.seq, hash: last.hash } as const;
};
const check = async (gate: ResumeGate, r: Rig, run: RunRef, moment: "start-up" | "resume") => {
  const v = await gate.check({ run, moment, head: await headOf(r, run) } as never);
  return v.verdict === "admit" ? "admit" : v.reason.code;
};
/** Suspends a run at a durable boundary with no waits and releases its lease: a clean stop, actionable. */
async function suspend(w: LedgerWriter, r: Rig) {
  const d = suspendedDraft({ waits: [], counters: COUNTERS }, { clock: r.time.clock });
  if (!d.ok || !(await w.tryAppend([d.value])).ok) {
    throw new Error("the suspension was refused");
  }
  await w.lease.release();
}

describe.each(["memory", "sqlite"] as const)(
  "retention defaults and overrides on %s (AC1)",
  (kind) => {
    it("gives every class a finite default tied to a purpose, with its rationale and a ceiling", () => {
      expect(Object.keys(RETENTION_DEFAULTS).sort()).toEqual([...RETENTION_CLASSES].sort());
      for (const c of RETENTION_CLASSES) {
        const d = RETENTION_DEFAULTS[c];
        expect(Number.isSafeInteger(d.days) && d.days >= 1, c).toBe(true);
        expect(Number.isSafeInteger(d.ceiling) && d.ceiling >= d.days, c).toBe(true);
        expect(d.purpose, c).toMatch(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/u);
        expect(d.rationale.length, c).toBeGreaterThan(40);
      }
      const policy = foldPolicy([]);
      expect(policy.defaults).toBe("finite");
      expect(RETENTION_CLASSES.map((c) => policy.retention[c].days)).toEqual(
        RETENTION_CLASSES.map((c) => RETENTION_DEFAULTS[c].days),
      );
    });

    it("refuses an override without authority, a version, a bound or room under the ceiling, appending nothing", async () => {
      const r = setup(kind);
      const base = (await r.governance().policy()).version;
      const valid = {
        class: "content",
        days: 60,
        purpose: "incident_review",
        base,
        session: SESSION,
      } as const;
      const codeOf = async (over: object, deps = authority()) => {
        const out = await r
          .governance({ authorize: deps.authorize })
          .override({ ...valid, ...over } as never);
        return out.ok ? "recorded" : out.error.code;
      };
      const before = await systemHead(r);
      expect((await r.governance().override(valid)).ok).toBe(false);
      expect(await codeOf({}, authority(["retention"]))).toBe("forbidden");
      expect(await codeOf({ base: undefined })).toBe("policy_version_required");
      expect(await codeOf({ base: `sha256:${"0".repeat(64)}` })).toBe("policy_version_stale");
      for (const days of [Infinity, Number.NaN, undefined, 1.5, "60"]) {
        expect(await codeOf({ days })).toBe("retention_unbounded");
      }
      expect(await codeOf({ days: RETENTION_DEFAULTS.content.ceiling + 1 })).toBe(
        "ceiling_exceeded",
      );
      expect(await codeOf({ days: 0 })).toBe("request_invalid");
      expect(await systemHead(r)).toBe(before);
    });

    it("records a valid override as a versioned decision, after which its old version is stale", async () => {
      const r = setup(kind);
      const auth = authority();
      const gov = r.governance({ authorize: auth.authorize });
      const base = (await gov.policy()).version;
      const done = await gov.override({
        class: "datasets",
        days: 365,
        purpose: "evaluation",
        base,
        session: SESSION,
      });
      expect(done.ok).toBe(true);
      const policy = await gov.policy();
      const record = (await systemRecordsOf(r)).at(-1) as EventEnvelope;
      expect(record.kind).toBe("data.policy.changed");
      expect(record.payload).toEqual({
        version: policy.version,
        previous: base,
        change: { kind: "retention", class: "datasets", days: 365, purpose: "evaluation" },
        by: "p-owner",
      });
      expect([policy.retention.datasets.days, policy.retention.datasets.decision?.seq]).toEqual([
        365,
        record.seq,
      ]);
      expect(policy.version).not.toBe(base);
      expect(auth.calls).toEqual([{ change: "retention", action: "data.policy", scopes: 0 }]);
      const again = await gov.override({
        class: "datasets",
        days: 200,
        purpose: "evaluation",
        base,
        session: SESSION,
      });
      expect(again.ok ? "recorded" : again.error.code).toBe("policy_version_stale");
    });

    it("decides a restriction apart, under its own authority and a finite review", async () => {
      const r = setup(kind);
      const auth = authority(["restriction"]);
      const gov = r.governance({ authorize: auth.authorize });
      const base = (await gov.policy()).version;
      const now = r.time.clock.now();
      const at = (days: number) => new Date(now + days * DAY).toISOString();
      const hold = {
        scope: scopeOf(C1),
        reason: "security_investigation",
        reviewAt: at(30),
        base,
        session: SESSION,
      };
      const denied = await gov.restrict(hold);
      expect(denied.ok ? "recorded" : denied.error.code).toBe("forbidden");
      expect(
        (
          await gov.override({
            class: "sessions",
            days: 60,
            purpose: "security_audit",
            base,
            session: SESSION,
          })
        ).ok,
      ).toBe(true);
      const ok2 = r.governance({ authorize: authority().authorize });
      const next = (await ok2.policy()).version;
      const codeOf = async (over: object) => {
        const out = await ok2.restrict({ ...hold, base: next, ...over } as never);
        return out.ok ? "recorded" : out.error.code;
      };
      expect(await codeOf({ reviewAt: undefined })).toBe("review_unbounded");
      expect(await codeOf({ reviewAt: at(91) })).toBe("review_unbounded");
      expect(await codeOf({ reviewAt: at(-1) })).toBe("request_invalid");
      expect(await codeOf({})).toBe("recorded");
      const policy = await ok2.policy();
      expect(policy.restrictions.map((x) => [x.reason, x.reviewAt])).toEqual([
        ["security_investigation", at(30)],
      ]);
      expect(auth.calls.map((c) => c.change)).toEqual(["restriction", "retention"]);
    });
  },
);

describe.each(["memory", "sqlite"] as const)("the generation gate on %s (AC2)", (kind) => {
  it("refuses start-up access and resume once retention expires, through the sweep too", async () => {
    const r = setup(kind);
    const w = await r.run(1, C1, "a task kept within its retention");
    await suspend(w, r);
    const gate = createGenerationGate(r.gov, { clock: r.time.clock });
    const resumed: string[] = [];
    const sweeper = createSweeper({
      ledger: r.ledger(8),
      gate,
      clock: r.time.clock,
      resume: async (run) => (resumed.push(run.run), { kind: "parked" }),
    });
    expect([
      await check(gate, r, w.run, "start-up"),
      await check(gate, r, w.run, "resume"),
    ]).toEqual(["admit", "admit"]);
    expect((await sweeper.list()).map((s) => s.standing)).toEqual(["actionable"]);
    // The content bound is 90 days after capture, which suspension never renews.
    r.time.advance(RETENTION_DEFAULTS.content.ceiling * DAY);
    const head = await headOf(r, w.run);
    expect([
      await check(gate, r, w.run, "start-up"),
      await check(gate, r, w.run, "resume"),
    ]).toEqual(["retention_expired", "retention_expired"]);
    const report = await sweeper.sweep({ limit: 5 });
    expect([report.visited.map((v) => v.standing), report.advanced, resumed]).toEqual([
      ["gate_refused"],
      0,
      [],
    ]);
    expect(await headOf(r, w.run)).toEqual(head);
  });

  it("refuses a frozen scope as the erasure's hold and an erased one, as T83's guard does", async () => {
    const r = setup(kind);
    const gov = r.governance();
    const gate = createGenerationGate(r.gov, { clock: r.time.clock });
    const live = await r.run(1, C1, "a run whose scope is being erased");
    const frozen = await gov.quiesce({
      scope: scopeOf(C1),
      reason: "user_request",
      by: "p-1",
      cancelRuns: true,
    });
    expect(frozen.ok && frozen.value.kind).toBe("blocked");
    expect([
      await check(gate, r, live.run, "start-up"),
      await check(gate, r, live.run, "resume"),
    ]).toEqual(["erasure_hold", "erasure_hold"]);
    const gone = await r.run(2, C2, "a run whose scope is erased");
    await cancelRun(gone);
    const erased = await gov.erase({
      scope: scopeOf(C2),
      reason: "user_request",
      by: "p-1",
      cancelRuns: true,
      rootExclusion: ROOTS,
    });
    expect(erased.ok && erased.value.kind).toBe("erased");
    expect(await check(gate, r, gone.run, "start-up")).toBe("scope_erased");
    expect(await check(gate, r, gone.run, "resume")).toBe("scope_erased");
  });

  it("moves no expiry for a read, a suspension, the passage of time or a check, and appends nothing", async () => {
    const r = setup(kind);
    const w = await r.run(1, C1, "a task read and suspended");
    const gate = createGenerationGate(r.gov, { clock: r.time.clock });
    const first = await gate.expiry(w.run);
    const created = (await recordsOf(r.gov, w.run))[0] as EventEnvelope;
    const task = (created.payload as { task: ContentRef }).task;
    r.time.advance(3 * DAY);
    expect((await r.gov.reader.content(task)).state).toBe("ok");
    const sys = await systemHead(r);
    const runHead = await headOf(r, w.run);
    expect(await check(gate, r, w.run, "start-up")).toBe("admit");
    expect([await systemHead(r), await headOf(r, w.run)]).toEqual([sys, runHead]);
    expect(await gate.expiry(w.run)).toEqual(first);
    await suspend(w, r);
    r.time.advance(10 * DAY);
    expect(await gate.expiry(w.run)).toEqual(first);
    expect(first?.content).toBe(new Date(Date.parse(created.at) + 90 * DAY).toISOString());
    // Only the run's closure, an immutable fact, sets the 30-day bound after it.
    const closer = await r.ledger(3).acquire(w.run, PRODUCERS);
    if (!closer.ok) {
      throw new Error(closer.error.code);
    }
    await cancelRun(closer.value.writer);
    const closed = (await recordsOf(r.gov, w.run)).at(-1) as EventEnvelope;
    expect((await gate.expiry(w.run))?.content).toBe(
      new Date(Date.parse(closed.at) + 30 * DAY).toISOString(),
    );
  });

  it("holds an expired scope under a current restriction as pending review, and expires it after the review", async () => {
    const r = setup(kind);
    const w = await r.run(1, C1, "a task held for review");
    const gate = createGenerationGate(r.gov, { clock: r.time.clock });
    const gov = r.governance({ authorize: authority().authorize });
    r.time.advance(60 * DAY);
    const reviewAt = new Date(r.time.clock.now() + 85 * DAY).toISOString();
    const base = (await gov.policy()).version;
    const held = await gov.restrict({
      scope: scopeOf(C1),
      reason: "legal_hold",
      reviewAt,
      base,
      session: SESSION,
    });
    expect(held.ok).toBe(true);
    r.time.advance(30 * DAY);
    expect(await check(gate, r, w.run, "resume")).toBe("restricted_pending_review");
    expect((await gate.expiry(w.run))?.restricted?.reviewAt).toBe(reviewAt);
    r.time.advance(60 * DAY);
    expect(await check(gate, r, w.run, "resume")).toBe("retention_expired");
  });

  it("refuses a stale head, and the sweep asks the gate again at the resume moment", async () => {
    const r = setup(kind);
    const w = await r.run(1, C1, "a task resumed by the sweep");
    await suspend(w, r);
    const gate = createGenerationGate(r.gov, { clock: r.time.clock });
    const stale = await gate.check({
      run: w.run,
      moment: "resume",
      head: { kind: "committed", seq: 1, hash: `sha256:${"0".repeat(64)}` },
    } as never);
    expect(stale.verdict === "refuse" && stale.reason.code).toBe("head_moved");
    const moments: string[] = [];
    const resumeOnly: ResumeGate = {
      check: async (q) =>
        (moments.push(q.moment),
        q.moment === "resume"
          ? { verdict: "refuse", reason: { code: "erasure_hold" } }
          : { verdict: "admit" }) as never,
    };
    const resumed: string[] = [];
    const s = createSweeper({
      ledger: r.ledger(8),
      gate: resumeOnly,
      clock: r.time.clock,
      resume: async (run) => (resumed.push(run.run), { kind: "parked" }),
    });
    expect(await s.advance(w.run)).toEqual({ skipped: "gate_refused" });
    expect([moments, resumed]).toEqual([["start-up", "resume"], []]);
  });
});

describe.each(["memory", "sqlite"] as const)(
  "summaries and backup claims on %s (AC4, AC7)",
  (kind) => {
    /** A run with one captured reply, a compaction whose span covers it with a summary, and a second compaction over the first. */
    async function compacted(r: Rig) {
      const opened = await r
        .ledger(1)
        .createRun(header(C1), [...PRODUCERS, { part: "context" }], undefined, {
          task: { bytes: utf8("a task"), mediaType: "text/plain" },
        });
      if (!opened.ok) {
        throw new Error(opened.error.code);
      }
      const w = opened.value;
      await modelCall(w, "request", "a reply that names a person");
      const records = await recordsOf(r.gov, w.run);
      const reply = records.at(-1) as EventEnvelope;
      const summary = async (text: string, from: EventEnvelope, through: EventEnvelope) => {
        const s = await w.content.capture({ bytes: utf8(text), mediaType: "text/plain" });
        if (!s.ok) {
          throw new Error("capture refused");
        }
        const item = (e: EventEnvelope) => ({
          event: { run: w.run, seq: e.seq, hash: e.hash },
          item: 1,
        });
        const base = STATED_DRAFTS["context.compaction.recorded"];
        const draft = {
          ...base,
          payload: {
            ...base.payload,
            covered: { from: item(from), through: item(through), items: 2, kept: [] },
            replacement: [{ kind: "summary", role: "user", ref: s.value.ref }],
            handles: [],
            state: null,
          },
        } as unknown as EventDraft;
        const done = await w.tryAppend([draft]);
        if (!done.ok) {
          throw new Error(done.error.code);
        }
        return {
          ref: s.value.ref as ContentRef,
          event: (await recordsOf(r.gov, w.run)).at(-1) as EventEnvelope,
        };
      };
      const first = await summary(
        "a summary naming the person",
        records[0] as EventEnvelope,
        reply,
      );
      const second = await summary("a summary of that summary", first.event, first.event);
      const unrelated = await summary(
        "a summary of the task alone",
        records[0] as EventEnvelope,
        records[0] as EventEnvelope,
      );
      return {
        w,
        reply,
        ref: (reply.payload as { response: ContentRef }).response,
        first,
        second,
        unrelated,
      };
    }

    it("suppresses every summary over a redacted item in the redaction's own commit", async () => {
      const r = setup(kind);
      const { w, reply, ref, first, second, unrelated } = await compacted(r);
      const before = await systemHead(r);
      const done = await r.governance().redact({
        target: { run: w.run, seq: reply.seq, hash: reply.hash },
        ref,
        rule: "fixture/pii@1",
        redactor: pii,
        by: "p-1",
      });
      if (!done.ok) {
        throw new Error(done.error.code);
      }
      const group = (await systemRecordsOf(r)).slice(before);
      expect(group.map((e) => [e.kind, e.commit === group[0]?.commit])).toEqual([
        ["ledger.redaction.applied", true],
        ["ledger.redaction.applied", true],
        ["ledger.redaction.applied", true],
      ]);
      expect(
        group.slice(1).map((e) => (e.payload as { rule: string; ref: ContentRef }).rule),
      ).toEqual([SUMMARY_SUPPRESSED_RULE, SUMMARY_SUPPRESSED_RULE]);
      expect(done.value.suppressed.map((x) => x.seq)).toEqual(group.slice(1).map((e) => e.seq));
      expect(done.value.assurance).toEqual({
        reads: "denied",
        ciphertext: "deleted",
        backups: "residual",
      });
      for (const s of [first.ref, second.ref]) {
        expect((await r.gov.reader.content(s)).state).toBe("redacted");
        expect(await r.store.blob(s.digest)).toBeUndefined();
      }
      expect((await r.gov.reader.content(unrelated.ref)).state).toBe("ok");
    });

    it("refuses a backup-wide cryptographic-erasure claim while the shared scope key is retained, appending nothing", async () => {
      const r = setup(kind);
      const { w, reply, ref, first } = await compacted(r);
      const before = await systemHead(r);
      const claimed = await r.governance().redact({
        target: { run: w.run, seq: reply.seq, hash: reply.hash },
        ref,
        rule: "fixture/pii@1",
        redactor: pii,
        by: "p-1",
        claim: "backup_wide",
      });
      expect(claimed.ok ? "claimed" : [claimed.error.code, claimed.error.path]).toEqual([
        "shared_key_retained",
        ["claim"],
      ]);
      expect(await systemHead(r)).toBe(before);
      expect([
        (await r.gov.reader.content(ref)).state,
        (await r.gov.reader.content(first.ref)).state,
      ]).toEqual(["ok", "ok"]);
    });
  },
);

describe("the docs page's retention part (deliverable 6)", () => {
  it("names each default, the change and gate refusals, the suppression rule and the restore's refusals", () => {
    const page = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    const start = page.indexOf("### Retention, the generation gate and restore");
    const section = page.slice(start, page.indexOf("\n## ", start));
    expect(start).toBeGreaterThan(0);
    for (const c of RETENTION_CLASSES) {
      expect(section, c).toContain(`\`${c}\` ${RETENTION_DEFAULTS[c].days} days`);
    }
    for (const name of [
      "createGenerationGate",
      "ResumeGate",
      "data.policy.changed",
      "policy_version_required",
      "policy_version_stale",
      "retention_unbounded",
      "ceiling_exceeded",
      "review_unbounded",
      "recovery_hold",
      "restored_run",
      "head_moved",
      "scope_erased",
      "erasure_hold",
      "retention_expired",
      "restricted_pending_review",
      "shared_key_retained",
      "journal_unavailable",
      "source_unfenced",
      SUMMARY_SUPPRESSED_RULE,
    ]) {
      expect(section, name).toContain(name);
    }
  });
});
