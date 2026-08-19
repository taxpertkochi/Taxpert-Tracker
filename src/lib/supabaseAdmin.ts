import { createClient } from "@supabase/supabase-js";

export type Client = {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
};

export type WorkItemStatus =
  | "not_started"
  | "in_progress"
  | "awaiting_docs"
  | "filed"
  | "done";

export type WorkItem = {
  id: string;
  client_id: string;
  title: string;
  status: WorkItemStatus;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ReminderLogRow = {
  id: string;
  work_item_id: string;
  reminder_date: string;
  channel: "whatsapp" | "sms" | "email";
  sent_at: string;
};

// Minimal hand-written schema (in place of a generated Database type) so the
// Supabase client is typed instead of inferring `never` for every table.
// Every field here (including the empty Views/Functions/Relationships) is
// required for postgrest-js's GenericSchema/GenericTable constraints to
// match — omitting any of them makes the client silently fall back to
// `never` types instead of a compile error.
type Database = {
  public: {
    Tables: {
      clients: {
        Row: Client;
        Insert: Partial<Client> & { name: string };
        Update: Partial<Client>;
        Relationships: [];
      };
      work_items: {
        Row: WorkItem & { clients?: Pick<Client, "name" | "phone" | "email"> | null };
        Insert: Partial<WorkItem> & { client_id: string; title: string };
        Update: Partial<WorkItem>;
        Relationships: [];
      };
      reminder_log: {
        Row: ReminderLogRow;
        Insert: Partial<ReminderLogRow> & {
          work_item_id: string;
          reminder_date: string;
          channel: "whatsapp" | "sms" | "email";
        };
        Update: Partial<ReminderLogRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

// Server-only Supabase client using the service role key.
// NEVER import this file from a client component.
let cached: ReturnType<typeof createClient<Database>> | null = null;

export function supabaseAdmin() {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
    );
  }

  cached = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false },
  });

  return cached;
}

export const STATUS_LABELS: Record<WorkItemStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  awaiting_docs: "Awaiting Docs",
  filed: "Filed",
  done: "Done",
};

export const STATUS_COLORS: Record<WorkItemStatus, string> = {
  not_started: "bg-gray-100 text-gray-700 border-gray-300",
  in_progress: "bg-blue-50 text-blue-700 border-blue-300",
  awaiting_docs: "bg-amber-50 text-amber-700 border-amber-300",
  filed: "bg-violet-50 text-violet-700 border-violet-300",
  done: "bg-green-50 text-green-700 border-green-300",
};
