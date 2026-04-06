import { NextResponse } from "next/server";
import { createFolder } from "@/lib/s3";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/folder">
) {
  const { connectionId } = await ctx.params;
  const { bucket, key } = await request.json();

  if (!bucket || !key) {
    return NextResponse.json(
      { error: "bucket and key required" },
      { status: 400 }
    );
  }

  try {
    await createFolder(connectionId, bucket, key);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create folder";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
