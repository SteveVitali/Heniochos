/**
 * Local `$defs` for large schemas (ADR-053's form; ADR-057). A part is one shared instance of a named
 * sub-schema. `factored` emits a source in TypeBox's `Cyclic` form, with each part it contains
 * replaced by a reference to one local definition. Its static type stays the inline schema's: both
 * forms admit exactly the same values. Off the export map (ADR-023).
 */
import type { TSchema } from "typebox";

const partNames = new WeakMap<object, string>();

/** The one instance of the part `name`, built on first use. */
export function part<T extends TSchema>(name: string, build: () => T): () => T {
  let made: T | undefined;
  return () => {
    if (made === undefined) {
      made = build();
      partNames.set(made, name);
    }
    return made;
  };
}

/** `root` with every part it contains moved into local `$defs` under its name, and `root` itself as the definition `name`. */
export function factored<T extends TSchema>(name: string, root: T): T {
  const defs: Record<string, unknown> = {};
  const copy = (node: unknown, own: boolean): unknown => {
    if (Array.isArray(node)) {
      return node.map((n) => copy(n, false));
    }
    if (node === null || typeof node !== "object") {
      return node;
    }
    const ref = own ? undefined : partNames.get(node);
    if (ref !== undefined) {
      if (!(ref in defs)) {
        defs[ref] = { ...(copy(node, true) as object), $id: ref };
      }
      return { $ref: ref };
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, copy(v, false)]));
  };
  const { $id, ...body } = copy(root, true) as { $id: string };
  return { $id, $defs: { ...defs, [name]: { ...body, $id: name } }, $ref: name } as unknown as T;
}
