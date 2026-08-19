"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  STATUS_LABELS,
  WorkItem,
  WorkItemStatus,
} from "@/lib/supabaseAdmin";
import StatusBadge from "./StatusBadge";

function isOverdue(item: WorkItem) {
  if (!item.due_date) return false;
  if (item.status === "done" || item.status === "filed") return false;
  return item.due_date < new Date().toISOString().slice(0, 10);
}

export default function WorkItemRow({ item }: { item: WorkItem }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function updateField(fields: Partial<WorkItem>) {
    setBusy(true);
    await fetch(`/api/work-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    setBusy(false);
    router.refresh();
  }

  async function onDelete() {
    if (!confirm(`Delete "${item.title}"?`)) return;
    setBusy(true);
    await fetch(`/api/work-items/${item.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-3 border border-slate-200 rounded-lg px-4 py-3 bg-white ${
        busy ? "opacity-60" : ""
      }`}
    >
      <div className="flex-1 min-w-[160px]">
        <div className="text-sm font-medium text-slate-800">{item.title}</div>
        {item.notes && (
          <div className="text-xs text-slate-500 mt-0.5">{item.notes}</div>
        )}
      </div>

      {editing ? (
        <select
          value={item.status}
          disabled={busy}
          onChange={(e) => updateField({ status: e.target.value as WorkItemStatus })}
          className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
        >
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      ) : (
        <button onClick={() => setEditing(true)}>
          <StatusBadge status={item.status} />
        </button>
      )}

      <input
        type="date"
        defaultValue={item.due_date ?? ""}
        disabled={busy}
        onChange={(e) => updateField({ due_date: e.target.value })}
        className={`rounded-lg border px-2 py-1 text-xs ${
          isOverdue(item)
            ? "border-red-300 text-red-700 bg-red-50"
            : "border-slate-300 text-slate-600"
        }`}
      />

      <button
        onClick={onDelete}
        disabled={busy}
        className="text-xs text-slate-400 hover:text-red-600"
      >
        Delete
      </button>
    </div>
  );
}
