import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { client_id, title, status, due_date, notes } = body;

  if (!client_id || !title || typeof title !== "string" || !title.trim()) {
    return NextResponse.json(
      { error: "client_id and title are required." },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin()
    .from("work_items")
    .insert({
      client_id,
      title: title.trim(),
      status: status || "not_started",
      due_date: due_date || null,
      notes: notes || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ workItem: data }, { status: 201 });
}
