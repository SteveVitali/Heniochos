// REQ-DX-108 (SD-149; ADR-016, read by ADR-052): every package declares `contracts`, and every
// satellite its core package, as a peer dependency at a caret range of the target's compatibility
// unit ("major"), never as a regular dependency, so an install holds one copy. The unit is the
// minor before 1.0 (`0.y`, the breaking position under ADR-040) and the major from 1.0. Checked over
// the workspace manifests and the composed build's packed manifests. A satellite's core package is
// the core row of its part, required where its graph `deps` lists it (documents-yaml and
// engine-client list none).
import { SCOPE, finding } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { readGraph } from "../scan/rules.mjs";

const CONTRACTS = `${SCOPE}/contracts`;
const CARET = /^\^(0|[1-9][0-9]*)(?:\.(x|0|[1-9][0-9]*)(?:\.(x|0|[1-9][0-9]*))?)?$/;
const VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const REGULAR = ["dependencies", "optionalDependencies"];

/**
 * True when `range` is a caret range that covers `version` and exactly its compatibility unit. From
 * 1.0: `^M`, `^M.x`, `^M.x.x`, `^M.m` or `^M.m.p`, at or below the version. Before 1.0 the unit is
 * `0.y`: `^0.y`, `^0.y.x` or `^0.y.p` at or below the version, and for `0.0.z`, whose caret on a
 * patch pins one release, `^0.0` or `^0.0.x` only. `^0` and `^0.x` span every 0.x line and fail.
 */
export function isCaretCompatible(range, version) {
  const r = typeof range === "string" ? CARET.exec(range.trim()) : null;
  const v = typeof version === "string" ? VERSION.exec(version) : null;
  if (!r || !v) {
    return false;
  }
  const [M, m, p] = v.slice(1).map(Number);
  const [rM, rm, rp] = r.slice(1);
  if (Number(rM) !== M) {
    return false;
  }
  if (M > 0) {
    if (rm === undefined || rm === "x") {
      return rp === undefined || rp === "x";
    }
    if (rp === "x") {
      return false;
    }
    return Number(rm) < m || (Number(rm) === m && (rp === undefined || Number(rp) <= p));
  }
  if (rm === undefined || rm === "x" || Number(rm) !== m) {
    return false;
  }
  if (m === 0) {
    return rp === undefined || rp === "x";
  }
  return rp === undefined || rp === "x" || Number(rp) <= p;
}

/** Findings over [{ manifest, where }]: the manifests of one install set (a workspace or a composed build). */
export function checkPeerRanges(entries, graph) {
  const rows = new Map(graph.map((r) => [`${SCOPE}/${r.package}`, r]));
  const versions = new Map(
    entries.map((e) => [
      e.manifest.name,
      VERSION.test(e.manifest.version ?? "") ? e.manifest.version : null,
    ]),
  );
  const out = [];
  const requirePeer = (e, target, prefix) => {
    const F = (code) => out.push(finding("REQ-DX-108", `${prefix}-${code}`, e.where));
    const version = versions.get(target);
    if (version == null) {
      return F("peer-target-missing");
    }
    if (REGULAR.some((k) => e.manifest[k]?.[target] !== undefined)) {
      F("regular-dependency");
    }
    const range = e.manifest.peerDependencies?.[target];
    if (range === undefined) {
      F("peer-missing");
    } else if (!isCaretCompatible(range, version)) {
      F("peer-not-caret-major");
    }
  };
  for (const e of entries) {
    const row = rows.get(e.manifest.name);
    if (!row || e.manifest.name === CONTRACTS) {
      continue;
    }
    requirePeer(e, CONTRACTS, "contracts");
    const core = row.kind === "satellite" ? rows.get(`${SCOPE}/${row.part}`) : undefined;
    if (core?.kind === "core" && row.deps.split(";").includes(core.package)) {
      requirePeer(e, `${SCOPE}/${core.package}`, "core");
    }
  }
  return out;
}

export function checkContractsPeers(root, artifacts = []) {
  const graph = readGraph(root);
  const workspace = listMembers(root).map((m) => ({
    manifest: m.manifest,
    where: `${m.rel}/package.json`,
  }));
  const packed = artifacts.map((a) => ({ manifest: a.manifest, where: a.file }));
  return [
    ...checkPeerRanges(workspace, graph),
    ...(packed.length ? checkPeerRanges(packed, graph) : []),
  ];
}

export const contractsPeersCheck = {
  run: ({ root, artifacts }) => ({ findings: checkContractsPeers(root, artifacts) }),
};
