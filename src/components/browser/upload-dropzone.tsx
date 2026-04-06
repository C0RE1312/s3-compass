"use client";

import { useState, useRef, useCallback } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";

export function UploadDropzone({
  connectionId,
  bucket,
  prefix,
  onUploaded,
  children,
  fileInputRef,
}: {
  connectionId: string;
  bucket: string;
  prefix: string;
  onUploaded: () => void;
  children: React.ReactNode;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ name: string; done: boolean }[]>(
    []
  );
  const dragCounter = useRef(0);

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      if (files.length === 0) return;
      setUploading(true);
      setProgress(
        Array.from(files).map((f) => ({ name: f.name, done: false }))
      );

      const formData = new FormData();
      formData.append("bucket", bucket);
      formData.append("prefix", prefix);
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }

      try {
        const res = await fetch(`/api/s3/${connectionId}/upload`, {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Upload failed");
        }
        const data = await res.json();
        toast.success(`Uploaded ${data.uploaded.length} file(s)`);
        onUploaded();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
        setProgress([]);
      }
    },
    [connectionId, bucket, prefix, onUploaded]
  );

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current++;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="relative flex-1"
      onDragEnter={handleDragEnter}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {children}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) uploadFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {isDragging && (
        <div className="absolute inset-0 z-50 flex items-center justify-center rounded-lg border-2 border-dashed border-primary bg-primary/5 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2 text-primary">
            <Upload className="h-8 w-8" />
            <p className="text-sm font-medium">
              Drop files to upload to {prefix || "/"}
            </p>
          </div>
        </div>
      )}

      {uploading && (
        <div className="absolute bottom-4 right-4 z-50 w-72 rounded-lg border bg-card p-4 shadow-lg">
          <p className="mb-2 text-sm font-medium">
            Uploading {progress.length} file(s)...
          </p>
          <div className="space-y-1">
            {progress.map((p) => (
              <div key={p.name} className="flex items-center gap-2 text-xs">
                <div
                  className={`h-1.5 w-1.5 rounded-full ${p.done ? "bg-green-500" : "bg-blue-500 animate-pulse"}`}
                />
                <span className="truncate">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
