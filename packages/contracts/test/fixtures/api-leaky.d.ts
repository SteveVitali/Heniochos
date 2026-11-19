// A public declaration surface that breaks every AC7 rule, for the API report to catch (fixture).
import type { TSchema } from "typebox";
import type { Readable } from "node:stream";
import type { EventEmitter } from "node:events";
export declare function toolSchema(s: TSchema): void;
export declare function body(): Readable;
export interface Bus {
  readonly events: EventEmitter;
}
export declare function parse(): import("zod").ZodType;
export declare function run(): import("effect").Effect<number>;
export declare function decide(state: number): Promise<number>;
export declare function bytes(): ReadableStream<Uint8Array>;
