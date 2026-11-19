/**
 * Declared ordering (REQ-KRN-203, REQ-POS-500; ADR-109; K7 §3.3 and §3.6, P5 F1). Components state
 * their own constraints; the compiler sorts, never a factory. A chain runs outermost first: an
 * `outermost` component precedes every other, an `innermost` one follows every other, `wraps` puts
 * a component outside each named kind and `wrappedBy` inside it. Creation order puts each component
 * after every kind it `requires`. Both sorts are topological and stable: among the components ready
 * at a step, the earliest in document order goes first, so document order only breaks ties. A cycle
 * leaves its members unsorted, and they are reported.
 */
import type { ComponentDeclaration } from "@heniochos/contracts/compose";

export type Edge = readonly [before: number, after: number];

/** Whether `from` reaches `to` along `out`, inside `within`. */
function reaches(
  from: number,
  to: number,
  out: readonly (readonly number[])[],
  within: ReadonlySet<number>,
): boolean {
  const seen = new Set<number>();
  const stack = [...(out[from] ?? [])];
  while (stack.length > 0) {
    const i = stack.pop() as number;
    if (i === to) {
      return true;
    }
    if (seen.has(i) || !within.has(i)) {
      continue;
    }
    seen.add(i);
    stack.push(...(out[i] ?? []));
  }
  return false;
}

/** Kahn's sort of nodes `0..n-1` under `edges`, taking the lowest-numbered ready node each step; `cyclic` holds the nodes on a cycle. */
export function stableTopoSort(
  n: number,
  edges: readonly Edge[],
): { readonly order: readonly number[]; readonly cyclic: readonly number[] } {
  const out: number[][] = Array.from({ length: n }, () => []);
  const indegree = new Array<number>(n).fill(0);
  for (const [a, b] of edges) {
    if (a === b) {
      continue;
    }
    (out[a] as number[]).push(b);
    indegree[b] = (indegree[b] as number) + 1;
  }
  const ready = new Set<number>(indegree.flatMap((d, i) => (d === 0 ? [i] : [])));
  const order: number[] = [];
  while (ready.size > 0) {
    const i = Math.min(...ready);
    ready.delete(i);
    order.push(i);
    for (const j of out[i] as number[]) {
      if ((indegree[j] = (indegree[j] as number) - 1) === 0) {
        ready.add(j);
      }
    }
  }
  const left = new Set(Array.from({ length: n }, (_, i) => i).filter((i) => !order.includes(i)));
  return { order, cyclic: [...left].filter((i) => reaches(i, i, out, left)) };
}

const TIER = { outermost: 0, innermost: 2 } as const;
const tier = (d: ComponentDeclaration): number =>
  d.ordering?.position === undefined ? 1 : TIER[d.ordering.position];

/** The chain edges among `members` (in document order): position tiers, then `wraps` and `wrappedBy` against the kinds present. */
export function chainEdges(members: readonly ComponentDeclaration[]): Edge[] {
  const edges: Edge[] = [];
  members.forEach((a, i) =>
    members.forEach((b, j) => {
      if (i === j) {
        return;
      }
      if (tier(a) < tier(b)) {
        edges.push([i, j]);
      }
      if (a.ordering?.wraps?.includes(b.kind)) {
        edges.push([i, j]);
      }
      if (a.ordering?.wrappedBy?.includes(b.kind)) {
        edges.push([j, i]);
      }
    }),
  );
  return edges;
}

/** The creation edges among `members` (in plan order): each required kind's components before the component requiring it. */
export function creationEdges(members: readonly ComponentDeclaration[]): Edge[] {
  const edges: Edge[] = [];
  members.forEach((a, i) =>
    members.forEach(
      (b, j) => i !== j && a.ordering?.requires?.includes(b.kind) && edges.push([j, i]),
    ),
  );
  return edges;
}
