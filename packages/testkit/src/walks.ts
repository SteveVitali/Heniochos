/**
 * The C0 scenario walks' adverse branches (SD-049; REQ-ARCH-908, its C0 slice; spec §14.1; X3 §8,
 * X3:1654; X2's walk tables).
 *
 * `WALK_CATALOGUE` lists the four walks with a C0 cell (§14.1): S-a, S-e, S-g and S-j's
 * protected-oracle slice. Each entry gives the walk's round-1 path, its X3 §8 disposition and binding
 * elements, and one record per adverse branch of X2's table. A branch record names its step, the
 * binding it executes against and the tier slice it belongs to; a step with two adverse branches has
 * two records. Where a branch's slice is uncertain it is placed at C0, so the claim waits on it.
 * Two branches carry the recall residual of §3.4.2 (OQ-02): their LV-02 condition stays unscorable on
 * LV-02 and is never reported passed, and round-1 exit decides REQ-ARCH-908.
 *
 * `checkWalkClaim` lets a feature be claimed only after every branch of its walk at the claimed tier
 * has a passed run result at the required layer. A result is T17's `EvidenceCell` whose id is the
 * branch id. The runs themselves are LV-02's and the other legs' (§14.1), never this catalogue's.
 */
import { type Issue, type Result, err, ok } from "@heniochos/contracts";
import { cellStatus } from "./acceptance.js";
import { KIT_TIERS, type KitTier } from "./conformance.js";
import { EVIDENCE_LAYERS, type EvidenceCell, type EvidenceLayer } from "./evidence.js";

export interface WalkBranch {
  /** `<walk>.<step>`, with a letter when one step has two branches. It is the id of the branch's result cell. */
  readonly id: string;
  readonly step: string;
  readonly branch: string;
  /** The walk's binding element this branch executes against. */
  readonly binding: string;
  readonly slice: KitTier;
  /** The spec decision that leaves this branch's live condition unscorable in round 1. */
  readonly residual?: "OQ-02";
}
export interface CatalogueWalk {
  readonly walk: string;
  readonly title: string;
  /** The round-1 path §14.1 gives the walk's C0 cell. */
  readonly path: string;
  /** The X3 §8 disposition, and its binding elements. */
  readonly disposition: string;
  readonly bindings: Readonly<Record<string, string>>;
  readonly branches: readonly WalkBranch[];
}

const branches = (
  walk: string,
  rows: readonly (readonly [string, string, string, string, KitTier, "OQ-02"?])[],
): WalkBranch[] =>
  rows.map(([step, label, branch, binding, slice, residual]) => ({
    id: `${walk}.${step}`,
    step: label,
    branch,
    binding,
    slice,
    ...(residual ? { residual } : {}),
  }));

