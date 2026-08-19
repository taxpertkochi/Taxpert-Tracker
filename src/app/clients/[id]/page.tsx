import { notFound } from "next/navigation";
import TopNav from "@/components/TopNav";
import ClientInfoCard from "@/components/ClientInfoCard";
import AddWorkItemForm from "@/components/AddWorkItemForm";
import WorkItemRow from "@/components/WorkItemRow";
import { supabaseAdmin, WorkItem } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = supabaseAdmin();

  const [{ data: client }, { data: workItems }] = await Promise.all([
    db.from("clients").select("*").eq("id", id).maybeSingle(),
    db
      .from("work_items")
      .select("*")
      .eq("client_id", id)
      .order("due_date", { ascending: true, nullsFirst: false }),
  ]);

  if (!client) notFound();

  const items = (workItems ?? []) as WorkItem[];

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav active="clients" />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <ClientInfoCard client={client} />

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-700">Work items</h2>
          </div>
          <div className="space-y-2 mb-4">
            {items.map((item) => (
              <WorkItemRow key={item.id} item={item} />
            ))}
            {items.length === 0 && (
              <p className="text-sm text-slate-500">No work items yet.</p>
            )}
          </div>
          <AddWorkItemForm clientId={client.id} />
        </div>
      </main>
    </div>
  );
}
