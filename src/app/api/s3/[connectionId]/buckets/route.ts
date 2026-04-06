import { NextResponse } from "next/server";
import { listBuckets } from "@/lib/s3";

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/buckets">
) {
  const { connectionId } = await ctx.params;
  try {
    const buckets = await listBuckets(connectionId);
    return NextResponse.json(buckets);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to list buckets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
