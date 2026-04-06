"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatFileSize, formatDate } from "@/lib/format";
import { FileIcon } from "@/components/shared/file-icon";
import type { BucketAnalytics } from "@/types";

export function LargestFiles({ data }: { data: BucketAnalytics }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Largest Files</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="w-24">Size</TableHead>
              <TableHead className="w-44">Modified</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.largestFiles.map((file) => (
              <TableRow key={file.key}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <FileIcon name={file.name} isFolder={false} />
                    <span className="truncate max-w-xs" title={file.key}>
                      {file.name}
                    </span>
                  </div>
                </TableCell>
                <TableCell>{formatFileSize(file.size)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(file.lastModified)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
