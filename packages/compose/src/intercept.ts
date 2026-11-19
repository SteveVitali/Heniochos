/**
 * Call interception at the public boundary (ADR-121, ADR-123): a function, or each method an object
 * exposes, is replaced by one that hands every call to `on`. Objects are fronted by a proxy over an
 * empty target, so a frozen filler or seam is wrapped without breaking a proxy invariant; other
 * values pass through unchanged. The assembly guards component calls with it, and the census
 * counts seam calls with it.
 */
export type OnCall = (
  method: string,
  fn: (...args: unknown[]) => unknown,
  self: unknown,
  args: unknown[],
) => unknown;

export const isThenable = (v: unknown): v is PromiseLike<unknown> =>
  (typeof v === "object" || typeof v === "function") &&
  v !== null &&
  typeof (v as { then?: unknown }).then === "function";

export function intercept<T>(value: T, on: OnCall): T {
  if (typeof value === "function") {
    const fn = value as unknown as (...args: unknown[]) => unknown;
    return function (this: unknown, ...args: unknown[]) {
      return on("call", fn, this, args);
    } as unknown as T;
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  const target = value as object;
  return new Proxy(Object.create(null) as object, {
    get(_t, p) {
      const v: unknown = Reflect.get(target, p, target);
      return typeof v === "function" && typeof p === "string"
        ? (...args: unknown[]) => on(p, v as (...a: unknown[]) => unknown, target, args)
        : v;
    },
    has: (_t, p) => p in target,
    ownKeys: () => Reflect.ownKeys(target),
    getOwnPropertyDescriptor(_t, p) {
      const d = Reflect.getOwnPropertyDescriptor(target, p);
      return d === undefined ? undefined : { ...d, configurable: true };
    },
  }) as T;
}
