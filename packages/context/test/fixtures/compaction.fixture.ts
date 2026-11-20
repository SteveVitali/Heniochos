// The compaction cases' fixture data (T75): a 12,000-token window (the K2 spike's, K2 §5.4), the
// request's fixed tiers and output reserve, item sizes, and the histories the cases build, each
// letter one live item: `a` an assistant turn, `t` its tool result, `p` a principal's pin. Every
// value is synthetic; the property test's seed is fixed.
export const WINDOW_TOKENS = 12_000;
export const OUTPUT_TOKENS = 1_000;
export const FIXED_TOKENS = 500;
export const ITEM_TOKENS = 400;
export const LINEAGE = "lineage-1";
/** Crosses the default 0.8 trigger (8,800 tokens of 11,000 usable) with 23 items of 400 and 500 fixed. */
export const LONG = "atatattatatattatattatat";
/** The same, with a pin in the span the compaction covers. */
export const PINNED = "apatatattatatattatattat";
/** Below the default trigger. */
export const SHORT = "atatat";
/** The AC3 property test: its seed and the number of generated histories. */
export const SEED = 75;
export const HISTORIES = 200;
