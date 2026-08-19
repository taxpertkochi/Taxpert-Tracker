import { STATUS_COLORS, STATUS_LABELS, WorkItemStatus } from "@/lib/supabaseAdmin";

export default function StatusBadge({ status }: { status: WorkItemStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLORS[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
