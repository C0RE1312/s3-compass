import { NextResponse } from "next/server";
import { removeFavorite } from "@/lib/favorites";

export async function DELETE(
  _req: Request,
  ctx: RouteContext<"/api/favorites/[id]">
) {
  const { id } = await ctx.params;
  const deleted = removeFavorite(parseInt(id, 10));
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
