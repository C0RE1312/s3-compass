import { NextResponse } from "next/server";
import { testConnection } from "@/lib/s3";
import { getConnection } from "@/lib/connections";

export async function POST(
  _req: Request,
  ctx: RouteContext<"/api/connections/[connectionId]/test">
) {
  const { connectionId } = await ctx.params;
  const conn = await getConnection(connectionId);
  if (!conn) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    await testConnection(connectionId);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Connection failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
