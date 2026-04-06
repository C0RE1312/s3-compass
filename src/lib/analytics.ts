import {
  S3Client,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getDb } from "./db";
import { getConnection } from "./connections";
import { createS3Client } from "./s3";
import { getContentTypeCategory } from "./format";
import type { BucketAnalytics, AnalyticsScanProgress, AnalyticsSnapshot } from "@/types";

// In-memory scan state
const scans = new Map<string, { progress: AnalyticsScanProgress; results?: BucketAnalytics }>();

function scanKey(connectionId: string, bucket: string) {
  return `${connectionId}:${bucket}`;
}

export function getScanProgress(connectionId: string, bucket: string): AnalyticsScanProgress {
  const scan = scans.get(scanKey(connectionId, bucket));
  return scan?.progress || { status: "idle", scannedObjects: 0, totalSize: 0 };
}

export function getScanResults(connectionId: string, bucket: string): BucketAnalytics | null {
  return scans.get(scanKey(connectionId, bucket))?.results || null;
}

export async function startScan(connectionId: string, bucket: string): Promise<void> {
  const key = scanKey(connectionId, bucket);
  const existing = scans.get(key);
  if (existing?.progress.status === "scanning") return; // already running

  const conn = await getConnection(connectionId);
  if (!conn) throw new Error("Connection not found");

  const client = createS3Client(conn);
  const progress: AnalyticsScanProgress = { status: "scanning", scannedObjects: 0, totalSize: 0 };
  scans.set(key, { progress });

  // Run scan in background
  (async () => {
    try {
      const typeMap = new Map<string, { count: number; size: number }>();
      const largestFiles: { key: string; name: string; size: number; lastModified?: string }[] = [];
      let continuationToken: string | undefined;

      do {
        const result = await client.send(
          new ListObjectsV2Command({
            Bucket: bucket,
            ContinuationToken: continuationToken,
            MaxKeys: 1000,
          })
        );

        for (const obj of result.Contents || []) {
          const size = obj.Size || 0;
          progress.scannedObjects++;
          progress.totalSize += size;

          const name = obj.Key?.split("/").pop() || obj.Key || "";
          const category = getContentTypeCategory(name);
          const existing = typeMap.get(category) || { count: 0, size: 0 };
          existing.count++;
          existing.size += size;
          typeMap.set(category, existing);

          // Track top 10 largest
          if (largestFiles.length < 10 || size > (largestFiles[largestFiles.length - 1]?.size || 0)) {
            largestFiles.push({
              key: obj.Key!,
              name,
              size,
              lastModified: obj.LastModified?.toISOString(),
            });
            largestFiles.sort((a, b) => b.size - a.size);
            if (largestFiles.length > 10) largestFiles.pop();
          }
        }

        continuationToken = result.NextContinuationToken;
      } while (continuationToken);

      const typeBreakdown = Array.from(typeMap.entries()).map(([category, data]) => ({
        category,
        count: data.count,
        size: data.size,
      })).sort((a, b) => b.size - a.size);

      const results: BucketAnalytics = {
        totalSize: progress.totalSize,
        objectCount: progress.scannedObjects,
        typeBreakdown,
        largestFiles,
      };

      progress.status = "complete";
      scans.set(key, { progress, results });

      // Save snapshot to SQLite
      const db = getDb();
      db.prepare(
        "INSERT INTO analytics_snapshots (connection_id, bucket, total_size, object_count) VALUES (?, ?, ?, ?)"
      ).run(connectionId, bucket, progress.totalSize, progress.scannedObjects);
    } catch (err: unknown) {
      progress.status = "error";
      progress.error = err instanceof Error ? err.message : "Scan failed";
      scans.set(key, { progress });
    }
  })();
}

export function getAnalyticsHistory(connectionId: string, bucket: string, limit: number = 30): AnalyticsSnapshot[] {
  const db = getDb();
  const rows = db.prepare(
    "SELECT * FROM analytics_snapshots WHERE connection_id = ? AND bucket = ? ORDER BY snapshot_at DESC LIMIT ?"
  ).all(connectionId, bucket, limit) as {
    id: number; connection_id: string; bucket: string;
    total_size: number; object_count: number; snapshot_at: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    connectionId: r.connection_id,
    bucket: r.bucket,
    totalSize: r.total_size,
    objectCount: r.object_count,
    snapshotAt: r.snapshot_at,
  }));
}
