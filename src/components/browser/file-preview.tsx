"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Copy, Loader2, Code, FileText } from "lucide-react";
import { toast } from "sonner";
import { formatFileSize, formatDate, getContentTypeCategory } from "@/lib/format";
import { JsonTreeView } from "./json-tree-view";
import { CsvTableView } from "./csv-table-view";
import type { S3Object, S3ObjectMetadata } from "@/types";

export function FilePreview({
  open,
  onOpenChange,
  connectionId,
  bucket,
  object,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connectionId: string;
  bucket: string;
  object: S3Object | null;
}) {
  const [metadata, setMetadata] = useState<S3ObjectMetadata | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"rich" | "raw">("rich");

  useEffect(() => {
    if (!open || !object) {
      setMetadata(null);
      setPreviewUrl(null);
      setTextContent(null);
      setViewMode("rich");
      return;
    }

    setLoading(true);

    // Track as recent file
    fetch("/api/recent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        connectionId,
        bucket,
        objectKey: object.key,
        objectName: object.name,
        action: "preview",
      }),
    }).catch(() => {});

    Promise.all([
      fetch(
        `/api/s3/${connectionId}/metadata?bucket=${encodeURIComponent(bucket)}&key=${encodeURIComponent(object.key)}`
      ).then((r) => r.json()),
      fetch(
        `/api/s3/${connectionId}/object?bucket=${encodeURIComponent(bucket)}&key=${encodeURIComponent(object.key)}`
      ).then((r) => r.json()),
    ])
      .then(([meta, urlData]) => {
        setMetadata(meta);
        setPreviewUrl(urlData.url);

        const category = getContentTypeCategory(object.name);
        if (
          ["text", "json", "code", "csv"].includes(category) &&
          meta.contentLength < 1024 * 1024
        ) {
          fetch(`/api/s3/${connectionId}/proxy?bucket=${encodeURIComponent(bucket)}&key=${encodeURIComponent(object.key)}`)
            .then((r) => r.ok ? r.text() : Promise.reject())
            .then(setTextContent)
            .catch(() => setTextContent(null));
        }
      })
      .catch(() => toast.error("Failed to load preview"))
      .finally(() => setLoading(false));
  }, [open, object, connectionId, bucket]);

  const handleDownload = () => {
    if (!previewUrl || !object) return;
    // Track download
    fetch("/api/recent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        connectionId, bucket,
        objectKey: object.key, objectName: object.name, action: "download",
      }),
    }).catch(() => {});
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = object.name;
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyKey = () => {
    if (!object) return;
    navigator.clipboard.writeText(object.key);
    toast.success("Key copied to clipboard");
  };

  const category = object ? getContentTypeCategory(object.name) : "other";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-auto p-0">
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle className="truncate pr-8 text-lg">
            {object?.name || "Preview"}
          </SheetTitle>
          <SheetDescription className="truncate font-mono text-xs">
            {object?.key}
          </SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : object ? (
          <div className="space-y-0">
            <div className="flex gap-2 px-6 py-3 border-b bg-muted/30">
              <Button size="sm" onClick={handleDownload} disabled={!previewUrl}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button size="sm" variant="outline" onClick={handleCopyKey}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Key
              </Button>
              {(category === "json" || category === "csv") && textContent && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setViewMode(viewMode === "rich" ? "raw" : "rich")}
                >
                  {viewMode === "rich" ? (
                    <><Code className="mr-2 h-4 w-4" />Raw</>
                  ) : (
                    <><FileText className="mr-2 h-4 w-4" />Rich</>
                  )}
                </Button>
              )}
            </div>

            {/* Preview Content */}
            <div className="flex-1 overflow-auto px-6 py-4">
              <div className="rounded-lg border bg-background p-4">
                {category === "image" && previewUrl && (
                  <img
                    src={previewUrl}
                    alt={object.name}
                    className="max-h-[400px] w-full rounded object-contain"
                  />
                )}
                {category === "json" && textContent !== null && (
                  viewMode === "rich" ? (
                    (() => {
                      try {
                        return <JsonTreeView data={JSON.parse(textContent)} />;
                      } catch {
                        return (
                          <pre className="max-h-[400px] overflow-auto whitespace-pre-wrap break-all text-xs font-mono text-foreground/80">
                            {textContent}
                          </pre>
                        );
                      }
                    })()
                  ) : (
                    <pre className="max-h-[400px] overflow-auto whitespace-pre-wrap break-all text-xs font-mono text-foreground/80">
                      {(() => {
                        try {
                          return JSON.stringify(JSON.parse(textContent), null, 2);
                        } catch {
                          return textContent;
                        }
                      })()}
                    </pre>
                  )
                )}
                {category === "csv" && textContent !== null && (
                  viewMode === "rich" ? (
                    <CsvTableView text={textContent} />
                  ) : (
                    <pre className="max-h-[400px] overflow-auto whitespace-pre-wrap break-all text-xs font-mono text-foreground/80">
                      {textContent}
                    </pre>
                  )
                )}
                {(category === "text" || category === "code") && textContent !== null && (
                  <pre className="max-h-[400px] overflow-auto whitespace-pre-wrap break-all text-xs font-mono text-foreground/80 leading-relaxed">
                    {textContent}
                  </pre>
                )}
                {category === "pdf" && previewUrl && (
                  <iframe src={previewUrl} className="h-[400px] w-full rounded" title={object.name} />
                )}
                {category === "video" && previewUrl && (
                  <video src={previewUrl} controls className="max-h-[400px] w-full rounded" />
                )}
                {category === "audio" && previewUrl && (
                  <audio src={previewUrl} controls className="w-full" />
                )}
                {category === "other" && (
                  <p className="text-center text-sm text-muted-foreground py-8">
                    No preview available for this file type
                  </p>
                )}
                {["text", "code", "json", "csv"].includes(category) &&
                  textContent === null &&
                  !loading && (
                    <p className="text-center text-sm text-muted-foreground py-8">
                      File too large to preview. Download to view.
                    </p>
                  )}
              </div>
            </div>

            {/* Metadata */}
            {metadata && (
              <div className="border-t px-6 py-4 bg-muted/20">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Metadata</h3>
                <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                  <span className="text-muted-foreground">Content Type</span>
                  <Badge variant="secondary" className="w-fit text-xs">
                    {metadata.contentType}
                  </Badge>
                  <span className="text-muted-foreground">Size</span>
                  <span className="text-foreground">{formatFileSize(metadata.contentLength)}</span>
                  <span className="text-muted-foreground">Last Modified</span>
                  <span className="text-foreground">{formatDate(metadata.lastModified)}</span>
                  <span className="text-muted-foreground">ETag</span>
                  <span className="truncate font-mono text-xs text-foreground/70">{metadata.etag}</span>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
