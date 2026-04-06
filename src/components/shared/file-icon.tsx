"use client";

import {
  Folder,
  File,
  FileImage,
  FileText,
  FileJson,
  FileVideo2 as FileVideo,
  FileAudio,
  FileArchive,
  FileCode,
  FileSpreadsheet,
} from "lucide-react";
import { getContentTypeCategory, getFileExtension } from "@/lib/format";

export function FileIcon({
  name,
  isFolder,
  className,
}: {
  name: string;
  isFolder: boolean;
  className?: string;
}) {
  if (isFolder) {
    return <Folder className={className || "h-4 w-4 text-blue-500"} />;
  }

  const ext = getFileExtension(name);
  if (ext === "csv" || ext === "xls" || ext === "xlsx") {
    return <FileSpreadsheet className={className || "h-4 w-4 text-green-500"} />;
  }

  const category = getContentTypeCategory(name);
  switch (category) {
    case "image":
      return <FileImage className={className || "h-4 w-4 text-purple-500"} />;
    case "video":
      return <FileVideo className={className || "h-4 w-4 text-pink-500"} />;
    case "audio":
      return <FileAudio className={className || "h-4 w-4 text-orange-500"} />;
    case "archive":
      return <FileArchive className={className || "h-4 w-4 text-yellow-500"} />;
    case "pdf":
      return <FileText className={className || "h-4 w-4 text-red-500"} />;
    case "json":
      return <FileJson className={className || "h-4 w-4 text-amber-500"} />;
    case "text":
      return <FileText className={className || "h-4 w-4 text-muted-foreground"} />;
    case "code":
      return <FileCode className={className || "h-4 w-4 text-cyan-500"} />;
    default:
      return <File className={className || "h-4 w-4 text-muted-foreground"} />;
  }
}
