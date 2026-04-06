import { NextResponse } from "next/server";
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";

export async function POST(request: Request) {
  const { endpoint, region, accessKeyId, secretAccessKey, forcePathStyle } =
    await request.json();

  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    return NextResponse.json(
      { error: "All connection fields are required" },
      { status: 400 }
    );
  }

  try {
    const client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: forcePathStyle ?? true,
    });
    await client.send(new ListBucketsCommand({}));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Connection failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