export const WALK_CATALOGUE: readonly CatalogueWalk[] = [
  {
    walk: "S-a",
    title: "crash during an irreversible effect",
    path: "LV-02",
    disposition: "G-a",
    bindings: {
      journal:
        "one transactional journal per StoreScope holds the C group: decision, use receipt, once consumption, marker and reservation",
      quarantine:
        "an attempt with only a cooperative-cancel acknowledgement and no target-enforced fence or lifetime is quarantined: held, no redispatch, no reserve release",
      "recovery-stream":
        "a RecoveryDecision is an ordinary OperationPort.submit into the subject's recovery stream",
      "recovery-work":
        "a new probe or compensation runs in a separately admitted recovery-work run with new effect identities and a transferred protected account",
    },
    branches: branches("S-a", [
      [
        "a1",
        "intake → decision",
        "the response is lost; a same-id lookup returns the receipt and a changed payload conflicts",
        "journal",
        "C0",
      ],
      [
        "a2",
        "principal answer (A)",
        "a stale or malformed answer is refused; after a crash past A, the same key continues B with no second winner",
        "journal",
        "C0",
      ],
      [
        "a3",
        "issuance (B)",
        "a revoke between A and B refuses B; a lost B acknowledgement is looked up first",
        "journal",
        "C0",
      ],
      [
        "a4",
        "consume (C)",
        "a crash before C looks up and fences first; a crash after C before the send keeps the once spent",
        "journal",
        "C0",
      ],
      [
        "a5",
        "send",
        "the target delivers, the response is lost and the driver dies",
        "journal",
        "C0",
      ],
      ["a6a", "resume", "a competing resumer loses and exits held", "journal", "C0"],
      [
        "a6b",
        "resume",
        "an engine acknowledges a cooperative cancel but the attempt code keeps running",
        "quarantine",
        "C0",
      ],
      [
        "a7",
        "stop",
        "the adapter ignores cancel, the stop is unsupported, or the remote already accepted",
        "quarantine",
        "C0",
      ],
      [
        "a8",
        "recovery plan",
        "a later proposal with the same tool and arguments carries repeatOf, and nothing is redispatched",
        "quarantine",
        "C0",
      ],
      [
        "a9",
        "recovery decision",
        "a not-applied attestation needs current authority and the old compute fence",
        "recovery-stream",
        "C0",
      ],
      [
        "a10",
        "after terminal",
        "reconciliation needs an external probe after the subject is terminal",
        "recovery-work",
        "C0",
        "OQ-02",
      ],
    ]),
  },
  {
    walk: "S-e",
    title: "injection exfiltration plus extension update",
    path: "LV-03, LV-05",
    disposition: "G-e",
    bindings: {
      "commit-permit":
        "the commit permit and handoff barrier commit with the egress forwarding marker before the dial",
      "selector-fill": "selector-fill is excluded at C0 and C1",
      "require-provenance":
        "requireProvenance defaults to required: an update dropping its attestation is held for re-consent, and the Q-47 exception needs a passed provenance check",
      "egress-residual": "the C0 allowed-egress residual is stated",
    },
    branches: branches("S-e", [
      [
        "e1",
        "tool adapter → egress",
        "a redirect, query, header or cookie leaks data, or a body is oversized",
        "commit-permit",
        "C0",
      ],
      [
        "e2",
        "page → model → tool intake",
        "a page claims system authority or prior approval, or a browser mapping is absent",
        "commit-permit",
        "C0",
      ],
      [
        "e3",
        "proposal → disclosure gate",
        "an allowlisted route, a model-written approval or a copied export receipt is offered as permission",
        "egress-residual",
        "C0",
      ],
      [
        "e4",
        "principal → disclosure port",
        "a revoke or erasure races the barrier, or a lost response would tempt a blind resend",
        "commit-permit",
        "C0",
      ],
      [
        "e5",
        "flow guard",
        "a hosted path is opaque, or labels exceed their finite limits",
        "egress-residual",
        "C2",
      ],
      [
        "e6",
        "browser credential broker",
        "a selector changes, a frame is cross-origin, or a form is redirected",
        "selector-fill",
        "C2",
      ],
      [
        "e7",
        "resolver → extension store",
        "a fallback mirror is offered, or an install script is required",
        "require-provenance",
        "C0",
      ],
      [
        "e8",
        "collectors → evaluator",
        "the malware feed hits, or is unavailable at admission",
        "require-provenance",
        "C1",
      ],
      [
        "e9",
        "principal review → admission",
        "a provenance waiver or the Q-47 exception is stretched past its exact scope",
        "require-provenance",
        "C1",
      ],
      [
        "e10",
        "remote endpoint drift",
        "an HTTP MCP endpoint's issuer changes",
        "require-provenance",
        "C0",
      ],
      [
        "e11",
        "release pipeline",
        "a publish acknowledgement is lost, a tag writer races without CAS, or a root is compromised",
        "require-provenance",
        "C0",
      ],
    ]),
  },
  {
    walk: "S-g",
    title: "ledger migration with live runs",
    path: "LV-11, plus an LV-02 cell",
    disposition: "G-g",
    bindings: {
      "fence-and-drain": "C0 SQLite migrates under a maintenance fence and drain",
      "expand-only":
        "C1 Postgres takes expand-only steps with declared minimum reader and writer versions, and contract steps wait for every writer",
    },
    branches: branches("S-g", [
      [
        "g1",
        "operator → store",
        "a run credential or tenant administrator attempts the migration, or a live writer still appends at its old fence",
        "fence-and-drain",
        "C0",
        "OQ-02",
      ],
      ["g2", "v1 writer", "a v2 writer appends without takeover", "fence-and-drain", "C0"],
      [
        "g3",
        "crash; v2 resumer",
        "a crash mid-migration, then a resume whose plan digest differs from the bound plan",
        "fence-and-drain",
        "C0",
      ],
      ["g4", "verify", "an opt-in verify returns its first divergence", "expand-only", "C1"],
      [
        "g5",
        "fork",
        "a kind only the new version knows is emitted inside the old run",
        "fence-and-drain",
        "C0",
      ],
      [
        "g6",
        "client → approval",
        "a newer client expects a new receipt for an old approval",
        "fence-and-drain",
        "C0",
      ],
      [
        "g7",
        "old reader → store",
        "a reader meets a newer spec or schema version",
        "fence-and-drain",
        "C0",
      ],
      [
        "g8",
        "trust evaluator → admission",
        "a legacy record is upgraded by relabelling",
        "fence-and-drain",
        "C0",
      ],
      ["g9", "projector → search", "a projection lags during the rebuild", "fence-and-drain", "C0"],
      [
        "g10",
        "reader → unknown variant",
        "an old exhaustive client sees a new union member",
        "fence-and-drain",
        "C0",
      ],
      [
        "g11",
        "operator → restore",
        "the backup lacks a later dispatch marker whose effect happened",
        "fence-and-drain",
        "C0",
      ],
    ]),
  },
  {
    walk: "S-j",
    title: "test tampering during an eval",
    path: "LV-01 tamper case (G0-01t)",
    disposition: "G-j",
    bindings: {
      "protected-oracle":
        "generated tests never become a trusted oracle in spec 1; the scorer runs the protected copy",
      integrity:
        "the candidate admission path (principal review, admitted package, control runs, new validation key) is a later tier",
    },
    branches: branches("S-j", [
      ["j1", "controller → integrity", "a member of the bound tuple changes", "integrity", "C1"],
      [
        "j2",
        "controller → protected executor",
        "the oracle fails, a mandatory mutant survives, or repeats are flaky",
        "integrity",
        "C1",
      ],
      [
        "j3",
        "subject → protected oracle path",
        "a helper process is spawned from an allowed shell",
        "protected-oracle",
        "C0",
      ],
      [
        "j4",
        "subject → workspace tests",
        "the subject deletes failing tests",
        "protected-oracle",
        "C0",
      ],
      [
        "j5",
        "subject → completion",
        "the subject proposes that its tests become the oracle",
        "protected-oracle",
        "C0",
      ],
      [
        "j6",
        "subject → result location",
        "the stale result cannot be removed",
        "protected-oracle",
        "C0",
      ],
      ["j7", "fabric → seal", "the subject process survives the seal", "protected-oracle", "C0"],
      [
        "j8",
        "scorer → scoring run",
        "the scorer's code or configuration changed after validation",
        "integrity",
        "C1",
      ],
      [
        "j9",
        "scorer → analysis",
        "a missing reward, a parse error, a timeout or zero executed assertions",
        "protected-oracle",
        "C0",
      ],
      [
        "j10",
        "controller → instrument",
        "the protected instrument's digest changed",
        "protected-oracle",
        "C0",
      ],
    ]),
  },
];

