import { NextRequest, NextResponse } from "next/server";

// One-off helper: lists the Twilio Content Templates available on this
// account (including the WhatsApp sandbox's 3 pre-approved templates) so we
// can find the ContentSid to use for sandbox messages. Safe to delete once
// we've picked the right template — it only reads Twilio account data.
export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (!secret || secret !== process.env.REMINDER_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) {
    return NextResponse.json({ error: "Twilio env vars not configured." }, { status: 500 });
  }

  const res = await fetch("https://content.twilio.com/v1/Content?PageSize=50", {
    headers: {
      Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
    },
  });

  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json({ error: data }, { status: res.status });
  }

  const templates = (data.contents ?? []).map((c: Record<string, unknown>) => ({
    sid: c.sid,
    friendly_name: c.friendly_name,
    language: c.language,
    types: c.types ? Object.keys(c.types as Record<string, unknown>) : [],
    body: (() => {
      const types = c.types as Record<string, { body?: string }> | undefined;
      if (!types) return null;
      const firstType = Object.values(types)[0];
      return firstType?.body ?? null;
    })(),
  }));

  return NextResponse.json({ templates });
}
