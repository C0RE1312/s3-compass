"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { S3Object } from "@/types";

export function DeleteDialog({
  open,
  onOpenChange,
  connectionId,
  bucket,
  items,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connectionId: string;
  bucket: string;
  items: S3Object[];
  onDeleted: () => void;
}) {
  const [loading, setLoading] = useState(false);

  const fileKeys = items.filter((i) => !i.isFolder).map((i) => i.key);
  const folderKeys = items.filter((i) => i.isFolder).map((i) => i.key);

  const handleDelete = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/s3/${connectionId}/objects/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bucket,
          keys: fileKeys,
          folders: folderKeys,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }
      const data = await res.json();
      toast.success(`Deleted ${data.deleted} item(s)`);
      onDeleted();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {items.length} item(s)?</AlertDialogTitle>
          <AlertDialogDescription>
            {folderKeys.length > 0 && (
              <>
                This includes {folderKeys.length} folder(s) and all their
                contents.{" "}
              </>
            )}
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="max-h-40 overflow-auto rounded-md border p-2 text-sm">
          {items.map((item) => (
            <div key={item.key} className="truncate text-muted-foreground">
              {item.isFolder ? `${item.name}/` : item.name}
            </div>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
