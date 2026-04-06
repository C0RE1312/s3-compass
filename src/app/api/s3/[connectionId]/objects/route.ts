import { NextResponse } from "next/server";
import { listObjects } from "@/lib/s3";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/objects">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const prefix = searchParams.get("prefix") || "";
  const continuationToken = searchParams.get("continuationToken") || undefined;
  const maxKeys = parseInt(searchParams.get("maxKeys") || "100", 10);

  if (!bucket) {
    return NextResponse.json({ error: "bucket parameter required" }, { status: 400 });
  }

  try {
    const result = await listObjects(connectionId, bucket, prefix, continuationToken, maxKeys);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to list objects";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
