import { getDb } from "./db";
import type { Favorite } from "@/types";

interface FavoriteRow {
  id: number;
  connection_id: string;
  bucket: string;
  prefix: string;
  label: string | null;
  created_at: string;
}

function rowToFavorite(row: FavoriteRow): Favorite {
  return {
    id: row.id,
    connectionId: row.connection_id,
    bucket: row.bucket,
    prefix: row.prefix,
    label: row.label || undefined,
    createdAt: row.created_at,
  };
}

export function getFavorites(): Favorite[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM favorites ORDER BY created_at DESC").all() as FavoriteRow[];
  return rows.map(rowToFavorite);
}

export function addFavorite(connectionId: string, bucket: string, prefix: string, label?: string): Favorite {
  const db = getDb();
  const result = db.prepare(
    "INSERT OR IGNORE INTO favorites (connection_id, bucket, prefix, label) VALUES (?, ?, ?, ?)"
  ).run(connectionId, bucket, prefix, label || null);

  const row = db.prepare("SELECT * FROM favorites WHERE id = ?").get(result.lastInsertRowid) as FavoriteRow;
  return rowToFavorite(row);
}

export function removeFavorite(id: number): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM favorites WHERE id = ?").run(id);
  return result.changes > 0;
}

export function isFavorited(connectionId: string, bucket: string, prefix: string): boolean {
  const db = getDb();
  const row = db.prepare(
    "SELECT id FROM favorites WHERE connection_id = ? AND bucket = ? AND prefix = ?"
  ).get(connectionId, bucket, prefix);
  return !!row;
}

export function getFavoriteId(connectionId: string, bucket: string, prefix: string): number | null {
  const db = getDb();
  const row = db.prepare(
    "SELECT id FROM favorites WHERE connection_id = ? AND bucket = ? AND prefix = ?"
  ).get(connectionId, bucket, prefix) as { id: number } | undefined;
  return row ? row.id : null;
}
