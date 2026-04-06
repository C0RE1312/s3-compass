import { NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getConnection } from "@/lib/connections";
import { createS3Client } from "@/lib/s3";

export async function GET(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/proxy">
) {
  const { connectionId } = await ctx.params;
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const key = searchParams.get("key");

  if (!bucket || !key) {
    return NextResponse.json({ error: "bucket and key required" }, { status: 400 });
  }

  try {
    const conn = await getConnection(connectionId);
    if (!conn) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const client = createS3Client(conn);
    const result = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key })
    );

    const bodyBytes = await result.Body?.transformToByteArray();
    if (!bodyBytes) return NextResponse.json({ error: "Empty body" }, { status: 404 });

    return new NextResponse(Buffer.from(bodyBytes), {
      headers: {
        "Content-Type": result.ContentType || "application/octet-stream",
        "Content-Length": String(bodyBytes.length),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch object";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
