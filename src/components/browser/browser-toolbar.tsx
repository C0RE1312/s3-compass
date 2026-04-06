"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Upload, FolderPlus, Trash2 } from "lucide-react";

export function BrowserToolbar({
  searchQuery,
  onSearchChange,
  onUploadClick,
  onCreateFolder,
  onDeleteSelected,
  selectedCount,
  fileInputRef,
  searchInputRef,
}: {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onUploadClick: () => void;
  onCreateFolder: () => void;
  onDeleteSelected: () => void;
  selectedCount: number;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          ref={searchInputRef}
          placeholder="Filter files... (press /)"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 h-9"
        />
      </div>
      <Button variant="outline" size="sm" onClick={onUploadClick}>
        <Upload className="mr-2 h-4 w-4" />
        Upload
      </Button>
      <Button variant="outline" size="sm" onClick={onCreateFolder}>
        <FolderPlus className="mr-2 h-4 w-4" />
        New Folder
      </Button>
      {selectedCount > 0 && (
        <Button
          variant="destructive"
          size="sm"
          onClick={onDeleteSelected}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete ({selectedCount})
        </Button>
      )}
    </div>
  );
}
