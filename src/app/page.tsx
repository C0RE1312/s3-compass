"use client";

import { useState } from "react";
import Link from "next/link";
import { useConnections } from "@/hooks/use-connections";
import { ConnectionDialog } from "@/components/connections/connection-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ExportImportDialog } from "@/components/connections/export-import-dialog";
import { Database, Plus, MoreVertical, Pencil, Trash2, Compass, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import type { S3ConnectionMasked } from "@/types";

export default function HomePage() {
  const { connections, isLoading, mutate } = useConnections();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [exportImportOpen, setExportImportOpen] = useState(false);
  const [editConnection, setEditConnection] =
    useState<S3ConnectionMasked | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<S3ConnectionMasked | null>(
    null
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/connections/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Connection deleted");
      mutate();
    } catch {
      toast.error("Failed to delete connection");
    }
    setDeleteTarget(null);
  };

  return (
    <div className="p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Connections</h1>
          <p className="text-sm text-muted-foreground">
            Manage your S3-compatible storage connections
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setExportImportOpen(true)}>
            <ArrowUpDown className="mr-2 h-4 w-4" />
            Export / Import
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Connection
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-24" />
            </Card>
          ))}
        </div>
      ) : connections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="mb-4 rounded-full bg-muted p-4">
            <Compass className="h-8 w-8 text-muted-foreground" />
          </div>
          <h2 className="mb-2 text-lg font-semibold">No connections yet</h2>
          <p className="mb-6 max-w-sm text-sm text-muted-foreground">
            Add your first S3-compatible storage connection to get started
            browsing your buckets and files.
          </p>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Connection
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {connections.map((conn) => (
            <Card key={conn.id} className="group relative">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-md bg-primary/10 p-2">
                      <Database className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{conn.name}</CardTitle>
                      <CardDescription className="text-xs truncate max-w-[200px]">
                        {conn.endpoint}
                      </CardDescription>
                    </div>
                  </div>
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
                      <MoreVertical className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditConnection(conn);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => setDeleteTarget(conn)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Region: {conn.region}</span>
                  <span>|</span>
                  <span>Key: {conn.secretAccessKey}</span>
                </div>
                <Link href={`/connections/${conn.id}`}>
                  <Button variant="outline" size="sm" className="mt-3 w-full">
                    Browse Buckets
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConnectionDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditConnection(null);
        }}
        connection={editConnection}
        onSave={() => mutate()}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Connection</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ExportImportDialog
        open={exportImportOpen}
        onOpenChange={setExportImportOpen}
        onImported={() => mutate()}
      />
    </div>
  );
}
