import { NextResponse } from "next/server";
import { headObject } from "@/lib/s3";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/metadata">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const key = searchParams.get("key");

  if (!bucket || !key) {
    return NextResponse.json(
      { error: "bucket and key parameters required" },
      { status: 400 }
    );
  }

  try {
    const metadata = await headObject(connectionId, bucket, key);
    return NextResponse.json(metadata);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to get metadata";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
