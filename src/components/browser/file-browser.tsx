"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileIcon } from "@/components/shared/file-icon";
import { BrowserToolbar } from "./browser-toolbar";
import { CreateFolderDialog } from "./create-folder-dialog";
import { DeleteDialog } from "./delete-dialog";
import { UploadDropzone } from "./upload-dropzone";
import { FilePreview } from "./file-preview";
import { ShareDialog } from "./share-dialog";
import { BreadcrumbNav } from "./breadcrumb-nav";
import { useObjects } from "@/hooks/use-objects";
import { formatFileSize, formatDate } from "@/lib/format";
import {
  MoreHorizontal,
  Download,
  Trash2,
  Eye,
  Copy,
  Loader2,
  Inbox,
  Link2,
  Star,
  StarOff,
  ChevronUp,
  ChevronDown,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import type { S3Object } from "@/types";

type SortField = "name" | "size" | "lastModified";
type SortDir = "asc" | "desc";

export function FileBrowser({
  connectionId,
  connectionName,
  bucket,
  prefix,
}: {
  connectionId: string;
  connectionName: string;
  bucket: string;
  prefix: string;
}) {
  const router = useRouter();
  const { objects, isLoading, mutate, isTruncated, loadMore, loadingMore } = useObjects(connectionId, bucket, prefix);
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [previewObject, setPreviewObject] = useState<S3Object | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareObject, setShareObject] = useState<S3Object | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [isFavorited, setIsFavorited] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Check if current path is favorited
  useEffect(() => {
    fetch(`/api/favorites`)
      .then((r) => r.json())
      .then((favs: { connectionId: string; bucket: string; prefix: string }[]) => {
        setIsFavorited(
          favs.some(
            (f: { connectionId: string; bucket: string; prefix: string }) =>
              f.connectionId === connectionId && f.bucket === bucket && f.prefix === prefix
          )
        );
      })
      .catch(() => {});
  }, [connectionId, bucket, prefix]);

  const filteredObjects = useMemo(() => {
    let items = objects;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter((o) => o.name.toLowerCase().includes(q));
    }
    // Sort: folders first, then by field
    return [...items].sort((a, b) => {
      if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
      let cmp = 0;
      if (sortField === "name") cmp = a.name.localeCompare(b.name);
      else if (sortField === "size") cmp = (a.size || 0) - (b.size || 0);
      else if (sortField === "lastModified")
        cmp = (a.lastModified || "").localeCompare(b.lastModified || "");
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [objects, searchQuery, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDir === "asc" ? (
      <ChevronUp className="inline h-3 w-3" />
    ) : (
      <ChevronDown className="inline h-3 w-3" />
    );
  };

  const toggleSelect = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filteredObjects.length) setSelected(new Set());
    else setSelected(new Set(filteredObjects.map((o) => o.key)));
  };

  const selectedItems = filteredObjects.filter((o) => selected.has(o.key));

  const handleDownload = async (obj: S3Object) => {
    try {
      // Track as recent
      fetch("/api/recent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connectionId, bucket,
          objectKey: obj.key, objectName: obj.name, action: "download",
        }),
      }).catch(() => {});

      const res = await fetch(
        `/api/s3/${connectionId}/object?bucket=${encodeURIComponent(bucket)}&key=${encodeURIComponent(obj.key)}`
      );
      const data = await res.json();
      if (data.url) {
        const a = document.createElement("a");
        a.href = data.url;
        a.download = obj.name;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch {
      toast.error("Failed to download file");
    }
  };

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success("Key copied to clipboard");
  };

  const toggleFavorite = async () => {
    if (isFavorited) {
      // Find and remove
      const favs = await fetch("/api/favorites").then((r) => r.json());
      const fav = favs.find(
        (f: { connectionId: string; bucket: string; prefix: string }) =>
          f.connectionId === connectionId && f.bucket === bucket && f.prefix === prefix
      );
      if (fav) {
        await fetch(`/api/favorites/${fav.id}`, { method: "DELETE" });
        setIsFavorited(false);
        toast.success("Removed from favorites");
      }
    } else {
      await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId, bucket, prefix }),
      });
      setIsFavorited(true);
      toast.success("Added to favorites");
    }
  };

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === "/" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === "Escape") {
        setSelected(new Set());
        setFocusedIndex(-1);
        (document.activeElement as HTMLElement)?.blur();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((i) => Math.min(i + 1, filteredObjects.length - 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex((i) => Math.max(i - 1, 0));
      }
      if (e.key === " " && focusedIndex >= 0) {
        e.preventDefault();
        toggleSelect(filteredObjects[focusedIndex].key);
      }
      if (e.key === "Enter" && focusedIndex >= 0) {
        const obj = filteredObjects[focusedIndex];
        if (obj.isFolder) {
          router.push(`/connections/${connectionId}/${bucket}/${obj.key.replace(/\/$/, "")}`);
        } else {
          setPreviewObject(obj);
          setPreviewOpen(true);
        }
      }
      if ((e.key === "Delete" || e.key === "Backspace") && focusedIndex >= 0 && selected.size === 0) {
        setSelected(new Set([filteredObjects[focusedIndex].key]));
        setDeleteDialogOpen(true);
      }
    },
    [filteredObjects, focusedIndex, connectionId, bucket, router, selected.size]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex flex-col h-full" ref={containerRef}>
      <div className="p-4 pb-0 flex items-center justify-between">
        <BreadcrumbNav
          connectionName={connectionName}
          connectionId={connectionId}
          bucket={bucket}
          prefix={prefix}
        />
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={toggleFavorite}
            title={isFavorited ? "Remove from favorites" : "Add to favorites"}
          >
            {isFavorited ? (
              <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
            ) : (
              <Star className="h-4 w-4" />
            )}
          </Button>
          <Link href={`/connections/${connectionId}/${bucket}/analytics`}>
            <Button variant="ghost" size="icon" className="h-8 w-8" title="Analytics">
              <BarChart3 className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="p-4">
        <BrowserToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onUploadClick={() => fileInputRef.current?.click()}
          onCreateFolder={() => setFolderDialogOpen(true)}
          onDeleteSelected={() => setDeleteDialogOpen(true)}
          selectedCount={selected.size}
          fileInputRef={fileInputRef}
          searchInputRef={searchInputRef}
        />
      </div>

      <UploadDropzone
        connectionId={connectionId}
        bucket={bucket}
        prefix={prefix}
        onUploaded={() => {
          mutate();
          setSelected(new Set());
        }}
        fileInputRef={fileInputRef}
      >
        <div className="px-4 pb-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredObjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="mb-4 rounded-full bg-muted p-4">
                <Inbox className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="mb-2 text-lg font-semibold">
                {searchQuery ? "No matching files" : "This folder is empty"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? "Try a different search term"
                  : "Upload files or create a folder to get started"}
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={filteredObjects.length > 0 && selected.size === filteredObjects.length}
                        onCheckedChange={toggleAll}
                      />
                    </TableHead>
                    <TableHead
                      className="cursor-pointer select-none"
                      onClick={() => toggleSort("name")}
                    >
                      Name <SortIcon field="name" />
                    </TableHead>
                    <TableHead
                      className="w-24 cursor-pointer select-none"
                      onClick={() => toggleSort("size")}
                    >
                      Size <SortIcon field="size" />
                    </TableHead>
                    <TableHead
                      className="w-44 cursor-pointer select-none"
                      onClick={() => toggleSort("lastModified")}
                    >
                      Last Modified <SortIcon field="lastModified" />
                    </TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredObjects.map((obj, idx) => (
                    <TableRow
                      key={obj.key}
                      className={`group cursor-pointer ${idx === focusedIndex ? "ring-1 ring-primary ring-inset" : ""}`}
                      data-state={selected.has(obj.key) ? "selected" : undefined}
                    >
                      <TableCell
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(obj.key);
                        }}
                      >
                        <Checkbox checked={selected.has(obj.key)} />
                      </TableCell>
                      <TableCell>
                        {obj.isFolder ? (
                          <Link
                            href={`/connections/${connectionId}/${bucket}/${obj.key.replace(/\/$/, "")}`}
                            className="flex items-center gap-2 hover:underline"
                          >
                            <FileIcon name={obj.name} isFolder />
                            <span>{obj.name}</span>
                          </Link>
                        ) : (
                          <button
                            className="flex items-center gap-2 hover:underline text-left"
                            onClick={() => {
                              setPreviewObject(obj);
                              setPreviewOpen(true);
                            }}
                          >
                            <FileIcon name={obj.name} isFolder={false} />
                            <span>{obj.name}</span>
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatFileSize(obj.size)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(obj.lastModified)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 opacity-0 group-hover:opacity-100"
                              />
                            }
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {!obj.isFolder && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setPreviewObject(obj);
                                    setPreviewOpen(true);
                                  }}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  Preview
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDownload(obj)}>
                                  <Download className="mr-2 h-4 w-4" />
                                  Download
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setShareObject(obj);
                                    setShareOpen(true);
                                  }}
                                >
                                  <Link2 className="mr-2 h-4 w-4" />
                                  Share URL
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuItem onClick={() => handleCopyKey(obj.key)}>
                              <Copy className="mr-2 h-4 w-4" />
                              Copy Key
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => {
                                setSelected(new Set([obj.key]));
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {isTruncated && !searchQuery && (
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Load More
              </Button>
            </div>
          )}
        </div>
      </UploadDropzone>

      <CreateFolderDialog
        open={folderDialogOpen}
        onOpenChange={setFolderDialogOpen}
        connectionId={connectionId}
        bucket={bucket}
        prefix={prefix}
        onCreated={() => {
          mutate();
          setSelected(new Set());
        }}
      />

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setSelected(new Set());
        }}
        connectionId={connectionId}
        bucket={bucket}
        items={selectedItems.length > 0 ? selectedItems : []}
        onDeleted={() => {
          mutate();
          setSelected(new Set());
        }}
      />

      <FilePreview
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        connectionId={connectionId}
        bucket={bucket}
        object={previewObject}
      />

      {shareObject && (
        <ShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          connectionId={connectionId}
          bucket={bucket}
          objectKey={shareObject.key}
          objectName={shareObject.name}
        />
      )}
    </div>
  );
}
