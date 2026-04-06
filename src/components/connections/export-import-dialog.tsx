"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Download, Upload } from "lucide-react";
import { toast } from "sonner";

export function ExportImportDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}) {
  const [exportPass, setExportPass] = useState("");
  const [importPass, setImportPass] = useState("");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (exportPass.length < 4) {
      toast.error("Passphrase must be at least 4 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/connections/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passphrase: exportPass }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      // Download as file
      const blob = new Blob([result.data], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `s3compass-backup-${new Date().toISOString().split("T")[0]}.s3compass`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${result.count} connections`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      toast.error("Please select a file");
      return;
    }
    if (importPass.length < 4) {
      toast.error("Passphrase must be at least 4 characters");
      return;
    }
    setLoading(true);
    try {
      const data = await importFile.text();
      const res = await fetch("/api/connections/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, passphrase: importPass }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success(
        `Imported ${result.imported} connections (${result.skipped} skipped)`
      );
      onImported();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export / Import Connections</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="export">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export">Export</TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
          </TabsList>
          <TabsContent value="export" className="space-y-4 pt-4">
            <div className="grid gap-2">
              <Label>Passphrase</Label>
              <Input
                type="password"
                placeholder="Enter a passphrase to encrypt"
                value={exportPass}
                onChange={(e) => setExportPass(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Your connections will be encrypted with this passphrase.
                You&apos;ll need it to import them later.
              </p>
            </div>
            <Button onClick={handleExport} disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Export
            </Button>
          </TabsContent>
          <TabsContent value="import" className="space-y-4 pt-4">
            <div className="grid gap-2">
              <Label>Backup File</Label>
              <Input
                type="file"
                accept=".s3compass"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Passphrase</Label>
              <Input
                type="password"
                placeholder="Enter the passphrase used during export"
                value={importPass}
                onChange={(e) => setImportPass(e.target.value)}
              />
            </div>
            <Button onClick={handleImport} disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              Import
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
