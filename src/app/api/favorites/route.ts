import { NextResponse } from "next/server";
import { getFavorites, addFavorite } from "@/lib/favorites";

export async function GET() {
  return NextResponse.json(getFavorites());
}

export async function POST(request: Request) {
  const { connectionId, bucket, prefix, label } = await request.json();
  if (!connectionId || !bucket) {
    return NextResponse.json({ error: "connectionId and bucket required" }, { status: 400 });
  }
  const fav = addFavorite(connectionId, bucket, prefix || "", label);
  return NextResponse.json(fav, { status: 201 });
}
