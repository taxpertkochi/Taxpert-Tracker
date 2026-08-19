"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUS_LABELS, WorkItemStatus } from "@/lib/supabaseAdmin";

export default function AddWorkItemForm({ clientId }: { clientId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload = {
      client_id: clientId,
      title: form.get("title"),
      status: form.get("status"),
      due_date: form.get("due_date") || null,
      notes: form.get("notes"),
    };
    const res = await fetch("/api/work-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Something went wrong.");
      return;
    }
    (e.target as HTMLFormElement).reset();
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-blue-900 text-white text-sm font-medium px-4 py-2 hover:bg-blue-800 transition-colors"
      >
        + Add work item
      </button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="border border-slate-200 rounded-xl p-4 bg-white space-y-3"
    >
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Task title *
          </label>
          <input
            name="title"
            required
            placeholder="e.g. VAT return Q1"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Status
          </label>
          <select
            name="status"
            defaultValue="not_started"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value as WorkItemStatus}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Due date
          </label>
          <input
            name="due_date"
            type="date"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Notes
          </label>
          <input
            name="notes"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-900 text-white text-sm font-medium px-4 py-1.5 hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save work item"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-slate-300 text-sm px-4 py-1.5 text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
