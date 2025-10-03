import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type OrderItem = { id: number; position: number };

export async function POST(req: Request) {
  const { order } = (await req.json()) as { order: OrderItem[] };
  const db = getDb();

  const stmt = db.prepare("UPDATE tasks SET position = ? WHERE id = ?");
  const transaction = db.transaction((items: OrderItem[]) => {
    for (const { id, position } of items) {
      stmt.run(position, id);
    }
  });

  transaction(order);

  return NextResponse.json({ success: true });
}
