"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ConnectionDialog } from "@/components/connections/connection-dialog";
import { useConnections } from "@/hooks/use-connections";
import { useBuckets } from "@/hooks/use-buckets";
import { useHealthStatuses } from "@/hooks/use-health";
import { useFavorites } from "@/hooks/use-favorites";
import { useRecentFiles } from "@/hooks/use-recent";
import {
  Database,
  Plus,
  ChevronRight,
  Compass,
  HardDrive,
  Star,
  Clock,
  File,
  Folder,
} from "lucide-react";
import type { S3ConnectionMasked } from "@/types";

function HealthDot({ status }: { status: "healthy" | "unhealthy" | "unknown" }) {
  const color =
    status === "healthy"
      ? "bg-green-500"
      : status === "unhealthy"
        ? "bg-red-500"
        : "bg-gray-400";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}

function ConnectionItem({
  connection,
  healthStatus,
}: {
  connection: S3ConnectionMasked;
  healthStatus: "healthy" | "unhealthy" | "unknown";
}) {
  const pathname = usePathname();
  const isActive = pathname.startsWith(`/connections/${connection.id}`);
  const [expanded, setExpanded] = useState(isActive);
  const { buckets } = useBuckets(expanded ? connection.id : null);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive && !pathname.includes("/", `/connections/${connection.id}/`.length)}
        onClick={() => setExpanded(!expanded)}
        tooltip={connection.name}
      >
        <div className="relative">
          <Database className="h-4 w-4" />
          <span className="absolute -top-0.5 -right-0.5">
            <HealthDot status={healthStatus} />
          </span>
        </div>
        <span>{connection.name}</span>
        <ChevronRight
          className={`ml-auto h-4 w-4 transition-transform ${expanded ? "rotate-90" : ""}`}
        />
      </SidebarMenuButton>
      {expanded && buckets.length > 0 && (
        <SidebarMenuSub>
          {buckets.map((bucket) => {
            const bucketPath = `/connections/${connection.id}/${bucket.name}`;
            const isBucketActive = pathname.startsWith(bucketPath);
            return (
              <SidebarMenuSubItem key={bucket.name}>
                <SidebarMenuSubButton
                  isActive={isBucketActive}
                  render={<Link href={bucketPath} />}
                >
                  <HardDrive className="h-3 w-3" />
                  <span>{bucket.name}</span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

export function AppSidebar() {
  const { connections, mutate } = useConnections();
  const { statuses } = useHealthStatuses();
  const { favorites } = useFavorites();
  const { recentFiles } = useRecentFiles();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" render={<Link href="/" />} tooltip="S3 Compass">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Compass className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">S3 Compass</span>
                  <span className="text-xs text-muted-foreground">
                    File Manager
                  </span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Connections</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {connections.map((conn) => (
                  <ConnectionItem
                    key={conn.id}
                    connection={conn}
                    healthStatus={statuses[conn.id]?.status || "unknown"}
                  />
                ))}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setDialogOpen(true)}
                    tooltip="Add Connection"
                    className="text-muted-foreground"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Connection</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {favorites.length > 0 && (
            <>
              <SidebarSeparator />
              <SidebarGroup>
                <SidebarGroupLabel>Favorites</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {favorites.slice(0, 10).map((fav) => {
                      const href = fav.prefix
                        ? `/connections/${fav.connectionId}/${fav.bucket}/${fav.prefix.replace(/\/$/, "")}`
                        : `/connections/${fav.connectionId}/${fav.bucket}`;
                      return (
                        <SidebarMenuItem key={fav.id}>
                          <SidebarMenuSubButton
                            render={<Link href={href} />}
                          >
                            <Star className="h-3 w-3 text-yellow-500" />
                            <span className="truncate">
                              {fav.label || `${fav.bucket}${fav.prefix ? "/" + fav.prefix.replace(/\/$/, "") : ""}`}
                            </span>
                          </SidebarMenuSubButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </>
          )}

          {recentFiles.length > 0 && (
            <>
              <SidebarSeparator />
              <SidebarGroup>
                <SidebarGroupLabel>Recent</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {recentFiles.slice(0, 8).map((recent) => {
                      const dir = recent.objectKey.substring(
                        0,
                        recent.objectKey.lastIndexOf("/")
                      );
                      const href = dir
                        ? `/connections/${recent.connectionId}/${recent.bucket}/${dir}`
                        : `/connections/${recent.connectionId}/${recent.bucket}`;
                      return (
                        <SidebarMenuItem key={recent.id}>
                          <SidebarMenuSubButton
                            render={<Link href={href} />}
                          >
                            <File className="h-3 w-3 text-muted-foreground" />
                            <span className="truncate">
                              {recent.objectName}
                            </span>
                          </SidebarMenuSubButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </>
          )}
        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center justify-center">
            <ThemeToggle />
          </div>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <ConnectionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={() => mutate()}
      />
    </>
  );
}
