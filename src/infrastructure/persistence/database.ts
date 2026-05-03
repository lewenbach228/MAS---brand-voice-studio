import DatabaseConstructor, { type Database } from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type SqliteDatabase = Database;

export function openSqliteDatabase(path = process.env.DATABASE_URL ?? "data/dev.db"): SqliteDatabase {
  const normalizedPath = path.startsWith("file:") ? path.slice("file:".length) : path;
  mkdirSync(dirname(normalizedPath), { recursive: true });

  return new DatabaseConstructor(normalizedPath);
}
