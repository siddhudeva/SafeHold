-- Run once in Supabase dashboard > SQL Editor

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'tenant' check (role in ('tenant','owner','admin')),
  verified boolean not null default false,   -- only you (service role) can set this
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Users may change only their name. Never role or verified.
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Auto-create a profile on signup. Anyone asking for "admin" just becomes a tenant.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data->>'full_name', 80), ''),
    case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'tenant' end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
