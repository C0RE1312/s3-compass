import { NextResponse } from "next/server";
import { getScanResults } from "@/lib/analytics";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/analytics/results">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  if (!bucket) return NextResponse.json({ error: "bucket required" }, { status: 400 });

  const results = getScanResults(connectionId, bucket);
  if (!results) return NextResponse.json({ error: "No results. Start a scan first." }, { status: 404 });
  return NextResponse.json(results);
}
