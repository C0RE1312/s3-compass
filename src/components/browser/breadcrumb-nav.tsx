"use client";

import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import React from "react";

export function BreadcrumbNav({
  connectionName,
  connectionId,
  bucket,
  prefix,
}: {
  connectionName: string;
  connectionId: string;
  bucket: string;
  prefix: string;
}) {
  const segments = prefix ? prefix.replace(/\/$/, "").split("/") : [];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Connections</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href={`/connections/${connectionId}`}>
            {connectionName}
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        {segments.length === 0 ? (
          <BreadcrumbItem>
            <BreadcrumbPage>{bucket}</BreadcrumbPage>
          </BreadcrumbItem>
        ) : (
          <>
            <BreadcrumbItem>
              <BreadcrumbLink
                href={`/connections/${connectionId}/${bucket}`}
              >
                {bucket}
              </BreadcrumbLink>
            </BreadcrumbItem>
            {segments.map((segment, i) => {
              const isLast = i === segments.length - 1;
              const path = segments.slice(0, i + 1).join("/");
              return (
                <React.Fragment key={path}>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    {isLast ? (
                      <BreadcrumbPage>{segment}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink
                        href={`/connections/${connectionId}/${bucket}/${path}`}
                      >
                        {segment}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              );
            })}
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
