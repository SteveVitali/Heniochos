/**
 * The C0 operator-scope holder and the operator layer (REQ-ARCH-1500; OQ-07 #3; L6:215; ADR-139). The
 * holder is the machine operator: a host-configured designation outside the workspace and outside every
 * run's credentials. It is no principal, so no auth session names it and no principal method reaches it.
 *
 * The operator-layer settings are host configuration: the floor (REQ-SEC-211; the operator policy's
 * lift, bound by `bindFloor`), `workspace.include` (REQ-SEC-518) and the credential handles the operator
 * layer names `direct` (REQ-SEC-440). They are taken only at admission, through the trusted host's
 * `LocalIdentity`, and recorded on the run through the existing admission record: the grant table's
 * bound record carries the layer and its digest. A change during a run is refused, whoever asks.
 */
import {
  type Digest,
  type Refusal,
  type Result,
  digest,
  err,
  findCredentials,
  ok,
  refusal,
} from "@heniochos/contracts";
import type { BoundFloor } from "./floor.js";

/** The machine operator, as the trusted host designates it: an opaque id, never a principal's. */
export interface OperatorScopeHolder {
  readonly kind: "machine-operator";
  readonly id: string;
}
/** The settings the host configures in the operator layer beside its policy's floor lift. */
export interface OperatorSettings {
  /** Excluded workspace entries the operator layer includes (`workspace.include`), as absolute paths. */
  readonly workspaceInclude?: readonly string[];
  /** Credential handles the operator layer names `direct`, by name; never a credential value. */
  readonly direct?: readonly string[];
}
/** The operator layer bound at admission: the holder, the bound floor's digest and lifts, the two settings, and the digest of all of it. Frozen. */
export interface OperatorLayer {
  readonly holder: OperatorScopeHolder;
  readonly floor: { readonly digest: Digest; readonly lifted: BoundFloor["lifted"] };
  readonly workspaceInclude: readonly string[];
  readonly direct: readonly string[];
  readonly digest: Digest;
}

/** An absolute, resolved path: no empty, `.` or `..` segment and no NUL. */
const absolute = (p: string): boolean =>
  p.startsWith("/") &&
  p.length > 1 &&
  !p.includes("\u0000") &&
  p
    .slice(1)
    .split("/")
    .every((seg) => seg !== "" && seg !== "." && seg !== "..");
const HANDLE = /^[A-Za-z_][A-Za-z0-9_.-]{0,127}$/u;
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const names = (v: unknown, valid: (s: string) => boolean): string[] | null =>
  v === undefined
    ? []
    : Array.isArray(v) && v.every((x) => typeof x === "string" && valid(x))
      ? [...new Set(v as string[])].sort()
      : null;

/** Binds the operator layer for one admission; `LocalIdentity.bindOperatorLayer` is its only caller, so the holder is the host's. */
export function bindOperatorLayer(
  holder: OperatorScopeHolder,
  floor: BoundFloor,
  settings: OperatorSettings | undefined,
): Result<OperatorLayer, Refusal> {
  const s: unknown = settings ?? {};
  if (!isPlain(s) || Object.keys(s).some((k) => k !== "workspaceInclude" && k !== "direct")) {
    return err(
      refusal("config_invalid", "the operator layer's settings are workspaceInclude and direct", [
        "settings",
      ]),
    );
  }
  if (!isPlain(floor) || typeof floor.digest !== "string" || !Array.isArray(floor.lifted)) {
    return err(
      refusal("config_invalid", "the operator layer binds over the admission's bound floor", [
        "floor",
      ]),
    );
  }
  const include = names(s.workspaceInclude, absolute);
  if (!include) {
    return err(
      refusal("config_invalid", "workspace.include names absolute, resolved paths", [
        "settings",
        "workspaceInclude",
      ]),
    );
  }
  const direct = names(s.direct, (n) => HANDLE.test(n) && findCredentials(n).length === 0);
  if (!direct) {
    return err(
      refusal("config_invalid", "a direct credential handle is named, never given as a value", [
        "settings",
        "direct",
      ]),
    );
  }
  // Checked an array above; the record checks alone type its entries `any`.
  const lifted: BoundFloor["lifted"] = floor.lifted;
  const body = {
    holder: { kind: holder.kind, id: holder.id },
    floor: { digest: floor.digest, lifted: lifted.map((l) => ({ ...l })) },
    workspaceInclude: include,
    direct,
  };
  const d = digest(body);
  if (!d.ok) {
    return err(refusal("config_invalid", "the operator layer has no canonical form", ["settings"]));
  }
  return ok(
    Object.freeze({
      holder: Object.freeze(body.holder),
      floor: Object.freeze({
        digest: body.floor.digest,
        lifted: Object.freeze(body.floor.lifted.map((l) => Object.freeze(l))),
      }),
      workspaceInclude: Object.freeze(include),
      direct: Object.freeze(direct),
      digest: d.value,
    }),
  );
}

/**
 * A change to an operator-layer setting after admission: refused `operator_setting_mid_run`, whatever
 * the change and whoever asks. The setting stays as bound and recorded; the next admission takes a new one.
 */
export function changeOperatorLayer(
  _layer: OperatorLayer,
  change: unknown,
): Result<never, Refusal> {
  const setting =
    isPlain(change) &&
    typeof change.setting === "string" &&
    ["floor", "workspaceInclude", "direct"].includes(change.setting)
      ? change.setting
      : "settings";
  return err(
    refusal(
      "operator_setting_mid_run",
      "operator-layer settings are taken only at admission; the run's layer stays as bound and recorded",
      ["change", setting],
    ),
  );
}
