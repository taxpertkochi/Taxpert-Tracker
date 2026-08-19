import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Called once a day by an external scheduler (a Claude scheduled task).
// Protected by a shared secret header rather than the cookie-based login,
// since the caller isn't a browser session.
//
// What it does:
// 1. Finds work items that are due today or overdue and not yet done/filed.
// 2. Sends a WhatsApp message via Twilio for each one not already reminded
//    today (tracked in reminder_log so re-running the same day is a no-op).
// 3. Returns the full due list, plus which items still need an email sent
//    (email itself is sent by the caller via the Gmail connector, then it
//    calls /api/reminders/mark-emailed to record it).

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

type DueItemRow = {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
  notes: string | null;
  client_id: string;
  clients: { name: string; phone: string | null; email: string | null } | null;
};

async function sendWhatsApp(body: string): Promise<{ ok: boolean; error?: string }> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM; // e.g. "whatsapp:+14155238886"
  const to = process.env.TWILIO_WHATSAPP_TO; // e.g. "whatsapp:+91XXXXXXXXXX"

  if (!sid || !token || !from || !to) {
    return { ok: false, error: "Twilio env vars not configured yet." };
  }

  const params = new URLSearchParams({ From: from, To: to, Body: body });
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Twilio error ${res.status}: ${text}` };
  }
  return { ok: true };
}

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-reminder-secret");
  if (!secret || secret !== process.env.REMINDER_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = supabaseAdmin();
  const today = todayIso();

  const { data: dueItems, error } = await db
    .from("work_items")
    .select("id, title, status, due_date, notes, client_id, clients(name, phone, email)")
    .lte("due_date", today)
    .not("status", "in", "(done,filed)")
    .order("due_date", { ascending: true })
    .returns<DueItemRow[]>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const items = dueItems ?? [];
  const whatsappSent: string[] = [];
  const whatsappSkipped: { id: string; reason: string }[] = [];
  const needsEmail: string[] = [];

  for (const item of items) {
    const client = Array.isArray(item.clients) ? item.clients[0] : item.clients;
    const clientName = client?.name ?? "Unknown client";

    // --- WhatsApp ---
    const { data: existingWa } = await db
      .from("reminder_log")
      .select("id")
      .eq("work_item_id", item.id)
      .eq("reminder_date", today)
      .eq("channel", "whatsapp")
      .maybeSingle();

    if (!existingWa) {
      const overdue = item.due_date && item.due_date < today;
      const message = `Taxpert reminder: "${item.title}" for ${clientName} is ${
        overdue ? "OVERDUE" : "due today"
      } (${item.due_date}). Status: ${item.status}.`;

      const result = await sendWhatsApp(message);
      if (result.ok) {
        await db.from("reminder_log").insert({
          work_item_id: item.id,
          reminder_date: today,
          channel: "whatsapp",
        });
        whatsappSent.push(item.id);
      } else {
        whatsappSkipped.push({ id: item.id, reason: result.error ?? "unknown error" });
      }
    }

    // --- Email tracking ---
    const { data: existingEmail } = await db
      .from("reminder_log")
      .select("id")
      .eq("work_item_id", item.id)
      .eq("reminder_date", today)
      .eq("channel", "email")
      .maybeSingle();

    if (!existingEmail) {
      needsEmail.push(item.id);
    }
  }

  return NextResponse.json({
    date: today,
    due: items.map((item) => {
      const client = Array.isArray(item.clients) ? item.clients[0] : item.clients;
      return {
        id: item.id,
        title: item.title,
        status: item.status,
        due_date: item.due_date,
        notes: item.notes,
        client_name: client?.name ?? "Unknown client",
        client_email: client?.email ?? null,
        client_phone: client?.phone ?? null,
      };
    }),
    whatsappSent,
    whatsappSkipped,
    needsEmail,
  });
}
