import { NextResponse } from "next/server";
import { getRecentFiles, addRecentFile } from "@/lib/recent";

export async function GET() {
  return NextResponse.json(getRecentFiles());
}

export async function POST(request: Request) {
  const { connectionId, bucket, objectKey, objectName, action } = await request.json();
  if (!connectionId || !bucket || !objectKey || !objectName || !action) {
    return NextResponse.json({ error: "All fields required" }, { status: 400 });
  }
  addRecentFile(connectionId, bucket, objectKey, objectName, action);
  return NextResponse.json({ success: true });
}
