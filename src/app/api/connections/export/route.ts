import { NextResponse } from "next/server";
import { getConnections } from "@/lib/connections";
import { encrypt } from "@/lib/crypto";

export async function POST(request: Request) {
  const { passphrase } = await request.json();
  if (!passphrase || passphrase.length < 4) {
    return NextResponse.json({ error: "Passphrase must be at least 4 characters" }, { status: 400 });
  }

  const connections = await getConnections();
  const data = JSON.stringify({ connections, exportedAt: new Date().toISOString() });
  const encrypted = encrypt(data, passphrase);

  return NextResponse.json({ data: encrypted, count: connections.length });
}
