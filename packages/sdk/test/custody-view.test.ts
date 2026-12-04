import "./no-network.js";
// T94n.1b AC1 (deliverable 1; REQ-DX-110 as a part; ADR-338): every keystore port of a custody start
// reaches the child through the start's one view of its channel (`custodyChannel`, `roles.ts`). The
// child here is an in-process stand-in for the sidecar's channel: it answers `open`, and `keys` with
// fixed fake key bytes, and starts no process. The child's `exit` alone, or its `disconnect` alone,
// severs the view. The key pair a port holds is zero-filled, its next `open` and `seal` and a call in
// flight refuse `custody_unavailable`, a port first called after it refuses at once with no frame
// sent, and a `keys` reply that still arrives has its key bytes zero-filled. Node does not order the
// child's two events, so this case shows the watched case's race (`engine-access.test.ts`) on its own.
import { EventEmitter } from "node:events";
import { join } from "node:path";
import type { ErasureScopeRef } from "@heniochos/contracts/authority";
import { KEYSTORE_CHANNEL, createKeystore } from "@heniochos/keystore";
import { describe, expect, it } from "vitest";
import { custodyChannel } from "../src/defaults/roles.js";
import { SCOPE, tempRoot, until } from "./live-support.js";

const text = (s: string) => new TextEncoder().encode(s);
const scope = (erasureScope: string) => ({ scope: SCOPE, erasureScope }) as ErasureScopeRef;
const zeroed = (bytes: readonly Uint8Array[]) => bytes.every((b) => b.every((v) => v === 0));
const LOST = { kind: "refused", code: "custody_unavailable" };

/** The sidecar's channel in process: `open` answered, `keys` with fixed fake bytes, held while `holding`. */
function fakeChild() {
  const f = { sent: [] as unknown[], released: [] as Uint8Array[], held: [] as (() => void)[] };
  const state = { holding: false };
  const child = Object.assign(new EventEmitter(), {
    send(m: unknown) {
      f.sent.push(m);
      const { id, request } = m as { id: string; request: { op: string } };
      const [dek, mac] = [new Uint8Array(32).fill(7), new Uint8Array(32).fill(9)];
      const keys = request.op === "keys";
      const result = keys ? { kind: "released", lease: `l-${id}`, dek, mac } : { kind: "opened" };
      if (keys) {
        f.released.push(dek, mac);
      }
      const reply = () => child.emit("message", { channel: KEYSTORE_CHANNEL, id, result });
      if (keys && state.holding) {
        f.held.push(reply);
      } else {
        setImmediate(reply);
      }
      return true;
    },
  });
  return Object.assign(f, { child, state });
}

describe("the custody start's one view of its channel (AC1)", () => {
  it.each(["exit", "disconnect"] as const)(
    "severs every port on the child's %s alone: held keys zero-filled, calls refused at once, a late reply zero-filled",
    async (event) => {
      const root = tempRoot("view");
      const f = fakeChild();
      const channel = custodyChannel(f.child);
      const port = () =>
        createKeystore(
          { dir: join(root, "keys"), custodyDir: join(root, "custody"), custody: "sidecar" },
          { channel },
        );
      const a = port();
      const sealed = await a.seal(scope("conv-a"), 0, text("sealed content"));
      if (sealed.kind !== "sealed") {
        throw new Error(sealed.code);
      }
      expect(await a.open(sealed.ref, sealed.ciphertext)).toMatchObject({ kind: "opened" });
      // A second port's key request is in flight when the child goes.
      const b = port();
      f.state.holding = true;
      const inflight = b.seal(scope("conv-b"), 0, text("in flight"));
      await until(() => f.held.length === 1);
      f.child.emit(event);
      const frames = f.sent.length;
      expect(zeroed(f.released.slice(0, 2))).toBe(true);
      expect(await a.open(sealed.ref, sealed.ciphertext)).toMatchObject(LOST);
      expect(await a.seal(scope("conv-a"), 0, text("after"))).toMatchObject(LOST);
      expect(await inflight).toMatchObject(LOST);
      // A port first called after the loss, as `scoped` makes one, refuses at once: no frame leaves.
      const c = port();
      const first = c.open(sealed.ref, sealed.ciphertext);
      expect(f.sent.length).toBe(frames);
      expect(await first).toMatchObject(LOST);
      // The in-flight request's reply still arrives: it reaches no port, and its key bytes are zero-filled.
      for (const reply of f.held.splice(0)) {
        reply();
      }
      expect(f.released).toHaveLength(4);
      expect(zeroed(f.released.slice(2))).toBe(true);
      await Promise.all([a, b, c].map((p) => p.close()));
    },
  );
});
