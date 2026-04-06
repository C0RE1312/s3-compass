import { NextResponse } from "next/server";
import { getConnection, updateConnection, deleteConnection, maskSecret } from "@/lib/connections";

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/connections/[connectionId]">
) {
  const { connectionId } = await ctx.params;
  const conn = await getConnection(connectionId);
  if (!conn) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...conn, secretAccessKey: maskSecret(conn.secretAccessKey) });
}

export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/connections/[connectionId]">
) {
  const { connectionId } = await ctx.params;
  const body = await request.json();

  const existing = await getConnection(connectionId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // If secretAccessKey is masked (unchanged), keep the original
  const secretAccessKey =
    body.secretAccessKey && !body.secretAccessKey.startsWith("****")
      ? body.secretAccessKey
      : existing.secretAccessKey;

  const updated = await updateConnection(connectionId, {
    ...body,
    secretAccessKey,
    updatedAt: new Date().toISOString(),
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...updated, secretAccessKey: maskSecret(updated.secretAccessKey) });
}

export async function DELETE(
  _req: Request,
  ctx: RouteContext<"/api/connections/[connectionId]">
) {
  const { connectionId } = await ctx.params;
  const deleted = await deleteConnection(connectionId);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
