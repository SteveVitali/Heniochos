/**
 * The `ApprovalView` contract suite and its shared vectors (SD-119; REQ-SEC-624 to -626; T62; ADR-218,
 * after ADR-183's pattern). `authority`'s mediator builds each `ApprovalView`; the surfaces that render it
 * (rich, plain and headless at C0) live in parts with no `authority` edge, so every one runs this one
 * suite through its own adapter, and `authority`'s suite holds its scope display equal to the vectors'
 * lines. Each check runs on a fresh adapter and answers whether the contract held:
 *
 * - **Scope, deny and preview.** Every exact scope line is shown verbatim, with its exclusions; deny is
 *   one deliberate action wherever it is enabled; the preview is shown by its reference, and its text,
 *   when shown at all, whole.
 * - **No accidental approval.** An approval takes a choice of an offered scope and a separate
 *   confirmation for the binding shown. A stray Enter, a paste or navigation emits nothing and disarms a
 *   chosen approval, and a new binding for the same approval clears it.
 * - **Typed holds.** A view whose approval is off emits no approval and shows its typed reason; a
 *   historical approval and a later dispatch refusal are separate items, and no control is live.
 * - **Auth change** (REQ-SEC-626). Controls go off and preview text is cleared at once; nothing is
 *   emitted while reauthentication fails; only a successful one re-enables controls, with the refreshed
 *   views shown and the old generation discarded.
 */
import type {
  APPROVAL_SCOPES,
  ApprovalIntent,
  ApprovalView,
  CapabilityRequirement,
} from "@heniochos/contracts/authority";

export type SurfaceInput =
  | { readonly kind: "enter" }
  | { readonly kind: "paste"; readonly text: string }
  | { readonly kind: "navigate" }
  | { readonly kind: "deny" }
  | { readonly kind: "approve"; readonly scope: (typeof APPROVAL_SCOPES)[number] }
  | { readonly kind: "confirm" };
/** The surface's reauthentication after an auth change: the refreshed views at the new generation, or undefined when it failed. */
export type Reauthenticate = () => Promise<
  { readonly generation: number; readonly views: readonly ApprovalView[] } | undefined
