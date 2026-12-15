-- Run once in the Supabase SQL editor.
create table if not exists docs (
  collection text not null,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (collection, id)
);
-- The app uses the service-role key from the server only. Keep RLS on with no policies
-- so the anon key cannot read anything.
alter table docs enable row level security;
