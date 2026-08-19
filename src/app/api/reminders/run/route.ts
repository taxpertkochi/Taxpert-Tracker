import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Runs the daily reminder check. Two ways this gets triggered:
// 1. Automatically by Vercel Cron (see vercel.json) — Vercel sends a GET
//    request with an `Authorization: Bearer <CRON_SECRET>` header that it
//    adds itself when the CRON_SECRET env var is set.
// 2. Manually, for testing — POST (or GET) with an `x-reminder-secret`
//    header, or a `?secret=` query param, equal to the REMINDER_SECRET env
//    var.
//
// What it does:
// 1. Finds work items that are due today or overdue and not yet done/filed.
// 2. Sends a text message via Twilio for each one not already reminded
//    today (tracked in reminder_log so re-running the same day is a no-op).
//
// Channel: SMS for now (works immediately on a Twilio trial account, no
// business verification needed). WhatsApp needs a verified Twilio WhatsApp
// Sender (Meta Business verification) — once that's approved, set
// TWILIO_WHATSAPP_FROM/TO (and optionally TWILIO_CONTENT_SID for a template)
// and this will prefer WhatsApp automatically.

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

function isAuthorized(req: NextRequest): boolean {
  const cronAuth = req.headers.get("authorization");
  if (cronAuth && process.env.CRON_SECRET && cronAuth === `Bearer ${process.env.CRON_SECRET}`) {
    return true;
  }
  const manualSecret = req.headers.get("x-reminder-secret");
  if (manualSecret && manualSecret === process.env.REMINDER_SECRET) {
    return true;
  }
  // Query-param fallback so this can be triggered by just visiting the URL
  // in a browser (handy for manual testing without a REST client).
  const querySecret = req.nextUrl.searchParams.get("secret");
  if (querySecret && querySecret === process.env.REMINDER_SECRET) {
    return true;
  }
  return false;
}

async function sendTwilioMessage(params: URLSearchParams): Promise<{ ok: boolean; error?: string }> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) {
    return { ok: false, error: "Twilio env vars not configured yet." };
  }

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

async function sendReminder(body: string): Promise<{ ok: boolean; error?: string; channel: string }> {
  const waFrom = process.env.TWILIO_WHATSAPP_FROM;
  const waTo = process.env.TWILIO_WHATSAPP_TO;
  const smsFrom = process.env.TWILIO_SMS_FROM;
  const smsTo = process.env.TWILIO_SMS_TO;

  // Prefer WhatsApp once it's properly configured (verified sender).
  if (waFrom && waTo) {
    const contentSid = process.env.TWILIO_CONTENT_SID;
    const params = contentSid
      ? new URLSearchParams({
          From: waFrom,
          To: waTo,
          ContentSid: contentSid,
          ContentVariables: JSON.stringify({ "1": body }),
        })
      : new URLSearchParams({ From: waFrom, To: waTo, Body: body });
    const result = await sendTwilioMessage(params);
    return { ...result, channel: "whatsapp" };
  }

  if (smsFrom && smsTo) {
    const params = new URLSearchParams({ From: smsFrom, To: smsTo, Body: body });
    const result = await sendTwilioMessage(params);
    return { ...result, channel: "sms" };
  }

  return { ok: false, error: "No SMS or WhatsApp Twilio env vars configured yet.", channel: "none" };
}

async function runReminderCheck() {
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
  const sent: { id: string; channel: string }[] = [];
  const skipped: { id: string; reason: string }[] = [];

  for (const item of items) {
    const client = Array.isArray(item.clients) ? item.clients[0] : item.clients;
    const clientName = client?.name ?? "Unknown client";

    const { data: existing } = await db
      .from("reminder_log")
      .select("id, channel")
      .eq("work_item_id", item.id)
      .eq("reminder_date", today)
      .maybeSingle();

    if (existing) continue;

    const overdue = item.due_date !== null && item.due_date < today;
    const message = `Taxpert reminder: "${item.title}" for ${clientName} is ${
      overdue ? "OVERDUE" : "due today"
    } (${item.due_date}). Status: ${item.status}.`;

    const result = await sendReminder(message);
    if (result.ok) {
      await db.from("reminder_log").insert({
        work_item_id: item.id,
        reminder_date: today,
        channel: result.channel as "whatsapp" | "sms",
      });
      sent.push({ id: item.id, channel: result.channel });
    } else {
      skipped.push({ id: item.id, reason: result.error ?? "unknown error" });
    }
  }

  return NextResponse.json({
    date: today,
    dueCount: items.length,
    sent,
    skipped,
  });
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return runReminderCheck();
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return runReminderCheck();
}
