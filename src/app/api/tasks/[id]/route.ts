import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const { text, notes } = await req.json();
  const db = getDb();

  db.prepare("UPDATE tasks SET text = ?, notes = ? WHERE id = ?").run(text, notes, params.id);

  return NextResponse.json({ success: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const db = getDb();
  db.prepare("DELETE FROM tasks WHERE id = ?").run(params.id);
  return NextResponse.json({ success: true });
}
