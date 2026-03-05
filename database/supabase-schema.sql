-- Resume AI - Supabase Database Schema (FINAL FIX)
-- Run this in the Supabase SQL Editor

-- 1. Enable UUID extension
create extension if not exists "uuid-ossp";

-- 2. Create tables
create table if not exists public.users (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  name text,
  password_hash text, -- OPTIONAL: Can be null now!
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_login timestamp with time zone
);

create table if not exists public.resume_analyses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade not null,
  resume_text text,
  job_description text,
  match_score integer,
  ats_score integer,
  skills_matched jsonb,
  skills_missing jsonb,
  recommendations jsonb,
  analysis_data jsonb,
  resume_file_path text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. DISABLE RLS (To assist visibility)
alter table public.users disable row level security;
alter table public.resume_analyses disable row level security;

-- 4. Fix Constraints (Key Fix!)
alter table public.users alter column password_hash drop not null;

-- 5. Triggers
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_users_updated_at on public.users;
create trigger update_users_updated_at
  before update on public.users
  for each row
  execute procedure public.handle_updated_at();

-- 6. Helper View
drop view if exists user_statistics;
create or replace view user_statistics as
select 
  user_id,
  count(*) as total_analyses,
  avg(match_score)::integer as avg_match_score,
  max(created_at) as last_analysis_date
from public.resume_analyses
group by user_id;

-- 7. Grant permissions
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;

-- 8. STORAGE SETUP
insert into storage.buckets (id, name, public) 
values ('resume-files', 'resume-files', true)
on conflict (id) do update set public = true;

create policy "Allow Public Uploads"
on storage.objects for insert
with check ( bucket_id = 'resume-files' );

create policy "Allow Public Select"
on storage.objects for select
using ( bucket_id = 'resume-files' );
