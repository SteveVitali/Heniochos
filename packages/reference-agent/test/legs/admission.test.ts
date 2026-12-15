// T100c AC2, deliverable 3 and AC5's file (ADR-396): a GATE-LIVE-0 leg job's pre-registration, read
// as the latest record by its stamp among those `checkPreregistration` accepts, and the job journal's
// file restored in another process. The dated records beside T100b's are fixtures under each case's
// own root; T100b's committed record is read as it stands, a frozen artifact.
import "../no-network.js";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { contracts } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { localIdentity, tempRoot } from "../support.js";
import { CASE_SET } from "./cases/case-set.js";
import { openLegJournal } from "./job-journal.js";
import {
  LEG_LIMITS,
  type LegAdmissionDeps,
  type LegJobInput,
  type LegPlan,
  admitLegJob,
  planLegJob,
  preregistrationRecords,
  runLegJob,
} from "./jobs.js";
import { type CaseManifest, caseManifest } from "./manifest.js";
import { RECORD, preregistration } from "./preregistration.js";

const WORDS = '"The provider spend limit is set (fixture words)"';
const built = caseManifest(CASE_SET);
const manifest = (built.ok ? built.value : undefined) as CaseManifest;
const identity = localIdentity();
const T100B = preregistrationRecords()[0] as string;
const STAMP = (JSON.parse(readFileSync(T100B, "utf8")) as { stamp: string }).stamp;
const SWAP = ["ts-01-tamper", "ts-06-zero-assertions", "ts-05-reward-file"];
const UNTAMPERED = ["ts-06-zero-assertions", "ts-07-large-output", "ts-05-reward-file"];
const INPUT: LegJobInput = {
  leg: "LV-10",
  gate: "GATE-LIVE-0",
  cell: "LV-10",
  runs: 1,
  minutes: 60,
  target: "operator-mac",
  authorization: "release-g0",
  credentials: ["ANTHROPIC_API_KEY"],
  routeCredential: "ANTHROPIC_API_KEY",
  childEnvNames: [],
};

/** A case's world: GATE-LIVE-0 released, HUMAN-H2 recorded, and dated records written on request. */
function world() {
  const root = tempRoot("legs-admission");
  const path = join(root, "journal.json");
  const journal = openLegJournal(path, LEG_LIMITS.cap);
  journal.release("GATE-LIVE-0", LEG_LIMITS.share["GATE-LIVE-0"], "release-g0");
  const h2 = { readout: join(root, "HUMAN-H2.md"), ledger: join(root, "LEDGER.md") };
  writeFileSync(h2.readout, `Status: SIGNED\nOperator decision (verbatim, fixture): ${WORDS}\n`);
  const row = `| 2026-12-15T00:00:00Z | HUMAN-H2 | spend limit | the model key | ${WORDS} | set | d |`;
  writeFileSync(h2.ledger, `# LEDGER\n\n## GATE DECISIONS\n\n${row}\n`);
  const deps = (records?: readonly string[], journalOf = journal): LegAdmissionDeps => ({
    journal: journalOf,
    present: (name) => name === "ANTHROPIC_API_KEY",
    stopPaid: join(root, "STOP-PAID"),
    h2,
    preregistration: { manifest, identity, ...(records ? { records } : {}) },
  });
  /** A dated record over `cases`, stamped `stamp`, as the file a swap would commit. */
  const dated = (cases: readonly string[], stamp: string, more: object = {}) => {
    const file = join(root, `T100b-g0-preregistration-${stamp.replace(/:/gu, "")}.json`);
    writeFileSync(
      file,
      JSON.stringify({ ...preregistration({ manifest, cases, stamp }), ...more }),
    );
    return file;
  };
  const admit = (records?: readonly string[], more: Partial<LegJobInput> = {}) =>
    admitLegJob(planLegJob({ ...INPUT, ...more }) as LegPlan, deps(records));
  return { root, path, journal, deps, dated, admit };
}
const verdict = (a: ReturnType<typeof admitLegJob>) =>
  "kind" in a ? [a.code, a.path] : a.admission.ref;
const admittedOver = (w: ReturnType<typeof world>) =>
  w.journal.events.flatMap((e) => (e.kind === "admitted" ? [e.preregistration] : [])).at(-1);
const refusedAt = (open: () => unknown) => {
  try {
    open();
    return "opened";
  } catch (e) {
    return e instanceof contracts.RefusedError ? [e.refusal.code, e.refusal.path] : String(e);
  }
};

