/**
 * The normative glossary as data (SD-030; ADR-038; REQ-ARCH-109, REQ-POS-521). Its terms and its
 * banned, qualified and rejected forms are generated from spec D.1 and A3 §7.2 and §7.4. The mode
 * distinction is P5 F30's (P5:470, P5:724): a model-facing mode changes instructions only, and only
 * an authority profile permits, denies or restricts an effect, so normative text never presents a
 * prompt mode as a permission mode. The build's glossary lint reads this data.
 */
import { glossaryForms, glossaryTerms } from "./generated/glossary.js";

export interface GlossaryMode {
  readonly term: string;
  readonly definition: string;
  /** The spellings that name this kind of mode. */
  readonly forms: readonly string[];
}

export const glossaryModes: {
  readonly modelFacing: GlossaryMode;
  readonly authority: GlossaryMode;
  readonly sources: readonly string[];
} = Object.freeze({
  modelFacing: Object.freeze({
    term: "model-facing mode",
    definition:
      "A named set of instructions given to the model, such as plan or execute. It changes prompt text only: it permits, denies and restricts no effect, and grants no capability.",
    forms: Object.freeze([
      "model-facing mode",
      "prompt mode",
      "instruction mode",
      "instructions mode",
    ]),
  }),
  authority: Object.freeze({
    term: "authority profile",
    definition:
      "A named policy that `authority` evaluates and enforces on a run's proposed effects. It is the only kind of mode that permits, denies or restricts an effect.",
    forms: Object.freeze(["authority profile", "permission mode", "authority mode"]),
  }),
  sources: Object.freeze([
    "docs/research/P5_batteries_harness_libraries.md:470",
    "docs/research/P5_batteries_harness_libraries.md:724",
  ]),
});

export const glossary = Object.freeze({
  terms: glossaryTerms,
  forms: glossaryForms,
  modes: glossaryModes,
});
