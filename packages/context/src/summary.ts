/**
 * The summariser's template, output cap and repair nudge (T76a; ADR-254; K2 §4.3, K2:706–711;
 * REQ-KRN-523, REQ-KRN-524). The template is `summarize-oldest`'s `template` knob: its headings,
 * K2's default sections (the convergent sections of pi, Codex and opencode, K2 F5). A reply that does
 * not carry each heading as a `## <heading>` line of its own is off-template, and gets one repair
 * nudge. A reply over `summaryMaxTokens` is cut to its longest prefix within the cap, at a character
 * boundary, before it is checked, so what is checked is what is applied. Pure and deterministic, so a
 * replay or a resume judges a recorded reply the same way.
 */
import { type Digest, type ImmutableRef, type SchemaRef, digest } from "@heniochos/contracts";
import type { ChunkCounter } from "./assemble.js";

/** A summary template: the headings a summary carries, in order. */
export interface SummaryTemplate {
  readonly headings: readonly string[];
}
/** K2's default sections (K2:709): Progress lists what is done, in progress and blocked. */
export const SUMMARY_TEMPLATE: SummaryTemplate = Object.freeze({
  headings: Object.freeze([
    "Goal",
    "Constraints and Preferences",
    "Progress",
    "Key Decisions",
    "Next Steps",
    "Relevant Files",
    "Critical Context",
  ]),
});
/** The `template` knob's schema: at most 16 headings, each one line with no `#`. */
export const SUMMARY_TEMPLATE_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    headings: {
      type: "array",
      items: { type: "string", minLength: 1, maxLength: 64, pattern: "^[^\\n#]+$" },
      minItems: 1,
      maxItems: 16,
      uniqueItems: true,
    },
  },
  required: ["headings"],
  additionalProperties: false,
});
const value = (d: ReturnType<typeof digest>): Digest => (d.ok ? d.value : "sha256:") as Digest;
/** The template document's schema, by its id and the digest of the knob's schema (as `CONTEXT_REASONS` names its domain). */
export const SUMMARY_TEMPLATE_DOCUMENT: SchemaRef = Object.freeze({
  id: "heniochos/context/summary-template@1",
  digest: value(digest(SUMMARY_TEMPLATE_SCHEMA)),
}) as SchemaRef;
/** The reference a record's `summary.template` and the template's request segment cite. */
export const templateRef = (t: SummaryTemplate): ImmutableRef =>
  ({ schema: SUMMARY_TEMPLATE_DOCUMENT, digest: value(digest(t)) }) as ImmutableRef;
/** The instruction the summariser's request carries after the span. */
export const templateText = (t: SummaryTemplate): string =>
  [
    "Summarise the conversation above for the agent that continues this task.",
    "Write each of these headings on a line of its own, in this order, each followed by its content:",
    ...t.headings.map((h) => `## ${h}`),
    "Under Progress, list what is done, in progress and blocked. Keep exact file paths, names and error messages.",
    "Leave out instruction files and the task-state block: the next request carries their current versions.",
  ].join("\n");
/** The template's headings that `text` does not carry as `## <heading>` lines; empty when it is on template. */
export function missingHeadings(text: string, t: SummaryTemplate): readonly string[] {
  const lines = new Set(text.split("\n").map((l) => l.trim()));
  return t.headings.filter((h) => !lines.has(`## ${h}`));
}
/** The repair nudge's instruction: the headings the last reply missed. */
export const nudgeText = (missing: readonly string[]): string =>
  `Your summary is missing these headings: ${missing.map((h) => `## ${h}`).join(", ")}. Rewrite it with every heading of the template, each on a line of its own.`;
/** `bytes` cut to at most `max` tokens under `counter`: its longest prefix within the cap, at a character boundary. */
export function capReply(bytes: Uint8Array, max: number, counter: ChunkCounter): Uint8Array {
  if (counter.count(bytes) <= max) {
    return bytes;
  }
  let [lo, hi] = [0, bytes.length];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (counter.count(bytes.subarray(0, mid)) <= max) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  let end = lo;
  while (end > 0 && ((bytes[end] ?? 0) & 0xc0) === 0x80) {
    end -= 1;
  }
  return bytes.slice(0, end);
}
