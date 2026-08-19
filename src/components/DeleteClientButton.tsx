"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteClientButton({ clientId }: { clientId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this client and all their work items? This can't be undone.")) {
      return;
    }
    setBusy(true);
    await fetch(`/api/clients/${clientId}`, { method: "DELETE" });
    router.push("/clients");
    router.refresh();
  }

  return (
    <button
      onClick={onDelete}
      disabled={busy}
      className="text-xs text-red-600 hover:text-red-800 disabled:opacity-50"
    >
      {busy ? "Deleting..." : "Delete client"}
    </button>
  );
}
