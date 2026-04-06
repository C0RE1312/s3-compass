import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getConnections, createConnection, maskSecret } from "@/lib/connections";
import type { S3Connection } from "@/types";

export async function GET() {
  const connections = await getConnections();
  const masked = connections.map((c) => ({
    ...c,
    secretAccessKey: maskSecret(c.secretAccessKey),
  }));
  return NextResponse.json(masked);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, endpoint, region, accessKeyId, secretAccessKey, forcePathStyle } = body;

  if (!name || !endpoint || !region || !accessKeyId || !secretAccessKey) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const connection: S3Connection = {
    id: nanoid(),
    name,
    endpoint,
    region,
    accessKeyId,
    secretAccessKey,
    forcePathStyle: forcePathStyle ?? true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await createConnection(connection);
  return NextResponse.json({ ...connection, secretAccessKey: maskSecret(connection.secretAccessKey) }, { status: 201 });
}
