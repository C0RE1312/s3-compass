import { getDb } from "./db";
import type { S3Connection } from "@/types";

interface ConnectionRow {
  id: string;
  name: string;
  endpoint: string;
  region: string;
  access_key_id: string;
  secret_access_key: string;
  force_path_style: number;
  created_at: string;
  updated_at: string;
}

function rowToConnection(row: ConnectionRow): S3Connection {
  return {
    id: row.id,
    name: row.name,
    endpoint: row.endpoint,
    region: row.region,
    accessKeyId: row.access_key_id,
    secretAccessKey: row.secret_access_key,
    forcePathStyle: row.force_path_style === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function maskSecret(secret: string): string {
  if (secret.length <= 4) return "****";
  return "****" + secret.slice(-4);
}

export async function getConnections(): Promise<S3Connection[]> {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM connections ORDER BY created_at DESC").all() as ConnectionRow[];
  return rows.map(rowToConnection);
}

export async function getConnection(id: string): Promise<S3Connection | undefined> {
  const db = getDb();
  const row = db.prepare("SELECT * FROM connections WHERE id = ?").get(id) as ConnectionRow | undefined;
  return row ? rowToConnection(row) : undefined;
}

export async function createConnection(connection: S3Connection): Promise<S3Connection> {
  const db = getDb();
  db.prepare(`
    INSERT INTO connections (id, name, endpoint, region, access_key_id, secret_access_key, force_path_style, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    connection.id,
    connection.name,
    connection.endpoint,
    connection.region,
    connection.accessKeyId,
    connection.secretAccessKey,
    connection.forcePathStyle ? 1 : 0,
    connection.createdAt,
    connection.updatedAt
  );
  return connection;
}

export async function updateConnection(
  id: string,
  updates: Partial<Omit<S3Connection, "id">>
): Promise<S3Connection | null> {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM connections WHERE id = ?").get(id) as ConnectionRow | undefined;
  if (!existing) return null;

  const merged = rowToConnection(existing);
  if (updates.name !== undefined) merged.name = updates.name;
  if (updates.endpoint !== undefined) merged.endpoint = updates.endpoint;
  if (updates.region !== undefined) merged.region = updates.region;
  if (updates.accessKeyId !== undefined) merged.accessKeyId = updates.accessKeyId;
  if (updates.secretAccessKey !== undefined) merged.secretAccessKey = updates.secretAccessKey;
  if (updates.forcePathStyle !== undefined) merged.forcePathStyle = updates.forcePathStyle;
  if (updates.updatedAt !== undefined) merged.updatedAt = updates.updatedAt;

  db.prepare(`
    UPDATE connections SET name = ?, endpoint = ?, region = ?, access_key_id = ?, secret_access_key = ?, force_path_style = ?, updated_at = ?
    WHERE id = ?
  `).run(
    merged.name,
    merged.endpoint,
    merged.region,
    merged.accessKeyId,
    merged.secretAccessKey,
    merged.forcePathStyle ? 1 : 0,
    merged.updatedAt,
    id
  );

  return merged;
}

export async function deleteConnection(id: string): Promise<boolean> {
  const db = getDb();
  const result = db.prepare("DELETE FROM connections WHERE id = ?").run(id);
  return result.changes > 0;
}
