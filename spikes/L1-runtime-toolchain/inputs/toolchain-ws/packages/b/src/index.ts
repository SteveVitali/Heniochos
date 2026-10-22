// Depends on @ws/a through the workspace protocol.
import { append, project, type Event } from "@ws/a";
export function replay(kinds: string[]): Record<string, number> {
  let log: Event[] = [];
  for (const k of kinds) log = append(log, k);
  return project(log);
}
