import { NextResponse } from "next/server";
import { getPresignedUrl } from "@/lib/s3";

const VALID_EXPIRY = [3600, 21600, 86400, 604800]; // 1h, 6h, 24h, 7d

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/share">
) {
  const { connectionId } = await ctx.params;
  const { bucket, key, expiresIn } = await request.json();

  if (!bucket || !key) {
    return NextResponse.json({ error: "bucket and key required" }, { status: 400 });
  }

  const expiry = VALID_EXPIRY.includes(expiresIn) ? expiresIn : 3600;

  try {
    const url = await getPresignedUrl(connectionId, bucket, key, expiry);
    const expiresAt = new Date(Date.now() + expiry * 1000).toISOString();
    return NextResponse.json({ url, expiresAt, expiresIn: expiry });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate URL";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
