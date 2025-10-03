import { NextResponse } from "next/server";
import { google } from "googleapis";
import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";

const TOKEN_PATH = path.join(process.cwd(), "token.json");

async function authorizeGoogle() {
  const credentials = JSON.parse(fs.readFileSync("credentials.json", "utf-8"));
  const { client_secret, client_id } = credentials.installed;
  const oAuth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    "urn:ietf:wg:oauth:2.0:oob"
  );
  if (fs.existsSync(TOKEN_PATH)) {
    oAuth2Client.setCredentials(JSON.parse(fs.readFileSync(TOKEN_PATH)));
    return oAuth2Client;
  }
  throw new Error("No token.json found. Run getToken.js to authorize.");
}

// Bulk import ALL Google lists + tasks
export async function GET() {
  try {
    const auth = await authorizeGoogle();
    const service = google.tasks({ version: "v1", auth });
    const db = getDb();

    // Get all lists
    const listRes = await service.tasklists.list({ maxResults: 50 });
    const lists = listRes.data.items || [];

    const importedLists: any[] = [];

    for (const list of lists) {
      if (!list.id) continue;
      const listId = list.id;
      const listName = list.title || "Untitled";

      // Save/replace list metadata
      db.prepare("INSERT OR REPLACE INTO lists (id, name) VALUES (?, ?)").run(listId, listName);

      // Clear old tasks for this list
      db.prepare("DELETE FROM tasks WHERE list_id = ?").run(listId);

      // Fetch all tasks
      let items: any[] = [];
      let pageToken: string | undefined;
      do {
        const res = await service.tasks.list({
          tasklist: listId,
          maxResults: 100,
          pageToken,
        });
        items = items.concat(res.data.items || []);
        pageToken = res.data.nextPageToken || undefined;
      } while (pageToken);

      items = items.reverse(); // preserve Google UI order

      // Insert tasks locally
      let pos = 1;
      for (const task of items) {
        if (task.title) {
          db.prepare(
            "INSERT INTO tasks (text, notes, position, google_id, list_id, list_name) VALUES (?, ?, ?, ?, ?, ?)"
          ).run(task.title, task.notes || "", pos++, task.id, listId, listName);
        }
      }

      importedLists.push({ id: listId, name: listName, count: items.length });
    }

    return NextResponse.json({ success: true, lists: importedLists });
  } catch (err: any) {
    console.error("Google import failed:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
