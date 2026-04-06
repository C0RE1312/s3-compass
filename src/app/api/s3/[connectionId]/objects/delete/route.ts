import { NextResponse } from "next/server";
import { deleteObjects, listAllObjectKeys } from "@/lib/s3";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/s3/[connectionId]/objects/delete">
) {
  const { connectionId } = await ctx.params;
  const { bucket, keys, folders } = await request.json();

  if (!bucket || (!keys?.length && !folders?.length)) {
    return NextResponse.json(
      { error: "bucket and keys/folders required" },
      { status: 400 }
    );
  }

  try {
    const allKeys: string[] = [...(keys || [])];

    // For folders, recursively collect all keys under each prefix
    for (const folder of folders || []) {
      const folderKeys = await listAllObjectKeys(connectionId, bucket, folder);
      allKeys.push(...folderKeys);
    }

    if (allKeys.length > 0) {
      await deleteObjects(connectionId, bucket, allKeys);
    }

    return NextResponse.json({ success: true, deleted: allKeys.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete objects";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
