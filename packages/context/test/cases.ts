// The context kit's cases, for T76's kit to run (T52 deliverable 7; the cases-module pattern). Each holds one
// of T52's acceptance criteria at the fixture layer over the stand-ins in support.ts, by named checks. They
// import only the part's public entry, `contracts` and fixtures, so a kit can take them over as they are
// (S1); the package suite runs them now (cases.test.ts). Seeded credentials are `fakeCredential` values,
// and no check prints one.
import {
  type ContentRef,
  canonicalize,
  fakeCredential,
  findCredentials,
  kindTable,
} from "@heniochos/contracts";
import type { HandleBinding } from "@heniochos/contracts/harness";
import type { ArtifactRef, EventDraft } from "@heniochos/contracts/run";
import type { Scenario } from "@heniochos/testkit";
import {
  CONTEXT_KINDS,
  CONTEXT_SCHEMAS,
  HANDLE_TABLE,
  TRANSCRIPT,
  bindHandles,
  checkBindings,
  checkPrinted,
  editDrafts,
  foldLineage,
  handleKinds,
  messageDraft,
  nextHandle,
  parseHandle,
  prepareHistory,
  printHandle,
  readHandle,
  resolveHandle,
  resumeContext,
} from "../src/index.js";
import {
  RUN,
  type Rig,
  committedSchema,
  fx,
  incremental,
  itemOf,
  rebuildEqualsIncremental,
  rig,
  spec,
} from "./support.js";

type Check = { readonly name: string; readonly holds: boolean };
const scenario = (id: string, run: () => Promise<readonly Check[]>): Scenario => ({
  id,
  run: () => run(),
});
const c = (name: string, holds: boolean): Check => ({ name, holds });
const dec = new TextDecoder();
const encoded = (v: unknown) => {
  const t = canonicalize(v);
  return t.ok ? t.value : "";
};
const SHA = (h: string) => ({ digest: `sha256:${h.repeat(64)}` });
const BINDING = { schema: { id: "heniochos/plan@1", ...SHA("a") }, ...SHA("b") };

/** A run with a task and one main model turn whose response is `text`; returns the rig and the events. */
async function started(text = "the answer") {
  const r = rig();
  await r.fixture([fx.created(await r.text("fix the test"))]);
  await r.fixture([fx.requested(1, "main")]);
  await r.fixture([fx.completed(1, await r.text(text))]);
  return r;
}
/** Binds the next handle of `kind` for `text` in an effect's settle, the tools part's binding site (DK2-3). */
async function spill(r: Rig, effect: number, kind: "out" | "proc", text = "tool output") {
  const fold = await r.fold();
  const content = await r.text(text);
  const at = (await r.events()).at(-1);
  const b = bindHandles(fold.handles, [
    spec(kind, itemOf(at as never), kind === "proc" ? undefined : content),
  ]);
  if (!b.ok) {
    throw new Error(b.error.code);
  }
  await r.fixture([fx.settled(effect, content, b.value[0])]);
  return { binding: b.value[0] as HandleBinding, content };
}

