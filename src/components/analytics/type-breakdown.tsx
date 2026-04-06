"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatFileSize } from "@/lib/format";
import type { BucketAnalytics } from "@/types";

const COLORS: Record<string, string> = {
  image: "bg-purple-500",
  video: "bg-pink-500",
  audio: "bg-orange-500",
  archive: "bg-yellow-500",
  pdf: "bg-red-500",
  json: "bg-amber-500",
  text: "bg-slate-500",
  code: "bg-cyan-500",
  csv: "bg-green-500",
  other: "bg-gray-500",
};

export function TypeBreakdown({ data }: { data: BucketAnalytics }) {
  const maxSize = Math.max(...data.typeBreakdown.map((t) => t.size), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Storage by File Type</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.typeBreakdown.map((type) => (
            <div key={type.category}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span
                    className={`inline-block h-3 w-3 rounded-full ${COLORS[type.category] || COLORS.other}`}
                  />
                  <span className="capitalize">{type.category}</span>
                  <span className="text-muted-foreground">({type.count})</span>
                </span>
                <span className="font-medium">{formatFileSize(type.size)}</span>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div
                  className={`h-2 rounded-full ${COLORS[type.category] || COLORS.other}`}
                  style={{ width: `${(type.size / maxSize) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
