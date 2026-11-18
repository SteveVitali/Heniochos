// REQ-DX-108 (SD-149; ADR-016): every package declares `contracts`, and every satellite its core
// package, as a peer dependency at a caret range of the major, never as a regular dependency, so
// an install holds one copy. Checked over the workspace manifests and the composed build's packed
// manifests. A satellite's core package is the core row of its part, required where its graph
// `deps` lists it (documents-yaml and engine-client list none).
import { SCOPE, finding } from "../lib/common.mjs";
import { listMembers } from "../lib/workspace.mjs";
import { readGraph } from "../scan/rules.mjs";

const CONTRACTS = `${SCOPE}/contracts`;
const CARET = /^\^(0|[1-9][0-9]*)((?:\.x){0,2}|\.(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))?)$/;
const REGULAR = ["dependencies", "optionalDependencies"];

/** True when `range` is a caret range over the whole of `major`: `^0` or `^0.x` for major 0; `^M`, `^M.m` or `^M.m.p` above. */
export function isCaretMajor(range, major) {
  const m = typeof range === "string" ? CARET.exec(range.trim()) : null;
  return m != null && Number(m[1]) === major && (major > 0 || /^(\.x){0,2}$/.test(m[2]));
}

const majorOf = (version) => (/^(0|[1-9][0-9]*)\./.test(version ?? "") ? Number(version.split(".")[0]) : null);

/** Findings over [{ manifest, where }]: the manifests of one install set (a workspace or a composed build). */
export function checkPeerRanges(entries, graph) {
  const rows = new Map(graph.map((r) => [`${SCOPE}/${r.package}`, r]));
  const majors = new Map(entries.map((e) => [e.manifest.name, majorOf(e.manifest.version)]));
  const out = [];
  const requirePeer = (e, target, prefix) => {
    const F = (code) => out.push(finding("REQ-DX-108", `${prefix}-${code}`, e.where));
    const major = majors.get(target);
    if (major == null) return F("peer-target-missing");
    if (REGULAR.some((k) => e.manifest[k]?.[target] !== undefined)) F("regular-dependency");
    const range = e.manifest.peerDependencies?.[target];
    if (range === undefined) F("peer-missing");
    else if (!isCaretMajor(range, major)) F("peer-not-caret-major");
  };
  for (const e of entries) {
    const row = rows.get(e.manifest.name);
    if (!row || e.manifest.name === CONTRACTS) continue;
    requirePeer(e, CONTRACTS, "contracts");
    const core = row.kind === "satellite" ? rows.get(`${SCOPE}/${row.part}`) : undefined;
    if (core?.kind === "core" && row.deps.split(";").includes(core.package)) requirePeer(e, `${SCOPE}/${core.package}`, "core");
  }
  return out;
}

export function checkContractsPeers(root, artifacts = []) {
  const graph = readGraph(root);
  const workspace = listMembers(root).map((m) => ({ manifest: m.manifest, where: `${m.rel}/package.json` }));
  const packed = artifacts.map((a) => ({ manifest: a.manifest, where: a.file }));
  return [...checkPeerRanges(workspace, graph), ...(packed.length ? checkPeerRanges(packed, graph) : [])];
}

export const contractsPeersCheck = { run: ({ root, artifacts }) => ({ findings: checkContractsPeers(root, artifacts) }) };
