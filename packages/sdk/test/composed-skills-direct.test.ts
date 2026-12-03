import "./no-network.js";
// T94k.2 deliverable 1 (D-T81-4's composed part; ADR-322) on runs started outside the engine, over SQLite:
// - a refused skill's SKILL.md is captured as keyed content with its load fact, and no record references
//   it, so the store commits no copy: no record holds its digest, and no file of the store holds its text;
// - a run resumed through `resumeComposedRun` rebuilds the recorded catalogue after the takeover, with its
//   load facts, and its next request carries the start's index; a tree changed since refuses the resume
//   `digest_mismatch`, typed, with no turn run. Every root is under the test's temporary root.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentRef, RunRef } from "@heniochos/contracts";
import { ok } from "@heniochos/contracts";
import type { LedgerWriter } from "@heniochos/ledger";
import { type ComposedRunDeps, type ComposedRunRequest, resumeComposedRun } from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import {
  type Composed,
  ROUTE_PATH,
  composed,
  eventsOf,
  exchange,
  ofKind,
  runScripted,
} from "./composed-support.js";
import { NOTES, SELECTION, extensionsOf, installSkill, textOf } from "./skill-support.js";

const INDEX = "fmt (local/fmt): Formats the fmt fixture's code.";
const REFUSED = "t94k.2 fixture refused skill text, never stored in the clear";
const text = (b: Uint8Array | undefined) => new TextDecoder().decode(b);
/** Every file under `dir`, recursively. */
const filesIn = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? filesIn(p) : [p];
  });
/** `d` with each run writer's content captures recorded, bytes and answer. */
function capturing(d: ComposedRunDeps, seen: { text: string; ref: ContentRef }[]): ComposedRunDeps {
  return {
    ...d,
    composition: {
      ...d.composition,
      store: () => {
        const s = d.composition.store();
        if (!s.ok) {
          return s;
        }
        const ledger = new Proxy(s.value.ledger, {
          get: (t, key) => {
            const v: unknown = Reflect.get(t, key, t);
            if (key !== "createRun") {
              return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
            }
            return async (...a: unknown[]) => {
              const opened = await (
                v as (...x: unknown[]) => Promise<{ ok: boolean; value: LedgerWriter }>
              ).apply(t, a);
              if (opened.ok) {
                const capture = opened.value.content.capture.bind(opened.value.content);
                opened.value.content.capture = async (input, o) => {
                  const r = await capture(input, o);
                  if (r.ok) {
                    seen.push({ text: text(input.bytes), ref: r.value.ref as ContentRef });
                  }
                  return r;
                };
              }
              return opened;
            };
          },
        });
        return ok({ ...s.value, ledger });
      },
    },
  };
}
/** A run of `k` selecting `selection`, its configured admissions `trust`. */
const skilled = (
  k: Composed,
  n: number,
  trust: NonNullable<ComposedRunRequest["trust"]>["admissions"],
  selection: ComposedRunRequest["skills"],
  o: Parameters<typeof runScripted>[3] = {},
) =>
  runScripted(k, n, [], {
    ...o,
    edit: (q, d) => {
      const r = { ...q, trust: { admissions: trust }, ...(selection ? { skills: selection } : {}) };
      return o.edit ? o.edit(r, d) : [r, d];
    },
  });

