import { NextResponse } from "next/server";
import { uploadObject } from "@/lib/s3";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/upload">
) {
  const { connectionId } = await ctx.params;

  try {
    const formData = await request.formData();
    const bucket = formData.get("bucket") as string;
    const prefix = (formData.get("prefix") as string) || "";
    const files = formData.getAll("files") as File[];

    if (!bucket || files.length === 0) {
      return NextResponse.json(
        { error: "bucket and files required" },
        { status: 400 }
      );
    }

    const results = [];
    for (const file of files) {
      const key = prefix + file.name;
      const buffer = Buffer.from(await file.arrayBuffer());
      await uploadObject(
        connectionId,
        bucket,
        key,
        buffer,
        file.type || "application/octet-stream"
      );
      results.push({ key, size: file.size });
    }

    return NextResponse.json({ success: true, uploaded: results });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to upload";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
