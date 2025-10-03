import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const lists = db.prepare("SELECT id, name FROM lists ORDER BY imported_at DESC").all();
  return NextResponse.json(lists);
}
