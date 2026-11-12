/**
 * The TypeBox definitions of the convention shapes that are recorded or exchanged (U1 C2): the one
 * schema source of each, with its schema id. T3's pipeline emits each as a JSON Schema 2020-12
 * file and checks it for drift. They stay off the export map so that no TypeBox type reaches a
 * public signature (REQ-DX-124); the public TypeScript types are bound to these by a type-level
 * test until T3's pipeline derives them (ADR-012).
 */
import { Type } from "typebox";
import { identifierPatterns } from "./identifiers.js";

const Path = Type.Array(Type.Union([Type.String(), Type.Integer({ minimum: 0 })]));
const ErrorCode = Type.String({ pattern: identifierPatterns.errorCode });

export const RefusalSchema = Type.Object(
  { kind: Type.Literal("refused"), code: Type.String({ pattern: "^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$" }), reason: Type.String(), path: Type.Optional(Path) },
  { $id: "heniochos/refusal@1", additionalProperties: false },
);

export const IssueSchema = Type.Object({ code: Type.String(), path: Path, message: Type.String() }, { $id: "heniochos/issue@1", additionalProperties: false });

const ErrorFields = {
  name: Type.String(),
  code: ErrorCode,
  part: Type.String(),
  message: Type.String(),
  retryable: Type.Boolean(),
  refusal: Type.Optional(RefusalSchema),
  rule: Type.Optional(Type.String()),
};

/** The JSON form of a `HeniochosError`; a nested cause is another error's form, or a foreign cause's type name. */
export const ErrorJsonSchema = Type.Object(
  { ...ErrorFields, cause: Type.Optional(Type.Union([Type.Object(ErrorFields), Type.Object({ name: Type.String() }, { additionalProperties: false })])) },
  { $id: "heniochos/error@1" },
);

export const DiagnosticSchema = Type.Object(
  { code: ErrorCode, part: Type.String(), level: Type.Union([Type.Literal("debug"), Type.Literal("info"), Type.Literal("warn"), Type.Literal("error")]), message: Type.String() },
  { $id: "heniochos/diagnostic@1", additionalProperties: false },
);

/** Every schema source in this package, for T3's pipeline. */
export const schemaSources = [RefusalSchema, IssueSchema, ErrorJsonSchema, DiagnosticSchema] as const;
