"use client";

import { use } from "react";
import { useConnection } from "@/hooks/use-connections";
import { FileBrowser } from "@/components/browser/file-browser";

export default function BrowserPage({
  params,
}: {
  params: Promise<{ connectionId: string; bucket: string; prefix?: string[] }>;
}) {
  const { connectionId, bucket, prefix: prefixSegments } = use(params);
  const { connection } = useConnection(connectionId);

  const prefix = prefixSegments ? prefixSegments.join("/") + "/" : "";

  return (
    <FileBrowser
      connectionId={connectionId}
      connectionName={connection?.name || "Loading..."}
      bucket={bucket}
      prefix={prefix}
    />
  );
}
