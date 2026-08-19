"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Client } from "@/lib/supabaseAdmin";
import DeleteClientButton from "./DeleteClientButton";

export default function ClientInfoCard({ client }: { client: Client }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      name: form.get("name"),
      contact_person: form.get("contact_person"),
      phone: form.get("phone"),
      email: form.get("email"),
      notes: form.get("notes"),
    };
    await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    setEditing(false);
    router.refresh();
  }

  if (editing) {
    return (
      <form
        onSubmit={onSubmit}
        className="border border-slate-200 rounded-xl p-4 bg-white space-y-3"
      >
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Client name *
            </label>
            <input
              name="name"
              defaultValue={client.name}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Contact person
            </label>
            <input
              name="contact_person"
              defaultValue={client.contact_person ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Phone
            </label>
            <input
              name="phone"
              defaultValue={client.phone ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Email
            </label>
            <input
              name="email"
              type="email"
              defaultValue={client.email ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Notes
          </label>
          <textarea
            name="notes"
            rows={2}
            defaultValue={client.notes ?? ""}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-900 text-white text-sm font-medium px-4 py-1.5 hover:bg-blue-800 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-lg border border-slate-300 text-sm px-4 py-1.5 text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="border border-slate-200 rounded-xl p-4 bg-white flex items-start justify-between">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">{client.name}</h1>
        <div className="text-sm text-slate-500 mt-1 space-x-3">
          {client.contact_person && <span>{client.contact_person}</span>}
          {client.phone && <span>{client.phone}</span>}
          {client.email && <span>{client.email}</span>}
        </div>
        {client.notes && (
          <p className="text-sm text-slate-500 mt-2">{client.notes}</p>
        )}
      </div>
      <div className="flex flex-col items-end gap-2">
        <button
          onClick={() => setEditing(true)}
          className="text-xs text-blue-900 hover:underline"
        >
          Edit
        </button>
        <DeleteClientButton clientId={client.id} />
      </div>
    </div>
  );
}