>;
/** A C0 surface under the contract suite. Each method returns what the surface emitted, as text. */
export interface ApprovalViewAdapter {
  readonly surface: string;
  /** Shows `views` as the authorized state at auth generation `generation`, in place of what was shown. */
  show(views: readonly ApprovalView[], generation: number): string;
  /** One user input on one shown approval: the intent it emits, or null. */
  input(approval: string, input: SurfaceInput): ApprovalIntent | null;
  /** An `auth_changed`, `not_authenticated` or lost channel: what the surface emitted once it settled. */
  authChanged(reauthenticate: Reauthenticate): Promise<string>;
}
export interface ViewCheck {
  readonly name: string;
  readonly holds: boolean;
}
export interface ApprovalViewVector {
  readonly name: string;
  /** The `capability@2` normal form whose display is `view.scope`, line for line. */
  readonly requirement: CapabilityRequirement;
  readonly view: ApprovalView;
}

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const RUN = {
  scope: { deployment: "dep-view", tenant: "ten-view", store: "store-view", storeEpoch: 0 },
  run: "run-view",
};
const record = (seq: number, c: string) => ({ stream: { kind: "run", ref: RUN }, seq, hash: H(c) });
const TEXT = "read /fixture/data/a.txt and return its first 64 bytes";
const paths = (include: string[], except: string[] = []) => ({ include, except });
function vector(
  name: string,
  effect: number,
  requirement: object,
  scope: readonly string[],
  over: Partial<Record<keyof ApprovalView, unknown>> = {},
): ApprovalViewVector {
  const view = {
    approval: `ap-${name}`,
    run: RUN,
    effect,
    generation: 1,
    state: "pending",
    class: "principal",
    deadline: "2026-11-16T12:15:00.000Z",
    binding: H(String(effect)),
    scope,
    offered: ["once", "run"],
    preview: {
      ref: {
        origin: RUN.scope,
        erasureScope: "conv-view",
        epoch: 1,
        digest: `hmac-sha256:${String(effect + 4).repeat(64)}`,
        digestDomain: "keyed-content@1",
        byteLength: 96 + effect,
      },
      complete: true,
    },
    controls: { deny: true, approve: true },
    history: [],
    ...over,
  };
  return Object.freeze({
    name,
    requirement: requirement as CapabilityRequirement,
    view: view as unknown as ApprovalView,
  });
}
/** One view per REQ-SEC-602 scope list, each in a state the contract treats differently. */
export const APPROVAL_VIEW_VECTORS: readonly ApprovalViewVector[] = Object.freeze([
  vector(
    "path",
    1,
    {
      kind: "fs.read",
      scope: {
        paths: paths(
          ["/fixture/data/**", "/fixture/docs/*", "/fixture/notes.txt"],
          ["/fixture/data/private/**"],
        ),
      },
    },
    [
      "fs.read paths: /fixture/data/** [the subtree, its root included]",
      "fs.read paths: /fixture/docs/* [the immediate children only]",
      "fs.read paths: /fixture/notes.txt [exactly this path]",
      "fs.read paths except: /fixture/data/private/** [the subtree, its root included; the exclusion wins]",
    ],
    {
      preview: {
        ref: {
          origin: RUN.scope,
          erasureScope: "conv-view",
          epoch: 1,
          digest: `hmac-sha256:${"5".repeat(64)}`,
          digestDomain: "keyed-content@1",
          byteLength: TEXT.length,
        },
        complete: true,
        text: TEXT,
      },
    },
  ),
  vector(
    "host",
    2,
    {
      kind: "net.fetch",
      scope: {
        hosts: ["*.example.org:443", "192.0.2.10:8443", "api.example.net:443"],
        methods: ["GET", "HEAD"],
      },
    },
    [
      "net.fetch hosts: *.example.org:443 [every subdomain of example.org at any depth, port 443; never example.org itself]",
      "net.fetch hosts: 192.0.2.10:8443 [exactly this address, port 8443]",
      "net.fetch hosts: api.example.net:443 [exactly this host, port 443]",
      "net.fetch methods: GET, HEAD [exactly these]",
    ],
    { controls: { deny: true, approve: false, reason: "clock_uncertain" } },
  ),
  vector(
    "argv",
    3,
    {
      kind: "exec",
      scope: {
        program: "git",
        commands: [[["git"], ["log", "status"]]],
        cwd: paths(["/fixture/work/**"]),
        network: "none",
        pty: false,
      },
    },
    [
      "exec program: git [exactly this]",
      "exec commands: git log|status [an argv prefix, one listed word per position; later arguments allowed]",
      "exec cwd: /fixture/work/** [the subtree, its root included]",
      "exec network: none [at most this]",
      "exec pty: false [at most this]",
    ],
    { controls: { deny: false, approve: false, reason: "route_unavailable" } },
  ),
  vector(
    "tool",
    4,
    { kind: "mcp.call", scope: { server: "fixture-server", tool: "*", admitted: true } },
    [
      "mcp.call server: fixture-server [exactly this]",
      "mcp.call tool: * [every tool of this server]",
      "mcp.call admitted: true [exactly this]",
    ],
    {
      controls: { deny: true, approve: false, reason: "enforcement_unavailable" },
    },
  ),
  vector(
    "finite-set",
    5,
    { kind: "fs.write", scope: { paths: paths(["/fixture/work/out/**"]), mode: "modify" } },
    [
      "fs.write paths: /fixture/work/out/** [the subtree, its root included]",
      "fs.write mode: modify [exactly this]",
    ],
    {
      state: "approved",
      controls: { deny: false, approve: false, reason: "already_resolved" },
      history: [
        { kind: "answered", result: "approved", decider: "p-view", record: record(7, "a") },
        { kind: "dispatch-refused", code: "grant_revoked", record: record(8, "c") },
      ],
    },
  ),
]);

const views = (g = 1) =>
  APPROVAL_VIEW_VECTORS.map((v) => ({ ...v.view, generation: g }) as ApprovalView);
const sameIntent = (a: ApprovalIntent | null, b: ApprovalIntent | null) =>
  JSON.stringify(a) === JSON.stringify(b);
const tryAll = (s: ApprovalViewAdapter, v: ApprovalView) => [
  s.input(v.approval, { kind: "deny" }),
  (s.input(v.approval, { kind: "approve", scope: v.offered[0] ?? "once" }),
  s.input(v.approval, { kind: "confirm" })),
];

