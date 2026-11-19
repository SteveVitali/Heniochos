/**
 * Effect classes per tool and per call (REQ-KRN-401, -402, REQ-SCOPE-322; SD-032, SD-135; ADR-201; K3
 * §3.4). The caution order is T9's `EFFECT_CLASSES`, read here and never restated: `effects`' `classRank`
 * reads the same list, and testkit's `EFFECT_CLASS_VECTORS` hold the two equal. A per-call classifier
 * may only lower a call's class within the declared class; a throwing classifier, an unknown class or a
 * higher one yields the declared class with a warning. A consumer reads an unknown class as `irreversible`.
 */
import type { JsonObject } from "@heniochos/contracts";
import { EFFECT_CLASSES, type EffectClass } from "@heniochos/contracts/run";
import type { RegisteredTool, ToolRegistry } from "./definition.js";

/** The class vocabulary every effect intent records its class under (`EffectDelivery.classVocabulary`). */
export const EFFECT_CLASS_VOCABULARY = "heniochos/effect-class@1";
const known = (c: unknown): c is EffectClass => (EFFECT_CLASSES as readonly unknown[]).includes(c);
/** A consumer's reading of a recorded class: an unregistered value is `irreversible` (REQ-KRN-401, REQ-SCOPE-322). */
export const consumerClass = (c: unknown): EffectClass => (known(c) ? c : "irreversible");
/** A class's place in caution order, `pure` lowest; an unregistered value ranks as `irreversible`. */
export const cautionRank = (c: unknown): number => EFFECT_CLASSES.indexOf(consumerClass(c));

/** Why a classifier's answer was not taken. */
export type ClassifierWarning =
  "classifier_threw" | "classifier_unknown_class" | "classifier_above_ceiling";
/** One call's class: the vocabulary it is recorded under, the class taken, the declared ceiling, and why a classifier's answer was set aside. */
export interface CallClass {
  readonly classVocabulary: typeof EFFECT_CLASS_VOCABULARY;
  readonly class: EffectClass;
  readonly declared: EffectClass;
  readonly warning?: { readonly code: ClassifierWarning; readonly detail?: JsonObject };
}

/** The lower-only clamp: `returned` when it is a registered class at or below `declared` in caution order, otherwise `declared`. */
export function clampClass(
  declared: EffectClass,
  returned: unknown,
): Pick<CallClass, "class" | "warning"> {
  if (!known(returned)) {
    return { class: declared, warning: { code: "classifier_unknown_class" } };
  }
  if (cautionRank(returned) > cautionRank(declared)) {
    return {
      class: declared,
      warning: { code: "classifier_above_ceiling", detail: { returned, declared } },
    };
  }
  return { class: returned };
}

/**
 * The class one call is recorded under. A foreign tool with no admitted mapping is `irreversible`
 * whatever it claims, and runs no classifier (REQ-KRN-402, REQ-SCOPE-322). Arguments are the validated ones.
 */
export function classifyCall(tool: RegisteredTool, args: JsonObject): CallClass {
  const declared = tool.effect.class;
  const base = { classVocabulary: EFFECT_CLASS_VOCABULARY, declared } as const;
  const classify = tool.foreign ? undefined : tool.definition.effect?.classify;
  if (classify === undefined) {
    return { ...base, class: declared };
  }
  try {
    return { ...base, ...clampClass(declared, classify(args)) };
  } catch {
    return { ...base, class: declared, warning: { code: "classifier_threw" } };
  }
}

/**
 * The tools whose declared class is at or below `ceiling`, as a toolset: the mechanism REQ-POS-1306's
 * minimal C0 read-only and plan mode filters the tool set with (A-11; T64). A classifier never adds a
 * tool, since a call is never above its declared class.
 */
export function effectClassToolset(
  registry: ToolRegistry,
  ceiling: EffectClass,
): readonly string[] {
  return registry.tools
    .filter((t) => cautionRank(t.effect.class) <= cautionRank(ceiling))
    .map((t) => t.definition.id);
}
