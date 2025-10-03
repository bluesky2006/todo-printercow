import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { listId } = await req.json();
    if (!listId) {
      return NextResponse.json({ success: false, error: "Missing listId" }, { status: 400 });
    }

    const db = getDb();
    const listMeta = db.prepare("SELECT name FROM lists WHERE id = ?").get(listId) as
      | { name?: string }
      | undefined;

    const tasks = db
      .prepare("SELECT * FROM tasks WHERE list_id = ? AND done = 0 ORDER BY position ASC")
      .all(listId);

    if (!tasks.length) {
      return NextResponse.json({ success: false, error: "No tasks in this list" }, { status: 400 });
    }

    const listTitle = listMeta?.name || "My Todo List";

    // Build PrinterCow template params
    const params: any[] = [];

    // 1. Add headline (list title)
    params.push({
      uuid: "sjvN4yHCwguvubWtBqq2O",
      params: {
        text: listTitle,
        fontSize: "60px",
        textAlign: "center",
        justifyContent: "center",
      },
    });

    // 2. Add separator
    params.push({
      uuid: "yMmrOQLCdrJqqCCUuSwoY",
      params: {
        marginTop: "16px",
        borderHeight: "4px",
        marginBottom: "16px",
      },
    });

    // 3. Add each task as an entry
    for (const t of tasks) {
      params.push({
        uuid: "F3ulRspyiRygJCxWN_mAF",
        params: {
          title: t.text,
          description: t.notes || "",
        },
      });
    }

    // Send to PrinterCow
    const response = await fetch("https://app.printercow.com/api/print", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.PRINTERCOW_KEY}`,
      },
      body: JSON.stringify({
        printerId: process.env.PRINTERCOW_PRINTER_ID,
        templateId: process.env.PRINTERCOW_TEMPLATE_ID, // 👈 set this in .env
        params,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`PrinterCow API error: ${response.status} ${errorText}`);
    }

    return NextResponse.json({
      success: true,
      printed: tasks.length,
      list: listTitle,
    });
  } catch (err: any) {
    console.error("Print failed:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
