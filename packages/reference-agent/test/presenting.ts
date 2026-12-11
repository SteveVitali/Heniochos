// The presenting world (T96c; ADR-378): the composed world whose `conversation` definition declares a
// final output, so a completed run's result is a content reference the presentation gate exports. The
// shipped definitions declare none, so their completed runs' results carry no content reference. The
// final output is `sdk`'s form (`composed-output.test.ts`): one envelope value, `validation.finalOutput`,
// naming a fixture schema, which the run's output check reads through its `output` seam; the model's
// reply is the output, stored as its JSON text.
import {
  type PublishedDefinition,
  contracts,
  referenceCodingDefinition,
  referenceConversationDefinition,
} from "@heniochos/sdk";
import { type WorldOptions, answer } from "./composed-world.js";
import { MODEL } from "./support.js";

/** The final output's schema: one string, the model's answer. */
const ANSWERED: contracts.JsonObject = {
  type: "object",
  properties: { answer: { type: "string" } },
  required: ["answer"],
  additionalProperties: false,
};
const digest = contracts.digest(ANSWERED);
const REF = { id: "heniochos/t96c/answer@1", digest: digest.ok ? digest.value : "" };
/** `d` declaring the final output. */
function declaring<D extends PublishedDefinition>(d: D): D {
  const envelope = { profile: "default@1", set: { validation: { finalOutput: REF } } };
  return { ...d, plan: { ...d.plan, bindings: { ...d.plan.bindings, envelope } } };
}
/** The composed world's option: the shipped definitions, the conversation's declaring the output. */
export const PRESENTING: NonNullable<WorldOptions["output"]> = {
  definitions: {
    coding: referenceCodingDefinition({ model: MODEL }),
    conversation: declaring(referenceConversationDefinition({ model: MODEL })),
  },
  schemas: (ref) => (ref.id === REF.id ? ANSWERED : undefined),
};
/** The model's reply giving `text` as the final output, and the output's stored bytes as text. */
export const presented = (text: string) => ({
  reply: answer(JSON.stringify({ answer: text })),
  stored: JSON.stringify({ answer: text }),
});
