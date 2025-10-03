import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type MaxRow = { pos: number | null };

export async function GET(req: Request) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const listId = searchParams.get("listId");

  let tasks;
  if (listId) {
    tasks = db.prepare("SELECT * FROM tasks WHERE list_id = ? ORDER BY position ASC").all(listId);
  } else {
    tasks = db.prepare("SELECT * FROM tasks ORDER BY position ASC").all();
  }

  return NextResponse.json(tasks);
}

export async function POST(req: Request) {
  const { text, notes = "", listId = null, listName = null } = await req.json();
  const db = getDb();

  // 👇 Only look at max position within the selected list
  const row = db
    .prepare("SELECT MAX(position) as pos FROM tasks WHERE list_id IS ?")
    .get(listId) as MaxRow;

  const nextPos = (row?.pos || 0) + 1;

  db.prepare(
    "INSERT INTO tasks (text, notes, position, list_id, list_name) VALUES (?, ?, ?, ?, ?)"
  ).run(text, notes, nextPos, listId, listName);

  return NextResponse.json({ success: true });
}
