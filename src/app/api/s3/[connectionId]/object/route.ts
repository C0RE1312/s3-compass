import { NextResponse } from "next/server";
import { getPresignedUrl, deleteObject } from "@/lib/s3";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/object">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const key = searchParams.get("key");

  if (!bucket || !key) {
    return NextResponse.json({ error: "bucket and key parameters required" }, { status: 400 });
  }

  try {
    const url = await getPresignedUrl(connectionId, bucket, key);
    return NextResponse.json({ url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate URL";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/object">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const key = searchParams.get("key");

  if (!bucket || !key) {
    return NextResponse.json({ error: "bucket and key parameters required" }, { status: 400 });
  }

  try {
    await deleteObject(connectionId, bucket, key);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete object";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
