import { NextResponse } from "next/server";
import { startScan } from "@/lib/analytics";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/analytics/scan">
) {
  const { connectionId } = await ctx.params;
  const { bucket } = await request.json();
  if (!bucket) return NextResponse.json({ error: "bucket required" }, { status: 400 });

  try {
    await startScan(connectionId, bucket);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to start scan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
