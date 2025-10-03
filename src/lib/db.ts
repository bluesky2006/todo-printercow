import Database from "better-sqlite3";
import path from "path";

let db: Database.Database | null = null;

export function getDb() {
  if (!db) {
    const dbPath = path.join(process.cwd(), "db.sqlite");
    db = new Database(dbPath);

    // Ensure base tasks table
    db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY,
        text TEXT,
        notes TEXT,
        done INTEGER DEFAULT 0,
        position INTEGER,
        google_id TEXT
      );
    `);

    // Ensure lists table
    db.exec(`
      CREATE TABLE IF NOT EXISTS lists (
        id TEXT PRIMARY KEY,        -- Google tasklist ID
        name TEXT,                  -- Google tasklist title
        imported_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- Auto-migrations ---
    const pragma = db.prepare(`PRAGMA table_info(tasks)`).all();
    const cols = pragma.map((c: any) => c.name);

    if (!cols.includes("list_id")) {
      db.exec(`ALTER TABLE tasks ADD COLUMN list_id TEXT;`);
    }
    if (!cols.includes("list_name")) {
      db.exec(`ALTER TABLE tasks ADD COLUMN list_name TEXT;`);
    }
  }
  return db;
}
