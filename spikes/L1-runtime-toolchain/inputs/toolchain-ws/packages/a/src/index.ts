// Toy ledger helpers for the L1 toolchain trial.
export interface Event {
  seq: number;
  kind: string;
}
export function append(log: Event[], kind: string): Event[] {
  return [...log, { seq: log.length + 1, kind }];
}
export function project(log: Event[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of log) out[e.kind] = (out[e.kind] ?? 0) + 1;
  return out;
}
