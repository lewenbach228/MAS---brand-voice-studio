import { openSqliteDatabase } from "./database.js";
import { runMigrations } from "./migrations.js";

const db = openSqliteDatabase();

try {
  runMigrations(db);
  console.info("Database migrations applied.");
} finally {
  db.close();
}
