-- Taxpert GCC — Client & Work Tracker schema
-- Run this once in the Supabase SQL editor for your project.

create extension if not exists "pgcrypto";

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists work_items (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  title text not null,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'awaiting_docs', 'filed', 'done')),
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists work_items_client_id_idx on work_items(client_id);
create index if not exists work_items_due_date_idx on work_items(due_date);

create table if not exists reminder_log (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references work_items(id) on delete cascade,
  reminder_date date not null,
  channel text not null check (channel in ('whatsapp', 'email')),
  sent_at timestamptz not null default now(),
  unique (work_item_id, reminder_date, channel)
);

-- Keep updated_at current on work_items
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists work_items_set_updated_at on work_items;
create trigger work_items_set_updated_at
  before update on work_items
  for each row
  execute function set_updated_at();

-- Row Level Security: this app only ever talks to Supabase via the
-- server-side service role key (never exposed to the browser), so we
-- leave RLS off and rely on the app's password gate for access control.
alter table clients disable row level security;
alter table work_items disable row level security;
alter table reminder_log disable row level security;
