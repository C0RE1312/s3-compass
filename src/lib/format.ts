export function formatFileSize(bytes: number | undefined): string {
  if (bytes === undefined || bytes === null) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(dateStr: string | undefined): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getFileExtension(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "";
}

export function getContentTypeCategory(
  filename: string
): "image" | "text" | "json" | "csv" | "pdf" | "video" | "audio" | "archive" | "code" | "other" {
  const ext = getFileExtension(filename);
  if (["jpg", "jpeg", "png", "gif", "svg", "webp", "ico", "bmp"].includes(ext))
    return "image";
  if (["mp4", "webm", "mov", "avi", "mkv"].includes(ext)) return "video";
  if (["mp3", "wav", "ogg", "flac", "aac", "m4a"].includes(ext))
    return "audio";
  if (["zip", "tar", "gz", "rar", "7z", "bz2"].includes(ext))
    return "archive";
  if (ext === "pdf") return "pdf";
  if (ext === "json") return "json";
  if (ext === "csv") return "csv";
  if (
    [
      "txt",
      "md",
      "log",
      "xml",
      "yaml",
      "yml",
      "toml",
      "ini",
      "env",
      "conf",
      "cfg",
    ].includes(ext)
  )
    return "text";
  if (
    [
      "js",
      "ts",
      "tsx",
      "jsx",
      "py",
      "rb",
      "go",
      "rs",
      "java",
      "c",
      "cpp",
      "h",
      "css",
      "scss",
      "html",
      "sql",
      "sh",
      "bash",
      "zsh",
      "php",
    ].includes(ext)
  )
    return "code";
  return "other";
}
