import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

// Called by the scheduled task right after it sends the summary email,
// to record which work items were included so tomorrow's run doesn't
// need to re-check today's items and re-run doesn't double-send.
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-reminder-secret");
  if (!secret || secret !== process.env.REMINDER_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const ids: string[] = Array.isArray(body?.ids) ? body.ids : [];
  if (ids.length === 0) {
    return NextResponse.json({ ok: true, marked: 0 });
  }

  const today = todayIso();
  const db = supabaseAdmin();

  const rows = ids.map((id) => ({
    work_item_id: id,
    reminder_date: today,
    channel: "email" as const,
  }));

  const { error } = await db
    .from("reminder_log")
    .upsert(rows, { onConflict: "work_item_id,reminder_date,channel", ignoreDuplicates: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, marked: ids.length });
}
