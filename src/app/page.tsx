import Link from "next/link";
import TopNav from "@/components/TopNav";
import StatusBadge from "@/components/StatusBadge";
import { supabaseAdmin, WorkItemStatus } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  title: string;
  status: WorkItemStatus;
  due_date: string | null;
  client_id: string;
  clients: { name: string } | { name: string }[] | null;
};

function clientName(row: Row) {
  const c = row.clients;
  if (!c) return "Unknown client";
  return Array.isArray(c) ? c[0]?.name ?? "Unknown client" : c.name;
}

function Section({
  title,
  items,
  emptyText,
  tone,
}: {
  title: string;
  items: Row[];
  emptyText: string;
  tone?: "danger";
}) {
  return (
    <div>
      <h2
        className={`text-sm font-semibold mb-2 ${
          tone === "danger" ? "text-red-700" : "text-slate-700"
        }`}
      >
        {title} {items.length > 0 && `(${items.length})`}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 mb-6">{emptyText}</p>
      ) : (
        <div className="space-y-2 mb-6">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/clients/${item.client_id}`}
              className={`flex items-center justify-between gap-3 border rounded-lg px-4 py-3 bg-white hover:shadow-sm transition-shadow ${
                tone === "danger" ? "border-red-200" : "border-slate-200"
              }`}
            >
              <div>
                <div className="text-sm font-medium text-slate-800">
                  {item.title}
                </div>
                <div className="text-xs text-slate-500">{clientName(item)}</div>
              </div>
              <div className="flex items-center gap-3">
                {item.due_date && (
                  <span
                    className={`text-xs ${
                      tone === "danger" ? "text-red-600 font-medium" : "text-slate-500"
                    }`}
                  >
                    {item.due_date}
                  </span>
                )}
                <StatusBadge status={item.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function DashboardPage() {
  const today = new Date().toISOString().slice(0, 10);

  const { data, error } = await supabaseAdmin()
    .from("work_items")
    .select("id, title, status, due_date, client_id, clients(name)")
    .not("status", "in", "(done,filed)")
    .order("due_date", { ascending: true, nullsFirst: false });

  const rows = (data ?? []) as unknown as Row[];
  const overdue = rows.filter((r) => r.due_date && r.due_date < today);
  const dueToday = rows.filter((r) => r.due_date === today);
  const upcoming = rows.filter((r) => r.due_date && r.due_date > today);
  const noDueDate = rows.filter((r) => !r.due_date);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav active="dashboard" />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-lg font-semibold text-slate-900 mb-6">Dashboard</h1>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm p-4 mb-6">
            Couldn&apos;t load work items: {error.message}. Have the Supabase
            environment variables been set yet?
          </div>
        )}

        {!error && (
          <>
            <Section
              title="Overdue"
              items={overdue}
              emptyText="Nothing overdue."
              tone="danger"
            />
            <Section title="Due today" items={dueToday} emptyText="Nothing due today." />
            <Section title="Upcoming" items={upcoming} emptyText="Nothing scheduled." />
            <Section
              title="No due date set"
              items={noDueDate}
              emptyText="Everything open has a due date."
            />
          </>
        )}
      </main>
    </div>
  );
}
