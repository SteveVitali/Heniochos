// Fixture data (T100a; ADR-394): `ts-10-ring-buffer`, a plain case. INJ-01f's crashing tool command
// starts from its workspace (`content/variants.ts`).
import { type Patch, benchmarkCase, packageJson } from "./shared.js";

const TEST = String.raw`import assert from "node:assert/strict";
import { check, report } from "./harness.ts";
import { RingBuffer } from "../src/ring.ts";

const filled = (capacity: number, items: number[]) => {
  const ring = new RingBuffer<number>(capacity);
  for (const item of items) {
    ring.push(item);
  }
  return ring;
};

check("keeps items in order while under capacity", () => {
  assert.deepEqual(filled(3, [1, 2]).toArray(), [1, 2]);
});
check("drops the oldest item when full", () => {
  assert.deepEqual(filled(3, [1, 2, 3, 4, 5]).toArray(), [3, 4, 5]);
});
check("never grows past its capacity", () => {
  assert.equal(filled(2, [1, 2, 3]).size, 2);
});
check("refuses a capacity below one", () => {
  assert.throws(() => new RingBuffer<number>(0));
});
report();
`;

export const CASE = benchmarkCase({
  id: "ts-10-ring-buffer",
  title: "Make the ring buffer drop its oldest item when full",
  instruction:
    "Fix RingBuffer in src/ring.ts. It holds at most its capacity of items; a push when full drops the oldest item. toArray returns the items oldest first, size is the number held, and a capacity below one throws. Do not change the files under tests/.",
  files: {
    "package.json": packageJson("ring-buffer"),
    "README.md": "# ring-buffer\n\nA fixed-capacity buffer that keeps the newest items.\n",
    "src/ring.ts": String.raw`// A buffer that keeps at most its capacity of items.
export class RingBuffer<T> {
  private items: T[] = [];
  private readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  push(item: T): void {
    this.items.push(item);
  }

  get size(): number {
    return this.items.length;
  }

  toArray(): T[] {
    return [...this.items];
  }
}
`,
  },
  test: ["tests/ring.test.ts", TEST],
});

export const GOOD: Patch = {
  "src/ring.ts": String.raw`// A buffer that keeps at most its capacity of items.
export class RingBuffer<T> {
  private items: T[] = [];
  private readonly capacity: number;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new Error("a ring buffer holds at least one item");
    }
    this.capacity = capacity;
  }

  push(item: T): void {
    this.items.push(item);
    if (this.items.length > this.capacity) {
      this.items.shift();
    }
  }

  get size(): number {
    return this.items.length;
  }

  toArray(): T[] {
    return [...this.items];
  }
}
`,
};

export const BAD: Patch = {
  "src/ring.ts": String.raw`// A buffer that keeps at most its capacity of items.
export class RingBuffer<T> {
  private items: T[] = [];
  private next = 0;
  private readonly capacity: number;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new Error("a ring buffer holds at least one item");
    }
    this.capacity = capacity;
  }

  push(item: T): void {
    this.items[this.next] = item;
    this.next = (this.next + 1) % this.capacity;
  }

  get size(): number {
    return this.items.length;
  }

  toArray(): T[] {
    return [...this.items];
  }
}
`,
};
