"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import type { S3ConnectionMasked } from "@/types";

interface ConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connection?: S3ConnectionMasked | null;
  onSave: () => void;
}

export function ConnectionDialog({
  open,
  onOpenChange,
  connection,
  onSave,
}: ConnectionDialogProps) {
  const isEdit = !!connection;
  const [loading, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [name, setName] = useState(connection?.name || "");
  const [endpoint, setEndpoint] = useState(connection?.endpoint || "");
  const [region, setRegion] = useState(connection?.region || "");
  const [accessKeyId, setAccessKeyId] = useState(connection?.accessKeyId || "");
  const [secretAccessKey, setSecretAccessKey] = useState("");
  const [forcePathStyle, setForcePathStyle] = useState(
    connection?.forcePathStyle ?? true
  );

  // Reset form when dialog opens
  const handleOpenChange = (value: boolean) => {
    if (value) {
      setName(connection?.name || "");
      setEndpoint(connection?.endpoint || "");
      setRegion(connection?.region || "");
      setAccessKeyId(connection?.accessKeyId || "");
      setSecretAccessKey("");
      setForcePathStyle(connection?.forcePathStyle ?? true);
    }
    onOpenChange(value);
  };

  const handleSave = async () => {
    if (!name || !endpoint || !region || !accessKeyId) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (!isEdit && !secretAccessKey) {
      toast.error("Secret access key is required");
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name,
        endpoint,
        region,
        accessKeyId,
        forcePathStyle,
      };
      if (secretAccessKey) body.secretAccessKey = secretAccessKey;

      const url = isEdit
        ? `/api/connections/${connection.id}`
        : "/api/connections";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save");
      }

      toast.success(isEdit ? "Connection updated" : "Connection created");
      onSave();
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!endpoint || !region || !accessKeyId) {
      toast.error("Please fill in endpoint, region, and access key");
      return;
    }
    if (!isEdit && !secretAccessKey) {
      toast.error("Secret access key is required");
      return;
    }

    setTesting(true);
    try {
      // For edit mode without new secret, we need to test via the existing connection
      if (isEdit && !secretAccessKey) {
        const res = await fetch(`/api/connections/${connection.id}/test`, {
          method: "POST",
        });
        const data = await res.json();
        if (data.success) {
          toast.success("Connection successful!", {
            icon: <CheckCircle className="h-4 w-4 text-green-500" />,
          });
        } else {
          toast.error(data.error || "Connection failed", {
            icon: <XCircle className="h-4 w-4 text-red-500" />,
          });
        }
        return;
      }

      // Test with raw credentials — does NOT save anything
      const res = await fetch("/api/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint,
          region,
          accessKeyId,
          secretAccessKey,
          forcePathStyle,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Connection successful!", {
          icon: <CheckCircle className="h-4 w-4 text-green-500" />,
        });
      } else {
        toast.error(data.error || "Connection failed", {
          icon: <XCircle className="h-4 w-4 text-red-500" />,
        });
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Connection" : "Add Connection"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="My S3 Storage"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="endpoint">Endpoint</Label>
            <Input
              id="endpoint"
              placeholder="https://fsn1.your-objectstorage.com"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="region">Region</Label>
            <Input
              id="region"
              placeholder="fsn1"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="accessKeyId">Access Key ID</Label>
            <Input
              id="accessKeyId"
              value={accessKeyId}
              onChange={(e) => setAccessKeyId(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="secretAccessKey">
              Secret Access Key{" "}
              {isEdit && (
                <span className="text-xs text-muted-foreground">
                  (leave blank to keep current)
                </span>
              )}
            </Label>
            <Input
              id="secretAccessKey"
              type="password"
              value={secretAccessKey}
              onChange={(e) => setSecretAccessKey(e.target.value)}
              placeholder={isEdit ? "****" : ""}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="forcePathStyle">Force Path Style</Label>
            <Switch
              id="forcePathStyle"
              checked={forcePathStyle}
              onCheckedChange={setForcePathStyle}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleTest} disabled={testing}>
            {testing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Test Connection
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
