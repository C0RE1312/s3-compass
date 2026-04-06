"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown } from "lucide-react";

function JsonValue({ value }: { value: unknown }) {
  if (value === null) return <span className="text-gray-400">null</span>;
  if (typeof value === "boolean")
    return <span className="text-orange-400">{value.toString()}</span>;
  if (typeof value === "number")
    return <span className="text-blue-400">{value}</span>;
  if (typeof value === "string")
    return <span className="text-green-400">&quot;{value}&quot;</span>;
  return null;
}

function JsonNode({
  label,
  value,
  depth,
}: {
  label?: string;
  value: unknown;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isObject =
    value !== null && typeof value === "object" && !Array.isArray(value);
  const isArray = Array.isArray(value);
  const isExpandable = isObject || isArray;

  if (!isExpandable) {
    return (
      <div className="flex items-center py-0.5" style={{ paddingLeft: depth * 16 }}>
        {label && (
          <span className="text-foreground/70 mr-1">{label}:</span>
        )}
        <JsonValue value={value} />
      </div>
    );
  }

  const entries = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);
  const bracket = isArray ? ["[", "]"] : ["{", "}"];

  return (
    <div>
      <button
        className="flex items-center py-0.5 hover:bg-muted/50 w-full text-left"
        style={{ paddingLeft: depth * 16 }}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? (
          <ChevronDown className="h-3 w-3 mr-1 shrink-0" />
        ) : (
          <ChevronRight className="h-3 w-3 mr-1 shrink-0" />
        )}
        {label && (
          <span className="text-foreground/70 mr-1">{label}:</span>
        )}
        <span className="text-muted-foreground">
          {bracket[0]}
          {!expanded && (
            <span>
              {" "}
              {entries.length} {isArray ? "items" : "keys"} {bracket[1]}
            </span>
          )}
        </span>
      </button>
      {expanded && (
        <>
          {entries.map(([key, val]) => (
            <JsonNode key={key} label={key} value={val} depth={depth + 1} />
          ))}
          <div
            className="text-muted-foreground py-0.5"
            style={{ paddingLeft: depth * 16 }}
          >
            {bracket[1]}
          </div>
        </>
      )}
    </div>
  );
}

export function JsonTreeView({ data }: { data: unknown }) {
  return (
    <div className="font-mono text-xs max-h-96 overflow-auto">
      <JsonNode value={data} depth={0} />
    </div>
  );
}
