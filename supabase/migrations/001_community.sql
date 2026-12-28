-- Run once in a Supabase project. Auth uses Supabase's verified Ethereum sign-in.
-- No service-role secret is needed by the browser.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  bio text not null default '' check (char_length(bio) <= 1000),
  skills text[] not null default '{}' check (cardinality(skills) <= 8),
  portfolio_url text not null default '' check (portfolio_url = '' or portfolio_url ~ '^https?://'),
  availability text not null default 'Open to a good project' check (availability in ('Open to a good project', 'Available next month', 'Not taking new work')),
  created_at timestamptz not null default now()
);
create table public.briefs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 10 and 100),
  description text not null check (char_length(description) between 30 and 5000),
  category text not null check (category in ('Design','Development','Writing','Marketing','Other')),
  amount numeric(18,2) not null check (amount > 0 and amount <= 10000),
  skills text[] not null default '{}' check (cardinality(skills) <= 5),
  status text not null default 'open' check (status in ('open','selected')),
  selected_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.work_requests (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.briefs(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  introduction text not null check (char_length(introduction) between 20 and 2000),
  proposed_wallet text not null check (proposed_wallet ~ '^0x[a-fA-F0-9]{40}$'),
  status text not null default 'pending' check (status in ('pending','selected','not-selected')),
  created_at timestamptz not null default now(),
  unique (brief_id, member_id)
);
create index briefs_owner_idx on public.briefs(owner_id);
create index requests_brief_idx on public.work_requests(brief_id);
create index requests_member_idx on public.work_requests(member_id);

alter table public.profiles enable row level security;
alter table public.briefs enable row level security;
alter table public.work_requests enable row level security;
revoke all on public.profiles, public.briefs, public.work_requests from anon, authenticated;
grant select on public.profiles, public.briefs to anon, authenticated;
grant insert on public.profiles, public.briefs, public.work_requests to authenticated;
grant update(id,display_name,bio,skills,portfolio_url,availability) on public.profiles to authenticated;
grant update(title,description,category,amount,skills) on public.briefs to authenticated;
grant select on public.work_requests to authenticated;

create policy public_profiles on public.profiles for select using (true);
create policy own_profile_insert on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy own_profile_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy public_briefs on public.briefs for select using (true);
create policy own_brief_insert on public.briefs for insert to authenticated with check (owner_id = (select auth.uid()) and status = 'open' and selected_user_id is null);
create policy own_open_brief_update on public.briefs for update to authenticated using (owner_id = (select auth.uid()) and status = 'open') with check (owner_id = (select auth.uid()) and status = 'open' and selected_user_id is null);
create policy request_participants_read on public.work_requests for select to authenticated using (
  member_id = (select auth.uid()) or exists (select 1 from public.briefs b where b.id = brief_id and b.owner_id = (select auth.uid()))
);
create policy member_request_insert on public.work_requests for insert to authenticated with check (
  member_id = (select auth.uid()) and status = 'pending' and exists (select 1 from public.briefs b where b.id = brief_id and b.owner_id <> (select auth.uid()) and b.status = 'open')
);

-- Selection changes only the owner's open brief and requests belonging to that brief.
create function public.select_collaborator(target_brief uuid, target_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.briefs where id = target_brief and owner_id = auth.uid() and status = 'open') then
    raise exception 'Only the owner of an open brief can select a collaborator';
  end if;
  if not exists (select 1 from public.work_requests where brief_id = target_brief and member_id = target_member) then
    raise exception 'The member must have requested this project';
  end if;
  update public.briefs set selected_user_id = target_member, status = 'selected'
    where id = target_brief and owner_id = auth.uid() and status = 'open';
  if not found then raise exception 'The project selection changed; refresh before continuing'; end if;
  update public.work_requests set status = case when member_id = target_member then 'selected' else 'not-selected' end
    where brief_id = target_brief;
end;
$$;
revoke all on function public.select_collaborator(uuid,uuid) from public;
grant execute on function public.select_collaborator(uuid,uuid) to authenticated;
commit;
