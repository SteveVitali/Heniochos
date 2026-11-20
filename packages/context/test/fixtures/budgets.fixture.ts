// The budgets, views and notice fixtures (T67). Every value is synthetic and labelled test-only:
// the figures are made up so that each is distinctive in a byte scan, and no provider's or
// deployment's real ceiling, price or capability is read from memory or the web.
import type { BudgetVector } from "@heniochos/contracts/run";
import type { ChunkCounter } from "@heniochos/context";

/**
 * A labelled stand-in tokenizer: about three bytes a token, with a claimed error bound of 7 tokens.
 */
export const TOKENIZER: ChunkCounter = {
  method: "local_tokenizer",
  errorBound: 7,
  count: (bytes) => Math.ceil(bytes.length / 3),
};
/** The preview bound of the fixture `metadata_only` view; the outputs below run past it. */
export const PREVIEW_BYTES = 17;
/** Tool outputs whose bytes after the preview bound carry markers a byte scan looks for. */
export const OUTPUTS = [
  "pytest: 3 failed; see the log below. TAIL-MARKER-ONE and more lines",
  "the file reads: def add(a, b): return a - b  TAIL-MARKER-TWO",
] as const;
/**
 * An output whose 17th byte falls inside a two-byte character, so the preview cuts back to 16
 * bytes.
 */
export const MULTIBYTE = `ab${"é".repeat(20)} TAIL-MARKER-THREE`;
export const MARKERS = ["TAIL-MARKER-ONE", "TAIL-MARKER-TWO", "TAIL-MARKER-THREE"] as const;
export const PROMPT = "Summarise why the test fails, in two sentences.";

/**
 * The guard's figures at the fixture warning: consumed and remaining steps, and the cost so far.
 */
export const WARNING = { dimension: "steps", consumed: 3853, remaining: 964 } as const;
export const COST_WARNING = {
  dimension: "cost_usd",
  consumed: { coefficient: "731", scale: 4 },
  remaining: { coefficient: "269", scale: 4 },
} as const;
/**
 * The run's fixture ceilings and a held reservation: none of these may reach a non-volatile tier.
 */
export const CEILINGS: BudgetVector = { steps: 4817, input_tokens: 2_741_000 };
export const ENVELOPE_FIGURES = ["4817", "3853", "964", "2741", "2741000", "0.0731", "0.0269"];
