import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "s3compass.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  // Ensure data directory exists
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS connections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      region TEXT NOT NULL,
      access_key_id TEXT NOT NULL,
      secret_access_key TEXT NOT NULL,
      force_path_style INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      connection_id TEXT NOT NULL,
      bucket TEXT NOT NULL,
      prefix TEXT NOT NULL DEFAULT '',
      label TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (connection_id) REFERENCES connections(id) ON DELETE CASCADE,
      UNIQUE(connection_id, bucket, prefix)
    );

    CREATE TABLE IF NOT EXISTS recent_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      connection_id TEXT NOT NULL,
      bucket TEXT NOT NULL,
      object_key TEXT NOT NULL,
      object_name TEXT NOT NULL,
      action TEXT NOT NULL,
      accessed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (connection_id) REFERENCES connections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS analytics_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      connection_id TEXT NOT NULL,
      bucket TEXT NOT NULL,
      total_size INTEGER NOT NULL,
      object_count INTEGER NOT NULL,
      snapshot_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (connection_id) REFERENCES connections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS health_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      connection_id TEXT NOT NULL,
      status TEXT NOT NULL,
      error_message TEXT,
      checked_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (connection_id) REFERENCES connections(id) ON DELETE CASCADE
    );
  `);

  // Auto-migrate from JSON if connections table is empty
  migrateFromJson(db);

  return db;
}

function migrateFromJson(database: Database.Database) {
  const count = database.prepare("SELECT COUNT(*) as c FROM connections").get() as { c: number };
  if (count.c > 0) return;

  const jsonPath = path.join(process.cwd(), "data", "connections.json");
  if (!fs.existsSync(jsonPath)) return;

  try {
    const raw = fs.readFileSync(jsonPath, "utf-8");
    const data = JSON.parse(raw);
    const connections = data.connections || [];

    if (connections.length === 0) return;

    const insert = database.prepare(`
      INSERT OR IGNORE INTO connections (id, name, endpoint, region, access_key_id, secret_access_key, force_path_style, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tx = database.transaction(() => {
      for (const c of connections) {
        insert.run(
          c.id,
          c.name,
          c.endpoint,
          c.region,
          c.accessKeyId,
          c.secretAccessKey,
          c.forcePathStyle ? 1 : 0,
          c.createdAt,
          c.updatedAt
        );
      }
    });

    tx();

    // Rename the JSON file so we don't migrate again
    fs.renameSync(jsonPath, jsonPath + ".bak");
    console.log(`Migrated ${connections.length} connections from JSON to SQLite`);
  } catch (err) {
    console.error("Failed to migrate from JSON:", err);
  }
}
