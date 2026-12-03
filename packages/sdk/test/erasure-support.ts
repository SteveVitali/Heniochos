// Test-only support for T94l's erase coordinator cases (worker ruling 1 for T94l; ADR-325). C0's closed
// principal-method registry has no `data` namespace, so no session the host's identity opens carries
// `data.erase`, and the production binding refuses every erase. The coordinator's bindings are proven
// here under a test-only identity: the host's own, except that a session it widens with `data.erase` and
// `data.policy` (T94m.3) authorizes those actions inside this test's policy. It never reaches a
// production default or an export.
import { type RunRef, ok } from "@heniochos/contracts";
import type { PrincipalAuthSession } from "@heniochos/contracts/authority";
import type { LocalIdentity } from "@heniochos/authority";
import { LEASE_SCHEMAS } from "@heniochos/ledger";
import type { Backend } from "./composed-support.js";
import type { EngineWorld } from "./engine-support.js";

/** The `data` actions a widened session carries: the erase's and a policy change's (T94m.3). */
const DATA: readonly string[] = ["data.erase", "data.policy"];
/** The test-only identity over the host's: widened sessions, and the principal each one answers as. */
export function erasingIdentity() {
  const widened = new WeakMap<object, { inner: unknown; principal?: string }>();
  let base: LocalIdentity | undefined;
  const wrap = (b: LocalIdentity): LocalIdentity => {
    base = b;
    const authorize: LocalIdentity["authorize"] = (credential, call) => {
      const w = typeof credential === "object" && credential ? widened.get(credential) : undefined;
      // A widened session authenticates as its inner one, and only it is asked a `data` action.
      const erase = w !== undefined && DATA.includes(call.action);
      const asked = b.authorize(
        w?.inner ?? credential,
        erase ? { method: "content/read", action: "content.read" } : call,
      );
      if (!asked.ok || !w) {
        return asked;
      }
      const subject = w.principal ? { ...asked.value.subject, principal: w.principal } : undefined;
      return ok({
        ...asked.value,
        ...(subject ? { subject: subject as never } : {}),
        ...(erase ? { method: call.method, action: call.action as never } : {}),
      });
    };
    return { ...b, authorize };
  };
  /** A session widened with the `data` actions: `principal` answers as another principal, `generation` makes it stale. */
  const session = (o: { principal?: string; generation?: number } = {}): PrincipalAuthSession => {
    const inner = (base as LocalIdentity).openAuthSession();
    if (!inner.ok) {
      throw new Error(inner.error.code);
    }
    const s = {
      ...inner.value,
      ceiling: [...inner.value.ceiling, ...DATA],
      ...(o.generation !== undefined ? { generation: o.generation } : {}),
    } as PrincipalAuthSession;
    widened.set(s, { inner: inner.value, ...(o.principal ? { principal: o.principal } : {}) });
    return s;
  };
  return { wrap, session };
}

/** A run parked in `beside`'s scope, T83's form: its header and `ledger.run.parked` on the store, its lease released. */
export async function parkedBeside(e: EngineWorld, beside: RunRef): Promise<RunRef> {
  const store = e.k.c.store();
  if (!store.ok) {
    throw new Error(store.error.code);
  }
  const { ledger } = store.value;
  let conversation = "";
  for await (const x of ledger.reader.events(beside, { kinds: ["ledger.run.created"] })) {
    conversation = (x.payload as { conversation: string }).conversation;
  }
  const header = {
    conversation,
    principal: "principal-1",
    participantClass: "native",
    start: "started",
  };
  const created = await ledger.createRun(header as never, [{ part: "_t94l" }]);
  if (!created.ok) {
    throw new Error(created.error.code);
  }
  const w = created.value;
  const park = await w.tryAppend([
    {
      kind: "ledger.run.parked",
      schema: LEASE_SCHEMAS["ledger.run.parked"],
      payload: { resumesWithoutProgress: 5, maxResumesWithoutProgress: 5 },
    } as never,
  ]);
  if (!park.ok) {
    throw new Error(park.error.code);
  }
  await w.lease.release();
  return w.run as RunRef;
}
/** The fixture backend, its fence confirming each stop with observed evidence. */
export function confirming(b: Backend): Backend {
  const stop = async () => ({ kind: "confirmed", evidence: { observed: true } }) as never;
  return { ...b, provider: { ...b.provider, fence: { stop } } };
}