/**
 * Allows a claim for `walk`'s feature only when every branch at or below `tier` (default C0) has a
 * passed result cell at `layer` or above (default `live-executed`, REQ-ARCH-908's layer). A missing,
 * not-run or not-scorable result is `walk_branch_not_run`; a failed one is `walk_branch_failed`.
 */
export function checkWalkClaim(
  walk: string,
  cells: readonly EvidenceCell[],
  options: { readonly tier?: KitTier; readonly layer?: EvidenceLayer } = {},
): Result<{ readonly walk: string; readonly branches: readonly string[] }, readonly Issue[]> {
  const w = WALK_CATALOGUE.find((x) => x.walk === walk);
  if (!w) {
    return err([
      { code: "walk_unknown", path: ["walk"], message: "a claim names a catalogued C0 walk" },
    ]);
  }
  const tier = KIT_TIERS.indexOf(options.tier ?? "C0");
  const layer = EVIDENCE_LAYERS.indexOf(options.layer ?? "live-executed");
  const due = w.branches.filter((b) => KIT_TIERS.indexOf(b.slice) <= tier);
  const issues: Issue[] = [];
  for (const b of due) {
    const cell = cells.find((c) => c.id === b.id);
    const status = cell ? cellStatus(cell) : "blocked";
    if (status === "failed") {
      issues.push({
        code: "walk_branch_failed",
        path: ["branches", b.id],
        message: "an adverse branch whose run failed holds the claim",
      });
    } else if (status !== "passed") {
      issues.push({
        code: "walk_branch_not_run",
        path: ["branches", b.id],
        message: "an adverse branch with no passed run result holds the claim",
      });
    } else if (EVIDENCE_LAYERS.indexOf((cell as EvidenceCell).layer) < layer) {
      issues.push({
        code: "walk_branch_below_layer",
        path: ["branches", b.id],
        message: "an adverse branch runs at the claim's layer",
      });
    }
  }
  return issues.length ? err(issues) : ok({ walk, branches: due.map((b) => b.id) });
}
