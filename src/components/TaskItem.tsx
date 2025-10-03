"use client";

import { useState } from "react";

export default function TaskItem({ task, onChange, onDelete }: any) {
  const [text, setText] = useState(task.text);
  const [notes, setNotes] = useState(task.notes || "");

  const save = async () => {
    await fetch(`/api/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, notes }),
    });
    onChange();
  };

  return (
    <li className="p-3 bg-gray-50 rounded-lg flex flex-col shadow-sm">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), save())}
        className="font-semibold text-gray-800 bg-transparent border-b focus:outline-none"
      />
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={save}
        className="text-sm text-gray-600 mt-1 bg-transparent border-b focus:outline-none resize-none"
      />
      <button
        onClick={async () => {
          await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
          onDelete();
        }}
        className="self-end mt-2 text-red-500 hover:text-red-700"
      >
        ❌ Delete
      </button>
    </li>
  );
}