export const CONTEXT_CASES: readonly Scenario[] = [
  scenario("context/family-9-epochs-and-versions", async () => {
    const r = await started();
    const before = encoded(await r.events());
    const target = (await r.fold()).transcript.items[1];
    const replacement = await r.text("[placeholder reason=content_state state=erased]");
    const drafts = editDrafts((await r.fold()).transcript, [
      {
        op: "replace",
        item: target?.item as never,
        replacement: replacement as never,
        reason: "content_state",
      },
      {
        op: "refresh_prefix",
        tiers: ["stable"],
        binding: BINDING as never,
        reason: "tool_set_change",
      },
    ]);
    if (!drafts.ok) {
      return [c("drafts the edits", false)];
    }
    await r.append([
      ...drafts.value,
      messageDraft({ purpose: "pin", role: "user", ref: replacement as ContentRef, source: {} }),
    ]);
    const events = await r.events();
    const fold = await r.fold();
    const family9 = kindTable.filter((k) => k.owner === "context").map((k) => k.kind);
    return [
      c(
        "the part writes only family 9's kinds",
        r.written.every((k) => (CONTEXT_KINDS as readonly string[]).includes(k)),
      ),
      c(
        "the registry gives the context part exactly family 9's three kinds",
        family9.length === 3 &&
          family9.every((k) => (CONTEXT_KINDS as readonly string[]).includes(k)),
      ),
      c(
        "each family 9 kind is durable, and each stated one keeps replay retention",
        kindTable
          .filter((k) => k.owner === "context")
          .every(
            (k) =>
              k.durability === "durable" &&
              (k.retention === "replay" || k.maxBodyBytes === "unknown"),
          ),
      ),
      c(
        "each edit starts the next epoch",
        (drafts.value[0]?.payload as { epoch: number }).epoch === 1 &&
          (drafts.value[1]?.payload as { epoch: number }).epoch === 2 &&
          fold.epoch === 2,
      ),
      c(
        "an edit removes no earlier event (store diff)",
        encoded(events.slice(0, 3)) === before && events.length === 6,
      ),
      c(
        "every record names a versioned, committed schema",
        Object.values(CONTEXT_SCHEMAS).every(
          (s) => /@[1-9][0-9]*$/u.test(s.id) && committedSchema(s.id) !== undefined,
        ) && events.slice(3).every((e) => /@[1-9][0-9]*$/u.test(e.schema.id)),
      ),
    ];
  }),

  scenario("context/handle-grammar", async () => {
    const kinds = handleKinds({ _acme: "acme-tools" });
    const extended = kinds.ok ? kinds.value : {};
    const refused = (t: string, code: string, k = undefined as never) => {
      const p = parseHandle(t, k);
      return !p.ok && p.error.code === code;
    };
    return [
      c(
        "parses and prints each first-party kind",
        ["out:1", "hist:12", "in:3", "proc:4"].every((t) => {
          const p = parseHandle(t);
          return p.ok && printHandle(p.value) === t;
        }),
      ),
      c(
        "a registered `_` extension kind parses",
        parseHandle("_acme:2", extended).ok && !parseHandle("_acme:2").ok,
      ),
      c(
        "an unregistered kind is refused",
        refused("tool:3", "handle_kind_unregistered") && !handleKinds({ out: "x" }).ok,
      ),
      c(
        "a positional address is refused",
        ["message 12", "step:7", "turn 2", "12", "#3", "[2]", "msg:4"].every((t) =>
          refused(t, "handle_positional"),
        ),
      ),
      c(
        "a random or malformed id is refused",
        ["out:9f8a", "out:0", "out:01", "out", "out:1:2"].every((t) =>
          refused(t, "handle_malformed"),
        ),
      ),
    ];
  }),

  scenario("context/ordinals-over-erasure", async () => {
    const r = await started();
    const one = await spill(r, 1, "out");
    const two = await spill(r, 2, "out");
    r.store.set(two.content, "erased");
    await r.fixture([fx.erasure()]);
    const fold = await r.fold();
    const erased = await resolveHandle(fold.handles, "out:2", r.store);
    const ordinals = Object.values(fold.handles.bound).map((b) => printHandle(b.binding.id));
    return [
      c(
        "ordinals follow the lineage maximum",
        printHandle(one.binding.id) === "out:1" && printHandle(two.binding.id) === "out:2",
      ),
      c(
        "after erasure the next ordinal is the maximum plus one",
        printHandle(nextHandle(fold.handles, "out")) === "out:3",
      ),
      c(
        "an erased handle reads erased, never rebound",
        erased.ok && erased.value.kind === "unavailable" && erased.value.state === "erased",
      ),
      c(
        "no ordinal repeats",
        new Set(ordinals).size === ordinals.length && fold.handles.conflicts.length === 0,
      ),
    ];
  }),

  scenario("context/no-counter-outside-the-fold", async () => {
    // The mutant keeps its own counter, as a cache would; a fresh process starts it again.
    const mutant = () => {
      let n = 0;
      return (kind: "out", rest: object) =>
        ({ ...rest, id: { kind, ordinal: ++n } }) as HandleBinding;
    };
    const r = await started();
    const first = mutant();
    for (const e of [1, 2]) {
      const content = await r.text(`output ${e}`);
      const at = itemOf((await r.events()).at(-1) as never);
      await r.fixture([
        fx.settled(
          e,
          content,
          first("out", {
            lineage: "lineage-1",
            origin: RUN,
            introduced: at,
            at: { epoch: 0 },
            content,
          }),
        ),
      ]);
    }
    // A simulated crash: the next process holds nothing but the ledger.
    const resumed = await r.fold();
    const content = await r.text("output 3");
    const at = itemOf((await r.events()).at(-1) as never);
    const fromFold = bindHandles(resumed.handles, [spec("out", at, content)]);
    const fromMutant = mutant()("out", {
      lineage: "lineage-1",
      origin: RUN,
      introduced: at,
      at: { epoch: 0 },
      content,
    });
    const refused = checkBindings(resumed.handles, [fromMutant]);
    await r.fixture([fx.settled(3, content, fromMutant)]);
    const after = await r.fold();
    return [
      c(
        "the fold's allocator continues after resume",
        fromFold.ok && printHandle((fromFold.value[0] as HandleBinding).id) === "out:3",
      ),
      c(
        "a mutant with its own counter reissues a bound ordinal after resume",
        printHandle(fromMutant.id) === "out:1",
      ),
      c(
        "the producer's check refuses the mutant's binding",
        !refused.ok && refused.error.code === "handle_ordinal_invalid",
      ),
      c(
        "the fold flags the mutant's binding and keeps the first",
        after.handles.conflicts.includes("out:1") &&
          after.handles.bound["out:1"]?.origin.seq === resumed.handles.bound["out:1"]?.origin.seq,
      ),
    ];
  }),

  scenario("context/bound-inline-in-its-group", async () => {
    const r = await started();
    const before = await r.fold();
    const content = await r.text("long tool output");
    const at = itemOf((await r.events()).at(-1) as never);
    const b = bindHandles(before.handles, [spec("out", at, content)]);
    if (!b.ok) {
      return [c("binds", false)];
    }
    const staged = await r.store.content(content);
    const early = checkPrinted(before.handles, "Output truncated; the rest is at out:1.");
    await r.fixture([fx.settled(1, content, b.value[0])]);
    const events = await r.events();
    const after = await r.fold();
    const committed = await r.store.content(content);
    const entry = after.handles.bound["out:1"];
    return [
      c("before its group commits the blob is not readable", staged.state === "missing"),
      c(
        "a request built before the commit cannot print the handle",
        !early.ok && early.error.code === "handle_unbound",
      ),
      c(
        "the handle is bound inline in its creating event",
        entry?.origin.seq === events.at(-1)?.seq && encoded(entry?.binding) === encoded(b.value[0]),
      ),
      c("its blob commits with that group", committed.state === "ok"),
      c(
        "a request after the commit prints it",
        checkPrinted(after.handles, "the rest is at out:1").ok,
      ),
    ];
  }),

  scenario("context/proc-through-compaction-exit-and-resume", async () => {
    const r = await started();
    await spill(r, 1, "proc");
    const fold = await r.fold();
    const covered = fold.transcript.items.slice(0, 2).map((i) => i.item);
    const summary = await r.text("summary of the first turn");
    const hist = bindHandles(fold.handles, [
      spec("hist", covered[0] as never, await r.text("covered span")),
    ]);
    await r.fixture([fx.compaction(1, covered, summary, hist.ok ? hist.value : [])]);
    const compacted = await r.fold();
    const live = await resolveHandle(compacted.handles, "proc:1", { ...r.store, live: () => true });
    const exited = await resolveHandle(compacted.handles, "proc:1", {
      ...r.store,
      live: () => false,
    });
    await r.fixture([fx.resumed()]);
    const resumed = await r.fold();
    const afterResume = await resolveHandle(resumed.handles, "proc:1", {
      ...r.store,
      live: () => true,
    });
    return [
      c(
        "compaction keeps the proc handle bound",
        compacted.handles.bound["proc:1"] !== undefined &&
          compacted.handles.bound["hist:1"] !== undefined,
      ),
      c(
        "compaction is an overlay and starts an epoch",
        compacted.epoch === 1 &&
          compacted.transcript.items.filter((i) => i.covered === 1).length === 2,
      ),
      c("a live proc handle resolves live", live.ok && live.value.kind === "live"),
      c(
        "after its sandbox session exits it resolves ended",
        exited.ok && exited.value.kind === "unavailable" && exited.value.state === "ended",
      ),
      c(
        "after resume it resolves ended",
        afterResume.ok &&
          afterResume.value.kind === "unavailable" &&
          afterResume.value.state === "ended" &&
          afterResume.value.reason.code === "resumed",
      ),
    ];
  }),

  scenario("context/handle-table-states", async () => {
    const r = await started();
    const handles: string[] = [];
    for (const e of [1, 2, 3, 4]) {
      handles.push(printHandle((await spill(r, e, "out", `output ${e}`)).binding.id));
    }
    const fold = await r.fold();
    const set = (h: string, s: "erased" | "redacted" | "expired") =>
      r.store.set(fold.handles.bound[h]?.binding.content as never, s);
    set("out:2", "erased");
    set("out:3", "redacted");
    set("out:4", "expired");
    // A binding whose blob never committed: a defect the table still reports, typed.
    const ghost = {
      ...(fold.handles.bound["out:1"]?.binding as HandleBinding),
      id: { kind: "out", ordinal: 5 },
      content: {
        ...(fold.handles.bound["out:1"]?.binding.content as object),
        digest: `hmac-sha256:${"0".repeat(64)}`,
      },
    } as HandleBinding;
    await r.fixture([fx.settled(5, ghost.content as never, ghost)]);
    const table = (await r.fold()).handles;
    const states: Record<string, string> = {};
    const reads: boolean[] = [];
    for (const h of ["out:1", "out:2", "out:3", "out:4", "out:5", "out:9", "hist:1"]) {
      const res = await resolveHandle(table, h, r.store);
      states[h] = res.ok
        ? res.value.kind === "unavailable"
          ? res.value.state
          : res.value.kind
        : res.error.code;
      const read = await readHandle(table, h, r.store);
      reads.push(
        read.ok &&
          (read.value.kind === "available"
            ? read.value.bytes.length > 0 && dec.decode(read.value.bytes) === "output 1"
            : !("bytes" in read.value) && typeof read.value.state === "string"),
      );
    }
    r.store.set(table.bound["out:1"]?.binding.content as never, "corrupt");
    const corrupt = await readHandle(table, "out:1", r.store);
    r.store.set(table.bound["out:1"]?.binding.content as never, "unavailable");
    const closed = await readHandle(table, "out:1", r.store);
    return [
      c(
        "resolves each of the six states",
        encoded(states) ===
          encoded({
            "out:1": "available",
            "out:2": "erased",
            "out:3": "redacted",
            "out:4": "expired",
            "out:5": "missing",
            "out:9": "unknown",
            "hist:1": "unknown",
          }),
      ),
      c(
        "dereferencing returns a typed result in every state, never empty bytes",
        reads.every(Boolean),
      ),
      c(
        "a corrupt or unreadable blob is a typed refusal",
        !corrupt.ok &&
          corrupt.error.code === "content_corrupt" &&
          !closed.ok &&
          closed.error.code === "content_unavailable",
      ),
      c(
        "in and proc handles are not read through read at C0",
        (await Promise.all(["in:1", "proc:1"].map((h) => readHandle(table, h, r.store)))).every(
          (x) => !x.ok && x.error.code === "feature_unavailable",
        ),
      ),
    ];
  }),

  scenario("context/edits-e1-to-e6", async () => {
    const r = await started("see out:1 for the log");
    await spill(r, 1, "out");
    const fold = await r.fold();
    const item = fold.transcript.items[1]?.item as never;
    const replacement = await r.text("replaced");
    const replace = {
      op: "replace",
      item,
      replacement: replacement as never,
      reason: "redaction",
    } as const;
    await r.fixture([fx.requested(2, "main")]);
    const open = editDrafts((await r.fold()).transcript, [replace]);
    await r.fixture([fx.failed(2)]);
    const view = (await r.fold()).transcript;
    const unknown = editDrafts(view, [
      { ...replace, item: { ...(item as object), item: 7 } as never },
    ]);
    const c1 = ["rewind", "omit"].map((op) => editDrafts(view, [{ op } as never]));
    const ok = editDrafts(view, [replace]);
    if (ok.ok) {
      await r.append(ok.value);
    }
    const after = await r.fold();
    const still = await resolveHandle(after.handles, "out:1", r.store);
    return [
      c(
        "an edit between a call and its result is refused (E2)",
        !open.ok && open.error.code === "edit_not_on_boundary",
      ),
      c(
        "a replace names an exact transcript item (E2)",
        !unknown.ok && unknown.error.code === "edit_target_unknown",
      ),
      c(
        "rewind and omit are refused with a typed reason at C0",
        c1.every((x) => !x.ok && x.error.code === "feature_unavailable"),
      ),
      c(
        "a replace changes only the view, and starts an epoch (E1, E5)",
        after.epoch === 1 &&
          after.transcript.items[1]?.replaced?.reason === "redaction" &&
          after.transcript.items[1]?.content?.digest !== replacement.digest,
      ),
      c(
        "handles printed in a replaced item stay resolvable (E4)",
        still.ok && still.value.kind === "available",
      ),
      c(
        "the fact-derived state is unchanged by an edit (E6)",
        encoded(after.state) === encoded(fold.state),
      ),
    ];
  }),

  scenario("context/credential-placeholders", async () => {
    const secret = fakeCredential("github-token", 7);
    const r = await started("no secret here");
    await r.fixture([fx.settled(1, await r.text(`token: ${secret} end`))]);
    const view = (await r.fold()).transcript;
    const prepared = await prepareHistory(view, r.store);
    if (!prepared.ok) {
      return [c("prepares", false)];
    }
    const leaked = (s: string) => s.includes(secret) || findCredentials(s).length > 0;
    const edit = prepared.value.edits[0]?.payload as
      { edit: { reason: string }; epoch: number } | undefined;
    await r.append(prepared.value.edits);
    const again = await prepareHistory((await r.fold()).transcript, r.store);
    return [
      c(
        "the segment is replaced before dispatch",
        prepared.value.items.some(
          (i) => i.placeholder === "credential_pattern" && i.text.includes("pattern=github-token"),
        ) && !prepared.value.items.some((i) => leaked(i.text)),
      ),
      c(
        "the replacement is recorded as replace with reason credential_pattern",
        prepared.value.edits.length === 1 &&
          edit?.edit.reason === "credential_pattern" &&
          edit.epoch === 1,
      ),
      c(
        "neither the edit nor the stored placeholder holds the credential",
        !leaked(encoded(prepared.value.edits)) && !leaked(dec.decode(r.store.captured.at(-1))),
      ),
      c(
        "once recorded, the next request renders the placeholder with no new edit",
        again.ok &&
          again.value.edits.length === 0 &&
          again.value.items.some((i) => i.text.includes("pattern=github-token")),
      ),
    ];
  }),

  scenario("context/content-state-placeholders", async () => {
    const r = await started();
    const refs: ArtifactRef[] = [];
    for (const e of [1, 2, 3]) {
      const ref = await r.text(`output ${e}`);
      refs.push(ref);
      await r.fixture([fx.settled(e, ref)]);
    }
    r.store.set(refs[0] as never, "erased");
    r.store.set(refs[1] as never, "redacted");
    r.store.set(refs[2] as never, "expired");
    const prepared = await prepareHistory((await r.fold()).transcript, r.store);
    const reasons = prepared.ok
      ? prepared.value.edits.map(
          (d: EventDraft) => (d.payload as { edit: { reason: string } }).edit.reason,
        )
      : [];
    const refusedOn = async (state: "corrupt" | "unavailable" | "missing") => {
      const s = await started();
      const ref = (
        state === "missing"
          ? { ...(await s.text("x")), digest: `hmac-sha256:${"1".repeat(64)}` }
          : await s.text("y")
      ) as ArtifactRef;
      await s.fixture([fx.settled(1, ref as never)]);
      if (state !== "missing") {
        s.store.set(ref, state);
      }
      const p = await prepareHistory((await s.fold()).transcript, s.store);
      return p.ok ? "ok" : p.error.code;
    };
    return [
      c(
        "erased, redacted and expired items render as typed placeholders",
        prepared.ok &&
          ["erased", "redacted", "expired"].every((st) =>
            prepared.value.items.some(
              (i) =>
                i.placeholder === "content_state" &&
                i.text === `[placeholder reason=content_state state=${st}]`,
            ),
          ),
      ),
      c(
        "each is recorded as replace with reason content_state before the next request",
        reasons.length === 3 && reasons.every((x) => x === "content_state"),
      ),
      c("a missing blob refuses assembly", (await refusedOn("missing")) === "content_missing"),
      c(
        "a corrupt or unreadable blob refuses assembly too",
        (await refusedOn("corrupt")) === "content_corrupt" &&
          (await refusedOn("unavailable")) === "content_unavailable",
      ),
    ];
  }),

  scenario("context/p-transcript", async () => {
    const r = rig();
    const kept = incremental(TRANSCRIPT);
    const handles = incremental(HANDLE_TABLE);
    await r.fixture([fx.created(await r.text("task"))]);
    await kept.catchUp(r);
    await r.fixture([fx.requested(1, "main"), fx.requested(2, "judge")]);
    await r.fixture([fx.failed(1), fx.completed(2, await r.text("judge verdict"))]);
    // The kernel tags a retried attempt `retry`; its response still enters as the main call's.
    await r.fixture([fx.requested(1, "retry")]);
    await r.fixture([fx.completed(1, await r.text("model text"))]);
    await spill(r, 1, "out");
    await kept.catchUp(r);
    await handles.catchUp(r);
    const view = (await r.fold()).transcript;
    const edits = editDrafts(view, [
      {
        op: "refresh_prefix",
        tiers: ["stable", "context"],
        binding: BINDING as never,
        reason: "instruction_change",
      },
    ]);
    if (edits.ok) {
      await r.append(edits.value);
    }
    const covered = (await r.fold()).transcript.items.slice(0, 1).map((i) => i.item);
    await r.fixture([fx.compaction(2, covered, await r.text("summary"), [])]);
    const d = TRANSCRIPT.declaration;
    const final = (await r.fold()).transcript;
    return [
      c(
        "declares its sources, no drops and synchronous lag",
        Array.isArray(d.sources) &&
          d.sources.includes("context.edit.recorded") &&
          d.drops.length === 0 &&
          d.maxLagMs === "synchronous",
      ),
      c(
        "a judge call never appears; a retried main call does",
        final.items.filter((i) => i.source === "model").length === 1 &&
          final.items.some((i) => i.call === 1) &&
          final.items.every((i) => i.call !== 2),
      ),
      c(
        "overlays and edits apply in seq order",
        final.epoch === 2 &&
          final.prefix?.epoch === 1 &&
          final.items[0]?.covered === 2 &&
          final.items.at(-1)?.source === "compaction",
      ),
      c(
        "rebuilt from empty it equals the incremental view",
        await rebuildEqualsIncremental(kept, TRANSCRIPT, r),
      ),
      c(
        "the handle table rebuilds equal too",
        await rebuildEqualsIncremental(handles, HANDLE_TABLE, r),
      ),
    ];
  }),

  scenario("context/resume-re-folds-from-the-lineage", async () => {
    const r = await started("before the crash");
    await spill(r, 1, "out");
    const view = (await r.fold()).transcript;
    const edits = editDrafts(view, [
      {
        op: "replace",
        item: view.items[1]?.item as never,
        replacement: (await r.text("x")) as never,
        reason: "redaction",
      },
    ]);
    if (edits.ok) {
      await r.append(edits.value);
    }
    const kept = { transcript: incremental(TRANSCRIPT), handles: incremental(HANDLE_TABLE) };
    await kept.transcript.catchUp(r);
    await kept.handles.catchUp(r);
    // The crash: every in-memory row is dropped; the new process reads the ledger only.
    const refolded = await resumeContext(r.ledger, RUN);
    const sync = foldLineage(await r.events());
    const fork = rig();
    await fork.fixture([
      {
        ...fx.created(await fork.text("t")),
        payload: {
          specVersion: "heniochos/ledger@1",
          forkOf: { run: RUN, seq: 1, hash: SHA("c").digest },
        },
      } as EventDraft,
    ]);
    const forked = await resumeContext(fork.ledger, RUN);
    return [
      c(
        "re-folds the transcript view",
        refolded.ok && encoded(refolded.value.transcript) === encoded(kept.transcript.row),
      ),
      c(
        "re-folds the handle table",
        refolded.ok && encoded(refolded.value.handles) === encoded(kept.handles.row),
      ),
      c(
        "re-folds the epoch and the state record",
        refolded.ok &&
          refolded.value.epoch === 1 &&
          encoded(refolded.value.state) === encoded(kept.transcript.row?.state) &&
          refolded.value.state.task !== null,
      ),
      c(
        "the async re-fold equals the synchronous fold of the same lineage",
        refolded.ok && encoded(refolded.value) === encoded(sync),
      ),
      c(
        "a fork's parent lineage is C1's, refused typed",
        !forked.ok && forked.error.code === "feature_unavailable",
      ),
    ];
  }),
];
