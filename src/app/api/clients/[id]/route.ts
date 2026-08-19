import { NextRequest, NextResponse } from "next/server";
import { Client, supabaseAdmin } from "@/lib/supabaseAdmin";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const { name, contact_person, phone, email, notes } = body;

  const update: Partial<Client> = {};
  if (name !== undefined) update.name = name;
  if (contact_person !== undefined) update.contact_person = contact_person || null;
  if (phone !== undefined) update.phone = phone || null;
  if (email !== undefined) update.email = email || null;
  if (notes !== undefined) update.notes = notes || null;

  const { data, error } = await supabaseAdmin()
    .from("clients")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ client: data });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const { error } = await supabaseAdmin().from("clients").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
