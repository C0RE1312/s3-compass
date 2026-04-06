import { NextResponse } from "next/server";
import { getAnalyticsHistory } from "@/lib/analytics";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/analytics/history">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  if (!bucket) return NextResponse.json({ error: "bucket required" }, { status: 400 });

  const history = getAnalyticsHistory(connectionId, bucket);
  return NextResponse.json(history);
}