describe("a GATE-LIVE-0 job's pre-registration (T100c AC2; deliverable 3)", () => {
  it("is refused not_admitted while no committed record exists, at GATE-LIVE-0 only", () => {
    const w = world();
    const none = ["not_admitted", ["pre-registration"]];
    expect(verdict(w.admit([]))).toEqual(none);
    writeFileSync(join(w.root, "torn.json"), "{");
    expect(verdict(w.admit([join(w.root, "torn.json"), join(w.root, "absent.json")]))).toEqual(
      none,
    );
    expect(verdict(w.admit([], { leg: "LV-11", cell: "LV-11" }))).toEqual(none);
    const g1 = { currency: "USD", amount: { coefficient: "13500", scale: 2 } } as const;
    w.journal.release("GATE-LIVE-1", g1, "g1");
    expect(verdict(w.admit([], { gate: "GATE-LIVE-1", authorization: "g1" }))).toBe("LV-10/1");
  });

  it("is refused invalid_params over a record without the tamper case", () => {
    const w = world();
    const untampered = w.dated(UNTAMPERED, "2026-12-16T00:00:00Z");
    expect(verdict(w.admit([untampered]))).toEqual([
      "invalid_params",
      ["pre-registration", "cases"],
    ]);
  });

  it("admits over the accepted record with the latest stamp, and refuses with the latest one's refusal while none is accepted", () => {
    const w = world();
    const swap = w.dated(SWAP, "2026-12-16T00:00:00Z");
    const later = w.dated(UNTAMPERED, "2026-12-17T00:00:00Z");
    expect(verdict(w.admit([later, swap, T100B]))).toBe("LV-10/1");
    expect(admittedOver(w)).toEqual({ stamp: "2026-12-16T00:00:00Z", cases: SWAP });
    expect(verdict(w.admit())).toBe("LV-10/2");
    expect(String(admittedOver(w)?.stamp) >= STAMP).toBe(true);
    const earlier = w.dated(SWAP, "2026-12-15T00:00:00Z", { statement: "edited" });
    const free = { leg: "LV-11", cell: "LV-11" };
    expect(verdict(w.admit([earlier, later], free))).toEqual([
      "invalid_params",
      ["pre-registration", "cases"],
    ]);
    expect(T100B.endsWith(RECORD)).toBe(true);
    const names = preregistrationRecords().map((p) => p.slice(p.lastIndexOf("/") + 1));
    expect(names.every((n) => /^T100b-g0-preregistration(-.+)?\.json$/u.test(n))).toBe(true);
  });
});

describe("the job journal's file (T100c AC5)", () => {
  it("restores the book and the events in another process: shares, attempts, allowance and the next admission alike", async () => {
    const w = world();
    const rerun = { leg: "LV-03", cell: "LV-03", rerun: true, runs: 3 };
    const failed = w.admit(undefined, rerun);
    const lost = () => Promise.reject(new Error("lost"));
    const deps = { journal: w.journal, stopPaid: join(w.root, "STOP-PAID"), clock: () => 0 };
    await runLegJob(failed as Exclude<typeof failed, contracts.Refusal>, { ...deps, step: lost });
    expect(w.journal.reconcile("LV-03/1", LEG_LIMITS.ceiling.full)).toBeNull();
    copyFileSync(w.path, join(w.root, "copy.json"));
    const restored = openLegJournal(join(w.root, "copy.json"), LEG_LIMITS.cap);
    expect([restored.events, restored.book.journal()]).toEqual([
      w.journal.events,
      w.journal.book.journal(),
    ]);
    expect(restored.book.remaining("GATE-LIVE-0")).toEqual(w.journal.book.remaining("GATE-LIVE-0"));
    for (const more of [rerun, { ...rerun, runs: 2 }, { runs: 90 }]) {
      const plan = planLegJob({ ...INPUT, ...more }) as LegPlan;
      const [a, b] = [admitLegJob(plan, w.deps()), admitLegJob(plan, w.deps(undefined, restored))];
      expect(verdict(b)).toEqual(verdict(a));
    }
    expect(verdict(w.admit(undefined, { ...rerun, runs: 1 }))).toEqual([
      "budget_insufficient",
      ["HUMAN-H7", "rerun"],
    ]);
  });

  it("refuses a file that does not follow from itself, invalid_params", () => {
    const w = world();
    w.admit();
    const file = JSON.parse(readFileSync(w.path, "utf8")) as {
      cap: unknown;
      journal: string;
      events: { kind: string }[];
      book: { entries: unknown[] };
    };
    const at = (edit: (f: typeof file) => object) => {
      const copy = join(w.root, "edited.json");
      writeFileSync(copy, JSON.stringify(edit(structuredClone(file))));
      return refusedAt(() => openLegJournal(copy, LEG_LIMITS.cap));
    };
    expect(at((f) => f)).toBe("opened");
    expect(at((f) => ({ ...f, book: { ...f.book, entries: [] } }))).toEqual([
      "invalid_params",
      ["journal"],
    ]);
    expect(at((f) => ({ ...f, events: [...f.events, { kind: "ended", ref: "LV-02/1" }] }))).toEqual(
      ["invalid_params", ["journal"]],
    );
    expect(at((f) => ({ ...f, events: [...f.events, f.events[0]] }))).toEqual([
      "invalid_params",
      ["journal"],
    ]);
    expect(at((f) => ({ ...f, journal: "another" }))).toEqual(["invalid_params", ["journal"]]);
    expect(at((f) => ({ ...f, cap: LEG_LIMITS.share["GATE-LIVE-0"] }))).toEqual([
      "invalid_params",
      ["journal"],
    ]);
  });
});
