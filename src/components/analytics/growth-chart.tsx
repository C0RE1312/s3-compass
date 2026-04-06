"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFileSize } from "@/lib/format";
import type { AnalyticsSnapshot } from "@/types";

export function GrowthChart({ snapshots }: { snapshots: AnalyticsSnapshot[] }) {
  if (snapshots.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Growth Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Run the analytics scan multiple times to see growth trends over time.
          </p>
        </CardContent>
      </Card>
    );
  }

  const sorted = [...snapshots].reverse(); // oldest first
  const maxSize = Math.max(...sorted.map((s) => s.totalSize), 1);
  const chartHeight = 120;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Growth Trend</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-1" style={{ height: chartHeight }}>
          {sorted.map((snapshot, i) => {
            const height = (snapshot.totalSize / maxSize) * chartHeight;
            return (
              <div
                key={snapshot.id}
                className="group relative flex-1 min-w-2"
                title={`${formatFileSize(snapshot.totalSize)} - ${new Date(snapshot.snapshotAt).toLocaleDateString()}`}
              >
                <div
                  className="w-full rounded-t bg-primary/60 hover:bg-primary transition-colors"
                  style={{ height: Math.max(height, 2) }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>{new Date(sorted[0].snapshotAt).toLocaleDateString()}</span>
          <span>{new Date(sorted[sorted.length - 1].snapshotAt).toLocaleDateString()}</span>
        </div>
      </CardContent>
    </Card>
  );
}
