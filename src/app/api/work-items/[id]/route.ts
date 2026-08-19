import { NextRequest, NextResponse } from "next/server";
import { WorkItem, supabaseAdmin } from "@/lib/supabaseAdmin";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const { title, status, due_date, notes } = body;

  const update: Partial<WorkItem> = {};
  if (title !== undefined) update.title = title;
  if (status !== undefined) update.status = status;
  if (due_date !== undefined) update.due_date = due_date || null;
  if (notes !== undefined) update.notes = notes || null;

  const { data, error } = await supabaseAdmin()
    .from("work_items")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ workItem: data });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { error } = await supabaseAdmin().from("work_items").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
