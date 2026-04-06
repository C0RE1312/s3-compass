import { NextResponse } from "next/server";
import { getScanProgress } from "@/lib/analytics";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/analytics/progress">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  if (!bucket) return NextResponse.json({ error: "bucket required" }, { status: 400 });

  return NextResponse.json(getScanProgress(connectionId, bucket));
}
