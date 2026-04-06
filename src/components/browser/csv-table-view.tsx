"use client";

import { useMemo, useState } from "react";
import Papa from "papaparse";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronUp, ChevronDown } from "lucide-react";

const MAX_ROWS = 500;

export function CsvTableView({ text }: { text: string }) {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const parsed = useMemo(() => {
    const result = Papa.parse(text, { header: true, skipEmptyLines: true });
    return {
      columns: (result.meta.fields || []) as string[],
      rows: result.data as Record<string, string>[],
    };
  }, [text]);

  const sortedRows = useMemo(() => {
    let rows = parsed.rows;
    if (sortCol) {
      rows = [...rows].sort((a, b) => {
        const va = a[sortCol] || "";
        const vb = b[sortCol] || "";
        const numA = Number(va);
        const numB = Number(vb);
        if (!isNaN(numA) && !isNaN(numB)) {
          return sortDir === "asc" ? numA - numB : numB - numA;
        }
        return sortDir === "asc"
          ? va.localeCompare(vb)
          : vb.localeCompare(va);
      });
    }
    return rows.slice(0, MAX_ROWS);
  }, [parsed.rows, sortCol, sortDir]);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  if (parsed.columns.length === 0) {
    return <p className="text-sm text-muted-foreground">No data found in CSV</p>;
  }

  return (
    <div className="max-h-96 overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {parsed.columns.map((col) => (
              <TableHead
                key={col}
                className="cursor-pointer hover:bg-muted/50 select-none"
                onClick={() => toggleSort(col)}
              >
                <span className="flex items-center gap-1">
                  {col}
                  {sortCol === col &&
                    (sortDir === "asc" ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    ))}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedRows.map((row, i) => (
            <TableRow key={i}>
              {parsed.columns.map((col) => (
                <TableCell key={col} className="text-xs">
                  {row[col]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {parsed.rows.length > MAX_ROWS && (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Showing {MAX_ROWS} of {parsed.rows.length.toLocaleString()} rows
        </p>
      )}
    </div>
  );
}
