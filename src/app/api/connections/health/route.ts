import { NextResponse } from "next/server";
import { getAllHealthStatuses, checkConnection } from "@/lib/health";
import { getConnections } from "@/lib/connections";

export async function GET() {
  const statuses = getAllHealthStatuses();
  return NextResponse.json(statuses);
}

export async function POST() {
  const connections = await getConnections();
  const results: Record<string, unknown> = {};
  for (const conn of connections) {
    results[conn.id] = await checkConnection(conn.id);
  }
  return NextResponse.json(results);
}
