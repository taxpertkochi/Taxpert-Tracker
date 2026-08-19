import Link from "next/link";
import TopNav from "@/components/TopNav";
import AddClientForm from "@/components/AddClientForm";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const { data: clients, error } = await supabaseAdmin()
    .from("clients")
    .select("*")
    .order("name", { ascending: true });

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav active="clients" />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-semibold text-slate-900">Clients</h1>
          <AddClientForm />
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm p-4 mb-4">
            Couldn&apos;t load clients: {error.message}. Have the Supabase
            environment variables been set yet?
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(clients ?? []).map((c) => (
            <Link
              key={c.id}
              href={`/clients/${c.id}`}
              className="block border border-slate-200 rounded-xl p-4 bg-white hover:border-blue-300 hover:shadow-sm transition-all"
            >
              <div className="font-medium text-slate-900">{c.name}</div>
              {c.contact_person && (
                <div className="text-sm text-slate-500 mt-1">{c.contact_person}</div>
              )}
              <div className="text-xs text-slate-400 mt-2 space-x-2">
                {c.phone && <span>{c.phone}</span>}
                {c.email && <span>{c.email}</span>}
              </div>
            </Link>
          ))}
        </div>

        {clients && clients.length === 0 && (
          <p className="text-sm text-slate-500 mt-4">
            No clients yet. Add your first one above.
          </p>
        )}
      </main>
    </div>
  );
}
