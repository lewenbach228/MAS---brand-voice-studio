import { randomUUID } from "node:crypto";

export type EntityPrefix =
  | "run"
  | "step"
  | "prompt"
  | "src"
  | "suggestion"
  | "research"
  | "draft"
  | "eval"
  | "fact"
  | "memory";

export function createId(prefix: EntityPrefix): string {
  return `${prefix}_${randomUUID()}`;
}
