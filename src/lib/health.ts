import { getDb } from "./db";
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";
import { getConnection } from "./connections";
import { createS3Client } from "./s3";
import type { HealthStatus } from "@/types";

export async function checkConnection(connectionId: string): Promise<HealthStatus> {
  const db = getDb();
  const conn = await getConnection(connectionId);
  if (!conn) {
    return { connectionId, status: "unknown" };
  }

  try {
    const client = createS3Client(conn);
    await client.send(new ListBucketsCommand({}));
    const status: HealthStatus = {
      connectionId,
      status: "healthy",
      checkedAt: new Date().toISOString(),
    };
    db.prepare(
      "INSERT INTO health_checks (connection_id, status, checked_at) VALUES (?, ?, ?)"
    ).run(connectionId, "healthy", status.checkedAt);
    return status;
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    const status: HealthStatus = {
      connectionId,
      status: "unhealthy",
      errorMessage,
      checkedAt: new Date().toISOString(),
    };
    db.prepare(
      "INSERT INTO health_checks (connection_id, status, error_message, checked_at) VALUES (?, ?, ?, ?)"
    ).run(connectionId, "unhealthy", errorMessage, status.checkedAt);
    return status;
  }
}

export function getLastHealthStatus(connectionId: string): HealthStatus {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT connection_id, status, error_message, checked_at FROM health_checks WHERE connection_id = ? ORDER BY checked_at DESC LIMIT 1"
    )
    .get(connectionId) as { connection_id: string; status: string; error_message: string | null; checked_at: string } | undefined;

  if (!row) return { connectionId, status: "unknown" };
  return {
    connectionId,
    status: row.status as "healthy" | "unhealthy",
    errorMessage: row.error_message || undefined,
    checkedAt: row.checked_at,
  };
}

export function getAllHealthStatuses(): Record<string, HealthStatus> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT h.connection_id, h.status, h.error_message, h.checked_at
       FROM health_checks h
       INNER JOIN (SELECT connection_id, MAX(checked_at) as max_at FROM health_checks GROUP BY connection_id) latest
       ON h.connection_id = latest.connection_id AND h.checked_at = latest.max_at`
    )
    .all() as { connection_id: string; status: string; error_message: string | null; checked_at: string }[];

  const result: Record<string, HealthStatus> = {};
  for (const row of rows) {
    result[row.connection_id] = {
      connectionId: row.connection_id,
      status: row.status as "healthy" | "unhealthy",
      errorMessage: row.error_message || undefined,
      checkedAt: row.checked_at,
    };
  }
  return result;
}
