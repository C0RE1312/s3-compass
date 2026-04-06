import { getDb } from "./db";
import type { RecentFile } from "@/types";

interface RecentRow {
  id: number;
  connection_id: string;
  bucket: string;
  object_key: string;
  object_name: string;
  action: string;
  accessed_at: string;
}

function rowToRecent(row: RecentRow): RecentFile {
  return {
    id: row.id,
    connectionId: row.connection_id,
    bucket: row.bucket,
    objectKey: row.object_key,
    objectName: row.object_name,
    action: row.action as "preview" | "download",
    accessedAt: row.accessed_at,
  };
}

export function addRecentFile(
  connectionId: string,
  bucket: string,
  objectKey: string,
  objectName: string,
  action: "preview" | "download"
): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO recent_files (connection_id, bucket, object_key, object_name, action) VALUES (?, ?, ?, ?, ?)"
  ).run(connectionId, bucket, objectKey, objectName, action);

  // Keep only the 50 most recent
  db.prepare(
    "DELETE FROM recent_files WHERE id NOT IN (SELECT id FROM recent_files ORDER BY accessed_at DESC LIMIT 50)"
  ).run();
}

export function getRecentFiles(limit: number = 20): RecentFile[] {
  const db = getDb();
  const rows = db.prepare(
    "SELECT * FROM recent_files ORDER BY accessed_at DESC LIMIT ?"
  ).all(limit) as RecentRow[];
  return rows.map(rowToRecent);
}
