"use client";

import { use } from "react";
import { useConnection } from "@/hooks/use-connections";
import { useAnalytics } from "@/hooks/use-analytics";
import { BreadcrumbNav } from "@/components/browser/breadcrumb-nav";
import { AnalyticsOverview } from "@/components/analytics/analytics-overview";
import { TypeBreakdown } from "@/components/analytics/type-breakdown";
import { LargestFiles } from "@/components/analytics/largest-files";
import { GrowthChart } from "@/components/analytics/growth-chart";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BarChart3, Loader2, RefreshCw } from "lucide-react";
import { formatFileSize } from "@/lib/format";

export default function AnalyticsPage({
  params,
}: {
  params: Promise<{ connectionId: string; bucket: string }>;
}) {
  const { connectionId, bucket } = use(params);
  const { connection } = useConnection(connectionId);
  const { progress, results, history, scanning, startScan } = useAnalytics(
    connectionId,
    bucket
  );

  return (
    <div className="p-6 space-y-6">
      <BreadcrumbNav
        connectionName={connection?.name || "Loading..."}
        connectionId={connectionId}
        bucket={bucket}
        prefix=""
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Analytics: {bucket}
          </h1>
          <p className="text-sm text-muted-foreground">
            Storage usage breakdown and trends
          </p>
        </div>
        <Button onClick={startScan} disabled={scanning}>
          {scanning ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          {scanning ? "Scanning..." : results ? "Rescan" : "Start Scan"}
        </Button>
      </div>

      {scanning && (
        <div className="rounded-lg border p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Scanning bucket...</span>
            <span className="text-muted-foreground">
              {progress.scannedObjects.toLocaleString()} objects ({formatFileSize(progress.totalSize)})
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary animate-pulse rounded-full" style={{ width: "100%" }} />
          </div>
        </div>
      )}

      {progress.status === "error" && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Scan failed: {progress.error}
        </div>
      )}

      {results ? (
        <div className="space-y-6">
          <AnalyticsOverview data={results} />
          <div className="grid gap-6 lg:grid-cols-2">
            <TypeBreakdown data={results} />
            <LargestFiles data={results} />
          </div>
          <GrowthChart snapshots={history} />
        </div>
      ) : (
        !scanning && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="mb-4 rounded-full bg-muted p-4">
              <BarChart3 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="mb-2 text-lg font-semibold">No analytics data yet</h2>
            <p className="mb-6 max-w-sm text-sm text-muted-foreground">
              Click &quot;Start Scan&quot; to analyze this bucket&apos;s storage
              usage, file type distribution, and largest files.
            </p>
          </div>
        )
      )}
    </div>
  );
}
