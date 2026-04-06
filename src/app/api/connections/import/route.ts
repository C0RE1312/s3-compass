import { NextResponse } from "next/server";
import { decrypt } from "@/lib/crypto";
import { getConnection, createConnection } from "@/lib/connections";
import { nanoid } from "nanoid";
import type { S3Connection } from "@/types";

export async function POST(request: Request) {
  const { data, passphrase } = await request.json();
  if (!data || !passphrase) {
    return NextResponse.json({ error: "data and passphrase required" }, { status: 400 });
  }

  try {
    const decrypted = decrypt(data, passphrase);
    const parsed = JSON.parse(decrypted);
    const connections: S3Connection[] = parsed.connections || [];

    let imported = 0;
    let skipped = 0;

    for (const conn of connections) {
      // Check if connection with same id already exists
      const existing = await getConnection(conn.id);
      if (existing) {
        skipped++;
        continue;
      }

      await createConnection({
        ...conn,
        id: conn.id || nanoid(),
        createdAt: conn.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      imported++;
    }

    return NextResponse.json({ success: true, imported, skipped });
  } catch {
    return NextResponse.json(
      { error: "Failed to decrypt. Check your passphrase." },
      { status: 400 }
    );
  }
}
