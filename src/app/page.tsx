"use client";
import { useState } from "react";

export default function TodoPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [lists, setLists] = useState<any[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<{ title: string; tasks: any[] } | null>(null);
  const [selectedList, setSelectedList] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // Load tasks for a given list
  async function loadTasks(listId: string) {
    if (!listId) {
      setTasks([]);
      return;
    }
    const res = await fetch(`/api/tasks?listId=${listId}`);
    setTasks(await res.json());
  }

  // First-time import all Google tasklists
  async function importAllLists() {
    try {
      setLoading(true);
      const res = await fetch("/api/import-google"); // GET bulk import
      const data = await res.json();

      if (data.success && Array.isArray(data.lists)) {
        setLists(data.lists);
        if (data.lists.length > 0) {
          setSelectedList(data.lists[0].id);
          await loadTasks(data.lists[0].id);
        }
      } else {
        alert("❌ Failed to import Google task lists: " + data.error);
      }
    } finally {
      setLoading(false);
    }
  }

  async function addTask() {
    if (!selectedList) {
      alert("Select a list first");
      return;
    }
    const list = lists.find((l) => l.id === selectedList);
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "New Task",
        notes: "",
        listId: selectedList,
        listName: list?.name || list?.title || "Untitled",
      }),
    });
    loadTasks(selectedList);
  }

  async function importGoogleList() {
    if (!selectedList) {
      alert("Select a Google Tasklist first");
      return;
    }

    const res = await fetch("/api/import-google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tasklistId: selectedList }),
    });
    const data = await res.json();

    if (data.success) {
      alert(`✅ Imported ${data.imported} tasks from ${data.list.name}`);
      await loadTasks(selectedList);
    } else {
      alert("❌ Google import failed: " + data.error);
    }
  }

  async function printTasks() {
    if (!selectedList) {
      alert("Select a list to print");
      return;
    }

    // Fetch tasks for preview
    const res = await fetch(`/api/tasks?listId=${selectedList}`);
    const fetchedTasks = await res.json();
    const list = lists.find((l) => l.id === selectedList);

    if (!fetchedTasks || fetchedTasks.length === 0) {
      alert("This list has no tasks to print");
      return;
    }

    setPreviewData({
      title: list?.name || list?.title || "My Todo List",
      tasks: fetchedTasks,
    });
    setShowPreview(true);
  }

  async function confirmPrint() {
    if (!selectedList) return;

    const res = await fetch("/api/print", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId: selectedList }),
    });
    const data = await res.json();

    if (data.success) {
      alert(`✅ Sent ${data.printed} tasks from ${data.list} to PrinterCow`);
    } else {
      alert("❌ Print failed: " + data.error);
    }
    setShowPreview(false);
  }

  return (
    <div className="max-w-xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Todo Lists</h1>

      {/* If no lists yet, show import button */}
      {lists.length === 0 ? (
        <button
          onClick={importAllLists}
          disabled={loading}
          className={`px-6 py-3 rounded text-white ${
            loading ? "bg-gray-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {loading ? "Importing Google Task Lists…" : "Import Google Task Lists"}
        </button>
      ) : (
        <>
          {/* Dropdown to switch lists */}
          <div className="space-y-2">
            <label className="block font-medium">Select a List:</label>
            <select
              value={selectedList}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedList(id);
                loadTasks(id);
              }}
              className="border rounded px-3 py-2 w-full"
            >
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name || l.title || "Untitled"}
                </option>
              ))}
            </select>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={addTask}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Add Task
            </button>
            <button
              onClick={importGoogleList}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Re-Import Current List
            </button>
            <button
              onClick={printTasks}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              Print Tasks
            </button>
          </div>

          {/* Tasks */}
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li
                key={t.id}
                className="p-3 bg-gray-100 rounded shadow-sm border-l-4 border-blue-400"
              >
                <strong>{t.text}</strong>
                {t.notes && <p className="text-sm text-gray-600 mt-1">{t.notes}</p>}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Print Preview Modal */}
      {showPreview && previewData && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-4">Print Preview</h2>
            <h3 className="text-xl mb-2">{previewData.title}</h3>
            <ul className="space-y-2 max-h-64 overflow-y-auto border p-3 rounded">
              {previewData.tasks.map((t) => (
                <li key={t.id} className="border-b pb-2">
                  <strong>{t.text}</strong>
                  {t.notes && <p className="text-sm text-gray-600">{t.notes}</p>}
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowPreview(false)}
                className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                onClick={confirmPrint}
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              >
                Confirm & Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