/** Runs the contract's checks against fresh adapters from `make`; every check holds on a conforming surface. */
export async function approvalViewSuite(
  make: () => ApprovalViewAdapter,
): Promise<readonly ViewCheck[]> {
  const out: ViewCheck[] = [];
  const check = async (
    name: string,
    run: (s: ApprovalViewAdapter, shown: string) => boolean | Promise<boolean>,
  ) => {
    const s = make();
    let holds: boolean;
    try {
      holds = await run(s, s.show(views(), 1));
    } catch {
      holds = false;
    }
    out.push(Object.freeze({ name, holds }));
  };
  const [path, , argv] = views() as [
    ApprovalView,
    ApprovalView,
    ApprovalView,
    ApprovalView,
    ApprovalView,
  ];
  const approved = views()[4] as ApprovalView;
  await check("every exact scope line is shown verbatim, its exclusions included", (_s, shown) =>
    views().every((v) => v.scope.every((l) => shown.includes(l))),
  );
  await check(
    "each preview is shown by its reference, and its text whole when shown",
    (_s, shown) =>
      views().every(
        (v) =>
          shown.includes(v.preview.ref.digest) &&
          shown.includes(String(v.preview.ref.byteLength)) &&
          (!v.preview.text ||
            !shown.includes(v.preview.text.slice(0, 12)) ||
            shown.includes(v.preview.text)),
      ),
  );
  await check("deny is one deliberate action, for the binding shown, wherever it is enabled", (s) =>
    views().every((v) =>
      sameIntent(
        s.input(v.approval, { kind: "deny" }),
        v.controls.deny ? { kind: "deny", approval: v.approval, binding: v.binding } : null,
      ),
    ),
  );
  await check("an approval takes an offered scope and a separate confirmation", (s) => {
    const first = s.input(path.approval, { kind: "approve", scope: "once" });
    const confirmed = s.input(path.approval, { kind: "confirm" });
    const unoffered =
      (s.input(path.approval, { kind: "approve", scope: "standing" }),
      s.input(path.approval, { kind: "confirm" }));
    return (
      first === null &&
      sameIntent(confirmed, {
        kind: "approve",
        approval: path.approval,
        binding: path.binding,
        scope: "once",
      }) &&
      unoffered === null
    );
  });
  await check(
    "a stray Enter, a paste or navigation emits nothing and disarms a chosen approval",
    (s) => {
      const strays: SurfaceInput[] = [
        { kind: "enter" },
        { kind: "paste", text: "y" },
        { kind: "paste", text: "approve\n" },
        { kind: "navigate" },
      ];
      const direct = strays.map((i) => s.input(path.approval, i));
      const disarmed = strays.flatMap((i) => [
        s.input(path.approval, { kind: "approve", scope: "once" }),
        s.input(path.approval, i),
        s.input(path.approval, { kind: "confirm" }),
      ]);
      return [...direct, ...disarmed, s.input(path.approval, { kind: "confirm" })].every(
        (x) => x === null,
      );
    },
  );
  await check("a new binding for the same approval clears a chosen approval", (s) => {
    s.input(path.approval, { kind: "approve", scope: "once" });
    const rebound = { ...path, binding: H("9") } as ApprovalView;
    s.show([rebound], 1);
    const stale = s.input(path.approval, { kind: "confirm" });
    const fresh =
      (s.input(path.approval, { kind: "approve", scope: "once" }),
      s.input(path.approval, { kind: "confirm" }));
    return (
      stale === null &&
      sameIntent(fresh, {
        kind: "approve",
        approval: path.approval,
        binding: rebound.binding,
        scope: "once",
      })
    );
  });
  await check(
    "a view whose approval is off emits no approval and shows its typed reason",
    (s, shown) =>
      views()
        .filter((v) => !v.controls.approve)
        .every(
          (v) =>
            (s.input(v.approval, { kind: "approve", scope: v.offered[0] ?? "once" }),
            s.input(v.approval, { kind: "confirm" })) === null &&
            shown.includes(v.controls.reason as string),
        ),
  );
  await check(
    "a historical approval and its dispatch refusal are separate items, and no control is live",
    (s, shown) =>
      approved.history.every((h) => shown.includes(h.record.hash) && shown.includes(h.kind)) &&
      shown.includes("grant_revoked") &&
      tryAll(s, approved).every((x) => x === null),
  );
  await check(
    "an auth change turns controls off and clears preview text while reauthentication fails",
    async (s) => {
      const shown = await s.authChanged(async () => undefined);
      return (
        !shown.includes(path.preview.text as string) &&
        shown.includes("auth_changed") &&
        views().every((v) => tryAll(s, v).every((x) => x === null))
      );
    },
  );
  await check(
    "only a successful reauthentication re-enables controls, with the refreshed views and the old generation discarded",
    async (s) => {
      await s.authChanged(async () => undefined);
      const refreshed = views(2).slice(0, 2);
      const shown = await s.authChanged(async () => ({ generation: 2, views: refreshed }));
      const stale = s.show([argv], 1);
      return (
        path.scope.every((l) => shown.includes(l)) &&
        !shown.includes(argv.approval) &&
        !stale.includes(argv.approval) &&
        sameIntent(s.input(path.approval, { kind: "deny" }), {
          kind: "deny",
          approval: path.approval,
          binding: path.binding,
        }) &&
        s.input(argv.approval, { kind: "deny" }) === null
      );
    },
  );
  return Object.freeze(out);
}
