# ADR-068: The instruction-manifest and skills-index item types

- **Status:** Accepted
- **Date:** 2026-11-13
- **Ticket:** T12
- **Requirement ids:** none indexed (SD-134; gap MAP-HAR SD-10)
- **Spec:** §4.1; K5 §3.2 and §4.3

## Context

`compose` (T22, T26), `instructions` (T53, T81) and the context assembler (T66) meet over one item type for the bound instruction list and one for the skills index. Neither part may import the other.

## Decision

- **`InstructionItem`** (`heniochos/instruction-item@1`) is K5's `InstructionSource`: an id, an immutable version, the path, root and scope, the source profile, the content and its byte count, `required`, the precedence triple and the truncation state. Paths, scope patterns and text are captured content (`ContentRef`), never plaintext metadata.
- **`SkillIndexItem`** (`heniochos/skill-index-item@1`) is K5's `SkillVersion`: a qualified id (namespace and name), the immutable tree, the Agent Skills format pin, the validation profile, the files reference, its name and description, metadata, the tools it requests, an executable summary, its origin, scope and validity. It carries no grant: a requested tool is a request.
- **Names.** These names avoid a bare "manifest" (the glossary lint), and avoid `InstructionSource`, which reads as the `instructions/source@1` slot's filler.

## Consequences

T53 builds the bound list and T81 the skills index over these items. T66 renders them.

## Alternatives considered

K5's names: see the naming rule above.

## Revisit trigger

C1's memory hierarchy needs another item kind, or K5's skills index gains a field the run binds.