describe("a refused skill's input (AC1; D-T81-4's composed part)", () => {
  it("is captured as keyed content with its load fact, and the store commits no copy of it", async () => {
    const k = await composed("skills-refused");
    const fmt = installSkill(k.w, "fmt");
    const bad = installSkill(k.w, "bad", {
      "SKILL.md": `---\nname: other\ndescription: x\n---\n${REFUSED}\n`,
    });
    const seen: { text: string; ref: ContentRef }[] = [];
    const selection = { selection: [...SELECTION.selection, { namespace: "local", path: "bad" }] };
    const r = await skilled(k, 81, [fmt, bad], selection, {
      edit: (q, d) => [q, capturing(d, seen)],
    });
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    const events = r.events ?? [];
    // Both trees verified; the refused one is left out of the catalogue, the rest bound.
    const kinds = events.map((e) => e.kind);
    expect(
      kinds.filter((x) => x === "trust.load.verified").length,
      `the run's event kinds, in order: ${kinds.join(", ")}; its trust.load facts: ${JSON.stringify(
        events.filter((e) => e.kind.startsWith("trust.load.")).map((e) => e.payload),
      )}`,
    ).toBeGreaterThanOrEqual(3);
    expect(kinds.indexOf("trust.load.verified")).toBeLessThan(
      kinds.indexOf("instruction.discovered"),
    );
    const first = text(k.bodies[0]);
    expect([first.includes(INDEX), first.includes("bad")]).toEqual([true, false]);
    // Its SKILL.md went in as keyed content, and nothing references it.
    const input = seen.find((c) => c.text.includes(REFUSED));
    expect((input?.ref as { digestDomain?: string } | undefined)?.digestDomain).toBe(
      "keyed-content@1",
    );
    const digest = (input?.ref as { digest: string }).digest;
    expect(JSON.stringify(events).includes(digest)).toBe(false);
    expect(await textOf(k, input?.ref as ContentRef)).not.toContain(REFUSED);
    // No file of the store holds its text: only the installed tree does.
    const stored = filesIn(k.w.home).filter((f) => !f.startsWith(extensionsOf(k.w)));
    expect(stored.filter((f) => readFileSync(f).includes(REFUSED))).toEqual([]);
  });
});

describe("a resumed run's skills catalogue (AC1)", () => {
  it("is rebuilt after the takeover with its load facts and the start's index; a tree changed since refuses the resume digest_mismatch with no turn", async () => {
    const k = await composed("skills-resume");
    const fmt = installSkill(k.w, "fmt");
    let request: ComposedRunRequest | undefined;
    let deps: ComposedRunDeps | undefined;
    const r = await skilled(k, 82, [fmt], SELECTION, {
      edit: (q, d) => ((request = q), (deps = d), [q, d]),
      started: (run) => run.handle.stop("evicted"),
    });
    expect(r.exit).toMatchObject({ kind: "suspended" });
    const run = (request as ComposedRunRequest).run as RunRef;
    const notes = `${extensionsOf(k.w)}/fmt/notes.md`;
    const resume = async () => {
      // The resume names the same selection and no configured admission.
      const { trust: _trust, ...q } = request as ComposedRunRequest;
      return resumeComposedRun(q, deps as ComposedRunDeps);
    };

    writeFileSync(notes, "changed since the start");
    const before = (await eventsOf(k, run)).length;
    const refused = await resume();
    const exit = refused.ok ? await refused.value.handle.exit : undefined;
    expect(exit).toMatchObject({ kind: "resume_refused", refusal: { code: "digest_mismatch" } });
    const after = (await eventsOf(k, run)).slice(before).map((e) => e.kind);
    expect(after).not.toContain("model.call.requested");
    expect(after).not.toContain("ledger.step.opened");

    writeFileSync(notes, NOTES);
    k.script([exchange(ROUTE_PATH), exchange(ROUTE_PATH)]);
    const sent = k.bodies.length;
    const resumed = await resume();
    const last = resumed.ok ? await resumed.value.handle.exit : undefined;
    expect(
      last,
      `the resume's refusal: ${String((last as { refusal?: { code?: string } } | undefined)?.refusal?.code)}`,
    ).toMatchObject({ kind: "ended" });
    const events = await eventsOf(k, run);
    const taken = events.findLastIndex((e) => e.kind === "ledger.run.resumed");
    const since = events.slice(taken).map((e) => e.kind);
    expect(since.indexOf("trust.load.verified")).toBeGreaterThan(0);
    expect(since.indexOf("trust.load.verified")).toBeLessThan(
      since.indexOf("model.call.requested"),
    );
    expect(ofKind(events, "instruction.discovered")).toHaveLength(1);
    expect(text(k.bodies[sent])).toContain(INDEX);
  });
});
